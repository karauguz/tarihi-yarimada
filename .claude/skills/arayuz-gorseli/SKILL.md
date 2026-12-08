---
name: arayuz-gorseli
description: Tarihi Yarımada oyununun arayüz kiti için yeni görsel (simge, panel, logo, kapak, piktogram, doku) üretirken veya var olanı yenilerken kullan. Higgsfield'da model seçimi, kredi tahmini, emaye plaka görsel dili, saydam zemin kontrolü ve görselin assets/ui'ye işlenip arayuz.js'e bağlanma adımlarını anlatır.
---

# Arayüz görseli üretimi (Higgsfield)

Önce `docs/arayuz-kiti.md` dosyasını oku: renkler, yazılar ve var olan görseller orada. Tasarım kararlarında `frontend-design` ve `ui-ux-pro-max` skill'lerini de yükle.

## 1. Üret

- **Model:** `gpt_image_2_6`, `quality: max`, `resolution: 2k`. Yazı içeren işlerde (logo, Türkçe harfler) en tutarlı sonucu bu model verdi.
  - Daha yeni bir model çıkmışsa önce `models_explore` ile karşılaştır.
- **Maliyet:** Üretmeden önce `estimate_image_cost` ile kredi tahmini al. Mevcut ayarlarla görsel başına 7 kredi.
  - Birden çok görseli tek bir `generate_image_batch` içinde gönder.
  - Kritik işlerde (logo, kapak) iki varyant üret.
- **Saydam zemin:** simge, panel, logo ve halka için `background: transparent` kullan.
- **Komut dili:** lacivert emaye (`#142A4C`), kemik beyazı (`#F2ECDF`), İznik renkleri (kobalt, turkuaz, domates kırmızısı). Önden ortografik görünüm, gölgesiz, "no text" (yazı istenmiyorsa).
  - Simge sayfaları için ızgarayı ve sırayı komutta açıkça yaz: "4 by 4 grid, row by row: 1 …, 2 …".

## 2. Kontrol et

- Read aracı alfa kanalını göstermez. Saydamlığı görmek için görseli bir macenta zemin üzerine bindirip öyle bak.
- Türkçe harfleri (İ, Ş, Ğ) ve ızgara hizasını tek tek kontrol et. Yanlışsa yalnız o görseli yeniden üret.

## 3. İşle ve bağla

- Görseli .NET `System.Drawing` ile işle (PowerShell). Makinede PIL yok.
  - Saydam görseli dolu sınırına kadar kırp.
  - Hedef boyuta indir: simge sayfası 512, panel 256, kapak 1920.
  - Fotoğraf benzeri görselleri JPEG, saydamları PNG kaydet.
- `assets/ui/` altına koy.
- Bağla:
  - **Simgeler:** `arayuz.js` içinde `SIM` tablosuna ekle ve `sim('#seçici','ad',px)` ile CSS maskesi olarak kullan. Maske `currentColor` alır, yani simge rengi CSS'ten gelir.
  - **Panel çerçevesi:** `border-image: url(assets/ui/plaka.png) 30 fill / 22px stretch`.
  - **Levha piktogramları:** `levhalar.js` içinde `TURISTIK` tablosu.
- Yeni görseli `docs/arayuz-kiti.md` tablosuna ekle; komutu ve harcanan krediyi yaz.
- Oyunu tarayıcı panelinde aç, ekran görüntüsüyle bak. Dokunmatik düzeni de kontrol et (`body.touch`, mobil görünüm).
