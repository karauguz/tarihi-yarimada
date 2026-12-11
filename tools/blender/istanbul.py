"""İstanbul propları: semtlere özgü nesneler, sokak hayatı ve meydan anıtları.

Blender'ı arayüzsüz çalıştırır; modeller ist_sokak.py (şehrin her yerinde), ist_semt.py (çarşı, kıyı, eski mahalle,
cami çevresi) ve ist_anit.py (eşsiz anıtlar) dosyalarında bmesh ile kurulur, hepsi tek atlası (assets/istanbul.jpg)
paylaşır ve donati.py ile aynı biçimde JSON'a yazılır (köşe rengi ve tabela grubu eklenmiş hâliyle).

  "C:\\Program Files\\Blender Foundation\\Blender 3.3\\blender.exe" -b -P tools/blender/istanbul.py -- assets/istanbul.json

Önizleme (oyunu açmadan): blender -b -P tools/blender/ist_onizle.py -- assets/istanbul.json <klasör>
Oyunda: donati.js modelleri çizer, semtler.js yerleştirir. Liste ve araştırma: docs/istanbul-proplari.md.
"""
import importlib, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ist_ortak import yaz  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
cikti = argv[0] if argv else 'assets/istanbul.json'
modeller = []
for ad in ('ist_sokak', 'ist_semt', 'ist_anit'):
    try:
        mod = importlib.import_module(ad)
    except ModuleNotFoundError as e:
        if e.name != ad:
            raise
        print('ATLANDI', ad)
        continue
    for f in mod.MODELLER:
        modeller.append(f())
yaz(modeller, cikti)
