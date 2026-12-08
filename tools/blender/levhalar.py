"""Trafik levhası ve yönlendirme tabelası modelleri.

Blender'ı arayüzsüz çalıştırır, levha gövdelerini (sekizgen, daire, üçgen,
kare, dikdörtgen, pano), direk ve kafes kirişi bmesh ile kurar, sonra oyunun
okuyabildiği küçük bir JSON'a yazar (three.js r149 global derlemesinde
GLTFLoader yok; bu yüzden glTF yerine düz köşe dizileri).

Çalıştırma:
  "C:\\Program Files\\Blender Foundation\\Blender 3.3\\blender.exe" -b -P tools/blender/levhalar.py -- assets/levhalar.json

Eksenler: Blender Z yukarı, ön yüz -Y'ye bakar. Dışa aktarırken three.js'e
(Y yukarı, ön yüz +Z) çevrilir: (x, y, z) -> (x, z, -y).
Her model iki gruptan oluşur:
  yuz   : levhanın ön yüzü; uv 0..1 (sol alt 0,0) — oyunda doku atlasına eşlenir
  metal : arka yüz, kenar pahı, direk; uv yok, renk oyunda verilir
"""
import bpy, bmesh, json, math, sys
from mathutils import Vector

KAL = 0.022   # levha kalınlığı (m)
PAH = 0.008   # ön kenar pahı


def temizle():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)


def levha(kose, ad):
    """kose: XZ düzleminde dış hat noktaları (saat yönünün tersine, önden bakınca)."""
    bm = bmesh.new()
    on = [bm.verts.new((x, 0.0, z)) for x, z in kose]
    yuz = bm.faces.new(on)
    # kalınlık: ön yüzü -Y'de bırak, arkaya (+Y) doğru çıkar
    ext = bmesh.ops.extrude_face_region(bm, geom=[yuz], use_keep_orig=True)
    arka = [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=arka, vec=(0, KAL, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])   # hepsi dışa baksın
    bm.normal_update()
    # ön yüzün dış kenarlarına küçük pah: ışıkta parlayan kenar bandı
    on_yuz = [f for f in bm.faces if f.normal.y < -0.99]
    kenarlar = list({e for f in on_yuz for e in f.edges})
    bmesh.ops.bevel(bm, geom=kenarlar, offset=PAH, segments=1, affect='EDGES', profile=0.5)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.normal_update()
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    return me


def silindir(r, h, seg, z0=0.0, ad='silindir'):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, z0 + h / 2))
    bm.normal_update()
    for f in bm.faces:
        f.smooth = abs(f.normal.z) < 0.5   # yan yüzey yumuşak, kapaklar düz
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    return me


def kutu(sx, sy, sz, merkez, ad='kutu'):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts[:])
    bmesh.ops.translate(bm, vec=merkez, verts=bm.verts[:])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    return me


def cokgen(n, r, aci0=0.0):
    return [(r * math.cos(aci0 + 2 * math.pi * i / n), r * math.sin(aci0 + 2 * math.pi * i / n)) for i in range(n)]


def yuvarlak_dikdortgen(w, h, r, seg=5):
    """Köşeleri yuvarlatılmış dikdörtgen (sokak tabelası, pano)."""
    pts = []
    for cx, cz, a0 in ((w / 2 - r, -h / 2 + r, -math.pi / 2), (w / 2 - r, h / 2 - r, 0),
                       (-w / 2 + r, h / 2 - r, math.pi / 2), (-w / 2 + r, -h / 2 + r, math.pi)):
        for k in range(seg + 1):
            a = a0 + (math.pi / 2) * k / seg
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def disari(me, uv_kutu=None):
    """Mesh'i yuz/metal gruplarına ayırıp three.js eksenine çevirir."""
    me.calc_normals_split()
    gr = {'yuz': {'p': [], 'n': [], 'uv': []}, 'metal': {'p': [], 'n': []}}
    if uv_kutu is None:
        xs = [v.co.x for v in me.vertices]
        zs = [v.co.z for v in me.vertices]
        uv_kutu = (min(xs), min(zs), max(xs), max(zs))
    x0, z0, x1, z1 = uv_kutu if uv_kutu else (0, 0, 1, 1)
    for poly in me.polygons:
        on = poly.normal.y < -0.99 and all(abs(me.vertices[i].co.y) < 1e-5 for i in poly.vertices)
        g = gr['yuz'] if (on and uv_kutu is not False) else gr['metal']
        for li in poly.loop_indices:
            lp = me.loops[li]
            v = me.vertices[lp.vertex_index].co
            n = lp.normal if poly.use_smooth else poly.normal
            g['p'] += [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
            g['n'] += [round(n.x, 3), round(n.z, 3), round(-n.y, 3)]
            if g is gr['yuz']:
                g['uv'] += [round((v.x - x0) / (x1 - x0), 4), round((v.z - z0) / (z1 - z0), 4)]
    return {k: v for k, v in gr.items() if v['p']}


def birlestir(*parcalar):
    out = {}
    for p in parcalar:
        for k, v in p.items():
            o = out.setdefault(k, {kk: [] for kk in v})
            for kk in v:
                o[kk] += v[kk]
    return out


def main():
    hedef = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'levhalar.json'
    temizle()
    M = {}
    # --- düzenleyici levhalar (TS EN 12899 ölçülerine yakın, şehir içi küçük boy)
    M['sekizgen'] = disari(levha(cokgen(8, 0.40, math.pi / 8), 'sekizgen'))                # DUR
    M['daire'] = disari(levha(cokgen(40, 0.34), 'daire'))                                   # yasak / hız
    M['ucgen'] = disari(levha([(-0.45, -0.26), (0.45, -0.26), (0.0, 0.52)], 'ucgen'))       # tehlike uyarısı
    M['kare'] = disari(levha(yuvarlak_dikdortgen(0.6, 0.6, 0.04), 'kare'))                  # bilgi (P, yaya geçidi)
    M['dikdortgen'] = disari(levha(yuvarlak_dikdortgen(0.84, 0.36, 0.04), 'dikdortgen'))   # tek yön oku
    M['sokak'] = disari(levha(yuvarlak_dikdortgen(0.78, 0.24, 0.03), 'sokak'))             # mavi sokak tabelası
    # yönlendirme panosu: 1 m x 1 m birim; oyunda metne göre ölçeklenir
    M['pano'] = disari(levha(yuvarlak_dikdortgen(1.0, 1.0, 0.035), 'pano'))
    # --- direkler (galvaniz boru, taban flanşı, plastik kapak)
    M['direk'] = disari(silindir(0.038, 2.9, 10, ad='boru'), False)
    M['direk']['metal'] = birlestir(M['direk'], disari(silindir(0.085, 0.03, 10, ad='flans'), False),
                                    disari(silindir(0.045, 0.04, 10, 2.9, ad='kapak'), False))['metal']
    M['direk_uzun'] = birlestir(disari(silindir(0.06, 4.4, 12, ad='boru'), False),
                                disari(silindir(0.13, 0.04, 12, ad='flans'), False),
                                disari(silindir(0.068, 0.05, 12, 4.4, ad='kapak'), False))
    # pano arkasındaki yatay kiriş (birim genişlik, oyunda x'te ölçeklenir)
    M['kiris'] = disari(kutu(1.0, 0.05, 0.05, (0, 0.04, 0)), False)
    veri = {'surum': 1, 'birim': 'm', 'eksen': 'three: +Y yukari, on yuz +Z', 'modeller': M}
    with open(hedef, 'w', encoding='utf-8') as f:
        json.dump(veri, f, separators=(',', ':'))
    tri = sum(len(g['p']) // 9 for m in M.values() for g in m.values())
    print('LEVHALAR', hedef, len(M), 'model', tri, 'ucgen')


main()
