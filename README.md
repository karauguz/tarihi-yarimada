# Tarihi Yarımada

İstanbul'un Tarihi Yarımada'sında (Eminönü, Sultanahmet, Fatih, Balat, Galata…) geçen, gerçek sokak haritası üzerinde serbest dolaşımlı bir tarayıcı oyunu. Three.js ile 3D, ayrıca 2D kuşbakışı görünümü var.

## Oynamak

Hiçbir kurulum gerekmez, sadece bir yerel sunucu:

```bash
python -m http.server 8765
```

Sonra tarayıcıda <http://localhost:8765/> adresini aç. (`index.html` dosyasını doğrudan çift tıklayarak açmak da çoğu tarayıcıda çalışır.)

3D görünüm için internet bağlantısı gerekir (three.js CDN'den yüklenir); yoksa oyun 2D görünümle açılır.

## Hikâye: Hezarfen'in Defteri

Altı bölümlük ana görev hattı. Haritada pembe ★ ile işaretli kişiye gidip <kbd>E</kbd> ile konuşunca bölüm başlar. Saatçi Hilmi Usta'nın çalınan defterinin peşinde Eminönü'den Kapalıçarşı'ya, oradan Fener'e, Balat'a ve Galata Kulesi'ne gidilir. Bölümlerde süreli yürüyüş, kovalamaca, yolcu taşıma, alan arama, araç takibi ve dövüş var. İlerleme kayda yazılır, menüdeki **HİKÂYE** sekmesinden izlenir.

Konuşmalarda <kbd>E</kbd> / <kbd>Enter</kbd> / <kbd>Space</kbd> ya da dokunma ilerletir, <kbd>Esc</kbd> sahneyi atlar. Bölümler `index.html` içindeki `// ==== hikâye` bölümünde, `STORY` dizisinde tanımlı; yeni bölüm eklemek için oraya bir nesne eklemek yeter.

## Kovalamaca müziği

Polis peşine düştüğünde (en az 1 yıldız) şarkı baştan çalar ve polis sirenleri susar; polis izini kaybedince şarkı kısılarak durur. Önce `index.html`'in yanındaki `CHASE_SONG` dosyasına bakılır; bulunamazsa şarkı YouTube'un resmî oynatıcısıyla (`CHASE_YT` video kimliği) çalar ve oynatıcı kovalamaca boyunca sol altta görünür. YouTube için internet gerekir. Telifli müzik dosyalarını depoya eklemeyin.

## Kontroller

| Tuş | İş |
|---|---|
| W A S D / oklar | yürü · sür (S: fren, durunca geri vites) |
| E / Enter | araca bin / in, işaretli kişiyle konuş |
| Space | el freni |
| Q | korna (polis aracında siren) |
| R / Y | radyo istasyonu (araçtayken; alttaki radyo yazısına tıklamak da olur) |
| M | büyük harita + adres arama |
| C | kamera: 3D → dönen 2D → klasik 2D |
| F | kavga |
| T | görev (taksi, kurye, polis, otobüs) |
| Fare sürükle | 3D'de kamerayı çevir |

Dokunmatik ekranlarda ekran düğmeleri otomatik çıkar.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Oyunun tamamı (HTML + CSS + JS, tek dosya) |
| `data.js` | Harita verisi (`window.MAPDATA`) — `tools/build_map.py` ile üretilir |
| `tools/build_map.py` | OSM ham verisini `data.js`'e çeviren betik |
| `osm_raw/q_*.txt` | Ham veriyi indirmek için Overpass sorguları |

### Haritayı yeniden üretmek

1. `osm_raw/q_main.txt` ve `osm_raw/q_coast.txt` sorgularını <https://overpass-turbo.eu> (veya Overpass API) ile çalıştırıp sonuçları `osm_raw/main.json` ve `osm_raw/coast.json` olarak kaydet. (Bu dosyalar büyük olduğu için depoda tutulmuyor.)
2. `pip install shapely`
3. `python -I tools/build_map.py osm_raw data.js`

## Birlikte geliştirme

- Her yeni özellik için ayrı bir dal aç (`git checkout -b ozellik-adi`), bitince Pull Request gönder.
- `index.html` tek ve büyük bir dosya; aynı anda aynı bölümü düzenlemekten kaçının. Kod bölümleri `// ====` başlıklarıyla ayrılmıştır (araçlar, polis, görevler, 3D, sesler, radyo…).
- Değişiklikten sonra oyunu açıp tarayıcı konsolunda hata olmadığını kontrol edin.

## Lisans ve atıf

Harita verisi © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/) lisansıyla. `data.js` bu veriden türetilmiştir ve aynı lisansla paylaşılmalıdır; oyundaki "© OpenStreetMap katkıcıları" yazısını kaldırmayın.

Araç ve marka adları kurmacadır (Porşa, Ferrara, Lambordana…). Radyodaki müzikler oyun içinde anlık üretilir, hazır şarkı kullanılmaz.
