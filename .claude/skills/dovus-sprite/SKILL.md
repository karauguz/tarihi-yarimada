---
name: dovus-sprite
description: İstanbulmaca oyununun (depo: tarihi-yarimada) 2D dövüş ekranına yeni bir dövüşçü (karakter tipi, arena rakibi) ya da yeni bir dövüş sahnesi eklerken veya var olanı yenilerken kullan. Higgsfield'da 4×3 saydam sprite sayfası ve 21:9 gerçekçi sahne üretme, tools/dovus/sprite_kes.ps1 ile atlasa kesme, tarayıcıda WebP'ye çevirme, assets/dovus/kareler.json ve dovus.js'e bağlama, oyunda dövüş karesiyle doğrulama adımlarını anlatır.
---

# Dövüş ekranı: Higgsfield sprite sayfası → atlas → dovus.js

Önce `docs/dovus.md` dosyasını oku: dövüşçüler, kareler, sahneler, krediler ve iş kimlikleri orada. Tasarım kararlarında `frontend-design` ve `ui-ux-pro-max` skill'lerini de yükle.

**Telif:** Türün genel görsel dilini kullan (90'lar salon dövüş oyunu sprite'ı, kalın kontur, hücre gölgesi). Hiçbir oyunun adını, karakterini, sahnesini ya da arayüzünü komuta yazma, kopyalama.

## 1. Sprite sayfası (Higgsfield)

- **Ayarlar:** `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 4:3`, `background: transparent`. Sayfa başına 7 kredi. Üretmeden önce `estimate_image_cost` ile kredi tahmini al.
- **Referanslar** (`medias`, `role: image_references`):
  1. Tipin T-poz önden karesinin iş kimliği (`docs/karakterler.md`). Kimlik ve kıyafet buradan gelir. Yeni, 3D'si olmayan bir rakipse bu referansı atla, kişiyi komutta tarif et.
  2. `oyuncu` sayfası, `7fc3083b-385b-4ac4-a1dd-ca3164adbb8d`. Yalnız stil, ölçek ve düzen buradan alınır.
- **Komut:** `docs/dovus.md`'deki iskeleti kullan. 12 pozun sırası değişmemeli, kod bu sıraya bağlı:
  duruş, yürüme A, yürüme B, düz yumruk, kroşe, aparkat, tekme, blok, darbe yeme, yerde yatma, zafer, geri kaçış.
  Şu ifadeleri koru:
  - "always facing RIGHT in side profile view"
  - "same scale in every cell"
  - "feet on the same baseline"
  - "every figure clearly separated from its neighbours"
- **Hata:** 503 alan istek iş oluşturmaz, yalnız onu yeniden gönder.

## 2. Kes

```powershell
./tools/dovus/sprite_kes.ps1 kes <sayfa.png> <atlas.png> <kareler.json> 360
```

- `HATA PARCA n` çıkarsa iki figür birbirine değiyordur. Betik önce satır sınırlarından keserek yeniden dener. Yine olmazsa sayfayı yeniden üret.
- **Önizleme:** Atlası macenta bir zemine çiz, çapaları (`kare[i][4]`, `kare[i][5]`) nokta olarak işaretle. Read aracı alfayı göstermez, o yüzden zemin şart. Kontrol listesi:
  - 12 kare sırasıyla doğru mu?
  - Hepsi sağa mı bakıyor?
  - Çapalar iki ayağın arasında mı?
  - Yerde yatan kare 10. sırada mı?

## 3. WebP ve tablo

- System.Drawing WebP yazamaz. Atlası yerel sunucudan bir `Image` olarak yükle, tuvale çiz, `toDataURL('image/webp', 0.88)` ile al ve yerel bir POST sunucusuyla diske yaz. Ardından `assets/dovus/<kt>.webp` olarak koy.
- `kareler.json` dosyasına `{"<kt>": {"boy": ..., "kare": [...]}}` ekle.

## 4. Bağla (`dovus.js`)

- **Sivil tip:** `SIVILLER` ve `ADLAR` tablolarına ekle.
- **Özel rol:** `tip()` içinde koşulunu yaz.
- **Arena rakibi:** `ARENA` dizisinde `OPP` sırasıyla yerini ver. İri bir dövüşçüyse `IRI` tablosuna boy katsayısını yaz.

## 5. Sahne

- **Ayarlar:** `aspect_ratio: 21:9`, opak.
- **Komutta geçecekler:** "camera at human eye level… perfectly parallel to the street", "flat empty ground fills the bottom 22% of the image", "foreground center is empty so two fighters can stand there", "no readable text".
- Ayaklar resmin %86 yüksekliğine oturur. Önizlemede o çizginin zemine düştüğünü kontrol et.
- 2240 px genişliğe indir, JPEG kalite 80, `assets/dovus/sahne_<ad>.jpg`. Hangi durumda çıkacağını `sahneAdi()`'na yaz.

## 6. Doğrula

1. Yerel Node statik sunucusunu kullan. Önce `Storage.prototype.setItem=function(){}` çalıştır.
2. OYNA'ya bas. Bir yaya için `startFight({ped:p})` çağır, sonra `update(0.05)` döngüsüyle dövüş moduna geç.
3. `fight.me` / `fight.en` üzerinde `state`, `atk`, `fall` ayarla ve `renderFight()` çağır.
4. Üç ekranda kare al: yatay (1280×720), dikey (`mobile`) ve arena menüsü (`openArena()`).
5. Rastgele tuşlarla 600 kare `updateFight` + `renderFight` çalıştır. Hata çıkmamalı.
6. Belgeler için kare alırken `cv.toDataURL` kullan. Kareyi `docs/dovus-oyun.jpg`'e koy ve `docs/dovus.md` tablolarını güncelle.
