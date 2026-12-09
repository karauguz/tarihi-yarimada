# Tek bir iskeletten alınan tek seferlik klipleri (düşme, ölüm, bayılma) bütün karakter tiplerinin paylaştığı klipler.json'a çevirir.
#   blender -b -P tools/blender/ortak_klip.py -- <klasör> assets/karakterler/klipler.json [ad=dosya ...]
# Kaynak: Mixamo FBX (Without Skin, 30 fps, varsayılan mixamorig iskeleti) ya da Meshy animate_model GLB'si. Hepsi aynı iskeletten olmalı.
# Varsayılan eşleme (oyundaki klip adı = dosya):
#   olum        Dying Backwards.fbx               göğsünden vurulup geriye düşme
#   olumOn      Standing React Death Forward.fbx  arkadan vurulup öne yığılma
#   dusme       Flying Back Death.fbx             hızlı araç çarpması, geriye savrulma
#   dusmeYavas  Falling Down.fbx                  yavaş araç çarpması, devrilme
#   bayilma     Knocked Out.fbx                   yumrukla sırtüstü bayılma
#   durT        Rifle Idle.fbx                    oyuncu uzun silahla beklerken (döngü, In Place)
#   yuruT       Rifle Walk.fbx                    oyuncu uzun silahla yürürken
#   kosT        Rifle Run.fbx                     oyuncu uzun silahla koşarken
# Çıktı JSON:
#   kemik  [{ad, ata, p, w}]  kaynak iskeletin dinlenme duruşu; w: kemiğin MODEL uzayındaki dönmesi (y yukarı, model +z'ye bakar)
#   klip   {ad: {fps, n, q, hy, hx, hz[, adim, dongu]}}  adim: döngüde alınan yol (m)  q: kare×kemik×4 model uzayı dördeyleri (Int16 ×32767); hy kalça yüksekliği,
#          hx/hz kalçanın ilk kareye göre yatay kayması (mm)
# karakterler.js aktar(): her kemiğin model uzayındaki dinlenmeye göre dönme farkını (W(t)·W0⁻¹) hedefin dinlenme duruşuna uygular;
# kemikler önekleri atılmış adla eşlenir, kemik eksenlerinin iki iskelette farklı olması sorun değil (ikisi de T duruşunda olmalı).
# Parmaklar ve uç kemikler aktarılmaz (hedefte ataları ile birlikte döner). Baştaki durgun bekleyiş ve hareketin bittiği yerden
# sonrası kırpılır (oyunda düşüş vuruş anında başlamalı).
import bpy, sys, os, json, math, base64, array
from mathutils import Matrix

arg = sys.argv[sys.argv.index('--') + 1:]
GIRDI, CIKTI = arg[0], arg[1]
ESLEME = dict(a.split('=', 1) for a in arg[2:]) or {
    'olum': 'Dying Backwards.fbx',
    'olumOn': 'Standing React Death Forward.fbx',
    'dusme': 'Flying Back Death.fbx',
    'dusmeYavas': 'Falling Down.fbx',
    'bayilma': 'Knocked Out.fbx',
    'durT': 'Rifle Idle.fbx',
    'yuruT': 'Rifle Walk.fbx',
    'kosT': 'Rifle Run.fbx',
}
FPS = 30
# döngü klipleri (Mixamo "In Place"): kırpılmaz, tekrarlanan son kare atılır, adım boyu ayakların kalçaya göre gidip gelişinden ölçülür
DONGU = ('dur', 'yuru', 'kos')   # adı bunlarla başlayan klipler döngüdür (durT, yuruT, kosT dahil)
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))   # Blender → oyun (y yukarı)
KEMIK = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
         'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
         'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']


def b64(t, a):
    return base64.b64encode(array.array(t, a).tobytes()).decode()


def kisa(n):
    return n.split(':')[-1]


def yukle(yol):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS
    if yol.lower().endswith('.fbx'):
        bpy.ops.import_scene.fbx(filepath=yol)
    else:
        bpy.ops.import_scene.gltf(filepath=yol)
    arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    return arm, ms


def olcek(arm, ms):
    # deri varsa karakterler.py gibi: boy 1,75 m, taban 0, gövde ortası eksende. Yoksa (Mixamo "Without Skin") metre ve taban z=0.
    # Yalnız oran kullanıldığı için (kalça yüksekliği) ölçeğin kendisi önemsiz.
    if not ms:
        return C
    for o in ms:
        o.data.update()
    vs = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]
    zmin, zmax = min(v.z for v in vs), max(v.z for v in vs)
    s = 1.75 / (zmax - zmin)
    cx = sum(v.x for v in vs) / len(vs)
    cy = sum(v.y for v in vs) / len(vs)
    return C @ Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -zmin))


def model(S, M):
    t, q, _ = (S @ M @ S.inverted()).decompose()
    return t, q


def fark(Q, H, f, g, B):
    # iki kare arasında hareket var mı: bir kemik > 6° ya da kalça > 4 cm
    if math.dist(H[f], H[g]) > 0.04:
        return True
    for b in range(B):
        d = abs(sum(Q[f][b][i] * Q[g][b][i] for i in range(4)))
        if 2 * math.acos(min(1.0, d)) > math.radians(6):
            return True
    return False


def kirp(Q, H, B):
    # baştaki durgun bekleyişi (hareket başlamadan 0,1 sn öncesine dek) ve sondaki yatışı (hareket bittikten 0,2 sn sonrası) at
    n = len(H)
    ilk = next((f for f in range(n) if fark(Q, H, f, 0, B)), 0)
    son = next((f for f in range(n - 1, -1, -1) if fark(Q, H, f, n - 1, B)), n - 1)
    return max(0, ilk - int(0.1 * FPS)), min(n, son + 1 + int(0.2 * FPS))


out = {'kemik': None, 'klip': {}}
for ad, dosya in ESLEME.items():
    yol = os.path.join(GIRDI, dosya)
    if not os.path.exists(yol):
        print('KLIP YOK', ad, dosya)
        continue
    arm, ms = yukle(yol)
    bul = {kisa(b.name): b.name for b in arm.data.bones}
    sira = [k for k in KEMIK if k in bul]
    eksik = [k for k in KEMIK if k not in bul]
    if eksik:
        print('UYARI eksik kemik', ad, eksik)
    act = arm.animation_data.action if arm.animation_data else None
    if arm.animation_data:
        arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    S = olcek(arm, ms)
    if out['kemik'] is None:
        kemik = []
        for k in sira:
            b = arm.data.bones[bul[k]]
            t, q = model(S, arm.matrix_world @ b.matrix_local)
            ata = None
            p = b.parent
            while p is not None and ata is None:
                ata = kisa(p.name) if kisa(p.name) in sira else None
                p = p.parent
            kemik.append({'ad': k, 'ata': sira.index(ata) if ata else -1,
                          'p': [round(t.x, 4), round(t.y, 4), round(t.z, 4)],
                          'w': [round(q.x, 5), round(q.y, 5), round(q.z, 5), round(q.w, 5)]})
        out['kemik'] = kemik
        sira0 = sira
    elif sira != sira0:
        print('UYARI iskelet farklı', ad)
        continue
    if act is None:
        print('ANIMASYON YOK', ad)
        continue
    arm.animation_data.action = act
    sc = bpy.context.scene
    f0, f1 = int(math.floor(act.frame_range[0])), int(math.ceil(act.frame_range[1]))
    Q, H, AY = [], [], []
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        kare, ay = [], {}
        for k in sira0:
            t, q = model(S, arm.matrix_world @ arm.pose.bones[bul[k]].matrix)
            if k == 'Hips':
                H.append((t.x, t.y, t.z))
            if k in ('LeftToeBase', 'RightToeBase'):
                ay[k] = (t.y, t.z)
            kare.append((q.x, q.y, q.z, q.w))
        Q.append(kare)
        AY.append(ay)
    dongu = ad.startswith(DONGU)
    if dongu:
        a, b = 0, len(H) - (1 if not fark(Q, H, 0, len(H) - 1, len(sira0)) else 0)
    else:
        a, b = kirp(Q, H, len(sira0))
    n = b - a
    Q, H = Q[a:b], H[a:b]
    q16 = [max(-32767, min(32767, round(c * 32767))) for kare in Q for qq in kare for c in qq]
    hx = [round((h[0] - H[0][0]) * 1000) for h in H]
    hy = [round(h[1] * 1000) for h in H]
    hz = [round((h[2] - H[0][2]) * 1000) for h in H]
    out['klip'][ad] = {'fps': FPS, 'n': n, 'q': b64('h', q16), 'hy': b64('h', hy), 'hx': b64('h', hx), 'hz': b64('h', hz)}
    if dongu:
        # yere basan ayak (parmak kökü en alçak yüksekliğinin 3 cm yakınında) kalçaya göre geriye kayar: o hız yürüme hızıdır.
        # adım = hız × döngü süresi (bir döngüde iki adım)
        hizlar = []
        for k in ('LeftToeBase', 'RightToeBase'):
            dip = min(A[k][0] for A in AY[a:b])
            for f in range(a, b - 1):
                if AY[f][k][0] < dip + 0.03 and AY[f + 1][k][0] < dip + 0.03:
                    hizlar.append(-((AY[f + 1][k][1] - H[f + 1][2]) - (AY[f][k][1] - H[f][2])) * FPS)
        hizlar.sort()
        v = hizlar[len(hizlar) // 2] if hizlar else 0
        adim = max(0.0, v) * n / FPS
        out['klip'][ad]['adim'] = round(adim, 3)
        out['klip'][ad]['dongu'] = 1
        print('   DONGU', ad, 'adim %.2f m' % adim, 'hiz %.2f m/sn' % (adim / (n / FPS)))
    print('KLIP', ad, 'kare %d-%d' % (a, b), 'sure %.2f sn' % (n / FPS),
          'kalca %.2f → %.2f m' % (hy[0] / 1000, hy[-1] / 1000), 'kayma x %.2f z %.2f m' % (hx[-1] / 1000, hz[-1] / 1000))

os.makedirs(os.path.dirname(os.path.abspath(CIKTI)), exist_ok=True)
with open(CIKTI, 'w') as f:
    json.dump(out, f, separators=(',', ':'))
print('ORTAK KLIP', CIKTI, list(out['klip']), '%d bayt' % os.path.getsize(CIKTI))
