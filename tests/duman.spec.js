// Duman testi: oyun açılıyor mu, temel eylemler hatasız çalışıyor mu?
// Oyun bir kez açılır (yüklemesi CI'da ~40 sn), testler aynı sayfada sırayla çalışır; biri kalırsa sonrakiler atlanır.
// Oyun döngüsü requestAnimationFrame'e bağlı; testler karar verebilmek için update(dt)'yi elle de çağırır.
// CI'da WebGL yazılımla (SwiftShader) çizildiği için bir kare ~2 sn sürer: render3d yalnız birkaç kez çağrılır.
// Tarayıcı profili boştur: kayıt yok, giriş yok; testler kayıt da yazmaz.
const { test, expect } = require('@playwright/test');

// Test ortamından kaynaklanan, oyunla ilgisi olmayan konsol iletileri
const YOKSAY = [
  /favicon/i,
  /Failed to load resource/i,      // çevrimdışı ya da 404 olan isteğe bağlı dosyalar (örneğin kovalamaca şarkısı)
  /pointer ?lock/i,                // başsız tarayıcıda fare kilidi verilmez
  /AudioContext/i,                 // kullanıcı etkileşimi olmadan ses başlamaz
  /GPU stall|GL Driver Message|WebGL/i,
];

test.describe.configure({ mode: 'serial' });

let page, hatalar = [];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !YOKSAY.some(r => r.test(m.text()))) hatalar.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.goto('/');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => {
    Storage.prototype.setItem = function () {};            // testler kayıt yazmasın
    startGame();
    if (window.FARE) FARE.kilit = () => true;              // başsızda fare kilidi yok; oyun kilitliymiş gibi davransın
  });
  await page.waitForFunction(() => MODE === 'world');
  // oyuncunun 3D modeli ayrı yüklenir; testler model hazır olunca başlasın
  await page.waitForFunction(() => typeof R3 !== 'undefined' && R3.player, null, { timeout: 240000 });
});

test.afterAll(async () => { await page.close(); });

// Her test kendi hatalarına baksın
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

// Oyunu n kare ilerletir (her kare 33 ms); ciz=true ise kareleri 3D olarak da çizer
const ilerlet = (n, ciz = false) => page.evaluate(([n, ciz]) => {
  for (let i = 0; i < n; i++) { update(0.033); if (ciz) render3d(0.033); }
}, [n, ciz]);

test('oyun açılır ve 3D sahne çizilir', async () => {
  await ilerlet(3, true);
  const cizim = await page.evaluate(() => R3.renderer.info.render.calls);
  expect(cizim, 'sahnede çizilen bir şey olmalı').toBeGreaterThan(10);
});

test('oyuncu yürür', async () => {
  const once = await page.evaluate(() => ({ x: player.x, y: player.y }));
  await page.evaluate(() => { keys.KeyW = true; });
  await ilerlet(60);
  await page.evaluate(() => { keys.KeyW = false; });
  await ilerlet(10);
  const sonra = await page.evaluate(() => ({ x: player.x, y: player.y }));
  expect(Math.hypot(sonra.x - once.x, sonra.y - once.y), '2 saniyede en az 1 m yürümeli').toBeGreaterThan(1);
});

test('sol tıkla atılan yumruk önündeki yayayı yere serer', async () => {
  // Tıklama oyuncuyu kameranın baktığı yöne çevirir; yaya, dönüşten sonra tam önüne konur.
  // Vuruş anı yumruğun 0,18. saniyesinde; o ana kadar yaya yerinde durur.
  await page.evaluate(() => {
    cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
    const a = player.a, p = mkPed(player.x + Math.cos(a) * 0.9, player.y + Math.sin(a) * 0.9);
    p.v = 0; p.t = 99; p.a = a + Math.PI; window.__testYaya = p;
  });
  await ilerlet(20);
  expect(await page.evaluate(() => window.__testYaya.down), 'yaya yere düşmeli').toBeGreaterThan(0);
  await ilerlet(150);                                       // yumruk duruşu ve suç sayacı bitsin
});

test('tabanca çekilir ve ateş edilir', async () => {
  const s = await page.evaluate(() => {
    SILAH.al('tabanca', 24); SILAH.cek('tabanca');
    const elde = SILAH.S.elde;
    SILAH.atesEt();
    return { elde, cool: SILAH.S.cool };
  });
  expect(s.elde).toBe('tabanca');
  expect(s.cool, 'ateşten sonra bekleme süresi başlamalı').toBeGreaterThan(0);
  await ilerlet(30);
  await ilerlet(1, true);
  await page.evaluate(() => { if (SILAH.S.elde) SILAH.cek(SILAH.S.elde); });   // silahı kaldır
  expect(await page.evaluate(() => SILAH.S.elde)).toBeNull();
});

test('oyuncu yanındaki araca biner', async () => {
  await page.evaluate(() => {
    wanted = 0;                                              // önceki testlerin suçu araca binmeyi etkilemesin
    const a = player.a, c = mkCar(player.x + Math.cos(a) * 3, player.y + Math.sin(a) * 3, a + Math.PI / 2, 'parked');
    c.keep = true; cars.push(c); window.__testAraci = c;
  });
  await ilerlet(5);
  await page.evaluate(() => toggleCar());
  await ilerlet(90);
  expect(await page.evaluate(() => player.car === window.__testAraci), 'oyuncu test aracının içinde olmalı').toBe(true);
  await ilerlet(1, true);
});

test('Ayasofya ve Kız Kulesi hazır modelleri yüklenir', async () => {
  await ilerlet(1, true);                                    // ilk sync3 modelleri istemeye başlar
  await page.waitForFunction(() => { render3d(0.033); return window.SIMGE && SIMGE.S.aya.o && SIMGE.S.kiz.o; }, null, { timeout: 200000, polling: 1000 });
  const s = await page.evaluate(() => {
    const A = SIMGE.S.aya, K = SIMGE.S.kiz;
    return { min: A.r.parts.filter(p => p.t === 'cyl' && p.z0 === 0).length, kubbe: Math.max(...A.r.parts.map(p => p.top)), gizli: SIMGE.gizle(A.r), kizS: K.o.scale.x };
  });
  expect(s.min, 'Ayasofya kaydında dört minare olmalı').toBe(4);
  expect(s.kubbe, 'parçalar modelin yüksekliğine çekilmeli').toBeGreaterThan(50);
  expect(s.gizli, 'OSM kütlesi 3B\'de çizilmemeli').toBe(true);
  expect(s.kizS, 'Kız Kulesi uzak manzara olarak küçültülmeli').toBeLessThan(1);
});

test('gece ışık parlaması (bloom) çizilir, gündüz kapanır', async () => {
  const s = await page.evaluate(() => {
    const eski = state.min; BLOOM.sec(1);
    state.min = 23 * 60; update(0.033); render3d(0.033);
    const gece = { son: BLOOM.son, cizim: R3.renderer.info.render.calls };
    state.min = 12 * 60; update(0.033); render3d(0.033);
    const gunduz = BLOOM.son;
    state.min = eski; update(0.033);
    return { gece, gunduz };
  });
  expect(s.gece.son, 'gece bloom geçişi çalışmalı').toBe(true);
  expect(s.gece.cizim, 'bloom açıkken de sahne çizilmeli').toBeGreaterThan(10);
  expect(s.gunduz, 'gündüz sahne doğrudan çizilmeli').toBe(false);
});
