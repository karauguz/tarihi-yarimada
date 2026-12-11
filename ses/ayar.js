// Ses ayarları (docs/tasarim/ses-plani.md, S2): menüde SES sekmesi ve ayarın bu cihaza kaydı.
// Oyunun menü altyapısına (HOOK.tabs, ACTS, openMenu, scrEl) bağlıdır; ana betikten sonra yüklenir.
// Ayar oyuncu kaydına değil cihaza yazılır (GÖRÜNTÜ ayarı gibi): istanbulmaca_ses.
(function () {
  'use strict';
  const KEY = 'istanbulmaca_ses', H = window.SES_HESAP;

  // açılışta kayıtlı ayarı uygula (bozuksa varsayılan)
  try { const k = JSON.parse(localStorage.getItem(KEY) || 'null'); if (k) SES.ayarla(H.ayarTemizle(k)); } catch (e) {}
  const kaydet = () => { try { localStorage.setItem(KEY, JSON.stringify(SES.ayar())); } catch (e) {} };

  function degistir(yeni) { SES.ayarla(yeni); kaydet(); }

  // Menüde gösterilen kanallar (ana en üstte). Kaydırıcı 0..100.
  const KANALLAR = ['ana', 'arac', 'efekt', 'dunya', 'ortam', 'radyo', 'muzik', 'konusma', 'arayuz'];
  const ACIKLAMA = {
    ana: 'Bütün sesler', arac: 'Motor, lastik, korna', efekt: 'Silah, vuruş, çarpma', dunya: 'Siren, trafik, helikopter, vapur',
    ortam: 'Şehir, deniz, martılar', radyo: 'Araç radyosu', muzik: 'Kovalamaca ve sahne müziği', konusma: 'Sahne seslendirmesi', arayuz: 'Para, görev ve menü sesleri',
  };

  HOOK.tabs.push(['ses', 'SES']);
  HOOK.tab.ses = () => {
    const a = SES.ayar(), row = (x, y) => `<div class="row"><span>${x}</span><span>${y}</span></div>`;
    const etiket = ad => (H.BUSLAR.find(b => b.ad === ad) || {}).etiket || ad;
    const iki = (act, acik, evet, hayir) => `<button class="btn ${acik ? '' : 'dark'}" data-act="${act}" data-v="1" aria-pressed="${acik}">${evet}</button>` +
      `<button class="btn ${acik ? 'dark' : ''}" data-act="${act}" data-v="0" aria-pressed="${!acik}">${hayir}</button>`;
    let h = '';
    for (const ad of KANALLAR) {
      const v = Math.round(a.seviye[ad] * 100);
      h += row(`<b>${etiket(ad)}</b><br><small style="color:#aab">${ACIKLAMA[ad]}</small>`,
        `<input type="range" min="0" max="100" step="1" value="${v}" data-ses-seviye="${ad}" aria-label="${etiket(ad)} ses seviyesi" style="width:180px;accent-color:#ffd84a;vertical-align:middle">` +
        ` <output data-ses-deger="${ad}" style="display:inline-block;width:40px;text-align:right">${v}%</output>`);
    }
    h += row('<b>Ses</b><br><small style="color:#aab">KAPALI bütün sesleri susturur; seviyeler korunur.</small>', iki('sesAcik', !a.sessiz, 'AÇIK', 'KAPALI'));
    h += row('<b>Arka planda sustur</b><br><small style="color:#aab">Başka sekmeye ya da uygulamaya geçince ses durur.</small>', iki('sesArka', a.arkaPlanSustur, 'EVET', 'HAYIR'));
    h += row('<b>Kovalamaca müziği</b><br><small style="color:#aab">Polis peşine düşünce çalan şarkı.</small>', iki('sesKova', a.kovalamacaMuzigi, 'AÇIK', 'KAPALI'));
    h += row('<b>Motor sesi</b><br><small style="color:#aab">Fiziksel model her aracın motorunu silindir, egzoz ve susturucusundan hesaplar.</small>',
      iki('sesMotor', a.motorModeli, 'FİZİKSEL MODEL', 'ESKİ SENTEZ'));
    if (SES.durum().baglam === 'yok') h += '<p style="color:#aab;font-size:13px">Ses, oyunda ilk tuşa ya da dokunuşa basınca açılır.</p>';
    return h;
  };
  const evet = b => b.dataset.v === '1';
  ACTS.sesAcik = b => { degistir({ sessiz: !evet(b) }); openMenu('ses'); };
  ACTS.sesArka = b => { degistir({ arkaPlanSustur: evet(b) }); openMenu('ses'); };
  ACTS.sesKova = b => { degistir({ kovalamacaMuzigi: evet(b) }); openMenu('ses'); };
  ACTS.sesMotor = b => { degistir({ motorModeli: evet(b) }); openMenu('ses'); };

  // kaydırıcılar: sürüklerken anında uygulanır (menü yeniden çizilmez, kaydırıcı elden kaçmaz)
  scrEl.addEventListener('input', e => {
    const k = e.target && e.target.dataset && e.target.dataset.sesSeviye; if (!k) return;
    const v = Math.max(0, Math.min(100, +e.target.value || 0));
    degistir({ seviye: { [k]: v / 100 } });
    const o = scrEl.querySelector(`[data-ses-deger="${k}"]`); if (o) o.textContent = v + '%';
  });

  window.SES_AYAR = { KEY, kaydet };
})();
