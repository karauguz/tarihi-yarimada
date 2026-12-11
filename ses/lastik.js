// Oyuncu aracının lastik sesi: fren kilidi, yanlama, el freni ve patinaj (docs/tasarim/ses-plani.md, Araç sesleri).
// Kauçuğun asfaltta tutup kayması (stick-slip) düzensiz bir cıyaklama verir: perde birkaç yüzde titrer, genlik 15–40 Hz'de
// çırpınır. Bu katman iki osilatörle kurulur; perde ve genlik, önceden üretilen yumuşak rastgele dalgalarla (titreşim
// tamponu) sürülür, böylece kayan bir ıslık değil cırtlak bir çığlık çıkar. Altında geniş bantlı sürtünme hışırtısı ve
// patinajda alçak bir gürleme vardır. Oyunun global değişkenlerini okumaz: oyun her karede SES.lastik.guncelle({...}) verir.
// Bağımlılık: ses/cekirdek.js, ses/hesap.js.
(function (kok) {
  'use strict';
  const SES = kok.SES, H = kok.SES_HESAP;
  let D = null, son = { ciyak: 0, hisirti: 0, gurleme: 0, f0: 0 };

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
    return { a, o1, o2, perde1, perde2, ciyakG, hisirtiG, gurlemeG, bant };
  }

  // Her karede çağrılır. o: { kayma 0..1, tur 'fren'|'kayma'|'el'|'patinaj', hiz m/sn, moto }. kayma 0 ise susar.
  // Seviyeler: tam kaymada cıyaklama ≈ 0,09, hışırtı ≈ 0,03, gürleme ≈ 0,12 (arac bus'ı; eski sentezdeki 0,09 ile aynı düzey).
  function guncelle(o) {
    o = o || {};
    if (!D) { if (!(o.kayma > 0)) return; D = kur(); if (!D) return; }
    const t = D.a.currentTime, K = H.lastikKarisimi(o.tur, o.kayma, o.hiz, o.moto);
    const tau = v => (v > 0.001 ? 0.03 : 0.12);   // hızlı giriş, yumuşak sönüş
    D.ciyakG.gain.setTargetAtTime(K.ciyak * 0.09, t, tau(K.ciyak));
    D.hisirtiG.gain.setTargetAtTime(K.hisirti * 0.03, t, tau(K.hisirti));
    D.gurlemeG.gain.setTargetAtTime(K.gurleme * 0.12, t, tau(K.gurleme));
    if (K.ciyak > 0.001) {
      D.o1.frequency.setTargetAtTime(K.f0, t, 0.08); D.o2.frequency.setTargetAtTime(K.f0 * 2.03, t, 0.08);
      D.perde1.gain.setTargetAtTime(K.f0 * 0.04, t, 0.08); D.perde2.gain.setTargetAtTime(K.f0 * 2.03 * 0.04, t, 0.08);
      D.bant.frequency.setTargetAtTime(K.f0 * 1.7, t, 0.08);
    }
    son = K;
  }

  SES.lastik = {
    guncelle,
    durum: () => ({ kurulu: !!D, ciyak: +son.ciyak.toFixed(3), hisirti: +son.hisirti.toFixed(3), gurleme: +son.gurleme.toFixed(3), f0: Math.round(son.f0) }),
  };
})(window);
