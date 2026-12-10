// Kök dizindeki kahve-kural.js'i sunucu fonksiyonunun okuduğu yere kopyalar.
// Supabase fonksiyonu yalnız supabase/functions altındaki dosyaları paketler; kuralların tek kaynağı yine kökteki dosyadır.
// Kullanım: node tools/kahve/kural_esitle.js   (tools/test/kahve.js iki dosya ayrışırsa hata verir)
const fs = require('fs'), path = require('path');
const kok = path.join(__dirname, '..', '..');
const kaynak = path.join(kok, 'kahve-kural.js'), hedef = path.join(kok, 'supabase', 'functions', '_shared', 'kahve-kural.js');
fs.mkdirSync(path.dirname(hedef), { recursive: true });
fs.copyFileSync(kaynak, hedef);
console.log('kopyalandı:', path.relative(kok, hedef));
