# İçerik paketleri

Oyun sistemlerinin (meslek, beceri, üretim, işletme) verisi burada durur; haritadan bağımsızdır.
Yeni bir meslek, beceri, eşya, reçete ya da işletme türü **kod yazmadan** ilgili JSON dosyasına bir kayıt eklenerek tanımlanır.
Her PR'da `node tools/denetim/icerik.js` bu dosyaları denetler (kırık başvuru, döngüsel reçete, geçersiz sayı → HATA).

Durum (Faz 3): veri ve denetim hazır, **oyuna henüz bağlı değil**. Oyun içi kullanım sunucu otoriteli ekonomiyle (Faz 2)
birlikte gelecek: üretim, eşya ve para sunucuda doğacağı için bu tanımlar önce sunucuya (Postgres katalog tabloları) yüklenecek.

## Dosyalar (`content/<paket>/`)

Her dosya `{ "aciklama", "surum", "kayitlar": [...] }` biçimindedir. Kimlikler `küçük_harf_rakam_ve_alt_çizgi`, 2–40 karakter,
dosya içinde benzersiz ve **kalıcıdır**: bir kimlik oyuncu verisine (envanter, defter) girdikten sonra değiştirilmez, silinmez.

| Dosya | Alanlar |
|---|---|
| `beceriler.json` | `id, ad, tur (uretim / hizmet), aciklama` |
| `meslekler.json` | `id, ad, ana_beceri, yan_beceriler[], silahsiz_ilerleme, aciklama` |
| `esyalar.json` | `id, ad, tur (hammadde / parca / urun), dal (beceri), deger (₺ başlangıç), yigin, kaynak (hammadde için)` |
| `receteler.json` | `id, cikti {esya, adet}, girdiler [{esya, adet}], beceri, min_seviye (1–100), sure_sn, istasyon, xp` |
| `isletme_turleri.json` | `id, ad, istasyonlar[], ilgili_meslekler[], ruhsat_ucreti, azami_calisan, aciklama` |

## Örnek: yeni reçete

```json
{"id": "pide", "cikti": {"esya": "pide", "adet": 2}, "girdiler": [{"esya": "hamur", "adet": 2}, {"esya": "et", "adet": 1}],
 "beceri": "gida", "min_seviye": 5, "sure_sn": 150, "istasyon": "mutfak", "xp": 15}
```

`pide` eşyası `esyalar.json`'a da eklenmelidir. `node tools/denetim/icerik.js --marj` reçetelerin girdi maliyetini ve çıktı değerini tablo olarak gösterir.

Yeni bir şehir ya da genişleme paketi ayrı bir klasör (`content/<paket>/`) olarak eklenebilir; denetim her klasörü ayrı paket sayar.
