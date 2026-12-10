-- İstanbulmaca: kahvehane (tavla, ihaleli batak, 101 okey), gerçek oyuncularla
-- Haritada üç kahvehane var; her birinde 3 tavla, 1 batak, 2 okey masası (kahve.js'teki PLAN ile aynı olmalı).
--   * Masanın bütün durumu (destenin sırası, herkesin eli, zar tohumu) kahve_gizli'dedir; yalnız sunucu okur.
--   * Herkesin görebildiği masa görünümü (kim oturuyor, yerdeki kartlar, puanlar) kahve_masa'dadır.
--   * Her oyuncunun kendi eli kahve_el'dedir; satır güvenliği yüzünden herkes yalnız kendi satırını görür.
--   * Hamleler supabase/functions/kahve üzerinden gelir: sunucu kahve-kural.js ile hamleyi doğrular, yeni durumu
--     kahve_kaydet ile tek işlemde yazar. İstemci tablolara doğrudan yazamaz.
--   * İstemciler kahve_masa ve kahve_el değişikliklerini "kahve:<kahvehane>" özel kanalından dinler.

-- ---------------------------------------------------------------- tablolar
create table public.kahve_masa (
  id text primary key check (id ~ '^[a-z]{2,16}-(tavla|batak|okey)-[1-9]$'),
  kahve text not null check (kahve ~ '^[a-z]{2,16}$'),
  oyun text not null check (oyun in ('tavla', 'batak', 'okey')),
  gorunum jsonb not null,
  guncel timestamptz not null default now()
);
create index kahve_masa_kahve on public.kahve_masa (kahve);
alter table public.kahve_masa enable row level security;
create policy "masaları giriş yapan görür" on public.kahve_masa for select to authenticated using (true);

create table public.kahve_gizli (
  id text primary key references public.kahve_masa on delete cascade,
  veri jsonb not null,
  surum bigint not null default 0
);
alter table public.kahve_gizli enable row level security;   -- politika yok: yalnız service_role okur ve yazar

create table public.kahve_el (
  masa_id text not null references public.kahve_masa on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  koltuk smallint not null check (koltuk between 0 and 3),
  el jsonb,                    -- oyun yokken boş: oyuncu oturmuş, masa dolmayı bekliyor
  guncel timestamptz not null default now(),
  primary key (masa_id, user_id)
);
create unique index kahve_el_tek_masa on public.kahve_el (user_id);   -- bir oyuncu aynı anda tek masada oturur
alter table public.kahve_el enable row level security;
create policy "kendi elini görür" on public.kahve_el for select to authenticated using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.kahve_masa, public.kahve_el from anon, authenticated;
revoke all on public.kahve_gizli from anon, authenticated;

-- ---------------------------------------------------------------- tek işlemde kaydet (yalnız sunucu fonksiyonu çağırır)
-- p_surum masayı okurken görülen sürümdür; arada başka bir istek yazdıysa hiçbir şey değişmez ve false döner,
-- sunucu fonksiyonu masayı yeniden okuyup hamleyi baştan dener.
-- p_eller: oturan her insan için {"user_id", "koltuk", "el"}. Listede olmayanların el satırı silinir.
create function public.kahve_kaydet(p_id text, p_surum bigint, p_veri jsonb, p_gorunum jsonb, p_eller jsonb)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.kahve_gizli set veri = p_veri, surum = p_surum + 1 where id = p_id and surum = p_surum;
  if not found then return false; end if;
  update public.kahve_masa set gorunum = p_gorunum, guncel = now() where id = p_id;
  delete from public.kahve_el e where e.masa_id = p_id
     and not exists (select 1 from jsonb_array_elements(p_eller) x where (x->>'user_id')::uuid = e.user_id);
  insert into public.kahve_el (masa_id, user_id, koltuk, el, guncel)
  select p_id, (x->>'user_id')::uuid, (x->>'koltuk')::smallint, nullif(x->'el', 'null'::jsonb), now()
    from jsonb_array_elements(p_eller) x
  on conflict (masa_id, user_id) do update
     set koltuk = excluded.koltuk, el = excluded.el, guncel = excluded.guncel
   where public.kahve_el.el is distinct from excluded.el or public.kahve_el.koltuk <> excluded.koltuk;
  return true;
end $$;
revoke execute on function public.kahve_kaydet(text, bigint, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.kahve_kaydet(text, bigint, jsonb, jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------- masalar
insert into public.kahve_masa (id, kahve, oyun, gorunum)
select k || '-' || o.oyun || '-' || o.no, k, o.oyun,
       jsonb_build_object('id', k || '-' || o.oyun || '-' || o.no, 'oyun', o.oyun, 'durum', 'bos', 'bitis', 0, 'surum', 0,
                          'koltuk', to_jsonb(array_fill(null::int, array[o.n])), 'oyunu', null)
  from unnest(array['tahtakale', 'balat', 'kuledibi']) k,
       (values ('tavla', 1, 2), ('tavla', 2, 2), ('tavla', 3, 2), ('batak', 1, 4), ('okey', 1, 4), ('okey', 2, 4)) o(oyun, no, n);
insert into public.kahve_gizli (id, veri)
select m.id, jsonb_build_object('id', m.id, 'oyun', m.oyun, 'koltuk', m.gorunum->'koltuk', 'st', null, 'bitis', 0, 'surum', 0)
  from public.kahve_masa m;

-- ---------------------------------------------------------------- canlı yayın
alter publication supabase_realtime add table public.kahve_masa, public.kahve_el;
drop policy "oyun kanallarını dinle" on realtime.messages;
create policy "oyun kanallarını dinle" on realtime.messages for select to authenticated
  using ((select realtime.topic()) in ('dunya', 'sohbet', 'tablolar', 'yaris')
         or (select realtime.topic()) like 'oyuncu:%'
         or (select realtime.topic()) like 'kahve:%');
