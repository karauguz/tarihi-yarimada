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
  // ses grafiği testi için gözlem (davranışı değiştirmez): kaç AudioContext kuruldu, hoparlöre hangi düğümler bağlandı,
  // her düğüme kaç bağlantı geldi. WeakMap düğümleri tutmaz, bellek büyümez.
  await page.addInitScript(() => {
    const Kurucu = window.AudioContext; if (!Kurucu) return;
    window.__sesBaglamSayisi = 0; window.__sesHoparlore = []; window.__sesCevrimdisi = [];
    window.AudioContext = class extends Kurucu { constructor(...a) { super(...a); window.__sesBaglamSayisi++; } };
    const gelen = new WeakMap(), baglan = AudioNode.prototype.connect;
    window.__sesGelen = d => gelen.get(d) || 0;
    AudioNode.prototype.connect = function (d, ...r) {
      // çevrimdışı bağlamın (OfflineAudioContext: motor döngüsü pişirme) çıkışı hoparlör değildir, ayrı sayılır
      if (d instanceof AudioNode) { gelen.set(d, (gelen.get(d) || 0) + 1);
        if (d instanceof AudioDestinationNode) (window.OfflineAudioContext && d.context instanceof OfflineAudioContext ? window.__sesCevrimdisi : window.__sesHoparlore).push(this); }
      return baglan.call(this, d, ...r);
    };
  });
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
// önceki testin izleri (aranma, dövüş girişi, açılan diyalog, araca binme/inme) silah çekmeyi engellemesin: oyuncu yaya ve serbest olana dek ilerlet
const ayaktaBekle = async () => {
  for (let i = 0; i < 40; i++) {
    const ok = await page.evaluate(() => {
      wanted = 0; if (fightIntro) fightIntro = null;
      if (MODE === 'screen') { if (typeof DLG !== 'undefined' && DLG.el && DLG.el.classList.contains('on')) dlgClose(); else closeScreen(); }
      return MODE === 'world' && !player.car && !player.anim && !player.hidden;
    });
    if (ok) return;
    await ilerlet(10);
  }
};

test('oyun açılır ve 3D sahne çizilir', async () => {
  await ilerlet(3, true);
  const cizim = await page.evaluate(() => R3.renderer.info.render.calls);
  expect(cizim, 'sahnede çizilen bir şey olmalı').toBeGreaterThan(10);
});

test('oyuncu bütün silahlarla ve yelekle doğar (yeni karakter de)', async () => {
  const s = await page.evaluate(() => ({ eko: state.eko, silah: Object.keys(state.silah || {}).sort(), zirh: state.zirh }));
  expect(s.eko, 'boş profil yeni karakter olmalı').toBe(2);
  expect(s.silah).toEqual(['bomba', 'm16', 'rpg', 'sniper', 'tabanca']);
  expect(s.zirh).toBeGreaterThanOrEqual(100);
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
  await ayaktaBekle();
  const s = await page.evaluate(() => {
    SILAH.al('tabanca', 24);
    if (SILAH.S.elde !== 'tabanca') { if (SILAH.S.elde) SILAH.cek(SILAH.S.elde); SILAH.cek('tabanca'); }   // cek aç/kapa yapar
    const elde = SILAH.S.elde, durum = { mode: MODE, car: !!player.car, anim: !!player.anim, hidden: !!player.hidden, intro: !!fightIntro };
    if (elde === 'tabanca') SILAH.atesEt();
    return { elde, cool: SILAH.S.cool, durum };
  });
  expect(s.elde, 'tabanca çekilmeli ' + JSON.stringify(s.durum)).toBe('tabanca');
  expect(s.cool, 'ateşten sonra bekleme süresi başlamalı').toBeGreaterThan(0);
  await ilerlet(30);
  await ilerlet(1, true);
  await page.evaluate(() => { if (SILAH.S.elde) SILAH.cek(SILAH.S.elde); });   // silahı kaldır
  expect(await page.evaluate(() => SILAH.S.elde)).toBeNull();
});

test('keskin nişancı: 5 tuşu, sağ tık 8× dürbün, insana isabette mermi kamerası, ölüm ve düşme klibi', async () => {
  // 5 ile tüfeği çek, sağ tuşa bas: dürbün (dar görüş açısı, düşük fare hassasiyeti)
  await ayaktaBekle();
  const d = await page.evaluate(() => {
    wanted = 0; SILAH.al('sniper', 5); if (SILAH.S.elde) SILAH.cek(SILAH.S.elde);   // yeni karakter silahsız başlar (state.eko 2): tüfeği ver
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit5', key: '5', bubbles: true }));
    const elde = SILAH.S.elde;
    // önünde 30 m boyunca yürünebilir bir doğrultu, oraya bir yaya; kamera göğsüne baksın
    let a = 0; for (let k = 0; k < 72; k++) { const b = k / 72 * TAU; let ok = true; for (let s = 1; s < 32; s += 0.5) if (!walk(player.x + Math.cos(b) * s, player.y + Math.sin(b) * s)) { ok = false; break; } if (ok) { a = b; break; } }
    const p = mkPed(player.x + Math.cos(a) * 30, player.y + Math.sin(a) * 30); p.v = 0; p.t = 99; p.keep = true; p.kt = 'oyuncu'; p.a = a + Math.PI; window.__keskinYaya = p;
    cam3.yaw = a; cam3.uYaw = 0; player.a = a;
    const ap = Math.atan2(hAt(player.x, player.y) + 1.62 - (hAt(p.x, p.y) + 1.2), 29.7); cam3.mP = (ap - 0.03) / 0.8;
    dispatchEvent(new MouseEvent('mousedown', { button: 2, buttons: 2, bubbles: true }));
    return { elde };
  });
  expect(d.elde, '5 tuşu keskin nişancı tüfeğini çekmeli').toBe('sniper');
  await ilerlet(2, true);
  const z = await page.evaluate(() => ({ durbun: KESKIN.durbunde(), fov: R3.camera.fov, hassas: FARE.hassas, katman: document.body.classList.contains('durbunde') }));
  expect(z.durbun, 'sağ tık dürbünü açmalı').toBe(true);
  expect(z.fov, '8× yakınlaştırma: görüş açısı ~7,5°').toBeLessThan(9);
  expect(z.hassas, 'dürbünde fare hassasiyeti düşmeli').toBeLessThan(0.5);
  expect(z.katman).toBe(true);
  // ateş: mermi kamerası başlar, vuruş mermi varınca işler. Nişan, yayanın göğsünün ekrandaki yerine konur (fare hiç oynamamış olabilir)
  const m = await page.evaluate(() => {
    const p = window.__keskinYaya;
    // görüş hattındaki araçları (trafik akıyor) çek: mermi araca değil yayaya gitsin
    for (const c of cars) { const L = Math.hypot(p.x - player.x, p.y - player.y), ux = (p.x - player.x) / L, uy = (p.y - player.y) / L, t = (c.x - player.x) * ux + (c.y - player.y) * uy; if (t > -3 && t < L + 3 && Math.abs(-(c.x - player.x) * uy + (c.y - player.y) * ux) < 4) { c.x += 400; c.y += 400; if (c.ai) c.ai.v = 0; c.vx = c.vy = 0; } }
    const v = new THREE.Vector3(p.x, hAt(p.x, p.y) + 1.2, p.y).project(R3.camera);
    SILAH.S.mx = (v.x + 1) / 2 * W; SILAH.S.my = (1 - v.y) / 2 * H;
    dispatchEvent(new MouseEvent('mousedown', { button: 0, buttons: 3, bubbles: true })); update(0.033);
    dispatchEvent(new MouseEvent('mouseup', { button: 0, buttons: 2, bubbles: true }));
    return { mermi: !!AGIR.A.mermi, olu: !!window.__keskinYaya.olu };
  });
  expect(m.mermi, 'insana isabette mermi kamerası başlamalı').toBe(true);
  expect(m.olu, 'mermi varmadan yaya ölmemeli').toBe(false);
  await ilerlet(45);
  await ilerlet(1, true);
  const v = await page.evaluate(() => { const o = R3.peds.get(window.__keskinYaya), K = o && o.userData.kr; return { olu: !!window.__keskinYaya.olu, faz: AGIR.A.mermi && AGIR.A.mermi.faz, klip: K && K.yer && K.yer.ad }; });
  expect(v.olu, 'mermi varınca yaya ölmeli').toBe(true);
  expect(v.faz, 'sahne yığılma bölümüne geçmeli').toBe(1);
  expect(v.klip, 'ölen yaya ölüm klibini oynamalı').toBe('olum');
  // sağ tuş bırakılınca normale döner; sahne biter
  await page.evaluate(() => dispatchEvent(new MouseEvent('mouseup', { button: 2, buttons: 0, bubbles: true })));
  await ilerlet(130);
  await ilerlet(1, true);
  const n = await page.evaluate(() => ({ durbun: KESKIN.durbunde(), fov: R3.camera.fov, hassas: FARE.hassas, sahne: AGIR.sahnede() }));
  expect(n.durbun).toBe(false);
  expect(n.fov, 'görüş açısı normale dönmeli').toBeGreaterThan(40);
  expect(n.hassas).toBe(1);
  expect(n.sahne, 'sinematik bitmeli').toBe(false);
  // araç çarpan yaya düşme klibini oynar
  // oyuncu modeli yavaş makinede geç yüklenebilir: önce yüklenmesini bekle
  await page.evaluate(() => KARAKTER.yukle('oyuncu'));
  await page.waitForFunction(() => !!KARAKTER.modeller.oyuncu, null, { timeout: 120000 });
  // tek adımda: arada trafik ya da yapay zekâ yayaya dokunamasın (yaya hareketsiz)
  const ez = await page.evaluate(() => {
    const p = mkPed(player.x + 3, player.y + 3); p.kt = 'oyuncu'; p.keep = true; p.v = 0; p.t = 99; window.__ezik = p;
    render3d(0.033);
    p.down = 3; p.ezik = 1; update(0.033); render3d(0.033);
    const o = R3.peds.get(p);
    return { model: !!(o && o.userData.kr), klip: o && o.userData.kr && o.userData.kr.yer && o.userData.kr.yer.ad };
  });
  expect(ez.model, 'yaya iskeletli modelle çizilmeli').toBe(true);
  expect(ez.klip, 'ezilen yaya düşme klibini oynamalı').toBe('dusme');
  // klipler Mixamo'dan (klipler.json) aktarılmış olmalı; yavaş araç, yumruk ve arkadan vurulma kendi klibini seçer
  const ky = await page.evaluate(() => {
    const ps = [0, 1, 2].map(i => { const p = mkPed(player.x - 3 + i * 2, player.y - 3); p.v = 0; p.t = 99; p.keep = true; p.kt = 'oyuncu'; p.a = 0; return p; });
    window.__kp = ps; return !!(KARAKTER.modeller.oyuncu && KARAKTER.modeller.oyuncu.klip.olum.hx);
  });
  expect(ky, "ölüm klibi klipler.json'dan aktarılmalı").toBe(true);
  await ilerlet(1, true);
  await page.evaluate(() => { const [a, b, c] = window.__kp; a.down = 3; a.ezik = 2; b.down = 3.2; SILAH.vur(c, 500, 'oyuncu', 0); });
  await ilerlet(1, true);
  expect(await page.evaluate(() => window.__kp.map(p => { const o = R3.peds.get(p); return o && o.userData.kr && o.userData.kr.yer && o.userData.kr.yer.ad; })),
    'yavaş araç, yumruk, arkadan vurulma').toEqual(['dusmeYavas', 'bayilma', 'olumOn']);
  // tüfek elde: oyuncu tüfekli bekleme klibini (Mixamo Rifle Idle) oynar. Yaya öldürülünce gelen polis silahı düşürmüş olabilir: yeniden çek
  await ayaktaBekle();
  await page.evaluate(() => { wanted = 0; if (SILAH.S.elde !== 'sniper') { if (SILAH.S.elde) SILAH.cek(SILAH.S.elde); SILAH.al('sniper', 5); SILAH.cek('sniper'); } });
  await ilerlet(3, true);
  const tk = await page.evaluate(() => ({ elde: SILAH.S.elde, mode: MODE, klip: R3.player && R3.player.userData.kr && R3.player.userData.kr.klip }));
  expect(tk.klip, 'tüfekli bekleme ' + JSON.stringify(tk)).toBe('durT');
  await page.evaluate(() => { if (SILAH.S.elde) SILAH.cek(SILAH.S.elde); wanted = 0; });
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

// Ses çekirdeği (docs/tasarim/ses-plani.md, S1). Test tarayıcısı kullanıcı etkileşimi beklemeden sese izin verir (playwright.config.js).
test('ses grafiği: tek bağlam, bus\'lar ve sınırlayıcı kurulur; sesler hoparlöre değil bus\'lara gider', async () => {
  const s = await page.evaluate(async () => {
    audio(); engineSound2(); sirenSound(); rBus();              // motor, siren ve radyo grafiklerini kur (oyuncu araçta)
    tone([440], 0.02, 'square', 0.001); noise(0.02, 0.001);     // kısa efektler, duyulmayacak kadar kısık
    await new Promise(r => setTimeout(r, 400));                 // motor sesinin kazancı hedefine yaklaşsın
    engineSound2();
    // araç bus'ındaki gerçek sinyal (motor fiziksel modelden ya da yedek sentezden gelir; ikisi de sayılır)
    const olcer = AC.createAnalyser(); olcer.fftSize = 4096; SES.bus('arac').connect(olcer);
    await new Promise(r => setTimeout(r, 200));
    const v = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(v); let e = 0; for (const x of v) e += x * x;
    olcer.disconnect();
    const d = SES.durum(), g = window.__sesGelen;
    return {
      baglamSayisi: window.__sesBaglamSayisi, durum: d.baglam, ACayni: AC === SES.baglam(),
      buslar: d.buslar.map(b => b.ad + '>' + b.ust),
      hoparlore: window.__sesHoparlore.map(n => (n === SES.dugum('telafi') ? 'telafi' : n.constructor.name)),
      cevrimdisi: [...new Set(window.__sesCevrimdisi.map(n => n.constructor.name))],
      sinirlayiciya: g(SES.dugum('sinirlayici')), telafiye: g(SES.dugum('telafi')),
      arac: g(SES.bus('arac')), dunya: g(SES.bus('dunya')), radyo: g(SES.bus('radyo')), efekt: g(SES.bus('efekt')),
      motor: Math.sqrt(e / v.length),
    };
  });
  expect(s.baglamSayisi, 'oyun tek bir AudioContext kurar').toBe(1);
  expect(s.durum, 'ses bağlamı çalışıyor').toBe('running');
  expect(s.ACayni, 'eski AC adı çekirdeğin bağlamını gösterir').toBe(true);
  expect(s.buslar).toEqual(['ana>sinirlayici', 'efekt>ana', 'arac>ana', 'dunya>ana', 'ortam>ana', 'radyo>ana', 'muzik>ana', 'konusma>ana', 'arayuz>ana']);
  expect(s.hoparlore, 'hoparlöre yalnız ana sınırlayıcının çıkışı bağlanır').toEqual(['telafi']);
  expect(s.cevrimdisi.filter(n => n !== 'AudioWorkletNode'), 'çevrimdışı bağlamın çıkışına yalnız motor işlemcisi (pişirme) bağlanır').toEqual([]);
  expect(s.sinirlayiciya, 'sınırlayıcıya yalnız ana bus bağlanır').toBe(1);
  expect(s.telafiye).toBe(1);
  expect(s.arac, 'motor, lastik ve korna araç bus\'ında').toBeGreaterThanOrEqual(1);
  expect(s.dunya, 'siren dünya bus\'ında').toBeGreaterThanOrEqual(1);
  expect(s.radyo, 'radyo kendi bus\'ında').toBeGreaterThanOrEqual(1);
  expect(s.efekt, 'tone ve noise efekt bus\'ında').toBeGreaterThanOrEqual(2);
  expect(s.motor, 'araçtayken araç bus\'ında motor sesi var').toBeGreaterThan(0.003);
});

// Fiziksel motor modeli (docs/tasarim/ses-plani.md, S5): oyuncunun aracında AudioWorklet işlemcisi çalar, sentezin motor kısmı susar;
// ayarda kapatılınca bugünkü sentez geri gelir.
test('fiziksel motor modeli: araçta yüklenir, aracın tarifiyle çalar, kapatılınca sentez geri gelir', async () => {
  await page.waitForFunction(() => { engineSound2(); return SES.arac.durum().hazir || !!SES.arac.durum().hata; }, null, { timeout: 30000, polling: 250 });
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const olcer = AC.createAnalyser(); olcer.fftSize = 4096; SES.bus('arac').connect(olcer);
    const rms = () => { const v = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(v); let e = 0; for (const x of v) e += x * x; return Math.sqrt(e / v.length); };
    for (let i = 0; i < 8; i++) { engineSound2(); await bekle(60); }
    const c = player.car, a = SES.arac.durum(), T = SES_MOTOR.TARIFLER[a.tarif];
    const model = { durum: a, beklenenTarif: SES_MOTOR.tarifAdi(c.mk, c.m), rolanti: T && T.rolanti, sentez: ENG2.out.gain.value, rms: rms(),
      busa: !!SES.arac.dugum() && window.__sesGelen(SES.bus('arac')) >= 2 };
    SES.ayarla({ motorModeli: false });
    for (let i = 0; i < 8; i++) { engineSound2(); await bekle(60); }
    const kapali = { durum: SES.arac.durum(), sentez: ENG2.out.gain.value };
    SES.ayarla({ motorModeli: true }); engineSound2();
    olcer.disconnect();
    return { model, kapali };
  });
  const m = s.model;
  expect(m.durum.hata, 'işlemci modülü hatasız yüklenir').toBeNull();
  expect(m.durum.hazir && m.durum.acik && m.durum.etkin, 'model hazır ve açık').toBe(true);
  expect(m.durum.tarif, 'aracın modeline göre tarif seçilir').toBe(m.beklenenTarif);
  expect(m.durum.devir, 'devir rölantinin altına inmez').toBeGreaterThanOrEqual(m.rolanti * 0.9);
  expect(m.busa, 'model araç bus\'ına bağlı').toBe(true);
  expect(m.rms, 'model ses üretir').toBeGreaterThan(0.003);
  expect(m.sentez, 'model çalarken sentezin motor kısmı susar').toBeLessThan(0.01);
  expect(s.kapali.durum.acik, 'ayarda kapatılınca model susar').toBe(false);
  expect(s.kapali.sentez, 'ayarda kapatılınca bugünkü sentez çalar').toBeGreaterThan(0.01);
});

// DÜŞÜK kalite kademesi (zayıf telefon): oyuncu motoru gerçek zamanlı model yerine pişirilmiş döngüyle çalar.
test('DÜŞÜK kademede oyuncu motoru pişirilmiş döngüyle çalar, model susar; kademe dönünce model geri gelir', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    const olcer = AC.createAnalyser(); olcer.fftSize = 4096; SES.bus('arac').connect(olcer);
    const rms = () => { const v = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(v); let e = 0; for (const x of v) e += x * x; return Math.sqrt(e / v.length); };
    try {
      SES.konum.kalite(0);
      for (let i = 0; i < 80 && !SES.arac.durum().pismisCaliyor; i++) { engineSound2(); await bekle(100); }
      for (let i = 0; i < 6; i++) { engineSound2(); await bekle(60); }
      const dusuk = { durum: SES.arac.durum(), rms: rms(), sentez: ENG2.out.gain.value };
      SES.konum.kalite(KALITE.etkin());
      for (let i = 0; i < 6; i++) { engineSound2(); await bekle(60); }
      return { dusuk, sonra: SES.arac.durum() };
    } finally { SES.konum.kalite(KALITE.etkin()); olcer.disconnect(); window.sesKaresi = asil; }
  });
  expect(s.dusuk.durum.kip).toBe('pismis');
  expect(s.dusuk.durum.pismisCaliyor, 'pişirilmiş döngü çalar').toBe(true);
  expect(s.dusuk.durum.acik, 'gerçek zamanlı model susar').toBe(false);
  expect(s.dusuk.rms, 'motor duyulur').toBeGreaterThan(0.003);
  expect(s.dusuk.sentez, 'sentezin motor kısmı susar').toBeLessThan(0.01);
  expect(s.sonra.kip, 'kademe dönünce model').toBe('model');
  expect(s.sonra.pismisCaliyor, 'döngü durur').toBe(false);
});

// Ses ayarları (docs/tasarim/ses-plani.md, S2): menüde SES sekmesi; kaydırıcı bus kazancını değiştirir, ayar cihaza kaydedilir.
test('ses ayarları: SES sekmesi açılır, kaydırıcı kanalı kısar, seçenekler uygulanır ve cihaza kaydedilir', async () => {
  const s = await page.evaluate(async () => {
    const yazilan = [], eski = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { yazilan.push([k, v]); };   // kayıt yine yazılmaz, yalnız istek görülür
    openMenu('ses');
    const kay = scrEl.querySelectorAll('[data-ses-seviye]'), radyo = scrEl.querySelector('[data-ses-seviye="radyo"]');
    radyo.value = 50; radyo.dispatchEvent(new Event('input', { bubbles: true }));
    scrEl.querySelector('[data-act="sesKova"][data-v="0"]').click();
    await new Promise(r => setTimeout(r, 300));
    const a = SES.ayar(), son = yazilan.filter(([k]) => k === 'istanbulmaca_ses').pop();
    const sonuc = { kaydirici: kay.length, radyo: a.seviye.radyo, kazanc: SES.bus('radyo').gain.value, kova: SES.secenek('kovalamacaMuzigi'),
      kayit: son ? JSON.parse(son[1]) : null, motorDugmesi: !!scrEl.querySelector('[data-act="sesMotor"]') };
    SES.ayarla(SES_HESAP.VARSAYILAN_AYAR()); Storage.prototype.setItem = eski; closeScreen();
    return sonuc;
  });
  expect(s.kaydirici, 'her kanalın kaydırıcısı var').toBe(9);
  expect(s.radyo).toBe(0.5);
  expect(s.kazanc, 'radyo bus\'ı kısılır (kare eğri: 0,5 → 0,25)').toBeCloseTo(0.25, 1);
  expect(s.kova, 'kovalamaca müziği kalıcı olarak kapatılabilir').toBe(false);
  expect(s.kayit && s.kayit.seviye.radyo, 'ayar cihaza yazılır').toBe(0.5);
  expect(s.kayit && s.kayit.kovalamacaMuzigi).toBe(false);
  expect(s.motorDugmesi, 'motor sesi seçimi menüde').toBe(true);
});

// Konumsal ses (docs/tasarim/ses-plani.md, S3): dinleyici kamerayı izler, siren uzaklıkla kısılır ve Doppler'le perdesi kayar,
// helikopter pervanesi sürekli çalar, konumlu tek seferlik sesler tavana uyar. Ölçüm boyunca döngünün ses güncellemesi bekletilir.
test('konumsal ses: dinleyici kamerada, siren uzaklıkla kısılır, Doppler, pervane ve konumlu tek seferlik sesler', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    SES.konum.engel(null);   // yalnız mesafe ölçülsün: aradaki binaların engellemesi ayrı testte
    SES.trafik.guncelle([]);  // trafik de dunya bus'ında; ses karesi dururken son seviyesinde kalıp ölçüme taban eklemesin
    try {
      sesDinleyici(); await bekle(200);
      const cp = R3.camera.position, L = AC.listener;
      const dinleyici = Math.hypot(L.positionX.value - cp.x, L.positionY.value - cp.y, L.positionZ.value - cp.z);
      const olcer = AC.createAnalyser(); olcer.fftSize = 8192; SES.bus('dunya').connect(olcer);
      const rms = () => { const d = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(d); let e = 0; for (const x of d) e += x * x; return Math.sqrt(e / d.length); };
      for (const v of VAPUR.ses.concat(HELI.ses)) { v.g.gain.cancelScheduledValues(0); v.g.gain.value = 0; }
      const cop = mkCar(cp.x + 10, cp.z, 0, 'police');
      const koy = async (x, y, kare) => { for (let i = 0; i < kare; i++) { cop.x = x(i); cop.y = y(i); SIRENLER.length = 0; SIRENLER.push(cop); sirenSound(); await bekle(50); } };
      await koy(() => cp.x + 10, () => cp.z, 20); const yakin = rms();
      await koy(() => cp.x + 150, () => cp.z, 20); const uzak = rms();
      await koy(i => cp.x + 120 - i * 3, () => cp.z + 4, 12); const yaklas = SIREN.ses.find(v => v.sahip === cop).k.oran;
      await koy(i => cp.x + 20 + i * 3, () => cp.z + 4, 12); const uzaklas = SIREN.ses.find(v => v.sahip === cop).k.oran;
      SIRENLER.length = 0; sirenSound(); await bekle(400);
      const h = ULASIM.U.heli.find(x => !x.olu), eski = { x: h.x, y: h.y, z: h.z, rot: h.rot };
      for (let i = 0; i < 16; i++) { Object.assign(h, { x: cp.x + 25, y: cp.z, z: cp.y + 10, rot: 1 }); heliSesi(); await bekle(50); }
      const pervane = rms(); Object.assign(h, eski); heliSesi();
      const tv = SES.konum.tavan(), once = SES.konum.durum().tekSefer; let calan = 0;
      for (let i = 0; i < tv.tekSefer + 5; i++) if (konumluSes(cp.x - 20, cp.z, 1.4, hh => noise(0.2, 0.001, hh), { sure: 0.3 })) calan++;
      const tekSefer = SES.konum.durum().tekSefer - once;
      olcer.disconnect();
      return { dinleyici, yakin, uzak, yaklas, uzaklas, pervane, calan, tekSefer, tavan: tv.tekSefer };
    } finally { SES.konum.engel(engelPayi); window.sesKaresi = asil; }
  });
  expect(s.dinleyici, 'dinleyici kameranın yerinde').toBeLessThan(1);
  expect(s.yakin, '10 m\'deki siren duyulur').toBeGreaterThan(0.001);
  expect(s.uzak / s.yakin, '150 m\'deki siren çok daha kısık').toBeLessThan(0.3);
  expect(s.yaklas, 'yaklaşan siren tiz (Doppler)').toBeGreaterThan(1.02);
  expect(s.uzaklas, 'uzaklaşan siren pes (Doppler)').toBeLessThan(0.98);
  expect(s.pervane, 'yakındaki helikopterin pervanesi duyulur').toBeGreaterThan(0.002);
  expect(s.calan, 'tek seferlik konumlu sesler tavanda durur').toBeLessThanOrEqual(s.tavan);
  expect(s.tekSefer).toBe(s.calan);
});

// Trafik sesleri (S4): yakındaki hareketli araçlar, motor tariflerinden pişirilmiş döngüyle konumlu çalar; duran araç ses almaz.
test('trafik sesleri: yakındaki hareketli araçlar pişirilmiş motor döngüsüyle çalar, tavan aşılmaz', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    const eklenen = [];
    try {
      const cp = R3.camera.position, tv = SES.konum.tavan();
      for (let i = 0; i < tv.trafik + 3; i++) {
        const c = mkCar(cp.x + 12 + i * 6, cp.z + 5, 0, i % 2 ? 'egea' : 'bus'); c.vx = 9; c.vy = 0; c.thr = 0.6; c.keep = true; cars.push(c); eklenen.push(c);
      }
      const duran = mkCar(cp.x + 8, cp.z - 4, 0, 'merso'); duran.keep = true; cars.push(duran); eklenen.push(duran);
      const olcer = AC.createAnalyser(); olcer.fftSize = 8192; SES.bus('dunya').connect(olcer);
      const rms = () => { const d = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(d); let e = 0; for (const x of d) e += x * x; return Math.sqrt(e / d.length); };
      for (let i = 0; i < 60 && !(SES.trafik.pismis('binek') && SES.trafik.pismis('dizel')); i++) { trafikSesi(); await bekle(100); }
      for (let i = 0; i < 10; i++) { for (const c of eklenen) if (c !== duran) { c.vx = 9; c.x = c.x; } trafikSesi(); await bekle(50); }
      const d = SES.trafik.durum(), sonuc = { calan: d.calan, tavan: tv.trafik, pismis: d.pismis, rms: rms() };
      olcer.disconnect();
      return sonuc;
    } finally {
      for (const c of eklenen) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); }
      trafikSesi(); window.sesKaresi = asil;
    }
  });
  expect(s.pismis, 'binek ve otobüs motorları pişirilir').toEqual(expect.arrayContaining(['binek', 'dizel']));
  expect(s.calan, 'yakındaki hareketli araçlar ses alır').toBeGreaterThanOrEqual(1);
  expect(s.calan, 'kalite tavanı aşılmaz').toBeLessThanOrEqual(s.tavan);
  expect(s.rms, 'trafik duyulur').toBeGreaterThan(0.001);
});

// Yankı (S6): bölgeye göre yankı açılır; tünel geçişinde tünel yankısı seçilir.
test('yankı: bölge seçilir, ıslak ses açılır; tünel geçişinde tünel yankısı', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    const tunel = window.TUNEL && TUNEL.gecis;
    try {
      const acik = yankiBolgesi();
      if (window.TUNEL) TUNEL.gecis = () => true;
      const tunelde = yankiBolgesi();
      yankiSesi(true); await bekle(600);
      const d = SES.yanki.durum();
      if (window.TUNEL) TUNEL.gecis = tunel;
      yankiSesi(true); await bekle(600);
      return { acik, tunelde, durum: d, sonra: SES.yanki.durum(), kalite: SES.konum.tavan().yanki };
    } finally { if (window.TUNEL) TUNEL.gecis = tunel; window.sesKaresi = asil; }
  });
  expect(['acik', 'sokak', 'koprualti']).toContain(s.acik[0]);
  expect(s.tunelde[0], 'tünel geçişinde tünel bölgesi').toBe('tunel');
  if (s.kalite) {
    expect(s.durum.bolge).toBe('tunel');
    expect(Math.max(...s.durum.islak), 'tünelde ıslak ses açık').toBeGreaterThan(0.1);
    expect(s.sonra.bolge, 'tünelden çıkınca yankı tünel olmaz').not.toBe('tunel');
  }
});

// Ortam sesleri (S7, sentez kısmı): denize yakınken deniz, gece cırcır böcekleri, araçta kabin süzgeci.
test('ortam sesleri: deniz kıyısında deniz, gece cırcır, araçta kabin süzgeci', async () => {
  const s = await page.evaluate(async () => {
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    const eski = { x: player.x, y: player.y, DARK };
    try {
      const f = ferries[0];
      player.x = f.x; player.y = f.y; DARK = 1; ortamSesi(true);
      const denizde = SES.ortam.durum();
      Object.assign(player, { x: eski.x, y: eski.y }); DARK = 0; ortamSesi(true);
      const karada = SES.ortam.durum();
      return { denizde, karada, aracta: !!(player.car && player.hidden) };
    } finally { Object.assign(player, { x: eski.x, y: eski.y }); DARK = eski.DARK; window.sesKaresi = asil; }
  });
  expect(s.denizde.kurulu).toBe(true);
  expect(s.denizde.deniz, 'vapurun yerinde deniz sesi').toBeGreaterThan(0.5);
  expect(s.denizde.gece, 'gece cırcır böcekleri').toBeGreaterThan(0.2);
  expect(s.karada.gece, 'gündüz cırcır yok').toBe(0);
  if (s.aracta) expect(s.karada.kabin, 'araçta kabin süzgeci').toBeGreaterThan(0.5);
});

// Motor devri (surus.js sanziman, aracDurum; motor sesi devri buradan okur): gaz bırakıp yavaşlarken vites küçülür ama devir
// kırmızı çizgiye sıçramaz; devir hızla birlikte iner. Fizik durdurulur, şanzıman adımı (sanziman) testin verdiği hızla her
// 25 ms'de çalışır, ardından engineSound2; kaydedilen devir sentezin devri (c.rpmS, rölanti 0,08).
test('motor devri: gaz bırakıp yavaşlarken vites küçültmede devir sıçramaz', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const eski = { car: player.car, hidden: player.hidden, x: player.x, y: player.y, update: window.update };
    window.update = () => {};   // sürüş fiziği durur: hız yalnız testin verdiği
    // araç sabit (en yaygın model): vites sayısı aracın ivmesinden çıkar, rastgele hızlı bir araç 3 vitesle 0,75 azami hızda
    // ancak ikinci viteste olur ve "üst viteste" ön koşulu şansa kalırdı
    const c = mkCar(player.x + 30, player.y, 0, 'egea');
    const top = c.m.vmax * 0.97, r = [], vites = [];
    try {
      player.car = c; player.hidden = true;
      // vites 0 tabanlı kaydedilir (aracDurum.vites 1 tabanlı): eşikler şanzıman sürüşe taşınmadan önceki testle aynı
      const adim = async (v, gaz, kayit) => { c.thr = gaz; c.fw = v; c.vx = Math.cos(c.a) * v; c.vy = Math.sin(c.a) * v; sanziman(c, 0.025); engineSound2();
        if (kayit) { r.push(c.rpmS); vites.push(aracDurum(c).vites - 1); } await bekle(25); };
      for (let i = 0; i <= 160; i++) await adim(1 + top * 0.75 * i / 160, 1, false);   // tam gazla hızlan
      for (let i = 0; i <= 140; i++) await adim(1 + top * 0.75 * (1 - i / 140), 0, true);   // gazı bırak, yavaşla
    } finally { Object.assign(player, { car: eski.car, hidden: eski.hidden, x: eski.x, y: eski.y }); window.update = eski.update; engineSound2(); }
    let enCokArtis = 0; for (let i = 1; i < r.length; i++) enCokArtis = Math.max(enCokArtis, r[i] - r[i - 1]);
    let degisim = 0; for (let i = 1; i < vites.length; i++) if (vites[i] !== vites[i - 1]) degisim++;
    return { enCokArtis, enYuksek: Math.max(...r), ilk: r[0], ilkVites: vites[0], sonVites: vites[vites.length - 1], degisim };
  });
  expect(s.ilkVites, 'yüksek hızda üst viteste').toBeGreaterThan(1);
  expect(s.sonVites, 'yavaşlayınca vites küçülür').toBeLessThan(s.ilkVites);
  expect(s.enYuksek, 'gazsız yavaşlarken devir gaz bırakılan andakinden yükseğe çıkmaz').toBeLessThanOrEqual(s.ilk + 0.02);
  expect(s.enYuksek, 'gazsız yavaşlarken devir kırmızı çizgiye çıkmaz').toBeLessThan(0.95);
  expect(s.enCokArtis, 'vites küçültmede devir sıçramaz').toBeLessThan(0.15);
  expect(s.degisim, 'vites avı yok (her vites en çok bir kez değişir)').toBeLessThanOrEqual(7);
});

// Lastik sesi: yanlamada skidTick türü 'kayma' verir; kayınca arac bus'ında cıyaklama duyulur, kayma bitince susar.
test('lastik sesi: yanlamada kayma türü, kayınca cıyaklama, bitince susar', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const c = mkCar(player.x + 30, player.y, 0, 'parked');
    c.vx = 0; c.vy = 9; skidTick(c, 0.016); const yanlama = { tur: c.skidTur, miktar: c.skid };
    c.vx = 15; c.vy = 0; c.bp = 1; skidTick(c, 0.016); const fren = c.skidTur;
    c.vx = 3; c.vy = 0; c.bp = 0; skidTick(c, 0.016); const yok = c.skidTur;
    const olcer = AC.createAnalyser(); olcer.fftSize = 8192; SES.bus('arac').connect(olcer);
    const rms = () => { const d = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(d); let e = 0; for (const x of d) e += x * x; return Math.sqrt(e / d.length); };
    const tepe = () => { const f = new Float32Array(olcer.frequencyBinCount); olcer.getFloatFrequencyData(f); const b = AC.sampleRate / olcer.fftSize; let en = 0;
      for (let i = Math.floor(400 / b); i < 3000 / b; i++) if (f[i] > f[en]) en = i; return en * b; };
    // oyuncunun motoru da arac bus'ında: araçtan inmiş gibi bir kez çağrılıp susturulur, ölçüm boyunca da çağrılmaz
    const asil = window.engineSound2, araci = player.car; player.car = null; asil(); window.engineSound2 = () => {};
    try {
      SES.lastik.guncelle({ kayma: 0 }); await bekle(400); const sessiz = rms();
      for (let i = 0; i < 12; i++) { SES.lastik.guncelle({ kayma: 1, tur: 'kayma', hiz: 20 }); await bekle(50); }
      const kayarken = rms(), frekans = tepe(), d = SES.lastik.durum();
      for (let i = 0; i < 12; i++) { SES.lastik.guncelle({ kayma: 0 }); await bekle(50); }
      return { yanlama, fren, yok, sessiz, kayarken, sonra: rms(), frekans, d, st: AC.state };
    } finally { olcer.disconnect(); player.car = araci; window.engineSound2 = asil; }
  });
  expect(s.yanlama.tur, 'yanlamada tür kayma').toBe('kayma');
  expect(s.fren, 'kilitli frende tür fren').toBe('fren');
  expect(s.yok, 'kayma yoksa tür yok').toBeNull();
  expect(s.d.kurulu).toBe(true);
  if (s.st === 'running') {
    expect(s.kayarken, 'kayınca lastik duyulur').toBeGreaterThan(s.sessiz + 0.003);
    expect(s.sonra, 'kayma bitince susar').toBeLessThan(s.kayarken * 0.5);
    expect(s.frekans, 'cıyaklama 600–2000 Hz bandında').toBeGreaterThan(600);
    expect(s.frekans).toBeLessThan(2000);
  }
});

// Lastik sesi ve zemin: zemin sorgusu (ses/baglanti.js zeminTuru) zemin dokusunun malzemesini verir; Arnavut kaldırımında
// kaymadan giderken yuvarlanma uğultusu ve taş tıkırtısı duyulur, asfaltta ve dururken duyulmaz. engineSound2 zemini lastik
// sesine iletir.
test('lastik sesi: Arnavut kaldırımında kaymadan uğultu, asfaltta yok', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    let tas = null, asf = null;
    for (const r of ROADS) {
      const p = r.pts[(r.pts.length / 2) | 0], z = zeminTuru(p[0], p[1]);
      if (!tas && r.x && z === 'arnavut') tas = p; if (!asf && !r.x && z === 'asfalt') asf = p; if (tas && asf) break;
    }
    if (!tas || !asf) return { bulundu: false };
    // oyun yolu: oyuncu araçta, Arnavut kaldırımında giderken engineSound2 zemini lastik sesine verir
    const eski = { car: player.car, hidden: player.hidden };
    const c = mkCar(tas[0], tas[1], 0, 'egea'); c.vx = 10; c.vy = 0;
    let oyunZemini;
    try { player.car = c; player.hidden = true; engineSound2(); oyunZemini = SES.lastik.durum().zemin; }
    finally { player.car = eski.car; player.hidden = eski.hidden; }
    const olcer = AC.createAnalyser(); olcer.fftSize = 8192; SES.bus('arac').connect(olcer);
    const rms = () => { const d = new Float32Array(olcer.fftSize); olcer.getFloatTimeDomainData(d); let e = 0; for (const x of d) e += x * x; return Math.sqrt(e / d.length); };
    // oyuncunun motoru da arac bus'ında: araçtan inmiş gibi bir kez çağrılıp susturulur, ölçüm boyunca da çağrılmaz
    const asil = window.engineSound2, araci = player.car; player.car = null; asil(); window.engineSound2 = () => {};
    const sur = async o => { for (let i = 0; i < 12; i++) { SES.lastik.guncelle(o); await bekle(50); } return rms(); };
    try {
      const asfalt = await sur({ kayma: 0, hiz: 12, zemin: 'asfalt' }), dA = SES.lastik.durum();
      const arnavut = await sur({ kayma: 0, hiz: 12, zemin: 'arnavut' }), dT = SES.lastik.durum();
      const durunca = await sur({ kayma: 0, hiz: 0, zemin: 'arnavut' });
      return { bulundu: true, tasZemin: zeminTuru(tas[0], tas[1]), asfZemin: zeminTuru(asf[0], asf[1]), viyadukte: zeminTuru(tas[0], tas[1], 1),
        oyunZemini, asfalt, arnavut, durunca, dA, dT, st: AC.state };
    } finally { olcer.disconnect(); player.car = araci; window.engineSound2 = asil; SES.lastik.guncelle({ kayma: 0 }); }
  });
  expect(s.bulundu, 'haritada Arnavut kaldırımlı kapalı sokak ve asfalt yol var').toBe(true);
  expect(s.tasZemin).toBe('arnavut');
  expect(s.asfZemin).toBe('asfalt');
  expect(s.viyadukte, 'viyadük katında zemin asfalt').toBe('asfalt');
  expect(s.oyunZemini, 'engineSound2 aracın altındaki zemini lastik sesine verir').toBe('arnavut');
  expect(s.dA.ugultu, 'asfaltta yuvarlanma uğultusu yok').toBe(0);
  expect(s.dT.ugultu, 'Arnavut kaldırımında uğultu').toBeGreaterThan(0.3);
  expect(s.dT.tikirti, 'Arnavut kaldırımında tıkırtı').toBeGreaterThan(0.3);
  if (s.st === 'running') {
    expect(s.arnavut, 'Arnavut kaldırımında kaymadan da lastik duyulur').toBeGreaterThan(s.asfalt + 0.003);
    expect(s.durunca, 'durunca susar').toBeLessThan(s.arnavut * 0.5);
  }
});

// Lastik sesi ve yeni sürüş modeli: engineSound2 kayma sesini lastiklerin gerçek kayma açısından alır (surus.js aracDurum
// kaymaOn/kaymaArka; ses/hesap.js kaymaSesi). Arka tepe açısının iki katı kayarken cıyaklar, tutuş sınırının altında susar;
// eski modelde aynı açı alanları sesi değiştirmez (skidTick'in değeri geçer).
test('lastik sesi: yeni sürüş modelinde kayma açısından cıyaklama', async () => {
  const s = await page.evaluate(() => {
    const eski = { car: player.car, hidden: player.hidden, update: window.update };
    window.update = () => {};   // fizik durur: kayma açıları yalnız testin verdiği
    const tp = SURUS.yeni.lastik.tepeAci;
    const c = mkCar(player.x + 30, player.y, 0, 'egea'); c.vx = 14; c.vy = 0; c.skid = 0; c.skidTur = null; c.yuk = { on: 1, arka: 1 };
    const sur = (model, on, arka) => { c.model = model; c.kayma = { on: on * DER, arka: arka * DER, patinajOn: false, patinajArka: false };
      engineSound2(); const d = SES.lastik.durum(), a = aracDurum(c); return { kayma: d.kayma, tur: d.tur, ciyak: d.ciyak, aOn: a.kaymaOn, aArka: a.kaymaArka }; };
    try {
      player.car = c; player.hidden = true;
      return { tp, savrulma: sur('yeni', 2, tp * 2), normal: sur('yeni', tp * 0.5, tp * 0.4), sinirda: sur('yeni', tp, 2), eskiModel: sur('eski', 2, tp * 2) };
    } finally { Object.assign(player, { car: eski.car, hidden: eski.hidden }); window.update = eski.update; SES.lastik.guncelle({ kayma: 0 }); }
  });
  expect(s.savrulma.aArka, 'aracDurum kayma açısını derece verir').toBeCloseTo(s.tp * 2, 3);
  expect(s.savrulma.kayma, 'arka iki kat tepe açısında kayarken güçlü kayma sesi').toBeGreaterThan(0.5);
  expect(s.savrulma.tur).toBe('kayma');
  expect(s.savrulma.ciyak, 'cıyaklama çalar').toBeGreaterThan(0.3);
  expect(s.normal.kayma, 'tutuş sınırının altında ses yok').toBe(0);
  expect(s.sinirda.kayma, 'ön lastik sınırda: hafif').toBeGreaterThan(0);
  expect(s.sinirda.kayma).toBeLessThan(0.2);
  expect(s.eskiModel.kayma, 'eski modelde açı alanı sesi değiştirmez').toBe(0);
});

// Yankı, köprü altı: teknedeyken ya da yüzerken köprü güvertesinin (Galata Köprüsü) altında viyadük altı yankısı;
// karada hAt güverteyi zemin saydığı için köprü altı yoktur.
test('yankı: suda köprü güvertesinin altında köprü altı yankısı, karada değil', async () => {
  const s = await page.evaluate(() => {
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    const [gx, gy] = P(41.020028, 28.973179);          // Galata Köprüsü açılır açıklığın ortası (galatakoprusu.js MERKEZ)
    const eski = { x: player.x, y: player.y, arac: ULASIM.U.arac };
    try {
      player.x = gx; player.y = gy; ULASIM.U.arac = null;
      const karada = yankiBolgesi();
      ULASIM.U.arac = { tur: 'tekne' }; const teknede = yankiBolgesi();
      ULASIM.U.arac = { tur: 'yuzme' }; const yuzerken = yankiBolgesi();
      ULASIM.U.arac = { tur: 'heli' }; const helide = yankiBolgesi();
      player.x = gx + 400; player.y = gy + 400; ULASIM.U.arac = { tur: 'tekne' }; const acikta = yankiBolgesi();
      return { karada, teknede, yuzerken, helide, acikta, guverte: KOPRUH(gx, gy, hAt0(gx, gy)) - hAt0(gx, gy) };
    } finally { Object.assign(player, { x: eski.x, y: eski.y }); ULASIM.U.arac = eski.arac; window.sesKaresi = asil; }
  });
  expect(s.guverte, 'Galata güvertesi suyun ≈8,6 m üstünde').toBeGreaterThan(3);
  expect(s.teknede[0], 'teknede güverte altı').toBe('koprualti');
  expect(s.yuzerken[0], 'yüzerken güverte altı').toBe('koprualti');
  expect(s.karada[0], 'karada (güvertenin üstü) köprü altı değil').not.toBe('koprualti');
  expect(s.helide[0], 'helikopterde köprü altı değil').not.toBe('koprualti');
  expect(s.acikta[0], 'köprüden uzakta köprü altı değil').not.toBe('koprualti');
});

// Engelleme: dinleyici ile kaynak arasında bina varsa kaynak boğuklaşır ve kısılır; doğru binaların üstünden geçiyorsa
// (ikisi de yüksekte) ya da arada bina yoksa engel yok. Bina, oyuncunun çevresinde çarpışma ızgarası taranarak bulunur.
test('engelleme: bina arkasındaki kaynak boğuk ve kısık, açıkta ve havadan engel yok', async () => {
  const s = await page.evaluate(async () => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    const dolu = (x, y, r) => { const q = pushCircle(x, y, r); return !!(q[0] || q[1]); };
    let ornek = null, acik = null;
    for (let i = -60; i <= 60 && !(ornek && acik !== null); i++) for (let j = -60; j <= 60 && !(ornek && acik !== null); j++) {
      const x = player.x + i * 4, y = player.y + j * 4;
      if (!ornek && dolu(x, y, 0.1)) for (const [c, n] of [[1, 0], [0, 1]]) {
        let A = null, B = null;
        for (let d = 4; d < 40 && !(A && B); d += 2) {
          if (!A && !dolu(x + c * d, y + n * d, 0.5)) A = [x + c * d, y + n * d];
          if (!B && !dolu(x - c * d, y - n * d, 0.5)) B = [x - c * d, y - n * d];
        }
        if (A && B && Math.hypot(A[0] - B[0], A[1] - B[1]) > 10) { ornek = { A, B }; break; }
      }
      if (acik === null && !dolu(x, y, 0.5)) {
        let bos = true; for (let t = 0; t <= 30 && bos; t += 1) if (dolu(x + t, y, 0.5)) bos = false;
        if (bos) acik = engelPayi([x, hAt(x, y) + 2, y], [x + 30, hAt(x + 30, y) + 2, y]);
      }
    }
    const r = { bulundu: !!ornek, acik };
    if (ornek) {
      const { A, B } = ornek, hA = hAt(A[0], A[1]) + 1.6, hB = hAt(B[0], B[1]) + 1.6;
      r.arka = engelPayi([A[0], hA, A[1]], [B[0], hB, B[1]]);
      r.havadan = engelPayi([A[0], hA + 30, A[1]], [B[0], hB + 30, B[1]]);   // doğru baştan sona yerden 30 m yukarıda
    }
    // Kaynak: sorgu 1 dönerken kazanç ve kesim düşer, 0 dönünce geri açılır
    const asil = window.sesKaresi; window.sesKaresi = () => {};
    const a = SES.baglam(), k = new SES.konum.Kaynak({ bus: 'dunya' }), [dx, dy, dz] = SES.konum.durum().dinleyici;
    const yakin = () => k.konum(dx + 6, dy, dz + 6);   // dinleyicinin yanında: hava emilimi süzgeci açık kalsın
    try {
      SES.konum.engel(() => 1); yakin(); await bekle(150); yakin(); await bekle(700);
      r.kapali = { kazanc: k.engelG.gain.value, kesim: k.hava.frequency.value };
      SES.konum.engel(() => 0); await bekle(250); yakin(); await bekle(700);
      r.acildi = { kazanc: k.engelG.gain.value, kesim: k.hava.frequency.value };
    } finally { k.kapat(); SES.konum.engel(engelPayi); window.sesKaresi = asil; }
    r.tavan = SES.konum.tavan().engel; r.st = a.state;
    return r;
  });
  expect(s.bulundu, 'oyuncunun çevresinde bina bulunur').toBe(true);
  expect(s.arka, 'binanın iki yanı arasında engel').toBeGreaterThan(0.3);
  expect(s.havadan, 'doğru binanın üstünden geçiyorsa engel yok').toBe(0);
  expect(s.acik, 'arada bina yoksa engel yok').toBe(0);
  if (s.tavan && s.st === 'running') {
    expect(s.kapali.kazanc, 'tam engelde ≈ -7 dB').toBeLessThan(0.6);
    expect(s.kapali.kesim, 'tam engelde boğuk').toBeLessThan(1500);
    expect(s.acildi.kazanc, 'engel kalkınca kazanç geri gelir').toBeGreaterThan(0.9);
    expect(s.acildi.kesim, 'engel kalkınca süzgeç açılır').toBeGreaterThan(5000);
  }
});

test('Avrasya Tüneli: araçla Avrupa ağzına girilir, ücret düşer, araç Asya çıkışında belirir', async () => {
  const r = await page.evaluate(() => {
    const c = window.__testAraci, A = TUNEL.AGIZ[0];
    wanted = 0; state.money = 100; TUNEL.T.cd = 0;
    c.x = A.gx - Math.cos(A.ga) * 25; c.y = A.gy - Math.sin(A.ga) * 25; c.a = A.ga;
    let girdi = false;
    for (let i = 0; i < 80 && !girdi; i++) { c.vx = Math.cos(A.ga) * 12; c.vy = Math.sin(A.ga) * 12; update(0.05); girdi = TUNEL.gecis(); }
    const para = state.money;
    for (let i = 0; i < 200 && TUNEL.gecis(); i++) update(0.05);
    return { girdi, para, bitti: !TUNEL.gecis(), uzak: Math.hypot(c.x - A.cx, c.y - A.cy), yolda: walk(c.x, c.y), hiz: Math.hypot(c.vx, c.vy) };
  });
  expect(r.girdi, 'araç ağza doğru sürülünce geçiş başlamalı').toBe(true);
  expect(r.para, 'gişe ₺40 almalı').toBe(60);
  expect(r.bitti, 'geçiş bitmeli').toBe(true);
  expect(r.uzak, 'araç Asya çıkışında olmalı').toBeLessThan(40);
  expect(r.yolda, 'çıkış yolun üstünde olmalı').toBe(true);
  expect(r.hiz, 'araç hızını korumalı').toBeGreaterThan(5);
  await ilerlet(1, true);
});

test('Viyadük: araç rampadan üst kata çıkar, güvertede yükselir, korkuluk düşürmez, öteki uçtan iner', async () => {
  await ilerlet(1, true);                                    // viyadukler.js ilk adımda kurulur
  const r = await page.evaluate(() => {
    const V = VIYADUK.V, c = window.__testAraci;
    const v = V.yol.reduce((a, b) => (b.L > a.L ? b : a));   // en uzun viyadük (haritaya özgü değil)
    const yuk = () => { KAT = c.kat | 0; const h = hAt(c.x, c.y) - hAt0(c.x, c.y); KAT = player.kat | 0; return h; };
    const e0 = v.ek[0];
    c.x = e0.x - e0.tx * 15; c.y = e0.y - e0.ty * 15; c.a = Math.atan2(e0.ty, e0.tx); c.kat = 0;
    let enYuksek = 0, ortada = null;
    for (let i = 0; i < 4000; i++) {
      let ia = 0, bd = 1e9; v.ek.forEach((q, j) => { const d = Math.hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; ia = j; } });
      const t = v.ek[Math.min(v.ek.length - 1, ia + 5)]; if (ia < v.ek.length - 3) c.a = Math.atan2(t.y - c.y, t.x - c.x);
      c.vx = Math.cos(c.a) * 14; c.vy = Math.sin(c.a) * 14; update(0.05);
      enYuksek = Math.max(enYuksek, yuk());
      if (!ortada && ia > v.ek.length / 2) ortada = { kat: c.kat | 0, ia };
      if (ia >= v.ek.length - 1 && bd > 25) break;
    }
    const indi = { kat: c.kat | 0, h: yuk() };
    // ortadan yana sür: korkuluk tutmalı
    const e = v.ek[(v.ek.length / 2) | 0], yana = Math.atan2(e.tx, -e.ty);
    c.x = e.x; c.y = e.y; c.kat = 1; c._vk = [e.x, e.y]; c.a = yana;
    for (let i = 0; i < 60; i++) { c.vx = Math.cos(yana) * 10; c.vy = Math.sin(yana) * 10; update(0.05); }
    const kenar = { kat: c.kat | 0, h: yuk() };
    c.kat = 0; c.x = e0.x - e0.tx * 15; c.y = e0.y - e0.ty * 15; c.vx = c.vy = 0; player.kat = 0;
    return { n: V.yol.length, kenarSay: V.kenar.size, enYuksek, ortada, indi, kenar, H: e.h - hAt0(e.x, e.y) };
  });
  expect(r.n, 'haritada viyadük olmalı').toBeGreaterThan(0);
  expect(r.kenarSay, 'trafik grafiğinde viyadük kenarı olmalı').toBeGreaterThan(0);
  expect(r.ortada && r.ortada.kat, 'araç güvertenin ortasında üst katta olmalı').toBe(1);
  expect(r.enYuksek, 'araç güvertede zeminden yükselmeli').toBeGreaterThan(4);
  expect(r.indi.kat, 'öteki uçtan inince zemine dönmeli').toBe(0);
  expect(r.kenar.kat, 'korkuluğa sürülen araç güvertede kalmalı').toBe(1);
  expect(r.kenar.h, 'korkulukta araç düşmemeli').toBeGreaterThan(r.H - 1.5);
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

test('İstiklal: cepheler, nostaljik tramvay, Taksim Meydanı ve simge yapılar kurulur', async () => {
  // önceki test oyuncuyu arabaya bindirmiş olabilir: 3B kurulum arabanın yerine bakar, araba da taşınır
  const once = await page.evaluate(() => { const c = player.car; return { x: player.x, y: player.y, cx: c && c.x, cy: c && c.y }; });
  await page.evaluate(() => { const q = at(ISTIKLAL.YOL, 600), x = q[0] - q[3] * 5, y = q[1] + q[2] * 5; player.x = x; player.y = y; if (player.car) { player.car.x = x; player.car.y = y; } });
  await ilerlet(3, true);
  const s = await page.evaluate(() => {
    // tramvay Taksim durağından kalkar (açılıştaki yeri): gerçek zamanlı kare döngüsü tramvayı makinenin hızına göre başka bir yere
    // getirmiş olur; tam bir durağa girerken yakalanırsa 8 sn bekler ve 10 sn'de 5 m gidemez
    const T = ISTIKLAL_TRAMVAY; T.s = 9.5; T.dir = 1; T.v = 0; T.bekle = 0; const s0 = T.s;
    for (let i = 0; i < 300; i++) update(0.033);   // 10 sn
    render3d(0.033);
    const ad = n => !!R3.scene.getObjectByName(n);
    return { bina: ISTIKLAL.BINA.length, yol: ISTIKLAL.YOL.len, yurudu: Math.abs(T.s - s0), tramvay: ad('nostaljikTramvay'), hat: ad('istiklalHat'), tezgah: ad('istiklalTezgah'), simge: ad('istiklalSimge'), taksim: ad('taksimMeydani') };
  });
  expect(s.yol, 'İstiklal ≈1,3 km olmalı').toBeGreaterThan(1200);
  expect(s.bina, 'caddeye bakan cepheler bulunmalı').toBeGreaterThan(100);
  expect(s.yurudu, 'tramvay duraktan çıkıp ilerlemeli').toBeGreaterThan(5);
  for (const k of ['tramvay', 'hat', 'tezgah', 'simge', 'taksim']) expect(s[k], k + ' sahnede olmalı').toBe(true);
  await page.evaluate(o => { player.x = o.x; player.y = o.y; if (player.car && o.cx != null) { player.car.x = o.cx; player.car.y = o.cy; } }, once);
  await ilerlet(1, true);
});

test('Galata Köprüsü: 42 m güverte 8,6 m yüksekte, kuleler, alt kat ve ayaklar kurulur', async () => {
  await ilerlet(1, true);
  const s = await page.evaluate(() => {
    const K = GALATA_KOPRUSU, G = K.G, nok = (s, d) => { const [x, y] = K.w(s, d); return { yuru: walk(x, y), h: hAt(x, y) }; };
    const grup = R3.scene.getObjectByName('galataKoprusu');
    return { grup: !!grup, orta: nok(0, 0), kenar: nok(100, 19), dis: nok(100, 27), boy: G.s1 - G.s0, alt: G.L1 - G.L0,
      ayak: KOPRU.K.ayaklar.filter(q => q[4]).length, olta: G.olta.length };
  });
  expect(s.grup, 'köprü modeli sahnede olmalı').toBe(true);
  expect(s.boy, 'köprü ≈450 m su üstünde').toBeGreaterThan(400);
  expect(s.orta.yuru && s.kenar.yuru, 'güverte yürünür olmalı').toBe(true);
  expect(s.orta.h, 'güverte 8,6 m').toBeCloseTo(8.6, 1);
  expect(s.dis.yuru, '42 m dışı yürünmez').toBe(false);
  expect(s.alt, 'alt kat lokantaları').toBeGreaterThan(60);
  expect(s.ayak, 'ayak çarpışmaları').toBeGreaterThan(50);
  expect(s.olta, 'oltalar').toBeGreaterThan(10);
});

test('Şükrü Saraçoğlu: stat yerinde kurulur, tribünler ve çatı var, yaya ve araç içine giremez', async () => {
  const once = await page.evaluate(() => { const c = player.car; return { x: player.x, y: player.y, cx: c && c.x, cy: c && c.y }; });
  // araçtaysa araç da taşınır (3B kurulum aracın yerine bakar)
  await page.evaluate(() => { const [x, y] = SUKRU.w(0, -120); player.x = x; player.y = y; if (player.car) { player.car.x = x; player.car.y = y; } });
  await ilerlet(2, true);
  const s = await page.evaluate(() => {
    const S = SUKRU, G = S.G, [la, lo] = [40.987627, 29.036939], [px, py] = P(la, lo);
    // dışarıdan merkeze doğru yürü: cephede durmalı
    let [x, y] = S.w(0, -110);
    for (let i = 0; i < 900; i++) {
      const dx = S.O[0] - x, dy = S.O[1] - y, L = Math.hypot(dx, dy); if (L < 0.5) break;
      const nx = x + dx / L * 0.15, ny = y + dy / L * 0.15; if (walk(nx, ny)) { x = nx; y = ny; }
      const q = pushCircle(x, y, 0.4); x += q[0]; y += q[1];
    }
    const [ys, yd] = S.yerel(x, y);
    // araç yarıçapıyla sahanın ortasına konan nokta dışarı itilir
    const [ox, oy] = S.w(0, 0), it = pushCircle(ox, oy, 1.2);
    return { grup: !!R3.scene.getObjectByName('sukruSaracoglu'), merkez: Math.hypot(S.O[0] - px, S.O[1] - py), koltuk: G.koltuk, ucgen: G.ucgen,
      yaya: S.tBul(ys, yd), arac: Math.hypot(it[0], it[1]), dis: walk(...S.w(0, -(40 + S.TDIS + 6))) };
  });
  expect(s.grup, 'stat modeli sahnede olmalı').toBe(true);
  expect(s.merkez, 'saha ortası gerçek konumda').toBeLessThan(1);
  expect(s.koltuk, 'gerçek kapasiteye yakın koltuk (≈47 bin)').toBeGreaterThan(40000);
  expect(s.ucgen, 'tribün, çatı ve cephe kurulmuş').toBeGreaterThan(30000);
  expect(s.dis, 'stadın önü yürünür').toBe(true);
  expect(s.yaya, 'yaya cephede durur, içeri giremez').toBeGreaterThan(40);
  expect(s.arac, 'içeride kalan araç dışarı itilir').toBeGreaterThan(0.1);
  await page.evaluate(o => { player.x = o.x; player.y = o.y; if (player.car && o.cx != null) { player.car.x = o.cx; player.car.y = o.cy; } }, once);
  await ilerlet(1, true);
});
