// Sürüş testi: oyuncu arabası fiziğini (index.html carPhys) tarayıcısız ölçer ve taban ölçümle karşılaştırır.
// Amaç sürüş hissinin fark edilmeden değişmemesi. Bir değer bilerek değiştiyse (ör. SURUS ayarı) taban yeniden yazılır:
//   node tools/surus/olcum.js --yaz
// ve değişen sayılar PR'da gerekçesiyle gösterilir. Çalıştırmak: node tools/test/surus.js
'use strict';
const fs = require('fs');
const O = require('../surus/olcum.js');

let hata = 0;
const dogru = (kosul, mesaj) => { if (!kosul) { hata++; console.error('HATA: ' + mesaj); } };

const kit = O.yukle();

// SURUS: bütün ayarlar sonlu sayı olmalı (panel ve katalog bu nesneyi yazacak)
dogru(kit.SURUS && typeof kit.SURUS === 'object', 'index.html SURUS ayar nesnesini tanımlamalı');
(function yaprak(o, yol) {
  for (const [k, v] of Object.entries(o || {})) {
    if (v && typeof v === 'object') yaprak(v, yol + k + '.');
    else dogru(typeof v === 'number' && Number.isFinite(v), 'SURUS.' + yol + k + ' sonlu bir sayı değil: ' + v);
  }
})(kit.SURUS, '');

// taban ölçümle karşılaştır: %0,5 ya da 0,02 birimden büyük sapma hata
const taban = JSON.parse(fs.readFileSync(O.TABAN + '.json', 'utf8'));
const simdi = O.olc(kit);
const yakin = (a, b) => (a === null || b === null) ? a === b : Math.abs(a - b) <= Math.max(0.02, Math.abs(b) * 0.005);
const ozet = [];
for (const [mk, t] of Object.entries(taban.araclar)) {
  const s = simdi.araclar[mk];
  if (!s) { dogru(false, mk + ': araç artık yok'); continue; }
  for (const [alan, beklenen] of Object.entries(t)) {
    if (alan === 'ad') continue;
    if (!yakin(s[alan], beklenen)) { dogru(false, `${mk}.${alan}: taban ${beklenen}, şimdi ${s[alan]}`); ozet.push(mk); }
  }
}
for (const mk of Object.keys(simdi.araclar)) dogru(mk in taban.araclar, mk + ': tabanda yok (yeni araçsa tabanı yeniden yazın)');
const duz = (o, on = '') => Object.entries(o || {}).flatMap(([k, v]) => v && typeof v === 'object' ? duz(v, on + k + '.') : [[on + k, v]]);
for (const [fps, t] of Object.entries(taban.kareHizi.fps)) {
  const s = Object.fromEntries(duz(simdi.kareHizi.fps[fps]));
  for (const [alan, beklenen] of duz(t)) dogru(yakin(s[alan], beklenen), `kare hızı ${fps} fps ${alan}: taban ${beklenen}, şimdi ${s[alan]}`);
}

// sabit adım: aynı girdi senaryosu her kare hızında aynı yerde, aynı yönde, aynı hızda bitmeli
{
  const fpsler = Object.keys(simdi.kareHizi.fps), ilk = simdi.kareHizi.fps[fpsler[0]].senaryo;
  dogru(ilk && typeof ilk.x === 'number', 'kare hızı ölçümü senaryo sonucunu vermeli');
  for (const fps of fpsler.slice(1)) {
    const s = simdi.kareHizi.fps[fps].senaryo;
    for (const k of ['x', 'y', 'aci', 'hiz']) dogru(ilk && Math.abs(s[k] - ilk[k]) <= 1e-3,
      `sabit adım: senaryo sonu ${k} ${fpsler[0]} fps'te ${ilk && ilk[k]}, ${fps} fps'te ${s[k]} (fizik kare hızına bağlı)`);
  }
}

if (hata) {
  console.error(`\nSürüş testi: ${hata} hata. Değişiklik bilerek yapıldıysa: node tools/surus/olcum.js --yaz`);
  process.exit(1);
}
console.log(`Sürüş testi: ${Object.keys(simdi.araclar).length} araç tabanla aynı, fizik kare hızından bağımsız, SURUS ayarları geçerli.`);
