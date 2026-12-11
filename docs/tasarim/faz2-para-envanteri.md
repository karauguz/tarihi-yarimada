# Faz 2.0: para hareketleri envanteri

Çıkarıldığı commit: `faz1-temel` (main `6ffa381` tabanı). Yöntem: `grep 'money('` + `state.money =` aramaları.

**Tek giriş noktası:** cep parası yalnız `money(v, neden)` ile değişir (`index.html:615`). Doğrudan `state.money =` yazımı yalnız iki yerde, yeni karakterin ₺0 ile başlatılmasında (`index.html:603`). Bu, Faz 2 geçişini kolaylaştırır: gölge kip tek bir işlevi sarmakla başlar.

**Sayım:** 50 çağrı, 8 dosya. 26 kaynak (para doğar), 22 batak (para yok olur), 2 aktarım.

Hedef sütunu, `faz2-ekonomi-otoritesi.md`'deki dört doğrulama aracından hangisinin kullanılacağını söyler:
- **oturum**: `is_baslat` / `is_bitir`, süre ve mesafe denetimi
- **zar**: sunucu zarı ve tavan
- **sunucu**: hakkı bugün de sunucu hesaplıyor; yalnız para deftere yazılacak
- **tavan**: düşük değerli; saatlik tavanla serbest
- **batak**: harcama; sunucuda bakiye düşümü, istemciye güven gerekmez (oyuncu kendi parasını harcar)

## Kaynaklar (para doğar)

| Yer | Neden | Tutar | Hedef |
|---|---|---|---|
| `index.html:955` | Kurye teslimatı | iş ödemesi | oturum |
| `index.html:956` | 5 teslimat seri bonusu | 150 | oturum |
| `index.html:972` | Taksi ücreti (hasar kesintili) | iş ödemesi | oturum |
| `index.html:2041` | Polis: şüpheli yakalandı | iş ödemesi | oturum |
| `index.html:2043` | Vardiya primi | 250 | oturum |
| `index.html:2068` | Otobüs durağı | iş ödemesi | oturum |
| `index.html:2069` | Sefer primi | 120 | oturum |
| `index.html:2119` | NPC görevi ödülü | görev | oturum |
| `index.html:2306` | Hikâye bölümü | bölüm | oturum (bölüm başına bir kez) |
| `index.html:2360` | Karakter bahşişi | bahşiş | tavan |
| `index.html:1371` | Keşif simgesi | 100 | sunucu (simge başına bir kez) |
| `index.html:1372` | Bütün simgeler | 2000 | sunucu (bir kez) |
| `index.html:1830` | Dövüş kulübü / kavga | ödül | oturum |
| `sokak.js:35` | Balık satışı | balık fiyatı | zar (tutma sunucuda) |
| `sokak.js:45` | Su / simit satışı | tane × fiyat | tavan |
| `sokak.js:55` | Kapkaç | yaya cüzdanı | zar + tavan |
| `pazar.js:111` | Eskiciye satış | eşya değeri | sunucu (eşya sunucudaysa) |
| `pazar.js:118` | Çanta dolu, eskiciye | eşya değeri | sunucu |
| `pazar.js:149` | Kendi tezgâhından satış | eşya fiyatı | oturum |
| `kahve.js:105` | Kahvehane derecesi | ödül | sunucu (masa sunucuda) |
| `yaris.js:208` | Sokak yarışı derecesi | ödül | sunucu (bugün de) |
| `mmo.js:313` | Boss ödülü | hasar katkısı | sunucu (bugün de) |
| `mmo.js:351` | Günlük görev | ödül | sunucu |
| `mmo.js:428` | Semt savunması | 150–300 × kademe | sunucu |
| `mmo.js:449` | Semt haracı | semt sayısı | sunucu (bugün de) |
| `mmo.js:100` | Çete üyesinin cebinden | rastgele | zar + tavan |

## Bataklar (para yok olur)

| Yer | Neden | Tutar |
|---|---|---|
| `index.html:979` | Trafiğe kapalı yol cezası | 50 |
| `index.html:982` | Araç boyama / plaka | maliyet |
| `index.html:988` | Tamirhane | onarım |
| `index.html:1006`, `1007` | Patlama: hastane, yaralanma | 150, 80 |
| `index.html:1590` | Ceza | değişken |
| `index.html:1666` | Araçlar garaja çekildi | 50 |
| `index.html:1680` | Araç satın alma | fiyat |
| `index.html:1681` | Giriş ücreti (arena) | ücret |
| `index.html:1835` | Kavgada cüzdanı aldılar | kayıp |
| `silahlar.js:191` | Ceza | değişken |
| `silahlar.js:246`, `251` | Çocuk olayı | değişken |
| `tunel.js:42` | Avrasya Tüneli geçiş ücreti | sabit |
| `sokak.js:39` | Koli su / simit tablası alışı | sabit |
| `pazar.js:108` | Pazardan eşya alımı | fiyat |
| `pazar.js:110` | Tezgâh altı mal | fiyat |
| `pazar.js:134` | Tezgâh kirası | sabit |
| `kahve.js:106`, `313` | Çay | sabit |
| `mmo.js:257`, `259` | Esnaftan eşya alımı | fiyat |

## Aktarımlar

| Yer | Neden | Not |
|---|---|---|
| `mmo.js:265` | Eşya satıldı (esnafa) | sunucu eşyası; para bugün cebe istemcide ekleniyor |
| `mmo.js:268` | Kasadan cebe | sunucu kasası → istemci cebi. Faz 2'de iki hesap arası defter aktarımı. |

## Gözlemler

- **En büyük açık kaynaklar** oturumlu işler (kurye, taksi, polis, otobüs) ve kavga ödülü: bugün istemci istediği kadar çağırabilir.
- **Hızlı kazanç:** "sunucu" satırlarındaki ödüllerin hakkı zaten sunucuda hesaplanıyor (boss, yarış, haraç, kahvehane). Gölge kipte önce bunlar deftere yazılabilir; oyunda görünür bir değişiklik olmaz.
- **Bataklar** sunucuya taşınınca tavan gerekmez: oyuncu kendi bakiyesini harcar. Yalnız fiyat sunucuda tanımlı olmalı (istemci "₺1'e araç" diyememeli). Fiyatların veri tanımına taşınması (araç, eşya, ücretler) Faz 3'ün (içerik verisi) işidir.
- `money(-ceza)` ve `money(-fine)` gerekçesiz çağrılıyor. Defterde her satırın türü olacağı için bunlara neden eklenmeli.
