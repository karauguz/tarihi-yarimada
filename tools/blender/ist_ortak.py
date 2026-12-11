"""İstanbul propları: ortak model sınıfı ve parçalar (istanbul.py ve ist_*.py dosyaları bunu kullanır).

donati.py'deki parçaların (kutu, silindir, prizma…) üstüne şunları ekler:
  · köşe rengi: her parça atlas dokusunu bir renkle çarpar (BOYA ve TAHTA hücreleri beyazdır, rengi köşe verir)
  · döşeme uv'si: büyük taş yüzeylerde doku gerilmez, gerçek ölçüde tekrarlanır (mesh karo sınırlarından kesilir)
  · torna (döndürme), kubbe, simit, çubuk, kemerli duvar parçaları
  · tabela yüzleri: yazılı yüzler ayrı gruptur; dokusu oyunda tuvale çizilir (semtler.js TABELA), yazı hep keskin kalır
  · model bilgisi: örnek kapasitesi, görünme uzaklığı, gölge, çarpışma (oyun bunları JSON'dan okur)

Atlas: assets/istanbul.jpg (4×4, Higgsfield · GPT Image 2.6). Eksenler donati.py ile aynı: Blender'da Z yukarı,
ön yüz -Y; kökeni zeminde. Cephe modellerinde arka yüz y=0.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from donati import kutu, silindir, yatay_silindir, dondur, prizma, cokgen  # noqa: E402,F401

# ---------------------------------------------------------------- atlas hücreleri (assets/istanbul.jpg)
KUFEKI, ALMASIK, GRANIT, KURSUN, BRONZ, BOYA, TAHTA, HASIR = range(8)
BALIK, MANAV, BAHARAT, HALI, MOZAIK, KESTANE, CICEK, PANO = range(8, 16)
N = 4
PAY = 0.035

# ---------------------------------------------------------------- tabela hücreleri (semtler.js TABELA ile aynı sıra)
(T_TAKSI, T_IETT, T_DOLMUS, T_METRO, T_MARMARAY, T_BALIKEKMEK, T_CAY, T_MISIR,
 T_ISPARK, T_PTT, T_POLIS, T_KART, T_KUMPIR, T_MIDYE, T_SEHIRHATLARI, T_ATM) = range(16)

# ---------------------------------------------------------------- renkler (0-1; BOYA/TAHTA hücresiyle çarpılır)
BEYAZ = (1.0, 1.0, 1.0)
SIYAH = (0.09, 0.09, 0.10)
DOKME = (0.16, 0.17, 0.18)      # dökme demir
KOYU = (0.28, 0.28, 0.30)
GRI = (0.60, 0.61, 0.62)
ACIKGRI = (0.82, 0.82, 0.80)
KIRMIZI = (0.86, 0.12, 0.10)    # bayrak ve İETT kırmızısı
BORDO = (0.52, 0.10, 0.10)
SARI = (1.0, 0.82, 0.08)        # taksi sarısı
TURUNCU = (0.95, 0.48, 0.10)
MAVI = (0.10, 0.36, 0.72)
LACIVERT = (0.08, 0.16, 0.36)
TURKUAZ = (0.10, 0.60, 0.62)
YESIL = (0.16, 0.48, 0.24)
KOYUYESIL = (0.10, 0.30, 0.18)
KAHVE = (0.42, 0.28, 0.17)
KOYUKAHVE = (0.26, 0.17, 0.11)
ACIKAHSAP = (0.78, 0.60, 0.38)
KREM = (0.95, 0.90, 0.78)
PIRINC = (0.86, 0.66, 0.22)     # pirinç / yaldız
BAKIR = (0.72, 0.40, 0.22)
KIREMIT = (0.72, 0.34, 0.24)
TAS = (1.0, 1.0, 1.0)           # taş dokular renksiz kullanılır
ISIK = (1.0, 0.92, 0.72)        # gece yanan cam


Q = {'n': 127, 'uv': 8192, 'c': 100}   # JSON'daki tam sayıların bölenleri (donati.js geo); konum böleni model başına: pq


def hucre_uv(h, u, v):
    i, j = h % N, h // N
    s = (1 - 2 * PAY) / N
    return (i / N + PAY / N + u * s, 1 - (j + 1) / N + PAY / N + v * s)


class Model:
    """Bir prop. Gruplar: g (atlas dokulu gövde), isik (gece yanan), tab (tabela yüzleri)."""

    def __init__(self, ad, kap=60, uzak=None, golge=True, cap=None, kutu_cap=None, tek=False, cephe=False):
        self.ad = ad
        self.g, self.isik, self.tab = [], [], []
        self.nokta = []
        self.kol = []       # çarpışma parçaları (model yerelinde, Blender ekseni): [x, y, r] çember · [x, y, yarı_boy_x, yarı_en_y] kutu
        # oyun bilgisi: kap = aynı anda en çok örnek · uzak = görünme yarıçapı (m; None = sokak donatısı varsayılanı)
        # cap = çarpışma çemberi yarıçapı · kutu_cap = (yarı boy, yarı en) çarpışma kutusu · tek = eşsiz anıt
        self.bilgi = {'kap': kap}
        if uzak:
            self.bilgi['uzak'] = uzak
        if golge:
            self.bilgi['golge'] = 1
        if cap:
            self.bilgi['cap'] = cap
        if kutu_cap:
            self.bilgi['kutu'] = list(kutu_cap)
        if tek:
            self.bilgi['tek'] = 1
        if cephe:
            self.bilgi['cephe'] = 1

    # ---- gövde parçası
    def ekle(self, bm, hucre=BOYA, renk=BEYAZ, isik=False, uv='kutu', karo=2.0, tekrar=1):
        """bm'yi üçgenle ve gruba kat.
        uv: 'kutu' parçanın kutusunu hücreye sığdırır · 'silindir' çevre açısı u, yükseklik v ·
            'doseme' dokuyu karo metrede bir tekrarlar (mesh karo sınırlarından kesilir) ·
            'silindir_doseme' çevrede `tekrar` kez, yükseklikte karo metrede bir tekrarlar · 'ust' yukarıdan izdüşüm
        """
        if uv in ('doseme', 'silindir_doseme'):
            _kes(bm, karo, yalniz_z=(uv == 'silindir_doseme'))
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.normal_update()
        vs = [v.co for v in bm.verts]
        if not vs:
            bm.free()
            return
        lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
        hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
        ol = Vector((max(hi.x - lo.x, 1e-4), max(hi.y - lo.y, 1e-4), max(hi.z - lo.z, 1e-4)))
        mx, my = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
        hedef = self.isik if isik else self.g
        for f in bm.faces:
            n = f.normal
            ax = max(range(3), key=lambda k: abs(n[k]))
            cen = f.calc_center_median()
            for l in f.loops:
                c = l.vert.co
                if uv == 'ust':
                    u, v = (c.x - lo.x) / ol.x, (c.y - lo.y) / ol.y
                elif uv in ('silindir', 'silindir_doseme') and abs(n.z) < 0.999:
                    # çevre açısı yüzün ortasına göre açılır: dikişte ve tepe noktasında doku savrulmaz
                    a0 = math.atan2(cen.y - my, cen.x - mx)
                    a = a0 if math.hypot(c.x - mx, c.y - my) < 1e-5 else math.atan2(c.y - my, c.x - mx)
                    while a - a0 > math.pi:
                        a -= 2 * math.pi
                    while a - a0 < -math.pi:
                        a += 2 * math.pi
                    ur, uc = (a / (2 * math.pi) + 0.5) * tekrar, (a0 / (2 * math.pi) + 0.5) * tekrar
                    u = min(1.0, max(0.0, ur - math.floor(uc - 1e-6)))
                    if uv == 'silindir_doseme':
                        v = min(1.0, max(0.0, c.z / karo - math.floor(cen.z / karo + 1e-6)))
                    else:
                        v = (c.z - lo.z) / ol.z
                elif uv == 'doseme':
                    if ax == 0:
                        p, q, pc, qc = c.y, c.z, cen.y, cen.z
                    elif ax == 1:
                        p, q, pc, qc = c.x, c.z, cen.x, cen.z
                    else:
                        p, q, pc, qc = c.x, c.y, cen.x, cen.y
                    u = min(1.0, max(0.0, p / karo - math.floor(pc / karo + 1e-6)))
                    v = min(1.0, max(0.0, q / karo - math.floor(qc / karo + 1e-6)))
                elif ax == 0:
                    u, v = (c.y - lo.y) / ol.y, (c.z - lo.z) / ol.z
                elif ax == 1:
                    u, v = (c.x - lo.x) / ol.x, (c.z - lo.z) / ol.z
                else:
                    u, v = (c.x - lo.x) / ol.x, (c.y - lo.y) / ol.y
                hedef.append((tuple(c), tuple(l.vert.normal if f.smooth else n), hucre_uv(hucre, u, v), renk))
        bm.free()

    # ---- tabela yüzü: w×h dörtgen, merkezi (x,y,z), yüzü `yon` açısına bakar (0 = -Y ön, π = +Y arka, ±π/2 yanlar)
    def tabela(self, hucre, w, h, x=0.0, y=0.0, z=0.0, yon=0.0, egim=0.0):
        k = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
        uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
        R = Matrix.Rotation(yon, 3, 'Z') @ Matrix.Rotation(egim, 3, 'X')
        nrm = R @ Vector((0, -1, 0))
        P = [R @ Vector(p) + Vector((x, y, z)) for p in k]
        i, j = hucre % N, hucre // N
        for a, b, c in ((0, 1, 2), (0, 2, 3)):
            for q in (a, b, c):
                u, v = uvs[q]
                self.tab.append((tuple(P[q]), tuple(nrm), ((i + 0.02 + u * 0.96) / N, 1 - (j + 1) / N + (0.02 + v * 0.96) / N), BEYAZ))

    def json(self):
        import base64, struct
        # konum böleni: 32 m'den küçük modelde mm, büyük anıtta cm (Int16'ya sığsın)
        P = [q[0] for q in self.g + self.isik + self.tab]
        pq = 1000 if max(max(abs(c) for c in q) for q in P) < 32 else 100

        def dizi(L, renkli):
            # köşeler tekilleştirilir (indisli), sayılar tam sayıya yuvarlanıp base64 ikili diziye yazılır:
            # p Int16 (÷pq), n Int8 (÷127), uv Uint16 (÷8192), c Uint8 (÷100), i Uint16/Uint32
            sozluk, V, I = {}, [], []
            sik = lambda v, a, b: max(a, min(b, int(round(v))))
            for (co, nn, t, rk) in L:
                k = (sik(co[0] * pq, -32767, 32767), sik(co[2] * pq, -32767, 32767), sik(-co[1] * pq, -32767, 32767),
                     sik(nn[0] * Q['n'], -127, 127), sik(nn[2] * Q['n'], -127, 127), sik(-nn[1] * Q['n'], -127, 127),
                     sik(t[0] * Q['uv'], 0, 65535), sik(t[1] * Q['uv'], 0, 65535))
                if renkli:
                    k += (sik(rk[0] * Q['c'], 0, 255), sik(rk[1] * Q['c'], 0, 255), sik(rk[2] * Q['c'], 0, 255))
                j = sozluk.get(k)
                if j is None:
                    j = sozluk[k] = len(V)
                    V.append(k)
                I.append(j)
            paket = lambda f, d: base64.b64encode(struct.pack('<%d%s' % (len(d), f), *d)).decode('ascii')
            o = {'nv': len(V), 'p': paket('h', [x for v in V for x in v[0:3]]), 'n': paket('b', [x for v in V for x in v[3:6]]),
                 'uv': paket('H', [x for v in V for x in v[6:8]]), 'i': paket('H' if len(V) < 65536 else 'I', I)}
            if renkli:
                o['c'] = paket('B', [x for v in V for x in v[8:11]])
            return o
        o = dict(self.bilgi)
        o['pq'] = pq
        o['g'] = dizi(self.g, True)
        if self.isik:
            o['isik'] = dizi(self.isik, True)
        if self.tab:
            o['tab'] = dizi(self.tab, False)
        if self.nokta:
            o['nokta'] = [[round(x, 3), round(z, 3), round(-y, 3)] for (x, y, z) in self.nokta]
        if self.kol:
            o['kol'] = [[round(v, 2) for v in k] for k in self.kol]
        # sınır kutusu (three.js ekseninde): oyun çarpışma ve görüş kırpması için kullanır
        o['kutu3'] = [round(min(q[0] for q in P), 2), round(min(q[2] for q in P), 2), round(min(-q[1] for q in P), 2),
                      round(max(q[0] for q in P), 2), round(max(q[2] for q in P), 2), round(max(-q[1] for q in P), 2)]
        return o

    def ucgen(self):
        return (len(self.g) + len(self.isik) + len(self.tab)) // 3


def _kes(bm, karo, yalniz_z=False):
    """Mesh'i karo sınırlarından (x, y, z = k·karo) düzlemlerle keser: her yüz tek karonun içinde kalır."""
    vs = [v.co for v in bm.verts]
    for ax in ((2,) if yalniz_z else (0, 1, 2)):
        lo, hi = min(v[ax] for v in vs), max(v[ax] for v in vs)
        k = math.floor(lo / karo) + 1
        while k * karo < hi - 1e-4:
            if k * karo > lo + 1e-4:
                no = [0, 0, 0]
                no[ax] = 1
                co = [0, 0, 0]
                co[ax] = k * karo
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, dist=1e-5)
            k += 1


# ---------------------------------------------------------------- ek parçalar
def tasi(bm, x=0, y=0, z=0):
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(x, y, z))
    return bm


def olcek(bm, sx=1, sy=1, sz=1, merkez=(0, 0, 0)):
    M = Matrix.Translation(merkez) @ Matrix.Diagonal((sx, sy, sz, 1)) @ Matrix.Translation([-q for q in merkez])
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts[:])
    return bm


def torna(profil, seg=12, x=0, y=0, z=0, duz=False, kapak=True):
    """(yarıçap, yükseklik) noktalarını Z ekseni çevresinde döndürür. Profil aşağıdan yukarı verilir."""
    bm = bmesh.new()
    halkalar = []
    for (r, h) in profil:
        if r < 1e-5:
            halkalar.append([bm.verts.new((x, y, z + h))])
        else:
            halkalar.append([bm.verts.new((x + r * math.cos(2 * math.pi * i / seg), y + r * math.sin(2 * math.pi * i / seg), z + h)) for i in range(seg)])
    for a, b in zip(halkalar, halkalar[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                f = bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1:
                f = bm.faces.new((a[i], a[j], b[0]))
            else:
                f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.smooth = not duz
    if kapak:
        if len(halkalar[0]) > 1:
            bm.faces.new(list(reversed(halkalar[0])))
        if len(halkalar[-1]) > 1:
            bm.faces.new(halkalar[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    return bm


def kubbe(r, h=None, seg=12, halka=4, x=0, y=0, z=0, sivri=0.0):
    """Yarım küre kubbe (h verilirse basık ya da yüksek). sivri>0 tepeyi hafifçe sivriltir (soğan kubbe değil, Osmanlı kurşun kubbe)."""
    h = h or r
    pr = []
    for i in range(halka + 1):
        t = i / halka * math.pi / 2
        rr, hh = r * math.cos(t), h * math.sin(t)
        if sivri:
            hh += sivri * h * (i / halka) ** 3
        pr.append((rr if i < halka else 0.0, hh))
    return torna(pr, seg, x, y, z, kapak=False)


def kure(r, seg=10, halka=6, x=0, y=0, z=0, sz=1.0):
    pr = []
    for i in range(halka + 1):
        t = -math.pi / 2 + i / halka * math.pi
        pr.append((0.0 if i in (0, halka) else r * math.cos(t), r * sz * math.sin(t) + r * sz))
    return torna(pr, seg, x, y, z, kapak=False)


def simit(R, r, seg=12, seg2=6, x=0, y=0, z=0, eksen='z'):
    """Halka (can simidi, lastik, çember). eksen: halkanın ekseni."""
    bm = bmesh.new()
    V = [[bm.verts.new(((R + r * math.cos(2 * math.pi * j / seg2)) * math.cos(2 * math.pi * i / seg),
                        (R + r * math.cos(2 * math.pi * j / seg2)) * math.sin(2 * math.pi * i / seg),
                        r * math.sin(2 * math.pi * j / seg2))) for j in range(seg2)] for i in range(seg)]
    for i in range(seg):
        for j in range(seg2):
            f = bm.faces.new((V[i][j], V[(i + 1) % seg][j], V[(i + 1) % seg][(j + 1) % seg2], V[i][(j + 1) % seg2]))
            f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if eksen == 'x':
        dondur(bm, math.pi / 2, 'Y')
    elif eksen == 'y':
        dondur(bm, math.pi / 2, 'X')
    return tasi(bm, x, y, z)


def cubuk(p0, p1, r=0.02, seg=5, r2=None):
    """İki nokta arasında ince silindir (korkuluk, direk, halat, olta)."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    L = d.length
    if L < 1e-6:
        return bmesh.new()
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=L)
    for f in bm.faces:
        f.smooth = abs(f.normal.z) < 0.5
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ rot, verts=bm.verts[:])
    return bm


def cift_yuz(bm):
    """İnce yüzeyi (bez, yaprak, levha) iki yandan görünür yapar: her yüzün ters çevrilmiş kopyasını ekler."""
    for f in bm.faces[:]:
        bm.faces.new([bm.verts.new(v.co) for v in reversed(f.verts[:])])
    bm.normal_update()
    return bm


def levha(w, h, x=0, y=0, z=0, yon=0.0, egim=0.0, kal=0.0):
    """Düşey dörtgen levha (merkezi x,y,z; yüzü -Y). kal>0 ise ince kutu."""
    if kal:
        bm = kutu(w, kal, h, 0, 0, -h / 2)
    else:
        bm = bmesh.new()
        vs = [bm.verts.new(p) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]
        bm.faces.new(vs)
        bm.faces.new(list(reversed([bm.verts.new(v.co) for v in vs])))
        bm.normal_update()
    if egim:
        dondur(bm, egim, 'X')
    if yon:
        dondur(bm, yon, 'Z')
    return tasi(bm, x, y, z)


def egik_kutu(sx, sy, sz, x=0, y=0, z=0, ax=0.0, ay=0.0, az=0.0):
    """Tabanı (x,y,z)'de duran, kendi tabanı çevresinde döndürülmüş kutu."""
    bm = kutu(sx, sy, sz)
    if ax:
        dondur(bm, ax, 'X')
    if ay:
        dondur(bm, ay, 'Y')
    if az:
        dondur(bm, az, 'Z')
    return tasi(bm, x, y, z)


def piramit(sx, sy, h, x=0, y=0, z=0, ust=0.0):
    """Dikdörtgen tabanlı piramit ya da kesik piramit (ust: tepe ölçeği 0-1)."""
    bm = kutu(sx, sy, h, x, y, z)
    tepe = [v for v in bm.verts if v.co.z > z + h / 2]
    bmesh.ops.scale(bm, vec=(max(ust, 1e-4), max(ust, 1e-4), 1), verts=tepe, space=Matrix.Translation((-x, -y, 0)))
    if ust == 0.0:
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-3)
    bm.normal_update()
    return bm


def kemerli(w, h, kal, ac, ah, seg=8, x=0, y=0, z=0, sivri=False):
    """Kemerli duvar parçası: w×h duvar, ortasında ac genişliğinde, ah yüksekliğinde (kemer tepesi) açıklık.
    Y boyunca kal kalınlığında. sivri: Osmanlı sivri kemeri."""
    r = ac / 2
    yay = []
    for i in range(seg + 1):
        t = math.pi - i / seg * math.pi          # soldan sağa
        px, pz = r * math.cos(t), r * math.sin(t)
        if sivri:
            pz *= 1.0 + 0.35 * (1 - abs(px) / r)
        yay.append((px, ah - r * (1.35 if sivri else 1.0) + pz))
    sol = [(-w / 2, 0), (-w / 2, h), (w / 2, h), (w / 2, 0), (r, 0)] + [(p[0], p[1]) for p in reversed(yay)] + [(-r, 0)]
    bm = bmesh.new()
    on = [bm.verts.new((px, -kal / 2, pz)) for px, pz in sol]
    f = bm.faces.new(on)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0, kal, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return tasi(bm, x, y, z)


def bayrak(w=1.5, x=0, y=0, z=0, yon=0.0, dalga=0.06):
    """Türk bayrağı (2:3): kırmızı zemin, ay ve yıldız geometriyle (Türk Bayrağı Kanunu oranları, G = genişlik).
    (parçalar, renkler) listesi döner: [(bm, renk), ...]. Bayrağın göndere çekilen kenarı x'te, üst kenarı z+G'de."""
    G = w / 1.5
    out = []
    # zemin: hafif dalgalı 6 dilim
    bm = bmesh.new()
    nd = 6
    alt = [bm.verts.new((w * i / nd, dalga * math.sin(i * 1.7), 0)) for i in range(nd + 1)]
    ust = [bm.verts.new((w * i / nd, dalga * math.sin(i * 1.7), G)) for i in range(nd + 1)]
    for i in range(nd):
        bm.faces.new((alt[i], alt[i + 1], ust[i + 1], ust[i]))
    cift_yuz(bm)
    out.append((bm, KIRMIZI))
    # ay: dış daire merkezi 0,5G, çapı 0,5G; iç daire merkezi 0,5625G, çapı 0,4G
    def ay_yildiz(yy):
        b2 = bmesh.new()
        n = 20
        dis = [(0.5 * G + 0.25 * G * math.cos(2 * math.pi * i / n), 0.5 * G + 0.25 * G * math.sin(2 * math.pi * i / n)) for i in range(n)]
        ic = [(0.5625 * G + 0.2 * G * math.cos(2 * math.pi * i / n), 0.5 * G + 0.2 * G * math.sin(2 * math.pi * i / n)) for i in range(n)]
        for i in range(n):
            j = (i + 1) % n
            a, b_, c, d = dis[i], dis[j], ic[j], ic[i]
            # iç dairenin dış daireden taşan kısmı (sağ yan) atlanır: hilalin açıklığı
            if (c[0] - 0.5 * G) ** 2 + (c[1] - 0.5 * G) ** 2 > (0.25 * G) ** 2 and (d[0] - 0.5 * G) ** 2 + (d[1] - 0.5 * G) ** 2 > (0.25 * G) ** 2:
                continue
            vs = [b2.verts.new((p[0], yy, p[1])) for p in (a, b_, c, d)]
            b2.faces.new(vs)
        # yıldız: merkezi 0,7375G... çemberi 0,25G çapında, bir ucu aya bakar
        cx, r1, r2 = 0.7375 * G, 0.125 * G, 0.125 * G * 0.382
        pts = []
        for i in range(10):
            a = math.pi + i * math.pi / 5
            rr = r1 if i % 2 == 0 else r2
            pts.append((cx + rr * math.cos(a), 0.5 * G + rr * math.sin(a)))
        cv = b2.verts.new((cx, yy, 0.5 * G))
        pv = [b2.verts.new((p[0], yy, p[1])) for p in pts]
        for i in range(10):
            b2.faces.new((cv, pv[i], pv[(i + 1) % 10]))
        b2.normal_update()
        for f in b2.faces:
            if (f.normal.y > 0) != (yy > 0):
                f.normal_flip()
        return b2
    out.append((ay_yildiz(-dalga - 0.012), BEYAZ))
    out.append((ay_yildiz(dalga + 0.012), BEYAZ))
    for (b, _) in out:
        if yon:
            dondur(b, yon, 'Z')
        tasi(b, x, y, z)
    return out


def yaz(modeller, cikti, atlas='istanbul.jpg'):
    import json
    out, top = {}, 0
    for mdl in modeller:
        out[mdl.ad] = mdl.json()
        top += mdl.ucgen()
        print('MODEL %-18s %5d ucgen' % (mdl.ad, mdl.ucgen()))
    with open(cikti, 'w', encoding='utf-8') as fh:
        json.dump({'surum': 3, 'atlas': atlas, 'q': Q, 'modeller': out}, fh, separators=(',', ':'))
    print('ISTANBUL %s %d model %d ucgen' % (cikti, len(out), top))
