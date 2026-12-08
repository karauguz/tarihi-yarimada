-- Tarihi Yarımada: sohbet ve konum sahteciliği (docs/sunucu-siniri.md, açık 6)
--
-- Realtime yayınında gönderen doğrulanmaz; kanal izinleri ise katılırken realtime.messages
-- politikalarıyla denetlenir. Bu yüzden kimlik yayının içinden değil, kanalın adından gelir:
--   dunya        : yalnız varlık (kim bağlı). Anahtarı istemci yazar, istemci onu yalnız ipucu sayar.
--   oyuncu:<id>  : o oyuncunun konum yayını. Yalnız sahibi yayınlar, giriş yapan herkes dinler.
--   sohbet       : yalnız sunucu yayınlar (sohbet_yaz); ad ve itibar profilden okunur.
--   tablolar     : boss ve semt tablo değişiklikleri; yalnız dinlenir.
-- Veritabanından gönderilen özel yayın yalnız özel kanallara ulaşır; genel kanaldan sahte yayın
-- oyunculara gelmez. Yine de panelde Realtime > Settings > "Allow public access" kapatılmalı.

drop policy "giriş yapanlar dinler" on realtime.messages;
drop policy "giriş yapanlar yayınlar" on realtime.messages;
create policy "oyun kanallarını dinle" on realtime.messages for select to authenticated
  using ((select realtime.topic()) in ('dunya', 'sohbet', 'tablolar') or (select realtime.topic()) like 'oyuncu:%');
create policy "varlık ve kendi konumun" on realtime.messages for insert to authenticated
  with check (
    ((select realtime.topic()) = 'dunya' and extension = 'presence')
    or ((select realtime.topic()) = 'oyuncu:' || (select auth.uid())::text and extension = 'broadcast'));

-- Adlar büyük/küçük harf ayırmadan benzersiz: kimse başkasının adını alıp onun gibi yazamaz.
create unique index profiles_ad_tekil on public.profiles (lower(name));
create or replace function public.yeni_oyuncu() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ad text; i int;
begin
  ad := coalesce(nullif(split_part(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), ' ', 1), ''), 'Yolcu');
  ad := left(ad, 14);
  if char_length(ad) < 2 then ad := 'Yolcu'; end if;
  for i in 1..12 loop
    begin
      insert into public.profiles (id, name) values (new.id,
        ad || '#' || case when i < 12 then lpad((floor(random() * 1000))::int::text, 3, '0') else left(replace(new.id::text, '-', ''), 5) end);
      return new;
    exception when unique_violation then null;
    end;
  end loop;
  raise exception 'profil adı üretilemedi';
end $$;

-- Sohbet: istemci kanala yazamaz, mesajı sunucu yayınlar. Saniyede bir, 30 saniyede en çok 10 mesaj.
alter table public.sinirlar
  add column sohbet_pencere timestamptz not null default now(),
  add column sohbet_adet int not null default 0,
  add column sohbet_son timestamptz;
create function public.sohbet_yaz(metin text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); s public.sinirlar; p public.profiles; t text;
begin
  if uid is null then raise exception 'giriş gerekli'; end if;
  t := left(btrim(regexp_replace(coalesce(metin, ''), '[[:space:][:cntrl:]]+', ' ', 'g')), 120);
  if t = '' then return jsonb_build_object('ok', false, 'hata', 'boş mesaj'); end if;
  insert into public.sinirlar (user_id) values (uid) on conflict (user_id) do nothing;
  select * into s from public.sinirlar where user_id = uid for update;
  if s.sohbet_son > now() - interval '1 second' then return jsonb_build_object('ok', false, 'hata', 'Biraz yavaş: saniyede bir mesaj.'); end if;
  if s.sohbet_pencere < now() - interval '30 seconds' then s.sohbet_pencere := now(); s.sohbet_adet := 0; end if;
  if s.sohbet_adet >= 10 then return jsonb_build_object('ok', false, 'hata', 'Çok hızlı yazıyorsun, biraz bekle.'); end if;
  update public.sinirlar set sohbet_pencere = s.sohbet_pencere, sohbet_adet = s.sohbet_adet + 1, sohbet_son = now() where user_id = uid;
  select * into p from public.profiles where id = uid;
  perform realtime.send(jsonb_build_object('i', uid, 'n', coalesce(p.name, 'Yolcu'), 'k', coalesce(p.karma, 0), 't', t), 'c', 'sohbet', true);
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.sohbet_yaz(text) from public, anon;
grant execute on function public.sohbet_yaz(text) to authenticated;
