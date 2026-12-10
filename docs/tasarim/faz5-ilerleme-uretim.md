# Faz 5 tasarımı: hibrit karakter ilerlemesi ve üretim

Durum: **taslak, onay bekliyor.** Uygulama sunucu otoriteli ekonomiye (Faz 2 defteri) ve içerik kataloğuna (Faz 3) dayanır.

## Bugün olan (korunur)

- Karakter seviyesi 1–50, XP eğrisi `80 · seviye^1,6`, seviye başına 3 stat puanı (`mmo.js` `gainXp`, `xpNeed`).
- Statlar: güç, çeviklik, dayanıklılık, sürüş; eşyadan şans ve karizma. PvE ve dövüşü etkiler (`applyPerks`).
- Karma (itibar) fiyatları ve polisi etkiler.

Bunlar **dövüş ve yaşam tarafı** olarak kalır. Ekonomik ilerleme yeni bir katmandır ve onlara bağımlı değildir: dövüşmeyen bir oyuncu da her beceriyi en üste çıkarabilir.

## Yeni katman: beceriler, meslek, uzmanlık

| Kavram | Nedir | Nerede tanımlı |
|---|---|---|
| **Beceri** | 1–100 arası, kullanarak artar (üretim, onarım, satış) | `content/*/beceriler.json` |
| **Meslek** | Bir ana beceri + yan beceriler. Ana beceride XP %25 fazla, yan becerilerde %10 | `meslekler.json` |
| **Uzmanlık** | Ana beceri 50'ye gelince açılan alt dal (otomotiv → motor / kaporta / oto elektrik). Daldaki reçetelerde kalite +1 kademe şansı | Faz 5'te `uzmanliklar.json` |

**Hibrit sınır:** toplam beceri puanı tavanı **350**. Bir oyuncu bir beceriyi 100'e, iki-üç beceriyi orta seviyeye çıkarabilir; her şeyi kendisi yapamaz. Bu, vizyondaki "oyuncular birbirine bağımlı olmalı" ilkesinin mekanik karşılığıdır. Tavana gelen oyuncu bir beceriyi bilerek düşürerek (unutma) başka bir dala geçebilir.

**Meslek değişimi:** serbest, ama 7 gün bekleme. Eski ana becerinin puanı kalır, yalnız XP bonusu taşınır.

**Beceri XP eğrisi:** `seviye n → n+1` için `20 · n^1,5` XP. Reçete XP'si (`receteler.json` `xp`) min_seviyenin 20 altındaki reçetelerde azalır (kolay işi tekrarlayarak ustalaşılmaz).

## Üretim akışı (sunucuda)

1. `uretim_baslat(recete, adet, isletme_id)`
   - beceri ≥ `min_seviye`, istasyon işletmede var, oyuncu işletmede çalışıyor ya da sahibi;
   - girdiler oyuncunun ya da işletme deposunun eşyalarından **o anda tüketilir** (iptalde %50 iade);
   - istasyon kullanım ücreti (işletme sahibi başkasıysa) defterden işletme hesabına.
2. Süre (`sure_sn × adet`, beceri ve istasyon seviyesiyle kısalır) gerçek zamanlı işler. Oyuncu çevrimdışı olabilir.
3. `uretim_al(is_id)` süre dolduysa çıktıyı `esyalar` tablosuna yazar, beceri XP'sini ekler.

İstemci hiçbir adımda miktar, kalite ya da süre göndermez; yalnız reçete ve adet seçer.

## Kalite

Her üretilen eşyanın bir kalite kademesi vardır: **Hurda, Standart, İyi, Usta, Efsane** (değer çarpanı 0,5 / 1 / 1,4 / 2 / 3,5).

Kalite sunucuda hesaplanır:

```
puan = 40 + 1,2 · (beceri − min_seviye) + 10 · (girdilerin ortalama kademesi − 1) + 5 · istasyon_seviyesi + uzmanlık_bonusu + zar(−15, +15)
kademe = puan < 25 → Hurda · < 60 → Standart · < 85 → İyi · < 105 → Usta · değilse Efsane
```

- Girdi kalitesi çıktıya taşınır: iyi parça üreten tedarikçinin ürünü değerlidir; bu tedarik zincirlerine ekonomik anlam verir.
- Kalite, ürünün işlevini de etkiler: tamir kitinin onardığı can, yeleğin koruması, yemeğin doyurduğu miktar.

## Ekonomi dengesi (enflasyona karşı)

- **Üretim para basmaz.** Para yalnız NPC talebiyle (bataklardan geri dönüş) ve oyuncular arası ticaretle el değiştirir.
- **NPC alım fiyatları dinamik ve tavanlı:** her eşyanın günlük NPC alım kotası vardır; kota dolunca fiyat düşer. Oyuncuya satmak her zaman daha kârlıdır.
- **Eşya yıpranır:** araç parçaları, tamir kitleri, yelekler kullanıldıkça tükenir. Sürekli talep oluşur.
- **İçerik denetimi** (`tools/denetim/icerik.js --marj`) her reçetenin başlangıç marjını gösterir. Tasarım hedefi 1,2–3 arası; saatlik kâr dallar arasında ±%50 içinde.

## Veri tabloları (Faz 5)

```
beceri_seviyeleri(user_id, paket, beceri, seviye, xp)              -- birincil anahtar (user_id, paket, beceri)
oyuncu_meslek(user_id, paket, meslek, uzmanlik, degisim_zamani)
uretim_isleri(id, user_id, isletme_id, recete, adet, baslangic, bitis, durum)
esyalar  + kalite smallint, + paket text, + icerik_id text           -- mevcut tabloya ek sütunlar
```

## Testler

- Sunucu: beceri yetmezse üretim başlamaz; girdiler tek seferde tüketilir (çift tıklama iki kez tüketmez); süre dolmadan çıktı alınamaz; istemci kalite gönderemez; tavan 350'yi aşamaz.
- İçerik: denetim her reçetenin kalite hesabında kullanılan alanlarını doğrular.
- Tarayıcı: üretim penceresi açılır, iş başlatılır, süre sonunda ürün çantaya gelir (`?uretim=deneme` taklit arka ucuyla).

## Onay gereken kararlar

1. Toplam beceri tavanı (öneri 350) ve unutma mekaniği.
2. Meslek değişiminde 7 gün bekleme.
3. Kalite kademeleri ve değer çarpanları.
4. Girdi iptal iadesi (%50).
