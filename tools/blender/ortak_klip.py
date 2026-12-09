# Tek bir rig'e uygulanmış Meshy animasyonlarını bütün karakter tiplerinin paylaştığı tek seferlik kliplere çevirir.
#   blender -b -P tools/blender/ortak_klip.py -- <glb klasörü> assets/karakterler/klipler.json [ad ...]
# Klasörde klip başına bir GLB beklenir: <ad>.glb (animate_model çıktısı, "withSkin"; hepsi aynı rig görevinden).
#   olum.glb   vurulup ölme (ör. action 183 "Shot and Fall Backward")
#   dusme.glb  araç çarpıp yere düşme (ör. action 366 "Falling Down")
# Çıktı JSON:
#   kemik  [{ad, ata, p, q}]  kaynak iskeletin dinlenme duruşu (karakterler.py ile aynı eksen ve ölçek)
#   klip   {ad: {fps, n, q (Int16 ×32767, kare×kemik×4), hy (kalça yüksekliği, mm)}}
# karakterler.js her tipe kemik adıyla aktarır: yerel = dinlenme_hedef · dinlenme_kaynak⁻¹ · yerel_kaynak; kalça yüksekliği boy oranıyla.
# Klipler tek seferliktir: son kare atılmaz, kök yer değiştirmesi silinir (kalça yalnız yüksekliğini taşır).
# Dosyayı yazdıktan sonra karakterler.js'te ORTAK_VAR = true yapılır.
import bpy, sys, os, json, math, base64, array
from mathutils import Matrix

arg = sys.argv[sys.argv.index('--') + 1:]
GIRDI, CIKTI = arg[0], arg[1]
SECIM = arg[2:] or ['olum', 'dusme']
BOY = 1.75
FPS = 30
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))   # Blender → oyun (y yukarı)


def b64(t, a):
    return base64.b64encode(array.array(t, a).tobytes()).decode()


def yukle(yol):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS
    bpy.ops.import_scene.gltf(filepath=yol)
    arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    return arm, ms


def sirala(arm):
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
    L = (ata_M.inverted() @ M) if ata_M is not None else M
    t, q, _ = L.decompose()
    return t, q


def olcek(arm, ms):
    # karakterler.py ile aynı: dinlenme duruşunda boy 1,75 m, taban 0, gövde ortası eksende
    for o in ms:
        o.data.update()
    vs = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]
    zmin, zmax = min(v.z for v in vs), max(v.z for v in vs)
    s = BOY / (zmax - zmin)
    cx = sum(v.x for v in vs) / len(vs)
    cy = sum(v.y for v in vs) / len(vs)
    return C @ Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -zmin))


out = {'kemik': None, 'klip': {}}
sira0 = None
for ad in SECIM:
    yol = os.path.join(GIRDI, ad + '.glb')
    if not os.path.exists(yol):
        print('KLIP YOK', ad)
        continue
    arm, ms = yukle(yol)
    sira = sirala(arm)
    ATA = {b.name: (b.parent.name if b.parent else None) for b in arm.data.bones}
    # ölçek ve dinlenme duruşu: animasyon çalışmadan (dinlenme konumunda) ölçülür
    act = arm.animation_data.action if arm.animation_data else None
    if arm.animation_data:
        arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    S = olcek(arm, ms)
    if out['kemik'] is None:
        R = {n: S @ (arm.matrix_world @ arm.data.bones[n].matrix_local) @ S.inverted() for n in sira}
        kemik = []
        for n in sira:
            a = ATA[n]
            t, q = yerel(R[n], R[a] if a else None)
            kemik.append({'ad': n, 'ata': sira.index(a) if a else -1,
                          'p': [round(t.x, 4), round(t.y, 4), round(t.z, 4)], 'q': [round(q.x, 5), round(q.y, 5), round(q.z, 5), round(q.w, 5)]})
        out['kemik'] = kemik
        sira0 = sira
    elif sira != sira0:
        print('UYARI iskelet farklı', ad)
    if act is None:
        print('ANIMASYON YOK', ad)
        continue
    arm.animation_data.action = act
    sc = bpy.context.scene
    f0, f1 = int(math.floor(act.frame_range[0])), int(math.ceil(act.frame_range[1]))
    Q, HY = [], []
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        D = {n: S @ (arm.matrix_world @ arm.pose.bones[n].matrix) @ S.inverted() for n in sira}
        for bi, n in enumerate(sira0):
            t, q = yerel(D[n], D[ATA[n]] if ATA[n] else None)
            Q += [max(-32767, min(32767, round(c * 32767))) for c in (q.x, q.y, q.z, q.w)]
            if bi == 0:
                HY.append(round(t.y * 1000))
    n = f1 - f0 + 1
    out['klip'][ad] = {'fps': FPS, 'n': n, 'q': b64('h', Q), 'hy': b64('h', HY)}
    print('KLIP', ad, 'kare', n, 'sure %.2f sn' % (n / FPS), 'kalca %.2f → %.2f m' % (HY[0] / 1000, HY[-1] / 1000))

os.makedirs(os.path.dirname(os.path.abspath(CIKTI)), exist_ok=True)
with open(CIKTI, 'w') as f:
    json.dump(out, f, separators=(',', ':'))
print('ORTAK KLIP', CIKTI, list(out['klip']))
