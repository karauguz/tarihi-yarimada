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

// şanzıman: klavyede gaz ya tam ya hiç; gaza aralıklı basmak vitesi oynatmaz, sabit hızda vites değişmez, her araçta en az 3 vites
{
  for (const mk of Object.keys(kit.MODELS)) {
    const m = kit.MODELS[mk], yap = (vx = 0) => { const c = { x: 0, y: 0, a: 0, vx, vy: 0, L: m.L, Wd: m.W, type: m.type || 'car', mk, m, hp: 100, steer: 0, thr: 0, wreck: false }; kit.ortam.player.car = c; return c; };
    let c = yap(), deg = 0, o = 1;
    for (let i = 0; i < 40 * 60; i++) { kit.carPhys(c, 1 / 60, (i % 36) < 18 ? 1 : 0, 0, false); const v = kit.aracDurum(c).vites; if (v !== o) deg++; o = v; }
    dogru(deg <= 6, `${mk}: gaza 0,3 sn aralıklarla basınca 40 sn'de en çok 6 vites değişimi olmalı (${deg})`);
    const hz = Math.min(60 / 3.6, m.vmax * 0.6); c = yap(hz); let deg2 = 0, o2 = null;
    for (let i = 0; i < 20 * 60; i++) { kit.carPhys(c, 1 / 60, 0.3, 0, false); const s = Math.hypot(c.vx, c.vy); c.vx *= hz / s; c.vy *= hz / s; const v = kit.aracDurum(c).vites; if (i > 180 && o2 !== null && v !== o2) deg2++; o2 = v; }
    dogru(deg2 === 0, `${mk}: sabit hızda vites değişmemeli (${deg2} değişim)`);
    dogru(kit.aracDurum(c).vitesSayisi >= 3, `${mk}: en az 3 vites olmalı`);
  }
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

// yeni model (?surus=yeni, sürüş planı 3. adım): taban yok (ayarlanıyor), davranış sınırları denetlenir.
let yeniOzet = '';
{
  const Y = O.olcYeni(kit), K = kit.SURUS.katalog, D = 180 / Math.PI;
  dogru(!kit.SURUS_SECIM.yeni, 'olcYeni ölçümden sonra eski modele dönmeli');
  for (const [mk, o] of Object.entries(Y.araclar)) {
    const m = kit.MODELS[mk], buyuk = m.body === 'bus' || m.body === 'minibus';
    for (const [k, v] of Object.entries(o)) if (k !== 'ad') dogru(v === null ? (k === 'sifirYuz' && m.vmax < 100 / 3.6) : Number.isFinite(v), `yeni model ${mk}.${k} sonlu değil: ${v}`);
    dogru(o.donus50YanalG > 0.7 && o.donus50YanalG < 4, `yeni model ${mk}: 50 km/s tam direksiyonda yanal ivme 0,7–4 g olmalı (${o.donus50YanalG})`);
    dogru(buyuk || o.elFreniAci >= 85, `yeni model ${mk}: el freni ve direksiyonla en az 85° dönmeli (${o.elFreniAci}°)`);
    dogru(o.frenMesafesi > 20 && o.frenMesafesi < 45, `yeni model ${mk}: fren mesafesi 20–45 m olmalı (${o.frenMesafesi})`);
  }
  const fp = Object.values(Y.kareHizi.fps).map(f => f.senaryo);
  for (const s of fp.slice(1)) for (const k of ['x', 'y', 'aci', 'hiz']) dogru(Math.abs(s[k] - fp[0][k]) <= 1e-3, `yeni model sabit adım: senaryo sonu ${k} kare hızına bağlı (${fp[0][k]} / ${s[k]})`);
  const A = Y.araclar;
  // katalog: dört tekerlekli her aracın eksiksiz kendi kaydı var (gövde varsayılanı yalnız yeni eklenen araç için), değerler aralıkta
  const anahtar = Object.keys(K.govde.sedan).sort().join();
  for (const [mk, m] of Object.entries(kit.MODELS)) {
    if (m.type === 'moto') { dogru(!K.arac[mk], `katalog: motosiklet ${mk} katalogda olmamalı (eski modelde)`); continue; }
    const k = K.arac[mk];
    dogru(k && Object.keys(k).sort().join() === anahtar, `katalog: ${mk} kendi eksiksiz kaydına sahip olmalı (${anahtar})`);
    if (!k) continue;
    dogru(k.onAgirlik > 0.3 && k.onAgirlik < 0.7 && k.aks > 0.45 && k.aks < 0.7 && k.cekisOn >= 0 && k.cekisOn <= 1 && k.tutus > 1 && k.tutus < 2.6 && k.denge > 0.8 && k.denge < 1.1,
      `katalog: ${mk} değerleri makul aralıkta olmalı`);
  }
  for (const mk of Object.keys(K.arac)) dogru(kit.MODELS[mk], `katalog: ${mk} MODELS'te yok`);
  // her araç ayrı hissettirir: iki aracın ölçümü (0–100, fren, dönüş, el freni, gazla kayma) birebir aynı olmamalı
  { const imza = {}; for (const [mk, o] of Object.entries(Y.araclar)) { const k = [o.sifirYuz, o.frenMesafesi, o.donus50Yaricap, o.elFreniAci, o.gazlaKayma].join('|');
      dogru(!imza[k], `katalog: ${mk} ile ${imza[k]} aynı sürülüyor`); imza[k] = mk; } }
  dogru(A.klio.gazlaKayma > A.korola.gazlaKayma + 3, 'katalog: Murad 124 Kartalcık\'tan oynak olmalı (gazla kayma)');
  dogru(A.avdi.donus50Yaricap > A.bemve.donus50Yaricap, 'katalog: önü ağır Avdi, Bemve\'den geniş dönmeli (burun kaçırır)');
  dogru(A.taxi.frenMesafesi > A.egea.frenMesafesi && A.police.frenMesafesi < A.egea.frenMesafesi, 'katalog: taksi Egeya\'dan geç, polis erken durmalı');
  // araç kimliği: Şahinci Egeya'dan yavaş kalkar ve geç durur
  dogru(A.dogan.sifirYuz > A.egea.sifirYuz + 2 && A.dogan.frenMesafesi > A.egea.frenMesafesi, 'yeni model: Şahinci Egeya\'dan yavaş kalkmalı ve geç durmalı');
  kit.SURUS_SECIM.yeni = true;
  const yap = (mk, vx = 0) => { const m = kit.MODELS[mk]; const c = { x: 0, y: 0, a: 0, vx, vy: 0, L: m.L, Wd: m.W, type: m.type || 'car', mk, m, hp: 100, steer: 0, thr: 0, wreck: false }; kit.ortam.player.car = c; return c; };
  try {
    // yalnız oyuncunun arabası ve motosiklet değilse
    const o = yap('egea', 10), polis = { ...yap('police', 10) }; kit.ortam.player.car = o;
    kit.carPhys(polis, 1 / 60, 1, 0, false); kit.carPhys(o, 1 / 60, 1, 0, false);
    dogru(o.model === 'yeni' && polis.model === 'eski', 'yeni model yalnız oyuncunun arabasında olmalı (polis eski modelde)');
    const mt = yap('spor', 10); kit.carPhys(mt, 1 / 60, 1, 0, false);
    dogru(mt.model === 'eski', 'motosiklet eski modelde kalmalı');
    // savrulmaz: 50 ve 80 km/s'ten gazsız ya da yarım gazla 3 sn tam direksiyon; arka kayabilir ama araç dönüp gitmez
    // (arka lastik kayması 35°'nin altında kalır). Ayrıca araç virajda döner: 1 sn'de burun en az 35° (otobüs ve dolmuş 20°).
    const donus1 = {};
    for (const mk of Object.keys(A)) for (const [kms, gaz] of [[50, 0], [50, 0.5], [80, 0], [80, 0.5]]) {
      const c = yap(mk, kms / 3.6); let enCok = 0, a1 = 0;
      for (let i = 1; i <= 180; i++) { kit.carPhys(c, 1 / 60, gaz, 1, false); enCok = Math.max(enCok, Math.abs(c.kayma.arka) * D); if (i === 60) a1 = Math.abs(c.fs.a) * D; }
      dogru(enCok < 35, `yeni model ${mk}: ${kms} km/s'te tam direksiyonla (gaz ${gaz}) savrulmamalı (arka kayma en çok ${enCok.toFixed(1)}°)`);
      const enAz = ['bus', 'minibus'].includes(kit.MODELS[mk].body) ? 20 : 35;
      dogru(a1 > enAz, `yeni model ${mk}: ${kms} km/s'te tam direksiyonla 1 sn'de en az ${enAz}° dönmeli (${a1.toFixed(0)}°)`);
      if (kms === 80 && gaz === 0) donus1[mk] = a1;
    }
    dogru(donus1.ferro > donus1.egea + 5, `yeni model: Ferrara 80 km/s'te Egeya'dan çevik dönmeli (${donus1.ferro.toFixed(0)}° / ${donus1.egea.toFixed(0)}°)`);
    // gaz basılıyken viraj: 50 km/s'te tam gaz ve tam direksiyonla 1 sn'de yol en az 55° döner (otobüs ve dolmuş 35°).
    // Yön önceliği yardımı gazı kısar; kapalıyken önden çekişli araç burun kaçırıp dönemiyordu.
    for (const mk of Object.keys(A)) { const c = yap(mk, 50 / 3.6); for (let i = 0; i < 60; i++) kit.carPhys(c, 1 / 60, 1, 1, false);
      const yol = Math.abs(Math.atan2(c.vy, c.vx)) * D, enAz = ['bus', 'minibus'].includes(kit.MODELS[mk].body) ? 35 : 55;
      dogru(yol >= enAz, `yeni model ${mk}: gaz basılıyken 50 km/s'te tam direksiyonla 1 sn'de yol en az ${enAz}° dönmeli (${yol.toFixed(0)}°)`); }
    // çekiş kontrolü gücü keser, tekerleği kaydırmaz: tam gazla 0'dan 10 sn düz giderken hiçbir araçta patinaj olmaz
    for (const mk of Object.keys(A)) { const c = yap(mk); let p = 0; for (let i = 0; i < 600; i++) { kit.carPhys(c, 1 / 60, 1, 0, false); p += c.kayma.patinajOn + c.kayma.patinajArka; }
      dogru(p === 0, `yeni model ${mk}: çekiş kontrolü açıkken tam gazda tekerlek kaymamalı (${p} adım patinaj)`); }
    // yüksek hızda kısa direksiyon basışı küçük düzeltmedir: tam gazla 120 km/s'te (yetişemeyen azami hızında) 0,15 sn basış
    // burnu en çok 18° çevirir (Porşa 160'ta 10°); sağa sola art arda düzeltmeler aracı kaydırmaz ve yolundan çıkarmaz.
    const dokun = (mk, kms, sure) => { const c = yap(mk); for (let t = 0; t < 60 && Math.hypot(c.vx, c.vy) * 3.6 < kms; t += 1 / 60) kit.carPhys(c, 1 / 60, 1, 0, false);
      const a0 = c.fs.a; let enCok = 0; for (let i = 0; i < Math.round(sure * 60) + 150; i++) { kit.carPhys(c, 1 / 60, 1, i < sure * 60 ? 1 : 0, false); enCok = Math.max(enCok, Math.abs(c.fs.a - a0) * D); } return enCok; };
    for (const mk of Object.keys(A)) if (!['bus', 'minibus'].includes(kit.MODELS[mk].body)) { const d = dokun(mk, 120, 0.15); dogru(d < 18, `yeni model ${mk}: yüksek hızda kısa direksiyon basışı burnu ${d.toFixed(0)}° çevirdi (en çok 18°)`); }
    { const d = dokun('porsa', 160, 0.15); dogru(d < 10, `yeni model: Porşa 160 km/s'te kısa basışla ${d.toFixed(0)}° döndü (en çok 10°)`); }
    for (const mk of ['porsa', 'ferro', 'egea', 'dogan']) {
      const c = yap(mk); for (let t = 0; t < 60 && Math.hypot(c.vx, c.vy) * 3.6 < 200; t += 1 / 60) kit.carPhys(c, 1 / 60, 1, 0, false);
      const a0 = c.fs.a; let ar = 0; const sira = []; for (let k = 0; k < 4; k++) sira.push([7, 1], [15, 0], [7, -1], [15, 0]); sira.push([120, 0]);
      for (const [n, st] of sira) for (let i = 0; i < n; i++) { kit.carPhys(c, 1 / 60, 1, st, false); ar = Math.max(ar, Math.abs(c.kayma.arka) * D); }
      const son = Math.abs(c.fs.a - a0) * D;
      dogru(ar < 10 && son < 8, `yeni model ${mk}: yüksek hızda sağa sola düzeltmeler aracı kaydırmamalı (arka kayma ${ar.toFixed(0)}°, son yön sapması ${son.toFixed(0)}°)`);
    }
    // park hızı: 2 m/s'te tam direksiyonla dar döner (kinematik), kaymaz
    { const c = yap('egea', 2); for (let t = 0; t < 2; t += 1 / 60) { kit.carPhys(c, 1 / 60, 0, 1, false); const s = Math.hypot(c.vx, c.vy) || 1; c.vx *= 2 / s; c.vy *= 2 / s; }
      const R = 2 / Math.abs(c.yr); dogru(R > 2 && R < 6, `yeni model: park hızında dönüş yarıçapı 2–6 m olmalı (${R.toFixed(2)})`); }
    // araç durumu: yeni alanlar dolu, geri vites çalışır
    { const c = yap('dogan'); for (let i = 0; i < 180; i++) kit.carPhys(c, 1 / 60, 1, 0.5, false);
      const d = kit.aracDurum(c);
      dogru(d.model === 'yeni' && [d.kaymaOn, d.kaymaArka, d.onYuk, d.yanalG].every(Number.isFinite) && d.onYuk > 0.3 && d.onYuk < 0.7, 'yeni model aracDurum: model, kayma ve yük alanları dolu olmalı');
      for (let i = 0; i < 20 * 60 && kit.aracDurum(c).vites !== -1; i++) kit.carPhys(c, 1 / 60, -1, 0, false);
      for (let i = 0; i < 60; i++) kit.carPhys(c, 1 / 60, -1, 0, false);
      dogru(kit.aracDurum(c).vites === -1 && c.fw < -0.5, 'yeni model: frene basılı tutunca durup geri gitmeli'); }
    // devrilme: sedan ve süper arabalar virajda devrilmez; Doblu 80 km/s'te tam direksiyonla devrilir. Yan kayarken çarpma devirir.
    // Devrik araç sürülemez ve sürtünerek durur; yavaş devrilip yan yatan durunca kendi tekerine düşer, tavanındaki itilmeden düzelmez.
    // (hedef: yuvarlanmanın oturacağı açı, π/2 yan, π tavan)
    for (const mk of ['egea', 'dogan', 'bemve', 'porsa', 'ferro', 'bugi']) { const c = yap(mk, 80 / 3.6); for (let i = 0; i < 180; i++) kit.carPhys(c, 1 / 60, 0, 1, false);
      dogru(!c.devrik, `devrilme: ${mk} 80 km/s'te tam direksiyonla devrilmemeli`); }
    { const c = yap('doblu', 80 / 3.6); let d = null; for (let i = 0; i < 180 && !d; i++) { kit.carPhys(c, 1 / 60, 0, 1, false); d = c.devrik; }
      dogru(d && d.neden === 'viraj', 'devrilme: Doblu 80 km/s\'te tam direksiyonla virajda devrilmeli');
      for (let i = 0; i < 60; i++) kit.carPhys(c, 1 / 60, 1, 1, false);
      dogru(!c.devrik || kit.aracDurum(c).devrik, 'devrilme: aracDurum devrik alanı'); }
    { const c = yap('egea', 15); kit.carPhys(c, 1 / 60, 0, 0, false); const once = c.hp;
      dogru(!kit.devrilmeDenetle(c, 5) && kit.devrilmeDenetle(c, 9), 'devrilme: yan hız 8 m/s\'i geçen çarpma devirmeli, geçmeyen devirmemeli');
      dogru(c.devrik.hedef < 3 && c.devrik.kendi, 'devrilme: 9 m/s\'lik yan çarpmada araç yan yatmalı ve doğrulmaya meyilli olmalı');
      let t = 0; for (; t < 15 && c.devrik; t += 1 / 60) kit.carPhys(c, 1 / 60, 1, 1, false);
      dogru(!c.devrik && t > 1, `devrilme: yan yatan araç durunca kendi tekerine düşmeli (${t.toFixed(1)} sn)`); }
    { const c = yap('egea', 15); kit.carPhys(c, 1 / 60, 0, 0, false); kit.devrilmeDenetle(c, 15);
      dogru(c.devrik && c.devrik.hedef > 3, 'devrilme: 15 m/s\'lik yan çarpmada araç tavanına dönmeli');
      const x0 = c.fs ? c.fs.x : c.x; for (let i = 0; i < 10 * 60; i++) kit.carPhys(c, 1 / 60, 1, 1, false);
      dogru(c.devrik && Math.hypot(c.vx, c.vy) < 0.01, 'devrilme: tavanındaki araç gazla gitmemeli, durmalı ve kendiliğinden düzelmemeli');
      kit.devrikDogrult(c); for (let i = 0; i < 120; i++) kit.carPhys(c, 1 / 60, 0, 0, false);
      dogru(!c.devrik, 'devrilme: itilen araç doğrulmalı'); }
    // yuvarlanma: hız arttıkça araç daha çok yüz döner (yan → tavan → öbür yan → teker), tahmin edilen yüze oturur, tam turda tekerine düşer
    { const sonlar = [];
      for (const v of [9, 15, 22, 32]) { const c = yap('egea', v); kit.carPhys(c, 1 / 60, 0, 0, false); kit.devrilmeDenetle(c, v);
        const tahmin = Math.round(c.devrik.hedef / (Math.PI / 2)); let enCok = 0, t = 0;
        for (; t < 10 && c.devrik && !c.devrik.oturdu; t += 1 / 60) { kit.carPhys(c, 1 / 60, 0, 0, false); if (c.devrik) enCok = Math.max(enCok, c.devrik.aci); }
        const son = c.devrik ? Math.round(c.devrik.aci / (Math.PI / 2)) : 4; sonlar.push(son);
        dogru(son === tahmin, `yuvarlanma: ${v} m/s'te tahmin edilen yüze (${tahmin}) oturmalı, oturduğu ${son}`);
        dogru(t > 0.3 && t < 6, `yuvarlanma: ${v} m/s'te yuvarlanma 0,3–6 sn sürmeli (${t.toFixed(1)} sn)`);
        if (v === 32) dogru(!c.devrik && enCok > 1.5 * Math.PI, '32 m/s\'lik yan çarpmada araç tam tur atıp tekerine düşmeli'); }
      dogru(sonlar.join() === '1,2,3,4', `yuvarlanma: 9/15/22/32 m/s → yan/tavan/öbür yan/teker olmalı (${sonlar.join()})`); }
    { const c = yap('egea'); c.devrik = { aci: 0, yon: 1 };
      const k = a => { c.devrik.aci = a; return kit.devrikKalkma(c); };
      dogru(Math.abs(k(0)) < 1e-9 && Math.abs(k(Math.PI / 2) - c.Wd / 2) < 1e-9 && k(Math.PI) > 1.2 && k(Math.PI) < 1.7 && Math.abs(k(2 * Math.PI)) < 1e-9,
        'devrik görünüm: tekerde 0, yanda iz/2, tavanda gövde boyu kadar kalkmalı'); c.devrik = null; }
    // yardımlar sıfıra çekilebilir (kapalı), aralık dışı reddedilir
    const r = kit.surusUygula({ yeni: { yardim: { karsiDireksiyon: 0, abs: 2 } }, katalog: { arac: { egea: { cekisOn: 0 } } } });
    dogru(r.uygulanan.sort().join() === 'katalog.arac.egea.cekisOn,yeni.yardim.karsiDireksiyon' && r.reddedilen.map(x => x.yol).join() === 'yeni.yardim.abs',
      'yeni model ayarları: yardım ve çekiş payı sıfır olabilmeli, aralık dışı reddedilmeli: ' + JSON.stringify(r));
    kit.surusSifirla();
  } finally { kit.SURUS_SECIM.yeni = false; }
  yeniOzet = ` Yeni model: ${Object.keys(A).length} araç sınırlar içinde (Egeya 0–100 ${A.egea.sifirYuz} sn, 50'de ${A.egea.donus50YanalG} g).`;
}

if (hata) {
  console.error(`\nSürüş testi: ${hata} hata. Değişiklik bilerek yapıldıysa: node tools/surus/olcum.js --yaz`);
  process.exit(1);
}
console.log(`Sürüş testi: ${Object.keys(simdi.araclar).length} araç tabanla aynı, fizik kare hızından bağımsız, araç durumu tutarlı, SURUS ayarları ve panel yardımcıları geçerli.` + yeniOzet);
