"""İstanbul proplarının önizlemesi: assets/istanbul.json'daki modelleri ızgaraya dizip PNG sayfaları çizer.

Oyunu açmadan modele bakmak için. Her model en büyük kenarı aynı boya gelecek biçimde ölçeklenir, altına adı ve
gerçek yüksekliği yazılır. Tabela yüzleri (dokusu oyunda tuvale çizilir) burada düz sarı görünür.

  blender -b -P tools/blender/ist_onizle.py -- assets/istanbul.json <çıktı klasörü> [ad1,ad2,...] [sütun=5] [satır=3]
"""
import bpy, json, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
kaynak = argv[0] if argv else 'assets/istanbul.json'
klasor = argv[1] if len(argv) > 1 else 'onizleme'
secim = [a for a in argv[2].split(',') if a] if len(argv) > 2 and argv[2] not in ('', '-') else None
SUT = int(argv[3]) if len(argv) > 3 else 5
SAT = int(argv[4]) if len(argv) > 4 else 3
os.makedirs(klasor, exist_ok=True)
J = json.load(open(kaynak, encoding='utf-8'))
QQ = J.get('q') or {'p': 1, 'n': 1, 'uv': 1, 'c': 1}
atlas = os.path.join(os.path.dirname(os.path.abspath(kaynak)), J.get('atlas', 'istanbul.jpg'))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.eevee.taa_render_samples = 16
sc.eevee.use_gtao = True
sc.render.resolution_x, sc.render.resolution_y = 1800, 1200
sc.render.film_transparent = False
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.72, 0.82, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0.9

img = bpy.data.images.load(atlas)


def malzeme(ad, tur):
    m = bpy.data.materials.new(ad); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if tur == 'tab':
        e = nt.nodes.new('ShaderNodeBsdfDiffuse'); e.inputs[0].default_value = (1, 0.8, 0.1, 1)
        nt.links.new(e.outputs[0], out.inputs[0]); return m
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'c'
    mx = nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
    nt.links.new(tx.outputs[0], mx.inputs[1]); nt.links.new(vc.outputs[0], mx.inputs[2])
    if tur == 'isik':
        e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.6
        nt.links.new(mx.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], out.inputs[0])
    else:
        e = nt.nodes.new('ShaderNodeBsdfDiffuse')
        nt.links.new(mx.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], out.inputs[0])
    return m


MAT = {k: malzeme(k, k) for k in ('g', 'isik', 'tab')}


def coz(g, pq):
    """base64 ikili, indisli diziyi (ist_ortak.Model.json) düz köşe listesine açar."""
    import base64, struct
    ac = lambda t, f: struct.unpack('<%d%s' % (len(base64.b64decode(t)) // struct.calcsize(f), f), base64.b64decode(t))
    p, uv, ix = ac(g['p'], 'h'), ac(g['uv'], 'H'), ac(g['i'], 'H' if g['nv'] < 65536 else 'I')
    c = ac(g['c'], 'B') if 'c' in g else None
    o = {'p': [], 'uv': [], 'c': [] if c else None}
    for k in ix:
        o['p'] += [p[k * 3] / pq, p[k * 3 + 1] / pq, p[k * 3 + 2] / pq]
        o['uv'] += [uv[k * 2] / QQ['uv'], uv[k * 2 + 1] / QQ['uv']]
        if c:
            o['c'] += [c[k * 3] / QQ['c'], c[k * 3 + 1] / QQ['c'], c[k * 3 + 2] / QQ['c']]
    return o


def nesne(ad, g, tur, pq):
    g = coz(g, pq)
    n = len(g['p']) // 3
    me = bpy.data.meshes.new(ad)
    P = [(g['p'][i * 3], -g['p'][i * 3 + 2], g['p'][i * 3 + 1]) for i in range(n)]
    me.from_pydata(P, [], [(i, i + 1, i + 2) for i in range(0, n, 3)])
    uv = me.uv_layers.new(name='uv')
    col = me.vertex_colors.new(name='c')
    for li in range(n):
        uv.data[li].uv = (g['uv'][li * 2], g['uv'][li * 2 + 1])
        c = g['c']
        col.data[li].color = (min(1, c[li * 3]) ** 2.2, min(1, c[li * 3 + 1]) ** 2.2, min(1, c[li * 3 + 2]) ** 2.2, 1) if c else (1, 1, 1, 1)
    me.materials.append(MAT[tur])
    o = bpy.data.objects.new(ad, me); sc.collection.objects.link(o)
    return o


adlar = [a for a in J['modeller'] if (not secim or a in secim)]
H = 3.0   # her modelin sığdırıldığı kutu
sayfa = 0
for s0 in range(0, len(adlar), SUT * SAT):
    for o in list(sc.collection.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    grup = adlar[s0:s0 + SUT * SAT]
    for k, ad in enumerate(grup):
        m = J['modeller'][ad]
        b = m['kutu3']
        ol = max(b[3] - b[0], b[4] - b[1], b[5] - b[2], 0.01)
        s = H / ol
        gx, gy = (k % SUT) * (H * 1.45), -(k // SUT) * (H * 1.9)
        for tur in ('g', 'isik', 'tab'):
            if tur in m:
                o = nesne(ad + '_' + tur, m[tur], tur, m.get('pq', 1000))
                o.scale = (s, s, s)
                o.location = (gx - (b[0] + b[3]) / 2 * s, gy + (b[2] + b[5]) / 2 * s, -b[1] * s)
        cu = bpy.data.curves.new(ad + '_t', 'FONT'); cu.body = '%s  %.1fm  %d' % (ad, b[4] - b[1], sum(m[t]['nv'] for t in ('g', 'isik', 'tab') if t in m))
        cu.size = 0.36; cu.align_x = 'CENTER'
        t = bpy.data.objects.new(ad + '_t', cu); sc.collection.objects.link(t)
        t.location = (gx, gy - H * 0.85, 0.02)
        tm = bpy.data.materials.new('yazi'); tm.use_nodes = True
        tm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (0.05, 0.05, 0.05, 1)
        cu.materials.append(tm)
    # zemin
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
    z = bpy.context.active_object; zm = bpy.data.materials.new('zemin'); zm.use_nodes = True
    zm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (0.55, 0.53, 0.5, 1)
    zm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
    z.data.materials.append(zm)
    # güneş ve kamera
    sd = bpy.data.lights.new('s', 'SUN'); sd.energy = 3.2; sd.angle = 0.05
    so = bpy.data.objects.new('s', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    cam = bpy.data.cameras.new('k'); cam.type = 'ORTHO'
    W = SUT * H * 1.45; Hh = SAT * H * 1.9
    cam.ortho_scale = max(W * 1.04, Hh * 1.5 * 1.04)
    co = bpy.data.objects.new('k', cam); sc.collection.objects.link(co); sc.camera = co
    mer = Vector(((SUT - 1) * H * 1.45 / 2, -(SAT - 1) * H * 1.9 / 2 - H * 0.2, H * 0.4))
    yon = Vector((0.55, -1.0, 0.62)).normalized()
    co.location = mer + yon * 60
    co.rotation_euler = (mer - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(klasor, 'sayfa%02d.png' % sayfa)
    bpy.ops.render.render(write_still=True)
    print('ONIZLEME', sc.render.filepath, ', '.join(grup))
    sayfa += 1
