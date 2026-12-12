"""Sokak donatısı ve cephe ayrıntıları: düşük çokgenli modeller.

Blender'ı arayüzsüz çalıştırır, her modeli bmesh ile basit parçalardan (kutu,
silindir, koni, prizma) kurar ve her parçanın uv'sini ortak doku atlasının
(assets/donati.jpg, 4×4 hücre, Higgsfield'da üretildi) bir hücresine yerleştirir.
Oyun three.js r149'un global derlemesini kullanır ve GLTFLoader yoktur; bu yüzden
modeller düz köşe dizileri olarak JSON'a yazılır (levhalar.py ile aynı yol).

Çalıştırma:
  "C:\\Program Files\\Blender Foundation\\Blender 3.3\\blender.exe" -b -P tools/blender/donati.py -- assets/donati.json

Eksenler: Blender'da Z yukarı, ön yüz -Y. Dışa aktarırken three.js'e çevrilir
(x, y, z) -> (x, z, -y): Y yukarı, ön yüz +Z. Kökeni zeminde, modelin ortasında.
Cephe modellerinde (klima, tente, cumba) arka yüz y=0'dadır: duvara yaslanır.

Her model iki gruptan oluşur:
  g    : atlas dokulu gövde
  isik : gece parlayan cam (lamba camı); oyunda ayrı, ışıklı malzemeyle çizilir
"""
import bpy, bmesh, json, math, sys
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- atlas hücreleri (satır satır, 0'dan)
DOKUM, AHSAP, SAC, LAKE, SIMIT, GAZETE, AFIS, MERMER = range(8)
CINI, TENTE_K, TENTE_M, KLIMA, METAL, KAFES, CAM, GALVANIZ = range(8, 16)
N = 4            # atlas 4×4
PAY = 0.06       # hücre kenarından içeri pay (komşu hücre sızmasın)


def hucre_uv(h, u, v):
    """0..1 yerel koordinatı atlas hücresine taşı. Atlas üstten başlar, uv altan."""
    i, j = h % N, h // N
    s = (1 - 2 * PAY) / N
    return (i / N + PAY / N + u * s, 1 - (j + 1) / N + PAY / N + v * s)


class Model:
    def __init__(self, ad):
        self.ad = ad
        self.g = []       # (p, n, uv) üçlüleri
        self.isik = []
        self.nokta = []   # gece ışığının çıktığı noktalar (Blender ekseninde)

    def ekle(self, bm, hucre, isik=False, uv_mod='kutu'):
        """bm'yi üçgenle; her yüzün uv'sini baskın eksene izdüşürüp hücreye sığdır."""
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.normal_update()
        vs = [v.co for v in bm.verts]
        lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
        hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
        ol = Vector((max(hi.x - lo.x, 1e-4), max(hi.y - lo.y, 1e-4), max(hi.z - lo.z, 1e-4)))
        hedef = self.isik if isik else self.g
        for f in bm.faces:
            n = f.normal
            ax = max(range(3), key=lambda k: abs(n[k]))
            for l in f.loops:
                c = l.vert.co
                if uv_mod == 'silindir' and ax != 2:
                    # yan yüzey: çevre açısı u, yükseklik v
                    u = (math.atan2(c.y - (lo.y + hi.y) / 2, c.x - (lo.x + hi.x) / 2) / (2 * math.pi)) % 1.0
                    v = (c.z - lo.z) / ol.z
                elif ax == 0:
                    u, v = (c.y - lo.y) / ol.y, (c.z - lo.z) / ol.z
                elif ax == 1:
                    u, v = (c.x - lo.x) / ol.x, (c.z - lo.z) / ol.z
                else:
                    u, v = (c.x - lo.x) / ol.x, (c.y - lo.y) / ol.y
                hedef.append((tuple(c), tuple(l.vert.normal if f.smooth else n), hucre_uv(hucre, u, v)))
        bm.free()

    def json(self):
        def dizi(L):
            # Blender (x, y, z) -> three.js (x, z, -y)
            r = lambda q: round(q, 4)
            p, n, uv = [], [], []
            for (c, nn, t) in L:
                p += [r(c[0]), r(c[2]), r(-c[1])]
                n += [r(nn[0]), r(nn[2]), r(-nn[1])]
                uv += [r(t[0]), r(t[1])]
            return {'p': p, 'n': n, 'uv': uv}
        o = {'g': dizi(self.g)}
        if self.isik:
            o['isik'] = dizi(self.isik)
        if self.nokta:
            o['nokta'] = [[round(x, 3), round(z, 3), round(-y, 3)] for (x, y, z) in self.nokta]
        return o


# ---------------------------------------------------------------- parçalar (her biri yeni bir bmesh döndürür)
def kutu(sx, sy, sz, x=0, y=0, z=0):
    """merkez x,y; taban z"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts[:])
    bmesh.ops.translate(bm, vec=(x, y, z + sz / 2), verts=bm.verts[:])
    return bm


def silindir(r1, r2, h, seg, x=0, y=0, z=0, duz=False):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(x, y, z + h / 2))
    bm.normal_update()
    for f in bm.faces:
        f.smooth = (not duz) and abs(f.normal.z) < 0.5
    return bm


def yatay_silindir(r, uzun, seg, x=0, y=0, z=0, eksen='x'):
    bm = silindir(r, r, uzun, seg, duz=True)
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, -uzun / 2))
    R = Matrix.Rotation(math.pi / 2, 3, 'Y' if eksen == 'x' else 'X')
    bmesh.ops.rotate(bm, verts=bm.verts[:], cent=(0, 0, 0), matrix=R)
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(x, y, z))
    return bm


def dondur(bm, aci, eksen='Z', merkez=(0, 0, 0)):
    bmesh.ops.rotate(bm, verts=bm.verts[:], cent=merkez, matrix=Matrix.Rotation(aci, 3, eksen))
    return bm


def prizma(kesit, h, z=0):
    """kesit: XY düzleminde dış hat; z'den h yukarı çıkarılır"""
    bm = bmesh.new()
    alt = [bm.verts.new((x, y, z)) for x, y in kesit]
    f = bm.faces.new(alt)
    bm.normal_update()
    if f.normal.z > 0:
        f.normal_flip()
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    ust = [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=ust, vec=(0, 0, h))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm


def cokgen(n, r, a0=0.0):
    return [(r * math.cos(a0 + i * 2 * math.pi / n), r * math.sin(a0 + i * 2 * math.pi / n)) for i in range(n)]


# ---------------------------------------------------------------- modeller
def fener():
    """Tarihî yarımadanın dökme demir, fenerli sokak lambası (~4 m)."""
    m = Model('fener')
    m.ekle(prizma(cokgen(8, 0.2, math.pi / 8), 0.55), DOKUM)                 # kaide
    m.ekle(silindir(0.16, 0.12, 0.12, 8, z=0.55, duz=True), DOKUM)           # kaide boğazı
    m.ekle(silindir(0.075, 0.06, 3.35, 8, z=0.67), DOKUM)                    # gövde
    m.ekle(silindir(0.11, 0.11, 0.08, 8, z=1.6, duz=True), DOKUM)            # bilezik
    m.ekle(silindir(0.06, 0.0, 0.3, 6, z=4.02, duz=True), DOKUM)             # tepelik
    # kıvrık kol: üç eğik parça (yola doğru, -Y)
    for (y0, z0, y1, z1) in ((0.0, 3.55, -0.28, 3.95), (-0.28, 3.95, -0.6, 3.98), (-0.6, 3.98, -0.72, 3.78)):
        L = math.hypot(y1 - y0, z1 - z0)
        k = kutu(0.045, 0.045, L, 0, 0, 0)
        bmesh.ops.translate(k, verts=k.verts[:], vec=(0, 0, -L / 2))
        dondur(k, math.atan2(-(y1 - y0), z1 - z0), 'X')
        bmesh.ops.translate(k, verts=k.verts[:], vec=(0, (y0 + y1) / 2, (z0 + z1) / 2))
        m.ekle(k, DOKUM)
    m.ekle(kutu(0.03, 0.03, 0.3, 0, -0.18, 3.3), DOKUM)                      # kol payandası
    # asılı fener
    m.ekle(silindir(0.05, 0.05, 0.08, 6, 0, -0.72, 3.7, duz=True), DOKUM)
    m.ekle(silindir(0.2, 0.05, 0.16, 6, 0, -0.72, 3.56, duz=True), DOKUM)    # külah
    m.ekle(silindir(0.15, 0.17, 0.36, 6, 0, -0.72, 3.2, duz=True), CAM, isik=True)
    for i in range(6):
        a = i * math.pi / 3
        m.ekle(kutu(0.022, 0.022, 0.36, 0.165 * math.cos(a), -0.72 + 0.165 * math.sin(a), 3.2), DOKUM)
    m.ekle(silindir(0.1, 0.03, 0.12, 6, 0, -0.72, 3.08, duz=True), DOKUM)    # alt uç
    m.nokta = [(0, -0.72, 3.35)]
    return m


def cadde():
    """Ana caddelerin çift kollu, gri yol lambası (~8 m)."""
    m = Model('cadde')
    m.ekle(silindir(0.16, 0.16, 0.5, 8, duz=True), METAL)                    # kaide
    m.ekle(silindir(0.11, 0.065, 7.5, 8, z=0.5), METAL)                      # direk
    for s in (-1, 1):
        kol = kutu(1.5, 0.07, 0.07, s * 0.75, 0, 7.75)
        dondur(kol, s * -0.12, 'Y', (0, 0, 7.75))
        m.ekle(kol, METAL)
        m.ekle(kutu(0.62, 0.3, 0.12, s * 1.5, 0, 7.82), METAL)               # lamba başı
        m.ekle(kutu(0.5, 0.22, 0.03, s * 1.5, 0, 7.8), CAM, isik=True)       # alttaki cam
        m.nokta.append((s * 1.5, 0, 7.75))
    return m


def bank():
    """Dökme demir ayaklı ahşap bank (1,8 m)."""
    m = Model('bank')
    for k in range(3):                                                       # oturak çıtaları
        m.ekle(kutu(1.8, 0.11, 0.04, 0, -0.16 + k * 0.13, 0.43), AHSAP)
    for k in range(2):                                                       # arkalık
        b = kutu(1.8, 0.04, 0.12, 0, 0.2, 0.58 + k * 0.17)
        dondur(b, -0.25, 'X', (0, 0.2, 0.58))
        m.ekle(b, AHSAP)
    for s in (-1, 1):                                                        # ayaklar
        m.ekle(kutu(0.06, 0.5, 0.06, s * 0.78, 0, 0.37), DOKUM)
        m.ekle(kutu(0.06, 0.06, 0.4, s * 0.78, -0.2, 0), DOKUM)
        m.ekle(kutu(0.06, 0.06, 0.9, s * 0.78, 0.2, 0), DOKUM)
        m.ekle(kutu(0.05, 0.45, 0.05, s * 0.78, -0.02, 0.62), DOKUM)         # kolçak
    return m


def cop():
    """Direğe asılı yeşil belediye çöp kutusu."""
    m = Model('cop')
    m.ekle(silindir(0.04, 0.04, 1.05, 6, y=0.24), METAL)
    m.ekle(silindir(0.2, 0.18, 0.55, 10, z=0.35), SAC, uv_mod='silindir')
    m.ekle(silindir(0.215, 0.215, 0.05, 10, z=0.88, duz=True), METAL)        # ağız çemberi
    m.ekle(kutu(0.08, 0.08, 0.22, 0, 0.21, 0.6), METAL)                      # kelepçe
    return m


def konteyner():
    """Ara sokakların tekerlekli büyük çöp konteyneri."""
    m = Model('konteyner')
    g = kutu(1.3, 1.0, 1.0, 0, 0, 0.18)
    alt = [v for v in g.verts if v.co.z < 0.5]
    bmesh.ops.scale(g, vec=(0.92, 0.9, 1), verts=alt)                       # aşağı doğru daralan gövde
    m.ekle(g, METAL)
    kap = kutu(1.36, 1.08, 0.08, 0, 0.02, 1.18)
    dondur(kap, 0.06, 'X', (0, 0.5, 1.22))
    m.ekle(kap, SAC)
    for x in (-0.5, 0.5):
        for y in (-0.36, 0.36):
            m.ekle(yatay_silindir(0.09, 0.06, 8, x, y, 0.09, 'y'), GALVANIZ)
    m.ekle(kutu(1.1, 0.05, 0.05, 0, -0.53, 0.95), GALVANIZ)                  # tutamak
    return m


def baba():
    """Yaya alanlarının dökme demir babası."""
    m = Model('baba')
    m.ekle(silindir(0.11, 0.09, 0.7, 8), DOKUM)
    m.ekle(silindir(0.12, 0.12, 0.06, 8, z=0.62, duz=True), DOKUM)
    m.ekle(silindir(0.1, 0.03, 0.13, 8, z=0.68), DOKUM)
    return m


def simit():
    """Camekânlı kırmızı simit arabası."""
    m = Model('simit')
    m.ekle(kutu(1.2, 0.62, 0.5, 0, 0, 0.42), LAKE)                           # gövde
    m.ekle(kutu(1.1, 0.55, 0.48, 0, 0, 0.92), SIMIT)                         # camekân
    m.ekle(kutu(1.22, 0.64, 0.05, 0, 0, 1.4), LAKE)                          # kapak
    for x in (-0.56, 0.56):                                                  # tente direkleri
        for y in (-0.28, 0.28):
            m.ekle(kutu(0.03, 0.03, 0.45, x, y, 1.45), GALVANIZ)
    for s in (-1, 1):                                                        # çizgili tente (iki eğik yüz)
        t = kutu(1.4, 0.45, 0.03, 0, s * 0.2, 1.95)
        dondur(t, -s * 0.38, 'X', (0, 0, 2.03))
        m.ekle(t, TENTE_K)
    for s in (-1, 1):
        m.ekle(yatay_silindir(0.28, 0.05, 12, s * 0.33, -0.34, 0.3, 'y'), GALVANIZ)
        m.ekle(yatay_silindir(0.28, 0.05, 12, s * 0.33, 0.34, 0.3, 'y'), GALVANIZ)
    m.ekle(kutu(0.04, 0.04, 0.42, 0.66, 0, 0), METAL)                        # destek ayağı
    m.ekle(kutu(0.5, 0.04, 0.04, 0.85, 0, 0.78), METAL)                      # sap
    return m


def bufe():
    """Gazete ve sigara büfesi."""
    m = Model('bufe')
    m.ekle(kutu(2.2, 1.6, 0.95, 0, 0, 0), GAZETE)                            # ön tezgâh (gazeteler)
    m.ekle(kutu(2.2, 1.6, 1.4, 0, 0, 0.95), SAC)                             # üst gövde (yeşil sac)
    m.ekle(kutu(1.6, 0.02, 0.8, 0, -0.81, 1.15), CAM, isik=True)             # vitrin camı
    t = kutu(2.5, 0.9, 0.06, 0, -1.05, 2.25)                                 # tente
    dondur(t, 0.28, 'X', (0, -0.6, 2.3))
    m.ekle(t, TENTE_M)
    m.ekle(kutu(2.4, 1.8, 0.12, 0, 0, 2.35), SAC)                            # çatı
    m.nokta = [(0, -1.2, 2.2)]
    return m


def durak():
    """Camlı otobüs durağı (3 m)."""
    m = Model('durak')
    m.ekle(kutu(2.9, 0.06, 1.95, 0, 0.6, 0.25), AFIS)                        # arka afiş/cam
    m.ekle(kutu(0.06, 1.1, 1.95, -1.45, 0.08, 0.25), METAL)                  # yan panel
    r = kutu(3.2, 1.5, 0.1, 0, 0.05, 2.35)
    dondur(r, 0.05, 'X', (0, 0, 2.4))
    m.ekle(r, METAL)
    for x in (-1.5, 1.5):
        m.ekle(kutu(0.08, 0.08, 2.4, x, 0.62, 0), METAL)
    m.ekle(kutu(2.0, 0.35, 0.05, 0.3, 0.38, 0.45), AHSAP)                    # oturak
    for x in (-0.6, 1.2):
        m.ekle(kutu(0.05, 0.3, 0.45, x, 0.38, 0), METAL)
    m.nokta = [(0, 0.1, 2.25)]
    return m


def cesme():
    """Mermer Osmanlı sokak çeşmesi."""
    m = Model('cesme')
    m.ekle(kutu(1.9, 0.75, 0.25, 0, 0.05, 0), MERMER)                        # basamak
    m.ekle(kutu(1.7, 0.6, 2.2, 0, 0.12, 0.25), MERMER)                       # ayna taşı
    for s in (-1, 1):
        m.ekle(kutu(0.32, 0.64, 2.2, s * 0.72, 0.12, 0.25), CINI)            # yan çini panolar
    m.ekle(kutu(2.0, 0.8, 0.18, 0, 0.12, 2.45), MERMER)                      # saçak
    m.ekle(prizma([(-1.0, -0.28), (1.0, -0.28), (0.6, 0.12), (-0.6, 0.12)], 0.35, 2.63), METAL)
    m.ekle(kutu(1.1, 0.42, 0.35, 0, -0.38, 0.25), MERMER)                    # yalak
    m.ekle(yatay_silindir(0.025, 0.16, 6, 0, -0.25, 1.05, 'y'), GALVANIZ)    # musluk
    return m


def klima():
    """Duvara asılı klima dış ünitesi; arka yüz y=0."""
    m = Model('klima')
    m.ekle(kutu(0.8, 0.28, 0.55, 0, -0.16, 0), KLIMA)
    for x in (-0.3, 0.3):
        m.ekle(kutu(0.04, 0.32, 0.04, x, -0.16, -0.04), GALVANIZ)            # askı
    return m


def canak():
    """Çatıdaki uydu çanağı."""
    m = Model('canak')
    m.ekle(silindir(0.03, 0.03, 0.9, 5), GALVANIZ)
    c = silindir(0.42, 0.05, 0.14, 12, duz=True)
    dondur(c, -1.0, 'X')
    bmesh.ops.translate(c, verts=c.verts[:], vec=(0, -0.08, 0.95))
    m.ekle(c, METAL)
    k = kutu(0.03, 0.4, 0.03, 0, -0.32, 0.95)
    dondur(k, 0.55, 'X', (0, -0.1, 0.95))
    m.ekle(k, GALVANIZ)
    return m


def tente(ad, doku):
    """1 m genişliğinde dükkân tentesi; oyunda cephe boyunca X'te uzatılır. Arka y=0."""
    m = Model(ad)
    t = kutu(1.0, 1.15, 0.04, 0, -0.55, 0)
    dondur(t, 0.42, 'X', (0, 0, 0))
    m.ekle(t, doku)
    m.ekle(kutu(1.0, 0.03, 0.24, 0, -1.06, -0.7), doku)                      # saçak bandı
    return m


def cumba():
    """Ahşap Osmanlı cumbası (çıkma); duvara yaslanan arka yüz y=0, taban 0."""
    m = Model('cumba')
    d, w, h = 0.7, 2.2, 2.6
    kes = [(-w / 2, 0), (w / 2, 0), (w / 2 - 0.25, -d), (-w / 2 + 0.25, -d)]
    g = prizma(kes, 0.55, 0)                                                 # alt ahşap pano
    m.ekle(g, AHSAP)
    m.ekle(prizma(kes, h - 0.85, 0.55), KAFES)                               # pencereli kafes gövde
    s = prizma([(-w / 2 - 0.08, 0), (w / 2 + 0.08, 0), (w / 2 - 0.15, -d - 0.12), (-w / 2 + 0.15, -d - 0.12)], 0.12, h - 0.3)
    m.ekle(s, AHSAP)                                                         # saçak
    for x in (-0.7, 0.7):                                                    # alttaki eğik destek (furuş)
        k = kutu(0.1, 0.1, 0.8, x, -0.25, -0.75)
        dondur(k, -0.65, 'X', (x, 0, 0))
        m.ekle(k, AHSAP)
    return m


MODELLER = [fener, cadde, bank, cop, konteyner, baba, simit, bufe, durak, cesme, klima, canak,
            lambda: tente('tente_k', TENTE_K), lambda: tente('tente_m', TENTE_M), cumba]


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cikti = argv[0] if argv else 'assets/donati.json'
    out, top = {}, 0
    for f in MODELLER:
        mdl = f()
        out[mdl.ad] = mdl.json()
        n = (len(mdl.g) + len(mdl.isik)) // 3
        top += n
        print('MODEL %-10s %5d ucgen' % (mdl.ad, n))
    with open(cikti, 'w', encoding='utf-8') as fh:
        json.dump({'surum': 1, 'atlas': 'donati.jpg', 'modeller': out}, fh, separators=(',', ':'))
    print('DONATI %s %d model %d ucgen' % (cikti, len(out), top))


# istanbul.py bu dosyanın parçalarını (Model, kutu, silindir, prizma…) içe aktarır; o zaman main çalışmaz
if __name__ == '__main__':
    main()
