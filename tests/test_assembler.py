"""Tests du script qui assemble la page autonome Météo Surf (meteo-surf/source/assembler.py)."""
import importlib.util
import pathlib
import shutil

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
METEO = ROOT / "meteo-surf"

_spec = importlib.util.spec_from_file_location("assembler", METEO / "source" / "assembler.py")
assembler = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(assembler)


def _copie_meteo(tmp_path):
    dest = tmp_path / "meteo-surf"
    shutil.copytree(METEO, dest, ignore=shutil.ignore_patterns("index.html"))
    return dest


def test_assemble_une_page_autonome(tmp_path, capsys):
    dest = _copie_meteo(tmp_path)
    sortie = assembler.assembler(str(dest / "source"))
    page = pathlib.Path(sortie).read_text(encoding="utf-8")
    assert sortie == str(dest / "index.html")
    assert "Leaflet 1.9.4" in page
    assert '<script src="../surf-core.js"></script>' not in page
    assert "data:image/png;base64," in page
    assert "SurfCore" in page and "SURF_SPOTS" in page
    assert page.count("<body>") == 1 and "<noscript>" in page
    assert "régénéré" in capsys.readouterr().out


def test_refuse_un_gabarit_incomplet(tmp_path):
    dest = _copie_meteo(tmp_path)
    gabarit = dest / "source" / "index-source.html"
    gabarit.write_text(gabarit.read_text(encoding="utf-8").replace('<script src="../spots.js"></script>', ""), encoding="utf-8")
    with pytest.raises(SystemExit) as err:
        assembler.assembler(str(dest / "source"))
    assert "spots.js" in str(err.value)


def test_refuse_un_script_qui_fermerait_la_balise(tmp_path):
    dest = _copie_meteo(tmp_path)
    (dest / "spots-infos.js").write_text('window.SPOT_INFOS = "</script>";', encoding="utf-8")
    with pytest.raises(SystemExit) as err:
        assembler.assembler(str(dest / "source"))
    assert "spots-infos.js" in str(err.value)
