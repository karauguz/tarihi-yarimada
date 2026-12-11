# Binalar: İstanbul'un 15 bina tipi

Şehirdeki 36 bin OSM binası eskiden tek bir pencere dokusunu tekrarlıyordu. Artık her bina, bulunduğu semte, kat sayısına ve taban alanına göre 15 tipten birini alır. Her tipin kendi cephe dokusu, kat yüksekliği, pencere aralığı, çatısı, saçağı, çıkması ve renk paleti vardır.

![Cephe karoları](binalar-cephe.jpg)

## Araştırma

Tarihi Yarımada, Galata ve Kasımpaşa'nın yapı stoku birkaç katmandan oluşur:

- **Ahşap konut dokusu:** 19. yüzyıl sonuna kadar konutların çoğu ahşaptı. Dar sokaklara açılan bitişik nizam ahşap evler büyük yangınlarda çok kayıp verdi. Kalanlar Süleymaniye, Zeyrek, Fener-Balat ve Kumkapı'da yoğun.
- **Kâgire geçiş:** yangın tehlikesi yüzünden 19. yüzyılda kâgir yapıya geçiş hızlandı, yüzyıl sonunda kâgir sıra evler ve ilk apartmanlar çoğaldı.
- **Fener-Balat:** dar cepheli, iki üç katlı kâgir sıra evler, üst katta cumba, renkli sıva. Fener'in kıyı evleri yığma taş ve ahşap bölümlü iki parçalı şemayla bilinir.
- **Hanlar:** Eminönü-Tahtakale hanları genelde iki katlı, avlulu, revaklıdır. 15. yüzyıl sonundan itibaren taş ve tuğla birlikte kullanılır. Yaldızlı Han'ın avlusu taş ve tuğla sıralı duvarlarla çevrilidir.
- **Pera ve Galata apartmanları:** 19. yüzyıl sonunda Avrupa üsluplarıyla, önce yabancı nüfus için yapıldı. Bankalar Caddesi'nde neoklasik ve Neo-Barok cepheler (simetrik düzen, üçgen alınlıklı pencereler), Karaköy'de D'Aronco'nun Art Nouveau'su yan yana durur.
- **Birinci Ulusal Mimarlık (1908-1930):** Selçuklu ve Osmanlı biçimlerini cepheye taşır: geniş saçak, sivri kemer, çini kaplama, mukarnaslı başlık. Örnekler Sirkeci ve Eminönü'nde (Büyük Postane, Vakıf hanları).
- **Art Deco (1920-1940):** balkon korkuluklarında, giriş kapılarında ve kabartmalarda geometrik motifler. En çok Cihangir, Taksim ve Talimhane'de.
- **Menderes imarı (1956-1960):** Vatan ve Millet caddeleri açıldı, yarımadada geniş yollar ve sahil yolu yapıldı, kenarları modernist apartmanlarla doldu.
- **Yap-satçı apartman:** 1980'lere kadar konut gecekondu, yap-sat ve kooperatifle üretildi. Fatih ve Aksaray'ın bugünkü dokusunun çoğu bu betonarme apartmanlar.
- **Laleli ve Aksaray:** seksen sonrası tekstil ticareti ve turizmle otel bloklarına dönüştü.

## Tipler

`index.html` → `BTIP`. Hücre numarası `assets/binalar/cephe.jpg` atlasındaki karodur (satır satır, sol üst 0).

| # | Tip | Hücre | Kat (m) | Pencere aralığı (m) | Kat sayısı | Çatı ve çıkma | Nerede |
|---|---|---|---|---|---|---|---|
| 0 | Ahşap Osmanlı evi | 0 | 3,0 | 2,6 | 1-3 | kırma kiremit, 0,75 m saçak, cumba | Fener, Balat, Süleymaniye, Kumkapı |
| 1 | Balat kâgir sıra evi | 1 | 3,3 | 2,6 | 2-4 | kırma kiremit, cumba, renkli sıva | Balat, Fener |
| 2 | Fener Rum taş evi | 2 | 3,4 | 2,8 | 2-4 | kırma kiremit, yeşil demir kepenk | Fener, Samatya |
| 3 | Almaşık örgülü han | 3 | 3,6 | 3,0 | 1-3 | düz ya da kiremit, dükkânlı | Eminönü, Sirkeci, Süleymaniye |
| 4 | Pera neoklasik apartmanı | 4 | 3,8 | 2,9 | 3-7 | düz, derin korniş | Karaköy, Galata, Tophane |
| 5 | Art Nouveau apartmanı | 5 | 3,7 | 3,0 | 3-7 | düz, korniş | Karaköy, Galata |
| 6 | Birinci Ulusal Mimarlık | 6 | 4,0 | 3,4 | 2-5 | düz, 1,2 m geniş saçak | Sirkeci, Eminönü, Sultanahmet |
| 7 | Art Deco apartmanı | 7 | 3,2 | 3,0 | 3-7 | düz, çekme kat | her semtte az |
| 8 | Ellilerin modern apartmanı | 8 | 3,0 | 3,4 | 4-9 | düz, her katta sürekli balkon döşemesi | Laleli, Aksaray, Fatih |
| 9 | Yap-satçı betonarme apartman | 9 + 10 | 2,9 | 3,2 | 3-8 | düz, pencere sütunlarının %40'ı balkon | her yerde, en yaygın |
| 10 | Erkerli doksanlar apartmanı | 11 | 2,9 | 3,0 | 4-9 | düz, betonarme erker | Fatih, Laleli, kenar semtler |
| 11 | Laleli otel bloğu | 12 | 3,2 | 3,6 | 5-10 | düz, giydirme panel | Laleli, Aksaray, Sultanahmet |
| 12 | Restore ahşap konak | 13 | 3,1 | 2,6 | 2-4 | kırma kiremit, saçak, cumba, canlı renk | Sultanahmet, Cankurtaran |
| 13 | İş hanı | 14 | 3,2 | 3,0 | 4-9 | düz, beton ızgara cephe | Eminönü, Sirkeci, Karaköy, Laleli |
| 14 | Az katlı mahalle evi | 15 | 2,9 | 2,8 | 1-2 | yarısı kiremit | Yedikule, Topkapı, Edirnekapı, Kasımpaşa |

## Seçim

`binaTipi()`:

1. Bina noktası ±120 m oynatılır, en yakın semt (`DISTRICTS`) bulunur. Böylece semt sınırları cetvelle çizilmiş gibi görünmez.
2. Semtin profili (`BT_SEMT` → `BT_GRUP`) 15 tipe ağırlık verir. Örneğin Balat'ta Balat evi 6, Karaköy'de neoklasik 4.
3. Kat sayısı tipin aralığı dışındaysa ağırlık düşer: bir kat dışarıda ×0,3, daha uzakta ×0,02. Büyük tabana (700 m² üstü) yalnız han, Ulusal, modern, otel ve iş hanı uyar. Küçük tabana (45 m² altı) ev tipleri uyar.
4. Bina kimliğinden kurayla seçilir. Seçim her açılışta aynıdır.

OSM yüksekliği kat sayısına çevrilir, sonra tipin kat yüksekliğine oturtulur. Düz çatıya 0,6 m parapet eklenir (dokusuz).

Haritadaki dağılım: yap-satçı apartman %30, erker %9, ahşap ev %8, modern %7, Art Deco %7, Balat evi %6, mahalle evi %6, Rum evi %5, neoklasik %5, iş hanı %4, Ulusal %3, han %3, Art Nouveau %3, otel %2, restore konak %2.

## Cephe dokusu

- **Üretim:** Higgsfield `gpt_image_2_6`, `quality: high`, `resolution: 1k`, `1:1`. Görsel başına 1,25 kredi, 16 görsel, toplam 20 kredi.
- **Ortak komut başı:** "Seamless tileable building facade texture tile, perfectly flat orthographic front elevation, zero perspective, soft even overcast light, no cast shadows. The square shows exactly ONE window bay and ONE storey and fills the frame edge to edge …". Duvar "very light almost white" istenir, renk oyunda verilir. Taş ve tuğla dokular doğal rengiyle kalır.
- **Atlas:** `tools/binalar/cephe_atlas.ps1 <karo klasörü> assets/binalar`.
  - Karo dikişsiz yapılır: kenardaki 32 px şerit, karşı kenarın devamıyla harmanlanır. Ortadaki pencereye dokunulmaz.
  - 4×4 atlas, hücre 512 px: 448 px karo ve her yanda 32 px sarmal dolgu. Dolgu, mip seviyelerinde komşu hücrenin sızmasını önler.
  - Gece atlası: cam rengine yakın ve mavisi yeşilden fazla pikseller yanar. 3 px açma işlemi demir korkuluk ve çerçeve gibi ince çizgileri söndürür.
- **Shader** (`cepheMalzeme`):
  - Köşe başına `aCephe` = (hücre, ikinci hücre, bina tohumu). Hücre -1 dokusuz yüzey demektir.
  - uv'nin x'i pencere aralığı, y'si kattır. Kenara tam sayıda aralık sığdırılır; eğri tabanın kısa kenarlarında doku kesintisiz akar.
  - Duvar rengi yalnız açık piksellere tam biner, cam koyu kalır.
  - Gece her pencerenin ışığı (aralık, kat, tohum) kurasıyla yanar; yaklaşık %60'ı yanık.
  - Hücre numarası ve tohum yuvarlanır. Sabit köşe değeri ara değerlemede 3,9999 olabilir; yuvarlanmazsa eğik bakışta komşu hücre kumlanır.
- **Derinlik** (`CEPHE_DERIN`, yalnız WebGL2, `kalite.js` → `derin`: YÜKSEK'te açık):
  - Gece atlası aynı zamanda cam maskesidir. Bulanık (yüksek mip) maske yükseklik haritası sayılır; bakış ışını duvarın içine 8 adım yürür (parallax occlusion). Pencere duvardan 24 cm içeride görünür, söveler ortaya çıkar.
  - Güneş yönündeki söve camın üstüne gölge düşürür.
  - Camın ardında her pencere aralığı × kat bir odadır (interior mapping): ışın oda kutusunun tavanı, tabanı, yan ve arka duvarıyla kesiştirilir. Oda rengi, perde ve gece ışığı bina tohumundan kurayla gelir.
  - Ek doku ve üçgen yoktur. 150 m'den uzakta etki söner ve döngü çalışmaz.
- **Sokak donatısı:** `donati.js` klimaları pencere aralarına, cumbayı bir pencere sütununa aynı kuralla koyar. Cumba yalnız cumbalı tiplerde çıkar. Klima sıklığı tipe göredir; tarihî tiplerde azdır.

## Kaynaklar

- [Fetih ve sonrasında İstanbul'da barınma kültürü (İstanbul Tarihi)](https://istanbultarihi.ist/assets/uploads/pdf/fetih-ve-sonrasinda-istanbulda-barinma-kulturu-303.pdf)
- [XVIII. yüzyıl İstanbul evleri (İstanbul Tarihi)](https://istanbultarihi.ist/assets/uploads/pdf/xviii-yuzyil-istanbul-evleri-316.pdf)
- [Tarihi Yarımada ahşap konut mimarisi (METU JFA)](https://jfa.arch.metu.edu.tr/uploads/docs/sayilar/sayi-35-1/metujfa2018102.pdf)
- [19. yy İstanbul barınma kültüründe etkileşimli mekânlar (AYK)](https://www.ayk.gov.tr/wp-content/uploads/2015/01/D%C4%B0ZDAR-%C4%B0rem-19.YY_.-%C4%B0STANBUL-BARINMA-K%C3%9CLT%C3%9CR%C3%9CNDE-ETK%C4%B0LE%C5%9E%C4%B0ML%C4%B0-MEK%C3%82NLAR.pdf)
- [New interpretations of domestic space: apartment buildings in 19th c. İstanbul (METU)](https://etd.lib.metu.edu.tr/upload/12605637/index.pdf)
- [Pera/Beyoğlu'nda apartmanlaşma süreci (YÖK Açık Bilim)](https://acikbilim.yok.gov.tr/handle/20.500.12812/89247)
- [Fener-Balat bölgesinin tarihi kurgusunda mimari tasarım (YÖK Açık Bilim)](https://acikbilim.yok.gov.tr/handle/20.500.12812/213063)
- [Balat, Fatih (Wikipedia)](https://wikipedia.com/wiki/Balat,_Fatih)
- [Fener & Balat (Daily Sabah)](https://www.dailysabah.com/life/travel/off-the-beaten-path-a-guide-to-fener-and-balat)
- [İstanbul'un hanları: Hanlar Bölgesi (DergiPark)](https://dergipark.org.tr/en/download/article-file/43810)
- [First national architectural movement (Wikipedia)](https://en.wikipedia.org/wiki/First_national_architectural_movement)
- [Sirkeci Büyük Postane'nin mimari hikâyesi (Gzt)](https://www.gzt.com/mimari/sirkecinin-simgesi-buyuk-postanenin-mimari-hikayesi-3660689)
- [Anadolu Han ve Ulusal mimarlık üslubu (Gzt)](https://www.gzt.com/seyahat/anadolu-han-ulusal-mimarlik-uslubunun-izlerini-tasiyor-4235896)
- [Bankalar Caddesi (Wikipedia)](https://en.wikipedia.org/wiki/Bankalar_Caddesi)
- [Cihangir'de Art Deco apartmanlar (Gzt)](https://www.gzt.com/arkitekt/cihangir-mahallesindeki-art-deco-konutlar-3713554)
- [İstanbul Art Deco mimarisinde cephe ve motif analizi (İTÜ)](https://polen.itu.edu.tr/entities/publication/3b6188e6-c274-456a-9226-788e836f6066)
- [Menderes dönemi İstanbul'unda imar hareketleri (İstanbul Tarihi)](https://istanbultarihi.ist/assets/uploads/pdf/menderes-donemi-istanbulunda-imar-hareketleri-ve-arka-plani-325.pdf)
- [İstanbul "imar"ı: 1956-1960 (İTÜ)](https://polen.itu.edu.tr/items/20a0bf0f-8e62-44d0-a5f8-7fad6fdfd171)
- [Apartman tipi konut ve imar (Journal of Architectural Sciences and Applications)](https://doaj.org/article/a745105d91324f17a5b7e54961f264fe)
