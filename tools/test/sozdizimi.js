// Söz dizimi denetimi: kök klasördeki ve oyun modülü alt klasörlerindeki (ses/) her .js dosyasını, index.html içindeki satır içi script'leri
// ve assets/ altındaki her .json dosyasını çalıştırmadan ayrıştırır. Bir hata varsa çıkış kodu 1 olur.
const fs = require('fs'), path = require('path'), vm = require('vm');
const kok = path.resolve(__dirname, '..', '..');
let hata = 0, sayi = 0;
const dene = (ad, fn) => { sayi++; try { fn(); } catch (e) { hata++; console.error('HATA ' + ad + ': ' + e.message); } };

for (const f of fs.readdirSync(kok).filter(f => f.endsWith('.js')))
  dene(f, () => new vm.Script(fs.readFileSync(path.join(kok, f), 'utf8'), { filename: f }));

// oyun kodunun alt klasörleri (index.html'den yüklenen modüller)
for (const d of ['ses'])
  for (const f of fs.readdirSync(path.join(kok, d)).filter(f => f.endsWith('.js')))
    dene(d + '/' + f, () => new vm.Script(fs.readFileSync(path.join(kok, d, f), 'utf8'), { filename: d + '/' + f }));

const html = fs.readFileSync(path.join(kok, 'index.html'), 'utf8');
let i = 0;
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
  const satir = html.slice(0, m.index).split('\n').length;
  dene(`index.html satır ${satir} script'i`, () => new vm.Script(m[1], { filename: `index.html#${++i}` }));
}

const gez = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? gez(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of gez(path.join(kok, 'assets')).filter(f => f.endsWith('.json')))
  dene(path.relative(kok, f), () => JSON.parse(fs.readFileSync(f, 'utf8')));

console.log(`${sayi} dosya denetlendi, ${hata} hata.`);
process.exit(hata ? 1 : 0);
