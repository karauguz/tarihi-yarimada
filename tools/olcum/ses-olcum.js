// Ses maliyeti ölçümü (salt okunur; docs/tasarim/ses-plani.md "Ölçüm"): oyunu Playwright'la açar, oyuncuyu kalabalık bir
// yerde bir aracın içine koyar ve aynı karelerin süresini ses KAPALI (bağlam askıda, ses karesi çağrılmaz) ve ses AÇIK
// (bağlam çalışıyor, engineSound2 + sesKaresi) olarak ölçer. Ölçülenler:
//   · ana iş parçacığı: kare süresi (update + render3d [+ ses]) ve yalnız ses karesinin süresi (medyan, p95);
//   · gerçek döngü: oyunun kendi requestAnimationFrame döngüsü birkaç saniye serbest bırakılır, kare aralığı ses açık ve
//     kapalı karşılaştırılır (ses iş parçacığının işlemciyi paylaşması burada görünür);
//   · ses iş parçacığı: tarayıcı AudioContext.playoutStats veriyorsa düşen kare (glitch) sayısı; yoksa "yok" yazılır.
// Sıra ABAB (kapalı, açık, kapalı, açık): makine yükündeki kayma iki tarafa eşit dağılsın.
//
//   node tools/olcum/ses-olcum.js                       -> başsız Chromium (yazılım GPU'su), DÜŞÜK ve ORTA
//   node tools/olcum/ses-olcum.js --gpu                  -> görünür pencere, makinenin GPU'su, üç profil
//   node tools/olcum/ses-olcum.js --profil 1 --cikti sonuc.json
//
// Salt okunurluk tools/olcum/olcum.js'teki gibi: depolama yazmaları sayfa betiklerinden önce etkisiz kılınır ve sayılır,
// Supabase istekleri engellenir, IndexedDB ve çerez kapalıdır, tarayıcı profili geçicidir. Diske yalnız --cikti yazılır.
// Yazılım GPU'sunda render3d süresi gerçeği yansıtmaz; ses karesi süresi (ana iş parçacığında saf JS) yine anlamlıdır.
'use strict';
const { chromium } = require('@playwright/test');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs'), http = require('http');

const KOK = path.resolve(__dirname, '..', '..');
const arg = (ad, vars) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : vars; };
const GPU = process.argv.includes('--gpu');
const PORT = +arg('--port', 8798);
const CIKTI = arg('--cikti', null);
const KARE = +arg('--kare', 120);
const SERBEST_SN = +arg('--serbest', 5);
const PROFILLER = arg('--profil', GPU ? '0,1,2' : '0,1').split(',').map(Number);
const YER = [41.01735, 28.97215];   // Eminönü: trafik, vapur, sokak yankısı, deniz ortamı bir arada

function sunucuBaslat() {
  const p = spawn(process.execPath, [path.join(KOK, 'tools', 'test', 'sunucu.js'), KOK, String(PORT)], { stdio: 'ignore' });
  return new Promise((ok, red) => {
    const t0 = Date.now();
    const dene = () => http.get(`http://127.0.0.1:${PORT}/index.html`, r => { r.resume(); ok(p); })
      .on('error', () => Date.now() - t0 > 15000 ? red(new Error('sunucu açılmadı')) : setTimeout(dene, 200));
    dene();
  });
}

function koruma(profil) {
  const W = window.__YAZMA = { storage: 0, anahtarlar: [], idb: 0, cerez: 0 };
  const KEY = 'istanbulmaca_kalite', gi = Storage.prototype.getItem;
  Storage.prototype.setItem = function (k) { W.storage++; if (W.anahtarlar.indexOf(k) < 0) W.anahtarlar.push(String(k)); };
  Storage.prototype.removeItem = function (k) { W.storage++; if (W.anahtarlar.indexOf(k) < 0) W.anahtarlar.push(String(k)); };
  Storage.prototype.clear = function () { W.storage++; };
  Storage.prototype.getItem = function (k) { return k === KEY ? JSON.stringify({ sec: profil }) : gi.call(this, k); };
  try { Object.defineProperty(window, 'indexedDB', { value: { open() { W.idb++; throw new Error('ölçümde IndexedDB kapalı'); } } }); } catch (e) {}
  try { Object.defineProperty(document, 'cookie', { get: () => '', set: () => { W.cerez++; } }); } catch (e) {}
}

async function olc(tarayici, profil) {
  const ctx = await tarayici.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
  let supabase = 0;
  await ctx.route(/supabase\.co/, r => { supabase++; return r.abort(); });
  await ctx.addInitScript(koruma, profil);
  const page = await ctx.newPage(), hatalar = [];
  page.on('pageerror', e => hatalar.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'commit', timeout: 600000 });
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 600000, polling: 250 });
  await page.evaluate(() => { startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => typeof R3 !== 'undefined' && R3 && R3.player && typeof AC !== 'undefined' && AC, null, { timeout: 600000, polling: 250 });

  // yer, döşemeler, araç: oyunun kendi işlevleriyle (olcum.js'teki gibi), sonra motor modelinin yüklenmesi beklenir
  const kurulum = await page.evaluate(async ([la, lo]) => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    wanted = 0;
    const [x, y] = freeSpot(...P(la, lo), 1.2); player.x = x; player.y = y; CX = BX = VX = x; CY = BY = VY = y;
    for (let i = 0; i < 12; i++) tiles3(x, y, true);
    // kalan döşemeler kare başına kurulur: hepsi bitene ya da 400 kare dolana dek ilerlet (olcum.js'teki sınama)
    let k = 0; for (; k < 400; k++) { update(0.033); render3d(0.033); const KP = KALITE.p; let eksik = !!R3.bIs;
      if (!eksik) for (let j = 0; j < THh && !eksik; j++) for (let i = 0; i < TW; i++) { const d = Math.hypot(i * TS + TS / 2 - x, j * TS + TS / 2 - y), q = j * TW + i; if (d < KP.rad && (!R3.ground[q] || R3.bld[q] === undefined)) { eksik = true; break; } }
      if (!eksik) break; if (k % 20 === 19) await bekle(0); }
    const c = mkCar(player.x + Math.cos(player.a) * 3, player.y + Math.sin(player.a) * 3, player.a + Math.PI / 2, 'parked');
    c.keep = true; cars.push(c); for (let i = 0; i < 5; i++) update(0.033); toggleCar();
    for (let i = 0; i < 90; i++) { update(0.033); render3d(0.033); }
    await AC.resume(); await bekle(3000);
    return { kurulumKaresi: k, aracta: player.car === c, kalite: KALITE.p.ad, motor: SES.arac.durum(), bagimsiz: AC.state };
  }, YER);

  const evre = async acik => page.evaluate(async ([acik, KARE]) => {
    const bekle = ms => new Promise(r => setTimeout(r, ms));
    if (acik) await AC.resume(); else await AC.suspend();
    await bekle(400);
    const ps0 = AC.playoutStats ? { ...AC.playoutStats.toJSON() } : null;
    // araç rölantide durur: her evre aynı yerde ölçülsün (motor işlemcisinin maliyeti devirle pek değişmez)
    const kare = [], ses = [];
    for (let i = 0; i < KARE; i++) {
      const t0 = performance.now(); update(0.033); render3d(0.033);
      const t1 = performance.now(); if (acik) { engineSound2(); sesKaresi(); }
      const t2 = performance.now(); kare.push(t2 - t0); if (acik) ses.push(t2 - t1);
      if (i % 30 === 29) await bekle(0);   // ses iş parçacığı ve zamanlayıcılar soluklansın
    }
    // gerçek döngü: oyunun requestAnimationFrame döngüsü serbest; aralıklar ölçülür
    const ara = []; let son = performance.now(), dur = false;
    const say = t => { ara.push(t - son); son = t; if (!dur) requestAnimationFrame(say); };
    requestAnimationFrame(say); await bekle(SERBEST_SN * 1000); dur = true;
    const ps1 = AC.playoutStats ? { ...AC.playoutStats.toJSON() } : null;
    const ist = a => { const s = [...a].sort((p, q) => p - q); return s.length ? { medyan: +s[s.length >> 1].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), ort: +(s.reduce((p, q) => p + q, 0) / s.length).toFixed(2) } : null; };
    const r = { acik, kare_ms: ist(kare), ses_ms: ist(ses), dongu_ms: ist(ara.slice(5)), dongu_kare: ara.length };
    if (ps0 && ps1) r.dusenKare = (ps1.fallbackFramesEvents || 0) - (ps0.fallbackFramesEvents || 0);
    else r.dusenKare = 'yok';
    if (acik) r.durum = { trafik: SES.trafik.durum().calan, yanki: SES.yanki.durum().bolge, ortam: SES.ortam.durum().kurulu, motor: SES.arac.durum().kip, engelSorgusu: SES.konum.durum().engelSorgusu };
    return r;
  }, [acik, KARE]);

  await page.evaluate(s => { window.SERBEST_SN = s; }, SERBEST_SN);   // evre içinde okunur
  const evreler = [];
  for (const acik of [false, true, false, true]) {
    const r = await evre(acik); evreler.push(r);
    process.stderr.write(`  ${kurulum.kalite} · ses ${acik ? 'AÇIK ' : 'KAPALI'}: kare ${r.kare_ms.medyan} ms (p95 ${r.kare_ms.p95})` +
      (acik ? `, ses karesi ${r.ses_ms.medyan} ms (p95 ${r.ses_ms.p95})` : '') + `, döngü ${r.dongu_ms ? r.dongu_ms.medyan : '-'} ms\n`);
  }
  const sonuc = { profil: kurulum.kalite, kurulum, evreler, yazmaGirisimi: await page.evaluate(() => window.__YAZMA), supabaseEngellenen: supabase, sayfaHatalari: hatalar };
  await ctx.close();
  return sonuc;
}

(async () => {
  const sunucu = await sunucuBaslat();
  const ses = ['--autoplay-policy=no-user-gesture-required'];
  const tarayici = await chromium.launch(GPU ? { headless: false, args: ses } : { args: [...ses, '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rapor = { tarih: new Date().toISOString(), commit: null, kip: GPU ? 'gercek-gpu' : 'yazilim-gpu (SwiftShader)', tarayici: tarayici.version(), kare: KARE, serbest_sn: SERBEST_SN, sonuclar: [] };
  try { rapor.commit = require('child_process').execSync('git rev-parse --short HEAD', { cwd: KOK }).toString().trim(); } catch (e) {}
  try {
    for (const p of PROFILLER) {
      process.stderr.write(`profil ${p} ölçülüyor…\n`);
      try { rapor.sonuclar.push(await olc(tarayici, p)); }
      catch (e) { rapor.sonuclar.push({ profilNo: p, hata: String(e.message || e).split('\n')[0] }); process.stderr.write(`  profil ${p} ölçülemedi: ${String(e.message).split('\n')[0]}\n`); }
      if (CIKTI) fs.writeFileSync(CIKTI, JSON.stringify(rapor, null, 1) + '\n');
    }
  } finally { await tarayici.close(); sunucu.kill(); }
  if (!CIKTI) console.log(JSON.stringify(rapor, null, 1));
  const ok = rapor.sonuclar.filter(r => !r.hata);
  const yazma = ok.reduce((s, r) => s + r.supabaseEngellenen + r.yazmaGirisimi.storage + r.yazmaGirisimi.idb + r.yazmaGirisimi.cerez, 0);
  process.stderr.write(`bitti. Yazma ya da Supabase girişimi (hepsi engellendi): ${yazma}\n`);
  if (ok.length < rapor.sonuclar.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
