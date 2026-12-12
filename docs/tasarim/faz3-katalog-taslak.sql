-- ÜRETİLDİ: node tools/icerik/katalog.js — elle düzenlemeyin; content/ değiştirip yeniden üretin.
-- DURUM: taslak, uygulanmaz (supabase/migrations dışında). Faz 2 defteriyle birlikte migration'a taşınacak.

create table if not exists public.icerik_beceriler (paket text not null, id text not null, ad text not null, tur text not null check (tur in ('uretim','hizmet')), aciklama text, aktif boolean not null default true, primary key (paket, id));
create table if not exists public.icerik_meslekler (paket text not null, id text not null, ad text not null, ana_beceri text not null, yan_beceriler text[] not null, silahsiz_ilerleme boolean not null, aciklama text, aktif boolean not null default true, primary key (paket, id), foreign key (paket, ana_beceri) references public.icerik_beceriler (paket, id));
create table if not exists public.icerik_esyalar (paket text not null, id text not null, ad text not null, tur text not null check (tur in ('hammadde','parca','urun')), dal text not null, deger bigint not null check (deger > 0), yigin int not null check (yigin > 0), kaynak text, aktif boolean not null default true, primary key (paket, id), foreign key (paket, dal) references public.icerik_beceriler (paket, id));
create table if not exists public.icerik_receteler (paket text not null, id text not null, cikti_esya text not null, cikti_adet int not null check (cikti_adet > 0), girdiler jsonb not null, beceri text not null, min_seviye int not null check (min_seviye between 1 and 100), sure_sn int not null check (sure_sn > 0), istasyon text not null, xp int not null check (xp >= 0), aktif boolean not null default true, primary key (paket, id), foreign key (paket, cikti_esya) references public.icerik_esyalar (paket, id), foreign key (paket, beceri) references public.icerik_beceriler (paket, id));
create table if not exists public.icerik_isletme_turleri (paket text not null, id text not null, ad text not null, istasyonlar text[] not null, ilgili_meslekler text[] not null, ruhsat_ucreti bigint not null check (ruhsat_ucreti >= 0), azami_calisan int not null check (azami_calisan >= 0), aciklama text, aktif boolean not null default true, primary key (paket, id));
alter table public.icerik_beceriler enable row level security;
do $$ begin create policy "katalog herkese açık" on public.icerik_beceriler for select to anon, authenticated using (true); exception when duplicate_object then null; end $$;
alter table public.icerik_meslekler enable row level security;
do $$ begin create policy "katalog herkese açık" on public.icerik_meslekler for select to anon, authenticated using (true); exception when duplicate_object then null; end $$;
alter table public.icerik_esyalar enable row level security;
do $$ begin create policy "katalog herkese açık" on public.icerik_esyalar for select to anon, authenticated using (true); exception when duplicate_object then null; end $$;
alter table public.icerik_receteler enable row level security;
do $$ begin create policy "katalog herkese açık" on public.icerik_receteler for select to anon, authenticated using (true); exception when duplicate_object then null; end $$;
alter table public.icerik_isletme_turleri enable row level security;
do $$ begin create policy "katalog herkese açık" on public.icerik_isletme_turleri for select to anon, authenticated using (true); exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- paket: istanbulmaca
update public.icerik_beceriler set aktif = false where paket = 'istanbulmaca' and id not in ('otomotiv', 'elektronik', 'terzilik', 'ekipman', 'gida', 'kimya', 'marangozluk', 'mucevherat', 'tamir', 'yazilim', 'tip', 'ticaret', 'yonetim', 'sorusturma', 'guvenlik', 'surus', 'sokak');
insert into public.icerik_beceriler (paket, id, ad, tur, aciklama, aktif) values
  ('istanbulmaca', 'otomotiv', 'Otomotiv', 'uretim', 'Araç parçası ve araç üretimi, modifiye', true),
  ('istanbulmaca', 'elektronik', 'Elektronik', 'uretim', 'Devre, cihaz ve sensör üretimi', true),
  ('istanbulmaca', 'terzilik', 'Terzilik', 'uretim', 'Kumaş, giysi ve aksesuar', true),
  ('istanbulmaca', 'ekipman', 'Silah ve ekipman', 'uretim', 'Koruyucu donanım ve ekipman', true),
  ('istanbulmaca', 'gida', 'Yemek ve gıda', 'uretim', 'Mutfak, yarı mamul ve yemek', true),
  ('istanbulmaca', 'kimya', 'Kimya', 'uretim', 'İlaç, boya, yakıt katkısı', true),
  ('istanbulmaca', 'marangozluk', 'Marangozluk', 'uretim', 'Mobilya ve ahşap', true),
  ('istanbulmaca', 'mucevherat', 'Mücevherat', 'uretim', 'Kuyumculuk ve değerli taş', true),
  ('istanbulmaca', 'tamir', 'Tamir', 'hizmet', 'Araç ve cihaz onarımı', true),
  ('istanbulmaca', 'yazilim', 'Yazılım ve sızma', 'hizmet', 'Yazılım, güvenlik açığı, sistem erişimi', true),
  ('istanbulmaca', 'tip', 'Tıp', 'hizmet', 'Tedavi, ilk yardım', true),
  ('istanbulmaca', 'ticaret', 'Ticaret', 'hizmet', 'Pazarlık, toptan alım, sözleşme', true),
  ('istanbulmaca', 'yonetim', 'Yönetim', 'hizmet', 'Çalışan, şube ve işletme yönetimi', true),
  ('istanbulmaca', 'sorusturma', 'Soruşturma', 'hizmet', 'Delil, iz sürme, sorgu', true),
  ('istanbulmaca', 'guvenlik', 'Güvenlik', 'hizmet', 'Koruma, alarm ve kamera sistemleri', true),
  ('istanbulmaca', 'surus', 'Sürüş', 'hizmet', 'Araç kullanımı, taşımacılık, yarış', true),
  ('istanbulmaca', 'sokak', 'Sokak bilgisi', 'hizmet', 'Yeraltı bağlantıları, kaçakçılık', true)
on conflict (paket, id) do update set ad = excluded.ad, tur = excluded.tur, aciklama = excluded.aciklama, aktif = true;

update public.icerik_meslekler set aktif = false where paket = 'istanbulmaca' and id not in ('mekanikci', 'elektronikci', 'teknoloji_uzmani', 'doktor', 'tuccar', 'polis', 'guvenlik_uzmani', 'asci', 'terzi', 'marangoz', 'kuyumcu', 'kimyager', 'yeralti');
insert into public.icerik_meslekler (paket, id, ad, ana_beceri, yan_beceriler, silahsiz_ilerleme, aciklama, aktif) values
  ('istanbulmaca', 'mekanikci', 'Mekanikçi / Mühendis', 'otomotiv', array['tamir','ticaret','surus']::text[], true, 'Parça üretir, araç onarır ve modifiye eder; oto servis ve galeri açabilir.', true),
  ('istanbulmaca', 'elektronikci', 'Elektronikçi', 'elektronik', array['tamir','guvenlik']::text[], true, 'Devre kartı, cihaz ve sensör üretir; tamirhane açabilir.', true),
  ('istanbulmaca', 'teknoloji_uzmani', 'Hacker / Teknoloji uzmanı', 'yazilim', array['elektronik','guvenlik']::text[], true, 'Yazılım ve güvenlik hizmeti satar; teknoloji şirketi kurabilir.', true),
  ('istanbulmaca', 'doktor', 'Doktor / Sağlık uzmanı', 'tip', array['kimya','yonetim']::text[], true, 'Tedavi eder, ilaç reçetesi kullanır; muayenehane ve eczane işletebilir.', true),
  ('istanbulmaca', 'tuccar', 'Girişimci / Tüccar', 'ticaret', array['yonetim','surus']::text[], true, 'Toptan alır, dağıtır, işletme ve şirket kurar.', true),
  ('istanbulmaca', 'polis', 'Polis / Dedektif', 'sorusturma', array['surus','guvenlik']::text[], false, 'Asayiş görevleri; çatışma içerebilir.', true),
  ('istanbulmaca', 'guvenlik_uzmani', 'Güvenlik uzmanı', 'guvenlik', array['elektronik','yonetim']::text[], true, 'Alarm ve kamera kurar, güvenlik şirketi işletir.', true),
  ('istanbulmaca', 'asci', 'Aşçı / Restoran işletmecisi', 'gida', array['ticaret','yonetim']::text[], true, 'Yemek üretir, restoran ve şube açar.', true),
  ('istanbulmaca', 'terzi', 'Terzi / Modacı', 'terzilik', array['ticaret']::text[], true, 'Giysi üretir, giyim mağazası açar.', true),
  ('istanbulmaca', 'marangoz', 'Marangoz', 'marangozluk', array['ticaret']::text[], true, 'Mobilya üretir; emlak ve dekorasyon sektörüne satar.', true),
  ('istanbulmaca', 'kuyumcu', 'Kuyumcu', 'mucevherat', array['ticaret']::text[], true, 'Takı üretir ve değerli taş işler.', true),
  ('istanbulmaca', 'kimyager', 'Kimyager', 'kimya', array['tip']::text[], true, 'İlaç hammaddesi, boya ve yakıt katkısı üretir.', true),
  ('istanbulmaca', 'yeralti', 'Yeraltı dünyası uzmanı', 'sokak', array['surus','ticaret']::text[], false, 'Kaçakçılık ve organizasyon işleri; suç ve çatışma içerir.', true)
on conflict (paket, id) do update set ad = excluded.ad, ana_beceri = excluded.ana_beceri, yan_beceriler = excluded.yan_beceriler, silahsiz_ilerleme = excluded.silahsiz_ilerleme, aciklama = excluded.aciklama, aktif = true;

update public.icerik_esyalar set aktif = false where paket = 'istanbulmaca' and id not in ('celik_sac', 'kaucuk', 'bakir_tel', 'plastik', 'silikon_yonga', 'pamuk_iplik', 'deri', 'kevlar_lif', 'un', 'et', 'sebze', 'kimyasal_baz', 'kereste', 'altin_kulce', 'degerli_tas', 'fren_balatasi', 'lastik', 'motor_parcasi', 'devre_karti', 'kablo_demeti', 'sensor', 'kumas', 'hamur', 'cozucu', 'tamir_kiti', 'performans_kiti', 'telefon', 'guvenlik_kamerasi', 'alarm_sistemi', 'takim_elbise', 'deri_ceket', 'koruyucu_yelek', 'lahmacun', 'kebap_porsiyon', 'ilk_yardim', 'oto_boya', 'sandalye', 'masa', 'altin_yuzuk', 'tasli_kolye');
insert into public.icerik_esyalar (paket, id, ad, tur, dal, deger, yigin, kaynak, aktif) values
  ('istanbulmaca', 'celik_sac', 'Çelik sac', 'hammadde', 'otomotiv', 4000, 50, 'toptanci', true),
  ('istanbulmaca', 'kaucuk', 'Kauçuk', 'hammadde', 'otomotiv', 2500, 50, 'toptanci', true),
  ('istanbulmaca', 'bakir_tel', 'Bakır tel', 'hammadde', 'elektronik', 3000, 50, 'hurda', true),
  ('istanbulmaca', 'plastik', 'Plastik granül', 'hammadde', 'elektronik', 1200, 50, 'toptanci', true),
  ('istanbulmaca', 'silikon_yonga', 'Silikon yonga', 'hammadde', 'elektronik', 9000, 50, 'ithalat', true),
  ('istanbulmaca', 'pamuk_iplik', 'Pamuk iplik', 'hammadde', 'terzilik', 1500, 50, 'toptanci', true),
  ('istanbulmaca', 'deri', 'Deri', 'hammadde', 'terzilik', 6000, 50, 'toptanci', true),
  ('istanbulmaca', 'kevlar_lif', 'Aramid lif', 'hammadde', 'ekipman', 12000, 50, 'ithalat', true),
  ('istanbulmaca', 'un', 'Un', 'hammadde', 'gida', 800, 50, 'toptanci', true),
  ('istanbulmaca', 'et', 'Et', 'hammadde', 'gida', 4500, 50, 'toptanci', true),
  ('istanbulmaca', 'sebze', 'Sebze', 'hammadde', 'gida', 1000, 50, 'pazar', true),
  ('istanbulmaca', 'kimyasal_baz', 'Kimyasal baz', 'hammadde', 'kimya', 3500, 50, 'toptanci', true),
  ('istanbulmaca', 'kereste', 'Kereste', 'hammadde', 'marangozluk', 3000, 50, 'toptanci', true),
  ('istanbulmaca', 'altin_kulce', 'Altın külçe (gram)', 'hammadde', 'mucevherat', 250000, 100, 'kapalicarsi', true),
  ('istanbulmaca', 'degerli_tas', 'Değerli taş', 'hammadde', 'mucevherat', 180000, 20, 'kapalicarsi', true),
  ('istanbulmaca', 'fren_balatasi', 'Fren balatası', 'parca', 'otomotiv', 16000, 50, null, true),
  ('istanbulmaca', 'lastik', 'Lastik', 'parca', 'otomotiv', 22000, 8, null, true),
  ('istanbulmaca', 'motor_parcasi', 'Motor parçası', 'parca', 'otomotiv', 42000, 10, null, true),
  ('istanbulmaca', 'devre_karti', 'Devre kartı', 'parca', 'elektronik', 26000, 50, null, true),
  ('istanbulmaca', 'kablo_demeti', 'Kablo demeti', 'parca', 'elektronik', 11000, 50, null, true),
  ('istanbulmaca', 'sensor', 'Sensör', 'parca', 'elektronik', 46000, 50, null, true),
  ('istanbulmaca', 'kumas', 'Kumaş topu', 'parca', 'terzilik', 9000, 20, null, true),
  ('istanbulmaca', 'hamur', 'Hamur', 'parca', 'gida', 2000, 20, null, true),
  ('istanbulmaca', 'cozucu', 'Çözücü', 'parca', 'kimya', 8000, 20, null, true),
  ('istanbulmaca', 'tamir_kiti', 'Araç tamir kiti', 'urun', 'otomotiv', 65000, 5, null, true),
  ('istanbulmaca', 'performans_kiti', 'Performans modifiye kiti', 'urun', 'otomotiv', 320000, 1, null, true),
  ('istanbulmaca', 'telefon', 'Akıllı telefon', 'urun', 'elektronik', 240000, 5, null, true),
  ('istanbulmaca', 'guvenlik_kamerasi', 'Güvenlik kamerası', 'urun', 'elektronik', 150000, 5, null, true),
  ('istanbulmaca', 'alarm_sistemi', 'Alarm sistemi', 'urun', 'elektronik', 260000, 3, null, true),
  ('istanbulmaca', 'takim_elbise', 'Takım elbise', 'urun', 'terzilik', 140000, 3, null, true),
  ('istanbulmaca', 'deri_ceket', 'Deri ceket', 'urun', 'terzilik', 90000, 3, null, true),
  ('istanbulmaca', 'koruyucu_yelek', 'Koruyucu yelek', 'urun', 'ekipman', 280000, 2, null, true),
  ('istanbulmaca', 'lahmacun', 'Lahmacun', 'urun', 'gida', 7000, 20, null, true),
  ('istanbulmaca', 'kebap_porsiyon', 'Kebap porsiyonu', 'urun', 'gida', 18000, 10, null, true),
  ('istanbulmaca', 'ilk_yardim', 'İlk yardım çantası', 'urun', 'kimya', 30000, 10, null, true),
  ('istanbulmaca', 'oto_boya', 'Oto boyası', 'urun', 'kimya', 45000, 10, null, true),
  ('istanbulmaca', 'sandalye', 'Sandalye', 'urun', 'marangozluk', 38000, 4, null, true),
  ('istanbulmaca', 'masa', 'Masa', 'urun', 'marangozluk', 90000, 2, null, true),
  ('istanbulmaca', 'altin_yuzuk', 'Altın yüzük', 'urun', 'mucevherat', 620000, 5, null, true),
  ('istanbulmaca', 'tasli_kolye', 'Taşlı kolye', 'urun', 'mucevherat', 980000, 3, null, true)
on conflict (paket, id) do update set ad = excluded.ad, tur = excluded.tur, dal = excluded.dal, deger = excluded.deger, yigin = excluded.yigin, kaynak = excluded.kaynak, aktif = true;

update public.icerik_receteler set aktif = false where paket = 'istanbulmaca' and id not in ('fren_balatasi', 'lastik', 'motor_parcasi', 'tamir_kiti', 'performans_kiti', 'kablo_demeti', 'devre_karti', 'sensor', 'telefon', 'guvenlik_kamerasi', 'alarm_sistemi', 'kumas', 'takim_elbise', 'deri_ceket', 'koruyucu_yelek', 'hamur', 'lahmacun', 'kebap_porsiyon', 'cozucu', 'ilk_yardim', 'oto_boya', 'sandalye', 'masa', 'altin_yuzuk', 'tasli_kolye');
insert into public.icerik_receteler (paket, id, cikti_esya, cikti_adet, girdiler, beceri, min_seviye, sure_sn, istasyon, xp, aktif) values
  ('istanbulmaca', 'fren_balatasi', 'fren_balatasi', 2, '[{"esya":"celik_sac","adet":2},{"esya":"kaucuk","adet":1}]'::jsonb, 'otomotiv', 1, 60, 'atolye', 12, true),
  ('istanbulmaca', 'lastik', 'lastik', 1, '[{"esya":"kaucuk","adet":5},{"esya":"celik_sac","adet":1}]'::jsonb, 'otomotiv', 5, 90, 'atolye', 15, true),
  ('istanbulmaca', 'motor_parcasi', 'motor_parcasi', 1, '[{"esya":"celik_sac","adet":6},{"esya":"kablo_demeti","adet":1}]'::jsonb, 'otomotiv', 15, 240, 'atolye', 40, true),
  ('istanbulmaca', 'tamir_kiti', 'tamir_kiti', 1, '[{"esya":"fren_balatasi","adet":1},{"esya":"lastik","adet":1},{"esya":"kablo_demeti","adet":1}]'::jsonb, 'otomotiv', 10, 120, 'atolye', 30, true),
  ('istanbulmaca', 'performans_kiti', 'performans_kiti', 1, '[{"esya":"motor_parcasi","adet":3},{"esya":"sensor","adet":2},{"esya":"devre_karti","adet":1}]'::jsonb, 'otomotiv', 30, 600, 'atolye', 120, true),
  ('istanbulmaca', 'kablo_demeti', 'kablo_demeti', 2, '[{"esya":"bakir_tel","adet":3},{"esya":"plastik","adet":2}]'::jsonb, 'elektronik', 1, 60, 'elektronik_tezgahi', 10, true),
  ('istanbulmaca', 'devre_karti', 'devre_karti', 1, '[{"esya":"bakir_tel","adet":2},{"esya":"plastik","adet":2},{"esya":"silikon_yonga","adet":1}]'::jsonb, 'elektronik', 8, 150, 'elektronik_tezgahi', 25, true),
  ('istanbulmaca', 'sensor', 'sensor', 1, '[{"esya":"devre_karti","adet":1},{"esya":"silikon_yonga","adet":1}]'::jsonb, 'elektronik', 15, 180, 'elektronik_tezgahi', 35, true),
  ('istanbulmaca', 'telefon', 'telefon', 1, '[{"esya":"devre_karti","adet":2},{"esya":"sensor","adet":1},{"esya":"plastik","adet":4}]'::jsonb, 'elektronik', 25, 480, 'elektronik_tezgahi', 90, true),
  ('istanbulmaca', 'guvenlik_kamerasi', 'guvenlik_kamerasi', 1, '[{"esya":"sensor","adet":2},{"esya":"kablo_demeti","adet":1},{"esya":"plastik","adet":3}]'::jsonb, 'elektronik', 18, 300, 'elektronik_tezgahi', 60, true),
  ('istanbulmaca', 'alarm_sistemi', 'alarm_sistemi', 1, '[{"esya":"sensor","adet":3},{"esya":"devre_karti","adet":2},{"esya":"kablo_demeti","adet":2}]'::jsonb, 'guvenlik', 20, 420, 'elektronik_tezgahi', 80, true),
  ('istanbulmaca', 'kumas', 'kumas', 2, '[{"esya":"pamuk_iplik","adet":6}]'::jsonb, 'terzilik', 1, 90, 'dikis_atolyesi', 10, true),
  ('istanbulmaca', 'takim_elbise', 'takim_elbise', 1, '[{"esya":"kumas","adet":6},{"esya":"pamuk_iplik","adet":2}]'::jsonb, 'terzilik', 15, 600, 'dikis_atolyesi', 70, true),
  ('istanbulmaca', 'deri_ceket', 'deri_ceket', 1, '[{"esya":"deri","adet":6},{"esya":"pamuk_iplik","adet":2}]'::jsonb, 'terzilik', 10, 420, 'dikis_atolyesi', 50, true),
  ('istanbulmaca', 'koruyucu_yelek', 'koruyucu_yelek', 1, '[{"esya":"kevlar_lif","adet":12},{"esya":"kumas","adet":2}]'::jsonb, 'ekipman', 20, 600, 'ekipman_atolyesi', 90, true),
  ('istanbulmaca', 'hamur', 'hamur', 5, '[{"esya":"un","adet":5}]'::jsonb, 'gida', 1, 30, 'mutfak', 4, true),
  ('istanbulmaca', 'lahmacun', 'lahmacun', 4, '[{"esya":"hamur","adet":2},{"esya":"et","adet":1},{"esya":"sebze","adet":2}]'::jsonb, 'gida', 3, 120, 'mutfak', 12, true),
  ('istanbulmaca', 'kebap_porsiyon', 'kebap_porsiyon', 3, '[{"esya":"et","adet":5},{"esya":"sebze","adet":3},{"esya":"hamur","adet":1}]'::jsonb, 'gida', 10, 240, 'mutfak', 30, true),
  ('istanbulmaca', 'cozucu', 'cozucu', 3, '[{"esya":"kimyasal_baz","adet":2}]'::jsonb, 'kimya', 1, 90, 'laboratuvar', 10, true),
  ('istanbulmaca', 'ilk_yardim', 'ilk_yardim', 2, '[{"esya":"cozucu","adet":2},{"esya":"pamuk_iplik","adet":2},{"esya":"plastik","adet":1}]'::jsonb, 'kimya', 8, 180, 'laboratuvar', 25, true),
  ('istanbulmaca', 'oto_boya', 'oto_boya', 2, '[{"esya":"cozucu","adet":3},{"esya":"kimyasal_baz","adet":2}]'::jsonb, 'kimya', 12, 240, 'laboratuvar', 30, true),
  ('istanbulmaca', 'sandalye', 'sandalye', 1, '[{"esya":"kereste","adet":6}]'::jsonb, 'marangozluk', 1, 240, 'marangoz_atolyesi', 20, true),
  ('istanbulmaca', 'masa', 'masa', 1, '[{"esya":"kereste","adet":14},{"esya":"cozucu","adet":1}]'::jsonb, 'marangozluk', 10, 480, 'marangoz_atolyesi', 50, true),
  ('istanbulmaca', 'altin_yuzuk', 'altin_yuzuk', 1, '[{"esya":"altin_kulce","adet":2}]'::jsonb, 'mucevherat', 5, 300, 'kuyumcu_tezgahi', 40, true),
  ('istanbulmaca', 'tasli_kolye', 'tasli_kolye', 1, '[{"esya":"altin_kulce","adet":3},{"esya":"degerli_tas","adet":1}]'::jsonb, 'mucevherat', 20, 600, 'kuyumcu_tezgahi', 110, true)
on conflict (paket, id) do update set cikti_esya = excluded.cikti_esya, cikti_adet = excluded.cikti_adet, girdiler = excluded.girdiler, beceri = excluded.beceri, min_seviye = excluded.min_seviye, sure_sn = excluded.sure_sn, istasyon = excluded.istasyon, xp = excluded.xp, aktif = true;

update public.icerik_isletme_turleri set aktif = false where paket = 'istanbulmaca' and id not in ('oto_servis', 'oto_galeri', 'elektronik_tamirhanesi', 'teknoloji_sirketi', 'guvenlik_sirketi', 'restoran', 'gece_kulubu', 'market', 'eczane', 'giyim_magazasi', 'marangoz_atolyesi', 'kuyumcu', 'emlak_ofisi', 'ekipman_atolyesi');
insert into public.icerik_isletme_turleri (paket, id, ad, istasyonlar, ilgili_meslekler, ruhsat_ucreti, azami_calisan, aciklama, aktif) values
  ('istanbulmaca', 'oto_servis', 'Oto servis', array['atolye']::text[], array['mekanikci']::text[], 1500000, 6, 'Onarım hizmeti ve parça üretimi', true),
  ('istanbulmaca', 'oto_galeri', 'Oto galeri', array[]::text[], array['tuccar','mekanikci']::text[], 4000000, 4, 'Araç alım satımı', true),
  ('istanbulmaca', 'elektronik_tamirhanesi', 'Elektronik tamirhanesi', array['elektronik_tezgahi']::text[], array['elektronikci']::text[], 1200000, 4, 'Cihaz onarımı ve üretimi', true),
  ('istanbulmaca', 'teknoloji_sirketi', 'Teknoloji şirketi', array['elektronik_tezgahi']::text[], array['teknoloji_uzmani','elektronikci']::text[], 6000000, 20, 'Yazılım ve cihaz; sözleşmeli hizmet', true),
  ('istanbulmaca', 'guvenlik_sirketi', 'Güvenlik şirketi', array['elektronik_tezgahi']::text[], array['guvenlik_uzmani']::text[], 3500000, 15, 'Alarm ve kamera kurulumu, koruma', true),
  ('istanbulmaca', 'restoran', 'Restoran', array['mutfak']::text[], array['asci']::text[], 2000000, 10, 'Yemek üretip satar, şube açabilir', true),
  ('istanbulmaca', 'gece_kulubu', 'Gece kulübü', array['mutfak']::text[], array['tuccar']::text[], 5000000, 12, 'Eğlence ve içecek', true),
  ('istanbulmaca', 'market', 'Market', array[]::text[], array['tuccar']::text[], 1000000, 5, 'Gıda ve gündelik ürün perakendesi', true),
  ('istanbulmaca', 'eczane', 'Eczane', array['laboratuvar']::text[], array['doktor','kimyager']::text[], 2500000, 4, 'İlaç ve ilk yardım ürünleri', true),
  ('istanbulmaca', 'giyim_magazasi', 'Giyim mağazası', array['dikis_atolyesi']::text[], array['terzi']::text[], 1500000, 6, 'Giysi üretimi ve satışı', true),
  ('istanbulmaca', 'marangoz_atolyesi', 'Marangoz atölyesi', array['marangoz_atolyesi']::text[], array['marangoz']::text[], 800000, 4, 'Mobilya üretimi', true),
  ('istanbulmaca', 'kuyumcu', 'Kuyumcu', array['kuyumcu_tezgahi']::text[], array['kuyumcu']::text[], 3000000, 3, 'Takı üretimi ve satışı', true),
  ('istanbulmaca', 'emlak_ofisi', 'Emlak ofisi', array[]::text[], array['tuccar']::text[], 2000000, 6, 'Mülk kiralama ve satış aracılığı', true),
  ('istanbulmaca', 'ekipman_atolyesi', 'Ekipman atölyesi', array['ekipman_atolyesi']::text[], array['guvenlik_uzmani']::text[], 3000000, 5, 'Koruyucu donanım üretimi', true)
on conflict (paket, id) do update set ad = excluded.ad, istasyonlar = excluded.istasyonlar, ilgili_meslekler = excluded.ilgili_meslekler, ruhsat_ucreti = excluded.ruhsat_ucreti, azami_calisan = excluded.azami_calisan, aciklama = excluded.aciklama, aktif = true;

