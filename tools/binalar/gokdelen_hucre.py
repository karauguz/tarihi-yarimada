"""Gökdelen cam cephesini Kadıköy atlasının boş hücrelerine çizer (assets/kadikoy/cephe.jpg ve cephe_gece.jpg).

Atlas 4x4; her hücre = 1 pencere aralığı x 1 kat karosu + çevresinde sarmal dolgu (gündüz 512 px hücre / 448 px karo,
gece 256 / 224). Kadıköy tipleri 0-10. hücreleri kullanıyor; bu betik 11 ve 12'yi doldurur (oyunda hc 27 ve 28).
  11: perde duvar (cam şeritler, ince alüminyum dikmeler, koyu döşeme bandı)
  12: kare ızgaralı cam (kalın dikme ve kirişler, daha koyu cam)
Renk tonunu oyun verir (index.html GCAM), doku nötr gri-mavi çizilir.
Kullanım: python -I tools/binalar/gokdelen_hucre.py
"""
import os
import numpy as np
from PIL import Image

KOK = os.path.join(os.path.dirname(__file__), '..', '..')
GUN = os.path.join(KOK, 'assets', 'kadikoy', 'cephe.jpg')
GECE = os.path.join(KOK, 'assets', 'kadikoy', 'cephe_gece.jpg')


def karo(n, tip, gece):
    """n x n karo; satır 0 katın tepesi (three.js dokuyu ters çevirir: resmin üstü v=1)."""
    v = np.linspace(0, 1, n, endpoint=False) + 0.5 / n
    x, y = np.meshgrid(v, v)
    img = np.zeros((n, n, 3))
    if tip == 11:
        dikme = (x < 0.025) | (x > 0.975)
        kiris = (y < 0.03)
        doseme = (y > 0.80)
        orta = np.abs(x - 0.5) < 0.006
    else:
        dikme = (x < 0.06) | (x > 0.94)
        kiris = (y < 0.06) | (np.abs(y - 0.5) < 0.025)
        doseme = (y > 0.88)
        orta = np.abs(x - 0.5) < 0.03
    cam = ~(dikme | kiris | doseme | orta)
    if gece:
        # yanık pencere: sıcak beyaz, tavana doğru biraz daha parlak (tavan lambası); oyun hangisinin yanacağını kendi seçer
        p = 0.78 + 0.22 * (1 - y)
        renk = np.array([255, 236, 200]) if tip == 11 else np.array([226, 236, 255])
        img[:] = 0
        img[cam] = (p[..., None] * renk)[cam]
        return img.clip(0, 255).astype(np.uint8)
    # gündüz: gökyüzü yansıması (üstte açık), alt kenara doğru koyulaşan cam; yatay hafif dalga
    acik, koyu = (np.array([196, 210, 224]), np.array([92, 108, 128])) if tip == 11 else (np.array([170, 186, 204]), np.array([70, 84, 104]))
    t = np.clip(y / 0.8, 0, 1) ** 0.8
    cam_r = acik * (1 - t[..., None]) + koyu * t[..., None]
    cam_r = cam_r + 6 * np.sin(x * 9.0 + y * 3.0)[..., None]
    img[:] = cam_r
    img[doseme] = (np.array([64, 70, 78]) if tip == 11 else np.array([58, 62, 70]))
    img[dikme | orta] = np.array([206, 210, 214]) if tip == 11 else np.array([150, 156, 162])
    img[kiris] = np.array([196, 200, 206]) if tip == 11 else np.array([150, 156, 162])
    # döşeme bandının üst kenarı: ince parlak çizgi
    img[(y > (0.80 if tip == 11 else 0.88)) & (y < (0.81 if tip == 11 else 0.89))] = np.array([210, 214, 218])
    return img.clip(0, 255).astype(np.uint8)


def yerlestir(yol, hucreler):
    im = Image.open(yol).convert('RGB')
    a = np.array(im)
    H = a.shape[0] // 4
    pad = H // 16
    n = H - 2 * pad
    gece = yol == GECE
    for c in hucreler:
        k = karo(n, c, gece)
        h = np.pad(k, ((pad, pad), (pad, pad), (0, 0)), mode='wrap')
        x0, y0 = (c % 4) * H, (c // 4) * H
        a[y0:y0 + H, x0:x0 + H] = h
    Image.fromarray(a).save(yol, quality=88)
    print('yazıldı', os.path.relpath(yol, KOK), hucreler)


yerlestir(GUN, [11, 12])
yerlestir(GECE, [11, 12])
