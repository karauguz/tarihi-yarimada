// Sürüş ölçümü: oyuncu arabası fiziğini (surus.js carPhys) tarayıcısız çalıştırır ve her araç için sürüş hissini
// sayıya döker. Oyunun kendisine dokunmaz; fizik kodunu surus.js'ten, araç tablosunu (MODELS) index.html'den olduğu gibi okur.
//
//   node tools/surus/olcum.js            ölçer ve tabloyu yazar
//   node tools/surus/olcum.js --yaz      ölçümü taban olarak docs/olcum/surus-taban.{json,md} dosyalarına yazar
//
// Ölçüm düz ve engelsiz bir zeminde yapılır: yokuş (hAt), duvar ve araç çarpışması (moveCar) devre dışıdır.
// Oyuncu güçlendirmeleri (PERK) 1'dir. Böylece yalnız aracın kendi davranışı ölçülür.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const KOK = path.resolve(__dirname, '..', '..');
const TABAN = path.join(KOK, 'docs', 'olcum', 'surus-taban');
const KMS = 1 / 3.6;            // km/s → m/s
const DT = 1 / 60;              // oyunun tipik kare süresi (60 fps); fizik bunu kendi içinde 120 Hz adımlara böler

// ---------------------------------------------------------------- fizik kodunu index.html'den yükle
function kes(metin, bas, son, ad) {
  const i = metin.indexOf(bas);
  if (i < 0) throw new Error(ad + ': başlangıç bulunamadı (' + bas + ')');
  const j = metin.indexOf(son, i + bas.length);
  if (j < 0) throw new Error(ad + ': bitiş bulunamadı (' + son + ')');
  return metin.slice(i, j);
}

function yukle() {
  const html = fs.readFileSync(path.join(KOK, 'index.html'), 'utf8');
  const fizik = fs.readFileSync(path.join(KOK, 'surus.js'), 'utf8');
  const modeller = kes(html, 'const MODELS={', '\n};', 'MODELS') + '\n};';
  const ortam = {
    Math, console,
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,           // index.html ile aynı tanım
    lerp: (a, b, t) => a + (b - a) * t,
    PERK: { acc: 1, vmax: 1 },
    player: { car: null },
    TOPO3: false, R3: null, hAt: () => 0,                    // düz zemin
  };
  vm.createContext(ortam);
  const kit = vm.runInContext(fizik + '\n' + modeller +   // surus.js başta: 'use strict' oyundaki gibi geçerli
    '\n;({carPhys, sifirYuz, aracDurum, SURUS_SECIM, devrilmeDenetle, devrilmeEsigi, devrikDogrult, devrikKalkma, yuvarlanSonu, surusFark, surusUygula, surusSifirla, MODELS, SURUS: typeof SURUS === "undefined" ? null : SURUS})', ortam, { filename: 'surus.js' });
  ortam.moveCar = (c, dt) => { c.x += c.vx * dt; c.y += c.vy * dt; };  // engelsiz (surus.js'teki çarpışmalı sürümün yerine)
  kit.ortam = ortam;
  return kit;
}

// ---------------------------------------------------------------- senaryolar
function arac(kit, mk) {
  const m = kit.MODELS[mk];
  const c = { x: 0, y: 0, a: 0, vx: 0, vy: 0, L: m.L, Wd: m.W, type: m.type || 'car', mk, m, hp: 100, steer: 0, thr: 0, wreck: false };
  kit.ortam.player.car = c;                                   // oyuncunun arabası gibi (PERK = 1)
  return c;
}
// fiziğin gerçek konumu ve yönü: c.x/c.y/c.a çizim için iki adım arasındaki ara değerdir (surus.js carPhys)
const gx = c => c.fs ? c.fs.x : c.x, gy = c => c.fs ? c.fs.y : c.y, ga = c => c.fs ? c.fs.a : c.a;
const ileri = c => c.vx * Math.cos(ga(c)) + c.vy * Math.sin(ga(c));
const hiz = c => Math.hypot(c.vx, c.vy);
const yuvarla = (v, k = 3) => v === null ? null : +v.toFixed(k);

// tam gazla v hedefine varış süresi (sn); varamazsa null
function varis(kit, mk, hedef, dt) {
  const c = arac(kit, mk);
  for (let t = 0; t < 60; t += dt) { if (ileri(c) >= hedef) return t; kit.carPhys(c, dt, 1, 0, false); }
  return null;
}
// tam gazla 60 sn sonra ulaşılan hız (km/s)
function azami(kit, mk, dt) {
  const c = arac(kit, mk);
  for (let t = 0; t < 60; t += dt) kit.carPhys(c, dt, 1, 0, false);
  return ileri(c) / KMS;
}
// v0'dan tam frenle durma mesafesi (m)
function fren(kit, mk, v0, dt) {
  const c = arac(kit, mk); c.vx = v0;
  let yol = 0;
  for (let t = 0; t < 30 && ileri(c) > 0.3; t += dt) { const x0 = gx(c); kit.carPhys(c, dt, -1, 0, false); yol += gx(c) - x0; }
  return yol;
}
// v hızında tam direksiyonla oturmuş dönüş: yarıçap (m) ve yanal ivme (g). Hız her adımda v'ye sabitlenir (hız sabitleyici).
function donus(kit, mk, v, dt) {
  const c = arac(kit, mk); c.vx = v;
  for (let t = 0; t < 2; t += dt) {
    kit.carPhys(c, dt, 0, 1, false);
    const s = hiz(c) || 1; c.vx *= v / s; c.vy *= v / s;
  }
  const yr = Math.abs(c.yr);
  return { yaricap: yr > 1e-6 ? v / yr : null, yanalG: v * yr / 9.81 };
}
// v0'dan el freni ve tam direksiyonla, araç durana kadar burnun döndüğü en büyük açı (derece)
function elFreni(kit, mk, v0, dt) {
  const c = arac(kit, mk); c.vx = v0;
  let enBuyuk = 0;
  for (let t = 0; t < 10 && hiz(c) > 0.2; t += dt) { kit.carPhys(c, dt, 0, 1, true); enBuyuk = Math.max(enBuyuk, Math.abs(ga(c))); }
  return enBuyuk * 180 / Math.PI;
}

function aracOlc(kit, mk, dt = DT) {
  const m = kit.MODELS[mk];
  const v100 = 100 * KMS, v50 = 50 * KMS;
  const fv = Math.min(v100, m.vmax * 0.9);                   // otobüs ve skuter 100'e çıkmaz: azami hızın %90'ından
  const d50 = donus(kit, mk, Math.min(v50, m.vmax * 0.9), dt);
  return {
    ad: m.n,
    sifirYuz: yuvarla(varis(kit, mk, v100, dt), 2),
    galeriSifirYuz: yuvarla(kit.sifirYuz(m), 2),             // galeride gösterilen değer (aynı eğri, 0,01 sn adım)
    azamiKms: yuvarla(azami(kit, mk, dt), 1),
    frenBaslangicKms: yuvarla(fv / KMS, 1),
    frenMesafesi: yuvarla(fren(kit, mk, fv, dt), 2),
    donus50Yaricap: yuvarla(d50.yaricap, 2),
    donus50YanalG: yuvarla(d50.yanalG, 3),
    elFreniAci: yuvarla(elFreni(kit, mk, Math.min(v50, m.vmax * 0.9), dt), 1),
  };
}

// Senaryo: 2 sn tam gaz, 1 sn gaz ve sağa direksiyon, 1 sn fren, 1,5 sn el freni ve sola direksiyon. Girdi her kare
// okunur, geçişler bütün kare sürelerinin katı. Sabit adımda fiziğin gerçek durumu kare hızından bağımsız çıkmalı.
const SENARYO = [[2, 1, 0, false], [1, 1, 1, false], [1, -1, 0, false], [1.5, 0, -1, true]];
function senaryo(kit, mk, dt) {
  const c = arac(kit, mk);
  for (const [sure, acc, steer, hb] of SENARYO) {
    const n = Math.round(sure / dt);
    for (let i = 0; i < n; i++) kit.carPhys(c, dt, acc, steer, hb);
  }
  return { x: yuvarla(gx(c), 4), y: yuvarla(gy(c), 4), aci: yuvarla(ga(c) * 180 / Math.PI, 3), hiz: yuvarla(hiz(c) / KMS, 3) };
}

// aynı ölçüm farklı kare hızlarında. Fizik sabit adımda olduğu için senaryonun sonu aynı çıkar; 0–100 ve fren
// mesafesi gibi eşik ölçütleri yalnız karenin çözünürlüğü kadar (1/fps sn) oynar.
function kareHizi(kit, mk = 'egea') {
  const sonuc = {};
  for (const fps of [30, 60, 144]) {
    const dt = 1 / fps, m = kit.MODELS[mk];
    sonuc[fps] = {
      senaryo: senaryo(kit, mk, dt),
      sifirYuz: yuvarla(varis(kit, mk, 100 * KMS, dt), 3),
      frenMesafesi: yuvarla(fren(kit, mk, Math.min(100 * KMS, m.vmax * 0.9), dt), 3),
      donus50Yaricap: yuvarla(donus(kit, mk, 50 * KMS, dt).yaricap, 3),
      elFreniAci: yuvarla(elFreni(kit, mk, 50 * KMS, dt), 2),
    };
  }
  return { arac: mk, fps: sonuc };
}

// Yeni model (?surus=yeni) ölçümü: aynı ölçütler ve bir his ölçütü. Gazla kayma: 40 km/s'te tam direksiyon ve tam gaz, 2 sn
// içinde arka lastiğin en büyük kayma açısı (arkadan itişli araçta büyük; yön önceliği yardımı kapalı). Motosikletler eski modelde kalır, ölçülmez.
// Aracın kendi karakteri ölçülür: yön önceliği yardımı (direksiyon kırıkken gazı kısar) ölçüm süresince kapalı.
function gazlaKayma(kit, mk, dt) {
  const Ya = kit.SURUS.yeni.yardim, yo = Ya.yonOnceligi; Ya.yonOnceligi = 0;
  try {
    const c = arac(kit, mk); c.vx = 40 * KMS;
    let enBuyuk = 0;
    for (let t = 0; t < 2; t += dt) { kit.carPhys(c, dt, 1, 1, false); enBuyuk = Math.max(enBuyuk, Math.abs(c.kayma ? c.kayma.arka : 0)); }
    return enBuyuk * 180 / Math.PI;
  } finally { Ya.yonOnceligi = yo; }
}
function olcYeni(kit = yukle()) {
  kit.SURUS_SECIM.yeni = true;
  try {
    const araclar = {};
    for (const [mk, m] of Object.entries(kit.MODELS)) {
      if (m.type === 'moto') continue;
      const o = aracOlc(kit, mk);
      o.gazlaKayma = yuvarla(gazlaKayma(kit, mk, DT), 1);
      araclar[mk] = o;
    }
    return { model: 'yeni', dt: +DT.toFixed(6), hz: kit.SURUS.adim.hz, araclar, kareHizi: kareHizi(kit) };
  } finally { kit.SURUS_SECIM.yeni = false; }
}

function olc(kit = yukle()) {
  const araclar = {};
  for (const mk of Object.keys(kit.MODELS)) araclar[mk] = aracOlc(kit, mk);
  return { surum: 2, dt: +DT.toFixed(6), hz: kit.SURUS && kit.SURUS.adim ? kit.SURUS.adim.hz : null, araclar, kareHizi: kareHizi(kit) };
}

// ---------------------------------------------------------------- tablo
const SUTUN = [['sifirYuz', '0–100 (sn)'], ['azamiKms', 'Azami (km/s)'], ['frenMesafesi', 'Fren (m)'], ['frenBaslangicKms', 'Fren başı (km/s)'],
  ['donus50Yaricap', 'Dönüş yarıçapı 50 (m)'], ['donus50YanalG', 'Yanal g 50'], ['elFreniAci', 'El freni açısı (°)']];
function tablo(o) {
  const s = v => v === null ? '—' : String(v).replace('.', ',');
  const satir = ['| Araç | ' + SUTUN.map(x => x[1]).join(' | ') + ' |', '| --- |' + SUTUN.map(() => ' --- |').join('')];
  for (const [mk, a] of Object.entries(o.araclar)) satir.push('| ' + a.ad + ' (`' + mk + '`) | ' + SUTUN.map(x => s(a[x[0]])).join(' | ') + ' |');
  return satir.join('\n');
}
function kareTablo(k) {
  const s = v => v === null ? '—' : String(v).replace('.', ',');
  return ['| fps | Senaryo sonu x, y (m) | Senaryo sonu yön (°) | Senaryo sonu hız (km/s) | 0–100 (sn) | Fren (m) | Dönüş yarıçapı 50 (m) | El freni açısı (°) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...Object.entries(k.fps).map(([f, v]) => `| ${f} | ${s(v.senaryo.x)}; ${s(v.senaryo.y)} | ${s(v.senaryo.aci)} | ${s(v.senaryo.hiz)} | ${s(v.sifirYuz)} | ${s(v.frenMesafesi)} | ${s(v.donus50Yaricap)} | ${s(v.elFreniAci)} |`)].join('\n');
}

if (require.main === module && process.argv.includes('--yeni')) {
  const o = olcYeni();
  SUTUN.push(['gazlaKayma', 'Gazla kayma 40 (°)']);
  console.log(tablo(o));
  console.log('\nKare hızına bağlılık (' + o.kareHizi.arac + '):\n' + kareTablo(o.kareHizi));
} else if (require.main === module) {
  const o = olc();
  console.log(tablo(o));
  console.log('\nKare hızına bağlılık (' + o.kareHizi.arac + '):\n' + kareTablo(o.kareHizi));
  if (process.argv.includes('--yaz')) {
    fs.writeFileSync(TABAN + '.json', JSON.stringify(o, null, 1) + '\n');
    fs.writeFileSync(TABAN + '.md', [
      '# Sürüş taban ölçümü',
      '',
      'Üreten: `node tools/surus/olcum.js --yaz`. Test: `node tools/test/surus.js` (değerler bu dosyadan sapmamalı).',
      'Düz ve engelsiz zemin, oyuncu güçlendirmesi yok. Kare ' + (1 / DT) + ' fps, fizik ' + o.hz + ' Hz sabit adım. Fizik kodu `surus.js`teki `carPhys`.',
      'Fren: 100 km/s\'ten, bu hıza çıkamayan araçta azami hızın %90\'ından. Dönüş: 50 km/s (ya da azami hızın %90\'ı), tam direksiyon, hız sabit.',
      'El freni açısı: aynı hızdan el freni ve tam direksiyonla, araç durana kadar burnun döndüğü en büyük açı. "—": ölçüt bu araçta oluşmadı.',
      '',
      tablo(o),
      '',
      '## Kare hızına bağlılık',
      '',
      'Fizik sabit adımda: aynı girdi senaryosu (2 sn gaz, 1 sn gaz ve direksiyon, 1 sn fren, 1,5 sn el freni ve direksiyon) her kare hızında aynı yerde biter. ' +
        '0–100 ve fren mesafesi gibi eşik ölçütleri yalnız kare çözünürlüğü (1/fps sn) kadar oynar (' + o.kareHizi.arac + '):',
      '',
      kareTablo(o.kareHizi),
      '',
    ].join('\n'));
    console.log('\nTaban yazıldı: docs/olcum/surus-taban.json, .md');
  }
}

module.exports = { yukle, olc, olcYeni, aracOlc, kareHizi, TABAN };
