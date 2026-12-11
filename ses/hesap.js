// Ses hesapları: tarayıcıya ve oyuna bağlı olmayan saf işlevler (docs/tasarim/ses-plani.md, S1).
// Tarayıcıda klasik betik olarak window.SES_HESAP'ı kurar; Node'da module.exports ile yüklenir (tools/test/ses.js).
// ES modüllerine geçilince yalnız en alttaki dışa aktarma değişir.
(function (kok) {
  'use strict';

  // Kategori bus'ları. Hepsi 'ana'ya bağlanır; ana sınırlayıcıdan geçip hoparlöre gider.
  // etiket: ses ayarları menüsünde (S2) görünen ad.
  const BUSLAR = [
    { ad: 'ana', ust: null, etiket: 'Ana ses' },
    { ad: 'efekt', ust: 'ana', etiket: 'Efektler' },        // tone/noise, silah, çarpma
    { ad: 'arac', ust: 'ana', etiket: 'Araç' },             // oyuncunun motoru, lastik, korna
    { ad: 'dunya', ust: 'ana', etiket: 'Dünya' },           // siren, trafik, helikopter, vapur (S3'te konumsal)
    { ad: 'ortam', ust: 'ana', etiket: 'Ortam' },           // şehir uğultusu, deniz, martı (S7)
    { ad: 'radyo', ust: 'ana', etiket: 'Radyo' },
    { ad: 'muzik', ust: 'ana', etiket: 'Müzik' },           // kovalamaca, sinema müziği
    { ad: 'konusma', ust: 'ana', etiket: 'Konuşma' },       // sinema seslendirmesi
    { ad: 'arayuz', ust: 'ana', etiket: 'Arayüz' },         // para, görev, menü sesleri
  ];
  const BUS_ADLARI = BUSLAR.map(b => b.ad);

  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // Ayar kaydırıcısı (0..1) → kazanç. Kulak seviyeyi logaritmik duyar; kare eğri kaydırıcıyı eşit adımlı hissettirir.
  function seviyeKazanc(v) {
    v = +v;
    if (!(v > 0)) return 0;
    v = Math.min(1, v);
    return v * v;
  }

  const VARSAYILAN_AYAR = () => ({
    seviye: Object.fromEntries(BUS_ADLARI.map(ad => [ad, 1])),
    sessiz: false,
    arkaPlanSustur: true,
    kovalamacaMuzigi: true,
    motorModeli: true,      // oyuncunun motoru fiziksel modelle (S5); false: bugünkü sentez
  });

  // Kayıttan okunan ayarı doğrular: bilinmeyen alanlar atılır, sayılar 0..1'e sıkıştırılır, bozuk değer varsayılana döner.
  function ayarTemizle(ham) {
    const a = VARSAYILAN_AYAR();
    if (!ham || typeof ham !== 'object') return a;
    if (ham.seviye && typeof ham.seviye === 'object')
      for (const ad of BUS_ADLARI) {
        const v = ham.seviye[ad];
        if (typeof v === 'number' && isFinite(v)) a.seviye[ad] = sinirla(v, 0, 1);
      }
    for (const k of ['sessiz', 'arkaPlanSustur', 'kovalamacaMuzigi', 'motorModeli'])
      if (typeof ham[k] === 'boolean') a[k] = ham[k];
    return a;
  }

  // Bir bus'tan çıkan sesin hoparlöre ulaşan toplam kazancı (üst bus'larla çarpılarak).
  // Web Audio grafiğine girmeyen kaynaklar (kovalamaca şarkısı, YouTube) bu çarpanı kendi ses seviyelerine uygular.
  function etkinKazanc(ayar, ad) {
    if (!ayar || ayar.sessiz) return 0;
    let k = 1, b = BUSLAR.find(x => x.ad === ad), adim = 0;
    while (b && adim++ < 16) { k *= seviyeKazanc(ayar.seviye[b.ad]); b = b.ust ? BUSLAR.find(x => x.ad === b.ust) : null; }
    return k;
  }

  // noise() zarfı: eski sürümde tamponun içine yazılan (1 - t)^2 sönümü, ortak gürültü tamponuyla kazanç eğrisi olarak uygulanır.
  function gurultuZarfi(n) {
    n = Math.max(2, n | 0);
    const z = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1); z[i] = (1 - x) * (1 - x); }
    return z;
  }

  // Ortak gürültü tamponunda rastgele başlangıç: ses tamponun sonunu aşmasın (aşacaksa baştan başlar ve döngü kullanılır).
  function gurultuBaslangic(tamponSn, sureSn, r) {
    const bos = tamponSn - sureSn;
    return bos > 0 ? sinirla(r, 0, 1) * bos : 0;
  }

  // ---------------------------------------------------------------- konumsal ses (S3)
  const SES_HIZI = 343;   // m/sn

  // Doppler oranı: yaklaşan kaynak (radyal hız eksi) tiz, uzaklaşan pes duyulur. Kare aralığı oynayınca titremesin diye sınırlı.
  function dopplerOrani(vRadyal, sinir = 0.15) {
    const v = +vRadyal; if (!isFinite(v)) return 1;
    return sinirla(SES_HIZI / Math.max(1, SES_HIZI + v), 1 - sinir, 1 + sinir);
  }
  // Oran → cent (detune için).
  const cent = oran => 1200 * Math.log2(oran);

  // Hava emilimi: uzaktaki ses boğuk gelir. Mesafeye göre alçak geçiren kesim frekansı (Hz).
  function havaKesimi(d) {
    d = Math.max(0, +d || 0);
    return 1200 + 18800 / (1 + d / 60);
  }

  // Engelleme: dinleyici ile kaynak arasındaki bina payı (0 açık .. 1 tam arkada) → alçak geçiren kesimi ve kazanç.
  // Kesim logaritmik iner (20 kHz → 700 Hz); kazanç en çok ≈ -7 dB düşer (bina arkasındaki siren boğuk ama duyulur).
  const ENGEL_KESIM = 700, ENGEL_KISMA = 0.55;
  function engelEtkisi(o) {
    o = sinirla(+o || 0, 0, 1);
    return { kesim: 20000 * Math.pow(ENGEL_KESIM / 20000, o), kazanc: 1 - ENGEL_KISMA * o };
  }

  // Lastik sesi karışımı (ses/lastik.js). tur: 'fren' (kilitli tekerlek), 'kayma' (yanlama), 'el' (el freni), 'patinaj'
  // (tam gazda yerinde dönen teker); kayma 0..1, hiz m/sn. Dönüş: cıyaklama (tonlu, titrek), hışırtı (geniş bant sürtünme),
  // gürleme (alçak, patinajda) seviyeleri ve cıyaklamanın temel frekansı (Hz). Cıyaklama hızla biraz tizleşir; motosiklette
  // lastik dar, daha tiz ve kısık.
  const LASTIK = {
    fren: { c: 0.9, h: 0.55, g: 0.15, f: 720 },
    kayma: { c: 1.0, h: 0.45, g: 0.1, f: 860 },
    el: { c: 0.85, h: 0.6, g: 0.2, f: 780 },
    patinaj: { c: 0.55, h: 0.8, g: 0.9, f: 980 },
  };
  // Zemin (zemin.js malzemeleri, ses/baglanti.js zeminTuru): c/h/g cıyaklama, hışırtı, gürleme çarpanı, f perde çarpanı;
  // y yuvarlanma uğultusu ve t taş tıkırtısı (kaymasa da, hızla). Taş döşemede lastik sürekli tutup kayamaz: cıyaklama
  // kısık ve kesik, gürleme ve uğultu baskın. Çimde cıyaklama yok, hışırtı ve gürleme var. Asfaltta eski karışımın aynısı.
  const ZEMIN_LASTIK = {
    asfalt: { c: 1, h: 1, g: 1, f: 1, y: 0, t: 0 },
    beton: { c: 1, h: 1.1, g: 1, f: 1.06, y: 0.12, t: 0 },
    kilit: { c: 0.75, h: 1.15, g: 1.2, f: 0.97, y: 0.45, t: 0.35 },
    tas: { c: 0.6, h: 1.2, g: 1.4, f: 0.95, y: 0.65, t: 0.5 },
    arnavut: { c: 0.4, h: 1.3, g: 1.7, f: 0.92, y: 1, t: 1 },
    cim: { c: 0, h: 0.7, g: 1.3, f: 1, y: 0.35, t: 0 },
  };
  const ZEMINLER = Object.keys(ZEMIN_LASTIK);
  function lastikKarisimi(tur, kayma, hiz, moto, zemin) {
    const L = LASTIK[tur] || LASTIK.kayma, Z = ZEMIN_LASTIK[zemin] || ZEMIN_LASTIK.asfalt;
    const k = sinirla(+kayma || 0, 0, 1), v = sinirla((+hiz || 0) / 30, 0, 1), m = moto ? 0.6 : 1;
    // kayma eşiği yumuşak başlar: 0,4'lük ani girişte ses sıçramasın diye kare kök değil, düzgün eğri
    const e = k * k * (3 - 2 * k);
    return { ciyak: L.c * Z.c * e * m, hisirti: L.h * Z.h * e * m, gurleme: L.g * Z.g * e * m, f0: L.f * Z.f * (0.92 + 0.16 * v) * (moto ? 1.35 : 1) };
  }
  // Yuvarlanma: kaymadan giderken zeminin sesi. Dönüş: uğultu (alçak, tümsekli) ve tıkırtı (taş darbeleri) seviyeleri 0..1,
  // uğultunun merkez frekansı f (Hz) ve tümsek/darbe sıklığı çarpanı oran (taş aralığı sabit: hızla orantılı).
  // Yürüme hızının altında duyulmaz; tıkırtı yavaşta belirgin, hızlandıkça uğultuya karışır.
  function yuvarlanma(zemin, hiz, moto) {
    const Z = ZEMIN_LASTIK[zemin] || ZEMIN_LASTIK.asfalt, v = Math.max(0, +hiz || 0), m = moto ? 0.6 : 1;
    const e = sinirla((v - 0.5) / 3.5, 0, 1), giris = e * e * (3 - 2 * e), s = Math.sqrt(sinirla(v / 25, 0, 1));
    return {
      ugultu: Z.y * giris * (0.35 + 0.65 * s) * m,
      tikirti: Z.t * giris * (1 - 0.55 * sinirla(v / 30, 0, 1)) * m,
      f: 70 + 4.5 * Math.min(v, 40),
      oran: sinirla(v / 6, 0.2, 4),
    };
  }

  // Yeni sürüş modelinde (surus.js aracDurum: kaymaOn, kaymaArka derece) lastik sesi kayma açısından: lastik tutuşun tepesine
  // (tepe açısı) yaklaşınca hafif, tepeyi geçince (gerçek kayma) güçlü cıyaklar. Ön lastik virajda tepeye kadar zorlanır
  // (direksiyon sınırı onu orada tutar): orada yalnız hafif bir ses; arkanın kayması (savrulma) asıl cıyaklamadır.
  // Fren kilidi, el freni ve patinaj skidTick'ten (eskiKayma, eskiTur) gelir; ikisinden büyüğü çalar.
  // Açılar yoksa (eski model) eskiKayma ve eskiTur olduğu gibi döner.
  const KAYMA_ON = { bas: 0.85, tam: 1.85, kat: 0.8 }, KAYMA_ARKA = { bas: 0.9, tam: 1.9, kat: 1 };
  function kaymaSesi(on, arka, tepe, hiz, eskiKayma, eskiTur) {
    const k0 = Number.isFinite(eskiKayma) ? sinirla(eskiKayma, 0, 1) : 0, tur0 = k0 > 0 ? eskiTur || null : null;
    if (!Number.isFinite(on) || !Number.isFinite(arka) || !(tepe > 0)) return { kayma: k0, tur: tur0 };
    const v = Number.isFinite(hiz) ? hiz : 0, hk = sinirla((v - 2) / 4, 0, 1);
    const p = (a, K) => K.kat * sinirla((Math.abs(a) / tepe - K.bas) / (K.tam - K.bas), 0, 1);
    const k = hk * Math.max(p(on, KAYMA_ON), p(arka, KAYMA_ARKA));
    return k > k0 ? { kayma: k, tur: 'kayma' } : { kayma: k0, tur: tur0 };
  }

  // Otomatik şanzımanın ilk sürümü. Oyunda artık kullanılmaz: aynı algoritma ve sabitlerle surus.js'e taşındı (SURUS.sanziman,
  // vitesDizisi, sanziman) ve sürüşün tek şanzımanı oldu; motor sesi devri aracDurum'dan okur. Burada Node testleriyle kalır.
  // Oyunda araçlar gerçeğinden ~2,5 kat hızlı ivmelenir (Egeya 10 sn'de son hıza); gerçek vites oranları burada her
  // 1–1,5 sn'de bir vites değiştirir. Bunun yerine dizi aracın kendi tam gaz hız-zaman eğrisinden kurulur: ikinci vitesten
  // sonra her vites bir öncekinden VITES_UZAMA kat uzun sürer (gerçek arabada da üst vitesler uzundur); birinci vites
  // ikinciden VITES_BIR kat uzun (yoksa kalkışta ivme yüksek olduğundan 1→2 büyütmesinde devir 0,4'e çöker, motor boğulur gibi);
  // en kısa vites en az VITES_EN_KISA sn, sığmazsa vites sayısı azalır (en az 3). Sonuç: büyütmeden sonra devir ≈ 0,55, 0,65,
  // 0,7, 0,8 (gerçek oranlara yakın). Dönüş: her vitesin kırmızı çizgi hızı (m/sn), artan; sonuncusu azami hız.
  // ivme: hız (m/sn) → tam gaz ivmesi (m/sn²).
  const VITES_UZAMA = 1.4, VITES_BIR = 1.3, VITES_EN_KISA = 1.3, VITES_TAM_GAZ = 0.92;
  function vitesOranlari(ivme, top, enFazla) {
    const dt = 0.02, hizlar = [0];
    let v = 0, t = 0;
    while (v < 0.95 * top && t < 60) { v += Math.max(0, ivme(v)) * dt; t += dt; hizlar.push(v); }
    const w = k => k === 0 ? VITES_BIR : Math.pow(VITES_UZAMA, k - 1);   // vites süresi payı (en kısası ikinci vites, 1)
    const pay = n => { let s = 0; for (let k = 0; k < n; k++) s += w(k); return s; };
    let n = Math.max(1, enFazla | 0);
    while (n > 3 && t / pay(n) < VITES_EN_KISA) n--;
    const d0 = t / pay(n), vg = [];
    let tk = 0;
    for (let k = 0; k < n - 1; k++) {
      tk += d0 * w(k);
      const vs = hizlar[Math.min(hizlar.length - 1, Math.round(tk / dt))] / VITES_TAM_GAZ;
      vg.push(Math.min(top * 0.98, Math.max(vs, (vg[k - 1] || 0) + 0.5)));
    }
    vg.push(top);
    return vg;
  }

  // Şanzımanın bir adımı. d: araç başına durum ({vites, bekle, gazS, gecis}; ilk çağrıda boş nesne olabilir),
  // g: {hiz (ileri, m/sn), gaz 0..1, dt sn, vg (vitesOranlari)}. d'yi günceller, hedef devri döndürür (0,08 rölanti, 1 kırmızı çizgi).
  // Klavyede gaz ya 0 ya 1: büyütme eşiği anlık tuşa değil yumuşatılmış gaza (gazS) bakar, kısa basıp bırakmak vitesi oynatmaz.
  // Büyütme: tam gazda devir 0,92'de, gazsızda 0,56'da (gaz bırakınca bir saniye içinde bir üst vites, gerçek otomatikler gibi;
  // ara gazda eşik gazın karesiyle iner, şehirde düşük devirde gidilir). Küçültme: devir 0,26'nın altına inince (devir vites
  // oranı kadar, ≈ 0,3–0,45'e çıkar, büyütme eşiğinin altında kalır: vites avı yok) ya da gaz uzun süre tam basılı ve devir çok
  // düşükse (kickdown). Her değişimden sonra 1 sn yeni değişim yok.
  function vitesAdimi(d, g) {
    const vg = g.vg, n = vg.length, dt = sinirla(+g.dt || 0, 0, 0.1), gaz = sinirla(+g.gaz || 0, 0, 1), hiz = Math.abs(+g.hiz || 0);
    if (!isFinite(d.gazS)) d.gazS = gaz;
    d.gazS += (gaz - d.gazS) * (1 - Math.exp(-dt / (gaz > d.gazS ? 0.35 : 0.9)));
    d.bekle = Math.max(0, (d.bekle || 0) - dt);
    d.gecis = Math.max(0, (d.gecis || 0) - dt);
    let v = sinirla(d.vites | 0, 0, n - 1);
    const dv = k => hiz / vg[k];
    if (hiz < 0.6) v = 0;
    else if (!d.bekle) {
      if (v < n - 1 && dv(v) > 0.56 + 0.36 * d.gazS * d.gazS) { v++; d.bekle = 1; if (gaz > 0.2) d.gecis = 0.15; }
      else if (v > 0 && (dv(v) < 0.26 || d.gazS > 0.9 && gaz > 0.5 && dv(v) < 0.33 && dv(v - 1) < 0.7)) { v--; d.bekle = 1; }
    }
    d.vites = v;
    return Math.min(1, Math.max(0.08 + 0.07 * sinirla(hiz / 3, 0, 1) + (v === 0 ? gaz * 0.3 : 0), dv(v)));
  }

  // Adaylar arasından puanı en yüksek n tanesi (eşitlikte sıra korunur). puan: aday → sayı (yüksek = önemli).
  function enOnemliler(adaylar, n, puan) {
    return adaylar.map((a, i) => [a, puan(a), i]).filter(x => isFinite(x[1]))
      .sort((p, q) => q[1] - p[1] || p[2] - q[2]).slice(0, Math.max(0, n | 0)).map(x => x[0]);
  }

  // Kalite kademesine (kalite.js: 0 DÜŞÜK, 1 ORTA, 2 YÜKSEK) göre ses sayısı tavanları ve panlama.
  function sesTavani(kalite) {
    const k = sinirla(kalite | 0, 0, 2);
    return {
      tekSefer: [8, 12, 16][k],      // aynı anda çalan konumlu tek seferlik ses (silah, patlama, zil)
      siren: [1, 2, 3][k], heli: [1, 2, 2][k], vapur: [1, 2, 2][k], trafik: [2, 4, 6][k],
      panlama: k >= 2 ? 'HRTF' : 'equalpower',
      yanki: k >= 1,
      motor: k >= 1 ? 'model' : 'pismis',   // oyuncu motoru: gerçek zamanlı fiziksel model ya da pişirilmiş döngü
      engel: k >= 1,                         // bina arkasındaki kaynak boğuklaşır (çarpışma ızgarasında örnekleme)
    };
  }

  const H = { BUSLAR, BUS_ADLARI, seviyeKazanc, VARSAYILAN_AYAR, ayarTemizle, etkinKazanc, gurultuZarfi, gurultuBaslangic,
    SES_HIZI, dopplerOrani, cent, havaKesimi, engelEtkisi, lastikKarisimi, ZEMINLER, yuvarlanma, kaymaSesi, vitesOranlari, vitesAdimi, enOnemliler, sesTavani };
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else kok.SES_HESAP = H;
})(typeof window !== 'undefined' ? window : globalThis);
