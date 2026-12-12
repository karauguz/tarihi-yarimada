// Büyük harita (harita.js) için toplu ulaşım ve yer adı verisini OSM'den oyun koordinatlarına çevirir.
// Kullanım:  node tools/harita/ulasim.js            → harita-veri.js
// Girdi (osm_raw/, .gitignore'da; sorgular osm_raw/q_*.txt):
//   ulasim.json  ← q_ulasim.txt   hat ilişkileri (route), istasyon ve iskele düğümleri
//   yerler.json  ← q_yerler.txt   place=town/quarter/suburb/neighbourhood düğümleri
//   duraklar.json ← q_duraklar.txt hat ilişkilerinin üye düğümleri (durak adları için)
//   ilceler.json ← q_ilceler.txt  ilçe (admin_level=6) sınır yolları, harita alanına kırpılmış
// İndirmek için Overpass'a POST: curl -d @osm_raw/q_ulasim.txt https://overpass-api.de/api/interpreter > osm_raw/ulasim.json
// Hangi hatların gösterileceği aşağıdaki HATLAR tablosunda elle seçilir: OSM'de inşaatı süren ve önerilen hatlar da var
// (Üsküdar–Cevizli tramvayı, M7 Yıldız–Kabataş, M12, M14, T7, HızRay). Bunlar açık olmadıkları için alınmaz.
// Doğrulama ve kaynaklar docs/harita.md'de. Harita verisi © OpenStreetMap katkıcıları (ODbL).
'use strict';
const fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..', '..');
const SEHIR = JSON.parse(fs.readFileSync(path.join(KOK, 'tools/sehir/istanbul.json'), 'utf8'));
const [LAT0, LON0] = SEHIR.koken, KX = SEHIR.kx, KY = SEHIR.ky;
const [S, W, N, E] = SEHIR.sinir;
const WX = (E - LON0) * KX, WY = (LAT0 - S) * KY;
const xy = (lat, lon) => [(lon - LON0) * KX, (LAT0 - lat) * KY];
const oku = f => JSON.parse(fs.readFileSync(path.join(KOK, 'osm_raw', f), 'utf8')).elements;

// ------------------------------------------------------------------ hat tablosu
// renk: Wikipedia "Module:Adjacent stations/Istanbul Metro" (Metro İstanbul'un hat renkleri) ve OSM colour etiketi.
// Metrobüs için resmî bir hat rengi bulunamadı; oyunda ayırt edilsin diye çelik mavisi verildi.
// sec(r): bu hatta sayılacak OSM route ilişkisi. not: bilgi kartında gösterilen kısa not.
const HATLAR = [
  { id: 'M1', tur: 'metro', ad: 'Yenikapı – Atatürk Havalimanı / Kirazlı', renk: '#EE2229', sec: r => /^M1[AB]$/.test(r.ref) },
  { id: 'M2', tur: 'metro', ad: 'Yenikapı – Hacıosman', renk: '#059A4D', sec: r => r.ref === 'M2' && r.route === 'subway', not: 'Sanayi – Seyrantepe aktarma kolu da bu hattın parçası.' },
  { id: 'M4', tur: 'metro', ad: 'Kadıköy – Sabiha Gökçen Havalimanı', renk: '#E81E77', sec: r => r.ref === 'M4' },
  { id: 'M5', tur: 'metro', ad: 'Üsküdar – Sultanbeyli', renk: '#683166', sec: r => r.ref === 'M5' },
  { id: 'M6', tur: 'metro', ad: 'Levent – Boğaziçi Ü./Hisarüstü', renk: '#C9AA79', sec: r => r.ref === 'M6' },
  { id: 'M7', tur: 'metro', ad: 'Yıldız – Mahmutbey', renk: '#F490B3', sec: r => r.ref === 'M7' && r.route === 'subway', not: 'Yıldız – Kabataş uzatması inşaatta (2027–2028 bekleniyor).' },
  { id: 'M11', tur: 'metro', ad: 'Gayrettepe – Halkalı (İstanbul Havalimanı)', renk: '#A1609B', sec: r => r.ref === 'M11' },
  { id: 'B1', kisa: 'MARMARAY', tur: 'banliyo', ad: 'Marmaray: Halkalı – Gebze', renk: '#5A5F5C', sec: r => r.network === 'Marmaray', not: 'Boğaz\'ın altından geçen banliyö hattı.' },
  { id: 'T1', tur: 'tramvay', ad: 'Kabataş – Bağcılar', renk: '#004B86', sec: r => r.ref === 'T1' },
  { id: 'T2', tur: 'tramvay', ad: 'Taksim – Tünel (nostaljik)', renk: '#90ABA0', sec: r => r.ref === 'T2' },
  { id: 'T3', tur: 'tramvay', ad: 'Kadıköy – Moda (nostaljik)', renk: '#99562F', sec: r => r.ref === 'T3' },
  { id: 'T4', tur: 'tramvay', ad: 'Topkapı – Mescid-i Selam', renk: '#FF7E42', sec: r => r.ref === 'T4' },
  { id: 'T5', tur: 'tramvay', ad: 'Eminönü – Alibeyköy Cep Otogarı', renk: '#7B72B2', sec: r => r.ref === 'T5' },
  { id: 'T6', tur: 'tramvay', ad: 'Sirkeci – Kazlıçeşme', renk: '#E77C7C', sec: r => r.ref === 'T6', not: 'Eski banliyö hattı üstünde, 2024\'te açıldı.' },
  { id: 'F1', tur: 'funikuler', ad: 'Taksim – Kabataş', renk: '#7A745A', sec: r => r.ref === 'F1' },
  { id: 'F2', tur: 'funikuler', ad: 'Karaköy – Beyoğlu (Tünel)', renk: '#7A745A', sec: r => r.ref === 'F2', not: '1875\'ten beri çalışan yer altı füniküleri.' },
  { id: 'F3', tur: 'funikuler', ad: 'Seyrantepe – Vadistanbul', renk: '#7A745A', sec: r => r.ref === 'F3' },
  { id: 'F4', tur: 'funikuler', ad: 'Boğaziçi Ü./Hisarüstü – Aşiyan', renk: '#7A745A', sec: r => r.ref === 'F4' },
  { id: 'TF1', tur: 'teleferik', ad: 'Maçka – Taşkışla', renk: '#68BCB0', sec: r => r.ref === 'TF1' },
  { id: 'TF2', tur: 'teleferik', ad: 'Eyüp – Piyer Loti', renk: '#68BCB0', sec: r => r.ref === 'TF2' },
  { id: '34', kisa: 'METROBÜS', tur: 'metrobus', ad: 'Metrobüs: Beylikdüzü – Söğütlüçeşme', renk: '#4A6FA5', sec: r => r.network === 'Metrobus' && /^34/.test(r.ref || '') , not: '34, 34AS, 34BZ, 34G ve 34Z seferleri aynı yolu kullanır.' },
];
// ilçe etiketleri: OSM place=town düğümleri + haritaya giren ama düğümü dışarıda kalan ilçeler (elle, merkezleri harita içinde)
// OSM durak adı → istasyonun resmî/bilinen adı
const AD_DUZELT = { 'Kadıköy - İDO- Metro': 'Kadıköy', 'Şişli': 'Şişli-Mecidiyeköy', 'Rumeli Hisarüstü': 'Boğaziçi Ü./Hisarüstü', 'Boğaziçi Üniversitesi/Hisarüstü': 'Boğaziçi Ü./Hisarüstü' };
const ILCE_EK = [['Sarıyer', 41.1045, 29.0395], ['Zeytinburnu', 40.9905, 28.9245]];

// ------------------------------------------------------------------ yardımcılar
const yuvarla = v => Math.round(v);
function dp(p, eps) { // Douglas-Peucker
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const PAY = 400; // harita kenarından taşan bu kadar metre çizilir (çizgi kenarda kesik durmasın)
const icerde = (q, pay = 0) => q[0] >= -pay && q[1] >= -pay && q[0] <= WX + pay && q[1] <= WY + pay;
function kirp(p) { // harita dışına çıkan parçaları böler
  const out = []; let cur = [];
  for (const q of p) { if (icerde(q, PAY)) cur.push(q); else { if (cur.length > 1) out.push(cur); cur = []; } }
  if (cur.length > 1) out.push(cur); return out;
}
function zincirle(yollar) { // uçları değen yolları birleştir
  const kalan = yollar.map(p => p.slice()); const out = [];
  const es = (a, b) => Math.abs(a[0] - b[0]) < 0.5 && Math.abs(a[1] - b[1]) < 0.5;
  while (kalan.length) {
    let c = kalan.pop(), degisti = true;
    while (degisti) {
      degisti = false;
      for (let i = 0; i < kalan.length; i++) {
        const o = kalan[i];
        if (es(c[c.length - 1], o[0])) c = c.concat(o.slice(1));
        else if (es(c[c.length - 1], o[o.length - 1])) c = c.concat(o.slice(0, -1).reverse());
        else if (es(c[0], o[o.length - 1])) c = o.concat(c.slice(1));
        else if (es(c[0], o[0])) c = o.slice(1).reverse().concat(c);
        else continue;
        kalan.splice(i, 1); degisti = true; break;
      }
    }
    out.push(c);
  }
  return out;
}
const duz = izler => izler.map(p => p.flatMap(q => [yuvarla(q[0]), yuvarla(q[1])]));
const trk = s => s.toLocaleLowerCase('tr').replace(/[çğıöşüâî]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' })[c]).replace(/[^a-z0-9]/g, '');

// ------------------------------------------------------------------ ulaşım
const U = oku('ulasim.json');
const rel = U.filter(e => e.type === 'relation' && e.tags.type === 'route');
const noktalar = U.filter(e => e.type !== 'relation').map(e => {
  const c = e.center || e; return { t: e.tags, ad: e.tags.name || '', p: xy(c.lat, c.lon) };
});
const istasyonlar = noktalar.filter(n => n.ad && n.t.amenity !== 'ferry_terminal' && n.t.railway !== 'proposed' && n.t.public_transport !== 'stop_position');
const UYE = new Map(oku('duraklar.json').map(e => [e.id, e.tags || {}]));
function istasyonAdi(p, tur) { // durak konumuna en yakın adlı istasyon düğümü
  let en = null, ed = tur === 'teleferik' || tur === 'funikuler' ? 260 : 380;
  for (const s of istasyonlar) { const d = Math.hypot(s.p[0] - p[0], s.p[1] - p[1]); if (d < ed) { ed = d; en = s; } }
  return en;
}
const temizAd = s => s.replace(/\s*\((M\d+[AB]?|Metro|Metrobüs|Marmaray|Tramvay|Füniküler)\)\s*/gi, ' ').replace(/\s+(Metro|Metrobüs|Tramvay|Füniküler|Teleferik)?\s*(İstasyonu|Durağı|İstasyon)$/i, '').replace(/\s+/g, ' ').trim();

const hatlar = [], DURAK = new Map(); // anahtar: ad + ızgara hücresi
function durakEkle(ad, p, tur, hatId) {
  const k = trk(ad); let d = null;
  for (const v of DURAK.values()) if (trk(v.ad) === k && Math.hypot(v.x - p[0], v.y - p[1]) < 650) { d = v; break; }
  if (!d) { d = { id: 'd' + DURAK.size, ad, x: p[0], y: p[1], n: 0, turler: new Set(), hatlar: new Set() }; DURAK.set(d.id, d); }
  d.x = (d.x * d.n + p[0]) / (d.n + 1); d.y = (d.y * d.n + p[1]) / (d.n + 1); d.n++; d.turler.add(tur); d.hatlar.add(hatId); return d;
}
for (const H of HATLAR) {
  const rs = rel.filter(r => H.sec(r.tags));
  if (!rs.length) throw new Error('OSM\'de hat bulunamadı: ' + H.id);
  const gorulen = new Set(), yollar = [];
  for (const r of rs) for (const m of r.members) {
    if (m.type !== 'way' || !m.geometry || /platform/.test(m.role || '') || gorulen.has(m.ref)) continue;
    gorulen.add(m.ref); yollar.push(m.geometry.filter(Boolean).map(g => xy(g.lat, g.lon)));
  }
  const izler = [];
  for (const z of zincirle(yollar)) for (const k of kirp(z)) { const s = dp(k, 2.5); if (s.length > 1) izler.push(s); }
  if (!izler.length) continue;
  // durak sırası her yön için ayrı çıkarılır; en uzun yön ana dizi olur, onda olmayan duraklar (aktarma kolu) ayrı dizi.
  // durak adı: üye düğümün kendi adı (stop_position), yoksa yakındaki istasyon düğümünün adı.
  const yonler = [];
  for (const r of rs) {
    const ds = [];
    for (const m of r.members) {
      if (m.type !== 'node' || m.lat === undefined) continue;
      if (!/stop|platform|terminal/.test(m.role || '') && !(m.role === '' && H.tur !== 'metrobus')) continue;
      const p = xy(m.lat, m.lon); if (!icerde(p)) continue;
      const t = UYE.get(m.ref) || {}; let ad = t.name, st = null;
      if (!ad || /platform/.test(m.role || '')) { st = istasyonAdi(p, H.tur); if (st) ad = st.name || st.ad; }
      if (!ad) continue; ad = temizAd(ad); ad = AD_DUZELT[ad] || ad;
      if (!ds.some(d => trk(d.ad) === trk(ad))) ds.push({ ad, p });
    }
    yonler.push(ds);
  }
  yonler.sort((a, b) => b.length - a.length);
  const diziler = [], alinan = new Set();
  for (const ds of yonler) {
    const yeni = ds.filter(d => !alinan.has(trk(d.ad))); if (!yeni.length || (diziler.length && yeni.length < 1)) continue;
    const ids = [];
    for (const d of (diziler.length ? yeni : ds)) { alinan.add(trk(d.ad)); const v = durakEkle(d.ad, d.p, H.tur, H.id); if (ids[ids.length - 1] !== v.id) ids.push(v.id); }
    diziler.push(ids);
  }
  const durakIds = diziler;
  const uc = [rs[0].tags.from, rs[0].tags.to].filter(Boolean);
  hatlar.push({ id: H.id, kisa: H.kisa || H.id, tur: H.tur, ad: H.ad, renk: H.renk, not: H.not || '', uc, izler: duz(izler), duraklar: durakIds,
    osm: rs.map(r => r.id) });
}

// ------------------------------------------------------------------ vapur ve iskeleler
const iskNoktalari = noktalar.filter(n => n.t.amenity === 'ferry_terminal' && icerde(n.p, 50));
const isletmeOf = t => { const s = (t.name || '') + ' ' + (t.operator || '') + ' ' + (t.network || '');
  return /İDO|IDO|BUDO|Deniz Otob/i.test(s) ? 'deniz' : /Turyol/i.test(s) ? 'Turyol' : /Dentur/i.test(s) ? 'Dentur' : 'Şehir Hatları'; };
const iskeleAd = s => s.replace(/İDO|BUDO|Turyol|Dentur|Şehir hatları|Şehir Hatları/gi, '').replace(/\(.*?\)/g, '')
  .replace(/(Deniz Otobüsü|Araba Vapuru|Feribot|Vapur|Motor|Boğaz)?\s*(İskelesi|iskelesi)/gi, '').replace(/\s+-\s+.*$/, '').replace(/\s+/g, ' ').trim().replace(/^Karaköy Eminönü$/, 'Karaköy');
const iskeleler = [];
for (const n of iskNoktalari) {
  let ad = iskeleAd(n.ad); if (/^(ve|-)?$/i.test(ad)) ad = '';
  const isl = isletmeOf(n.t);
  let k = iskeleler.find(i => Math.hypot(i.x - n.p[0], i.y - n.p[1]) < (ad && trk(i.ad) === trk(ad) ? 600 : 220));
  if (!k) { k = { ad, x: n.p[0], y: n.p[1], n: 0, isletme: new Set(), hatlar: new Set() }; iskeleler.push(k); }
  if (!k.ad && ad) k.ad = ad;
  k.x = (k.x * k.n + n.p[0]) / (k.n + 1); k.y = (k.y * k.n + n.p[1]) / (k.n + 1); k.n++; k.isletme.add(isl);
}
const vapurlar = [];
for (const r of rel.filter(r => r.tags.route === 'ferry')) {
  const isl = isletmeOf(r.tags), yollar = r.members.filter(m => m.type === 'way' && m.geometry).map(m => m.geometry.filter(Boolean).map(g => xy(g.lat, g.lon)));
  const izler = []; for (const z of zincirle(yollar)) for (const k of kirp(z)) { const s = dp(k, 6); if (s.length > 1) izler.push(s); }
  if (!izler.length) continue;
  const ad = (r.tags.name || '').replace(/^Ferry \d+\s*/, '').replace(/→/g, '–') || (isl === 'deniz' ? 'Deniz otobüsü' : 'Vapur hattı');
  vapurlar.push({ ad, isletme: isl === 'deniz' ? 'İDO (deniz otobüsü)' : isl, deniz: isl === 'deniz', izler: duz(izler), osm: r.id });
  for (const iz of izler) for (const uc of [iz[0], iz[iz.length - 1]]) { // hattın uçlarına yakın iskeleler bu hattı alır
    let en = null, ed = 450; for (const i of iskeleler) { const d = Math.hypot(i.x - uc[0], i.y - uc[1]); if (d < ed) { ed = d; en = i; } } if (en) en.hatlar.add(ad);
  }
}
// aynı adlı ya da adsız yakın iskele kümelerini birleştir (OSM'de işletme başına ayrı iskele düğümü var)
for (let i = iskeleler.length - 1; i >= 0; i--) {
  const a = iskeleler[i];
  const b = iskeleler.find((o, j) => j !== i && Math.hypot(o.x - a.x, o.y - a.y) < (!a.ad ? 650 : trk(o.ad) === trk(a.ad) ? 750 : 0) && o.ad);
  if (!b) continue; for (const v of a.isletme) b.isletme.add(v); for (const v of a.hatlar) b.hatlar.add(v); iskeleler.splice(i, 1);
}
// adsız iskeleye en yakın semt adı
const Y = oku('yerler.json');
const yerler = Y.filter(e => e.type === 'node' && e.tags.name).map(e => ({ ad: e.tags.name, tur: e.tags.place, p: xy(e.lat, e.lon) })).filter(y => icerde(y.p));
for (const k of iskeleler) if (!k.ad) { let en = null, ed = 1e9; for (const y of yerler) { const d = Math.hypot(y.p[0] - k.x, y.p[1] - k.y); if (d < ed) { ed = d; en = y; } } k.ad = en ? en.ad : 'İskele'; }

// ------------------------------------------------------------------ ilçe, semt, mahalle
const ilceler = yerler.filter(y => y.tur === 'town').map(y => ({ ad: y.ad, x: yuvarla(y.p[0]), y: yuvarla(y.p[1]) }));
for (const [ad, la, lo] of ILCE_EK) { const p = xy(la, lo); ilceler.push({ ad, x: yuvarla(p[0]), y: yuvarla(p[1]), ek: 1 }); }
const semtler = [], gorAd = new Set(ilceler.map(i => trk(i.ad)));
for (const [tur, d] of [['quarter', 1], ['neighbourhood', 2], ['suburb', 2]]) for (const y of yerler.filter(y => y.tur === tur)) {
  const k = trk(y.ad); if (gorAd.has(k)) continue; gorAd.add(k); semtler.push({ ad: y.ad, x: yuvarla(y.p[0]), y: yuvarla(y.p[1]), d });
}
const sinirYol = oku('ilceler.json').filter(e => e.type === 'way' && e.geometry && !/coastline/.test(e.tags.natural || ''))
  .filter(e => !(e.tags.maritime === 'yes'));
const sinirlar = []; for (const z of zincirle(sinirYol.map(e => e.geometry.map(g => xy(g.lat, g.lon))))) for (const k of kirp(z)) { const s = dp(k, 8); if (s.length > 1) sinirlar.push(s); }

// ------------------------------------------------------------------ yaz
const durakList = [...DURAK.values()].map(d => ({ id: d.id, ad: d.ad, x: yuvarla(d.x), y: yuvarla(d.y), turler: [...d.turler], hatlar: [...d.hatlar] }));
const veri = {
  surum: 1, uretim: new Date().toISOString().slice(0, 10), kaynak: '© OpenStreetMap katkıcıları (ODbL)',
  hatlar, duraklar: durakList,
  iskeleler: iskeleler.map(k => ({ ad: k.ad, x: yuvarla(k.x), y: yuvarla(k.y), deniz: k.isletme.has('deniz'), isletme: [...k.isletme].map(s => s === 'deniz' ? 'Deniz otobüsü' : s), hatlar: [...k.hatlar] })),
  vapurlar, ilceler, semtler, sinirlar: duz(sinirlar),
};
const cikti = path.join(KOK, 'harita-veri.js');
fs.writeFileSync(cikti, '/* Büyük harita verisi: toplu ulaşım, iskeleler, ilçe ve semt adları. © OpenStreetMap katkıcıları, ODbL. tools/harita/ulasim.js ile üretildi. */\n'
  + 'window.HARITA_VERI=' + JSON.stringify(veri) + ';\n');
console.log('hat', hatlar.length, 'durak', durakList.length, 'iskele', veri.iskeleler.length, 'vapur', vapurlar.length, 'ilçe', ilceler.length, 'semt', semtler.length,
  'sınır', sinirlar.length, 'bayt', fs.statSync(cikti).size);
for (const h of hatlar) console.log(h.id.padEnd(4), h.duraklar.map(z => z.map(i => DURAK.get(i).ad).join(' · ')).join('  ||  '));
