# Faz 6 tasarımı: mülk, işletme, çalışan ve şirket

Durum: **taslak, onay bekliyor.** Dayandığı temeller:
- Faz 1: kalıcı yapı kimliği (`yid`) ve birimler.
- Faz 2: para defteri (`hesaplar`, `_defter_yaz`).
- Faz 3: içerik kataloğu (`isletme_turleri`).
- Faz 5: beceriler ve sunucuda üretim.

## Bugün olan

| Ne | Nerede | Not |
|---|---|---|
| Galeriden alınan araçlar | `state.cars` (tarayıcı), `index.html:1680` | Mülk değil, kayıt içinde liste. Faz 6'da sunucuya taşınır (aşağıda). |
| Pazarda kiralık tezgâh | `pazar.js` (`KIRA = 20`) | Günlük kira modelinin küçük öncüsü. |
| Semt hâkimiyeti | `semt_hakimiyet` migration'ı, `mmo.js` | Çete tarafı; işletmelerle karışmaz, ama semt vergisine bağlanabilir. |

Mülk, işletme ve çalışan sistemi **yok.**

## İlkeler

1. **Sahiplik sunucudadır.** Satın alma, kira, maaş ve vergi `_defter_yaz` ile yazılır. İstemci yalnız istekte bulunur.
2. **Harita ile sistem ayrıdır.** Mülk `yid`'ye (yapı) ve `bid`'ye (birim) bağlanır, koordinata değil. Başka bir şehirde aynı tablolar çalışır.
3. **Silahsız zirve.** Bir işletmeye zarar vermenin tek yolu ekonomiktir: rekabet, fiyat, tedarik. Güvenli bölgelerdeki işletmelere saldırı ya da soygun yoktur. Çatışmalı bölgeler (Faz 8) ayrıca işaretlenir.
4. **Para batakları gerçek ve öngörülebilir:** kira, vergi, ruhsat, bakım. Oyuncu gelir-gider tablosunda hepsini görür.

## Mülk

**Birim**, satılabilen ya da kiralanabilen en küçük parçadır: daire, dükkân, ofis katı, depo, garaj. Bir yapıda birden çok birim olabilir.

```
birimler(bid, yid, sehir, tur['konut','dukkan','ofis','depo','garaj'], kat, alan_m2, semt, taban_deger, durum['satilik','kiralik','dolu','kamu'])
mulkiyet(bid, sahip_tur['oyuncu','sirket'], sahip_id, alis_bedeli, alis_tarihi)
kira_sozlesmeleri(id, bid, kiraci_tur, kiraci_id, ev_sahibi_tur, ev_sahibi_id, aylik, baslangic, bitis, depozito, durum)
```

- **Birimlerin üretimi:** yapı kayıt defterinden (`yapilar.jsonl`, Faz 1) kullanım, alan ve kat sayısıyla otomatik. Konut yapısında kat × 2 daire, ticari yapıda zemin kat dükkân ve üst katlarda ofis gibi kurallar `content/*/birim_kurallari.json` ile tanımlanır.
- **Başlangıç sahibi:** bütün birimler "şehir"indir (sistem hesabı). İlk satış ve kira şehre ödenir, yani para bataktır.
- **Fiyat:** `taban_deger = alan × semt katsayısı × kullanım katsayısı`. Semt katsayıları içerik verisidir. Oyuncular arası satışta fiyatı oyuncu belirler. Şehir yalnız ilk satışta fiyat koyar.
- **Arz kısıtı:** her semtte aynı anda satışa açık birim sayısı sınırlıdır. Kalanlar haftalık dalgalarla açılır. Böylece ilk gün herkes Nişantaşı'nı alamaz.
- **Emlak vergisi:** haftalık, `taban_deger`'in %0,2'si. Ödenmezse önce uyarı, 4 hafta sonra icra: birim satışa çıkar, borç düşülür, kalan sahibe döner.
- **Mülk kaybı yalnız ekonomik yolla olur** (satış, icra). OSM verisi değişirse Faz 1'deki eşleştirme kuralları geçerlidir: sahipli bir yapı sessizce kaybolamaz.

## İşletme

```
isletmeler(id, tur → icerik_isletme_turleri, ad, sahip_tur, sahip_id, bid, sube_ana_id, ruhsat_bitis, seviye, durum['acik','kapali','askida'])
isletme_hesabi → hesaplar(sahip_tur = 'isletme')        -- kasa ayrı: sahibin cebi ile karışmaz
isletme_deposu(isletme_id, esya → esyalar)               -- girdiler ve ürünler
fiyat_listesi(isletme_id, esya_turu, fiyat, stok_esigi)  -- NPC ve oyuncu müşterilere satış fiyatı
```

- **Kuruluş:** uygun birimi olmak (sahip ya da kiracı) + ruhsat ücreti (`ruhsat_ucreti`, yıllık, batak) + işletme türüne uygun birim türü (restoran → dükkân, teknoloji şirketi → ofis).
- **İstasyonlar:** işletme türünün istasyonları (`istasyonlar`) üretimi (Faz 5) mümkün kılar. İşletme seviyesi istasyon seviyesini ve kaliteyi artırır. Seviye atlamak para ve malzeme ister.
- **Gelir kaynakları:**
  1. **Oyunculara satış:** depodan, fiyat listesinden.
  2. **NPC talebi:** semtin nüfusuna ve saate göre sunucuda hesaplanan saatlik müşteri. Günlük kotası vardır (Faz 5'teki kota mantığı). Kota, aynı semtteki aynı türden işletmeler arasında fiyat, kalite ve itibara göre paylaşılır. Rekabet buradan doğar.
  3. **Hizmet:** oto serviste onarım, güvenlik şirketinde kurulum. Müşteri oyuncu ya da NPC olabilir.
  4. **Sözleşmeler** (aşağıda).
- **Giderler:** kira (kiracıysa), maaşlar, ruhsat, emlak vergisi (sahipse), istasyon bakımı, girdi alımları.
- **Kâr-zarar ekranı:** defterden günlük ve haftalık gelir-gider, kalem kalem. Yeni bir tablo gerekmez, defter görünümüdür.
- **Şube:** aynı türden ikinci işletme `sube_ana_id` ile bağlanır. Ortak fiyat listesi ve depo aktarımı yapılabilir. Şube sayısı sahibin `yonetim` becerisiyle sınırlıdır (ör. 1 + yönetim/20).
- **Kapanış:** işletme hesabı eksiye düşemez. Maaş ya da kira ödenemezse işletme `askida` olur (satış durur), 7 gün sonra kapanır. Depo sahibe döner.

## Çalışan

```
is_ilanlari(id, isletme_id, rol, beceri, min_seviye, maas, vardiya_saat, kontenjan)
calisanlar(isletme_id, user_id | npc_id, rol, maas, baslangic, son_vardiya)
vardiyalar(id, isletme_id, calisan, baslangic, bitis, uretim_sayisi, satis_tutari)
```

- **Oyuncu çalışan:** ilana başvurur, sahip kabul eder.
  - Vardiya başlatınca işletmenin istasyonlarını kullanabilir; ürettiği eşya **işletmenin deposuna** gider.
  - Maaş vardiya sonunda işletme hesabından çalışanın cüzdanına yazılır (`_defter_yaz`, aktarım).
  - Çalışanın beceri XP'si kendisine kalır. Böylece yeni oyuncu sermayesiz başlayıp hem para hem beceri kazanır.
- **NPC çalışan:** oyuncu bulunamazsa sabit becerili (ör. 15), saatlik ücretli NPC işe alınır.
  - Oyuncu çalışandan pahalı ve daha düşük kaliteli üretir. Amaç oyuncu istihdamını teşvik etmek.
  - NPC maaşı batağa gider.
- **Maaşı sahip belirler,** tabanı vardır (asgari ücret, içerik verisi). Sözleşme 1–7 gün. Erken fesihte bir günlük tazminat ödenir.
- **Hile sınırı:**
  - Kendi işletmesinde kendine maaş ödemek mümkündür ama gelir doğurmaz; para sahibin kendi hesapları arasında döner.
  - Çok hesapla maaş pompalamaya karşı maaşlar yalnız gerçekleşmiş vardiyaya (süre, üretim ya da satış kaydı) ödenir.

## Şirket ve organizasyon

```
sirketler(id, ad, kurucu, kurulus, sermaye)  -- hesaplar(sahip_tur = 'sirket')
ortaklar(sirket_id, user_id, pay_binde, rol['kurucu','yonetici','ortak'])
```

- Şirket birden çok işletmenin ve mülkün sahibi olabilir (`sahip_tur = 'sirket'`).
- Kâr payı dağıtımı yönetici kararıyla, paylara göre, defterden tek işlemde yapılır.
- **Sözleşmeler:** şirketler ve işletmeler arası tedarik sözleşmesi.
  - Örnek: "her gün 20 fren balatası, tanesi ₺180, 14 gün".
  - Teslimatlar ve ödemeler sözleşmeye bağlı olarak otomatik yapılır. Teslim edilmezse ceza maddesi işler.
  - Tedarikçi seçimi (vizyon 4. madde) bu yolla yapılır.
- Lonca ve organizasyon sistemi (Faz 8) aynı `ortaklar` modelini kullanabilir; ekonomik olmayan organizasyonlar için ayrı tablo gerekir.

## Araçlar (mevcut `state.cars`'ın taşınması)

- `araclar(id, sahip_tur, sahip_id, model → icerik_araclar, renk, kilometre, hasar, plaka, garaj_bid)`.
- Faz 2'nin gölge kipine benzer geçiş:
  1. Her oyuncunun `state.cars` listesi bir kez sunucuya aktarılır. Araç sayısı tavanlıdır (öneri: 5); fazlası kayda geçer.
  2. Galeri satın alması sunucuya taşınır.
  3. İstemci listeyi sunucudan okur.
- Araç modelleri ve fiyatları içerik verisine taşınır: `content/*/araclar.json`. Bugün `MODELS` tablosu `index.html`'de; görsel alanlar orada kalır, ekonomik alanlar (fiyat, sınıf) içeriğe gider.
- Galeri işletmesi açan oyuncu araç alıp satar. Oto servis aracın `hasar`'ını onarır. İki işletme türü de bu tabloya bağlanır.

## Oyun içi yüz (istemci)

- **Haritada:** satılık ve kiralık birimler emlak katmanında görünür. İşletmeler tabela ve harita simgesiyle gösterilir (oyuncunun verdiği ad).
- **İşletme paneli:** depo, fiyat listesi, çalışanlar, vardiyalar, gelir-gider, şubeler.
- **Kapıdan girme:** iç mekân yok. İşletmeye girilince panel açılır. İç mekânlar ayrı bir iştir: Faz 7 sonrası, birim türü başına şablon iç mekân.

## Uygulama sırası (Faz 6 içinde)

1. Birimler ve mülkiyet (salt satın alma ve satış). Haritada emlak katmanı.
2. Kira sözleşmeleri ve emlak vergisi.
3. İşletme kuruluşu, depo, fiyat listesi, NPC talebi.
4. Çalışanlar ve vardiyalar.
5. Araçların sunucuya taşınması.
6. Şirketler ve tedarik sözleşmeleri.

Her adım ayrı PR. Her biri önce taklit arka uçla tarayıcı testi alır (`?isletme=deneme`, notlar testindeki gibi), sonra sunucu testi (PGlite).

## Testler

- **Sunucu:**
  - başkasının birimini satamaz;
  - kira ödenmeyince sözleşme düşer;
  - icra borcu doğru keser;
  - işletme hesabı eksiye düşmez;
  - vardiyasız maaş ödenmez;
  - aynı birimde iki işletme kurulamaz;
  - NPC talebi kotayı aşmaz;
  - pay toplamı binde 1000'i aşmaz.
- **Ekonomi simülasyonu** (Faz 6 sonunda): 1.000 sanal oyuncuyla bir hafta. Para arzı değişimi, kira ve vergi batağının kaynaklara oranı, en zengin %1'in payı ölçülür.

## Onay gereken kararlar

1. İlk satışlarda fiyatı şehrin koyması ve haftalık arz dalgaları.
2. Emlak vergisi oranı (öneri haftalık %0,2) ve icra süresi (4 hafta).
3. NPC çalışanın oyuncu çalışandan pahalı ve kalitesiz olması.
4. Araç taşımada tavan (öneri 5 araç).
5. İç mekânların bu fazda olmaması: işletme yalnız panel olarak açılır.
