# Kadıköy binaları ve Yeldeğirmeni muralları

Harita Kadıköy'e genişledi, ama oradaki binalar hâlâ Tarihî Yarımada'nın 15 tipinden seçiliyor. Bu çalışma Kadıköy için 10 ayrı bina tipi ve 12 mural binası ekliyor; oyuna nasıl bağlandığı aşağıda "Oyunda" başlığında.

Karolar: `docs/kadikoy-cephe.jpg`, muralar: `docs/kadikoy-mural.jpg`.

Önizleme: `tools/kadikoy/onizleme.html` (depo kökünden bir sunucuyla açılır, örneğin `node tools/test/sunucu.js . 8778` → `http://localhost:8778/tools/kadikoy/onizleme.html`). Üst sırada 10 tip, altta 12 mural binası; "Murallar" düğmesi duvarları sırayla gösterir, "Gece" pencere ışıklarını açar.

## Araştırma

Yeldeğirmeni İstanbul'un ilk apartman semtlerinden. 1872 Kuzguncuk yangınından sonra gelen Yahudi ailelerle Rum ve Ermeni sakinler 1900'lerin başında kâgir apartmanlar yaptırdı; Haydarpaşa Garı'nın yapımında (1902–1914) çalışan İtalyan ve Alman mühendisler de burada oturdu (Valpreda, Sünget apartmanları). 1950'lerden sonra mahalle yap-sat apartmanlarla sıklaştı. 2012'den beri Mural İstanbul festivali boş kalkan duvarlarını büyük resimlerle kapladı.

Street View'da (Mart 2023 ve Aralık 2024 görüntüleri) bakılan sokaklar: Kırmızıkuşak, İskele, Recaizade, Nakil, Macit Erbudak, Uzun Hafız, Yeşilay, Akifbey, Halitağa, Talimhane, Reşitefendi. Gözlemler:

- **Sokak dokusu:** 5–7 katlı bitişik nizam, dar sokak, zemin katta dükkân. Eski ve yeni yan yana: bir 1905 kâgir apartmanın yanında 1975 apartmanı.
- **Erken kâgir apartmanlar (1900–1915):** oker, krem, açık sarı sıva; basık kemerli uzun pencere, ince silmeli söve, taş denizlik, küçük ferforje Fransız balkon. Örnek: Kırmızıkuşak Sk. 14, Tevfik Tura (Demirciyan) Apartmanı.
- **Art Nouveau taş apartman:** kaba yonu (bosajlı) taş cephe, oymalı konsollar ve bitkisel kilit taşı. Örnek: Valpreda Apartmanı (Akifbey Sk. 2, 1909).
- **Neobarok:** krem sıvada kabartma panolar, kartuşlu alınlık, koyu ahşap doğrama. Örnek: Macit Erbudak Sk. 56.
- **Ahşap ev ve yığma tuğla ev:** 2–3 katlı, kiremit çatılı; ahşap cumba, kemerli tuğla pencere. Örnek: Uzun Hafız Sk. (Oyuncaklı Ev ve komşuları).
- **1930'lar:** fıstık yeşili, şeftali sıva; Art Deco yelpaze desenli demir pencere parmaklığı. Örnek: Akifbey Sk.
- **1960'lar:** kat kat çıkma yapan betonarme apartman, yatay alüminyum pencere. Örnek: Nakil Sk. 9 (Güneş Apt.).
- **1970'ler:** pencere altında boyalı bordo, kiremit kuşaklar; tuğla kaplamalı cephe ve kıvrımlı demir korkuluk. Örnek: Yeşilay Sk., Macit Erbudak Sk.
- **1980'ler cadde apartmanı:** kiremit kırmızısı, açık renk boya; her katta ferforje korkuluklu balkon kapısı, zeminde tabelalı dükkân. Örnek: Halitağa Cd., Recaizade Sk.
- **Murallar hep sağır kalkan duvarda:** yanındaki bina alçak kaldığı ya da boş arsa, park olduğu için açıkta kalan penceresiz yan duvar. Mural duvarın birinci katın üstünden çatıya yakın yere kadar uzanır; geri kalanı çıplak sıvadır.

## Tipler

`kadikoy.js` içindeki `TIP` dizisi. Alanlar `index.html`'deki `BTIP` ile aynı (`docs/binalar.md`); `hc` buradaki atlasın hücresi.

| # | Tip | Kat (m) | Pencere aralığı (m) | Kat sayısı | Öne çıkan |
|---|---|---|---|---|---|
| 0 | Art Nouveau taş apartman | 3,6 | 2,9 | 4–6 | bosajlı taş, oymalı kilit taşı, korniş |
| 1 | Erken kâgir apartman | 3,4 | 2,8 | 3–6 | oker/krem sıva, basık kemer, ferforje, cumba |
| 2 | Neobarok kabartmalı apartman | 3,6 | 3,0 | 4–6 | kabartma pano, kartuşlu alınlık, cumba |
| 3 | Ahşap Kadıköy evi | 3,0 | 2,6 | 2–3 | ahşap kaplama, panjur, kiremit çatı ve saçak |
| 4 | Yığma tuğla ev | 3,2 | 2,7 | 2–4 | kemerli tuğla pencere, kiremit çatı |
| 5 | Otuzlar Art Deco apartmanı | 3,2 | 3,2 | 4–6 | fıstık yeşili/şeftali, yelpaze parmaklık, çekme kat |
| 6 | Altmışlar çıkmalı apartman | 3,0 | 3,6 | 5–7 | kat çıkması (erker), yatay pencere |
| 7 | Yetmişler kuşaklı apartman | 2,9 | 3,4 | 5–7 | bordo pencere altı kuşağı |
| 8 | Tuğla kaplamalı apartman | 2,9 | 3,2 | 5–7 | makine tuğlası kaplama, demir korkuluk |
| 9 | Seksenler balkonlu cadde apartmanı | 2,9 | 3,0 | 5–8 | her katta balkon, dükkân %85 |

Semt profilleri (`GRUP`): **yeldegirmeni** (Yeldeğirmeni, Rasimpaşa, Osmanağa), **carsi** (Kadıköy çarşısı, Söğütlüçeşme; dükkânlı cadde apartmanı ağır), **moda** (Moda, Caferağa; Art Deco ve neobarok daha sık).

## Mural binaları

Adresler Mural İstanbul festivalinin duvarları (bizevdeyokuz.com yürüyüş rehberi). Konumlar Google Haritalar'dan, taban planları OpenStreetMap'ten (`osm` yol kimliği). **Resimler özgündür:** gerçek eserler sanatçılarının telifli işleri olduğu için kopyalanmadı; aynı duvarlara Kadıköy temalı yeni resimler Higgsfield'da üretildi.

| Duvar | Adres | OSM | Kat | Tip | Resim |
|---|---|---|---|---|---|
| martisimit | Talimhane Sk. 2 | 695560278 | 6 | 7 | Martı ve simit |
| distopya | Talimhane Sk. 55 | 695624751 | 6 | 6 | Liman şehri (siyah-beyaz) |
| geometrik | Talimhane Sk. 5 | 695616995 | 7 | 7 | Geometrik soyut |
| ronesans | Reşitefendi Sk. 45 | 695616989 | 6 | 1 | Büst ve laleler |
| otel | Reşitefendi Sk. 12 | 1117412160 | 6 | 9 | Balıkçı ve lüfer |
| gemi | Tayyareci Sami Sk. 10 | 695616924 | 6 | 7 | Gemi ve hayvanlar (siyah-beyaz) |
| aile | Kırmızıkuşak Sk. 12 | 695616935 | 5 | 1 | Kübist aile |
| oturankadin | Kırmızıkuşak Sk. 17 | 695616920 | 6 | 6 | Kilimli oturan kadın |
| yagmur | Nakil Sk. 17 | 695616949 | 6 | 8 | Yağmura el açanlar |
| ikilik | İskele Sk. 58 (Ali İsmail Korkmaz Parkı yanı) | 695677691 | 7 | 7 | Güreşen devler |
| kaplan | Mühendis Sarı Ali Sk. 26 | 695699921 | 6 | 6 | Renkli kaplan |
| ruya | Karakolhane Cd. 83 | 695699914 | 6 | 9 | Bulutta fil |

- **Mural kenarı nasıl seçildi:** taban planının her kenarı için dışarıda komşu bina var mı ve önünde yol var mı bakıldı. Mural, komşusu olmayan (ya da alçak kaldığı) ve sokağa bakmayan en uzun kenara konur. Street View'dan yalnız binaların ön cepheleri ve kat sayıları doğrulandı; yan duvarların hepsi sokaktan görünmüyor, bu yüzden kenar seçimi ve kat sayısı yaklaşık.
- **Duvara oturma:** resim oranı korunur (genişlik/yükseklik 0,75), birinci katın üstünden çatıya 0,4 m kalana kadar, kenarın ortasına. Geniş duvarlarda iki yanda sağır sıva kalır.

## Doku hattı

- **Üretim:** Higgsfield `gpt_image_2_6`, `quality: high`, `resolution: 1k`. Cephe karoları 1:1 (11 görsel), muralar 2:3 (12 görsel); görsel başına 1,25 kredi, toplam 28,75 kredi.
- **Cephe karoları:** `docs/binalar.md`'deki ortak komut başı ("Seamless tileable building facade texture tile, perfectly flat orthographic front elevation … ONE window bay and ONE storey"). 10 numaralı karo sağır yan duvar (penceresiz sıva).
- **Mural komutu:** "Large street-art mural painted on the flat blind side wall of an apartment building, perfectly flat orthographic front view, the painting fills the entire frame edge to edge, no building edges, no sky, no ground, no windows, no text or signature, visible plaster texture under the paint. Subject: …". Sanatçı adı verilmedi.
- **Atlaslar:**
  - `assets/kadikoy/cephe.jpg`: `tools/binalar/cephe_atlas.ps1 <karo klasörü> assets/kadikoy` (4×4, 11 hücre dolu).
  - `assets/kadikoy/cephe_gece.jpg`: `tools/kadikoy/gece_maske.ps1 assets/kadikoy/cephe.jpg assets/kadikoy/cephe_gece.jpg`. Bu karolarda camın arkası açık renk perde olduğu için eski koyu cam araması çalışmaz; pencere dikdörtgenleri betikte karo başına elle verilir, perde parlaklığı korunur, demir korkuluk sönük kalır.
  - `assets/kadikoy/mural.jpg`: `tools/kadikoy/mural_atlas.ps1 <görsel klasörü> assets/kadikoy/mural.jpg`. 2048×2048, 4 sütun × 3 satır, hücre 512×682; görsel üstten ve alttan kırpılır, gerilmez. `KADIKOY.MURAL_UV(i)` hücrenin uv dikdörtgenini verir.

## Oyunda

- **Yükleme:** `index.html` `kadikoy.js`'i `data.js`'ten sonra yükler. Kadıköy tipleri `BTIP`'in sonuna eklenir (15-24); `hc` 16 kaydırılır, renkler 0-255'e çevrilir, doğal dokulu tipler (taş, ahşap, tuğla) `TASR`'ı alır.
- **Tip seçimi:** `binaTipi` en yakın semti `DISTRICTS` ve `KADIKOY.SEMT` arasından seçer; Kadıköy semtiyse ağırlıklar `KADIKOY.GRUP`'tan gelir. Anadolu yakasında başka semt profili olmadığı için Üsküdar'ın binaları da en yakın Kadıköy semtinin (Rasimpaşa: `yeldegirmeni`) profilini alır. `DISTRICTS`'e dokunulmadı, çünkü çevrimiçi semt hâkimiyetinin listesi o (sunucudaki semt tablosuyla aynı).
- **Semt adı:** `index.html`'deki `SEMT_ANADOLU` Kadıköy semtlerini ve Üsküdar, Harem, Selimiye, Haydarpaşa, Kuzguncuk, Bağlarbaşı, Altunizade, Koşuyolu, Acıbadem, Hasanpaşa'yı ekler. `SEMTLER` (`DISTRICTS` + `SEMT_ANADOLU`) semt adı göstergesinde, aramada ve ÇEVRİMİÇİ sekmesinde kullanılır (büyük harita `harita.js`'in kendi semt verisini kullanır). `mmo.js` bu semtleri güvenli bölge sayar: Anadolu yakasında çete çıkmaz, semt alınamaz. Yön tabelaları (`levhalar.js`) yalnız `DISTRICTS`'i gösterir.
- **Cephe malzemesi:** `cepheMalzeme` ikinci atlas çiftini (`KADIKOY.DOKU`) `cMap2` / `cEm2` olarak bağlar; 16 ve üstü hücreler oradan okunur (shader iki atlası da örnekler, `cK` ile seçer).
- **Mural binaları:** `makeBuilding` tabanı mural binasının OSM merkezini içeren binayı tanır (`kMural`); tipini ve kat sayısını `kadikoy.js`'ten alır, kırma çatı vermez. Boyalı kenar, oyunun tabanında orta noktası 4 m'den yakın ve paralel olan kenardır (`kMuralKenar`), `p.sagir` olarak saklanır. `buildBld` o kenarı dükkânsız, penceresiz sıva hücresiyle çizer ve önüne üçüncü malzemeyle (`R3.mmat`, `mural.jpg`) mural yüzeyini koyar; resim dışarıdan bakana ters dönmez. Cumba ve `donati.js`'in klima, tente ve cumbası bu kenara konmaz.

## Kaynaklar

- [Yeldeğirmeni – altkültür ve mahalle turu (haritalı), Biz Evde Yokuz](https://www.bizevdeyokuz.com/yeldegirmeni-kadikoy/)
- [İstanbul Anadolu yakasının ilk apartman semti Yeldeğirmeni (TRT Haber)](https://www.trthaber.com/videolar/istanbul-anadolu-yakasinin-ilk-apartman-semti-yeldegirmeni-39985.html)
- [Yeldeğirmeni geleneksel sivil binalarının yapısal sorunları (YÖK Açık Bilim)](https://acikbilim.yok.gov.tr/handle/20.500.12812/212549)
- [Kadıköy Yeldeğirmeni – Tevfik Tura Apartmanı koruma projesi (İTÜ)](https://polen.itu.edu.tr/items/f587ddae-852b-42dc-8764-a907e913a3ab)
- [Yeldeğirmeni semti mimarisinin tipomorfoloji yöntemiyle incelenmesi (İTÜ)](https://research.itu.edu.tr/en/studentTheses/kad%C4%B1k%C3%B6y-yelde%C4%9Firmeni-semti-mimarisinin-tipomorfoloji-y%C3%B6ntemiyle-i/)
- [İstanbul'un belleği: Yeldeğirmeni Mahallesi (Bilkent)](https://repository.bilkent.edu.tr/items/733d46b2-870f-40e7-9918-2e37c9d54d19/full)
- [Valpreda İtalyan Apartmanı (Listelist)](https://listelist.com/valpreda-italyan-apartmani/)
- [Mural Istanbul festivali (Time Out)](https://www.timeout.com/istanbul/art/mural-istanbul-festival)
- [Kadıköy duvarları renklendi (BirGün)](https://www.birgun.net/haber/kadikoy-duvarlari-renklendi-88256)
- Google Street View, Yeldeğirmeni sokakları (Mart 2023, Aralık 2024 görüntüleri)
- OpenStreetMap bina ve yol verisi (© OpenStreetMap katkıcıları, ODbL)
