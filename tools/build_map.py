"""OSM verisini (osm_raw/*.json) oyunun okuduğu data.js dosyasına çevirir.
Kullanım:  python -I tools/build_map.py osm_raw data.js
Kalıcı yapı kimliği: tools/sehir/istanbul-yapilar.tsv varsa her binaya yid verilir (önceki data.js ile eşleştirilir) ve
data.js'e 'Y' dizisi eklenir. Kayıt defterini ilk kez kurmak için: --kimlik-baslat. Kimliksiz eski çıktı için: --kimliksiz.
Harita verisi © OpenStreetMap katkıcıları (ODbL)."""
import os, json, math, sys, zlib
from shapely.geometry import LineString, Polygon, box, Point, MultiLineString
from shapely.ops import linemerge, unary_union, polygonize
from shapely import STRtree

RAW, OUT = sys.argv[1], sys.argv[2]
_SEHIR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sehir', 'istanbul.json'), encoding='utf-8'))
LAT0, LON0 = _SEHIR['koken']; KX, KY = _SEHIR['kx'], _SEHIR['ky']   # kalıcı köken: tools/sehir/istanbul.json
S, W, N, E = _SEHIR['sinir']
assert N <= LAT0 and W >= LON0, 'harita kökenin kuzeyine/batısına taşıyor: ızgara başlangıç noktası (Faz 1b) gerekli, köken değiştirilmemeli'
WX, WY = (E - LON0) * KX, (LAT0 - S) * KY   # ızgara kökenden başlar (bugün köken = KB köşe, değer aynı)
def xy(lat, lon): return ((lon - LON0) * KX, (LAT0 - lat) * KY)
def gxy(g): return [xy(p['lat'], p['lon']) for p in g]
def h32(i): return zlib.crc32(str(i).encode()) & 0xffffffff
def q(v): return int(round(v * 10))  # desimetre

main = json.load(open(f'{RAW}/main.json', encoding='utf-8'))['elements']
coast = json.load(open(f'{RAW}/coast.json', encoding='utf-8'))['elements']
BB = box(0, 0, WX, WY)

# ---------------------------------------------------------------- binalar
def rings_of(el):
    if el['type'] == 'way':
        g = gxy(el['geometry'])
        return [g] if len(g) >= 4 and g[0] == g[-1] else []
    outs = [LineString(gxy(m['geometry'])) for m in el.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
    if not outs: return []
    res = []
    for poly in polygonize(linemerge(MultiLineString(outs)) if len(outs) > 1 else outs):
        res.append(list(poly.exterior.coords))
    return res

def parse_h(t):
    for k in ('height', 'building:height'):
        if k in t:
            try: return float(t[k].replace('m', '').replace(',', '.').strip())
            except ValueError: pass
    if 'building:levels' in t:
        try: return float(t['building:levels'].split(';')[0]) * 3.2 + 0.8
        except ValueError: pass
    return None

buildings, mosques, minarets, centroids = [], [], [], []
DEF = {'apartments': 15, 'hotel': 19, 'commercial': 14, 'office': 16, 'retail': 10, 'school': 13, 'university': 15,
       'hospital': 16, 'train_station': 12, 'public': 13, 'government': 14, 'dormitory': 14, 'industrial': 9,
       'shed': 3.5, 'ruins': 3.5, 'construction': 5, 'parking': 9, 'stadium': 12, 'transportation': 8, 'house': 8}
for el in main:
    t = el.get('tags', {})
    b = t.get('building')
    if not b or b in ('roof', 'no', 'entrance'): continue
    if t.get('layer', '0').startswith('-') or t.get('location') == 'underground': continue
    is_min = b == 'minaret' or t.get('man_made') == 'minaret' or t.get('tower:type') == 'minaret'
    for ri, ring in enumerate(rings_of(el)):
        try: P = Polygon(ring).buffer(0)
        except Exception: continue
        if P.is_empty or P.area < 6: continue
        if P.geom_type != 'Polygon': P = max(P.geoms, key=lambda g: g.area)
        c = P.centroid
        if not BB.contains(c): continue
        if is_min:
            minarets.append((c.x, c.y, math.sqrt(P.area / math.pi), parse_h(t))); continue
        P = P.simplify(0.35)
        if P.area < 6: continue
        pts = list(P.exterior.coords)[:-1]
        if Polygon(pts).exterior.is_ccw: pts = pts[::-1]
        hh = parse_h(t)
        kind = 0
        name = t.get('name', '')
        if b == 'mosque' or t.get('amenity') == 'place_of_worship' and t.get('religion') == 'muslim': kind = 1
        elif b in ('church', 'cathedral', 'chapel') or name == 'Ayasofya': kind = 2
        elif (b == 'tower' or t.get('man_made') == 'tower') and len(pts) >= 10: kind = 3
        if name == 'Ayasofya': kind = 1
        if hh is None:
            hv = h32(el['id'])
            if kind in (1, 2): hh = 0
            elif b in DEF: hh = DEF[b] * (0.85 + (hv % 30) / 100)
            else:
                r = hv % 100
                fl = 2 if r < 22 else 3 if r < 52 else 4 if r < 77 else 5 if r < 93 else 6
                if P.area < 45: fl = min(fl, 2)
                elif P.area < 90: fl = min(fl, 4)
                hh = fl * 3.2 + 0.6
        rec = {'p': pts, 'h': hh, 'k': kind, 'id': el['id'] % 100000, 'src': f"{el['type'][0]}{el['id']}#{ri}", 'tur': b}
        if kind in (1, 2):
            mr = P.minimum_rotated_rectangle
            cs = list(mr.exterior.coords)[:4]
            e1 = (cs[1][0] - cs[0][0], cs[1][1] - cs[0][1]); e2 = (cs[2][0] - cs[1][0], cs[2][1] - cs[1][1])
            l1, l2 = math.hypot(*e1), math.hypot(*e2)
            ang = math.atan2(e1[1], e1[0]) if l1 >= l2 else math.atan2(e2[1], e2[0])
            rec['m'] = [round(c.x, 1), round(c.y, 1), round(max(l1, l2), 1), round(min(l1, l2), 1), round(ang, 3)]
            rec['n'] = name
            mosques.append(rec)
        buildings.append(rec)
        centroids.append(Point(c.x, c.y))

# ---------------------------------------------------------------- gökdelenler (osm_raw/parts.json, isteğe bağlı)
# Plazaların çoğu OSM'de iki kayıt: alçak dış çizgi (podyum) + ayrı "building:part" kule. 40 m'yi aşan parçalar kendi
# yükseklikleriyle bina olarak eklenir; içinde böyle kule olan dış çizgi podyum boyuna (en çok 24 m) iner.
if os.path.exists(f'{RAW}/parts.json'):
    kuleler = []
    for el in json.load(open(f'{RAW}/parts.json', encoding='utf-8'))['elements']:
        t = el.get('tags', {})
        hh = parse_h(t)
        if hh is None or hh < 40 or t.get('building:part') in ('roof', 'no', 'column'): continue
        for ri, ring in enumerate(rings_of(el)):
            try: P = Polygon(ring).buffer(0)
            except Exception: continue
            if P.is_empty or P.area < 30: continue
            if P.geom_type != 'Polygon': P = max(P.geoms, key=lambda g: g.area)
            if not BB.contains(P.centroid): continue
            P = P.simplify(0.35)
            pts = list(P.exterior.coords)[:-1]
            if Polygon(pts).exterior.is_ccw: pts = pts[::-1]
            kuleler.append((P, hh, el['id'], f"p{el['type'][0]}{el['id']}#{ri}"))
    for b in buildings:
        if b['k'] != 0 or b['h'] <= 24: continue
        BP = Polygon(b['p'])
        if any(BP.contains(P.centroid) for P, _, _, _ in kuleler): b['h'] = 24
    for P, hh, i, src in kuleler:
        pts = list(P.exterior.coords)[:-1]
        if Polygon(pts).exterior.is_ccw: pts = pts[::-1]
        buildings.append({'p': pts, 'h': hh, 'k': 0, 'id': i % 100000, 'src': src, 'tur': 'building:part'}); centroids.append(P.centroid)
    print('gökdelen parçası', len(kuleler))

for el in main:
    t = el.get('tags', {})
    if el['type'] == 'node' and (t.get('man_made') == 'minaret' or t.get('building') == 'minaret' or t.get('tower:type') == 'minaret'):
        x, y = xy(el['lat'], el['lon']); minarets.append((x, y, 1.6, parse_h(t)))
print('binalar', len(buildings), 'cami/kilise', len(mosques), 'minare', len(minarets))

# ---------------------------------------------------------------- kara (kıyı çizgisinden)
lines = [LineString(gxy(e['geometry'])) for e in coast if len(e['geometry']) > 1]
merged = linemerge(lines)
frame = box(-400, -400, WX + 400, WY + 400)
faces = list(polygonize(unary_union([frame.exterior] + ([merged] if merged.geom_type == 'LineString' else list(merged.geoms)))))
tree = STRtree(centroids)
land = []
for f in faces:
    cnt = len(tree.query(f, predicate='contains'))
    if cnt > 20: land.append(f)
LAND = unary_union(land).simplify(0.8)
land_out = [[(q(x), q(y)) for x, y in g.exterior.coords[:-1]] for g in (LAND.geoms if LAND.geom_type == 'MultiPolygon' else [LAND])]
print('kara poligonu', len(land_out), sum(len(r) for r in land_out))

# ---------------------------------------------------------------- yollar
CLS = {'trunk': 0, 'trunk_link': 0, 'motorway': 0, 'primary': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2,
       'tertiary': 3, 'tertiary_link': 3, 'residential': 4, 'unclassified': 4, 'living_street': 5, 'service': 6,
       'busway': 7, 'pedestrian': 8, 'footway': 9, 'path': 9, 'cycleway': 9, 'platform': 9, 'track': 9, 'steps': 10}
CLOSED_ACC = {'no', 'private', 'psv', 'bus', 'permit', 'delivery', 'emergency', 'military', 'agricultural'}
roads, names, plazas = [], [], []
name_idx = {}
node_use, aiways = {}, []
for el in main:
    t = el.get('tags', {})
    hw = t.get('highway')
    if not hw or el['type'] != 'way': continue
    if t.get('area') == 'yes' or (hw == 'pedestrian' and el['geometry'][0] == el['geometry'][-1] and len(el['geometry']) > 4 and t.get('area') != 'no'):
        if hw in ('pedestrian', 'footway', 'service'):
            plazas.append([(q(x), q(y)) for x, y in gxy(el['geometry'])[:-1]]); continue
    if hw not in CLS: continue
    if t.get('tunnel') in ('yes', 'culvert') or t.get('layer', '0').startswith('-'): continue
    c = CLS[hw]
    closed = c >= 7 or t.get('access') in CLOSED_ACC or t.get('motor_vehicle') in CLOSED_ACC | {'limited', 'destination_no'} or t.get('motorcar') in CLOSED_ACC
    if t.get('motor_vehicle') in ('yes', 'permissive', 'destination') and c < 7: closed = False
    ow = t.get('oneway')
    oneway = 1 if ow in ('yes', '1', 'true') or t.get('junction') in ('roundabout', 'circular') else -1 if ow == '-1' else 0
    if c in (0, 1) and t.get('oneway') is None and hw.endswith('_link'): oneway = 1
    nm = t.get('name', '')
    if nm and nm not in name_idx: name_idx[nm] = len(names); names.append(nm)
    pts = gxy(el['geometry'])
    roads.append({'c': c, 'x': int(closed), 'o': oneway, 'b': int(t.get('bridge') in ('yes', 'viaduct')), 'n': name_idx.get(nm, -1), 'p': pts})
    if not closed and c <= 5:
        aiways.append((el['nodes'], pts, oneway, c))
        for nd in el['nodes']: node_use[nd] = node_use.get(nd, 0) + 1
print('yol', len(roads), 'kapalı', sum(r['x'] for r in roads))

# AI yol grafiği
nid = {}
def node(n, p):
    if n not in nid: nid[n] = (len(nid), p)
    return nid[n][0]
edges = []
for nodes, pts, ow, c in aiways:
    if len(nodes) != len(pts): continue
    start = 0
    for i in range(1, len(nodes)):
        if i == len(nodes) - 1 or node_use.get(nodes[i], 0) >= 2:
            seg = pts[start:i + 1]
            if len(seg) >= 2:
                edges.append([node(nodes[start], seg[0]), node(nodes[i], seg[-1]), ow, c, seg])
            start = i
nodes_out = [None] * len(nid)
for n, (i, p) in nid.items(): nodes_out[i] = (q(p[0]), q(p[1]))
print('graf düğüm', len(nodes_out), 'kenar', len(edges))

# ---------------------------------------------------------------- yeşil alanlar, meydanlar, surlar, ağaçlar, raylar
greens, walls, trees, trams, rails, piers = [], [], [], [], [], []
for el in main:
    t = el.get('tags', {})
    gk = None
    if t.get('leisure') in ('park', 'garden', 'playground'): gk = 0
    elif t.get('landuse') in ('grass', 'meadow', 'recreation_ground', 'forest'): gk = 0
    elif t.get('landuse') == 'cemetery' or t.get('amenity') == 'grave_yard': gk = 1
    elif t.get('leisure') == 'pitch': gk = 2
    if gk is not None:
        for ring in rings_of(el):
            if len(ring) >= 4: greens.append([gk, [(q(x), q(y)) for x, y in Polygon(ring).simplify(0.6).exterior.coords[:-1]]])
        continue
    if (t.get('place') == 'square' or 'area:highway' in t) and el['type'] == 'way':
        g = gxy(el['geometry'])
        if len(g) >= 4 and g[0] == g[-1]: plazas.append([(q(x), q(y)) for x, y in g[:-1]])
        continue
    if el['type'] == 'way' and (t.get('barrier') == 'city_wall' or t.get('historic') in ('citywalls', 'aqueduct')) and 'building' not in t:
        walls.append([1 if t.get('historic') == 'aqueduct' else 0, [(q(x), q(y)) for x, y in LineString(gxy(el['geometry'])).simplify(0.5).coords]]); continue
    if el['type'] == 'way' and t.get('man_made') in ('pier', 'breakwater'):
        g = gxy(el['geometry'])
        if len(g) >= 4 and g[0] == g[-1]: piers.append([0, [(q(x), q(y)) for x, y in g[:-1]]])
        else: piers.append([1, [(q(x), q(y)) for x, y in g]])
        continue
    if el['type'] == 'way' and t.get('railway') in ('tram', 'light_rail') and t.get('tunnel') != 'yes':
        trams.append(gxy(el['geometry'])); continue
    if el['type'] == 'way' and t.get('railway') == 'rail' and t.get('tunnel') != 'yes':
        rails.append([(q(x), q(y)) for x, y in gxy(el['geometry'])]); continue
    if el['type'] == 'node' and t.get('natural') == 'tree':
        x, y = xy(el['lat'], el['lon']); trees.append((q(x), q(y)))
tram_line = []
if trams:
    tm = linemerge(MultiLineString([LineString(p) for p in trams]))
    longest = tm if tm.geom_type == 'LineString' else max(tm.geoms, key=lambda g: g.length)
    tram_line = [(q(x), q(y)) for x, y in longest.simplify(0.5).coords]
print('yeşil', len(greens), 'meydan', len(plazas), 'sur', len(walls), 'ağaç', len(trees), 'tramvay', len(tram_line))

# ---------------------------------------------------------------- yazım (delta kodlu tamsayılar)
def flat(pts, closed=True):
    out = [len(pts)]; px = py = 0
    for x, y in pts:
        X, Y = (x, y) if isinstance(x, int) else (q(x), q(y))
        out += [X - px, Y - py]; px, py = X, Y
    return out
B = []
meta = []
for b in buildings:
    B += [b['k'], int(round(b['h'] * 10)), b['id']] + flat(b['p'])
    if 'm' in b: meta.append([len(meta), b['n']] + b['m'])
R = []
for r in roads: R += [r['c'], r['x'], r['o'] + 1, r['b'], r['n']] + flat(r['p'])
G = []
for a, b_, ow, c, seg in edges: G += [a, b_, ow + 1, c] + flat(seg)
# ---------------------------------------------------------------- kalıcı yapı kimliği (tools/kimlik/eslestir.py)
KAYIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sehir', 'istanbul-yapilar.tsv')
Y = None
if '--kimliksiz' not in sys.argv and (os.path.exists(KAYIT) or '--kimlik-baslat' in sys.argv):
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kimlik'))
    import eslestir
    eski = eslestir.oku(KAYIT) if os.path.exists(KAYIT) else []
    if eski and '--kimlik-baslat' in sys.argv: raise SystemExit('kayıt defteri zaten var: --kimlik-baslat kullanılmaz')
    onceki = sys.argv[sys.argv.index('--onceki') + 1] if '--onceki' in sys.argv else OUT
    eski_geo = eslestir.onceki_geo(onceki) if eski else {}
    if eski and not eski_geo: raise SystemExit(f'kayıt defteri var ama önceki harita ({onceki}) yid içermiyor: --onceki ile yid\'li data.js verin')
    Y, defter, rap = eslestir.eslestir(eski, eski_geo, [{'kaynak': b['src'], 'p': b['p'], 'tur': b['tur']} for b in buildings])
    eslestir.yaz(KAYIT, defter)
    print('yapı kimliği:', {k: (len(v) if isinstance(v, list) else v) for k, v in rap.items()}, 'kayıt', len(defter))
    if rap['inceleme']: print('İNCELEME BEKLEYEN sahipli yapılar:', rap['inceleme'][:50])

data = {
    'W': round(WX, 1), 'H': round(WY, 1), 'lat0': LAT0, 'lon0': LON0, 'kx': KX, 'ky': KY,
    'land': [flat(r) for r in land_out], 'B': B, 'M': meta,
    'min': [[q(x), q(y), round(r, 1), (round(h, 1) if h else 0)] for x, y, r, h in minarets],
    'R': R, 'names': names, 'nodes': [v for p in nodes_out for v in p], 'G': G,
    'green': [[k] + flat(p) for k, p in greens], 'plaza': [flat(p) for p in plazas if len(p) >= 3],
    'walls': [[k] + flat(p) for k, p in walls], 'trees': [v for p in trees for v in p],
    'tram': flat(tram_line) if tram_line else [], 'rails': [flat(p) for p in rails], 'piers': [[k] + flat(p) for k, p in piers],
}
if Y is not None: data['Y'] = [Y[0]] + [Y[i] - Y[i - 1] for i in range(1, len(Y))]   # bina sırasıyla yid, fark kodlu
s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(OUT, 'w', encoding='utf-8').write('/* Harita verisi © OpenStreetMap katkıcıları, ODbL lisansı. tools/build_map.py ile üretildi. */\nwindow.MAPDATA=' + s + ';\n')
print('yazıldı', OUT, round(len(s) / 1e6, 2), 'MB')
