# Meshy'nin ürettiği araç GLB'lerini oyunun hafif biçimine çevirir.
#   blender -b -P tools/blender/araclar.py -- <glb klasörü> assets/araclar
# Her <ad>.glb için: tek mesh'e birleştir (üçgen azaltma yok), oyun eksenine çevir
# (+x ön, y yukarı, z sağ-sol), uzunluğu 4,5 m'ye ölçekle, tekerlekleri gövdeden ayır, dokuyu 1024 px JPEG kaydet.
# Çıktı: model başına assets/araclar/<ad>.json + <ad>.jpg. Tek büyük JSON yerel sunucuda yarıda kesildi
# (içeriğe bağlı, büyük olasılıkla virüs tarayıcısı); küçük dosyalar ayrıca ihtiyaç anında yüklenir.
# JSON: {surum, boy:[uzunluk,yükseklik,genişlik], p, uv, i  (base64 Int16 LE: p mm, uv ×32767; i Uint16),
#        normaller oyunda computeVertexNormals ile hesaplanır,
#        on:[x,y,z], arka:[x,y,z], cati:[x,y],
#        teker:[{p,uv,i, x,y,z, r}]}  · on/arka: far ve stop lambasının gövde yüzeyindeki yeri;
#        teker: dört tekerlek, köşeleri kendi merkezine (x,y,z) göre, r yarıçap
import bpy, bmesh, sys, os, json, math, base64, array
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

arg = sys.argv[sys.argv.index('--') + 1:]
GIRDI, DOKU = arg[0], arg[1]
os.makedirs(DOKU, exist_ok=True)
# isteğe bağlı: -- <glb> <çıktı> [üçgen] [doku px]
# Üçgen azaltma UV'leri bozup dokuyu gövdede lekeye çeviriyor; varsayılan olarak Meshy'nin mesh'i olduğu gibi kalır.
HEDEF_UCGEN = int(arg[2]) if len(arg) > 2 else 0
UZUNLUK = 4.5
# gerçek boyuna yakın ölçeklenmesi gereken araçlar (tekerlek eşikleri metre cinsinden; 12 m'lik otobüs 4,5 m'ye küçülünce tutmuyor)
UZUN = {'otobus': 12.0}
TEX = int(arg[3]) if len(arg) > 3 else 1024
# tavan ekipmanları (polis sireni, taksi lambası, dolmuş tabelası): tekerlek ve far yok; uzun kenar bu boya (m) ölçeklenir, doku 512 px
EK = {'siren': 1.15, 'taksi': 0.62, 'dolmus': 0.95}
# Meshy modelleri burnu Blender -X yönünde verdi; YON=-1 bunu oyunun +x'ine çevirir. Ters çıkan model olursa burada +1 yap.
YON = {}
YON_VARSAYILAN = -1
# tekerlek yarıçapı (4,5 m'ye ölçekli modelde; otobüs 12 m). Otomatik tahmin bazı modellerde tutmadı; yandan halkalarla bakılıp elle girildi.
YARICAP = {'anadol': 0.33, 'doblu': 0.33, 'egea': 0.315, 'polis': 0.37, 'kartal': 0.33, 'murat': 0.29, 'sahin': 0.31,
           'stc': 0.36, 'tokk': 0.37, 'toros': 0.33, 'tranzit': 0.27, 'otobus': 0.6,
           'merso': 0.352, 'bemve': 0.356, 'avdi': 0.306, 'porsa': 0.396}
# far / stop yüksekliği (araç yüksekliğinin oranı)
ISIK = {'_': (0.42, 0.55), 'tranzit': (0.36, 0.42), 'doblu': (0.45, 0.42), 'tokk': (0.55, 0.62), 'stc': (0.45, 0.6), 'anadol': (0.5, 0.58), 'otobus': (0.24, 0.3), 'porsa': (0.52, 0.6)}


def temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def yukle(yol):
    temizle()
    bpy.ops.import_scene.gltf(filepath=yol)
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in bpy.context.scene.objects:
        o.select_set(o in ms)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # ebeveyn boşlukları sil
    for e in [x for x in bpy.context.scene.objects if x.type != 'MESH']:
        bpy.data.objects.remove(e)
    return o


def doku_bul(o):
    for m in o.data.materials:
        if not m or not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                l = n.inputs['Base Color'].links
                if l and l[0].from_node.type == 'TEX_IMAGE':
                    return l[0].from_node.image
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image:
                return n.image
    return None


def isle(ad, yol):
    o = yukle(yol)
    me = o.data
    # üçgen sayısını düşür
    ucgen = sum(len(p.vertices) - 2 for p in me.polygons)
    if HEDEF_UCGEN and ucgen > HEDEF_UCGEN:
        d = o.modifiers.new('dec', 'DECIMATE')
        d.ratio = HEDEF_UCGEN / ucgen
        d.use_symmetry = True
        d.symmetry_axis = 'X'
        bpy.ops.object.modifier_apply(modifier='dec')
    # Blender (x sağ, y ileri/geri, z yukarı) → oyun (+x ön, y yukarı, z yan)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    ex, ey = max(xs) - min(xs), max(ys) - min(ys)
    uzun_y = ey >= ex  # uzunluk Blender Y ekseninde mi
    s = YON.get(ad, YON_VARSAYILAN)
    cx, cy, z0 = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, min(zs)
    boy = ey if uzun_y else ex
    k = (EK[ad] if ad in EK else UZUN.get(ad, UZUNLUK)) / boy

    def cevir(c):
        x, y, z = c.x - cx, c.y - cy, c.z - z0
        # ayna değil, dönme olsun (yazılar ters çıkmasın)
        if uzun_y:
            ileri, yan = -y * s, -x * s
        else:
            ileri, yan = x * s, -y * s
        return Vector((ileri * k, z * k, yan * k))

    me.calc_normals_split()
    uvl = me.uv_layers.active.data if me.uv_layers.active else None
    P, N, UV, I = [], [], [], []
    anah = {}
    me.calc_loop_triangles()
    gp = [cevir(v.co) for v in me.vertices]
    for t in me.loop_triangles:
        tri = []
        for li in t.loops:
            l = me.loops[li]
            v = l.vertex_index
            u = uvl[li].uv if uvl else Vector((0, 0))
            nn = l.normal
            if uzun_y:
                gn = Vector((-nn.y * s, nn.z, -nn.x * s))
            else:
                gn = Vector((nn.x * s, nn.z, -nn.y * s))
            key = (v, round(u.x * 32767), round(u.y * 32767))
            j = anah.get(key)
            if j is None:
                j = len(P) // 3
                anah[key] = j
                c = gp[v]
                P += [round(c.x * 1000), round(c.y * 1000), round(c.z * 1000)]
                gn.normalize()
                N += [round(gn.x * 127), round(gn.y * 127), round(gn.z * 127)]
                UV += [max(-32767, min(32767, round(u.x * 32767))), max(-32767, min(32767, round(u.y * 32767)))]
            tri.append(j)
        I += tri
    # boyutlar
    px = P[0::3]; py = P[1::3]; pz = P[2::3]
    L = (max(px) - min(px)) / 1000; H = max(py) / 1000; W = (max(pz) - min(pz)) / 1000
    # yükseklik tavanın iki yan şeridinden (|z| 0,12–0,42 m): ortadaki anten far ve tavan hesabını şaşırtıyordu
    if ad not in EK:
        ys = [py[i] for i in range(len(py)) if 120 < abs(pz[i]) < 420]
        if ys:
            H = max(ys) / 1000
    # far/stop konumları: gövdeye önden ve arkadan ışın at
    vs = [Vector((P[i] / 1000, P[i + 1] / 1000, P[i + 2] / 1000)) for i in range(0, len(P), 3)]
    tr = [tuple(I[i:i + 3]) for i in range(0, len(I), 3)]
    bvh = BVHTree.FromPolygons(vs, tr)
    if ad in EK:
        img = doku_bul(o)
        if img:
            doku_yaz(img, ad, 512)
        print('EK', ad, 'ucgen', len(I) // 3, 'boy', round(L, 3), round(H, 3), round(W, 3), 'doku', bool(img))
        return {'boy': [round(L, 3), round(H, 3), round(W, 3)], **paket(vs, UV, tr, (0, 0, 0))}
    oh, ah = ISIK.get(ad, ISIK['_'])

    def isin(yh, isaret):
        y = H * yh; z = W / 2 * 0.62
        hit = bvh.ray_cast(Vector((isaret * (L + 2), y, z)), Vector((-isaret, 0, 0)))
        x = hit[0].x if hit[0] else isaret * L / 2
        return [round(x, 3), round(y, 3), round(z, 3)]
    tavan = [v for v in vs if v.y > H * 0.97]
    cati = [round(sum(v.x for v in tavan) / len(tavan), 3), round(H, 3)]
    govde, tekerler = tekerlek_ayir(vs, UV, tr, YARICAP.get(ad))
    # doku
    img = doku_bul(o)
    if img:
        doku_yaz(img, ad, TEX)
    print('ARAC', ad, 'ucgen', len(I) // 3, 'kose', len(P) // 3, 'boy', round(L, 2), round(H, 2), round(W, 2), 'doku', bool(img),
          'teker', ' '.join('%+.2f/%+.2f r%.3f %d' % (t['x'], t['z'], t['r'], len(t['tri'])) for t in tekerler))
    g = paket(vs, UV, govde, (0, 0, 0))
    out = {'boy': [round(L, 3), round(H, 3), round(W, 3)], 'on': isin(oh, 1), 'arka': isin(ah, -1), 'cati': cati, **g,
           'teker': [dict(paket(vs, UV, t['tri'], (t['x'], t['y'], t['z'])), x=round(t['x'], 3), y=round(t['y'], 3), z=round(t['z'], 3), r=round(t['r'], 3)) for t in tekerler]}
    return out


def doku_yaz(img, ad, px):
    img.scale(px, px)
    sc = bpy.context.scene
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 84
    img.save_render(os.path.join(DOKU, ad + '.jpg'), scene=sc)


def b64(t, a):
    return base64.b64encode(array.array(t, a).tobytes()).decode()


def paket(vs, UV, tris, merkez):
    # yalnız kullanılan köşeleri al, merkeze göre mm cinsinden yaz
    yeni, P, U2, I = {}, [], [], []
    for t in tris:
        for j in t:
            k = yeni.get(j)
            if k is None:
                k = yeni[j] = len(P) // 3
                v = vs[j]
                P += [round((v.x - merkez[0]) * 1000), round((v.y - merkez[1]) * 1000), round((v.z - merkez[2]) * 1000)]
                U2 += UV[j * 2:j * 2 + 2]
            I.append(k)
    return {'p': b64('h', P), 'uv': b64('h', U2), 'i': b64('H', I)}


def tekerlek_ayir(vs, UV, tris, r_el=None):
    # Tekerlekler gövdeyle tek mesh geliyor. Yere değen köşelerden aks yerini bul; her teker için (aks, r) merkezli
    # çembere oturan köşe sayısını çevreye bölerek en iyi r'yi seç, aracın dört tekerinin ortancasını kullan.
    # O silindirin içindeki üçgenler ayrı tekerlek mesh'i olur (oyunda döner, öndekiler direksiyonla kırılır).
    # Her aks kendi en alt noktasına göre: model hafif eğik gelince (Meshy otobüsü) arka lastikler yere tam değmiyor.
    yerler = []
    for sx in (1, -1):
        yari = [v for v in vs if v.x * sx > 0.5]
        if not yari:
            continue
        ay = min(v.y for v in yari)
        grp = [v for v in yari if v.y < ay + 0.03]
        ax = sum(v.x for v in grp) / len(grp)
        for sz in (1, -1):
            yan = [v for v in vs if v.z * sz > 0 and abs(v.x - ax) < 0.75 and v.y < 1.0]
            if not yan:
                continue
            zout = max(abs(v.z) for v in yan if v.y < ay + 0.6)
            dis = [v for v in yan if abs(v.z) > zout - 0.3]
            best = (0, 0.3)
            for i in range(220, 620, 2):
                r = i / 1000
                n = sum(1 for v in dis if abs(math.hypot(v.x - ax, v.y - ay - r) - r) < 0.012) / r
                if n > best[0]:
                    best = (n, r)
            yerler.append((ax, ay, sz, zout, best[1]))
    if not yerler:
        return tris, []
    rs = sorted(y[4] for y in yerler)
    r = r_el or rs[len(rs) // 2]
    secili, tekerler = set(), []
    for ax, ay, sz, zout, _ in yerler:
        ic = lambda v: v.z * sz > 0 and abs(v.z) > zout - 0.34 and math.hypot(v.x - ax, v.y - ay - r) < r * 1.04
        idx = [ti for ti, t in enumerate(tris) if ti not in secili and all(ic(vs[j]) for j in t)]
        if len(idx) < 20:
            continue
        secili |= set(idx)
        tt = [tris[ti] for ti in idx]
        zz = [abs(vs[j].z) for t in tt for j in t]
        tekerler.append({'x': ax, 'y': ay + r, 'z': sz * (min(zz) + max(zz)) / 2, 'r': r, 'tri': tt})
    govde = [t for ti, t in enumerate(tris) if ti not in secili]
    return govde, tekerler


adlar = []
for f in sorted(os.listdir(GIRDI)):
    if f.lower().endswith('.glb'):
        ad = f[:-4]
        m = isle(ad, os.path.join(GIRDI, f))
        m['surum'] = 2
        with open(os.path.join(DOKU, ad + '.json'), 'w', encoding='utf-8') as fp:
            json.dump(m, fp, separators=(',', ':'))
        adlar.append(ad)
print('ARACLAR', DOKU, len(adlar), 'model')
