-- Tarihi Yarımada: semt hâkimiyeti (sunucu kuralları)
-- docs/sunucu-siniri.md'deki 5. açığı kapatır:
--   * Yalnız listedeki riskli semtler alınabilir (her kimlik kabul edilmez).
--   * Semt almak için önce o semtte çete reisinin çıkmış olması gerekir (reis_cikti → semt_al, 20 sn – 10 dk arası).
--   * Bir oyuncu 10 dakikada en çok bir semt alır ve aynı anda en çok 3 semt tutar. Yeni sahibe 10 dakika koruma.
--   * Haraç oranını istemci seçemez: dakikada 2 ₺, itibar "sevilen" ise 3 ₺, "azılı" ise 1 ₺; en çok 8 saatlik birikim.
-- Sunucu dövüşü görmediği için reisin gerçekten yenildiğini bilemez; sıklık sınırları hileyi yavaşlatır, engellemez.

-- ---------------------------------------------------------------- semt listesi (mmo.js'teki ZT tablosunun aynısı)
-- 0 güvenli · 1 düşük · 2 orta · 3 yüksek risk. Güvenli semtler (risk 0) alınamaz.
alter table public.districts add column risk int not null default 1 check (risk between 0 and 3);
insert into public.districts (id, risk) values
  ('Sultanahmet', 0), ('Cankurtaran', 0), ('Sirkeci', 0), ('Eminönü', 0), ('Beyazıt', 0), ('Süleymaniye', 0),
  ('Kumkapı', 1), ('Vezneciler', 1), ('Laleli', 1), ('Aksaray', 1), ('Yenikapı', 1), ('Unkapanı', 1),
  ('Karaköy', 1), ('Galata', 1), ('Azapkapı', 1), ('Fındıkzade', 1),
  ('Fatih', 2), ('Çarşamba', 2), ('Fener', 2), ('Balat', 2), ('Ayvansaray', 2), ('Karagümrük', 2),
  ('Cerrahpaşa', 2), ('Kocamustafapaşa', 2), ('Samatya', 2), ('Tophane', 2),
  ('Kasımpaşa', 3), ('Yedikule', 3), ('Topkapı', 3), ('Edirnekapı', 3)
  on conflict (id) do update set risk = excluded.risk;
-- Listede olmayan, önceden açılmış satırlar sahipsiz bırakılır.
update public.districts set owner = null, owner_name = null, last_income = null
  where id not in (select unnest(array['Sultanahmet','Cankurtaran','Sirkeci','Eminönü','Beyazıt','Süleymaniye','Kumkapı',
    'Vezneciler','Laleli','Aksaray','Yenikapı','Unkapanı','Karaköy','Galata','Azapkapı','Fındıkzade','Fatih','Çarşamba',
    'Fener','Balat','Ayvansaray','Karagümrük','Cerrahpaşa','Kocamustafapaşa','Samatya','Tophane','Kasımpaşa','Yedikule',
    'Topkapı','Edirnekapı']));

-- ---------------------------------------------------------------- oyuncu başına semt sınırları (kimse okuyamaz, yalnız fonksiyonlar)
create table public.semt_sinir (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reis_semt text,          -- en son reisi çıkan semt
  reis_at timestamptz,     -- reisin çıktığı an
  son_alim timestamptz     -- en son semt aldığı an
);
alter table public.semt_sinir enable row level security;
revoke all on public.semt_sinir from anon, authenticated;

-- İstemci, çete reisi ortaya çıkınca bildirir. 3 dakikada bir reis.
create function public.reis_cikti(did text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r int; s public.semt_sinir;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  select d.risk into r from public.districts d where d.id = did;
  if r is null or r < 1 then return jsonb_build_object('ok', false, 'hata', 'bu semtte çete yok'); end if;
  insert into public.semt_sinir (user_id) values (uid) on conflict (user_id) do nothing;
  select * into s from public.semt_sinir where user_id = uid for update;
  if s.reis_at > now() - interval '3 minutes' then return jsonb_build_object('ok', false, 'hata', 'reis bekleme süresi'); end if;
  update public.semt_sinir set reis_semt = did, reis_at = now() where user_id = uid;
  return jsonb_build_object('ok', true);
end $$;

-- Reisi yenen oyuncu semti alır.
drop function public.semt_al(text);
create function public.semt_al(did text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r int; s public.semt_sinir; d public.districts; n int; isim text;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  select * into d from public.districts x where x.id = did for update;
  if d.id is null or d.risk < 1 then return jsonb_build_object('ok', false, 'hata', 'bu semt alınamaz'); end if;
  if d.owner = uid then return jsonb_build_object('ok', false, 'hata', 'semt zaten senin'); end if;
  insert into public.semt_sinir (user_id) values (uid) on conflict (user_id) do nothing;
  select * into s from public.semt_sinir where user_id = uid for update;
  if s.reis_semt is distinct from did or s.reis_at is null
     or s.reis_at > now() - interval '20 seconds' or s.reis_at < now() - interval '10 minutes' then
    return jsonb_build_object('ok', false, 'hata', 'önce bu semtin reisini yenmelisin');
  end if;
  if s.son_alim > now() - interval '10 minutes' then
    return jsonb_build_object('ok', false, 'hata', '10 dakikada en çok bir semt alınabilir');
  end if;
  select count(*) into n from public.districts x where x.owner = uid;
  if n >= 3 then return jsonb_build_object('ok', false, 'hata', 'aynı anda en çok 3 semtin olabilir'); end if;
  if d.owner is not null and d.captured_at > now() - interval '10 minutes' then
    return jsonb_build_object('ok', false, 'hata', d.owner_name || ' semti yeni aldı, 10 dakika korumada');
  end if;
  select p.name into isim from public.profiles p where p.id = uid;
  update public.districts set owner = uid, owner_name = isim, captured_at = now(), last_income = now() where id = did;
  update public.semt_sinir set son_alim = now(), reis_semt = null, reis_at = null where user_id = uid;
  return jsonb_build_object('ok', true, 'onceki', d.owner_name);
end $$;

-- Haraç: oranı sunucu belirler (profil itibarından). Toplam lira döner; istemci cebe ekler.
drop function public.semt_gelir(int);
create function public.semt_gelir() returns int
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); k int; oran int; s int;
begin
  if uid is null then return 0; end if;
  select p.karma into k from public.profiles p where p.id = uid;
  oran := case when coalesce(k, 0) >= 30 then 3 when coalesce(k, 0) <= -60 then 1 else 2 end;
  with t as (
    update public.districts d set last_income = now()
      from (select x.id, least(extract(epoch from (now() - coalesce(x.last_income, now()))) / 60, 480)::int as dk
            from public.districts x where x.owner = uid) y
      where d.id = y.id
      returning y.dk)
  select coalesce(sum(dk), 0) * oran into s from t;
  return s;
end $$;

-- ---------------------------------------------------------------- izinler
revoke execute on function public.reis_cikti(text), public.semt_al(text), public.semt_gelir() from public, anon;
grant execute on function public.reis_cikti(text), public.semt_al(text), public.semt_gelir() to authenticated;
