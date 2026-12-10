// Sunucu mantığı, bellekteki bir depoyla: deno test supabase/functions/kahve/islem_test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { isle, K, type Depo } from './islem.ts';

function bellek(): Depo & { gizli: Map<string, { veri: unknown; surum: number }>; el: Map<string, { masa: string; koltuk: number; el: unknown }>; carpis: number } {
  const gizli = new Map<string, { veri: unknown; surum: number }>(), el = new Map<string, { masa: string; koltuk: number; el: unknown }>();
  for (const [o, i] of [['tavla', 1], ['batak', 1], ['okey', 1]] as const) { const id = `balat-${o}-${i}`; gizli.set(id, { veri: K.masaYeni(id, o), surum: 0 }); }
  const d = {
    gizli, el, carpis: 0,
    async oku(id: string) { const x = gizli.get(id); return x ? structuredClone(x) : null; },
    async kaydet(id: string, surum: number, veri: unknown, _g: unknown, eller: { user_id: string; koltuk: number; el: unknown }[]) {
      if (d.carpis > 0) { d.carpis--; gizli.get(id)!.surum++; return false; }   // arada başka istek yazmış gibi
      const x = gizli.get(id)!; if (x.surum !== surum) return false;
      for (const e of eller) { const v = el.get(e.user_id); if (v && v.masa !== id) throw new Error('duplicate key value violates unique constraint "kahve_el_tek_masa"'); }
      x.veri = structuredClone(veri); x.surum = surum + 1;
      for (const [u, v] of [...el]) if (v.masa === id && !eller.some((e) => e.user_id === u)) el.delete(u);
      for (const e of eller) el.set(e.user_id, { masa: id, koltuk: e.koltuk, el: e.el });
      return true;
    },
    async oturdugu(uid: string) { return el.get(uid)?.masa ?? null; },
    async ad(uid: string) { return uid === 'a' ? 'Ayşe' : 'Burak'; },
  };
  return d;
}

Deno.test('iki oyuncu tavla masasına oturunca oyun kendiliğinden başlar', async () => {
  const d = bellek();
  let r = await isle(d, 'a', { islem: 'otur', masa: 'balat-tavla-1', koltuk: 0 });
  assert(r.ok, r.hata); assertEquals(r.masa.durum, 'bekliyor'); assertEquals(r.koltuk, 0); assertEquals(r.el, null);
  r = await isle(d, 'b', { islem: 'otur', masa: 'balat-tavla-1', koltuk: 0 });
  assertEquals(r.ok, false);   // dolu sandalye
  r = await isle(d, 'b', { islem: 'otur', masa: 'balat-tavla-1', koltuk: 1 });
  assert(r.ok, r.hata); assertEquals(r.masa.durum, 'oyun'); assert(r.el);
  assertEquals(r.masa.koltuk.map((o: { ad: string }) => o.ad), ['Ayşe', 'Burak']);
  // açılış zarı atıldı; sıradaki zar atar, öbürü atamaz
  const sira = r.masa.oyunu.sira, kim = sira === 0 ? 'a' : 'b', obur = sira === 0 ? 'b' : 'a';
  assertEquals((await isle(d, obur, { islem: 'hamle', masa: 'balat-tavla-1', h: { t: 'zar' } })).hata, 'Sıra sende değil.');
  const z = await isle(d, kim, { islem: 'hamle', masa: 'balat-tavla-1', h: { t: 'zar' } });
  assert(z.ok || z.hata, 'cevap');
});

Deno.test('gizli bilgi sızmaz: masa görünümünde el yok, herkes yalnız kendi elini alır', async () => {
  const d = bellek();
  await isle(d, 'a', { islem: 'otur', masa: 'balat-okey-1', koltuk: 0 });
  const r = await isle(d, 'a', { islem: 'cirak', masa: 'balat-okey-1' });
  assert(r.ok, r.hata); assertEquals(r.masa.durum, 'oyun');
  const o = r.masa.oyunu, s = JSON.stringify(r.masa);
  assertEquals(o.elim, null); assertEquals(typeof o.deste, 'number'); assertEquals('r' in o, false); assertEquals('eller' in o, false);
  assert(!/"_o"/.test(s), 'masa görünümünde gizli olay alanı');
  assert(Array.isArray(r.el.elim) && r.el.elim.length >= 21, 'kendi eli');
  assertEquals([...d.el.keys()], ['a']);   // botların el satırı yok
});

Deno.test('başka masaya oturan eski masadan kalkar; zaman ve sürüm çakışması', async () => {
  const d = bellek();
  await isle(d, 'a', { islem: 'otur', masa: 'balat-tavla-1', koltuk: 0 });
  const r = await isle(d, 'a', { islem: 'otur', masa: 'balat-batak-1', koltuk: 2 });
  assert(r.ok, r.hata); assertEquals(d.el.get('a')?.masa, 'balat-batak-1');
  assertEquals((d.gizli.get('balat-tavla-1')!.veri as { koltuk: unknown[] }).koltuk, [null, null]);
  await isle(d, 'a', { islem: 'cirak', masa: 'balat-batak-1' });
  // botların sırası: zaman dolunca tek tek oynanır
  const m = d.gizli.get('balat-batak-1')!.veri as { bitis: number; st: { sira: number } };
  m.bitis = 0;
  d.carpis = 2;   // iki kez sürüm tutmasın: yeniden denemeli
  const z = await isle(d, 'a', { islem: 'zaman', masa: 'balat-batak-1' });
  assertEquals(z.simdi > 0, true);
  assertEquals((await isle(d, 'x', { islem: 'zaman', masa: 'balat-batak-1' })).hata, 'Masada değilsin.');
  assertEquals((await isle(d, 'a', { islem: 'sil', masa: 'balat-batak-1' })).ok, false);
  assertEquals((await isle(d, 'a', { islem: 'otur', masa: "x'; drop", koltuk: 0 })).hata, 'Böyle bir masa yok.');
});

Deno.test('kalkan oyuncunun yerine çırak oynar, insan kalmayınca masa dağılır', async () => {
  const d = bellek();
  await isle(d, 'a', { islem: 'otur', masa: 'balat-tavla-1', koltuk: 0 });
  await isle(d, 'b', { islem: 'otur', masa: 'balat-tavla-1', koltuk: 1 });
  let r = await isle(d, 'a', { islem: 'kalk', masa: 'balat-tavla-1' });
  assert(r.ok); assertEquals(r.masa.koltuk[0].bot, true); assertEquals(r.masa.durum, 'oyun'); assertEquals(r.koltuk, null);
  assertEquals(d.el.has('a'), false);
  r = await isle(d, 'b', { islem: 'kalk', masa: 'balat-tavla-1' });
  assertEquals(r.masa.durum, 'bos'); assertEquals(d.el.size, 0);
});
