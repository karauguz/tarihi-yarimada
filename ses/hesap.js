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

  const H = { BUSLAR, BUS_ADLARI, seviyeKazanc, VARSAYILAN_AYAR, ayarTemizle, etkinKazanc, gurultuZarfi, gurultuBaslangic };
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else kok.SES_HESAP = H;
})(typeof window !== 'undefined' ? window : globalThis);
