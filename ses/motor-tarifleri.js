// Motor tarifleri (docs/tasarim/ses-plani.md, S5): fiziksel motor modelinin (ses/arac-islemci.js) parametreleri ve
// oyundaki her araç modelinin hangi motoru kullandığı. Saf veri ve işlev; tarayıcıda window.SES_MOTOR'u kurar,
// Node'da module.exports ile yüklenir (tools/test/ses.js). Dinleme sayfası (tools/ses/motor-deneme.html) da bunu okur.
//
// Alanlar: silindir, atesleme (çevrimdeki ateşleme anları, 0..1), bank (silindirin bağlı olduğu toplayıcı 0/1),
// manifoldOran (silindir başına manifold boyu çarpanı), rolanti/kesme (d/dk), boru boyları (m) ve yansımaları,
// darbe (darbenin çevrimdeki payı), türbülans, düzensizlik, dalgalanma, patlama, susturucu (Hz), oda, açık egzoz,
// gövde ve blok rezonansı, emme, mekanik, dizel, turbo, kazanç. elektrik: true ise yanma yok (kutup: kutup çifti).
// sinif: dinleme sayfasındaki sürüş simülasyonu ve bugünkü sentezle karşılaştırma için.
(function (kok) {
  'use strict';
  const esit = n => Array.from({ length: n }, (_, i) => i / n);
  const tekBank = n => Array(n).fill(0);
  const ciftBank = n => Array.from({ length: n }, (_, i) => i % 2);
  const ORTAK = { turbulans: 0.35, dalgalanma: 0.3, dagilim: 0.35, govde: 0.5, blokHz: 95, dizel: 0, turbo: 0, elektrik: false };
  const t = o => Object.assign({}, ORTAK, o);

  const TARIFLER = {
    binek: t({ ad: 'Binek · 4 silindir sıralı benzinli', sinif: 'binek', silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 850, kesme: 6500, manifold: 0.45, manifoldYansima: -0.45, toplayici: 0.3, toplayiciYansima: 0.3, ana: 2.2, anaYansima: -0.55, borusonum: 0.55,
      darbe: 0.12, rolantiYuk: 0.25, duzensiz: 0.08, patlama: 0.08, susturucu: 900, oda: 0.25, acikEgzoz: 0.08, emme: 0.4, mekanik: 0.25, kazanc: 1 }),
    eski4: t({ ad: 'Klasik · 4 silindir karbüratörlü (Şahin, 124, Toros)', sinif: 'binek', silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 900, kesme: 5800, manifold: 0.5, manifoldYansima: -0.45, toplayici: 0.32, toplayiciYansima: 0.3, ana: 2.3, anaYansima: -0.55, borusonum: 0.5,
      darbe: 0.14, rolantiYuk: 0.3, duzensiz: 0.15, dalgalanma: 0.55, patlama: 0.15, susturucu: 750, oda: 0.35, acikEgzoz: 0.12, emme: 0.5, mekanik: 0.4, govde: 0.6, blokHz: 88, kazanc: 1 }),
    spor: t({ ad: 'Spor · 4 silindir turbo', sinif: 'spor', silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 950, kesme: 7400, manifold: 0.38, manifoldYansima: -0.5, toplayici: 0.25, toplayiciYansima: 0.35, ana: 1.8, anaYansima: -0.6, borusonum: 0.6,
      darbe: 0.11, rolantiYuk: 0.22, duzensiz: 0.07, patlama: 0.5, susturucu: 1600, oda: 0.3, acikEgzoz: 0.3, emme: 0.55, mekanik: 0.25, turbo: 0.8, kazanc: 1 }),
    klasikSpor: t({ ad: 'Klasik spor · 4 silindir, açık egzoz (STC)', sinif: 'spor', silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 950, kesme: 6800, manifold: 0.42, manifoldYansima: -0.5, toplayici: 0.28, toplayiciYansima: 0.35, ana: 1.9, anaYansima: -0.6, borusonum: 0.6,
      darbe: 0.12, rolantiYuk: 0.28, duzensiz: 0.11, patlama: 0.45, susturucu: 1500, oda: 0.25, acikEgzoz: 0.4, emme: 0.65, mekanik: 0.3, kazanc: 0.9 }),
    boxer: t({ ad: 'Boxer · 4 silindir, eşit olmayan manifold', sinif: 'spor', silindir: 4, atesleme: esit(4), bank: [0, 1, 0, 1], manifoldOran: [1, 1.7, 1.25, 0.8],
      rolanti: 800, kesme: 7000, manifold: 0.5, manifoldYansima: -0.5, toplayici: 0.3, toplayiciYansima: 0.35, ana: 2, anaYansima: -0.55, borusonum: 0.55,
      darbe: 0.13, rolantiYuk: 0.25, duzensiz: 0.1, patlama: 0.3, susturucu: 1100, oda: 0.3, acikEgzoz: 0.2, emme: 0.45, mekanik: 0.2, turbo: 0.5, govde: 0.55, blokHz: 85, kazanc: 0.8 }),
    boxer6: t({ ad: 'Boxer 6 turbo (9-Bir-Bir)', sinif: 'super', silindir: 6, atesleme: esit(6), bank: ciftBank(6), manifoldOran: [1, 1.15, 0.9, 1.1, 0.95, 1.05],
      rolanti: 850, kesme: 7200, manifold: 0.42, manifoldYansima: -0.5, toplayici: 0.3, toplayiciYansima: 0.35, ana: 1.9, anaYansima: -0.55, borusonum: 0.55,
      darbe: 0.11, rolantiYuk: 0.24, duzensiz: 0.07, patlama: 0.35, susturucu: 1300, oda: 0.3, acikEgzoz: 0.22, emme: 0.5, mekanik: 0.3, turbo: 0.85, govde: 0.5, blokHz: 90, kazanc: 1.1 }),
    sira6: t({ ad: 'Sıralı 6 (124 Kasa)', sinif: 'binek', silindir: 6, atesleme: esit(6), bank: ciftBank(6),
      rolanti: 700, kesme: 6300, manifold: 0.5, manifoldYansima: -0.45, toplayici: 0.35, toplayiciYansima: 0.3, ana: 2.6, anaYansima: -0.55, borusonum: 0.5,
      darbe: 0.11, rolantiYuk: 0.25, duzensiz: 0.05, patlama: 0.05, susturucu: 800, oda: 0.3, acikEgzoz: 0.06, emme: 0.4, mekanik: 0.25, govde: 0.55, blokHz: 80, kazanc: 1.2 }),
    v6: t({ ad: 'V6 turbo (A-Altı)', sinif: 'spor', silindir: 6, atesleme: esit(6), bank: ciftBank(6),
      rolanti: 750, kesme: 6800, manifold: 0.42, manifoldYansima: -0.45, toplayici: 0.32, toplayiciYansima: 0.35, ana: 2.4, anaYansima: -0.55, borusonum: 0.55,
      darbe: 0.11, rolantiYuk: 0.24, duzensiz: 0.06, patlama: 0.2, susturucu: 1000, oda: 0.3, acikEgzoz: 0.12, emme: 0.45, mekanik: 0.25, turbo: 0.5, govde: 0.5, blokHz: 85, kazanc: 1.2 }),
    v8: t({ ad: 'Kas · V8 çapraz krank', sinif: 'super', silindir: 8, atesleme: esit(8), bank: [0, 1, 1, 0, 1, 0, 1, 0],
      rolanti: 700, kesme: 6800, manifold: 0.55, manifoldYansima: -0.45, toplayici: 0.4, toplayiciYansima: 0.35, ana: 2.6, anaYansima: -0.55, borusonum: 0.5,
      darbe: 0.1, rolantiYuk: 0.3, duzensiz: 0.1, patlama: 0.45, susturucu: 750, oda: 0.3, acikEgzoz: 0.22, emme: 0.35, mekanik: 0.2, govde: 0.65, blokHz: 75, kazanc: 1.6 }),
    v8duz: t({ ad: 'Süper · V8 düz krank, çift turbo (F8)', sinif: 'super', silindir: 8, atesleme: esit(8), bank: ciftBank(8),
      rolanti: 1000, kesme: 8000, manifold: 0.36, manifoldYansima: -0.5, toplayici: 0.26, toplayiciYansima: 0.4, ana: 1.7, anaYansima: -0.6, borusonum: 0.6,
      darbe: 0.09, rolantiYuk: 0.22, duzensiz: 0.05, patlama: 0.4, susturucu: 2000, oda: 0.2, acikEgzoz: 0.35, emme: 0.5, mekanik: 0.3, turbo: 0.6, govde: 0.45, blokHz: 110, kazanc: 1.3 }),
    v12: t({ ad: 'Süper · V12 yüksek devir', sinif: 'super', silindir: 12, atesleme: esit(12), bank: ciftBank(12),
      rolanti: 1000, kesme: 9000, manifold: 0.32, manifoldYansima: -0.5, toplayici: 0.22, toplayiciYansima: 0.4, ana: 1.6, anaYansima: -0.6, borusonum: 0.6,
      darbe: 0.09, rolantiYuk: 0.22, duzensiz: 0.05, patlama: 0.35, susturucu: 2200, oda: 0.2, acikEgzoz: 0.35, emme: 0.5, mekanik: 0.3, govde: 0.4, blokHz: 115, kazanc: 2.2 }),
    w16: t({ ad: 'Hiper · W16 dört turbo (12 silindirle yaklaşık)', sinif: 'super', silindir: 12, atesleme: esit(12), bank: ciftBank(12),
      rolanti: 750, kesme: 6700, manifold: 0.4, manifoldYansima: -0.45, toplayici: 0.3, toplayiciYansima: 0.35, ana: 2.2, anaYansima: -0.55, borusonum: 0.5,
      darbe: 0.1, rolantiYuk: 0.26, duzensiz: 0.05, patlama: 0.15, susturucu: 900, oda: 0.35, acikEgzoz: 0.12, emme: 0.6, mekanik: 0.3, turbo: 1, govde: 0.6, blokHz: 70, kazanc: 1.8 }),
    dizel: t({ ad: 'Otobüs · 6 silindir dizel turbo', sinif: 'otobus', silindir: 6, atesleme: esit(6), bank: ciftBank(6),
      rolanti: 600, kesme: 2600, manifold: 0.8, manifoldYansima: -0.4, toplayici: 0.5, toplayiciYansima: 0.3, ana: 3.6, anaYansima: -0.5, borusonum: 0.45,
      darbe: 0.2, turbulans: 0.5, rolantiYuk: 0.35, duzensiz: 0.09, patlama: 0, susturucu: 420, oda: 0.4, acikEgzoz: 0.04, emme: 0.3, mekanik: 0.45, dizel: 0.8, turbo: 0.45, govde: 0.85, blokHz: 60, kazanc: 0.9 }),
    dizelVan: t({ ad: 'Hafif ticari · 4 silindir dizel (Doblu, Tranzit)', sinif: 'binek', silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 800, kesme: 4600, manifold: 0.55, manifoldYansima: -0.45, toplayici: 0.35, toplayiciYansima: 0.3, ana: 2.6, anaYansima: -0.5, borusonum: 0.45,
      darbe: 0.17, turbulans: 0.45, rolantiYuk: 0.32, duzensiz: 0.08, patlama: 0, susturucu: 600, oda: 0.35, acikEgzoz: 0.05, emme: 0.35, mekanik: 0.4, dizel: 0.6, turbo: 0.4, govde: 0.7, blokHz: 70, kazanc: 0.9 }),
    vtwin: t({ ad: 'Motosiklet · 45° V-twin', sinif: 'moto', silindir: 2, atesleme: [0, 0.4375], bank: tekBank(2),
      rolanti: 950, kesme: 6000, manifold: 0.5, manifoldYansima: -0.5, toplayici: 0.25, toplayiciYansima: 0.3, ana: 1, anaYansima: -0.6, borusonum: 0.55,
      darbe: 0.1, turbulans: 0.45, rolantiYuk: 0.3, duzensiz: 0.16, patlama: 0.4, susturucu: 1300, oda: 0.2, acikEgzoz: 0.35, emme: 0.45, mekanik: 0.3, govde: 0.4, blokHz: 110, kazanc: 0.65 }),
    moto4: t({ ad: 'Motosiklet · 4 silindir spor', sinif: 'moto', silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 1300, kesme: 13000, manifold: 0.3, manifoldYansima: -0.5, toplayici: 0.2, toplayiciYansima: 0.35, ana: 0.7, anaYansima: -0.6, borusonum: 0.6,
      darbe: 0.1, rolantiYuk: 0.22, duzensiz: 0.06, patlama: 0.3, susturucu: 2600, oda: 0.2, acikEgzoz: 0.3, emme: 0.6, mekanik: 0.3, govde: 0.25, blokHz: 140, kazanc: 0.8 }),
    tek: t({ ad: 'Kurye motoru · tek silindir', sinif: 'moto', silindir: 1, atesleme: [0], bank: [0],
      rolanti: 1500, kesme: 9000, manifold: 0.35, manifoldYansima: -0.5, toplayici: 0.1, toplayiciYansima: 0.2, ana: 0.6, anaYansima: -0.55, borusonum: 0.55,
      darbe: 0.12, turbulans: 0.45, rolantiYuk: 0.3, duzensiz: 0.12, patlama: 0.15, susturucu: 1500, oda: 0.25, acikEgzoz: 0.15, emme: 0.5, mekanik: 0.4, govde: 0.25, blokHz: 140, kazanc: 0.55 }),
    elektrik: t({ ad: 'Elektrikli (Tokk)', sinif: 'binek', elektrik: true, kutup: 4, silindir: 4, atesleme: esit(4), bank: tekBank(4),
      rolanti: 0, kesme: 15000, manifold: 0.45, manifoldYansima: 0, toplayici: 0.3, toplayiciYansima: 0, ana: 2, anaYansima: 0, borusonum: 0.5,
      darbe: 0.12, rolantiYuk: 0, duzensiz: 0, patlama: 0, susturucu: 900, oda: 0, acikEgzoz: 0, emme: 0, mekanik: 0.5, kazanc: 0.4 })   // elektrikli araç sessizdir: yanmalı motorların yarısından az,
  };

  // Oyundaki araç modelleri (index.html MODELS anahtarları) → motor tarifi. Yeni model eklenince buraya da eklenir;
  // unutulursa gövde tipinden (GOVDE) tahmin edilir. tools/test/ses.js her modelin bir tarifi olduğunu denetler.
  const MODEL = {
    egea: 'binek', taxi: 'binek', police: 'binek',
    dogan: 'eski4', korola: 'eski4', klio: 'eski4', megan: 'eski4', anatol: 'eski4',
    pasat: 'elektrik', doblu: 'dizelVan', dolmus: 'dizelVan', bus: 'dizel',
    m3: 'klasikSpor', merso: 'sira6', bemve: 'v8', avdi: 'v6', porsa: 'boxer6', ferro: 'v8duz', lambo: 'v12', bugi: 'w16',
    spor: 'moto4', skuter: 'tek', kruvazor: 'vtwin', kurye: 'tek',
  };
  const GOVDE = { sedan: 'binek', hatch: 'binek', box: 'eski4', sport: 'spor', super: 'v8', coupe: 'v8', bus: 'dizel', minibus: 'dizelVan', van: 'dizelVan', moto: 'moto4', scooter: 'tek' };

  // Araç modeli anahtarı ve model nesnesinden tarif adı.
  function tarifAdi(mk, m) {
    if (mk && MODEL[mk]) return MODEL[mk];
    const g = m && GOVDE[m.body]; if (g) return g;
    return m && m.type === 'moto' ? 'moto4' : 'binek';
  }

  // Devir oranı (0 = rölanti, 1 = vites değiştirme noktası, kesicinin hemen altı) → d/dk.
  function devir(tarif, oran) {
    const o = Math.max(0, Math.min(1.05, +oran || 0));
    return tarif.rolanti + o * (tarif.kesme * 0.96 - tarif.rolanti);
  }

  const M = { TARIFLER, MODEL, GOVDE, tarifAdi, devir };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else kok.SES_MOTOR = M;
})(typeof window !== 'undefined' ? window : globalThis);
