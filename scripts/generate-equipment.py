"""Generate a local simulator dataset from the public zh-TW modifier tables.
Run fetch-equipment.py first. The existing PoB shoe pools are retained for regression tests.
"""
from collections import defaultdict
from html.parser import HTMLParser
import importlib
import json
import re
import subprocess

source = importlib.import_module("fetch-equipment")
MARKER = "\n// POE2DB equipment catalog\n"

class StatParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.template, self.values, self.stack = "", [], []
        self.value = None

    def handle_starttag(self, tag, attrs):
        if tag == "br":
            self.handle_data("\n")
            return
        if tag in ("img", "hr", "input"):
            return
        is_value = "mod-value" in dict(attrs).get("class", "").split()
        self.stack.append((tag, is_value))
        if is_value:
            self.value = ""

    def handle_endtag(self, tag):
        if not self.stack or self.stack[-1][0] != tag:
            return
        _, is_value = self.stack.pop()
        if is_value:
            value = self.value
            self.value = None
            nums = re.findall(r"[-+]?\d+(?:\.\d+)?", value.replace("—", " ").replace("–", " "))
            if len(nums) in (1, 2):
                bounds = sorted(map(float, nums))
                self.template += ("+" if value.startswith("+") else "") + "{" + str(len(self.values)) + "}"
                self.values.append([bounds[0], bounds[-1]])
            else:
                self.template += value

    def handle_data(self, data):
        if self.value is not None:
            self.value += data
        else:
            self.template += data

def stat(row):
    parser = StatParser()
    parser.feed(row["str"])
    return parser.template.strip(), parser.values

def groups(rows):
    grouped = defaultdict(list)
    for row in rows:
        if row.get("ModGenerationTypeID") not in ("1", "2", 1, 2) or not row.get("ModFamilyList") :
            continue
        template, bounds = stat(row)
        side = "prefix" if int(row["ModGenerationTypeID"]) == 1 else "suffix"
        family = row["ModFamilyList"][0]
        grouped[(family, side, template)].append((row, bounds))
    result = []
    for (family, side, template), members in grouped.items():
        members.sort(key=lambda x: int(x[0]["Level"]), reverse=True)
        tiers = []
        for index, (row, bounds) in enumerate(members, 1):
            tiers.append(dict(displayTier=index, ilvlReq=int(row["Level"]), weight=float(row.get("DropChance", 0)),
                              valueRange=bounds or [[0, 0]], statText=source.text(row["str"]),
                              template=template, fixed=not bounds))
        result.append(dict(id=family, name=template, localizedTitle=re.sub(r"\{\d+\}", "#", template), side=side, factions=sorted(set(tag for row, _ in members for tag in row.get("fossil_no", []) if tag.startswith("conquerors_"))), tiers=tiers))
    return result

def essences(slug, rows):
    result = []
    for row in sorted(rows,key=lambda r:bool(r.get("IsAlloy"))):
        if not row.get("ModFamilyList") or str(row.get("ModGenerationTypeID")) not in ("1", "2"):
            continue
        template, bounds = stat(row)
        name = source.text(row["Name"])
        if not name or ("精髓" not in name and not row.get("IsAlloy")):
            continue
        family = row["ModFamilyList"][0]
        side = "prefix" if int(row["ModGenerationTypeID"]) == 1 else "suffix"
        result.append(dict(id=f"{slug}::{name}::{len(result)}", slug=slug, name=name,
                           mode="replace" if row.get("Removes") else "upgrade", family=family,
                           side=side, template=template, text=source.text(row["str"]),
                           alloy=bool(row.get("IsAlloy")), families=row["ModFamilyList"],
                           ranges=bounds, range=(bounds[0] if bounds else [0, 0]), crafted=True,
                           special=family in ("EssenceAbyss", "LocalMaximumQuality")))
    return result

def fill_unknown_weights(slug, families, english):
    if any(t["weight"] > 0 for f in families for t in f["tiers"]):
        return
    result = subprocess.run(["pob2", "craft", "odds", "--base", english, "--ilvl", "100",
                             "--realm", "tw", "--outcomes", "--json"], capture_output=True, text=True, encoding="utf-8", check=True)
    payload = json.loads(result.stdout)
    if not payload.get("ok") or payload.get("baseSlug") != slug:
        print("Unverified weight pool:", slug)
        return
    def bounds(t):
        r = t.get("valueRange", [])
        if r and not isinstance(r[0], list):
            r = [r]
        return tuple(tuple(sorted(x)) for x in r)
    lookup = defaultdict(set)
    for f in payload["outcomes"]:
        for t in f["tiers"]:
            lookup[(f["familyId"], f["slot"], t["ilvlReq"], bounds(t))].add(t["weight"])
    for f in families:
        for t in f["tiers"]:
            weights = lookup.get((f["id"], f["side"], t["ilvlReq"], bounds(t)), set())
            if not weights:
                # PoB omits fixed constants from some hybrid valueRange arrays.
                variable = tuple(b for b in bounds(t) if b[0] != b[1])
                weights = lookup.get((f["id"], f["side"], t["ilvlReq"], variable), set())
            if len(weights) == 1:
                t["weight"] = next(iter(weights))
    print(slug, "PoB matched", sum(t["weight"] > 0 for f in families for t in f["tiers"]), "/", sum(len(f["tiers"]) for f in families))

def main():
    index = json.loads((source.CACHE / "index.json").read_text(encoding="utf-8"))
    catalog = {}
    for slug, title in index["classes"].items():
        if slug not in index["results"]:
            continue
        _, data, bases = source.parse(slug)
        # Keep unique/enchanted special bases as view-only, not random crafting targets.
        special_bases = {n: en for n, en in bases.items() if en.startswith(("Runeforged ", "Runemastered ", "Runefather"))}
        bases = {n: en for n, en in bases.items() if n not in special_bases}
        if slug in ("Ruby", "Emerald", "Sapphire", "Diamond") or slug.startswith("Time-Lost_"):
            bases = {n: en for n, en in bases.items() if en == slug.replace("_", " ")}
        bases = {n: en for n, en in bases.items() if en not in ("Energy Blade", "Cursed Blade")}
        normal = groups(data["normal"])
        if not bases or not normal:
            continue
        fill_unknown_weights(slug, normal, next(iter(bases.values())))
        catalog[slug] = dict(title=title, part=source.text(data["baseitem"]["link_name"]), bases=bases,
                             normal=normal, specialBases=special_bases, abyss=groups(data["desecrated"]), blood=groups(data["bloodmark"]),
                             essences=essences(slug, data["essence"] + data["perfect_essence"]))
    # Grasping Mail has its own documented combined armour/ring affix pool.
    _, mail, _ = source.parse("Grasping_Mail")
    mail_slug = "Body_Armours_Grasping_Mail"
    catalog[mail_slug] = dict(title="貪婪鎧甲（戒指詞池）", part="胸甲",
                             bases={"貪婪鎧甲": "Grasping Mail", "符鍛貪婪鎧甲": "Runeforged Grasping Mail"},
                             specialBases={}, normal=groups(mail["normal"]), abyss=groups(mail["desecrated"]),
                             blood=groups(mail["bloodmark"]), essences=essences(mail_slug, mail["essence"]+mail["perfect_essence"]))
    for slug, entry in catalog.items():
        if slug == mail_slug:
            continue
        for name in catalog[mail_slug]["bases"]:
            entry["bases"].pop(name, None)
            entry["specialBases"].pop(name, None)
    # The triple-attribute helmet has no published random affix pool (PoB probabilitySum=0).
    catalog["Helmets_str"]["specialBases"]["宏偉面紗"] = "Grand Visage"
    path = source.ROOT / "web" / "data.js"
    previous = path.read_text(encoding="utf-8-sig").split(MARKER)[0].rstrip()
    path.write_text(previous + MARKER + "globalThis.EQUIPMENT=" + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Catalog:", len(catalog), "pools,", sum(len(c["bases"]) for c in catalog.values()), "base records")
    print("View-only special base records:", sum(len(c["specialBases"]) for c in catalog.values()))
    for kind in ("normal", "abyss", "blood", "essences"):
        print(kind, sum(len(c[kind]) for c in catalog.values()))

if __name__ == "__main__":
    main()
