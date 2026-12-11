// Ses uyarlayıcısı (docs/tasarim/ses-plani.md, S1): oyunun 18 dosyada ~140 kez kullandığı eski adları
// (AC, audio, tone, noise) aynı imzayla kurar ve ses çekirdeğine (ses/cekirdek.js) yönlendirir.
// Oyunun global değişkenlerine bağlı ses kodu yalnız bu dosyada toplanır; çekirdek oyundan habersizdir.
// index.html'deki ana betikten önce yüklenir: eski adlar oyun kodu çalışmadan önce hazır olur.

// Ses bağlamı: ilk kullanıcı etkileşimine kadar null. Motor, siren ve radyo kodu "AC yoksa ses yok" diye buna bakar.
let AC = null;
SES.hazir(a => { AC = a; });

// Bağlamı açar ya da askıdaysa sürdürür (tuş, dokunma, tıklama işleyicileri çağırır).
function audio() { return SES.baglam(); }
// Kısa ton ve gürültü; bus verilmezse 'efekt'.
function tone(freqs, dur, type = 'square', vol = 0.08, bus) { SES.tone(freqs, dur, type, vol, bus); }
function noise(dur, vol = 0.3, bus) { SES.noise(dur, vol, bus); }
