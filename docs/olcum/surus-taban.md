# Sürüş taban ölçümü

Üreten: `node tools/surus/olcum.js --yaz`. Test: `node tools/test/surus.js` (değerler bu dosyadan sapmamalı).
Düz ve engelsiz zemin, oyuncu güçlendirmesi yok, sabit adım 60 Hz. Fizik kodu `index.html`deki `carPhys`.
Fren: 100 km/s'ten, bu hıza çıkamayan araçta azami hızın %90'ından. Dönüş: 50 km/s (ya da azami hızın %90'ı), tam direksiyon, hız sabit.
El freni açısı: aynı hızdan el freni ve tam direksiyonla, araç durana kadar burnun döndüğü en büyük açı. "—": ölçüt bu araçta oluşmadı.

| Araç | 0–100 (sn) | Azami (km/s) | Fren (m) | Fren başı (km/s) | Dönüş yarıçapı 50 (m) | Yanal g 50 | El freni açısı (°) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fiyat Egeya (`egea`) | 4,13 | 180 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Tufaş Şahinci (`dogan`) | 6,47 | 147,6 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Tufaş Kartalcık (`korola`) | 6,18 | 151,2 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Murad 124 (`klio`) | 6,78 | 144 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Renol 12 Torus (`megan`) | 5,28 | 162 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Anatol A1 (`anatol`) | 7,53 | 136,8 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Tokk T-10 (`pasat`) | 2,65 | 187,2 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Fiyat Doblu (`doblu`) | 5,17 | 158,4 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Anatol STC-61 (`m3`) | 2,43 | 223,2 | 20,64 | 100 | 7,37 | 2,667 | 161,2 |
| Mersedes 124 Kasa (`merso`) | 4,55 | 187,2 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Bemve M-Beş (`bemve`) | 1,87 | 302,4 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Avdi A-Altı (`avdi`) | 2,48 | 252 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Porşa 9-Bir-Bir Turbo (`porsa`) | 1,72 | 320,4 | 18,71 | 100 | 7,37 | 2,667 | 161,2 |
| Ferrara Rosso F8 (`ferro`) | 1,62 | 316,8 | 18,71 | 100 | 7,37 | 2,667 | 161,2 |
| Lambordana Toro (`lambo`) | 1,48 | 327,6 | 18,71 | 100 | 7,37 | 2,667 | 161,2 |
| Bugatta Şiron (`bugi`) | 1,25 | 417,6 | 18,71 | 100 | 7,37 | 2,667 | 161,2 |
| Taksi (Egeya) (`taxi`) | 4,13 | 180 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Dolmuş (Fort Tranzit) (`dolmus`) | 6,92 | 129,6 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| İETT Otobüsü (`bus`) | — | 72 | 14,95 | 64,8 | 7,37 | 2,667 | 161,2 |
| Polis (Egeya) (`police`) | 2,9 | 201,6 | 23,03 | 100 | 7,37 | 2,667 | 161,2 |
| Kırmızı Spor Motor (`spor`) | 2,18 | 187,2 | 26,06 | 100 | 5,67 | 3,469 | 160,4 |
| Sarı Skuter (`skuter`) | — | 97,2 | 19,98 | 87,5 | 5,67 | 3,469 | 160,4 |
| Siyah Kruvazör (`kruvazor`) | 2,92 | 162 | 26,06 | 100 | 5,67 | 3,469 | 160,4 |
| Kurye Motoru (`kurye`) | 4,07 | 122,4 | 26,06 | 100 | 5,67 | 3,469 | 160,4 |

## Kare hızına bağlılık

Bugünkü fizik değişken zaman adımıyla çalıştığı için aynı araç farklı kare hızlarında farklı sonuç verir (egea):

| fps | 0–100 (sn) | Fren (m) | Dönüş yarıçapı 50 (m) | El freni açısı (°) |
| --- | --- | --- | --- | --- |
| 30 | 4,133 | 22,691 | 7,37 | 160,02 |
| 60 | 4,133 | 23,035 | 7,373 | 161,19 |
| 144 | 4,125 | 23,236 | 7,375 | 159,86 |
