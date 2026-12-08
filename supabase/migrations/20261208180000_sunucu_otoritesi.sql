-- Tarihi Yarımada: sunucu otoritesi
-- Ticareti yapılabilen her şey sunucuda doğar ve sunucuda yaşar:
--   * Pazara konabilen eşyalar yalnız sunucu fonksiyonlarıyla üretilir (çete ganimeti, boss ödülü).
--     Düşüp düşmediğini, nadirliğini ve bonuslarını sunucunun zarı belirler. Kurallar mmo.js'teki rollDrop/makeItem'in aynısı.
--     Esnaftan alınan ve çevrimdışı düşen eşyalar "bağlı"dır: kullanılır, esnafa satılır, pazara konamaz.
--   * Pazar parası "kasa"dadır. Kasaya para yalnız sunucunun hesapladığı yollardan girer
--     (sunucu eşyasını esnafa satmak, pazardaki satış geliri). Cepten (state.money) kasaya para yatırılamaz; kasadan cebe çekilir.
--   * İlan verme, satın alma, geri çekme ve tahsil atomiktir; alıcının parası kasadan düşer.
--   * Profil seviyesi doğrudan yazılamaz; hız sınırıyla profil_bildir() üzerinden güncellenir.
--   * Boss vuruşuna oyuncu başına 5 saniyede bir sınırı eklenir.
-- Semt riskleri semt_hakimiyet migration'ındaki districts.risk sütunundan okunur. Ayrıntılar: docs/sunucu-siniri.md

-- ---------------------------------------------------------------- eşya türleri (mmo.js'teki ITEMS içindeki kuşanılabilir eşyalar)
create table public.esya_turleri (
  k text primary key check (k ~ '^[a-z0-9_]{2,32}$'),
  ad text not null check (char_length(ad) between 2 and 40),
  yuva text not null check (yuva in ('silah', 'ust', 'el', 'ayak', 'aks')),
  temel jsonb not null   -- {"guc":2,"cev":-1}: Normal nadirlikteki bonus
);
alter table public.esya_turleri enable row level security;
create policy "eşya kataloğu herkese açık" on public.esya_turleri for select to anon, authenticated using (true);
insert into public.esya_turleri (k, ad, yuva, temel) values
  ('musta',   'Muşta',              'silah', '{"guc":2}'),
  ('sopa',    'Beyzbol Sopası',     'silah', '{"guc":3,"cev":-1}'),
  ('zincir',  'Zincir',             'silah', '{"guc":2,"cev":1}'),
  ('baston',  'Gümüş Başlı Baston', 'silah', '{"guc":1,"kar":2}'),
  ('ceket',   'Deri Ceket',         'ust',   '{"day":2}'),
  ('yelek',   'Kabadayı Yeleği',    'ust',   '{"day":1,"guc":1}'),
  ('kaban',   'Lacivert Kaban',     'ust',   '{"day":3,"cev":-1}'),
  ('esofman', 'Eşofman Üstü',       'ust',   '{"cev":2}'),
  ('eldiven', 'Sürücü Eldiveni',    'el',    '{"sur":2}'),
  ('bandaj',  'Boks Bandajı',       'el',    '{"guc":1,"cev":1}'),
  ('spor',    'Spor Ayakkabı',      'ayak',  '{"cev":2}'),
  ('postal',  'Postal',             'ayak',  '{"day":1,"guc":1}'),
  ('rugan',   'Rugan Ayakkabı',     'ayak',  '{"kar":2,"sur":1}'),
  ('tespih',  'Kehribar Tespih',    'aks',   '{"sans":2}'),
  ('nazar',   'Nazar Boncuğu',      'aks',   '{"day":1,"sans":1}'),
  ('kolye',   'Altın Kolye',        'aks',   '{"kar":2}'),
  ('gozluk',  'Güneş Gözlüğü',      'aks',   '{"sur":1,"cev":1}');

-- ---------------------------------------------------------------- eşyalar
-- İstemcideki karşılığı: {k: tur, r: nadirlik, b: bonus, sid: id}. Satır yalnız sunucu fonksiyonlarıyla eklenir, değişir, silinir.
create table public.esyalar (
  id bigint generated always as identity primary key,
  sahip uuid not null references auth.users (id) on delete cascade,
  tur text not null references public.esya_turleri (k),
  nadirlik smallint not null check (nadirlik between 0 and 2),   -- 0 Normal, 1 Nadir, 2 Efsane (mmo.js RAR)
  bonus jsonb not null,                                          -- toplam bonus: temel × nadirlik çarpanı + ek statlar
  arti smallint not null default 0 check (arti between 0 and 10), -- ileride yükseltme sistemi için
  kaynak text not null,
  ilanda boolean not null default false,
  created_at timestamptz not null default now()
);
create index esyalar_sahip on public.esyalar (sahip);
alter table public.esyalar enable row level security;
create policy "kendi eşyalarını gör" on public.esyalar for select to authenticated using ((select auth.uid()) = sahip);

-- ---------------------------------------------------------------- kasa
create table public.kasa (
  user_id uuid primary key references auth.users (id) on delete cascade,
  bakiye bigint not null default 0 check (bakiye >= 0),
  updated_at timestamptz not null default now()
);
alter table public.kasa enable row level security;
create policy "kendi kasanı gör" on public.kasa for select to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- oyuncu sınırları (kimse okuyamaz, yalnız fonksiyonlar kullanır)
create table public.sinirlar (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pencere timestamptz not null default now(),   -- dakikalık ganimet penceresinin başı
  adet int not null default 0,                  -- pencerede harcanan ağırlık (çete üyesi 1, çete lideri 4)
  efsanesiz int not null default 0,             -- acıma sayacı: Efsane görmeden düşen eşya sayısı
  son_lider timestamptz
);
alter table public.sinirlar enable row level security;

-- ---------------------------------------------------------------- iç yardımcılar (istemci çağıramaz)
create function public._kasa_ekle(uid uuid, miktar bigint) returns bigint
language sql security definer set search_path = '' as $$
  insert into public.kasa as k (user_id, bakiye) values (uid, miktar)
    on conflict (user_id) do update set bakiye = k.bakiye + excluded.bakiye, updated_at = now()
    returning bakiye;
$$;

-- mmo.js mf(): çarşı kategorisinin bu saatteki fiyat çarpanı (her oyuncu için aynı).
create function public._carsi_carpani(kategori text) returns numeric
language sql stable set search_path = '' as $$
  select round((1 + 0.22 * sin(h * 0.9 + s * 1.7) + 0.08 * sin(h * 2.3 + s))::numeric, 2)
  from (select floor(extract(epoch from now()) / 3600)::float8 as h,
               (case kategori when 'silah' then 1 when 'ust' then 2 when 'el' then 3 when 'ayak' then 4 when 'aks' then 5 else 0 end)::float8 as s) x;
$$;

-- mmo.js makeItem(): sunucu eşyası üretir. Pozitif temel bonuslar nadirlik çarpanıyla (1, 2, 3) büyür,
-- her nadirlik basamağı rastgele bir stata +1 ekler (Efsane'de yarı şansla +2). Depoda 100 eşya varsa üretmez.
create function public._esya_uret(uid uuid, p_nadirlik int, p_kaynak text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  tip public.esya_turleri; b jsonb := '{}'::jsonb; r record; m int; i int; k text; e public.esyalar; n int;
  havuz text[] := array['guc', 'cev', 'day', 'sur', 'sans', 'kar'];
begin
  select count(*) into n from public.esyalar x where x.sahip = uid;
  if n >= 100 then return null; end if;
  select * into tip from public.esya_turleri order by random() limit 1;
  m := (array[1, 2, 3])[p_nadirlik + 1];
  for r in select j.key, j.value::int as v from jsonb_each_text(tip.temel) j loop
    b := b || jsonb_build_object(r.key, case when r.v > 0 then r.v * m else r.v end);
  end loop;
  for i in 1..p_nadirlik loop
    k := havuz[1 + floor(random() * 6)::int];
    b := jsonb_set(b, array[k], to_jsonb(coalesce((b ->> k)::int, 0) + 1 + case when p_nadirlik = 2 and random() < 0.5 then 1 else 0 end));
  end loop;
  insert into public.esyalar (sahip, tur, nadirlik, bonus, kaynak) values (uid, tip.k, p_nadirlik, b, p_kaynak) returning * into e;
  return jsonb_build_object('sid', e.id, 'k', e.tur, 'r', e.nadirlik, 'b', e.bonus, 'ad', tip.ad);
end $$;

-- ---------------------------------------------------------------- ganimet
-- İstemci "şu semtte şu kademede bir çete üyesini (ya da liderini) yendim" der; gerisine sunucu karar verir.
-- Kademe: semtin riski (districts.risk), gece en çok bir üstü; güvenli semtte (risk 0) çete yoktur.
-- Düşme şansı ve nadirlik mmo.js rollDrop ile aynı (şans statı sunucuda hesaba katılmaz):
--   üye: %(12 + 8·kademe) düşer; Efsane %(2 + 1,5·kademe), Nadir %(14 + 6·kademe)'ye kadar, gerisi Normal.
--   lider: her zaman düşer; %35 Efsane, gerisi Nadir.
-- Hız sınırı: dakikada 8 ağırlık (üye 1, lider 4), lider 5 dakikada bir.
-- Acıma sayacı: Efsane görmeden düşen 40 eşyadan sonraki garanti Efsane.
create function public.ganimet_al(p_semt text, p_kademe int, p_lider boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); risk int; agirlik int; s public.sinirlar; zar float8; nad int; esya jsonb;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  select x.risk into risk from public.districts x where x.id = p_semt;
  if risk is null then raise exception 'bilinmeyen semt: %', p_semt; end if;
  if p_kademe is null or p_kademe < 1 or risk = 0 or p_kademe > least(3, risk + 1) then
    return jsonb_build_object('ok', false, 'hata', 'bu semtte bu kademede çete yok');
  end if;
  agirlik := case when p_lider then 4 else 1 end;

  insert into public.sinirlar (user_id) values (uid) on conflict (user_id) do nothing;
  select * into s from public.sinirlar where user_id = uid for update;
  if s.pencere < now() - interval '1 minute' then s.pencere := now(); s.adet := 0; end if;
  if s.adet + agirlik > 8 then return jsonb_build_object('ok', false, 'hata', 'çok hızlı'); end if;
  if p_lider and s.son_lider > now() - interval '5 minutes' then
    return jsonb_build_object('ok', false, 'hata', 'lider bekleme süresi');
  end if;
  s.adet := s.adet + agirlik;
  if p_lider then s.son_lider := now(); end if;

  zar := random();
  if p_lider then nad := case when zar < 0.35 then 2 else 1 end;
  elsif random() < 0.12 + p_kademe * 0.08 then
    nad := case when zar < 0.02 + p_kademe * 0.015 then 2 when zar < 0.14 + p_kademe * 0.06 then 1 else 0 end;
  end if;
  if nad is not null then
    if nad = 2 then s.efsanesiz := 0;
    else
      s.efsanesiz := s.efsanesiz + 1;
      if s.efsanesiz >= 40 then nad := 2; s.efsanesiz := 0; end if;
    end if;
    esya := public._esya_uret(uid, nad, case when p_lider then 'lider:' else 'cete:' end || p_semt);
  end if;
  update public.sinirlar set pencere = s.pencere, adet = s.adet, efsanesiz = s.efsanesiz, son_lider = s.son_lider
    where user_id = uid;
  return jsonb_build_object('ok', true, 'esya', esya);
end $$;

-- Sunucu eşyasını esnafa sat: eşya silinir, karşılığı kasaya girer. Fiyat mmo.js sellPrice ile aynı:
-- round(round(40 × (1, 4, 14)[nadirlik] × (1 + 0,08 × pozitif bonus toplamı)) × saatlik çarpan).
create function public.esya_esnafa_sat(eid bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); e public.esyalar; yuva text; deger numeric; tutar bigint;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  delete from public.esyalar where id = eid and sahip = uid and not ilanda returning * into e;
  if e.id is null then return jsonb_build_object('ok', false, 'hata', 'eşya bulunamadı ya da ilanda'); end if;
  select t.yuva into yuva from public.esya_turleri t where t.k = e.tur;
  select round(40 * (array[1, 4, 14])[e.nadirlik + 1] * (1 + coalesce(sum(greatest(0, j.value::int)), 0) * 0.08))
    into deger from jsonb_each_text(e.bonus) j;
  tutar := greatest(1, round(deger * public._carsi_carpani(yuva)));
  return jsonb_build_object('ok', true, 'tutar', tutar, 'bakiye', public._kasa_ekle(uid, tutar));
end $$;

-- Kasadan cebe para çek. İstemci dönen miktarı state.money'ye ekler. Ters yön (cepten kasaya) yoktur.
create function public.kasadan_cek(miktar int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); b bigint;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  if miktar is null or miktar < 1 or miktar > 1000000 then return jsonb_build_object('ok', false, 'hata', 'geçersiz miktar'); end if;
  update public.kasa set bakiye = bakiye - miktar, updated_at = now()
    where user_id = uid and bakiye >= miktar returning bakiye into b;
  if b is null then return jsonb_build_object('ok', false, 'hata', 'kasada yeterli para yok'); end if;
  return jsonb_build_object('ok', true, 'miktar', miktar, 'bakiye', b);
end $$;

-- ---------------------------------------------------------------- pazar (Kapalıçarşı)
-- İlan artık sunucudaki bir eşyaya bağlı. item sütunu, ilan anında sunucunun yazdığı {k, r, b} görüntüsüdür;
-- mmo.js cleanItem() onu olduğu gibi okur. Eski, eşyasız ilanlar satın alınamaz; sahibi geri çekebilir.
alter table public.listings add column esya_id bigint references public.esyalar (id) on delete set null;
create unique index listings_acik_esya on public.listings (esya_id) where buyer is null;
drop policy "kendi adına ilan ver" on public.listings;
drop policy "satılmamış ilanını geri çek" on public.listings;

create function public.ilan_ver(eid bigint, p_fiyat int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); e public.esyalar; isim text; lid bigint; n int;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  if p_fiyat is null or p_fiyat < 1 or p_fiyat > 1000000 then
    return jsonb_build_object('ok', false, 'hata', 'fiyat 1 ile 1.000.000 arasında olmalı');
  end if;
  select count(*) into n from public.listings l where l.seller = uid and l.buyer is null;
  if n >= 10 then return jsonb_build_object('ok', false, 'hata', 'en çok 10 açık ilanın olabilir'); end if;
  update public.esyalar set ilanda = true where id = eid and sahip = uid and not ilanda returning * into e;
  if e.id is null then return jsonb_build_object('ok', false, 'hata', 'eşya bulunamadı ya da zaten ilanda'); end if;
  select p.name into isim from public.profiles p where p.id = uid;
  insert into public.listings (seller, seller_name, item, price, esya_id)
    values (uid, coalesce(isim, 'Yolcu'), jsonb_build_object('k', e.tur, 'r', e.nadirlik, 'b', e.bonus), p_fiyat, eid)
    returning id into lid;
  return jsonb_build_object('ok', true, 'ilan', lid);
end $$;

-- Geri çek: ilan silinir, eşya sahibine döner (ilanda = false). Eşyanın görüntüsünü döndürür.
create function public.ilan_geri_cek(lid bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); eid bigint; n int; e public.esyalar;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  delete from public.listings where id = lid and seller = uid and buyer is null returning esya_id into eid;
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('ok', false, 'hata', 'ilan bulunamadı (satılmış olabilir)'); end if;
  if eid is not null then
    update public.esyalar set ilanda = false where id = eid and sahip = uid returning * into e;
  end if;
  return jsonb_build_object('ok', true, 'esya',
    case when e.id is null then null else jsonb_build_object('sid', e.id, 'k', e.tur, 'r', e.nadirlik, 'b', e.bonus) end);
end $$;

-- Satın al: ilan kilitlenir, fiyat alıcının kasasından düşer, eşya alıcıya geçer. Hepsi ya olur ya hiçbiri.
create or replace function public.ilan_satin_al(lid bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.listings; n int;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  select * into r from public.listings where id = lid for update;
  if r.id is null or r.buyer is not null then return jsonb_build_object('ok', false, 'hata', 'bu eşya az önce satıldı'); end if;
  if r.seller = uid then return jsonb_build_object('ok', false, 'hata', 'kendi ilanını alamazsın'); end if;
  if r.esya_id is null then return jsonb_build_object('ok', false, 'hata', 'eski ilan, satın alınamaz'); end if;
  update public.kasa set bakiye = bakiye - r.price, updated_at = now() where user_id = uid and bakiye >= r.price;
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('ok', false, 'hata', 'kasada yeterli para yok'); end if;
  update public.listings set buyer = uid, sold_at = now() where id = lid;
  update public.esyalar set sahip = uid, ilanda = false where id = r.esya_id;
  return jsonb_build_object('ok', true, 'price', r.price, 'item', r.item || jsonb_build_object('sid', r.esya_id));
end $$;

-- Satış gelirini kasaya al. Pazar vergisi %5 (ekonomiden para çeken musluk). Dönüş: kasaya giren net tutar.
create or replace function public.satis_tahsil() returns int
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); s bigint;
begin
  if uid is null then return 0; end if;
  with t as (
    update public.listings set claimed = true
      where seller = uid and buyer is not null and not claimed
      returning price)
  select coalesce(sum(price - price * 5 / 100), 0) into s from t;
  if s > 0 then perform public._kasa_ekle(uid, s); end if;
  return s;
end $$;

-- ---------------------------------------------------------------- dünya bossu
-- Vuruş tavanı aynı (400), ama oyuncu başına 5 saniyede bir vuruş: tek dövüşün sonucu bir kez yazılır.
-- boss_odul her yenilen boss için ek olarak bir sunucu eşyası verir (her öğede "esya"); para yine cebe gider.
alter table public.boss_hits add column son timestamptz;

create or replace function public.boss_vur(dmg int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); s bigint; aktif boolean; b public.boss; isim text; son_vurus timestamptz;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  s := floor(extract(epoch from now()) / 1800);
  aktif := extract(epoch from now()) - s * 1800 < 600;
  select * into b from public.boss where id = 1 for update;
  if b.slot <> s then
    update public.boss set slot = s, hp = 6000, max_hp = 6000, killed_at = null, killer = null where id = 1 returning * into b;
  end if;
  if not aktif or b.hp <= 0 then
    return jsonb_build_object('slot', b.slot, 'hp', b.hp, 'max', b.max_hp, 'aktif', aktif);
  end if;
  select h.son into son_vurus from public.boss_hits h where h.slot = s and h.user_id = uid;
  if son_vurus > now() - interval '5 seconds' then
    return jsonb_build_object('slot', b.slot, 'hp', b.hp, 'max', b.max_hp, 'aktif', aktif, 'yavas', true);
  end if;
  dmg := least(greatest(coalesce(dmg, 0), 0), 400);
  insert into public.boss_hits as h (slot, user_id, dmg, son) values (s, uid, dmg, now())
    on conflict (slot, user_id) do update set dmg = h.dmg + excluded.dmg, son = excluded.son;
  update public.boss set hp = greatest(0, hp - dmg) where id = 1 returning * into b;
  if b.hp = 0 and b.killed_at is null then
    select p.name into isim from public.profiles p where p.id = uid;
    update public.boss set killed_at = now(), killer = isim where id = 1 returning * into b;
    insert into public.boss_kills (slot, killer) values (s, isim) on conflict do nothing;
  end if;
  return jsonb_build_object('slot', b.slot, 'hp', b.hp, 'max', b.max_hp, 'aktif', aktif, 'killer', b.killer);
end $$;

create or replace function public.boss_odul() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r record; sonuc jsonb := '[]'::jsonb;
begin
  if uid is null then return sonuc; end if;
  for r in
    update public.boss_hits h set claimed = true
      where h.user_id = uid and not h.claimed
        and h.slot in (select k.slot from public.boss_kills k)
      returning h.slot, h.dmg
  loop
    sonuc := sonuc || jsonb_build_object('slot', r.slot, 'dmg', r.dmg, 'para', least(3000, (r.dmg * 1.5)::int),
      'esya', case when r.dmg > 0 then public._esya_uret(uid, case when random() < 0.35 then 2 else 1 end, 'boss') end);
  end loop;
  return sonuc;
end $$;

-- ---------------------------------------------------------------- profil
-- Seviye ve itibar yalnız profil_bildir() ile yazılır. Seviye artışı kova mantığıyla sınırlı:
-- 2 dakikada bir seviye birikir, kova en çok 30 seviye tutar (çevrimdışı kasılan ilerleme girişte yetişsin diye).
-- level_at: kovanın boş olduğu an. Yeni profil dolu kovayla başlar.
alter table public.profiles add column level_at timestamptz not null default now() - interval '1 hour';
alter table public.profiles add constraint profiles_look_boyut check (pg_column_size(look) < 600);
revoke update on public.profiles from anon, authenticated;
grant update (name, look, updated_at) on public.profiles to authenticated;

create function public.profil_bildir(p_seviye int, p_karma int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); p public.profiles; gecen numeric; izin int; yeni_at timestamptz;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  select * into p from public.profiles where id = uid for update;
  if p.id is null then raise exception 'profil yok'; end if;
  p_seviye := least(greatest(coalesce(p_seviye, 1), 1), 999);
  gecen := least(extract(epoch from now() - p.level_at), 3600);
  izin := p.level + floor(gecen / 120)::int;
  p_seviye := least(p_seviye, izin);
  yeni_at := p.level_at;
  if p_seviye > p.level then
    yeni_at := greatest(p.level_at, now() - interval '1 hour') + make_interval(secs => (p_seviye - p.level) * 120);
  end if;
  update public.profiles set level = p_seviye, level_at = yeni_at,
      karma = least(greatest(coalesce(p_karma, p.karma), -100), 100), updated_at = now()
    where id = uid returning * into p;
  return jsonb_build_object('level', p.level, 'karma', p.karma);
end $$;

-- ---------------------------------------------------------------- izinler
-- Yeni tablolara istemci yalnız okuma yapar (RLS'e ek olarak yazma yetkisi de kaldırılır).
revoke insert, update, delete on public.esyalar, public.kasa, public.esya_turleri from anon, authenticated;
revoke all on public.sinirlar from anon, authenticated;
revoke insert, update, delete on public.listings from anon, authenticated;

revoke execute on function public._kasa_ekle(uuid, bigint), public._esya_uret(uuid, int, text) from public, anon, authenticated;
revoke execute on function public.ganimet_al(text, int, boolean), public.esya_esnafa_sat(bigint), public.kasadan_cek(int),
  public.ilan_ver(bigint, int), public.ilan_geri_cek(bigint), public.profil_bildir(int, int)
  from public, anon;
grant execute on function public.ganimet_al(text, int, boolean), public.esya_esnafa_sat(bigint), public.kasadan_cek(int),
  public.ilan_ver(bigint, int), public.ilan_geri_cek(bigint), public.profil_bildir(int, int)
  to authenticated;
