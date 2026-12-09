# Meshy'nin kemik dizdiği karakter GLB'lerini oyunun hafif, iskeletli biçimine çevirir.
#   blender -b -P tools/blender/karakterler.py -- <glb klasörü> assets/karakterler [ad ...]
# Klasörde karakter başına üç GLB beklenir (hepsi aynı rig görevinden):
#   <ad>_yuru.glb  yürüme (mesh ve iskelet de buradan alınır)
#   <ad>_kos.glb   koşu
#   <ad>_dur.glb   bekleme (animate_model ile)
#   <ad>_yumruk.glb  (isteğe bağlı) yumruk, animate_model action 210
# Çıktı: assets/karakterler/<ad>.json + <ad>.jpg (1024 px).
# JSON:
#   boy      karakterin boyu (m; 1,75'e ölçeklenir)
#   p, n, uv, i   köşe (mm, Int16), normal (Int8 ×127), uv (Int16 ×32767), üçgen (Uint16)  — base64, küçük sonlu
#   si, sw   köşe başına 4 kemik indeksi (Uint8) ve ağırlık (Uint8 ×255)
#   kemik    [{ad, ata, p:[x,y,z], q:[x,y,z,w]}]  dinlenme duruşu, atasına göre (ata -1: kök)
#   klip     {yuru|kos|dur: {fps, n, q (Int16 ×32767, kare×kemik×4), hy (kalça yüksekliği, mm, Int16), adim}}
#            adim: bir döngüde gidilen yol (m). Yürüme ve koşu yerinde oynar; kök hareketi silinir.
# Eksenler: Blender (x, y, z) → oyun (x, z, -y), y yukarı. Model oyunda +z'ye bakar; karakterler.js +x'e çevirir.
import bpy, sys, os, json, math, base64, array
from mathutils import Vector, Matrix, Quaternion

arg = sys.argv[sys.argv.index('--') + 1:]
GIRDI, CIKTI = arg[0], arg[1]
SECIM = arg[2:]
os.makedirs(CIKTI, exist_ok=True)
BOY = 1.75
FPS = 30
TEX = 1024
KLIPLER = ['yuru', 'kos', 'dur', 'yumruk']   # yumruk: isteğe bağlı, tek seferlik (Boxing Guard, Prep Straight Punch)
# Blender → oyun dönüşümü (dönme kısmı)
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))


def b64(t, a):
    return base64.b64encode(array.array(t, a).tobytes()).decode()


def yukle(yol):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS
    bpy.ops.import_scene.gltf(filepath=yol)
    arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    return arm, ms


def doku_bul(ms):
    for o in ms:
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


def sirala(arm):
    # kemikleri ata önce gelecek biçimde sırala
    sira = []
    def gez(b):
        sira.append(b.name)
        for c in b.children:
            gez(c)
    for b in arm.data.bones:
        if b.parent is None:
            gez(b)
    return sira


def yerel(M, ata_M):
    # oyun uzayında dünya matrislerinden ataya göre konum + dönme
    L = (ata_M.inverted() @ M) if ata_M is not None else M
    t, q, _ = L.decompose()
    return t, q


def ornekle(arm, sira, S):
    # her karede kemiklerin oyun uzayındaki dünya matrisi
    sc = bpy.context.scene
    act = arm.animation_data.action if arm.animation_data else None
    if act is None:
        return None
    f0, f1 = int(math.floor(act.frame_range[0])), int(math.ceil(act.frame_range[1]))
    kareler = []
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        D = {}
        for ad in sira:
            pb = arm.pose.bones[ad]
            D[ad] = S @ (arm.matrix_world @ pb.matrix) @ S.inverted()
        kareler.append(D)
    return kareler


def isle(ad):
    # --- mesh, iskelet ve dinlenme duruşu: yürüme dosyasından
    arm, ms = yukle(os.path.join(GIRDI, ad + '_yuru.glb'))
    sira = sirala(arm)
    ix = {n: i for i, n in enumerate(sira)}
    ATA = {b.name: (b.parent.name if b.parent else None) for b in arm.data.bones}
    # dinlenme duruşunda boy ve taban
    vs_w = []
    for o in ms:
        for v in o.data.vertices:
            vs_w.append(o.matrix_world @ v.co)
    zmin = min(v.z for v in vs_w)
    zmax = max(v.z for v in vs_w)
    s = BOY / (zmax - zmin)
    # oyun uzayı: tabanı 0'a, gövdenin ortasını eksene indir, ölçekle, eksen çevir
    cx = sum(v.x for v in vs_w) / len(vs_w)
    cy = sum(v.y for v in vs_w) / len(vs_w)
    S = C @ Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -zmin))
    R = {}
    for n in sira:
        b = arm.data.bones[n]
        R[n] = S @ (arm.matrix_world @ b.matrix_local) @ S.inverted()
    kemik = []
    for n in sira:
        b = arm.data.bones[n]
        ata = b.parent.name if b.parent else None
        t, q = yerel(R[n], R[ata] if ata else None)
        kemik.append({'ad': n, 'ata': ix[ata] if ata else -1,
                      'p': [round(t.x, 4), round(t.y, 4), round(t.z, 4)], 'q': [round(q.x, 5), round(q.y, 5), round(q.z, 5), round(q.w, 5)]})
    # köşeler: (köşe, uv) çiftleri tekil
    P, N, UV, I, SI, SW = [], [], [], [], [], []
    for o in ms:
        me = o.data
        me.calc_loop_triangles()
        uvl = me.uv_layers.active.data if me.uv_layers.active else None
        gruplar = {g.index: g.name for g in o.vertex_groups}
        Mw = S @ o.matrix_world
        Mn = Mw.to_3x3().inverted().transposed()
        tekil = {}
        for tri in me.loop_triangles:
            for li in tri.loops:
                vi = me.loops[li].vertex_index
                u = uvl[li].uv if uvl else (0, 0)
                k = (vi, round(u[0], 5), round(u[1], 5))
                j = tekil.get(k)
                if j is None:
                    j = tekil[k] = len(P) // 3
                    v = me.vertices[vi]
                    w = Mw @ v.co
                    nn = (Mn @ v.normal).normalized()
                    P += [round(w.x * 1000), round(w.y * 1000), round(w.z * 1000)]
                    N += [max(-127, min(127, round(c * 127))) for c in nn]
                    UV += [round(max(0, min(1, u[0])) * 32767), round(max(0, min(1, u[1])) * 32767)]
                    ag = sorted(((g.weight, ix[gruplar[g.group]]) for g in v.groups
                                 if g.group in gruplar and gruplar[g.group] in ix and g.weight > 0), reverse=True)[:4]
                    top = sum(a for a, _ in ag) or 1
                    ag += [(0, 0)] * (4 - len(ag))
                    wq = [round(a / top * 255) for a, _ in ag]
                    wq[0] += 255 - sum(wq)
                    SI += [k_ for _, k_ in ag]
                    SW += wq
                I.append(j)
    if len(P) // 3 > 65535:
        raise SystemExit(ad + ': köşe sayısı Uint16 sınırını aşıyor')
    img = doku_bul(ms)
    if img:
        img.scale(TEX, TEX)
        sc = bpy.context.scene
        sc.view_settings.view_transform = 'Standard'
        sc.render.image_settings.file_format = 'JPEG'
        sc.render.image_settings.quality = 86
        img.save_render(os.path.join(CIKTI, ad + '.jpg'), scene=sc)
    kalca = sira[0]
    out = {'boy': BOY, 'p': b64('h', P), 'n': b64('b', N), 'uv': b64('h', UV), 'i': b64('H', I),
           'si': b64('B', SI), 'sw': b64('B', SW), 'kemik': kemik, 'klip': {}}
    # --- klipler
    for kl in KLIPLER:
        yol = os.path.join(GIRDI, ad + '_' + kl + '.glb')
        if not os.path.exists(yol):
            print('KLIP YOK', ad, kl)
            continue
        arm2, _ = yukle(yol)
        sira2 = sirala(arm2)
        if sira2 != sira:
            print('UYARI iskelet farklı', ad, kl, len(sira2), len(sira))
        kareler = ornekle(arm2, sira, S)
        if not kareler:
            print('ANIMASYON YOK', ad, kl)
            continue
        n = len(kareler)
        # döngünün son karesi ilkinin tekrarıysa at
        if n > 2:
            fark = sum((kareler[-1][b].to_translation() - kareler[0][b].to_translation()).length for b in sira[1:])
            if fark < 0.002 * len(sira):
                kareler = kareler[:-1]
                n -= 1
        Q, HY = [], []
        kok0 = kareler[0][kalca].to_translation()
        kok1 = kareler[-1][kalca].to_translation()
        yol_kok = math.hypot(kok1.x - kok0.x, kok1.z - kok0.z)
        onq = None
        for D in kareler:
            for bi, b in enumerate(sira):
                t, q = yerel(D[b], D[ATA[b]] if ATA[b] else None)
                Q += [max(-32767, min(32767, round(c * 32767))) for c in (q.x, q.y, q.z, q.w)]
                if bi == 0:
                    HY.append(round(t.y * 1000))
        # adım: yerinde oynayan klipte basan ayağın geriye kayma hızından
        ayak = [b for b in sira if 'Foot' in b or 'foot' in b]
        adim = 0
        if yol_kok > 0.3:
            adim = yol_kok
        elif ayak:
            hizlar = []
            for a in ayak[:2]:
                ys = [D[a].to_translation() for D in kareler]
                taban = min(p.y for p in ys)
                for i in range(n):
                    p0, p1 = ys[i], ys[(i + 1) % n]
                    if p0.y < taban + 0.03:
                        hizlar.append(math.hypot(p1.x - p0.x, p1.z - p0.z))
            hizlar.sort()
            if hizlar:
                adim = hizlar[len(hizlar) // 2] * n
        out['klip'][kl] = {'fps': FPS, 'n': n, 'q': b64('h', Q), 'hy': b64('h', HY), 'adim': round(adim, 3)}
        print('KLIP', ad, kl, 'kare', n, 'kok yolu %.2f' % yol_kok, 'adim %.2f' % adim)
    with open(os.path.join(CIKTI, ad + '.json'), 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    print('KARAKTER', ad, 'ucgen', len(I) // 3, 'kose', len(P) // 3, 'kemik', len(sira), 'olcek %.3f' % s, 'doku', bool(img))


adlar = SECIM or sorted({f.rsplit('_', 1)[0] for f in os.listdir(GIRDI) if f.endswith('_yuru.glb')})
for a in adlar:
    isle(a)
