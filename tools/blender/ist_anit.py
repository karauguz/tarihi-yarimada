"""İstanbul propları 3: eşsiz anıtlar (meydanların ortasındaki dikilitaş, sütun, çeşme, kule, heykel).

Ölçüler ve yerler araştırmadan (OSM taban ölçüleri, Vikipedi yükseklikleri): docs/istanbul-proplari.md.
Her anıt haritada tek bir yere (ya da birkaç benzerine) semtler.js ANIT tablosuyla konur; uzaktan görünür (uzak).
Çarpışma: m.kol = [[x, y, r]] çember ya da [[x, y, yarı_boy, yarı_en]] kutu (Blender ekseninde, model yerelinde).
"""
import bmesh, math
from mathutils import Vector
from ist_ortak import *  # noqa: F401,F403

MERMER = (0.95, 0.94, 0.9)
TUNC = (0.62, 0.66, 0.6)          # yeşile dönmüş tunç
KOYUTUNC = (0.4, 0.38, 0.34)
PEMBE_GRANIT = (1.0, 0.86, 0.8)
PORFIR = (0.66, 0.36, 0.42)
KIRECTASI = (0.86, 0.8, 0.7)


def figur(m, h=3.0, x=0, y=0, z=0, yon=0.0, renk=TUNC, kol='yan', pelerin=False, baslik=None):
    """Tunç heykel: ayakta insan (h metre). kol: 'yan' | 'ileri' (sağ kol ileriyi gösterir) | 'bel'. Önü -Y."""
    P = []
    for s in (-1, 1):
        P.append(cubuk((s * 0.075 * h, 0.01 * h * s, 0), (s * 0.06 * h, 0, 0.5 * h), 0.05 * h, 5, r2=0.06 * h))
    g = torna([(0.12 * h, 0.44 * h), (0.1 * h, 0.6 * h), (0.145 * h, 0.78 * h), (0.05 * h, 0.835 * h)], 6)
    olcek(g, 1.0, 0.62, 1.0)
    P.append(g)
    if pelerin:
        c = torna([(0.17 * h, 0.12 * h), (0.15 * h, 0.5 * h), (0.15 * h, 0.8 * h)], 6, kapak=False)
        olcek(c, 1.0, 0.7, 1.0)
        for v in c.verts:
            if v.co.y < -0.02 * h:
                v.co.y = -0.02 * h
        P.append(tasi(cift_yuz(c), 0, 0.03 * h, 0))
    for s in (-1, 1):
        om = (s * 0.155 * h, 0, 0.775 * h)
        if kol == 'ileri' and s == 1:
            el = (s * 0.2 * h, -0.3 * h, 0.82 * h)
        elif kol == 'bel':
            el = (s * 0.13 * h, -0.07 * h, 0.52 * h)
        else:
            el = (s * 0.175 * h, -0.02 * h, 0.45 * h)
        P.append(cubuk(om, el, 0.038 * h, 4, r2=0.03 * h))
    P.append(kure(0.062 * h, 6, 4, 0, 0, 0.855 * h, sz=1.12))
    if baslik == 'kalpak':
        P.append(silindir(0.062 * h, 0.07 * h, 0.07 * h, 6, 0, 0, 0.95 * h))
    elif baslik == 'kavuk':
        P.append(kure(0.09 * h, 6, 4, 0, 0, 0.93 * h, sz=0.75))
    for b in P:
        if yon:
            dondur(b, yon, 'Z')
        m.ekle(tasi(b, x, y, z), BRONZ, renk)


def basamak(m, w, d, n, h=0.18, hucre=KUFEKI, renk=MERMER, z=0.0, kis=0.35):
    """Ortalanmış kare basamaklı kaide: her basamak bir öncekinden `kis` metre içeride."""
    for i in range(n):
        m.ekle(kutu(w - 2 * i * kis, d - 2 * i * kis, h, 0, 0, z + i * h), hucre, renk, uv='doseme', karo=2.0)
    return z + n * h


# ---------------------------------------------------------------- Sultanahmet Meydanı (Hipodrom)
def dikilitas():
    """Dikilitaş (Theodosius Dikilitaşı, MÖ 15. yy / MS 390): pembe Asvan graniti, 19,6 m; dört tunç ayak üstünde,
    kabartmalı mermer kaidede. Toplam 25,6 m; gövde tabanı 2,3 m."""
    m = Model('dikilitas', kap=1, uzak=900, tek=True)
    m.ekle(kutu(5.2, 5.2, 0.5, 0, 0, 0), KUFEKI, MERMER, uv='doseme', karo=2.6)
    m.ekle(kutu(3.9, 3.9, 2.6, 0, 0, 0.5), KUFEKI, MERMER, uv='doseme', karo=3.9)     # yazıtlı alt kaide
    m.ekle(kutu(4.1, 4.1, 0.25, 0, 0, 3.1), KUFEKI, MERMER)
    m.ekle(kutu(3.0, 3.0, 2.4, 0, 0, 3.35), PANO, (0.95, 0.93, 0.88))                 # kabartmalı üst kaide
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.ekle(kutu(0.5, 0.5, 0.5, sx * 0.85, sy * 0.85, 5.75), BRONZ, KOYUTUNC)
    b = piramit(2.3, 2.3, 18.2, 0, 0, 6.25, ust=0.68)
    m.ekle(b, GRANIT, PEMBE_GRANIT, uv='doseme', karo=4.6)
    m.ekle(piramit(2.3 * 0.68, 2.3 * 0.68, 1.35, 0, 0, 24.45, ust=0.0), GRANIT, PEMBE_GRANIT)
    m.kol = [[0, 0, 2.6, 2.6]]
    return m


def orme_dikilitas():
    """Örme Dikilitaş (Konstantin Dikilitaşı, 10. yy): kaba yonu taş bloklardan örülü, 32 m; tunç kaplamaları Haçlılarca sökülmüş."""
    m = Model('orme_dikilitas', kap=1, uzak=900, tek=True)
    z = basamak(m, 6.0, 6.0, 3, 0.4, KUFEKI, (0.88, 0.86, 0.8), kis=0.5)
    m.ekle(kutu(3.2, 3.2, 2.2, 0, 0, z), KUFEKI, MERMER, uv='doseme', karo=3.2)
    b = piramit(2.6, 2.6, 27.2, 0, 0, z + 2.2, ust=0.5)
    for v in b.verts:                       # yıpranmış, eğri büğrü yüzey
        v.co.x += 0.05 * math.sin(v.co.z * 1.7)
    m.ekle(b, ALMASIK, (0.86, 0.8, 0.72), uv='doseme', karo=2.6)
    m.ekle(piramit(1.3, 1.3, 1.4, 0, 0, z + 29.4, ust=0.15), KUFEKI, KIRECTASI)
    m.kol = [[0, 0, 3.0, 3.0]]
    return m


def yilanli_sutun():
    """Yılanlı Sütun (MÖ 478, Delfi'den): birbirine dolanmış üç tunç yılan, başları kopuk; 5,35 m. Çukurunun çevresi parmaklıklı."""
    m = Model('yilanli_sutun', kap=1, uzak=320, tek=True)
    m.ekle(silindir(3.2, 3.2, 0.06, 16, duz=True), KUFEKI, (0.45, 0.45, 0.45), uv='ust')
    m.ekle(silindir(0.6, 0.5, 0.35, 8, z=0.06), KUFEKI, MERMER)
    b = bmesh.new()
    nh, ns = 18, 9
    H = []
    for i in range(nh + 1):
        t = i / nh
        z = 0.4 + 4.95 * t
        ac = t * 3.2 * math.pi
        r0 = 0.3 - 0.1 * t
        H.append([b.verts.new(((r0 + 0.075 * math.cos(3 * (2 * math.pi * k / ns))) * math.cos(2 * math.pi * k / ns + ac),
                               (r0 + 0.075 * math.cos(3 * (2 * math.pi * k / ns))) * math.sin(2 * math.pi * k / ns + ac), z)) for k in range(ns)])
    for i in range(nh):
        for k in range(ns):
            f = b.faces.new((H[i][k], H[i][(k + 1) % ns], H[i + 1][(k + 1) % ns], H[i + 1][k]))
            f.smooth = True
    b.faces.new(H[-1])
    bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
    m.ekle(b, BRONZ, (0.5, 0.62, 0.55), uv='silindir')
    for k in range(12):
        a = k * math.pi / 6
        m.ekle(cubuk((3.2 * math.cos(a), 3.2 * math.sin(a), 0), (3.2 * math.cos(a), 3.2 * math.sin(a), 1.0), 0.03, 4), BOYA, DOKME)
    m.ekle(simit(3.2, 0.025, 16, 3, 0, 0, 1.0), BOYA, DOKME)
    m.ekle(simit(3.2, 0.02, 16, 3, 0, 0, 0.55), BOYA, DOKME)
    m.kol = [[0, 0, 3.25]]
    return m


def alman_cesmesi():
    """Alman Çeşmesi (1900, II. Wilhelm'in armağanı): sekizgen mermer seki, sekiz koyu yeşil sütun, yeşil bakır kubbe;
    kubbenin içi altın mozaik. Basamaklarla birlikte 9,3 m."""
    m = Model('alman_cesmesi', kap=1, uzak=600, tek=True)
    f8 = math.pi / 8
    m.ekle(prizma(cokgen(8, 5.0, f8), 0.35), KUFEKI, MERMER, uv='doseme', karo=2.5)
    m.ekle(prizma(cokgen(8, 4.5, f8), 0.35, 0.35), KUFEKI, MERMER, uv='doseme', karo=2.5)
    m.ekle(prizma(cokgen(8, 4.0, f8), 0.9, 0.7), PANO, MERMER, uv='silindir_doseme', karo=0.9, tekrar=8)
    for i in range(4):                                                                   # güneye bakan merdiven
        m.ekle(kutu(2.6, 0.34, 1.6 - (i + 1) * 0.3, 0, -3.9 - i * 0.34, 0), KUFEKI, MERMER)
    m.ekle(torna([(1.7, 1.6), (1.75, 2.5), (1.9, 2.6), (1.9, 2.75), (1.2, 2.9), (0.0, 3.0)], 8), PANO, MERMER, uv='silindir_doseme', karo=1.4, tekrar=8)   # su haznesi
    for k in range(8):
        a = k * math.pi / 4 + f8
        x, y = 3.25 * math.cos(a), 3.25 * math.sin(a)
        m.ekle(torna([(0.26, 1.6), (0.26, 1.85), (0.19, 1.95), (0.17, 4.5), (0.3, 4.75), (0.3, 4.95)], 6, x, y), BOYA, (0.14, 0.3, 0.24))
        m.ekle(torna([(0.3, 4.75), (0.3, 4.95)], 6, x, y, kapak=False), BOYA, PIRINC)                 # yaldızlı başlık
    m.ekle(torna([(3.7, 4.95), (3.75, 5.6), (3.95, 5.7), (3.95, 5.95)], 8, kapak=False), KUFEKI, MERMER, uv='silindir', tekrar=8)   # kemer kuşağı
    m.ekle(torna([(0.0, 5.3), (3.7, 4.95)], 8, kapak=False, duz=True), BOYA, PIRINC)                  # kubbe içi: altın mozaik
    b = kubbe(3.7, 2.7, 12, 4, 0, 0, 5.95, sivri=0.1)
    m.ekle(b, KURSUN, (0.45, 0.72, 0.6), uv='silindir', tekrar=2)                                     # yeşil bakır kubbe
    m.ekle(torna([(0.16, 8.9), (0.06, 9.2), (0.14, 9.35), (0.0, 9.7)], 6), BOYA, PIRINC)
    m.kol = [[0, 0.3, 4.3], [0, -4.4, 1.3, 0.8]]
    return m


def milyon_tasi():
    """Milyon Taşı: Bizans yollarının sıfır noktası olan anıttan kalan taş paye."""
    m = Model('milyon_tasi', kap=1, uzak=200, tek=True)
    b = piramit(1.0, 0.85, 3.4, 0, 0, 0, ust=0.82)
    for v in b.verts:
        v.co.x += 0.06 * math.sin(v.co.z * 3.1)
    m.ekle(b, KUFEKI, (0.8, 0.77, 0.7), uv='doseme', karo=1.7)
    m.ekle(kutu(1.5, 1.3, 0.25, 0, 0, 0), KUFEKI, (0.75, 0.73, 0.68))
    for (x, y) in ((-1.4, -1.2), (1.4, -1.2), (1.4, 1.2), (-1.4, 1.2)):
        m.ekle(cubuk((x, y, 0), (x, y, 0.9), 0.03, 4), BOYA, DOKME)
    for (a, b2) in (((-1.4, -1.2), (1.4, -1.2)), ((1.4, -1.2), (1.4, 1.2)), ((1.4, 1.2), (-1.4, 1.2)), ((-1.4, 1.2), (-1.4, -1.2))):
        m.ekle(cubuk((a[0], a[1], 0.85), (b2[0], b2[1], 0.85), 0.02, 3), BOYA, DOKME)
    m.kol = [[0, 0, 1.45, 1.25]]
    return m


def cemberlitas():
    """Çemberlitaş (Konstantin Sütunu, 330): porfir tamburlar, eklem yerlerinde demir çemberler; Osmanlı örme kaidesi. 34,8 m."""
    m = Model('cemberlitas', kap=1, uzak=900, tek=True)
    m.ekle(torna([(3.3, 0), (3.3, 0.6), (2.75, 0.8), (2.35, 9.0), (2.5, 9.2), (2.5, 9.6)], 8, duz=True), KUFEKI, KIRECTASI, uv='silindir_doseme', karo=2.4, tekrar=4)
    z = 9.6
    for i in range(6):
        r = 1.5 - i * 0.03
        m.ekle(torna([(r, z), (r - 0.03, z + 3.4)], 10, kapak=False), KUFEKI, PORFIR, uv='silindir_doseme', karo=3.4, tekrar=2)
        m.ekle(torna([(r + 0.07, z + 3.4), (r + 0.07, z + 3.75)], 10, kapak=True), BOYA, DOKME)
        z += 3.75
    m.ekle(torna([(1.42, z), (1.4, z + 2.3), (1.75, z + 2.6), (1.75, z + 2.9)], 10), KUFEKI, MERMER, uv='silindir_doseme', karo=1.45, tekrar=4)
    m.kol = [[0, 0, 3.3]]
    return m


# ---------------------------------------------------------------- meydan çeşmeleri
def meydan_cesmesi():
    """III. Ahmet Çeşmesi (1728, Bâb-ı Hümâyûn önü): kare mermer gövde, köşelerde parmaklıklı yuvarlak sebiller, çok geniş
    ahşap saçak, kurşun çatıda beş küçük kubbe. Saçaklarla 16,8 m. Aynı tipin küçükleri: Üsküdar (12,3 m) ve Tophane (13,8 m)."""
    m = Model('meydan_cesmesi', kap=3, uzak=600, tek=True)
    m.ekle(kutu(12.6, 12.6, 0.3, 0, 0, 0), KUFEKI, MERMER, uv='doseme', karo=3.15)
    m.ekle(kutu(9.4, 9.4, 6.2, 0, 0, 0.3), PANO, MERMER)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.ekle(torna([(1.55, 0.3), (1.55, 1.5), (1.45, 1.6), (1.45, 4.4), (1.6, 4.6), (1.6, 6.5)], 8, sx * 4.7, sy * 4.7, kapak=False), PANO, MERMER, uv='silindir_doseme', karo=3.1, tekrar=2)
            m.ekle(torna([(1.47, 1.7), (1.47, 4.3)], 8, sx * 4.7, sy * 4.7, kapak=False), BOYA, (0.2, 0.24, 0.22))   # tunç şebeke
    m.ekle(kutu(9.6, 9.6, 0.45, 0, 0, 5.3), BOYA, (0.25, 0.5, 0.52))                    # çini kuşağı
    m.ekle(kutu(9.7, 9.7, 0.12, 0, 0, 5.75), BOYA, PIRINC)
    b = kutu(16.6, 16.6, 0.5, 0, 0, 6.5)                                                # saçak: altı ahşap, yukarı kıvrık
    for v in b.verts:
        if v.co.z < 6.6:
            v.co.x *= 0.62
            v.co.y *= 0.62
    m.ekle(b, TAHTA, (0.62, 0.42, 0.26))
    m.ekle(piramit(16.6, 16.6, 1.5, 0, 0, 7.0, ust=0.42), KURSUN, uv='ust')
    for (x, y, r) in ((0, 0, 1.6), (-4.6, -4.6, 1.0), (4.6, -4.6, 1.0), (4.6, 4.6, 1.0), (-4.6, 4.6, 1.0)):
        z0 = 8.5 if r > 1.2 else 7.45
        m.ekle(silindir(r, r, 0.6, 8, x, y, z0 - 0.3), KURSUN, uv='silindir')
        m.ekle(kubbe(r * 1.05, r * 0.95, 8, 3, x, y, z0 + 0.3), KURSUN, uv='silindir')
        m.ekle(torna([(0.07, z0 + 0.3 + r * 0.9), (0.03, z0 + 0.7 + r * 0.9), (0.08, z0 + 0.8 + r * 0.9), (0.0, z0 + 1.1 + r * 0.9)], 5, x, y), BOYA, PIRINC)
    m.kol = [[0, 0, 5.5, 5.5]]
    return m


# ---------------------------------------------------------------- Beyazıt
def beyazit_kulesi():
    """Beyazıt Yangın Kulesi (1828, Senekerim Balyan): 85 m; taş gövde, üstte üç kat gözetleme odası, kurşun külah.
    Gece ışıkları ertesi günün havasını bildirir."""
    m = Model('beyazit_kulesi', kap=1, uzak=2500, tek=True)
    m.ekle(torna([(6.4, 0), (6.4, 3.0), (4.7, 4.6), (3.7, 48.0)], 12, kapak=False), KUFEKI, MERMER, uv='silindir_doseme', karo=4.0, tekrar=4)
    kat = [(48.0, 4.7, 3.95, 6.6), (55.6, 4.25, 3.45, 5.6), (62.2, 3.75, 2.95, 5.2)]
    for (z, rb, r, h) in kat:
        m.ekle(torna([(r - 0.3, z), (rb, z + 0.5), (rb, z + 1.0)], 12, kapak=True), KUFEKI, MERMER, uv='silindir', tekrar=6)      # balkon
        m.ekle(torna([(r, z + 1.0), (r, z + 1.0 + h)], 12, kapak=False), KUFEKI, MERMER, uv='silindir_doseme', karo=h, tekrar=4)
        for k in range(8):                                                                # yuvarlak pencereler
            a = k * math.pi / 4
            b = silindir(0.55, 0.55, 0.12, 8, 0, 0, 0, duz=True)
            dondur(b, math.pi / 2, 'Y')
            dondur(b, a, 'Z')
            m.ekle(tasi(b, (r + 0.0) * math.cos(a), (r + 0.0) * math.sin(a), z + 1.0 + h * 0.55), BOYA, ISIK, isik=True)
    m.ekle(torna([(3.4, 68.4), (3.4, 68.9), (2.2, 71.5), (0.45, 77.5), (0.14, 78.0), (0.05, 85.0)], 12, kapak=False), KURSUN, uv='silindir', tekrar=3)
    m.nokta = [(0, 0, 66.0)]
    m.kol = [[0, 0, 6.4]]
    return m


def iu_kapisi():
    """İstanbul Üniversitesi Ana Kapısı (Seraskerlik Kapısı, 1864): at nalı kemerli taç kapı, iki yanında mazgallı kuleler;
    kemerin üstünde yaldızlı yazı. 31,5 × 16,8 m, ≈20 m."""
    m = Model('iu_kapisi', kap=1, uzak=900, tek=True)
    m.ekle(kemerli(13.0, 16.5, 9.0, 6.0, 12.0, 10), KUFEKI, MERMER, uv='doseme', karo=4.5)
    m.ekle(kutu(13.6, 9.6, 0.7, 0, 0, 16.5), KUFEKI, MERMER, uv='doseme', karo=4.5)
    for i in range(9):                                                                  # mazgallar
        m.ekle(kutu(0.9, 9.6, 0.9, -6.0 + i * 1.5, 0, 17.2), KUFEKI, MERMER)
    for yy in (-4.56, 4.56):
        m.ekle(kutu(7.5, 0.12, 1.5, 0, yy, 13.4), BOYA, (0.1, 0.25, 0.2))                # yazı levhası
        m.ekle(kutu(6.6, 0.16, 0.5, 0, yy, 13.9), BOYA, PIRINC)
        m.ekle(kutu(1.3, 0.16, 1.3, 0, yy, 15.0), BOYA, PIRINC)                          # tuğra
    for s in (-1, 1):
        x = s * 11.0
        m.ekle(tasi(prizma(cokgen(8, 4.6, math.pi / 8), 19.0), x, 0, 0), KUFEKI, MERMER, uv='doseme', karo=4.75)
        b = prizma(cokgen(8, 5.0, math.pi / 8), 0.8, 19.0)
        m.ekle(tasi(b, x, 0, 0), KUFEKI, MERMER)
        for k in range(8):
            a = k * math.pi / 4
            m.ekle(kutu(1.0, 1.0, 1.0, x + 4.5 * math.cos(a), 4.5 * math.sin(a), 19.8), KUFEKI, MERMER)
        for (z, hh) in ((5.0, 3.2), (11.5, 3.2)):                                         # kule pencereleri
            for yy in (-4.3, 4.3):
                m.ekle(kutu(1.2, 0.2, hh, x, yy, z), BOYA, (0.2, 0.24, 0.3))
    m.kol = [[-11.0, 0, 4.6], [11.0, 0, 4.6], [-4.8, 0, 1.7, 4.5], [4.8, 0, 1.7, 4.5]]
    return m


# ---------------------------------------------------------------- anıt sütunlar
def _sutun(ad, toplam, govde_r, govde_renk, govde_h, hucre, kaide, baslik_blok, aciklama_uzak=700):
    m = Model(ad, kap=1, uzak=aciklama_uzak, tek=True)
    z = basamak(m, kaide + 2.4, kaide + 2.4, 3, 0.25, KUFEKI, MERMER, kis=0.4)
    ph = toplam - z - govde_h - 1.3 - baslik_blok - 0.5
    m.ekle(kutu(kaide, kaide, ph, 0, 0, z), PANO, MERMER)
    m.ekle(kutu(kaide + 0.3, kaide + 0.3, 0.25, 0, 0, z + ph), KUFEKI, MERMER)
    z += ph + 0.25
    m.ekle(torna([(govde_r * 1.25, z), (govde_r * 1.25, z + 0.25), (govde_r, z + 0.45), (govde_r * 0.88, z + govde_h)], 10, kapak=False), hucre, govde_renk, uv='silindir_doseme', karo=govde_h / 2, tekrar=2)
    z += govde_h
    m.ekle(torna([(govde_r * 0.9, z), (govde_r * 1.05, z + 0.35), (govde_r * 1.6, z + 1.05), (govde_r * 1.7, z + 1.3)], 8), KUFEKI, MERMER, uv='silindir', tekrar=8)   # Korint başlığı
    z += 1.3
    if baslik_blok:
        m.ekle(kutu(govde_r * 2.7, govde_r * 2.7, baslik_blok, 0, 0, z), PANO, MERMER)
    m.kol = [[0, 0, (kaide + 2.4) / 2, (kaide + 2.4) / 2]]
    return m


def kiztasi():
    """Kıztaşı (Markianos Sütunu, 450-452): kabartmalı mermer kaide, kızıl gri granit gövde, Korint başlığı ve üstünde lahit biçimli blok. ≈17 m."""
    return _sutun('kiztasi', 17.0, 0.75, (0.8, 0.62, 0.6), 9.6, KUFEKI, 2.4, 1.6)


def gotlar_sutunu():
    """Gotlar Sütunu (3.-4. yy, Gülhane Parkı): tek parça Prokonnesos mermeri, Korint başlığı. 18,5 m."""
    return _sutun('gotlar_sutunu', 18.5, 0.8, (0.86, 0.86, 0.84), 12.5, KUFEKI, 2.6, 0.0)


def hava_sehitleri():
    """Hava (Tayyare) Şehitleri Anıtı (1916, Fatih): kare kaide üstünde, tepesi kırık koni sütun; tunç defne çelengi. 7,5 m."""
    m = Model('hava_sehitleri', kap=1, uzak=320, tek=True)
    z = basamak(m, 5.0, 5.0, 3, 0.22, KUFEKI, MERMER, kis=0.45)
    m.ekle(kutu(2.4, 2.4, 1.5, 0, 0, z), PANO, MERMER)
    m.ekle(kutu(2.7, 2.7, 0.2, 0, 0, z + 1.5), KUFEKI, MERMER)
    b = torna([(0.85, z + 1.7), (0.55, z + 6.6)], 10)
    for v in b.verts:
        if v.co.z > z + 6:
            v.co.z += 0.5 * v.co.x + 0.2 * math.sin(v.co.y * 9)
    m.ekle(b, KUFEKI, MERMER, uv='silindir_doseme', karo=2.45, tekrar=2)
    m.ekle(simit(0.84, 0.09, 10, 4, 0, 0, z + 2.3), BRONZ, TUNC)
    for a in (0, math.pi / 2, math.pi, -math.pi / 2):
        b = silindir(0.4, 0.4, 0.05, 8, 0, 0, 0, duz=True)
        dondur(b, math.pi / 2, 'X')
        dondur(b, a, 'Z')
        m.ekle(tasi(b, 1.22 * math.sin(a), -1.22 * math.cos(a), z + 0.75), BRONZ, TUNC)
    m.kol = [[0, 0, 2.5, 2.5]]
    return m


def nisan_tasi():
    """Nişan taşı (Teşvikiye): padişahın atış menzilini gösteren yazıtlı mermer sütun; semte adını verir."""
    m = Model('nisan_tasi', kap=4, uzak=160, cap=0.6)
    m.ekle(kutu(1.1, 1.1, 0.35, 0, 0, 0), KUFEKI, MERMER)
    m.ekle(kutu(0.8, 0.8, 0.9, 0, 0, 0.35), PANO, MERMER)
    m.ekle(torna([(0.36, 1.25), (0.3, 1.4), (0.27, 3.1), (0.36, 3.25), (0.36, 3.4), (0.2, 3.55), (0.24, 3.8), (0.0, 4.1)], 8), PANO, MERMER, uv='silindir', tekrar=2)
    return m


# ---------------------------------------------------------------- saat kulesi, deniz feneri
def saat(m, r, x, y, z, yon):
    """Saat kadranı: beyaz disk, koyu çerçeve, iki ibre. yon: yüzün baktığı açı (0 = -Y)."""
    P = []
    b = silindir(r * 1.12, r * 1.12, 0.1, 12, 0, 0, 0, duz=True)
    P.append((b, DOKME, False, 0.0))
    b = silindir(r, r, 0.1, 12, 0, 0, 0, duz=True)
    P.append((b, (1.0, 0.98, 0.9), True, -0.04))
    for (bm, renk, isik, dy) in P:
        dondur(bm, math.pi / 2, 'X')
        tasi(bm, 0, dy - 0.05, 0)
        dondur(bm, yon, 'Z')
        m.ekle(tasi(bm, x, y, z), BOYA, renk, isik=isik)
    for (L, ac) in ((r * 0.55, 1.05), (r * 0.82, -0.52)):
        bm = kutu(r * 0.09, 0.03, L, 0, -0.17, 0)
        dondur(bm, ac, 'Y')
        dondur(bm, yon, 'Z')
        m.ekle(tasi(bm, x, y, z), BOYA, SIYAH)


def dolmabahce_saat_kulesi():
    """Dolmabahçe Saat Kulesi (1890-1895, Sarkis Balyan): dört kat, yukarı doğru daralan yeni barok kule; son katta dört
    yüzde saat. 27 m; kaide 8,5 × 8,5 m."""
    m = Model('dolmabahce_saat_kulesi', kap=1, uzak=1100, tek=True)
    z = basamak(m, 12.0, 12.0, 3, 0.25, KUFEKI, MERMER, kis=0.6)
    for i, (w, h) in enumerate(((8.5, 6.6), (7.4, 6.2), (6.2, 5.6), (5.2, 4.6))):
        m.ekle(kutu(w, w, h, 0, 0, z), PANO if i < 3 else KUFEKI, MERMER)
        m.ekle(kutu(w + 0.5, w + 0.5, 0.35, 0, 0, z + h), KUFEKI, MERMER)                 # kat silmesi
        for sx in (-1, 1):
            for sy in (-1, 1):
                m.ekle(torna([(0.3, z), (0.24, z + 0.3), (0.2, z + h - 0.35), (0.3, z + h)], 6, sx * (w / 2 + 0.05), sy * (w / 2 + 0.05), kapak=False), BOYA, MERMER)
        if i == 3:
            for k in range(4):
                a = k * math.pi / 2
                saat(m, 1.45, (w / 2) * math.sin(a), -(w / 2) * math.cos(a), z + h * 0.55, a)
        z += h + 0.35
    m.ekle(piramit(4.6, 4.6, 1.5, 0, 0, z, ust=0.35), KURSUN, uv='ust')
    m.ekle(torna([(0.3, z + 1.5), (0.12, z + 2.1), (0.3, z + 2.4), (0.0, z + 3.0)], 6), BOYA, PIRINC)
    m.nokta = [(0, -2.8, z - 2.6), (0, 2.8, z - 2.6)]
    m.kol = [[0, 0, 4.4, 4.4]]
    return m


def deniz_feneri():
    """Ahırkapı Feneri (1857): 26 m, beyaz gövdede siyah kuşaklar, seyir balkonu ve cam fener. Küçültülmüşü İnciburnu Feneri (11 m)."""
    m = Model('deniz_feneri', kap=2, uzak=1200, tek=True)
    m.ekle(torna([(2.6, 0), (2.6, 0.8), (2.0, 1.0)], 12), KUFEKI, MERMER)
    bant = [(1.0, 7.5, BEYAZ), (7.5, 9.5, SIYAH), (9.5, 15.5, BEYAZ), (15.5, 17.5, SIYAH), (17.5, 20.6, BEYAZ)]
    R = lambda z: 2.0 - 0.6 * (z - 1.0) / 19.6
    for (z0, z1, c) in bant:
        m.ekle(torna([(R(z0), z0), (R(z1), z1)], 12, kapak=False), BOYA, c)
    m.ekle(torna([(1.4, 20.6), (2.15, 21.1), (2.15, 21.3), (1.3, 21.3)], 12), BOYA, BEYAZ)             # seyir balkonu
    m.ekle(simit(2.1, 0.03, 12, 3, 0, 0, 22.3), BOYA, SIYAH)
    for k in range(12):
        a = k * math.pi / 6
        m.ekle(cubuk((2.1 * math.cos(a), 2.1 * math.sin(a), 21.3), (2.1 * math.cos(a), 2.1 * math.sin(a), 22.3), 0.025, 3), BOYA, SIYAH)
    m.ekle(torna([(1.2, 21.3), (1.2, 23.6)], 10, kapak=False), BOYA, ISIK, isik=True)                  # fener camı
    m.ekle(torna([(1.35, 23.6), (1.0, 24.4), (0.25, 25.2), (0.1, 26.0), (0.0, 26.0)], 10), BOYA, SIYAH)
    m.nokta = [(0, 0, 22.5)]
    m.kol = [[0, 0, 2.6]]
    return m


# ---------------------------------------------------------------- heykeller
def boga():
    """Kadıköy Boğası (1864, Altıyol): başını eğmiş, saldırmaya hazır tunç boğa; alçak taş kaidede."""
    m = Model('boga', kap=1, uzak=320, tek=True)
    m.ekle(kutu(3.4, 1.5, 0.35, 0, 0, 0), KUFEKI, (0.8, 0.8, 0.78))
    m.ekle(kutu(3.0, 1.2, 1.0, 0, 0, 0.35), KUFEKI, (0.75, 0.75, 0.75), uv='doseme', karo=1.5)
    z = 1.35
    R = KOYUTUNC
    g = kure(0.62, 8, 5, 0, 0, 0)                      # gövde (X boyunca; baş +X)
    olcek(g, 1.75, 0.72, 0.85)
    m.ekle(tasi(g, -0.1, 0, z + 0.62), BRONZ, R)
    h = kure(0.5, 7, 4, 0, 0, 0)                       # omuz hörgücü
    olcek(h, 1.1, 0.8, 1.0)
    m.ekle(tasi(h, 0.62, 0, z + 0.95), BRONZ, R)
    m.ekle(cubuk((0.85, 0, z + 1.35), (1.45, 0, z + 0.9), 0.3, 6, r2=0.2), BRONZ, R)        # boyun
    k = kure(0.24, 6, 4, 0, 0, 0)
    olcek(k, 1.35, 0.9, 1.0)
    m.ekle(tasi(k, 1.55, 0, z + 0.55), BRONZ, R)                                             # baş (eğik)
    for s in (-1, 1):
        m.ekle(cubuk((1.5, s * 0.18, z + 1.0), (1.62, s * 0.46, z + 1.12), 0.055, 4, r2=0.04), BRONZ, (0.7, 0.66, 0.5))
        m.ekle(cubuk((1.62, s * 0.46, z + 1.12), (1.86, s * 0.5, z + 1.38), 0.04, 4, r2=0.008), BRONZ, (0.7, 0.66, 0.5))
        m.ekle(cubuk((0.72, s * 0.28, z + 0.95), (0.95, s * 0.3, z), 0.13, 5, r2=0.075), BRONZ, R)    # ön bacaklar (ileri basmış)
        m.ekle(cubuk((-0.95, s * 0.28, z + 1.0), (-1.2, s * 0.3, z), 0.14, 5, r2=0.075), BRONZ, R)   # arka bacaklar
    m.ekle(cubuk((-1.15, 0, z + 1.6), (-1.5, 0, z + 2.0), 0.035, 4), BRONZ, R)                        # havaya kalkmış kuyruk
    m.ekle(cubuk((-1.5, 0, z + 2.0), (-1.3, 0, z + 2.3), 0.03, 4, r2=0.05), BRONZ, R)
    m.kol = [[0, 0, 1.75, 0.8]]
    return m


def kartal():
    """Beşiktaş çarşısındaki Kartal Heykeli: sütun üstünde kanatlarını açmış koyu tunç kartal."""
    m = Model('kartal', kap=1, uzak=320, tek=True)
    z = basamak(m, 3.2, 3.2, 2, 0.25, KUFEKI, (0.85, 0.85, 0.83), kis=0.4)
    m.ekle(torna([(0.75, z), (0.75, z + 0.3), (0.5, z + 0.5), (0.44, z + 2.6), (0.7, z + 2.85), (0.7, z + 3.05)], 8), KUFEKI, (0.3, 0.3, 0.32), uv='silindir_doseme', karo=1.5, tekrar=2)
    z += 3.05
    m.ekle(kure(0.42, 8, 4, 0, 0, z - 0.1, sz=0.7), BRONZ, KOYUTUNC)                                  # kaya / küre
    R = (0.24, 0.23, 0.22)
    g = kure(0.34, 7, 5, 0, 0, 0, sz=1.5)
    dondur(g, -0.35, 'X')
    m.ekle(tasi(g, 0, 0.05, z + 0.45), BRONZ, R)
    m.ekle(kure(0.17, 6, 4, 0, -0.22, z + 1.4), BRONZ, (0.8, 0.8, 0.78))                               # baş (ak)
    m.ekle(cubuk((0, -0.36, z + 1.55), (0, -0.56, z + 1.44), 0.05, 4, r2=0.005), BRONZ, (0.85, 0.65, 0.2))
    for s in (-1, 1):                                                                                  # kanatlar: beş telek
        for i in range(5):
            b = bmesh.new()
            a0 = 0.25 + i * 0.26
            L = 1.9 - abs(i - 1.5) * 0.22
            p0 = (s * 0.18, 0.1, z + 1.15 - i * 0.12)
            p1 = (s * (0.18 + L * math.cos(a0 - 0.5)), 0.2, z + 1.2 + L * math.sin(0.9 - i * 0.33))
            p2 = (s * (0.18 + L * 0.95 * math.cos(a0 - 0.3)), 0.2, z + 0.95 + L * math.sin(0.72 - i * 0.33))
            vs = [b.verts.new(p) for p in (p0, p1, p2)]
            b.faces.new(vs)
            m.ekle(cift_yuz(b), BRONZ, R)
    for s in (-1, 1):
        m.ekle(cubuk((s * 0.14, 0.0, z + 0.65), (s * 0.16, -0.1, z + 0.38), 0.06, 4, r2=0.04), BRONZ, (0.85, 0.65, 0.2))
    m.kol = [[0, 0, 1.6, 1.6]]
    return m


def barbaros_aniti():
    """Barbaros Anıtı (1944, Beşiktaş): basamaklı taş kaidede Barbaros Hayreddin Paşa, arkasında iki levent. 11,5 m."""
    m = Model('barbaros_aniti', kap=1, uzak=600, tek=True)
    z = basamak(m, 11.0, 9.0, 3, 0.25, KUFEKI, MERMER, kis=0.6)
    m.ekle(kutu(6.0, 4.4, 1.6, 0, 0, z), KUFEKI, MERMER, uv='doseme', karo=3.0)
    m.ekle(kutu(4.2, 3.0, 5.2, 0, 0, z + 1.6), KUFEKI, MERMER, uv='doseme', karo=2.6)
    m.ekle(kutu(4.5, 3.3, 0.3, 0, 0, z + 6.8), KUFEKI, MERMER)
    for yy in (-1.52, 1.52):
        m.ekle(kutu(2.6, 0.06, 1.6, 0, yy, z + 3.6), BRONZ, TUNC)                          # tunç kabartma levhaları
    zt = z + 7.1
    figur(m, 3.7, 0, -0.5, zt, 0, TUNC, kol='bel', pelerin=True, baslik='kavuk')
    figur(m, 3.1, -1.2, 0.6, zt, 0.35, TUNC, kol='yan')
    figur(m, 3.1, 1.2, 0.6, zt, -0.35, TUNC, kol='ileri')
    m.kol = [[0, 0, 3.0, 2.2]]
    return m


def ataturk_aniti():
    """Sarayburnu Atatürk Anıtı (1926, Heinrich Krippel): Türkiye'nin ilk Atatürk anıtı; iki kademeli kare seki, mermer kaide, tunç heykel."""
    m = Model('ataturk_aniti', kap=1, uzak=450, tek=True)
    m.ekle(kutu(8.0, 8.0, 0.4, 0, 0, 0), KUFEKI, MERMER, uv='doseme', karo=4.0)
    m.ekle(kutu(5.6, 5.6, 0.4, 0, 0, 0.4), KUFEKI, MERMER, uv='doseme', karo=2.8)
    m.ekle(kutu(2.4, 2.4, 0.5, 0, 0, 0.8), KUFEKI, MERMER)
    m.ekle(kutu(1.9, 1.9, 2.6, 0, 0, 1.3), PANO, MERMER)
    m.ekle(kutu(2.2, 2.2, 0.25, 0, 0, 3.9), KUFEKI, MERMER)
    for a in (0, math.pi / 2, math.pi, -math.pi / 2):
        b = silindir(0.42, 0.42, 0.05, 10, 0, 0, 0, duz=True)
        dondur(b, math.pi / 2, 'X')
        dondur(b, a, 'Z')
        m.ekle(tasi(b, 0.98 * math.sin(a), -0.98 * math.cos(a), 2.7), BRONZ, TUNC)
    figur(m, 3.0, 0, 0, 4.15, 0, TUNC, kol='bel')
    m.kol = [[0, 0, 2.8, 2.8]]
    return m


def ataturk_bustu():
    """Atatürk büstü: okul bahçelerinde, parklarda ve küçük meydanlarda granit kaidede tunç büst."""
    m = Model('ataturk_bustu', kap=12, uzak=160, cap=0.6)
    m.ekle(kutu(1.3, 1.3, 0.2, 0, 0, 0), KUFEKI, (0.7, 0.7, 0.7))
    m.ekle(kutu(0.75, 0.75, 1.45, 0, 0, 0.2), KUFEKI, (0.55, 0.55, 0.56), uv='doseme', karo=0.75)
    m.ekle(kutu(0.9, 0.9, 0.1, 0, 0, 1.65), KUFEKI, (0.7, 0.7, 0.7))
    m.ekle(kutu(0.42, 0.02, 0.3, 0, -0.385, 0.95), BOYA, PIRINC)                           # yazı levhası
    R = (0.86, 0.72, 0.36)
    b = torna([(0.2, 1.75), (0.36, 1.82), (0.38, 2.08), (0.13, 2.22), (0.1, 2.32)], 6)
    olcek(b, 1.0, 0.6, 1.0)
    m.ekle(b, BRONZ, R)
    m.ekle(kure(0.155, 6, 4, 0, -0.01, 2.3, sz=1.15), BRONZ, R)
    return m


# ---------------------------------------------------------------- boğaz köyü ve cami avlusu: ulu çınar
def cinar_seki():
    """Köy meydanının ulu çınarı: kalın gövde, çevresinde taş seki ve tahta oturak (Boğaz köyleri, cami avluları, çay bahçeleri)."""
    m = Model('cinar_seki', kap=24, uzak=220, cap=2.1)
    m.ekle(prizma(cokgen(8, 2.2, math.pi / 8), 0.45), KUFEKI, (0.85, 0.84, 0.8), uv='doseme', karo=2.2)
    m.ekle(torna([(2.25, 0.45), (2.25, 0.5), (1.5, 0.5)], 8, duz=True), TAHTA, ACIKAHSAP)
    m.ekle(torna([(1.5, 0.45), (1.5, 0.52)], 8, kapak=True), BOYA, (0.3, 0.24, 0.18))                   # toprak
    m.ekle(torna([(1.0, 0.5), (0.72, 1.4), (0.62, 3.6), (0.7, 4.6)], 8, kapak=False), HASIR, (0.62, 0.6, 0.52), uv='silindir_doseme', karo=2.0, tekrar=2)
    dal = [((0, 0, 4.4), (2.6, 0.6, 7.6), 0.42), ((0, 0, 4.4), (-2.2, 1.4, 7.9), 0.4), ((0, 0, 4.4), (0.3, -2.6, 7.4), 0.38), ((0, 0, 4.4), (-0.6, 0.2, 8.6), 0.36)]
    for (a, b, r) in dal:
        m.ekle(cubuk(a, b, r, 6, r2=r * 0.45), HASIR, (0.62, 0.6, 0.52))
    yap = [(2.8, 0.7, 8.2, 3.0), (-2.4, 1.6, 8.6, 3.1), (0.3, -2.9, 8.0, 2.8), (-0.6, 0.2, 10.0, 3.3), (0.9, 2.6, 9.4, 2.4), (-2.6, -1.6, 9.0, 2.3)]
    for i, (x, y, z, r) in enumerate(yap):
        b = bmesh.new()
        bmesh.ops.create_icosphere(b, subdivisions=1, radius=r)
        for k, v in enumerate(b.verts):
            f = 0.82 + ((k * 31 + i * 17) % 13) / 13 * 0.36
            v.co = Vector((v.co.x * f, v.co.y * f, v.co.z * f * 0.72))
        b.normal_update()
        m.ekle(tasi(b, x, y, z), BOYA, [(0.3, 0.46, 0.2), (0.36, 0.52, 0.22), (0.27, 0.42, 0.2)][i % 3])
    return m


def musalla_tasi():
    """Musalla taşı: cami avlusunda cenazenin konduğu mermer tabla."""
    m = Model('musalla_tasi', kap=20, golge=False, kutu_cap=(1.2, 0.5))
    m.ekle(kutu(2.3, 0.85, 0.14, 0, 0, 0.82), KUFEKI, MERMER)
    for x in (-0.8, 0.8):
        m.ekle(kutu(0.3, 0.7, 0.82, x, 0, 0), KUFEKI, (0.9, 0.9, 0.87))
    m.ekle(kutu(2.6, 1.2, 0.08, 0, 0, 0), KUFEKI, (0.85, 0.85, 0.82))
    return m


MODELLER = [dikilitas, orme_dikilitas, yilanli_sutun, alman_cesmesi, milyon_tasi, cemberlitas, meydan_cesmesi, beyazit_kulesi,
            iu_kapisi, kiztasi, gotlar_sutunu, hava_sehitleri, nisan_tasi, dolmabahce_saat_kulesi, deniz_feneri, boga, kartal,
            barbaros_aniti, ataturk_aniti, ataturk_bustu, cinar_seki, musalla_tasi]
