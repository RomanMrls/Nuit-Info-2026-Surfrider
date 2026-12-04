#!/usr/bin/env python3
"""Régénère la page autonome ../index.html à partir de index-source.html.

Utilisation (Python 3, aucune installation) :
    python assembler.py
À lancer après avoir modifié index-source.html, ../surf-core.js, ../surf-rules.js,
../spots.js ou ../spots-infos.js. Copie ensuite ../index.html vers
../../OUVRIR-METEO-SURF.html si tu utilises ce raccourci.
"""
import base64
import os
import re
import sys

# Remplace <body> : ajoute message si JavaScript est coupé + affichage des erreurs à l'écran.
BLOC_ERREURS = '''<body>
  <noscript><p style="padding:20px;font-size:18px">⚠️ JavaScript est désactivé : active-le ou ouvre ce fichier avec Chrome, Edge ou Firefox.</p></noscript>
  <script>
    window.addEventListener('error', function (e) {
      var box = document.getElementById('fatal');
      if (!box) { box = document.createElement('div'); box.id = 'fatal'; box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:9999;background:#fef2f2;color:#991b1b;border:1px solid #fecaca;border-radius:8px;padding:10px;font:14px system-ui'; document.body.appendChild(box); }
      box.textContent = '❌ Erreur : ' + (e.message || 'inconnue') + ' — fais une capture d\\'écran et envoie-la.';
    });
  </script>
'''


def lire(chemin):
    with open(chemin, encoding='utf-8') as f:
        return f.read()


def image_base64(chemin):
    with open(chemin, 'rb') as f:
        return base64.b64encode(f.read()).decode()


def assembler(ici=os.path.dirname(os.path.abspath(__file__))):
    """Assemble la page autonome dans le dossier parent de `ici` et renvoie son chemin."""
    haut = os.path.dirname(ici)
    leaflet = os.path.join(ici, 'vendor', 'leaflet')
    src = lire(os.path.join(ici, 'index-source.html'))
    css = lire(os.path.join(leaflet, 'leaflet.css'))
    css = re.sub(r'url\(images/([\w\-]+\.png)\)', lambda m: 'url(data:image/png;base64,' + image_base64(os.path.join(leaflet, 'images', m.group(1))) + ')', css)
    morceaux = {
        '<link rel="stylesheet" href="vendor/leaflet/leaflet.css" />': '<style>/* Leaflet 1.9.4 (BSD-2) */\n' + css + '\n</style>',
        '<script src="vendor/leaflet/leaflet.js"></script>': '<script>/* Leaflet 1.9.4 (BSD-2) */\n' + lire(os.path.join(leaflet, 'leaflet.js')) + '\n</script>',
    }
    for f in ['spots.js', 'spots-infos.js', 'surf-core.js', 'surf-rules.js']:
        code = lire(os.path.join(haut, f))
        if '</script' in code.lower():
            sys.exit(f'{f} contient "</script" : impossible de l\'inclure tel quel.')
        morceaux[f'<script src="../{f}"></script>'] = '<script>\n' + code + '\n</script>'
    for a, b in morceaux.items():
        if src.count(a) != 1:
            sys.exit(f'Balise introuvable ou en double dans index-source.html : {a}')
        src = src.replace(a, b)
    src = src.replace('<body>\n', BLOC_ERREURS, 1)
    sortie = os.path.join(haut, 'index.html')
    with open(sortie, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK : index.html régénéré (%d Ko)' % (len(src) // 1024))
    return sortie


if __name__ == '__main__':
    assembler()
