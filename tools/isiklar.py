"""OSM trafik ışıklarını (osm_raw/signals.json, sorgu: osm_raw/q_signals.txt) isiklar.js'in veri bölümüne yazar.
Kullanım:  python -I tools/isiklar.py osm_raw/signals.json isiklar.js
Kayıt: x, y (desimetre, oyun koordinatı), tür (0 kavşak ışığı, 1 tek yönlü ışık, 2 yaya geçidi ışığı, 3 flaşör).
Harita verisi © OpenStreetMap katkıcıları (ODbL)."""
import json, sys, re, os
SRC, JS = sys.argv[1], sys.argv[2]
_SEHIR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sehir', 'istanbul.json'), encoding='utf-8'))
LAT0, LON0 = _SEHIR['koken']; KX, KY = _SEHIR['kx'], _SEHIR['ky']   # kalıcı köken: tools/sehir/istanbul.json
el = json.load(open(SRC, encoding='utf-8'))['elements']
out = []
for e in sorted(el, key=lambda e: e['id']):
    t = e.get('tags', {})
    ts, yon = t.get('traffic_signals', ''), t.get('traffic_signals:direction', '')
    if t.get('highway') == 'crossing' or ts in ('pedestrian_crossing', 'crossing') or (t.get('crossing') == 'traffic_signals' and t.get('highway') != 'traffic_signals'):
        k = 2
    elif ts == 'blinker':
        k = 3
    elif yon in ('forward', 'backward'):
        k = 1
    else:
        k = 0
    x, y = (e['lon'] - LON0) * KX, (LAT0 - e['lat']) * KY
    out += [round(x * 10), round(y * 10), k]
veri = 'const VERI=[' + ','.join(map(str, out)) + '];'
s = open(JS, encoding='utf-8').read()
s = re.sub(r'// VERİ BAŞI\n.*?\n// VERİ SONU', '// VERİ BAŞI\n' + veri + '\n// VERİ SONU', s, flags=re.S)
open(JS, 'w', encoding='utf-8', newline='\n').write(s)
print(len(out) // 3, 'ışık')
