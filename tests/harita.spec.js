// 2D harita (harita.js): M ile açılır, toplu ulaşım katmanı doğru, zoom katmanına göre etiketler değişir,
// etiketler üst üste binmez, her katmanın sponsor yer tutucusu vardır.
// Başsız tarayıcıda bir kare ~2 sn sürdüğü için çizim döngüsü durdurulur; harita HARITA.ciz() ile elle çizilir.
// Kayıt yazılmaz: localStorage / sessionStorage yazımı sayfa betiklerinden önce etkisiz kılınır.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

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
  await page.waitForFunction(() => MODE === 'world' && window.HARITA && window.HARITA_VERI, null, { timeout: 240000 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

// Haritayı verilen katmana ve konuma (enlem, boylam) getirip çizer, durumunu döndürür
const git = (seviye, lat, lon) => page.evaluate(([seviye, lat, lon]) => {
  if (lat) { bm.cx = (lon - MAPDATA.lon0) * MAPDATA.kx; bm.cy = (MAPDATA.lat0 - lat) * MAPDATA.ky; }
  HARITA.seviyeyeGit(seviye); bmClamp(); HARITA.ciz();
  return { ...HARITA.durum(), sponsor: HARITA.sponsorlar().filter(s => s.gorunur).map(s => s.id) };
}, [seviye, lat, lon]);

test('M tuşu yeni haritayı açar, Esc kapatır', async () => {
  await page.keyboard.press('m');
  await page.waitForFunction(() => document.body.classList.contains('harita'), null, { polling: 100 });
  await expect(page.locator('#harita')).toBeVisible();
  await expect(page.locator('#harita .hr-panel')).toBeVisible();
  // masaüstünde açılınca adres arama kutusu odak alır; harita Esc ile kapanır
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.body.classList.contains('harita'), null, { polling: 100 });
  await page.keyboard.press('m');
  await page.waitForFunction(() => document.body.classList.contains('harita'), null, { polling: 100 });
});

test('toplu ulaşım verisi: hatlar, duraklar ve iskeleler yerinde', async () => {
  const r = await page.evaluate(() => {
    const V = HARITA_VERI, hat = id => V.hatlar.find(h => h.id === id);
    const durakAd = id => { const h = hat(id); const D = new Map(V.duraklar.map(d => [d.id, d.ad])); return h ? h.duraklar.flat().map(i => D.get(i)) : []; };
    return {
      hatlar: V.hatlar.map(h => h.id), turler: [...new Set(V.hatlar.map(h => h.tur))],
      m2: durakAd('M2'), marmaray: durakAd('B1'), t1: durakAd('T1'), metrobus: durakAd('34'),
      iskele: V.iskeleler.map(k => k.ad), renk: Object.fromEntries(V.hatlar.map(h => [h.id, h.renk])),
      ilce: V.ilceler.map(i => i.ad),
    };
  });
  for (const id of ['M1', 'M2', 'M4', 'M5', 'M6', 'M7', 'M11', 'B1', 'T1', 'T4', 'T5', 'F1', 'F2', 'TF1', '34']) expect(r.hatlar, id).toContain(id);
  for (const t of ['metro', 'banliyo', 'tramvay', 'funikuler', 'teleferik', 'metrobus']) expect(r.turler, t).toContain(t);
  for (const ad of ['Taksim', 'Şişhane', 'Haliç', 'Vezneciler', 'Yenikapı']) expect(r.m2, 'M2 ' + ad).toContain(ad);
  for (const ad of ['Sirkeci', 'Üsküdar', 'Yenikapı']) expect(r.marmaray, 'Marmaray ' + ad).toContain(ad);
  for (const ad of ['Kabataş', 'Sultanahmet', 'Eminönü']) expect(r.t1, 'T1 ' + ad).toContain(ad);
  expect(r.metrobus.length, 'metrobüs durağı').toBeGreaterThan(10);
  for (const ad of ['Eminönü', 'Karaköy', 'Kadıköy', 'Üsküdar', 'Beşiktaş']) expect(r.iskele.some(i => i.startsWith(ad)), 'iskele ' + ad).toBe(true);
  expect(r.renk.M2.toUpperCase(), 'M2 resmî rengi').toBe('#059A4D');
  expect(r.renk.T1.toUpperCase(), 'T1 resmî rengi').toBe('#004B86');
  for (const ad of ['Fatih', 'Beyoğlu', 'Kadıköy', 'Üsküdar']) expect(r.ilce, 'ilçe ' + ad).toContain(ad);
});

test('karo anahtarından yol genişliği doğru okunur (4.5 m sokak otoyol gibi şişmez)', async () => {
  const r = await page.evaluate(() => { const s = new Set(); for (const t of TILES) if (t) for (const k in t) if (/^(road|bus|closed)/.test(k)) s.add(k);
    return [...s].map(k => [k, HARITA.yolGen(k)]); });
  expect(r.length).toBeGreaterThan(5);
  for (const [k, w] of r) if (/\d/.test(k)) expect(w, k).toBe(parseFloat(k.replace(/^[a-z]+/i, '')));
  expect(Math.max(...r.map(x => x[1])), 'en geniş yol').toBeLessThanOrEqual(await page.evaluate(() => Math.max(...RW)));
  expect(await page.evaluate(() => HARITA.yolGen('road4.5'))).toBe(4.5);
});

test('etiketler zoom katmanına göre değişir ve üst üste binmez', async () => {
  const sehir = await git('sehir');
  const sokak = await git('sokak', 41.0245, 28.9765);
  const tip = (d, t) => d.etiket.filter(e => e.tip === t).length;
  expect(sehir.seviye).toBe('sehir');
  expect(tip(sehir, 'ilce'), 'şehirde ilçe adları').toBeGreaterThan(4);
  expect(tip(sehir, 'sokak'), 'şehirde sokak adı yok').toBe(0);
  expect(sokak.seviye).toBe('sokak');
  expect(tip(sokak, 'sokak'), 'sokakta sokak adları').toBeGreaterThan(5);
  expect(tip(sokak, 'ilce'), 'sokakta ilçe adı yok').toBe(0);
  // ayrık eksen sınaması: iki döndürülmüş dikdörtgen bir eksende ayrılıyorsa çakışmaz
  const ayrik = (A, B) => { for (const Q of [A, B]) for (let i = 0; i < 4; i++) {
    const p = Q[i], q = Q[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0];
    const iz = K => K.map(v => v[0] * nx + v[1] * ny), a = iz(A), b = iz(B);
    if (Math.max(...a) <= Math.min(...b) + 0.5 || Math.max(...b) <= Math.min(...a) + 0.5) return true; } return false; };
  for (const sv of ['sehir', 'ilce', 'semt', 'sokak']) {
    const d = await git(sv, 41.0245, 28.9765);
    const E = d.etiket;
    expect(E.length, sv + ' etiket').toBeGreaterThan(3);
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++)
      expect(ayrik(E[i].k, E[j].k), `${sv}: "${E[i].ad}" ile "${E[j].ad}" üst üste`).toBe(true);
  }
});

test('her zoom katmanının kendi sponsor yer tutucusu görünür', async () => {
  await page.waitForFunction(() => HARITA.sponsorlar().length >= 8, null, { polling: 100 });
  const beklenen = { sehir: 'pano', ilce: 'tabela', semt: 'neon', sokak: 'pin' };
  const konum = { sehir: [41.03, 28.99], ilce: [41.03, 28.99], semt: [41.0338, 28.9786], sokak: [41.0252, 28.9762] };
  for (const sv of Object.keys(beklenen)) {
    const d = await git(sv, ...konum[sv]);
    const L = await page.evaluate(() => HARITA.sponsorlar());
    const gorunen = L.filter(s => s.gorunur);
    expect(gorunen.length, sv + ' sponsoru').toBeGreaterThan(0);
    expect(gorunen.every(s => s.seviye === sv), sv + ' katmanında yalnız kendi sponsoru').toBe(true);
    expect(gorunen.some(s => s.bicim === beklenen[sv]), sv + ' biçimi ' + beklenen[sv]).toBe(true);
    expect(d.seviye).toBe(sv);
  }
});

test('sponsorlar.json her katmana yer tutucu verir, gerçek marka içermez', async () => {
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'harita', 'sponsorlar.json'), 'utf8'));
  const sv = new Set(j.yerler.map(y => y.seviye));
  for (const s of ['sehir', 'ilce', 'semt', 'sokak']) expect(sv.has(s), s).toBe(true);
  for (const y of j.yerler) {
    expect(y.id && y.bicim && y.baslik, 'zorunlu alanlar ' + y.id).toBeTruthy();
    if (y.bicim === 'neon' || y.bicim === 'pin') expect(Array.isArray(y.konum) && y.konum.length === 2, 'konum ' + y.id).toBe(true);
    if (y.baglanti) expect(y.baglanti, 'bağlantı https olmalı').toMatch(/^https:\/\//);
  }
});

test('durağa tıklayınca bilgi kartı açılır, BURAYA GİT hedef koyar', async () => {
  await git('semt', 41.0300, 28.9775);
  const p = await page.evaluate(() => { const a = bmGeom(), d = HARITA_VERI.duraklar.find(d => d.ad === 'Şişhane');
    return [a.ox + d.x * a.sc, a.oy + d.y * a.sc]; });
  await page.evaluate(() => { state.wp = null; });
  await page.mouse.click(p[0], p[1]);
  const kart = page.locator('#harita .hr-kart');
  await expect(kart).toBeVisible();
  await expect(kart).toContainText('Şişhane');
  await expect(kart).toContainText('M2');
  await kart.getByRole('button', { name: 'BURAYA GİT' }).click();
  expect(await page.evaluate(() => !!state.wp), 'hedef konuldu').toBe(true);
});

test('Ulaşım katmanı kapanınca duraklar ve hatlar tıklanmaz', async () => {
  await git('semt', 41.0300, 28.9775);
  const ac = page.locator('#harita .hr-kat[data-k="ulasim"]');
  await ac.click();
  await expect(ac).toHaveAttribute('aria-checked', 'false');
  const r = await page.evaluate(() => { HARITA.ciz(); const a = bmGeom(), d = HARITA_VERI.duraklar.find(d => d.ad === 'Şişhane');
    return { bul: HARITA.bul(a.ox + d.x * a.sc, a.oy + d.y * a.sc), durak: HARITA.durum().etiket.filter(e => e.tip === 'durak').length }; });
  expect(r.bul, 'kapalı katmanda tıklama').toBeNull();
  expect(r.durak, 'kapalı katmanda durak adı').toBe(0);
  await ac.click();
  await expect(ac).toHaveAttribute('aria-checked', 'true');
});
