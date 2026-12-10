// Veri tutarlılığı denetimi (salt okunur): harita verisi, üretim betiklerinin sabitleri ve oyun koordinatı yazan
// modüller birbiriyle uyumlu mu? Hiçbir dosyaya yazmaz, ağa çıkmaz.
//
//   node tools/denetim/veri.js            -> özet + HATA / UYARI listesi; HATA varsa çıkış kodu 1
//   node tools/denetim/veri.js --json     -> aynı sonuç JSON olarak (ölçüm ve taban kaydı için)
//
// HATA: oyunu kesin bozan tutarsızlık (ör. data.js kökeni ile build_map.py kökeni farklı, yükseklik ızgarası haritaya
//       uymuyor, sabit koordinatlı bir yapı gerçek yerinden 200 m'den fazla kaymış). Harita genişlemesi doğru yapıldıysa
//       (köken, betikler ve sabit koordinatlar birlikte güncellendiyse) HATA çıkmaz.
// UYARI: incelenmesi gereken ama oyunu tek başına bozmayan durum (ör. harita dışında kalan birkaç trafik ışığı,
//       yerinden 30-200 m oynamış bir sabit nokta). Çıkış kodunu etkilemez.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const KOK = path.resolve(__dirname, '..', '..');
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');
const HATA = [], UYARI = [], OZET = {};
const hata = m => HATA.push(m), uyari = m => UYARI.push(m);

// Tarayıcı betiğini yalıtılmış bir bağlamda çalıştırıp window'a yazdığını alır (dosyalar yalnız veri atar).
function pencere(dosya) {
  const ctx = { window: {} };
  vm.runInNewContext(oku(dosya), ctx, { filename: dosya, timeout: 20000 });
  return ctx.window;
}

// ---------------------------------------------------------------- data.js
let D = null;
try { D = pencere('data.js').MAPDATA; } catch (e) { hata('data.js çalıştırılamadı: ' + e.message); }
if (D) {
  for (const k of ['W', 'H', 'lat0', 'lon0', 'kx', 'ky', 'B', 'R', 'G', 'nodes', 'land'])
    if (D[k] === undefined) hata(`data.js: "${k}" alanı yok`);
}

// Delta kodlu düz dizileri çözer: her kayıt [başlık alanları..., n, dx1, dy1, ...]. Taşma varsa HATA.
function say(ad, A, baslik) {
  let i = 0, n = 0;
  while (i < A.length) {
    i += baslik; const k = A[i];
    if (!Number.isInteger(k) || k < 0) { hata(`data.js ${ad}: ${n}. kayıtta geçersiz köşe sayısı (${k})`); return n; }
    i += 1 + 2 * k; n++;
  }
  if (i !== A.length) hata(`data.js ${ad}: dizi kaydın ortasında bitiyor`);
  return n;
}
if (D && Array.isArray(D.B)) {
  OZET.bina = say('B', D.B, 3);
  OZET.yol = say('R', D.R, 5);
  OZET.grafKenar = say('G', D.G, 4);
  OZET.grafDugum = D.nodes.length / 2;
  OZET.sokakAdi = D.names.length;
  OZET.camiKilise = D.M.length;
  OZET.yesilAlan = D.green.length;
  OZET.agac = D.trees.length / 2;
  OZET.genislik_m = D.W; OZET.yukseklik_m = D.H;
  OZET.koken = [D.lat0, D.lon0];
  if (D.nodes.length % 2) hata('data.js nodes: tek sayıda eleman');
  // Grafik kenarları var olan düğümlere bağlanmalı
  let i = 0, kotu = 0; const nd = D.nodes.length / 2;
  while (i < D.G.length) { const a = D.G[i], b = D.G[i + 1]; if (a >= nd || b >= nd || a < 0 || b < 0) kotu++; i += 4; i += 1 + 2 * D.G[i]; }
  if (kotu) hata(`data.js G: ${kotu} kenar var olmayan düğüme bağlı`);
}

// ---------------------------------------------------------------- üretim betiklerinin sabitleri
function pySabit(dosya, re, ad) {
  const m = oku(dosya).match(re);
  if (!m) { hata(`${dosya}: ${ad} satırı bulunamadı (denetim güncellenmeli)`); return null; }
  return m.slice(1).map(Number);
}
const sayi = '(-?[0-9.]+)', vir = '\\s*,\\s*';
const BM = pySabit('tools/build_map.py', new RegExp(`LAT0${vir}LON0${vir}KX${vir}KY\\s*=\\s*${sayi}${vir}${sayi}${vir}${sayi}${vir}${sayi}`), 'LAT0, LON0, KX, KY');
const BMS = pySabit('tools/build_map.py', new RegExp(`\\bS${vir}W${vir}N${vir}E\\s*=\\s*${sayi}${vir}${sayi}${vir}${sayi}${vir}${sayi}`), 'S, W, N, E');
const IS = pySabit('tools/isiklar.py', new RegExp(`LAT0${vir}LON0${vir}KX${vir}KY\\s*=\\s*${sayi}${vir}${sayi}${vir}${sayi}${vir}${sayi}`), 'LAT0, LON0, KX, KY');
const SS = pySabit('tools/bolgeler/sorgu.py', new RegExp(`SINIR\\s*=\\s*\\(${sayi}${vir}${sayi}${vir}${sayi}${vir}${sayi}\\)`), 'SINIR');
const ayni = (a, b) => Math.abs(a - b) < 1e-9;
if (D && BM) {
  const [la, lo, kx, ky] = BM;
  if (!ayni(la, D.lat0) || !ayni(lo, D.lon0) || !ayni(kx, D.kx) || !ayni(ky, D.ky))
    hata(`Köken uyuşmuyor: data.js (${D.lat0}, ${D.lon0}, ${D.kx}, ${D.ky}) ≠ build_map.py (${BM.join(', ')}). data.js yeniden üretilmemiş olabilir.`);
}
if (BM && IS && !BM.every((v, i) => ayni(v, IS[i]))) hata(`Köken uyuşmuyor: build_map.py (${BM.join(', ')}) ≠ isiklar.py (${IS.join(', ')})`);
if (BMS && SS && !BMS.every((v, i) => ayni(v, SS[i]))) hata(`Dış sınır uyuşmuyor: build_map.py (${BMS.join(', ')}) ≠ sorgu.py SINIR (${SS.join(', ')})`);
if (BM && BMS) {
  if (!ayni(BM[0], BMS[2])) hata(`build_map.py: köken enlemi (${BM[0]}) kuzey sınırına (${BMS[2]}) eşit değil`);
  if (!ayni(BM[1], BMS[1])) hata(`build_map.py: köken boylamı (${BM[1]}) batı sınırına (${BMS[1]}) eşit değil`);
}
if (D && BMS) {
  const [S, W, N, E] = BMS, wx = Math.round((E - W) * D.kx * 10) / 10, wy = Math.round((N - S) * D.ky * 10) / 10;
  if (Math.abs(wx - D.W) > 0.15 || Math.abs(wy - D.H) > 0.15) hata(`data.js boyutu (${D.W}×${D.H}) sınırlardan hesaplanana (${wx}×${wy}) uymuyor`);
}

// ---------------------------------------------------------------- yükseklik ızgarası
let T = null;
try { T = pencere('assets/topo/yukseklik.js').TOPOVERI; } catch (e) { uyari('assets/topo/yukseklik.js okunamadı (oyun yaklaşık tepe modeline düşer): ' + e.message); }
if (T && D) {
  const bw = Math.ceil(D.W / T.S) + 2, bh = Math.ceil(D.H / T.S) + 2;
  if (T.w !== bw || T.h !== bh) hata(`Yükseklik ızgarası ${T.w}×${T.h}, harita için ${bw}×${bh} olmalı: node tools/topo/yukseklik.mjs ile yeniden üretilmeli`);
  const bayt = Buffer.from(T.veri, 'base64').length;
  if (bayt !== T.w * T.h * 2) hata(`Yükseklik verisi ${bayt} bayt, ${T.w * T.h * 2} olmalı`);
  OZET.yukseklikIzgarasi = `${T.w}×${T.h} (${T.S} m)`;
}

// ---------------------------------------------------------------- trafik ışıkları (isiklar.js, desimetre)
if (D) {
  const m = oku('isiklar.js').match(/const VERI=\[([0-9,\s-]*)\]/);
  if (!m) uyari('isiklar.js: VERI dizisi bulunamadı (denetim güncellenmeli)');
  else {
    const v = m[1].split(',').filter(s => s.trim()).map(Number); let dis = 0;
    for (let i = 0; i + 2 < v.length + 1; i += 3) { const x = v[i] / 10, y = v[i + 1] / 10; if (x < 0 || y < 0 || x > D.W || y > D.H) dis++; }
    const n = Math.floor(v.length / 3); OZET.trafikIsigi = n;
    if (n && dis / n > 0.5) hata(`isiklar.js: ${dis}/${n} ışık harita dışında; ışık verisi başka bir kökene göre yazılmış`);
    else if (dis) uyari(`isiklar.js: ${dis}/${n} ışık harita sınırının dışında`);
  }
}

// ---------------------------------------------------------------- sabit oyun koordinatı yazan modüller
// Bu modüller konumu P(enlem, boylam) yerine doğrudan oyun koordinatıyla yazar. Köken değişince elle kaydırılmaları gerekir.
// Her nokta için gerçek enlem/boylam burada tutulur; köken ne olursa olsun koordinat bu yere düşmeli.
// Kaynak: 2026-12-11, köken 41.125 / 28.915 iken doğrulanmış değerler (Yeni Cami avlusu, yarış kapıları).
const NOKTALAR = [
  { dosya: 'eminonu.js', ad: 'Yeni Cami avlu merkezi (IC)', re: /const IC=\[([0-9.]+),([0-9.]+)\]/, enlem: 41.0170950, boylam: 28.9718817 },
  { dosya: 'eminonu.js', ad: 'Mısır Çarşısı köşesi (KOS)', re: /const KOS=\[([0-9.]+),([0-9.]+)\]/, enlem: 41.0164168, boylam: 28.9704868 },
  { dosya: 'yaris.js', ad: 'Sahil Yolu başlangıcı', re: /id:'sahil'[^\n]*?bas:\[([0-9.]+),([0-9.]+)\]/, enlem: 41.0028703, boylam: 28.9811033 },
  { dosya: 'yaris.js', ad: 'Haliç başlangıcı', re: /id:'halic'[^\n]*?bas:\[([0-9.]+),([0-9.]+)\]/, enlem: 41.0182072, boylam: 28.9694251 },
];
if (D) for (const N of NOKTALAR) {
  const m = oku(N.dosya).match(N.re);
  if (!m) { uyari(`${N.dosya}: "${N.ad}" bulunamadı; dosya değişmiş olabilir, denetimdeki nokta güncellenmeli`); continue; }
  const x = +m[1], y = +m[2], bx = (N.boylam - D.lon0) * D.kx, by = (D.lat0 - N.enlem) * D.ky, d = Math.hypot(x - bx, y - by);
  if (d > 200) hata(`${N.dosya}: "${N.ad}" gerçek yerinden ${Math.round(d)} m uzakta. Köken değiştiyse bu dosyadaki sabit koordinatlar kaydırılmamış.`);
  else if (d > 30) uyari(`${N.dosya}: "${N.ad}" gerçek yerinden ${Math.round(d)} m uzakta`);
}

// ---------------------------------------------------------------- bilinen, sunucuda konum tutan tablolar (bilgi)
const BILGI = ['supabase/migrations/20261210200000_notlar.sql: notlar.x / notlar.y oyun koordinatında saklanır; köken değişince canlı veride kayar (bu denetim canlı veriye bakmaz).'];

// ---------------------------------------------------------------- çıktı
const sonuc = { ozet: OZET, hata: HATA, uyari: UYARI, bilgi: BILGI };
if (process.argv.includes('--json')) console.log(JSON.stringify(sonuc, null, 1));
else {
  console.log('Harita: ' + Object.entries(OZET).map(([k, v]) => `${k} ${Array.isArray(v) ? v.join('/') : v}`).join(' · '));
  for (const u of UYARI) console.log('UYARI ' + u);
  for (const b of BILGI) console.log('BİLGİ ' + b);
  for (const h of HATA) console.error('HATA  ' + h);
  console.log(`Veri denetimi: ${HATA.length} hata, ${UYARI.length} uyarı.`);
}
process.exit(HATA.length ? 1 : 0);
