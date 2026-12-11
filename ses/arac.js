// Oyuncu aracının motor sesi (docs/tasarim/ses-plani.md, S5): fiziksel motor modeli (ses/arac-islemci.js, AudioWorklet).
// Oyunun global değişkenlerini okumaz: oyun her karede SES.arac.guncelle({...}) ile aracın modelini, devir oranını ve
// gazı verir. Model hazır değilse (yükleniyor, AudioWorklet yok, yükleme hatası) ya da ayarda kapalıysa (motorModeli)
// guncelle false döner ve oyun bugünkü sentezi (engineSound2) çalar. Bağımlılık: ses/cekirdek.js, ses/motor-tarifleri.js.
(function (kok) {
  'use strict';
  const SES = kok.SES, M = kok.SES_MOTOR;
  const MODUL = new URL('arac-islemci.js', document.currentScript ? document.currentScript.src : location.href).href;
  let dugum = null, yukleniyor = false, hata = null, tarifAd = null, acik = false, sonDevir = 0;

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
      dugum.connect(SES.bus('arac'));
      dugum.port.postMessage({ acik });
    }).catch(e => { hata = String((e && e.message) || e); }).finally(() => { yukleniyor = false; });
    return false;
  }

  function acikAyarla(v) { if (v === acik) return; acik = v; if (dugum) dugum.port.postMessage({ acik }); }

  // Her karede çağrılır.
  //   acik: oyuncu çalışan bir aracın içinde mi; mk, m: araç modeli anahtarı ve nesnesi;
  //   oran: devir oranı (0 rölanti .. 1 vites değiştirme noktası); hizOrani: hız / en yüksek hız (elektrikli için);
  //   gaz: 0..1; konum: 0 dışarıda .. 1 kabinde.
  // Dönüş: fiziksel model çalıyorsa true (oyun o zaman sentezin motor kısmını susturur).
  function guncelle(o) {
    o = o || {};
    if (!SES.secenek('motorModeli')) { acikAyarla(false); return false; }
    if (!o.acik) { acikAyarla(false); return !!dugum; }
    const ad = M.tarifAdi(o.mk, o.m);
    if (ad !== tarifAd) { tarifAd = ad; if (dugum) dugum.port.postMessage({ ayar: M.TARIFLER[ad] }); }
    if (!hazirla()) return false;
    const T = M.TARIFLER[ad], a = dugum.context, t = a.currentTime;
    sonDevir = T.elektrik ? Math.max(0, Math.min(1, +o.hizOrani || 0)) * T.kesme * 0.9 : M.devir(T, o.oran);
    dugum.parameters.get('devir').setTargetAtTime(sonDevir, t, 0.015);
    dugum.parameters.get('gaz').setTargetAtTime(Math.max(0, Math.min(1, +o.gaz || 0)), t, 0.015);
    dugum.parameters.get('konum').setTargetAtTime(Math.max(0, Math.min(1, +o.konum || 0)), t, 0.1);
    acikAyarla(true);
    return true;
  }

  SES.arac = {
    guncelle,
    durum: () => ({ hazir: !!dugum, yukleniyor, hata, tarif: tarifAd, acik, devir: Math.round(sonDevir), etkin: !!dugum && SES.secenek('motorModeli') }),
    dugum: () => dugum,
  };
})(window);
