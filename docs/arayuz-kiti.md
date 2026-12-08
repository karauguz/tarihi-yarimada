# Arayüz kiti: "emaye plaka"

Arayüzün bütün parçaları İstanbul'un lacivert emaye sokak tabelalarından türetildi: koyu lacivert zemin, içte ince kemik beyazı bir çizgi, köşelerde perçin. Paneller, HUD çipleri, sokak adı, diyalog ve haritadaki trafik levhaları aynı aileden geliyor.

Kod `arayuz.js` içinde. Dosya `index.html`, `mmo.js`, `online.js` ve `mobil.js`'den sonra yüklenir ve yalnızca görünüşe dokunur. Oyun mantığı değişmedi.

## Renkler

| Belirteç | Değer | Nerede |
|---|---|---|
| `--lac` | `#142a4c` | plaka zemini, çipler, paneller |
| `--lac2` | `#0e1f3a` | koyu ton (diyalogdaki yüz çerçevesi) |
| `--kemik` | `#f2ecdf` | yazı ve plaka içi çizgisi |
| `--sari` | `#ffd84a` | vurgu: para, yıldız, seçili sekme |
| `--turkuaz` | `#22a39b` | olumlu bildirim, klavye odak halkası |
| `--nar` | `#d2402f` | olumsuz bildirim, dokunmatik FREN |
| `--pirinc` | `#c9a24a` | tanımlı, henüz kullanılmıyor (pusulanın pirinç tonu) |

## Yazı

- **Big Shoulders Display** (700–900): tabela grotesk'i, dar ve ağır. Başlıklar, çipler ve sokak adı bu yazıyla dizilir.
- **Barlow** (500–700): gövde metni, düğmeler, diyalog.

İki yazı da Türkçe karakterleri destekler ve Google Fonts'tan `display=swap` ile yüklenir.

## Görseller (`assets/ui/`)

| Dosya | Boyut | Kullanım |
|---|---|---|
| `logo.png` | 640×425, saydam | başlık ekranı logosu |
| `kapak.jpg` | 1920×1086 | başlık ekranı arka planı (`#screen.kapak`) |
| `plaka.png` | 256×256, saydam | 9 dilimli panel çerçevesi (`border-image: … 30 fill / 22px`) |
| `cini.jpg` | 512×512, döşenebilir | İznik çini deseni (şeridin kaynağı; arayüzde henüz doğrudan kullanılmıyor) |
| `cini_serit.jpg` | 320×48 | panel başlığı ve bölüm kartı çizgisindeki çini şerit |
| `simgeler.png` | 512×512, 4×4 | HUD simgeleri, CSS maskesiyle `currentColor` renginde |
| `turistik.png` | 768×510, 4×2 | kahverengi turistik yön levhası piktogramları |
| `pusula.png` | 384×384, saydam | mini harita çevresindeki pirinç pusula halkası |

`simgeler.png` sırası soldan sağa ve yukarıdan aşağıya şöyle: menü, harita, sohbet, radyo, kamera, saat, araba, yumruk, koşu, direksiyon, lira, kalp, yıldız, çanta, garaj, görev. Yeni bir simgeyi kullanmak için `arayuz.js` içindeki `sim('#seçici','ad',px)` yardımcısını çağırmak yeter.

`turistik.png` sırası da aynı yönde: cami, bazilika, kule, saray kapısı, çarşı, vapur, müze, dikilitaş. Hangi yerin hangi piktogramı aldığı `levhalar.js` içindeki `TURISTIK` tablosunda tanımlı.

## Nasıl üretildi

Bütün görseller Higgsfield'da **GPT Image 2.6** ile üretildi. Ayarlar: `quality: max`, `resolution: 2k`, logo, panel, simge ve pusula için `background: transparent`. Toplam 9 görsel üretildi; logo ve kapak ikişer varyantla. Görsel başına 7 kredi, toplam 63 kredi harcandı. Ham çıktılar yeniden boyutlandırılıp kırpıldı. Panel çerçevesi dış sınırına kadar kırpıldı, simge sayfası 512 piksele indirildi.

Komutların özeti:

- **Logo:** Lacivert emaye sokak plakası üzerinde, iki satır halinde, kemik beyazı ağır dar grotesk ile "TARİHİ YARIMADA". İçte ince çizgi, köşelerde dört krom perçin, alt kenarda İznik lale bordürü. Önden ortografik, saydam zemin.
- **Kapak:** Haliç'ten alacakaranlıkta Tarihi Yarımada silueti: Süleymaniye, Yeni Cami, Galata Köprüsü, kırmızı tramvay, sarı taksiler, vapur. Cel-shaded oyun illüstrasyonu, logo için üst ortada boş gökyüzü, yazısız.
- **Panel:** 9 dilim için düz lacivert emaye dikdörtgen. İçte %5 içeride kemik beyazı çizgi, köşelerde perçin, ortası sade.
- **Çini:** Kenarlardan kesintisiz devam eden, döşenebilir 16. yüzyıl İznik karosu (kobalt, turkuaz, domates kırmızısı).
- **Simgeler:** 4×4 ızgarada 16 HUD piktogramı. Kemik beyazı düz glifler, kalın eşit çizgi, Avrupa trafik levhası piktogram dili.
- **Turistik:** Kahverengi levhalar için 4×2 ızgarada 8 beyaz siluet.
- **Pusula:** Pirinç dış halka, lacivert emaye iç halka, üzerinde K D G B harfleri ve kırmızı kuzey işareti. Ortası saydam.

Yeni bir görsel üretirken aynı dili koru: lacivert emaye, kemik beyazı, İznik renkleri, önden ortografik görünüm, saydam zemin. Adımlar `.claude/skills/arayuz-gorseli/SKILL.md` içinde.

## Trafik levhaları

Modeller Blender'da kuruldu (`tools/blender/levhalar.py` → `assets/levhalar.json`). Yerleşim ve çizim `levhalar.js` içinde. Hattın tamamı `.claude/skills/levha-blender/SKILL.md` içinde anlatılıyor.
