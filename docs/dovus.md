# Dövüş ekranı: salon oyunu sprite'ları ve gerçekçi sahneler

Sokak kavgası ve Kasımpaşa dövüş kulübü artık çubuk adamla oynanmıyor. Dövüşçüler oyunun dokuz 3D karakter tipinin (`docs/karakterler.md`) 90'lar salon dövüş oyunu tarzında elle boyanmış 2D hâlleri. Arka planlar İstanbul'dan gerçekçi, geniş sahneler.

![Oyunda dört sahne](dovus-oyun.jpg)

![On bir dövüşçü, on iki kare](dovus-sprite.jpg)

Görsel dil türün genel kalıplarından gelir: kalın kontur, 3-4 tonlu gölge, sıcak kenar ışığı, iri sağlık çubukları, köşede yüz portresi. Hiçbir oyunun karakteri, sahnesi ya da arayüzü kopyalanmadı. Komutlarda oyun adı geçmez.

## Dövüşçüler

| Tip (`kt`) | Kim | Nerede |
|---|---|---|
| `oyuncu` | beyaz tişört, kot | her zaman sen |
| `amca`, `teyze`, `carsafli`, `genckadin`, `takim`, `genc` | sivil yayalar | sokakta kavga ettiğin yaya (tipi `p.kt`'den) |
| `polis` | lacivert üniforma | `p.cop` |
| `cete` | eşofman üstü, bıyık | `p.gang`, `p.kaba`; arenada Balatlı Yorgo |
| `riza` | atlet, kel, sargılı yumruklar | arenada Tahtakaleli Bıçkın Rıza |
| `reis` | gümüş saç, deri ceket | arenada Kasımpaşa'nın Reisi |

Arenada diğer rakipler: Tophaneli Cemal `genc`, Kumkapılı Hayk `amca`, Fenerli Kostas `takim` (`DOVUS.ARENA`, `OPP` sırasıyla).

Sivil rakibin adı tipine göre seçilir. Örnekler: teyzeye "Pazarcı Teyze", genç kadına "Boksör Kız", takım elbiseliye "Kravatlı Bey" (`ADLAR` tablosu). Polis, çete ve kabadayı adları eskisi gibi.

### Kareler

Her tipin tek bir atlası var: `assets/dovus/<kt>.webp`, 12 kare, hepsi sağa bakar. Sola bakan dövüşçü aynalanır.

| # | Kare | Ne zaman |
|---|---|---|
| 0 | duruş | bekleme. Hafif nefes alır. Saldırının hazırlık ve toparlanma anlarında da bu kare çizilir |
| 1, 2 | yürüme | `walk`, sıra 1-0-2-0 |
| 3 | düz yumruk | `jab` |
| 4 | kroşe | `cross` |
| 5 | aparkat | `upper` |
| 6 | tekme | `kick` |
| 7 | blok | `block` |
| 8 | darbe yeme | `hit`. Düşüşün ilk yarısında da çizilir, bu sırada geriye devrilir |
| 9 | yerde | `down`/`ko` (düşüşün ikinci yarısı), `up` (ilk yarı) |
| 10 | zafer | `win` |
| 11 | geri kaçış | `dodge` |

- **Boy:** duruş karesi dünyada 1,85 m. `riza` 1,07, `reis` 1,1 kat iri.
- **Darbe parlaması:** kare ayrı bir tuvalde beyaza boyanıp çizilir.
- **HUD:** çubukların dış yanında duruş karesinin üst kısmından yüz portresi var. Rakibinki aynalanır. Can %25'in altına inince çerçeve kırmızıya döner.

`assets/dovus/kareler.json`: `{<kt>: {boy, kare: [[x, y, genişlik, yükseklik, çapaX, çapaY] × 12]}}`. Çapa ayakların tabandaki ortasıdır. `boy`, duruş karesinin piksel boyudur (360).

## Sahneler

| Dosya | Ne | Ne zaman |
|---|---|---|
| `sahne_sokak_gun.jpg` | ikindi güneşinde ahşap evli arka sokak, bakkal, çay ocağı, uzakta cami | gündüz sokak kavgası (tek tohum) |
| `sahne_iskele.jpg` | gün batımında Haliç rıhtımı, vapur, karşıda kule | gündüz sokak kavgası (çift tohum) |
| `sahne_sokak_gece.jpg` | yağmur sonrası ıslak taşlar, kebapçı, ışıklı cami | gece (`F.night > 0.45`) |
| `sahne_arena.jpg` | tuğla tonozlu bodrum, ampuller, ip ve tel çit ardında kalabalık | dövüş kulübü |

- 2240×960 JPEG, kalite 80.
- **Yerleşim:** ayaklar resmin %86 yüksekliğine oturur (zemin bandı alttaki %22'lik kısım). Resim ekranı kaplayacak kadar büyütülür.
- **Kamera:** sahne kameranın yarı hızıyla kayar (paralaks) ve kenarlarda durur. Sarsıntı da yarı hızla geçer.
- **Dikey ekran:** resmin altında kalan şerit zemin bandının aynalanmış kopyalarıyla dolar ve aşağı doğru kararır.
- **Üst katmanlar:** alt kenar kararır, ekran kenarlarına gölge düşer. Arenada isabetten sonra kalabalığın coşkusu sıcak bir ışık parlamasıyla gösterilir.

## Yükleme

`dovus.js`, `karakterler.js`'den sonra yüklenir. `drawFighter` ve `drawFightBG` önce `DOVUS.ciz` ve `DOVUS.arka`'yı dener. Görsel hazır değilse eski prosedürel çizim sürer, yani oyun hiçbir zaman boş ekran göstermez.

Görsellerin istenme sırası:

1. Oyun açıldıktan 4 sn sonra `oyuncu` atlası.
2. Kavga başlarken (`startFight`): rakibin atlası ve sahne. Giriş animasyonu sürerken yüklenir.
3. Arena menüsü açılınca: altı arena atlası ve arena sahnesi. Menü kartları yükleme bitince yeniden çizilir.
4. Bunlardan biri istenmemişse ilk çizimde istenir.

Bir dövüş en çok iki atlas (~300 KB) ve bir sahne (~400-600 KB) indirir.

## Yeniden üretmek

1. **Sayfa (Higgsfield):**
   - Ayarlar: `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 4:3`, `background: transparent`. Sayfa başına 7 kredi.
   - **Referanslar:** önce tipin T-poz önden karesinin iş kimliği (kimlik, `docs/karakterler.md`), sonra `oyuncu` sayfasının iş kimliği (`7fc3083b`; yalnız stil, ölçek ve düzen).
   - Komutun iskeleti (oyuncu sayfası). Diğerleri yalnız kişiyi ve kıyafeti değiştirip "First reference: identity… Second reference: copy ONLY its art style, scale and sheet layout" der:
     > Original 2D fighting game character sprite sheet… Art style: 1990s arcade fighting game sprite art, hand-painted, crisp bold dark outlines, cel shading with 3-4 tones… Layout: 4 columns by 3 rows, 12 poses, fully transparent background… always facing RIGHT in side profile view, same scale in every cell, feet on the same baseline, every figure clearly separated… Poses row by row: 1 fighting stance … 12 dodge leaning far back to the left.
2. **Kes:**
   ```powershell
   ./tools/dovus/sprite_kes.ps1 kes <sayfa.png> <atlas.png> <kareler.json> 360
   ```
   12 parça bulamazsa `HATA PARCA n` yazar. Önizlemede karelerin sırasını ve çapaları kontrol et (ayaklar arası, sağa bakış).
3. **WebP:** System.Drawing WebP yazamaz. Atlası tarayıcıda bir tuvale çizip `toDataURL('image/webp', 0.88)` ile kaydet. Saydamlık korunur, 1,5 MB'lık PNG ~310 KB'a iner.
4. **Tabloya ekle:** `assets/dovus/kareler.json`'a `{boy, kare}` olarak ekle. Yeni tipse `dovus.js` içinde `tip()` / `ARENA` / `ADLAR`'a bağla.
5. **Sahne:**
   - Ayarlar: `aspect_ratio: 21:9`, düz zemin alttaki %22. Komutta şunlar geçer: "camera at human eye level, perfectly parallel to the street… foreground center is empty so two fighters can stand there… no readable text".
   - 2240 px'e indir, JPEG kalite 80.

## Kredi

Higgsfield: 15 × 7 = **105** (11 sprite sayfası, 4 sahne). İlk deneme olan `oyuncu` sayfası doğrudan kullanıldı. 503 hatasıyla gönderilemeyen bir istek iş oluşturmadı.

## İş kimlikleri

| Görsel | Higgsfield iş |
|---|---|
| oyuncu | 7fc3083b-385b-4ac4-a1dd-ca3164adbb8d |
| amca | 81e17884-178f-4591-b7f1-6e7d7490f986 |
| teyze | a49f3a95-a28a-4dd0-8031-63aaf988dada |
| carsafli | 818708d1-e8a1-4518-b683-85c823c043b4 |
| genckadin | c6dbf342-b13b-4c85-abbf-3444e8bd74dc |
| takim | 8bf17723-cc57-4078-b510-b91da094d694 |
| genc | e8b4c9fd-a2e2-4d84-bbb7-a7efa3aef3d1 |
| polis | 8ce69125-aa30-47a6-a91c-0183f1663ab6 |
| cete | 6e42cf5d-18e6-4313-8b78-7afd535085eb |
| riza | 4ce8216d-ab72-40aa-b2ea-23ede87ed475 |
| reis | 25fd8a72-8849-43e3-a1c9-f8f9c725d155 |
| sahne_sokak_gun | 434ae658-9d44-4694-96e9-3ef689cc1074 |
| sahne_sokak_gece | 9e641944-39f0-48b1-95b7-33463846a5e7 |
| sahne_iskele | 201a82a7-74bf-429d-88e2-93ad33a2702b |
| sahne_arena | c26ffff5-1ed9-4efb-9009-1cd9ee7a7946 |

## Bilinen sınırlar

- **Renk:** oyuncunun tişört rengi ve çetenin ceket rengi sprite'a geçmez. Sprite'lar referans renkleriyle çizilir; 3D dünyadaki boyama burada yok.
- **Kare sayısı:** saldırılar tek karedir, ara kare yok. Hareket salon oyunlarındaki gibi "poz değiştirerek" okunur.
- **Sahne:** kalabalık sabit; eski prosedürel sahnedeki zıplayan seyirciler yok.
- **Dokunmatik:** dikey telefon ekranında sahnenin alt üçte biri dokunmatik düğmelerin altında kalır (zemin uzaması orayı doldurur).
