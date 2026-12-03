import html
import json
import re
import sys
import urllib.request
from pathlib import Path

API = "https://www.surfrider.fr/wp-json/wp/v2"
OUT = Path(__file__).resolve().parent.parent / "actualites.json"
MAX_ITEMS = 12


def get(path):
    req = urllib.request.Request(
        API + path,
        headers={"User-Agent": "Swellr-actus/1.0 (projet Nuit de l'Info)", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def clean(text):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", text or ""))).strip()


def pick_category(ids, cats):
    found = [cats[i] for i in ids if i in cats and cats[i]["name"].lower() != "non classé"]
    top = [c for c in found if c["parent"] == 0]
    chosen = (top or found or [{"name": "Général"}])[0]
    return chosen["name"]


def build(posts, categories):
    cats = {c["id"]: {"name": clean(c["name"]), "parent": c.get("parent", 0)} for c in categories}
    items = []
    for p in posts:
        title = clean(p.get("title", {}).get("rendered", ""))
        url = p.get("link", "")
        date = (p.get("date") or "")[:10]
        if not title or not url.startswith("https://www.surfrider.fr/") or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
            continue
        items.append({"cat": pick_category(p.get("categories", []), cats), "date": date, "title": title, "url": url})
    items.sort(key=lambda x: x["date"], reverse=True)
    return items[:MAX_ITEMS]


def main():
    posts = get("/posts?per_page=%d&orderby=date&order=desc&_fields=date,link,title,categories" % MAX_ITEMS)
    categories = get("/categories?per_page=100&_fields=id,name,parent")
    items = build(posts, categories)
    if not items:
        print("Aucun article exploitable, actualites.json inchangé", file=sys.stderr)
        return 1
    new = json.dumps(items, ensure_ascii=False, indent=1) + "\n"
    old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
    if new == old:
        print("Aucun changement")
        return 0
    OUT.write_text(new, encoding="utf-8")
    print("actualites.json mis à jour : %d articles" % len(items))
    return 0


if __name__ == "__main__":
    sys.exit(main())
