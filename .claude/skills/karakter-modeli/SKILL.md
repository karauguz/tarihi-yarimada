---
name: karakter-modeli
description: İstanbulmaca oyununa (depo: tarihi-yarimada) yeni bir insan tipi (yaya, oyuncu, polis, çete…) eklerken ya da var olan iskeletli karakteri yenilerken kullan. Higgsfield'da önden, yandan ve arkadan T duruşu kareleri, Meshy'de multi-image modelleme, kemik dizme ve animasyon, tools/blender/karakterler.py ile assets/karakterler/'e aktarma, karakterler.js'e bağlama ve vitrin karesiyle doğrulama adımlarını anlatır.
---

# Karakter: Higgsfield → Meshy (rig) → Blender → oyun

Önce `docs/karakterler.md` dosyasını oku: tipler, hat, krediler ve iş kimlikleri orada.

## 1. Üç açıdan T duruşu (Higgsfield)

- **Model ve ayarlar:** `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 1:1`. Kare başına 7 kredi.
- **Önden kare:** kişiyi ve kıyafeti tarif et. Ardından şunu ekle: "standing in a strict T-pose, arms straight out horizontally, full body head to feet, front view, pure white seamless studio background, even soft lighting, no shadow, no text, no logos".
- **Yandan ve arkadan kareler:** `medias:[{role:'image_references', value:<önden iş kimliği>}]` ile şu komutları ver:
  - "The exact same person, same clothes… same T-pose… now seen from the exact LEFT SIDE in pure orthographic profile view"
  - "…now seen from directly BEHIND"
- **Boyanacak giysi beyaz çizilir.** Oyun bu giysiye insanın rengini verir.
- **Kontrol:** Üç kareyi bir ızgarada yan yana koy. Kıyafet ve duruş üç karede aynı olmalı.

## 2. Meshy (doğrudan MCP; Higgsfield'ın generate_3d'sini kullanma)

1. `multi_image_to_3d`, 30 kredi:
   - `image_urls`: önden, yandan, arkadan; önden ilk sırada.
   - `pose_mode: 't-pose'`, `should_remesh: true`, `target_polycount: 8000`, `topology: 'triangle'`.
2. `check_rigging`, 1 kredi. Sonuç `biped` ve `riggable` olmalı.
3. `rig_model`, 5 kredi. Varsayılan Mixamo iskeleti 28 kemik.
4. `download_model(format:'glb', animation:'walking')` → `<ad>_yuru.glb`. `running` için de aynısını yap → `<ad>_kos.glb`.
5. `animate_model(action_ids:[243])` (Idle 3), 3 kredi. Ardından `download_model(format:'glb')` → `<ad>_dur.glb`.
   - `0` (Idle) kullanma: gövdeyi döndürüyor.
   - Başka bir klip seçeceksen önce `list_animations`'ın `preview_url` GIF'lerine bak.

Her yeni üretimde yeni bir UUID `request_id` ver. Kuyrukta en fazla 10 iş olabilir.

## 3. Blender

```powershell
& "C:\Program Files\Blender Foundation\Blender 3.3\blender.exe" -b -P tools/blender/karakterler.py -- <glb klasörü> assets/karakterler [ad ...]
```

- Çıktıdaki `KLIP` satırlarına bak:
  - `adim` yürümede ~1,4–1,6 m, koşuda ~3 m olmalı.
  - `UYARI iskelet farklı` çıkarsa klipler başka bir rig görevinden gelmiştir.
- Köşe sayısı Uint16 sınırını (65 535) aşarsa betik durur. O durumda `target_polycount`'u düşür.

## 4. Oyuna bağla (`karakterler.js`)

- `TIP` tablosuna `ad` ekle. Beyaz giysi boyanacaksa `boya:[alt, üst]` yükseklik aralığını metre cinsinden gir (1,75 m boyda, dinlenme duruşunda).
- **Sivilse:** `SIVIL` tablosuna ağırlığıyla ekle.
- **Özel rolse:** `tipSec` içinde koşulunu yaz.

## 5. Doğrula

Yerel Node statik sunucusu kullan (Python'un `http.server`'ı büyük dosyaları kesiyor). Kendi sekmende test ederken kaydı bozmamak için önce şunu çalıştır:

```js
Storage.prototype.setItem=function(){}
```

**Vitrin karesi:**

1. `KARAKTER.yukle('<ad>')` çağır, model yüklenince `KARAKTER.kur(p)` ile kur.
2. Klibi elle ayarla: `kr.hiz`, `kr.klip`, `kr.faz`. Sonra `KARAKTER.poz(o,p,1)` çağır.
3. Ayrı bir sahnede `R3.renderer` ile çiz, `toDataURL` ile al, yerel bir POST sunucusuyla diske yaz.

Kontrol listesi:

- Yüz +x'e bakıyor mu?
- Dirsek ve dizler doğru bükülüyor mu?
- Boya yalnız giysiye mi oturuyor (ayakkabı ve yüz boyanmamalı)?
- Bekleme duruşu sakin mi?

**Oyun içi kare:**

- Panel gizliyken döngü durur. `keys.KeyW=true` (koşu için `keys.ShiftLeft=true`) ver, `update(0.033)` ve `render3d(0.033)` fonksiyonlarını elle çağır, sonra kare al.
- `R3.player.userData.kr.klip` değeri yürürken `yuru` ya da `kos`, dururken `dur` olmalı.
