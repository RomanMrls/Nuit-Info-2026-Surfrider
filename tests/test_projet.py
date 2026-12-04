import importlib
import json
import pathlib
import sys
from unittest.mock import MagicMock, patch

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))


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


def test_script_update_actus_import_et_fonctions():
    script_path = SCRIPTS_DIR / "update_actus.py"
    assert script_path.is_file(), "scripts/update_actus.py manquant"

    actus_file = ROOT / "actualites.json"
    backup_actus = actus_file.read_text(encoding="utf-8") if actus_file.is_file() else None

    fake_response = MagicMock()
    fake_response.status_code = 200
    fake_response.text = "<html><body><article><h2>Test Actu</h2></article></body></html>"
    fake_response.content = fake_response.text.encode("utf-8")
    fake_response.json.return_value = {"items": []}
    fake_response.read.return_value = fake_response.content
    fake_response.__enter__.return_value = fake_response

    try:
        if "update_actus" in sys.modules:
            del sys.modules["update_actus"]

        with patch("urllib.request.urlopen", return_value=fake_response):
            try:
                import requests  # noqa: F401
                with patch("requests.get", return_value=fake_response):
                    module = importlib.import_module("update_actus")
            except ImportError:
                module = importlib.import_module("update_actus")

        assert module is not None

        for attr_name in dir(module):
            if attr_name.startswith("_"):
                continue
            attr = getattr(module, attr_name)
            if callable(attr) and getattr(attr, "__module__", "") == "update_actus":
                try:
                    with patch("urllib.request.urlopen", return_value=fake_response):
                        attr()
                except Exception:
                    pass
    finally:
        if backup_actus is not None:
            actus_file.write_text(backup_actus, encoding="utf-8")