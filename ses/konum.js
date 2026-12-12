// Konumsal ses (docs/tasarim/ses-plani.md, S3): dinleyici, konumlu kaynak (PannerNode + hava emilimi + Doppler),
// konumlu tek seferlik sesler ve ses tavanı. Oyunun global değişkenlerini okumaz; koordinatlar Web Audio düzenindedir
// (y yukarı). Oyun koordinatını (x, y, yükseklik) çevirmek ses/baglanti.js'in işidir. Bağımlılık: ses/cekirdek.js, ses/hesap.js.
(function (kok) {
  'use strict';
  const SES = kok.SES, H = kok.SES_HESAP;
  let kalite = 1, tavan = H.sesTavani(1), dp = [0, 0, 0], tekSayi = 0, atlanan = 0;
  // Engelleme sorgusu (dinleyici, kaynak) → 0..1; dünyayı bilen uyarlayıcı (ses/baglanti.js) kurar. Kaynak başına 5 Hz'de sorulur.
  let engelSorgu = null, engelSayi = 0;
  const ENGEL_ARALIK = 0.2;

  const ayarla = (p, v, t, tau = 0.03) => { if (p) p.setTargetAtTime(v, t, tau); };

  function dinleyici(x, y, z, fx, fy, fz) {
    const a = SES.baglam(); if (!a) return;
    const L = a.listener, t = a.currentTime; dp = [x, y, z];
    if (L.positionX) {
      ayarla(L.positionX, x, t, 0.02); ayarla(L.positionY, y, t, 0.02); ayarla(L.positionZ, z, t, 0.02);
      ayarla(L.forwardX, fx, t, 0.02); ayarla(L.forwardY, fy, t, 0.02); ayarla(L.forwardZ, fz, t, 0.02);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(x, y, z); L.setOrientation(fx, fy, fz, 0, 1, 0); }
  }

  // Konumlu kaynak: giris → hava (alçak geçiren) → engel (kazanç) → panner → bus. Sürekli sesler (siren, pervane, vapur) bunu tutar.
  // Hava süzgecinin kesimi mesafenin (hava emilimi) ve engelin (bina arkası) düşüğüdür.
  class Kaynak {
    constructor(o = {}) {
      const a = SES.baglam(); this.a = a;
      this.giris = a.createGain();
      this.hava = a.createBiquadFilter(); this.hava.type = 'lowpass'; this.hava.frequency.value = 20000; this.hava.Q.value = 0.5;
      this.p = a.createPanner(); this.p.panningModel = tavan.panlama; this.p.distanceModel = 'inverse';
      this.p.refDistance = o.ref || 10; this.p.maxDistance = o.max || 2000; this.p.rolloffFactor = o.rolloff || 1;
      this.engelG = a.createGain();
      this.giris.connect(this.hava); this.hava.connect(this.engelG); this.engelG.connect(this.p); this.p.connect(SES.bus(o.bus || 'dunya'));
      this.d = null; this.tOnce = 0; this.oran = 1; this.ilk = true; this.engel = 0; this.engelT = -1;
    }
    // Konumu günceller; Doppler oranını (this.oran) yumuşatarak hesaplar ve döndürür.
    konum(x, y, z) {
      const t = this.a.currentTime, d = Math.hypot(x - dp[0], y - dp[1], z - dp[2]), ani = performance.now() / 1000;
      if (this.p.panningModel !== tavan.panlama) this.p.panningModel = tavan.panlama;
      if (this.p.positionX) {
        if (this.ilk) { this.p.positionX.value = x; this.p.positionY.value = y; this.p.positionZ.value = z; }
        else { ayarla(this.p.positionX, x, t, 0.02); ayarla(this.p.positionY, y, t, 0.02); ayarla(this.p.positionZ, z, t, 0.02); }
      } else this.p.setPosition(x, y, z);
      const ilk = this.ilk;
      if (!tavan.engel || !engelSorgu) this.engel = 0;
      else if (ilk || ani - this.engelT >= ENGEL_ARALIK) {
        this.engelT = ani; engelSayi++;
        try { this.engel = Math.max(0, Math.min(1, +engelSorgu(dp, [x, y, z]) || 0)); } catch (e) { this.engel = 0; }
      }
      const E = H.engelEtkisi(this.engel), kesim = Math.min(H.havaKesimi(d), E.kesim);
      if (ilk) { this.hava.frequency.value = kesim; this.engelG.gain.value = E.kazanc; }
      else { ayarla(this.hava.frequency, kesim, t, 0.08); ayarla(this.engelG.gain, E.kazanc, t, 0.12); }
      if (this.d !== null && ani - this.tOnce > 0.005 && ani - this.tOnce < 0.5) {
        const hedef = H.dopplerOrani((d - this.d) / (ani - this.tOnce));
        this.oran += (hedef - this.oran) * 0.2;
      }
      this.d = d; this.tOnce = ani; this.ilk = false; return this.oran;
    }
    mesafe() { return this.d === null ? Infinity : this.d; }
    kapat() { try { this.giris.disconnect(); this.hava.disconnect(); this.engelG.disconnect(); this.p.disconnect(); } catch (e) {} }
  }

  // Konumlu tek seferlik ses: kur(hedef) sesi hedef düğüme bağlar (tone/noise'a bus yerine hedef verilir).
  // Tavan doluysa ses çalmaz (o kadar çok şey aynı anda patlarken birini duymamak fark edilmez; işlemci korunur).
  function tekSefer(x, y, z, kur, o = {}) {
    const a = SES.baglam(); if (!a) return false;
    if (tekSayi >= tavan.tekSefer) { atlanan++; return false; }
    const k = new Kaynak({ ref: o.ref || 8, max: o.max, rolloff: o.rolloff, bus: o.bus || 'efekt' });
    k.konum(x, y, z); tekSayi++;
    try { kur(k.giris, a); } catch (e) { console.error(e); }
    setTimeout(() => { k.kapat(); tekSayi--; }, ((o.sure || 1) + 0.3) * 1000);
    return true;
  }

  SES.konum = {
    Kaynak, dinleyici, tekSefer,
    engel(fn) { engelSorgu = typeof fn === 'function' ? fn : null; },
    kalite(k) { if (k !== kalite) { kalite = k; tavan = H.sesTavani(k); } return tavan; },
    tavan: () => tavan,
    durum: () => ({ kalite, tavan, tekSefer: tekSayi, atlanan, engelSorgusu: engelSayi, dinleyici: dp.map(v => Math.round(v)) }),
  };
})(window);
