---
name: arayuz-gorseli
description: İstanbulmaca oyununun (depo: tarihi-yarimada) arayüz kiti için yeni görsel (yükleme sahnesi, kapak, logo, simge, piktogram) üretirken veya var olanı yenilerken kullan. Higgsfield'da model seçimi, kredi tahmini, "gece dolmuşu" görsel dili (suç-macera oyunu HUD'u + Türk sokak kültürü), saydam zemin kontrolü ve görselin assets/ui'ye işlenip arayuz.js'e bağlanma adımlarını anlatır.
---

# Arayüz görseli üretimi (Higgsfield)

Önce `docs/arayuz-kiti.md` dosyasını oku: renkler, yazılar, düzen ve var olan görseller orada. Tasarım kararlarında `frontend-design` ve `ui-ux-pro-max` skill'lerini de yükle.

## Görsel dil

Hedef "eski usul" değil, çağdaş sokak kültürü. Kullanıcı çini ve emaye plaka dilini reddetti; bunlara dönme.

- **Kullan:** kamyon ve dolmuş arkası krom yazı, taksi sarısı, nazar boncuğu, büfe neonu, simit, çay bardağı, vapur, martı, Yeşilçam el boyaması afiş dramı.
- **Oyun tarafı:** kalın mürekkep konturlu, cel-shaded çizgi roman sahneleri, büyük yüzen yazılar.
- **Kopyalama:** Var olan bir oyunun logosunu, yazı tipini ya da karakterlerini kopyalama. Komutta oyun adı geçirme; üslubu kendi kelimelerinle tarif et.

## 1. Üret

- **Model seçimi:** önce `models_explore` (`action: list`, `type: image`) ile listeye bak, sonra:
  - **Karakterli çizim sahneler** (yükleme ekranı): `nano_banana_2_1`, `resolution: 2k`, `thinking_level: high`. Görsel başına 2 kredi.
  - **Yazı içeren işler** (logo, Türkçe harfler), **saydam zemin** (simge, logo) ve **ana kapak**: `gpt_image_2_6`, `quality: max`, `resolution: 2k`. Görsel başına 7 kredi.
- **Maliyet:** Üretmeden önce `estimate_image_cost` ile kredi tahmini al.
  - Birden çok görseli tek bir `generate_image_batch` içinde gönder.
  - Kritik işlerde (logo, kapak) iki varyant ya da iki model üret, karşılaştır.
- **Sahne komutu:** `docs/arayuz-kiti.md` içindeki ortak üslup cümlesini olduğu gibi kullan.
  - Karakterleri sağ yarıya koy, sol tarafı sade bırak; başlık menüsü ve yükleme yazısı oraya oturur.
  - Komuta "No text, no letters, no logos" ekle, tabelalar yalnız soyut şekil göstersin.
- **Simge sayfaları:** ızgarayı ve sırayı komutta açıkça yaz: "4 by 4 grid, row by row: 1 …, 2 …".

## 2. Kontrol et

- Read aracı alfa kanalını göstermez. Saydamlığı görmek için görseli bir macenta zemin üzerine bindirip öyle bak.
- Türkçe harfleri (İ, Ş, Ğ) ve ızgara hizasını tek tek kontrol et. Yanlışsa yalnız o görseli yeniden üret.

## 3. İşle ve bağla

- Görseli .NET `System.Drawing` ile işle (PowerShell). Makinede PIL yok.
  - Saydam görseli dolu sınırına kadar kırp.
  - Hedef boyuta indir: kapak 1920, yükleme sahnesi 1600, logo 720, simge sayfası 512.
  - Sahneleri JPEG (kalite 80–84), saydamları PNG kaydet.
- `assets/ui/` altına koy.
- Bağla:
  - **Yükleme sahnesi:** `yuklemeN.jpg` olarak adlandır ve `arayuz.js` içindeki `YUK` listesine ekle. Başlık ekranındaki geçişe ve yükleme ekranına kendiliğinden girer.
  - **Simgeler:** `SIM` tablosuna ekle ve `sim('#seçici','ad',px)` ile CSS maskesi olarak kullan. Maske `currentColor` alır, yani simge rengi CSS'ten gelir.
  - **Levha piktogramları:** `levhalar.js` içinde `TURISTIK` tablosu.
- Yeni görseli `docs/arayuz-kiti.md` tablosuna ekle; modeli, komutu ve harcanan krediyi yaz.
- Oyunu tarayıcı panelinde aç ve ekran görüntüsüyle bak. Şu düzenlerin hepsini kontrol et:
  - masaüstü 1280×720
  - kısa yatay ekran, 740×360 (dokunmatik)
  - dikey telefon (`mobile` ön ayarı)
