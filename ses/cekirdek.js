// Ses çekirdeği (docs/tasarim/ses-plani.md, S1): tek AudioContext, kategori bus'ları, ana sınırlayıcı, kısa efektler.
// Oyunun global değişkenlerini okumaz; oyunla bağı ses/baglanti.js kurar. Tarayıcıda window.SES'i kurar.
// Bağımlılık: ses/hesap.js (window.SES_HESAP).
//
//   kaynaklar → bus (efekt, arac, dunya, ortam, radyo, muzik, konusma, arayuz) → ana → sınırlayıcı → telafi → hoparlör
//
// Bağlam ilk kullanıcı etkileşiminde açılır (tarayıcılar ondan önce sese izin vermez); askıdaysa her çağrıda sürdürülür.
(function (kok) {
  'use strict';
  const H = kok.SES_HESAP;
  let ctx = null, olusturulan = 0, sinirlayici = null, telafi = null;
  const bus = {};
  let ayar = H.VARSAYILAN_AYAR();
  const hazirlar = [];

  // Ana sınırlayıcı: yalnız tepeleri tutar. DynamicsCompressor kendiliğinden bir yükseltme (makeup) ekler:
  // (1 / tam ölçekteki kazanç)^0,6. Telafi kazancı bunu geri alır, böylece eşiğin altındaki sesler eskisiyle aynı yükseklikte kalır.
  const ESIK = -1, ORAN = 20;
  const tamOlcekKazanc = Math.pow(10, (ESIK + (0 - ESIK) / ORAN) / 20);
  const TELAFI = Math.pow(tamOlcekKazanc, 0.6);

  function kur() {
    sinirlayici = ctx.createDynamicsCompressor();
    sinirlayici.threshold.value = ESIK; sinirlayici.knee.value = 0; sinirlayici.ratio.value = ORAN;
    sinirlayici.attack.value = 0.003; sinirlayici.release.value = 0.12;
    telafi = ctx.createGain(); telafi.gain.value = TELAFI;
    sinirlayici.connect(telafi); telafi.connect(ctx.destination);
    for (const b of H.BUSLAR) bus[b.ad] = ctx.createGain();
    for (const b of H.BUSLAR) bus[b.ad].connect(b.ust ? bus[b.ust] : sinirlayici);
    uygula();
    for (const f of hazirlar) { try { f(ctx); } catch (e) { console.error(e); } }
  }

  function uygula() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const b of H.BUSLAR) {
      const k = b.ad === 'ana' ? (ayar.sessiz ? 0 : H.seviyeKazanc(ayar.seviye.ana)) : H.seviyeKazanc(ayar.seviye[b.ad]);
      bus[b.ad].gain.setTargetAtTime(k, t, 0.03);
    }
  }

  function baglam() {
    if (!ctx) {
      const Kurucu = kok.AudioContext || kok.webkitAudioContext;
      if (!Kurucu) return null;
      try { ctx = new Kurucu(); olusturulan++; } catch (e) { return null; }
      kur();
    }
    if (ctx.state !== 'running' && ctx.state !== 'closed' && !SES._arkada) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    return ctx;
  }

  // Bus düğümü (bağlam yoksa null). Kaynaklar buraya bağlanır, ctx.destination'a değil.
  // Ad yerine bir düğüm verilirse o düğüm döner (konumlu sesler kendi panner girişine bağlanır, ses/konum.js).
  const busAl = ad => (!ctx ? null : ad && typeof ad === 'object' && typeof ad.connect === 'function' ? ad : bus[ad] || bus.efekt);

  // Kısa bip/ton: eski tone() ile aynı ses (aynı dalga, seviye, sönüm), yalnız hedefi bus.
  function tone(freqs, dur, type = 'square', vol = 0.08, busAd = 'efekt') {
    const a = baglam(); if (!a) return;
    const t = a.currentTime, gn = a.createGain();
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur); gn.connect(busAl(busAd));
    for (const f of freqs) { const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gn); o.start(t); o.stop(t + dur); }
  }

  // Kısa gürültü patlaması (vuruş, çarpma, düşme): eski noise() ile aynı ses.
  // Eskiden her çağrı yeni bir tampon üretip Math.random ile dolduruyordu (M16 saniyede ~10 kez, bomba ~53.000 örnek).
  // Şimdi ortak tamponun rastgele bir yerinden çalar; aynı (1 - t)^2 sönüm kazanç eğrisiyle uygulanır.
  const ZARF = H.gurultuZarfi(64), zarf = new Float32Array(ZARF.length);
  function noise(dur, vol = 0.3, busAd = 'efekt') {
    const a = baglam(); if (!a || !(dur > 0)) return;
    const tampon = gurultuTamponu(), t = a.currentTime;
    const s = a.createBufferSource(), gn = a.createGain(), f = a.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 700; s.buffer = tampon;
    for (let i = 0; i < ZARF.length; i++) zarf[i] = ZARF[i] * vol;
    gn.gain.setValueCurveAtTime(zarf, t, dur);
    const bas = H.gurultuBaslangic(tampon.duration, dur, Math.random());
    if (dur > tampon.duration) s.loop = true;
    s.connect(f); f.connect(gn); gn.connect(busAl(busAd));
    s.start(t, bas); s.stop(t + dur);
  }

  let gurTampon = null;
  // Ortak 2 sn beyaz gürültü (motor, lastik, radyo davulları aynı tamponu kullanır).
  function gurultuTamponu() {
    const a = baglam(); if (!a) return null;
    if (!gurTampon) {
      gurTampon = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = gurTampon.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return gurTampon;
  }

  const SES = {
    baglam,
    bus: busAl,
    tone, noise, gurultuTamponu,
    // Bağlam açıldığında çağrılır (hemen, açıksa). Uyarlayıcı eski AC adını böyle kurar.
    hazir(f) { hazirlar.push(f); if (ctx) f(ctx); },
    ayar: () => JSON.parse(JSON.stringify(ayar)),
    secenek: k => ayar[k],   // kopyalamadan tek seçenek (her karede okunanlar için)
    // Ayarı kısmen değiştirir: { seviye: { muzik: 0.5 } } yalnız müziği değiştirir.
    ayarla(yeni) {
      const m = SES.ayar();
      if (yeni && typeof yeni === 'object') {
        if (yeni.seviye && typeof yeni.seviye === 'object') Object.assign(m.seviye, yeni.seviye);
        for (const k of Object.keys(yeni)) if (k !== 'seviye') m[k] = yeni[k];
      }
      ayar = H.ayarTemizle(m); uygula(); return SES.ayar();
    },
    // Grafiğe girmeyen kaynakların (kovalamaca şarkısı, YouTube) ses seviyesine uygulayacağı çarpan; sekme arkadayken 0.
    kazanc: ad => (SES._arkada ? 0 : H.etkinKazanc(ayar, ad)),
    // Test ve inceleme için: bus düğümleri ve sınırlayıcı.
    dugum: ad => (ad === 'sinirlayici' ? sinirlayici : ad === 'telafi' ? telafi : bus[ad] || null),
    durum: () => ({
      baglam: ctx ? ctx.state : 'yok', olusturulan,
      buslar: H.BUSLAR.map(b => ({ ad: b.ad, ust: b.ust || 'sinirlayici', kazanc: bus[b.ad] ? +bus[b.ad].gain.value.toFixed(3) : null })),
      sinirlayici: sinirlayici ? { esik: ESIK, oran: ORAN, telafi: +TELAFI.toFixed(4) } : null,
    }),
    _arkada: false,
  };
  // Sekme arka plana geçince bağlam askıya alınır: ses çalmaz, işlemci harcanmaz. Askıdayken bağlamın saati durur,
  // böylece radyonun önden planlama saati de kaymaz (eskiden arka planda yavaşlayan zamanlayıcı dönüşte notaları üst üste yığıyordu).
  // Sekme dönünce sürdürülür. Ayar: arkaPlanSustur (S2'de menüden).
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      if (ayar.arkaPlanSustur && ctx.state === 'running') { SES._arkada = true; const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); }
    } else if (SES._arkada) { SES._arkada = false; const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  });

  kok.SES = SES;
})(window);
