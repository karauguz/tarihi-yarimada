# Araçlar: Türk sokak arabaları

Trafikteki arabalar Türkiye yollarının tanıdık yüzleri. İlk bakışta tanınacak kadar benzerler, ama marka adı ve logo kullanılmaz: adlar parodidir, referans karelerde arma, logo ve plaka yazısı yoktur.

![Referans kareler](araclar-referans.jpg)

## Hat

1. **Referans kare (Higgsfield).**
   - Model ve ayarlar: `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 3:2`. Görsel başına 7 kredi.
   - Çekim: önden üç çeyrek açı (sol ön), saf beyaz stüdyo zemini, tek araç.
   - **Boya her zaman beyaz.** Oyun rengi sonradan maskeyle verir; beyaz gövde, maskenin temiz çıkması için şart.
   - Komutun sonuna mutlaka "all badges and logos removed, blank license plates, no text" eklenir.
   - Polis aracında yazı istenir: "POLİS" yazısı ve mavi şerit.
   - **İETT otobüsü istisnadır:** renkleri dokuda kalır (`boya:0`), boyanmaz. İstanbul'un bugünkü sarı otobüsü çizildi: sarı gövde, beyaz tavan, arka yanlarda sarı-beyaz dama deseni, turuncu hat tabelası. Önden ve arkadan iki kare üretildi; arka kare ön kare referans verilerek çizildi.
2. **3D (Meshy, doğrudan Meshy MCP'si).**
   - Higgsfield yalnız referans kare içindir; 3D model Meshy'nin kendisinde üretilir.
   - Kareler `create_upload` ile yüklenir, sonra:
     - arabalar `image_to_3d`: `ai_model: meshy-7.1`, `texture_model: meshy-7`, `enable_pbr: false`, `should_remesh: true`, `target_polycount: 20000`, `topology: triangle`. Model başına 30 Meshy kredisi.
     - otobüs `multi_image_to_3d` (ön + arka kare, ön önce): `ai_model: latest`, `target_polycount: 30000`. 30 kredi.
   - Meshy aynı anda en çok 10 işi kuyruğa alır; fazlası sıradakiler bitince gönderilir.
   - İlk sürüm Higgsfield'daki `meshy_v7_image_to_3d` ile 8000 üçgen üretilmişti; Meshy 7.1 ile şekiller, farlar ve jantlar belirgin biçimde daha net.
3. **Blender.**
   - Komut: `tools/blender/araclar.py`. Model başına şunları yapar:
     - tek mesh'e birleştirir; üçgen sayısını **düşürmez** (Meshy'de 20 bine yeniden örülmüş gelir)
     - oyun eksenine çevirir (+x ön, y yukarı)
     - uzunluğu 4,5 m'ye ölçekler (otobüs `UZUN` tablosuyla 12 m'de kalır; tekerlek eşikleri metre cinsinden)
     - far, stop ve tavan noktalarını ışınla bulur
     - dört tekerleği gövdeden ayırır: aks yeri her yarının en alt köşelerinden (model hafif eğik gelebilir), yarıçap betikteki `YARICAP` tablosundan gelir. Yeni model gelince yarıçaplar yandan halkalarla bakılıp yeniden girilir.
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
   - **Eklemeler:** polisin tepe lambası, taksi ve dolmuş tabelası prosedürel olarak eklenir.
   - **Tekerlekler** ayrı parçadır ve boyanmaz (jantlar beyaz kalır). Araç yol aldıkça dönerler (`userData.tick`); öndekiler direksiyonla kırılır. Ölçek ayrı bir grupta durur, dönen mesh'te değil; yoksa eşit olmayan ölçekte tekerlek dönerken yalpalar.
   - **Yükseklik:** uzunlukla orantılıdır; `MODELS[mk].H` verilmişse ona basılır. Meshy otobüsün kesitini ~1,25 kat büyük çıkardı (4,15 m), `H:3.3` bunu düzeltir.
   - **Dolmuş tabelası** tavanın o noktadaki gerçek yüksekliğine oturur (`tavan()`).
   - **Bilinen kusur:** boş plakalar da beyaz olduğu için aracın rengini alır.
   - **2D görünüm** prosedürel kalır; `body` alanı oradaki biçimi belirler.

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

Meshy işleri (doğrudan Meshy, 2. sürüm): şahin `01a2571b-3814`, kartal `-4140`, murat `-4c11`, toros `-5632`, anadol `-5f08`, stc `-6b26`, tokk `-a23f`, egea `-ac82`, doblu `-b701`, tranzit `-c177`. Tablodaki eski Meshy sütunu ilk (Higgsfield) sürümün işleridir.

Trafikte yalnız bu araçlar dolaşır. Yabancı süper arabalar (`porsa`, `ferro`, `lambo`, `bugi`) prosedürel kutu modelleriyle galeride ve sokak yarışlarında kalır. Motorlar da prosedüreldir.

Harcanan kredi:
- 1. sürüm: 11 × 7 (referans) + 11 × 38 (3D, Higgsfield) = 495 Higgsfield kredisi.
- 2. sürüm: otobüs için 4 × 7 = 28 Higgsfield kredisi (ilk iki kare beyaz-turkuazdı, gerçek İETT'ye benzemediği için sarıyla yenilendi) + 12 × 30 = 360 Meshy kredisi.
