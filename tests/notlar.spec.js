// Geliştiriciye notlar: ?notlar=deneme ile sunucu yerine yerel taklit kullanılır (üç hazır not, oyuncu giriş yapmış sayılır).
// Akış: notlar şehirde kâğıt olarak durur → yanına gelince kart açılır → not yazılır ve yapıştırılır → menüde listelenir → silinir → gizlenir.
const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });
let page, hatalar = [];
const YOKSAY = [/favicon/i, /Failed to load resource/i, /pointer ?lock/i, /AudioContext/i, /GPU stall|GL Driver Message|WebGL/i];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !YOKSAY.some(r => r.test(m.text()))) hatalar.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.goto('/?notlar=deneme');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { Storage.prototype.setItem = function () {}; startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => MODE === 'world' && window.NOTLAR, null, { timeout: 240000 });
  // başsız tarayıcıda yazılımla çizilen bir kare ~2 sn sürer: çizim döngüsü durur, oyunu test ilerletir
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

// Çizim döngüsü durdurulduğu için Playwright'ın tıklama ve yazma eylemleri (öğenin durulmasını kare sayarak bekler) hiç bitmez:
// düğmelere ve yazı alanına sayfanın içinden dokunulur.
const tikla = sec => page.evaluate(sec => document.querySelector(sec).click(), sec);
const doldur = (sec, yazi) => page.evaluate(([sec, yazi]) => { const e = document.querySelector(sec); e.value = yazi; e.dispatchEvent(new Event('input', { bubbles: true })); }, [sec, yazi]);
// oyunu n kare ilerletir; ciz=true ise son kareyi 3D olarak da çizer (kâğıtlar çizim sırasında kurulur)
const ilerlet = (n, ciz = false) => page.evaluate(async ([n, ciz]) => {
  for (let i = 0; i < n; i++) update(0.033);
  await new Promise(r => setTimeout(r, 0));                // deneme arka ucu söz (promise) ile yanıt verir
  if (ciz) render3d(0.033);
}, [n, ciz]);

test('notlar çekilir ve şehirde tek örgüde kâğıt olarak durur', async () => {
  await ilerlet(10); await ilerlet(10, true);
  const d = await page.evaluate(() => ({ not: NOTLAR.N.liste.length, mesh: !!NOTLAR.N.mesh, ornek: NOTLAR.N.mesh && NOTLAR.N.mesh.count, sahnede: NOTLAR.N.mesh && NOTLAR.N.mesh.parent === R3.scene }));
  expect(d.not, 'deneme arka ucu üç not verir').toBe(3);
  expect(d.sahnede, 'kâğıt örgüsü sahnede olmalı').toBe(true);
  expect(d.ornek, 'her not bir örnek').toBe(3);
});

test('notun yanına gelince kart açılır, uzaklaşınca kapanır', async () => {
  await page.evaluate(() => { const n = NOTLAR.N.liste.find(n => n.id === 1); player.x = n.x - 1; player.y = n.y - 1; });
  await ilerlet(12);
  const k = await page.evaluate(() => ({ acik: document.getElementById('notkart').classList.contains('on'), metin: document.querySelector('.nk-metin').textContent,
    damga: document.querySelector('.nk-damga').textContent, yanit: document.querySelector('.nk-yanit').textContent }));
  expect(k.acik, 'kart açık olmalı').toBe(true);
  expect(k.metin).toContain('paraşütle');
  expect(k.damga).toBe('SIRADA');
  expect(k.yanit).toContain('sıraya aldık');
  await page.evaluate(() => { player.x += 40; });
  await ilerlet(12);
  expect(await page.evaluate(() => document.getElementById('notkart').classList.contains('on')), 'uzaklaşınca kart kapanmalı').toBe(false);
});

test('not yazılır: kısa metin reddedilir, geçerli not durulan yere yapışır', async () => {
  await page.evaluate(() => NOTLAR.yaz());
  expect(await page.evaluate(() => MODE)).toBe('screen');
  await doldur('#notmetin', 'a');
  await tikla('[data-act="notYapistir"]');
  expect(await page.textContent('#nothata')).toContain('en az 3');
  await doldur('#notmetin', '  Tramvaya   da binebilelim <b>kalın</b>  ');
  expect(await page.textContent('#notsay')).toContain('/ 200');
  await tikla('[data-act="notYapistir"]');
  await page.waitForFunction(() => MODE === 'world');
  const d = await page.evaluate(() => { const n = NOTLAR.N.liste[0]; return { adet: NOTLAR.N.liste.length, metin: n.metin, uzak: Math.hypot(n.x - player.x, n.y - player.y), durum: n.durum }; });
  expect(d.adet).toBe(4);
  expect(d.metin, 'boşluklar teke iner').toBe('Tramvaya da binebilelim <b>kalın</b>');
  expect(d.uzak, 'not oyuncunun durduğu yerde').toBeLessThan(0.5);
  expect(d.durum).toBe('yeni');
  await ilerlet(10, true);
  expect(await page.evaluate(() => NOTLAR.N.mesh.count), 'yeni kâğıt sahneye eklenir').toBe(4);
});

test('menüde listelenir (metin HTML olarak yorumlanmaz), iki basışla silinir', async () => {
  await page.evaluate(() => openMenu('notlar'));
  const m = await page.evaluate(() => ({ satir: document.querySelectorAll('#screen .row').length, kalin: document.querySelectorAll('#screen .row b').length,
    yazi: document.querySelector('#screen .row').textContent, sil: document.querySelectorAll('[data-act="notSil"]').length }));
  expect(m.satir).toBe(4);
  expect(m.kalin, 'not metnindeki etiket işlenmemeli').toBe(0);
  expect(m.yazi).toContain('<b>kalın</b>');
  expect(m.sil, 'yalnız kendi notların silinir').toBe(2);
  await tikla('[data-act="notSil"]');
  expect(await page.evaluate(() => NOTLAR.N.liste.length), 'ilk basış silmez, onay ister').toBe(4);
  expect(await page.textContent('[data-act="notSil"][data-onay]')).toBe('EMİN MİSİN?');
  await tikla('[data-act="notSil"][data-onay]');
  await page.waitForFunction(() => NOTLAR.N.liste.length === 3);
  await page.evaluate(() => closeScreen());
});

test('notlar gizlenebilir: kâğıtlar ve kart kalkar', async () => {
  await page.evaluate(() => { const n = NOTLAR.N.liste.find(n => n.id === 3); player.x = n.x + 1; player.y = n.y + 1; });
  await ilerlet(12);
  expect(await page.evaluate(() => document.getElementById('notkart').classList.contains('on'))).toBe(true);
  await page.evaluate(() => { openMenu('notlar'); ACTS.notGoster(); closeScreen(); });
  await ilerlet(12, true);
  const d = await page.evaluate(() => ({ ornek: NOTLAR.N.mesh.count, kart: document.getElementById('notkart').classList.contains('on') }));
  expect(d.ornek).toBe(0);
  expect(d.kart).toBe(false);
});
