// Kovalamaca müziği (index.html, CHASE): polis peşe düşünce önce 'polis takip.mp3', bitince MEMUR çalar; liste baştan döner.
// Şarkılar telifli olduğu için depoda yok; test ses çalmaz, yalnız sırayı ve eksik dosyada atlamayı sınar.
// Kayıt yazılmaz: localStorage / sessionStorage yazımı sayfa betiklerinden önce etkisiz kılınır.
const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });
let page;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('dialog', d => d.dismiss());
  await page.addInitScript(() => { const bos = function () {}; Storage.prototype.setItem = bos; Storage.prototype.removeItem = bos; Storage.prototype.clear = bos; });
  // jenerik dosyası yokmuş gibi davran: oyun onu atlayıp MEMUR'a geçmeli
  await page.route('**/polis%20takip.mp3', r => r.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => MODE === 'world' && typeof CHASE !== 'undefined' && CHASE.el, null, { timeout: 240000, polling: 200 });
});
test.afterAll(async () => { await page.close(); });

test('liste sırası: önce polis takip, sonra MEMUR', async () => {
  const L = await page.evaluate(() => CHASE_LIST);
  expect(L[0]).toBe('polis takip.mp3');
  expect(L[L.length - 1]).toMatch(/MEMUR/);
});

test('jenerik dosyası yoksa atlanır, MEMUR ile başlar', async () => {
  await page.waitForFunction(() => CHASE.yok.has(0), null, { timeout: 60000, polling: 200 });
  const r = await page.evaluate(() => ({ i: CHASE.i, dosya: decodeURI(CHASE.el.src.split('/').pop()) }));
  expect(r.i).toBe(1);
  expect(r.dosya).toMatch(/MEMUR/);
});

test('parça bitince sıradaki çalar: jenerik → MEMUR → jenerik', async () => {
  const r = await page.evaluate(() => {
    const a = CHASE.el, ad = () => decodeURI(a.src.split('/').pop());
    CHASE.yok.clear(); chaseTrack(0, false);
    const ilk = ad();
    a.dispatchEvent(new Event('ended')); const ikinci = ad();
    a.dispatchEvent(new Event('ended')); const ucuncu = ad();
    return [ilk, ikinci, ucuncu];
  });
  expect(r[0]).toBe('polis takip.mp3');
  expect(r[1]).toMatch(/MEMUR/);
  expect(r[2]).toBe('polis takip.mp3');
});
