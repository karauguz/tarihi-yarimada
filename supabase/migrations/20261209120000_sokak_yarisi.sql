-- İstanbulmaca: çevrimiçi sokak yarışı
-- İki ya da daha çok giriş yapmış oyuncu bir parkurun başlangıç ızgarasında arabayla durunca yarış kurulur.
--   * Kronometre sunucudadır: kalkış anı (kalkis) ve bitiş anı sunucu saatiyle yazılır; süreyi istemci göndermez.
--   * Kontrol noktaları sırayla geçilir (yaris_cp). Kalkıştan beri geçen süre, o noktaya en hızlı aracın bile
--     yetişemeyeceği kadar kısaysa istek reddedilir (sınır toplam süreye bakar; gecikip art arda gelen istekler
--     haksız yere reddedilmesin). Son kontrol noktası bitiş çizgisidir (yaris_bitir).
--   * Biten her süre yaris_rekor'a yazılır; skorbordlar parkur başına oyuncunun en iyi süresinden ilk 10'u gösterir.
--   * Yarış kendiliğinden kapanır: herkes bitirince, ilk bitirenden 60 sn sonra ya da kalkıştan 10 dk sonra.
--     Bitiremeyen DNF sayılır. Lobide tek kişi 5 dakikadan uzun beklerse lobi kapanır.
-- İstemci kodu yaris.js'te; parkur geometrisi oradaki PARKURLAR tablosundan yol ağı üzerinde kurulur.
-- uzunluk_m ve cp_sayisi yaris.js'tekiyle aynı olmalı.

-- ---------------------------------------------------------------- parkurlar
create table public.parkurlar (
  id text primary key check (id ~ '^[a-z]{2,16}$'),
  ad text not null,
  uzunluk_m int not null check (uzunluk_m > 200),   -- başlangıç çizgisinden bitiş çizgisine
  cp_sayisi smallint not null check (cp_sayisi between 2 and 40)   -- bitiş çizgisi dahil
);
alter table public.parkurlar enable row level security;
create policy "parkurlar herkese açık" on public.parkurlar for select to anon, authenticated using (true);
insert into public.parkurlar (id, ad, uzunluk_m, cp_sayisi) values
  ('sahil', 'Sahil Yolu', 2210, 12),   -- Kennedy Caddesi: Ahırkapı → Kumkapı → Yenikapı girişi
  ('halic', 'Haliç',      2000, 10);   -- Ragıp Gümüşpala ve Abdülezelpaşa caddeleri: Eminönü → Unkapanı → Balat

-- ---------------------------------------------------------------- yarışlar ve katılımcılar
create table public.yarislar (
  id bigint generated always as identity primary key,
  parkur text not null references public.parkurlar,
  kalkis timestamptz,              -- yeşil ışık; ızgarada iki kişi olunca now() + 12 sn olarak kurulur
  ilk_bitis timestamptz,
  bitti boolean not null default false,
  olusturma timestamptz not null default now()
);
-- her parkurda aynı anda tek açık yarış
create unique index yarislar_tek_acik on public.yarislar (parkur) where not bitti;
alter table public.yarislar enable row level security;
create policy "yarışları giriş yapan görür" on public.yarislar for select to authenticated using (true);

create table public.yaris_oyuncu (
  yaris_id bigint not null references public.yarislar on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  ad text not null,
  arac text not null default '' check (char_length(arac) <= 16),
  izgara smallint not null check (izgara between 0 and 7),
  cp smallint not null default 0,          -- geçilen son kontrol noktası
  son_cp timestamptz,
  sure_ms int,                              -- bitirince, sunucu saatiyle
  sira smallint,
  dnf boolean not null default false,
  primary key (yaris_id, user_id),
  unique (yaris_id, izgara)
);
create index yaris_oyuncu_kullanici on public.yaris_oyuncu (user_id);
alter table public.yaris_oyuncu enable row level security;
create policy "katılımcıları giriş yapan görür" on public.yaris_oyuncu for select to authenticated using (true);

create table public.yaris_rekor (
  id bigint generated always as identity primary key,
  parkur text not null references public.parkurlar,
  user_id uuid not null references auth.users on delete cascade,
  ad text not null,
  arac text not null default '',
  sure_ms int not null check (sure_ms > 0),
  rakip smallint not null,                 -- yarışta kaç kişi vardı
  yaris_id bigint references public.yarislar on delete set null,
  tarih timestamptz not null default now()
);
create index yaris_rekor_sira on public.yaris_rekor (parkur, sure_ms);
alter table public.yaris_rekor enable row level security;
create policy "rekorlar herkese açık" on public.yaris_rekor for select to anon, authenticated using (true);

-- Tablolara doğrudan yazılamaz; her şey aşağıdaki fonksiyonlardan geçer.
revoke insert, update, delete on public.parkurlar, public.yarislar, public.yaris_oyuncu, public.yaris_rekor from anon, authenticated;

-- ---------------------------------------------------------------- iç yardımcılar
create function public._yaris_kapat(yid bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.yaris_oyuncu set dnf = true where yaris_id = yid and sure_ms is null and not dnf;
  update public.yarislar set bitti = true where id = yid;
end $$;

-- Süresi dolan yarışları ve unutulan lobileri kapatır. Her yarış fonksiyonunun başında çalışır.
create function public._yaris_temizle() returns void
language plpgsql security definer set search_path = '' as $$
declare y record;
begin
  update public.yarislar set bitti = true
   where not bitti and kalkis is null and olusturma < now() - interval '5 minutes';
  for y in
    select r.id from public.yarislar r
     where not r.bitti and r.kalkis is not null and r.kalkis <= now()
       and (r.kalkis < now() - interval '10 minutes'
            or r.ilk_bitis < now() - interval '60 seconds'
            or not exists (select 1 from public.yaris_oyuncu o
                            where o.yaris_id = r.id and o.sure_ms is null and not o.dnf))
  loop
    perform public._yaris_kapat(y.id);
  end loop;
end $$;

create function public._yaris_json(yid bigint) returns jsonb
language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'parkur', r.parkur, 'bitti', r.bitti,
    'kalkis_ms', (extract(epoch from r.kalkis) * 1000)::bigint,
    'sunucu_ms', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'oyuncular', coalesce((select jsonb_agg(jsonb_build_object(
        'id', o.user_id, 'ad', o.ad, 'arac', o.arac, 'izgara', o.izgara, 'cp', o.cp,
        'sure_ms', o.sure_ms, 'sira', o.sira, 'dnf', o.dnf) order by o.izgara)
      from public.yaris_oyuncu o where o.yaris_id = r.id), '[]'::jsonb))
  from public.yarislar r where r.id = yid;
$$;

-- Kontrol noktası başına en kısa izinli süre (sn): parça uzunluğunun %75'i, 130 m/s ile. k. nokta için k katı.
create function public._yaris_min_sure(p_parkur text) returns double precision
language sql stable security definer set search_path = '' as $$
  select (uzunluk_m::double precision / cp_sayisi) * 0.75 / 130.0 from public.parkurlar where id = p_parkur;
$$;

-- ---------------------------------------------------------------- oyuncu fonksiyonları
create function public.yaris_saat() returns bigint
language sql volatile set search_path = '' as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

-- Başlangıç ızgarasında duran oyuncu yarışa yazılır. İkinci kişi gelince 12 sn sonra kalkış kurulur.
create function public.yaris_katil(p_parkur text, p_arac text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); y public.yarislar; eski record; n int; slot int; ad_ text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'hata', 'Yarış için giriş yap.'); end if;
  if not exists (select 1 from public.parkurlar where id = p_parkur) then
    return jsonb_build_object('ok', false, 'hata', 'Böyle bir parkur yok.'); end if;
  perform public._yaris_temizle();

  -- zaten açık bir yarıştaysa: aynı parkursa durumu döndür; başka parkurun lobisindeyse oradan çık
  select o.yaris_id, r.parkur, r.kalkis into eski
    from public.yaris_oyuncu o join public.yarislar r on r.id = o.yaris_id
   where o.user_id = uid and not r.bitti limit 1;
  if found then
    if eski.parkur = p_parkur then return jsonb_build_object('ok', true, 'yaris', public._yaris_json(eski.yaris_id)); end if;
    if eski.kalkis is not null and eski.kalkis <= now() then
      return jsonb_build_object('ok', false, 'hata', 'Başka bir yarıştasın.'); end if;
    perform public.yaris_ayril(eski.yaris_id);
  end if;

  insert into public.yarislar (parkur) values (p_parkur) on conflict (parkur) where not bitti do nothing;
  select * into y from public.yarislar where parkur = p_parkur and not bitti for update;
  if y.kalkis is not null and now() > y.kalkis - interval '3 seconds' then
    return jsonb_build_object('ok', false, 'hata', 'Bu yarış başladı. Bitince yenisi açılır.'); end if;

  select count(*) into n from public.yaris_oyuncu where yaris_id = y.id;
  if n >= 8 then return jsonb_build_object('ok', false, 'hata', 'Izgara dolu (8 kişi).'); end if;
  select min(s) into slot from generate_series(0, 7) s
   where not exists (select 1 from public.yaris_oyuncu where yaris_id = y.id and izgara = s);
  select coalesce(name, 'Yolcu') into ad_ from public.profiles where id = uid;

  insert into public.yaris_oyuncu (yaris_id, user_id, ad, arac, izgara)
  values (y.id, uid, coalesce(ad_, 'Yolcu'), left(coalesce(p_arac, ''), 16), slot);
  if n + 1 >= 2 and y.kalkis is null then
    update public.yarislar set kalkis = now() + interval '12 seconds' where id = y.id;
  end if;
  return jsonb_build_object('ok', true, 'yaris', public._yaris_json(y.id));
end $$;

-- Kalkıştan önce ayrılan ızgaradan silinir (tek kişi kalırsa kalkış iptal); sonra ayrılan DNF olur.
create function public.yaris_ayril(p_yaris bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); y public.yarislar; n int;
begin
  if uid is null then return jsonb_build_object('ok', false); end if;
  select * into y from public.yarislar where id = p_yaris and not bitti for update;
  if not found then return jsonb_build_object('ok', true); end if;
  if y.kalkis is null or y.kalkis > now() then
    delete from public.yaris_oyuncu where yaris_id = y.id and user_id = uid;
    select count(*) into n from public.yaris_oyuncu where yaris_id = y.id;
    if n = 0 then update public.yarislar set bitti = true where id = y.id;
    elsif n < 2 then update public.yarislar set kalkis = null where id = y.id;
    end if;
  else
    update public.yaris_oyuncu set dnf = true where yaris_id = y.id and user_id = uid and sure_ms is null;
    perform public._yaris_temizle();
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- Kontrol noktası: sırayla ve fiziksel olarak mümkün bir sürede geçilmeli.
create function public.yaris_cp(p_yaris bigint, p_cp int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); y public.yarislar; o public.yaris_oyuncu; toplam int; enaz double precision;
begin
  select * into y from public.yarislar where id = p_yaris;
  if not found or y.bitti or y.kalkis is null or y.kalkis > now() then
    return jsonb_build_object('ok', false, 'hata', 'Yarış sürmüyor.'); end if;
  select * into o from public.yaris_oyuncu where yaris_id = p_yaris and user_id = uid for update;
  if not found or o.dnf or o.sure_ms is not null then return jsonb_build_object('ok', false, 'hata', 'Bu yarışta değilsin.'); end if;
  select cp_sayisi into toplam from public.parkurlar where id = y.parkur;
  if p_cp <> o.cp + 1 or p_cp >= toplam then
    return jsonb_build_object('ok', false, 'hata', 'Kontrol noktası atlandı.', 'cp', o.cp); end if;
  enaz := public._yaris_min_sure(y.parkur);
  if extract(epoch from now() - y.kalkis) < p_cp * enaz then
    return jsonb_build_object('ok', false, 'hata', 'Bu hızla gidilemez.', 'cp', o.cp); end if;
  update public.yaris_oyuncu set cp = p_cp, son_cp = now() where yaris_id = p_yaris and user_id = uid;
  return jsonb_build_object('ok', true, 'cp', p_cp);
end $$;

-- Bitiş çizgisi. Süre sunucu saatiyle hesaplanır; rekor tablosuna yazılır.
create function public.yaris_bitir(p_yaris bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); y public.yarislar; o public.yaris_oyuncu; toplam int; enaz double precision;
        sure int; s int; n int; kendi int; parkur_en int;
begin
  select * into y from public.yarislar where id = p_yaris for update;
  if not found or y.bitti or y.kalkis is null or y.kalkis > now() then
    return jsonb_build_object('ok', false, 'hata', 'Yarış sürmüyor.'); end if;
  select * into o from public.yaris_oyuncu where yaris_id = p_yaris and user_id = uid for update;
  if not found or o.dnf or o.sure_ms is not null then return jsonb_build_object('ok', false, 'hata', 'Bu yarışta değilsin.'); end if;
  select cp_sayisi into toplam from public.parkurlar where id = y.parkur;
  if o.cp <> toplam - 1 then return jsonb_build_object('ok', false, 'hata', 'Kontrol noktaları eksik.', 'cp', o.cp); end if;
  enaz := public._yaris_min_sure(y.parkur);
  if extract(epoch from now() - y.kalkis) < toplam * enaz then
    return jsonb_build_object('ok', false, 'hata', 'Bu hızla gidilemez.'); end if;

  sure := floor(extract(epoch from now() - y.kalkis) * 1000)::int;
  select count(*) + 1 into s from public.yaris_oyuncu where yaris_id = p_yaris and sure_ms is not null;
  select count(*) into n from public.yaris_oyuncu where yaris_id = p_yaris;
  select min(sure_ms) into kendi from public.yaris_rekor where parkur = y.parkur and user_id = uid;
  select min(sure_ms) into parkur_en from public.yaris_rekor where parkur = y.parkur;

  update public.yaris_oyuncu set sure_ms = sure, sira = s, cp = toplam, son_cp = now()
   where yaris_id = p_yaris and user_id = uid;
  update public.yarislar set ilk_bitis = coalesce(ilk_bitis, now()) where id = p_yaris;
  insert into public.yaris_rekor (parkur, user_id, ad, arac, sure_ms, rakip, yaris_id)
  values (y.parkur, uid, o.ad, o.arac, sure, n, p_yaris);
  perform public._yaris_temizle();
  return jsonb_build_object('ok', true, 'sira', s, 'kisi', n, 'sure_ms', sure,
    'kisisel', kendi is null or sure < kendi, 'parkur_rekoru', parkur_en is null or sure < parkur_en);
end $$;

-- Açık yarışlar düzenli kapansın diye yarışı gören istemciler arada bir çağırır.
create function public.yaris_kontrol() returns void
language sql security definer set search_path = '' as $$ select public._yaris_temizle(); $$;

-- Skorbord: parkurda her oyuncunun en iyi süresi, en hızlı 10.
create function public.yaris_tablo(p_parkur text)
returns table (ad text, arac text, sure_ms int, tarih timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.ad, b.arac, b.sure_ms, b.tarih from (
    select distinct on (r.user_id) r.ad, r.arac, r.sure_ms, r.tarih
      from public.yaris_rekor r where r.parkur = p_parkur
     order by r.user_id, r.sure_ms, r.tarih) b
  order by b.sure_ms, b.tarih limit 10;
$$;

-- Skorbordun alt satırı: parkurda biten son yarışın sonucu.
create function public.yaris_son(p_parkur text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('tarih', r.ilk_bitis, 'oyuncular', coalesce((select jsonb_agg(jsonb_build_object(
           'ad', o.ad, 'sure_ms', o.sure_ms, 'sira', o.sira, 'dnf', o.dnf)
           order by o.sira nulls last, o.ad) from public.yaris_oyuncu o where o.yaris_id = r.id), '[]'::jsonb))
    from public.yarislar r
   where r.parkur = p_parkur and r.bitti and r.ilk_bitis is not null
   order by r.id desc limit 1;
$$;

revoke execute on function public._yaris_kapat(bigint), public._yaris_temizle(), public._yaris_json(bigint),
  public._yaris_min_sure(text) from public, anon, authenticated;
revoke execute on function public.yaris_katil(text, text), public.yaris_ayril(bigint), public.yaris_cp(bigint, int),
  public.yaris_bitir(bigint), public.yaris_kontrol() from public, anon;
grant execute on function public.yaris_katil(text, text), public.yaris_ayril(bigint), public.yaris_cp(bigint, int),
  public.yaris_bitir(bigint), public.yaris_kontrol() to authenticated;
grant execute on function public.yaris_saat(), public.yaris_tablo(text), public.yaris_son(text) to anon, authenticated;

-- ---------------------------------------------------------------- canlı izleme
-- Lobi, kalkış ve bitişler "yaris" kanalından tablo değişikliği olarak dinlenir (yarış yolu herkeste kapanır).
alter publication supabase_realtime add table public.yarislar, public.yaris_oyuncu;
drop policy "oyun kanallarını dinle" on realtime.messages;
create policy "oyun kanallarını dinle" on realtime.messages for select to authenticated
  using ((select realtime.topic()) in ('dunya', 'sohbet', 'tablolar', 'yaris') or (select realtime.topic()) like 'oyuncu:%');
