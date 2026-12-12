// Trafik ve pişirilmiş motor döngüleri (docs/tasarim/ses-plani.md, S4).
// Fiziksel motor modeli (ses/arac-islemci.js) oyuncu aracı için gerçek zamanlı çalışır; trafikte onlarca araç için
// çok pahalı olur. Bunun yerine her motor tarifinden bir kez, OfflineAudioContext'te kısa bir döngü "pişirilir"
// (orta devir, orta gaz; uçları çapraz geçişle birleştirilir, döngüde tık olmaz) ve trafik araçları bu döngüyü
// ucuz bir AudioBufferSourceNode ile, devre göre hızlandırarak (playbackRate) çalar.
// Oyunun global değişkenlerini okumaz: oyun her karede SES.trafik.guncelle(adaylar) ile aday araçları verir.
// Bağımlılık: ses/cekirdek.js, ses/konum.js, ses/motor-tarifleri.js.
(function (kok) {
  'use strict';
  const SES = kok.SES, M = kok.SES_MOTOR, H = kok.SES_HESAP;
  const MODUL = new URL('arac-islemci.js', document.currentScript ? document.currentScript.src : location.href).href;
  const PISIR_ORAN = 0.35, PISIR_GAZ = 0.45, DONGU_SN = 1.0, GECIS_SN = 0.12, ISINMA_SN = 0.25;
  const pisirilen = new Map();   // tarif adı → Promise<{buffer, devir}|null>
  const hazir = new Map();       // tarif adı → {buffer, devir} (pişmiş olanlar, eşzamanlı erişim için)

  // Bir tarifin döngüsünü pişirir (bir kez). Başarısızsa null (o tarifte trafik sesi çıkmaz).
  function pisir(ad) {
    if (pisirilen.has(ad)) return pisirilen.get(ad);
    const a = SES.baglam(), T = M.TARIFLER[ad];
    if (!a || !T || typeof OfflineAudioContext === 'undefined') return Promise.resolve(null);
    const sr = a.sampleRate, n = Math.round(sr * DONGU_SN), x = Math.round(sr * GECIS_SN), s0 = Math.round(sr * ISINMA_SN);
    const devir = T.elektrik ? T.kesme * 0.3 : M.devir(T, PISIR_ORAN);
    const oc = new OfflineAudioContext(1, s0 + n + x + 128, sr);
    const p = oc.audioWorklet.addModule(MODUL).then(() => {
      const d = new AudioWorkletNode(oc, 'arac-motoru', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { ayar: T } });
      d.parameters.get('devir').value = devir; d.parameters.get('gaz').value = PISIR_GAZ; d.connect(oc.destination);
      return oc.startRendering();
    }).then(b => {
      const src = b.getChannelData(0), out = a.createBuffer(1, n, sr), o = out.getChannelData(0);
      // döngü: [s0, s0+n). Baştaki x örnek, döngü sonrasının devamıyla karışır; böylece son örnekten ilk örneğe geçiş kesintisiz.
      for (let i = 0; i < n; i++) o[i] = src[s0 + i];
      for (let i = 0; i < x; i++) { const w = i / x; o[i] = src[s0 + i] * w + src[s0 + n + i] * (1 - w); }
      const sonuc = { buffer: out, devir };
      hazir.set(ad, sonuc); return sonuc;
    }).catch(() => null);
    pisirilen.set(ad, p);
    return p;
  }

  // Ses yuvaları: her biri bir konumlu kaynak; sahibi değişince yeni döngü kaynağı açılır.
  const yuvalar = [];
  function yuva() {
    const a = SES.baglam(), k = new SES.konum.Kaynak({ ref: 6, bus: 'dunya' }), g = a.createGain();
    g.gain.value = 0; g.connect(k.giris);
    const y = { k, g, kaynak: null, sahip: null, tarif: null }; yuvalar.push(y); return y;
  }
  function birak(y) {
    const a = SES.baglam(), t = a.currentTime;
    y.g.gain.setTargetAtTime(0, t, 0.08);
    if (y.kaynak) { try { y.kaynak.stop(t + 0.4); } catch (e) {} y.kaynak = null; }
    y.sahip = null; y.tarif = null;
  }

  // adaylar: [{ sahip (araç nesnesi, kimlik için), x, y, z (Web Audio düzeninde), tarif, oran (0..1), gaz (0..1), mesafe }]
  // Kalite tavanı kadar en yakın araç ses alır. Dönüş: çalan yuva sayısı.
  function guncelle(adaylar) {
    const a = SES.baglam(); if (!a) return 0;
    const t = a.currentTime, n = SES.konum.tavan().trafik;
    const sec = H.enOnemliler(adaylar || [], n, c => -c.mesafe);
    for (const c of sec) if (!hazir.has(c.tarif)) pisir(c.tarif);
    const secilen = new Set(sec.map(c => c.sahip));
    for (const y of yuvalar) if (y.sahip && !secilen.has(y.sahip)) birak(y);
    let calan = 0;
    for (const c of sec) {
      const p = hazir.get(c.tarif); if (!p) continue;
      let y = yuvalar.find(v => v.sahip === c.sahip);
      if (!y || y.tarif !== c.tarif) {
        if (y) birak(y);
        y = yuvalar.find(v => !v.sahip) || (yuvalar.length < 8 ? yuva() : null); if (!y) continue;
        y.sahip = c.sahip; y.tarif = c.tarif; y.k.ilk = true; y.k.d = null; y.k.oran = 1;
        const s = a.createBufferSource(); s.buffer = p.buffer; s.loop = true; s.connect(y.g);
        s.start(t, Math.random() * DONGU_SN); y.kaynak = s;
      }
      const oran = y.k.konum(c.x, c.y, c.z), T = M.TARIFLER[c.tarif];
      const devir = T.elektrik ? Math.max(200, c.oran * T.kesme * 0.9) : M.devir(T, c.oran);
      y.kaynak.playbackRate.setTargetAtTime(Math.max(0.35, Math.min(2.6, devir / p.devir)) * oran, t, 0.05);
      y.g.gain.setTargetAtTime(0.35 * (0.45 + 0.55 * Math.max(0, Math.min(1, c.gaz))), t, 0.1);
      calan++;
    }
    return calan;
  }

  SES.trafik = {
    pisir, guncelle,
    pismis: ad => hazir.get(ad) || null,
    durum: () => ({ yuva: yuvalar.length, calan: yuvalar.filter(y => y.sahip).length, pismis: [...hazir.keys()] }),
    hepsiniBirak: () => { for (const y of yuvalar) if (y.sahip) birak(y); },
  };
})(window);
