# Ses planı: mimari, araç sesleri, konumsal ses ve ortam

Durum: **taslak, onay bekliyor.** Ekonomi fazlarından (Faz 2–8) bağımsız bir hattır: sunucuya, Supabase'e ve kayıt şemasına dokunmaz. İki iş başka hatlara bağlıdır:
- Motor sesinin devir ve vites bilgisi **sürüş fiziği planından** gelecek (aşağıda "Sürüş fiziğiyle sınır").
- Modül yapısı **mimari analizdeki** ES modülü ve derleme adımı kararına uyacak biçimde yazılır, ama o karara bağlı değildir.

Satır numaraları 2026-12-11 okumasıdır; kaymış olabilir, bölüm başlıkları (`// ====`) ve işlev adları esastır.

## Bugün olan

| Ne | Nerede | Nasıl çalışıyor |
|---|---|---|
| Ses bağlamı | `index.html` "oyun durumu, kayıt, ses": `AC`, `audio()` | Tek `AudioContext`, ilk tuş, dokunma ya da tıklamada açılır ve askıdaysa sürdürülür. |
| Kısa efektler | `tone(freqs,dur,type,vol)`, `noise(dur,vol)` | Her çağrı yeni düğümler kurar, doğrudan `destination`'a bağlanır. **96 `tone` + 46 `noise` çağrısı, 18 dosyada** (silahlar, ulasim, agircekim, mmo, yaris, sokak, keskin, makineli, yumruk, asker, barikat, istiklal, tunel, sinema, envanter, pazar, online, index.html). |
| Oyuncunun motoru | "sesler: motor, lastik, korna": `engineSound2()` | 4 osilatör → waveshaper → lowpass → compressor → `destination`. Vites, devir ve vites geçişi **ses kodunda** hesaplanıp araca yazılıyor (`c.gear`, `c.shiftT`, `c.rpmS`). |
| Lastik ve korna | aynı grafikte | Lastik: bandpass'tan geçen döngülü gürültü, şiddeti `c.skid`. Korna: iki testere dişi + doyum + bandpass; araç tipine göre ton. |
| Eski motor sesi | "ses: motor & siren": `engineSound()` | **Ölü kod**, hiçbir yerden çağrılmıyor. |
| Siren | `sirenSound()` | Tek üçgen osilatör, iki ton. Konumsuz: hangi polis aracı çalarsa çalsın ses aynı yerden gelir. Kovalamaca şarkısı çalarken susar. |
| Helikopter, tekne, paraşüt | `ulasim.js` "pervane ve motor sesi" | Sürekli ses yok; her 0,05–0,2 sn'de bir kısa `noise()`/`tone()` atılıyor. Mesafe elle hesaplanıyor (`1-d/180`). |
| Silah sesleri | `silahlar.js` `ses(D,d)` | Mesafeye göre elle kısılan `noise` + `tone`. Konum ve yön yok. |
| Radyo | "araç radyosu": `RADIO`, `STATIONS` | 4 istasyonluk üretken müzik; `setInterval(40 ms)` ile 0,18 sn önden planlanıyor. Kendi bus'ı var (hp → lp → compressor → `destination`). |
| Kovalamaca müziği | "kovalamaca müziği": `CHASE_SONG`, `CHASE_YT` | Önce yerel dosya (`HTMLAudioElement`), yoksa YouTube iframe'i. Web Audio grafiğine girmiyor; ses seviyesi elle (`a.volume`, `yt.setVolume`). Telifli şarkı depoda yok, olmayacak. |
| Sinema sahnesi | `sinema.js` `sesYukle`, `sesCal`, `muzikBasla` | Projede kayıtlı ses kullanan **tek** yer: `assets/sinema/` (seslendirme 6 dosya + 1,9 MB müzik, toplam 2,7 MB), `fetch` + `decodeAudioData`, gerektiğinde yüklenir. Müzik kameraya uzaklığa göre kısılıp süzülüyor (elle yapılmış "konumsal" ses). |
| Ses ayarı | yok | Ana ses, efekt ya da müzik ayarı yok; sessize alma yok. Menü sekmeleri `HOOK.tabs` ile ekleniyor (GÖRÜNTÜ: `bloom.js`); SES sekmesi yok. |
| Konumsal ses, Doppler, yankı | yok | `PannerNode`, `ConvolverNode` hiç kullanılmıyor. Trafik araçları, vapurlar ve yayalar ses çıkarmıyor. |

### Bulunan sorunlar

1. **Her şey `destination`'a bağlı.** Ana ses seviyesi, kategori ayarı ya da toplu kısma (menüde, sinemada) yapılamıyor; ani yüksek seslerde kırpılmaya karşı ana sınırlayıcı (limiter) yok.
2. **`noise()` her çağrıda yeni tampon üretiyor** ve `Math.random` ile dolduruyor: M16 saniyede ~10 kez `noise(0.07)` çağırır, bomba `noise(1.1)` ≈ 53.000 örnek. Ortak gürültü tamponu (`noiseBuf`) zaten var ama `noise()` onu kullanmıyor. Çöp toplayıcıya gereksiz yük.
3. **Ses kodu fizik durumu yazıyor.** Vites ve devir yalnız `engineSound2` içinde var; HUD, sürüş fiziği ya da bir devir göstergesi bu bilgiyi kullanamıyor. Sürüş fiziği vites eklerse iki ayrı vites hesabı olur.
4. **Arka plandaki sekme.** `AudioContext` askıya alınmıyor; radyo zamanlayıcısı (`setInterval`) arka planda 1 sn'ye yavaşlayınca planlama penceresi (0,18 sn) yetmez, dönüşte takılma ve üst üste binme olur.
5. **Ölü kod:** `engineSound()` ve onun `ENG` durumu.
6. **iOS sessiz anahtarı:** Safari'de Web Audio, telefon sessizdeyken susar; `navigator.audioSession.type='playback'` (Safari 17+) denenmemiş.

## İlkeler

1. **Tek bağlam, tek grafik.** Bütün sesler kategori bus'larından geçer, ana bus'ta sınırlayıcı vardır. İstisna: YouTube iframe'i (çapraz köken, grafiğe girmez) yalnız ayar çarpanını alır.
2. **Ses durumu üretmez, tüketir.** Ses modülü oyun nesnelerine yazmaz. Devir, vites, kayma, konum ve hız oyundan okunur ve tek bir uyarlayıcıdan (`ses/baglanti.js`) verilir.
3. **Bağımsız modül.** Çekirdek dosyalar oyunun global değişkenlerini (`player`, `MODE`, `R3`) okumaz. Bugün klasik betik olarak `window.SES` ad alanını kurar; ES modüllerine geçilince yalnız dışa aktarma satırları ve uyarlayıcı değişir.
4. **Kademeli göç.** `audio()`, `tone()`, `noise()` ve `AC` aynı imzayla kalır, yalnız iç yüzleri yeni çekirdeğe yönlenir. 140 çağrı noktası bir seferde değiştirilmez; konumsal olması gerekenler (silah, helikopter, siren) sırayla taşınır.
5. **Sentez yedek olarak kalır.** Kayıt tabanlı sesler gelse de sentez motoru silinmez: dosya yüklenmeden önce, yüklenemezse ve DÜŞÜK kalite kademesinde çalar.
6. **Telifli içerik depoya girmez.** Her ses dosyasının kaynağı ve lisansı `assets/ses/LISANS.md`'de yazılı olur.

## Mimari

```
                      ┌─ efekt   (tone/noise, silah, çarpma, arayüz dışı kısa sesler)
                      ├─ arac    (oyuncu motoru, lastik, korna)
 kaynaklar ──────────►├─ dunya   (konumsal: trafik, siren, helikopter, vapur)   ──► yanki gönderimi ─┐
                      ├─ ortam   (şehir uğultusu, deniz, martı, ezan)                                 │
                      ├─ radyo   (araç radyosu; araç içindeyken)                                      │
                      ├─ muzik   (kovalamaca, sinema müziği)                                          │
                      ├─ konusma (sinema seslendirmesi, ileride NPC)                                  │
                      └─ arayuz  (para, görev, menü tıkları)                                          │
                                   │                                     yanki (Convolver) ◄─────────┘
                                   ▼                                          │
                                  ana ─► DynamicsCompressor (sınırlayıcı) ─► destination
```

- Her bus bir `GainNode`; ayar menüsü bunların değerini yazar. `ana` sessize alma ve menüde/sinemada otomatik kısma (ducking) içindir.
- `arayuz` ayrı tutulur ki oyuncu dünya seslerini kısıp arayüz bildirimlerini duymaya devam edebilsin.
- Sinemada `radyo`, `ortam` ve `dunya` kısılır, `konusma` ve `muzik` açık kalır.

### Dosyalar

| Dosya | İçerik | Oyun globallerine bağlı mı |
|---|---|---|
| `ses/hesap.js` | Saf işlevler: desibel/kazanç, mesafe zayıflaması, Doppler oranı, devir → döngü karışım ağırlıkları, öncelik puanı | Hayır (Node'da test edilir) |
| `ses/cekirdek.js` | Bağlam, kilit açma, bus'lar, sınırlayıcı, ayarlar (cihaza kaydedilir), arka planda askıya alma, `tone`/`noise` yeni sürümü | Hayır |
| `ses/havuz.js` | Ses havuzu: en fazla etkin ses sayısı, öncelik, en uzak/en sessizi susturma, düğüm yeniden kullanımı | Hayır |
| `ses/konum.js` | Dinleyici, konumsal kaynak (`PannerNode` + mesafe süzgeci), elle Doppler | Hayır |
| `ses/arac.js` | Motor sesi: sentez (bugünkü `engineSound2`'nin taşınmış hali) ve kayıt tabanlı sürüm aynı arayüzle | Hayır |
| `ses/yanki.js` | Yankı bölgeleri, yapay darbe yanıtı (IR) üretimi, iki Convolver arasında geçiş | Hayır |
| `ses/ortam.js` | Ortam katmanları ve tek seferlik ortam sesleri | Hayır |
| `ses/yukle.js` | Dosya bildirimi (manifest) okuma, tembel yükleme, biçim seçimi | Hayır |
| `ses/baglanti.js` | **Tek uyarlayıcı:** her kare `player`, `MODE`, kamera, polisler, helikopterler, vapurlar ve semt bilgisini okuyup çekirdeğe verir; eski `audio/tone/noise/AC` adlarını kurar | Evet |
| `ses/ayar.js` | Menüde SES sekmesi (`HOOK.tabs`, GÖRÜNTÜ sekmesinin yanında) | Evet (menü) |

`sinema.js` içindeki yerel `SES` nesnesi (IIFE içinde, çakışma yok) okunabilirlik için `SAHNE_SES` olur ve `konusma`/`muzik` bus'larına bağlanır.

### Ses ayarları menüsü (SES sekmesi)

- Kaydırıcılar: Ana, Efekt, Araç, Dünya ve ortam, Radyo, Müzik, Konuşma. Seçenekler: sessiz, arka planda sustur (varsayılan açık), kovalamaca müziği açık/kapalı (bugünkü `CHASE.kapali` kovalamaca başına; bu kalıcı tercih olur).
- Ses kalitesi: OTOMATİK (görüntü kalitesi kademesini izler) / DÜŞÜK / YÜKSEK. Ses sayısı, HRTF ve yankı buna bağlı (aşağıda "Performans").
- Ayarlar cihaza kaydedilir (`localStorage`, GÖRÜNTÜ ayarı gibi), oyuncu kaydına değil.

## Araç sesleri

### Sürüş fiziğiyle sınır

Ses modülü her kare şu veriyi alır, kendisi hesaplamaz:

```
{ devir: 0..1 (rölanti..kesme), vites, gaz: 0..1, fren, yuk: -1..1 (motor freni..tam yük),
  hiz, kayma: 0..1 (lastik), vitesGecisi: bool, konum, hizVektoru, sinif: 'binek'|'spor'|'super'|'otobus'|'moto' }
```

Sürüş fiziği vites ve devri henüz üretmiyor. Geçiş adımı: bugünkü vites/devir hesabı `engineSound2`'den çıkarılıp `arac.js`'in yanında küçük bir **geçici** "aktarma hesabı" işlevine taşınır (araca yazmadan, kendi tablosunda). Sürüş fiziği vites eklediğinde o işlev silinir ve uyarlayıcı fizikten okur. Bu, ana oturumdaki sürüş planıyla birlikte karar verilecek bir arayüzdür.

### Sentez mi, kayıt mı

| | Bugünkü sentez | Devir bantlı döngüler (crossfade) | Granüler (AudioWorklet) |
|---|---|---|---|
| Nasıl | Osilatör + doyum + süzgeç | Her sınıf için 4–6 devirde, yüklü ve yüksüz kayıt döngüsü; araya `playbackRate` ile esneterek iki komşu döngü karıştırılır | Uzun bir devir taramasından küçük taneler seçilip üst üste bindirilir |
| Gerçekçilik | Düşük-orta, "oyuncak" tınısı | Yüksek (yarış oyunlarının çoğu bunu kullanır) | Yüksek, devir geçişleri en pürüzsüz |
| Dosya | 0 | Sınıf başına ~8–12 döngü ≈ 250–400 KB | Sınıf başına bir tarama ≈ 300–600 KB |
| İşlem yükü | Düşük | Düşük: ana iş parçacığında 2–4 `AudioBufferSourceNode` | Orta-yüksek: AudioWorklet, mobilde riskli |
| Kayıt zorluğu | Yok | Sabit devirlerde temiz, döngülenebilir kayıt gerekir | Kesintisiz bir devir taraması (dinamometre ya da güvenli yolda) |
| Araç çeşitliliği | Parametreyle sonsuz | Sınıf başına kayıt | Sınıf başına kayıt |

**Öneri:** devir bantlı döngüler. Önce bir sınıfta (binek) prototip yapılır, ayar menüsünden sentezle A/B karşılaştırılır; ses kalitesi beğenilirse diğer sınıflara geçilir. Granüler yöntem, döngü yöntemi yetmezse ikinci adım olarak ele alınır. Sentez DÜŞÜK kademede ve dosya yüklenene kadar çalar. Yük (gaz/motor freni) için iki ayrı döngü seti olması "gaz kesince" sesinin gerçekçi olmasını sağlar; ilk prototipte tek set ile başlanabilir.

Lastik sesi için kayıt (asfaltta kayma döngüsü, kayma şiddetine göre perde ve ses), korna için sınıf başına bir kayıt aynı yükleyiciyle gelir. Ek olarak: vites geçişinde kısa kesinti, rölantide titreşim, düşük hızda süspansiyon/çarpma sesleri (Rapier süspansiyonundan sıkışma hızı), çarpışma şiddetine göre metal sesi.

## Konumsal ses

- **Dinleyici** 3D kameradır (`R3.camera` konumu ve yönü; oyun koordinatı `(x, y)` → three `(x, z)`). 2D haritada dinleyici oyuncunun üstündedir. Oyuncunun kendi aracı konumsuz (`arac` bus'ı) kalır: kamera arkadayken araç zaten öndedir, panlamak dikkat dağıtır.
- **Kaynaklar:** polis sirenleri (her polis aracının kendi sireni; bugünkü tek global siren kalkar), trafik motorları, helikopter rotoru (kesik `noise` yerine sürekli döngü), vapur motoru ve düdüğü, tramvay zili (`istiklal.js`), silahlar ve patlamalar (bugünkü `silahlar.js` `ses(D,d)` mesafesi yerine konum).
- **Panlama:** `equalpower` varsayılan. `HRTF` yalnız YÜKSEK kademede ve en yakın 4 kaynakta (HRTF kaynak başına belirgin işlem yükü getirir; kulaklıksız farkı az).
- **Mesafe:** `distanceModel='inverse'`, kaynağa göre `refDistance` (siren 15 m, trafik 6 m, helikopter 30 m), `maxDistance` sınırı; ayrıca mesafeyle kapanan bir lowpass (hava emilimi: uzaktaki siren boğuk gelir).
- **Doppler:** Web Audio'nun yerleşik Doppler'i kaldırıldı. Göreli radyal hızdan elle hesaplanır (`ses/hesap.js`), `playbackRate`/`detune` ile uygulanır, ±%15 ile sınırlanır ve yumuşatılır (kare aralığı oynayınca titremesin). Siren ve geçen araçlarda en çok fark edilen etki budur.
- **Engelleme (sonraki adım):** kaynak ile dinleyici arasında bina varsa lowpass + kısma. Maske ızgarasında (`maske`, bit 4: kapalı alan) birkaç noktalık örnekleme ile ucuz yapılabilir; ilk sürümde yok.

## Ses havuzu ve öncelik

- Etkin ses tavanı: masaüstü 32, ORTA 20, DÜŞÜK/mobil 12 (sürekli ve tek seferlik birlikte).
- Öncelik puanı = kategori ağırlığı × duyulan seviye (mesafe sonrası). Sıra: oyuncu aracı ve arayüz > silah ve patlama > siren > helikopter > trafik > ortam tek seferlikleri.
- Trafik: yalnız en yakın N araç (masaüstü 6, mobil 2) ses alır, ucuz sentez sürümüyle (1 osilatör + süzgeç; ya da kayıt geldiyse tek döngü). Uzaktaki trafik tek bir "şehir uğultusu" katmanına karışır.
- Tavan dolunca en düşük puanlı ses 50 ms'de kısılarak susturulur; yeni ses ondan düşükse hiç başlamaz.
- Düğümler yeniden kullanılır: sürekli sesler (motor, siren, rotor) havuzdaki "yuvalara" bağlanır, araç uzaklaşınca yuva başka araca geçer.

## Ortam yankısı

- **Yapay IR:** darbe yanıtları dosya değil, açılışta üretilir (gürültü × üstel sönüm, bölgeye göre süre ve renk). Boyut maliyeti sıfır.
- **Bölgeler:**
  - dar sokak: ~0,4 sn, kısa yansıma;
  - köprü/viyadük altı (Galata Köprüsü alt katı, `viyadukler.js`, `kopruler.js` altları): ~1 sn;
  - tünel: ~2,5 sn, karanlık tını.

  Avrasya Tüneli bugün bir **geçiş ekranı** (`tunel.js`, `#tunel` katmanı), araç tünelde sürülmüyor. Yankı orada geçiş süresince uygulanır; ileride sürülebilir tünel gelirse aynı bölge kullanılır.
- **Bölge tespiti** 4 Hz'de bir: dinleyicinin üstünde güverte var mı (köprü/viyadük geometrisinden), çevresindeki bina yoğunluğu (maske ızgarası örneklemesi). Kare başına değil.
- **Geçiş:** iki Convolver, aralarında 0,5 sn karışım; aynı anda yalnız biri dolu çalışır. DÜŞÜK kademede yankı kapalı.
- Yankıya `dunya`, `arac` ve `efekt` gönderilir; `arayuz`, `radyo` ve `muzik` gönderilmez (radyo kabinin içinde).

## Ortam sesleri

| Katman | Ne zaman | Kaynak |
|---|---|---|
| Şehir uğultusu | Her zaman; semt yoğunluğu ve trafik sayısıyla | Kayıt döngüsü (2 katman: gündüz, gece) |
| Deniz ve rıhtım | Kıyıya yakınlık (`su()` örneklemesi) | Dalga döngüsü + konumsal iskele sesleri |
| Martılar | Gündüz, kıyıda; rastgele tek seferlik | 6–8 kısa kayıt, konumsal |
| Vapur düdüğü | Vapur iskeleden kalkarken, konumsal | 2 kayıt (bugün sinemada sentezle taklit ediliyor) |
| Gece | `DARK` yükselince: köpek, uzaktan siren, cırcır böceği | Kısa kayıtlar |
| Ezan | Vakitlerde, oyun saatine göre (`state.min`), cami konumlarından, camiler arası birkaç saniye kaymayla | Kayıt; **ayrı onay gerekir** (aşağıda) |
| Kalabalık | İstiklal, Eminönü, stat çevresi | Döngü, konumsal alan kaynağı |

Ortam sesleri araç içindeyken kabin süzgecinden (lowpass) geçer; cam açık/kapalı ileride eklenebilir.

## Kaynaklar, lisans ve boyut

**Kaynak sırası:**
1. **Kendi kaydımız.** Motor döngüleri için en iyi yol: sabit devirlerde (rölanti, 1500, 2500 … kesme) yüklü ve yüksüz kayıt, egzoz ve motor bölmesi iki mikrofon, OBD'den devir eşlemesi. Ortam (Eminönü, vapur, martı, ezan) şehirde kaydedilebilir; projenin yerel oluşu burada avantaj.
2. **CC0 ve ticari kullanıma açık paketler:** Freesound (yalnız CC0 süzgeciyle; CC-BY atıf ister, CC-BY-NC ticari kullanımı yasaklar, alınmaz), Sonniss GDC paketleri (telifsiz, atıfsız; lisans metni dosya başına kontrol edilir).
3. **Üretken sesler:** sinema seslendirmesi ve müziği zaten ElevenLabs ile üretildi (Higgsfield üzerinden). Efekt üretimi de mümkün; hizmetin kullanım şartları depoya ham dosya koymaya izin veriyor mu kontrol edilir.
4. **Alınmaz:** telifli müzik ve oyun ses kayıtları, lisansı belirsiz YouTube kesitleri. Pixabay gibi "ham dosya olarak yeniden dağıtım yasak" şartı olan kaynaklar, depo herkese açık olacaksa alınmaz.

Her dosya `assets/ses/LISANS.md`'ye satır olarak girer: dosya, kaynak bağlantısı, lisans, yazar, tarih, değişiklik.

**Biçim:** dağıtım için Ogg Opus (küçük, döngüye uygun) ve Safari yedeği AAC (`.m4a`); yükleyici `canPlayType` ile seçer. Döngü noktaları dosyada değil bildirimde (`loopStart`/`loopEnd`, örnek cinsinden) tutulur; böylece kodlayıcının başa eklediği dolgu döngüde tık yapmaz. Ham WAV kayıtları depoya girmez (ayrı arşiv). Tek biçimle (yalnız AAC) yetinmek ayrı bir karar olabilir.

**Boyut bütçesi (ilk sürüm):**

| Grup | Hedef | Ne zaman yüklenir |
|---|---|---|
| Açılışta zorunlu | **0 KB** (sentez çalar) | — |
| Binek motor seti | ≤ 400 KB | Oyuncu ilk araca binince |
| Diğer motor sınıfları (spor, süper, otobüs, moto) | ≤ 400 KB her biri | O sınıfa ilk binişte |
| Siren, korna, lastik, çarpma | ≤ 300 KB | Dünyaya girişten sonra boşta |
| Ortam katmanları | ≤ 1,2 MB | Dünyaya girişten sonra boşta, yakındaki semt önce |
| **Toplam** | **≤ 4 MB** (bugünkü sinema sesleri 2,7 MB hariç) | |

Yüklenemeyen dosya oyunu durdurmaz, sentez yedeği çalar; konsola hata yazmaz (duman testi konsol hatasını yakalar).

## Performans ve mobil

- **Kilitli bağlam:** bugünkü davranış (ilk etkileşimde `resume`) korunur ve `ses/cekirdek.js`'e taşınır. Bağlam açılmadan kurulan sesler sessizce sıraya girer. iOS'ta `navigator.audioSession.type='playback'` denenir (sessiz anahtarı).
- **Arka plan:** `visibilitychange` ile sekme gizlenince `AC.suspend()`, dönünce `resume()`; radyo planlayıcısı dönüşte saatini yeniden kurar.
- **Düğüm tasarrufu:** `noise()` ortak tamponu rastgele başlangıçla kullanır; `tone()` için tek gain + osilatör kurar (bugünkü gibi) ama havuz tavanına uyar; radyo bus'ı radyo kapalıyken düğüm kurmaz.
- **Kalite kademesine bağlama** (`kalite.js` DÜŞÜK / ORTA / YÜKSEK):

  | | DÜŞÜK | ORTA | YÜKSEK |
  |---|---|---|---|
  | Etkin ses tavanı | 12 | 20 | 32 |
  | Ses alan trafik aracı | 2 | 4 | 6 |
  | Panlama | equalpower | equalpower | en yakın 4'ü HRTF |
  | Yankı | kapalı | açık | açık |
  | Motor | sentez | kayıt | kayıt |
- **Ölçüm:** `docs/olcum/` tabanına ses açık/kapalı kare süresi karşılaştırması eklenir (masaüstü ve bir orta seviye telefon).

## Uygulama sırası

Her adım ayrı dalda ya da en azından ayrı commit'lerde; her biri onayla başlar.

| Adım | İçerik | Bağımlılık | Davranış değişir mi |
|---|---|---|---|
| **S1 · Ses çekirdeği** | `ses/hesap.js`, `cekirdek.js`, `baglanti.js`; bus'lar ve sınırlayıcı; `audio/tone/noise/AC` uyarlanır; motor, siren, radyo, sinema, kovalamaca bus'lara bağlanır; `noise()` ortak tampon; arka planda askıya alma; ölü `engineSound` silinir | Yok | Hayır (seviyeler aynı tutulur) |
| **S2 · Ses ayarları** | SES sekmesi, kaydırıcılar, sessiz, kalıcı kovalamaca müziği tercihi | S1 | Evet (yeni menü) |
| **S3 · Konumsal ses ve havuz** | `konum.js`, `havuz.js`; polis başına siren, helikopter rotoru döngüsü, silah sesleri konumla, vapur | S1 | Evet |
| **S4 · Trafik sesleri** | En yakın N trafik aracına ucuz motor sesi, Doppler | S3 | Evet |
| **S5 · Kayıt tabanlı motor (prototip)** | `yukle.js`, binek sınıfı döngüleri, A/B ayarı; vites/devir arayüzü | S1; sürüş fiziği planı (devir/vites); kayıtların elde edilmesi | Evet (A/B ile) |
| **S6 · Yankı bölgeleri** | `yanki.js`, sokak/köprü altı/tünel | S1 | Evet |
| **S7 · Ortam sesleri** | `ortam.js`, katmanlar ve tek seferlikler | S1, S3; kayıtlar | Evet |

S1 ve S2 kayıt gerektirmez ve hemen yapılabilir. S5 ve S7 kayıt kaynağı kararına bağlı.

## Testler

- **Hızlı (Node, `tools/test/ses.js`):** `ses/hesap.js` saf işlevleri.
  - mesafe zayıflaması: `refDistance` içinde 1, `maxDistance` ötesinde sabit;
  - Doppler: yaklaşan kaynakta oran > 1, uzaklaşanda < 1, sınırı aşmıyor;
  - devir → döngü ağırlıkları: toplam 1, komşu iki bant dışında 0;
  - öncelik: oyuncu aracı her zaman trafikten önde;
  - havuz: tavan aşılınca en düşük puanlı ses seçiliyor.
- **Duman testi (`tests/duman.spec.js`'e yeni test, mevcut testlere dokunulmaz):** "ses grafiği kurulur".
  - `page.keyboard.press` ile kullanıcı etkileşimi verilir;
  - tek `AudioContext` oluşturulduğu (`addInitScript` ile kurucu sayılır), durumunun `running` olduğu;
  - bus'ların hepsinin var ve `ana` → sınırlayıcı → `destination` zincirinin kurulu olduğu (`SES.durum()` grafiği tarif eder);
  - araca binince motor sesinin `arac` bus'ına bağlandığı;
  - hiçbir `tone/noise` çağrısının `destination`'a doğrudan bağlanmadığı;
  - konsol hatası olmadığı.
- **S3'ten sonra:** polis aracı yaklaşırken siren kaynağının kazancının arttığı, havuz tavanının aşılmadığı.
- **S5'ten sonra:** ses dosyası yüklenemezse sentezin çaldığı (dosya isteği engellenerek).

Ses kulakla değerlendirilir; testler yalnız grafiğin kurulduğunu ve kuralların bozulmadığını gösterir. Her adımın sonunda kısa bir ses kaydı (ekran kaydı) faz raporuna eklenir.

## Korunacaklar

`docs/korunacaklar.md`'deki davranışlara ek olarak ses tarafında: radyonun 4 istasyonu ve tuşları (R / Y, tıklama), kornanın aracın tipine göre tonu, polis aracında Q ile siren açma, kovalamaca müziğinin yerel dosya → YouTube sırası ve kapatma düğmesi, sinema sahnesinin seslendirmesi ve "arabadan gelen" müziği.

## Onay gereken kararlar

1. **Öncelik sırası:** önerilen S1 → S2 → S3 → S5 → S4 → S6 → S7 mi, yoksa motor sesi (S5) daha mı önce?
2. **Motor sesi yöntemi:** devir bantlı döngüler (öneri) mi, granüler mi, sentezi geliştirmek mi?
3. **Kayıt kaynağı:** kendi kaydımız mı (hangi araçlar, kim kaydedecek), CC0 paketleri mi, üretken ses mi; karışık mı?
4. **Ezan:** oyunda olsun mu, hangi biçimde (yalnız uzaktan, düşük seviyede, kapatılabilir), suç ve çatışma anlarında kısılsın mı. Kültürel hassasiyeti olan bir karar; ekip ve proje sahibi verir.
5. **Dosya biçimi:** Opus + AAC iki biçim mi, yalnız AAC mi.
6. **Boyut bütçesi:** toplam ≤ 4 MB (sinema hariç) uygun mu.
7. **Vites/devir arayüzü:** sürüş fiziği planıyla birlikte; geçici aktarma hesabının ses tarafında durması kabul mü.
8. **Modül yükleme:** mimari karar gelene kadar `ses/` dosyaları klasik betik olarak `index.html`'e eklenir (44.–50. betikler); ES modüllerine geçişte uyarlanır.
