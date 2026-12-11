// Ses hesap testi: ses/hesap.js'i Node'da yükler, bus ağacını ve ayar/kazanç kurallarını dener.
// Tarayıcı gerektirmez; ses grafiğinin gerçekten kurulduğunu duman testi (tests/duman.spec.js) gösterir.
// Çalıştırmak: node tools/test/ses.js
const path = require('path');
const H = require(path.resolve(__dirname, '..', '..', 'ses', 'hesap.js'));
let hata = 0, sayi = 0;
const dogru = (kosul, mesaj) => { sayi++; if (!kosul) { hata++; console.error('HATA: ' + mesaj); } };
const yakin = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// ---------------------------------------------------------------- bus ağacı
{
  const adlar = H.BUSLAR.map(b => b.ad);
  dogru(new Set(adlar).size === adlar.length, 'bus adları tekil');
  const kokler = H.BUSLAR.filter(b => b.ust === null);
  dogru(kokler.length === 1 && kokler[0].ad === 'ana', 'tek kök var ve adı "ana"');
  for (const b of H.BUSLAR) if (b.ust !== null) dogru(adlar.includes(b.ust), b.ad + ' bus\'ının üstü (' + b.ust + ') var');
  // döngü yok: her bus en çok bus sayısı kadar adımda köke ulaşır
  for (const b of H.BUSLAR) {
    let x = b, adim = 0;
    while (x.ust !== null && adim <= adlar.length) { x = H.BUSLAR.find(y => y.ad === x.ust); adim++; }
    dogru(x.ad === 'ana', b.ad + ' köke ulaşır (döngü yok)');
  }
  for (const ad of ['efekt', 'arac', 'dunya', 'ortam', 'radyo', 'muzik', 'konusma', 'arayuz'])
    dogru(adlar.includes(ad), 'tasarımdaki "' + ad + '" bus\'ı tanımlı');
  dogru(H.BUSLAR.every(b => typeof b.etiket === 'string' && b.etiket.length > 0), 'her bus\'ın menü etiketi var');
}

// ---------------------------------------------------------------- kaydırıcı → kazanç
{
  dogru(H.seviyeKazanc(0) === 0, '0 sessiz');
  dogru(H.seviyeKazanc(1) === 1, '1 tam ses (kazanç 1, yükseltme yok)');
  dogru(H.seviyeKazanc(-3) === 0 && H.seviyeKazanc(NaN) === 0 && H.seviyeKazanc('x') === 0, 'geçersiz ya da eksi değer sessiz');
  dogru(H.seviyeKazanc(7) === 1, '1\'in üstü 1\'e sıkışır');
  let onceki = -1, artan = true;
  for (let v = 0; v <= 1.0001; v += 0.01) { const k = H.seviyeKazanc(v); if (k < onceki) artan = false; onceki = k; }
  dogru(artan, 'kazanç kaydırıcıyla birlikte artar');
  dogru(H.seviyeKazanc(0.5) < 0.5, 'orta kaydırıcı yarıdan kısık (kulağa göre eğri)');
}

// ---------------------------------------------------------------- ayar temizleme
{
  const v = H.VARSAYILAN_AYAR();
  dogru(H.BUS_ADLARI.every(ad => v.seviye[ad] === 1), 'varsayılanda her bus tam ses: bugünkü seviyeler değişmez');
  dogru(v.sessiz === false && v.arkaPlanSustur === true && v.kovalamacaMuzigi === true && v.motorModeli === true, 'varsayılan seçenekler');
  dogru(H.ayarTemizle({ motorModeli: false }).motorModeli === false && H.ayarTemizle({ motorModeli: 0 }).motorModeli === true, 'motorModeli yalnız true/false');
  dogru(JSON.stringify(H.ayarTemizle(null)) === JSON.stringify(v), 'boş ayar varsayılana döner');
  dogru(JSON.stringify(H.ayarTemizle('bozuk')) === JSON.stringify(v), 'bozuk ayar varsayılana döner');
  const t = H.ayarTemizle({ seviye: { ana: 0.3, muzik: 4, radyo: -1, efekt: 'yüksek', yok: 0.5 }, sessiz: true, arkaPlanSustur: 'evet', fazla: 1 });
  dogru(yakin(t.seviye.ana, 0.3), 'geçerli seviye korunur');
  dogru(t.seviye.muzik === 1 && t.seviye.radyo === 0, 'seviyeler 0..1\'e sıkışır');
  dogru(t.seviye.efekt === 1, 'sayı olmayan seviye varsayılana döner');
  dogru(!('yok' in t.seviye) && !('fazla' in t), 'bilinmeyen alanlar atılır');
  dogru(t.sessiz === true && t.arkaPlanSustur === true, 'mantıksal alanlar yalnız true/false kabul eder');
  // ayar nesnesi paylaşılmaz: varsayılanı değiştirmek sonrakini etkilemez
  const a1 = H.VARSAYILAN_AYAR(); a1.seviye.ana = 0;
  dogru(H.VARSAYILAN_AYAR().seviye.ana === 1, 'varsayılan ayar her çağrıda yeni nesne');
}

// ---------------------------------------------------------------- etkin kazanç (grafiğe girmeyen kaynaklar için çarpan)
{
  const a = H.VARSAYILAN_AYAR();
  dogru(H.etkinKazanc(a, 'muzik') === 1, 'varsayılanda müzik çarpanı 1 (kovalamaca şarkısı bugünkü seviyede)');
  a.seviye.ana = 0.5; a.seviye.muzik = 0.5;
  dogru(yakin(H.etkinKazanc(a, 'muzik'), 0.25 * 0.25), 'ana ve bus kazancı çarpılır');
  dogru(yakin(H.etkinKazanc(a, 'efekt'), 0.25), 'yalnız ana kısılınca diğer bus\'lar da kısılır');
  a.sessiz = true;
  dogru(H.etkinKazanc(a, 'muzik') === 0, 'sessizde her şey 0');
  dogru(H.etkinKazanc(null, 'muzik') === 0, 'ayar yoksa 0');
}

// ---------------------------------------------------------------- noise() zarfı ve başlangıcı
{
  const z = H.gurultuZarfi(32);
  dogru(z.length === 32 && z[0] === 1 && z[31] === 0, 'zarf 1\'den 0\'a iner');
  let azalan = true; for (let i = 1; i < z.length; i++) if (z[i] > z[i - 1]) azalan = false;
  dogru(azalan, 'zarf hiç yükselmez');
  dogru(yakin(z[16], Math.pow(1 - 16 / 31, 2), 1e-6), 'zarf eski noise() sönümüyle aynı: (1 - t)^2');
  dogru(H.gurultuZarfi(1).length === 2, 'zarf en az iki nokta');
  dogru(H.gurultuBaslangic(2, 0.5, 0) === 0 && H.gurultuBaslangic(2, 0.5, 1) === 1.5, 'başlangıç tampon içinde kalır');
  dogru(H.gurultuBaslangic(2, 3, 0.7) === 0, 'tampondan uzun ses baştan başlar');
  dogru(H.gurultuBaslangic(2, 0.5, 9) === 1.5, 'rastgele sayı sınır dışıysa sıkışır');
}

// ---------------------------------------------------------------- konumsal ses (S3)
{
  dogru(H.dopplerOrani(0) === 1, 'duran kaynakta Doppler yok');
  dogru(H.dopplerOrani(-20) > 1 && H.dopplerOrani(20) < 1, 'yaklaşan tiz, uzaklaşan pes');
  dogru(yakin(H.dopplerOrani(-10), 343 / 333, 1e-9), 'Doppler formülü c / (c + v)');
  dogru(H.dopplerOrani(-500) <= 1.15 && H.dopplerOrani(500) >= 0.85, 'Doppler ±%15 ile sınırlı');
  dogru(H.dopplerOrani(NaN) === 1 && H.dopplerOrani(Infinity) === 1, 'geçersiz hızda oran 1');
  dogru(yakin(H.cent(2), 1200) && H.cent(1) === 0, 'oran → cent');
  let azalan = true, onceki = Infinity;
  for (let d = 0; d <= 2000; d += 10) { const k = H.havaKesimi(d); if (k > onceki) azalan = false; onceki = k; }
  dogru(azalan, 'uzaklaştıkça hava süzgeci kapanır');
  dogru(H.havaKesimi(0) >= 19000 && H.havaKesimi(1000) < 3000 && H.havaKesimi(1e9) >= 1200, 'yakında açık, uzakta boğuk, hiç sıfırlanmaz');
  const ad = [{ d: 50 }, { d: 5 }, { d: 500 }, { d: 5 }, { d: NaN }];
  const sec = H.enOnemliler(ad, 2, a => -a.d);
  dogru(sec.length === 2 && sec[0] === ad[1] && sec[1] === ad[3], 'en yakın iki kaynak seçilir, eşitlikte sıra korunur');
  dogru(H.enOnemliler(ad, 0, a => -a.d).length === 0 && H.enOnemliler(ad, 99, a => -a.d).length === 4, 'n sınırı; puanı geçersiz aday atılır');
  const d0 = H.sesTavani(0), d2 = H.sesTavani(2);
  dogru(d0.tekSefer < d2.tekSefer && d0.siren <= d2.siren && d0.trafik < d2.trafik, 'yüksek kalitede daha çok ses');
  dogru(d0.panlama === 'equalpower' && d2.panlama === 'HRTF' && H.sesTavani(1).panlama === 'equalpower', 'HRTF yalnız YÜKSEK');
  dogru(d0.yanki === false && d2.yanki === true, 'yankı DÜŞÜK kademede kapalı');
  dogru(d0.motor === 'pismis' && H.sesTavani(1).motor === 'model' && d2.motor === 'model', 'DÜŞÜK kademede oyuncu motoru pişirilmiş döngü, ötekilerde fiziksel model');
  dogru(JSON.stringify(H.sesTavani(9)) === JSON.stringify(d2) && JSON.stringify(H.sesTavani(-3)) === JSON.stringify(d0), 'kademe sınır dışıysa sıkışır');
  dogru(d0.engel === false && H.sesTavani(1).engel === true && d2.engel === true, 'engelleme DÜŞÜK kademede kapalı');
  {
    const L = H.lastikKarisimi, sifir = L('kayma', 0, 20);
    dogru(sifir.ciyak === 0 && sifir.hisirti === 0 && sifir.gurleme === 0, 'kayma yoksa lastik sessiz');
    const tam = L('kayma', 1, 20), yari = L('kayma', 0.5, 20);
    dogru(tam.ciyak > yari.ciyak && yari.ciyak > 0, 'kayma arttıkça cıyaklama artar');
    dogru(L('patinaj', 1, 3).gurleme > L('fren', 1, 20).gurleme * 3, 'patinajda alçak gürleme baskın');
    dogru(L('kayma', 1, 30).f0 > L('kayma', 1, 5).f0, 'cıyaklama hızla biraz tizleşir');
    dogru(L('kayma', 1, 20, true).ciyak < tam.ciyak && L('kayma', 1, 20, true).f0 > tam.f0, 'motosiklette daha kısık ve tiz');
    const garip = [L('yok', 2, -5), L(undefined, NaN, NaN)];
    dogru(garip.every(k => [k.ciyak, k.hisirti, k.gurleme, k.f0].every(Number.isFinite)) && garip[0].ciyak <= 1 && garip[1].ciyak === 0, 'bilinmeyen tür, sınır dışı ve NaN girişe dayanır');
    let sicrama = false, onc = 0; for (let k = 0; k <= 1.0001; k += 0.01) { const c = L('fren', k, 20).ciyak; if (c - onc > 0.05) sicrama = true; onc = c; }
    dogru(!sicrama, 'kayma miktarıyla cıyaklama sıçramadan artar');
    // zemin
    dogru(JSON.stringify(L('kayma', 1, 20, false, 'asfalt')) === JSON.stringify(tam) && JSON.stringify(L('kayma', 1, 20, false, 'yok')) === JSON.stringify(tam), 'zemin asfalt ya da bilinmiyorsa karışım eskisiyle aynı');
    const arn = L('kayma', 1, 20, false, 'arnavut'), cim = L('kayma', 1, 20, false, 'cim');
    dogru(arn.ciyak < tam.ciyak * 0.6 && arn.gurleme > tam.gurleme * 1.4 && arn.hisirti > tam.hisirti, 'Arnavut kaldırımında cıyaklama kısık, gürleme ve hışırtı fazla');
    dogru(cim.ciyak === 0 && cim.gurleme > 0 && cim.hisirti > 0, 'çimde cıyaklama yok, gürleme ve hışırtı var');
    dogru(H.ZEMINLER.length === 6 && ['asfalt', 'kilit', 'arnavut', 'cim', 'tas', 'beton'].every(z => H.ZEMINLER.includes(z)), 'zemin.js\'in altı malzemesi tanımlı');
    const Y = H.yuvarlanma;
    dogru(H.ZEMINLER.every(z => Y(z, 0).ugultu === 0 && Y(z, 0).tikirti === 0 && Y(z, 0.4).ugultu === 0), 'dururken ve yürüme hızının altında yuvarlanma sesi yok');
    dogru(Y('asfalt', 30).ugultu === 0 && Y('asfalt', 30).tikirti === 0, 'asfaltta yuvarlanma sesi eklenmez (motor modelinin kendi yol sesi var)');
    dogru(Y('arnavut', 15).ugultu > Y('tas', 15).ugultu && Y('tas', 15).ugultu > Y('kilit', 15).ugultu && Y('kilit', 15).ugultu > Y('beton', 15).ugultu, 'uğultu: Arnavut > meydan taşı > kilit taşı > beton');
    dogru(Y('arnavut', 25).ugultu > Y('arnavut', 6).ugultu && Y('arnavut', 25).f > Y('arnavut', 6).f && Y('arnavut', 25).oran > Y('arnavut', 6).oran, 'hızlandıkça uğultu artar, tizleşir, tümsekler sıklaşır');
    dogru(Y('arnavut', 3).tikirti / Y('arnavut', 3).ugultu > Y('arnavut', 30).tikirti / Y('arnavut', 30).ugultu, 'tıkırtı yavaşta belirgin, hızda uğultuya karışır');
    dogru(Y('arnavut', 15, true).ugultu < Y('arnavut', 15).ugultu, 'motosiklette daha kısık');
    let ysic = false, yonc = 0; for (let v = 0; v <= 40; v += 0.1) { const u = Y('arnavut', v).ugultu; if (Math.abs(u - yonc) > 0.03) ysic = true; yonc = u; }
    dogru(!ysic, 'yuvarlanma hızla sıçramadan değişir (0,1 m/sn başına en çok 0,03)');
    const yg = [Y('arnavut', NaN), Y(undefined, -5), Y('arnavut', 1e6)];
    dogru(yg.every(k => [k.ugultu, k.tikirti, k.f, k.oran].every(Number.isFinite)) && yg[2].ugultu <= 1 && yg[2].oran <= 4, 'yuvarlanma NaN, eksi ve aşırı hıza dayanır');
    // yeni sürüş modelinde lastik sesi kayma açısından (surus.js aracDurum kaymaOn/kaymaArka, derece; tepe açısı 8°)
    const K = H.kaymaSesi;
    const ayni = (a, b) => a.kayma === b.kayma && a.tur === b.tur;
    dogru(ayni(K(undefined, undefined, 8, 20, 0.6, 'fren'), { kayma: 0.6, tur: 'fren' }) && ayni(K(NaN, 3, 8, 20, 0, null), { kayma: 0, tur: null }) && ayni(K(3, 3, 0, 20, 0.4, 'el'), { kayma: 0.4, tur: 'el' }),
      'açı yoksa (eski model) skidTick değeri olduğu gibi geçer');
    dogru(K(0, 0, 8, 20, 0, null).kayma === 0 && K(6, 5, 8, 20, 0, null).kayma === 0, 'tutuş tepesinin altında (normal viraj) cıyaklama yok');
    const onT = K(8, 2, 8, 14, 0, null).kayma;
    dogru(onT > 0 && onT < 0.2, 'ön lastik tepe açısında (sert viraj, sınırda) yalnız hafif ses: ' + onT.toFixed(3));
    dogru(K(2, 16, 8, 14, 0, null).kayma > 0.5 && K(2, 16, 8, 14, 0, null).tur === 'kayma', 'arka 2× tepe kayarken (savrulma) güçlü cıyaklama, tür kayma');
    dogru(K(2, 40, 8, 14, 0, null).kayma === 1 && K(40, 2, 8, 14, 0, null).kayma <= 0.8, 'tam kaymada en çok 1; ön kayması arkadan kısık');
    dogru(K(-3, -16, 8, 14, 0, null).kayma === K(3, 16, 8, 14, 0, null).kayma, 'kayma yönü (işaret) sesi değiştirmez');
    dogru(K(2, 40, 8, 1.5, 0, null).kayma === 0 && K(2, 40, 8, 4, 0, null).kayma < K(2, 40, 8, 8, 0, null).kayma, 'park hızında açı büyük olsa da ses yok, hızla açılır');
    dogru(ayni(K(2, 10, 8, 14, 0.8, 'el'), { kayma: 0.8, tur: 'el' }) && K(2, 30, 8, 14, 0.35, 'fren').tur === 'kayma', 'el freni, fren, patinaj daha güçlüyse o çalar; kayma güçlüyse kayma');
    let ksic = false, konc = 0; for (let a = 0; a <= 30; a += 0.05) { const k = K(0, a, 8, 15, 0, null).kayma; if (Math.abs(k - konc) > 0.01) ksic = true; konc = k; }
    dogru(!ksic, 'kayma sesi açıyla sıçramadan artar (0,05° başına en çok 0,01)');
    const kg = [K(1e9, -1e9, 8, 1e9, 2, 'kayma'), K(5, 5, 8, NaN, NaN, 'fren')];
    dogru(kg.every(k => Number.isFinite(k.kayma) && k.kayma >= 0 && k.kayma <= 1) && kg[1].tur === null, 'kayma sesi aşırı ve geçersiz değerlere dayanır');
  }
  {
    // sesin şanzımanı: oyunun ivme modeliyle (surus.js SURUS.ivme, GUC) birkaç gerçek araç
    const IVME = 1.8, GUC = r => Math.max(0, 1 - Math.pow(Math.max(0, r), 2.6));
    const araclar = { egea: [4, 50, 5], dogan: [2.7, 41, 5], m3: [6.6, 62, 5], lambo: [10.6, 91, 7], bugi: [12.5, 116, 7], dolmus: [2.7, 36, 4], skuter: [4.2, 27, 6] };
    const surus = (acc, vmax, enFazla, gazF, sure, fren) => {
      const top = vmax * 0.97, vg = H.vitesOranlari(v => acc * IVME * GUC(v / vmax), top, enFazla), d = {}, dt = 1 / 60, degisim = [];
      let v = 0, t = 0, onceDevir = 0, enCokSicrama = 0;
      while (t < sure) {
        const gaz = gazF(t);
        if (gaz > 0) v += acc * IVME * GUC(v / vmax) * dt; else if (fren && fren(t)) v = Math.max(0, v - 17 * dt);
        else v = Math.max(0, v - (Math.min(0.9, 0.25 + v * 0.12) + v * 0.03) * dt);
        const once = d.vites | 0, devir = H.vitesAdimi(d, { hiz: v, gaz, dt, vg });
        if (d.vites !== once) degisim.push({ t, yukari: d.vites > once, devir });
        else if (t > 0) enCokSicrama = Math.max(enCokSicrama, Math.abs(devir - onceDevir));
        onceDevir = devir; t += dt;
      }
      return { vg, degisim, enCokSicrama, d };
    };
    for (const [ad, [acc, vmax, n]] of Object.entries(araclar)) {
      const s = surus(acc, vmax, n, () => 1, 25), vg = s.vg;
      dogru(vg.length >= 3 && vg.length <= n && vg.every((x, i) => i === 0 || x > vg[i - 1]) && Math.abs(vg[vg.length - 1] - vmax * 0.97) < 1e-9, ad + ': vites dizisi artan, 3..' + n + ' vites, sonuncusu azami hız');
      const yuk = s.degisim.filter(x => x.yukari);
      dogru(s.degisim.every(x => x.yukari) && yuk.length === vg.length - 1, ad + ': tam gazda her vites bir kez, yalnız büyütme');
      const sureler = yuk.map((x, i) => x.t - (i ? yuk[i - 1].t : 0));
      dogru(sureler.every(x => x >= 1.2), ad + ': tam gazda her vites en az 1,2 sn (' + sureler.map(x => x.toFixed(1)).join(', ') + ')');
      dogru(sureler.slice(2).every((x, i) => x >= sureler[i + 1]), ad + ': ikinci vitesten sonra vitesler uzar');
      dogru(yuk.every(x => x.devir >= 0.5 && x.devir <= 0.85), ad + ': büyütmeden sonra devir 0,5–0,85 (' + yuk.map(x => x.devir.toFixed(2)).join(', ') + ')');
      // gaza aralıklı basmak (klavye) vitesi oynatmaz: her vites en çok bir kez büyür, küçültme yok
      for (const [bas, birak] of [[0.5, 0.5], [1, 1], [2, 1.5]]) {
        const a = surus(acc, vmax, n, t => t < 3 || (t % (bas + birak)) < bas ? 1 : 0, 40);
        dogru(a.degisim.length <= vg.length - 1, ad + ': gaza ' + bas + ' sn basıp ' + birak + ' sn bırakınca vites avı yok (' + a.degisim.length + ' değişim)');
      }
      // hızlanıp gazı bırakınca: vitesler sırayla küçülür, devir sıçramaz, değişimler arası en az 1 sn
      const b = surus(acc, vmax, n, t => t < 12 ? 1 : 0, 60), kucul = b.degisim.filter(x => !x.yukari);
      dogru(kucul.length >= 1 && b.d.vites === 0, ad + ': gazsız yavaşlayınca birinci vitese iner');
      dogru(b.degisim.every((x, i) => i === 0 || x.t - b.degisim[i - 1].t >= 0.99), ad + ': değişimler arası en az 1 sn');
      dogru(kucul.every(x => x.devir < 0.6), ad + ': küçültmede devir kırmızı çizgiye çıkmaz (' + kucul.map(x => x.devir.toFixed(2)).join(', ') + ')');
      dogru(b.enCokSicrama < 0.05, ad + ': vites içinde devir kare kare sıçramaz');
    }
    // durunca rölanti; yarım yamalak girişe dayanır
    const vg = H.vitesOranlari(v => 7, 48, 5), d = {};
    dogru(H.vitesAdimi(d, { hiz: 0, gaz: 0, dt: 0.016, vg }) === 0.08 && d.vites === 0, 'dururken rölanti, birinci vites');
    const g = H.vitesAdimi({ vites: 9 }, { hiz: NaN, gaz: 5, dt: -1, vg });
    dogru(Number.isFinite(g) && g >= 0.08 && g <= 1, 'NaN hız, sınır dışı gaz ve vites dayanır');
    const yavas = H.vitesOranlari(() => 0, 30, 5);
    dogru(yavas.length >= 3 && yavas.every(Number.isFinite) && yavas.every((x, i) => i === 0 || x > yavas[i - 1]), 'ivmesi olmayan araçta dizi yine artan ve sonlu');
  }
  {
    const e0 = H.engelEtkisi(0), e1 = H.engelEtkisi(1);
    dogru(e0.kesim >= 19999 && e0.kazanc === 1, 'engel yoksa süzgeç açık, kazanç değişmez');
    dogru(e1.kesim > 500 && e1.kesim < 1000 && e1.kazanc > 0.4 && e1.kazanc < 0.5, 'tam engelde boğuk (≈700 Hz) ve ≈ -7 dB, ama sessiz değil');
    let azalan = true, ok = H.engelEtkisi(0);
    for (let o = 0.05; o <= 1.001; o += 0.05) { const e = H.engelEtkisi(o); if (e.kesim > ok.kesim || e.kazanc > ok.kazanc) azalan = false; ok = e; }
    dogru(azalan, 'engel arttıkça kesim ve kazanç azalır');
    const t = [H.engelEtkisi(-2), H.engelEtkisi(5), H.engelEtkisi(NaN)];
    dogru(t[0].kesim === e0.kesim && t[1].kesim === e1.kesim && t[2].kazanc === 1, 'engel payı 0..1 dışına ve NaN\'a dayanır');
  }
}

// ---------------------------------------------------------------- motor tarifleri (S5)
{
  const fs = require('fs');
  const M = require(path.resolve(__dirname, '..', '..', 'ses', 'motor-tarifleri.js'));
  // oyundaki her araç modelinin bir motor tarifi olmalı: index.html MODELS anahtarları okunur
  const html = fs.readFileSync(path.resolve(__dirname, '..', '..', 'index.html'), 'utf8');
  const bas = html.indexOf('const MODELS={'), son = html.indexOf('\n};', bas);
  const modeller = [...html.slice(bas, son).matchAll(/^ ([a-z0-9_]+):\{n:'/gm)].map(x => x[1]);
  dogru(modeller.length >= 20, 'index.html MODELS okundu (' + modeller.length + ' model)');
  for (const mk of modeller) dogru(M.MODEL[mk] && M.TARIFLER[M.MODEL[mk]], mk + ' modelinin motor tarifi var');
  for (const [mk, ad] of Object.entries(M.MODEL)) dogru(M.TARIFLER[ad], 'MODEL.' + mk + ' var olan bir tarife bağlı (' + ad + ')');
  for (const [g, ad] of Object.entries(M.GOVDE)) dogru(M.TARIFLER[ad], 'GOVDE.' + g + ' var olan bir tarife bağlı');
  dogru(M.tarifAdi('yok', { body: 'super' }) === 'v8' && M.tarifAdi('yok', { type: 'moto' }) === 'moto4' && M.tarifAdi() === 'binek', 'tanınmayan model gövdeden tahmin edilir');
  const kesir = v => typeof v === 'number' && v >= 0 && v <= 1;
  for (const [ad, T] of Object.entries(M.TARIFLER)) {
    const n = T.silindir;
    dogru(Number.isInteger(n) && n >= 1 && n <= 12, ad + ': silindir 1..12 (işlemci sınırı)');
    dogru(Array.isArray(T.atesleme) && T.atesleme.length === n && T.atesleme.every(v => v >= 0 && v < 1), ad + ': her silindirin ateşleme anı 0..1');
    dogru(Array.isArray(T.bank) && T.bank.length === n && T.bank.every(b => b === 0 || b === 1), ad + ': bank dizisi');
    dogru(!T.manifoldOran || (T.manifoldOran.length === n && T.manifoldOran.every(v => v > 0.3 && v < 3)), ad + ': manifold oranları');
    dogru(T.rolanti >= 0 && T.kesme > T.rolanti + 1000, ad + ': kesme rölantiden yüksek');
    for (const k of ['manifoldYansima', 'toplayiciYansima', 'anaYansima']) dogru(Math.abs(T[k]) < 0.95, ad + ': ' + k + ' |r| < 0,95 (kararlı boru)');
    for (const k of ['darbe', 'rolantiYuk', 'patlama', 'oda', 'acikEgzoz', 'emme', 'mekanik', 'dizel', 'turbo', 'turbulans', 'dalgalanma', 'borusonum']) dogru(kesir(T[k]), ad + ': ' + k + ' 0..1');
    dogru(T.manifold > 0 && T.toplayici > 0 && T.ana > 0 && T.manifold * Math.max(...(T.manifoldOran || [1])) < 7.5, ad + ': boru boyları gecikme hattına sığar');
    dogru(typeof T.ad === 'string' && T.kazanc > 0, ad + ': ad ve kazanç');
    dogru(M.devir(T, 0) === T.rolanti && M.devir(T, 1) < T.kesme && M.devir(T, 0.5) > M.devir(T, 0.2), ad + ': devir oranı rölantiden kesicinin altına artar');
  }
  dogru(M.devir(M.TARIFLER.binek, -5) === M.TARIFLER.binek.rolanti && M.devir(M.TARIFLER.binek, 'x') === M.TARIFLER.binek.rolanti, 'geçersiz oran rölanti');
}

console.log(`${sayi} denetim, ${hata} hata.`);
process.exit(hata ? 1 : 0);
