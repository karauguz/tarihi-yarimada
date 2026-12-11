// Sürüş testi: oyuncu arabası fiziğini (surus.js carPhys) tarayıcısız ölçer ve taban ölçümle karşılaştırır.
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
dogru(kit.SURUS && typeof kit.SURUS === 'object', 'surus.js SURUS ayar nesnesini tanımlamalı');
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

// araç durumu (aracDurum): ses, kamera ve ağ bunu okur. Alanlar sonlu, vitesler sırayla dolar, devir rölanti ile kesme arasında.
{
  const AL = ['hiz', 'kms', 'ileri', 'yanal', 'kaymaAcisi', 'donus', 'boyunaG', 'yanalG', 'egim', 'gaz', 'fren', 'direksiyon',
    'vites', 'vitesSayisi', 'devir', 'devirOrani', 'rolanti', 'kesme', 'can'];
  for (const mk of Object.keys(kit.MODELS)) {
    const m = kit.MODELS[mk];
    const c = { x: 0, y: 0, a: 0, vx: 0, vy: 0, L: m.L, Wd: m.W, type: m.type || 'car', mk, m, hp: 100, steer: 0, thr: 0, wreck: false };
    kit.ortam.player.car = c;
    let enCok = 0, onceki = 1, sirali = true, gecis = false, aralik = true, sonlu = true;
    const bak = d => {
      for (const k of AL) if (typeof d[k] !== 'number' || !Number.isFinite(d[k])) sonlu = false;
      if (d.devir < d.rolanti - 1e-6 || d.devir > d.kesme + 1e-6) aralik = false;
    };
    // dururken gaz: rölantinin üstüne çıkar ama birinci viteste kalır
    for (let i = 0; i < 12; i++) kit.carPhys(c, 1 / 60, 0, 0, false);
    const bos = kit.aracDurum(c); bak(bos);
    dogru(bos.vites === 1 && Math.abs(bos.devir - bos.rolanti) < 1, `${mk}: dururken vites 1 ve devir rölantide olmalı (${bos.vites}, ${bos.devir})`);
    for (let i = 0; i < 25 * 60; i++) {
      kit.carPhys(c, 1 / 60, 1, 0, false);
      const d = kit.aracDurum(c); bak(d);
      if (d.vites < onceki) sirali = false;
      onceki = d.vites; enCok = Math.max(enCok, d.vites); gecis = gecis || d.vitesGecisi;
    }
    const d = kit.aracDurum(c);
    dogru(sonlu, `${mk}: aracDurum alanlarının hepsi sonlu sayı olmalı`);
    dogru(aralik, `${mk}: devir rölanti ile kesme arasında kalmalı`);
    dogru(sirali, `${mk}: tam gazda vites düşmemeli`);
    dogru(enCok === d.vitesSayisi && gecis, `${mk}: tam gazda son vitese (${d.vitesSayisi}) çıkmalı, vites geçişi görülmeli (en çok ${enCok})`);
    dogru(Math.abs(d.kms - d.hiz * 3.6) < 1e-9 && d.gaz === 1 && !d.pert, `${mk}: hız, gaz ve pert alanları tutarlı olmalı`);
    // fren basılı tutulunca durur, sonra geri vites
    for (let i = 0; i < 40 * 60 && kit.aracDurum(c).vites !== -1; i++) kit.carPhys(c, 1 / 60, -1, 0, false);
    for (let i = 0; i < 60; i++) kit.carPhys(c, 1 / 60, -1, 0, false);
    dogru(kit.aracDurum(c).vites === -1, `${mk}: geri giderken vites -1 olmalı`);
  }
  dogru(kit.aracDurum(null) === null, 'aracDurum(null) null dönmeli');
}

// ayar paneli yardımcıları: fark, uygula (yalnız bilinen yollar, sonlu ve işareti korunan sayılar), resmî değerlere dönüş
{
  dogru(kit.surusFark().length === 0, 'yüklenince SURUS resmî değerlerde olmalı');
  const r = kit.surusUygula({ ivme: 2.2, elFreni: { sert: 8 }, 'direksiyon.araba': 11, yok: 1, fren: { moto: 'x' }, kayma: { araba: -2 }, dalis: { fren: -0.05 } });
  dogru(r.uygulanan.sort().join() === 'dalis.fren,direksiyon.araba,elFreni.sert,ivme', 'surusUygula bilinen ve geçerli yolları uygulamalı: ' + r.uygulanan.join());
  dogru(r.reddedilen.map(x => x.yol).sort().join() === 'fren.moto,kayma.araba,yok', 'surusUygula bilinmeyeni, sayı olmayanı ve işaret değiştireni reddetmeli: ' + JSON.stringify(r.reddedilen));
  dogru(kit.surusFark().length === 4 && kit.SURUS.elFreni.sert === 8, 'surusFark değişen 4 ayarı göstermeli');
  dogru(kit.sifirYuz(kit.MODELS.egea) < taban.araclar.egea.galeriSifirYuz - 0.3, 'ivme ayarı galerideki 0–100 süresine canlı işlemeli');
  kit.surusUygula({ ivme: 1.8 + 1e-15 });
  dogru(!kit.surusFark().some(f => f.yol === 'ivme'), 'kayan nokta artığı fark sayılmamalı');
  kit.surusSifirla();
  dogru(kit.surusFark().length === 0, 'surusSifirla bütün ayarları resmî değerlere döndürmeli');
  dogru(JSON.stringify(O.olc(kit).araclar) === JSON.stringify(simdi.araclar), 'resmî değerlere dönünce ölçüm aynı çıkmalı');
}

if (hata) {
  console.error(`\nSürüş testi: ${hata} hata. Değişiklik bilerek yapıldıysa: node tools/surus/olcum.js --yaz`);
  process.exit(1);
}
console.log(`Sürüş testi: ${Object.keys(simdi.araclar).length} araç tabanla aynı, fizik kare hızından bağımsız, araç durumu tutarlı, SURUS ayarları ve panel yardımcıları geçerli.`);
