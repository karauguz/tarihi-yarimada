// İçerik paketi denetimi (salt okunur): content/<paket>/*.json dosyalarının veri sözleşmesine uyduğunu ve birbirine
// doğru bağlandığını denetler. Yeni meslek, beceri, eşya, reçete ya da işletme türü kod yazmadan bu dosyalara eklenir;
// bu denetim de bozuk bir eklemeyi PR'da yakalar.
//
//   node tools/denetim/icerik.js            -> özet + HATA/UYARI listesi, HATA varsa çıkış kodu 1
//   node tools/denetim/icerik.js --marj     -> reçete başına girdi maliyeti ve çıktı değeri tablosu
//
// HATA: oyunu ya da ekonomiyi kesin bozan tutarsızlık (kırık başvuru, döngüsel reçete, geçersiz sayı, yinelenen kimlik).
// UYARI: tasarım açısından şüpheli ama meşru olabilecek durum (zararına reçete, hiçbir yerde kullanılmayan eşya).
'use strict';
const fs = require('fs'), path = require('path');
const KOK = path.resolve(__dirname, '..', '..'), ICERIK = path.join(KOK, 'content');
const MARJ = process.argv.includes('--marj');
const hatalar = [], uyarilar = [];
const hata = m => hatalar.push(m), uyari = m => uyarilar.push(m);
const ID = /^[a-z][a-z0-9_]{1,39}$/;
const tamsayi = (v, en = 1) => Number.isInteger(v) && v >= en;

const DOSYALAR = ['beceriler', 'meslekler', 'esyalar', 'receteler', 'isletme_turleri'];
const paketler = fs.existsSync(ICERIK) ? fs.readdirSync(ICERIK, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) : [];
if (!paketler.length) hata('content/ altında içerik paketi yok');

for (const paket of paketler) {
  const P = {}, yer = d => `content/${paket}/${d}.json`;
  for (const d of DOSYALAR) {
    const f = path.join(ICERIK, paket, d + '.json');
    if (!fs.existsSync(f)) { hata(`${yer(d)} yok`); P[d] = []; continue; }
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (!Array.isArray(j.kayitlar)) { hata(`${yer(d)}: "kayitlar" dizisi yok`); P[d] = []; continue; }
      if (!tamsayi(j.surum)) hata(`${yer(d)}: "surum" pozitif tamsayı olmalı`);
      P[d] = j.kayitlar;
    } catch (e) { hata(`${yer(d)}: JSON okunamadı: ${e.message}`); P[d] = []; }
    const gor = new Set();
    for (const k of P[d]) {
      if (!k || typeof k.id !== 'string' || !ID.test(k.id)) { hata(`${yer(d)}: geçersiz kimlik ${JSON.stringify(k && k.id)} (küçük harf, rakam, _; 2–40 karakter)`); continue; }
      if (gor.has(k.id)) hata(`${yer(d)}: "${k.id}" kimliği iki kez geçiyor`);
      gor.add(k.id);
      if (d !== 'receteler' && (typeof k.ad !== 'string' || !k.ad.trim())) hata(`${yer(d)}: "${k.id}" için ad yok`);
    }
  }
  const harita = d => new Map(P[d].filter(k => k && k.id).map(k => [k.id, k]));
  const BEC = harita('beceriler'), MES = harita('meslekler'), ESY = harita('esyalar'), REC = harita('receteler'), ISL = harita('isletme_turleri');

  // beceriler
  for (const b of BEC.values()) if (!['uretim', 'hizmet'].includes(b.tur)) hata(`beceri "${b.id}": tur uretim ya da hizmet olmalı`);

  // meslekler
  for (const m of MES.values()) {
    if (!BEC.has(m.ana_beceri)) hata(`meslek "${m.id}": ana beceri "${m.ana_beceri}" tanımlı değil`);
    for (const y of m.yan_beceriler || []) if (!BEC.has(y)) hata(`meslek "${m.id}": yan beceri "${y}" tanımlı değil`);
    if (typeof m.silahsiz_ilerleme !== 'boolean') hata(`meslek "${m.id}": silahsiz_ilerleme true/false olmalı`);
  }
  // Vizyonun temel ilkesi: suç ve çatışma olmadan zirveye çıkılabilen meslek(ler) olmalı.
  if (MES.size && ![...MES.values()].some(m => m.silahsiz_ilerleme === true)) hata('hiçbir meslek silahsız ilerlemeye izin vermiyor (vizyonun temel ilkesi)');

  // eşyalar
  for (const e of ESY.values()) {
    if (!['hammadde', 'parca', 'urun'].includes(e.tur)) hata(`eşya "${e.id}": tur hammadde, parca ya da urun olmalı`);
    if (!BEC.has(e.dal)) hata(`eşya "${e.id}": dal "${e.dal}" tanımlı bir beceri değil`);
    if (!(typeof e.deger === 'number' && e.deger > 0)) hata(`eşya "${e.id}": deger pozitif sayı olmalı`);
    if (!tamsayi(e.yigin)) hata(`eşya "${e.id}": yigin pozitif tamsayı olmalı`);
    if (e.tur === 'hammadde' && !e.kaynak) uyari(`hammadde "${e.id}": kaynak belirtilmemiş (oyuncu nereden bulacak?)`);
  }

  // işletme türleri ve istasyonlar
  const istasyonlar = new Set();
  for (const i of ISL.values()) {
    for (const s of i.istasyonlar || []) { if (!ID.test(s)) hata(`işletme "${i.id}": geçersiz istasyon "${s}"`); istasyonlar.add(s); }
    for (const m of i.ilgili_meslekler || []) if (!MES.has(m)) hata(`işletme "${i.id}": meslek "${m}" tanımlı değil`);
    if (!(typeof i.ruhsat_ucreti === 'number' && i.ruhsat_ucreti >= 0)) hata(`işletme "${i.id}": ruhsat_ucreti negatif olmayan sayı olmalı`);
    if (!tamsayi(i.azami_calisan, 0)) hata(`işletme "${i.id}": azami_calisan tamsayı olmalı`);
  }

  // reçeteler
  const uretilen = new Set(), kullanilan = new Set(), kenar = new Map();
  for (const r of REC.values()) {
    const c = r.cikti || {};
    if (!ESY.has(c.esya)) { hata(`reçete "${r.id}": çıktı "${c.esya}" tanımlı eşya değil`); continue; }
    if (!tamsayi(c.adet)) hata(`reçete "${r.id}": çıktı adedi pozitif tamsayı olmalı`);
    if (!Array.isArray(r.girdiler) || !r.girdiler.length) hata(`reçete "${r.id}": girdi yok`);
    if (!BEC.has(r.beceri)) hata(`reçete "${r.id}": beceri "${r.beceri}" tanımlı değil`);
    if (!(tamsayi(r.min_seviye) && r.min_seviye <= 100)) hata(`reçete "${r.id}": min_seviye 1–100 olmalı`);
    if (!(typeof r.sure_sn === 'number' && r.sure_sn > 0)) hata(`reçete "${r.id}": sure_sn pozitif olmalı`);
    if (!tamsayi(r.xp, 0)) hata(`reçete "${r.id}": xp negatif olmayan tamsayı olmalı`);
    if (!istasyonlar.has(r.istasyon)) hata(`reçete "${r.id}": istasyon "${r.istasyon}" hiçbir işletme türünde yok`);
    uretilen.add(c.esya);
    const ic = new Set();
    for (const g of r.girdiler || []) {
      if (!ESY.has(g.esya)) { hata(`reçete "${r.id}": girdi "${g.esya}" tanımlı eşya değil`); continue; }
      if (!tamsayi(g.adet)) hata(`reçete "${r.id}": "${g.esya}" adedi pozitif tamsayı olmalı`);
      if (g.esya === c.esya) hata(`reçete "${r.id}": çıktısını girdi olarak kullanıyor`);
      if (ic.has(g.esya)) hata(`reçete "${r.id}": "${g.esya}" iki kez girdi`);
      ic.add(g.esya); kullanilan.add(g.esya);
    }
    if (!kenar.has(c.esya)) kenar.set(c.esya, new Set());
    for (const g of ic) kenar.get(c.esya).add(g);
    if (ESY.get(c.esya).tur === 'hammadde') uyari(`reçete "${r.id}": hammadde üretiyor; hammadde dış kaynaktan gelmeli`);
  }
  // Döngü: A, B'den; B, A'dan yapılıyorsa ekonomi sonsuz döngüye ve para basmaya açıktır.
  const durum = new Map();
  const ziyaret = (e, yol) => {
    if (durum.get(e) === 2) return; if (durum.get(e) === 1) { hata(`reçete döngüsü: ${[...yol, e].join(' → ')}`); return; }
    durum.set(e, 1); for (const g of kenar.get(e) || []) ziyaret(g, [...yol, e]); durum.set(e, 2);
  };
  for (const e of kenar.keys()) ziyaret(e, []);
  for (const e of ESY.values()) {
    if (e.tur !== 'hammadde' && !uretilen.has(e.id)) uyari(`eşya "${e.id}" (${e.tur}) hiçbir reçeteyle üretilmiyor`);
    if (e.tur !== 'urun' && !kullanilan.has(e.id)) uyari(`eşya "${e.id}" (${e.tur}) hiçbir reçetede kullanılmıyor`);
  }
  // Ekonomi: başlangıç değerleriyle zararına reçete (çıktı < girdi) uyarı, marj tablosu isteğe bağlı.
  const marj = [];
  for (const r of REC.values()) {
    const c = r.cikti || {}; if (!ESY.has(c.esya)) continue;
    const maliyet = (r.girdiler || []).reduce((t, g) => t + (ESY.has(g.esya) ? ESY.get(g.esya).deger * g.adet : 0), 0);
    const deger = ESY.get(c.esya).deger * c.adet, oran = maliyet ? deger / maliyet : Infinity;
    marj.push({ recete: r.id, maliyet, deger, oran: +oran.toFixed(2), saatlik: Math.round((deger - maliyet) / r.sure_sn * 3600) });
    if (oran < 1) uyari(`reçete "${r.id}": başlangıç değerleriyle zararına (girdi ₺${maliyet}, çıktı ₺${deger})`);
  }
  console.log(`Paket ${paket}: ${BEC.size} beceri · ${MES.size} meslek (${[...MES.values()].filter(m => m.silahsiz_ilerleme).length} silahsız) · ${ESY.size} eşya · ${REC.size} reçete · ${ISL.size} işletme türü · ${istasyonlar.size} istasyon`);
  if (MARJ) console.table(marj.sort((a, b) => a.oran - b.oran));
}

for (const m of hatalar) console.log('HATA  ' + m);
for (const m of uyarilar) console.log('UYARI ' + m);
console.log(`İçerik denetimi: ${hatalar.length} hata, ${uyarilar.length} uyarı.`);
process.exitCode = hatalar.length ? 1 : 0;
