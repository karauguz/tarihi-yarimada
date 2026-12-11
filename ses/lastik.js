// Oyuncu aracının lastik sesi: fren kilidi, yanlama, el freni ve patinaj (docs/tasarim/ses-plani.md, Araç sesleri).
// Kauçuğun asfaltta tutup kayması (stick-slip) düzensiz bir cıyaklama verir: perde birkaç yüzde titrer, genlik 15–40 Hz'de
// çırpınır. Bu katman iki osilatörle kurulur; perde ve genlik, önceden üretilen yumuşak rastgele dalgalarla (titreşim
// tamponu) sürülür, böylece kayan bir ıslık değil cırtlak bir çığlık çıkar. Altında geniş bantlı sürtünme hışırtısı ve
// patinajda alçak bir gürleme vardır. Zemin (asfalt, beton, kilit taşı, meydan taşı, Arnavut kaldırımı, çim) karışımı
// değiştirir; taş döşemede kaymasa da yuvarlanma uğultusu (tümsekli alçak gürültü) ve taş darbeleri (seyrek tıkırtılar,
// sıklığı hızla orantılı) duyulur. Oyunun global değişkenlerini okumaz: oyun her karede SES.lastik.guncelle({...}) verir.
// Bağımlılık: ses/cekirdek.js, ses/hesap.js.
(function (kok) {
  'use strict';
  const SES = kok.SES, H = kok.SES_HESAP;
  let D = null, son = { ciyak: 0, hisirti: 0, gurleme: 0, f0: 0 }, sonY = { ugultu: 0, tikirti: 0 }, sonZemin = 'asfalt', sonKayma = 0, sonTur = null;

  // Yumuşak rastgele dalga: saniyede `hiz` noktadan geçen, noktalar arası kosinüsle yumuşatılmış, -1..1 aralığında döngü.
  function titresimTamponu(a, sn, hiz, tohum) {
    const n = Math.round(a.sampleRate * sn), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    let x = tohum >>> 0 || 1; const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296 * 2 - 1; };
    const adim = Math.max(1, Math.round(a.sampleRate / hiz)), k = Math.ceil(n / adim), p = [];
    for (let i = 0; i < k; i++) p.push(rnd());
    for (let i = 0; i < n; i++) {
      const j = Math.floor(i / adim), u = (i % adim) / adim, w = (1 - Math.cos(Math.PI * u)) / 2;
      d[i] = p[j % k] * (1 - w) + p[(j + 1) % k] * w;   // son nokta ilk noktaya bağlanır: döngüde sıçrama yok
    }
    return b;
  }
  function beyazGurultu(a, sn) {
    const n = Math.round(a.sampleRate * sn), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    let x = 0x9e3779b9; for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = (x >>> 0) / 4294967296 * 2 - 1; }
    return b;
  }
  // Seyrek darbeler: saniyede ortalama `yogunluk` kısa gürültü patlaması (2–6 ms, sönümlü), genlikleri rastgele. Taş darbesi.
  function darbeTamponu(a, sn, yogunluk, tohum) {
    const n = Math.round(a.sampleRate * sn), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    let x = tohum >>> 0 || 1; const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
    const ort = a.sampleRate / yogunluk;
    for (let i = Math.round(rnd() * ort); i < n; i += Math.max(8, Math.round(ort * (0.3 + 1.4 * rnd())))) {
      const boy = Math.round(a.sampleRate * (0.002 + 0.004 * rnd())), g = 0.4 + 0.6 * rnd();
      for (let j = 0; j < boy && i + j < n; j++) d[i + j] += (rnd() * 2 - 1) * g * Math.exp(-4 * j / boy);
    }
    return b;
  }
  const dongu = (a, b, hedef, oran = 1) => { const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = oran; s.connect(hedef); s.start(); return s; };

  function kur() {
    const a = SES.baglam(); if (!a) return null;
    const cikis = a.createGain(); cikis.gain.value = 1; cikis.connect(SES.bus('arac'));
    // cıyaklama: üçgen temel + testere ikinci kısmi; bant geçiren ve hafif doyum (kauçuğun sert, cırtlak tınısı)
    const ciyakG = a.createGain(); ciyakG.gain.value = 0;
    const cirpinma = a.createGain(); cirpinma.gain.value = 0.65;        // genlik: 0,65 ± titreşim
    const bant = a.createBiquadFilter(); bant.type = 'bandpass'; bant.frequency.value = 1500; bant.Q.value = 0.9;
    const doyum = a.createWaveShaper(); const egri = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; egri[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
    doyum.curve = egri;
    const o1 = a.createOscillator(), o2 = a.createOscillator(), g1 = a.createGain(), g2 = a.createGain();
    o1.type = 'triangle'; o2.type = 'sawtooth'; g1.gain.value = 0.7; g2.gain.value = 0.22;
    o1.connect(g1); o2.connect(g2); g1.connect(doyum); g2.connect(doyum); doyum.connect(bant); bant.connect(cirpinma); cirpinma.connect(ciyakG); ciyakG.connect(cikis);
    o1.start(); o2.start();
    // perde titremesi (≈ 9 Hz, ± %4) ve genlik çırpınması (≈ 28 Hz, ± 0,35): ayrı tohumlu titreşim tamponları
    const tPerde = titresimTamponu(a, 3.7, 9, 12345), tGenlik = titresimTamponu(a, 2.9, 28, 777);
    const perde1 = a.createGain(), perde2 = a.createGain(); perde1.gain.value = 0; perde2.gain.value = 0;
    const pk = dongu(a, tPerde, perde1); pk.connect(perde2); perde1.connect(o1.frequency); perde2.connect(o2.frequency);
    const gk = a.createGain(); gk.gain.value = 0.35; dongu(a, tGenlik, gk); gk.connect(cirpinma.gain);
    // hışırtı (geniş bant sürtünme) ve gürleme (alçak, patinaj)
    const gur = beyazGurultu(a, 2.3);
    const hb = a.createBiquadFilter(); hb.type = 'bandpass'; hb.frequency.value = 2600; hb.Q.value = 0.7;
    const hisirtiG = a.createGain(); hisirtiG.gain.value = 0; dongu(a, gur, hb); hb.connect(hisirtiG); hisirtiG.connect(cikis);
    const ab = a.createBiquadFilter(); ab.type = 'lowpass'; ab.frequency.value = 260; ab.Q.value = 0.8;
    const gurlemeG = a.createGain(); gurlemeG.gain.value = 0; dongu(a, gur, ab, 0.83); ab.connect(gurlemeG); gurlemeG.connect(cikis);
    // yuvarlanma uğultusu: gürültü → bant geçiren (merkez hızla yükselir) → tümsek genliği (yumuşak rastgele, sıklığı hızla)
    const ub = a.createBiquadFilter(); ub.type = 'bandpass'; ub.frequency.value = 120; ub.Q.value = 1.1;
    const tumsek = a.createGain(); tumsek.gain.value = 0.6; const ugultuG = a.createGain(); ugultuG.gain.value = 0;
    dongu(a, gur, ub, 0.71); ub.connect(tumsek); tumsek.connect(ugultuG); ugultuG.connect(cikis);
    const tk = a.createGain(); tk.gain.value = 0.4; const tumsekK = dongu(a, titresimTamponu(a, 3.1, 14, 4242), tk); tk.connect(tumsek.gain);
    // taş darbeleri: seyrek patlamalar (oran 1'de saniyede 22) → bant geçiren ≈ 1,1 kHz
    const db = a.createBiquadFilter(); db.type = 'bandpass'; db.frequency.value = 1100; db.Q.value = 1.4;
    const tikirtiG = a.createGain(); tikirtiG.gain.value = 0; const darbeK = dongu(a, darbeTamponu(a, 4.3, 22, 9001), db);
    db.connect(tikirtiG); tikirtiG.connect(cikis);
    return { a, o1, o2, perde1, perde2, ciyakG, hisirtiG, gurlemeG, bant, ub, ugultuG, tikirtiG, tumsekK, darbeK };
  }

  // Her karede çağrılır. o: { kayma 0..1, tur 'fren'|'kayma'|'el'|'patinaj', hiz m/sn, moto, zemin (H.ZEMINLER; yoksa asfalt) }.
  // kayma 0 ise kayma sesleri susar; taş döşemede yuvarlanma sesi hızla sürer. Seviyeler (arac bus'ı): tam kaymada cıyaklama
  // ≈ 0,09, hışırtı ≈ 0,03, gürleme ≈ 0,12 (zemin çarpanlarıyla). Yuvarlanma kazançları büyük görünür ama kaynakları dar bantlı
  // gürültü ve seyrek darbeler (gücü düşük). Ölçüm (arac bus'ı, RMS, başsız Chromium): Arnavut kaldırımında 12 ve 25 m/sn'de
  // asfaltta tam kaymanın ≈ %40'ı (-8 dB); meydan taşı Arnavut'un ≈ %80'i, kilit taşı ≈ %40'ı, beton ≈ %15'i.
  function guncelle(o) {
    o = o || {};
    const Y = H.yuvarlanma(o.zemin, o.hiz, o.moto);
    if (!D) { if (!(o.kayma > 0) && !(Y.ugultu > 0) && !(Y.tikirti > 0)) return; D = kur(); if (!D) return; }
    const t = D.a.currentTime, K = H.lastikKarisimi(o.tur, o.kayma, o.hiz, o.moto, o.zemin);
    const tau = v => (v > 0.001 ? 0.03 : 0.12);   // hızlı giriş, yumuşak sönüş
    D.ciyakG.gain.setTargetAtTime(K.ciyak * 0.09, t, tau(K.ciyak));
    D.hisirtiG.gain.setTargetAtTime(K.hisirti * 0.03, t, tau(K.hisirti));
    D.gurlemeG.gain.setTargetAtTime(K.gurleme * 0.12, t, tau(K.gurleme));
    if (K.ciyak > 0.001) {
      D.o1.frequency.setTargetAtTime(K.f0, t, 0.08); D.o2.frequency.setTargetAtTime(K.f0 * 2.03, t, 0.08);
      D.perde1.gain.setTargetAtTime(K.f0 * 0.04, t, 0.08); D.perde2.gain.setTargetAtTime(K.f0 * 2.03 * 0.04, t, 0.08);
      D.bant.frequency.setTargetAtTime(K.f0 * 1.7, t, 0.08);
    }
    D.ugultuG.gain.setTargetAtTime(Y.ugultu * 0.9, t, 0.15);   // zemin değişimi (asfalttan taşa) 0,15 sn'de oturur
    D.tikirtiG.gain.setTargetAtTime(Y.tikirti * 0.3, t, 0.15);
    if (Y.ugultu > 0.001 || Y.tikirti > 0.001) {
      D.ub.frequency.setTargetAtTime(Y.f, t, 0.1);
      D.tumsekK.playbackRate.setTargetAtTime(Y.oran, t, 0.1); D.darbeK.playbackRate.setTargetAtTime(Y.oran, t, 0.1);
    }
    sonKayma = Number.isFinite(o.kayma) ? Math.max(0, Math.min(1, o.kayma)) : 0; sonTur = sonKayma > 0 ? o.tur || null : null;
    son = K; sonY = Y; sonZemin = H.ZEMINLER.includes(o.zemin) ? o.zemin : 'asfalt';
  }

  SES.lastik = {
    guncelle,
    durum: () => ({ kurulu: !!D, zemin: sonZemin, kayma: +sonKayma.toFixed(3), tur: sonTur, ciyak: +son.ciyak.toFixed(3), hisirti: +son.hisirti.toFixed(3), gurleme: +son.gurleme.toFixed(3), f0: Math.round(son.f0),
      ugultu: +sonY.ugultu.toFixed(3), tikirti: +sonY.tikirti.toFixed(3) }),
  };
})(window);
