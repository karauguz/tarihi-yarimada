# Sürüş taban ölçümü

Üreten: `node tools/surus/olcum.js --yaz`. Test: `node tools/test/surus.js` (değerler bu dosyadan sapmamalı).
Düz ve engelsiz zemin, oyuncu güçlendirmesi yok. Kare 60 fps, fizik 120 Hz sabit adım. Fizik kodu `index.html`deki `carPhys`.
Fren: 100 km/s'ten, bu hıza çıkamayan araçta azami hızın %90'ından. Dönüş: 50 km/s (ya da azami hızın %90'ı), tam direksiyon, hız sabit.
El freni açısı: aynı hızdan el freni ve tam direksiyonla, araç durana kadar burnun döndüğü en büyük açı. "—": ölçüt bu araçta oluşmadı.

| Araç | 0–100 (sn) | Azami (km/s) | Fren (m) | Fren başı (km/s) | Dönüş yarıçapı 50 (m) | Yanal g 50 | El freni açısı (°) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fiyat Egeya (`egea`) | 4,13 | 180 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Tufaş Şahinci (`dogan`) | 6,47 | 147,6 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Tufaş Kartalcık (`korola`) | 6,18 | 151,2 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Murad 124 (`klio`) | 6,78 | 144 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Renol 12 Torus (`megan`) | 5,28 | 162 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Anatol A1 (`anatol`) | 7,53 | 136,8 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Tokk T-10 (`pasat`) | 2,65 | 187,2 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Fiyat Doblu (`doblu`) | 5,17 | 158,4 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Anatol STC-61 (`m3`) | 2,43 | 223,2 | 20,82 | 100 | 7,37 | 2,667 | 160,7 |
| Mersedes 124 Kasa (`merso`) | 4,55 | 187,2 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Bemve M-Beş (`bemve`) | 1,87 | 302,4 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Avdi A-Altı (`avdi`) | 2,48 | 252 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Porşa 9-Bir-Bir Turbo (`porsa`) | 1,72 | 320,4 | 18,88 | 100 | 7,37 | 2,667 | 160,7 |
| Ferrara Rosso F8 (`ferro`) | 1,62 | 316,8 | 18,88 | 100 | 7,37 | 2,667 | 160,7 |
| Lambordana Toro (`lambo`) | 1,48 | 327,6 | 18,88 | 100 | 7,37 | 2,667 | 160,7 |
| Bugatta Şiron (`bugi`) | 1,25 | 417,6 | 18,88 | 100 | 7,37 | 2,667 | 160,7 |
| Taksi (Egeya) (`taxi`) | 4,13 | 180 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Dolmuş (Fort Tranzit) (`dolmus`) | 6,92 | 129,6 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| İETT Otobüsü (`bus`) | — | 72 | 15,06 | 64,8 | 7,37 | 2,667 | 160,7 |
| Polis (Egeya) (`police`) | 2,9 | 201,6 | 23,21 | 100 | 7,37 | 2,667 | 160,7 |
| Kırmızı Spor Motor (`spor`) | 2,2 | 187,2 | 26,23 | 100 | 5,67 | 3,469 | 161,4 |
| Sarı Skuter (`skuter`) | — | 97,2 | 20,13 | 87,5 | 5,67 | 3,469 | 161,4 |
| Siyah Kruvazör (`kruvazor`) | 2,92 | 162 | 26,23 | 100 | 5,67 | 3,469 | 161,4 |
| Kurye Motoru (`kurye`) | 4,07 | 122,4 | 26,23 | 100 | 5,67 | 3,469 | 161,4 |

## Kare hızına bağlılık

Fizik sabit adımda: aynı girdi senaryosu (2 sn gaz, 1 sn gaz ve direksiyon, 1 sn fren, 1,5 sn el freni ve direksiyon) her kare hızında aynı yerde biter. 0–100 ve fren mesafesi gibi eşik ölçütleri yalnız kare çözünürlüğü (1/fps sn) kadar oynar (egea):

| fps | Senaryo sonu x, y (m) | Senaryo sonu yön (°) | Senaryo sonu hız (km/s) | 0–100 (sn) | Fren (m) | Dönüş yarıçapı 50 (m) | El freni açısı (°) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 30 | 24,4297; 26,2069 | 36,915 | 0,002 | 4,133 | 23,211 | 7,37 | 160,66 |
| 60 | 24,4297; 26,2069 | 36,915 | 0,002 | 4,133 | 23,208 | 7,373 | 160,66 |
| 144 | 24,4297; 26,2069 | 36,915 | 0,002 | 4,125 | 23,206 | 7,375 | 160,62 |
