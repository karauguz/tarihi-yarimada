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
    SES_HIZI, dopplerOrani, cent, havaKesimi, engelEtkisi, enOnemliler, sesTavani };
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else kok.SES_HESAP = H;
})(typeof window !== 'undefined' ? window : globalThis);
