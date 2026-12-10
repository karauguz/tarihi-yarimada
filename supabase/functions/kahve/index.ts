// Kahvehane sunucu fonksiyonu: oturma, kalkma, hamle ve zaman aşımı. Kurallar kahve-kural.js, mantık islem.ts.
// İstemci: kahve.js (ONL arka ucu) NET.sb.functions.invoke('kahve', {body: {islem, masa, koltuk?, h?}}).
// Tablolar ve kahve_kaydet: supabase/migrations/20261210120000_kahvehane.sql
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@^2/cors';
import { isle, type Depo } from './islem.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const depo: Depo = {
  async oku(id) {
    const { data, error } = await admin.from('kahve_gizli').select('veri,surum').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? { veri: data.veri, surum: Number(data.surum) } : null;
  },
  async kaydet(id, surum, veri, gorunum, eller) {
    const { data, error } = await admin.rpc('kahve_kaydet', { p_id: id, p_surum: surum, p_veri: veri, p_gorunum: gorunum, p_eller: eller });
    if (error) throw error;
    return data === true;
  },
  async oturdugu(uid) {
    const { data, error } = await admin.from('kahve_el').select('masa_id').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    return data ? data.masa_id : null;
  },
  async ad(uid) {
    const { data } = await admin.from('profiles').select('name').eq('id', uid).maybeSingle();
    return (data && data.name) || 'Yolcu';
  },
};

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ ok: false, hata: 'Yalnız POST.' }, 405);
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u, error: ue } = await admin.auth.getUser(jwt);
  if (ue || !u?.user) return json({ ok: false, hata: 'Kahvehanede oynamak için giriş yap.' }, 401);
  let govde: unknown;
  try { govde = await req.json(); } catch { return json({ ok: false, hata: 'İstek okunamadı.' }, 400); }
  try {
    return json(await isle(depo, u.user.id, govde));
  } catch (e) {
    console.error('kahve', e);
    return json({ ok: false, hata: 'Kahvehane sunucusunda bir hata oldu.', simdi: Date.now() }, 500);
  }
});
