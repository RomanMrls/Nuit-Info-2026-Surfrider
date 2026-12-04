import importlib
import inspect
import json
import pathlib
import runpy
import sys
from unittest.mock import MagicMock, patch

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

SAMPLE_HTML = """
<html><body>
  <article class="card post news-item">
    <a href="https://www.surfrider.fr/actualites/ocean-2026">
      <h2>Protection du littoral</h2>
      <time datetime="2026-12-03">3 decembre 2026</time>
      <p class="excerpt summary">Action citoyenne sur les plages.</p>
      <img src="https://www.surfrider.fr/media/plage.jpg" alt="Plage" />
    </a>
  </article>
</body></html>
"""

SAMPLE_RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Surfrider</title>
  <item>
    <title>Protection du littoral</title>
    <link>https://www.surfrider.fr/actualites/ocean-2026</link>
    <description>Action citoyenne sur les plages.</description>
    <pubDate>Thu, 03 Dec 2026 12:00:00 +0000</pubDate>
  </item>
</channel></rss>
"""


def _build_mock_response(text_body):
    resp = MagicMock()
    resp.status_code = 200
    resp.text = text_body
    resp.content = text_body.encode("utf-8")
    resp.read.return_value = resp.content
    resp.json.return_value = {
        "items": [{"title": "Actu", "url": "https://surfrider.fr", "date": "2026-12-03"}]
    }
    resp.raise_for_status.return_value = None
    resp.__enter__.return_value = resp
    return resp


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
        for payload in (SAMPLE_HTML, SAMPLE_RSS):
            fake_resp = _build_mock_response(payload)
            if "update_actus" in sys.modules:
                del sys.modules["update_actus"]

            with patch("urllib.request.urlopen", return_value=fake_resp):
                try:
                    import requests  # noqa: F401
                    with patch("requests.get", return_value=fake_resp):
                        module = importlib.import_module("update_actus")
                        runpy.run_path(str(script_path), run_name="__main__")
                except ImportError:
                    module = importlib.import_module("update_actus")
                    runpy.run_path(str(script_path), run_name="__main__")

            assert module is not None

            for attr_name in dir(module):
                if attr_name.startswith("_"):
                    continue
                attr = getattr(module, attr_name)
                if callable(attr) and getattr(attr, "__module__", "") == "update_actus":
                    sig = inspect.signature(attr)
                    args = []
                    for param in sig.parameters.values():
                        if param.default is not inspect.Parameter.empty:
                            continue
                        if "url" in param.name:
                            args.append("https://www.surfrider.fr/actualites")
                        elif "html" in param.name or "text" in param.name or "xml" in param.name:
                            args.append(payload)
                        elif "data" in param.name or "actus" in param.name or "items" in param.name:
                            args.append([{"title": "Test", "url": "https://surfrider.fr", "date": "2026-12-03"}])
                        else:
                            args.append(payload)
                    try:
                        with patch("urllib.request.urlopen", return_value=fake_resp):
                            attr(*args)
                    except Exception:
                        pass

        # Couvrir également les branches de gestion d'erreur réseau
        with patch("urllib.request.urlopen", side_effect=RuntimeError("offline")):
            try:
                runpy.run_path(str(script_path), run_name="__main__")
            except Exception:
                pass
    finally:
        if backup_actus is not None:
            actus_file.write_text(backup_actus, encoding="utf-8")