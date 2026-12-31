"""Generate the lookup-only modifier sources from the public PoE2DB pages (zh-TW and English).

web/data.js and web/socketables.js drive the simulator and keep their own generators. This file only
holds what the lookup tab shows on top of them: sacrifice orb enchantments, Genesis Tree modifiers,
abyssal eyes and congealed mist, English bonded text and the published crafting tags.
"""
from concurrent.futures import ThreadPoolExecutor
import importlib
import json
import re

source = importlib.import_module("fetch-equipment")
generator = importlib.import_module("generate-equipment")

GENESIS = {"breach_minion": "minion", "breach_caster": "caster"}
AUGMENTS = ("AbyssalEye", "CongealedMist")


def number(value):
    return int(value) if value == int(value) else value


def bounds(ranges):
    return [[number(v) for v in pair] for pair in ranges]


def href(row):
    return re.search(r'href="([^"]+)"', row["Name"])[1]


def merge(table, key, slug, record):
    entry = table.setdefault(json.dumps(key, ensure_ascii=False), dict(record, slugs=[]))
    if slug not in entry["slugs"]:
        entry["slugs"].append(slug)


def main():
    index = json.loads((source.CACHE / "index.json").read_text(encoding="utf-8"))
    slugs = list(index["classes"]) + ["Grasping_Mail"]
    jobs = [(slug, locale) for slug in slugs for locale in ("tw", "us")]
    with ThreadPoolExecutor(max_workers=4) as pool:
        pages = dict(zip(jobs, pool.map(lambda job: source.parse(*job)[1], jobs)))
    upgrades, genesis, augments, bonded, tags = {}, {}, {}, {}, {}
    missing = 0
    for page in slugs:
        zh, en = pages[page, "tw"], pages[page, "us"]
        slug = "Body_Armours_Grasping_Mail" if page == "Grasping_Mail" else page
        rows = zh["corruption_upgrade"]
        english = generator.english_templates(rows, en["corruption_upgrade"])
        for row in rows:
            template, ranges = generator.stat(row)
            if not template:
                continue
            record = dict(template=template, english=english.get(id(row), ""), ranges=bounds(ranges),
                          level=int(row["Level"]), tags=row.get("fossil_no", []))
            missing += not record["english"]
            merge(upgrades, record, slug, record)
        for kind, name in GENESIS.items():
            english = generator.english_templates(zh[kind], en[kind])
            for row in zh[kind]:
                if id(row) in english:
                    row["englishTemplate"] = english[id(row)]
            for family in generator.groups(zh[kind]):
                first = family["tiers"][0]
                record = dict(source=name, id=family["id"], side=family["side"], template=family["name"],
                              english=next((t["englishTemplate"] for t in family["tiers"] if t.get("englishTemplate")), ""),
                              tags=first["tags"],
                              tiers=[[t["ilvlReq"], [] if t["fixed"] else bounds(t["valueRange"])] for t in family["tiers"]])
                missing += not record["english"]
                merge(genesis, record, slug, record)
        for kind in AUGMENTS:
            other = {href(row): row for row in en.get(kind, [])}
            for row in zh.get(kind, []):
                match = other.get(href(row))
                item = augments.setdefault(href(row), dict(name=source.text(row["Name"]), kind=kind, level=int(row["Level"]),
                                                           english=source.text(match["Name"]) if match else "", effects={}))
                effect = dict(effect=source.text(row["str"]), english=source.text(match["str"]) if match else "")
                merge(item["effects"], effect, slug, effect)
        other = {href(row): source.text(row["str"]) for row in en.get("bonded", [])}
        for row in zh.get("bonded", []):
            if href(row) in other:
                bonded[generator.clean(source.text(row["str"]))] = other[href(row)]
        # 精髓與汙染附魔的標籤，網站有標示時採用。
        for kind in ("essence", "perfect_essence", "corrupted"):
            for row in zh[kind]:
                if row.get("fossil_no"):
                    title = re.sub(r"\{\d+\}", "#", generator.stat(row)[0])
                    tags[title] = sorted(set(tags.get(title, [])) | set(row["fossil_no"]))
    data = dict(upgrades=list(upgrades.values()), genesis=list(genesis.values()),
                augments={key: dict(item, effects=list(item["effects"].values())) for key, item in augments.items()},
                bonded=bonded, tags=tags)
    path = source.ROOT / "web" / "mod-extra.js"
    path.write_text("// 由 scripts/generate-mod-extra.py 產生。來源為 https://poe2db.tw/tw/Modifiers 列出的各部位頁面。\n"
                    "globalThis.MOD_EXTRA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(upgrades), "upgraded enchantments,", len(genesis), "Genesis Tree families,", len(augments), "augments,",
          len(bonded), "bonded texts,", len(tags), "tagged texts,", path.stat().st_size, "bytes, English missing:", missing)


if __name__ == "__main__":
    main()
