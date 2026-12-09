// Testler için basit statik sunucu. Python'un http.server'ı büyük dosyaları Windows'ta yarıda kesebiliyor.
// Kullanım: node tools/test/sunucu.js [kök klasör] [port]
const http = require('http'), fs = require('fs'), path = require('path');
const kok = path.resolve(process.argv[2] || '.'), port = +process.argv[3] || 8799;
const tur = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.css': 'text/css', '.svg': 'image/svg+xml' };
http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(kok, u); if (!f.startsWith(kok)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': tur[path.extname(f)] || 'application/octet-stream', 'Content-Length': d.length, 'Cache-Control': 'no-store' });
    r.end(d);
  });
}).listen(port, '127.0.0.1', () => console.log('sunucu hazır: http://127.0.0.1:' + port));
