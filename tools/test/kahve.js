// Kahvehane kural testi: kahve-kural.js'i Node'da yükler, kuralların temel durumlarını dener ve her oyunu
// baştan sona botlarla (masa katmanından, zaman aşımıyla) oynatır. Bir bot hamlesi reddedilirse ya da oyun
// bitmezse çıkış kodu 1 olur. Çalıştırmak: node tools/test/kahve.js [tekrar]
const path = require('path');
const K = require(path.resolve(__dirname, '..', '..', 'kahve-kural.js'));
let hata = 0;
const dogru = (kosul, mesaj) => { if (!kosul) { hata++; console.error('HATA: ' + mesaj); } };

// ---------------------------------------------------------------- tavla
{
  const TV = K.TV, st = TV.yeni(12345);
  dogru(st.b[0][24] === 2 && st.b[0][13] === 5 && st.b[0][8] === 3 && st.b[0][6] === 5, 'tavla açılış dizilişi');
  dogru(TV.hamle(st, 1 - st.sira, { t: 'zar' }).ok === false, 'sırası olmayan zar atamaz');
  // kırık pul varken başka pul oynanmaz
  const a = Array(26).fill(0), o = Array(26).fill(0); a[25] = 1; a[13] = 2; o[1] = 2; // rakibin 1'i benim 24'üm
  dogru(TV.tek(a, o, 13, 3) === null, 'kırık varken başka pul oynanmaz');
  dogru(TV.tek(a, o, 25, 1) === null, 'kapalı kapıya girilmez (rakip 2 pul)');
  dogru(TV.tek(a, o, 25, 3) === 22, 'kırık pul girer');
  // toplama: hepsi evde değilse toplanmaz; büyük zarla en gerideki toplanır
  const b = Array(26).fill(0); b[3] = 2; b[1] = 13;
  dogru(TV.tek(b, Array(26).fill(0), 3, 6) === 0, 'büyük zarla en gerideki pul toplanır');
  dogru(TV.tek(b, Array(26).fill(0), 1, 6) === null, 'geride pul varken öndeki büyük zarla toplanmaz');
  // tek zar oynanabiliyorsa büyüğü oynanmalı
  const s2 = TV.yeni(1); s2.b = [Array(26).fill(0), Array(26).fill(0)]; s2.b[0][13] = 1; s2.b[0][0] = 14;
  s2.b[1][25 - 2] = 2; // benim 2'm kapalı: 13'ten 6+5 de 5+6 da 2'ye çıkar, ikisi birden oynanmaz
  s2.sira = 0; s2.faz = 'oyna'; s2.kalan = [5, 6];
  const y = TV.yasal(s2, 0);
  dogru(y.length === 1 && y[0].d === 6, 'iki zardan yalnız biri oynanabiliyorsa büyüğü: ' + JSON.stringify(y));
}

// ---------------------------------------------------------------- batak
{
  const BT = K.BT, st = BT.yeni(777);
  dogru(st.eller.every(e => e.length === 13) && new Set([].concat(...st.eller)).size === 52, 'batak dağıtımı 4×13');
  // yükseltme zorunluluğu
  st.faz = 'oyun'; st.koz = 'K'; st.kozKirik = false; st.sira = 1;
  st.eller[1] = ['M5', 'M12', 'K3']; st.yer = [{ k: 0, c: 'M10' }];
  dogru(JSON.stringify(BT.gecerli(st, 1)) === '["M12"]', 'yerdeki maçayı geçmek zorunlu');
  st.eller[1] = ['S5', 'K3', 'K9']; st.yer = [{ k: 0, c: 'M10' }, { k: 3, c: 'K5' }];
  dogru(JSON.stringify(BT.gecerli(st, 1)) === '["K9"]', 'renk yoksa kozun üstüne çıkılır');
  st.yer = []; st.eller[1] = ['K3', 'M2'];
  dogru(JSON.stringify(BT.gecerli(st, 1)) === '["M2"]', 'koz kırılmadan kozla açılmaz');
  dogru(BT.kazanan([{ k: 0, c: 'M14' }, { k: 1, c: 'K2' }, { k: 2, c: 'M13' }, { k: 3, c: 'S14' }], 'K') === 1, 'koz eli alır');
  // herkes pas geçerse sonuncu mecbur
  const s2 = BT.yeni(5); const ilk = s2.sira;
  for (let i = 0; i < 3; i++) dogru(BT.hamle(s2, s2.sira, { t: 'ihale', v: 0 }).ok, 'pas');
  dogru(BT.hamle(s2, s2.sira, { t: 'ihale', v: 0 }).ok === false, 'son kalan pas geçemez');
  dogru(BT.hamle(s2, s2.sira, { t: 'ihale', v: 5 }).ok && s2.faz === 'koz' && s2.sira === (ilk + 3) % 4, 'son kalan 5 ile alır');
}

// ---------------------------------------------------------------- okey
{
  const OK = K.OK, st = OK.yeni(99);
  const say = st.eller.map(e => e.length).sort().join();
  dogru(say === '21,21,21,22' && st.deste.length === 20, 'okey dağıtımı 22+21×3, deste 20: ' + say + ' / ' + st.deste.length);
  const ok = { r: 0, s: 5 }; // sarı 5 okey
  const T = (r, s, e = 0) => r * 26 + (s - 1) * 2 + e;
  const jok = T(0, 5);
  dogru(OK.grup([T(1, 3), T(1, 4), T(1, 5)], ok).deger === 12, 'mavi 3-4-5 seri = 12');
  dogru(OK.grup([T(1, 3), jok, T(1, 5)], ok).deger === 12, 'okey boşluğu doldurur');
  dogru(OK.grup([T(1, 12), T(1, 13), jok], ok).bas === 11, 'üstte yer yoksa okey alta geçer');
  dogru(OK.grup([T(1, 7), T(2, 7), T(3, 7)], ok).deger === 21, 'per 7×3');
  dogru(OK.grup([T(1, 7), T(1, 7, 1), T(3, 7)], ok) === null, 'aynı renkten iki taş per olmaz');
  dogru(OK.grup([104, T(0, 6), T(0, 7)], ok).deger === 18, 'sahte okey okeyin yerini tutar (sarı 5-6-7)');
  dogru(OK.isle({ tip: 'seri', dizi: [T(1, 3), T(1, 4), T(1, 5)] }, T(1, 6), ok) != null, 'seriye işlenir');
  dogru(OK.isle({ tip: 'seri', dizi: [T(1, 3), T(1, 4), T(1, 5)] }, T(2, 6), ok) == null, 'başka renk seriye işlenmez');
  // 101 altı açılmaz
  st.faz = 'at'; const k = st.sira;
  st.eller[k] = [T(1, 3), T(1, 4), T(1, 5), T(2, 9)];
  dogru(OK.hamle(st, k, { t: 'ac', gruplar: [[T(1, 3), T(1, 4), T(1, 5)]] }).ok === false, '101 altında açılmaz');
  // dizilim en değerli ayrık kümeyi bulur
  const el = [T(3, 10), T(3, 11), T(3, 12), T(3, 13), T(0, 13), T(1, 13), T(2, 9), T(2, 10), T(2, 11), T(1, 1)];
  const D = OK.dizilim(el, { r: 0, s: 1 });
  dogru(D.deger === 46 + 39 - 13 + 30 || D.deger >= 69, 'dizilim değeri: ' + D.deger);
}

// ---------------------------------------------------------------- botlarla tam oyun (masa katmanı)
const tekrar = +process.argv[2] || 6;
for (const oyun of ['tavla', 'batak', 'okey']) {
  let hamleT = 0, enUzun = 0, ret = 0;
  for (let i = 0; i < tekrar; i++) {
    const m = K.masaYeni('test-' + oyun, oyun);
    let now = 1e6;
    const r1 = K.masaOtur(m, { id: 'u1', ad: 'Deneme' }, 0, now, 1000 + i * 77);
    dogru(r1.ok, oyun + ' oturma');
    dogru(!m.st, oyun + ' tek kişiyle başlamaz');
    dogru(K.masaCirak(m, 'u1', now, 4242 + i * 31).ok && m.st, oyun + ' çırakla başlar');
    let adim = 0;
    const t0 = Date.now();
    while (m.st && !m.st.bitti && adim < 20000) {
      now = m.bitis + 1;
      const kim = K.OYUN[oyun].kim(m.st);
      // insan koltuğunda da botun önerisi masaHamle'den geçsin (istemci yolu)
      if (kim === 0) {
        const h = K.OYUN[oyun].bot(m.st, 0);
        const r = K.masaHamle(m, 'u1', h, now);
        if (!r.ok) { ret++; if (ret < 4) console.error(oyun, 'insan yolu reddetti:', JSON.stringify(h), r.hata); K.masaZaman(m, now); }
      } else {
        const r = K.masaZaman(m, now);
        if (!r.ok) { ret++; if (ret < 4) console.error(oyun, 'bot hamlesi reddedildi'); }
      }
      adim++;
    }
    const ms = Date.now() - t0; enUzun = Math.max(enUzun, ms);
    dogru(m.st && m.st.bitti, `${oyun} #${i} ${adim} adımda bitmedi`);
    hamleT += adim;
    if (m.st && m.st.bitti && i === 0) console.log(oyun, 'sonuç', JSON.stringify(m.st.sonuc), 'el', m.st.el);
    // görünüm gizliliği
    if (m.st && oyun !== 'tavla') {
      const g = K.masaGorunum(m);
      const j = JSON.stringify(g);
      dogru(g.oyunu.elim === null && !j.includes('"_o"') && !j.includes('"deste":[') && !j.includes('"r":' + m.st.r), oyun + ' seyirci gizli bilgiyi görmez');
    }
  }
  dogru(ret === 0, oyun + ' reddedilen bot hamlesi: ' + ret);
  console.log(`${oyun}: ${tekrar} oyun, ortalama ${Math.round(hamleT / tekrar)} hamle, en uzun ${enUzun} ms`);
}

// sunucu fonksiyonunun kopyası kökteki dosyayla aynı olmalı (node tools/kahve/kural_esitle.js)
{ const fs = require('fs'), kok = path.resolve(__dirname, '..', '..');
  const kopya = path.join(kok, 'supabase', 'functions', '_shared', 'kahve-kural.js');
  dogru(fs.existsSync(kopya) && fs.readFileSync(kopya, 'utf8') === fs.readFileSync(path.join(kok, 'kahve-kural.js'), 'utf8'),
    'supabase/functions/_shared/kahve-kural.js eski: node tools/kahve/kural_esitle.js çalıştır'); }

console.log(hata ? `${hata} hata.` : 'Kahvehane kuralları tamam.');
process.exit(hata ? 1 : 0);
