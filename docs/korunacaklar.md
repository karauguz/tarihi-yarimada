# Korunacak özellikler

Her faz sonunda bu listeye bakılır: hangi özellik nasıl doğrulandı, etkilendi mi? Yeni bir özellik eklenince buraya da yazılır.

Doğrulama türleri:
- **Otomatik**: testin adı ve dosyası verilmiştir. `npm test` ile çalışır.
- **Elle**: otomatik test yoktur. Faz sonunda tarif edilen adımlar elle denenir ve sonuç faz raporuna yazılır.
- **Denetim**: `node tools/denetim/veri.js` (veri tutarlılığı).

Testler `tests/` altında. `GEÇİCİ` işaretli testler belirtilen fazda başka bir testle değiştirilecektir. O fazda bile davranışın kendisi korunmayabilir; değişiklik o fazın onaylı tasarımına göre yapılır.

## Dünya ve harita

| Özellik | Doğrulama | Nasıl |
|---|---|---|
| Harita verisi ile üretim betiklerinin tutarlılığı (köken, sınır, yükseklik ızgarası, ışıklar, sabit koordinatlar) | Denetim | `tools/denetim/veri.js` |
| 3D sahne çizilir | Otomatik | duman: "oyun açılır ve 3D sahne çizilir" |
| Levent–Maslak ve Kadıköy'de döşemeler kurulur, hata çıkmaz | Otomatik | koruma: "bölgeler: … döşemeler kurulur" |
| Gökdelenler 42 m'nin üstünde gerçek boyunda kurulur | Otomatik | koruma: "gökdelenler 42 m sınırına takılmaz" |
| Vapurlar hatlarında hareket eder | Otomatik | koruma: "vapurlar hatlarında ilerler" |
| Avrasya Tüneli (ücret, Asya çıkışı) | Otomatik | duman: "Avrasya Tüneli: …" |
| Ayasofya ve Kız Kulesi modelleri | Otomatik | duman: "Ayasofya ve Kız Kulesi …" |
| İstiklal, nostaljik tramvay, Taksim | Otomatik | duman: "İstiklal: …" |
| Galata Köprüsü | Otomatik | duman: "Galata Köprüsü: …" |
| Şükrü Saraçoğlu Stadı | Otomatik | duman: "Şükrü Saraçoğlu: …" |
| İstanbul propları: 84 model, semt kurallarıyla yerleşim, gerçek yerindeki anıtlar (`docs/istanbul-proplari.md`) | Otomatik | semtler: üç test (yükleme ve yerleşim, anıt konumları ve çarpışma, Sultanahmet'te çizim) |
| Cephe derinliği (pencere girintisi, cam ardında oda; yalnız YÜKSEK kalite) | Elle | menü → GÖRÜNTÜ: YÜKSEK; bir binaya yandan bak: pencere duvardan içeride görünmeli. ORTA'ya alınca düz dokuya dönmeli. |
| Viyadükler ve üst geçitler (Mecidiyeköy) | Elle | Mecidiyeköy Viyadüğü'ne arabayla çık, üstünden geç ve in; araç düşmemeli. Otomatik test henüz yok. |
| Gece ışık parlaması (bloom) | Otomatik | duman: "gece ışık parlaması …" |
| Kalite profilleri ve dinamik çözünürlük | Elle + ölçüm | menü → GÖRÜNTÜ: DÜŞÜK / ORTA / YÜKSEK; `tools/olcum/olcum.js` profilleri ayrı ayrı açar |
| 2D görünüm ve büyük harita (M), adres arama | Elle | C ile görünümleri çevir; M ile haritayı aç, bir sokak ara |
| 2D harita (`docs/harita.md`): toplu ulaşım katmanı, zoom katmanına göre etiketler, çakışmayan etiketler, her katmanın sponsor alanı, durak kartı | Otomatik + elle | harita: yedi test; elle dört katmana bak, bir durağa tıkla, dokunmatikte katman düğmesini dene |
| Mobil düzen ve dokunmatik düğmeler | Elle | telefon ya da tarayıcının mobil öykünmesiyle aç |

## Oyuncu, dövüş, PvE

| Özellik | Doğrulama | Nasıl |
|---|---|---|
| Doğuşta silahlar ve yelek | Otomatik | duman: "oyuncu bütün silahlarla ve yelekle doğar …" |
| Yürüme | Otomatik | duman: "oyuncu yürür" |
| Yumruk | Otomatik | duman: "sol tıkla atılan yumruk …" |
| Tabanca | Otomatik | duman: "tabanca çekilir ve ateş edilir" |
| Keskin nişancı, mermi kamerası | Otomatik | duman: "keskin nişancı: …" |
| Araca binme | Otomatik | duman: "oyuncu yanındaki araca biner" |
| Sürüş hissi: her aracın 0–100, azami hız, fren mesafesi, dönüş yarıçapı, yanal g, el freni açısı; fiziğin kare hızından bağımsızlığı (120 Hz sabit adım) | Otomatik | `node tools/test/surus.js`: `docs/olcum/surus-taban.json` ile karşılaştırır (%0,5 pay). Bilerek değişirse `node tools/surus/olcum.js --yaz` |
| Yeni sürüş modeli yalnız `?surus=yeni` ile ve yalnız oyuncunun dört tekerlekli aracında; çevrimiçi yarış eski modelde; savrulmaz, el freniyle döner, araç kimlikleri farklı, kare hızından bağımsız | Otomatik | `node tools/test/surus.js` (sınırlar) |
| Sürüş ayar paneli yalnız `?surus=panel` ile; çevrimiçi yarışta resmî ayarlar ve kilit; panelde yazılan tuş oyuna gitmez | Otomatik | `tests/surus-panel.spec.js` |
| Polis, aranma yıldızları, barikat, asker, helikopter | Elle | bir suç işle, yıldızları 5'e çıkar; polis, barikat ve askerî helikopter gelmeli |
| Çeteler ve semt riskleri, reis, semt hâkimiyeti | Elle | riskli bir semtte çeteyi yen, reisi çıkar |
| 2D dövüş ekranı | Elle | F ile dururken kavga |
| Hikâye (6 bölüm) ve konuşulan NPC görevleri | Elle | pembe ★ kişiyle konuş, birinci bölümü başlat |
| Taksi, kurye, polis, otobüs işleri | Elle | T ile her işi bir kez başlat |

## Ekonomi ve çevrimiçi

| Özellik | Doğrulama | Nasıl |
|---|---|---|
| Çevrimdışı sokak ekonomisi: balık satışı cep parasını artırır | Otomatik, **GEÇİCİ** | koruma: "GEÇİCİ uyumluluk: balık satışı …". Bugünkü istemci ekonomisinin bozulmadığını gösterir; istemci ekonomisinin kalıcı olacağı anlamına gelmez. Faz 2'de sunucu otoriteli ekonomi testiyle değiştirilecek. |
| Semt pazarları, Kapalıçarşı esnafı, envanter (I) | Elle | pazar gününde tezgâha T; çarşıda al-sat; çantada sürükle-bırak |
| Kahvehane: tavla, batak, okey | Otomatik | kahve: dört test + `node tools/test/kahve.js` (kural testi) |
| Sokak yarışı | Otomatik | yaris: dört test (`?yaris=deneme`) |
| Geliştiriciye notlar | Otomatik | notlar: beş test (`?notlar=deneme`) |
| Google ile giriş, bulut kaydı | Elle | başlıkta Google ile giriş; bir şey kazan, 15 sn bekle, başka sekmede aç, ilerleme gelmeli |
| Sohbet (O) | Elle | iki hesap ya da iki tarayıcı: mesaj karşıda görünmeli |
| Oyuncu görünürlüğü ve YANINA GİT | Elle | iki oturum: birbirini haritada ve şehirde görmeli |
| Oyuncu pazarı, kasa | Elle | sunucu eşyasını ilana koy, öteki hesapla al |
| Dünya bossu | Elle | xx:00–xx:10 arası Karaköy'de vur; can havuzu iki oturumda ortak düşmeli |

## Faz 0'da elle doğrulama bekleyenler

- **Supabase istemci sürümü (commit `Faz 0.7`)**: Google ile giriş, bulut kaydı, sohbet, oyuncu görünürlüğü. Bu dört deneme yapılmadan kalem tamamlanmış sayılmaz.
