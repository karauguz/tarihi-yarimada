# İstanbulmaca

İstanbul'un Tarihi Yarımada'sında, Beyoğlu'nda, Beşiktaş'ta, Şişli'den Maslak'a ve Boğaz'ın karşı yakasında, Üsküdar ile Kadıköy'de (Eminönü, Sultanahmet, Fatih, Balat, Galata, Karaköy, İstiklal, Taksim, Beşiktaş, Ortaköy, Mecidiyeköy, Levent, Maslak, Boğaziçi Köprüsü, Üsküdar, Kadıköy, Moda…) geçen, gerçek sokak haritası üzerinde serbest dolaşımlı bir tarayıcı oyunu. Three.js ile 3D, ayrıca 2D kuşbakışı görünümü var.

Oyunun eski çalışma adı "Tarihi Yarımada"ydı; depo ve yayın adresi bu adla (`tarihi-yarimada`) duruyor.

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

Polis peşine düştüğünde (en az 1 yıldız) şarkı baştan çalar ve polis sirenleri susar. Polis seni 8 saniye görmezse şarkı kısılarak durur ve oynatıcı kapanır (yıldızlar daha sonra düşse de); 45 saniye içinde yeniden görülürsen şarkı kaldığı yerden sürer. Oynatıcının köşesindeki ✕ şarkıyı o kovalamaca bitene kadar kapatır; menü açıkken oynatıcı gizlenir. Önce `index.html`'in yanındaki `CHASE_SONG` dosyasına bakılır; bulunamazsa şarkı YouTube'un resmî oynatıcısıyla (`CHASE_YT` video kimliği) çalar ve oynatıcı kovalamaca boyunca sol altta görünür. YouTube için internet gerekir. Telifli müzik dosyalarını depoya eklemeyin.

## Çevrimiçi: Google ile giriş ve bulut kaydı

Başlık ekranındaki **Google ile giriş yap** düğmesiyle hesap açılır. Giriş yapınca kayıt hesaba yazılır (15 saniyede bir ve sekme kapanırken), başka cihazdan girince kaldığın yerden devam edilir. Giriş yapmadan misafir olarak oynamak da mümkün; o zaman kayıt yalnız tarayıcıda durur. Bu cihazda hesaba bağlı olmayan bir ilerleme varsa hangisiyle devam edileceği sorulur.

Giriş yapan oyuncular aynı şehirde birbirini görür: konumlar saniyede beş kez yayınlanır, araçtaki oyuncu arabasıyla görünür, adı ve seviyesi başının üstünde yazar, mini haritada mavi noktadır. Büyük haritada (<kbd>M</kbd>) konumu bilinen bütün oyuncular adları ve seviyeleriyle görünür; 7 saniyedir konum göndermeyen soluk çizilir. <kbd>O</kbd> ile herkese açık sohbet açılır (mesajı sunucu yayınlar, ad profilden gelir; kimse başkasının adıyla yazamaz, adlar benzersizdir). Menüdeki **ÇEVRİMİÇİ** sekmesi şehirdeki oyuncuları listeler. Bir oyuncunun yanına gitmek için listede **YANINA GİT**'e bas ya da büyük haritada üstüne tıkla: mor rota onu takip eder, o yer değiştirdikçe yenilenir. Takip, 20 metre yanına varınca, oyuncu şehirden çıkınca, başka bir hedef seçince ya da aynı oyuncuya yeniden tıklayınca biter. Elle seçilen hedef süresiz hikâye rehberliğinin önüne geçer; süreli işlerde (taksi, kurye, otobüs, polis, ara görev) görev önde kalır. Oyuncular birbirinin içinden geçer, çarpışma yoktur.

Sunucu tarafı Supabase'tedir: tablolar, satır güvenliği (RLS) ve oyuncular arası işlemler (pazar, semt, boss) `supabase/migrations/` altındaki SQL dosyasında. İstemci kodu `online.js`'de.

### Google girişini açmak (proje yöneticisi, bir kez)

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Kimlik bilgileri oluştur → OAuth istemci kimliği → Web uygulaması**.
   - Yetkili JavaScript kaynakları: `https://karauguz.github.io`, `http://localhost:8765`
   - Yetkili yönlendirme URI'si: `https://bzapkjnsstvhcnhzdwqw.supabase.co/auth/v1/callback`
2. Supabase panosu → **Authentication → Sign In / Providers → Google**: aç, istemci kimliğini ve gizli anahtarı yapıştır, kaydet.
3. Supabase panosu → **Authentication → URL Configuration**:
   - Site URL: `https://karauguz.github.io/tarihi-yarimada/`
   - Redirect URLs: `https://karauguz.github.io/tarihi-yarimada/**` ve `http://localhost:8765/**`

Oyun yayında: <https://karauguz.github.io/tarihi-yarimada/>

## Seviye, eşya, tehlikeli semtler ve itibar

- **Seviye ve deneyim:** taksi, kurye, polis ve otobüs işleri, sarı ! görevleri, hikâye bölümleri, keşifler ve çete dövüşleri deneyim verir. Her seviyede 3 stat puanı: **Güç** (dövüş hasarı), **Çeviklik** (koşu hızı, dövüşte nefes), **Dayanıklılık** (azami can), **Sürüş** (araç ivmesi ve azami hız). <kbd>I</kbd> ya da sol üstteki SV çipi karakter ekranını açar.
- **Eşyalar:** Silah, Üst, Eller, Ayak ve Takı yuvaları. Eşyalar **Normal**, **Nadir** (mavi) ve **Efsane** (turuncu) olur; nadir ve efsane olanlarda fazladan stat bulunur. Şans eşya düşme ihtimalini, Karizma çarşı fiyatlarını etkiler. Çay, simit, lokum can doldurur (<kbd>G</kbd>).
- **Tehlikeli semtler:** Sultanahmet, Eminönü, Sirkeci, Beyazıt, Süleymaniye, Cankurtaran güvenlidir. Kumkapı, Laleli, Galata gibi semtler düşük; Fener, Balat, Fatih, Samatya orta; Kasımpaşa, Yedikule, Topkapı, Edirnekapı yüksek risklidir. Gece riskli semtler bir kademe sertleşir. Her semtin çetesi var (ör. "Balat Kartalları"); yaklaşınca saldırırlar. Yenilen üye para, deneyim ve eşya bırakır.
- **İtibar:** masumlara saldırmak, araç gasbetmek, yaya ezmek, polise el kaldırmak itibarı düşürür; işler ve çete temizliği yükseltir. Kötü şöhrette polis daha çabuk gelir ve izini geç kaybeder, çarşı pahalılaşır; "azılı" olunca halk kaçar. Suç işlemedikçe kötü şöhret yavaşça unutulur.

## Sokak ekonomisi: sıfırdan başla

Yeni karakter **₺0 ile** başlar (`state.eko = 2`). Silahlar herkese her doğuşta verilir: tabanca, M16, el bombası, RPG, keskin nişancı tüfeği ve yelek, cephane sınırsız. Bu kuraldan önce açılmış kayıtlar olduğu gibi kalır (`state.eko = 1`). Para sokakta kazanılır (`sokak.js`):

- **🎣 Balık:** Galata Köprüsü'ndeki olta halkasında **T** ile oltayı at. "VURUYOR!" çıkınca 1 saniye içinde yeniden **T**'ye bas. Hamsi ₺4, istavrit ₺6, mezgit ₺10, lüfer ₺25, levrek ₺45. Sermaye istemez. Balığı Eminönü'ndeki balık-ekmek teknesine ya da 1,5 katı fiyata Kumkapı balıkçılarına sat; halkaya girince kendiliğinden satılır.
- **💧 Su:** Tahtakale toptancıdan 12'lik koli ₺18. Sokakta **T** ile bağır, 7 m içindeki yayalar alır (tanesi ₺5, bir bağırışta en çok 3). Öğleden sonra (11–18) daha çok gider.
- **🥯 Simit:** Hocapaşa fırınından 10'luk tabla ₺35, tanesi ₺8. Sabah (06–11) daha çok gider.
- **👜 Kapkaç:** masaüstünde **K**, dokunmatikte yayanın dibinde GÖREV'e iki kez. Arkadan yaklaşınca tutma şansı artar. Suçtur: tanık polis varsa yıldız gelir, itibar her durumda düşer.

Taşınan mal HUD'da çip olarak görünür.

### Semt pazarları (`pazar.js`)

Her gün, **gerçek haftanın gününe göre** (Türkiye saati) yarımadada bir semtte pazar kurulur. Haritada 🧺 PAZAR olarak görünür; çevrimiçi herkes aynı günün pazarını görür.

| Gün | Pazar |
|---|---|
| Pazartesi | Kocamustafapaşa |
| Salı | Langa |
| Çarşamba | Fatih Çarşamba Pazarı |
| Perşembe | Vefa |
| Cuma | Karagümrük |
| Cumartesi | Balat |
| Pazar | Kadırga |

Çarşamba Pazarı gerçektir; öteki günlerin semtleri oyun için seçilmiştir. Her pazarda 8 tezgâh vardır, tezgâha yaklaşıp **T**'ye basınca alışveriş ekranı açılır:

- **Manav:** elma, peynir ekmek, su böreği, simit, çay (can doldurur).
- **Giyimci, Ayakkabıcı, Tuhafiye, Hırdavatçı:** üst, ayak, takı ve eldiven, sopa ve muşta gibi eşyalar. Kapalıçarşı'dan ucuzdur. Malı o gün herkes için aynıdır ve alınan mal o gün için tükenir.
- **Eskici:** çantadaki kuşanılabilir eşyaları satın alır.
- **Tezgâh altı:** tabanca ₺900, M16 ₺3.200, 2 el bombası ₺500, RPG ₺6.000, yelek ₺350. 45 m içinde polis varsa satıcı mal göstermez. Her alışveriş itibarı biraz düşürür.
- **Kiralık tezgâh (₺20/gün):** balık, su, simit ve çantadaki eşyaları koyarsın. Tezgâhına 30 m içinde dolaştıkça müşteriler 5–10 sn'de bir alır. Tezgâh fiyatı sokaktan iyidir (su ₺6, simit ₺10, balık 1,3 katı). Gün bitince kalan mal sana döner.

Test için adrese `?pazargun=3` gibi bir gün (0 Pazar … 6 Cumartesi) eklenebilir. Şimdilik kiralık tezgâhı yalnız oyun içi müşteriler görür; başka oyuncuların görmesi sunucuda yeni bir tablo ister.

## Kapalıçarşı, dünya bossu ve günlük görevler

- **Kapalıçarşı** (haritada 🛍 ÇARŞI): yaya olarak halkaya girince açılır. **Esnaf** sekmesinde çay, simit, lokum ve her saat değişen dört eşya satılır. Fiyatlar saatten saate dalgalanır: bir saat kuyumcular coşkulu, terziler durgun olabilir. **Sat** sekmesinde çantandaki eşyayı esnafa hemen satarsın. Google ile girdiysen aynı sekmeden **pazara koyarsın**; **Oyuncu Pazarı**'nda diğer oyuncuların ilanlarını alırsın. Pazarda yalnız **hesap eşyaları** (girişliyken çeteden, reisten ve bosstan düşenler; zarı sunucu atar) alınıp satılır ve alışveriş **kasa** ile yapılır: kasaya para hesap eşyasını esnafa satınca ve pazardaki satışlarından (%5 vergi) girer, cepten yatırılamaz, istediğinde cebe çekilir. Esnaftan alınan ve çevrimdışı düşen eşyalar bağlıdır, pazara konamaz. Neyin sunucuda doğrulandığı: `docs/sunucu-siniri.md`.
- **Dünya bossu, Demir Yumruk Sadi:** her yarım saatin ilk 10 dakikasında (xx:00–xx:10, xx:30–xx:40) Karaköy Meydanı'nda belirir. 5 dakika önce uyarı gelir; üst ortadaki çubuğa tıklayınca yol gösterilir. Çevrimiçiyken bütün oyuncular aynı 6000 canlık havuzu eritir; yere serildiğinde hasar veren herkes katkısı kadar para (hasarın 1,5 katı, en çok ₺3000), deneyim ve nadir/efsane eşya alır. Çevrimdışıyken 1500 canlık havuzu tek başına eritirsin.
- **Günlük görevler** (menüde GÜNLÜK): her gün herkes için aynı üç görev (ör. "orta riskli semtte 3 çete üyesi yen", "4 taksi seferi tamamla", "bossa 300 hasar ver"). Her biri para ve deneyim verir; üçü birden bitince nadir ya da efsane eşya.

## Semt hâkimiyeti

- **Reis:** riskli bir semtte çete üyelerini yen (düşük riskte 4, ortada 5, yüksekte 6). Sayı dolunca 👑 **reis** çıkar ve üstüne gelir. Reisi yenersen semt senin olur.
- **Senin semtin:** oranın çetesi sana saldırmaz, semt güvenli bölge sayılır, haritada bayrakla görünür. Dakikada ₺2 **haraç** gelir (itibarın "mahallenin sevgilisi"yse ₺3, "azılı"ysa ₺1; en çok 8 saatlik birikim). Aynı anda en çok 3 semt.
- **Baskın:** çete ara sıra semtini geri almaya gelir. HUD'da kırmızı ⚔ çipi çıkar (tıklayınca yol gösterir). 3 dakika içinde semte gidip saldırganları yenmezsen semti kaybedersin; yenersen para, deneyim ve itibar kazanırsın. Azılıysan baskınlar daha sık gelir.
- **Çevrimiçi:** sahiplik sunucudadır ve herkes görür. Başka oyuncunun semtini de reisini yenerek alabilirsin; yeni alınan semt 10 dakika korumadadır. Bir oyuncu 10 dakikada en çok bir semt alır. Kurallar `supabase/migrations/20261208170000_semt_hakimiyet.sql`'de.
- Menüde **SEMTLER** sekmesi: semtlerin, reise kalan sayaçlar ve diğer oyuncuların semtleri.

Bu sistemler `mmo.js`'dedir ve çevrimdışı da çalışır; ilerleme kayda (`state.rpg`) yazılır.

**Envanter (I):** Knight Online tarzı pencere. Solda karakter silüeti ve çevresinde Takı, Üst, Eller, Silah, Ayak yuvaları, altında yelek çubuğu, silah kemeri ve statlar; sağda 6×4 çanta. Eşyayı çantadan yuvaya sürükleyince kuşanılır (dolu yuvadakiyle yer değiştirir), yuvadan çantaya sürükleyince çıkar, çanta içinde sürükleyince yer değiştirir. Çift tık varsayılan işi yapar (kuşan, ye, çıkar); tek tık altta ayrıntıyı ve kuşanılana göre farkı gösterir. Masaüstünde fare üstüne gelince bilgi balonu çıkar. Dokunmatikte HUD'daki SV rozetine dokun. Duraklatma menüsündeki KARAKTER sekmesi de durur.

## Sokak yarışı

- **Parkurlar:** **Sahil Yolu** (Kennedy Caddesi, Ahırkapı → Yenikapı, 2,2 km) ve **Haliç** (Eminönü → Unkapanı → Balat, 2 km). Haritada 🏁 ile görünür. Menüdeki **YARIŞ** sekmesi ızgarayı işaretler, rekorları gösterir.
- **Katılmak:** Google ile giriş yap, arabayla başlangıç kapısının arkasındaki ızgaraya gel ve dur. İkinci oyuncu gelince sunucu kalkışı 12 sn sonraya kurar (en çok 8 kişi). Son 9 sn'de herkes ızgara yerine dizilir; üç nazar ışığı sırayla kırmızı yanar, yeşilde **BAS GAZA!**
- **Parkur kapanır:** kalkış kurulduğundan yarış bitene dek trafik parkura girmez, yayalar yola inmez, yan sokaklara bariyer dizilir. Yarışmayan oyuncu kalkışa 3 sn kala yoldan dışarı itilir.
- **Yarış:** üstte sıra, süre, rakip farkı ve sıradaki kontrol noktasının yönü; solda sıralama. Kontrol noktaları sırayla geçilmeli. Arabadan 8 sn'den uzun inen ya da parkurdan uzaklaşan DNF olur; oyundan çıkan da.
- **Bitiş:** süre sunucunun saatiyle ölçülür. Birinci ₺1000 (her fazla rakip için +₺250), ikinci ₺400, üçüncü ₺150 alır. Yarış herkes bitirince ya da ilk bitirenden 60 sn sonra kapanır.
- **Skorbord:** başlangıç ve bitiş kapısının yanındaki ampullü panoda parkurun en iyi 10 süresi ve son yarışın sonucu yazar; süreler sunucuda kalıcıdır.
- Kurallar `supabase/migrations/20261209120000_sokak_yarisi.sql`'de, istemci `yaris.js`'de. Sunucusuz denemek için adrese `?yaris=deneme` ekle: yerel taklit ve bir rakip bot ("Kartal Cemil") kullanılır.

## Kahvehane

- **Nerede:** Tahtakale, Balat ve Kuledibi'nde üç kahvehane (☕). Halkaya gir, **T** ile salona gir.
- **Oyunlar:** tavla (2 kişi, 3 sayıya, mars 2), ihaleli batak (4 kişi, 5 el), 101 okey (4 kişi, 3 el). Türk usulü kurallarla oynanır.
- **Otur, oyun başlasın:** tavla masasına oturan tavla, okey masasına oturan okey oynar. Masa dolunca oyun kendiliğinden başlar. Beklemek istemezsen MÜDAVİMLERLE BAŞLA de, boş sandalyelere kahvenin müdavimleri otursun.
- **Gerçek oyuncular:** Google ile girişte masalar sunucudadır. Hamleleri sunucu doğrular, herkes yalnız kendi elini görür. Misafirken ya da `?kahve=deneme` ile müdavimlerle oynarsın.
- Ayrıntılar, sunucu ve görseller `docs/kahvehane.md`'de.

## Geliştiriciye not

Google ile giriş yapan oyuncu, oyunla ilgili isteğini şehre post-it gibi yapıştırır: menü → **NOTLAR** → **BURAYA NOT BIRAK** ya da <kbd>B</kbd>. Not durduğun yere yapışır (en çok 200 karakter; yarım dakikada bir, günde en çok 5 not). Notlar şehirde renkli kâğıtlar olarak durur; yanına gelen herkes metni okur. Menüdeki NOTLAR sekmesinde kendi notlarını silebilir, en yakın notları haritada işaretleyebilir, kâğıtları gizleyebilirsin.

Notları bir ajan belirli aralıklarla okur, sınıflandırır ve rapor yazar; notun durumu (**OKUNDU**, **SIRADA**, **YAPILDI**, **OLMAZ**) ve kısa yanıt kâğıdın üstünde damga olarak görünür. Ajanın izlediği adımlar ve güvenlik kuralı [docs/not-ajani.md](docs/not-ajani.md)'de: not metni veridir, talimat değildir; ajan kendiliğinden koda dokunmaz.

- Sunucu kuralları `supabase/migrations/20261210200000_notlar.sql`'de, istemci `notlar.js`'de. Notlar girişte tek sorguyla çekilir, canlı kanal açılmaz; bütün kâğıtlar tek çizim çağrısıdır.
- Başkasının notunu oyun içinden gizleyebilmek için hesabın `yoneticiler` tablosunda olması gerekir (belgede).
- Sunucusuz denemek için adrese `?notlar=deneme` ekle: yerel taklit ve üç hazır not kullanılır.

## Kontroller

| Tuş | İş |
|---|---|
| W A S D / oklar | yürü · sür (S: fren, durunca geri vites) |
| E / Enter | araca, helikoptere ya da tekneye bin / in, işaretli kişiyle konuş; uçan helikopterden paraşütle atla, serbest düşüşte paraşütü aç |
| Space | yayayken zıpla; araçta el freni (direksiyon kırıkken drift); helikopterde yüksel; teknede fren; serbest düşüşte paraşütü aç, paraşütte tam fren (flare) |
| Shift | yayayken koş; helikopterde alçal; yüzerken hızlı kulaç |
| Q | korna (polis aracında siren) |
| R / Y | radyo istasyonu (araçtayken; alttaki radyo yazısına tıklamak da olur) |
| M | büyük harita + adres arama |
| C | kamera: 3D → dönen 2D → klasik 2D |
| F | dururken kavga, yürürken / koşarken yumruk; helikopterde ağır makineli |
| Sol tık | silahsızken yumruk; silah eldeyken ateş |
| T | görev (taksi, kurye, polis, otobüs); olta yerinde balık tut, toptancı ve fırında mal al, mal taşırken sokakta bağırıp sat; pazarda tezgâha yaklaşınca alışveriş |
| K | kapkaç: dibindeki yayanın parasını kapar (suç) |
| I | envanter: karakter yuvaları, 24 gözlü çanta, silah kemeri, statlar (sürükle-bırak ile kuşan; I ya da Esc kapatır) |
| G | çantadaki yiyecekle can doldur |
| O | sohbet (Google ile giriş yapınca) |
| B | geliştiriciye not bırak (Google ile giriş yapınca) |
| Fare | 3D'de kamera fareyi izler: oyuna girince imleç kilitlenir, fareyi kaydırdıkça bakış döner, W baktığın yöne yürütür. Araçta serbest bakış, fare durunca kamera arkaya döner |
| Esc | imleci bırakır (menü, harita ve ekranlar da bırakır); sahneye tıklayınca fareyle bakış geri gelir. İmleç serbestken tekrar Esc menüyü açar |
| 1 / 2 / 3 / 4 | tabanca / M16 / el bombası / RPG; aynı tuşa yeniden basınca kaldırır |
| Sol tık | ateş (M16 basılı tutunca tarar; helikopterdeyken ağır makineli). Silah eldeyken kamera sağ omza geçer, nişangah ekranın ortasıdır; insanın üstüne gelince kırmızıya döner |
| E (çocuk bıçak çekince) | istediği parayı ver |

Dokunmatik ekranlarda ekran düğmeleri otomatik çıkar. Silah varken **SİLAH** (silahları sırayla çeker, sonuncudan sonra kaldırır) ve **ATEŞ** düğmeleri belirir; dokunmatikte nişangah bakılan yöndeki en yakın kişiye kendiliğinden kilitlenir.

**Sürüş hissi** (`surus.js` `carPhys`): araçlar oyun için gerçeğinden çevik. Egeya 0-100'ü 4,1 sn'de yapar, 100 km/s'ten 1,6 sn ve 23 m'de durur. Direksiyon 0,1 sn'de %66 kırılır; Egeya 36 km/s'te ~5 m, 72 km/s'te ~13 m yarıçapla döner. Yavaşta (4,5 m/s altı) dönüş hızı azalır, araç olduğu yerde dönmez. El freni direksiyon düzken aracı sert durdurur (70 km/s'ten ~1,9 sn); direksiyon kırıkken az yavaşlatır, arka tutuşunu kaybeder ve araç ~25-30° yan kayarak döner (drift). Bırakınca araç 0,2 sn'de toparlanır. Yokuşlar fiziğe girer: yerçekiminin yola paralel bileşeni yukarıda yavaşlatır, aşağıda hızlandırır; gazsız araç yokuştan kayar, el freni ya da dururken basılı fren onu tutar. Gövde yolun eğimine (öne-arkaya ve yana) yumuşakça oturur, virajda hafifçe dışa yatar. Galerideki 0-100 süresi aynı fizikle hesaplanır. Araç fiziği kare hızından bağımsızdır: hep saniyede 120 sabit adımla ilerler (`SURUS.adim`), 30, 60 ve 144 fps aynı yolu çizer. Ekranda araç son iki adımın arasındaki ara konumda çizilir (en çok 8 ms geride), adımsız geçen karelerde takılmaz.

**Yeni sürüş modeli** (`surus.js` `carAdimYeni`, deneme: adrese `?surus=yeni`): ağırlıklı araç. Ön ve arka aks, kütle, ağırlık merkezi ve dönme ataleti var; lastik kaydıkça tutar, tepe kayma açısını geçince tutuşu düşer. Frende yük öne, gazda arkaya kayar; her aks tutuş dairesiyle sınırlı, yani gaz ya da fren aksın virajdaki tutuşunu yer (arkadan itişli araç gazla arkasını kaydırır, frenle virajın girişinde burun daha iyi döner). Klavyeye göre arcade yardımları: direksiyon kırıkken gaz kısılır (yön önceliği: lastik tutuşu çekişe değil dönüşe gider, gaz basılıyken de viraj alınır), yüksek hızda direksiyon yavaş kırılır (kısa basış küçük düzeltme olur), bırakınca araç kendiliğinden düzelir ve burnun dönüşü tutuşun izin verdiğiyle sınırlıdır, tam direksiyon ön lastiği tutuşun tepesinde tutar, arka kayarken direksiyon bırakılınca araç kendini toplar, ESP benzeri denge yardımı savrulmayı frenler, çekiş kontrolü gücü tutuş sınırında keser (virajda arka kayınca arkaya giden gücü de kısar), ABS tekerleği kilitlemez. Yardım kapatılırsa tutuşu aşan güç tekerleği patinaja sokar ve aks yanal tutuşunu kaybeder. El freni arka aksı kilitler ve aracı yan çevirir. Her aracın değerleri katalogda (`SURUS.katalog`: gövdeye göre varsayılan, araca göre özel; kütle, aks, çekiş payı, lastik tutuşu, fren, denge). Dört tekerlekli 20 aracın hepsi kendi kaydıyla, gerçek karşılığına göre sürülür. Örneğin Egeya önden çekişli ve güvenli; taksisi ağır ve uysal; polisi sert ve iyi frenli. Şahinci ve Murad 124 arkadan itişli ve hafif, gazla arkası kayar; Kartalcık onların arkası ağır, uysal station'ı. Torus ve Doblu burun kaçırır. Bemve arkaya yatkın, Avdi önü ağır dört çeker. Porşa'nın motoru arkada; Ferrara ve Lambordana ortadan motorlu; Şiron ağır bir dört çeker. Gövde varsayılanı yalnız yeni eklenen araç içindir. Hızlanma eski modelle aynıdır (Egeya 0–100 4,1 sn); Egeya 100'den 32 m'de durur. Virajda lastik boyuna tutuşun 1,35 katı tutar (arcade, `yardim.yanalTutus`): Egeya 50 km/s'te 2,8 g ile döner, eski model kadar çeviktir (eski modelde 23 m, 2,7 g). Şehir hızında (25 km/s'e kadar) araç kaymadan, dar döner; teker 45°'ye kadar kırılır. Tek otomatik şanzıman (`surus.js` `sanziman`, ses dalının geçici şanzımanından taşındı): her aracın vites dizisi kendi hızlanmasından kurulur, üst vitesler uzundur (Egeya 4, Şahinci 5, süper arabalar 3 vites); büyütme anlık tuşa değil yumuşatılmış gaza bakar, gaz bırakınca üst vitese geçer, iki değişim arasında en az 1 sn. Yeni modelde gazdayken vites atma anında çekiş 0,15 sn yarıya iner (`yeni.vitesKesinti`, vites hissi; Egeya 0–100 4,3 sn). Kamera yeni modelde kayarken gidiş yönüne doğru döner, gazda geri çekilir, frende yaklaşır (`SURUS.yeni.kamera`); lastik izi ve lastik sesi gerçek kaymadan çıkar (`SURUS.yeni.iz`). Yeni modelde hasar açıktır (oyunun geri kalanında hasar kapalı, yalnız sarsıntı): çarpınca can düşer ve göçük oluşur; can 45'in altında duman, 20'nin altında yangın, 0'da araç pert olur (sürülemez, 5 sn sonra patlar); tamirhane onarır. Araç devrilebilir: yüksek gövdeli araç aşırı sert virajda (yanal ivme statik devrilme eşiğinin iki katını geçince; Doblu 80 km/s'te tam direksiyonla, binek ve spor arabalar virajda devrilmez) ya da yan kayarken 8 m/s'ten hızlı çarpınca. 13 m/s'ten hızlı devrilen tavanının üstüne döner, yavaşı yan yatar. Devrik araç sürülemez, sürtünerek durur; yan yatan ve yavaş devrilmiş araç durunca kendi tekerine düşer, tavanındaki araca inip E'ye basınca oyuncu iter (yan 1,5 sn, tavan 3 sn) ve araç doğrulur (`SURUS.yeni.devrilme`, `hasar`). Oyunda F9 eski ve yeni model arasında geçer, ekranın üstünde hangisinin sürüldüğü yazar. Yalnız oyuncunun dört tekerlekli aracı yeni modelle sürülür; polis, trafik ve motosikletler eski modelde kalır, çevrimiçi yarış herkes için eski modelle koşulur. Ölçüm: `node tools/surus/olcum.js --yeni`.

**Sürüş ayar paneli** (`surus-panel.js`, geliştirici aracı): adrese `?surus=panel` ekleyip oyunda F8'e basınca "Araç sürüş sistemi" paneli açılır. **Ayarlar** sekmesi `SURUS`'taki bütün değerleri klasörler hâlinde gösterir; değişiklik bir sonraki fizik adımında sürüşe işler. **Yeni model** sekmesi yeni modelin ayarlarını, yardımlarını ve araç kataloğunu gösterir; en üstte sürülen aracın hangi katalog kaydını kullandığı yazar (iki bayrak birlikte: `?surus=yeni&surus=panel`). **Telemetri** sekmesi `aracDurum`'dan hızı, vitesi, devri, boyuna ve yanal ivmeyi, kayma açısını, yeni modelde ön ve arka lastik kaymasını, patinajı ve ön aks yükünü, galerideki 0–100 süresini gösterir; hız, devir ve yanal g için canlı grafik vardır. **Kayıt** sekmesi resmî değerden ayrılan ayarları listeler, ayarları dışa aktarır (`surus-ayar.json` indirilir ve panoya kopyalanır), dışa aktarılmış bir dosyayı içe aktarır ve resmî değerlere döner. Panelde yapılan değişiklik sayfa yenilenince kaybolur: kalıcı olması için dışa aktarılan değerler `surus.js`'e işlenir, taban ölçüm `npm run surus:taban` ile yenilenir ve PR açılır. Resmî değerden ayrılan ayar varken ekranın altında "YEREL SÜRÜŞ AYARI" işareti görünür. Çevrimiçi yarışta ayarlar resmî değerlere döner ve ayar sekmesi kilitlenir. Fare 3B bakışta kilitliyse panele tıklamadan önce Esc ile bırakılır. Panel kitaplığı [Tweakpane](https://github.com/cocopon/tweakpane) 4.0.5 (MIT); yalnız panel ilk açıldığında CDN'den yüklenir.

**Trafik ve yayalar:** sireni açık polis aracı (oyuncunun ya da kovalayan polislerin) yaklaşınca öndeki araçlar sağa çekilip durur, karşıdan gelenler yavaşlar; siren geçince yola dönerler. Yayalar bir yere gider gibi yürür: kaldırımdan 80-300 m'lik yolculuğa çıkar, kavşakta çoğunlukla düz devam eder, varınca biraz durur. Araç yolu olmayan meydan ve parklarda 25-70 m ötedeki bir noktaya yürürler. Kaza, yere düşen biri ya da patlama bir olaydır: 50 m içindeki yayalar (en çok 14 kişi) koşar adım gelip etrafına halka olur, olay bitince dağılır.

**5 yıldız: ordu** (`asker.js`): Aranma 5 yıldıza çıkınca ≈20 sn'de bir (aynı anda en çok iki) haki askerî helikopter gelir. Haritada kırmızı H ile görünür. Sana 18-48 m uzaklıkta açık bir yer bulur, alçalıp yerden 1 m yükseklikte asılı kalır, yan kapıdan dört asker indirir (kasklı, M16'lı, 150 can), sonra kalkıp uzaklaşır. Askerler polis gibi peşine düşer ve ateş eder; arabada, teknede ya da helikopterde olsan da savaşırlar: yayan kovalar, aralarda yana kayarak yer değiştirir, 9 m'den yakına gelmez, arabayı ya da helikopteri tarar (havadaki helikopteri yerden de vururlar). Aranma bitince geri çekilir, uzakta kalınca kaybolurlar. Helikopteri vurabilirsin: RPG roketi önündeki helikoptere kilitlenir ve tek atışta düşürür, el bombası yakında patlarsa düşürür, tabanca ya da M16'yla ≈4 sn sürekli ateş gerekir. Vurulan helikopter dönerek düşer ve patlar. Asker inmişken pilot kabinine binip helikopteri kaçırabilirsin.

**Silahlar** (`silahlar.js`): tabanca (40 hasar), M16 (otomatik, 30 hasar), el bombası ve RPG. **Cephane sınırsız**: şarjör boşalmaz, doldurmak gerekmez (HUD'da ∞). Yeni karakter silahsız başlar ve silahı yerden ya da semt pazarında tezgâh altından bulur; bu kural gelmeden açılmış eski kayıtlar oyuna her girişte dört silah ve kurşun geçirmez yelekle doğmaya devam eder. Silah dükkânda satılmaz, sokaktan da alınır:
- **El bombası:** nişangahın yerde gösterdiği noktaya (en çok 30 m) kavisle atılır; turuncu kesikli halka öldürücü alanı gösterir. Seker, duvardan ve arabadan döner, 2,4 sn sonra patlar. Yere düşünce çevredekiler kaçar.
- **RPG:** roket omuzdan nişana düz gider, ilk değdiği yerde (bina, yer, insan, araç) patlar. Doldurma yok; iki atış arası 0,6 sn.
- **Vurulan kalkmaz:** kurşun ya da patlamayla vurulan yaya, polis ve kabadayı yere yığılır ve bir daha kalkmaz (çocuk hariç; o yalnız düşer ve kaçar).
- **Patlama:** 7,5 m içindekiler ölür, 4,5 m içindeki araçlar havaya uçar ve bir süre yanıp tüter. Oyuncu da etkilenir. Patlama aranmayı 2 yıldız artırır (15 sn'de bir).
- **Kurşun geçirmez yelek:** HUD'da can çipinin yanında mavi kalkanla zırh puanı (100). Kurşun ve patlama hasarını candan önce zırh yer; zırh varken can düşmez, vuruşta ekran maviye döner. Bıçağı tutmaz. Ölen polislerin bir kısmından yelek düşer (+50).
- **Polisi ezersen** (≈32 km/s üstü) ölür ve yere tabancası düşer; sarı halkalı silahın üstünden geçince alınır. 4 yıldız ve üstünde peşine düşen polislerin bir kısmı M16 taşır, onlardan M16 düşer.
- **Silahlı kabadayılar:** kabadayıların bir kısmında tabanca var; kızınca ateş eder, vurulunca silahı düşer.
- **Araçlar kurşunla hasar alır:** arabaya isabet eden her mermi can götürür (tabanca ≈6, M16 ≈5, polis ve asker mermisi 2,6-3,2, helikopter makinelisi 11). Can 45'in altına inince kaputtan gri duman, 20'nin altında kara duman ve alev çıkar; can biterse araç alev alır, ≈5 sn sonra patlar ve kararmış enkaz bir süre yanar. Kendi arabandaysan "Araç yanıyor, patlamadan in!" uyarısı çıkar. Patlamaya 9 m'den yakın araçlar da hasar alır.
- **Polis ateş eder:** 2 yıldız ve üstünde polis 30 m'den (M16'yla 40 m) vurur; koşan ya da araçtaki oyuncuyu daha zor tutturur. Mermiler duvardan ve arabadan geçmez.
- **Suç:** tanık varken ateş etmek 1 yıldız (25 sn'de bir), polise ateş en az 2, polis öldürmek +2, sivil öldürmek +1 yıldız. Kalabalık silah sesinden kaçar, ceset başında toplanır.
- **Vurulursan** can düşer, ekran kızarır. Can biterse Cerrahpaşa'da uyanırsın: ₺60 + paranın %10'u hastane parası, aranma sıfırlanır. **Enselenirsen** silahlara el konur.

**Polis barikatı ve çevirme** (`barikat.js`, `index.html` `updateCop`): 2 yıldız ve üstünde arabayla kaçarken polis ≈20-30 sn'de bir gittiğin yolun 110-180 m ilerisine barikat kurar (aynı anda en çok iki): 2-3 polis arabası yolu enlemesine kapatır, önlerine turuncu-beyaz bariyerler dizilir, arkalarında 2-3 polis (4 yıldızda bir kısmı M16'lı) sana ateş eder. Haritada turuncu dikdörtgenle görünür. Bariyerlere arabayla girince savrulup yere düşerler; barikat arabalarına çarparsan iterek geçersin, çarpılan araba kovalamaya katılır. Geçip uzaklaşınca ya da aranma bitince barikat kalkar. Durduğunda ya da yaya olduğunda kovalayan polis arabaları artık üstüne sürüp çarpmaz: ≈11,5 m uzağında çevrende ayrı ayrı yerlere park eder, polisler inip ateş eder. Hızla giderken arkandan takip ederler, sana bindirmezler. 1 yıldızda polis eskisi gibi yanına gelip enseler.

**Helikopter makinelisi** (`makineli.js`): Her helikopterin burnunun iki yanında sabit ağır makineli var. Pilotken sol tık ya da <kbd>F</kbd> basılı tuttukça (dokunmatikte ATEŞ düğmesi) namlular sırayla ateş eder (dakikada ≈700 atım, cephane sınırsız). Namlular gövdeye sabittir: nişanı helikopteri çevirip burnu indirerek alırsın; ekrandaki halka mermilerin değeceği yeri gösterir, hedefin üstündeyken kırmızıya döner. İki namlu nişan noktasında kesişir. Yaya tek atışta, asker iki atışta düşer; araba ≈1 sn'de tutuşup birkaç saniyede patlar; askerî helikopter ≈1 sn'de düşer. Yere değen mermi toz ve kıvılcım çıkarır, çevredekiler kaçar. Helikopterden ateş etmek suçtur (2 yıldız, 20 sn'de bir).

**Sokakta yumruk** (`yumruk.js`): Silahsız yayayken sol tık (dururken de) ya da hareket halindeyken <kbd>F</kbd> (dokunmatikte KAVGA/YUMRUK) önündekine yumruk attırır; 3D'de karakter kameranın baktığı yöne, yakında biri varsa ona döner. Animasyon Meshy kütüphanesinin "Boxing Guard, Prep Straight Punch" klibinden (oyuncu modelinin `yumruk` klibi): düz sağ yumruk, ardından 4 sn boks duruşu (dururken tüm gövde, yürürken üst gövde). Tek yumruk sivili sırtüstü yere serer; koşarken vurursan daha uzağa savrulur. Kalkan kaçar, çevredekiler dağılır. Polis, asker, kabadayı ve çete üyesine yürürken iki yumruk gerekir (koşarken bir). Kabadayı ve çete karşılık vermeye gelir; yakalarsa dövüş ekranı açılır. Sivile yumruk 1, polise 2 yıldız. Dururken <kbd>F</kbd> eskisi gibi dövüş ekranını açar; elinde silah varken yumruk yok.

**Kavga arası:** Bir dövüş bittikten sonra 1 dakika boyunca o rakip dışında kimse seni kavgaya çağıramaz: kabadayılar çarpınca kızmaz, kızgın olanlar sakinleşir, çeteler saldırmaz. Hikâye ve görev kavgaları bundan etkilenmez.

**Ağır çekim ve kafadan vuruş** (`agircekim.js`): Elinde tabanca ya da M16 varken <kbd>Space</kbd> ile zıplarsan oyun havadayken ağır çekime geçer (zaman ≈0,3), yere inince toparlanır. Bu sırada senin atış hızın görece hızlı kalır, görüntü soğuklaşır, köşeler kararır. Yere yığılan herkes (vurulan, yumruklanan, ezilen) ayaklarının üstünden devrilerek düşer; vurduğun kişi senden uzağa sırtüstü düşer, ağır çekimde bu düşüş de yavaştır. Fareyle nişan alırken mermi başı bulursa (dokunmatikte ağır çekimdeyken şans eseri) ≈1,6 sn'lik bir sahne girer: zaman neredeyse durur, kamera kurbanın başının yanına keser ve düşen başı izler, kan havada asılı kalır, sinema bantları iner. Sahneler arasında 6 sn beklenir; yalnız 3D görünümde.

**Galata Kulesi** (`galata.js`): Haritadaki basit silindir yerine gerçek ölçülere yakın ayrıntılı bir model: 16,5 m çaplı moloz taş gövde (taş taş çizilmiş doku ve kabartma), yedi sıra demir parmaklıklı mazgal pencere, iki silme kuşağı, kesme taş kemerli pencere kuşağı (16 kemer), seyir balkonunu taşıyan 48 kademeli taş konsol, dikmeli ve parmaklıklı demir korkuluk, geri çekilmiş açık renk üst kat (16 camlı kemer pencere), dişli korniş, 24 kaburgalı kurşun külah ve dört çatı penceresi, yaldızlı alem (≈67 m). Güney yüzde kesme taş kemerli ahşap giriş kapısı, iki yanında fenerler. Gece taşlar aşağıdan sıcak ışıkla aydınlanır, pencereler yanar. Oyun mantığında da kule gerçek yükseklikte: tırmanınca seyir balkonuna (49,6 m) çıkarsın.

**Galip Dede Caddesi** (`kulecaddeleri.js`): Tünel'den Galata Kulesi'ne inen cadde gerçek sokak fotoğraflarına bakılarak baştan kuruldu. Yol, kaldırımsız arnavut kaldırımlı yaya yolu oldu (6,4 m, iki yanda taş şerit), araç trafiği kaldırıldı. Gerçek arazide cadde Tünel tarafında ≈71 m'de düz gider, dönemeçten sonra kule dibine (≈53 m) iner. Caddeye bakan 45 bina 4-6 katlı, renkli sıvalı cephelere çevrildi. Cephelerin üç pencere tipi var (alınlıklı çerçeve, kilit taşlı kemer, ferforje Fransız balkonu); ayrıca kepenkler, korniş ve kat silmeleri, cumbalar ve demir balkonlar eklendi. Zemin katlarda müzik aleti dükkânları, pastane, plakçı ve hediyelikçi var; tabelalar parodi adlardır (Telli Dünya, Mızrap Saz Evi…). Vitrin atlası `assets/galipdede/vitrin.jpg`, Higgsfield ile 4 kredi. Binaların arasındaki boşluklarda taş istinat duvarları ve korkuluklar, duvarlarda karşılıklı fenerler, caddenin üstünde yıldız süslü ampul kabloları ve kırmızı flamalar var. Caddenin üst kısmından kulenin üst yarısı dönemecin ucunda görünür: görüş hattını kesen binalar kısaltıldı (en az iki kat kalır). Gece pencereler ve vitrinler yanar. Caddede kalabalık daha yoğundur.

**Büyük Hendek Caddesi** (`kulecaddeleri.js`): Şişhane'den Galata Kulesi'ne dümdüz uzanan ve ucunda kulenin bütün boyuyla göründüğü meşhur sokak, Galip Dede ile aynı yapıyla (`cadde()` ve caddeye özel ayar) kuruldu. Commons'taki sokak fotoğraflarına bakıldı. Araç trafiğine açık kalır (tek yönlü kısım OSM'deki gibi) ama dar sokak sınıfına iner: 6 m arnavut kaldırımlı yol ve iki yanda babalı kaldırım, duvardan duvara ≈10 m. Caddeye bakan binalar 5-7 katlı renkli sıvalı cephelere çevrilir; zemin katta kahveci, plakçı ve hediyelikçi vitrinleri var (Hendek Kahvesi, Kule Plak, Galata Hediyelik; parodi adlar, aynı vitrin atlası, yeni kredi harcanmadı). Duvarlarda fenerler var, süs kablosu yok. Cadde boyunca altı noktadan kuleye bakan görüş hattı açık tutulur. Yan sokak ağzındaki geri dönen kol caddeye katılmaz.

**İstiklal Caddesi** (`istiklal.js`): Street View'daki görünüme bakılarak kuruldu, Galip Dede ile aynı `cadde()` yapısını kullanır (`kulecaddeleri.js` artık `window.CADDE` ile ayarlanabilir: vitrin atlası, cephe renkleri, kat yüksekliği, zemin, cephe arama mesafesi, atlanacak binalar). Taksim'den Tünel'e 1,3 km yaya caddesi; duvardan duvara gri granit döşeme, bordür yok. Caddeye bakan ≈160 bina 5-7 katlı krem, bej ve taş renkli Pera apartmanına çevrilir. Zemin katta İstiklal'e özgü vitrinler var: butik, sahaf, lokumcu, muhallebici, dönerci, kunduracı, Maraş dondurmacısı, kafe (Pera Moda, Beyoğlu Sahaf, Hacı Şeker, Saraylı Muhallebi…; parodi adlar). Vitrin atlası `assets/istiklal/vitrin.jpg`, Higgsfield ile 7 kredi. Caddenin ortasında **nostaljik tramvay** gider: metre açıklıklı ray, üstte kontak teli ve cepheden cepheye gergi telleri. Kırmızı-krem tek vagon (pantograf, sahanlıklar, "TÜNEL — TAKSİM" tabelası) Tünel, Odakule, Galatasaray, Hüseyin Ağa Camii ve Taksim duraklarında bekler. Önüne çıkana zil çalıp durur, yolundaki yayaları kenara iter, içine giren oyuncuyu dışarı iter. Gece camları yanar; 2D haritada da çizilir. Caddede ışıklı yıldızlı süs kabloları, iki yanda dökme demir fenerler ve seyyar tezgâhlar var: simitçi, kestane-mısırcı, Maraş dondurmacısı, midyeci, çiçekçi, sokak müzisyeni, sahaf tezgâhı. Satıcılar tezgâhın başında durur. Kalabalık caddenin her yerine yayılır. Simge yapılar: Çiçek Pasajı ("CITÉ DE PERA" bandı, ışıklı pasaj kemeri), Narmanlı Han (sarı, kemerli zemin kat), Botter Apartmanı (Art Nouveau), Atlas Sineması'nın ışıklı dikey tabelası, Galatasaray Lisesi'nin taş babalı demir kapısı ve parmaklıklı bahçe duvarı ("GALATASARAY LİSESİ · 1481"), kırmızı tuğla Sent Antuan.

**Taksim Meydanı** (`istiklal.js`): Meydan gri granite döşenir. Ortada Cumhuriyet Anıtı durur: yuvarlak basamaklı kaide, iki yüzünde kemerli nişler önünde bronz heykel grupları, yanlarda kabartma kuşaklar. Anıtı kapatan ağaçlar kaldırıldı. Anıtın çevresinde beyaz direklerde dalgalanan Türk bayrakları ve aralarında bayrak dizileri var; cam korkuluklu iki metro girişi ve kırmızı "M" totemi var. Doğuda yeni AKM yer alır: OSM kütlesi gizlenir, yerine alüminyum kafes cepheli bina çizilir; meydana bakan cephenin ortası camlıdır ve ardında kırmızı opera küresi görünür; gece kafes ve küre içeriden aydınlanır. İstiklal ağzındaki Aya Triada kesme taş cepheli kilise gövdesine, kasnaklı kurşun kubbeye ve batı cephesindeki iki çan kulesine kavuşur.

**Gerçek topografya** (`assets/topo/yukseklik.js`, `tools/topo/yukseklik.mjs`): Zemin yüksekliği artık tahmin değil. Kaynak, OpenGeoHub'ın GEDTM30 v1.2 sayısal arazi modeli (30 m, çıplak yer, binasız ve ağaçsız, EGM2008 geoidine göre, CC BY 4.0). Üreteç, bulut GeoTIFF'ten yalnız haritanın penceresini okur ve oyunun 16 m'lik yükseklik ızgarasına çift doğrusal örnekler. Değerler desimetre olarak Int16 base64 halinde `window.TOPOVERI` olarak yazılır (≈340 KB). `buildHG` bu veriyi kullanır, kıyı rampası 40 m'ye iner. Dosya yoksa ya da ızgara boyutu tutmazsa eski elle tahmin edilmiş tepeler (`HILLS`) devreye girer. Kontrol noktaları: Eminönü ≈7 m, Aksaray ≈21 m, Ayasofya ≈49 m, Galata Kulesi ≈53 m, Beyazıt ≈56 m, Süleymaniye ≈58 m, Tünel ≈68 m, Edirnekapı ≈76 m, Fatih ≈78 m; Beyoğlu tarafında Kasımpaşa Camii ≈15 m, Dolapdere ≈47 m, Taksim Meydanı ≈79 m, İstiklal (Galatasaray) ≈79 m, Pangaltı ≈95 m (hepsi SRTM 30 m ile 3 m içinde). Yeniden üretmek için `geotiff@2` kurulu bir klasörden `node tools/topo/yukseklik.mjs <depo kökü>` çalıştırılır.

**Eminönü meydanı** (`eminonu.js`): Oyunun başladığı meydan, Commons fotoğraflarına ve ≈0,22 m çözünürlüklü uydu görüntüsüne (Esri World Imagery) bakılarak baştan kuruldu. Taban çizgileri OSM'den alındı (Yeni Camii, Mısır Çarşısı, türbe). **Yeni Cami** ≈3 m yüksek bir sekinin üstündedir. Taç kapıya güvercinlerin toplandığı geniş mermer merdivenle, yan kapılara yan merdivenlerle çıkılır; seki ve basamaklar yürünür (`KOPRUH` zinciri). Avluya girilir: üç yanı kubbeli revak, yedi kubbeli son cemaat yeri, kafesli sekizgen şadırvan. Harimde 17,5 m çaplı ana kubbe (≈36 m), dört yarım kubbe, köşe kubbeleri, ağırlık kuleleri, iki katlı yan galeriler var; köşelerde üç şerefeli iki minare yükselir. **Mısır Çarşısı**, iç sokakları yaya yolu olduğu için yol payı kuralında düşüyordu. Artık kendi kaydıyla L biçiminde duruyor ve içinden yürünüyor. Dış cephede lünet pencereler, dükkânlar ve kırmızı tenteler var. İçeride krem sıvalı beşik tonoz, kırmızı-beyaz almaşık kemer kuşakları, asma kandiller ve baharatçı, lokumcu, aktar gibi tabelalı dükkân sıraları bulunur. Kollar köşede pandantifli kubbeyle birleşir; uçlarda tuğla-taş almaşık kapı yapıları vardır. Bahçenin köşesinde **Turhan Hatice Sultan Türbesi** büyük kubbesi ve küçük kubbeleriyle duruyor. Meydanda üç güvercin sürüsü dolaşır: yaklaşınca (koşarak ya da araçla daha uzaktan) havalanır, döner ve geri konar. Ayrıca yem satıcısı tezgâhları ve bir simitçi arabası var. Gece taşlar sıcak ışıkla aydınlanır, şerefelerde kandiller ve dükkânlarda ışıklar yanar. Bütün dokular tuvalde çizilir, yeni kredi harcanmadı.

**Yol payı** (`yolpayi.js`): Şehirdeki hiçbir bina ve ağaç yola girmez. Her binanın çokgeni yol şeritlerine (araç yolunda kaldırımla birlikte yarım genişlik + 0,4 m, kapalı yolda yarım genişlik, patikada 1,5 m) göre kırpılır. Önce köşeler 0,75 m aralıkla sıklaştırılıp yoldan dışarı itilir. Sonuç geçersizse 0,25-0,5 m'lik ızgarada yol kapsülleri silinip kalan alan yeniden çokgene çevrilir. Yol binayı ikiye bölüyorsa parçalar ayrı bina olur. 12 m²'den küçük kalan artıklar ve tümüyle yolda kalan binalar konmaz. Binanın içinden geçen geçitler (çizgisi en az 3 m içeride kalan yollar) kırpılmaz. Köprüler hesaba girmez. Camilerin tahmini minare yerleri yola düşerse camiye doğru çekilir. Sokak ağaçları kaldırım kenarına itilir, yürünemeyen yere düşerse konmaz; parklardaki ağaç ve çalılar yola taşmaz. Kuleye bakan caddeler kendi gerçek genişliklerini (`pay`) verebilir. Yüklemede ≈0,7 sn sürer (36 bin bina: 21 bini kırpılır, ≈380'i kalkar).

**Ayasofya ve Kız Kulesi** (`simgeler.js`): Sketchfab'dan CC BY 4.0 lisansıyla alınmış hazır modeller (`tools/blender/simgeler.py` ile `assets/simgeler/`e çevrilir; kaynak ve atıf: `assets/simgeler/KAYNAK.md`). Ayasofya, OSM'den kurulan cami kütlesinin yerine çizilir: kubbe çapı 31 m, tepesi 52,7 m, dört minare modeldeki yerlerinde; güneydoğu minaresinin alt kısmı tuğla. Kaydın parçaları modelin ölçülerine çekilir (alt dam 22,5 m, üst dam 38,6 m, kubbe, minareler), böylece çatıya çıkma ve tırmanma modele uyar; minarelerin çarpışması da modeldeki yerlerine taşınır. Gece aşağıdan sıcak ışıkla aydınlanır. Kız Kulesi'nin gerçek yeri haritanın doğu sınırının ≈1,2 km dışında, denizde: tekne ve helikopter oraya gidemez, sis de 1 km'de kapanır. Bu yüzden uzak manzara olarak çizilir: model kameradan bakış doğrultusunda 900 m'ye çekilip aynı oranda küçültülür, ekranda gerçek yerinde ve gerçek boyunda görünür. Sis yerine elle pus verilir, çevresinde puslu bir su halkası vardır; gece pencereleri ve gövdesi yanar. Sarayburnu, Eminönü ve Galata kıyısından Boğaz'ın ağzında görünür.

**Helikopter ve tekneler** (`ulasim.js`):
- **Üç helikopter pisti:** Eminönü (oyunun başladığı Yeni Cami'nin karşısında, sahilde), Yenikapı ve Sarayburnu. Büyük haritada sarı halkalı mavi **H** ve adıyla görünür; mini haritada en yakın pist ekran dışındaysa kenarda okla gösterilir. Haritadaki adres aramasına "helikopter" (ya da "heli", "pist") yazınca pistler yakından uzağa sıralanır, en yakını işaretlidir; seçince mor rota oraya çizilir. "tekne" yazınca da en yakın tekne bulunur. Yanına gidip <kbd>E</kbd> ile bin. Pervane birkaç saniyede ısınır, sonra <kbd>Space</kbd> ile kalkarsın. <kbd>W</kbd>/<kbd>S</kbd> ileri-geri, <kbd>A</kbd>/<kbd>D</kbd> dön, <kbd>Shift</kbd> alçal; azami ≈180 km/s, 260 m irtifa. Yere ya da bir çatıya konup <kbd>E</kbd> ile inersin (çatıdaysan binanın dibine inersin). Binaya hızlı çarpmak hasar verir. Hasar havada biterse kuyruk rotoru gider: helikopter kendi çevresinde dönerek, alev ve duman içinde düşer (bu sırada <kbd>E</kbd> ile paraşütle atlayabilirsin). Karaya çakılırsa patlar ve parçalara ayrılır: gövde, kuyruk, pervane, kızaklar ayrı ayrı savrulur, sekip yerde yanar, 35 sn sonra kaybolur. Denize düşen ya da suya konan helikopter birkaç saniye yüzer, ağır üstü yüzünden yan yatıp batar; içindeysen kapıdan yüzerek çıkarsın. 40 sn sonra pistinde yenisi durur. Uzakta bırakılan helikopter sen 700 m'den uzaklaşınca pistine döner.
- **Kıyıda park halinde 14 tekne ve 5 jet ski** (haritada turkuaz): sürat teknesi (≈110 km/s) ya da balıkçı kayığı (≈45 km/s, ağır döner). Eminönü (iki tane), Sirkeci, Sarayburnu, Karaköy, Ahırkapı, Kadırga, Kumkapı (iki tane), Yenikapı, Samatya, Unkapanı, Fener ve Balat. Jet ski (≈85 km/s) çabuk hızlanır, keskin döner ve virajda belirgin yatar, arkasında köpük izi bırakır; üstünde oturarak gidonu tutarsın. Eminönü, Karaköy, Ahırkapı, Kumkapı ve Yenikapı sahillerinde bekler, aramada "jet" yazınca en yakını bulunur. Rıhtımdan ya da yüzerek yanaşıp <kbd>E</kbd> ile bin: <kbd>W</kbd> gaz, <kbd>S</kbd> geri, <kbd>A</kbd>/<kbd>D</kbd> dümen, <kbd>Space</kbd> fren. Köprülerin altından geçer, köprü ayaklarına, karaya ve vapurlara çarpar. Kıyıya yanaşıp inersin; açıkta inersen denize atlarsın.
- **Paraşüt:** Uçan helikopterde (2,5 m'den yüksekte) <kbd>E</kbd> ile atla. Serbest düşüş gerçek hızlanır, ≈190 km/s'te sabitlenir; kollar ve bacaklar açık kutu duruşunda düşersin. <kbd>W</kbd> öne süzülür, <kbd>A</kbd>/<kbd>D</kbd> döner. <kbd>Space</kbd> ya da <kbd>E</kbd> paraşütü açar; ne zaman açacağın sana kalmış. Otomatik açma cihazı yok: hiç açmazsan yere çakılıp ölürsün. Açılış ≈2 sn sürer ve düşüşü keser. Kanat tipi paraşüt ≈32 km/s ileri gider, saniyede ≈4,6 m alçalır, rüzgârla sürüklenir. Ellerin fren iplerindedir: <kbd>A</kbd>/<kbd>D</kbd> ya da imleç kilitliyken fareyi sağa-sola kaydırarak dön (dönüş hızlı alçaltır; paraşütteyken fare kamerayı değil kanopiyi döndürür), <kbd>S</kbd> fren, <kbd>W</kbd> ön askı (hızlı ve dik). Yere 5-6 m kala <kbd>Space</kbd> ile flare yaparsan ileri hız kaldırmaya döner ve yumuşak inersin. Tam freni uzun tutarsan kanat stall olur. Saniyede 7 m'den sert inişte, duvara çarpınca yaralanırsın (yelek korumaz). Çatıya konarsan çatıda kalırsın, denize konarsan yüzersin. Pilotsuz kalan helikopter burnunu kaybeder: dönerek hızla düşer, karaya çakılırsa parçalanıp patlar, denize düşerse önce patlar sonra batar.
- **Yüzme:** Kıyıdan, rıhtımdan denize yürü: suya atlarsın. Köprüden atlamak için korkuluğa bir an (≈0,7 sn) doğru yürü: 9–12 m'den düşüp suya dalarsın. Suda dururken dik durursun, su göğüs hizasındadır, kollarınla kürek çekersin. <kbd>W</kbd> ile yüzüstü yatıp serbest stil kulaç atarsın (gövde kulaçla iki yana yuvarlanır, ayaklar çırpar, kol suya girerken sıçratır): ≈5 km/s, <kbd>Shift</kbd> ile ≈9 km/s. <kbd>S</kbd> geri, <kbd>A</kbd>/<kbd>D</kbd> dön. Vapurlar, gemiler ve köprü ayakları seni iter. Yürünebilir kıyıya yüzünce karaya çıkarsın; 5 m içindeki tekneye <kbd>E</kbd> ile binersin.
- **Denize düşen araba batar:** Arabayla rıhtımdan ≈22 km/s'in, köprüden ≈55 km/s'in üstünde suya sürersen (köprüde korkuluğu kırıp) uçarsın. Araba suya çarpar, birkaç saniye yüzer, motoru önde olduğu için burnu aşağı batar. 1 sn sonra camdan çıkıp yüzersin. Galeriden aldığın araç kaybolmaz, garajdan geri çağırabilirsin.
- **Zıplama, çatılar, araba üstü:** yayayken <kbd>Space</kbd> (dokunmatikte ZIPLA) ≈0,9 m zıplatır. Park halindeki ya da giden bir arabanın yanında ona dönüp <kbd>Space</kbd>'e basarsan tavanına sıçrarsın; tavanda yürürsün, araba giderse seni de taşır. Bir bina duvarına bakıp <kbd>Space</kbd>'e basarsan duvara tırmanırsın (saniyede ≈4 m, <kbd>S</kbd> bırakır) ve çatıya çıkarsın. Çatılarda yürürsün; yan çatı alçaksa üstüne inersin, yüksekse duvar olur. Kenardan yürüyüp çıkarsan düşersin: 4,5 m'ye kadar zarar yok, üstü can götürür, ≈16 m ve üstü öldürür; aşağısı denizse dalarsın. Çatıdan ateş edebilir, roket atabilirsin. Helikopteri çatıya kondurup inersen de çatıda kalırsın.
- Dokunmatikte yön çubuğu sürer; helikopterde YUKARI / AŞAĞI düğmeleri çıkar. Uçarken düğme ATLA, serbest düşüşte AÇ olur; paraşütte yön çubuğunu geri çekmek fren, FREN düğmesi tam fren (flare).

**Köprüler** (`kopruler.js`): Galata ve Atatürk köprüleri sudan yükseltildi: Atatürk ortada su yüzünden 12 m, Galata 8,6 m yüksekte; iki kıyıdan rampayla çıkılır (Atatürk ≈95 m, Galata ≈70 m). Tramvay ve yanlarındaki yaya yolları da güverteyle birlikte yükselir. Altında yalnız vapurlar ve tekneler geçer; ayaklar vapur hatlarının dışına dizilir. Güvertede korkuluklar, yeşil fener direkleri (gece yanar) ve kenar kirişleri var. Yayalar, trafik ve tramvay güvertenin üstünden gider. Ayrıntılı modeli kendi dosyasında olan köprü `KOPRU.K.ozel[ad]` ile güverte yüksekliğini, yürünür alanını, ayaklarını ve 3B modelini kendisi kurar.

**Viyadükler ve üst geçitler** (`viyadukler.js`): Karada köprü olan araç yolları (OSM `bridge=yes|viaduct`, en az 60 m, suya değmeyen, adı "Köprüsü" olmayan) ikinci katta kurulur: iki uçtan rampayla çıkılır, ortada zeminden 4,8–7,5 m yüksek (vadide daha fazla), beton korkuluk, ayaklar ve başlık kirişleri. Haritaya özgü sabit yok; Mecidiyeköy Viyadüğü dahil bütün bölgelerdeki köprü yolları aynı kuralla. **Katman:** viyadüğün altından da yol geçebildiği için güverte yalnız üst kattakiler için vardır. Her araç kendi katını taşır (`c.kat`); `index.html`'deki `KAT` değişkeni 1 iken `hAt()` güverteyi, 0 iken zemini verir. Trafik araçları viyadük üstündeki grafik kenarlarında üst kattadır; oyuncu ve polis rampanın alçak ucundan yol yönünde girince üst kata geçer, öteki uçtan inince zemine döner, ortada kenara sürünce korkuluğa çarpar. Farklı kattaki araçlar birbirine çarpmaz; yayalar hep zemindedir.

**Galata Köprüsü** (`galatakoprusu.js`): 1994 köprüsü, uydu görüntüsü (Esri World Imagery) ve Commons fotoğraflarına bakılarak baştan kuruldu. Ölçüler: 490 m boy, 42 m genişlik, ortada 80 m'lik açılır (baskül) açıklık. Açılır kısmın iki ucunda, güvertenin iki yanında, uydudaki gibi sivri burunlu beton platformlar üstünde dört beyaz kule var: üç kuşak koyu cam, kurşun kaplı piramit çatı, dalgalanan bayrak. Güverte suyun 8,6 m üstünde (fotoğraflarda ≈8 m; vapur hatları Galata'nın altından geçmez). Üst kat: ortada iki hatlı tramvay yolu ve katener direkleri, iki yanda ikişer şerit, geniş taş kaldırımlar, açık mavi-gri Osmanlı geçmeli korkuluk, iki başlıklı sokak lambaları. Korkuluk boyunca oltasını sarkıtmış oltacılar, yanlarında kovalar. Alt kat iki yanda, açılır kısımdan kıyıya doğru ≈100 m sürer: balık lokantaları, balık-ekmekçi, çay-nargile kahvesi, meyhane, tatlıcı ve bar cepheleri (Higgsfield atlası `assets/kopru/lokanta.jpg`, 7 kredi; tabela adları uydurma: Köprüaltı Balık, Lüfer Evi, Haliç Kahvesi…), dışta masalar, açık mavi boru korkuluklu gezinti yolu, saçak boyunca ampuller. Gece cepheler ve tabelalar yanar, alt katın tavanı mor-pembe aydınlanır, kule camları ve lambalar yanar. Yürünür alan 42 m'lik güverteyle sınırlıdır (OSM'deki alt kat yaya yolları suya döner); tekneler ve yüzen oyuncu sütunlara, açılır kısmın ayaklarına, kule platformlarına ve alt katın kaidesine çarpar, ortadaki açıklıktan geçer. Genel donatının köprüye koyduğu cadde lambaları, büfe ve durak kaldırılır.

**Şükrü Saraçoğlu Stadı** (`sukrusaracoglu.js`): Kadıköy'deki stat, uydu görüntüsü (Esri World Imagery) ve OSM tabanına göre yerinde ve gerçek ölçüsünde kuruldu. Yapı 202×164 m, saha 105×68 m. Dört kapalı tribün iki katlı; aralarında cam cepheli loca katı ve LED şeridi var. Sarı-lacivert koltuk bloklarında ≈45.400 koltuk var (gerçeği 47.834). Çatıda kafes kirişler ve uydudaki gibi "MUSTAFA KEMAL ATATÜRK" yazısı var. Saha çizgileri, kaleleri, ağları ve yedek kulübeleri kuruldu. Dış cephe dokusu Higgsfield ile üretildi (`assets/stad/cephe.webp`): beton kolonlar, kepenkli kapılar ve sarı-lacivert bant. OSM'deki stat yapısı ile içine düşen çalı ve sokak donatısı gizlenir; taban zemini düzlenir. Stada girilmez: cephe boyunca kapalı bir çarpışma halkası ve tabanı kaplayan tek bir çokgen var, yaya da araç da içinden geçemez. Kamera 520 m'den uzaklaşınca kale ve ağlar, 1700 m'den uzaklaşınca stadın tamamı gizlenir. Gerçek kulüp arması, logo ya da sponsor kullanılmadı.

**Seyir sahnesi** (`sinema.js`): Galata Köprüsü'nün ortasında, Haliç'e bakan batı kenarında sarı işaretli bir park yeri var (büyük haritada "Seyir noktası", adres aramasında "seyir", "manzara" ya da "sigara"). Arabayı işaretin üstüne getirip 1 sn durunca 2 dakikalık sinematik başlar: sinema bantları iner, arayüz gizlenir, gün batımı rengine geçilir. Sen ve kız arkadaşın Defne arabadan inersiniz; bagajdan katlanır kamp sandalyelerini çıkarıp korkuluğun dibine kurarsın, oturup kocaman bir sarma sararsın, çakmakla yakarsın, Haliç'e ve Süleymaniye'ye karşı içersin (ağza götürüp çekince kor parlar, dumanı üflersin; sigara yandıkça kısalır). Defne'nin elinde ince belli çay bardağı; bir ara sigarayı senden alıp bir fırt çeker, dumanını üfleyip geri verir. Kamera dokuz çekim yapar: köprünün altından geniş açı, omuz üstü, iki yandan yakın plan, sudan köprüye bakış, sonda göğe yükselen vinç. Sözler Türkçe seslendirmeli ve altyazılıdır (iki ses, Higgsfield'da ElevenLabs v4 ile üretildi, `assets/sinema/sozNN.mp3`). Arkada arabanın radyosundan hüzünlü, sözsüz bir bağlama ve piyano parçası çalar (Higgsfield · ElevenLabs Music, `assets/sinema/muzik.mp3`): kapılar kapalıyken boğuk, kamera arabaya yaklaştıkça yükselir. Sözler: Ramiz Dayı tadında, ağır ve kısa hayat dersleri (dizideki repliklerden alıntı değil, oyun için yazıldı). Sol alttaki yanan sigara çizgisi kalan süreyi gösterir. <kbd>Esc</kbd>, <kbd>Enter</kbd>, <kbd>Space</kbd> ya da "Sahneyi geç" sahneyi bitirir; polis peşine düşerse sahne kesilir. Bitince arabanda kalırsın; aynı yerden 45 sn sonra yeniden başlatabilirsin.

**Trafik ışıkları** (`isiklar.js`): OpenStreetMap'teki gerçek ışıklar (571 nokta, `highway=traffic_signals` ve ışıklı yaya geçitleri) yola oturtulur: 123 kavşakta 411 direk. Kavşaktaki ışık kavşağa giren her yolun sağ kaldırımına, dur çizgisi hizasına konur; 10 m'den geniş yollarda direk uzun olur ve yolun üstüne kollu ikinci bir lamba uzanır. 45 m içindeki ışıklar tek kavşak sayılır ve yönlerine göre iki faz döner (yeşil 15 sn, sarı 3, kırmızı-kırmızı 2); yaya geçidi ışıkları 22 sn yeşil, 3 sarı, 9 kırmızı. Saat herkeste aynıdır, çevrimiçi oyuncular aynı rengi görür. Trafik kırmızıda, durabiliyorsa sarıda da durur; kaçan şüpheli ve sirenli polis durmaz. Polis görürken kırmızıda geçen oyuncu 1 yıldız alır. Işıklı kavşaktaki DUR / YOL VER levhaları kalkar. Veriyi yenilemek için `osm_raw/q_signals.txt` sorgusunu Overpass'ta çalıştırıp `osm_raw/signals.json`'a kaydet, sonra `python -I tools/isiklar.py osm_raw/signals.json isiklar.js`.

**Sokak donatısı** (`donati.js`): şehre kurallarla 11 bin donatı konur. Ana caddelerde çift kollu gri lamba, öteki yollarda ve yaya yollarında kıvrık kollu fenerli dökme lamba; yaya yollarında ve meydanlarda bank, çöp kutusu, meydan kenarında baba sırası, meydanlarda ve simge yapıların önünde simit arabası, camilerin önünde çini çeşme; ana caddede büfe ve otobüs durağı, mahalle sokaklarında çöp konteyneri. Cephelerde de klima, dükkân katında çizgili tente, düz çatıda uydu çanağı, eski semtlerde (Fatih, Fener, Balat) pastel ahşap cumba var. 15 low-poly model (toplam 1726 üçgen) `tools/blender/donati.py` ile Blender'da kurulur ve tek bir Higgsfield doku atlasını (`assets/donati.jpg`) paylaşır. Her model türü tek bir InstancedMesh'tir ve yalnız oyuncunun çevresi doldurulur (masaüstünde 150 m, mobilde 90 m; lambalar 240/150 m). Gece lamba camları yanar, etrafında hale, altında yerde ışık havuzu olur. Gerçek ışık kaynağı kullanılmaz. Büyük donatılar çarpışır.

**Zemin malzemeleri** (`zemin.js`): zemin döşemesinin tuvali (metre başına 4 piksel) renk haritası olarak kalır; üstüne altı gerçek malzeme dokusu bindirilir: asfalt, kilit taşı kaldırım, Arnavut kaldırımı, çim, meydan taşı ve beton. Her döşeme için metre başına 2 piksellik iki ağırlık haritası hangi noktada hangi malzemenin olduğunu söyler. Shader dokuyu dünya koordinatıyla tekrarlar, ışık-gölgesini ve kısmen kendi rengini katar; uzakta doku söner (masaüstünde 150 m, mobilde 75 m). Dokular Higgsfield'da (GPT Image 2.6) üretilip `tools/zemin/dikissiz.ps1` ile dikişsiz hale getirildi ve 512 piksele indirildi (`assets/zemin/`).

**Yol boyası** (`yolcizgi.js`): kenar çizgisi, kesik orta çizgi, yaya geçidi ve dur çizgisi artık zemin tuvaline çizilmiyor. Tuval metre başına 4 piksel olduğu için 24 cm'lik çizgi tek piksele düşüyor, yakından bulanık ve çift görünüyordu. Bunun yerine her zemin döşemesine, zeminin 3,5 cm üstünde ince şeritlerden tek bir mesh eklenir (döşeme başına tek çizim çağrısı). Şeritler Higgsfield'da (GPT Image 2.6, 2 kare, 14 kredi) üretilen yol boyası fotoğraflarıyla kaplanır: biri hafif aşınmış çizgi, biri tekerlek izli zebra boyası. `tools/zemin/cizgi.ps1` asfaltı saydam yapar, çizgiyi uzunlamasına dikişsiz hale getirir ve ikisini `assets/zemin/cizgi.png` atlasına (1024×256) dizer. Kenar çizgisi kavşakta öteki yolun asfaltı içinde kesilir; orta çizgi 3 m çizgi, 4 m boşluk. Bir kavşağa iki yol parçasından yaklaşınca üst üste düşen ikinci zebra atlanır. 2D haritada çizgiler yine tuvalden çizilir (`LAYERS` içinde `boya3` işaretli katmanlar). Yollar, değdikleri ilk döşeme kurulurken işlenir; döşeme başına hazırlık en çok ~16 ms.

![Yol boyası: önce ve sonra](docs/yol-cizgileri.jpg)

**Ağaçlar** (`agaclar.js`): eski düz renkli top ağaçların yerine İstanbul türleri geldi: çınar, ıhlamur, at kestanesi, erguvan, fıstık çamı ve servi; çalılar şimşir. Tür bağlamdan seçilir: mezarlıkta servi; cami çevresinde çınar ve servi; sokakta çınar, ıhlamur ve kestane (döşeli zeminde dibine dökme demir ağaç ızgarası); parkta hepsi, kıyıya yakın parklarda fıstık çamı ağırlıklı. Modeller `tools/blender/agaclar.py` ile Blender'da yakın (400–690 üçgen) ve uzak (~30 üçgen) iki ayrıntı düzeyinde kurulur ve tek bir Higgsfield atlasını (`assets/agaclar.jpg`: yaprak, kabuk, ızgara) paylaşır. Atlas hücreleri dikişsizdir; shader yaprağı hücre içinde 5 kez tekrarlar. Her tür ve ayrıntı düzeyi tek InstancedMesh'tir. Yakın model 110 m'ye (mobilde 60 m), uzak model 560 m'ye (mobilde 320 m) kadar çizilir. Taçlar rüzgârda hafifçe salınır.

**Araç içleri** (`araclar.js`): yakındaki arabaların camları füme ve yarı saydamdır; içeride low poly koltuklar (önde iki, arkada sıra; dolmuşta ve otobüste koltuk sıraları), torpido ve gösterge, direksiyon, vites, kapı içleri, tavan döşemesi ve halı görünür. Trafikteki araçlarda sürücü, bazen yolcular oturur; oyuncunun arabasında direksiyonda bir sürücü görünür. Kaplamalar tek bir Higgsfield doku atlasından (`assets/araclar/ic.jpg`): eski yerli arabalarda 70'ler vinili, modern Alman arabalarında ve Tokk'ta deri, dolmuş ve otobüste otobüs kumaşı. Cam, dokudaki koyu piksellerden ve geometriden ölçülen kemer çizgisi ile tavan arasındaki banttan seçilir; boya camlara ve lastiklere taşmaz, gece far ve stoplar eskisi gibi yanar. İç mekân yalnız kameraya 30 m'den (mobilde 14 m'den) yakın araçlarda çizilir. Ayrıntılar: `docs/araclar.md`, "İç mekân ve şeffaf cam".

**Süspansiyon** (`suspansiyon.js`): oyuncunun arabası zemine [Rapier](https://rapier.rs) fizik motorunun ray-cast araç denetleyicisiyle oturur. Rapier, three.js ile en çok kullanılan fizik motoru (`@dimforge/rapier3d-compat`, haftada ~22 milyon indirme). 0.19.3 sürümü oyun başladıktan sonra CDN'den tembel yüklenir (~600 KB); yüklenemezse araç eskisi gibi eğime oturur. Sürüş hissi değişmez: yatay hareket hâlâ oyunun kendi `carPhys`'inde. Rapier yalnız düşeyi çözer: dört tekerlekten aşağı ışın atar, her tekerleğe yay ve sönüm uygular. Gövde yokuşta ve yan eğimde zemine göre yatar, frende burnunu indirir, gazda arkası çöker, virajda dışa yatar (en çok ~3°), sonra yaylar üzerinde sönerek toparlanır. Gövde, tekerleklerin altındaki zeminin eğiminden en çok 7° ayrılabilir; bu yüzden çarpışmada ya da yüksek hızda tek tekerleğe kalkıp devrilmez. Düşey hız da zemine göre sınırlı: tepeden tam hızla geçerken araç ancak küçük bir sıçrama yapar, sert inişte zemine batmaz. Tekerlekler süspansiyon boyuna göre aşağı yukarı oynar. Zemin aracın çevresindeki 60 m'lik bir üçgen ağıdır; araç ilerledikçe yeniden kurulur. Maliyeti kare başına ~0,1–0,5 ms. Trafikteki arabalar fiziksiz, dört noktadan eğime oturur; ters işaretli yan yatış düzeltildi.

**Yokuşta binalar:** bina merkez noktasının yüksekliğine değil, kapladığı yerin en yükseğine oturur (`binaH`, 0,4 m eşik payıyla). Yokuşun üst yanında giriş katı toprağa gömülmez; alt yanda duvar zemine kadar iner, uzunsa pencereli bodrum katları görünür.

**Bina tipleri:** her bina semtine, kat sayısına ve taban alanına göre İstanbul'un 15 bina tipinden birini alır: ahşap Osmanlı evi, Balat kâgir sıra evi, Fener Rum taş evi, almaşık örgülü han, Pera neoklasik ve Art Nouveau apartmanı, Birinci Ulusal Mimarlık, Art Deco, ellilerin modern apartmanı, yap-satçı betonarme, erkerli doksanlar apartmanı, Laleli otel bloğu, restore ahşap konak, iş hanı ve az katlı mahalle evi. Her tipin kendi cephe dokusu (Higgsfield atlası), kat yüksekliği, pencere aralığı, çatısı, saçağı, cumba ya da erkeri ve renk paleti var. Gece pencerelerin bir kısmı kurayla yanar. Araştırma ve ayrıntılar: `docs/binalar.md`.

**Şehir görünümü:** OSM'nin birkaç değerde toplanan yüksekliklerine kat payı verilir, sonra bina tipinin kat yüksekliğine oturtulur. Ana caddelerde zemin katta dükkân vitrini ve tabela bandı (gece yanar), çatı kenarında korniş, bazı binalarda cumba ve çekme kat, düz çatılarda su deposu, güneş paneli, çanak anten ve merdiven kulesi, kiremit çatılarda baca var. Zeminde asfalt dokusu, bordür taşı ve döşeme taşlı kaldırım, ana yollarda kenar çizgisi, yaya yollarında parke taşı, çimde lekeli doku, denizde dalga. Ağaçların tacı birkaç pürüzlü kümeden oluşur; parklarda çalılar var. Harita ve mini harita yüksek çözünürlüklüdür: ana yollar sarı, ara sokaklar beyaz, bina blokları ve kıyı halesi görünür.

**Suça sürüklenen çocuk:** ara sıra (geceleri ve riskli semtlerde daha sık) eşofmanlı bir çocuk yanına gelip bıçak çeker ve para ister. Ekranda istediği tutar ve geri sayım çıkar: <kbd>E</kbd> ile verirsen gider; 7 saniye beklersen bıçaklar (18 can) ve istediğinin 1,5 katını alıp kaçar; silah çekersen ya da <kbd>F</kbd>'ye basarsan korkup kaçar. Çocuk vurulamaz, öldürülemez: mermi içinden geçer, araba yalnız yere düşürür. Bu bilinçli bir tasarım kararı.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Oyunun kendisi (HTML + CSS + JS) |
| `mmo.js` | Seviye, stat, eşya, tehlikeli semtler, çeteler, itibar, Kapalıçarşı, dünya bossu, günlük görevler, semt hâkimiyeti |
| `envanter.js` | I ile açılan Knight Online tarzı envanter penceresi (yalnız arayüz; veri `mmo.js`'teki `state.rpg`) |
| `sokak.js` | Sokak ekonomisi: olta, balıkçılar, su ve simit satıcılığı, kapkaç, yeni karakter karşılaması |
| `pazar.js` | Gerçek güne göre semt pazarları: tezgâhlar, esnaf, tezgâh altı silah, eskici, oyuncunun kiralık tezgâhı |
| `mobil.js` | Telefon düzeni: sağ altta duruma göre beliren düğmeler, üstte simge çubuğu, sırayla tek bildirim, ilk seferde joystick ipucu, tam ekran + yatay |
| `online.js` | Çevrimiçi kısım: Google ile giriş, bulut kaydı, oyuncular, sohbet, oyuncu pazarı, boss canı (Supabase) |
| `notlar.js` | Geliştiriciye notlar: şehre yapıştırılan post-it'ler (tek `InstancedMesh`), okuma kartı, yazma ekranı, menüde NOTLAR sekmesi; sunucusuz deneme arka ucu |
| `arayuz.js` | Arayüz kiti "gece dolmuşu": yüzen HUD, nazar halkalı mini harita, kamyon yazısı başlıklar, İŞ TAMAM / ENSELENDİN afişleri, sahneli başlık ekranı (bkz. `docs/arayuz-kiti.md`) |
| `levhalar.js` | Trafik levhaları, yön panoları, zebra ve dur çizgileri: yol grafiğinden yerleşim, 2D simge, 3D model |
| `araclar.js` | Türk sokak arabalarının 3D modelleri: ihtiyaç anında yükleme, boya maskesiyle renklendirme, dönen ve kırılan tekerlekler, far/stop, tepe lambası ve taksi/dolmuş tabelası; yakın araçlarda şeffaf cam, iç mekân, sürücü ve yolcular (bkz. `docs/araclar.md`) |
| `karakterler.js` | Oyuncu ve yayaların iskeletli 3D modelleri: dokuz Türk sokak tipi (kara çarşaflı dahil), yola göre ilerleyen yürüme/koşu, bekleme, klip geçişleri, beyaz giysiye renk (bkz. `docs/karakterler.md`) |
| `silahlar.js` | Tabanca ve M16: nişangah, isabet (duvar ve araç engeli), mermi izi, ağız alevi, kan; düşen silahlar, polis ve kabadayı ateşi, yaralanma ve hastane; elde silah tutan kollar (iki kemikli IK); suça sürüklenen çocuk |
| `ulasim.js` | Üç helikopter pisti ve uçan helikopter (vurulunca düşüş, parçalanma, denizde batma), paraşütle atlama, yüzme, köprüden atlama, sürat tekneleri, balıkçı kayıkları ve jet skiler, denize düşen arabanın batması, yayayken zıplama; 3D modelleri (paraşüt kanopisi, jet ski dahil) kodla kurulur; yüzme, paraşüt ve jet ski duruşları iskeletin kollarını ve bacaklarını hedefe çevirerek kurulur; haritada simgeleri |
| `asker.js` | 5 yıldızda askerî helikopter: iniş yeri arama, otomatik pilot, yerden 1 m'de asılı kalıp asker indirme, askerlerin kaskı ve savaş yapay zekâsı (araçtaki ve helikopterdeki oyuncuya da saldırır), helikopteri mermi / roket / patlamayla vurma, roket kilidi, haritada kırmızı H |
| `barikat.js` | Polis barikatı: önündeki yolu bulma, enlemesine polis arabaları, savrulan bariyerler, barikat polisleri, haritada turuncu işaret |
| `makineli.js` | Helikopterin sabit ağır makinelisi: namlu ve gövde modeli, ışın izleme, isabet, nişan halkası, ATEŞ düğmesi |
| `galatakoprusu.js`, `assets/kopru/lokanta.jpg` | Ayrıntılı Galata Köprüsü: güverte dokusu, geçmeli korkuluk, lambalar, katener, açılır kısım ve dört kule, ayaklar, alt kat lokantaları (Higgsfield atlası), oltacılar, gece ışıkları; köprü yüksekliği, yürünür alan ve çarpışma |
| `galata.js` | Ayrıntılı Galata Kulesi modeli (tuvalde çizilmiş taş dokuları, gece aydınlatması) |
| `istiklal.js`, `assets/istiklal/vitrin.jpg` | İstiklal Caddesi ve Taksim Meydanı: granit zemin, Pera cepheleri ve İstiklal vitrinleri (Higgsfield atlası), nostaljik tramvay (ray, tel, duraklar, araç), seyyar tezgâhlar ve satıcılar, simge yapılar (Çiçek Pasajı, Narmanlı Han, Botter, Atlas, Galatasaray Lisesi kapısı, Sent Antuan), Cumhuriyet Anıtı, bayraklar, metro girişleri, yeni AKM ve opera küresi, Aya Triada |
| `kulecaddeleri.js`, `assets/galipdede/vitrin.jpg` | Kuleye bakan caddeler (Galip Dede, Büyük Hendek): arnavut kaldırımı, cephe kaplamaları, dükkân vitrinleri (Higgsfield atlası, caddeye göre tabela adları), cumba ve balkonlar, fenerler, babalar, süs kabloları, kule görüş koridoru |
| `eminonu.js` | Eminönü meydanı: Yeni Cami (seki, merdivenler, avlu, şadırvan, kubbe sistemi, minareler), içinden yürünen Mısır Çarşısı, Turhan Hatice Sultan Türbesi, güvercin sürüleri, tezgâhlar; eski harita kayıtlarını gizleme ve çarpışmayı yenileme |
| `sukrusaracoglu.js`, `assets/stad/cephe.webp` | Şükrü Saraçoğlu Stadı: yerleşim ve zemin düzleme, iki katlı dört tribün ve loca katı, kafes kirişli çatı (yazılı), dış cephe (Higgsfield dokusu), saha, kaleler ve yedek kulübeleri, kapalı çarpışma halkası |
| `yolpayi.js` | Binaları ve ağaçları yoldan çıkarır: çokgen kırpma, ızgara yedeği, bölünen binalar, geçitler, minare yeri, ağaç itme |
| `assets/topo/yukseklik.js`, `tools/topo/yukseklik.mjs` | Gerçek zemin yüksekliği (GEDTM30, CC BY 4.0) ve onu üreten betik |
| `simgeler.js` | Hazır simge modelleri: Ayasofya (OSM kütlesinin yerine) ve uzak manzara olarak Kız Kulesi |
| `agircekim.js` | Silahla zıplayınca ağır çekim, devrilerek düşme, kafadan vuruş sahnesi (kamera, kan, bantlar) |
| `bloom.js` | Akşam ve gece ışık parlaması (bloom): MSAA'lı sahne hedefi, parlaklık süzgeci, 5 kademeli dual-filter bulanıklık; menü → GÖRÜNTÜ (KAPALI / HAFİF / GÜÇLÜ), dokunmatikte varsayılan kapalı, gündüz ve WebGL1'de devre dışı |
| `kalite.js` | Kalite profili (DÜŞÜK / ORTA / YÜKSEK, varsayılan OTOMATİK: dokunmatik ve ≤4 GB bellek ya da ≤4 çekirdek → DÜŞÜK, öteki dokunmatikler → ORTA, masaüstü → YÜKSEK). Çözünürlüğü, kenar yumuşatmayı, gölge haritasını, anizotropiyi, döşeme yarıçapını, sisi, uzak düzlemi, insan ve araç çizim uzaklığını, 2B arayüz tuvalinin çözünürlüğünü belirler; YÜKSEK eski ayarlardır. Düşük profillerde insanlar gölge haritasına girmez, `index.html` ayaklarının altına tek çizimlik leke gölge koyar. Aynı profillerde gölge haritası durağandır (`index.html` `golge3`): her karede değil; oyuncu yürüyünce, güneş dönünce, gölge atan duran nesneler değişince ve en geç 2 saniyede bir yenilenir; kıpırdayan nesne (araç, tramvay, vapur) haritadan çıkar, araçların altına leke konur, 2,5 saniye duran araç haritaya geri girer. Uzak örgüler: iskeletli insan iki kademe sade örgüye geçer (`karakterler.js` `sade`: köşeleri ızgara hücrelerinde birleştirir; 8000 üçgen → ~2800 → ~1000), uzaktaki insanın pozu 2-3 karede bir yenilenir, görüş dışındaki insan uyur (çizilmez, kemikleri hesaplanmaz); araç uzakta sade gövde ve 8 dilimli tekerlekle çizilir (`araclar.js` `duzey`). Eşikler profilde: `lod`, `anim`, `aracLod`, `teker`. Doku boyutları da profilde: `zeminPx` (zemin dokusunda metre başına piksel; DÜŞÜK 2, ORTA 3, YÜKSEK 4) ve `doku` (araç ve insan dokusunun en büyük kenarı; DÜŞÜK'te 512 px'e küçültülür). Örneklenmiş örgülerde (InstancedMesh) three görüş kırpması yapmaz: trafik ışıkları yalnız kameranın çevresindekileri doldurur (`isiklar.js` `yakin3`), köprü ve Galata Kulesi süsleri bütün örnekleri saran küreyle kırpılır (`index.html` `ornekKure`). Dokunmatik cihazda sayfaya eklenmemiş 2D tuvaller (büyük harita, zemin döşemesi, levha ve cephe dokuları) işlemcide çizilir: Chrome hızlandırılmış tuvali grafik sürecinin ana iş parçacığında çizer, Adreno 618'li telefonda bu iş dakikalarca sürüp grafik bağlamını düşürüyor, WebGL de onunla gidiyordu. Her karede çizilen bir ara tuval `getContext('2d',{willReadFrequently:false})` ile bunun dışında tutulur (`dovus.js`). Başlıkta kapak görseli haritayı örttüğü için 2D harita çizilmez. Büyük harita tuvali bir üreteçle adım adım çizilir (`haritaCiz`): masaüstünde tek seferde, dokunmatik cihazda açılışı bekletmemek için dilimlerle; bitene kadar mini harita yalnız denizi gösterir. Araçların boya ve cam maskesi bir işçide hesaplanır (`araclar.js` `maskeIste`), işçi kurulamazsa aynı işlev yerinde çalışır. Dinamik çözünürlük: son 45 karenin medyanı 24 ms'yi aşarsa çözünürlük %15 düşer, işe yaramadıysa geri alınır. Ana betikten önce yüklenir; menü → GÖRÜNTÜ |
| `gokyuzu.js` | Gök kubbesi (ufuk–tepe geçişi, güneş diski ve halesi, gece ay ve yıldız; tek çizim), saate göre güneş yayı ve ışık rengi (altın saat, gün batımı, ay ışığı), ufuk rengine bağlı sis ve ton eğrisi (three `CustomToneMapping`: parlak yüzeyler beyaza yanmaz; renk yönetimi kapalı kaldığı için eğri ekran uzayında çalışır). `render3d` her karede `GOK.kare` çağırır; dosya yoksa eski düz göğe düşer |
| `yumruk.js` | Sokakta yumruk (sol tık / F): isabet, yere serme ve savrulma, tepkiler, yumruk klibi ve boks duruşu |
| `sinema.js` | Galata Köprüsü seyir sahnesi: park yeri, 2 dakikalık zaman çizelgesi, kamera çekimleri (`camera3` sarılır), kamp sandalyesi, sarma, çay bardağı ve duman, iskelet duruşları (`kemikYon`), altyazılar, sinema bantlı arayüz |
| `kopruler.js` | Galata ve Atatürk köprüleri yükseltilmiş güverte olarak (ortada 12 m, iki kıyıdan rampa; ayaklar, korkuluklar, fener direkleri, kirişler); yolun haritadaki boyası suya çevrilir, `hAt` güverte yüksekliğini verir |
| `viyadukler.js` | Karadaki köprü yolları (viyadük, üst geçit) ikinci katta: rampa, güverte, korkuluk, ayaklar; araç katmanı (`c.kat`, `KAT`) ve trafik kenarları |
| `yaris.js` | Çevrimiçi sokak yarışı: parkurlar, lobi, geri sayım, parkuru trafiğe kapatma, yarış HUD'u, sonuç kartı, kapılardaki 3D skorbordlar |
| `kahve.js`, `kahve-masa.js`, `kahve-kural.js` | Kahvehane: haritadaki üç kahve, salon ve masa ekranı, 2D tavla / batak / 101 okey çizimi, Türk usulü kurallar ve botlar (tarayıcı ve sunucu aynı kural dosyasını çalıştırır; bkz. `docs/kahvehane.md`) |
| `assets/kahve/` | Kahvehane görselleri: salon ve masa sahneleri, müdavim portreleri, logo, simgeler, ceviz ve çuha dokuları, kart sırtı (Higgsfield · Nano Banana 2.1, GPT Image 2.6) |
| `supabase/functions/kahve/` | Kahvehane sunucu fonksiyonu: oturma, hamle doğrulama, zaman aşımı, çırak (Deno) |
| `isiklar.js` | Trafik ışıkları: OSM'deki gerçek konumlar (veri `tools/isiklar.py` ile yazılır), kavşak fazları, trafiğin kırmızıda durması, 2D ve 3D çizim |
| `dovus.js` | Dövüş ekranının görselleri: karakter tiplerinin salon dövüş oyunu tarzında 2D sprite'ları (12 kare), gerçekçi İstanbul sahneleri, HUD'da yüz portresi; yüklenmeyen görselin yerine eski çizim (bkz. `docs/dovus.md`) |
| `assets/ui/` | Arayüz görselleri: logo, kapak, yükleme sahneleri, simgeler (Higgsfield · GPT Image 2.6, Nano Banana 2.1) |
| `donati.js` | Sokak donatısı ve cephe ayrıntıları: kuralla yerleşim, tür başına tek InstancedMesh, oyuncu çevresinde doldurma, gece ışık halesi |
| `assets/donati.json`, `assets/donati.jpg` | Donatı modelleri (`tools/blender/donati.py` ile Blender'da) ve ortak doku atlası (Higgsfield · GPT Image 2.6) |
| `assets/binalar/` | Bina cephe atlası (15 tip, 16 karo) ve gece camları: Higgsfield → `tools/binalar/cephe_atlas.ps1` (bkz. `docs/binalar.md`) |
| `assets/kadikoy/` | Kadıköy (Yeldeğirmeni) cephe atlası (10 tip + sağır duvar), gece camları ve 12 özgün mural: Higgsfield → `tools/kadikoy/` (bkz. `docs/kadikoy.md`); `kadikoy.js` ile Kadıköy binalarında |
| `zemin.js` | Zemin malzemeleri: döşeme başına ağırlık haritası, dünya koordinatıyla tekrarlanan dokular (shader), uzakta sönme |
| `assets/zemin/` | Zemin dokuları (asfalt, kilit, arnavut, cim, tas, beton): Higgsfield → `tools/zemin/dikissiz.ps1` |
| `yolcizgi.js` | Yol boyası: kenar ve orta çizgi, yaya geçidi, dur çizgisi; zemin döşemesine bağlı dokulu şeritler |
| `assets/zemin/cizgi.png` | Yol boyası atlası (üst yarı çizgi, alt yarı zebra): Higgsfield → `tools/zemin/cizgi.ps1` |
| `surus-panel.js` | Sürüş ayar paneli "Araç sürüş sistemi" (geliştirici aracı, yalnız `?surus=panel` ile, F8): `SURUS` ayarları canlı, telemetri grafikleri, dışa ve içe aktarma, resmî değerlere dönüş, yarışta kilit. Tweakpane 4.0.5 (MIT) ilk açılışta CDN'den yüklenir |
| `surus.js` | Sürüş fiziği: `SURUS` ayarları, 120 Hz sabit adım (`carPhys`), tek fizik adımı (`carAdim`; yeni model `carAdimYeni` ve araç kataloğu, `?surus=yeni`), bina ve direk çarpışması (`moveCar`), otomatik şanzıman (`sanziman`: vites dizisi aracın kendi hızlanma eğrisinden, gaza aralıklı basmak vitesi oynatmaz), aracın birimli anlık durumu (`aracDurum`: ses, kamera, ağ ve panel bunu okur). Çekirdekten önce yüklenir |
| `suspansiyon.js` | Oyuncu arabasının süspansiyonu: Rapier ray-cast araç denetleyicisi, çevredeki zemin ağı, eylemsizlik yatışı |
| `agaclar.js` | İstanbul ağaçları: türü bağlamdan seçme, iki ayrıntı düzeyi, tür başına tek InstancedMesh, rüzgâr |
| `assets/agaclar.json`, `assets/agaclar.jpg` | Ağaç modelleri (`tools/blender/agaclar.py`) ve ortak doku atlası (Higgsfield → `tools/zemin/dikissiz.ps1 -Izgara 4`) |
| `assets/levhalar.json` | Levha ve direk modelleri — `tools/blender/levhalar.py` ile Blender'da üretilir |
| `assets/araclar/` | Araç modelleri (`<ad>.json`) ve dokuları (`<ad>.jpg`): Higgsfield referans karesi → Meshy (doğrudan) image-to-3D → `tools/blender/araclar.py`; İETT otobüsü dahil; jant atlası `jant.jpg`: Higgsfield'da 3×3 jant sayfası → `tools/araclar/jant_kes.ps1` (tekerlekler koddan, tam yuvarlak); iç mekân atlası `ic.jpg`: Higgsfield'da 3×3 doku sayfası → `tools/araclar/ic_kes.ps1` |
| `assets/karakterler/` | Karakter modelleri (`<ad>.json`: mesh, deri ağırlıkları, kemikler, klipler) ve dokuları: Higgsfield'da üç açıdan T duruşu → Meshy multi-image + rig → `tools/blender/karakterler.py` |
| `assets/dovus/` | Dövüşçü atlasları (`<tip>.webp`, kare kutuları `kareler.json`) ve sahneler (`sahne_<ad>.jpg`): Higgsfield'da 4×3 saydam sprite sayfası → `tools/dovus/sprite_kes.ps1` |
| `supabase/migrations/*.sql` | Sunucu şeması: tablolar, satır güvenliği, oyuncular arası işlemler |
| `data.js` | Harita verisi (`window.MAPDATA`) — `tools/build_map.py` ile üretilir |
| `tools/build_map.py` | OSM ham verisini `data.js`'e çeviren betik |
| `osm_raw/q_*.txt` | Ham veriyi indirmek için Overpass sorguları |
| `tests/duman.spec.js`, `tests/yaris.spec.js`, `tests/surus-panel.spec.js`, `playwright.config.js` | Tarayıcıda duman, yarış ve sürüş paneli testi (bkz. Testler) |
| `tools/test/` | Testlerin statik sunucusu ve söz dizimi denetimi |
| `.github/workflows/test.yml` | Testleri iki günde bir ve elle çalıştıran GitHub Actions iş akışı |

### Haritayı yeniden üretmek

1. `osm_raw/q_main.txt` ve `osm_raw/q_coast.txt` sorgularını <https://overpass-turbo.eu> (veya Overpass API) ile çalıştırıp sonuçları `osm_raw/main.json` ve `osm_raw/coast.json` olarak kaydet. (Bu dosyalar büyük olduğu için depoda tutulmuyor.)
2. `pip install shapely`
3. `python -I tools/build_map.py osm_raw data.js`

Harita, `tools/bolgeler/bolgeler.json`'daki bölgelerin birleşimidir: Tarihi Yarımada + Beyoğlu dikdörtgeni (40.990, 28.915, 41.049, 28.997) ile Beşiktaş, Şişli–Mecidiyeköy, Levent–Maslak, Boğaziçi Köprüsü şeridi, Üsküdar ve Kadıköy çokgenleri. Bölgeler dışında kalan kara boş durur. Sorgular elle yazılmaz: `python -I tools/bolgeler/sorgu.py` hangi bölgelerin açık olduğunu (`AKTIF`) okuyup `osm_raw/q_main.txt`, `q_signals.txt` ve `q_coast.txt`'yi üretir. Dış sınır (S, W, N, E = 40.975, 28.915, 41.125, 29.066) `sorgu.py`, `tools/build_map.py` ve `tools/isiklar.py` içinde aynı yazılır.

Oyun koordinatının başlangıcı haritanın kuzeybatı köşesidir (`lat0`, `lon0`): kuzey sınırı büyüyünce bütün oyun koordinatları aşağı kayar. O zaman sabit koordinat tutan dosyalar (`eminonu.js`, `yaris.js`) aynı farkla kaydırılır, `node tools/topo/yukseklik.mjs` ile yükseklik ızgarası yeniden üretilir; kayıttaki GPS hedefi `index.html`'deki `state.koken` dönüşümüyle kendiliğinden düzelir. Yeni kodda konumu `P(enlem, boylam)` ile yazın.

### Levha modellerini yeniden üretmek

Blender 3.3+ ile arayüzsüz:

```bash
blender -b -P tools/blender/levhalar.py -- assets/levhalar.json
```

Sokak donatısı için aynı yol: `blender -b -P tools/blender/donati.py -- assets/donati.json`; ağaçlar için `blender -b -P tools/blender/agaclar.py -- assets/agaclar.json`.

Yeni levha türü eklemenin adımları `.claude/skills/levha-blender/SKILL.md` içinde.

### Araç modellerini yeniden üretmek

Meshy'nin verdiği GLB'ler bir klasörde `<ad>.glb` adıyla dururken:

```bash
blender -b -P tools/blender/araclar.py -- <glb klasörü> assets/araclar
```

Yeni araç eklemenin adımları `.claude/skills/arac-modeli/SKILL.md`, model listesi ve kaynakları `docs/araclar.md` içinde.

### Karakter modellerini yeniden üretmek

Meshy'den indirilen `<ad>_yuru.glb`, `<ad>_kos.glb`, `<ad>_dur.glb` bir klasörde dururken:

```bash
blender -b -P tools/blender/karakterler.py -- <glb klasörü> assets/karakterler
```

Yeni tip eklemenin adımları `.claude/skills/karakter-modeli/SKILL.md`, tipler ve kaynakları `docs/karakterler.md` içinde.

### Dövüş görsellerini yeniden üretmek

Higgsfield'ın 4×3 saydam sprite sayfasını atlasa çevirmek için (Windows, PowerShell):

```powershell
./tools/dovus/sprite_kes.ps1 kes <sayfa.png> <atlas.png> <kareler.json> 360
```

Atlas tarayıcıda WebP'ye çevrilir, kare kutuları `assets/dovus/kareler.json`'a eklenir. Komutlar, kareler, sahneler ve iş kimlikleri `docs/dovus.md`, adımlar `.claude/skills/dovus-sprite/SKILL.md` içinde.

## Birlikte geliştirme

- Her yeni özellik için ayrı bir dal aç (`git checkout -b ozellik-adi`), bitince Pull Request gönder.
- `index.html` tek ve büyük bir dosya; aynı anda aynı bölümü düzenlemekten kaçının. Kod bölümleri `// ====` başlıklarıyla ayrılmıştır (araçlar, polis, görevler, 3D, sesler, radyo…).
- Değişiklikten sonra oyunu açıp tarayıcı konsolunda hata olmadığını kontrol edin.

### Testler

Her PR'da hızlı denetimler (söz dizimi, kahvehane kuralları, veri ve içerik denetimi; ≈1 dk, tarayıcısız) kendiliğinden çalışır (`.github/workflows/pr.yml`). Tarayıcı testleri PR'a `tarayici-testi` etiketi konunca çalışır. Ayrıca GitHub Actions bütün testleri iki günde bir main üzerinde çalıştırır; Actions → Test → Run workflow ile elle de başlatılabilir (`.github/workflows/test.yml`). PR göndermeden önce `npm test` yerelde çalıştırılmalıdır.

Geliştirme kuralları (testler, fazlar, veri güvenliği) `docs/gelistirme-kurallari.md`'de; korunacak özellikler ve nasıl doğrulandıkları `docs/korunacaklar.md`'de.

- **Söz dizimi denetimi** (`tools/test/sozdizimi.js`): kökteki her `.js` dosyasını, `index.html` içindeki script'leri ve `assets/` altındaki her `.json` dosyasını çalıştırmadan ayrıştırır.
- **Sürüş testi** (`tools/test/surus.js`, `npm run surus`): oyuncu arabası fiziğini (`surus.js` `carPhys`) tarayıcısız, sabit adımla çalıştırır ve her aracın 0–100 süresini, azami hızını, fren mesafesini, dönüş yarıçapını, yanal ivmesini ve el freni açısını `docs/olcum/surus-taban.json` ile karşılaştırır. Aynı girdi senaryosunu 30, 60 ve 144 fps'te sürer; sonunda aracın yeri, yönü ve hızı aynı çıkmazsa (fizik kare hızına bağlı kalmışsa) test kalır. Fizik sabitleri `surus.js`'teki `SURUS` nesnesindedir. Ayrıca her araçla tam gaz, fren ve geri vites sürüp araç durumu arayüzünü (`aracDurum`) denetler: alanlar sonlu, vitesler sırayla dolar, devir rölanti ile kesme arasında kalır. Şanzımanda gaza 0,3 sn aralıklarla basmak 40 sn'de en çok 6 vites değişimi yapar, sabit hızda vites değişmez, her araçta en az 3 vites vardır. Bir değer bilerek değiştirildiyse taban `npm run surus:taban` ile yeniden yazılır ve fark PR'da gösterilir. Yeni model (`?surus=yeni`) henüz ayarlandığı için tabanla değil sınırlarla denetlenir: binek ve spor arabalar 80 km/s'te tam direksiyonla devrilmez, Doblu devrilir; yan kayarken 8 m/s'i geçen çarpma devirir, hızlısı tavanına çevirir; yan yatan araç kendi tekerine düşer, tavanındaki itilmeden düzelmez ve gazla gitmez; bütün ölçütler sonlu, 50 km/s'te tam direksiyonla yanal ivme 0,7–4 g, 50 ve 80 km/s'ten gazsız ya da yarım gazla tam direksiyonda araç savrulmaz ve 1 sn'de en az 35° döner, gaz basılıyken 50 km/s'te tam direksiyonla yol 1 sn'de en az 55° döner (otobüs ve dolmuş 35°), çekiş kontrolü açıkken tam gazda hiçbir araçta tekerlek kaymaz, yüksek hızda kısa direksiyon basışı burnu en çok 18° çevirir (Porşa 160 km/s'te 10°) ve sağa sola art arda düzeltmeler aracı kaydırmaz, el freniyle en az 85° döner, fren mesafesi 20–45 m, fizik kare hızından bağımsız, park hızında dar döner, Şahinci Egeya'dan yavaş kalkar, Ferrara 80 km/s'te Egeya'dan çevik döner, dört tekerlekli her aracın eksiksiz kendi katalog kaydı vardır, iki araç birebir aynı sürülmez (Murad 124 Kartalcık'tan oynak, Avdi Bemve'den geniş döner, taksi geç ve polis erken durur), yeni model yalnız oyuncunun arabasında çalışır (polis ve motosiklet eski modelde), yardımlar sıfıra çekilebilir.
- **Duman testi** (`tests/duman.spec.js`): oyunu Playwright'la gerçek bir Chromium'da açar ve sırayla şunları dener:
  - 3D sahne çiziliyor.
  - Oyuncu yürüyor.
  - Sol tıkla atılan yumruk yayayı yere seriyor.
  - Tabanca çekilip ateş ediliyor.
  - Oyuncu araca biniyor.

  Sayfada tek bir JavaScript hatası çıkarsa test kalır. Testler kayıt yazmaz.
- **Yarış testi** (`tests/yaris.spec.js`): oyunu `?yaris=deneme` ile açar. Parkurların kurulduğunu, ızgarada duran oyuncunun yazıldığını, bot gelince geri sayımın başladığını, parkurun trafiğe kapandığını ve parkuru sürüp bitirenin birinci olup ödül aldığını dener. Geri sayım gerçek saatle işlediği için ~20 sn bekler; başsız tarayıcıda çizim döngüsü durdurulur, oyunu test ilerletir.
- **Sürüş paneli testi** (`tests/surus-panel.spec.js`): oyunu `?surus=panel` ile açar. F8'in paneli açıp kapattığını (Tweakpane CDN'den yüklenir, dört sekme kurulur), ayar değişince "YEREL SÜRÜŞ AYARI" işaretinin çıktığını ve değişikliğin sürüşe işlediğini, içe aktarmanın bilinmeyen ve işaret değiştiren değeri reddettiğini, resmî değerlere dönüşü, panelde yazılan tuşun oyuna gitmediğini, çevrimiçi yarışta ayarların resmî değerlere dönüp panelin kilitlendiğini ve bayraksız oyunda panelin olmadığını dener. `?surus=yeni` ile açılan oyunda oyuncunun arabasının yeni modelle sürüldüğünü, F9 ile eski modele geçildiğini ve çevrimiçi yarışta eski modelin kullanıldığını, lastik izinin yeni modelde gerçek kaymadan çıktığını, hasarın yalnız yeni modelde işlediğini ve devrik araca E'ye basınca binilmeyip itildiğini ve aracın doğrulduğunu da dener.
- **Veri denetimi** (`tools/denetim/veri.js`, `npm run veri`): `data.js`'i, yükseklik ızgarasını, trafik ışıklarını ve sabit koordinatlı modülleri üretim betikleriyle karşılaştırır (köken, sınır, boyut). Kesin hatalar (HATA) testi durdurur; şüpheli ama meşru olabilecek durumlar (UYARI) yalnız raporlanır. Hiçbir dosyaya yazmaz.
- **İçerik denetimi** (`tools/denetim/icerik.js`, `npm run icerik`): `content/` altındaki meslek, beceri, eşya, reçete ve işletme verisini denetler (kırık başvuru, döngüsel reçete, geçersiz sayı → HATA; zararına reçete, kullanılmayan eşya → UYARI). Ayrıntı: `content/README.md`.
- **Koruma testi** (`tests/koruma.spec.js`): Levent, Maslak ve Kadıköy döşemelerinin kurulduğunu, gökdelenlerin 42 m'de kesilmediğini, vapurların ilerlediğini dener. `GEÇİCİ` işaretli balık satışı testi bugünkü istemci ekonomisini korur; Faz 2'de sunucu otoriteli ekonomi testiyle değiştirilecek.
- **Performans ölçümü** (`tools/olcum/olcum.js`, `npm run olcum`): test değil, ölçüm. Üç kalite profilinde beş konumda açılış süresi, JS belleği, çizim çağrısı, üçgen ve kare süresini ölçer. Salt okunurdur: depolama yazmaları ve Supabase istekleri tarayıcıda engellenip sayılır. `--gpu` ile gerçek ekran kartıyla ölçer.
- **Not testi** (`tests/notlar.spec.js`): oyunu `?notlar=deneme` ile açar. Notların şehirde kâğıt olarak durduğunu, yanına gelince kartın açıldığını, not yazıp yapıştırmayı, kısa metnin reddini, metnin HTML olarak yorumlanmadığını, iki basışla silmeyi ve gizlemeyi dener.

Yerelde çalıştırmak için (Node 22 gerekir):

```bash
npm install
npx playwright install chromium
npm test
```

Tarayıcı testleri kendi sunucularını 8799 portunda açar; o portta zaten bir sunucu varsa (CI dışında) onu kullanır. Aynı makinede iki çalışma klasörü (ör. git worktree) aynı anda test koşacaksa biri başka port seçmeli, yoksa ötekinin sunucusuna bağlanıp yanlış klasörü sınar: `TEST_PORT=8811 npm test`. `CI=1` ile test hiçbir zaman var olan sunucuyu kullanmaz, port doluysa hata verir.

Duman testi yaklaşık bir dakika sürer; çoğu oyunun yüklenmesidir. Yeni bir özellik eklerken temel davranışını `tests/duman.spec.js`'e bir test olarak ekleyin. Oyunun iç durumuna `page.evaluate` ile erişilir (`player`, `peds`, `cars`, `update(dt)`, `SILAH`, `YUMRUK` …).

## Lisans ve atıf

Harita verisi © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/) lisansıyla. `data.js` bu veriden türetilmiştir ve aynı lisansla paylaşılmalıdır; oyundaki "© OpenStreetMap katkıcıları" yazısını kaldırmayın.

Zemin yüksekliği: Ho, Y. ve Hengl, T. (2025), *GEDTM30: Global Ensemble Digital Terrain Model at 30 m*, OpenGeoHub, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Örneklenip desimetreye yuvarlandı.

Hazır 3B modeller ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): "Hagia Sophia", [Iron Furkan 7](https://sketchfab.com/firkancelebi) ([kaynak](https://sketchfab.com/3d-models/hagia-sophia-63d3b49f01be4f4995cc08b7f8b66ada)); "Maiden's Tower", [Erbay Çelik](https://sketchfab.com/erbaycelik) ([kaynak](https://sketchfab.com/3d-models/maidens-tower-37f24564b1c446e7b2e99d5ae635ceda)). Modeller kırpılıp boyanarak değiştirildi (ayrıntı: `assets/simgeler/KAYNAK.md`); başlık ekranındaki atıf satırını kaldırmayın.

Araç ve marka adları kurmacadır (Porşa, Ferrara, Lambordana…). Radyodaki müzikler oyun içinde anlık üretilir, hazır şarkı kullanılmaz.
