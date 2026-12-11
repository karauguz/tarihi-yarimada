// Oyuncu aracının motor sesi (docs/tasarim/ses-plani.md, S5): fiziksel motor modeli (ses/arac-islemci.js, AudioWorklet).
// Oyunun global değişkenlerini okumaz: oyun her karede SES.arac.guncelle({...}) ile aracın modelini, devir oranını ve
// gazı verir. Model hazır değilse (yükleniyor, AudioWorklet yok, yükleme hatası) ya da ayarda kapalıysa (motorModeli)
// guncelle false döner ve oyun bugünkü sentezi (engineSound2) çalar. Bağımlılık: ses/cekirdek.js, ses/motor-tarifleri.js.
// DÜŞÜK kalite kademesinde (SES_HESAP.sesTavani: motor 'pismis') gerçek zamanlı model yerine trafikteki gibi
// pişirilmiş döngü çalar (ses/trafik.js): devre göre hızlanan tek AudioBufferSourceNode, işlemci yükü yok denecek kadar az.
(function (kok) {
  'use strict';
  const SES = kok.SES, M = kok.SES_MOTOR;
  const MODUL = new URL('arac-islemci.js', document.currentScript ? document.currentScript.src : location.href).href;
  let dugum = null, yukleniyor = false, hata = null, tarifAd = null, acik = false, sonDevir = 0, kip = 'model', dugumTarif = null;

  // İlk çağrıda işlemci modülünü yükler (bir kez). Hazırsa true.
  function hazirla() {
    if (dugum) return true;
    if (yukleniyor || hata) return false;
    const a = SES.baglam();
    if (!a) return false;
    if (!a.audioWorklet || typeof AudioWorkletNode === 'undefined') { hata = 'AudioWorklet yok'; return false; }
    yukleniyor = true;
    a.audioWorklet.addModule(MODUL).then(() => {
      dugum = new AudioWorkletNode(a, 'arac-motoru', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { ayar: M.TARIFLER[tarifAd || 'binek'] } });
      dugum.connect(SES.bus('arac')); dugumTarif = tarifAd || 'binek';
      dugum.port.postMessage({ acik });
    }).catch(e => { hata = String((e && e.message) || e); }).finally(() => { yukleniyor = false; });
    return false;
  }

  function acikAyarla(v) { if (v === acik) return; acik = v; if (dugum) dugum.port.postMessage({ acik }); }

  // Pişirilmiş döngü (DÜŞÜK kademe). Döngü pişene kadar false: o arada oyun sentezi çalar.
  const P = { g: null, kaynak: null, tarif: null };
  function pismisDur() {
    if (!P.kaynak) return;
    const t = P.g.context.currentTime; P.g.gain.setTargetAtTime(0, t, 0.05);
    try { P.kaynak.stop(t + 0.3); } catch (e) {} P.kaynak = null; P.tarif = null;
  }
  function pismisCal(ad, T, o) {
    const p = SES.trafik && SES.trafik.pismis(ad);
    if (!p) { if (SES.trafik) SES.trafik.pisir(ad); pismisDur(); return false; }
    const a = SES.baglam(), t = a.currentTime;
    if (!P.g) { P.g = a.createGain(); P.g.gain.value = 0; P.g.connect(SES.bus('arac')); }
    if (P.tarif !== ad) {
      pismisDur();
      const s = a.createBufferSource(); s.buffer = p.buffer; s.loop = true; s.connect(P.g); s.start(t); P.kaynak = s; P.tarif = ad;
    }
    // pişirme gazı 0,45: o gazda kazanç 1 (modelle aynı seviye), tam gazda biraz yüksek, gaz bırakınca kısık
    const gaz = Math.max(0, Math.min(1, +o.gaz || 0));
    P.kaynak.playbackRate.setTargetAtTime(Math.max(0.3, Math.min(3, sonDevir / p.devir)), t, 0.03);
    P.g.gain.setTargetAtTime(0.55 + gaz, t, 0.05);
    return true;
  }

  // Her karede çağrılır.
  //   acik: oyuncu çalışan bir aracın içinde mi; mk, m: araç modeli anahtarı ve nesnesi;
  //   oran: devir oranı (0 rölanti .. 1 vites değiştirme noktası); hizOrani: hız / en yüksek hız (elektrikli için);
  //   gaz: 0..1; konum: 0 dışarıda .. 1 kabinde.
  // Dönüş: fiziksel model çalıyorsa true (oyun o zaman sentezin motor kısmını susturur).
  function guncelle(o) {
    o = o || {};
    if (!SES.secenek('motorModeli')) { acikAyarla(false); pismisDur(); return false; }
    if (!o.acik) { acikAyarla(false); pismisDur(); return !!dugum || !!P.g; }
    const ad = M.tarifAdi(o.mk, o.m);
    if (SES.konum && SES.konum.tavan().motor === 'pismis') {
      acikAyarla(false);
      const T = M.TARIFLER[ad];
      sonDevir = T.elektrik ? Math.max(0, Math.min(1, +o.hizOrani || 0)) * T.kesme * 0.9 : M.devir(T, o.oran);
      tarifAd = ad; kip = 'pismis';
      return pismisCal(ad, T, o);
    }
    pismisDur(); kip = 'model';
    tarifAd = ad;
    if (dugum && dugumTarif !== ad) { dugum.port.postMessage({ ayar: M.TARIFLER[ad] }); dugumTarif = ad; }   // düğümdeki tarif
    if (!hazirla()) return false;
    const T = M.TARIFLER[ad], a = dugum.context, t = a.currentTime;
    sonDevir = T.elektrik ? Math.max(0, Math.min(1, +o.hizOrani || 0)) * T.kesme * 0.9 : M.devir(T, o.oran);
    dugum.parameters.get('devir').setTargetAtTime(sonDevir, t, 0.015);
    // gaz yükü 50 ms'de oturur: klavyede gaz 0/1 anlık değişir, motorun tınısı ise bir anda dönmez
    dugum.parameters.get('gaz').setTargetAtTime(Math.max(0, Math.min(1, +o.gaz || 0)), t, 0.05);
    dugum.parameters.get('konum').setTargetAtTime(Math.max(0, Math.min(1, +o.konum || 0)), t, 0.1);
    acikAyarla(true);
    return true;
  }

  SES.arac = {
    guncelle,
    durum: () => ({ hazir: !!dugum, yukleniyor, hata, tarif: tarifAd, acik, devir: Math.round(sonDevir), etkin: !!dugum && SES.secenek('motorModeli'), kip, pismisCaliyor: !!P.kaynak }),
    dugum: () => dugum,
  };
})(window);
