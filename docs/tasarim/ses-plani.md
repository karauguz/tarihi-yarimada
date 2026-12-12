# Ses planı: mimari, araç sesleri, konumsal ses ve ortam

Durum: **S1–S7 uygulandı** (2026-12-11, dal `claude/ses-plani-8d1335`; S5 kullanıcı kararıyla öne alındı). Açık kalanlar: yapay zekâyla üretilecek canlı ortam sesleri (martı, köpek, kalabalık) ve ezan; ikisi de aşağıdaki onay gereken kararlara bağlı. Ekonomi fazlarından (Faz 2–8) bağımsız bir hattır: sunucuya, Supabase'e ve kayıt şemasına dokunmaz. İki iş başka hatlara bağlıdır:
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

1. **Tek bağlam, tek grafik.** Bütün sesler kategori bus'larından geçer, ana bus'ta sınırlayıcı vardır. İstisna: kovalamaca şarkısı (YouTube iframe'i çapraz köken olduğu için grafiğe giremez; yerel dosya da `HTMLAudioElement` olarak kalır, çünkü `MediaElementAudioSourceNode` ile öğenin `volume` değeri tarayıcıdan tarayıcıya farklı işliyor) yalnız `SES.kazanc('muzik')` çarpanını alır.
2. **Ses durumu üretmez, tüketir.** Ses modülü oyun nesnelerine yazmaz. Devir, vites, kayma, konum ve hız oyundan okunur ve tek bir uyarlayıcıdan (`ses/baglanti.js`) verilir.
3. **Bağımsız modül.** Çekirdek dosyalar oyunun global değişkenlerini (`player`, `MODE`, `R3`) okumaz. Bugün klasik betik olarak `window.SES` ad alanını kurar; ES modüllerine geçilince yalnız dışa aktarma satırları ve uyarlayıcı değişir.
4. **Kademeli göç.** `audio()`, `tone()`, `noise()` ve `AC` aynı imzayla kalır, yalnız iç yüzleri yeni çekirdeğe yönlenir. 140 çağrı noktası bir seferde değiştirilmez; konumsal olması gerekenler (silah, helikopter, siren) sırayla taşınır.
5. **Önce üret, sonra kaydet.** Sesler öncelikle kodla üretilir (fiziksel modelli sentez). Kodla iyi olmayan canlı sesler (martı, kalabalık) yapay zekâyla üretilir. Kayıt yalnız bu ikisinin doğru olmadığı yerde kullanılır (ezan). Böylece dosya boyutu küçük, lisans sorunu yok, her araç parametreyle ayrı seslendirilebilir.
6. **Telifli içerik depoya girmez.** Her ses dosyasının (üretilmiş olanlar dahil) kaynağı ve lisansı `assets/ses/LISANS.md`'de yazılı olur.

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
| `ses/arac.js` | Motor sesi: fiziksel model (oyuncu aracı), pişirilmiş döngüler (trafik, DÜŞÜK kademe) ve bugünkü `engineSound2` (yedek) aynı arayüzle | Hayır |
| `ses/arac-islemci.js` | Motor modelinin AudioWorklet işlemcisi | Hayır |
| `ses/yanki.js` | Yankı bölgeleri, yapay darbe yanıtı (IR) üretimi, iki Convolver arasında geçiş | Hayır |
| `ses/ortam.js` | Ortam katmanları ve tek seferlik ortam sesleri | Hayır |
| `ses/yukle.js` | Az sayıdaki ses dosyası için bildirim (manifest), tembel yükleme, biçim seçimi | Hayır |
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

### Yöntem: fiziksel modelli sentez

| | Bugünkü sentez | **Fiziksel model (öneri)** | Devir bantlı kayıt döngüleri | Granüler kayıt |
|---|---|---|---|---|
| Nasıl | Osilatör + doyum + süzgeç | Her silindirin ateşleme darbesi, egzoz manifoldu, toplayıcı ve ana boru için gecikme hatlı rezonatörler (waveguide), susturucu, emme ve mekanik gürültü | Her sınıf için 4–6 devirde, yüklü ve yüksüz kayıt döngüsü, komşu iki döngü `playbackRate` ile esnetilip karıştırılır | Uzun bir devir taramasından küçük taneler seçilip bindirilir |
| Gerçekçilik | Düşük-orta, "oyuncak" tınısı | Orta-yüksek; düzensiz ateşleme (V8 "gurultusu"), gaz kesince patlama, devir kesici doğal çıkar | Yüksek | Yüksek |
| Dosya | 0 | **0** (mobil için önceden pişirilmiş döngüler seçeneği ≈ 100–200 KB/sınıf) | ≈ 250–400 KB/sınıf | ≈ 300–600 KB/sınıf |
| İşlem yükü | Düşük | Orta: AudioWorklet, kaynak başına birkaç gecikme hattı (oyuncu aracı için yeterli, trafik için değil) | Düşük | Orta-yüksek |
| Kayıt gerekir mi | Hayır | **Hayır** | Evet, sabit devirlerde temiz kayıt | Evet, kesintisiz tarama |
| Araç çeşitliliği | Parametreyle | Parametreyle: silindir sayısı, ateşleme sırası, boru boyları, susturucu; her model ayrı ses | Kayıt başına | Kayıt başına |

**Öneri:** fiziksel model. Oyuncu aracı AudioWorklet'te gerçek zamanlı çalışır; her araç modeline (`MODELS`) bir motor tarifi eklenir (`{silindir, sira, banklar, manifold, boru, susturucu, emme, mekanik, kesme}`). Trafik araçları için aynı model önceden kısa döngülere pişirilir (`OfflineAudioContext`, açılışta ya da boşta, ya da dosya olarak) ve ucuz `AudioBufferSourceNode` ile çalınır; DÜŞÜK kademede oyuncu aracı da pişirilmiş döngüleri kullanır. Bugünkü sentez, AudioWorklet desteklenmeyen tarayıcıda yedek kalır.

Dinleme prototipi: `tools/ses/motor-deneme.html` (oyundan bağımsız; hazır motor tarifleri, kaydırıcılar, basit sürüş simülasyonu ve bugünkü sentezle A/B). Kayıt tabanlı yöntemler, prototip kulakla yetersiz bulunursa yeniden ele alınır.

Lastik (kayma: süzülmüş gürültü + kayma hızına bağlı perde; asfalt/parke taşı farkı), korna (iki ton, doyum) ve çarpışma (rezonans süzgeçli darbe, şiddete göre metal tınısı) da sentezle yapılır. Ek olarak: vites geçişinde ateşleme kesintisi, rölantide titreşim, süspansiyon sıkışma sesleri (Rapier'den sıkışma hızı).

## Konumsal ses

- **Dinleyici** 3D kameradır (`R3.camera` konumu ve yönü; oyun koordinatı `(x, y)` → three `(x, z)`). 2D haritada dinleyici oyuncunun üstündedir. Oyuncunun kendi aracı konumsuz (`arac` bus'ı) kalır: kamera arkadayken araç zaten öndedir, panlamak dikkat dağıtır.
- **Kaynaklar:** polis sirenleri (her polis aracının kendi sireni; bugünkü tek global siren kalkar), trafik motorları, helikopter rotoru (kesik `noise` yerine sürekli döngü), vapur motoru ve düdüğü, tramvay zili (`istiklal.js`), silahlar ve patlamalar (bugünkü `silahlar.js` `ses(D,d)` mesafesi yerine konum).
- **Panlama:** `equalpower` varsayılan. `HRTF` yalnız YÜKSEK kademede ve en yakın 4 kaynakta (HRTF kaynak başına belirgin işlem yükü getirir; kulaklıksız farkı az).
- **Mesafe:** `distanceModel='inverse'`, kaynağa göre `refDistance` (siren 15 m, trafik 6 m, helikopter 30 m), `maxDistance` sınırı; ayrıca mesafeyle kapanan bir lowpass (hava emilimi: uzaktaki siren boğuk gelir).
- **Doppler:** Web Audio'nun yerleşik Doppler'i kaldırıldı. Göreli radyal hızdan elle hesaplanır (`ses/hesap.js`), `playbackRate`/`detune` ile uygulanır, ±%15 ile sınırlanır ve yumuşatılır (kare aralığı oynayınca titremesin). Siren ve geçen araçlarda en çok fark edilen etki budur.
- **Engelleme:** kaynak ile dinleyici arasında bina varsa lowpass + kısma. Uygulandı (aşağıda "Engelleme sonucu"); maske yerine çarpışma ızgarası örneklenir, çünkü binalar orada dolu çokgendir.

## Ses havuzu ve öncelik

- Etkin ses tavanı: masaüstü 32, ORTA 20, DÜŞÜK/mobil 12 (sürekli ve tek seferlik birlikte).
- Öncelik puanı = kategori ağırlığı × duyulan seviye (mesafe sonrası). Sıra: oyuncu aracı ve arayüz > silah ve patlama > siren > helikopter > trafik > ortam tek seferlikleri.
- Trafik: yalnız en yakın N araç (masaüstü 6, mobil 2) ses alır, kendi motor tarifinden pişirilmiş tek döngüyle (devre göre `playbackRate`). Uzaktaki trafik tek bir "şehir uğultusu" katmanına karışır.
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
| Şehir uğultusu | Her zaman; semt yoğunluğu ve trafik sayısıyla | Sentez: süzülmüş gürültü katmanları + uzak trafik (pişirilmiş motor döngüleri) |
| Rüzgâr | Yükseklik, hız, köprü üstü | Sentez |
| Deniz ve rıhtım | Kıyıya yakınlık (`su()` örneklemesi) | Sentez: dalga zarfı ile şekillenen gürültü; iskele gıcırtısı üretilir |
| Martılar | Gündüz, kıyıda; rastgele tek seferlik | Yapay zekâ ile üretim, 6–8 kısa ses, konumsal |
| Vapur düdüğü | Vapur iskeleden kalkarken, konumsal | Sentez (birkaç harmonikli düşük ton + boru rezonansı; sinemadaki taklidin gelişmişi) |
| Gece | `DARK` yükselince: köpek, uzaktan siren, cırcır böceği | Cırcır ve siren sentez; köpek yapay zekâ ile |
| Ezan | Vakitlerde, oyun saatine göre (`state.min`), cami konumlarından (`data.js` `camiKilise`), camiler arası birkaç saniye kaymayla | **Yalnız gerçek kayıt** (izinli ya da kendi kaydımız); sentezlenmez, yapay zekâyla üretilmez. **Ayrı onay gerekir** (aşağıda) |
| Kalabalık | İstiklal, Eminönü, stat çevresi | Yapay zekâ ile üretilmiş döngü, konumsal alan kaynağı |

Ortam sesleri araç içindeyken kabin süzgecinden (lowpass) geçer; cam açık/kapalı ileride eklenebilir.

## Kaynaklar, lisans ve boyut

**Kaynak sırası:**
1. **Kodla üretim (sentez).** Motor, lastik, korna, siren, rüzgâr, deniz, şehir uğultusu, vapur düdüğü, çarpışma, silah. Dosya yok, lisans yok.
2. **Yapay zekâ ile üretim.** Sentezle inandırıcı olmayan canlı sesler: martı, köpek, kalabalık, ileride NPC sesleri. Sinema seslendirmesi ve müziği zaten ElevenLabs ile üretildi (Higgsfield üzerinden). Efekt üretiminin Higgsfield'da olup olmadığı ve kullanım şartlarının dosyaları herkese açık depoya koymaya izin verip vermediği kontrol edilir (henüz doğrulanmadı).
3. **Kayıt.** Yalnız ilk ikisinin uygun olmadığı yerde: ezan (kendi kaydımız ya da izinli kayıt). Gerekirse CC0 kaynaklar: Freesound (yalnız CC0 süzgeciyle; CC-BY atıf ister, CC-BY-NC ticari kullanımı yasaklar, alınmaz), Sonniss GDC paketleri.
4. **Alınmaz:** telifli müzik ve oyun ses kayıtları, lisansı belirsiz YouTube kesitleri. Pixabay gibi "ham dosya olarak yeniden dağıtım yasak" şartı olan kaynaklar, depo herkese açık olacaksa alınmaz.

Her dosya `assets/ses/LISANS.md`'ye satır olarak girer: dosya, kaynak bağlantısı, lisans, yazar, tarih, değişiklik.

**Biçim** (yalnız dosya olarak gelen sesler için): Ogg Opus ve Safari yedeği AAC (`.m4a`); yükleyici `canPlayType` ile seçer. Döngü noktaları dosyada değil bildirimde (`loopStart`/`loopEnd`, örnek cinsinden) tutulur; böylece kodlayıcının başa eklediği dolgu döngüde tık yapmaz. Dosya sayısı az kalacağı için tek biçimle (yalnız AAC) yetinmek de mümkün.

**Boyut bütçesi (ilk sürüm):**

| Grup | Hedef | Ne zaman yüklenir |
|---|---|---|
| Açılışta zorunlu | **0 KB** | — |
| Motor, lastik, korna, siren, çarpma, rüzgâr, deniz, uğultu | **0 KB** (sentez; pişirilmiş döngüler bellekte üretilir) | — |
| Yapay zekâ ile üretilmiş canlı sesler (martı, köpek, kalabalık) | ≤ 600 KB | Dünyaya girişten sonra boşta |
| Ezan (onaylanırsa) | ≤ 600 KB | Vakitten önce boşta |
| **Toplam** | **≤ 1,5 MB** (bugünkü sinema sesleri 2,7 MB hariç) | |

Yüklenemeyen dosya oyunu durdurmaz, o ses çalmaz; konsola hata yazmaz (duman testi konsol hatasını yakalar).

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
  | Oyuncu motoru | pişirilmiş döngüler | fiziksel model (AudioWorklet) | fiziksel model (AudioWorklet) |
  | Engelleme | kapalı | açık | açık |
- **Ölçüm:** `docs/olcum/` tabanına ses açık/kapalı kare süresi karşılaştırması eklenir (masaüstü ve bir orta seviye telefon). Masaüstü yapıldı (`docs/olcum/ses-2026-12.md`, `tools/olcum/ses-olcum.js`): ses karesi her kademede p95 0,1 ms, açık ve kapalı kare süresi farkı ölçüm oynamasından küçük, serbest döngü 120 Hz'de kaldı. Telefon ölçümü cihaz bekliyor.

## Uygulama sırası

Her adım ayrı dalda ya da en azından ayrı commit'lerde; her biri onayla başlar.

| Adım | İçerik | Bağımlılık | Davranış değişir mi |
|---|---|---|---|
| **S1 · Ses çekirdeği** | `ses/hesap.js`, `cekirdek.js`, `baglanti.js`; bus'lar ve sınırlayıcı; `audio/tone/noise/AC` uyarlanır; motor, siren, radyo, sinema, kovalamaca bus'lara bağlanır; `noise()` ortak tampon; arka planda askıya alma; ölü `engineSound` silinir | Yok | Hayır (seviyeler aynı tutulur) |
| **S2 · Ses ayarları** | SES sekmesi, kaydırıcılar, sessiz, kalıcı kovalamaca müziği tercihi | S1 | Evet (yeni menü) |
| **S3 · Konumsal ses ve havuz** | `konum.js`, `havuz.js`; polis başına siren, helikopter rotoru döngüsü, silah sesleri konumla, vapur | S1 | Evet |
| **S4 · Trafik sesleri** | En yakın N trafik aracına ucuz motor sesi, Doppler | S3 | Evet |
| **S5 · Fiziksel motor modeli** | Prototip (`tools/ses/motor-deneme.html`) kulakla onaylanınca: işlemci `ses/arac-islemci.js`'e taşınır, `MODELS`'e motor tarifleri, trafik için pişirme, oyunda A/B ayarı; vites/devir arayüzü | S1; sürüş fiziği planı (devir/vites) | Evet (A/B ile) |
| **S6 · Yankı bölgeleri** | `yanki.js`, sokak/köprü altı/tünel | S1 | Evet |
| **S7 · Ortam sesleri** | `ortam.js`, sentez katmanları; sonra üretilmiş canlı sesler | S1, S3; martı/kalabalık için üretim | Evet |

S7'nin üretilmiş ses kısmı ve ezan dışında hiçbir adım dosya gerektirmez.

**S1 sonucu (2026-12-11):** `ses/hesap.js`, `ses/cekirdek.js`, `ses/baglanti.js` ana betikten önce yüklenir. Eski `AC/audio/tone/noise` adları aynı imzayla çalışır; hoparlöre yalnız ana sınırlayıcı bağlı. Sınırlayıcı eşiğin (-1 dB) altında seviyeyi değiştirmez (DynamicsCompressor'ın kendiliğinden eklediği yükseltme telafi kazancıyla geri alınır). Tasarımdan farklar: `ses/konum.js`, `havuz.js` vb. sonraki adımlarda; uyarlayıcı (`baglanti.js`) bu adımda yalnız eski adları kurar, motor/siren/radyo kodu `index.html`'de kalıp bus'a bağlandı (taşınması S3/S5'te). Ayarlar bellekte tutulur, kalıcı kayıt ve menü S2'de.

**S5 sonucu (2026-12-11, kullanıcı kararıyla S2–S4'ten önce):** fiziksel model `ses/arac-islemci.js` (AudioWorklet, işlemci adı `arac-motoru`), tarifler `ses/motor-tarifleri.js` (18 tarif, 24 araç modelinin her biri bağlı; Tokk için elektrik kipi), yönetici `ses/arac.js` (`SES.arac.guncelle/durum`). `engineSound2` her karede aracın modelini, devir oranını (0 rölanti .. 1 vites noktası) ve gazı verir; model hazırsa sentezin motor kısmı susar, lastik ve korna sentezde kalır. Yedek: model yüklenene kadar, AudioWorklet yoksa ya da `SES.ayarla({motorModeli:false})` ile bugünkü sentez çalar. Vites/devir: sürüş fiziği (`surus.js`, sürüş dalları) `aracDurum(c)` ile vites ve devri 120 Hz adımda üretiyor; `engineSound2` bu işlev varsa `devirOrani`, `ileri` ve `gaz`/`vitesGecisi`'ni okur, yoksa (dallar birleşene kadar bu dalda) geçici hesaba düşer. Dallar birleşince geçici hesap ve aracın üstüne `c.gear/c.shiftT/c.rpmS` yazımı kaldırılabilir. Henüz yapılmayanlar: trafik araçları için pişirilmiş döngüler (S4), DÜŞÜK kademede pişirilmiş döngüyle çalma, oyunda dinleme yeri (kabin kamerası yok; şimdilik hep dışarıda).

**S2 sonucu (2026-12-11):** `ses/ayar.js` menüye SES sekmesini ekler: dokuz bus için kaydırıcı, sessiz, arka planda sustur, kovalamaca müziği ve fiziksel motor modeli düğmeleri. Ayarlar cihaza kaydedilir (`localStorage`, `istanbulmaca_ses`), oyuncu kaydına değil. Tasarımdan fark: ses kalitesi seçimi ayrı bir düğme değil, görüntü kalitesi kademesini (`KALITE.etkin()`) izler.

**S3 sonucu (2026-12-11):** `ses/konum.js` dinleyiciyi (3D'de kamera), konumlu kaynağı (`Kaynak`: hava emilimi süzgeci + `PannerNode`, elle Doppler ±%15) ve konumlu tek seferlik sesi kurar. Konumlu olanlar: her polis aracının kendi sireni (en yakın 1–3), helikopter pervanesi (sürekli döngü, kesik gürültü kalktı), vapur uğultusu ve kalkış düdüğü, polis ve çete atışları, bomba, tramvay zili. Ölçüm: 150 m'deki siren 10 m'dekinin ≈0,1 katı; Doppler yaklaşırken 1,14, uzaklaşırken 0,88. Tasarımdan fark: ayrı `havuz.js` yok; tavanlar kalite kademesine göre `SES_HESAP.sesTavani` içinde, seçim `enOnemliler` ile, her ses türü kendi yuvalarını yeniden kullanır.

**S4 sonucu (2026-12-11):** `ses/trafik.js` her motor tarifinden bir kez, OfflineAudioContext'te 1 sn'lik döngü pişirir (orta devir, orta gaz; uçlar 0,12 sn çapraz geçişle birleşir, tık yok). Oyuncunun 90 m çevresindeki hareketli araçlardan en yakın 2/4/6'sı (kademeye göre) bu döngüyü konumlu çalar; devir hızdan kestirilir, `playbackRate` = devir oranı × Doppler. Duran araç ses almaz. Ölçüm: dört yakın araçla `dunya` bus'ında RMS ≈0,03. DÜŞÜK kademede (az bellekli ya da az çekirdekli dokunmatik cihaz) oyuncu motoru da gerçek zamanlı model yerine aynı pişirilmiş döngüyle çalar (`SES_HESAP.sesTavani(0).motor = 'pismis'`); ORTA ve YÜKSEK'te fiziksel model (V12'nin işlemci yükü gerçek zamanın %1,4'ü).

**S6 sonucu (2026-12-11):** `ses/yanki.js` üç bölgenin darbe yanıtını açılışta üretir (sokak 0,45 sn, viyadük altı 1,1 sn, tünel 2,6 sn) ve iki Convolver arasında geçer; `dunya`, `arac`, `efekt` yankıya gönderilir. Bölge 4 Hz'de seçilir (`yankiBolgesi()`): Avrasya Tüneli geçişi → tünel; viyadük güvertesi başın 3–30 m üstündeyse → viyadük altı; 8 yöne 18 m'ye kadar çarpışma ızgarasına yoklama, karşılıklı iki yön de kapalı en az iki eksen varsa → dar sokak (şiddet eksen sayısıyla). Yoklama 0,006 ms. DÜŞÜK kademede yankı kapalı. Köprüler (sonradan eklendi): oyuncu suda iken (tekne, jet ski, yüzme; `ULASIM.U.arac.tur`) köprü güvertesi (`KOPRUH`, Galata Köprüsü dahil) başın 3–30 m üstündeyse de viyadük altı yankısı çalar. Karada `hAt` güverteyi zemin saydığı için köprü altında yürünmez; Galata'nın alt kat lokantaları görseldir, oyuncu oraya çıkamaz, önündeki suda yankı duyulur.

**S7 sonucu (2026-12-11, sentez kısmı):** `ses/ortam.js` dört katmanı koddan üretir: şehir uğultusu, rüzgâr, deniz (dalga zarfıyla), gece cırcır böceği; araçtayken (motosiklet dışında) kabin süzgecinden geçer. Şiddetler 2 Hz'de hesaplanır (`ortamSesi()`): deniz, oyuncunun çevresinde üç halkada 24 noktanın su payı; şehir karada ve gündüz daha güçlü; rüzgâr denizde ve yükseklikte; cırcır `DARK` ile ve kıyıdan uzakta. Martı, köpek, kalabalık (yapay zekâyla üretim, hizmet seçimi bekliyor) ve ezan (ekip kararı) yok.

**Devir ve lastik düzeltmesi (2026-12-11, oyun denemesinden):** geçici vites hesabı büyütme ve küçültmede aynı eşiği kullanıyordu; gaz bırakıp yavaşlarken her vites küçültmede devir kırmızı çizgiye sıçrıyordu (ölçüm: 4400 → 6400 d/dk). Yerine `engineSound2` içinde basit bir otomatik şanzıman: her vitesin kırmızı çizgi hızı, devir = hız / o hız; büyütme gaza göre (tam gazda 0,92, gazsız 0,62), küçültme 0,3'ün altında, tam gazda kickdown, vites değişince 0,5 sn bekleme; devir zamana göre yumuşar (kare hızından bağımsız). Motor modeline giden gaz 50 ms'de oturur (klavyede gaz 0/1 anlık). (Sonra `ses/hesap.js`'e taşındı ve sürüş dalı birleşince de kaldı; aşağıda "Sürüş dalı birleşmesi".) Lastik: eski ses tek dar bantlı gürültüydü, perdesi kayma ve sinüsle kayıyordu (ıslık gibi). Yerine `ses/lastik.js`: titreşen perde (± %4, ≈ 9 Hz) ve çırpınan genlikle (≈ 28 Hz) iki osilatörlü cıyaklama, geniş bant sürtünme hışırtısı, patinajda alçak gürleme; tür `skidTick`'ten (`c.skidTur`: fren, kayma, el, patinaj), karışım `lastikKarisimi()` (`ses/hesap.js`). Asfalt/parke taşı farkı sonradan eklendi (aşağıda "Zemine göre lastik sesi").

**Vites aralıkları (2026-12-11, ikinci oyun denemesinden):** devir sıçraması düzeldikten sonra vitesler çok sık değişiyordu. Oyunda araçlar gerçeğinden ≈ 2,5 kat hızlı ivmelenir (Egeya 10 sn'de son hıza), gerçek oranlara göre dizilmiş vitesler her 1,3–1,7 sn'de (Lambordana'da 0,7 sn'de) değişiyordu, orta vitesler baştakilerden bile kısaydı. Şanzıman `ses/hesap.js`'e taşındı (`vitesOranlari`, `vitesAdimi`; Node'da sınanır):
- vites dizisi aracın kendi tam gaz hız-zaman eğrisinden (`IVME`, `GUC`) kurulur: ikinci vitesten sonra her vites bir öncekinden 1,4 kat uzun, birinci vites ikinciden 1,3 kat uzun (yoksa 1→2'de devir 0,4'e çöker), en kısa vites en az 1,3 sn; sığmazsa vites sayısı azalır (en az 3). Sonuç: Egeya 4 vites (2,2 / 1,7 / 2,4 sn, sonra son vites), Şahinci 5, STC-61 ve süper arabalar 3; büyütmeden sonra devir ≈ 0,55, 0,65, 0,8;
- büyütme eşiği anlık tuşa değil yumuşatılmış gaza bakar (basınca 0,35 sn, bırakınca 0,9 sn): tam gazda 0,92, gazsızda 0,56, arada gazın karesiyle; küçültme 0,26'nın altında (büyütme eşiğinin altında kalır, vites avı yok), kickdown yalnız gaz uzun süre tam basılıyken ve devir çok düşükse; her değişimden sonra 1 sn bekleme;
- simülasyon: gaza 0,5–3 sn aralıklarla basıp bırakınca 40 sn'de yalnız 2–3 değişim (vitesler bir kez büyür), sabit hızda giderken hiç değişim yok.
Duman testindeki "motor devri" testinin aracı rastgele park araçtan Egeya'ya sabitlendi: vites sayısı artık araca bağlı, rastgele 3 vitesli bir araç 0,75 azami hızda ikinci viteste kalır ve testin "üst viteste" ön koşulu şansa kalırdı. İddialar değişmedi.

**Zemine göre lastik sesi (2026-12-11):** aracın altındaki malzeme zemin dokusunun kendi katmanlarından sorulur (`zeminTuru()`, `ses/baglanti.js`): döşemenin Path2D'leri üstünde `ZEMIN.malzeme` (zemin.js) ile, çizim sırasının tersinden ilk tutan katman; sonuç asfalt, beton, kilit taşı, meydan taşı, Arnavut kaldırımı ya da çim. Ekranda görülen malzemeyle birebir aynı; Büyük Hendek gibi araca açık taş caddeler de taş çıkar. Sorgu ≈ 0,03 ms, 1,5 m ve 0,1 sn önbellekli; viyadük katında ve köprü güvertesinde asfalt. Ses (`ses/hesap.js` `ZEMIN_LASTIK`, `yuvarlanma`; `ses/lastik.js`):
- kayma karışımı zemine göre: taşta cıyaklama kısık (Arnavut'ta 0,4 kat), gürleme ve hışırtı fazla (lastik taşta sürekli tutup kayamaz); çimde cıyaklama yok; asfaltta eskisinin aynısı;
- kaymadan giderken yuvarlanma: tümsekli alçak uğultu (bant geçiren 70 + 4,5·hız Hz, genliği yumuşak rastgele, tümsek sıklığı hızla) ve seyrek taş darbeleri (≈ 1,1 kHz, sıklık hızla orantılı); Arnavut > meydan taşı > kilit taşı > beton, asfaltta yok (motor modelinin kendi yol sesi var); yürüme hızının altında duyulmaz, tıkırtı yavaşta belirgin, hızda uğultuya karışır; zemin değişimi 0,15 sn'de oturur.
- seviye (ölçüm, arac bus'ı RMS): Arnavut kaldırımında 12–25 m/sn'de asfaltta tam kaymanın ≈ %40'ı (-8 dB); meydan taşı Arnavut'un ≈ %80'i, kilit taşı ≈ %40'ı. İlk kurulan seviye (dar bantlı gürültünün düşük gücü hesaba katılmadan) duyulmayacak kadar kısıktı; yeni duman testi yakaladı.

**Sürüş dalı birleşmesi ve kayma açısından lastik sesi (2026-12-11):** sürüş dalı (`surus.js`, yeni ağırlıklı model `?surus=yeni`, sürüş paneli) kullanıcının isteğiyle ses dalına birleştirildi. `aracDurum` artık var; motor sesi ondan yalnız hızı ve gazı okur. Devir ve vites sesin kendi şanzımanından gelir (`vitesOranlari`, `vitesAdimi`; kullanıcı oyunda denedi ve onayladı). `surus.js`'teki hıza bağlı şanzımanın alt vitesleri kısa, büyütmesi gecikmesiz; sesin vites sorununu (çok sık değişen vites) yeniden getirirdi. O şanzıman yalnız gösterge ve panel içindir; sürüşü etkilemez. Yeni modelde lastik sesi kayma açısından gelir: `aracDurum.kaymaOn`/`kaymaArka` (derece) ve lastik tepe açısı (`SURUS.yeni.lastik.tepeAci`, 8°), hesap `kaymaSesi()` (`ses/hesap.js`). Ölçüm (`tools/surus/olcum.js` fiziğiyle, Egeya ve Porşa): sert virajda ön lastik direksiyon sınırıyla tam tepe açısında durur (8°), arka savrulmada 11–21°, el freninde 90°'ye kadar çıkar; şerit değiştirmede açılar tepenin altında kalır. Buna göre:
- ön lastik tepe açısının 0,85 katında başlar, 1,85 katında tam olur, en çok 0,8: sınırdaki her sert virajda yalnız hafif bir ses (≈ 0,12)
- arka lastik tepe açısının 0,9 katında başlar, 1,9 katında tam olur: savrulma asıl cıyaklamadır
- 2 m/sn'nin altında ses yok, 6 m/sn'de tam (park hızında açı büyük olsa da)
- fren kilidi, el freni ve patinaj `skidTick`'ten gelir; ikisinden güçlü olan çalar
- eski modelde (`model: 'eski'`) `skidTick`'in değeri olduğu gibi geçer

Lastik izi (`skidTick`) sürüş dalının eşiklerinde kalır (arka 1,15, ön 1,3 kat; `SURUS.yeni.iz`): ses izden önce başlar, gerçekte de lastik iz bırakmadan cıyaklar.

**İkinci birleşme: tek şanzıman (2026-12-11):** sürüş dalı sesin şanzımanını aynı algoritma ve sabitlerle `surus.js`'e taşıdı (`SURUS.sanziman`, `vitesDizisi`, `sanziman`; 120 Hz fizik adımında) ve sürüşün tek şanzımanı yaptı; yeni modelde vites atarken çekiş 0,15 sn yarıya iner. Sürüş dalı ikinci kez birleştirildi (hasar ve devrilme dahil). Motor sesi artık devri ve vitesi `aracDurum`'dan okur: `devirOrani` sözleşmesi 0 rölanti, 1 kesme; sentez rölantiyi 0,08'de beklediği için taban sesin tarafında geri eklenir (`SURUS.sanziman.taban`). Vites atarken (`vitesGecisi`) motor modeline gaz 0 gider. `ses/hesap.js`'teki `vitesOranlari`/`vitesAdimi` oyunda kullanılmaz, Node testleriyle kalır. Motor devri tarayıcı testi şanzıman adımını (`sanziman`) kendisi çağırır; eşikleri değişmedi. Yukarıdaki "Sürüş dalı birleşmesi" paragrafında sesin kendi şanzımanını koruma gerekçesi bu birleşmeyle ortadan kalktı.

**Engelleme sonucu (2026-12-11):** her konumlu kaynakta (`SES.konum.Kaynak`: siren, pervane, vapur, trafik, tek seferlikler) hava süzgecinden sonra bir engel kazancı var. Kaynak başına 5 Hz'de dinleyici ile kaynak arasındaki doğru sorulur (`engelPayi()`, `ses/baglanti.js`): en çok 32 noktada çarpışma ızgarası (`pushCircle`, binalar dolu çokgen/kutu) yoklanır, bina içinde kalan uzunluğun 12 m'si tam engel sayılır; uçlardaki 3 m sayılmaz, doğru o noktada yerden 18 m'den yüksekse (helikopter, viyadük) bina aşılmış sayılır (ızgarada bina yüksekliği yok, kestirim). Etki (`engelEtkisi()`, `ses/hesap.js`): kesim 20 kHz'den 700 Hz'e logaritmik iner, kazanç en çok ≈ -7 dB düşer; hava emilimiyle birlikte düşük olan kesim uygulanır, geçişler 0,1 sn'de yumuşar. Sorgu 0,008 ms. DÜŞÜK kademede kapalı. Bilinen sınır: bina yüksekliği bilinmediği için alçak bir yapının üstünden gelen ses de boğuk gelir; kırınım (köşeden dolaşan ses) yok.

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
- **S5'ten sonra:** AudioWorklet yoksa bugünkü sentezin çaldığı; motor işlemcisinin sessiz/patlak (NaN, kırpılma) çıktı vermediği (`OfflineAudioContext` ile birkaç saniye üretip tepe ve RMS ölçülür); her araç modelinin bir motor tarifi olduğu.

Ses kulakla değerlendirilir; testler yalnız grafiğin kurulduğunu ve kuralların bozulmadığını gösterir. Her adımın sonunda kısa bir ses kaydı (ekran kaydı) faz raporuna eklenir.

## Korunacaklar

`docs/korunacaklar.md`'deki davranışlara ek olarak ses tarafında: radyonun 4 istasyonu ve tuşları (R / Y, tıklama), kornanın aracın tipine göre tonu, polis aracında Q ile siren açma, kovalamaca müziğinin yerel dosya → YouTube sırası ve kapatma düğmesi, sinema sahnesinin seslendirmesi ve "arabadan gelen" müziği.

## Onay gereken kararlar

1. ~~**Öncelik sırası**~~ — karar verildi: S1 → S5 → S2 → S3 → S4 → S6 → S7 (motor sesi öne alındı).
2. ~~**Motor sesi yöntemi**~~ — karar verildi: fiziksel model (Model 2), prototipte kulakla seçildi.
3. **Kaynak sırası:** sentez → yapay zekâ ile üretim → kayıt (yalnız ezan) sırası kabul mü; yapay zekâ ile üretim için hangi hizmet.
4. **Ezan:** oyunda olsun mu, hangi biçimde (yalnız uzaktan, düşük seviyede, kapatılabilir), suç ve çatışma anlarında kısılsın mı. Kültürel hassasiyeti olan bir karar; ekip ve proje sahibi verir.
5. **Dosya biçimi:** Opus + AAC iki biçim mi, yalnız AAC mi (az dosya olacağı için yalnız AAC yeterli olabilir).
6. **Boyut bütçesi:** toplam ≤ 1,5 MB (sinema hariç) uygun mu.
7. ~~**Vites/devir arayüzü**~~ — sürüş hattı `aracDurum(c)` arayüzünü verdi; ses tarafı onu okur, yoksa geçici hesaba düşer.
8. **Modül yükleme:** mimari karar gelene kadar `ses/` dosyaları klasik betik olarak `index.html`'e eklenir (44.–50. betikler); ES modüllerine geçişte uyarlanır.
