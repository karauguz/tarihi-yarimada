// Sokak yarışı: ?yaris=deneme ile sunucu yerine yerel taklit ve bir rakip bot kullanılır.
// Akış: ızgarada dur → yarışa yazıl → bot gelir, 12 sn geri sayım → parkur kapanır → kontrol noktalarından geç → bitiş, ödül, sonuç kartı.
// Süreler gerçek saatle (Date.now) işlediği için test ~20 sn bekler.
const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });
let page, hatalar = [];
const YOKSAY = [/favicon/i, /Failed to load resource/i, /pointer ?lock/i, /AudioContext/i, /GPU stall|GL Driver Message|WebGL/i];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !YOKSAY.some(r => r.test(m.text()))) hatalar.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.goto('/?yaris=deneme');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { Storage.prototype.setItem = function () {}; startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => MODE === 'world' && window.YARIS && YARIS.Y.hazir, null, { timeout: 240000 });
  // başsız tarayıcıda yazılımla çizilen bir kare ~2 sn sürer ve zamanlayıcıları aç bırakır: çizim döngüsü durur, oyunu test ilerletir
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

// koşul sağlanana dek oyunu gerçek zamanla ilerletir; süre sınırı yavaş CI makinesi için SURE_K katı (koşul sağlanınca hemen döner)
const SURE_K = 4;
const bekleOyun = (kosul, sn) => page.evaluate(([kosul, sn]) => new Promise((ok, red) => {
  const f = new Function('return (' + kosul + ')'), t0 = Date.now();
  const i = setInterval(() => { update(0.033); if (f()) { clearInterval(i); ok(true); } else if (Date.now() - t0 > sn * 1000) { clearInterval(i); red(new Error("zaman aşımı: " + kosul + " · " + JSON.stringify({ d: YARIS.Y.durum, y: YARIS.Y.yaris, den: YARIS.arka.yr, t: Date.now() - t0 }))); } }, 33);
}), [kosul, sn * SURE_K]);

test('iki parkur yol ağı üzerinde kurulur', async () => {
  const p = await page.evaluate(() => YARIS.PARKURLAR.map(p => ({ id: p.id, len: p.P && p.P.len, iz: p.izgara && p.izgara.length, bar: p.bariyer && p.bariyer.length })));
  for (const q of p) {
    expect(q.len, q.id + ' parkuru 1,8 km’den uzun olmalı').toBeGreaterThan(1800);
    expect(q.iz).toBe(8);
    expect(q.bar, q.id + ' yan yollarına bariyer konmalı').toBeGreaterThan(10);
  }
});

test('ızgarada duran oyuncu yarışa yazılır, rakip gelince geri sayım başlar', async () => {
  await page.evaluate(() => {
    const p = YARIS.PK.sahil, q = p.yer(p.s0 - 20), c = mkCar(q.x, q.y, Math.atan2(q.uy, q.ux), 'porsa');
    c.keep = true; cars.push(c); player.x = q.x; player.y = q.y; player.car = c; player.hidden = true; window.__yc = c;
  });
  await bekleOyun('YARIS.Y.yaris && YARIS.Y.durum==="lobi"', 5);
  expect(await page.evaluate(() => !document.getElementById('yrs').hidden), 'lobi kartı görünmeli').toBe(true);
  await bekleOyun('YARIS.Y.yaris.kalkis_ms', 6);
  expect(await page.evaluate(() => YARIS.Y.yaris.oyuncular.length)).toBe(2);
  expect(await page.evaluate(() => YARIS.kapanis()), 'kalkış kurulunca parkur kapanmalı').toEqual(['sahil']);
});

test('parkur kapanınca trafik parkurdan çekilir', async () => {
  await bekleOyun('true', 1);
  const ai = await page.evaluate(() => { const p = YARIS.PK.sahil; return cars.filter(c => c.ai && p.kenar.has(c.ai.e)).length; });
  expect(ai, 'kapalı parkurda trafik aracı kalmamalı').toBe(0);
});

test('yeşilde parkuru sürüp bitiren birinci olur ve ödül alır', async () => {
  await bekleOyun('YARIS.sunucu() > YARIS.Y.yaris.kalkis_ms + 200', 16);
  const para0 = await page.evaluate(() => state.money);
  await page.evaluate(() => {
    const p = YARIS.PK.sahil, c = window.__yc;
    for (let s = YARIS.Y.s; s < p.s1 + 10; s += 6) {
      const q = p.yer(Math.min(s, p.P.len - 1));
      c.x = q.x; c.y = q.y; c.a = Math.atan2(q.uy, q.ux); c.vx = q.ux * 40; c.vy = q.uy * 40; player.x = c.x; player.y = c.y; update(0.033);
    }
    c.vx = c.vy = 0;
  });
  await bekleOyun('YARIS.Y.sonuc', 5);
  const d = await page.evaluate(() => ({ s: YARIS.Y.sonuc, gec: YARIS.Y.gecilen, cp: YARIS.PK.sahil.cp }));
  expect(d.gec).toBe(d.cp);
  expect(d.s.sira).toBe(1);
  expect(await page.evaluate(() => state.money) - para0, 'birinciye ödül verilmeli (yolda semt keşfi de gelebilir)').toBeGreaterThanOrEqual(1000);
  await bekleOyun('!document.getElementById("yrsSonuc").hidden', 5);
  await page.evaluate(() => document.querySelector('#yrsSonuc button').click());
  expect(await page.evaluate(() => document.getElementById('yrsSonuc').hidden)).toBe(true);
});
