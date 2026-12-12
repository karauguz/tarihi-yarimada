"""İstanbul propları 1: şehrin her yerinde kullanılan sokak nesneleri (ulaşım, belediye, kahve, hayvanlar, seyyarlar).

Ölçüler gerçeğe yakındır (metre). Araştırma ve liste: docs/istanbul-proplari.md.
"""
import bmesh, math
from ist_ortak import *  # noqa: F401,F403


# ---------------------------------------------------------------- yardımcılar
def ayaklar(m, sx, sy, h, kal=0.04, renk=KOYUKAHVE, hucre=TAHTA, x=0, y=0, z=0):
    for i in (-1, 1):
        for j in (-1, 1):
            m.ekle(kutu(kal, kal, h, x + i * (sx / 2 - kal / 2), y + j * (sy / 2 - kal / 2), z), hucre, renk)


def sandalye(m, x, y, yon=0.0, renk=KOYUKAHVE, hasir=True):
    """Kahvehane sandalyesi: hasır oturak, yuvarlak arkalık (Thonet'in sade hâli)."""
    P = []
    P.append((kutu(0.40, 0.40, 0.035, 0, 0, 0.44), HASIR if hasir else TAHTA, BEYAZ if hasir else renk))
    for i in (-1, 1):
        P.append((kutu(0.035, 0.035, 0.44, i * 0.17, -0.17, 0), TAHTA, renk))
        P.append((kutu(0.035, 0.035, 0.88, i * 0.17, 0.18, 0), TAHTA, renk))
    P.append((kutu(0.38, 0.03, 0.10, 0, 0.18, 0.78), TAHTA, renk))
    P.append((kutu(0.38, 0.025, 0.05, 0, 0.18, 0.60), TAHTA, renk))
    for (b, h, r) in P:
        dondur(b, yon, 'Z')
        tasi(b, x, y)
        m.ekle(b, h, r)


def tabure(m, x, y, h=0.42, r=0.17):
    """Hasır örgülü alçak tabure."""
    m.ekle(torna([(r * 0.9, 0), (r, h * 0.5), (r * 0.9, h)], 8, x, y, 0, kapak=False), HASIR, uv='silindir')
    m.ekle(silindir(r * 0.9, r * 0.9, 0.02, 8, x, y, h, duz=True), HASIR, uv='ust')


def cay_bardagi(m, x, y, z):
    """İnce belli çay bardağı ve tabağı."""
    m.ekle(silindir(0.045, 0.045, 0.008, 6, x, y, z, duz=True), BOYA, BEYAZ)
    m.ekle(torna([(0.022, 0.008), (0.017, 0.04), (0.026, 0.085)], 6, x, y, z, kapak=False), BOYA, (0.62, 0.16, 0.06))


def semsiye_govde(m, r=1.3, h=2.5, x=0, y=0, renk=KREM, dilim=8):
    """Büyük kafe / tezgâh şemsiyesi."""
    m.ekle(silindir(0.025, 0.025, h, 6, x, y, 0), BOYA, ACIKGRI)
    m.ekle(torna([(r, h - 0.32), (0.04, h)], dilim, x, y, 0, duz=True, kapak=False), BOYA, renk)
    m.ekle(torna([(r, h - 0.42), (r, h - 0.32)], dilim, x, y, 0, duz=True, kapak=False), BOYA, renk)
    m.ekle(torna([(0.04, h - 0.02), (r, h - 0.34)], dilim, x, y, 0, duz=True, kapak=False), BOYA, tuple(c * 0.8 for c in renk))
    m.ekle(silindir(0.3, 0.3, 0.07, 8, x, y, 0, duz=True), BOYA, KOYU)


def teker(m, x, y, r=0.3, kal=0.05, eksen='y', renk=KOYU):
    m.ekle(yatay_silindir(r, kal, 10, x, y, r, eksen), BOYA, renk)
    m.ekle(yatay_silindir(r * 0.25, kal + 0.02, 6, x, y, r, eksen), BOYA, GRI)


def tente(m, w, d, z, y=0, renk1=KIRMIZI, renk2=BEYAZ, egim=0.18, serit=6):
    """Çizgili bez tente: X boyunca w, -Y'ye doğru d, arka kenarı z yüksekliğinde."""
    sw = w / serit
    for i in range(serit):
        b = kutu(sw, d, 0.025, -w / 2 + sw * (i + 0.5), -d / 2, 0)
        dondur(b, egim, 'X')
        tasi(b, 0, y, z)
        m.ekle(b, BOYA, renk1 if i % 2 == 0 else renk2)


# ---------------------------------------------------------------- ulaşım ve belediye
def bayrak_diregi():
    """Meydan ve kıyılardaki Türk bayrağı direği (10 m)."""
    m = Model('bayrak_diregi', kap=40, uzak=320, cap=0.2)
    m.ekle(silindir(0.3, 0.3, 0.25, 8, duz=True), KUFEKI)
    m.ekle(silindir(0.07, 0.045, 9.8, 8, z=0.25), BOYA, ACIKGRI)
    m.ekle(kure(0.09, 8, 5, z=10.02), BOYA, PIRINC)
    for (b, r) in bayrak(2.4, 0.05, 0, 8.35):
        m.ekle(b, BOYA, r)
    return m


def bayrak_cephe():
    """Cepheye asılı bayrak: duvardan çıkan kısa gönder, aşağı sarkan bayrak. Arka yüz y=0."""
    m = Model('bayrak_cephe', kap=160, golge=False, cephe=True)
    m.ekle(cubuk((0, 0, 0), (0, -1.15, 0.25), 0.018, 5), BOYA, ACIKGRI)
    for (b, r) in bayrak(1.2, dalga=0.03):
        dondur(b, math.pi / 2, 'Y')       # uzun kenar aşağı
        dondur(b, -math.pi / 2, 'Z')      # kısa kenar gönder boyunca (-Y)
        dondur(b, -0.21, 'X')             # gönderin eğimi
        tasi(b, 0, -0.12, 0.02)
        m.ekle(b, BOYA, r)
    return m


def iett_duragi():
    """İETT durak direği: kırmızı başlıklı durak levhası ve sefer çizelgesi."""
    m = Model('iett_duragi', kap=60, cap=0.12)
    m.ekle(silindir(0.045, 0.045, 3.0, 6), BOYA, ACIKGRI)
    m.ekle(silindir(0.14, 0.14, 0.04, 8, duz=True), BOYA, GRI)
    m.ekle(kutu(0.62, 0.05, 0.82, 0.36, 0, 2.15), BOYA, KIRMIZI)
    m.tabela(T_IETT, 0.58, 0.78, 0.36, -0.028, 2.56)
    m.tabela(T_IETT, 0.58, 0.78, 0.36, 0.028, 2.56, yon=math.pi)
    m.ekle(kutu(0.36, 0.04, 0.5, 0, -0.06, 1.25), BOYA, ACIKGRI)   # sefer çizelgesi
    return m


def dolmus_tabelasi():
    """Mavi D levhalı dolmuş / minibüs durağı direği."""
    m = Model('dolmus_tabelasi', kap=40, cap=0.1)
    m.ekle(silindir(0.04, 0.04, 2.9, 6), BOYA, ACIKGRI)
    m.ekle(kutu(0.6, 0.04, 0.6, 0, 0, 2.3), BOYA, MAVI)
    m.tabela(T_DOLMUS, 0.56, 0.56, 0, -0.022, 2.6)
    m.tabela(T_DOLMUS, 0.56, 0.56, 0, 0.022, 2.6, yon=math.pi)
    return m


def taksi_duragi():
    """Sarı taksi durağı kulübesi: camlı kabin, çatıda TAKSİ tabelası, önünde bank."""
    m = Model('taksi_duragi', kap=24, uzak=200, kutu_cap=(1.2, 0.9))
    m.ekle(kutu(2.3, 1.7, 0.9, 0, 0, 0), BOYA, SARI)
    m.ekle(kutu(2.2, 1.6, 1.15, 0, 0, 0.9), BOYA, (0.22, 0.28, 0.33))        # cam kuşağı
    m.ekle(kutu(2.0, 0.02, 0.95, 0, -0.81, 1.0), BOYA, ISIK, isik=True)
    for x in (-1.12, 1.12):
        for y in (-0.82, 0.82):
            m.ekle(kutu(0.07, 0.07, 1.15, x, y, 0.9), BOYA, SARI)
    m.ekle(kutu(2.6, 2.0, 0.12, 0, -0.05, 2.05), BOYA, SARI)
    m.ekle(kutu(1.5, 0.12, 0.42, 0, -0.6, 2.17), BOYA, SIYAH)
    m.tabela(T_TAKSI, 1.44, 0.38, 0, -0.665, 2.38)
    m.tabela(T_TAKSI, 1.44, 0.38, 0, -0.535, 2.38, yon=math.pi)
    m.ekle(kutu(0.9, 0.02, 2.0, 0.55, 0.86, 0.02), TAHTA, KOYUKAHVE)          # kapı
    m.nokta = [(0, -1.0, 1.9)]
    return m


def biletmatik():
    """İstanbulkart dolum makinesi (Biletmatik)."""
    m = Model('biletmatik', kap=40, kutu_cap=(0.5, 0.35))
    m.ekle(kutu(0.9, 0.6, 1.95, 0, 0, 0), BOYA, (0.12, 0.30, 0.58))
    m.ekle(kutu(0.94, 0.64, 0.1, 0, 0, 1.95), BOYA, ACIKGRI)
    m.ekle(kutu(0.5, 0.02, 0.36, -0.12, -0.31, 1.15), BOYA, ISIK, isik=True)   # ekran
    m.ekle(kutu(0.2, 0.03, 0.12, 0.28, -0.31, 1.2), BOYA, SARI)               # kart okuyucu
    m.ekle(kutu(0.5, 0.05, 0.1, -0.12, -0.31, 0.78), BOYA, KOYU)              # para girişi
    m.tabela(T_KART, 0.82, 0.34, 0, -0.305, 1.74)
    return m


def ispark_kulubesi():
    """İSPARK otopark görevlisi kulübesi."""
    m = Model('ispark_kulubesi', kap=24, kutu_cap=(0.75, 0.75))
    m.ekle(kutu(1.4, 1.4, 1.0, 0, 0, 0), BOYA, BEYAZ)
    m.ekle(kutu(1.34, 1.34, 1.0, 0, 0, 1.0), BOYA, (0.25, 0.32, 0.38))
    for x in (-0.67, 0.67):
        for y in (-0.67, 0.67):
            m.ekle(kutu(0.07, 0.07, 1.0, x, y, 1.0), BOYA, BEYAZ)
    m.ekle(kutu(1.6, 1.6, 0.1, 0, 0, 2.0), BOYA, MAVI)
    m.ekle(kutu(1.4, 0.03, 0.3, 0, -0.705, 0.55), BOYA, MAVI)
    m.tabela(T_ISPARK, 0.6, 0.6, 0, -0.725, 1.36)
    m.ekle(kutu(1.0, 0.08, 0.34, 0, -0.74, 2.1), BOYA, MAVI)
    return m


def yangin_muslugu():
    """Kırmızı yangın musluğu (hidrant)."""
    m = Model('yangin_muslugu', kap=80, golge=False, cap=0.15)
    m.ekle(torna([(0.13, 0), (0.13, 0.06), (0.085, 0.08), (0.085, 0.55), (0.11, 0.57), (0.11, 0.62), (0.07, 0.72), (0.0, 0.76)], 8), BOYA, KIRMIZI)
    m.ekle(yatay_silindir(0.045, 0.34, 6, 0, 0, 0.44, 'x'), BOYA, KIRMIZI)
    m.ekle(yatay_silindir(0.055, 0.12, 6, 0, -0.1, 0.36, 'y'), BOYA, KIRMIZI)
    for x in (-0.18, 0.18):
        m.ekle(yatay_silindir(0.05, 0.03, 6, x, 0, 0.44, 'x'), BOYA, ACIKGRI)
    return m


def ptt_kutusu():
    """Sarı PTT posta kutusu."""
    m = Model('ptt_kutusu', kap=40, golge=False, cap=0.2)
    m.ekle(silindir(0.05, 0.05, 0.85, 6), BOYA, KOYU)
    m.ekle(silindir(0.18, 0.18, 0.03, 8, duz=True), BOYA, KOYU)
    m.ekle(kutu(0.46, 0.34, 0.62, 0, 0, 0.85), BOYA, SARI)
    b = yatay_silindir(0.17, 0.46, 8, 0, 0, 1.47, 'x')
    m.ekle(b, BOYA, SARI)
    m.ekle(kutu(0.3, 0.02, 0.04, 0, -0.175, 1.32), BOYA, SIYAH)
    m.tabela(T_PTT, 0.36, 0.26, 0, -0.175, 1.08)
    return m


def atm():
    """Sokak ATM'si (yan yana üçü bir "ATM sırası" olur)."""
    m = Model('atm', kap=60, kutu_cap=(0.5, 0.45))
    m.ekle(kutu(0.95, 0.85, 2.15, 0, 0, 0), BOYA, ACIKGRI)
    m.ekle(kutu(1.0, 0.95, 0.3, 0, -0.03, 2.15), BOYA, BEYAZ)
    m.tabela(T_ATM, 0.96, 0.28, 0, -0.508, 2.3)
    m.ekle(kutu(0.5, 0.02, 0.38, 0, -0.43, 1.25), BOYA, ISIK, isik=True)
    b = kutu(0.6, 0.3, 0.05, 0, -0.5, 1.05)
    m.ekle(b, BOYA, KOYU)
    m.ekle(kutu(0.85, 0.2, 0.9, 0, -0.45, 0.1), BOYA, GRI)
    m.nokta = [(0, -0.7, 2.2)]
    return m


def ciceklik():
    """Belediyenin beton çiçekliği: mevsimlik çiçek dolu."""
    m = Model('ciceklik', kap=120, cap=0.55)
    m.ekle(torna([(0.38, 0), (0.42, 0.06), (0.6, 0.5), (0.62, 0.56), (0.55, 0.56)], 10, kapak=False), KUFEKI, (0.85, 0.85, 0.85), uv='silindir')
    m.ekle(silindir(0.55, 0.55, 0.02, 10, z=0.5, duz=True), BOYA, (0.25, 0.18, 0.12))
    m.ekle(torna([(0.56, 0.5), (0.42, 0.74), (0.0, 0.8)], 10, kapak=False), CICEK, uv='ust')
    return m


def lale_tarhi():
    """Kaldırım kenarı lale tarhı (nisan şenliği): alçak bordür içinde sıra sıra lale."""
    m = Model('lale_tarhi', kap=80, golge=False)
    m.ekle(kutu(3.0, 1.2, 0.16, 0, 0, 0), KUFEKI, (0.8, 0.8, 0.8))
    m.ekle(kutu(2.8, 1.0, 0.05, 0, 0, 0.16), BOYA, (0.22, 0.16, 0.1))
    renkler = [(0.92, 0.12, 0.14), (1.0, 0.8, 0.1), (0.95, 0.45, 0.65), (0.98, 0.95, 0.92), (0.6, 0.15, 0.6)]
    for i in range(9):
        for j in range(3):
            x, y = -1.25 + i * 0.31, -0.33 + j * 0.33
            m.ekle(kutu(0.025, 0.025, 0.24, x, y, 0.2), BOYA, YESIL)
            m.ekle(torna([(0.03, 0.44), (0.055, 0.5), (0.04, 0.58)], 5, x, y, 0, duz=True), BOYA, renkler[(i // 3 + j * 2) % 5])
    return m


def yeralti_cop():
    """Yeraltı çöp konteynerinin sokaktaki ağızları: üç paslanmaz çelik baba."""
    m = Model('yeralti_cop', kap=60, kutu_cap=(1.3, 0.45))
    m.ekle(kutu(2.9, 1.1, 0.06, 0, 0, 0), BOYA, GRI)
    for i, x in enumerate((-0.95, 0, 0.95)):
        m.ekle(silindir(0.3, 0.3, 0.95, 10, x, 0, 0.06), BOYA, (0.78, 0.8, 0.82), uv='silindir')
        m.ekle(torna([(0.32, 1.01), (0.2, 1.12), (0.0, 1.14)], 10, x, 0, 0), BOYA, (0.6, 0.62, 0.64))
        m.ekle(kutu(0.3, 0.04, 0.2, x, -0.3, 0.6), BOYA, (YESIL, MAVI, SARI)[i])
    return m


def polis_bariyeri():
    """Çevik kuvvet bariyeri: mavi-beyaz levhalı çelik demir parmaklık (Taksim, İstiklal)."""
    m = Model('polis_bariyeri', kap=120, kutu_cap=(1.25, 0.25))
    for z in (0.25, 1.08):
        m.ekle(yatay_silindir(0.02, 2.5, 5, 0, 0, z, 'x'), BOYA, ACIKGRI)
    for i in range(11):
        x = -1.25 + i * 0.25
        m.ekle(kutu(0.022, 0.022, 0.83, x, 0, 0.25), BOYA, ACIKGRI)
    for x in (-1.05, 1.05):
        m.ekle(kutu(0.04, 0.6, 0.04, x, 0, 0), BOYA, ACIKGRI)
        m.ekle(kutu(0.03, 0.03, 0.25, x, 0, 0), BOYA, ACIKGRI)
    m.ekle(kutu(1.2, 0.03, 0.36, 0, 0, 0.56), BOYA, BEYAZ)
    m.tabela(T_POLIS, 1.16, 0.34, 0, -0.018, 0.74)
    m.tabela(T_POLIS, 1.16, 0.34, 0, 0.018, 0.74, yon=math.pi)
    return m


def duba():
    """Turuncu trafik dubası."""
    m = Model('duba', kap=150, golge=False, cap=0.15)
    m.ekle(kutu(0.36, 0.36, 0.03, 0, 0, 0), BOYA, TURUNCU)
    m.ekle(torna([(0.14, 0.03), (0.1, 0.3)], 8, kapak=False), BOYA, TURUNCU)
    m.ekle(torna([(0.1, 0.3), (0.075, 0.45)], 8, kapak=False), BOYA, BEYAZ)
    m.ekle(torna([(0.075, 0.45), (0.03, 0.72), (0.0, 0.73)], 8, kapak=False), BOYA, TURUNCU)
    return m


def metro_totem():
    """Metro giriş totemi: direk üstünde ışıklı M küpü."""
    m = Model('metro_totem', kap=30, uzak=280, cap=0.2)
    m.ekle(kutu(0.3, 0.3, 4.6, 0, 0, 0), BOYA, (0.2, 0.22, 0.26))
    m.ekle(kutu(1.0, 1.0, 1.0, 0, 0, 4.6), BOYA, ISIK, isik=True)
    for k in range(4):
        a = k * math.pi / 2
        m.tabela(T_METRO, 0.98, 0.98, 0.505 * math.sin(a), -0.505 * math.cos(a), 5.1, yon=a)
    m.ekle(kutu(1.06, 1.06, 0.06, 0, 0, 5.6), BOYA, KOYU)
    m.nokta = [(0, 0, 5.1)]
    return m


def marmaray_totem():
    """Marmaray istasyon totemi: yüksek levha."""
    m = Model('marmaray_totem', kap=12, uzak=280, cap=0.3)
    m.ekle(kutu(1.5, 0.3, 5.5, 0, 0, 0), BOYA, (0.15, 0.17, 0.22))
    m.tabela(T_MARMARAY, 1.4, 1.4, 0, -0.155, 4.6)
    m.tabela(T_MARMARAY, 1.4, 1.4, 0, 0.155, 4.6, yon=math.pi)
    m.ekle(kutu(1.5, 0.32, 0.12, 0, 0, 3.7), BOYA, KIRMIZI)
    return m


def iskele_tabelasi():
    """Vapur iskelesi alınlığı: iki direk arasında ŞEHİR HATLARI levhası."""
    m = Model('iskele_tabelasi', kap=16, uzak=260)
    for x in (-2.6, 2.6):
        m.ekle(kutu(0.16, 0.16, 4.2, x, 0, 0), BOYA, BEYAZ)
    m.ekle(kutu(5.4, 0.12, 0.9, 0, 0, 3.3), BOYA, LACIVERT)
    m.tabela(T_SEHIRHATLARI, 5.2, 0.8, 0, -0.065, 3.75)
    m.tabela(T_SEHIRHATLARI, 5.2, 0.8, 0, 0.065, 3.75, yon=math.pi)
    return m


# ---------------------------------------------------------------- kahve, çay, oturma
def cay_masasi():
    """Çay ocağı takımı: alçak masa, tepside ince belli bardaklar, dört hasır tabure."""
    m = Model('cay_masasi', kap=260, golge=False, cap=0.55)
    m.ekle(kutu(0.5, 0.5, 0.03, 0, 0, 0.45), TAHTA, ACIKAHSAP)
    ayaklar(m, 0.46, 0.46, 0.45, 0.035, KAHVE)
    m.ekle(silindir(0.17, 0.17, 0.012, 10, 0, 0, 0.48, duz=True), BOYA, (0.8, 0.82, 0.84))
    for (x, y) in ((0.06, 0.05), (-0.07, 0.02), (0.0, -0.08)):
        cay_bardagi(m, x, y, 0.492)
    for (x, y) in ((0.52, 0.1), (-0.5, -0.12), (0.08, 0.55), (-0.1, -0.52)):
        tabure(m, x, y)
    return m


def kahve_masasi():
    """Kahvehane önü: kare ahşap masa, üç sandalye, masada tavla."""
    m = Model('kahve_masasi', kap=200, golge=False, cap=0.7)
    m.ekle(kutu(0.72, 0.72, 0.035, 0, 0, 0.72), TAHTA, KAHVE)
    ayaklar(m, 0.64, 0.64, 0.72, 0.045, KOYUKAHVE)
    m.ekle(kutu(0.44, 0.3, 0.03, 0, 0, 0.755), TAHTA, (0.5, 0.3, 0.16))       # tavla
    m.ekle(kutu(0.02, 0.3, 0.035, 0, 0, 0.755), TAHTA, KOYUKAHVE)
    cay_bardagi(m, 0.27, 0.22, 0.755)
    cay_bardagi(m, -0.26, -0.2, 0.755)
    sandalye(m, 0.0, -0.62, math.pi)
    sandalye(m, 0.0, 0.62, 0.0)
    sandalye(m, 0.64, 0.05, -math.pi / 2 + 0.3)
    return m


def kafe_masasi():
    """Kaldırım kafesi: yuvarlak bistro masası ve iki sandalye."""
    m = Model('kafe_masasi', kap=260, golge=False, cap=0.65)
    m.ekle(silindir(0.34, 0.34, 0.025, 10, 0, 0, 0.72, duz=True), BOYA, BEYAZ)
    m.ekle(silindir(0.03, 0.03, 0.7, 6, 0, 0, 0.02), BOYA, DOKME)
    m.ekle(silindir(0.2, 0.2, 0.02, 8, duz=True), BOYA, DOKME)
    sandalye(m, 0.58, 0.0, -math.pi / 2, renk=(0.2, 0.2, 0.22), hasir=False)
    sandalye(m, -0.58, 0.05, math.pi / 2, renk=(0.2, 0.2, 0.22), hasir=False)
    return m


def semsiye():
    """Kafe şemsiyesi (rengi örnekten gelir)."""
    m = Model('semsiye', kap=160, cap=0.1)
    semsiye_govde(m, 1.35, 2.55, renk=BEYAZ)
    return m


def bar_masasi():
    """Meyhane / bar sokağı: yüksek masa ve iki tabure (Nevizade, Kadıköy barlar sokağı)."""
    m = Model('bar_masasi', kap=200, golge=False, cap=0.5)
    m.ekle(silindir(0.3, 0.3, 0.03, 10, 0, 0, 1.05, duz=True), TAHTA, KOYUKAHVE)
    m.ekle(silindir(0.035, 0.035, 1.03, 6, 0, 0, 0.02), BOYA, DOKME)
    m.ekle(silindir(0.22, 0.22, 0.02, 8, duz=True), BOYA, DOKME)
    for i, (x, y) in enumerate(((0.5, 0.08), (-0.48, -0.1))):
        m.ekle(silindir(0.16, 0.16, 0.04, 8, x, y, 0.74, duz=True), TAHTA, ACIKAHSAP)
        for k in range(3):
            a = k * 2.094 + i
            m.ekle(cubuk((x + 0.06 * math.cos(a), y + 0.06 * math.sin(a), 0.74), (x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), 0), 0.014, 4), BOYA, DOKME)
    # masada iki bira bardağı
    for (x, y) in ((0.1, 0.05), (-0.08, -0.06)):
        m.ekle(silindir(0.03, 0.035, 0.13, 6, x, y, 1.08), BOYA, (0.9, 0.62, 0.12))
    return m


def nargile():
    """Nargile: renkli cam gövde, pirinç boru, lüle ve marpuç (Tophane)."""
    m = Model('nargile', kap=80, golge=False)
    m.ekle(torna([(0.09, 0), (0.12, 0.05), (0.13, 0.14), (0.05, 0.28), (0.035, 0.34)], 8), BOYA, (0.1, 0.35, 0.6))
    m.ekle(torna([(0.02, 0.34), (0.028, 0.5), (0.018, 0.68), (0.03, 0.7), (0.018, 0.74)], 6), BOYA, PIRINC)
    m.ekle(torna([(0.07, 0.74), (0.075, 0.76), (0.03, 0.78), (0.045, 0.86), (0.05, 0.9)], 8), BOYA, (0.75, 0.42, 0.25))
    pts = [(0.03, 0, 0.36), (0.2, -0.08, 0.3), (0.32, -0.2, 0.12), (0.42, -0.3, 0.05), (0.5, -0.2, 0.03)]
    for a, b in zip(pts, pts[1:]):
        m.ekle(cubuk(a, b, 0.012, 4), BOYA, BORDO)
    return m


# ---------------------------------------------------------------- sokak hayatı
def kasa_yigini():
    """Üst üste plastik sebze kasaları (pazar, manav, hal çevresi)."""
    m = Model('kasa_yigini', kap=220, golge=False, cap=0.45)
    renk = [MAVI, KIRMIZI, SARI, YESIL, (0.15, 0.15, 0.16)]
    yer = [(0, 0, 0, 0.0), (0, 0, 0.26, 0.08), (0.02, 0.01, 0.52, -0.05), (0.66, 0.05, 0, 0.2), (0.66, 0.05, 0.26, 0.1), (0.2, 0.5, 0, 1.4)]
    for i, (x, y, z, a) in enumerate(yer):
        b = kutu(0.6, 0.4, 0.24)
        dondur(b, a, 'Z')
        m.ekle(tasi(b, x, y, z), BOYA, renk[i % 5])
    b = kutu(0.56, 0.36, 0.02)
    dondur(b, -0.05, 'Z')
    m.ekle(tasi(b, 0.02, 0.01, 0.75), MANAV, uv='ust')
    b = kutu(0.56, 0.36, 0.02)
    dondur(b, 0.1, 'Z')
    m.ekle(tasi(b, 0.66, 0.05, 0.49), MANAV, uv='ust')
    return m


def tup_damacana():
    """Bakkal önü: mavi ve gri tüpler, mavi damacanalar."""
    m = Model('tup_damacana', kap=160, golge=False, cap=0.45)
    for (x, y, r) in ((0, 0, (0.1, 0.3, 0.7)), (0.34, 0.05, (0.62, 0.64, 0.66)), (0.15, 0.32, (0.1, 0.3, 0.7))):
        m.ekle(torna([(0.13, 0), (0.15, 0.04), (0.15, 0.42), (0.1, 0.52), (0.0, 0.54)], 8, x, y), BOYA, r)
        m.ekle(torna([(0.09, 0.5), (0.09, 0.6)], 8, x, y, kapak=False), BOYA, r)
        m.ekle(silindir(0.02, 0.02, 0.07, 5, x, y, 0.53), BOYA, PIRINC)
    for (x, y) in ((-0.36, 0.02), (-0.34, 0.34), (-0.62, 0.18)):
        m.ekle(torna([(0.13, 0), (0.135, 0.03), (0.135, 0.32), (0.05, 0.42), (0.03, 0.47), (0.0, 0.48)], 8, x, y), BOYA, (0.35, 0.62, 0.9))
    return m


def el_arabasi():
    """Hamalın iki tekerli el arabası: üstünde koliler (Eminönü, Tahtakale, Mahmutpaşa)."""
    m = Model('el_arabasi', kap=120, golge=False, cap=0.5)
    ac = -0.32
    for x in (-0.2, 0.2):
        b = kutu(0.035, 0.035, 1.35, x, 0, 0)
        dondur(b, ac, 'X')
        m.ekle(tasi(b, 0, 0.0, 0.1), BOYA, MAVI)
    for z in (0.35, 0.8, 1.25):
        b = kutu(0.44, 0.03, 0.03, 0, 0, z)
        dondur(b, ac, 'X')
        m.ekle(tasi(b, 0, 0, 0.1), BOYA, MAVI)
    m.ekle(kutu(0.46, 0.3, 0.03, 0, -0.14, 0.08), BOYA, MAVI)
    teker(m, -0.27, 0.05, 0.13, 0.05, 'x')
    teker(m, 0.27, 0.05, 0.13, 0.05, 'x')
    for i, (w, h, z) in enumerate(((0.42, 0.34, 0.12), (0.4, 0.3, 0.47), (0.36, 0.26, 0.78))):
        b = kutu(w, 0.3, h, 0, -0.17, z)
        dondur(b, ac * 0.5, 'X', (0, 0, 0.1))
        m.ekle(b, TAHTA, (0.72, 0.56, 0.36) if i != 1 else (0.66, 0.5, 0.32))
    return m


def cekcek():
    """Kâğıt toplayıcısının çekçeği: iki büyük teker, dev beyaz çuval."""
    m = Model('cekcek', kap=80, cap=0.8)
    m.ekle(kutu(1.1, 0.85, 0.05, 0, 0, 0.42), BOYA, KOYU)
    teker(m, 0.0, -0.46, 0.33, 0.05, 'y')
    teker(m, 0.0, 0.46, 0.33, 0.05, 'y')
    for y in (-0.38, 0.38):
        m.ekle(cubuk((0.5, y, 0.45), (1.75, y, 0.95), 0.02, 5), BOYA, KOYU)
    m.ekle(cubuk((1.75, -0.38, 0.95), (1.75, 0.38, 0.95), 0.02, 5), BOYA, KOYU)
    b = kutu(1.15, 0.95, 1.55, -0.02, 0, 0.47)
    for v in b.verts:
        if v.co.z > 1.9:
            v.co.x *= 0.82
            v.co.y *= 0.8
        elif v.co.z < 0.6:
            v.co.x *= 0.9
            v.co.y *= 0.88
    bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1], cuts=1)
    for v in b.verts:
        if 1.0 < v.co.z < 1.5:
            v.co.x *= 1.1
            v.co.y *= 1.1
    m.ekle(b, HASIR, (0.95, 0.95, 0.92))
    m.ekle(kutu(0.7, 0.5, 0.2, 0, 0, 2.0), TAHTA, (0.72, 0.56, 0.36))        # üstte ezilmiş koliler
    return m


def kedi():
    """Oturan sokak kedisi (rengi örnekten gelir: sarman, tekir, siyah, beyaz)."""
    m = Model('kedi', kap=260, golge=False)
    m.ekle(kure(0.11, 8, 5, 0, 0, 0, sz=1.25), BOYA, BEYAZ)                    # gövde
    m.ekle(kure(0.075, 8, 5, 0, -0.07, 0.24), BOYA, BEYAZ)                     # baş
    for x in (-0.045, 0.045):
        m.ekle(torna([(0.028, 0), (0.0, 0.06)], 4, x, -0.07, 0.37, duz=True), BOYA, (0.9, 0.9, 0.9))
        m.ekle(kutu(0.035, 0.05, 0.12, x * 1.1, -0.1, 0), BOYA, BEYAZ)         # ön ayaklar
    pts = [(0.0, 0.1, 0.03), (0.12, 0.14, 0.02), (0.2, 0.06, 0.02), (0.2, -0.04, 0.03)]
    for a, b in zip(pts, pts[1:]):
        m.ekle(cubuk(a, b, 0.018, 4), BOYA, (0.85, 0.85, 0.85))
    return m


def kedi_evi():
    """Belediyenin ahşap kedi evi, önünde mama ve su kabı."""
    m = Model('kedi_evi', kap=120, golge=False, cap=0.35)
    m.ekle(kutu(0.55, 0.45, 0.38, 0, 0, 0.06), TAHTA, ACIKAHSAP)
    m.ekle(kutu(0.5, 0.4, 0.06, 0, 0, 0), TAHTA, KAHVE)
    for s in (-1, 1):
        b = kutu(0.62, 0.34, 0.03)
        dondur(b, s * 0.6, 'X')
        m.ekle(tasi(b, 0, s * 0.13, 0.5), BOYA, KIREMIT)
    m.ekle(yatay_silindir(0.11, 0.012, 8, 0, -0.226, 0.22, 'y'), BOYA, SIYAH)   # giriş deliği
    for (x, r) in ((-0.2, (0.8, 0.2, 0.2)), (0.05, (0.2, 0.4, 0.8))):
        m.ekle(torna([(0.07, 0), (0.09, 0.05), (0.075, 0.05), (0.06, 0.012)], 8, x, -0.5), BOYA, r)
    return m


def kopek():
    """Yatan sokak köpeği (kulağı küpeli, kangal kırması)."""
    m = Model('kopek', kap=120, golge=False, cap=0.4)
    t = (0.80, 0.66, 0.46)
    b = kure(0.2, 8, 5, 0, 0, 0, sz=0.95)
    olcek(b, 2.2, 1.0, 1.0)
    m.ekle(b, BOYA, t)
    m.ekle(kure(0.12, 8, 5, 0.5, 0.02, 0.02, sz=0.9), BOYA, t)
    m.ekle(kutu(0.17, 0.11, 0.09, 0.66, 0.02, 0.03), BOYA, (0.3, 0.24, 0.2))   # burun
    for y in (-0.1, 0.14):
        m.ekle(kutu(0.06, 0.02, 0.09, 0.47, y, 0.17), BOYA, (0.4, 0.3, 0.2))   # kulak
        m.ekle(kutu(0.3, 0.07, 0.06, 0.55, y * 1.3, 0), BOYA, t)               # ön ayak
    m.ekle(kutu(0.02, 0.01, 0.03, 0.47, 0.155, 0.2), BOYA, SARI)               # kulak küpesi
    m.ekle(cubuk((-0.42, 0, 0.1), (-0.58, 0.2, 0.03), 0.03, 4), BOYA, t)
    return m


def marti():
    """Martı: babanın, korkuluğun, çatının üstünde durur."""
    m = Model('marti', kap=260, golge=False)
    b = kure(0.075, 8, 5, 0, 0, 0.1, sz=0.9)
    olcek(b, 1.0, 2.0, 1.0)
    m.ekle(b, BOYA, BEYAZ)
    m.ekle(kure(0.05, 6, 4, 0, -0.14, 0.23), BOYA, BEYAZ)
    m.ekle(cubuk((0, -0.18, 0.25), (0, -0.26, 0.235), 0.018, 4, r2=0.002), BOYA, (1.0, 0.75, 0.1))   # gaga
    for s in (-1, 1):
        b = kutu(0.02, 0.3, 0.09, s * 0.07, 0.06, 0.14)
        m.ekle(b, BOYA, (0.55, 0.57, 0.6))
        m.ekle(kutu(0.012, 0.012, 0.1, s * 0.03, 0, 0), BOYA, (1.0, 0.7, 0.15))
    m.ekle(kutu(0.05, 0.1, 0.02, 0, 0.2, 0.15), BOYA, SIYAH)                   # kuyruk ucu
    return m


def boyaci_sandigi():
    """Ayakkabı boyacısının pirinç sandığı: sıra sıra boya şişeleri, müşteri taburesi."""
    m = Model('boyaci_sandigi', kap=60, golge=False, cap=0.5)
    m.ekle(kutu(0.62, 0.3, 0.26, 0, 0, 0), BOYA, PIRINC)
    m.ekle(prizma([(-0.31, -0.15), (0.31, -0.15), (0.24, 0.15), (-0.24, 0.15)], 0.1, 0.26), BOYA, PIRINC)
    for i in range(6):
        x = -0.25 + i * 0.1
        m.ekle(torna([(0.03, 0.36), (0.032, 0.44), (0.012, 0.47), (0.02, 0.52), (0.0, 0.53)], 6, x, 0.05), BOYA, PIRINC)
    m.ekle(kutu(0.2, 0.1, 0.1, 0, -0.08, 0.36), BOYA, PIRINC)                  # ayak koyma yeri
    m.ekle(torna([(0.05, 0.46), (0.07, 0.48), (0.0, 0.5)], 6, 0, -0.08), BOYA, PIRINC)
    tabure(m, 0, 0.55, 0.3, 0.15)
    sandalye(m, 0, -0.75, math.pi)
    return m


def hamal_kufesi():
    """Hamalın sırt küfesi ve semeri (duvara dayalı)."""
    m = Model('hamal_kufesi', kap=60, golge=False, cap=0.35)
    m.ekle(torna([(0.16, 0), (0.24, 0.3), (0.3, 0.62), (0.27, 0.62), (0.2, 0.3), (0.13, 0.04)], 8, kapak=False), HASIR, uv='silindir')
    m.ekle(silindir(0.14, 0.14, 0.03, 8, duz=True), HASIR, uv='ust')
    b = kutu(0.36, 0.14, 0.5, 0.42, 0.05, 0)
    dondur(b, 0.2, 'Y', (0.42, 0, 0))
    m.ekle(b, HALI, uv='kutu')
    return m


# ---------------------------------------------------------------- seyyar satıcılar
def seyyar_araba(m, govde, cam_hucre, tabela_no, tente1, tente2, w=1.25):
    m.ekle(kutu(w, 0.66, 0.5, 0, 0, 0.45), BOYA, govde)
    m.ekle(kutu(w - 0.08, 0.6, 0.42, 0, 0, 0.95), cam_hucre)
    m.ekle(kutu(w + 0.02, 0.68, 0.04, 0, 0, 1.37), BOYA, govde)
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        for y in (-0.3, 0.3):
            m.ekle(kutu(0.03, 0.03, 0.62, x, y, 1.4), BOYA, ACIKGRI)
    tente(m, w + 0.35, 1.1, 2.08, 0.55, tente1, tente2, 0.12, 7)
    teker(m, -0.25, -0.36, 0.3, 0.05, 'y')
    teker(m, -0.25, 0.36, 0.3, 0.05, 'y')
    m.ekle(kutu(0.04, 0.04, 0.44, w / 2 + 0.02, 0, 0), BOYA, KOYU)
    m.ekle(kutu(0.5, 0.04, 0.04, w / 2 + 0.25, 0, 0.8), BOYA, KOYU)
    if tabela_no is not None:
        m.tabela(tabela_no, w - 0.1, 0.36, 0, -0.335, 0.7)
        m.tabela(tabela_no, w - 0.1, 0.36, 0, 0.335, 0.7, yon=math.pi)


def misir_arabasi():
    """Mısır ve kestane arabası: kırmızı gövde, camekânda közlenmiş mısır ve kestane."""
    m = Model('misir_arabasi', kap=40, cap=0.8)
    seyyar_araba(m, (0.78, 0.1, 0.08), KESTANE, T_MISIR, KIRMIZI, BEYAZ)
    m.ekle(torna([(0.16, 1.41), (0.2, 1.5), (0.0, 1.5)], 8, 0.35, 0), BOYA, KOYU)     # mangal
    m.ekle(silindir(0.19, 0.19, 0.01, 8, 0.35, 0, 1.5, duz=True), KESTANE, uv='ust')
    m.nokta = [(0, 0, 1.9)]
    return m


def midye_tezgahi():
    """Midye dolmacı: katlanır sehpa üstünde tepsi dolusu midye ve limon."""
    m = Model('midye_tezgahi', kap=40, golge=False, cap=0.5)
    for (a, b) in (((-0.3, -0.22, 0), (0.3, 0.22, 0.86)), ((0.3, -0.22, 0), (-0.3, 0.22, 0.86)), ((-0.3, 0.22, 0), (0.3, -0.22, 0.86)), ((0.3, 0.22, 0), (-0.3, -0.22, 0.86))):
        m.ekle(cubuk(a, b, 0.014, 4), BOYA, ACIKGRI)
    m.ekle(silindir(0.42, 0.42, 0.03, 12, 0, 0, 0.86, duz=True), BOYA, (0.78, 0.8, 0.82))
    m.ekle(torna([(0.4, 0.89), (0.26, 0.97), (0.0, 0.99)], 12, kapak=False), BOYA, (0.12, 0.1, 0.16))   # midye yığını
    for k in range(5):
        a = k * 1.3
        m.ekle(kure(0.035, 6, 4, 0.3 * math.cos(a), 0.3 * math.sin(a), 0.9, sz=0.9), BOYA, (1.0, 0.86, 0.15))
    m.tabela(T_MIDYE, 0.7, 0.24, 0, -0.43, 0.7)
    m.ekle(kutu(0.72, 0.02, 0.26, 0, -0.42, 0.57), BOYA, BEYAZ)
    return m


def cicekci():
    """Çiçekçi tezgâhı: kova kova çiçek, basamaklı sehpa, büyük şemsiye (Taksim, Kadıköy, Beşiktaş)."""
    m = Model('cicekci', kap=30, cap=1.2)
    for i, (z, y) in enumerate(((0.0, -0.5), (0.3, 0.0), (0.6, 0.5))):
        m.ekle(kutu(2.4, 0.5, 0.05, 0, y, z + 0.25), TAHTA, KOYUYESIL)
        for k in range(5):
            x = -0.96 + k * 0.48
            m.ekle(torna([(0.12, 0), (0.16, 0.3)], 8, x, y, z + 0.3, kapak=False), BOYA, (SIYAH, KOYUYESIL, (0.2, 0.2, 0.5))[(i + k) % 3])
            m.ekle(torna([(0.16, 0.3), (0.24, 0.52), (0.0, 0.62)], 8, x, y, z + 0.3, kapak=False), CICEK, uv='ust')
    for x in (-1.15, 1.15):
        m.ekle(kutu(0.05, 1.5, 0.85, x, 0, 0), TAHTA, KOYUYESIL)
    semsiye_govde(m, 1.7, 2.9, 0, 0.3, (0.2, 0.5, 0.3))
    return m


def salep_gugumu():
    """Salepçi / bozacı: pirinç güğüm, küçük el arabası."""
    m = Model('salep_gugumu', kap=30, golge=False, cap=0.5)
    m.ekle(kutu(0.8, 0.55, 0.5, 0, 0, 0.3), TAHTA, (0.5, 0.12, 0.1))
    teker(m, -0.15, -0.3, 0.22, 0.04, 'y')
    teker(m, -0.15, 0.3, 0.22, 0.04, 'y')
    m.ekle(kutu(0.035, 0.035, 0.3, 0.36, 0, 0), BOYA, KOYU)
    m.ekle(torna([(0.15, 0.8), (0.2, 0.86), (0.22, 1.1), (0.12, 1.3), (0.1, 1.38), (0.14, 1.42), (0.05, 1.5), (0.03, 1.58), (0.0, 1.6)], 10, -0.1, 0), BOYA, PIRINC)
    m.ekle(cubuk((0.1, 0, 1.0), (0.28, 0, 0.95), 0.015, 4), BOYA, PIRINC)     # musluk
    for k in range(4):
        m.ekle(torna([(0.03, 0.8), (0.035, 0.88)], 6, 0.26, -0.18 + k * 0.12, 0), BOYA, BEYAZ)
    return m


def dondurmaci():
    """Maraş dondurmacısı tezgâhı: oymalı kırmızı-yaldız tezgâh, bakır kapaklı kazanlar, çıngırak ve uzun kaşık."""
    m = Model('dondurmaci', kap=20, cap=1.0)
    m.ekle(kutu(1.8, 0.8, 1.0, 0, 0, 0), BOYA, (0.6, 0.08, 0.08))
    m.ekle(kutu(1.9, 0.9, 0.06, 0, 0, 1.0), BOYA, PIRINC)
    m.ekle(kutu(1.84, 0.02, 0.5, 0, -0.41, 0.3), HALI)
    for k in range(4):
        x = -0.6 + k * 0.4
        m.ekle(torna([(0.15, 1.06), (0.15, 1.1), (0.04, 1.22), (0.05, 1.27), (0.0, 1.29)], 8, x, 0), BOYA, BAKIR)
    for x in (-0.9, 0.9):
        m.ekle(kutu(0.05, 0.05, 1.25, x, -0.4, 1.06), BOYA, PIRINC)
    m.ekle(kutu(2.0, 0.5, 0.3, 0, -0.3, 2.3), BOYA, (0.6, 0.08, 0.08))
    m.ekle(kutu(2.04, 0.02, 0.1, 0, -0.56, 2.26), BOYA, PIRINC)
    m.ekle(cubuk((0.3, 0.1, 1.2), (0.75, 0.3, 2.1), 0.015, 4), BOYA, ACIKGRI)   # uzun kaşık
    for k in range(3):
        m.ekle(torna([(0.0, 2.1), (0.05, 2.18), (0.03, 2.26)], 6, -0.5 + k * 0.5, -0.5, 0), BOYA, PIRINC)   # çıngıraklar
    m.nokta = [(0, -0.6, 2.2)]
    return m


MODELLER = [bayrak_diregi, bayrak_cephe, iett_duragi, dolmus_tabelasi, taksi_duragi, biletmatik, ispark_kulubesi,
            yangin_muslugu, ptt_kutusu, atm, ciceklik, lale_tarhi, yeralti_cop, polis_bariyeri, duba, metro_totem,
            marmaray_totem, iskele_tabelasi, cay_masasi, kahve_masasi, kafe_masasi, semsiye, bar_masasi, nargile,
            kasa_yigini, tup_damacana, el_arabasi, cekcek, kedi, kedi_evi, kopek, marti, boyaci_sandigi, hamal_kufesi,
            misir_arabasi, midye_tezgahi, cicekci, salep_gugumu, dondurmaci]
