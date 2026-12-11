// İçerik paketlerinden (content/<paket>/*.json) sunucu katalog SQL'i üretir. Veritabanına bağlanmaz, yalnız metin üretir.
//
//   node tools/icerik/katalog.js                  -> SQL'i ekrana yazar
//   node tools/icerik/katalog.js --cikti x.sql    -> dosyaya yazar
//
// Önce içerik denetimini çalıştırır; HATA varsa SQL üretmez.
// Kurallar: kimlikler kalıcıdır. Katalogdan kayıt silinmez; içerikten çıkarılan kayıt "aktif = false" olur
// (oyuncunun envanterindeki ya da defterindeki eski bir eşya kimliği kırık kalmasın diye).
// Çıktı belirlenimcidir (aynı içerik → aynı SQL): PR'da farkı okunabilir.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const KOK = path.resolve(__dirname, '..', '..'), ICERIK = path.join(KOK, 'content');
const i = process.argv.indexOf('--cikti'), CIKTI = i > 0 ? process.argv[i + 1] : null;

try { execFileSync(process.execPath, [path.join(KOK, 'tools', 'denetim', 'icerik.js')], { stdio: 'pipe' }); }
catch (e) { process.stderr.write(String(e.stdout || '') + '\nİçerik denetimi HATA verdi; katalog üretilmedi.\n'); process.exit(1); }

const q = v => v == null ? 'null' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const j = v => `${q(JSON.stringify(v))}::jsonb`;
const satir = [];
const yaz = s => satir.push(s);

yaz(`-- ÜRETİLDİ: node tools/icerik/katalog.js — elle düzenlemeyin; content/ değiştirip yeniden üretin.`);
yaz(`-- DURUM: taslak, uygulanmaz (supabase/migrations dışında). Faz 2 defteriyle birlikte migration'a taşınacak.`);
yaz('');
yaz(`create table if not exists public.icerik_beceriler (paket text not null, id text not null, ad text not null, tur text not null check (tur in ('uretim','hizmet')), aciklama text, aktif boolean not null default true, primary key (paket, id));`);
yaz(`create table if not exists public.icerik_meslekler (paket text not null, id text not null, ad text not null, ana_beceri text not null, yan_beceriler text[] not null, silahsiz_ilerleme boolean not null, aciklama text, aktif boolean not null default true, primary key (paket, id), foreign key (paket, ana_beceri) references public.icerik_beceriler (paket, id));`);
yaz(`create table if not exists public.icerik_esyalar (paket text not null, id text not null, ad text not null, tur text not null check (tur in ('hammadde','parca','urun')), dal text not null, deger bigint not null check (deger > 0), yigin int not null check (yigin > 0), kaynak text, aktif boolean not null default true, primary key (paket, id), foreign key (paket, dal) references public.icerik_beceriler (paket, id));`);
yaz(`create table if not exists public.icerik_receteler (paket text not null, id text not null, cikti_esya text not null, cikti_adet int not null check (cikti_adet > 0), girdiler jsonb not null, beceri text not null, min_seviye int not null check (min_seviye between 1 and 100), sure_sn int not null check (sure_sn > 0), istasyon text not null, xp int not null check (xp >= 0), aktif boolean not null default true, primary key (paket, id), foreign key (paket, cikti_esya) references public.icerik_esyalar (paket, id), foreign key (paket, beceri) references public.icerik_beceriler (paket, id));`);
yaz(`create table if not exists public.icerik_isletme_turleri (paket text not null, id text not null, ad text not null, istasyonlar text[] not null, ilgili_meslekler text[] not null, ruhsat_ucreti bigint not null check (ruhsat_ucreti >= 0), azami_calisan int not null check (azami_calisan >= 0), aciklama text, aktif boolean not null default true, primary key (paket, id));`);
for (const t of ['beceriler', 'meslekler', 'esyalar', 'receteler', 'isletme_turleri']) {
  yaz(`alter table public.icerik_${t} enable row level security;`);
  yaz(`do $$ begin create policy "katalog herkese açık" on public.icerik_${t} for select to anon, authenticated using (true); exception when duplicate_object then null; end $$;`);
}
yaz('');

const oku = (p, d) => JSON.parse(fs.readFileSync(path.join(ICERIK, p, d + '.json'), 'utf8')).kayitlar;
const arr = a => `array[${a.map(q).join(',')}]::text[]`;
const paketler = fs.readdirSync(ICERIK, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
for (const p of paketler) {
  yaz(`-- ---------------------------------------------------------------- paket: ${p}`);
  const tablo = (ad, kolonlar, kayitlar, deger) => {
    yaz(`update public.icerik_${ad} set aktif = false where paket = ${q(p)} and id not in (${kayitlar.map(k => q(k.id)).join(', ') || "''"});`);
    if (!kayitlar.length) return;
    yaz(`insert into public.icerik_${ad} (paket, ${kolonlar.join(', ')}, aktif) values`);
    yaz(kayitlar.map(k => `  (${q(p)}, ${deger(k).join(', ')}, true)`).join(',\n'));
    yaz(`on conflict (paket, id) do update set ${kolonlar.filter(c => c !== 'id').map(c => `${c} = excluded.${c}`).join(', ')}, aktif = true;`);
    yaz('');
  };
  tablo('beceriler', ['id', 'ad', 'tur', 'aciklama'], oku(p, 'beceriler'), k => [q(k.id), q(k.ad), q(k.tur), q(k.aciklama)]);
  tablo('meslekler', ['id', 'ad', 'ana_beceri', 'yan_beceriler', 'silahsiz_ilerleme', 'aciklama'], oku(p, 'meslekler'),
    k => [q(k.id), q(k.ad), q(k.ana_beceri), arr(k.yan_beceriler || []), q(k.silahsiz_ilerleme), q(k.aciklama)]);
  tablo('esyalar', ['id', 'ad', 'tur', 'dal', 'deger', 'yigin', 'kaynak'], oku(p, 'esyalar'),
    k => [q(k.id), q(k.ad), q(k.tur), q(k.dal), q(Math.round(k.deger * 100)), q(k.yigin), q(k.kaynak)]);   // deger kuruş
  tablo('receteler', ['id', 'cikti_esya', 'cikti_adet', 'girdiler', 'beceri', 'min_seviye', 'sure_sn', 'istasyon', 'xp'], oku(p, 'receteler'),
    k => [q(k.id), q(k.cikti.esya), q(k.cikti.adet), j(k.girdiler), q(k.beceri), q(k.min_seviye), q(k.sure_sn), q(k.istasyon), q(k.xp)]);
  tablo('isletme_turleri', ['id', 'ad', 'istasyonlar', 'ilgili_meslekler', 'ruhsat_ucreti', 'azami_calisan', 'aciklama'], oku(p, 'isletme_turleri'),
    k => [q(k.id), q(k.ad), arr(k.istasyonlar || []), arr(k.ilgili_meslekler || []), q(Math.round(k.ruhsat_ucreti * 100)), q(k.azami_calisan), q(k.aciklama)]);
}
const sql = satir.join('\n') + '\n';
if (CIKTI) { fs.writeFileSync(CIKTI, sql); process.stderr.write(`katalog yazıldı: ${CIKTI} (${paketler.length} paket)\n`); } else process.stdout.write(sql);
