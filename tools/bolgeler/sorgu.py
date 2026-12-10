"""Overpass sorgularını (osm_raw/q_main.txt, q_signals.txt, q_coast.txt, q_parts.txt) haritadaki bölgelerden üretir.
Kullanım:  python -I tools/bolgeler/sorgu.py
Harita, bolgeler.json'daki AKTIF bölgelerin birleşimidir. 'kutu' bölgeleri dikdörtgen [S, W, N, E],
'alan' bölgeleri çokgen, 'serit' bölgeleri çizginin iki yanına genislik/2 metre.
Haritanın dış sınırı (SINIR) ve kökeni tools/sehir/istanbul.json'dadır (tek kaynak).
Harita verisi © OpenStreetMap katkıcıları (ODbL)."""
import json, os

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
# Mevcut harita (Tarihi Yarımada + Beyoğlu) dikdörtgen olarak kalır; üstüne şu bölgeler eklenir.
KUTU = (40.990, 28.915, 41.049, 28.997)
AKTIF = ['besiktas', 'kopru', 'uskudar', 'kadikoy', 'sisli', 'levent']
SINIR = tuple(json.load(open(os.path.join(KOK, 'tools', 'sehir', 'istanbul.json'), encoding='utf-8'))['sinir'])   # S, W, N, E: tek kaynak

D = json.load(open(os.path.join(KOK, 'tools', 'bolgeler', 'bolgeler.json'), encoding='utf-8'))
B = {b['id']: b for b in D['bolgeler']}

def filtreler():
    out = ['(%.3f,%.3f,%.3f,%.3f)' % KUTU]
    for i in AKTIF:
        b = B[i]
        if b['tur'] == 'alan':
            out.append('(poly:"' + ' '.join(f'{la} {lo}' for la, lo in b['koordinatlar']) + '")')
        elif b['tur'] == 'serit':
            out.append(f'(around:{b["genislik"] / 2:g},' + ','.join(f'{la},{lo}' for la, lo in b['cizgi']) + ')')
    for la, lo in [p for i in AKTIF for p in B[i].get('koordinatlar', B[i].get('cizgi', []))]:
        assert SINIR[0] <= la <= SINIR[2] and SINIR[1] <= lo <= SINIR[3], (la, lo)
    return out

ANA = ['way["building"]', 'relation["building"]', 'way["highway"]', 'way["railway"~"tram|rail|light_rail"]',
       'way["leisure"~"park|garden|pitch|playground"]', 'relation["leisure"~"park|garden"]',
       'way["landuse"~"grass|cemetery|recreation_ground|forest|meadow"]', 'way["amenity"="grave_yard"]',
       'way["place"="square"]', 'way["area:highway"]', 'way["man_made"~"tower|minaret|pier|breakwater"]',
       'node["man_made"~"tower|minaret"]', 'node["building"="minaret"]', 'way["barrier"="city_wall"]',
       'way["historic"~"citywalls|aqueduct"]', 'node["natural"="tree"]']
ISIK = ['node["highway"="traffic_signals"]', 'node["crossing"="traffic_signals"]', 'node["crossing:signals"="yes"]']

def yaz(ad, bas, ifadeler, son):
    F = filtreler()
    satir = [bas, '(']
    for f in F:
        for e in ifadeler: satir.append(f'  {e}{f};')
    satir += [');', son]
    open(os.path.join(KOK, 'osm_raw', ad), 'w', encoding='utf-8', newline='\n').write('\n'.join(satir) + '\n')

yaz('q_main.txt', '[out:json][timeout:300];', ANA, 'out geom qt;')
yaz('q_signals.txt', '[out:json][timeout:120];', ISIK, 'out qt;')
S, W, N, E = SINIR
open(os.path.join(KOK, 'osm_raw', 'q_coast.txt'), 'w', encoding='utf-8', newline='\n').write(
    '[out:json][timeout:120];\nway["natural"="coastline"](%.3f,%.3f,%.3f,%.3f);\nout geom qt;\n' % (S - 0.02, W - 0.03, N + 0.015, E + 0.03))
# yüksek binaların kat parçaları (gökdelenlerin çoğu OSM'de böyle kayıtlı: dış çizgi alçak, kule ayrı parça)
open(os.path.join(KOK, 'osm_raw', 'q_parts.txt'), 'w', encoding='utf-8', newline='\n').write(
    '[out:json][timeout:120];\n(way["building:part"]["height"](%.3f,%.3f,%.3f,%.3f);\n way["building:part"]["building:levels"](%.3f,%.3f,%.3f,%.3f););\nout geom qt;\n'
    % ((S, W, N, E) * 2))
print('sorgular yazıldı:', ', '.join(['kutu'] + AKTIF))
