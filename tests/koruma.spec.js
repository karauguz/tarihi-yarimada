// Koruma testleri (Faz 0): mevcut özelliklerin sonraki fazlarda bozulmadığını gösteren ek denetimler.
// Mevcut testlere dokunulmadan ayrı dosyada durur. Oyun bir kez açılır, testler aynı sayfada sırayla çalışır.
// Kayıt yazılmaz: localStorage / sessionStorage yazımı sayfa betiklerinden ÖNCE etkisiz kılınır (duman testi bunu
// başlık ekranından sonra yapar; burada açılıştaki yazmalar da engellenir). Tarayıcı profili boştur, giriş yoktur.
const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });
let page, hatalar = [];
const YOKSAY = [/favicon/i, /Failed to load resource/i, /pointer ?lock/i, /AudioContext/i, /GPU stall|GL Driver Message|WebGL/i];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !YOKSAY.some(r => r.test(m.text()))) hatalar.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.addInitScript(() => { const bos = function () {}; Storage.prototype.setItem = bos; Storage.prototype.removeItem = bos; Storage.prototype.clear = bos; });
  await page.goto('/');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => MODE === 'world' && typeof R3 !== 'undefined' && R3 && R3.player, null, { timeout: 240000 });
  // başsız tarayıcıda yazılımla çizilen bir kare ~2 sn sürer: çizim döngüsü durur, oyunu test ilerletir (yarış ve not testleri gibi)
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

// Oyuncuyu bir yere ışınlar, çevresindeki 3D döşemeleri kurar ve birkaç kare çizer.
const isinla = (enlem, boylam) => page.evaluate(([la, lo]) => {
  if (player.car) { player.car = null; player.hidden = false; }
  const [x, y] = freeSpot(...P(la, lo), 1.2); player.x = x; player.y = y; CX = BX = VX = x; CY = BY = VY = y;
  for (let i = 0; i < 12; i++) tiles3(x, y, true);
  for (let i = 0; i < 3; i++) { update(0.033); render3d(0.033); }
  const k = Math.min(THh - 1, Math.floor(y / TS)) * TW + Math.min(TW - 1, Math.floor(x / TS));
  return { x, y, zemin: !!R3.ground[k], bina: R3.bld[k] !== undefined, binaOrgusu: !!R3.bld[k], dosemeSayisi: Object.keys(R3.ground).length };
}, [enlem, boylam]);

test('bölgeler: Levent, Maslak ve Kadıköy\'e gidilince döşemeler kurulur, hata çıkmaz', async () => {
  for (const [ad, la, lo] of [['Levent', 41.0812, 29.0108], ['Maslak', 41.1090, 29.0205], ['Kadıköy', 40.9910, 29.0260]]) {
    const r = await isinla(la, lo);
    expect(r.x > 0 && r.y > 0, ad + ' haritanın içinde olmalı').toBe(true);
    expect(r.zemin, ad + ': oyuncunun döşemesinde zemin kurulmalı').toBe(true);
    expect(r.bina, ad + ': oyuncunun döşemesinde bina kurulumu bitmeli').toBe(true);
    expect(r.binaOrgusu, ad + ': döşemede bina örgüsü olmalı (semtte bina var)').toBe(true);
    expect(r.dosemeSayisi, ad + ': çevrede birden çok döşeme').toBeGreaterThan(4);
  }
});

test('gökdelenler 42 m sınırına takılmaz: en yüksek bina gerçek boyunda kurulur', async () => {
  const r = await page.evaluate(() => {
    // haritadaki en yüksek gövde (kule, minare ve simge modelleri dışında: OSM'den gelen bina kutusu)
    let en = null, h = 0;
    for (const s of STATIC) for (const p of s.parts) if (p.t === 'box' && !p.z0 && p.h > h) { h = p.h; en = s; }
    const x = (en.x0 + en.x1) / 2, y = (en.y0 + en.y1) / 2;
    player.x = x + 30; player.y = y + 30;
    for (let i = 0; i < 12; i++) tiles3(x, y, true);
    const k = Math.min(THh - 1, Math.floor(y / TS)) * TW + Math.min(TW - 1, Math.floor(x / TS)), m = R3.bld[k];
    let tepe = 0; if (m) { m.geometry.computeBoundingBox(); tepe = m.geometry.boundingBox.max.y; }
    return { h, tepe, x, y };
  });
  expect(r.h, 'veride 100 m\'yi aşan bina olmalı (Levent–Maslak plazaları)').toBeGreaterThan(100);
  expect(r.tepe, '3D örgüde bina 42 m\'de kesilmemeli').toBeGreaterThan(100);
});

test('vapurlar hatlarında ilerler', async () => {
  const r = await page.evaluate(() => {
    const once = ferries.map(f => [f.x, f.y]);
    for (let i = 0; i < 600; i++) update(0.033);   // 20 sn: iskelede bekleme 8 sn
    return { sayi: ferries.length, yol: ferries.map((f, i) => Math.hypot(f.x - once[i][0], f.y - once[i][1])) };
  });
  expect(r.sayi, 'dört vapur hattı').toBeGreaterThanOrEqual(4);
  for (const [i, d] of r.yol.entries()) expect(d, i + '. vapur yer değiştirmeli').toBeGreaterThan(10);
});

// GEÇİCİ uyumluluk testi (Faz 0 → Faz 2): bugünkü çevrimdışı istemci ekonomisinin (state.money) bozulmadığını gösterir.
// İstemci ekonomisinin kalıcı olacağı anlamına GELMEZ. Faz 2'de (docs/tasarim/faz2-ekonomi-otoritesi.md) şu testle
// değiştirilecek: "balık satışı sunucu defterine yazılır, istemcide state.money'yi değiştirmek cüzdanı değiştirmez".
test('GEÇİCİ uyumluluk: balık-ekmek teknesine giren oyuncunun balığı satılır, cep parası artar', async () => {
  const r = await page.evaluate(() => {
    const B = PLACES.balikci;
    player.x = B.x + 40; player.y = B.y; for (let i = 0; i < 5; i++) update(0.033);   // halkanın dışından başla
    state.sokak = state.sokak || { balik: {}, su: 0, simit: 0 };
    state.sokak.balik = { hamsi: 2, levrek: 1 };                                      // 2×₺4 + 1×₺45 = ₺53
    const once = state.money;
    player.x = B.x; player.y = B.y; for (let i = 0; i < 5; i++) update(0.033);
    return { artis: state.money - once, kalan: Object.values(state.sokak.balik).reduce((a, v) => a + v, 0) };
  });
  expect(r.artis, 'Eminönü teknesi balığı liste fiyatından alır (₺53)').toBe(53);
  expect(r.kalan, 'satılan balık çantadan çıkar').toBe(0);
});
