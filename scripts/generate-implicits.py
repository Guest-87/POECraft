"""Generate English/zh-TW pairs of base implicit modifiers and granted skills from PoE2DB base pages.

Only used to show imported English items in Taiwanese. Bases are paired by their page address.
"""
import concurrent.futures
import html
import importlib
import json
import re

source = importlib.import_module("fetch-equipment")
uniques = importlib.import_module("generate-uniques")
generator = importlib.import_module("generate-equipment")

GEM = r'<a class="gem[^"]*"[^>]*href="(?:/%s/)?([^"]+)"[^>]*>([^<]+)</a>'
# 傳奇總表只列一種版本。https://poe2db.tw/tw/Byrnabas 有冰冷版本，並說明「+1 風暴技能上限」。
VARIANTS = {"Cannot be Chilled": "不能被冰緩", "Storm Skills have +{0} to Limit": "風暴技能上限+{0}"}


def unique_skills(locale):
    page = source.fetch("Unique_item", locale)
    return [found for row in re.findall(r'class="grantsSkill"/>(.*?)</div>', page, re.S) for found in re.findall(GEM % locale, row)]


def bloodmark_skills():
    """Bloodmark modifiers only name the skill, so its own page gives the Taiwanese name."""
    names = set()
    for path in source.CACHE.glob("*.us.html"):
        page = path.read_text(encoding="utf-8")
        if "new ModsView(" not in page:
            continue
        for row in json.JSONDecoder().raw_decode(page.split("new ModsView(", 1)[1])[0].get("bloodmark", []):
            if "GrantedSkill" in row.get("ModFamilyList", []):
                names |= set(re.findall(r"Trigger ((?:[A-Z][a-z]+|of|the)(?: (?:[A-Z][a-z]+|of|the))*)", source.text(row["str"])))
    result = {}
    for name in sorted(names):
        title = re.search(r"<title>([^<]*?) - ", source.fetch(name.replace(" ", "_")))
        if title and re.search(r"[\u4e00-\u9fff]", title[1]):
            result[name] = html.unescape(title[1]).strip()
        else:
            print("No Taiwanese name:", name)
    return result


def cards(slug, locale):
    page = source.fetch(slug, locale)
    result = {}
    for card in re.split(r'(?=<a class="whiteitem )', page)[1:]:
        href = re.match(r'<a class="whiteitem [^>]*href="(?:/%s/)?([^"]+)"' % locale, card)
        lines, skills = [], []
        for match in re.finditer(r'<div class="(?:poe2 )?implicitMod"', card):
            markup = uniques.balanced(card, match.start())
            if "grantsSkill" in markup:
                skills += re.findall(GEM % locale, markup)
                continue
            template, bounds = generator.stat({"str": markup})
            template = re.sub(r"\[[^\]|]+\|([^\]]+)\]", r"\1", template)
            # 遊戲內部的隱藏數值不顯示給玩家。
            template = "\n".join(x for x in template.split("\n") if not re.fullmatch(r"[a-z][^\u4e00-\u9fff]*\[-?\d+\]", x))
            if template:
                lines.append(("", template, bounds))
        if href and (lines or skills):
            old = result.setdefault(href[1], (lines, skills))
            if len(old[0]) < len(lines):
                result[href[1]] = (lines, skills)
    return result


def main():
    slugs = list(json.loads((source.CACHE / "index.json").read_text(encoding="utf-8"))["classes"]) if (source.CACHE / "index.json").exists() else re.findall(
        r'href="/tw/([^"#]+)#ModifiersCalc"', source.fetch("Modifiers"))
    slugs = [s for s in dict.fromkeys(slugs) if not s.endswith("_Relic") and s != "Waystones"]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        zh = list(pool.map(lambda s: cards(s, "tw"), slugs))
        en = list(pool.map(lambda s: cards(s, "us"), slugs))
    mods, skills, unpaired = {}, {}, 0
    for left, right in zip(zh, en):
        for href, (lines, granted) in left.items():
            other = right.get(href)
            if not other:
                unpaired += 1
                continue
            for (a, name), (b, english) in zip(granted, other[1]):
                if a == b:
                    skills[html.unescape(english).strip()] = html.unescape(name).strip()
            if len(lines) != len(other[0]):
                unpaired += 1
                continue
            for mod, match in zip(lines, other[0]):
                english = uniques.pair_english(mod, match)
                if english and re.search(r"[\u4e00-\u9fff]", mod[1]):
                    mods.setdefault(english, mod[1])
                else:
                    unpaired += 1
    for (a, name), (b, english) in zip(unique_skills("tw"), unique_skills("us"), strict=True):
        if a == b:
            skills.setdefault(html.unescape(english).strip(), html.unescape(name).strip())
    skills.update(bloodmark_skills())
    for english, name in VARIANTS.items():
        mods.setdefault(english, name)
    path = source.ROOT / "web" / "implicits.js"
    path.write_text("// 由 scripts/generate-implicits.py 產生。來源 https://poe2db.tw/tw/ 各部位基底、傳奇與技能頁面。\nglobalThis.IMPLICITS="
                    + json.dumps(dict(mods=mods, skills=skills), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(mods), "implicits,", len(skills), "skills,", unpaired, "unpaired,", path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
