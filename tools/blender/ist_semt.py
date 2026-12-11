"""İstanbul propları 2: semtlere özgü nesneler (çarşı tezgâhları, kıyı ve iskele, eski mahalle, cami çevresi).

Ölçüler gerçeğe yakındır (metre). Araştırma ve liste: docs/istanbul-proplari.md.
"""
import bmesh, math
from mathutils import Vector
from ist_ortak import *  # noqa: F401,F403
from ist_sokak import tente, sandalye, tabure, teker, semsiye_govde, cay_bardagi


# ---------------------------------------------------------------- çarşı
def tezgah(m, w, d, hucre, govde=KAHVE, egim=0.32, h0=0.75):
    """Eğik teşhir tezgâhı: X boyunca w, derinliği d; üstü `hucre` dokusu (yukarıdan izdüşüm)."""
    m.ekle(kutu(w, d, h0, 0, 0, 0), TAHTA, govde)
    b = kutu(w, d + 0.1, 0.06, 0, 0, 0)
    dondur(b, -egim, 'X')
    tasi(b, 0, 0, h0 + math.sin(egim) * d / 2)
    m.ekle(b, hucre, uv='ust')
    m.ekle(kutu(w, 0.04, 0.1, 0, -d / 2 - 0.03, h0 - 0.04), TAHTA, govde)


def direkli_tente(m, w, d, h, renk1, renk2, y0=0.0):
    for x in (-w / 2 + 0.04, w / 2 - 0.04):
        m.ekle(kutu(0.05, 0.05, h, x, y0 + d / 2 - 0.05, 0), BOYA, ACIKGRI)
        m.ekle(kutu(0.05, 0.05, h - 0.25, x, y0 - d / 2 + 0.05, 0), BOYA, ACIKGRI)
    tente(m, w + 0.3, d + 0.5, h, y0 + d / 2 + 0.2, renk1, renk2, 0.2, 8)


def balik_tezgahi():
    """Balıkçı tezgâhı: buz üstünde lüfer, palamut, hamsi; kırmızı tente, çıplak ampuller (Karaköy, Kumkapı, Kadıköy ve Beşiktaş çarşıları)."""
    m = Model('balik_tezgahi', kap=40, kutu_cap=(1.3, 0.8))
    tezgah(m, 2.4, 1.2, BALIK, (0.2, 0.35, 0.5))
    direkli_tente(m, 2.4, 1.3, 2.45, KIRMIZI, BEYAZ)
    for k in range(3):
        x = -0.8 + k * 0.8
        m.ekle(cubuk((x, -0.3, 2.3), (x, -0.3, 1.95), 0.006, 3), BOYA, SIYAH)
        m.ekle(kure(0.05, 6, 4, x, -0.3, 1.85), BOYA, ISIK, isik=True)
    m.ekle(kutu(0.6, 0.4, 0.3, 1.5, 0.3, 0), BOYA, BEYAZ)                      # strafor balık kasaları
    m.ekle(kutu(0.6, 0.4, 0.3, 1.52, 0.32, 0.3), BOYA, BEYAZ)
    m.nokta = [(0, -0.3, 1.85)]
    return m


def manav_tezgahi():
    """Manav tezgâhı: kasa kasa domates, limon, biber, patlıcan; yeşil tente."""
    m = Model('manav_tezgahi', kap=50, kutu_cap=(1.3, 0.8))
    tezgah(m, 2.4, 1.3, MANAV, (0.3, 0.42, 0.26))
    direkli_tente(m, 2.4, 1.4, 2.4, YESIL, BEYAZ)
    m.ekle(silindir(0.16, 0.16, 0.02, 8, 1.0, -0.2, 1.75, duz=True), BOYA, ACIKGRI)   # terazi kefesi
    m.ekle(cubuk((1.0, -0.2, 1.77), (1.0, -0.2, 2.3), 0.006, 3), BOYA, KOYU)
    return m


def baharat_tezgahi():
    """Baharatçı önü: ağzı açık çuvallarda pul biber, zerdeçal, sumak, nane; arkada kavanoz rafı (Mısır Çarşısı çevresi)."""
    m = Model('baharat_tezgahi', kap=40, kutu_cap=(1.2, 0.7))
    for i in range(4):
        for j in range(2):
            x, y = -0.9 + i * 0.6, -0.3 + j * 0.55
            m.ekle(torna([(0.22, 0), (0.27, 0.25), (0.26, 0.5 + j * 0.22)], 8, x, y, kapak=False), HASIR, (0.92, 0.86, 0.74), uv='silindir')
            m.ekle(torna([(0.26, 0.5 + j * 0.22), (0.14, 0.6 + j * 0.22), (0.0, 0.64 + j * 0.22)], 8, x, y, kapak=False), BOYA,
                   [(0.78, 0.16, 0.08), (0.95, 0.72, 0.1), (0.45, 0.1, 0.22), (0.35, 0.45, 0.2), (0.85, 0.45, 0.12), (0.55, 0.3, 0.15), (0.9, 0.85, 0.6), (0.25, 0.2, 0.15)][i + j * 4])
    m.ekle(kutu(2.4, 0.3, 1.5, 0, 0.75, 0), TAHTA, KOYUKAHVE)
    m.ekle(kutu(2.3, 0.02, 1.3, 0, 0.59, 0.15), BAHARAT)
    return m


def hali_aski():
    """Halıcı önü: askıda üç halı, yerde rulo kilimler (Sultanahmet, Kapalıçarşı, Arasta)."""
    m = Model('hali_aski', kap=30, kutu_cap=(1.6, 0.5))
    for x in (-1.6, 1.6):
        m.ekle(kutu(0.06, 0.06, 2.6, x, 0, 0), TAHTA, KOYUKAHVE)
    m.ekle(kutu(3.3, 0.06, 0.06, 0, 0, 2.55), TAHTA, KOYUKAHVE)
    for i, (x, w, h) in enumerate(((-1.0, 0.95, 2.2), (0.05, 1.1, 2.35), (1.05, 0.85, 1.9))):
        b = kutu(w, 0.03, h, x, -0.02 - i * 0.012, 2.55 - h)
        dondur(b, 0.06, 'X', (x, 0, 2.55))
        m.ekle(b, HALI, (BEYAZ, (0.8, 0.95, 1.0), (1.0, 0.86, 0.7))[i])
    for i, (x, y, r) in enumerate(((-1.2, -0.45, 0.14), (-0.85, -0.5, 0.12), (1.3, -0.4, 0.15))):
        m.ekle(silindir(r, r, 1.3 - i * 0.15, 8, x, y, 0), HALI, uv='silindir')
    return m


def lamba_standi():
    """Mozaik cam lambacı: iskeleden sarkan renkli lambalar, gece ışıl ışıl (Kapalıçarşı, Sultanahmet, Galata)."""
    m = Model('lamba_standi', kap=30, cap=0.9)
    for x in (-0.9, 0.9):
        m.ekle(kutu(0.05, 0.05, 2.5, x, 0, 0), BOYA, DOKME)
    for y in (-0.3, 0.3):
        m.ekle(kutu(1.9, 0.04, 0.04, 0, y, 2.46), BOYA, DOKME)
    m.ekle(kutu(0.04, 0.64, 0.04, -0.9, 0, 2.46), BOYA, DOKME)
    m.ekle(kutu(0.04, 0.64, 0.04, 0.9, 0, 2.46), BOYA, DOKME)
    k = 0
    for i in range(5):
        for j in range(2):
            x, y = -0.72 + i * 0.36, -0.3 + j * 0.6
            z = 1.55 + ((i * 3 + j * 5) % 4) * 0.2
            r = 0.13 + ((i + j) % 3) * 0.02
            m.ekle(cubuk((x, y, 2.46), (x, y, z + r * 1.9), 0.006, 3), BOYA, PIRINC)
            m.ekle(kure(r, 8, 5, x, y, z, sz=0.95), MOZAIK, isik=True, uv='silindir')
            m.ekle(torna([(r * 0.5, z + r * 1.8), (0.02, z + r * 2.15)], 6, x, y, 0, kapak=False), BOYA, PIRINC)
            k += 1
    m.nokta = [(-0.5, 0, 1.8), (0.5, 0, 1.8)]
    return m


def bakir_tezgahi():
    """Bakırcı tezgâhı: sini, ibrik, cezve, kazan (Bakırcılar Çarşısı, Kapalıçarşı çevresi)."""
    m = Model('bakir_tezgahi', kap=30, golge=False, kutu_cap=(0.9, 0.5))
    m.ekle(kutu(1.7, 0.8, 0.7, 0, 0, 0), TAHTA, KOYUKAHVE)
    m.ekle(kutu(1.74, 0.84, 0.04, 0, 0, 0.7), HALI)
    for (x, y, r) in ((-0.55, 0.1, 0.3), (0.1, 0.15, 0.24)):
        b = silindir(r, r, 0.02, 12, 0, 0, 0, duz=True)
        dondur(b, 1.25, 'X')
        m.ekle(tasi(b, x, y + 0.2, 0.74 + r), BOYA, BAKIR)
    m.ekle(torna([(0.07, 0), (0.1, 0.1), (0.05, 0.22), (0.035, 0.32), (0.06, 0.36), (0.0, 0.42)], 8, 0.55, 0.0, 0.74), BOYA, BAKIR)   # ibrik
    m.ekle(cubuk((0.6, 0.0, 0.9), (0.75, 0.0, 1.05), 0.012, 4), BOYA, BAKIR)
    m.ekle(torna([(0.14, 0), (0.17, 0.14), (0.17, 0.16), (0.15, 0.16), (0.12, 0.02)], 8, -0.1, -0.2, 0.74, kapak=False), BOYA, PIRINC)   # kazan
    for k in range(3):
        m.ekle(torna([(0.035, 0), (0.045, 0.07)], 6, 0.3 + k * 0.13, -0.25, 0.74), BOYA, BAKIR)   # cezveler
        m.ekle(cubuk((0.33 + k * 0.13, -0.25, 0.8), (0.33 + k * 0.13, -0.42, 0.84), 0.006, 3), BOYA, KOYUKAHVE)
    return m


def kumpir_tezgahi():
    """Ortaköy kumpircisi: rengârenk malzeme tepsileri, çizgili tente, üstte KUMPİR tabelası."""
    m = Model('kumpir_tezgahi', kap=24, kutu_cap=(1.3, 0.8))
    m.ekle(kutu(2.5, 1.1, 0.95, 0, 0, 0), BOYA, (0.92, 0.9, 0.84))
    b = kutu(2.4, 0.9, 0.05, 0, 0, 0)
    dondur(b, -0.3, 'X')
    m.ekle(tasi(b, 0, -0.05, 1.1), BAHARAT, uv='ust')
    m.ekle(kutu(2.4, 0.02, 0.6, 0, -0.5, 1.0), BOYA, (0.6, 0.75, 0.82))        # ön cam
    for x in (-1.2, 1.2):
        m.ekle(kutu(0.06, 0.06, 1.6, x, 0.5, 0.95), BOYA, ACIKGRI)
        m.ekle(kutu(0.06, 0.06, 1.35, x, -0.5, 0.95), BOYA, ACIKGRI)
    tente(m, 2.8, 1.6, 2.55, 0.75, SARI, KIRMIZI, 0.18, 8)
    m.ekle(kutu(2.5, 0.08, 0.5, 0, -0.62, 2.32), BOYA, KIRMIZI)
    m.tabela(T_KUMPIR, 2.4, 0.44, 0, -0.665, 2.57)
    m.ekle(kutu(2.3, 0.02, 0.1, 0, -0.4, 2.2), BOYA, ISIK, isik=True)
    m.nokta = [(0, -0.5, 2.1)]
    return m


def balik_ekmek_teknesi():
    """Eminönü'nün balık ekmek teknesi: yaldız oymalı, kubbe çatılı, sallanan tekne; ortasında ızgara."""
    m = Model('balik_ekmek_teknesi', kap=6, uzak=420)
    # gövde: baştan kıça daralan tekne (X boyunca 9 m)
    kes = [(-4.5, 0.0), (-3.6, 1.2), (-1.5, 1.6), (2.0, 1.6), (3.9, 1.0), (4.8, 0.0), (3.9, -1.0), (2.0, -1.6), (-1.5, -1.6), (-3.6, -1.2)]
    b = prizma(kes, 1.3, -0.5)
    for v in b.verts:
        if v.co.z < 0:
            v.co.x *= 0.86
            v.co.y *= 0.7
    m.ekle(b, TAHTA, (0.45, 0.2, 0.1))
    m.ekle(prizma([(x * 1.02, y * 1.04) for x, y in kes], 0.14, 0.8), BOYA, PIRINC)            # yaldızlı küpeşte
    m.ekle(prizma([(x * 0.9, y * 0.86) for x, y in kes], 0.04, 0.82), TAHTA, (0.62, 0.5, 0.4))        # güverte
    for (x, y) in ((-2.6, -1.2), (-2.6, 1.2), (2.4, -1.25), (2.4, 1.25), (-0.1, -1.4), (-0.1, 1.4)):
        m.ekle(torna([(0.07, 0.86), (0.05, 1.4), (0.07, 2.4), (0.09, 2.9)], 6, x, y), BOYA, PIRINC)
    # çatı: yaldızlı saçak ve bordo kubbe
    m.ekle(prizma([(-3.0, -1.55), (2.8, -1.6), (2.8, 1.6), (-3.0, 1.55)], 0.22, 2.9), BOYA, PIRINC)
    b = kubbe(1.5, 0.9, 10, 3, 0, 0, 3.12)
    olcek(b, 1.9, 1.0, 1.0)
    m.ekle(tasi(b, -0.1, 0, 0), BOYA, (0.55, 0.1, 0.1))
    m.ekle(torna([(0.1, 4.0), (0.04, 4.3), (0.09, 4.4), (0.0, 4.6)], 6, -0.1, 0), BOYA, PIRINC)
    # baş ve kıç süsleri
    m.ekle(torna([(0.12, 0.8), (0.06, 1.6), (0.16, 1.75), (0.0, 2.0)], 6, 4.5, 0), BOYA, PIRINC)
    m.ekle(torna([(0.12, 0.8), (0.06, 1.5), (0.14, 1.62), (0.0, 1.85)], 6, -4.3, 0), BOYA, PIRINC)
    # ızgara ve tezgâh
    m.ekle(kutu(2.2, 0.8, 0.85, -0.2, 0, 0.86), BOYA, (0.75, 0.76, 0.78))
    m.ekle(kutu(2.1, 0.7, 0.03, -0.2, 0, 1.71), BALIK, uv='ust')
    m.tabela(T_BALIKEKMEK, 3.4, 0.5, -0.1, -1.66, 2.6)
    m.tabela(T_BALIKEKMEK, 3.4, 0.5, -0.1, 1.66, 2.6, yon=math.pi)
    for x in (-2.2, 0, 2.0):
        m.ekle(kure(0.1, 6, 4, x, -1.3, 2.55), BOYA, ISIK, isik=True)
        m.ekle(kure(0.1, 6, 4, x, 1.3, 2.55), BOYA, ISIK, isik=True)
    m.nokta = [(-2.2, -1.3, 2.6), (2.0, -1.3, 2.6), (0, 1.3, 2.6)]
    return m


# ---------------------------------------------------------------- sokağa gerilen ipler (X boyunca 5 m; oyunda sokağın enine göre uzatılır)
def ip(m, n=10, sarkma=0.35, renk=(0.85, 0.85, 0.8), L=5.0):
    pts = [(-L / 2 + L * i / n, 0, -sarkma * (1 - ((2 * i / n) - 1) ** 2)) for i in range(n + 1)]
    for a, b in zip(pts, pts[1:]):
        m.ekle(cubuk(a, b, 0.008, 3), BOYA, renk)
    return pts


def camasir_ipi():
    """İki ev arasına gerilmiş çamaşır ipi: çarşaf, gömlek, havlu (Balat, Fener, Kuzguncuk, Kasımpaşa)."""
    m = Model('camasir_ipi', kap=160, golge=False)
    pts = ip(m, 10, 0.4)
    parca = [(0.42, 0.55, (0.95, 0.95, 0.95)), (0.34, 0.5, (0.3, 0.5, 0.8)), (0.7, 0.8, (0.95, 0.9, 0.75)), (0.3, 0.42, (0.85, 0.25, 0.25)),
             (0.36, 0.5, (0.95, 0.95, 0.95)), (0.26, 0.6, (0.2, 0.25, 0.4)), (0.4, 0.4, (0.95, 0.75, 0.3)), (0.32, 0.5, (0.5, 0.75, 0.55)), (0.6, 0.7, (0.9, 0.6, 0.65))]
    for i, (w, h, r) in enumerate(parca):
        t = (i + 0.7) / (len(parca) + 0.4)
        x = -2.5 + 5 * t
        z = -0.4 * (1 - (2 * t - 1) ** 2)
        b = bmesh.new()
        vs = [b.verts.new(p) for p in ((x - w / 2, 0.02 * math.sin(i * 2.1), z), (x + w / 2, -0.02 * math.sin(i * 2.1), z),
                                       (x + w / 2 * 0.96, 0.05 * math.sin(i * 1.3), z - h), (x - w / 2 * 0.96, 0.05 * math.cos(i * 1.7), z - h))]
        b.faces.new(vs)
        if i % 3 == 1:                         # gömlek: iki kol
            for s in (-1, 1):
                ks = [b.verts.new(p) for p in ((x + s * w / 2, 0, z - 0.02), (x + s * (w / 2 + 0.16), 0.03, z - 0.2), (x + s * (w / 2 + 0.08), 0.03, z - 0.3), (x + s * w / 2, 0, z - 0.16))]
                b.faces.new(ks if s > 0 else list(reversed(ks)))
        m.ekle(cift_yuz(b), BOYA, r)
    return m


def isik_ipi():
    """Sokağın üstüne gerilmiş ampul dizisi (meyhane ve bar sokakları: Nevizade, Asmalımescit, Kadıköy, Kumkapı)."""
    m = Model('isik_ipi', kap=160, golge=False)
    pts = ip(m, 12, 0.3, SIYAH)
    for i, p in enumerate(pts[1:-1]):
        m.ekle(torna([(0.0, p[2] - 0.02), (0.035, p[2] - 0.07), (0.0, p[2] - 0.13)], 5, p[0], 0, 0, duz=True, kapak=False), BOYA,
               [(1.0, 0.9, 0.6), (1.0, 0.9, 0.6), (1.0, 0.55, 0.3), (0.6, 0.9, 1.0)][i % 4], isik=True)
    m.nokta = [(-1.6, 0, -0.3), (0, 0, -0.4), (1.6, 0, -0.3)]
    return m


def bayrak_ipi():
    """Çarşı sokağının üstüne gerilmiş küçük bayraklar (kırmızı beyaz flamalar)."""
    m = Model('bayrak_ipi', kap=160, golge=False)
    n = 12
    ip(m, n, 0.25)
    for i in range(n):
        t = (i + 0.5) / n
        x = -2.5 + 5 * t
        z = -0.25 * (1 - (2 * t - 1) ** 2)
        b = bmesh.new()
        if i % 3 == 2:
            vs = [b.verts.new(p) for p in ((x - 0.14, 0, z), (x + 0.14, 0, z), (x, 0.02, z - 0.3))]
        else:
            vs = [b.verts.new(p) for p in ((x - 0.17, 0, z), (x + 0.17, 0, z), (x + 0.17, 0.02, z - 0.23), (x - 0.17, 0.02, z - 0.23))]
        b.faces.new(vs)
        m.ekle(cift_yuz(b), BOYA, KIRMIZI if i % 3 != 2 else BEYAZ)
    return m


# ---------------------------------------------------------------- cephe ayrıntıları (arka yüz y=0)
def sardunya():
    """Pencere önü saksıları: demir saksılıkta sardunyalar (Balat, Kuzguncuk, Moda)."""
    m = Model('sardunya', kap=500, golge=False, cephe=True)
    m.ekle(kutu(1.0, 0.03, 0.03, 0, -0.26, 0.16), BOYA, DOKME)
    for x in (-0.48, 0.48):
        m.ekle(kutu(0.02, 0.26, 0.02, x, -0.13, 0), BOYA, DOKME)
        m.ekle(kutu(0.02, 0.02, 0.18, x, -0.26, 0), BOYA, DOKME)
    m.ekle(kutu(0.98, 0.24, 0.02, 0, -0.13, 0), BOYA, DOKME)
    for i, x in enumerate((-0.32, 0, 0.32)):
        m.ekle(torna([(0.07, 0.02), (0.1, 0.2)], 6, x, -0.13, kapak=False), BOYA, KIREMIT)
        m.ekle(torna([(0.1, 0.2), (0.17, 0.34), (0.0, 0.42)], 6, x, -0.13, duz=True, kapak=False), BOYA, YESIL)
        m.ekle(torna([(0.09, 0.36), (0.1, 0.42), (0.0, 0.47)], 5, x + 0.03, -0.15, duz=True, kapak=False), BOYA, [(0.9, 0.15, 0.2), (0.95, 0.4, 0.55), (0.9, 0.15, 0.2)][i])
    return m


def nazar():
    """Kapı üstünde iri nazar boncuğu."""
    m = Model('nazar', kap=300, golge=False, cephe=True)
    for (r, y, c) in ((0.17, -0.02, (0.05, 0.15, 0.6)), (0.11, -0.03, BEYAZ), (0.07, -0.04, (0.3, 0.65, 0.9)), (0.035, -0.05, SIYAH)):
        b = silindir(r, r, 0.012, 12, 0, 0, 0, duz=True)
        dondur(b, math.pi / 2, 'X')
        m.ekle(tasi(b, 0, y + 0.012, 0), BOYA, c)
    m.ekle(cubuk((0, -0.02, 0.17), (0, -0.01, 0.3), 0.006, 3), BOYA, (0.1, 0.2, 0.6))
    return m


# ---------------------------------------------------------------- cami çevresi
def mezar_taslari():
    """Hazire: sarıklı, fesli ve çiçek oymalı Osmanlı mezar taşları, alçak sette."""
    m = Model('mezar_taslari', kap=80, kutu_cap=(1.6, 1.0))
    m.ekle(kutu(3.2, 2.0, 0.22, 0, 0, 0), KUFEKI, (0.85, 0.85, 0.82), uv='doseme', karo=1.6)
    taslar = [(-1.15, 0.5, 1.5, 'sarik', 0.04), (-0.45, 0.55, 1.75, 'fes', -0.06), (0.35, 0.5, 1.3, 'cicek', 0.1), (1.1, 0.55, 1.6, 'sarik', -0.03),
              (-0.8, -0.45, 1.1, 'cicek', 0.08), (0.1, -0.5, 1.45, 'fes', 0.0), (0.95, -0.45, 0.95, 'sarik', -0.12)]
    for (x, y, h, tip, ac) in taslar:
        P = []
        P.append((kutu(0.32, 0.09, h, 0, 0, 0), PANO if tip == 'cicek' else KUFEKI, (0.92, 0.92, 0.9)))
        if tip == 'sarik':
            P.append((silindir(0.07, 0.07, 0.12, 6, 0, 0, h), BOYA, (0.88, 0.88, 0.85)))
            P.append((kure(0.14, 8, 4, 0, 0, h + 0.1, sz=0.8), BOYA, (0.9, 0.9, 0.87)))
        elif tip == 'fes':
            P.append((silindir(0.06, 0.06, 0.08, 6, 0, 0, h), BOYA, (0.88, 0.88, 0.85)))
            P.append((silindir(0.11, 0.09, 0.17, 8, 0, 0, h + 0.08), BOYA, (0.86, 0.86, 0.84)))
        else:
            P.append((prizma([(-0.16, -0.045), (0.16, -0.045), (0.16, 0.045), (-0.16, 0.045)], 0.001, h), KUFEKI, BEYAZ))
            P.append((torna([(0.16, 0), (0.1, 0.16), (0.0, 0.3)], 4, 0, 0, h, duz=True), BOYA, (0.9, 0.9, 0.87)))
        for (b, hc, r) in P:
            dondur(b, ac, 'Y')
            m.ekle(tasi(b, x, y, 0.2), hc, r)
        m.ekle(kutu(0.5, 1.0, 0.14, x, y - 0.42, 0.22), KUFEKI, (0.82, 0.82, 0.8))   # sanduka
    return m


def sadirvan():
    """Cami avlusu şadırvanı: sekizgen mermer havuz, sekiz sütun, geniş saçaklı kurşun külah, alem."""
    m = Model('sadirvan', kap=14, uzak=300, cap=3.0)
    m.ekle(prizma(cokgen(8, 3.6, math.pi / 8), 0.2), KUFEKI, uv='doseme', karo=2.0)
    m.ekle(torna([(1.5, 0.2), (1.55, 0.3), (1.55, 1.5), (1.65, 1.6), (1.65, 1.7)], 8, kapak=False), PANO, uv='silindir_doseme', karo=1.6, tekrar=8)
    m.ekle(torna([(1.65, 1.7), (1.3, 2.3), (0.0, 2.6)], 8, kapak=False), KURSUN, uv='silindir', tekrar=1)
    for k in range(8):
        a = k * math.pi / 4 + math.pi / 8
        x, y = 2.9 * math.cos(a), 2.9 * math.sin(a)
        m.ekle(torna([(0.2, 0.2), (0.2, 0.35), (0.13, 0.4), (0.12, 2.8), (0.2, 2.9), (0.2, 3.05)], 6, x, y), BOYA, (0.93, 0.92, 0.88))
        m.ekle(kutu(0.34, 0.3, 0.04, 2.0 * math.cos(a), 2.0 * math.sin(a), 0.42), TAHTA, ACIKAHSAP)   # abdest oturağı
    m.ekle(torna([(3.1, 3.05), (3.1, 3.4), (3.9, 3.3), (3.95, 3.42)], 8, 0, 0, 0, kapak=False), KUFEKI, uv='silindir', tekrar=8)
    m.ekle(torna([(3.95, 3.42), (2.4, 4.3), (1.0, 5.1), (0.0, 5.5)], 8, kapak=False), KURSUN, uv='silindir', tekrar=2)
    m.ekle(torna([(0.1, 5.4), (0.05, 5.7), (0.14, 5.85), (0.04, 6.0), (0.09, 6.1), (0.0, 6.4)], 6), BOYA, PIRINC)
    return m


# ---------------------------------------------------------------- kıyı ve iskele
def iskele_babasi():
    """Rıhtım babası: dökme demir mantar baba, dibinde halat kangalı."""
    m = Model('iskele_babasi', kap=300, golge=False, cap=0.25)
    m.ekle(torna([(0.2, 0), (0.2, 0.05), (0.13, 0.08), (0.12, 0.38), (0.2, 0.44), (0.2, 0.5), (0.1, 0.56), (0.0, 0.57)], 8), BOYA, DOKME)
    m.ekle(simit(0.3, 0.045, 10, 5, 0.42, 0.1, 0.045), HASIR, (0.8, 0.7, 0.5))
    m.ekle(simit(0.24, 0.04, 10, 5, 0.42, 0.1, 0.12), HASIR, (0.8, 0.7, 0.5))
    return m


def can_simidi():
    """Kıyıdaki can simidi direği."""
    m = Model('can_simidi', kap=80, golge=False, cap=0.15)
    m.ekle(silindir(0.04, 0.04, 1.6, 6), BOYA, BEYAZ)
    m.ekle(kutu(0.7, 0.05, 0.75, 0, 0.03, 0.85), BOYA, BEYAZ)
    for k in range(8):
        a0 = k * math.pi / 4
        b = bmesh.new()
        seg, s2 = 2, 5
        V = [[b.verts.new(((0.24 + 0.06 * math.cos(2 * math.pi * j / s2)) * math.cos(a0 + i * math.pi / 8), (0.24 + 0.06 * math.cos(2 * math.pi * j / s2)) * math.sin(a0 + i * math.pi / 8), 0.06 * math.sin(2 * math.pi * j / s2))) for j in range(s2)] for i in range(seg + 1)]
        for i in range(seg):
            for j in range(s2):
                f = b.faces.new((V[i][j], V[i + 1][j], V[i + 1][(j + 1) % s2], V[i][(j + 1) % s2]))
                f.smooth = True
        bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
        dondur(b, math.pi / 2, 'X')
        m.ekle(tasi(b, 0, -0.07, 1.22), BOYA, (0.9, 0.25, 0.1) if k % 2 == 0 else BEYAZ)
    return m


def oltaci():
    """Kıyı oltacısının takımı: korkuluğa dayalı iki olta, kova, katlanır tabure, yem kutusu."""
    m = Model('oltaci', kap=120, golge=False, cap=0.5)
    m.ekle(cubuk((-0.3, 0.1, 0), (-0.45, -1.6, 3.4), 0.012, 4, r2=0.004), BOYA, (0.15, 0.15, 0.18))
    m.ekle(cubuk((0.35, 0.15, 0), (0.6, -1.5, 3.1), 0.012, 4, r2=0.004), BOYA, (0.3, 0.12, 0.1))
    m.ekle(torna([(0.13, 0), (0.16, 0.3), (0.165, 0.3), (0.14, 0.02)], 8, 0.1, 0.5, kapak=False), BOYA, (0.9, 0.9, 0.9))
    m.ekle(silindir(0.13, 0.13, 0.02, 8, 0.1, 0.5, 0.2, duz=True), BOYA, (0.2, 0.4, 0.5))
    m.ekle(kutu(0.34, 0.3, 0.03, -0.45, 0.6, 0.38), BOYA, (0.2, 0.35, 0.6))
    for (a, b) in (((-0.6, 0.47, 0), (-0.3, 0.73, 0.38)), ((-0.3, 0.47, 0), (-0.6, 0.73, 0.38))):
        m.ekle(cubuk(a, b, 0.012, 4), BOYA, ACIKGRI)
    m.ekle(kutu(0.3, 0.2, 0.16, 0.55, 0.6, 0), BOYA, (0.25, 0.45, 0.3))
    return m


def ag_yigini():
    """Balıkçı barınağı: ağ yığını, turuncu şamandıralar, strafor balık kasaları."""
    m = Model('ag_yigini', kap=60, golge=False, cap=0.9)
    b = kure(0.9, 10, 5, 0, 0, -0.35, sz=0.55)
    olcek(b, 1.2, 0.9, 1.0)
    m.ekle(b, HASIR, (0.3, 0.55, 0.5), uv='ust')
    for (x, y, z) in ((0.5, -0.3, 0.42), (-0.2, 0.4, 0.5), (0.1, -0.5, 0.36), (-0.7, -0.1, 0.3)):
        m.ekle(kure(0.11, 6, 4, x, y, z), BOYA, TURUNCU)
    for i, (x, y, z, a) in enumerate(((1.4, 0.2, 0, 0.2), (1.42, 0.22, 0.26, 0.3), (1.38, -0.5, 0, -0.1))):
        b = kutu(0.7, 0.45, 0.25)
        dondur(b, a, 'Z')
        m.ekle(tasi(b, x, y, z), BOYA, BEYAZ)
    return m


def sahil_kayasi():
    """Kıyı tahkimatı kayaları (üstünde çay içilen kayalar: Moda, Salacak, Sarayburnu)."""
    m = Model('sahil_kayasi', kap=260, golge=False)
    for i, (x, y, r, sz) in enumerate(((0, 0, 1.0, 0.7), (1.4, 0.5, 0.75, 0.75), (-1.2, 0.7, 0.85, 0.6), (0.4, -1.2, 0.7, 0.65), (-0.9, -0.8, 0.6, 0.7))):
        b = bmesh.new()
        bmesh.ops.create_icosphere(b, subdivisions=1, radius=r)
        for k, v in enumerate(b.verts):
            f = 0.78 + ((k * 37 + i * 91) % 17) / 17 * 0.4
            v.co = Vector((v.co.x * f, v.co.y * f, v.co.z * f * sz))
        b.normal_update()
        dondur(b, i * 1.1, 'Z')
        m.ekle(tasi(b, x, y, r * sz * 0.35), KUFEKI, (0.62, 0.62, 0.6), uv='kutu')
    return m


def durbun():
    """Sahildeki jetonlu seyir dürbünü."""
    m = Model('durbun', kap=40, golge=False, cap=0.25)
    m.ekle(silindir(0.2, 0.2, 0.05, 8, duz=True), BOYA, GRI)
    m.ekle(silindir(0.06, 0.05, 1.25, 6, z=0.05), BOYA, (0.72, 0.74, 0.78))
    m.ekle(kutu(0.16, 0.14, 0.2, 0, 0, 1.3), BOYA, (0.72, 0.74, 0.78))
    for x in (-0.07, 0.07):
        m.ekle(yatay_silindir(0.06, 0.42, 8, x, -0.03, 1.56, 'y'), BOYA, (0.15, 0.35, 0.6))
        m.ekle(yatay_silindir(0.045, 0.03, 8, x, -0.25, 1.56, 'y'), BOYA, SIYAH)
    return m


def palmiye():
    """Sahil palmiyesi (Moda, Kadıköy, Yenikapı, Beşiktaş kıyıları)."""
    m = Model('palmiye', kap=120, uzak=220, cap=0.3)
    m.ekle(torna([(0.3, 0), (0.22, 0.6), (0.2, 3.0), (0.17, 5.6), (0.24, 6.0)], 7), HASIR, (0.6, 0.5, 0.4), uv='silindir_doseme', karo=1.0, tekrar=2)
    for k in range(10):
        a = k * math.pi / 5 + 0.2
        egim = 0.25 + (k % 3) * 0.22
        b = bmesh.new()
        n = 4
        sol, sag = [], []
        for i in range(n + 1):
            t = i / n
            r = 0.2 + 2.6 * t
            z = 6.0 + math.sin(egim) * 1.4 * t - 1.9 * t * t * (0.6 + egim)
            w = 0.34 * math.sin(math.pi * (0.12 + 0.85 * t)) + 0.03
            sol.append(b.verts.new((r, -w, z - 0.12)))
            sag.append(b.verts.new((r, w, z - 0.12)))
        orta = [b.verts.new((0.2 + 2.6 * i / n, 0, 6.0 + math.sin(egim) * 1.4 * (i / n) - 1.9 * (i / n) ** 2 * (0.6 + egim))) for i in range(n + 1)]
        for i in range(n):
            b.faces.new((sol[i], sol[i + 1], orta[i + 1], orta[i]))
            b.faces.new((orta[i], orta[i + 1], sag[i + 1], sag[i]))
        cift_yuz(b)
        dondur(b, a, 'Z')
        m.ekle(b, BOYA, (0.2, 0.42, 0.18) if k % 2 else (0.26, 0.5, 0.2))
    m.ekle(kure(0.3, 7, 4, 0, 0, 5.75), HASIR, (0.5, 0.42, 0.3))
    return m


def sandal():
    """Kıyıya bağlı ahşap balıkçı sandalı (rengi örnekten gelir)."""
    m = Model('sandal', kap=80, uzak=200)
    kes = [(-2.3, 0.0), (-1.8, 0.6), (-0.4, 0.85), (1.2, 0.75), (2.1, 0.35), (2.5, 0.0), (2.1, -0.35), (1.2, -0.75), (-0.4, -0.85), (-1.8, -0.6)]
    b = prizma(kes, 0.75, -0.3)
    for v in b.verts:
        if v.co.z < 0:
            v.co.x *= 0.82
            v.co.y *= 0.55
    m.ekle(b, TAHTA, BEYAZ)
    m.ekle(prizma([(x * 1.03, y * 1.05) for x, y in kes], 0.06, 0.45), TAHTA, (0.45, 0.3, 0.2))
    m.ekle(prizma([(x * 0.86, y * 0.8) for x, y in kes], 0.03, 0.1), TAHTA, (0.6, 0.6, 0.6))
    for x in (-1.0, 0.5):
        m.ekle(kutu(0.25, 1.5, 0.04, x, 0, 0.33), TAHTA, (0.55, 0.4, 0.28))
    m.ekle(cubuk((0.0, 0.7, 0.5), (0.4, 2.3, 0.2), 0.02, 4), TAHTA, (0.55, 0.4, 0.28))        # kürek
    m.ekle(kutu(0.5, 0.35, 0.22, 1.4, 0, 0.13), BOYA, (0.3, 0.5, 0.75))                         # balık kasası
    return m


MODELLER = [balik_tezgahi, manav_tezgahi, baharat_tezgahi, hali_aski, lamba_standi, bakir_tezgahi, kumpir_tezgahi,
            balik_ekmek_teknesi, camasir_ipi, isik_ipi, bayrak_ipi, sardunya, nazar, mezar_taslari, sadirvan,
            iskele_babasi, can_simidi, oltaci, ag_yigini, sahil_kayasi, durbun, palmiye, sandal]
