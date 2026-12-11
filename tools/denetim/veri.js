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

// ---------------------------------------------------------------- kalıcı köken (tools/sehir/istanbul.json) ve betikler
// Köken Faz 1'de donduruldu: tek kaynağı şehir dosyasıdır. Betikler onu okumalı; sabit yazan betik eskidir.
const ayni = (a, b) => Math.abs(a - b) < 1e-9;
let SEHIR = null;
try { SEHIR = JSON.parse(oku('tools/sehir/istanbul.json')); } catch (e) { hata('tools/sehir/istanbul.json okunamadı: ' + e.message); }
if (SEHIR) {
  const [la, lo] = SEHIR.koken, [S, W, N, E] = SEHIR.sinir;
  OZET.sehir = `${SEHIR.id} v${SEHIR.surum}`;
  if (!(S < N && W < E)) hata(`istanbul.json: sınır geçersiz (${SEHIR.sinir.join(', ')})`);
  if (N > la + 1e-9 || W < lo - 1e-9) hata(`istanbul.json: harita kökenin kuzeyine/batısına taşıyor (N ${N} > ${la} ya da W ${W} < ${lo}). Kökeni değiştirmeyin: ızgara başlangıç noktası (Faz 1b) gerekir.`);
  if (D && (!ayni(la, D.lat0) || !ayni(lo, D.lon0) || !ayni(SEHIR.kx, D.kx) || !ayni(SEHIR.ky, D.ky)))
    hata(`Köken uyuşmuyor: data.js (${D.lat0}, ${D.lon0}, ${D.kx}, ${D.ky}) ≠ istanbul.json (${la}, ${lo}, ${SEHIR.kx}, ${SEHIR.ky}). data.js yeniden üretilmemiş ya da köken değiştirilmiş.`);
  if (D) {
    const wx = Math.round((E - lo) * D.kx * 10) / 10, wy = Math.round((la - S) * D.ky * 10) / 10;
    if (Math.abs(wx - D.W) > 0.15 || Math.abs(wy - D.H) > 0.15) hata(`data.js boyutu (${D.W}×${D.H}) şehir sınırından hesaplanana (${wx}×${wy}) uymuyor: data.js yeniden üretilmeli`);
  }
}
for (const f of ['tools/build_map.py', 'tools/isiklar.py', 'tools/bolgeler/sorgu.py']) {
  const k = oku(f);
  if (!k.includes('istanbul.json')) hata(`${f}: kökeni/sınırı tools/sehir/istanbul.json'dan okumuyor`);
  if (/^\s*(LAT0\s*,[^=\n]*=\s*-?[0-9]|SINIR\s*=\s*\(\s*-?[0-9]|S\s*,\s*W\s*,\s*N\s*,\s*E\s*=\s*-?[0-9])/m.test(k)) hata(`${f}: köken ya da sınır sabit sayıyla yazılmış; tek kaynak istanbul.json olmalı`);
}

// ---------------------------------------------------------------- kalıcı yapı kimliği (data.js Y + tools/sehir/istanbul-yapilar.tsv)
// yid satırları hiç silinmez: kayıt defterinde satır sayısı = en büyük yid. Aktif her yid haritada bir kez geçer.
const KAYIT = 'tools/sehir/istanbul-yapilar.tsv';
if (D) {
  let binaSay = 0; for (let i = 0; i < D.B.length; i += 4 + 2 * D.B[i + 3]) binaSay++;
  let K = null;
  try { K = oku(KAYIT).split(/\r?\n/).filter(Boolean); } catch (e) { if (D.Y) hata(`data.js yid içeriyor ama ${KAYIT} yok`); else uyari(`${KAYIT} yok: binaların kalıcı kimliği kurulmamış (python -I tools/build_map.py osm_raw data.js --kimlik-baslat)`); }
  if (K && !D.Y) hata(`${KAYIT} var ama data.js yid (Y) içermiyor: data.js kimliksiz üretilmiş`);
  if (K && D.Y) {
    if (K[0] !== 'yid\tdurum\tsahipli\tkaynak\tcx\tcy\talan\ttur') hata(`${KAYIT}: başlık satırı beklenen biçimde değil`);
    const satir = K.slice(1), durum = new Map();
    satir.forEach((s, i) => { const p = s.split('\t'); if (+p[0] !== i + 1) { if (!durum.has('bosluk')) hata(`${KAYIT}: ${i + 2}. satırda yid ${p[0]}, ${i + 1} olmalı (satır silinmiş ya da sıra bozuk)`); durum.set('bosluk', 1); } durum.set(i + 1, p[1]); });
    if (D.Y.length !== binaSay) hata(`data.js: ${binaSay} bina, ${D.Y.length} yid`);
    let t = 0, cift = 0, kayitsiz = 0, emekli = 0; const gor = new Set();
    for (const d of D.Y) { t += d; if (gor.has(t)) cift++; gor.add(t); const st = durum.get(t); if (!st) kayitsiz++; else if (st === 'emekli') emekli++; }
    if (cift) hata(`data.js: ${cift} yid birden çok binada`);
    if (kayitsiz) hata(`data.js: ${kayitsiz} yid kayıt defterinde yok`);
    if (emekli) hata(`data.js: ${emekli} bina emekli bir yid taşıyor`);
    const aktif = [...durum].filter(([k, v]) => typeof k === 'number' && v !== 'emekli').length;
    if (aktif !== gor.size) hata(`kayıt defterinde ${aktif} aktif/inceleme yid, haritada ${gor.size}: defter ile harita uyuşmuyor`);
    const inc = [...durum.values()].filter(v => v === 'inceleme').length;
    if (inc) uyari(`${inc} sahipli yapı incelemede (OSM değişikliğinden sonra elle karar bekliyor)`);
    OZET.yapiKimligi = `${gor.size} aktif / ${satir.length} kayıt`;
  }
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
