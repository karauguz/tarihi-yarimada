"""Kalıcı yapı kimliği (yid): kayıt defteri ve OSM değişikliklerinde eşleştirme (docs/tasarim/faz1-koordinat-kimlik.md §3).

yid oyunun kendi kimliğidir; OSM kimliği yalnız kaynak referansıdır. Kurallar:
  * yid hiçbir zaman silinmez ve yeniden kullanılmaz (kayıt defterindeki satır sayısı = en büyük yid).
  * Aynı OSM kaynağı ve yakın merkez → aynı yid.
  * OSM'de silinip yeniden çizilen bina (farklı kaynak, taban örtüşmesi IoU ≥ 0,6, merkez < 10 m) → aynı yid.
  * Bölünme: eski yid en büyük parçada kalır, öteki parçalar yeni yid alır; eski yapı sahipliyse durum 'inceleme'.
  * Birleşme: en büyük eski yid kalır, ötekiler 'emekli' (sahipliyse 'inceleme').
  * Eşleşmeyen eski yapı 'emekli'; sahipliyse HATA: derleme durur, sahipli bir yapı sessizce kaybolamaz.
  * Yeni yapı → yeni yid (en büyük + 1).

Kayıt defteri: sekmeyle ayrılmış metin (TSV), yid sırasıyla, başlık satırı ile:
  yid  durum(aktif|emekli|inceleme)  sahipli(0|1)  kaynak(şimdiki;önceki…)  cx  cy (desimetre)  alan(m²)  tur(OSM building)
Kaynak biçimi: w123456789#0 (w way, r relation; # halka sırası), gökdelen parçası p ön ekiyle: pw123#0.
"""
import math
from shapely.geometry import Polygon
from shapely import STRtree

BASLIK = ['yid', 'durum', 'sahipli', 'kaynak', 'cx', 'cy', 'alan', 'tur']
MERKEZ_AYNI = 15.0      # aynı kaynak için merkez kayması sınırı (m)
MERKEZ_YENI = 10.0      # farklı kaynakta yeniden çizim sayılması için
IOU_AYNI = 0.6
ICINDE = 0.6            # bölünme/birleşmede bir parçanın ötekinin içinde sayılması (kesişim / parça alanı)


class KimlikHatasi(Exception):
    pass


def oku(yol):
    satirlar = []
    with open(yol, encoding='utf-8') as f:
        bas = f.readline().rstrip('\r\n').split('\t')
        if bas != BASLIK: raise KimlikHatasi(f'{yol}: başlık {bas} beklenen {BASLIK}')
        for s in f:
            s = s.rstrip('\r\n')
            if not s: continue
            p = s.split('\t')
            satirlar.append({'yid': int(p[0]), 'durum': p[1], 'sahipli': p[2] == '1', 'kaynak': p[3].split(';') if p[3] else [],
                             'cx': int(p[4]), 'cy': int(p[5]), 'alan': int(p[6]), 'tur': p[7]})
    for i, r in enumerate(satirlar):
        if r['yid'] != i + 1: raise KimlikHatasi(f'{yol}: {i + 2}. satırda yid {r["yid"]}, {i + 1} olmalı (satır silinmiş ya da sırası bozulmuş)')
    return satirlar


def yaz(yol, satirlar):
    with open(yol, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\t'.join(BASLIK) + '\n')
        for r in satirlar:
            f.write('\t'.join([str(r['yid']), r['durum'], '1' if r['sahipli'] else '0', ';'.join(r['kaynak']),
                               str(r['cx']), str(r['cy']), str(r['alan']), r['tur']]) + '\n')


def _poligon(pts):
    P = Polygon(pts)
    return P if P.is_valid else P.buffer(0)


def eslestir(eski, eski_geo, yeni):
    """eski: kayıt defteri satırları. eski_geo: {yid: nokta listesi} (önceki data.js'teki aktif yapıların tabanı).
    yeni: [{'kaynak': 'w1#0', 'p': [(x, y)…], 'tur': 'apartments'}] (data.js sırası).
    Döner: (yeni sıradaki yid listesi, güncellenmiş kayıt defteri, rapor). Girdileri değiştirmez."""
    defter = [dict(r, kaynak=list(r['kaynak'])) for r in eski]
    byid = {r['yid']: r for r in defter}
    rapor = {'ayni_kaynak': 0, 'yeniden_cizim': 0, 'bolunme': 0, 'birlesme': 0, 'emekli': 0, 'yeni': 0, 'inceleme': [], 'hata': []}
    n = len(yeni)
    YP = [_poligon(b['p']) for b in yeni]
    YC = [P.centroid for P in YP]
    atanan = [None] * n
    eski_aktif = [r['yid'] for r in defter if r['durum'] != 'emekli' and r['yid'] in eski_geo]
    kullanildi = set()

    # 1. aynı kaynak, merkez yakın
    kaynak_yid = {}
    for y in eski_aktif:
        r = byid[y]
        if r['kaynak']: kaynak_yid.setdefault(r['kaynak'][0], y)
    EP = {y: _poligon(eski_geo[y]) for y in eski_aktif}
    for i, b in enumerate(yeni):
        y = kaynak_yid.get(b['kaynak'])
        if y is None or y in kullanildi: continue
        if EP[y].centroid.distance(YC[i]) < MERKEZ_AYNI:
            atanan[i] = y; kullanildi.add(y); rapor['ayni_kaynak'] += 1

    # örtüşme çiftleri (yalnız kalanlar)
    kalan_eski = [y for y in eski_aktif if y not in kullanildi]
    ciftler = []
    if kalan_eski:
        agac = STRtree([EP[y] for y in kalan_eski])
        for i in range(n):
            if atanan[i] is not None: continue
            for j in agac.query(YP[i]):
                y = kalan_eski[int(j)]; E = EP[y]
                ks = E.intersection(YP[i]).area
                if ks <= 0: continue
                ciftler.append((ks / (E.area + YP[i].area - ks), ks, i, y))

    # 2. bölünme: bir eski yapının içinde birden çok yeni parça
    for y in sorted({c[3] for c in ciftler}):
        if y in kullanildi: continue
        parcalar = sorted([(ks, i) for iou, ks, i, yy in ciftler if yy == y and atanan[i] is None and ks / YP[i].area >= ICINDE], key=lambda t: (-t[0], t[1]))
        if len(parcalar) < 2: continue
        i = parcalar[0][1]
        atanan[i] = y; kullanildi.add(y); rapor['bolunme'] += 1
        byid[y]['kaynak'].insert(0, yeni[i]['kaynak'])
        if byid[y]['sahipli']: byid[y]['durum'] = 'inceleme'; rapor['inceleme'].append(y)
        for _, k in parcalar[1:]: atanan[k] = 'bolunme'      # yeni yid alacak, ama bölünmeden geldiği bilinir

    # 3. birleşme: bir yeni yapının içinde birden çok eski yapı
    for i in range(n):
        if atanan[i] is not None: continue
        eskiler = sorted([(ks, y) for iou, ks, ii, y in ciftler if ii == i and y not in kullanildi and ks / EP[y].area >= ICINDE], key=lambda t: (-t[0], t[1]))
        if not eskiler: continue
        if len(eskiler) < 2: continue   # tek eski yapı: birleşme değil, yeniden çizim adımına kalır
        y = eskiler[0][1]
        atanan[i] = y; kullanildi.add(y); rapor['birlesme'] += 1
        byid[y]['kaynak'].insert(0, yeni[i]['kaynak'])
        for _, o in eskiler[1:]:
            kullanildi.add(o)
            if byid[o]['sahipli']: byid[o]['durum'] = 'inceleme'; rapor['inceleme'].append(o)
            else: byid[o]['durum'] = 'emekli'; rapor['emekli'] += 1

    # 4. yeniden çizim (bölünme/birleşme olmayan tek eşleşmeler): yüksek IoU, yakın merkez
    for iou, ks, i, y in sorted(ciftler, key=lambda c: (-c[0], c[2], c[3])):
        if iou < IOU_AYNI: break
        if atanan[i] is not None or y in kullanildi: continue
        if EP[y].centroid.distance(YC[i]) >= MERKEZ_YENI: continue
        atanan[i] = y; kullanildi.add(y); rapor['yeniden_cizim'] += 1
        byid[y]['kaynak'].insert(0, yeni[i]['kaynak'])

    # 5. eşleşmeyen eski yapılar
    for y in eski_aktif:
        if y in kullanildi: continue
        if byid[y]['sahipli']: rapor['hata'].append(y); continue
        byid[y]['durum'] = 'emekli'; rapor['emekli'] += 1
    if rapor['hata']:
        raise KimlikHatasi(f'sahipli {len(rapor["hata"])} yapı yeni haritada bulunamadı (ilk: {rapor["hata"][:10]}): '
                           'derleme durduruldu. Yapıları elle eşleyin ya da kararı verin (taşı, tazmin et, koru).')

    # 6. yeni yapılar ve kayıt güncellemesi
    son = len(defter)
    for i, b in enumerate(yeni):
        if not isinstance(atanan[i], int):
            son += 1
            defter.append({'yid': son, 'durum': 'aktif', 'sahipli': False, 'kaynak': [b['kaynak']], 'cx': 0, 'cy': 0, 'alan': 0, 'tur': ''})
            byid[son] = defter[-1]; atanan[i] = son; rapor['yeni'] += 1
        r = byid[atanan[i]]
        r['cx'], r['cy'] = round(YC[i].x * 10), round(YC[i].y * 10)
        r['alan'] = round(YP[i].area)
        r['tur'] = b.get('tur', '')
        if r['durum'] == 'emekli': r['durum'] = 'aktif'
    return atanan, defter, rapor


def onceki_geo(data_js):
    """Önceki data.js'ten {yid: taban noktaları}. 'Y' yoksa boş sözlük (ilk kurulum)."""
    import json, os
    if not os.path.exists(data_js): return {}
    s = open(data_js, encoding='utf-8').read()
    D = json.loads(s[s.index('window.MAPDATA=') + len('window.MAPDATA='):s.rindex(';')])
    if 'Y' not in D: return {}
    yid, t = [], 0
    for d in D['Y']: t += d; yid.append(t)
    B, i, k, geo = D['B'], 0, 0, {}
    while i < len(B):
        n = B[i + 3]; i += 4; x = y = 0; pts = []
        for _ in range(n):
            x += B[i]; y += B[i + 1]; i += 2; pts.append((x / 10, y / 10))
        geo[yid[k]] = pts; k += 1
    if k != len(yid): raise KimlikHatasi(f'{data_js}: {k} bina, {len(yid)} yid')
    return geo
