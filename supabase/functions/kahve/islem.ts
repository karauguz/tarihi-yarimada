// Kahvehane sunucusu: masa işlemleri. HTTP ve veritabanı index.ts'te; burası saf mantık, Deno testiyle sınanır.
// Kurallar ../_shared/kahve-kural.js'te (kök dizindeki kahve-kural.js'in birebir kopyası; tools/kahve/kural_esitle.js).
import '../_shared/kahve-kural.js';

// deno-lint-ignore no-explicit-any
type Json = any;
// deno-lint-ignore no-explicit-any
export const K: any = (globalThis as any).KAHVE_KURAL;

export interface Depo {
  /** Gizli masa durumu ve sürümü */
  oku(id: string): Promise<{ veri: Json; surum: number } | null>;
  /** Sürüm tutuyorsa yazar ve true döner; arada başkası yazdıysa false */
  kaydet(id: string, surum: number, veri: Json, gorunum: Json, eller: Json[]): Promise<boolean>;
  /** Oyuncunun oturduğu masa (yoksa null) */
  oturdugu(uid: string): Promise<string | null>;
  /** Oyuncunun profil adı */
  ad(uid: string): Promise<string>;
}

export type Cevap = { ok: boolean; hata?: string; simdi: number; masa?: Json; el?: Json; koltuk?: number | null };

const MASA = /^[a-z]{2,16}-(tavla|batak|okey)-[1-9]$/;
const ISLEM = new Set(['otur', 'kalk', 'cirak', 'hamle', 'zaman', 'nabiz', 'bak']);
const tohum = () => crypto.getRandomValues(new Uint32Array(1))[0];

// Masayı okur, işlemi uygular, sürüm tutarsa yazar; tutmazsa (aynı anda başka istek) baştan dener.
async function uygula(depo: Depo, id: string, uid: string, f: (m: Json, now: number) => Json): Promise<Cevap> {
  for (let deneme = 0; deneme < 5; deneme++) {
    const kayit = await depo.oku(id);
    if (!kayit) return { ok: false, hata: 'Böyle bir masa yok.', simdi: Date.now() };
    const m = kayit.veri, now = Date.now();
    const onceki = JSON.stringify(m);
    let r: Json;
    try { r = f(m, now) || { ok: true }; } catch (e) { console.error('kahve', id, e); return { ok: false, hata: 'Masada bir şeyler ters gitti.', simdi: now }; }
    if (JSON.stringify(m) !== onceki) {
      m.surum = kayit.surum + 1;
      const eller = m.koltuk.flatMap((o: Json, k: number) => o && !o.bot ? [{ user_id: o.id, koltuk: k, el: K.masaEl(m, k) }] : []);
      let yazdi = false;
      try { yazdi = await depo.kaydet(id, kayit.surum, m, K.masaGorunum(m), eller); }
      catch (e) {
        const msg = String((e as Error)?.message || e);
        if (/kahve_el_tek_masa|duplicate key/.test(msg)) return { ok: false, hata: 'Başka bir masada oturuyorsun.', simdi: now };
        throw e;
      }
      if (!yazdi) continue;
    }
    const k = K.masaKoltuk(m, uid);
    return { ok: !!r.ok, hata: r.hata, simdi: now, masa: K.masaGorunum(m), el: k >= 0 ? K.masaEl(m, k) : null, koltuk: k >= 0 ? k : null };
  }
  return { ok: false, hata: 'Masa çok kalabalık, bir daha dene.', simdi: Date.now() };
}

export async function isle(depo: Depo, uid: string, govde: Json): Promise<Cevap> {
  const simdi = Date.now();
  const islem = String(govde?.islem || ''), id = String(govde?.masa || '');
  if (!ISLEM.has(islem)) return { ok: false, hata: 'Bilinmeyen işlem.', simdi };
  if (!MASA.test(id)) return { ok: false, hata: 'Böyle bir masa yok.', simdi };

  switch (islem) {
    case 'bak': return uygula(depo, id, uid, (m, now) => { K.masaTemizle(m, now); return { ok: true }; });
    case 'otur': {
      const k = Number(govde.koltuk);
      if (!Number.isInteger(k) || k < 0 || k > 3) return { ok: false, hata: 'Böyle bir sandalye yok.', simdi };
      // başka masada oturuyorsa önce oradan kalkar
      const eski = await depo.oturdugu(uid);
      if (eski && eski !== id) {
        const r = await uygula(depo, eski, uid, (m, now) => K.masaKalk(m, uid, now));
        if (!r.ok) return r;
      }
      const ad = await depo.ad(uid);
      return uygula(depo, id, uid, (m, now) => { K.masaTemizle(m, now); return K.masaOtur(m, { id: uid, ad }, k, now, tohum()); });
    }
    case 'kalk': return uygula(depo, id, uid, (m, now) => K.masaKalk(m, uid, now));
    case 'cirak': return uygula(depo, id, uid, (m, now) => { K.masaTemizle(m, now); return K.masaCirak(m, uid, now, tohum()); });
    case 'nabiz': return uygula(depo, id, uid, (m, now) => { K.masaTemizle(m, now); return K.masaNabiz(m, uid, now); });
    case 'hamle': {
      const h = govde.h;
      if (!h || typeof h !== 'object' || Array.isArray(h) || JSON.stringify(h).length > 4000) return { ok: false, hata: 'Geçersiz hamle.', simdi };
      return uygula(depo, id, uid, (m, now) => K.masaHamle(m, uid, h, now));
    }
    case 'zaman':
      // sırası gelen süresinde oynamadıysa ya da sıra botta ise bir hamle oynatır; masada oturanlar çağırır
      return uygula(depo, id, uid, (m, now) => {
        if (K.masaKoltuk(m, uid) < 0) return { ok: false, hata: 'Masada değilsin.' };
        return K.masaZaman(m, now);
      });
  }
  return { ok: false, hata: 'Bilinmeyen işlem.', simdi };
}
