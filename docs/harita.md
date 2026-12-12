# 2D harita (M)

M tuşu (dokunmatikte harita düğmesi) şehrin 2D haritasını açar. Harita `harita.js` içinde çizilir. `index.html` içindeki `drawBigMap()` yalnız `HARITA.ciz()` çağrısını yapar. Kaydırma, tekerlekle yakınlaşma ve hedef koyma `index.html`'deki `bm` durumunu kullanır.

![Arayüz kiti konsepti](harita-kit.jpg)

## Görsel dil

Çerçeve "gece dolmuşu" kitinden gelir: kalın konturlu paneller, Bungee başlıklar, taksi sarısı vurgu. Her zoom katmanının kendi havası vardır. Zemin sakin kalır, yollar okunur, simgeler zoom arttıkça çıkar. Bu ilke GTA tarzı haritalardan alındı. Cyberpunk 2077'de görülen kalabalık simge yığını ve tek renkli zemin ise bilerek önlendi.

![Dört zoom katmanı konsepti](harita-katmanlar.jpg)

| Katman | Ölçek (px/m) | Hava | Ne görünür | Sponsor biçimi |
|---|---|---|---|---|
| ŞEHİR | < 0.10 | Gece mavisi: lacivert zemin, sarı otoyollar | ilçe adları, deniz adları, raylı hatlar, aktarma durakları | sağ altta ışıklı reklam panosu (`pano`) |
| İLÇE | 0.10–0.33 | Sodyum lamba: kahverengi zemin, turuncu yollar | ilçe ve semt adları, tüm duraklar, iskeleler, ilçe sınırları | panelin solunda sallanan dolmuş tabelası (`tabela`) |
| SEMT | 0.33–1.0 | Büfe neonu: mor zemin, pembe ve camgöbeği yollar | semt ve mahalle adları, ana cadde adları, binalar | haritaya iğnelenmiş neon tabela (`neon`) |
| SOKAK | ≥ 1.0 | Kâğıt pafta: krem kâğıt, kiremit binalar, mürekkep kontur | tüm sokak adları, dükkânlar, görevler | haritaya iğnelenmiş sponsor pini (`pin`) |

Sağ paneldeki **KATMANLAR** anahtarları ulaşımı, semtleri, sokak adlarını ve yerleri ayrı ayrı açıp kapatır. Seçim `localStorage` içinde `haritaKatman` adıyla saklanır. **LEJANT**'taki hat çipine basınca o hat seçilir ve haritada ortalanır. Sol taraftaki merdiven dört katmana doğrudan atlar.

### Etiketler

Etiketler döndürülmüş kutular olarak yerleştirilir. Bir kutu, daha önce konan kutuların hiçbiriyle ayrık eksen sınamasında çakışmıyorsa konur. Öncelik sırası şöyledir:

1. arayüz panelleri ve görünen sponsorlar (engel olarak, yazısız)
2. oyuncu ve hedef
3. ilçe adları
4. deniz adları
5. durak adları (sağa, sola, üste ve alta denenir)
6. iskele adları
7. semt ve mahalle adları
8. sokak adları

Sokak adı yolun ortasına, yolun açısıyla yazılır. Ad yola sığmıyorsa ya da aynı ad 260 px içinde zaten yazılmışsa konmaz.

Diğer modüllerin `HOOK.big` çizimleri (helikopter pistleri, yarış, seyir noktaları, askerler, çevrimiçi oyuncular) etiketlerin altında kalır. ŞEHİR ve İLÇE katmanlarında bu çizimlerin yazıları susturulur, yalnız işaretleri görünür.

### Zemin

Zemin 256 px'lik karolarla çizilir. Her katmanın kendi karo önbelleği vardır, en fazla 220 karo tutulur. Eksik bir karo hazırlanırken önce daha kaba bir ata karo gösterilir. Karolar her karede küçük bir zaman bütçesiyle (masaüstünde 9 ms, dokunmatikte 6 ms) üretilir. Bir harita karesi 1280×720'de yaklaşık 0,3–0,4 ms sürer.

## Toplu ulaşım verisi

`harita-veri.js` dosyası `tools/harita/ulasim.js` ile OSM'den üretilir. Elle düzenlenmez.

```
node tools/harita/ulasim.js
```

Betik `osm_raw/` altındaki Overpass çıktılarını okur: `ulasim.json`, `duraklar.json`, `yerler.json`, `ilceler.json`. Sorgular aynı klasördeki `q_*.txt` dosyalarındadır.

- **Hatlar:** M1, M2, M4, M5, M6, M7, M11, Marmaray (B1), T1–T6, F1–F4, TF1–TF2 ve metrobüs (34).
- **Duraklar:** 650 m içindeki aynı adlı duraklar tek aktarma istasyonunda birleşir.
- **İskeleler:** İşletmeler ayrı gösterilir: Şehir Hatları, Turyol, Dentur, İDO/BUDO.
- **Vapur hatları:** Haritada kesikli çizilir.
- **İlçe ve semt adları:** Bunlar da bu veriden gelir.

**Renkler:** Hatların resmî renkleri kullanılır (Wikipedia "Adjacent stations/Istanbul Metro" modülü). Metrobüsün resmî bir rengi bulunamadı, `#4A6FA5` seçildi. Logo ya da marka kullanılmaz. Simgeler kendi çizimimizdir (`assets/harita/simgeler.png`).

**Doğrulama (12 Aralık 2026):** Durak sıraları OSM ilişkilerinden okundu ve haberlerle karşılaştırıldı.

- T6 Sirkeci–Kazlıçeşme 26 Şubat 2024'te açıldı.
- M7'nin Yıldız–Mecidiyeköy kesimi 2023'ten beri açık. Mecidiyeköy istasyonu Nisan 2026'da kapandı; Aralık 2026'nın ikinci haftasında yeniden açılması hedefleniyordu.
- M7'nin Kabataş uzatması yapım aşamasında (2027–28).

Henüz açılmamış hatlar bilerek dışarıda bırakıldı:

- Üsküdar–Kadıköy–Maltepe tramvayı
- İncirli–Söğütlüçeşme metrosu
- M12, 19 Aralık 2026'da açılacağı duyuruldu
- M14
- T7
- HızRay

Ayrıca hızlı tren ve şehirlerarası trenler de alınmadı. Yeni bir hat açılınca `tools/harita/ulasim.js` içindeki `HATLAR` tablosuna eklenir, `osm_raw` yeniden indirilir ve betik çalıştırılır.

## Sponsor alanları

Sponsorlar `assets/harita/sponsorlar.json` dosyasından okunur. Dosya yoksa ya da okunamazsa `harita.js` içindeki `VARSAYILAN` listesi kullanılır. Şu anki kayıtlar yalnız yer tutucudur, gerçek marka yoktur (TOSTÇU, MİDYECİ, KÖŞE BÜFE gibi).

```json
{ "surum": 1, "yerler": [
  { "id": "semt-neon-kadikoy", "seviye": "semt", "bicim": "neon", "konum": [40.9905, 29.0275],
    "baslik": "MİDYECİ", "alt": "neon tabela · reklam alanı", "vurgu": "#3de0d0",
    "gorsel": null, "baglanti": null }
]}
```

| Alan | Anlamı |
|---|---|
| `seviye` | Görüneceği katman: `sehir`, `ilce`, `semt` ya da `sokak` |
| `bicim` | Biçim: `pano` (sabit, sağ alt), `tabela` (sabit, üstte asılı), `neon` ya da `pin` (haritaya iğneli) |
| `konum` | `[enlem, boylam]`; yalnız `neon` ve `pin` için gerekir |
| `baslik`, `alt` | Yazılar |
| `vurgu` | Çerçeve ve ışık rengi |
| `gorsel` | Verilirse yazı yerine görsel gösterilir (görece yol) |
| `baglanti` | Yalnız `https://` ile başlayan bağlantı açılır; boşsa tıklayınca "bu alan sponsor bekliyor" bildirimi çıkar |

Çalışırken başka bir liste yüklemek için `HARITA.sponsorYukle(json)` çağrılır.

## Konsol ve test için API

`window.HARITA` şu işlevleri sunar:

| İşlev | Ne yapar |
|---|---|
| `ciz()` | Haritayı çizer |
| `seviyeyeGit(id)` | Verilen zoom katmanına geçer |
| `durum()` | Etkin katmanı, yerleşen etiketleri ve karo kuyruğunu döndürür |
| `bul(x, y)` | Ekran noktasındaki durağı, iskeleyi ya da hattı bulur |
| `sec(hat)` | Bir hattı seçer |
| `odakla(x, y, sc)` | Haritayı bir noktaya yumuşak geçişle getirir |
| `hedefKoy(x, y)` | Hedef koyar |
| `sponsorlar()` | Sponsor alanlarını ve görünürlüklerini döndürür |
| `K` | Katman anahtarları |

`tests/harita.spec.js` şunları sınar:

- M tuşuyla açılıp kapanma
- hat ve durak verisi
- katmana göre etiket geçişi
- etiketlerin üst üste binmemesi
- her katmanın sponsoru
- durak kartı ve BURAYA GİT
- Ulaşım katmanının kapanması

## Görseller ve kredi

Higgsfield ile toplam 30 kredi harcandı.

| Görsel | Model | Kredi | Kullanım |
|---|---|---|---|
| `docs/harita-kit.jpg` | GPT Image 2.6 (max, 2k) | 7 | arayüz kiti konsepti: çerçeve, panel, lejant, düğmeler |
| `docs/harita-katmanlar.jpg` | GPT Image 2.6 (max, 2k) | 7 | dört zoom katmanının havası ve sponsor biçimleri |
| (kullanılmadı) | Nano Banana 2.1 (2k) | 2 | karşılaştırma konsepti |
| `assets/harita/simgeler.png` | GPT Image 2.6 (max, 2k) | 7 | 4×4 beyaz simge: metro, banliyö, tramvay, füniküler, teleferik, metrobüs, vapur, deniz otobüsü, görev, tamirci, dükkân, yıldız, iğne, megafon, katmanlar, semt |
| `assets/harita/baslik.png` | GPT Image 2.6 (max, 2k) | 7 | "HARİTA" krom kamyon yazısı, İ'nin noktası nazar boncuğu |

Komut özetleri:

- **Konseptler.** Bir suç-macera oyununun İstanbul haritası arayüz kiti. Kalın siyah konturlu cel-shaded çizim. Taksi sarısı, nazar mavisi ve neon kırmızı. Dört zoom katmanı, her birinin kendi renk havası ve kendi sponsor alanı. Logo ya da gerçek marka yok.
- **Simgeler.** "4 by 4 grid, row by row" diye sırası yazılmış, beyaz dolu silüetler, saydam zemin. Simgeler CSS maskesiyle kullanıldığı için renk CSS'ten gelir.
- **Başlık.** Tek satırda "HARİTA". Eğik kalın kamyon yazısı, kromdan taksi sarısına geçiş, kalın siyah dış çizgi, kobalt gölge. İ'nin noktası nazar boncuğu, saydam zemin.

Saydamlık macenta zemine bindirilerek kontrol edildi. Görseller PowerShell `System.Drawing` ile kırpılıp küçültüldü: simge sayfası 512, başlık 720, konseptler 1400 px.
