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
2. **3D (Meshy).**
   - Higgsfield'daki `meshy_v7_image_to_3d` modeliyle üretildi: `should_texture: true`, `target_polycount: 8000`, `symmetry_mode: on`, `topology: triangle`. Model başına 38 kredi.
   - Doğrudan Meshy MCP'si de aynı işi görür, ama giriş ister.
3. **Blender.**
   - Komut: `tools/blender/araclar.py`. Model başına şunları yapar:
     - tek mesh'e birleştirir; üçgen sayısını **düşürmez** (Meshy ~8000 üçgen verir)
     - oyun eksenine çevirir (+x ön, y yukarı)
     - uzunluğu 4,5 m'ye ölçekler
     - far, stop ve tavan noktalarını ışınla bulur
     - dört tekerleği gövdeden ayırır: aks yeri yere değen köşelerden, yarıçap betikteki `YARICAP` tablosundan gelir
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
   - **Tekerlekler** ayrı parçadır ve boyanmaz (jantlar beyaz kalır). Araç yol aldıkça dönerler (`userData.tick`); öndekiler direksiyonla kırılır.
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
| `police` | Polis (Egeya) | `polis` | polis renklerinde sedan | 91defc48 | a275116d |

Trafikte yalnız bu araçlar dolaşır. Yabancı süper arabalar (`porsa`, `ferro`, `lambo`, `bugi`) prosedürel kutu modelleriyle galeride ve sokak yarışlarında kalır. İETT otobüsü ve motorlar da prosedüreldir.

Harcanan kredi: 11 × 7 (referans) + 11 × 38 (3D) = 495.
