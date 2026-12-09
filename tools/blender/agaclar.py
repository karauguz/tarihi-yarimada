"""İstanbul ağaçları: düşük çokgenli modeller, iki ayrıntı düzeyi (yakın / uzak).

Türler: çınar, ıhlamur, at kestanesi, erguvan, fıstık çamı, servi; ayrıca çalı (şimşir)
ve sokak ağaçlarının dibine konan dökme demir ağaç ızgarası.

Taç, gürültüyle bozulmuş ikosahedron kümelerinden kurulur; gövde ve dallar silindir.
Her parçanın uv'si ortak doku atlasının (assets/agaclar.jpg, 4×4, Higgsfield) bir hücresine
oturur. Köşelere ortam gölgesi (alt ve iç taraf koyu) köşe rengi olarak yazılır.
Oyun three.js r149'un global derlemesini kullanır, GLTFLoader yoktur: modeller düz köşe
dizileri olarak JSON'a yazılır (donati.py ile aynı yol).

Çalıştırma:
  "C:\\Program Files\\Blender Foundation\\Blender 3.3\\blender.exe" -b -P tools/blender/agaclar.py -- assets/agaclar.json

Eksenler: Blender'da Z yukarı; dışa aktarırken (x, y, z) -> (x, z, -y). Köken gövde dibinde.
JSON: {surum, atlas, modeller:{ad:{yakin:{p,n,uv,c}, uzak:{p,n,uv,c}, boy, en}}}
"""
import bmesh, json, math, random, sys
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- atlas hücreleri (satır satır, 0'dan)
CINAR_Y, IHLAMUR_Y, KESTANE_Y, ERGUVAN_Y = 0, 1, 2, 3
CAM_Y, SERVI_Y, SONBAHAR_Y, GOLGE_Y = 4, 5, 6, 7
CINAR_K, CAM_K, KOYU_K, SERVI_K = 8, 9, 10, 11
TOPRAK, IZGARA, DAL, SIMSIR = 12, 13, 14, 15
N, PAY = 4, 0.05


def hucre_uv(h, u, v):
    i, j = h % N, h // N
    s = (1 - 2 * PAY) / N
    return (i / N + PAY / N + u * s, 1 - (j + 1) / N + PAY / N + v * s)


class Model:
    def __init__(self):
        self.L = []   # (p, n, uv, c)

    def ekle(self, bm, hucre, ao):
        """bm'yi üçgenle, uv'yi baskın eksene izdüşür; ao(co, normal) köşe parlaklığı verir."""
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.normal_update()
        vs = [v.co for v in bm.verts]
        lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
        hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
        ol = Vector((max(hi.x - lo.x, 1e-4), max(hi.y - lo.y, 1e-4), max(hi.z - lo.z, 1e-4)))
        for f in bm.faces:
            ax = max(range(3), key=lambda k: abs(f.normal[k]))
            for l in f.loops:
                c = l.vert.co
                if ax == 0:
                    u, v = (c.y - lo.y) / ol.y, (c.z - lo.z) / ol.z
                elif ax == 1:
                    u, v = (c.x - lo.x) / ol.x, (c.z - lo.z) / ol.z
                else:
                    u, v = (c.x - lo.x) / ol.x, (c.y - lo.y) / ol.y
                n = l.vert.normal if f.smooth else f.normal
                self.L.append((tuple(c), tuple(n), hucre_uv(hucre, u, v), ao(c, n)))
        bm.free()

    def json(self):
        r = lambda q: round(q, 3)
        p, n, uv, cc = [], [], [], []
        for (c, nn, t, a) in self.L:
            p += [r(c[0]), r(c[2]), r(-c[1])]
            n += [r(nn[0]), r(nn[2]), r(-nn[1])]
            uv += [round(t[0], 4), round(t[1], 4)]
            cc.append(round(a, 2))
        return {'p': p, 'n': n, 'uv': uv, 'c': cc}

    def ucgen(self):
        return len(self.L) // 3


# ---------------------------------------------------------------- parçalar
def silindir(r1, r2, h, seg, alt=(0, 0, 0), ust=None):
    """alt noktadan ust noktaya uzanan (koni) silindir; ust verilmezse dik"""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, h / 2))
    if ust is not None:
        d = Vector(ust) - Vector(alt)
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        bmesh.ops.rotate(bm, verts=bm.verts[:], cent=(0, 0, 0), matrix=q.to_matrix())
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=alt)
    for f in bm.faces:
        f.smooth = True
    return bm


UZAK = [False]


def top(merkez, olcu, alt_bolum, rnd, bozma=0.16):
    """gürültüyle bozulmuş ikosahedron; olcu = (sx, sy, sz) yarıçaplar.
    Blender'da subdivisions=1 düz ikosahedrondur (20 üçgen): yakın modelde bir kademe ince (80)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1 if UZAK[0] else alt_bolum + 1, radius=1.0)
    for v in bm.verts:
        k = 1 + (rnd.random() - 0.5) * 2 * bozma
        v.co = Vector((v.co.x * olcu[0] * k, v.co.y * olcu[1] * k, v.co.z * olcu[2] * k)) + Vector(merkez)
    for f in bm.faces:
        f.smooth = True
    bm.normal_update()
    return bm


def tac_ao(z0, z1, merkez):
    """taç: altta ve içe bakan yüzlerde koyu"""
    cm = Vector(merkez)

    def f(c, n):
        h = min(1, max(0, (c.z - z0) / max(z1 - z0, 0.1)))
        d = (c - cm)
        d = d.normalized() if d.length > 1e-4 else Vector((0, 0, 1))
        dis = max(0.0, n.dot(d))
        return 0.42 + 0.38 * h + 0.25 * dis - 0.05
    return f


def govde_ao(c, n):
    return 0.7 + min(0.3, c.z * 0.04)


# ---------------------------------------------------------------- türler
def tur(ad, uzak, rnd):
    UZAK[0] = uzak
    m = Model()
    if ad == 'cinar':
        # kalın gövde, üç ana dal, geniş ve dalgalı taç
        m.ekle(silindir(0.5, 0.32, 3.4, 5 if uzak else 8), CINAR_K, govde_ao)
        if not uzak:
            for a in (0.3, 2.4, 4.3):
                u = (math.cos(a) * 2.2, math.sin(a) * 2.2, 6.2)
                m.ekle(silindir(0.24, 0.1, Vector(u).length, 5, (0, 0, 3.2), u), CINAR_K, govde_ao)
        mz = (0, 0, 7.6)
        ao = tac_ao(5.0, 11.5, mz)
        if uzak:
            m.ekle(top(mz, (4.6, 4.4, 3.3), 1, rnd, 0.1), CINAR_Y, ao)
        else:
            m.ekle(top(mz, (3.8, 3.6, 3.0), 1, rnd), GOLGE_Y, ao)
            for i in range(6):
                a = i / 6 * 2 * math.pi + rnd.random() * 0.5
                d = 2.9 + rnd.random() * 0.6
                r = 2.3 + rnd.random() * 0.7
                m.ekle(top((math.cos(a) * d, math.sin(a) * d, 6.9 + rnd.random() * 1.4), (r, r, r * 0.8), 1, rnd), CINAR_Y, ao)
            m.ekle(top((0.4, -0.3, 9.6), (2.6, 2.6, 1.9), 1, rnd), CINAR_Y, ao)
        return m, 11.5, 11.0
    if ad == 'ihlamur':
        m.ekle(silindir(0.32, 0.2, 3.6, 5 if uzak else 7), KOYU_K, govde_ao)
        mz = (0, 0, 6.4)
        ao = tac_ao(3.2, 10.2, mz)
        if uzak:
            m.ekle(top(mz, (3.2, 3.1, 3.8), 1, rnd, 0.08), IHLAMUR_Y, ao)
        else:
            m.ekle(top(mz, (2.9, 2.8, 3.5), 1, rnd), GOLGE_Y, ao)
            for i in range(5):
                a = i / 5 * 2 * math.pi + rnd.random() * 0.4
                z = 5.2 + (i % 3) * 1.3
                r = 1.9 + rnd.random() * 0.5
                m.ekle(top((math.cos(a) * 1.9, math.sin(a) * 1.9, z), (r, r, r * 1.05), 1, rnd), IHLAMUR_Y, ao)
            m.ekle(top((0, 0, 8.6), (1.9, 1.9, 1.7), 1, rnd), IHLAMUR_Y, ao)
        return m, 10.3, 6.6
    if ad == 'kestane':
        m.ekle(silindir(0.38, 0.24, 3.0, 5 if uzak else 7), KOYU_K, govde_ao)
        mz = (0, 0, 6.0)
        ao = tac_ao(3.0, 9.4, mz)
        if uzak:
            m.ekle(top(mz, (3.7, 3.6, 3.3), 1, rnd, 0.08), KESTANE_Y, ao)
        else:
            m.ekle(top(mz, (3.4, 3.3, 3.0), 1, rnd), KESTANE_Y, ao)
            for i in range(4):
                a = i / 4 * 2 * math.pi + 0.4 + rnd.random() * 0.4
                r = 2.0 + rnd.random() * 0.4
                m.ekle(top((math.cos(a) * 2.4, math.sin(a) * 2.4, 5.2 + rnd.random()), (r, r, r * 0.85), 1, rnd), KESTANE_Y, ao)
        return m, 9.4, 7.6
    if ad == 'erguvan':
        # çok gövdeli küçük ağaç, alçak ve geniş pembe taç
        for a in ((0.0, 0.0), (2.1, 0.5), (4.2, 0.45)):
            u = (math.cos(a[0]) * a[1] * 2.4, math.sin(a[0]) * a[1] * 2.4, 3.2)
            m.ekle(silindir(0.14, 0.08, Vector(u).length, 4 if uzak else 6, (0, 0, 0), u), KOYU_K, govde_ao)
            if uzak:
                break
        mz = (0, 0, 4.0)
        ao = tac_ao(2.2, 6.2, mz)
        if uzak:
            m.ekle(top(mz, (3.0, 2.9, 2.0), 1, rnd, 0.1), ERGUVAN_Y, ao)
        else:
            for i in range(5):
                a = i / 5 * 2 * math.pi + rnd.random() * 0.5
                r = 1.6 + rnd.random() * 0.5
                m.ekle(top((math.cos(a) * 1.7, math.sin(a) * 1.7, 3.8 + rnd.random() * 0.8), (r, r, r * 0.8), 1, rnd), ERGUVAN_Y, ao)
            m.ekle(top((0, 0, 4.9), (1.8, 1.8, 1.3), 1, rnd), ERGUVAN_Y, ao)
        return m, 6.2, 6.6
    if ad == 'fistik':
        # uzun çıplak gövde, tepede yassı şemsiye taç
        tepe = (0.5, 0.2, 8.0)
        m.ekle(silindir(0.34, 0.22, Vector(tepe).length, 5 if uzak else 8, (0, 0, 0), tepe), CAM_K, govde_ao)
        if not uzak:
            for a in (0.2, 2.2, 4.1):
                u = (0.5 + math.cos(a) * 2.6, 0.2 + math.sin(a) * 2.6, 9.4)
                m.ekle(silindir(0.16, 0.08, (Vector(u) - Vector(tepe)).length, 5, tepe, u), CAM_K, govde_ao)
        mz = (0.5, 0.2, 9.8)
        ao = tac_ao(8.6, 11.2, mz)
        if uzak:
            m.ekle(top(mz, (4.6, 4.4, 1.3), 1, rnd, 0.08), CAM_Y, ao)
        else:
            for i in range(6):
                a = i / 6 * 2 * math.pi + rnd.random() * 0.4
                d = 2.8 + rnd.random() * 0.5
                r = 2.1 + rnd.random() * 0.4
                m.ekle(top((0.5 + math.cos(a) * d, 0.2 + math.sin(a) * d, 9.5 + rnd.random() * 0.4), (r, r, r * 0.5), 1, rnd), CAM_Y, ao)
            m.ekle(top((0.5, 0.2, 10.2), (3.0, 3.0, 1.1), 1, rnd), CAM_Y, ao)
        return m, 11.2, 11.0
    if ad == 'servi':
        m.ekle(silindir(0.2, 0.15, 1.4, 4 if uzak else 6), SERVI_K, govde_ao)
        mz = (0, 0, 6.2)
        ao = tac_ao(0.8, 12.0, mz)
        if uzak:
            m.ekle(top((0, 0, 6.2), (1.15, 1.15, 5.6), 1, rnd, 0.06), SERVI_Y, ao)
        else:
            m.ekle(top((0, 0, 5.4), (1.2, 1.2, 4.8), 2, rnd, 0.08), SERVI_Y, ao)
            m.ekle(top((0.05, 0, 9.6), (0.75, 0.75, 2.4), 1, rnd, 0.1), SERVI_Y, ao)
            for i in range(3):
                a = i / 3 * 2 * math.pi + rnd.random()
                m.ekle(top((math.cos(a) * 0.55, math.sin(a) * 0.55, 3.2 + i * 2.2), (0.75, 0.75, 1.5), 1, rnd), SERVI_Y, ao)
        return m, 12.0, 2.6
    if ad == 'cali':
        ao = tac_ao(0.0, 1.3, (0, 0, 0.5))
        if uzak:
            m.ekle(top((0, 0, 0.55), (1.0, 1.0, 0.7), 0, rnd, 0.1), SIMSIR, ao)
        else:
            m.ekle(top((0, 0, 0.55), (0.95, 0.95, 0.65), 1, rnd), SIMSIR, ao)
            m.ekle(top((0.55, 0.3, 0.45), (0.6, 0.6, 0.45), 1, rnd), SIMSIR, ao)
        return m, 1.3, 2.0
    if ad == 'izgara':
        # sokak ağacının dibine: 1,3 m kare dökme demir ızgara (zeminden 3 cm yukarı, tek yüz)
        bm = bmesh.new()
        s = 0.65
        vs = [bm.verts.new((x, y, 0.03)) for x, y in ((-s, -s), (s, -s), (s, s), (-s, s))]
        bm.faces.new(vs)
        bm.normal_update()
        m.ekle(bm, IZGARA, lambda c, n: 1.0)
        return m, 0.03, 1.3
    raise ValueError(ad)


TURLER = ['cinar', 'ihlamur', 'kestane', 'erguvan', 'fistik', 'servi', 'cali', 'izgara']


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cikti = argv[0] if argv else 'assets/agaclar.json'
    out = {}
    for ad in TURLER:
        yakin, boy, en = tur(ad, False, random.Random(sum(map(ord, ad)) * 31))
        uzak, _, _ = tur(ad, True, random.Random(sum(map(ord, ad)) * 31 + 1))
        out[ad] = {'yakin': yakin.json(), 'uzak': uzak.json(), 'boy': boy, 'en': en}
        print('AGAC %-8s yakin %4d  uzak %4d ucgen  boy %.1f en %.1f' % (ad, yakin.ucgen(), uzak.ucgen(), boy, en))
    with open(cikti, 'w', encoding='utf-8') as fh:
        json.dump({'surum': 1, 'atlas': 'agaclar.jpg', 'modeller': out}, fh, separators=(',', ':'))
    print('AGACLAR %s %d tur' % (cikti, len(out)))


main()
