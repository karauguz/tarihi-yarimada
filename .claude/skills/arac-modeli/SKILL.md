---
name: arac-modeli
description: İstanbulmaca oyununa (depo: tarihi-yarimada) yeni bir araç modeli eklerken ya da var olanı yenilerken kullan. Higgsfield'da beyaz boyalı ve logosuz referans karesi üretme, Meshy image-to-3D ile mesh'e çevirme, tools/blender/araclar.py ile assets/araclar/'a aktarma, MODELS tablosuna bağlama ve oyunda vitrin karesiyle doğrulama adımlarını anlatır.
---

# Araç modeli: Higgsfield → Meshy → Blender → oyun

Önce `docs/araclar.md` dosyasını oku. Model listesi, adlar ve hattın ayrıntıları orada.

## Kurallar

- **Marka yok:** marka adı, arma, logo ve plaka yazısı kullanılmaz. Ad parodi olur (Tufaş, Fiyat, Renol, Fort, Anatol…). Araç yine de ilk bakışta tanınmalı.
- **Anahtarlar sabit:** `MODELS` anahtarlarını değiştirme. Oyuncu kayıtları (`state.cars[].mk`) ve çevrimiçi oyuncular bu anahtarları kullanır. Yeni araç yeni anahtar alır.

## 1. Referans karesi (Higgsfield)

- **Model:** `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 3:2`. Kare başına 7 kredi; önce `estimate_image_cost` ile kontrol et.
- **Komut:**
  - Aracı tarif et: dönemi, gövde biçimi, far ve ızgara ayrıntıları.
  - Ardından şunu ekle: "three-quarter front-left studio shot, pure white seamless background, glossy WHITE paint, all badges and logos removed, blank license plates, no text".
- **Neden beyaz:** Boya oyunda maskeyle veriliyor. Beyaz dışındaki gövde boyanamaz.
- **Yan ve arka kare de üret.** Ön kareyi `image_references` olarak verip aynı arabayı "pure SIDE PROFILE view, nose pointing to the right" ve "REAR three-quarter right view" olarak çizdir. Yalnız ön kare verilirse Meshy arkayı tahmin ediyor ve arka uydurma çıkıyor.
- **Kontrol:** Kareleri indir; ön, yan ve arkayı ızgarada yan yana koyup bak. Logo ya da yazı kalmışsa, ya da açılar aynı araba gibi durmuyorsa yalnız o kareyi yeniden üret.

## 2. 3D (doğrudan Meshy)

- **3D'yi Higgsfield'da üretme.** Higgsfield yalnız referans kare için; model Meshy MCP'sinde üretilir. Giriş yoksa kullanıcı `/mcp` → meshy → Authenticate ile girer.
- **Önce `get_balance`.** Kullanıcı model seçmediyse seçenekleri kredileriyle birlikte sor.
- **Yükleme:** `create_upload` (purpose image, png, tam bayt boyutu) → `curl -X PUT -T <dosya> -H "Content-Type: image/png" -H "If-None-Match: *" <upload_url>`.
- **Araba:** `multi_image_to_3d` ile ön, yan, arka (ön önce), `ai_model: latest`, `enable_pbr: false`, `should_remesh: true`, `target_polycount: 20000`, `topology: triangle` (30 kredi). Higgsfield'ın CDN adresleri `image_urls` olarak verilebilir.
- **Tek kareli nesne** (tepe ekipmanı gibi): `image_to_3d` ile `ai_model: meshy-7.1`, `texture_model: meshy-7`, düşük üçgen (3000–4000).
- Aynı anda en çok 10 iş kuyruğa girer. Her çağrıya yeni bir UUID `request_id` ver.
- **İndirme:** `get_task` ile bitince `download_model` (glb) → `<model adı>.glb`.

## 3. Blender

```powershell
& "C:\Program Files\Blender Foundation\Blender 3.3\blender.exe" -b -P tools/blender/araclar.py -- <glb klasörü> assets/araclar
```

- Klasördeki her GLB için `assets/araclar/<ad>.json` ve `<ad>.jpg` yazılır.
- Varsayılan: üçgen azaltma yok, doku 1024 px. İsteğe bağlı: `-- <glb> <çıktı> [üçgen] [doku px]`. Üçgen azaltma UV'leri bozar ve dokuyu lekeye çevirir; gerekmedikçe kullanma.
- **Tekerlek:** betik dört tekerleği gövdeden ayırır. Yeni modelin yarıçapını `YARICAP` tablosuna gir: yandan bakıp tekerleğin üstüne halka çizerek seç (r, r×1,1, r×0,9 halkalarını yan yana koymak işe yarıyor). Tablo boşsa betik tahmin eder, ama bazı modellerde tutmadı. Model yeniden üretilince yarıçaplar değişir; tabloyu yeniden kontrol et.
- **Oyundaki tekerlek koddandır** (`araclar.js` `tekerGeo`): Meshy'nin tekerleği çizilmez, yalnız yeri ve yarıçapı kullanılır. Yeni modelde `TEKER_K` (gerçek lastik / Blender yarıçapı) ve `JANT` (jant atlasında hücre) tablolarına satır ekle. `TEKER_K`'yı seçmek için tekerlekleri gizleyip ön tekerleğe r×1,0/1,1/1,2/1,3 halkaları çiz: gövdede kalan koyu lastik halkasının dışını saran halkayı al. Yeni bir jant biçimi gerekirse `docs/araclar.md`'deki jant atlası komutuyla Higgsfield'da sayfayı yeniden üret ve `tools/araclar/jant_kes.ps1` ile kes.
- **Uzun araç:** otobüs gibi araçlar `UZUN` tablosuyla gerçek boyunda aktarılır. Meshy kesiti yanlış oranda verirse `MODELS[mk].H` ile oyunda yüksekliği düzelt.
- **Renkleri dokuda kalacak araç** (İETT otobüsü gibi): `MODELS[mk].boya:0`.
- **Ters bakan model:** Model geri geri gidiyorsa `YON` tablosuna `'<ad>': 1` ekle.
- **Far ya da stop yanlış yükseklikte:** `ISIK` tablosuna oran gir.
- **Tek büyük dosya yapma:** Hepsini tek JSON'da toplama, model başına dosya kullan.
- **Yerel sunucu:** Python'un `http.server`'ı bu makinede bazı dosyaları (büyük JSON, 1024 px JPG) yarıda kesiyor (içeriğe bağlı). Doğrulamayı Node ile basit bir statik sunucuda yap.

## 4. Oyuna bağla (`index.html`)

- **`MODELS`:** Yeni anahtar ekle:
  - `{n, L, W, acc, vmax, hp, body, mesh:'<ad>', price, cols, d}`
  - `L` ve `W` gerçek ölçüdür (metre). Model bu ölçüye ölçeklenir; yükseklik uzunlukla orantılı.
  - `body` yalnız 2D çizimi ve model yüklenene kadarki kutu arabayı belirler.
- **`TRAFFIC`:** Trafikte görünecekse ağırlığını gir.
- **`SHOPLIST`:** Galeride satılacaksa buraya ekle.
- **`type`:** `taxi`, `dolmus` ya da `police` ise `araclar.js` tavana taksi lambası, dolmuş tabelası ya da siren modelini (`assets/araclar/taksi|dolmus|siren`) ekler. Bunlar Blender betiğinin `EK` tablosuyla aktarılır.

## 5. Doğrula

Yerel bir statik sunucu aç (yukarıdaki not: Python sunucusu dosyaları kesebilir). Tarayıcı panelinde:

```js
ARAC.yukle('<ad>')        // modeli hemen yükle
ARAC.modeller             // yüklenenler
const c=mkCar(0,0,0,'<mk>'); carMesh(c)   // THREE.Group
```

Ayrı bir sahnede vitrin karesi al:

1. Modelleri yan yana diz, bir `PerspectiveCamera` ile `R3.renderer.render(...)` çağır.
2. Kareyi `toDataURL` ile al.
3. Yerel bir POST sunucusuyla diske yaz ve oku. Panel gizliyken `requestAnimationFrame` durur, bu yüzden bu yol gerekir.

Kontrol listesi:

- Burun +x'e bakıyor mu? Far önde, stop arkada mı?
- Boya gövdeye oturuyor mu, camlar ve lastikler boyanmıyor mu?
- Gece far ve stop yanıyor mu?
- Tekerlek kendi merkezinde dönüyor mu (yalpalamıyor mu)? Jant boyanmıyor mu?
- Tekerleğin arkasında eski lastikten kalma ikinci bir halka görünüyor mu? Görünüyorsa `TEKER_K`'yı büyüt.
- Cam ve iç mekân (`carMesh(c).userData.yakin(true)` ile yakın sürümü zorla): yalnız camlar mı saydam, içeride koltuklar ve sürücü görünüyor mu, kapı panelleri ya da halı gövdeden taşıyor mu? Cam bandını görmek için cam malzemesini geçici olarak pembe yapıp yandan bak. Kemer yanlışsa `KEMER`, cam tavana taşıyorsa `CAM_UST`, camlar açık gri kalıyorsa `CAM_ESIK`; koltuk kaplaması `KOLTUK` (bkz. `docs/araclar.md`, "İç mekân ve şeffaf cam").

**Oyun içi kare:** Panel gizliyken döngü durur. `update(0.05)` ve `render3d(0.05)` fonksiyonlarını elle çağırarak trafiği doldur, sonra kamerayı bir arabanın önüne koy.

Kendi sekmende test ederken kullanıcının kaydını bozma. Önce şunu çalıştır:

```js
Storage.prototype.setItem=function(){}
```
