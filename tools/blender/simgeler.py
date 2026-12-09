# Simge yapıların (Ayasofya, Kız Kulesi…) hazır GLB modellerini oyunun hafif biçimine çevirir.
#   blender -b -P tools/blender/simgeler.py -- <glb klasörü> assets/simgeler
# Modeller Sketchfab'dan CC BY lisansıyla alındı (kaynak ve yazar: assets/simgeler/KAYNAK.md).
# Dokusuz modeller: renk köşe rengine yazılır (gerekirse kurala göre boyanır), normaller düz gölgelemeye göre ayrılır.
# Çıktı: assets/simgeler/<ad>.json
#   {surum, p (Int16, cm), n (Int8 ×127), c (Uint8 rgb), i (Uint16 ya da Uint32; i32:1), gruplar:[[başlangıç, sayı, sınıf]],
#    kutu:[x0,y0,z0,x1,y1,z1] (m), ek:{…}}
# Eksenler oyunun 3B çerçevesi: x doğu, y yukarı, z güney (Blender: X doğu, Y kuzey, Z yukarı → x=X, y=Z, z=-Y).
# Sınıf 0 gövde, 1 cam (gece yanar).
import bpy, bmesh, sys, os, json, math, base64, array
from mathutils import Vector

arg = sys.argv[sys.argv.index('--') + 1:]
GIRDI, CIKTI = arg[0], arg[1]
os.makedirs(CIKTI, exist_ok=True)


def srgb(c):
    # glTF taban rengi doğrusal; oyun renkleri doğrudan sRGB kullanır
    return tuple(max(0, min(255, round((max(0.0, x) ** (1 / 2.2)) * 255))) for x in c[:3])


def yukle(yol):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=yol)


def ust(o):
    while o.parent and o.parent.name != 'RootNode' and o.parent.parent:
        o = o.parent
    return o


def taban_rengi(m):
    if m and m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                return srgb(n.inputs['Base Color'].default_value)
    return (200, 200, 200)


def bm_topla(nesne_sec):
    """Seçilen mesh nesnelerini dünya koordinatında tek bmesh'e toplar; yüz başına malzeme adını bir katmanda tutar."""
    bm = bmesh.new()
    mats = []
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and nesne_sec(o)]:
        me = o.data.copy()
        me.transform(o.matrix_world)
        b2 = bmesh.new()
        b2.from_mesh(me)
        ofs = len(mats)
        mats += [m.name if m else '-' for m in me.materials] or ['-']
        for f in b2.faces:
            f.material_index += ofs
        tmp = bpy.data.meshes.new('t')
        b2.to_mesh(tmp)
        bm.from_mesh(tmp)
        b2.free()
    return bm, mats


def yaz(ad, bm, renk, sinif, merkez, olcek, ek):
    """bmesh → JSON. renk(f) → (r,g,b); sinif(f) → 0/1. merkez: Blender koordinatında köken (x, y, z)."""
    bm.faces.ensure_lookup_table()
    gr = {0: [], 1: []}
    for f in bm.faces:
        if len(f.verts) < 3 or f.calc_area() < 1e-8:
            continue
        gr[sinif(f)].append(f)
    P, N, C, I, gruplar = [], [], [], [], []
    anah = {}
    kx = ky = kz = 1e9
    ux = uy = uz = -1e9
    for s in (0, 1):
        bas = len(I)
        for f in gr[s]:
            n = f.normal
            gn = (n.x, n.z, -n.y)
            col = renk(f)
            q = (round(gn[0] * 24), round(gn[1] * 24), round(gn[2] * 24))
            vs = list(f.verts)
            for k in range(1, len(vs) - 1):
                for v in (vs[0], vs[k], vs[k + 1]):
                    key = (v.index, q, col, s)
                    j = anah.get(key)
                    if j is None:
                        j = anah[key] = len(P) // 3
                        c = v.co
                        x, y, z = (c.x - merkez[0]) * olcek, (c.z - merkez[2]) * olcek, -(c.y - merkez[1]) * olcek
                        kx, ky, kz, ux, uy, uz = min(kx, x), min(ky, y), min(kz, z), max(ux, x), max(uy, y), max(uz, z)
                        P += [round(x * 100), round(y * 100), round(z * 100)]
                        N += [round(gn[0] * 127), round(gn[1] * 127), round(gn[2] * 127)]
                        C += list(col)
                    I.append(j)
        if len(I) > bas:
            gruplar.append([bas, len(I) - bas, s])
    assert max(abs(x) for x in P) < 32767, 'konum Int16 cm sınırını aşıyor'
    i32 = len(P) // 3 > 65535
    out = {'surum': 1, 'p': b64('h', P), 'n': b64('b', N), 'c': b64('B', C), 'i': b64('L' if i32 else 'H', I),
           'gruplar': gruplar, 'kutu': [round(v, 2) for v in (kx, ky, kz, ux, uy, uz)], 'ek': ek}
    if i32:
        out['i32'] = 1
    with open(os.path.join(CIKTI, ad + '.json'), 'w', encoding='utf-8') as fp:
        json.dump(out, fp, separators=(',', ':'))
    print('SIMGE', ad, 'ucgen', len(I) // 3, 'kose', len(P) // 3, 'kutu', out['kutu'])


def b64(t, a):
    return base64.b64encode(array.array(t, a).tobytes()).decode()


def parcalar(bm):
    """Gevşek parçalar (birbirine bağlı yüz kümeleri)."""
    bm.faces.ensure_lookup_table()
    gor, out = set(), []
    for f in bm.faces:
        if f.index in gor:
            continue
        st, grp = [f], []
        gor.add(f.index)
        while st:
            g = st.pop()
            grp.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in gor:
                        gor.add(h.index)
                        st.append(h)
        out.append(grp)
    return out


# ------------------------------------------------------------------ Ayasofya
# Kaynak: "Hagia Sophia" — Iron Furkan 7 (@firkancelebi), CC BY 4.0. Model çevresiyle birlikte bir şehir parçası
# (tek parça STL, dokusuz); yalnız Ayasofya gövdesi, türbeler ve dört minare alınır, kurala göre boyanır.
# Ölçek: kubbe çapı modelde 19,1 → 1,62 ile 31 m (gerçeği ≈31 m); kubbe tepesi 52,7 m (gerçeği 55,6 m).
AYA_OLCEK = 1.62
AYA_KUBBE = (14.0, -6.35)          # ana kubbe merkezi (model birimi)
AYA_MINARE = [(24.7, -36.2), (-22.3, -5.6), (52.2, -3.9), (0.6, 29.8)]
AYA_ROTA = -42.7                   # kaba eksen (narteks → apsis), Blender çerçevesinde derece; kesin değer kenarlardan bulunur
DUVAR, KURSUN, DAM, TAS, TUGLA, ALT = (206, 150, 118), (118, 132, 142), (150, 156, 158), (230, 224, 210), (172, 96, 74), (196, 186, 170)


def ayasofya(yol):
    yukle(yol)
    bm, _ = bm_topla(lambda o: True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    # zemin plakası (üstü 0,4'te, kenarı yuvarlatılmış) ve yere yapışık düz parçalar
    sil = [f for f in bm.faces if max(v.co.z for v in f.verts) < 0.5]
    bmesh.ops.delete(bm, geom=sil, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    kx, ky = AYA_KUBBE
    at = []
    for grp in parcalar(bm):
        vs = {v for f in grp for v in f.verts}
        cx = sum(v.co.x for v in vs) / len(vs)
        cy = sum(v.co.y for v in vs) / len(vs)
        if math.hypot(cx - kx, cy - ky) > 41:
            at += grp
    bmesh.ops.delete(bm, geom=at, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    # eksen: duvar kenarlarının yön dağılımı (90° katlarında), kaba yöne en yakın olan
    hist = [0.0] * 180
    for e in bm.edges:
        a, b = e.verts[0].co, e.verts[1].co
        if min(a.z, b.z) < 3 or abs(a.z - b.z) > 0.05:
            continue
        if math.hypot((a.x + b.x) / 2 - kx, (a.y + b.y) / 2 - ky) > 30:
            continue
        L = math.hypot(b.x - a.x, b.y - a.y)
        if L < 1:
            continue
        hist[int(math.degrees(math.atan2(b.y - a.y, b.x - a.x)) % 90 * 2) % 180] += L
    tepe = max(range(180), key=lambda i: hist[i] + 0.5 * (hist[i - 1] + hist[(i + 1) % 180]))
    a90 = tepe / 2 + 0.25
    eksen = min((a90 + k * 90 for k in range(-4, 5)), key=lambda a: abs(((a - AYA_ROTA + 180) % 360) - 180))
    mz = [(x, y) for x, y in AYA_MINARE]

    def minare(f):
        c = f.calc_center_median()
        for i, (x, y) in enumerate(mz):
            if math.hypot(c.x - x, c.y - y) < 2.4:
                return i
        return -1

    def renk(f):
        c = f.calc_center_median()
        nz = f.normal.z
        m = minare(f)
        if m >= 0:
            if c.z > 30.25:
                return KURSUN
            if 28.9 < c.z <= 30.25:
                return TAS
            return TUGLA if m == 0 and c.z < 21 else TAS
        if c.z < 1.6 and max(v.co.z for v in f.verts) < 2.2:
            return ALT
        if nz > 0.93:
            return DAM
        if nz > 0.2 and c.z > 9:
            return KURSUN
        return DUVAR

    s = AYA_OLCEK
    minareler = [[round((x - kx) * s, 2), round(-(y - ky) * s, 2)] for x, y in mz]
    ek = {'eksen': round(-eksen, 2), 'kubbe_r': round(9.55 * s, 2), 'kubbe_z': round(26.7 * s, 2), 'kubbe_tepe': round(32.5 * s, 2),
          'alt_dam': round(13.9 * s, 2), 'ust_dam': round(23.8 * s, 2), 'minare': minareler, 'minare_h': round(41.75 * s, 2)}
    print('AYA eksen(blender)', round(eksen, 2), 'hist tepe', a90)
    yaz('ayasofya', bm, renk, lambda f: 0, (kx, ky, 0.0), s, ek)


# ------------------------------------------------------------------ Kız Kulesi
# Kaynak: "Maiden's Tower" — Erbay Çelik (@erbaycelik), CC BY 4.0. Diorama: deniz, deniz dibi, balık, martı, yelkenli ve
# bulutlar atılır; kule, yapılar ve kaya alınır, kaya tam deniz seviyesinden kesilir (oyunda uzak manzara olarak kameraya
# yaklaştırılıp küçültülerek çizilir; su altı kalırsa denizin önünde görünürdü). Malzemeler düz renk.
KIZ_OLCEK = 5.5                    # stilize model: kule tepesi deniz üstünde ≈33 m, yapı ≈21×22 m
KIZ_DENIZ = -0.3                   # model biriminde deniz seviyesi (kaya düzlüğü 0,31: ≈3,4 m yukarıda)
KIZ_MERKEZ = (0.2, -0.1)
KAYA = (128, 118, 104)


def kizkulesi(yol):
    yukle(yol)
    bm, mats = bm_topla(lambda o: ust(o).name in ('kule', 'pencereler', 'pencereler1'))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    kes = KIZ_DENIZ
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, kes), plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    renkler = {}
    for m in bpy.data.materials:
        renkler[m.name] = taban_rengi(m)

    def mad(f):
        return mats[f.material_index] if f.material_index < len(mats) else '-'

    def renk(f):
        m = mad(f)
        if m == 'dirt':
            # kayaya hafif yüz yüz değişen ton
            c = f.calc_center_median()
            k = 0.9 + 0.2 * ((math.sin(c.x * 7.1 + c.y * 3.3) * 43758.5) % 1)
            return tuple(min(255, round(x * k)) for x in KAYA)
        if m == 'blinn1':
            return (46, 58, 70)
        return renkler.get(m, (200, 200, 200))

    ek = {'deniz': 0}
    yaz('kizkulesi', bm, renk, lambda f: 1 if mad(f) == 'blinn1' else 0, (KIZ_MERKEZ[0], KIZ_MERKEZ[1], KIZ_DENIZ), KIZ_OLCEK, ek)


ISLE = {'hagia_sophia': ayasofya, 'maidens_tower': kizkulesi}
for f in sorted(os.listdir(GIRDI)):
    ad = f[:-4]
    if f.lower().endswith('.glb') and ad in ISLE:
        ISLE[ad](os.path.join(GIRDI, f))
print('SIMGELER', CIKTI)
