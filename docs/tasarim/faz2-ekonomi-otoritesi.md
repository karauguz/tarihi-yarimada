# Faz 2 tasarımı: sunucu otoriteli ekonomi

Durum: **taslak, onay bekliyor.** Bu belge Faz 0'da yazıldı. Onay olmadan uygulanmaz. Faz 1'in (sabit koordinat ve yapı kimliği) bitmiş olmasını gerektirmez, ama Faz 1'den sonra yapılması önerilir.

## Amaç

Para, değer taşıyan eşya ve ilerleme yalnız sunucuda doğar, el değiştirir ve yok olur. Tarayıcıda değiştirilen bir değer ekonomik avantaj sağlamaz. Meslek, crafting, işletme ve mülk sistemleri bu temelin üstüne kurulur.

## Bugünkü durum (Faz 0 incelemesi)

| Ne | Nerede | Not |
|---|---|---|
| Cep parası (`state.money`) | Tarayıcı | `money(v)` 8 dosyada yaklaşık 51 çağrı. Bulut kaydı bütün `state`'i istemciden yazar (`online.js` `netUpload`). |
| XP, seviye, statlar, eşyalar (bağlı), araçlar | Tarayıcı | Seviye sunucuya hız sınırıyla bildiriliyor (`profil_bildir`). |
| Kasa (`kasa.bakiye bigint`), pazar ilanları, sunucu eşyaları | Sunucu | `sunucu_otoritesi.sql`. Kasaya yalnız eşya satışıyla para girer. |
| Boss ödülü, semt haracı, yarış ödülü | Karışık | Hakkı sunucu belirler, para cebe istemcide eklenir. |

Sonuç: oyuncular arası değer taşıyan kanallar (pazar, kasa) korunuyor. Ama oyuncunun kendi zenginliği istemcide ve konsoldan yazılabilir. Oyunun %70'i ekonomi olacağı için bu sınır kalkmalı.

## Model: çift kayıtlı defter

Para bir sayaç değil, hareketlerin toplamıdır. Her işlem en az iki satırdır: bir hesaptan çıkan, ötekine giren. Toplam her zaman sıfırdır.

```
hesaplar(hid, sahip_tur['oyuncu'|'sistem'|'isletme'|'sirket'], sahip_id, tur['cuzdan'|'kasa'|…], para_birimi='TRY', bakiye bigint, check bakiye >= 0 (sistem hariç))
islemler(iid, tur, aciklama, idem_anahtar unique, olusturan, created_at)
defter(id, iid → islemler, hid → hesaplar, tutar bigint)   -- işlem başına toplam = 0
```

- **Tutarlar tamsayıdır**, kuruş cinsinden. Kayan nokta kullanılmaz.
- **Sistem hesapları** paranın nereden doğduğunu ve nereye gittiğini gösterir:
  - Kaynaklar: `kaynak:is_odemesi`, `kaynak:balik`, `kaynak:boss`, `kaynak:haraç`…
  - Bataklar: `batak:vergi`, `batak:tamir`, `batak:yakit`, `batak:kira`, `batak:ruhsat`…
  - Enflasyon bu hesaplardan günlük olarak ölçülür: kaynaklar ile bataklar arasındaki fark, kişi başı para arzı.
- **Bakiye** `hesaplar.bakiye`'de önbellektir. Defterden yeniden hesaplanabilir. Gece çalışan bir denetim ikisini karşılaştırır.
- **Her para hareketi tek bir `SECURITY DEFINER` fonksiyondan geçer:** `defter_yaz(tur, kalemler, idem)`. Tablolara istemciden doğrudan yazma yoktur (RLS + `revoke`). Aynı `idem_anahtar` ile ikinci çağrı ilk sonucu döndürür; ağ tekrarları para çoğaltamaz.
- **Bugünkü `kasa`** bu modelde oyuncunun `kasa` türündeki hesabıdır. Var olan bakiyeler açılış işlemiyle taşınır.

## Para kazanma: istemciye güvenmeden

Sunucu oyun dünyasını simüle etmiyor (gerçek zamanlı sunucu Faz 7'de). Bu yüzden kazanç doğrulaması şu dört araçla yapılır:

1. **Oturumlu işler.**
   - `is_baslat(tur, hedef)` sunucuda bir iş satırı açar: başlangıç, hedef, mesafe, zaman.
   - `is_bitir(is_id)` en kısa makul süreyi denetler (mesafe / azami hız) ve ödemeyi sunucu hesaplar.
   - Taksi, kurye, otobüs ve polis işleri bu kalıba girer.
2. **Sunucu zarı.** Balık, ganimet gibi şansa bağlı kazançlarda zarı sunucu atar. Bugünkü `ganimet_al` deseni sürer.
3. **Saatlik ve günlük tavan.** Her kaynak türü için oyuncu başına tavan ve hız sınırı. Hile yapan istemci en çok tavan kadar kazanır.
4. **Pahalı, nadir ödüller** (boss, yarış, semt haracı) zaten sunucuda hesaplanıyor. Yalnız para cebe istemcide değil, deftere yazılır.

`money(v, neden)`'in istemcideki çağrıları kategorilere ayrılır:
- (a) sunucu çağrısına dönüşecek kazançlar;
- (b) sunucu çağrısına dönüşecek harcamalar (tamir, araç alımı, kira…);
- (c) kaldırılacak ya da kozmetik kalanlar.

Çağrıların tam listesi Faz 2'nin ilk işidir: 51 çağrı tek tek tabloya dökülür.

## İstemci

- `state.money` kalkar. Yerine `NET.cuzdan` gelir: sunucudan okunan, Realtime ya da işlem dönüşüyle güncellenen salt okunur değer. HUD ve menüler buna bakar.
- Bulut kaydı (`saves`) yalnız kişisel ve ekonomik değeri olmayan durumu tutar: ayarlar, keşif işaretleri, hikâye ilerlemesi. Ekonomik alanlar sunucu tarafında yok sayılır.
- **Misafir (girişsiz) oyun:** ayrı, yerel bir "misafir cüzdanı" ile oynanır. Hesaba aktarılmaz; aktarma bir kez ve tavanlı olabilir (karar gerekiyor). Böylece çevrimdışı deneyim korunur, ama çevrimiçi ekonomiye sızmaz.
- Ağ kesilirse para gerektiren eylemler beklemeye alınır. Kuyruk `idem_anahtar` ile güvenli biçimde yeniden denenir.

## Geçiş (göç)

1. **Gölge kip.** Defter kurulur. İstemci para kazandıkça hem eski yoldan (`state.money`) hem de deftere yazar; oyuncuya bir şey değişmez. Bir hafta boyunca iki değer karşılaştırılır: hangi işlerin tavana takıldığı, hangilerinin uyuşmadığı ölçülür.
2. **Açılış bakiyesi.** Her oyuncunun bulut kaydındaki `state.money`, tavanlı olarak (öneri: en çok ₺50.000; karar gerekiyor) bir `acilis` işlemiyle deftere yazılır. Tavanı aşan kısım kayda geçer, ödenmez. İtiraz için saklanır.
3. **Geçiş.** Bir sürüm bayrağıyla (`EKONOMI_SUNUCU`) istemci cüzdanı sunucudan okumaya başlar. Bayrak önce yalnız yöneticilerde, sonra herkeste açılır.
4. **Temizlik.** Eski `state.money` yazımı kaldırılır.

Geri dönüş: 3. adımda bayrak kapatılır. İstemci eski yola döner, çünkü gölge kipte eski değer yazılmaya devam ediyordu. 4. adımdan sonra dönüş, defterden `state.money` üretmekle olur.

## Testler

- **Sunucu birim testleri** (PGlite, `tools/test/sunucu.mjs` olarak depoya eklenir; bugün belgelenen ama depoda olmayan betiğin yerine).
  - Her işlemde toplam sıfır.
  - Bakiye negatife inmez.
  - İstemci tablolara yazamaz.
  - Aynı `idem_anahtar` iki kez ödeme yapmaz.
  - Tavan ve hız sınırları çalışır.
  - `is_bitir` makul süreden kısa işte reddeder.
- **Eşzamanlılık testleri** Supabase dalında: aynı anda iki satın alma, aynı anda iki çekim.
- **Tarayıcı testi:** Faz 0'daki `GEÇİCİ` balık testi (`state.money` artışı) bu fazda şu testle değiştirilir: "balık satışı sunucu defterine `kaynak:balik` satırı yazar, istemcide `state.money`'yi konsoldan değiştirmek cüzdanı değiştirmez".
- **Hile senaryoları** (beklenen sonuç: hiçbiri işe yaramaz):
  - konsoldan `money(1e6)`;
  - `saves`'e büyük `money` yazmak;
  - `is_bitir`'i döngüyle çağırmak;
  - aynı isteği tekrar göndermek;
  - başka oyuncunun hesabına yazmaya çalışmak.

## Sonraki fazlara hazırlık

- `hesaplar.sahip_tur` işletme ve şirket hesaplarını baştan destekler (Faz 6).
- `islemler.tur` maaş, kira, vergi, tedarik sözleşmesi gibi türlere genişler.
- Eşya örnekleri (`esyalar`) aynı ilkeyle sunucuda kalır. Crafting (Faz 5) girdileri tüketen, çıktıyı üreten tek bir işlem olarak deftere ve eşya tablosuna aynı anda yazar.

## Onay gereken kararlar

1. Cep ve kasa ayrımı korunsun mu, tek cüzdana mı inilsin? Öneri: tek cüzdan; pazar kuralları defterle zaten güvende.
2. Açılış bakiyesi tavanı (öneri ₺50.000) ve tavanı aşan kısmın akıbeti.
3. Misafir cüzdanının hesaba aktarılıp aktarılmayacağı.
4. İş türleri için saatlik ve günlük tavan değerleri (Faz 2'nin ilk haftasında gölge kip verisiyle önerilecek).
