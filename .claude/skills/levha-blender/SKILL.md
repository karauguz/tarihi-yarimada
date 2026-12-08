---
name: levha-blender
description: İstanbulmaca oyununa (depo: tarihi-yarimada) trafik levhası, yön tabelası ya da başka küçük sokak donatısı (direk, pano, bariyer, bank…) eklerken veya değiştirirken kullan. Blender'ı arayüzsüz çalıştırıp bmesh ile model kurma, assets/levhalar.json'a aktarma, levhalar.js'de yerleştirme ve oyun içinde görsel doğrulama adımlarını anlatır.
---

# Levha hattı: Blender → JSON → three.js

Oyun three.js r149'un global derlemesini kullanır ve GLTFLoader yoktur. Bu yüzden modeller glTF yerine düz köşe dizileri olarak JSON'a yazılır.

## 1. Modeli Blender'da kur

- Betik: `tools/blender/levhalar.py`. Her model bir `bmesh` fonksiyonuyla kurulur: `levha(kose)`, `silindir(r,h,seg)`, `kutu(sx,sy,sz,merkez)`.
- Eksenler: Blender'da Z yukarı, ön yüz -Y. Dışa aktarırken `(x,y,z) → (x,z,-y)` ile three.js'e çevrilir (Y yukarı, ön yüz +Z).
- `levha()` ön yüzü `extrude_face_region(use_keep_orig=True)` ile `KAL` kalınlığında arkaya çıkarır, normalleri `recalc_face_normals` ile dışa çevirir, ön kenara `PAH` kadar pah kırar.
  - `use_keep_orig` unutulursa ön yüz silinir ve dokusuz bir levha kalır.
- `disari(me, uv_kutu)` mesh'i iki gruba ayırır:
  - `yuz`: z=0'daki ön yüz, uv'si 0..1 olarak verilir.
  - `metal`: geri kalan her şey, uv'siz.
  - `uv_kutu=False` verilirse modelin tamamı metal sayılır (direk, kiriş).

Çalıştır:

```powershell
& "C:\Program Files\Blender Foundation\Blender 3.3\blender.exe" -b -P tools/blender/levhalar.py -- assets/levhalar.json
```

Çıktının son satırı `LEVHALAR assets/levhalar.json <n> model <m> ucgen` olmalı. JSON biçimi şöyle: `{surum, modeller:{ad:{yuz:{p,n,uv}, metal:{p,n}}}}`.

## 2. Yüzü çiz, yerleştir (`levhalar.js`)

- **Yüz dokusu:** `cizYuz(c,l,W,H)` levha türüne göre tuvale çizer. Yazı ve oklar burada; turistik piktogramlar `assets/ui/turistik.png`'den gelir. Yeni tür eklemek için buraya bir dal ekle, `MODEL` tablosunda türü bir Blender modeline bağla, `PXM` (piksel/metre) ve gerekiyorsa `BOY` tablolarına da gir. Panonun boyutunu metne göre `panoBoyut` hesaplar.
- **Yerleşim:** `kur()` yol grafiğinden (`EDGES`, `NODES`, `NADJ`, `RW`) kuralla yer seçer.
  - `kenar(e,s,ileri)` sağ kaldırımda boş bir nokta bulur; `d` yönü yolun gidiş yönüdür.
  - `yakinVar(tür,x,y,r)` aynı türden levhaları en az `r` metre aralıkla tutar.
  - Levha yüzü yaklaşan sürücüye bakar: normal = −gidiş yönü. Trafik sağdan akar.
- **3D:** `doseme3(k)` her döşeme (`TS` boyunda) için tek bir doku atlası ile iki mesh kurar: yüz ve metal. Model `tasi()` ile `{x,y,z,ps,pc,sx,sy,sz,rz}` dönüşümünden geçer.
  - Oyunun dünya koordinatı `(x, y)` three.js'te `(x, h, y)` olur. Yüz normali `(sinψ, cosψ)`, yerel +X ise `(cosψ, −sinψ)` yönündedir.
- **2D:** `ciz2` direk çizgisi ile her zaman dik duran küçük bir simge çizer (`SC ≥ 5.5` iken).
- **Yer işaretleri:** zebra ve dur çizgisi `LAYERS`'a `zebra` / `durcz` katmanı olarak eklenir. Kirlenen yer döşemeleri yeniden çizilir.

## 3. Oyunda doğrula

Yerel sunucuyu başlat (`.claude/launch.json` içindeki `harita`: `python -m http.server 8765`) ve tarayıcı panelinde `window.LEVHA` nesnesine bak:

```js
LEVHA.say                              // türlere göre sayı
LEVHA.liste.find(l => l.t === 'dur')   // örnek levha {t,x,y,dx,dy,...}
LEVHA.yukle(x, y, r)                   // o çevredeki 3D döşemeleri hemen kur
```

Kamerayı levhanın önüne koyup `R3.renderer.render(R3.scene, kamera)` ile bir kare al. Şunları kontrol et:

- yazı aynalanmış mı
- yüz yaklaşan sürücüye mi bakıyor
- yükseklik doğru mu (levha merkezi yerden 2,3 m; pano altı 2,5 m)
- gece görünümü

**Panel gizliyken:** `requestAnimationFrame` durur ve ekran görüntüleri bayat kalır. O durumda kareyi `toDataURL` ile al, küçük bir yerel POST sunucusuyla diske yaz, sonra dosyayı oku.

## Kurallar

- Levhalar gerçek ölçüye yakındır (TS EN 12899, şehir içi küçük boy). Oyunda okunabilsinler diye `OL=1,35` ile büyütülür; sokak tabelası `1,25` ile.
- Döşeme başına yalnızca iki çizim çağrısı (yüz + metal) olur. Yeni tür eklerken bu birleştirmeyi bozma.
- Renk ve yazı dili arayüz kitiyle aynıdır (`docs/arayuz-kiti.md`).
