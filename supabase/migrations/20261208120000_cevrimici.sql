-- Tarihi Yarımada: çevrimiçi altyapı
-- Profiller, bulut kaydı, oyuncu pazarı, semt hâkimiyeti, dünya bossu ve gerçek zamanlı kanal izinleri.
-- Oyun mantığı istemcide çalışır; para/eşya devri, semt ele geçirme ve boss hasarı gibi
-- oyuncular arası işler yalnızca aşağıdaki SECURITY DEFINER fonksiyonlarıyla yapılır.

-- ---------------------------------------------------------------- profiller
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 20),
  look jsonb not null default '{}'::jsonb,
  level int not null default 1 check (level between 1 and 999),
  karma int not null default 0 check (karma between -100 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiller herkese açık" on public.profiles for select to authenticated using (true);
create policy "kendi profilini güncelle" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Google ile ilk girişte profil kendiliğinden açılır (ad: Google'daki ilk ad).
create function public.yeni_oyuncu() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ad text;
begin
  ad := coalesce(nullif(split_part(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), ' ', 1), ''), 'Yolcu');
  ad := left(ad, 14);
  if char_length(ad) < 2 then ad := 'Yolcu'; end if;
  insert into public.profiles (id, name) values (new.id, ad || '#' || lpad((floor(random() * 1000))::int::text, 3, '0'));
  return new;
end $$;
create trigger yeni_oyuncu after insert on auth.users for each row execute function public.yeni_oyuncu();

-- ---------------------------------------------------------------- bulut kaydı
create table public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
create policy "kendi kaydını oku" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "kendi kaydını yaz" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "kendi kaydını güncelle" on public.saves for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- oyuncu pazarı (Kapalıçarşı)
create table public.listings (
  id bigint generated always as identity primary key,
  seller uuid not null default auth.uid() references auth.users (id) on delete cascade,
  seller_name text not null check (char_length(seller_name) between 2 and 24),
  item jsonb not null check (pg_column_size(item) < 2000),
  price int not null check (price between 1 and 1000000),
  created_at timestamptz not null default now(),
  buyer uuid references auth.users (id) on delete set null,
  sold_at timestamptz,
  claimed boolean not null default false
);
create index listings_acik on public.listings (created_at desc) where buyer is null;
create index listings_satici on public.listings (seller) where buyer is not null and not claimed;
alter table public.listings enable row level security;
create policy "ilanlar herkese açık" on public.listings for select to authenticated using (true);
create policy "kendi adına ilan ver" on public.listings for insert to authenticated
  with check ((select auth.uid()) = seller and buyer is null and sold_at is null and not claimed);
create policy "satılmamış ilanını geri çek" on public.listings for delete to authenticated
  using ((select auth.uid()) = seller and buyer is null);

-- Satın al: ilanı atomik olarak alıcıya bağlar, eşyayı ve fiyatı döndürür. Parayı istemci düşer.
create function public.ilan_satin_al(lid bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.listings;
begin
  if auth.uid() is null then raise exception 'giriş gerekli'; end if;
  update public.listings set buyer = auth.uid(), sold_at = now()
    where id = lid and buyer is null and seller <> auth.uid()
    returning * into r;
  if r.id is null then return null; end if;
  return jsonb_build_object('item', r.item, 'price', r.price);
end $$;

-- Satıcı kazancını toplar: satılmış ve henüz alınmamış ilanların toplamı.
create function public.satis_tahsil() returns int
language plpgsql security definer set search_path = '' as $$
declare s int;
begin
  if auth.uid() is null then return 0; end if;
  with t as (
    update public.listings set claimed = true
      where seller = auth.uid() and buyer is not null and not claimed
      returning price)
  select coalesce(sum(price), 0) into s from t;
  return s;
end $$;

-- ---------------------------------------------------------------- semt hâkimiyeti
create table public.districts (
  id text primary key check (char_length(id) between 2 and 32),
  owner uuid references auth.users (id) on delete set null,
  owner_name text,
  captured_at timestamptz,
  last_income timestamptz
);
alter table public.districts enable row level security;
create policy "semtler herkese açık" on public.districts for select to authenticated using (true);

-- Çete liderini yenen oyuncu semti alır. Yeni sahibe 10 dakika koruma süresi tanınır.
create function public.semt_al(did text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ad text; n int;
begin
  if auth.uid() is null then return false; end if;
  select name into ad from public.profiles where id = auth.uid();
  insert into public.districts as d (id, owner, owner_name, captured_at, last_income)
    values (did, auth.uid(), ad, now(), now())
    on conflict (id) do update set owner = excluded.owner, owner_name = excluded.owner_name,
      captured_at = excluded.captured_at, last_income = excluded.last_income
    where d.owner is distinct from auth.uid()
      and (d.owner is null or d.captured_at is null or d.captured_at < now() - interval '10 minutes');
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- Çete karşı saldırısını kaybeden sahip semti bırakır.
create function public.semt_birak(did text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.districts set owner = null, owner_name = null, captured_at = now(), last_income = null
    where id = did and owner = auth.uid();
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- Haraç geliri: sahip olunan her semt için dakikada `oran` lira, en çok 8 saatlik birikim.
create function public.semt_gelir(oran int default 2) returns int
language plpgsql security definer set search_path = '' as $$
declare s int;
begin
  if auth.uid() is null then return 0; end if;
  oran := least(greatest(oran, 0), 10);
  with t as (
    update public.districts d set last_income = now()
      from (select id, least(extract(epoch from (now() - coalesce(last_income, now()))) / 60, 480)::int as dk
            from public.districts where owner = auth.uid()) x
      where d.id = x.id
      returning x.dk)
  select coalesce(sum(dk), 0) * oran into s from t;
  return s;
end $$;

-- ---------------------------------------------------------------- dünya bossu
-- Her yarım saatin ilk 10 dakikası (xx:00–xx:10 ve xx:30–xx:40) Galata'da boss belirir.
-- Tüm oyuncular aynı can havuzunu eritir; yere seren boss'a katkı verenler ödül alır.
create table public.boss (
  id int primary key default 1 check (id = 1),
  slot bigint not null default 0,
  hp int not null default 0,
  max_hp int not null default 0,
  killed_at timestamptz,
  killer text
);
insert into public.boss (id) values (1);
alter table public.boss enable row level security;
create policy "boss herkese açık" on public.boss for select to authenticated using (true);

create table public.boss_kills (
  slot bigint primary key,
  killer text,
  at timestamptz not null default now()
);
alter table public.boss_kills enable row level security;
create policy "yenilen bosslar herkese açık" on public.boss_kills for select to authenticated using (true);

create table public.boss_hits (
  slot bigint not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  dmg int not null default 0,
  claimed boolean not null default false,
  primary key (slot, user_id)
);
alter table public.boss_hits enable row level security;
create policy "kendi vuruşlarını gör" on public.boss_hits for select to authenticated using ((select auth.uid()) = user_id);

create function public.boss_vur(dmg int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s bigint; aktif boolean; b public.boss; ad text;
begin
  if auth.uid() is null then raise exception 'giriş gerekli'; end if;
  s := floor(extract(epoch from now()) / 1800);
  aktif := extract(epoch from now()) - s * 1800 < 600;
  select * into b from public.boss where id = 1 for update;
  if b.slot <> s then
    update public.boss set slot = s, hp = 6000, max_hp = 6000, killed_at = null, killer = null where id = 1 returning * into b;
  end if;
  if not aktif or b.hp <= 0 then
    return jsonb_build_object('slot', b.slot, 'hp', b.hp, 'max', b.max_hp, 'aktif', aktif);
  end if;
  dmg := least(greatest(coalesce(dmg, 0), 0), 400);
  insert into public.boss_hits as h (slot, user_id, dmg) values (s, auth.uid(), dmg)
    on conflict (slot, user_id) do update set dmg = h.dmg + excluded.dmg;
  update public.boss set hp = greatest(0, hp - dmg) where id = 1 returning * into b;
  if b.hp = 0 and b.killed_at is null then
    select name into ad from public.profiles where id = auth.uid();
    update public.boss set killed_at = now(), killer = ad where id = 1 returning * into b;
    insert into public.boss_kills (slot, killer) values (s, ad) on conflict do nothing;
  end if;
  return jsonb_build_object('slot', b.slot, 'hp', b.hp, 'max', b.max_hp, 'aktif', aktif, 'killer', b.killer);
end $$;

-- Boss yenildiyse katkı oranında ödül: verilen hasarın 1,5 katı lira (en çok 3000).
create function public.boss_odul() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; sonuc jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then return sonuc; end if;
  for r in
    update public.boss_hits h set claimed = true
      where h.user_id = auth.uid() and not h.claimed
        and h.slot in (select slot from public.boss_kills)
      returning h.slot, h.dmg
  loop
    sonuc := sonuc || jsonb_build_object('slot', r.slot, 'dmg', r.dmg, 'para', least(3000, (r.dmg * 1.5)::int));
  end loop;
  return sonuc;
end $$;

-- ---------------------------------------------------------------- izinler
revoke execute on function public.yeni_oyuncu() from public, anon, authenticated;
revoke execute on function public.ilan_satin_al(bigint), public.satis_tahsil(), public.semt_al(text),
  public.semt_birak(text), public.semt_gelir(int), public.boss_vur(int), public.boss_odul() from public, anon;
grant execute on function public.ilan_satin_al(bigint), public.satis_tahsil(), public.semt_al(text),
  public.semt_birak(text), public.semt_gelir(int), public.boss_vur(int), public.boss_odul() to authenticated;

-- ---------------------------------------------------------------- gerçek zamanlı
-- Tablo değişiklikleri (semt sahibi, boss canı, yeni ilanlar) canlı yayınlanır.
alter publication supabase_realtime add table public.districts, public.boss, public.listings;
-- "dunya" kanalı (konum + sohbet + varlık) özel kanaldır: yalnız giriş yapmış oyuncular katılır.
create policy "giriş yapanlar dinler" on realtime.messages for select to authenticated using (true);
create policy "giriş yapanlar yayınlar" on realtime.messages for insert to authenticated with check (true);
