# Araçlar: Türk sokak arabaları

Trafikteki arabalar Türkiye yollarının tanıdık yüzleri. İlk bakışta tanınacak kadar benzerler, ama marka adı ve logo kullanılmaz: adlar parodidir, referans karelerde arma, logo ve plaka yazısı yoktur.

![Referans kareler](araclar-referans.jpg)

Her araba üç açıdan çizildi (ön, yan, arka); en altta tepe ekipmanları:

![Ön, yan ve arka kareler](araclar-uc-aci.jpg)

## Hat

1. **Referans kare (Higgsfield).**
   - Model ve ayarlar: `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 3:2`. Görsel başına 7 kredi.
   - Çekim: her araba için üç kare, saf beyaz stüdyo zemini, tek araç:
     - önden üç çeyrek (sol ön),
     - tam yan profil (burun sağa, kamera tekerlek hizasında),
     - arkadan üç çeyrek (sağ arka).
   - Yan ve arka kare, ön kare `image_references` olarak verilerek çizilir; böylece aynı araba olur.
   - **Neden üç kare:** Meshy'ye yalnız ön kare verilince arabanın arkasını tahmin ediyor; arkalar uydurma ve kötü dokulu çıktı.
   - **Boya her zaman beyaz.** Oyun rengi sonradan maskeyle verir; beyaz gövde, maskenin temiz çıkması için şart.
   - Komutun sonuna mutlaka "all badges and logos removed, blank license plates, no text" eklenir.
   - Polis aracında yazı istenir: "POLİS" yazısı ve mavi şerit.
   - **İETT otobüsü istisnadır:** renkleri dokuda kalır (`boya:0`), boyanmaz. İstanbul'un bugünkü sarı otobüsü çizildi: sarı gövde, beyaz tavan, arka yanlarda sarı-beyaz dama deseni, turuncu hat tabelası. Önden ve arkadan iki kare üretildi; arka kare ön kare referans verilerek çizildi.
2. **3D (Meshy, doğrudan Meshy MCP'si).**
   - Higgsfield yalnız referans kare içindir; 3D model Meshy'nin kendisinde üretilir.
   - Kareler `create_upload` ile yüklenir, sonra:
     - arabalar `multi_image_to_3d` (ön, yan, arka; ön önce): `ai_model: latest` (Meshy işi meshy-7.1 olarak raporladı), `enable_pbr: false`, `should_remesh: true`, `target_polycount: 20000`, `topology: triangle`. Model başına 30 Meshy kredisi.
       - Kareler Higgsfield'ın herkese açık CDN adresleriyle `image_urls` olarak verilir; ayrıca yüklemeye gerek kalmaz.
     - otobüs `multi_image_to_3d` (ön + arka kare, ön önce): `ai_model: latest`, `target_polycount: 30000`. 30 kredi.
     - tepe ekipmanları `image_to_3d`: `ai_model: meshy-7.1`, `texture_model: meshy-7`, 3000–4000 üçgen. 30 kredi.
   - Meshy aynı anda en çok 10 işi kuyruğa alır; fazlası sıradakiler bitince gönderilir.
   - İlk sürüm Higgsfield'daki `meshy_v7_image_to_3d` ile 8000 üçgen üretilmişti; Meshy 7.1 ile şekiller, farlar ve jantlar belirgin biçimde daha net.
   - **Tepe ekipmanları:** polis sireni (kırmızı-mavi LED bar), taksi lambası ("TAKSİ", sarı) ve dolmuş tabelası ("DOLMUŞ", dama şeritli) ayrı modellerdir. Eskiden prosedürel kutuydular.
3. **Blender.**
   - Komut: `tools/blender/araclar.py`. Model başına şunları yapar:
     - tek mesh'e birleştirir; üçgen sayısını **düşürmez** (Meshy'de 20 bine yeniden örülmüş gelir)
     - oyun eksenine çevirir (+x ön, y yukarı)
     - uzunluğu 4,5 m'ye ölçekler (otobüs `UZUN` tablosuyla 12 m'de kalır; tekerlek eşikleri metre cinsinden)
     - far, stop ve tavan noktalarını ışınla bulur. Yükseklik tavanın iki yan şeridinden (|z| 0,12–0,42 m) ölçülür; tavandaki anten en yüksek nokta sayılınca farlar fazla yukarıda kalıyordu.
     - tepe ekipmanlarını (`EK` tablosu: `siren`, `taksi`, `dolmus`) gerçek boyuna ölçekler; tekerlek ve far aramaz, doku 512 px
     - dört tekerleği gövdeden ayırır: aks yeri her yarının en alt köşelerinden (model hafif eğik gelebilir), yarıçap betikteki `YARICAP` tablosundan gelir. Yeni model gelince yarıçaplar yandan halkalarla bakılıp yeniden girilir. Oyun bu kesilen mesh'i çizmez, yalnız yerini ve yarıçapını kullanır (aşağıda **Tekerlekler**).
   - Çıktı:
     - `assets/araclar/<ad>.json`: köşeler base64 Int16; normaller oyunda hesaplanır.
     - `assets/araclar/<ad>.json` içinde `teker`: dört tekerlek, her biri kendi merkezine göre.
     - `assets/araclar/<ad>.jpg`: 1024 px doku.
   - **Neden sıkıştırma yok:** İlk sürüm 3000 üçgene inip 512 px doku kullanıyordu. Üçgen azaltma UV'leri bozdu, doku gövdede lekeye döndü, modeller kötü göründü. Tam mesh ve 1024 px doku ile model başına ~400 KB tutuyor.
   - Meshy modelleri burnu Blender'ın −X yönüne bakar şekilde verdi; betikteki `YON_VARSAYILAN = -1` bunu çevirir.
4. **Oyun (`araclar.js`).**
   - `MODELS[mk].mesh` alanı modeli seçer. Model ilk gerektiğinde yüklenir; o ana kadar eski kutu araba görünür.
   - **Boya maskesi:** dokudaki parlak ve doygunluğu düşük pikseller boya sayılır. Maske 2 px genişletilir, yoksa doku parçalarının kenarı gövdede beyaz çizgi olarak kalır. Gölgelendirici bu pikselleri aracın rengiyle çarpar.
   - **Far ve stop plakaları:** yalnız yanınca (gece, frende) görünür.
   - **Tepe ekipmanları:** `type` `police`, `taxi` ya da `dolmus` olan araç, ekipmanının modeli de yüklenene kadar kutu araba olarak kalır. Ekipman uzun kenarı enine gelecek biçimde tavanın ortasına (`catiX()`), dolmuşta tavanın önüne oturur.
     - Tavan, ortasından değil iki yan şeridinden ölçülür; yoksa Egeya'nın anteni tavan sayılıyor ve lamba antenin ucunda kalıyordu.
     - **Siren:** dokudaki kırmızı ve mavi camlar gölgelendiricide ayrı ayrı yanar. `sync3` eskisi gibi `ud.lb[0|1].material.emissiveIntensity` yazar; iki sahte nesne bu değeri gölgelendiriciye taşır. Her polis aracının kendi malzemesi var, yoksa hepsi aynı anda yanıp söner.
     - **Taksi ve dolmuş lambası:** dokusu kendi ışığıyla hafifçe parlar (`emissiveMap`).
   - **Tekerlekler** koddan kurulur (`tekerGeo`), Meshy'nin tekerleği kullanılmaz. O mesh gövdeden silindirle kesildiği için yuvarlak değildi (dış halkasında boşluklar, merkezi 1-5 cm kaçık), dokusu da onlarca küçük UV parçasıydı; dönerken yalpalıyordu.
     - **Lastik:** yuvarlatılmış omuzlu bir halka (`LatheGeometry`, 48 dilim). Dokusu tarayıcıda çizilir: yanaklar, 40 diş ve orta oluk; dişler dönüşü gösterir.
     - **Jant:** lastiğin iç çapına (yarıçapın %66'sı) tam oturan bir disk, arkasında koyu jant çanağı. Yüzü `assets/araclar/jant.jpg`'den dairesel UV ile kaplanır.
     - **Ölçü:** yarıçap Blender'ın `r` değerinin `TEKER_K` katı. Blender yarıçapları gerçek lastikten %5-26 küçük kalmıştı; lastiğin dış halkası gövdede durup yeni tekerleğin arkasında ikinci bir lastik gibi görünüyordu. Katsayılar yandan, tekerleği gizleyip r×1,0/1,1/1,2/1,3 halkalarıyla bakılarak seçildi. Alt nokta yerde kalır, merkez yükselir. O silindirin içinde kalan eski lastik üçgenleri yüklenirken gövdeden silinir.
     - Tekerlek ölçeksiz, metre cinsinden kurulur: aracın eşit olmayan ölçeği tekerleğe geçmez. Sol tekerlekler y'de 180° döner, jant yüzü dışarı bakar; dönüş yönü buna göre çevrilir.
     - Araç yol aldıkça dönerler (`userData.tick`); öndekiler direksiyonla kırılır.
   - **Jant atlası** (`assets/araclar/jant.jpg`, 1152 px, 3×3): Higgsfield `gpt_image_2_6`, `quality: max`, `2k`, saydam zemin, 7 kredi. Komut: 3×3 ızgarada dokuz jant yüzü, tam karşıdan, lastiksiz, yazısız; sırayla 70'ler krom kapaklı siyah çelik jant, 90'lar yarıklı plastik kapak, 60'lar tam krom kapak, delikli gümüş çelik jant, 70'ler spor çelik jant, modern 5 kollu alaşım, iki renkli elektrikli araç jantı, modern plastik minibüs kapağı, 8 bijonlu ticari jant.
     - `tools/araclar/jant_kes.ps1 <sayfa.png> assets/araclar/jant.jpg`: her hücrede opak bölgeden (alfa ≥ 160) jantı bulur, hücreyi tam dolduracak biçimde keser. Higgsfield jantları dikeyde ~%4 uzun çizdi; en ve boy ayrı ölçeklenir, elips tam daireye döner.
     - `araclar.js` `JANT` tablosu modeli hücreye bağlar: `murat` 0, `sahin`/`kartal` 1, `anadol` 2, `toros` 3, `stc` 4, `egea`/`polis` 5, `tokk` 6, `doblu` 7, `tranzit`/`otobus` 8; Alman arabaları `merso` 1, `bemve` 6, `avdi`/`porsa` 5.
     - **Büyük jant:** alçak profilli lastikli modern arabalarda jant lastiğin %66'sından büyük. `JANT_IC` tablosu oranı model başına verir: `bemve` 0,74, `avdi` 0,72, `porsa` 0,74.
   - **UV haritaları:** Meshy'nin otomatik UV'si parçalı (özellikle tekerlek ve alt kasa), ama gövde panelleri büyük parçalarda ve oyunda dikiş görünmüyor. En kötü bölge tekerlekti; o artık koddan kurulduğu için gövdeler yeniden üretilmedi. Meshy yeniden üretse de aynı tür otomatik UV verir.
   - **Yükseklik:** uzunlukla orantılıdır; `MODELS[mk].H` verilmişse ona basılır. Meshy otobüsün kesitini ~1,25 kat büyük çıkardı (4,15 m), `H:3.3` bunu düzeltir.
   - **Bilinen kusur:** boş plakalar da beyaz olduğu için aracın rengini alır.
   - **2D görünüm** prosedürel kalır; `body` alanı oradaki biçimi belirler.

## İç mekân ve şeffaf cam

![İç mekân ve şeffaf cam](araclar-ic.jpg)

![Yakından: dolmuş yolcuları, sürücü, gece](araclar-ic-yakin.jpg)

Yakındaki araçların camları yarı saydamdır; içeride koltuklar, torpido, gösterge, direksiyon, vites, kapı içleri, tavan döşemesi ve taban halısı, koltuklarda sürücü ve yolcular görünür. Hepsi `araclar.js`'te koddan kurulur; Meshy modelleri ve Blender hattı değişmedi.

- **Cam nerede:** Meshy'nin dokusunda camlar koyu gri; tampon, ızgara ve lastik de aynı tonda. Bu yüzden cam iki koşulla seçilir:
  - **Doku:** maske dokusunun G kanalı cam adayıdır: koyu (parlaklık < 0,7) ve doygunluğu düşük (< 0,4) pikseller. Camın içine çizilmiş açık renkli koltuk ve yansıma lekeleri delik kalmasın diye maskeye 3 px kapanış (genişlet + daralt) uygulanır. Anadol'un camlarında açık gri yansıma çok; eşiği `CAM_ESIK` tablosunda 0,86.
  - **Yükseklik bandı:** kemer çizgisi ile tavanın 7 cm altı arası (`kabin()`). Kemer çizgisi geometriden ölçülür: kabin ortasında (aynalar dışarıda kalır) 2 cm'lik dilimlerde gövde genişliğine bakılır; cam içe yatık olduğu için kemer çizgisinde genişlik birden düşer. Tampon ve ızgara bandın altında kalır, Tokk ile Bemve'nin koyu tavanı da bandın üstünde. Yanları dik otobüste düşüş yok: `KEMER.otobus` 1,45, `CAM_UST.otobus` 3,55 (model biriminde) elle verildi.
  - Kemerden üstteki koyu B direkleri de cam sayılır; içi görünür, göze batmıyor.
- **Çizim:**
  - Yakın araçta gövde iki yüzlü çizilir ve cam bandındaki aday pikselleri atar (`discard`). Kabuğun iç yüzü koyu gri döşeme rengidir; camdan bakınca aracın içi boş kabuk gibi görünmez.
  - Cam aynı geometriden ikinci bir mesh'tir (`camMat`): Phong, füme mavi-gri (`0x2a3a46`), %34 opak, derinlik yazmaz. Yalnız gövdenin attığı piksellerde çizilir, böylece aralarında boşluk ya da çakışma kalmaz. Parlama yansıma gibi durur.
  - Boya maskesi (R kanalı) yalnız gövdeye uygulanır; camlar ve lastikler boyanmaz. Far ve stop plakaları ayrı kutular olduğu için etkilenmedi.
- **İç mekân geometrisi** (`icKur`): low poly kutular, tek geometri, tek malzeme. Yerler `kabin()` ölçülerinden gelir:
  - taban kemer çizgisinin 0,69 m altında (en az 0,3 m), oturak tabanın 0,27 m üstünde;
  - sürücü koltuğu ön cam dibinin 1,25 m gerisinde, solda (−z). Ön cam dibi, tavanın düz kısmından öne doğru üst yüzeyin kemerin 12 cm üstüne indiği yer (tavanın önünden en çok 1,15 model birimi ileride);
  - arka sıra 0,85 m geride, yer varsa (STC ve Porşa'da da var);
  - koltuk başlıkları ve oturan insanlar o noktadaki tavana göre kısaltılır, başlar tavana değmez.
  - **Dolmuş:** sürücü ve yanında bir koltuk; arkada 0,82 m arayla sıralar, solda ikili, sağda tekli koltuk; sürgülü kapının önündeki ilk sağ koltuk yok.
  - **Otobüs:** sürücü koltuğu ve yatık direksiyon; ön kapının arkasından başlayarak 0,8 m arayla iki yanda ikili koltuklar; orta kapının önü boş.
  - Kapı içleri yan iç yüzeye oturan ince paneller; yarı genişlik de kemer altından ölçülür (`sw`), panel gövdeden dışarı taşmaz.
- **İç mekân dokusu** (`assets/araclar/ic.jpg`, 1152 px, 3×3): Higgsfield `gpt_image_2_6`, `quality: max`, `2k`, `1:1`, 7 kredi (iş `44f2b1f8`). Komut: 3×3 ızgarada dokuz eşit kare doku, düz ve gölgesiz, kenarsız; sırayla kömür grisi kumaş koltuk, delikli siyah deri, 70'ler kahve-bej dikişli vinil, ince grenli koyu torpido plastiği, iki yuvarlak gösterge (rakamsız, yazısız), açık gri tavan döşemesi, koyu halı, kapı içi paneli (kol dayama, krom kapı kolu), otobüs koltuk kumaşı (lacivert üstüne kırmızı-turuncu-turkuaz desen); logo ve yazı yok.
  - `tools/araclar/ic_kes.ps1 <sayfa.png> assets/araclar/ic.jpg`: her hücreyi kenarından 8 px içeriden kırpar, 384 px'e ölçekler.
  - `KOLTUK` tablosu kaplamayı seçer: eski yerli arabalar (Şahin, Kartal, Murat, Toros, Anadol, STC) vinil, Tokk ve Alman arabaları deri, dolmuş ve otobüs otobüs kumaşı, ötekiler kumaş.
- **Sürücü ve yolcular:** köşe renkli kutu insanlar (ten, gömlek, pantolon, saç renkleri rastgele); sürücünün elleri direksiyonda, yolcularınki kucağında. Sürücü yalnız sürülen araçta görünür: trafikteki araçlar, oyuncunun arabası (oyuncu modeli araçta gizlidir, yerine bu sürücü oturur) ve hareket edenler. Park etmiş boş arabada kimse yok. Yolcu olasılığı arabada %20, takside %35, dolmuş ve otobüste koltuk başına %45; oyuncunun arabasında yolcu yok. Araç silinince geometri GPU'da kalmasın diye model başına 8 hazır değişken önbellekte tutulur; her araç konumundan türeyen tohumla birini seçer.
- **LOD:** iç mekân, cam mesh'i ve içindekiler yalnız kameraya 30 m'den (dokunmatikte, `isTouch`, 14 m'den) yakın araçlarda çizilir; uzaklaşırken 4 m pay bırakılır, sınırda titremez. Oyuncunun arabası her zaman yakındır. Uzaktaki araç eski opak gövde malzemesiyle çizilir (camlar dokudaki gibi). İç mekân araç ilk kez yakına gelince kurulur; geometrisi model başına önbellekte. Yakın bir araç ~4 çizim çağrısı ekler.
- **Vitrin karesinde:** `carMesh(c).userData.yakin(true)` yakın sürümü zorlar.
- **Yeni modelde:** cam bandını kontrol etmek için cam malzemesinin rengini geçici olarak parlak pembe yapıp yandan kare al. Kemer yanlışsa `KEMER`, cam tavana taşıyorsa `CAM_UST`, camlar açık renkli kalıyorsa `CAM_ESIK` tablosuna satır ekle; koltuk kaplaması için `KOLTUK`.

## Modeller

Anahtarlar (`MODELS` içindeki `mk`) eski kayıtlar ve çevrimiçi oyuncular bozulmasın diye korunur; değişen yalnız ad ve model.

| `mk` | Oyundaki ad | Model (`mesh`) | Esin | Higgsfield işi | Meshy işi |
|---|---|---|---|---|---|
| `dogan` | Tufaş Şahinci | `sahin` | 80'lerin köşeli kutu sedanı | 917152f9 | 742ad3fc |
| `korola` | Tufaş Kartalcık | `kartal` | aynı ailenin station wagon'ı | af2fb521 | 1431361a |
| `klio` | Murad 124 | `murat` | dört yuvarlak farlı 70'ler sedanı | 50a7b861 | 274f3890 |
| `megan` | Renol 12 Torus | `toros` | 70'lerin Fransız kökenli aile sedanı | de26f145 | 45e892d5 |
| `anatol` | Anatol A1 | `anadol` | ilk yerli fiberglas otomobil | d6efbd52 | 184bbde3 |
| `m3` | Anatol STC-61 | `stc` | yerli fiberglas spor kupa | 9ff58a77 | ffefc12d |
| `pasat` | Tokk T-10 | `tokk` | yerli elektrikli SUV | f07df6db | ac79d4fc |
| `egea`, `taxi` | Fiyat Egeya, Taksi | `egea` | günümüzün en yaygın sedanı | b6f338a5 | e8aa22eb |
| `doblu` | Fiyat Doblu | `doblu` | esnafın hafif ticarisi | 92c8192e | 4693b88d |
| `dolmus` | Dolmuş (Fort Tranzit) | `tranzit` | yüksek tavanlı minibüs | e6581390 | 266cf413 |
| `police` | Polis (Egeya) | `polis` | polis renklerinde sedan | 91defc48 | 01a2571c-3e04 |
| `bus` | İETT Otobüsü | `otobus` | İstanbul'un sarı belediye otobüsü | 3e058393, 8d5c7096 | 01a2571c-44c4 |
| `merso` | Mersedes 124 Kasa | `merso` | 90'ların Alman makam sedanı | 61a816d3 | 01a25acc-3ab5 |
| `bemve` | Bemve M-Beş | `bemve` | böbrek ızgaralı modern spor sedan | 1095b884 | 01a25acc-51dd |
| `avdi` | Avdi A-Altı | `avdi` | petek ızgaralı modern iş sedanı | bbd4abbe | 01a25acc-68ed |
| `porsa` | Porşa 9-Bir-Bir Turbo | `porsa` | arkadan motorlu spor kupa | a3e31416 | 01a25acc-7e22 |

Meshy işleri:
- 3. sürüm (ön + yan + arka, şu an oyunda): şahin `01a2572e-a0c2`, kartal `01a2572e-b55d`, murat `01a2572e-c92c`, toros `01a2572e-dc14`, anadol `01a2572e-f0a2`, stc `01a2572f-06bc`, tokk `01a2572f-1ba8`, egea `01a2572f-308e`, doblu `01a2572f-43fb`, tranzit `01a2572f-5905`, polis `01a2572f-d101`.
- Tepe ekipmanları: siren `01a2572f-e79b`, taksi `01a2572f-f563`, dolmuş `01a25730-0656`.
- 2. sürüm (yalnız ön kare): şahin `01a2571b-3814`, kartal `-4140`, murat `-4c11`, toros `-5632`, anadol `-5f08`, stc `-6b26`, tokk `-a23f`, egea `-ac82`, doblu `-b701`, tranzit `-c177`.
- Tablodaki Meshy sütunu ilk (Higgsfield) sürümün işleridir.

Higgsfield işleri (3. sürüm, kısa): arka kareler şahin `6a666e2a`, kartal `5de052b6`, murat `129737ed`, toros `2ef20868`, anadol `4b07b0a7`, stc `7cfe9f1b`, tokk `80aa9067`, egea `286cf640`, doblu `1c1e46ac`, tranzit `66616398`, polis `4c28c22e`; yan kareler şahin `131ec103`, kartal `dcb4b269`, murat `d68693b5`, toros `2d5e0b52`, anadol `8f632eec`, stc `5f6216bc`, tokk `62c873de`, egea `dee93f2b`, doblu `c3a3bde8`, tranzit `1e351db1`, polis `ededb8e0`; ekipmanlar siren `70c9f950`, taksi `6a6a26d7`, dolmuş `11570f51`.

Trafikte yalnız bu araçlar dolaşır (Porşa hariç; o galeride ve sokak yarışlarında). Öteki yabancı süper arabalar (`ferro`, `lambo`, `bugi`) prosedürel kutu modelleriyle galeride ve sokak yarışlarında kalır. Motorlar da prosedüreldir.

Harcanan kredi:
- 1. sürüm: 11 × 7 (referans) + 11 × 38 (3D, Higgsfield) = 495 Higgsfield kredisi.
- 2. sürüm: otobüs için 4 × 7 = 28 Higgsfield kredisi (ilk iki kare beyaz-turkuazdı, gerçek İETT'ye benzemediği için sarıyla yenilendi) + 12 × 30 = 360 Meshy kredisi.
- 3. sürüm: 22 yan ve arka kare + 3 ekipman karesi = 25 × 7 = 175 Higgsfield kredisi; 11 araba + 3 ekipman = 14 × 30 = 420 Meshy kredisi.
- Alman arabaları (Mersedes, Bemve, Avdi, Porşa): 4 × 3 = 12 × 7 = 84 Higgsfield kredisi; 4 × 30 = 120 Meshy kredisi.
- İç mekân doku atlası: 1 × 7 = 7 Higgsfield kredisi.

## Alman arabaları

![Ön, yan ve arka kareler](araclar-alman.jpg)

- Aynı hat; Higgsfield yan kareleri: merso `863fcd25`, bemve `9589aa08`, avdi `0bcf43c6`, porsa `6d4eaf6a`; arka kareler: merso `8a463a76`, bemve `b347f3ed`, avdi `d02c6f44`, porsa `d56b1a0b`.
- `porsa` anahtarı eskiden prosedürel kutu modeldi; yalnız `mesh:'porsa'` eklendi, anahtar ve fiyat aynı.
- **Tekerlek:** Blender'ın tahmin ettiği yarıçaplar (`YARICAP`'a yazıldı) bu modellerde çamurluk kemerine kadar çıktı. Varsayılan `TEKER_K` 1,12 ile kesilen silindir kemeri de deliyordu; katsayılar 1'in altında: `merso` 0,97, `bemve` 0,88, `porsa` 0,93. Avdi'nin tahmini küçük kaldı (1,08).
- **Far:** Porşa'nın farı çamurlukta yüksekte; `ISIK['porsa'] = (0.52, 0.6)`.
- Meshy bu dört modeli de gerçeğinden ~%10 yüksek çıkardı; öteki modellerde de durum aynı olduğu için `H` verilmedi.
