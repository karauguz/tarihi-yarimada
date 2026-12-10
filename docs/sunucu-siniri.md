# Sunucu sınırı: neyi tarayıcı tutar, neyi sunucu

Migration'lar: `supabase/migrations/20261208170000_semt_hakimiyet.sql` (açık 5), `supabase/migrations/20261208180000_sunucu_otoritesi.sql` (açık 1–4) ve `supabase/migrations/20261208190000_sohbet_guvenligi.sql` (açık 6). Altı açığın hepsi kapandı.

## Kural

**Başka bir oyuncuyu etkileyen her şey sunucuda doğar ve sunucuda doğrulanır.** Yalnız oyuncunun kendisini ilgilendiren ilerleme tarayıcıda kalabilir; orada hile yapan yalnız kendini kandırır.

| Nerede | Ne | Neden |
|---|---|---|
| Tarayıcı (`state`) | hikâye, keşif, görevler, araçlar, motorlar, cep parası (`state.money`), XP, stat puanları, esnaftan alınan ve çevrimdışı düşen eşyalar | Kişisel ilerleme. Kimseye zarar vermez. |
| Sunucu, hız sınırıyla | profil seviyesi ve itibar (başkalarına görünen etiket, sıralama) | Tam doğrulama için XP'nin de sunucuda olması gerekir. Şimdilik makul bir sınır yeter. |
| Sunucu, tam yetkili | pazara konabilen eşyalar, kasa parası, ilanlar, satışlar, boss canı ve ödülü, semt sahipliği, yarış süreleri ve sıralaması (kronometre sunucu saatidir; kontrol noktaları sırayla ve en az hızla doğrulanır) | Oyuncular arası değer taşır. İstemciye güvenilemez. |

## Kapatılan ve kalan açıklar (commit `9d4a40f` itibarıyla durum)

1. **Para basma (kritik).** `ilan_satin_al` alıcıdan para düşmüyor ("parayı istemci düşer"), `satis_tahsil` ise satıcıya tam fiyatı ödüyor. İkinci bir hesapla kendi ilanını 1.000.000 ₺'ye "satın alan" oyuncu, değiştirilmiş istemciyle hiç ödemeden satıcı hesabına 1.000.000 ₺ çeker. Bu sınırsız tekrarlanabilir.
2. **Eşya uydurma.** İlan doğrudan tabloya yazılıyor ve `item` istemciden geliyor. `cleanItem` alıcı tarafında değerleri kırpıyor ama eşyanın gerçekten var olup olmadığını kimse bilmiyor. Herkes istediği kadar Efsane üretip satabilir.
3. **Seviye.** `profiles.level` doğrudan güncellenebiliyor (1–999). Konsoldan 999 yazan, başkalarına 999 görünür.
4. **Boss.** `boss_vur` her çağrıda 400 hasar kabul ediyor ama sıklığa bakmıyor. Bir döngüyle 6000 canlık boss 15 çağrıda düşer, ödül de alınır.
5. **Semt.** `semt_al` her kimliği kabul ediyor (listede olmayan semt de açılabiliyor), çete liderini yenme şartını sunucu bilmiyor, `semt_gelir(oran)` oranını istemci seçiyor (en çok 10). *Kapandı: `semt_hakimiyet` migration'ı (liste, reis şartı, 10 dakikada bir semt, en çok 3 semt, oranı sunucu belirler). Semt riskleri `districts.risk` sütunundadır; `ganimet_al` de oradan okur.*
6. **Sohbet ve konum sahteciliği.** `dunya` kanalında yayının içindeki `i` (kimlik) ve `n` (ad) alanlarını istemci yazıyor. Değiştirilmiş istemci başkasının adıyla yazabilir ya da başkasının konumunu bozabilir. Realtime yayınlarında gönderen doğrulanmıyor. *Kapandı: `sohbet_guvenligi` migration'ı.* Kimlik artık yayının içinden değil kanalın adından gelir; kanal izinleri katılırken `realtime.messages` politikalarıyla denetlenir:
   - `oyuncu:<id>`: o oyuncunun konum yayını. Yalnız sahibi yayınlayabilir (`realtime.topic() = 'oyuncu:' || auth.uid()`), giriş yapan herkes dinler. İstemci yayının içindeki alanları yalnız konum olarak okur.
   - `sohbet`: istemci yazamaz. Mesajı `sohbet_yaz(metin)` yayınlar (`realtime.send`): adı ve itibarı profilden okur, saniyede bir ve 30 saniyede en çok 10 mesaja izin verir.
   - `dunya`: yalnız varlık (kim bağlı). Varlık anahtarını istemci seçebildiği için yalnız ipucudur: istemci listedeki her kimliğin `oyuncu:` kanalını dinler (en çok 40), ad, seviye, itibar ve görünüşü `profiles`'tan okur. Biri ancak profili bulunup kendi kanalından konum gelince görünür; sahte anahtar kimseyi şehre sokamaz.
   - `tablolar` (boss, semt) da özel kanal oldu; yalnız dinlenir.
   - Adlar büyük/küçük harf ayırmadan benzersizdir (`profiles_ad_tekil`); kimse başka birinin adını alıp onun gibi yazamaz. İlk girişte verilen `Ad#123` çakışırsa yeni numara denenir.

   Kalan sınırlar: oyuncu kendi konumunu yine istediği gibi bildirebilir (ışınlanma; yalnız kendi görünüşünü etkiler). Sahte varlık anahtarlarıyla istemcilerin boşuna kanal dinlemesi sağlanabilir; bu 40 kanalla sınırlıdır. Panelde **Realtime › Settings › Allow public access** kapatılmalı: veritabanından gönderilen özel yayın zaten yalnız özel kanallara gider, bu ayar genel kanal açmayı da tümden engeller.

## Migration ne yapıyor

**Eşyalar (`esyalar`).** Pazara konabilen eşyalar yalnız sunucuda üretilir:
- `ganimet_al(semt, kademe, lider)`: çete dövüşü kazanılınca çağrılır. Düşme şansı, nadirlik ve bonuslar `rollDrop`/`makeItem` ile aynı kurallardır, ama zarı sunucu atar. İstemcinin söylediği kademe semtin riskinin en çok bir üstü olabilir (gece +1).
  - Hız sınırı: dakikada 8 çete üyesi ya da 2 lider. Lider en çok 5 dakikada bir.
  - Acıma sayacı: Efsane görmeden düşen 40 eşyadan sonraki eşya garanti Efsane.
  - Sunucu deposu en çok 100 eşya tutar.
  - Şans (`sans`) statı sunucuda hesaba katılmaz, çünkü statlar tarayıcıda. Bu yüzden şans yalnız çevrimdışı düşüşlerde ve yiyecekte işe yarar.
- `boss_odul()`: önceki gibi para listesi döndürür. Her öğede ek olarak `esya` (sunucu eşyası: %35 Efsane, gerisi Nadir) bulunur.

**Kasa (`kasa`).** Pazarın parası. Kasaya para yalnız şu yollardan girer:
- `esya_esnafa_sat(eid)`: sunucu eşyasını esnafa satmak. Fiyat `sellPrice` ile aynı, saatlik çarşı çarpanı dahil.
- `satis_tahsil()`: pazardaki satış geliri, %5 vergi düşülür.

Kasadan cebe `kasadan_cek(miktar)` ile para çekilir. **Cepten kasaya para yatırılamaz.** Yatırılabilseydi değiştirilmiş istemci sınırsız para yatırırdı.

**Pazar.** İlan yalnız `ilan_ver(eid, fiyat)` ile verilir, `ilan_geri_cek(lid)` ile çekilir. Tabloya doğrudan yazma ve silme kapatıldı. `ilan_satin_al(lid)` fiyatı alıcının kasasından düşer ve eşyayı alıcıya geçirir; hepsi tek işlemde olur. `item` sütunu, sunucunun yazdığı `{k, r, b}` görüntüsüdür, bu yüzden `cleanItem` aynen çalışır. Yiyecek pazara konamaz (esnafta zaten ucuz). Eski, eşyasız ilanlar satılamaz, sahibi geri çekebilir.

**Profil.** `level`/`karma` sütunlarına doğrudan yazma kapatıldı (`name` ve `look` yazılabilir). Seviye `profil_bildir(seviye, karma)` ile bildirilir. Seviye 2 dakikada bir birikir, kova en çok 30 seviye tutar. Böylece çevrimdışı kasılan seviyeler girişte hemen yetişir, ama 1'den 999'a atlanamaz. Sınırı aşan kısım sonraki bildirimlerde gelir.

**Boss.** Vuruş tavanı 400 olarak kaldı. Oyuncu başına 5 saniyede bir vuruş sınırı eklendi; bir dövüşün sonucu bir kez yazılır.

## İstemcide yapılanlar

Migration bunlar olmadan yayına alınırsa pazar ve profil güncellemesi bozulur. **İkisi aynı anda yayına girmeli.** Aşağıdakilerin hepsi `online.js` ve `mmo.js`'te yapıldı.

`online.js`:
- `netProfileSync`: `profiles.update({level, karma})` yerine `rpc('profil_bildir', {p_seviye, p_karma})`. Dönen `level`'i `NET.prof.level`'e yaz. Yanlarına iki değişiklik:
  - `mpMe().l` alanına `NET.prof.level` (sunucunun kabul ettiği seviye) gitsin.
  - Sunucu geride kaldıysa 2 dakikada bir yeniden denensin.
- `netMarketPut(item, price)` → `rpc('ilan_ver', {eid: item.sid, p_fiyat: price})`.
- `netMarketWithdraw(id)` → `rpc('ilan_geri_cek', {lid: id})`. Dönüş `{ok, esya}`; `esya` `{sid, k, r, b}`.
- `netMarketBuy(id)`: dönüş artık `{ok, hata}` ya da `{ok: true, price, item}`. `null` kontrolü yerine `ok` kontrolü gerekir.
- `netMarketCollect()`: dönen tutar **kasaya** girer. Cebe `money()` ile eklenmemeli.
- `netMarketList()`: `.not('esya_id', 'is', null)` eklenmeli (eski ilanlar görünmesin).
- Yeni: `netKasa()` (`from('kasa').select('bakiye')`), `netKasadanCek(m)`, `netGanimet(semt, kademe, lider)`, `netEsnafaSat(sid)`, `netEsyalarim()` (`from('esyalar').select('*')`).

`mmo.js`:
- **Eşyada `sid`**: sunucu eşyası çantada `{id, k, r, b, sid}` olarak durur. `sid` olmayan eşya bağlıdır. SAT sekmesinde PAZARA KOY yalnız `sid`'li eşyalarda görünür.
- **`rollDrop`**: çevrimiçiyken yerel zar yerine `netGanimet(G.d, G.tier, liderMi)` çağrılır (`liderMi`: semt hâkimiyeti dalındaki çete lideri işareti), gelen eşya `addItem` ile çantaya konur. Çevrimdışıyken bugünkü gibi yerel düşer (bağlı). Yiyecek düşüşü yerel kalır.
- **`bossPay`**: her öğedeki `esya` çantaya eklenir. Yerel `rollDrop({tier:3, boss:true})` yalnız çevrimdışıyken çalışır.
- **Esnafa satış (`bzSell`)**: `sid`'li eşya için `netEsnafaSat(sid)` çağrılır. Para kasaya gider, ekranda "kasaya ₺X" yazar.
- **Oyuncu pazarı sekmesi**: fiyatlar ve AL düğmesinin etkinliği `state.money` yerine kasa bakiyesine bakar. Sekmenin üstünde kasa bakiyesi ve **KASADAN ÇEK** düğmesi olur.
- **Çanta ile sunucu deposu**: girişte `netEsyalarim()` ile sunucu eşyaları çekilir. Çantada olmayan `sid`'ler eklenir; çantadaki `sid`'li ama sunucuda olmayanlar silinir (başka cihazda satılmış). Kuşanılan eşyalar da (`r.eq`) aynı kontrolden geçer.

## Yayına alma sırası

1. Migration'ı bir Supabase dalında (branch) ya da yerel Postgres'te çalıştırıp dene (aşağıdaki test listesi).
2. İstemci değişikliklerini aynı dalda bitir.
3. Migration'ı canlı projeye uygula: `supabase db push` ya da panodaki SQL editörü.
4. İstemciyi hemen ardından yayınla. Arada geçen sürede pazara ilan verilemez, geri çekme de çalışmaz. Satın alma güvenli kalır, sadece hata döner.

## Test listesi

> **Not (Faz 0, 2026-12-11):** `tools/test_sunucu.mjs` depoda yok; hiçbir dalın geçmişinde de bulunmuyor (`git log --all -- tools/test_sunucu.mjs` boş). Aşağıdaki komut bu yüzden bugün çalıştırılamaz. Migration'ın gerçek adı `20261208180000_sunucu_otoritesi.sql`'dir; komuttaki `…160000…` adı eskidir. Ayrıca bu komut `semt_hakimiyet`, `sohbet_guvenligi` ve sonraki migration'ları kapsamaz. Betiğin yeniden yazılıp depoya eklenmesi Faz 2'nin (ekonomi otoritesi) test işidir. Aşağıdaki liste o testin kapsaması gerekenleri anlatır.

`tools/test_sunucu.mjs`, iki migration'ı PGlite'ta (Node içinde çalışan Postgres) Supabase'i taklit eden bir ortamda çalıştırır: `anon`/`authenticated` rolleri, `auth.uid()`, varsayılan yetkiler. Ardından aşağıdakileri ve fazlasını dener (68 kontrol). PGlite'ı depoya eklemeden geçici bir klasöre kur:

```bash
mkdir -p /tmp/pg && (cd /tmp/pg && npm init -y && npm install @electric-sql/pglite@0.6.2)
node tools/test_sunucu.mjs /tmp/pg supabase/migrations/20261208120000_cevrimici.sql supabase/migrations/20261208180000_sunucu_otoritesi.sql
```

PGlite tek bağlantılıdır. Bu yüzden aynı ilanı iki kişinin aynı anda alması gibi eşzamanlılık durumları burada denenemez; onlar satır kilidine (`for update`) dayanır ve Supabase dalında denenmelidir.

- İki hesap: A çete keser → `ganimet_al` eşya döndürür → A `ilan_ver` → B'nin kasası boşken `ilan_satin_al` "kasada yeterli para yok" der → B esnafa sunucu eşyası satıp kasayı doldurur → satın alır → eşya B'nin `esyalar`'ında, A `satis_tahsil` ile fiyatın %95'ini kasaya alır.
- A kendi ilanını alamaz. Aynı ilanı iki kişi aynı anda alırsa yalnız biri alır.
- `listings`'e doğrudan `insert`/`delete` reddedilir. `esyalar`, `kasa`, `sinirlar`'a istemciden yazılamaz. `sinirlar` okunamaz.
- `ganimet_al`: dakikada 9. çağrı "çok hızlı" der. Güvenli semtte (risk 0) kademe 2 reddedilir. Bilinmeyen semt hata verir.
- `profil_bildir(999, 0)`: yeni hesapta en çok +30 döner, sonra 2 dakikada bir +1.
- `boss_vur`: 5 saniye içinde ikinci vuruş `yavas: true` döner, hasar yazılmaz.

## Kararlar

- **Cepten kasaya yatırma yok** (karar verildi). Pazar yalnız eşya satışından gelen parayla döner. Oyuncu taksi ve kurye parasıyla pazardan alışveriş yapamaz, önce eşya satması gerekir. İstenirse günlük üst sınırlı bir yatırma (ör. günde 5.000 ₺) eklenebilir. O zaman hile yapanın kazancı günde o kadarla sınırlı kalır.
- **XP şimdilik tarayıcıda** (karar verildi). İleride taşınırsa: seviyenin tam doğrulanması için gerekir. Çete dövüşleri zaten `ganimet_al`'a gittiği için XP de oradan verilebilir. Görevler ve keşifler için ayrı çağrılar gerekir.
- **Sohbet/konum doğrulaması** (açık 6) ayrı iş olarak ele alınmalı.
