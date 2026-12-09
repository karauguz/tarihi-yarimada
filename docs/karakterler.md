# Karakterler: iskeletli Türk sokak tipleri

Oyuncu ve yayalar artık kutu insan değil: Türk sokaklarından on tip, kemik dizilmiş modellerle yürüyor, koşuyor ve bekliyor. Kollar dirsekten, bacaklar dizden bükülür; adımlar alınan yola göre atılır, ayak kaymaz.

![Üç açıdan referans kareler](karakterler-referans.jpg)

![Oyunda yürüyüş](karakterler-yuruyus.jpg)

## Tipler

| Tip (`ad`) | Kim | Kimde görünür | Boyanan giysi |
|---|---|---|---|
| `oyuncu` | beyaz tişört, kot | oyuncu ve çevrimiçi oyuncular | tişört (oyuncunun rengi) |
| `amca` | kasket, bıyık, örgü yelek | sivil | — |
| `teyze` | başörtüsü, trençkot | sivil | başörtüsü |
| `carsafli` | kara çarşaf | sivil | — |
| `genckadin` | at kuyruğu, kazak, kot | sivil | kazak |
| `takim` | lacivert takım elbise, kravat | sivil | — |
| `genc` | kapüşonlu, eşofman altı | sivil | kapüşonlu |
| `polis` | lacivert üniforma, şapka, kemer | `p.cop` | — |
| `cete` | eşofman üstü, bıyık | `p.gang`, `p.kaba` | ceket (çetenin rengi) |
| `cocuk` | siyah eşofman takımı, beyaz spor ayakkabı, kısa saç; %90 boyda çizilir | `p.cocuk` (suça sürüklenen çocuk, `silahlar.js`) | — |

Sivillerde tip, ilk kurulumda ağırlıklı rastgele seçilip `p.kt`'ye yazılır (amca, teyze, genç kadın, genç 2; takım 1,4; çarşaflı 1,2).

## Hat

1. **Referans kareler (Higgsfield).**
   - Model ve ayarlar: `gpt_image_2_6`, `quality: max`, `resolution: 2k`, `aspect_ratio: 1:1`. Kare başına 7 kredi.
   - Önce **önden** kare: "strict T-pose, arms straight out horizontally, full body head to feet, pure white seamless background, no text, no logos".
   - Sonra **yandan** ve **arkadan**: önden karenin iş kimliği `image_references` olarak verilir; komut "the exact same person, same clothes… now seen from the exact LEFT SIDE / directly BEHIND" der. Üç kare de aynı kıyafet ve aynı duruşta çıktı.
   - **Boyanacak giysi beyaz** çizilir (tişört, kazak, kapüşonlu, başörtüsü, çete ceketi). Oyun rengi sonradan verir.
2. **3D (Meshy, doğrudan).**
   - `multi_image_to_3d`: önden, yandan, arkadan URL'ler (önden ilk), `pose_mode: 't-pose'`, `should_remesh: true`, `target_polycount: 8000`, `topology: 'triangle'`. Model başına 30 kredi (meshy-7.1).
   - `check_rigging` (1 kredi): dokuzu da `biped`, riggable.
   - `rig_model` (5 kredi, Mixamo iskeleti, 28 kemik): yürüme ve koşu klipleri bedava gelir; `download_model(format:'glb', animation:'walking'|'running')`.
   - `animate_model` (3 kredi): bekleme klibi. **`action_id: 243` (Idle 3)** kullan. İlk denenen `0` (Idle) gövdeyi 90° döndürüp elini beline koyuyordu, sokak yayası için fazla hareketliydi.
3. **Blender (`tools/blender/karakterler.py`).**
   - Komut:
     ```
     blender -b -P tools/blender/karakterler.py -- <glb klasörü> assets/karakterler [ad ...]
     ```
   - Klasörde karakter başına `<ad>_yuru.glb`, `<ad>_kos.glb` ve `<ad>_dur.glb` beklenir.
   - Mesh, deri ağırlıkları ve dinlenme duruşu yürüme dosyasından alınır.
   - Boy 1,75 m'ye ölçeklenir. Eksenler oyuna çevrilir (y yukarı; model +z'ye bakar).
   - Klipler 30 fps'te kemik başına dördey (quaternion) olarak örneklenir. Kalça yalnız yüksekliğini taşır, yer değiştirmesi silinir.
   - `adim` alanı, basan ayağın geriye kayma hızından bir döngüde gidilen yolu ölçer: yürüme ~1,45 m, koşu ~3 m.
   - Çıktı: `assets/karakterler/<ad>.json` (≈300 KB) ve `<ad>.jpg` (1024 px).
4. **Oyun (`karakterler.js`).**
   - `pedMesh` önce `KARAKTER.kur(p, oyuncuMu)` çağırır. Model yüklenmemişse `null` döner ve kutu insan çizilir. Model gelince kutular kaldırılır, sync3 yenilerini kurar.
   - Kurulum: her insanın kendi `THREE.Bone` zinciri ve `Skeleton`'ı var. Geometri ve malzeme tipler arasında paylaşılır.
   - **Animasyon** (`KARAKTER.poz`, `poseHuman`'dan):
     - Hız `p.step` değişiminden ölçülür.
     - Klip seçimi: 0,35 m/s altında bekleme, 2,9 m/s altında yürüme, üstünde koşu.
     - Yürüme ve koşu yola göre ilerler (ayak kaymaz). Çok hızlıda tempo 1,6 katla sınırlı.
     - Klip geçişleri 0,22 s'de karışır.
     - Kemik dördeyleri `slerpFlat` ile örneklenir; `AnimationMixer` kullanılmaz.
   - **Boya:** Dokudaki parlak ve doygunluğu düşük pikseller maskeye çıkar (araclar.js ile aynı yol). Maske yalnız tipin `boya` yükseklik aralığında uygulanır. Böylece tişört boyanır, beyaz ayakkabılar beyaz kalır.
   - **Yere düşen insan:** yan yatırılır ve bekleme duruşunda donar.

## Suça sürüklenen çocuk

![Çocuğun üç açıdan referans kareleri](cocuk-referans.jpg)

Aynı hatla üretildi (önden kare yaşı ve kıyafeti tarif eder, yandan ve arkadan kareler önden karenin kimliğine bağlıdır). Blender çıktısı: 8000 üçgen, 6110 köşe, 28 kemik; yürüme adımı 1,43 m, koşu 2,92 m. Elindeki bıçak ve oyuncunun silahları modelde yok, `silahlar.js` kodla kurup sağ ele bağlar.

## Oyuncunun yumruk klibi

Yalnız `oyuncu` modelinde `yumruk` klibi var: `animate_model` ile rig görevine `action_id: 210` (Boxing Guard, Prep Straight Punch) uygulandı, 3 kredi. İş kimliği `01a25a51-eaf7`. GLB `oyuncu_yumruk.glb` adıyla öteki kliplerin yanına konup Blender betiğiyle aktarılır (betik bu klibi varsa alır). Klipte 0–40. kareler boks duruşu, 46 hazırlık, 57 kol en ileride, 86 yeniden duruş. `yumruk.js` klibi `p.ustKlip` ile yürüme kliplerinin üstüne karıştırır (`KARAKTER.poz`: `w` üst gövde, `wa` kalça ve bacak ağırlığı).

## Düşme ve ölüm klipleri

Her tipe beş tek seferlik klip eklenir. Klipler Mixamo'dan indirildi (ücretsiz; X Bot iskeleti, FBX, Without Skin, 30 fps). Depoda ham FBX yok; yalnız dönüştürülmüş `assets/karakterler/klipler.json` var (~145 KB, tüfekli hareket klipleri dahil).

| Oyundaki klip | Mixamo klibi | Ne zaman |
|---|---|---|
| `olum` | Dying Backwards | önden vurulup ölen (keskin nişancı sinematiği dahil) |
| `olumOn` | Standing React Death Forward | arkadan vurulup ölen (mermi yayanın baktığı yöne gidiyorsa) |
| `dusme` | Flying Back Death | 9 m/s'den hızlı araç çarpması |
| `dusmeYavas` | Falling Down | 5–9 m/s araç çarpması |
| `bayilma` | Knocked Out | yumrukla yere serilen, sersemleyip düşen |

Seçim `karakterler.js` içindeki `yerKlip`'te:
- `p.ezik`: 1 hızlı, 2 yavaş araç çarpması (`index.html` `arabaCarp`). Çarpılan yaya araca dönük düşer.
- `p.vurA`: merminin gidiş yönü (`silahlar.js` `vur`).

Klip son karesinde durur. Kalça kayması da oynar: yaya 1–1,4 m geriye ya da öne savrulur. Ayağa kalkan yaya `p.down`'ın son 0,9 saniyesinde klibi geri oynatır.

Dönüştürme:

```powershell
& "C:\Program Files\Blender Foundation\Blender 3.3\blender.exe" -b -P tools/blender/ortak_klip.py -- <fbx klasörü> assets/karakterler/klipler.json
```

`ortak_klip.py` şunları yapar:
- Varsayılan eşlemeyi (yukarıdaki tablo) kullanır; başka dosya için `ad=dosya` verilir.
- Parmaklar dışındaki 22 kemiğin her karedeki model uzayı dönmesini yazar.
- Baştaki durgun bekleyişi ve sondaki yatışı kırpar.

Aktarım `aktar()` ile şöyle işler:
- Kemikler `mixamorig:` öneki atılarak adla eşlenir.
- Her kemiğe kaynağın dinlenmeye göre model uzayındaki dönme farkı uygulanır: W_hedef = W_kaynak(t) · W0_kaynak⁻¹ · W0_hedef.
- Bu yüzden iki iskeletin kemik eksenlerinin farklı olması sorun değil; ikisi de T duruşunda olmalı.
- Kalça yüksekliği ve kayması, kalça dinlenme yüksekliği oranıyla ölçeklenir.

Aynı betik Meshy `animate_model` GLB'lerini de okur.

`klipler.json` yoksa (`ORTAK_VAR=false`) `olum` ve `dusme` prosedüreldir: `yigilma()` bunları bekleme duruşundan kurar. Öteki üç klip o zaman bu ikisine düşer.

### Oyuncunun tüfekli hareketi

Oyuncunun elinde M16 ya da keskin nişancı tüfeği varken üç klip daha oynar:

| Oyundaki klip | Mixamo klibi |
|---|---|
| `durT` | Rifle Idle |
| `yuruT` | Rifle Walk |
| `kosT` | Rifle Run |

Bu klipler yalnız `oyuncu` modeline aktarılır. Seçimi `karakterler.js` içindeki `tufekli()` yapar. Kollar yine `silahlar.js` IK'sıyla silaha uzanır; klip gövdeyi ve bacakları verir. Meshy koşusunda gövde geriye yaslanıp tüfek yüksekte kalıyordu.

Döngü kliplerinde (Mixamo "In Place") adım boyu, yere basan ayağın kalçaya göre geriye kayma hızından ölçülür (`ortak_klip.py`):
- Rifle Walk: 1,54 m, 1,18 m/sn
- Rifle Run: 2,89 m, 4,34 m/sn

Bu değerler X Bot boyundadır; oyunda kalça oranıyla ölçeklenir. Yürüme temposu alınan yola bağlı olduğu için ayak kaymaz.

Yayalar için Standard Walk/Run ve Breathing Idle da denendi. Her tipin kendi iskeletinde üretilen Meshy klipleriyle yan yana çizildiğinde belirgin bir üstünlükleri yoktu. Aktarım payı da taşıdıkları için (teyzede daha çok) bağlanmadı. İstenirse aynı betikle `dur=`, `yuru=`, `kos=` eşlemesiyle dönüştürülebilir.

Aktarımın doğruluğu (eski yerel fark yöntemiyle, Meshy iskeletleri arasında) ölçüldü: oyuncunun `Idle 3` klibi başka tiplere aktarılıp tipin kendi klibiyle kıyaslandığında ortalama sapma amca 3,3°, çocuk 3,6°, polis 2,4°, teyze 8,2° (teyzede en çok 37°).

## Kredi

- Higgsfield: 30 × 7 = **210** (10 önden, 10 yandan, 10 arkadan).
- Meshy: **417**, kalem kalem:
  - 10 × 30 model = 300
  - 10 × 1 rig denetimi = 10
  - 10 × 5 rig = 50
  - 19 × 3 bekleme = 57 (ilk deneme `Idle` 27, son hâli `Idle 3` 30)

## İş kimlikleri

| Tip | Higgsfield önden | Meshy model | Meshy rig | Meshy bekleme (Idle 3) |
|---|---|---|---|---|
| oyuncu | a31c6249 | 01a25741-841a | 01a25745-03a5 | 01a2574b-6024 |
| amca | a13817cb | 01a25741-9f16 | 01a25745-0725 | 01a2574b-6205 |
| teyze | 545072f9 | 01a25741-b8c3 | 01a25745-0a5e | 01a2574b-6475 |
| carsafli | 2042ac66 | 01a25741-d254 | 01a25745-0d64 | 01a2574b-66cc |
| genckadin | 04237657 | 01a25741-eb25 | 01a25745-105e | 01a2574b-68ad |
| takim | 20ca6a41 | 01a25742-0484 | 01a25745-140e | 01a2574b-6aea |
| genc | b1974bc3 | 01a25742-1dda | 01a25745-1732 | 01a2574b-6d6d |
| polis | 036b6be8 | 01a25742-3575 | 01a25745-19e3 | 01a2574b-6fb6 |
| cete | 38253920 | 01a25742-4dc5 | 01a25745-1caf | 01a2574b-7248 |
| cocuk | b6b4d983 (yan e036132e, arka 6be0c6ac) | 01a257dc-c13b | 01a257e1-7da6 | 01a257e3-172a |

## Bilinen sınırlar

- **Saldırı ve vurulma kliplerinde** kemik animasyonu yok; kavga eski sistemle sürer.
- **Düşme ve ölüm** klipleri tek X Bot iskeletinden aktarıldığı için uzuvlar bazen zemine biraz girer ya da havada kalır; yerde yatış zemin eğimini izlemez.
- **Performans:** 150 m içinde ~143 iskeletli insan masaüstünde bir karede ~4,6 ms çizim tutuyor (310 bin üçgen, gölge dahil). Telefonda ölçülmedi.
- **2D görünüm** prosedürel kalır (`drawPed`).
- **Dövüş ekranında** bu tiplerin salon oyunu tarzı 2D sprite'ları kullanılır (`docs/dovus.md`).
