// Yol pürüzü ölçümü ve sabit noktalardan ekran görüntüsü (salt okunur). Oyunu Playwright'la açar, tools/yol/puruz.js'i
// sayfaya ekler, yolların pürüzünü ve oyuncu arabasının gövde sarsıntısını ölçer, dört noktadan 3D görüntü alır.
//
//   node tools/yol/olc.js --cikti /tmp/sonra                 -> bu klasör; sonuc.json ve kare-*.jpg yazılır
//   node tools/yol/olc.js --kok /tmp/eski --cikti /tmp/once   -> başka bir çalışma klasörü (ör. değişiklikten önceki commit)
//   --kare: ölçmeden yalnız görüntü al · --port 8824 (varsayılan) · --gpu: görünür pencere · --yazilim: SwiftShader (CI) · --profil 0|1|2 (varsayılan 2, YÜKSEK)
// Kayıt yazılmaz (localStorage etkisiz), Supabase istekleri engellenir. Süspansiyon Rapier'i CDN'den yükler (ağ gerekir).
'use strict';
const { chromium } = require('@playwright/test');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs'), http = require('http');

const arg = (ad, vars) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : vars; };
const KOK = path.resolve(arg('--kok', path.resolve(__dirname, '..', '..')));
const PORT = +arg('--port', 8824), GPU = process.argv.includes('--gpu'), YAZILIM = process.argv.includes('--yazilim'), KARE_YALNIZ = process.argv.includes('--kare'), PROFIL = +arg('--profil', 2);
const CIKTI = path.resolve(arg('--cikti', 'yol-olcum'));

function sunucu() {
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'test', 'sunucu.js'), KOK, String(PORT)], { stdio: 'ignore' });
  return new Promise((ok, red) => {
    const t0 = Date.now();
    const dene = () => http.get(`http://127.0.0.1:${PORT}/index.html`, r => { r.resume(); ok(p); })
      .on('error', () => Date.now() - t0 > 15000 ? red(new Error('sunucu açılmadı')) : setTimeout(dene, 200));
    dene();
  });
}

(async () => {
  fs.mkdirSync(CIKTI, { recursive: true });
  const s = await sunucu();
  // macOS'ta başsız Chromium Metal ile makinenin GPU'sunu kullanabilir (YÜKSEK profil yazılım GPU'suyla çok yavaş açılır)
  const tarayici = await chromium.launch({ headless: !GPU, args: YAZILIM ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : process.platform === 'darwin' ? ['--use-angle=metal'] : [] });
  try {
    const ctx = await tarayici.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(p => {
      const gi = Storage.prototype.getItem;
      Storage.prototype.setItem = function () {}; Storage.prototype.removeItem = function () {};
      Storage.prototype.getItem = function (k) { return k === 'istanbulmaca_kalite' ? JSON.stringify({ sec: p }) : gi.call(this, k); };
    }, PROFIL);
    const page = await ctx.newPage(), hatalar = [];
    page.on('pageerror', e => hatalar.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'commit', timeout: 600000 });
    await page.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'title', null, { timeout: 600000, polling: 250 });
    await page.evaluate(() => { startGame(); if (window.FARE) FARE.kilit = () => true; });
    await page.waitForFunction(() => typeof R3 !== 'undefined' && R3 && R3.player, null, { timeout: 600000, polling: 250 });
    await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'puruz.js'), 'utf8') });

    const sonuc = { kok: KOK, profil: await page.evaluate(() => KALITE.p.ad) };
    if (!KARE_YALNIZ) {
      sonuc.yol = await page.evaluate(() => YOLPURUZ.yol()); sonuc.yokus = await page.evaluate(() => YOLPURUZ.yokus());
      process.stderr.write('yol: ' + JSON.stringify(sonuc.yol) + '\n');
    }

    // oyuncuyu arabaya bindir (duman testindeki gibi), süspansiyon yüklenene dek bekle
    await page.evaluate(() => {
      wanted = 0; const a = player.a, c = mkCar(player.x + Math.cos(a) * 3, player.y + Math.sin(a) * 3, a + Math.PI / 2, 'klio');
      c.keep = true; cars.push(c); for (let i = 0; i < 5; i++) update(0.033); toggleCar(); for (let i = 0; i < 90; i++) update(0.033); render3d(0.033);
    });
    await page.waitForFunction(() => !window.SUSP || SUSP.durum === 'hazir' || SUSP.durum === 'yok', null, { timeout: 120000, polling: 250 });
    if (!KARE_YALNIZ) {
      sonuc.surus = await page.evaluate(() => YOLPURUZ.sur({ n: 20, uzun: 800 }));
      process.stderr.write('sürüş: ' + JSON.stringify(sonuc.surus) + '\n');
    }

    // sabit noktalar: araç durur, saat 11:00, döşemeler kurulana dek kare ilerlet, sonra 3D tuvali kaydet
    const NOKTA = [
      ['sahil', 'Üsküdar Harem sahil yolu (eski çukur)', { yol: [1, 4267], i: 40 }],
      ['sultanahmet', 'Sultanahmet ara sokak, kavşak', { ll: [41.0086, 28.9745], c: 6 }],
      ['yamac', 'Üsküdar yamaçtaki ana yol (eski yan yatıklık)', { xy: [8212, 13216], c: 2 }],
      ['vatan', 'Vatan Caddesi (geniş, çift yönlü)', { ll: [41.0150, 28.9420], c: 0 }],
    ];
    sonuc.kareler = [];
    for (const [ad, aciklama, q] of NOKTA) {
      const veri = await page.evaluate(q => {
        let x, y, a;
        if (q.yol) { const r = ROADS.find(r => !r.x && !r.b && r.c === q.yol[0] && r.n === q.yol[1]); const p = YOLPURUZ.ornek(r, 1)[q.i]; x = p[0]; y = p[1]; a = Math.atan2(p[3], p[2]); }
        else {
          const [px, py] = q.ll ? P(...q.ll) : q.xy; let bd = 1e9;
          for (const r of ROADS) { if (r.x || r.b || r.c > q.c) continue; for (let k = 1; k < r.pts.length; k++) { const A = r.pts[k - 1], B = r.pts[k], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy; if (!L2) continue;
            let t = ((px - A[0]) * dx + (py - A[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); const cx = A[0] + dx * t, cy = A[1] + dy * t, d = Math.hypot(cx - px, cy - py);
            if (d < bd) { bd = d; x = cx; y = cy; a = Math.atan2(dy, dx); } } }
        }
        const c = player.car; const yerles = () => { c.x = x; c.y = y; c.a = a; c.vx = c.vy = 0; c.fw = 0; c.thr = 0; c.steer = 0; player.x = x; player.y = y; state.min = 660; };
        yerles(); for (let i = 0; i < 12; i++) tiles3(x, y, true);
        for (let k = 0; k < 120; k++) { yerles(); update(0.033); render3d(0.033); }
        // kare süresi (GPU'ya gönderme dahil, beklemesiz) ve çizim yükü
        const sure = []; for (let k = 0; k < 30; k++) { yerles(); const t = performance.now(); update(0.033); render3d(0.033); sure.push(performance.now() - t); }
        sure.sort((p, q) => p - q); const I = R3.renderer.info;
        yerles(); render3d(0.033);
        return { x, y, a, ciz: { drawCall: I.render.calls, ucgen: I.render.triangles, kare_ms: +sure[15].toFixed(2) }, gorsel: R3.renderer.domElement.toDataURL('image/jpeg', 0.9) };
      }, q);
      const dosya = path.join(CIKTI, `kare-${ad}.jpg`);
      fs.writeFileSync(dosya, Buffer.from(veri.gorsel.split(',')[1], 'base64'));
      sonuc.kareler.push({ ad, aciklama, x: +veri.x.toFixed(1), y: +veri.y.toFixed(1), ...veri.ciz, dosya });
      process.stderr.write('kare: ' + dosya + '\n');
    }
    sonuc.bilgi = await page.evaluate(() => { const I = R3.renderer.info; return { drawCall: I.render.calls, ucgen: I.render.triangles, yolyuzey: window.YOLYUZEY ? YOLYUZEY.Y : null }; });
    sonuc.sayfaHatalari = hatalar;
    fs.writeFileSync(path.join(CIKTI, 'sonuc.json'), JSON.stringify(sonuc, null, 1));
    console.log(JSON.stringify(sonuc, null, 1));
  } finally { await tarayici.close(); s.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
