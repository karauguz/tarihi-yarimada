// Ortam sesleri, sentez kısmı (docs/tasarim/ses-plani.md, S7): şehir uğultusu, rüzgâr, deniz ve gece cırcır böcekleri.
// Hepsi kodla üretilir (dosya yok) ve 'ortam' bus'ına gider; konumsuzdur ama iki kanallıdır (sol ve sağ ayrı gürültü).
// Araç içindeyken kabin süzgecinden (alçak geçiren) geçer. Martı, köpek, kalabalık (yapay zekâyla üretilecek) ve ezan
// (onay bekliyor) bu dosyada yok.
// Oyunun global değişkenlerini okumaz: oyun SES.ortam.guncelle({...}) ile her katmanın şiddetini (0..1) verir.
(function (kok) {
  'use strict';
  const SES = kok.SES;
  let K = null, sonSeviye = {};

  // iki kanallı gürültü kaynağı: aynı ortak tamponun iki farklı yerinden (sol/sağ ilintisiz)
  function stereoGurultu(a) {
    const m = a.createChannelMerger(2);
    for (let k = 0; k < 2; k++) { const s = a.createBufferSource(); s.buffer = SES.gurultuTamponu(); s.loop = true; s.connect(m, 0, k); s.start(0, k * 0.83 + Math.random() * 0.1); }
    return m;
  }
  const suzgec = (a, tur, f, q = 0.7) => { const b = a.createBiquadFilter(); b.type = tur; b.frequency.value = f; b.Q.value = q; return b; };
  const kazanc = (a, v = 0) => { const g = a.createGain(); g.gain.value = v; return g; };

  function kur() {
    const a = SES.baglam(); if (!a) return null;
    const kabin = suzgec(a, 'lowpass', 20000, 0.5); kabin.connect(SES.bus('ortam'));
    // şehir uğultusu: alçak, geniş bant; biraz orta frekans hışırtısı (uzak trafik, kalabalık)
    const sg = kazanc(a); { const n = stereoGurultu(a), lp = suzgec(a, 'lowpass', 420), bp = suzgec(a, 'bandpass', 1100, 0.6), bg = kazanc(a, 0.25);
      n.connect(lp); lp.connect(sg); n.connect(bp); bp.connect(bg); bg.connect(sg); } sg.connect(kabin);
    // rüzgâr: bant geçiren gürültü, merkez frekansı yavaşça gezinir
    const rg = kazanc(a), rbp = suzgec(a, 'bandpass', 600, 1.1); { const n = stereoGurultu(a); n.connect(rbp); rbp.connect(rg);
      const l = a.createOscillator(); l.frequency.value = 0.07; const ld = kazanc(a, 260); l.connect(ld); ld.connect(rbp.frequency); l.start(); } rg.connect(kabin);
    // deniz: alçak gürültü, dalga zarfıyla (yaklaşık 9 sn'de bir kabaran) genliği dövülür
    const dg = kazanc(a); { const n = stereoGurultu(a), lp = suzgec(a, 'lowpass', 750), dalga = kazanc(a, 0.55);
      const l = a.createOscillator(); l.frequency.value = 0.11; const ld = kazanc(a, 0.45); l.connect(ld); ld.connect(dalga.gain); l.start();
      n.connect(lp); lp.connect(dalga); dalga.connect(dg); } dg.connect(kabin);
    // cırcır böceği: 4,6 kHz ton, 28 Hz'te titreşir, saniyede bir öter
    const cg = kazanc(a); { const o = a.createOscillator(); o.frequency.value = 4600; const titre = kazanc(a, 0), otus = kazanc(a, 0);
      const l1 = a.createOscillator(); l1.type = 'square'; l1.frequency.value = 28; l1.connect(titre.gain);
      const l2 = a.createOscillator(); l2.type = 'square'; l2.frequency.value = 1.1; l2.connect(otus.gain);
      o.connect(titre); titre.connect(otus); otus.connect(cg); o.start(); l1.start(); l2.start(); } cg.connect(kabin);
    return { kabin, sg, rg, dg, cg };
  }

  // seviyeler: { sehir, ruzgar, deniz, gece, kabin } 0..1
  const TAVAN = { sehir: 0.05, ruzgar: 0.06, deniz: 0.09, gece: 0.006 };
  function guncelle(o = {}) {
    const a = SES.baglam(); if (!a) return;
    const herhangi = ['sehir', 'ruzgar', 'deniz', 'gece'].some(k => o[k] > 0.001);
    if (!K) { if (!herhangi) return; K = kur(); if (!K) return; }
    const t = a.currentTime, s = k => Math.max(0, Math.min(1, +o[k] || 0));
    K.sg.gain.setTargetAtTime(TAVAN.sehir * s('sehir'), t, 1.2);
    K.rg.gain.setTargetAtTime(TAVAN.ruzgar * s('ruzgar'), t, 0.8);
    K.dg.gain.setTargetAtTime(TAVAN.deniz * s('deniz'), t, 1.5);
    K.cg.gain.setTargetAtTime(TAVAN.gece * s('gece'), t, 2);
    K.kabin.frequency.setTargetAtTime(20000 - 19100 * s('kabin'), t, 0.25);
    sonSeviye = { sehir: s('sehir'), ruzgar: s('ruzgar'), deniz: s('deniz'), gece: s('gece'), kabin: s('kabin') };
  }

  SES.ortam = { guncelle, durum: () => ({ kurulu: !!K, ...sonSeviye }), TAVAN };
})(window);
