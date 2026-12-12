// Ortam yankısı (docs/tasarim/ses-plani.md, S6): dar sokak, köprü/viyadük altı, tünel.
// Darbe yanıtları (IR) dosya değil, açılışta üretilir: iki kanallı gürültü × üstel sönüm, zamanla kararan tını
// (geç yansımalar daha boğuk), başta kısa bir ön gecikme. Boyut maliyeti sıfır.
// dunya, arac ve efekt bus'ları bir gönderme kazancıyla yankıya da gider; radyo (kabinde), müzik, konuşma ve arayüz gitmez.
// İki ConvolverNode vardır: bölge değişince boştaki yeni IR'yi yükler, ıslak kazançlar 0,5 sn'de çapraz geçer.
// Oyunun global değişkenlerini okumaz: oyun SES.yanki.bolge(ad, siddet) ile bölgeyi bildirir (ses/baglanti.js).
(function (kok) {
  'use strict';
  const SES = kok.SES;
  // sure: sönüm süresi (sn, -60 dB), renk: geç yansımalardaki alçak geçiren (Hz), on: ön gecikme (sn), islak: ıslak seviye
  const BOLGELER = {
    acik: null,
    sokak: { sure: 0.45, renk: 5000, on: 0.012, islak: 0.16 },
    koprualti: { sure: 1.1, renk: 2600, on: 0.02, islak: 0.28 },
    tunel: { sure: 2.6, renk: 1500, on: 0.03, islak: 0.42 },
  };
  const GONDEREN = ['dunya', 'arac', 'efekt'];
  let kurulu = false, gonder = null, conv = [], islak = [], etkin = 0, simdiki = 'acik', siddet = 1, irler = {};

  function irUret(a, b) {
    const sr = a.sampleRate, n = Math.max(1, Math.round(sr * (b.on + b.sure))), on = Math.round(sr * b.on);
    const ir = a.createBuffer(2, n, sr);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k); let lp = 0;
      for (let i = on; i < n; i++) {
        const t = (i - on) / sr, zarf = Math.pow(10, -3 * t / b.sure);           // -60 dB'ye b.sure saniyede
        const kesim = b.renk + (16000 - b.renk) * Math.exp(-t * 6), kk = 1 - Math.exp(-2 * Math.PI * kesim / sr);
        lp += ((Math.random() * 2 - 1) - lp) * kk; d[i] = lp * zarf;
      }
    }
    return ir;
  }

  function kur() {
    const a = SES.baglam(); if (!a || kurulu) return !!a;
    kurulu = true;
    gonder = a.createGain(); gonder.gain.value = 1;
    for (const ad of GONDEREN) SES.bus(ad).connect(gonder);
    for (let i = 0; i < 2; i++) {
      const c = a.createConvolver(), g = a.createGain(); g.gain.value = 0;
      gonder.connect(c); c.connect(g); g.connect(SES.bus('ana')); conv.push(c); islak.push(g);
    }
    return true;
  }

  // Bölgeyi değiştirir. ad: 'acik' | 'sokak' | 'koprualti' | 'tunel'; siddet 0..1 ıslak seviyeyi ölçekler.
  function bolge(ad, s = 1) {
    if (!(ad in BOLGELER)) ad = 'acik';
    const a = SES.baglam(); if (!a) return;
    if (!kur()) return;
    const t = a.currentTime, B = BOLGELER[ad];
    if (ad !== simdiki) {
      if (B) {
        const yeni = 1 - etkin;
        if (!irler[ad]) irler[ad] = irUret(a, B);
        if (conv[yeni].buffer !== irler[ad]) { try { conv[yeni].buffer = irler[ad]; } catch (e) { const c = a.createConvolver(); c.buffer = irler[ad]; conv[yeni].disconnect(); gonder.connect(c); c.connect(islak[yeni]); conv[yeni] = c; } }
        islak[etkin].gain.setTargetAtTime(0, t, 0.15);
        etkin = yeni;
      } else islak[etkin].gain.setTargetAtTime(0, t, 0.2);
      simdiki = ad;
    }
    siddet = Math.max(0, Math.min(1, s));
    if (B) islak[etkin].gain.setTargetAtTime(B.islak * siddet, t, 0.15);
  }

  SES.yanki = {
    bolge, BOLGELER,
    durum: () => ({ kurulu, bolge: simdiki, siddet: +siddet.toFixed(2), islak: islak.map(g => +g.gain.value.toFixed(3)) }),
  };
})(window);
