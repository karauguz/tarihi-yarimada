# Simge modellerinin kaynağı

İki model de Sketchfab'dan, [Creative Commons Atıf 4.0](https://creativecommons.org/licenses/by/4.0/) lisansıyla alındı. Lisans ticari kullanıma ve değiştirmeye izin verir; tek şartı yazarın adını, kaynağı ve lisansı göstermek ve değişiklik yapıldığını belirtmektir. Oyunda başlık ekranında, depoda `README.md`'de yazılıdır.

| Dosya | Model | Yazar | Kaynak | Yapılan değişiklik |
|---|---|---|---|---|
| `ayasofya.json` | Hagia Sophia | Iron Furkan 7 (@firkancelebi) | https://sketchfab.com/3d-models/hagia-sophia-63d3b49f01be4f4995cc08b7f8b66ada | Çevredeki şehir parçası ve zemin plakası atıldı, yalnız Ayasofya gövdesi, türbeler ve minareler alındı; 1,62 ile ölçeklendi, kurala göre boyandı (duvar, kurşun kubbe, dam, minare). |
| `kizkulesi.json` | Maiden's Tower | Erbay Çelik (@erbaycelik) | https://sketchfab.com/3d-models/maidens-tower-37f24564b1c446e7b2e99d5ae635ceda | Deniz, deniz dibi, balık, martı, yelkenli ve bulutlar atıldı; kaya deniz seviyesinden kesildi; 5,5 ile ölçeklendi; malzeme renkleri köşe rengine yazıldı. |

Yeniden üretmek için Sketchfab'dan iki modelin GLB'sini (`hagia_sophia.glb`, `maidens_tower.glb`) bir klasöre indirip:

```
blender -b -P tools/blender/simgeler.py -- <glb klasörü> assets/simgeler
```
