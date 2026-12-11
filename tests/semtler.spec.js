// İstanbul propları (semtler.js): modeller yüklenir, kuralla şehre yerleşir, anıtlar gerçek yerinde durur.
// Akış: oyun açılır → assets/istanbul.json okunur → yerleşim bir kez çalışır → Sultanahmet'e gidilince çevre dolar ve çizilir.
// Kayıt yazılmaz: localStorage / sessionStorage yazımı sayfa betiklerinden önce etkisiz kılınır.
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
  // başsız tarayıcıda yazılımla çizilen bir kare ~2 sn sürer: çizim döngüsü durur, oyunu test ilerletir
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  // yerleşim donatı modelleri inince bir kez çalışır; kıyı kuralı kara maskesini (ilk oyun adımında kurulur) bekler
  await page.evaluate(() => { for (let i = 0; i < 3; i++) update(0.033); });
  await page.waitForFunction(() => window.SEMTLER && SEMTLER.kiyi > 0, null, { timeout: 240000 });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

test('İstanbul modelleri yüklenir ve kuralla şehre yerleşir', async () => {
  const r = await page.evaluate(() => {
    const say = {}; for (const c of DONATI.IZG.values()) for (const p of c) say[p.t] = (say[p.t] || 0) + 1;
    for (const p of DONATI.UZAK) say[p.t] = (say[p.t] || 0) + 1;
    return { model: Object.keys(DONATI.MOD).filter(k => DONATI.MOD[k].s).length, konan: SEMTLER.say, kiyi: SEMTLER.kiyi, say };
  });
  expect(r.model, 'assets/istanbul.json modelleri').toBeGreaterThanOrEqual(84);
  expect(r.konan, 'kuralla konan nesne').toBeGreaterThan(8000);
  expect(r.kiyi, 'rıhtım noktası').toBeGreaterThan(500);
  // her kural grubundan birer tür: yol kenarı, dar sokak ipi, çarşı, meyhane sokağı, cami çevresi, kıyı
  for (const t of ['kedi', 'taksi_duragi', 'camasir_ipi', 'baharat_tezgahi', 'bar_masasi', 'sadirvan', 'oltaci', 'iskele_tabelasi'])
    expect(r.say[t] || 0, t + ' şehirde olmalı').toBeGreaterThan(0);
});

test('anıtlar gerçek yerinde durur, kaidelerine çarpılır, eski kayıtları gizlenir', async () => {
  const r = await page.evaluate(() => {
    const hepsi = [...DONATI.IZG.values()].flat().concat(DONATI.UZAK);
    const uzaklik = (t, la, lo) => { const p = P(la, lo); let eu = 1e9; for (const q of hepsi) if (q.t === t) eu = Math.min(eu, Math.hypot(q.x - p[0], q.y - p[1])); return eu; };
    const d = {};
    for (const [t, la, lo] of [['dikilitas', 41.00593, 28.97540], ['orme_dikilitas', 41.00541, 28.97484], ['yilanli_sutun', 41.00566, 28.97511], ['cemberlitas', 41.00855, 28.97128],
      ['beyazit_kulesi', 41.01279, 28.96490], ['dolmabahce_saat_kulesi', 41.03766, 28.99636], ['boga', 40.99049, 29.02921], ['kartal', 41.04355, 29.00420]]) d[t] = uzaklik(t, la, lo);
    const dk = P(41.00593, 28.97540), it = pushCircle(dk[0], dk[1], 0.3);
    // eski OSM kaydı (silindir, kutu) olan iki anıt: kayıt gizlenmiş olmalı
    const gizli = {};
    for (const [t, la, lo] of [['cemberlitas', 41.00855, 28.97128], ['beyazit_kulesi', 41.01279, 28.96490]]) { const q = P(la, lo);
      gizli[t] = STATIC.filter(s => s.gizli && q[0] > s.x0 - 2 && q[0] < s.x1 + 2 && q[1] > s.y0 - 2 && q[1] < s.y1 + 2).length; }
    return { d, carpar: !!(it[0] || it[1]), gizli, tekne: SEMTLER.tekne, kumpir: SEMTLER.kumpir };
  });
  for (const t in r.d) expect(r.d[t], t + ' OSM konumunun 40 m içinde').toBeLessThan(40);
  expect(r.carpar, 'Dikilitaş kaidesinin çarpışması var').toBe(true);
  for (const t in r.gizli) expect(r.gizli[t], t + ': altındaki eski OSM kaydı gizlenir').toBeGreaterThan(0);
  expect(r.tekne, 'Eminönü\'nde balık ekmek tekneleri').toBeGreaterThan(0);
  expect(r.kumpir, 'Ortaköy\'de kumpir tezgâhları').toBeGreaterThan(0);
});

test('Sultanahmet\'e gidilince çevre dolar, tabela dokusu kurulur ve sahne çizilir', async () => {
  const r = await page.evaluate(() => {
    const [x, y] = freeSpot(...P(41.00566, 28.97530), 1.2); player.x = x; player.y = y; CX = BX = VX = x; CY = BY = VY = y;
    for (let i = 0; i < 12; i++) tiles3(x, y, true);
    DONATI.yeniden();
    for (let i = 0; i < 3; i++) { update(0.033); render3d(0.033); }
    const g = DONATI.gorunur;
    return { dikilitas: g.dikilitas, yilanli: g.yilanli_sutun, alman: g.alman_cesmesi, tabela: !!(DONATI.M && DONATI.M.tabM && DONATI.M.tabM.map) };
  });
  expect(r.dikilitas, 'Dikilitaş çiziliyor').toBe(1);
  expect(r.yilanli, 'Yılanlı Sütun çiziliyor').toBe(1);
  expect(r.alman, 'Alman Çeşmesi çiziliyor').toBe(1);
  expect(r.tabela, 'tabela yazıları dokusu kuruldu').toBe(true);
});
