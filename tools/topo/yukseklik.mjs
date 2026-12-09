// Gerçek topoğrafya: GEDTM30 çıplak arazi modelinden oyunun zemin ızgarasını üretir.
//
// Kaynak: GEDTM30 v1.2 (Global Ensemble Digital Terrain Model, 1 yay saniyesi ≈ 30 m), OpenGeoHub,
//   Ho & Hengl (2025), https://doi.org/10.5281/zenodo.14900181, lisans CC BY 4.0.
//   Binalar ve bitki örtüsü ayıklanmış "çıplak arazi" (DTM) modelidir; yükseklikler EGM2008 geoidine göre (deniz seviyesi).
//   Dosya bulutta okunacak biçimde (COG) durur; betik yalnız harita penceresinin baytlarını HTTP aralık isteğiyle çeker.
//
// Kullanım (depo kökünde):
//   npm i --no-save geotiff@2
//   node tools/topo/yukseklik.mjs [depo kökü]   -> assets/topo/yukseklik.js
//
// Çıktı: window.TOPOVERI = {S, w, h, olcek, veri}. Izgara index.html'deki HG ile aynıdır (S=16 m, w=ceil(WX/S)+2, h=ceil(WY/S)+2).
// (i,j) düğümü oyun koordinatında (i*S, j*S) noktasıdır. veri: Int16 (küçük uçlu) desimetre dizisinin base64 hâli.
import { fromUrl } from 'geotiff';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const KOK = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const URL_ = 'https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif';

// Harita sınırları data.js'ten
globalThis.window = {};
const src = fs.readFileSync(path.join(KOK, 'data.js'), 'utf8');
new Function('window', src)(globalThis.window);
const D = globalThis.window.MAPDATA;
const WX = D.W, WY = D.H, LAT0 = D.lat0, LON0 = D.lon0, KX = D.kx, KY = D.ky;
const S = 16, w = Math.ceil(WX / S) + 2, h = Math.ceil(WY / S) + 2;
const lat = y => LAT0 - y / KY, lon = x => LON0 + x / KX;

const tif = await fromUrl(URL_);
const im = await tif.getImage();
const [ox, oy] = im.getOrigin(), [rx, ry] = im.getResolution(), ND = im.getGDALNoData();
const pay = 4; // kenar payı (piksel)
const c0 = Math.floor((lon(0) - ox) / rx) - pay, c1 = Math.ceil((lon((w - 1) * S) - ox) / rx) + pay;
const r0 = Math.floor((lat(0) - oy) / ry) - pay, r1 = Math.ceil((lat((h - 1) * S) - oy) / ry) + pay;
const [ras] = await im.readRasters({ window: [c0, r0, c1, r1] });
const ww = c1 - c0, hh = r1 - r0;
const px = (a, b) => { const v = ras[Math.min(hh - 1, Math.max(0, b)) * ww + Math.min(ww - 1, Math.max(0, a))]; return (v >= ND * 0.99 || !Number.isFinite(v)) ? 0 : Math.max(0, v); };

const out = new Int16Array(w * h);
let mn = 1e9, mx = -1e9;
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
  // piksel merkezleri: (c+0.5, r+0.5)
  const fx = (lon(i * S) - ox) / rx - c0 - 0.5, fy = (lat(j * S) - oy) / ry - r0 - 0.5;
  const a = Math.floor(fx), b = Math.floor(fy), u = fx - a, v = fy - b;
  const z = (px(a, b) * (1 - u) + px(a + 1, b) * u) * (1 - v) + (px(a, b + 1) * (1 - u) + px(a + 1, b + 1) * u) * v;
  out[j * w + i] = Math.round(z * 10);
  mn = Math.min(mn, z); mx = Math.max(mx, z);
}
const b64 = Buffer.from(out.buffer).toString('base64');
fs.mkdirSync(path.join(KOK, 'assets/topo'), { recursive: true });
fs.writeFileSync(path.join(KOK, 'assets/topo/yukseklik.js'),
  `// Üretildi: tools/topo/yukseklik.mjs. Kaynak: GEDTM30 v1.2 (OpenGeoHub, Ho & Hengl 2025, CC BY 4.0), EGM2008 deniz seviyesine göre.\n` +
  `window.TOPOVERI={S:${S},w:${w},h:${h},olcek:0.1,veri:'${b64}'};\n`);
console.log(`ızgara ${w}x${h}, yükseklik ${mn.toFixed(1)}..${mx.toFixed(1)} m, ${b64.length} bayt`);
