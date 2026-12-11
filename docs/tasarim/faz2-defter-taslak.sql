-- Faz 2 TASLAĞI: çift kayıtlı para defteri (docs/tasarim/faz2-ekonomi-otoritesi.md)
-- DURUM: taslak, DENENMEDİ, UYGULANMAZ. Bilerek supabase/migrations/ dışında durur: `supabase db push` bunu görmez.
-- Migration'a taşınmadan önce PGlite testi (tools/test/sunucu.mjs, Faz 2) ve ayrı onay gerekir.
-- Mevcut tablolara (kasa, esyalar, saves) dokunmaz; ilk aşama gölge kiptir.

-- ---------------------------------------------------------------- hesaplar
create table public.hesaplar (
  hid bigint generated always as identity primary key,
  sahip_tur text not null check (sahip_tur in ('oyuncu', 'sistem', 'isletme', 'sirket')),
  sahip_id uuid,                                  -- sistem hesaplarında null
  tur text not null,                              -- oyuncu: 'cuzdan' | 'kasa'; sistem: 'kaynak:balik', 'batak:tunel' …
  para_birimi text not null default 'TRY',
  bakiye bigint not null default 0,               -- kuruş; defterden yeniden hesaplanabilir önbellek
  created_at timestamptz not null default now(),
  unique nulls not distinct (sahip_tur, sahip_id, tur, para_birimi),   -- sistem hesaplarında sahip_id null: PG15+
  check (sahip_tur = 'sistem' or bakiye >= 0),
  check ((sahip_tur = 'sistem') = (sahip_id is null))
);
alter table public.hesaplar enable row level security;
create policy "kendi hesaplarını gör" on public.hesaplar for select to authenticated
  using (sahip_tur = 'oyuncu' and (select auth.uid()) = sahip_id);

-- ---------------------------------------------------------------- işlemler ve defter satırları
create table public.islemler (
  iid bigint generated always as identity primary key,
  tur text not null check (tur ~ '^[a-z_:]{3,48}$'),   -- 'is_odemesi', 'balik_satisi', 'tunel_ucreti', 'acilis' …
  aciklama text check (char_length(aciklama) <= 120),
  idem_anahtar text not null unique check (char_length(idem_anahtar) between 8 and 80),
  olusturan uuid,                                       -- isteği yapan oyuncu; sistem işlerinde null
  created_at timestamptz not null default now()
);
create table public.defter (
  id bigint generated always as identity primary key,
  iid bigint not null references public.islemler (iid),
  hid bigint not null references public.hesaplar (hid),
  tutar bigint not null check (tutar <> 0)
);
create index defter_hid on public.defter (hid, id);
alter table public.islemler enable row level security;
alter table public.defter enable row level security;
-- Oyuncu kendi hesabının satırlarını görebilir; hiçbir rol doğrudan yazamaz.
create policy "kendi defter satırlarını gör" on public.defter for select to authenticated
  using (exists (select 1 from public.hesaplar h where h.hid = defter.hid and h.sahip_tur = 'oyuncu' and h.sahip_id = (select auth.uid())));
revoke insert, update, delete on public.hesaplar, public.islemler, public.defter from anon, authenticated;

-- ---------------------------------------------------------------- iç yardımcılar (istemci çağıramaz)
create function public._hesap(p_sahip_tur text, p_sahip uuid, p_tur text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  select hid into v from public.hesaplar where sahip_tur = p_sahip_tur and sahip_id is not distinct from p_sahip and tur = p_tur and para_birimi = 'TRY';
  if v is null then
    insert into public.hesaplar (sahip_tur, sahip_id, tur) values (p_sahip_tur, p_sahip, p_tur)
      on conflict (sahip_tur, sahip_id, tur, para_birimi) do nothing returning hid into v;
    if v is null then
      select hid into v from public.hesaplar where sahip_tur = p_sahip_tur and sahip_id is not distinct from p_sahip and tur = p_tur and para_birimi = 'TRY';
    end if;
  end if;
  return v;
end $$;

-- Her para hareketinin tek kapısı. kalemler: [{"hid": 12, "tutar": -500}, {"hid": 3, "tutar": 500}], toplam 0 olmalı.
-- Aynı idem_anahtar ikinci kez gelirse yeni satır yazılmaz, ilk işlemin kimliği döner (ağ tekrarı para çoğaltamaz).
-- Hesaplar kimlik sırasıyla kilitlenir (kilitlenme yarışını önler); oyuncu hesabı negatife düşerse işlem geri alınır.
create function public._defter_yaz(p_tur text, p_aciklama text, p_idem text, p_olusturan uuid, p_kalemler jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_iid bigint; v_toplam bigint; k record;
begin
  select iid into v_iid from public.islemler where idem_anahtar = p_idem;
  if v_iid is not null then return v_iid; end if;

  select coalesce(sum((e->>'tutar')::bigint), 0) into v_toplam from jsonb_array_elements(p_kalemler) e;
  if v_toplam <> 0 then raise exception 'defter: kalemlerin toplamı 0 olmalı (%)', v_toplam; end if;
  if jsonb_array_length(p_kalemler) < 2 then raise exception 'defter: en az iki kalem'; end if;

  perform 1 from public.hesaplar
    where hid in (select (e->>'hid')::bigint from jsonb_array_elements(p_kalemler) e)
    order by hid for update;

  insert into public.islemler (tur, aciklama, idem_anahtar, olusturan) values (p_tur, p_aciklama, p_idem, p_olusturan)
    returning iid into v_iid;
  for k in select (e->>'hid')::bigint as hid, (e->>'tutar')::bigint as tutar from jsonb_array_elements(p_kalemler) e loop
    insert into public.defter (iid, hid, tutar) values (v_iid, k.hid, k.tutar);
    update public.hesaplar set bakiye = bakiye + k.tutar where hid = k.hid;   -- oyuncu hesabında check (bakiye >= 0) korur
  end loop;
  return v_iid;
end $$;
revoke all on function public._hesap(text, uuid, text), public._defter_yaz(text, text, text, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- denetim görünümleri (yönetici)
-- Önbellek bakiyesi defterle uyuşmayan hesaplar (gece denetimi; boş dönmeli)
create view public.defter_tutarsiz as
  select h.hid, h.bakiye, coalesce(sum(d.tutar), 0) as defter_toplami
  from public.hesaplar h left join public.defter d on d.hid = h.hid
  group by h.hid having h.bakiye <> coalesce(sum(d.tutar), 0);
-- Günlük para arzı değişimi: kaynaklardan doğan, bataklara giden (enflasyon ölçümü)
create view public.para_akisi_gunluk as
  select date_trunc('day', i.created_at) as gun, h.tur, sum(d.tutar) as toplam
  from public.defter d join public.islemler i using (iid) join public.hesaplar h using (hid)
  where h.sahip_tur = 'sistem' group by 1, 2;
revoke all on public.defter_tutarsiz, public.para_akisi_gunluk from anon, authenticated;

-- ---------------------------------------------------------------- örnek: sunucunun ödülünü hesapladığı bir kaynak
-- Gölge kipte ilk taşınacak türlerden biri (envanter: "sunucu" satırları). Gerçek fonksiyonlar Faz 2'de,
-- ilgili mevcut fonksiyonun (ör. boss ödülü) içinden _defter_yaz çağrılarak yazılır; istemci tutar göndermez.
-- select public._defter_yaz('boss_odulu', 'Boss ödülü', 'boss:2026-12-11T14:00:' || uid,
--   null, jsonb_build_array(
--     jsonb_build_object('hid', public._hesap('sistem', null, 'kaynak:boss'), 'tutar', -odul),
--     jsonb_build_object('hid', public._hesap('oyuncu', uid, 'cuzdan'),      'tutar',  odul)));
