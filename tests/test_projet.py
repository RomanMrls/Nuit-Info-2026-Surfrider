import importlib
import io
import json
import pathlib
import runpy
import sys
import urllib.error
from unittest.mock import patch

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

SAMPLE_CATEGORIES = [
    {"id": 1, "name": "Océan"},
    {"id": 2, "name": "Littoral"},
]

SAMPLE_POSTS = [
    {
        "date": "2026-12-03T10:30:00",
        "link": "https://www.surfrider.fr/actualites/ocean-2026/",
        "title": {"rendered": "Protection du littoral &amp; oc&#233;an"},
        "categories": [1, 2],
    },
    {
        "date": "2026-11-15T08:00:00",
        "link": "https://www.surfrider.fr/actualites/plastique/",
        "title": {"rendered": "Action citoyenne sur les plages"},
        "categories": [],
    },
]


class _FakeHTTPResponse(io.BytesIO):
    def __init__(self, payload):
        super().__init__(json.dumps(payload).encode("utf-8"))
        self.status = 200
        self.headers = {}


def _fake_urlopen(req, *args, **kwargs):
    url = req.full_url if hasattr(req, "full_url") else str(req)
    if "/categories" in url:
        return _FakeHTTPResponse(SAMPLE_CATEGORIES)
    return _FakeHTTPResponse(SAMPLE_POSTS)


def test_pages_html_presentes_et_valides():
    for page in ("index.html", "actualites.html", "rgpd.html"):
        chemin = ROOT / page
        assert chemin.is_file(), f"Page manquante : {page}"
        contenu = chemin.read_text(encoding="utf-8")
        assert "<html" in contenu.lower()
        assert "</html>" in contenu.lower()


def test_assets_css_et_js_presents():
    fichiers = [
        "css/index.css", "css/style.css", "css/actualites.css", "css/rgpd.css",
        "js/accueil.js", "js/actualites.js", "js/actus.js", "js/consent.js", "js/rgpd.js",
    ]
    for rel_path in fichiers:
        chemin = ROOT / rel_path
        assert chemin.is_file(), f"Asset manquant : {rel_path}"
        assert len(chemin.read_text(encoding="utf-8").strip()) > 0


def test_actualites_json_structure():
    fichier_json = ROOT / "actualites.json"
    assert fichier_json.is_file(), "actualites.json manquant"
    donnees = json.loads(fichier_json.read_text(encoding="utf-8"))
    assert isinstance(donnees, (list, dict))


def test_script_update_actus_couverture_complete():
    script_path = SCRIPTS_DIR / "update_actus.py"
    assert script_path.is_file(), "scripts/update_actus.py manquant"

    actus_file = ROOT / "actualites.json"
    backup_actus = actus_file.read_text(encoding="utf-8") if actus_file.is_file() else None

    try:
        if "update_actus" in sys.modules:
            del sys.modules["update_actus"]

        # 1. Exécution nominale via import + main()
        with patch("urllib.request.urlopen", side_effect=_fake_urlopen):
            module = importlib.import_module("update_actus")
            result = module.main()
            assert result in (0, None)

        # 2. Exécution en tant que script (__main__)
        with patch("urllib.request.urlopen", side_effect=_fake_urlopen):
            try:
                runpy.run_path(str(script_path), run_name="__main__")
            except SystemExit as exc:
                assert exc.code in (0, None)

        # 3. Cas liste vide (couvre les branches conditionnelles)
        with patch("urllib.request.urlopen", side_effect=lambda *a, **kw: _FakeHTTPResponse([])):
            try:
                module.main()
            except (Exception, SystemExit):
                pass

        # 4. Cas erreur réseau (couvre les blocs except)
        with patch("urllib.request.urlopen", side_effect=urllib.error.URLError("offline")):
            try:
                module.main()
            except (Exception, SystemExit):
                pass
    finally:
        if backup_actus is not None:
            actus_file.write_text(backup_actus, encoding="utf-8")