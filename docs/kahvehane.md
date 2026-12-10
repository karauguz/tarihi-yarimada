# Kahvehane: tavla, batak, 101 okey

Haritada üç kahvehane var (☕): **Tahtakale Kıraathanesi** (Eminönü), **Balat Kahvesi** ve **Kuledibi Kahvesi** (Galata). Halkaya girince bildirim çıkar; **T** (dokunmatikte GÖREV) salonu açar. Salonda her kahvenin altı masası kart olarak durur: 3 tavla, 1 batak, 2 okey.

- **Otur:** boş sandalyeye dokununca masa ekranı açılır. Tavla masası 2, batak ve okey masası 4 kişiliktir.
- **Kendiliğinden başlama:** masanın bütün sandalyeleri dolunca oyun kendiliğinden başlar. Beklemek istemeyen **MÜDAVİMLERLE BAŞLA** der, boş sandalyelere kahvenin müdavimleri (botlar) oturur.
- **Kalkmak:** oyun sürerken kalkan oyuncu önce onay verir; yerine çırak (bot) oynar. Süresinde oynamayanın yerine o hamleyi bot yapar; iki kez üst üste olursa oyuncu "yok" sayılır ve dönene dek çırak oynar. Masada insan kalmazsa masa dağılır.
- **Rövanş:** oyun bitince sonuç 12 sn ekranda kalır, sonra masa sıfırlanır. Oturmaya devam edenler için masa dolunca yeni oyun kendiliğinden başlar; RÖVANŞ boş sandalyelere müdavim çağırır.
- **Ödül:** tavlada birinci ₺90 ve 30 XP alır. Batak ve okeyde birinci ₺140/₺160, ikinci ₺50/₺60 ve yarım XP alır. Sonuncu masanın çaylarını öder (sandalye başına ₺8). Salondaki **ÇAYCI!** ₺5'e +25 can verir.
- **Misafir ya da `?kahve=deneme`:** aynı kurallar tarayıcıda çalışır, masalarda müdavimler bekler, oturunca oyun hemen başlar. Google ile girişte masalar sunucudadır ve gerçek oyuncularla oynanır.

## Kurallar (Türk usulü)

Kurallar `kahve-kural.js`'tedir. Tarayıcı ve sunucu aynı dosyayı çalıştırır.

**Tavla:**

- Açılışta iki oyuncu birer zar atar, büyük atan başlar.
- Kırık pul önce girer.
- Zarların en çoğu oynanmak zorundadır; tek zar oynanabiliyorsa büyüğü oynanır.
- Mars 2 sayıdır. 3 sayıya oynanır.
- Tur içinde GERİ AL vardır.

**Batak (ihaleli, tekli):**

- En az ihale 5'tir. Herkes pas derse son kişi ihaleyi almak zorundadır.
- İhaleyi alan kozu seçer ve ilk eli açar.
- Oyuncular rengi izler ve masadaki en büyük kartı geçmek zorundadır (yükseltme).
- Rengi olmayan koz atar, kozla da yükseltir. Koz kırılmadan kozla el açılmaz.
- İhaleyi tutturan aldığı el kadar yazar, batan ihale kadar düşer. Ötekiler aldıkları el kadar yazar. 5 el oynanır.

**101 okey:**

- 106 taş kullanılır: gösterge, okey ve iki sahte okey. Başlayan 22 taşla başlar.
- Açmak için perlerin toplamı 101 olmalı ya da 5 çift gerekir. Açan masadaki perlere işleyebilir.
- Yandan alınan taş o el kullanılmalıdır.
- İşlek taş ya da okey atan 101 ceza yazar.
- El sonunda biten −101 alır. Açmayan 202 yazar, açan elindekinin toplamını yazar; çiftle açanın eli iki katı yazılır.
- Okeyle ya da çiftle biterse o elin bütün yazıları iki katına çıkar.
- Deste biterse kimse bitmemiş sayılır ve herkes kendi elini yazar.
- 3 el oynanır; en az puan kazanır.

Pazardaki oyunlardan (Zynga Okey Plus, 101 Yüzbir Okey Elit, Batak Plus, Tavla Plus) alınanlar:

- okeyde SERİ DİZ / ÇİFT DİZ,
- elin değeri 101'i geçince EL AÇ düğmesinde puan,
- sürükle-bırak taş atma,
- batakta oynanamayan kartların soluk görünmesi,
- tavlada çift tıkla büyük zarı oynama,
- çetele.

## Çizim ve arayüz

- `kahve-masa.js` üç oyunun 2D tuval çizimini yapar: tahtalar, kartlar, taşlar, animasyonlar, dokunma ve sürükleme, düğmeler, ihale ve koz katmanı.
- `kahve.js` dünyaya bağlanır (☕ yerleri, T tuşu, 3D etiket), salonu, masa kabuğunu ve iki arka ucu içerir.
- Arayüz "gece dolmuşu" kitinin devamıdır (`docs/arayuz-kiti.md`): Bungee başlıklar, Barlow Condensed metin, taksi sarısı birincil düğme. Çetele Caveat el yazısıyla çizgili kâğıda yazılır.
- Sıradaki oyuncunun oturağında **ince belli çay bardağı** süreyi gösterir. Çay azaldıkça süre azalır, son çeyrekte kırmızı olur.
- Dikey telefonda okey ıstakası 3×10, batak eli iki sıradır. Tavla tahtası yatay ekranda büyür.

## Sunucu

**Tablolar** (`supabase/migrations/20261210120000_kahvehane.sql`):

| Tablo | Ne tutar | Kim okur |
|---|---|---|
| `kahve_masa` | herkesin görebildiği masa görünümü (oturanlar, yerdeki kartlar, puanlar) | giriş yapan herkes |
| `kahve_gizli` | masanın tam durumu: deste sırası, bütün eller, zar tohumu | yalnız sunucu |
| `kahve_el` | oturan her oyuncunun kendi eli | satır güvenliğiyle yalnız sahibi; bir oyuncu tek masada oturur |

**İşlemler** `supabase/functions/kahve` sunucu fonksiyonundan geçer. İstemci tablolara yazamaz.

- İşlemler: `otur`, `kalk`, `cirak`, `hamle`, `zaman`, `nabiz`, `bak`.
- Sunucu hamleyi `kahve-kural.js` ile doğrular. Yeni durumu `kahve_kaydet` tek işlemde yazar; sürüm tutmazsa yeniden dener.
- İstemci değişiklikleri `kahve:<kahve>` özel kanalından postgres_changes ile dinler.
- Süre dolunca ya da sıra bottayken masadaki istemciler `zaman` çağırır. Önce sıradaki insan çağırır, sıra bottaysa masadaki ilk insan.

**Kural kopyası:** Supabase fonksiyonu yalnız `supabase/functions` altını paketler. Bu yüzden kural dosyasının bir kopyası `supabase/functions/_shared/kahve-kural.js`'tedir. `kahve-kural.js` değişince `node tools/kahve/kural_esitle.js` çalıştır. `node tools/test/kahve.js` kopya eskiyse hata verir.

**Yayına alma** (canlı projeye dokunur):

```
supabase db push                      # ya da migration'ı panelden uygula
supabase functions deploy kahve       # JWT doğrulaması açık kalır
```

## Testler

- `node tools/test/kahve.js [tekrar]`: kural birim denetimleri ve her oyunun masa katmanından botlarla baştan sona oynanması.
- `deno test --allow-read supabase/functions/kahve/islem_test.ts`: sunucu mantığı bellekteki bir depoyla sınanır. Kapsadığı durumlar:
  - masa dolunca başlama,
  - gizli bilginin sızmaması,
  - tek masa kuralı,
  - sürüm çakışması,
  - çırak ve dağılma.
- `npx playwright test tests/kahve.spec.js`: `?kahve=deneme` ile kahveye girip her oyuna oturur, oyun kendiliğinden başlar ve sonuna dek oynanır. Sonuç paneli, ödül ve Esc ile kalkma da denenir.

## Görseller (`assets/kahve/`)

Higgsfield'da üretildi, `tools/kahve/gorsel_isle.ps1` ile kırpılıp küçültüldü.

| Dosya | Boyut | Model | Kullanım |
|---|---|---|---|
| `salon.jpg` | 1920 geniş | Nano Banana 2.1 | salonun zemini: gece kahvehane, semaver, çaycı çocuk |
| `tavla.jpg`, `batak.jpg`, `okey.jpg` | 1600 geniş | Nano Banana 2.1 | masa kartlarının ve bekleme ekranının zemini |
| `ceviz.jpg` | 1024 | Nano Banana 2.1 | tavla tahtası ve ıstaka cevizi (tek parça kullanılır, döşenmez) |
| `cuha.jpg` | 512, döşenir | Nano Banana 2.1 | batak ve okey masası çuhası |
| `mudavimler.jpg` | 1536×256, 6 portre | GPT Image 2.6 | müdavimler: Rıza Amca, Tespihçi Kemal, Ocakçı Hüsnü, Zeynep, Kara Selim, Gazeteci Nuri |
| `logo.png` | 720 geniş, saydam | GPT Image 2.6 | "KAHVEHANE" krom kamyon yazısı, çay bardağı ve zarlar |
| `simgeler.png` | 512×256, 4×2 | GPT Image 2.6 | beyaz simgeler (CSS maskesi): zar, kartlar, okey taşı, çay bardağı, tespih, kupa, kum saati, sandalye |
| `kart-sirt.jpg` | 240×360 | GPT Image 2.6 | iskambil sırtı: lale ve yıldız deseni, ortada nazar |

Sahneler arayüz kitindeki ortak üslup komutuyla üretildi. Karakterler sağ yarıda, sol yarı sade bırakıldı. Toplam 40 kredi: Nano Banana 6 × 2, GPT Image 4 × 7.
