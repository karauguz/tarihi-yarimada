# İstanbul propları: şehri İstanbul yapan 84 model

Şehir eskiden 15 genel donatıyla (lamba, bank, çöp kutusu, büfe…) döşeliydi; meydanlar boş, semtler birbirinin aynısıydı. Artık Blender'da kurulan 84 yeni model var: her yerde görülen sokak eşyası, semte göre değişen çarşı ve mahalle eşyası, gerçek yerine konan anıtlar. Hepsi tek bir doku atlasını paylaşır, tür başına tek çizim çağrısıyla çizilir.

![Sultanahmet Meydanı: Dikilitaş, Yılanlı Sütun, Örme Dikilitaş](istanbul-sultanahmet.jpg)

| | |
|---|---|
| ![Ortaköy kumpircileri](istanbul-ortakoy.jpg) | ![Balat'ta çamaşır ipi ve sardunyalar](istanbul-balat.jpg) |

![Nevizade'de gece: bar masaları, ampul ipi, bayrak](istanbul-nevizade.jpg)

## Araştırma

Liste üç sorudan çıktı: İstanbul'da *her sokakta* ne görülür, *yalnız o semtte* ne görülür, *yalnız o noktada* ne durur?

- **Her sokakta:** kedi ve kedi evi, sokak köpeği, martı; sarı taksi durağı kulübesi, dolmuş tabelası, İETT durak direği ve biletmatik; kırmızı yangın musluğu, sarı PTT kutusu, ATM, İSPARK kulübesi, yeraltı çöp konteyneri; tüp ve damacana yığını, hurdacı çekçeği; cephede bayrak, pencere önünde sardunya, kapı üstünde nazar boncuğu.
- **Semte göre:**
  - *Çarşı* (Eminönü, Tahtakale, Mahmutpaşa, Kapalıçarşı, Beşiktaş, Kadıköy, Üsküdar): baharat, manav ve balık tezgâhı, kasa yığını, hamal küfesi, el arabası, ayakkabı boyacısı, sokağa gerili bayrak flaması. Kapalıçarşı ve Sultanahmet'te halı askısı, mozaik lamba standı, bakırcı tezgâhı.
  - *Eski mahalle* (Fener-Balat, Ayvansaray, Zeyrek, Samatya, Kuzguncuk…): evden eve çamaşır ipi, kahvehane masası ve tabureleri, ulu çınar ve altındaki seki, tavla oynanan çay masası.
  - *Meyhane ve bar sokağı* (Nevizade, Asmalımescit, Kumkapı, Kadıköy barlar sokağı): yüksek bar masası, ampul ipi, midye tezgâhı.
  - *Turistik ve modern semt* (Sultanahmet, Galata, Nişantaşı, Moda, Cihangir): kafe masası ve şemsiye, çiçeklik, lale tarhı, çiçekçi, Maraş dondurmacısı, polis bariyeri.
  - *Boğaz köyü ve kıyı:* oltacılar, rıhtım babası, can simidi, seyir dürbünü, ağ yığını, sandal, kıyı kayası; Kadıköy-Moda-Beşiktaş-Yenikapı sahilinde palmiye. Tophane'de nargile.
  - *Cami çevresi:* şadırvan, hazire (kavuklu mezar taşları), musalla taşı, çınar.
- **Yalnız o noktada:** aşağıdaki anıt tablosu. Konumlar OpenStreetMap'ten (Overpass), ölçüler Wikipedia ve kaynakçadaki yazılardan alındı.

Sınırlar: semt karakteri (hangi semtte ne olur) büyük ölçüde genel bilgidir, tek tek kaynağa bağlanmadı. Heykellerin yükseklikleri doğrulanmadı, göz kararıdır. Metro ve Marmaray giriş koordinatları yaklaşıktır.

## Modeller

Üçgen sayıları `assets/istanbul.json` içindeki son üretimden. Toplam 84 model, 30.882 üçgen.

**Sokak (39 model, `tools/blender/ist_sokak.py`)**

| Grup | Modeller (üçgen) |
|---|---|
| Bayrak | bayrak_diregi (228), bayrak_cephe (124) |
| Ulaşım | iett_duragi (76), dolmus_tabelasi (36), taksi_duragi (124), biletmatik (62), ispark_kulubesi (110), metro_totem (44), marmaray_totem (28), iskele_tabelasi (40) |
| Belediye | yangin_muslugu (190), ptt_kutusu (102), atm (62), ciceklik (146), lale_tarhi (1050), yeralti_cop (270), polis_bariyeri (228), duba (68) |
| Masalar | cay_masasi (468), kahve_masasi (424), kafe_masasi (252), semsiye (96), bar_masasi (252), nargile (256) |
| Esnaf | kasa_yigini (96), tup_damacana (516), el_arabasi (220), cekcek (204), boyaci_sandigi (478), hamal_kufesi (120) |
| Seyyar | misir_arabasi (366), midye_tezgahi (322), cicekci (756), salep_gugumu (386), dondurmaci (410) |
| Hayvanlar | kedi (200), kedi_evi (196), kopek (212), marti (172) |

**Semt (23 model, `tools/blender/ist_semt.py`)**

| Grup | Modeller (üçgen) |
|---|---|
| Çarşı | balik_tezgahi (336), manav_tezgahi (216), baharat_tezgahi (472), hali_aski (156), lamba_standi (912), bakir_tezgahi (350), kumpir_tezgahi (206), balik_ekmek_teknesi (780) |
| Sokağa gerili ipler | camasir_ipi (140), isik_ipi (206), bayrak_ipi (136) — 5 m'lik model sokağın genişliğine göre uzatılır |
| Cephe | sardunya (207), nazar (184) |
| Cami çevresi | sadirvan (986), mezar_taslari (552), musalla_tasi (48, anıt dosyasında) |
| Kıyı | iskele_babasi (310), can_simidi (192), oltaci (148), ag_yigini (260), sahil_kayasi (100), durbun (172), palmiye (484), sandal (156) |

**Anıt (22 model, `tools/blender/ist_anit.py`)**

| Model | Gerçeği | Konum (enlem, boylam) | Oyunda |
|---|---|---|---|
| dikilitas (238) | Theodosius Dikilitaşı | 41.00593, 28.97540 | 25,4 m; hiyeroglifli pembe granit, mermer kaide |
| orme_dikilitas (476) | Örme Dikilitaş | 41.00541, 28.97484 | 32 m; kaba yonu taş |
| yilanli_sutun (755) | Yılanlı Sütun | 41.00566, 28.97511 | burmalı tunç gövde, çukurda, korkuluklu |
| alman_cesmesi (1224) | Alman Çeşmesi | 41.00711, 28.97668 | sekizgen, yeşil kubbeli |
| milyon_tasi (140) | Milion | 41.00807, 28.97802 | |
| cemberlitas (712) | Çemberlitaş | 41.00855, 28.97128 | 34,8 m; porfir gövde, demir çemberler |
| meydan_cesmesi (1148) | III. Ahmet Çeşmesi (Sultanahmet ve Üsküdar), Tophane Çeşmesi | 41.00825, 28.98126 · 41.02682, 29.01535 · 41.02675, 28.98127 | geniş saçaklı, beş kubbeli; üç yerde üç ölçekte |
| beyazit_kulesi (1476) | Beyazıt Yangın Kulesi | 41.01279, 28.96490 | 85 m; 2,5 km'den görünür |
| iu_kapisi (1112) | İstanbul Üniversitesi ana kapısı | 41.01099, 28.96423 | |
| kiztasi (356) | Kıztaşı (Markianos Sütunu) | 41.01544, 28.95028 | |
| gotlar_sutunu (408) | Gotlar Sütunu | 41.01464, 28.98568 | |
| hava_sehitleri (530) | Hava Şehitleri Anıtı | 41.01607, 28.95263 | |
| dolmabahce_saat_kulesi (1742) | Dolmabahçe Saat Kulesi | 41.03766, 28.99636 | 27 m; dört katlı |
| deniz_feneri (546) | Ahırkapı Feneri, Kadıköy mendirek feneri | 41.00631, 28.98546 · 40.99256, 29.01492 | 26 m; mendirekteki 0,42 ölçekle |
| boga (342) | Kadıköy Boğası | 40.99049, 29.02921 | |
| kartal (384) | Beşiktaş Kartalı | 41.04355, 29.00420 | |
| barbaros_aniti (1088) | Barbaros Anıtı | 41.04158, 29.00636 | |
| ataturk_aniti (380) | Sarayburnu Atatürk Heykeli | 41.01626, 28.98613 | |
| nisan_tasi (134) | Nişantaşı'nın nişan taşları | Teşvikiye çevresinde üç nokta | |
| ataturk_bustu (192) | meydan büstü | meydanların altıda birinde | |
| cinar_seki (400) | ulu çınar ve sekisi | köy ve mahalle meydanı, cami avlusu | |
| musalla_tasi (48) | musalla taşı | cami çevresi | |

Taksim'deki Cumhuriyet Anıtı bu listede yok: `istiklal.js` onu zaten kuruyor.

## Üretim hattı

- **Model:** `tools/blender/ist_ortak.py` ortak kitaplıktır (`Model` sınıfı, torna, kubbe, kemer, bayrak, çubuk gibi bmesh yardımcıları). Her model bir fonksiyondur; yüzeyler atlas hücresine ve köşe rengine bağlanır.
- **Atlas:** `assets/istanbul.jpg`, 2048 px, 4×4 hücre: küfeki taşı, mermer, granit (hiyeroglifli), tunç, ahşap, branda, çini, pirinç, halı, baharat, balık, meyve-sebze… Higgsfield `gpt_image_2_6` ile tek görsel, 2 kredi.
- **Tabela yazıları:** TAKSİ, D (dolmuş), M (metro), Marmaray, İSKELE, KUMPİR · WAFFLE, BALIK EKMEK gibi 16 yazı görsel üretimiyle değil tuvalde çizilir (`semtler.js` → `tabelaDoku`); Türkçe harfler doğru çıkar, ek dosya inmez.
- **Dosya biçimi (sürüm 3):** köşeler tekilleştirilir ve dizinlenir; konum Int16, normal Int8, uv Uint16, renk Uint8 olarak base64 yazılır. Dosya 4,1 MB'tan 1,3 MB'a indi. `donati.js` → `geo()` ikisini de okur (eski `donati.json` düz dizi biçiminde kalır).
- **Çarpışma:** her model kendi çarpışma parçalarını taşır (`kol`: daire ya da yönlü kutu). Anıtların kaidesine çarpılır, kemerin altından geçilir.

Yeniden üretmek:

```bash
blender -b -P tools/blender/istanbul.py -- assets/istanbul.json
blender -b -P tools/blender/ist_onizle.py -- assets/istanbul.json <çıktı klasörü>   # önizleme sayfaları
```

## Yerleşim (`semtler.js`)

Yerleşim rastgele değil, kurala bağlıdır ve her oyuncuda aynıdır (konumdan türetilen kura). Şehir açılırken bir kez hesaplanır (≈0,2 sn), ≈17.600 nesne konur.

- **Semt karakteri:** 35 bölge (merkez, yarıçap) on iki özellikten birkaçını taşır: çarşı, turistik, eski mahalle, gece, modern, balık, Boğaz, kafe, baharat, halı, nargile, palmiye. Kurallar konumun özelliğine bakar.
- **Anıtlar:** tablodaki koordinata konur, yönü komşu anıta ya da meydana çevrilir. O noktadaki eski OSM kaydı (mavi silindir, gri kutu) gizlenir, çarpışması silinir; çeşmeler eski kaydın kenarına hizalanır.
- **Yol kenarı:** ana caddede her 34 m'de, ara sokakta her 17 m'de bir kura çekilir. Her türün olasılığı, aynı türden en az aralığı ve gereken semt özelliği vardır (taksi durağı 520 m'de bir, kedi 22 m'de bir, bar masası yalnız gece semtinde).
- **Dar sokak ipleri:** iki yanda duvar bulunursa ip sokağın genişliğine göre gerilir: eski mahallede çamaşır, meyhane sokağında ampul, çarşıda bayrak flaması.
- **Yaya sokağı:** çarşıda iki yanda tezgâh sırası (Mısır Çarşısı çevresinde baharat, Kapalıçarşı'da halı ve lamba, balık semtinde balık), gece semtinde masa sırası, turistik sokakta kafe masası ve şemsiye.
- **Meydan:** bayrak direği, lale tarhı, seyyar satıcılar, büst, çınar sekisi, kedi ve köpek; turistik büyük meydanda polis bariyeri.
- **Cami çevresi:** büyük camide şadırvan; hazire, musalla taşı, çınar, kedi.
- **Durak ve iskele:** otobüs durağına İETT direği ve biletmatik; 13 vapur iskelesine tabela, biletmatik, midyeci, mısırcı, martı; 11 metro ve 5 Marmaray girişine totem.
- **Kıyı:** suya komşu yolların rıhtım kenarı taranır (≈3.000 nokta): oltacı, baba (bazısının üstünde martı), can simidi, dürbün, çay masası, kayalar, palmiye, açıkta sandal.
- **Özel:** Eminönü'nde Galata Köprüsü'nün dibinde üç balık ekmek teknesi, Ortaköy rıhtımında yedi kumpir tezgâhı.
- **Cephe:** bayrak (cephelerin küçük bir bölümünde), eski mahalle ve Boğaz köyünde pencere önü sardunya, kapı üstü nazar boncuğu (`DONATI.cepheKural`).

## Performans

- Tür başına tek `InstancedMesh`; yalnız oyuncunun çevresi doldurulur (masaüstünde 150 m, mobilde 90 m). Her türün örnek üst sınırı vardır (`kap`).
- Uzaktan seçilmesi gereken modeller (anıtlar, bayrak direği, fener, şadırvan) kendi uzaklığına kadar çizilir: Beyazıt Kulesi 2,5 km, dikilitaşlar 900 m.
- Ölçüm (masaüstü, YÜKSEK kalite, 1286×863): Sultanahmet Meydanı'nda tüm sahne 343 çizim çağrısı, 611 bin üçgen, kare başına ≈2,2 ms; Kapalıçarşı çevresinde donatının tamamı 154 bin üçgen (eski 15 model 88 bin, yeni modeller 66 bin), kare ≈5,3 ms.
- Mobilde tabela dokusu yarı çözünürlükte kurulur. Mobil cihazda ölçüm yapılmadı.

## Cephe derinliği

Aynı işte bina cephelerine derinlik de eklendi (`index.html` → `cepheMalzeme`, ayrıntı `docs/binalar.md`): düz pencere dokusu shader'da girintiye çevrilir, camın ardında oda görünür. Ek model ve doku yoktur.

## Sonraki adaylar

Bozdoğan Kemeri (modüler kemer gözü), Kamondo Merdivenleri, Tophane (Nusretiye) Saat Kulesi, kara surları için burç ve beden kiti, Sveti Stefan Kilisesi'nin dökme demir cephesi, Haydarpaşa Garı rıhtımı, nostaljik tramvay durağı, Boğaz yalı iskeleleri.

## Kaynaklar

- OpenStreetMap (Overpass API): anıt ve iskele konumları — https://overpass-api.de/
- Wikipedia: [Obelisk of Theodosius](https://en.wikipedia.org/wiki/Obelisk_of_Theodosius), [Walled Obelisk](https://en.wikipedia.org/wiki/Walled_Obelisk), [Serpent Column](https://en.wikipedia.org/wiki/Serpent_Column), [German Fountain](https://en.wikipedia.org/wiki/German_Fountain), [Column of Constantine](https://en.wikipedia.org/wiki/Column_of_Constantine), [Beyazıt Tower](https://en.wikipedia.org/wiki/Beyaz%C4%B1t_Tower), [Column of Marcian](https://en.wikipedia.org/wiki/Column_of_Marcian), [Column of the Goths](https://en.wikipedia.org/wiki/Column_of_the_Goths), [Dolmabahçe Clock Tower](https://en.wikipedia.org/wiki/Dolmabah%C3%A7e_Clock_Tower), [Aviation Martyrs' Monument](https://en.wikipedia.org/wiki/Aviation_Martyrs%27_Monument), [Ahırkapı Lighthouse](https://en.wikipedia.org/wiki/Ah%C4%B1rkap%C4%B1_Lighthouse), [Tophane Fountain](https://en.wikipedia.org/wiki/Tophane_Fountain), [Kadıköy bull statue](https://en.wikipedia.org/wiki/Kad%C4%B1k%C3%B6y_bull_statue), [Aqueduct of Valens](https://en.wikipedia.org/wiki/Aqueduct_of_Valens)
- Yılanlı Sütun üzerine makale: https://dergipark.org.tr/en/download/article-file/2715991
- Kara surları: https://www.thebyzantinelegacy.com/theodosian-walls
- Beşiktaş kartal heykeli: https://www.fanatik.com.tr/besiktas/besiktas-meydaninda-kartal-heykelinin-acilisi-yapildi-2530507
- Eminönü balık ekmek tekneleri: https://medyascope.tv/2019/10/29/eminonundeki-balik-ekmek-tekneleri-1-kasim-itibariyle-kaldiriliyor/
- Tüp renkleri ve boyutları: https://kurumsal.aygaz.com.tr/en/cylindergas/products
