"""Generate the Taiwan PoE2DB amulet instilling recipe catalog."""
import importlib
import json
import re

source = importlib.import_module("fetch-equipment")
page = source.fetch("Amulets")
start = page.index('<div id="液態情感Passives"')
rows = re.findall(
    r'<a class="PassiveSkills"[^>]*href="([^"]+)"[^>]*>([^<]+)</a></div>'
    r'<div class="property">(.+?)</span></div><div class="separator">',
    page[start:], re.S,
)
artwork = (source.ROOT / "web" / "artwork.js").read_text(encoding="utf-8")
market = json.JSONDecoder().raw_decode(artwork.split("globalThis.MARKET_PAGES = ", 1)[1])[0]
names = {slug: name for name, slug in market.items()}
recipes = {}
for passive, name, materials in rows:
    links = re.findall(r'<a class="BlightCraftingItems"[^>]*href="([^"]+)"', materials)
    if len(links) != 3:
        raise SystemExit(f"Invalid recipe: {passive}")
    ingredients = tuple(names[slug] for slug in links)
    result = {"id": "|".join(links), "passive": passive, "name": source.text(name), "items": ingredients}
    if ingredients in recipes and recipes[ingredients] != result:
        raise SystemExit(f"Conflicting recipe: {ingredients}")
    recipes[ingredients] = result
expected = sum(int(n) for n in re.findall(r'<h5[^>]*>液態情感 (?:Only )?Passives /(\d+)', page))
if not expected or len(rows) != expected:
    raise SystemExit(f"Incomplete recipe catalog: {len(recipes)}")
output = source.ROOT / "web" / "instills.js"
output.write_text(
    "// Source: https://poe2db.tw/tw/Amulets (Taiwan, instilling passive recipes)\n"
    "globalThis.INSTILLS=" + json.dumps(list(recipes.values()), ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print(f"{len(recipes)} distinct instilling recipes")
