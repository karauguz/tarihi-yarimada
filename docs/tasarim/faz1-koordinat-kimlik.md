# Faz 1 tasarımı: sabit koordinat ve kalıcı yapı kimliği

Durum: **taslak, onay bekliyor.** Bu belge Faz 0'da yazıldı. Onay olmadan uygulanmaz.

## Amaç

Mülk, işletme, kira ve adres gibi sistemlerin bağlanacağı iki temeli kurmak:

1. Harita büyüdükçe kaymayan bir koordinat sistemi.
2. OSM verisi değişse bile kaybolmayan yapı kimlikleri.

Oynanış, görsel kalite ve ekonomi bu fazda değişmez.

## Bugünkü durum (Faz 0 incelemesi)

- Oyun koordinatı: `x = (boylam − lon0) · 84020`, `y = (lat0 − enlem) · 111320`, metre. Köken haritanın kuzeybatı köşesi (`data.js` `lat0`, `lon0`).
- Kuzey sınırı büyüyünce köken kayıyor. Levent genişlemesinde 6.233,92 m kaydı.
  - `eminonu.js` ve `yaris.js` elle kaydırıldı.
  - Kayıttaki GPS hedefi `state.koken` ile düzeltiliyor.
  - Sunucudaki `notlar.x/y` düzeltilmiyor.
- Sınır ve köken üç dosyada elle eşleniyor: `build_map.py`, `isiklar.py`, `sorgu.py`. Faz 0'dan beri `tools/denetim/veri.js` uyuşmazlığı yakalıyor.
- Bina kimliği `OSM id % 100000`. Çakışır, kalıcı değil ve OSM'ye bağlı.
- Izgaralar (`GRID`, `CGRID`, `TILES`, `MASK`, `HG`) 0'dan başlayıp haritanın genişliği kadar sürüyor. Negatif koordinat yok.

## 1. Sabit şehir koordinat sistemi

**Karar önerisi:** Bugünkü köken (41.125, 28.915) İstanbul'un *kalıcı* kökeni olarak dondurulur. Böylece bugünkü bütün koordinatlar, kayıtlar ve sunucu verisi olduğu gibi geçerli kalır; Faz 1 hiçbir şeyi kaydırmaz.

- **Köken ile harita sınırı ayrılır.**
  - **Uygulandı (Faz 1.1):** köken ve sınır `tools/sehir/istanbul.json`'da (`{ id, surum, koken, kx, ky, sinir }`). `bolgeler.json` yerine ayrı dosya seçildi: sınır editörü `bolgeler.json`'ı kendi kopyasından yazdığı için ek alanı düşürebilirdi.
  - Harita sınırı ayrı bir alan olur.
  - Kuzeye ya da batıya genişleme negatif koordinat üretir. Köken değişmez.
- **Izgaralar kendi başlangıç noktasıyla çalışır.** `data.js`'e `x0, y0` (haritanın sol üst köşesi, oyun koordinatında) eklenir. Izgara dizini `(x − x0) / hücre` olur. İlk sürümde `x0 = y0 = 0` olduğu için davranış değişmez. Kodda `clamp(x/GC, …)` geçen yerler tek tek `(x − X0)` ile güncellenir; liste uygulamada çıkarılır.
- **Tek kaynak.** `build_map.py`, `isiklar.py`, `sorgu.py`, `yukseklik.mjs` kökeni ve sınırı yalnız `bolgeler.json`'dan okur. `veri.js` denetimi kökenin bu dosyayla aynı olduğunu da doğrular.
- **Sabit koordinatlı modüller** (`eminonu.js`, `yaris.js`) `P(enlem, boylam)`'a çevrilir. Böylece köken bir gün değişse bile kendiliğinden doğru kalırlar. Sonuç değişmez: denetimdeki sabit noktalar aynı yere düşmeli.
- **Şehir başına ölçek.** `kx` bugün 41° enleme göre sabit. Yeni bir şehir kendi `kx`'ini taşır. İstanbul'unki değişmez.
- **Sunucuda saklanan konum kuralı.** Yeni tablolar konumu `(sehir, x, y)` olarak, şehrin sabit kökenine göre tutar. Var olan `notlar` tablosuna `sehir` ve `koken_surum` sütunları eklenir (varsayılan `istanbul`, `1`).

Uzun vadede (yeni şehirler) her şehir kendi sabit kökenini taşır. Şehir değişimi bir yükleme ekranıyla olur; dünya koordinatları şehirler arasında karışmaz. Bu, Faz 4'teki dünya paketlerinin temelidir.

## 2. Notlar tablosundaki kayma: araştırma ve düzeltme

Faz 0'da hiçbir veri değişmedi. Faz 1'in ilk işi araştırma, ikincisi (ayrı onayla) düzeltmedir.

**Araştırma, salt okunur:**

1. **Gerçek yayın zamanları.** Commit zamanına bakılmaz. GitHub Pages yayın geçmişi okunur. Depo herkese açıksa kimlik doğrulaması gerekmez.
   - `GET /repos/karauguz/tarihi-yarimada/deployments?environment=github-pages` ve her yayının `statuses`'ı (`success` zamanı).
   - Gerekirse `GET /repos/{owner}/{repo}/pages/builds` (yetki ister).
   - Aranan iki an:
     - **A:** notlar özelliğini içeren ilk başarılı yayın (`74c1c89` ya da sonrası).
     - **B:** köken kaymasını içeren ilk başarılı yayın (`db64cb0` ya da sonrası).
   **Faz 0'da okunan sonuç** (GitHub API, `deployments?environment=github-pages` ve her yayının `statuses`'ı; kimlik doğrulamasız, 2026-12-11):

   | Yayın | Commit | Başarılı (UTC) | Türkiye saati |
   |---|---|---|---|
   | Notlar özelliğini içeren ilk yayın (`74c1c89` bu commit'in atası) | `f10f279` | 2026-12-10 20:52:47 | 23:52:47 |
   | Köken kaymasını içeren ilk yayın | `db64cb0` | 2026-12-10 21:21:58 | 00:21:58 |

   - **A = 2026-12-10T20:52:47Z**, **B = 2026-12-10T21:21:58Z**. Kesin aralık yaklaşık 29 dakika.
   - Commit zamanlarıyla fark küçük (yaklaşık 1–2 dk), ama karar yayın zamanına göre verilir.
   - A'dan önceki yayın (`a9fe573`, 18:47Z) notlar kodunu içermiyor: A'dan önce yazılmış not olamaz (tablo o sırada boştu ya da yalnız deneme notu vardı).
   - B'den sonra da eski sekmeler yenilenene dek eski kökenle not yazabilir. Bu yüzden B sonrası satırlar da 3. adımdaki y sınamasından geçer.

2. **Etkilenen satırlar.** `created_at` A ile B arasındaki notlar eski kökene göre yazılmıştır. B'den sonrakiler yenisine göre yazılmıştır. Panoda yönetici şunu çalıştırır:

   ```sql
   -- salt okunur: A–B aralığındakiler kesin eski kökenli; B'den sonraki 24 saat elle incelenecek
   select id, created_at, x, y, y + 6233.92 as y_eski_kokenle, left(metin, 80) as metin,
          case when created_at < '2026-12-10T21:21:58Z' then 'kesin-eski-koken' else 'supheli' end as durum
   from public.notlar
   where created_at >= '2026-12-10T20:52:47Z'
     and created_at <  '2026-12-11T21:21:58Z'
   order by created_at;
   ```

3. **Sınır durumu.** Oyuncunun sekmesi B'den önce açılmış ve B'den sonra not bırakmışsa not eski kökenle yazılmıştır. Koordinata bakarak kesin ayrım **yapılamaz**: eski haritanın boyu ≈9.900 m olduğu için eski kökenle yazılmış bir notun y'si 0–9.900 m arasındadır; bu aralık yeni kökenle yazılmış meşru notlarla (Levent–Maslak y < 6.234, Tarihi Yarımada y ≈ 12.000) kısmen çakışır. Bu yüzden B'den sonraki 24 saatteki notlar "şüpheli" listesine alınır ve her biri iki konumda (olduğu gibi ve y + 6.233,92) haritada gösterilip not metniyle birlikte elle değerlendirilir. A–B aralığındaki notların hepsi eski kökenle yazılmıştır; onlarda belirsizlik yoktur.

**Düzeltme (ayrı onay):**
- Tek seferlik `update notlar set y = y + 6233.92 where id in (…)`.
- Öncesinde etkilenen satırların yedeği alınır (`create table notlar_yedek_faz1 as …`).
- Geri dönüş: yedekten geri yaz.

## 3. Kalıcı yapı kimliği (OSM'den bağımsız)

**İlke:** Oyunun yapı kimliği (`yid`) oyunun kendi kaydıdır. OSM kimliği yalnızca *kaynak referansıdır*. OSM'de bir bina silinip yeniden çizilse, bölünse ya da kimliği değişse bile satın alınmış bir mülkün `yid`'si kaybolmaz. Gerekirse insan kararına düşer.

> **Uygulandı (Faz 1.2, 2026-12-11):** kayıt defteri `tools/sehir/istanbul-yapilar.tsv` (TSV, yid sırasıyla; JSONL yerine, boyut için: 78.636 yapı ≈ 3,8 MB). Eşleştirme `tools/kimlik/eslestir.py`, birim testleri `tools/kimlik/test_eslestir.py` (17 senaryo, her PR'da). `build_map.py` kayıt defteri varsa her binaya yid verir ve `data.js`'e fark kodlu `Y` dizisi ekler; önceki `data.js` eski tabanların kaynağıdır (`--onceki` ile başka dosya verilebilir). Kaynak biçimi `w123#0` (tür, OSM kimliği, halka sırası); bir OSM kaydı birden çok bina verebildiği için halka sırası gerekir. `yid` dışarıya `ist-y-0000123` biçiminde gösterilir; içeride tamsayıdır. Oyun kodu `Y`'yi henüz kullanmıyor. Meta alanlarından yalnız OSM `building` türü (`tur`) kayıtlı; adres, kat ve semt sonraki adım.

### Kayıt defteri

`packs/istanbul/yapilar.jsonl`, satır başına bir yapı. Yalnız eklenir, hiçbir `yid` silinmez ve yeniden kullanılmaz.

```json
{"yid":"ist-y-0000123","durum":"aktif","kaynak":[{"tur":"osm-way","id":123456789,"surum":7,"tarih":"2026-12-11"}],
 "merkez":[4779.2,12011.98],"alan":412.5,"taban_ozeti":"b3f1…","yukseklik":17.6,"kullanim":"konut","semt":"Eminönü"}
```

- `yid`: şehir öneki + sıra numarası. Opaktır; içinden OSM kimliği çıkarılamaz.
- `durum`: `aktif`, `emekli` (haritadan kalktı, kimlik saklı) ya da `inceleme` (otomatik eşleşmedi, insan kararı bekliyor).
- `kaynak`: OSM referanslarının geçmişi. Bir yapının birden fazla OSM nesnesinden gelmesi de desteklenir (podyum + kule parçası).
- `taban_ozeti`: 1 m'ye yuvarlanmış taban çokgeninin özeti. Değişiklik tespiti için kullanılır.

Postgres'te aynı bilgi `yapilar` tablosunda durur (`yid` birincil anahtar). Mülk, işletme ve kira tabloları `yid`'ye yabancı anahtarla bağlanır. Tablo, kayıt defterinden üretilen tohum migration'ıyla doldurulur.

### Harita yeniden üretilirken eşleştirme

`build_map.py` çıktısı kayıt defteriyle eşleştirilir (`tools/kimlik/eslestir.py`):

1. **Aynı OSM kimliği**, merkez 15 m'den yakın → aynı `yid`. Taban değiştiyse yeni özet ve geometri yazılır.
2. **OSM kimliği farklı** ama taban örtüşmesi (IoU) ≥ 0,6 ve merkez 10 m'den yakın → aynı `yid`. Yeni OSM referansı `kaynak`'a eklenir. (OSM'de bina silinip yeniden çizilmiş.)
3. **Bölünme** (bir eski yapı birkaç yeni parçaya) → `yid` en büyük örtüşen parçada kalır, öteki parçalar yeni `yid` alır. Eski yapı sahipliyse durum `inceleme` olur.
4. **Birleşme** (birkaç eski yapı tek yeni yapıya) → en büyük örtüşen eski `yid` kalır, ötekiler `emekli` olur. Emekli olanlardan biri sahipliyse `inceleme`.
5. **Eşleşmeyen eski yapı** → `emekli`. Sahipliyse derleme **HATA** verir ve durur: sahipli bir yapı sessizce kaybolamaz. Bir insan karar verir: başka bir `yid`'ye taşı, tazmin et ya da yapıyı elle koru.
6. **Yeni yapı** → yeni `yid`.

Eşleştirme raporu (kaç yapı korundu, değişti, emekli oldu, incelemeye düştü) derlemenin çıktısıdır ve PR'a eklenir.

### Birimler

Mülk ve işletme çoğu zaman yapının tamamı değil bir birimidir (daire, dükkân, ofis katı). `birimler` tablosu (`bid`, `yid`, `tur`, `kat`, `alan`) Faz 6'da (işletme ve mülk) kullanılır. Faz 1 yalnız `yid`'yi kurar. Birim kimliği de aynı kuralla kalıcı olur: yapı emekli olursa birimi de incelemeye düşer.

### Oyunda kullanımı

- `data.js` bina kaydındaki `id%100000` alanı yerinde kalır, çünkü görsel çeşitlilik tohumu olarak kullanılıyor. Değişirse binaların görünüşü değişirdi.
- Yanına ayrı bir dizi olarak bina başına `yid` sıra numarası eklenir.
- Oyun içi sorgu: `yapiAt(x, y)` → `yid`, var olan çarpışma ızgarasından.

## 4. Bina meta alanları

Kayıt defteri ve oyun içinde bina başına:
- `kullanim`: OSM `building`, `amenity`, `shop`, `office` etiketlerinden eşlenir (konut, ticaret, ofis, kamu, dini, sanayi, belirsiz).
- `adres`: `addr:street`, `addr:housenumber`; yoksa en yakın sokak adı.
- `kat`: kat sayısı.
- `semt`.

Bunlar Faz 5–6'daki işletme ve mülk sistemlerinin girdisidir. Faz 1'de yalnız üretilir ve saklanır, oynanışa bağlanmaz.

## Testler (Faz 1'de eklenecek)

- Denetim:
  - köken `bolgeler.json` = `data.js` = betikler;
  - her binanın `yid`'si var ve benzersiz;
  - kayıt defterinde silinmiş satır yok.
- Eşleştirme birim testleri: aynı OSM, yeniden çizilmiş, bölünmüş, birleşmiş, silinmiş, yeni yapı. Sahipli yapı silinince HATA.
- Mevcut duman testleri ve koruma testleri değişmeden geçer.
- Kanıt: Faz 1 öncesi ve sonrası aynı konumda ekran görüntüsü ve `renderer.info` eşit.

## Geri dönüş

- Her adım ayrı commit.
- Köken dondurma ve `P()` dönüşümü davranışı değiştirmediği için revert'i güvenlidir.
- `yapilar` tablosu ilk aşamada hiçbir şeye bağlı değildir; düşürülebilir.
- Notlar düzeltmesi yedek tablodan geri alınır.

## Onay gereken kararlar

1. Bugünkü kökeni (41.125, 28.915) İstanbul'un kalıcı kökeni olarak dondurmak.
2. `yid` biçimi (`ist-y-0000123`) ve kayıt defterinin depoda (`packs/istanbul/yapilar.jsonl`) durması.
3. Sahipli yapı eşleşmediğinde derlemenin durması (HATA). Öneri: evet.
4. Notlar düzeltmesinin araştırma sonucuna göre ayrıca onaylanması.
