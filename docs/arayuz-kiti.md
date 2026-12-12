# Arayüz kiti: "gece dolmuşu"

Suç-macera oyunlarının dili ile İstanbul sokak kültürünün karışımı:

- **Oyun tarafı:** kutusuz, konturlu yüzen HUD; çizgi roman tadında yükleme sahneleri; ekranı kaplayan büyük "görev bitti" afişleri.
- **İstanbul tarafı:** kamyon ve dolmuş arkası krom harfler, taksi sarısı, nazar boncuğu mavisi, büfe neonu, Yeşilçam afişinin dramı.

Kod `arayuz.js` içinde. Dosya `index.html`, `mmo.js`, `online.js` ve `mobil.js`'den sonra yüklenir ve yalnızca görünüşe dokunur. Oyunun üç fonksiyonu yalnızca sarmalanır, davranışları değişmez: `money`, `endMission`, `busted`.

## Renkler

| Belirteç | Değer | Nerede |
|---|---|---|
| `--asfalt` | `#0d0e12` | koyu zemin, yazı konturu |
| `--cam` | `rgba(13,14,18,.86)` | paneller, bildirim ve yer kartı kutuları |
| `--taksi` | `#ffc61a` | ana vurgu: başlık etiketi, birincil düğme, semt adı, yıldızlar |
| `--turuncu` | `#ff8a00` | krom afiş yazısının alt tonu |
| `--nazar` | `#1f4fe0` | başlık ve semt adındaki kaydırılmış gölge, mini harita halkası |
| `--nazar2` | `#7cc8ff` | halkanın açık bandı, odak halkası, radyo |
| `--neon` | `#ff3b3b` | can, olumsuz bildirim, İŞ YATTI ve ENSELENDİN, FREN |
| `--para` | `#6fdc8c` | para, olumlu bildirim, kazanılan ödeme |
| `--ak` | `#f5f1e8` | yazı |
| `--soluk` | `#a9adb8` | ikincil yazı |

## Yazı

- **Bungee** (Google Fonts): sokak tabelası için çizilmiş blok harf. Başlıklar, düğmeler, semt adı ve afişler bununla yazılır. Türkçe karakterleri destekler.
- **Barlow Condensed** (500–800, italik 700–800): dar ve okunaklı. HUD rakamları, sokak adı, bildirimler ve gövde metni bununla yazılır.

## Düzen

Masaüstü:

- **Sağ üst:** saat, para (yeşil), can, yıldızlar, keşif. Kutusuz, siyah konturlu yazılar.
- **Sol alt:** mini harita. Çevresinde nazar boncuğu halkası var; halka haritayla birlikte döner, üstündeki sarı **K** kuzeyi gösterir.
- **Haritanın sağı:** sokak adı, semt ve yakındaki yerin kartı.
- **Sağ alt:** yeni bir semte girince eğik kamyon harfiyle semt adı, altında araç ve hız.
- **Üst orta:** boss şeridi, görev yazısı ve bildirimler.
- **Sol üst:** kontroller kutusu.

Dokunmatikte konumlar `mobil.js`'deki gibi kalır; yalnızca görünüş değişir, nazar halkası sağ üstte durur.

**Büyük afişler:**

- Ödemeli bir görev bitince **İŞ TAMAM** çıkar, altında kazanç ve işin adı yazar.
- Görev başarısız olunca **İŞ YATTI** çıkar, altında sebebi yazar.
- Polis yakalayınca **ENSELENDİN** çıkar ve dünya 2,8 saniye griye döner.
- Başka bir yerden çağırmak için: `AFIS(baslik, alt, not, tur)`.

**Başlık ekranı:** Menü solda (dikey ekranda altta) durur. Arkada kapak ve beş yükleme sahnesi 7 saniyede bir, yavaş yakınlaşarak değişir. Yükleme ekranında rastgele bir sahne gösterilir.

## Görseller (`assets/ui/`)

| Dosya | Boyut | Model | Kullanım |
|---|---|---|---|
| `logo.png` | 960×343, saydam | GPT Image 2.6 | "İSTANBULMACA" krom kamyon yazısı, İ'nin noktası nazar boncuğu |
| `kapak.jpg` | 1920×1086 | GPT Image 2.6 | başlık ekranının ana sahnesi: taksici, kurye, polis ve çaylı kız, arkada Galata |
| `yukleme1.jpg` | 1600×893 | Nano Banana 2.1 | dört karakter Galata Köprüsü'nde, gün batımı |
| `yukleme2.jpg` | 1600×893 | Nano Banana 2.1 | taksici, çay, dikiz aynasında nazar, simit arabası |
| `yukleme3.jpg` | 1600×893 | Nano Banana 2.1 | Balat yokuşunda kurye ile polis kovalamacası |
| `yukleme4.jpg` | 1600×893 | Nano Banana 2.1 | vapurda martılara simit atan kız |
| `yukleme5.jpg` | 1600×893 | Nano Banana 2.1 | ara sokakta kavga, çaycı tepsisiyle seyirci |
| `simgeler.png` | 512×512, 4×4 | GPT Image 2.6 | HUD ve dokunmatik düğme simgeleri, CSS maskesiyle |
| `turistik.png` | 768×510, 4×2 | GPT Image 2.6 | kahverengi turistik yön levhası piktogramları |
| `yukleme6.jpg` | 1600×893 | Nano Banana 2.1 | gece sokak yarışı kalkışı: dama bayraklı kız, iki araba, surlar; sonuç kartının da zemini |
| `yaris-logo.png` | 720×189, saydam | GPT Image 2.6 | "SOKAK YARIŞI" krom kamyon yazısı ve dama bayrak: yarış lobisi, sonuç kartı, menü |
| `yaris-simgeler.png` | 512×256, 4×2 | GPT Image 2.6 | yarış simgeleri, CSS maskesiyle |
| `skorbord.jpg` | 1024×768 | Nano Banana 2.1 | yazısız ampullü pano, tepede nazar boncuğu: parkur kapılarındaki 3D skorbordun zemini |

`simgeler.png` sırası soldan sağa ve yukarıdan aşağıya şöyle: menü, harita, sohbet, radyo, kamera, saat, araba, yumruk, koşu, direksiyon, lira, kalp, yıldız, çanta, garaj, görev. Yeni bir simgeyi kullanmak için `arayuz.js` içindeki `sim('#seçici','ad',px)` yardımcısını çağırmak yeter.

`yaris-simgeler.png` sırası: dama bayrak, kalkış ışığı direği, kronometre, kupa, kontrol kapısı, kürsü, çizgili bariyer, üstten yarış arabası. `yaris.js` kendi `sim(ad,px)` yardımcısıyla kullanır. `skorbord.jpg` içindeki boş koyu alan 1024×768'de yaklaşık x 121–907, y 131–650'dir (`PANO_IC`); pano yazısı oraya çizilir.

Sokak yarışı görselleri toplam 18 kredi tuttu: logo ve simge sayfası 7'şer (GPT Image 2.6), pano zemini ve yükleme sahnesi 2'şer (Nano Banana 2.1).

2D harita görselleri (`assets/harita/simgeler.png` ulaşım ve harita simgeleri, `assets/harita/baslik.png` "HARİTA" krom yazısı) ve iki konsept görseli de aynı dille üretildi; toplam 30 kredi. Tablo, komut özetleri ve zoom katmanlarının renkleri `docs/harita.md`'de.

Kahvehane görselleri (`assets/kahve/`: salon, masa sahneleri, müdavim portreleri, KAHVEHANE logosu, simgeler, ceviz ve çuha, kart sırtı) aynı dille üretildi; tablo ve krediler `docs/kahvehane.md`'de. Kahvehane ekranı bu kite iki şey ekler: çeteledeki Caveat el yazısı ve sıradaki oyuncunun süresini gösteren ince belli çay bardağı.

## Nasıl üretildi

**Sahneler:** Nano Banana 2.1 (2k, `thinking_level: high`), görsel başına 2 kredi. Higgsfield çizim karakterler için bu modeli öneriyor. Ortak üslup komutu (İngilizce):

> bold illustrated crime-adventure video game loading-screen art, thick confident black ink outlines, flat cel-shaded color blocks with hard-edged shadows, subtle halftone dot texture, saturated neon palette (taxi yellow, evil-eye cobalt blue, neon red, deep navy), touch of 1970s Turkish hand-painted cinema poster drama. No text, no letters, no logos, no watermark.

Her sahnede karakterler sağ yarıya konur, sol taraf sade bırakılır; menü ve yazılar oraya oturur.

**Kapak ve logo:** GPT Image 2.6 (max, 2k), görsel başına 7 kredi.

- Kapak aynı komutla, Nano Banana sürümüyle karşılaştırmak için üretildi; daha zengin çıktığı için bu seçildi.
- Logo komutunun özeti: tek satırda "İSTANBULMACA", Türk kamyon ve dolmuş yazısı. Eğik kalın harfler, kromdan taksi sarısına geçen dolgu, neon kırmızı iç çizgi, kalın siyah dış çizgi, kobalt mavi 3B gölge. İlk İ'nin noktası küçük bir nazar boncuğu. Saydam zemin.

Bu turda 8 görsel üretildi, 31 kredi harcandı: 5 sahne × 2, 3 görsel × 7. Oyunun adı İstanbulmaca olunca logo, eski logo referans verilerek iki varyantla yeniden üretildi (14 kredi); tek satırlık sürüm seçildi, çünkü "İSTANBUL / MACA" diye bölününce kelime oyunu kayboluyor. Çini, emaye plaka ve pusula görselleri kaldırıldı.

Yeni bir görsel üretirken aynı dili koru. Adımlar `.claude/skills/arayuz-gorseli/SKILL.md` içinde.

## Trafik levhaları

Modeller Blender'da kuruldu (`tools/blender/levhalar.py` → `assets/levhalar.json`). Yerleşim ve çizim `levhalar.js` içinde. Hattın tamamı `.claude/skills/levha-blender/SKILL.md` içinde anlatılıyor.
