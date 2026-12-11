// Performans ölçümü (salt okunur): oyunu Playwright'la açar, açılış süresini, belleği, çizim yükünü ve kare işleme
// süresini belirli konumlarda ve kalite profillerinde ölçer. Oyun koduna kanca eklemez; yalnız mevcut globalleri okur.
//
//   node tools/olcum/olcum.js                         -> başsız Chromium (yazılım GPU'su), DÜŞÜK ve ORTA, beş konum
//   node tools/olcum/olcum.js --gpu                    -> görünür pencere, makinenin gerçek GPU'su, üç profil
// YÜKSEK profil yazılım GPU'suyla 10 dakikada açılmadığı için (Faz 0 ölçümü) başsız kipte varsayılan değildir;
// --profil 2 ile yine istenebilir.
//   node tools/olcum/olcum.js --profil 2 --konum levent --cikti sonuc.json
//
// Salt okunurluk betiğin kendisinde sağlanır (oyunun NOSAVE bayrağına güvenilmez; o bayrak yalnız kayıt sıfırlamada
// kullanılır ve her yazmayı kapsamaz):
//   · localStorage / sessionStorage: setItem, removeItem, clear sayfa betiklerinden ÖNCE etkisiz kılınır ve sayılır.
//     Kalite profili, oyunun okuduğu anahtar (istanbulmaca_kalite) getItem'da verilerek seçilir; yazılmaz.
//   · Supabase: *.supabase.co'ya giden her istek tarayıcıda engellenir ve sayılır. Oturum yoktur (boş profil).
//   · IndexedDB ve çerez yazımı engellenir ve sayılır (oyun bugün kullanmıyor; kullanmaya başlarsa sayıda görünür).
//   · Tarayıcı profili her ölçümde geçicidir; bittiğinde silinir. Betik diske yalnız --cikti ile verilen dosyaya yazar.
// Rapor her ölçümün "yazmaGirisimi" sayılarını içerir: sıfırdan büyükse oyun yazmaya çalışmış ama yazamamıştır.
//
// Yazılım GPU'su (SwiftShader) uyarısı: başsız kipte kare süreleri gerçek cihazı yansıtmaz. Yapısal ölçümler (draw call,
// üçgen, geometri, doku, döşeme, JS belleği, açılış evreleri) karşılaştırılabilir; kare süreleri yalnız --gpu ile anlamlıdır.
'use strict';
const { chromium } = require('@playwright/test');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs'), http = require('http');

const KOK = path.resolve(__dirname, '..', '..');
const arg = (ad, vars) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : vars; };
const GPU = process.argv.includes('--gpu');
const PORT = +arg('--port', 8797);
const CIKTI = arg('--cikti', null);
const KARE = +arg('--kare', 60);
const PROFILLER = arg('--profil', GPU ? '0,1,2' : '0,1').split(',').map(Number);   // 0 DÜŞÜK, 1 ORTA, 2 YÜKSEK (kalite.js PROF sırası)
const KONUMLAR = {
  eminonu: [41.01735, 28.97215, 'Eminönü (başlangıç)'],
  taksim: [41.0369, 28.9858, 'Taksim Meydanı'],
  levent: [41.0812, 29.0108, 'Levent'],
  maslak: [41.1090, 29.0205, 'Maslak'],
  kadikoy: [40.9910, 29.0260, 'Kadıköy iskele'],
};
const SECILI = arg('--konum', Object.keys(KONUMLAR).join(',')).split(',');

// ---------------------------------------------------------------- statik sunucu (testlerinkiyle aynı, salt okunur)
function sunucuBaslat() {
  const p = spawn(process.execPath, [path.join(KOK, 'tools', 'test', 'sunucu.js'), KOK, String(PORT)], { stdio: 'ignore' });
  return new Promise((ok, red) => {
    const t0 = Date.now();
    const dene = () => http.get(`http://127.0.0.1:${PORT}/index.html`, r => { r.resume(); ok(p); })
      .on('error', () => Date.now() - t0 > 15000 ? red(new Error('sunucu açılmadı')) : setTimeout(dene, 200));
    dene();
  });
}

// ---------------------------------------------------------------- sayfa betiklerinden önce çalışan koruma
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
  const ag = { supabaseEngellenen: 0, disIstek: new Set() };
  await ctx.route(/supabase\.co/, r => { ag.supabaseEngellenen++; return r.abort(); });
  ctx.on('request', q => { const u = new URL(q.url()); if (u.hostname !== '127.0.0.1') ag.disIstek.add(u.hostname); });
  await ctx.addInitScript(koruma, profil);
  const page = await ctx.newPage(), hatalar = [];
  page.on('pageerror', e => hatalar.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const yigin = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const g = n => (m.find(x => x.name === n) || {}).value || 0; return { jsYiginMB: +(g('JSHeapUsedSize') / 1048576).toFixed(1), domDugum: g('Nodes') }; };

  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "commit", timeout: 600000 });
  await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 600000, polling: 250 });
  const tBaslik = Date.now() - t0;
  await page.evaluate(() => { startGame(); if (window.FARE) FARE.kilit = () => true; });
  await page.waitForFunction(() => typeof R3 !== 'undefined' && R3 && R3.player, null, { timeout: 600000, polling: 250 });
  const tDunya = Date.now() - t0;
  const kaynak = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(r => /data\.js|yukseklik\.js|three\.min\.js/.test(r.name))
    .map(r => ({ ad: r.name.split('/').pop(), ms: Math.round(r.duration), kB: Math.round((r.encodedBodySize || r.transferSize || 0) / 1024) })));
  const sonuc = {
    profil: await page.evaluate(() => KALITE.p.ad), acilis: { baslikEkrani_ms: tBaslik, dunyaHazir_ms: tDunya, kaynak },
    bellekAcilis: await yigin(), konumlar: [],
  };

  for (const k of SECILI) {
    const [la, lo, ad] = KONUMLAR[k];
    // ışınla, döşemeleri kur, kareleri çiz: hepsi oyunun kendi işlevleriyle, kayıt yazmadan (setItem etkisiz)
    const r = await page.evaluate(([la, lo, KARE]) => {
      const [x, y] = freeSpot(...P(la, lo), 1.2); player.x = x; player.y = y; CX = BX = VX = x; CY = BY = VY = y;
      for (let i = 0; i < 12; i++) tiles3(x, y, true);
      // kalan döşemeler kare başına kurulur: hepsi bitene ya da 400 kare dolana dek ilerlet
      let k = 0; for (; k < 400; k++) { update(0.033); render3d(0.033); const KP = KALITE.p; let eksik = !!R3.bIs;
        if (!eksik) for (let j = 0; j < THh && !eksik; j++) for (let i = 0; i < TW; i++) { const d = Math.hypot(i * TS + TS / 2 - x, j * TS + TS / 2 - y), q = j * TW + i; if (d < KP.rad && (!R3.ground[q] || R3.bld[q] === undefined)) { eksik = true; break; } }
        if (!eksik) break; }
      const sure = []; let info = null;
      for (let i = 0; i < KARE; i++) { const t = performance.now(); update(0.033); render3d(0.033); sure.push(performance.now() - t);
        if (i === KARE - 1) { const I = R3.renderer.info; info = { drawCall: I.render.calls, ucgen: I.render.triangles, geometri: I.memory.geometries, doku: I.memory.textures, program: (I.programs || []).length }; } }
      sure.sort((a, b) => a - b);
      return { kurulumKaresi: k, ...info, zeminDosemesi: Object.keys(R3.ground).length, binaDosemesi: Object.values(R3.bld).filter(Boolean).length,
        yaya: peds.length, arac: cars.length, kare_ms_medyan: +sure[sure.length >> 1].toFixed(1), kare_ms_p95: +sure[Math.floor(sure.length * 0.95)].toFixed(1) };
    }, [la, lo, KARE]);
    sonuc.konumlar.push({ konum: ad, ...r, ...(await yigin()) });
    process.stderr.write(`  ${sonuc.profil} · ${ad}: ${r.drawCall} çağrı, ${r.ucgen} üçgen, kare ${r.kare_ms_medyan} ms\n`);
  }
  sonuc.yazmaGirisimi = await page.evaluate(() => window.__YAZMA);
  sonuc.ag = { supabaseEngellenen: ag.supabaseEngellenen, disSunucular: [...ag.disIstek].sort() };
  sonuc.sayfaHatalari = hatalar;
  await ctx.close();
  return sonuc;
}

(async () => {
  const sunucu = await sunucuBaslat();
  const tarayici = await chromium.launch(GPU ? { headless: false } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const rapor = { tarih: new Date().toISOString(), commit: null, kip: GPU ? 'gercek-gpu' : 'yazilim-gpu (SwiftShader)', tarayici: tarayici.version(), sonuclar: [] };
  try { rapor.commit = require('child_process').execSync('git rev-parse --short HEAD', { cwd: KOK }).toString().trim(); } catch (e) {}
  try {
    // her profil bitince çıktı yeniden yazılır: sonraki profil takılırsa öncekiler kaybolmaz
    for (const p of PROFILLER) {
      process.stderr.write(`profil ${p} ölçülüyor…\n`);
      try { rapor.sonuclar.push(await olc(tarayici, p)); }
      catch (e) { rapor.sonuclar.push({ profilNo: p, hata: String(e.message || e).split('\n')[0] }); process.stderr.write(`  profil ${p} ölçülemedi: ${e.message.split('\n')[0]}\n`); }
      if (CIKTI) fs.writeFileSync(CIKTI, JSON.stringify(rapor, null, 1) + '\n');
    }
  } finally { await tarayici.close(); sunucu.kill(); }
  if (!CIKTI) console.log(JSON.stringify(rapor, null, 1));
  const ok = rapor.sonuclar.filter(r => !r.hata);
  const yazma = ok.reduce((s, r) => s + r.ag.supabaseEngellenen + r.yazmaGirisimi.storage + r.yazmaGirisimi.idb + r.yazmaGirisimi.cerez, 0);
  process.stderr.write(`bitti. Yazma ya da Supabase girişimi (hepsi engellendi): ${yazma}\n`);
  if (ok.length < rapor.sonuclar.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
