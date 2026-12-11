"""Kalıcı yapı kimliği eşleştirme kurallarının birim testleri.  Çalıştırma:  python -I tools/kimlik/test_eslestir.py
Her senaryo küçük kare binalarla OSM'de olabilecek bir değişikliği taklit eder."""
import os, sys
try: sys.stdout.reconfigure(encoding="utf-8")
except Exception: pass
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import eslestir as E

def kare(x, y, w=20, h=None):
    h = h or w
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]

def kur(binalar):
    """İlk kurulum: [(kaynak, taban)] → (yid listesi, kayıt defteri, geo)"""
    yid, defter, _ = E.eslestir([], {}, [{'kaynak': k, 'p': p, 'tur': 'yes'} for k, p in binalar])
    return yid, defter, {y: p for y, (_, p) in zip(yid, binalar)}

def yeniden(defter, geo, binalar):
    return E.eslestir(defter, geo, [{'kaynak': k, 'p': p, 'tur': 'yes'} for k, p in binalar])

basarisiz = 0
def dene(ad, kosul, ayrinti=''):
    global basarisiz
    print(('  ok  ' if kosul else '  HATA ') + ad + ('' if kosul else '  ' + str(ayrinti)))
    if not kosul: basarisiz += 1

A, B_, C = kare(0, 0), kare(100, 0), kare(200, 0)
yid, defter, geo = kur([('w1#0', A), ('w2#0', B_), ('w3#0', C)])
dene('ilk kurulum sırayla 1..n verir', yid == [1, 2, 3], yid)

y2, d2, r = yeniden(defter, geo, [('w1#0', A), ('w2#0', B_), ('w3#0', C)])
dene('değişmeyen harita aynı yid\'leri verir', y2 == [1, 2, 3] and r['ayni_kaynak'] == 3, (y2, r))

y2, d2, r = yeniden(defter, geo, [('w3#0', C), ('w1#0', A), ('w2#0', B_)])
dene('sıra değişse de yid binayı izler', y2 == [3, 1, 2], y2)

y2, d2, r = yeniden(defter, geo, [('w1#0', kare(1, 1)), ('w2#0', B_), ('w3#0', C)])
dene('aynı kaynak, taban biraz düzeltilmiş → aynı yid', y2[0] == 1, y2)

y2, d2, r = yeniden(defter, geo, [('w99#0', kare(0.5, 0.3)), ('w2#0', B_), ('w3#0', C)])
dene('OSM\'de silinip yeniden çizilmiş (yeni kaynak) → aynı yid', y2[0] == 1 and r['yeniden_cizim'] == 1, (y2, r))
dene('kaynak geçmişi tutulur (yeni önde, eski arkada)', d2[0]['kaynak'] == ['w99#0', 'w1#0'], d2[0]['kaynak'])

y2, d2, r = yeniden(defter, geo, [('w2#0', B_), ('w3#0', C)])
dene('silinen sahipsiz yapı emekli olur, satırı kalır', d2[0]['durum'] == 'emekli' and len(d2) == 3 and y2 == [2, 3], (d2[0], y2))
y3, d3, r = yeniden(d2, {2: B_, 3: C}, [('w2#0', B_), ('w3#0', C), ('w4#0', kare(300, 0))])
dene('yid yeniden kullanılmaz: yeni yapı 4 alır (emekli 1 boşta kalır)', y3 == [2, 3, 4] and d3[0]['durum'] == 'emekli', (y3, d3[0]))

sahipli = [dict(r) for r in defter]; sahipli[0]['sahipli'] = True
try:
    yeniden(sahipli, geo, [('w2#0', B_), ('w3#0', C)]); dene('sahipli yapı silinince HATA', False, 'hata atılmadı')
except E.KimlikHatasi as e:
    dene('sahipli yapı silinince HATA (derleme durur)', '1' in str(e))

parca1, parca2 = kare(0, 0, 20, 12), kare(0, 12, 20, 8)
y2, d2, r = yeniden(defter, geo, [('w10#0', parca1), ('w11#0', parca2), ('w2#0', B_), ('w3#0', C)])
dene('bölünme: büyük parça eski yid\'i alır, küçüğü yeni', y2[0] == 1 and y2[1] == 4 and r['bolunme'] == 1, (y2, r))
y2, d2, r = yeniden(sahipli, geo, [('w10#0', parca1), ('w11#0', parca2), ('w2#0', B_), ('w3#0', C)])
dene('sahipli yapı bölünürse incelemeye düşer', d2[0]['durum'] == 'inceleme' and 1 in r['inceleme'], (d2[0], r))

yan1, yan2 = kare(0, 0, 20), kare(20, 0, 12, 20)
yid, defter, geo = kur([('w1#0', yan1), ('w2#0', yan2)])
y2, d2, r = yeniden(defter, geo, [('w50#0', kare(0, 0, 32, 20))])
dene('birleşme: büyük eski yid kalır, küçüğü emekli', y2 == [1] and d2[1]['durum'] == 'emekli' and r['birlesme'] == 1, (y2, d2, r))
sah = [dict(r) for r in defter]; sah[1]['sahipli'] = True
y2, d2, r = yeniden(sah, geo, [('w50#0', kare(0, 0, 32, 20))])
dene('birleşmede sahipli küçük yapı emekli olmaz, incelemeye düşer', d2[1]['durum'] == 'inceleme', d2[1])

yid, defter, geo = kur([('w1#0', kare(0, 0, 10))])
y2, d2, r = yeniden(defter, geo, [('w1#0', kare(40, 0, 10))])
dene('aynı kaynak ama 40 m uzağa taşınmış → yeni yid (başka bina)', y2 == [2] and d2[0]['durum'] == 'emekli', (y2, d2))

yid, defter, geo = kur([('w1#0', kare(0, 0, 10))])
y2, d2, r = yeniden(defter, geo, [('w7#0', kare(0, 0, 60))])
dene('küçük bina büyük yeni yapının içinde kalırsa (tek eski): eşleşme sayılmaz', y2 == [2] and d2[0]['durum'] == 'emekli', (y2, d2, r))

import tempfile
with tempfile.TemporaryDirectory() as t:
    f = os.path.join(t, 'k.tsv'); E.yaz(f, d3)
    dene('kayıt defteri yaz/oku gidiş-dönüş', E.oku(f) == d3)
    open(f, 'w', encoding='utf-8').write('\t'.join(E.BASLIK) + '\n' + '2\taktif\t0\tw1#0\t0\t0\t1\tyes\n')
    try: E.oku(f); dene('silinmiş satır yakalanır', False)
    except E.KimlikHatasi: dene('silinmiş satır (yid boşluğu) yakalanır', True)

print(f'eşleştirme testleri: {"geçti" if not basarisiz else str(basarisiz) + " başarısız"}')
sys.exit(1 if basarisiz else 0)
