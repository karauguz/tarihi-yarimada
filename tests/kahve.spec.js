// Kahvehane: ?kahve=deneme ile sunucu yerine tarayıcıdaki masalar ve müdavim botlar kullanılır.
// Akış: kahveye yürü → T ile salon → boş sandalyeye otur → müdavimler oturur, oyun kendiliğinden başlar →
// oyunu sonuna dek oyna (oyuncunun hamlelerini de bot seçer) → sonuç paneli ve ödül → kalk.
const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });
let page, hatalar = [];
const YOKSAY = [/favicon/i, /Failed to load resource/i, /pointer ?lock/i, /AudioContext/i, /GPU stall|GL Driver Message|WebGL/i, /fonts\.googleapis/i];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !YOKSAY.some(r => r.test(m.text()))) hatalar.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.goto('/?kahve=deneme');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { Storage.prototype.setItem = function () {}; startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => MODE === 'world' && window.KAHVE, null, { timeout: 240000 });
  // başsız tarayıcıda yazılımla çizilen kare çok yavaş: çizim döngüsü durur, masayı test ilerletir
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; update(0.033); });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

// Masayı sonuna dek oynatır: sıra oyuncudaysa botun seçtiği hamleyi oyuncu adına gönderir, değilse süreyi doldurur.
const sonunaDek = id => page.evaluate(async id => {
  const m = KAHVE.YEREL.masalar.get(id), G = KAHVE_KURAL.OYUN[m.oyun];
  for (let i = 0; i < 4000 && m.st && !m.st.bitti; i++) {
    const k = G.kim(m.st);
    if (m.koltuk[k] && m.koltuk[k].id === 'ben') { const r = await KAHVE.YEREL.hamle(id, G.bot(m.st, k)); if (!r.ok) return 'reddedildi: ' + r.hata; }
    else { m.bitis = 0; KAHVE.YEREL.tik(); }
    if (i % 25 === 0) KAHVE.kare();
  }
  KAHVE.kare();
  return m.st && m.st.bitti ? 'bitti' : 'bitmedi';
}, id);

test('kahvehaneye gelince T ile salon açılır, altı masa görünür', async () => {
  await page.evaluate(() => { const p = PLACES.kahve_tahtakale; player.x = p.x; player.y = p.y; update(0.033); tKey(); });
  await expect(page.locator('#kahve .kh-salon')).toBeVisible();
  await expect(page.locator('#kahve .kh-kart')).toHaveCount(6);
  expect(await page.evaluate(() => MODE)).toBe('screen');
});

for (const [oyun, n] of [['tavla', 2], ['batak', 1], ['okey', 2]]) {
  test(`${oyun} masasına oturunca oyun kendiliğinden başlar ve sonuna dek oynanır`, async () => {
    const id = `tahtakale-${oyun}-${n}`;
    const para0 = await page.evaluate(() => state.money);
    await page.locator(`[data-otur="${id}"]`).first().dispatchEvent('click');
    await expect(page.locator(`#kahve .kh-masa[data-oyun="${oyun}"]`)).toBeVisible();
    await page.waitForFunction(id => KAHVE.C.gor.get(id).durum === 'oyun' && KAHVE.gorunum(), id, { timeout: 10000 });
    const kol = await page.evaluate(id => KAHVE.C.gor.get(id).koltuk.map(o => o && (o.bot ? 'bot' : 'insan')), id);
    expect(kol.filter(x => x === 'insan')).toHaveLength(1);
    expect(kol.every(Boolean), 'boş sandalyelere müdavim oturmalı').toBe(true);
    await page.evaluate(() => KAHVE.kare());
    expect(await page.locator('.kh-oturak').count()).toBe(kol.length);

    expect(await sonunaDek(id)).toBe('bitti');
    await expect(page.locator('.kh-katman.on .kh-sonuc li')).toHaveCount(kol.length);
    const { sira, para } = await page.evaluate(id => ({ sira: KAHVE.YEREL.masalar.get(id).st.sonuc.sira.indexOf(KAHVE.C.elK), para: state.money }), id);
    if (sira === 0) expect(para, 'birinci ödül almalı').toBeGreaterThan(para0);
    else expect(para).toBeLessThanOrEqual(para0 + 60);

    // oyun bitti: kalkınca salona dönülür
    await page.locator('.kh-katman.on [data-kalk]').dispatchEvent('click');
    await expect(page.locator('#kahve .kh-salon')).toBeVisible();
  });
}

test('oyunda Esc kalkmadan önce sorar; onaylayınca yerine çırak geçer ve masa dağılır', async () => {
  await page.locator('[data-otur="tahtakale-tavla-1"]').first().dispatchEvent('click');
  await page.waitForFunction(() => KAHVE.gorunum(), null, { timeout: 10000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('.kh-katman.on [data-onay="1"]')).toBeVisible();
  await page.locator('[data-onay="1"]').dispatchEvent('click');
  await expect(page.locator('#kahve .kh-salon')).toBeVisible();
  const d = await page.evaluate(() => KAHVE.YEREL.masalar.get('tahtakale-tavla-1'));
  expect(d.st, 'insan kalmayınca oyun kapanmalı').toBeNull();
  await page.keyboard.press('Escape');
  await expect(page.locator('#kahve')).toHaveCount(0);
  expect(await page.evaluate(() => MODE)).toBe('world');
});
