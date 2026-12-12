# Geliştirme kuralları

Bu kurallar Faz 0'da (güvenli geliştirme zemini) konuldu. Sonraki fazlarda da geçerlidir. Değiştirmek için proje sahibinin onayı gerekir.

## Testler

- Hiçbir test silinmez, gevşetilmez, atlanmaz (`test.skip`, `test.only`, `test.fixme` eklenmez) ve zaman aşımı test geçsin diye uzatılmaz.
- Başarısız bir test gizlenmez. Sonuç olduğu gibi raporlanır; düzeltme ayrı iş olarak ele alınır.
- Kararsız (bazen geçen) bir test kararsız diye raporlanır ve nedeni bulunur. Yeniden deneme sayısı artırılarak örtülmez.
- Yeni özellik, temel davranışını gösteren bir testle gelir (`tests/`).
- Geçici testler dosyada `GEÇİCİ` diye işaretlenir. Hangi fazda neyle değiştirileceği yanına yazılır.

## Fazlar ve onay

- Her faz onayla başlar ve sonuç raporuyla biter. Bir faz bitince sonraki faza kendiliğinden geçilmez.
- Faz sonu raporu şunları içerir: test sonuçları (önce/sonra), değişen dosyalar, mevcut özelliklere etki (`docs/korunacaklar.md`'ye göre), kalan işler ve açık riskler.
- Uygulama sırasında çıkan bir sorun varsayımla çözülmez. Önce bulgu ve önerilen çözüm raporlanır.

## Değişiklik düzeni

- Her faz kendi dalında yürür. Her iş kalemi ayrı commit olur; geri alınması gerekirse `git revert <sha>` yeter.
- Oyunun çalışma anını etkileyen bir değişiklik (ör. bağımlılık sürümü) kendi commit'inde tek başına durur.
- Geçmiş yeniden yazılmaz, zorla gönderme (`push --force`) yapılmaz.
- Paralel çalışma sürerken başkasının commit edilmemiş değişikliklerine dokunulmaz. Gerekirse ayrı bir git worktree kullanılır.

## Veri güvenliği

- Ölçüm, denetim ve test betikleri oyun verisine, Supabase'e ve oyuncu kayıtlarına yazmaz.
- Canlı veritabanında veri değiştiren her işlem (güncelleme, silme, migration) ayrı onay ister. Önce salt okunur sorguyla etkisi ölçülür.
- CI iş akışları en az yetkiyle çalışır (`contents: read`). Gizli anahtar gerektirmeyen denetimlere gizli anahtar verilmez.

## Faz 0 kapsamı dışında kalanlar

Faz 0'da ekonomiye, koordinat kökenine, `data.js`'e, harita üretimine, Supabase migration'larına ve oynanışa dokunulmaz. Bu işler Faz 1 ve sonrasının konusudur (`docs/tasarim/`).
