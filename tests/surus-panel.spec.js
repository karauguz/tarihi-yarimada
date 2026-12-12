// Sürüş ayar paneli (surus-panel.js): yalnız ?surus=panel ile etkin, F8 açar, Tweakpane CDN'den yüklenir.
// Denenenler: panel kurulur; ayar değişince "yerel ayar" işareti çıkar ve sürüşe işler; içe aktarma geçersiz değeri reddeder;
// çevrimiçi yarışta ayarlar resmî değerlere döner ve panel kilitlenir; panelde yazılan tuş oyuna gitmez; bayraksız oyunda panel yoktur.
// ?surus=yeni: oyuncunun arabası yeni modelle sürülür, F9 eskiye geçer, çevrimiçi yarışta eski model; lastik izi gerçek kaymadan; hasar yalnız yeni modelde; devrik araç itilerek doğrulur.
const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });
let page, hatalar = [];
const YOKSAY = [/favicon/i, /Failed to load resource/i, /pointer ?lock/i, /AudioContext/i, /GPU stall|GL Driver Message|WebGL/i];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !YOKSAY.some(r => r.test(m.text()))) hatalar.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.goto('/?surus=panel');
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await page.evaluate(() => { Storage.prototype.setItem = function () {}; startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => MODE === 'world', null, { timeout: 240000 });
  // başsız tarayıcıda yazılımla çizilen kare çok yavaş: çizim döngüsü durur, oyunu test ilerletir
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
});
test.afterAll(async () => { await page.close(); });
test.beforeEach(() => { hatalar = []; });
test.afterEach(() => { expect(hatalar, 'sayfada JavaScript hatası olmamalı').toEqual([]); });

test('F8 paneli açar: Tweakpane yüklenir, dört sekme kurulur', async () => {
  expect(await page.evaluate(() => SURUS_PANEL.etkin)).toBe(true);
  await page.keyboard.press('F8');
  await page.waitForFunction(() => SURUS_PANEL.durum.durum !== 'yukleniyor' && SURUS_PANEL.durum.durum !== 'kapali', null, { timeout: 60000 });
  expect(await page.evaluate(() => SURUS_PANEL.durum.hata)).toBe(null);
  await expect(page.locator('#surusPanel')).toBeVisible();
  await expect(page.locator('#surusPanel .tp-tbiv_b')).toHaveCount(4);
  await page.keyboard.press('F8');
  await expect(page.locator('#surusPanel')).toBeHidden();
  await page.keyboard.press('F8');
  await expect(page.locator('#surusPanel')).toBeVisible();
});

test('ayar değişince yerel ayar işareti çıkar ve sürüşe işler; resmî değerlere dönülür', async () => {
  const r = await page.evaluate(() => {
    const once = sifirYuz(MODELS.egea);
    const sonuc = SURUS_PANEL.iceAktar(JSON.stringify({ surus: { ivme: 2.4, elFreni: { sert: -3 }, uydurma: 1 } }));
    return { once, sonra: sifirYuz(MODELS.egea), sonuc, fark: surusFark().map(f => f.yol) };
  });
  expect(r.sonuc.uygulanan).toEqual(['ivme']);
  expect(r.sonuc.reddedilen.map(x => x.yol).sort()).toEqual(['elFreni.sert', 'uydurma']);
  expect(r.fark).toEqual(['ivme']);
  expect(r.sonra).toBeLessThan(r.once - 0.5);
  await expect(page.getByText('YEREL SÜRÜŞ AYARI · 1 değişiklik')).toBeVisible();
  await page.evaluate(() => SURUS_PANEL.sifirla());
  expect(await page.evaluate(() => surusFark().length)).toBe(0);
  await expect(page.getByText(/YEREL SÜRÜŞ AYARI/)).toBeHidden();
});

test('panelde yazılan tuş oyuna gitmez', async () => {
  await page.locator('#surusPanel .tp-tbiv_b').first().click();
  const giris = page.locator('#surusPanel input').first();
  await giris.focus();
  await page.keyboard.down('KeyW');
  expect(await page.evaluate(() => !!keys.KeyW)).toBe(false);
  await page.keyboard.up('KeyW');
});

test('çevrimiçi yarışta ayarlar resmî değerlere döner, panel kilitlenir', async () => {
  await page.evaluate(() => { surusUygula({ ivme: 2.6 }); window.YARIS = window.YARIS || { Y: {} }; YARIS.Y.yaris = { id: 1, oyuncular: [] }; });
  await page.waitForFunction(() => SURUS_PANEL.durum.kilit === true, null, { timeout: 10000 });
  const r = await page.evaluate(() => ({ fark: surusFark().length, ivme: SURUS.ivme, ice: SURUS_PANEL.iceAktar('{"ivme":3}'), kapali: SURUS_PANEL.durum.sayfa.every(p => p.children.every(b => b.disabled)) }));
  expect(r).toEqual({ fark: 0, ivme: 1.8, ice: null, kapali: true });
  await page.evaluate(() => { YARIS.Y.yaris = null; });
  await page.waitForFunction(() => SURUS_PANEL.durum.kilit === false, null, { timeout: 10000 });
});

test('bayraksız oyunda panel yoktur', async ({ browser }) => {
  const p = await browser.newPage();
  await p.goto('/');
  await p.waitForFunction(() => typeof SURUS_PANEL !== 'undefined', null, { timeout: 240000 });
  await p.keyboard.press('F8');
  expect(await p.evaluate(() => SURUS_PANEL.etkin)).toBe(false);
  await expect(p.locator('#surusPanel')).toHaveCount(0);
  await p.close();
});

test('?surus=yeni: oyuncunun arabası yeni modelle sürülür, F9 eskiye geçer, çevrimiçi yarışta eski model', async ({ browser }) => {
  const p = await browser.newPage();
  const hata = [];
  p.on('pageerror', e => hata.push(e.message));
  await p.goto('/?surus=yeni');
  await p.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 240000 });
  await p.evaluate(() => { Storage.prototype.setItem = function () {}; startGame(); if (window.FARE) FARE.kilit = () => true; });
  await p.waitForFunction(() => MODE === 'world', null, { timeout: 240000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const adim = () => p.evaluate(() => { const c = player.car; carPhys(c, 1 / 60, 1, 0, false); return { model: c.model, etiket: SURUS_SECIM.etiket.textContent }; });
  await p.evaluate(() => { const c = mkCar(player.x, player.y, 0, 'egea'); cars.push(c); player.car = c; player.hidden = true; });
  const yeni = await adim();
  await p.keyboard.press('F9');
  const eski = await adim();
  await p.keyboard.press('F9');
  await p.evaluate(() => { window.YARIS = window.YARIS || { Y: {} }; YARIS.Y.yaris = { id: 1, oyuncular: [] }; });
  // etiket 500 ms'lik zamanlayıcıyla yazılır: sabit beklemek yavaş makinede yetişmiyordu; yazılana dek bekle (yazılmazsa test kırılır)
  await p.waitForFunction(() => /yarış/.test(SURUS_SECIM.etiket.textContent), null, { timeout: 15000 }).catch(() => {});
  const yaris = await adim();
  await p.evaluate(() => { YARIS.Y.yaris = null; });
  // lastik izi yeni modelde gerçek kaymadan: arka kayınca iz var, kayma yokken (hız yüksek olsa da) yok
  const iz = await p.evaluate(() => {
    const c = mkCar(player.x, player.y, 0, 'egea'), D = Math.PI / 180;
    Object.assign(c, { model: 'yeni', vx: 15, vy: 0, bp: 0, hb: false });
    c.kayma = { on: 2 * D, arka: 30 * D, govde: 0, patinajOn: 0, patinajArka: 0 }; skidTick(c, 1 / 60); const kayarken = c.skid;
    c.kayma = { on: 1 * D, arka: 1 * D, govde: 0, patinajOn: 0, patinajArka: 0 }; skidTick(c, 1 / 60); const tutarken = c.skid;
    return { kayarken: kayarken > 0.3, tutarken };
  });
  expect(iz).toEqual({ kayarken: true, tutarken: 0 });
  // hasar yalnız yeni modelde; devrik araca E: binilmez, itilir, araç doğrulur
  const hd = await p.evaluate(() => {
    const c = mkCar(player.x + 6, player.y, 0, 'egea'); cars.push(c); const eski = player.car; player.car = c; player.hidden = true;
    carPhys(c, 1 / 60, 0, 0, false); damage(c, 30, 1, 0); const yeniHp = c.hp;
    const e = mkCar(player.x + 12, player.y, 0, 'egea'); cars.push(e); player.car = e; SURUS_SECIM.yeni = false; carPhys(e, 1 / 60, 0, 0, false); damage(e, 30, 1, 0); const eskiHp = e.hp; SURUS_SECIM.yeni = true;
    player.car = null; player.hidden = false; c.devrik = { aci: Math.PI, hedef: Math.PI, yon: 1, t: 0, neden: 'test', kendi: false, donus: false };
    const [x, y] = doorPos(c, 1); player.x = x; player.y = y; toggleCar(); const anim = player.anim && player.anim.k, bindi = player.car === c;
    // oyunun kendi güncellemesiyle (update): itme ve boştaki devrik aracın doğrulması oyuncu araçta değilken de ilerlemeli
    for (let i = 0; i < 6 * 60 && c.devrik; i++) update(1 / 60);
    const sonuc = { yeniHp: yeniHp < 100, eskiHp, anim, bindi, dogruldu: !c.devrik };
    for (const o of [c, e]) cars.splice(cars.indexOf(o), 1); player.car = eski; return sonuc;
  });
  expect(hd).toEqual({ yeniHp: true, eskiHp: 100, anim: 'it', bindi: false, dogruldu: true });
  // görünen hasar: iki sert önden çarpmada tampon ve kaput kopar (yere düşen iki enkaz, motor bölmesi görünür), ön cam çatlar ve
  // kırıntı serpilir (üçüncü enkaz); tamirde hepsi yerine döner
  await p.evaluate(() => ARAC.yukle('egea'));
  await p.waitForFunction(() => !!ARAC.modeller.egea, null, { timeout: 60000 });
  const parca = await p.evaluate(() => {
    const c = mkCar(player.x + 8, player.y, 0, 'egea'); c.model = 'yeni';
    hasarIsle(c, 14, c.L / 2, 0.3); hasarIsle(c, 14, c.L / 2, -0.3);
    const D = ARAC.hasarDurum(c), o = carMesh(c); R3.scene.add(o); o.userData.yakin(true);
    slopeSet(o, c.x, c.y, c.a, Math.max(1.4, c.L * 0.8), c.Wd / 2);   // sync3 gibi: grup aracın yerinde (enkaz oradan düşer)
    const n0 = ARAC.enkazlar.length, I0 = ARAC.geo('egea').govde.index.count; ARAC.hasarGoster(o, c); const u = o.userData.lod;
    const sonra = { bolme: !!u.parcaG && u.parcaG.children.length > 0, gizli: u.hasar.index.count < I0, enkaz: ARAC.enkazlar.length - n0, cam: o.userData.camK };
    // kaput düz bir çizgiden kopar: kaput üçgenlerinin hiçbir köşesi ön camın dibindeki kesim çizgisinin gerisinde kalmaz (üçgen
    // üçgen seçilince kenar testere dişi oluyordu). Uzak (sade) örgüde de kaput yoktur: kaputun üst yüzüne denk gelen üçgen kalmaz.
    const G = ARAC.geo('egea'), kb = ARAC.kabin('egea'), xK = kb.xf + 0.03, KP = G.kes.attributes.position.array, KI = G.kes.index.array;
    let enGeri = 1e9; for (const t of ARAC.parcaBolge('egea').kaput.tri) for (let k = 0; k < 3; k++) enGeri = Math.min(enGeri, KP[KI[t + k] * 3]);
    o.userData.icAcik = false; ARAC.duzey(o, 500); const ug = u.gv.geometry, UP = ug.attributes.position.array, UI = ug.index.array;
    let kaputUst = 0; for (let t = 0; t < UI.length; t += 3) { const a = UI[t] * 3, b = UI[t + 1] * 3, d = UI[t + 2] * 3, x = (UP[a] + UP[b] + UP[d]) / 3, y = (UP[a + 1] + UP[b + 1] + UP[d + 1]) / 3, z = (UP[a + 2] + UP[b + 2] + UP[d + 2]) / 3;
      if (x > xK + 0.15 && x < xK + 0.5 && Math.abs(z) < kb.sw * 0.5 && y > kb.belt * 0.95) kaputUst++; }
    const kenar = { duz: enGeri >= xK - 1e-4, uzak: u.li === 1 && kaputUst === 0 }; ARAC.duzey(o, 0);
    // enkaz yere düşer ve yatar (oyunun saatinden bağımsız: enkaz(T) kendi adımını T farkından alır)
    let t = 1000; for (let i = 0; i < 240; i++) ARAC.enkaz(t += 1 / 60);
    const e = ARAC.enkazlar.slice(n0).find(k => k.kok); const yerde = !!e && e.yat && Math.abs(e.kok.position.y - hAt(e.kok.position.x, e.kok.position.z)) < 0.8;
    c.dents = []; ARAC.hasarGoster(o, c);
    const tamir = { sarkan: !!u.parcaG, hasar: !!u.hasar, cam: o.userData.camK };
    R3.scene.remove(o); return { durum: [D.p.onTampon, D.p.kaput >= 1, D.cam & 1], sonra, kenar, yerde, tamir };
  });
  expect(parca).toEqual({ durum: [2, true, 1], sonra: { bolme: true, gizli: true, enkaz: 3, cam: 1 }, kenar: { duz: true, uzak: true }, yerde: true, tamir: { sarkan: false, hasar: false, cam: 0 } });
  expect({ yeni, eski: eski.model, yaris }).toEqual({
    yeni: { model: 'yeni', etiket: 'YENİ SÜRÜŞ · F9' }, eski: 'eski', yaris: { model: 'eski', etiket: 'ESKİ SÜRÜŞ (yarış) · F9' },
  });
  expect(hata).toEqual([]);
  await p.close();
});
