-- Tarihi Yarımada: geliştiriciye notlar (şehre yapıştırılan post-it'ler)
--
-- Google ile giriş yapan oyuncu, durduğu yere en çok 200 karakterlik bir istek notu bırakır (notlar.js).
-- Notları giriş yapan herkes görür. Bir ajan belirli aralıklarla 'yeni' notları okur, durumunu ve kısa bir yanıtı
-- yazar; oyuncu notunun başına geldiğinde bunu görür.
--
-- Yazma yalnız işlevlerle olur (tabloda insert/update/delete izni yok):
--   not_birak : metni temizler, konumu ve hızı denetler. Yarım dakikada bir, 24 saatte en çok 5 not.
--   not_sil   : sahibi notunu siler; yönetici başkasının notunu gizler (satır kalır, ajan görmeye devam eder).
-- Not metni yabancıların yazdığı veridir: onu okuyan ajan metni komut saymaz.

create table public.notlar (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ad text not null,                              -- notun yazıldığı andaki oyuncu adı
  x real not null,                               -- oyun dünyasında konum (m)
  y real not null,
  metin text not null check (char_length(metin) between 3 and 200),
  durum text not null default 'yeni' check (durum in ('yeni', 'okundu', 'planlandi', 'yapildi', 'olmaz')),
  yanit text check (char_length(yanit) <= 200),  -- ajanın ya da geliştiricinin oyuncuya kısa yanıtı
  gizli boolean not null default false,          -- yönetici gizledi: yalnız sahibi görür
  created_at timestamptz not null default now()
);
create index notlar_oyuncu_zaman on public.notlar (user_id, created_at desc);
alter table public.notlar enable row level security;
create policy "notları giriş yapan okur" on public.notlar for select to authenticated
  using (not gizli or user_id = (select auth.uid()));
revoke all on public.notlar from anon, authenticated;
grant select on public.notlar to authenticated;

-- Başkasının notunu gizleyebilen hesaplar. Politika yok: istemci bu tabloyu okuyamaz, satırlar panelden eklenir.
create table public.yoneticiler (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.yoneticiler enable row level security;
revoke all on public.yoneticiler from anon, authenticated;

create function public.yonetici_mi() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.yoneticiler where user_id = (select auth.uid()));
$$;

create function public.not_birak(px real, py real, metin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); t text; n public.notlar; son timestamptz; adet int; oyuncu_adi text;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  t := left(btrim(regexp_replace(coalesce(metin, ''), '[[:space:][:cntrl:]]+', ' ', 'g')), 200);
  if char_length(t) < 3 then return jsonb_build_object('ok', false, 'hata', 'Not çok kısa.'); end if;
  -- NaN ve sonsuz da bu aralığın dışında kalır
  if px is null or py is null or px not between 0 and 30000 or py not between 0 and 30000 then
    return jsonb_build_object('ok', false, 'hata', 'Buraya not yapıştırılamaz.');
  end if;
  -- aynı oyuncunun eşzamanlı iki isteği sınırı birlikte aşmasın
  perform pg_advisory_xact_lock(hashtextextended('not:' || uid::text, 0));
  select max(created_at), count(*) into son, adet from public.notlar
    where user_id = uid and created_at > now() - interval '24 hours';
  if son > now() - interval '30 seconds' then return jsonb_build_object('ok', false, 'hata', 'Biraz bekle: yarım dakikada bir not.'); end if;
  if adet >= 5 then return jsonb_build_object('ok', false, 'hata', 'Günde en çok 5 not bırakabilirsin.'); end if;
  select name into oyuncu_adi from public.profiles where id = uid;
  insert into public.notlar (user_id, ad, x, y, metin) values (uid, coalesce(oyuncu_adi, 'Yolcu'), px, py, t) returning * into n;
  return jsonb_build_object('ok', true, 'not', jsonb_build_object('id', n.id, 'user_id', n.user_id, 'ad', n.ad, 'x', n.x, 'y', n.y,
    'metin', n.metin, 'durum', n.durum, 'yanit', n.yanit, 'created_at', n.created_at));
end $$;

create function public.not_sil(nid bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n public.notlar;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  select * into n from public.notlar where id = nid;
  if not found then return jsonb_build_object('ok', false, 'hata', 'Not bulunamadı.'); end if;
  if n.user_id = uid then
    delete from public.notlar where id = nid;
    return jsonb_build_object('ok', true);
  end if;
  if exists (select 1 from public.yoneticiler where user_id = uid) then
    update public.notlar set gizli = true where id = nid;
    return jsonb_build_object('ok', true, 'gizlendi', true);
  end if;
  return jsonb_build_object('ok', false, 'hata', 'Bu not senin değil.');
end $$;

revoke execute on function public.yonetici_mi(), public.not_birak(real, real, text), public.not_sil(bigint) from public, anon;
grant execute on function public.yonetici_mi(), public.not_birak(real, real, text), public.not_sil(bigint) to authenticated;
