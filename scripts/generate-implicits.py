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


def cards(slug, locale):
    page = source.fetch(slug, locale)
    result = {}
    for card in re.split(r'(?=<a class="whiteitem )', page)[1:]:
        href = re.match(r'<a class="whiteitem [^>]*href="(?:/%s/)?([^"]+)"' % locale, card)
        lines, skills = [], []
        for match in re.finditer(r'<div class="(?:poe2 )?implicitMod"', card):
            markup = uniques.balanced(card, match.start())
            if "grantsSkill" in markup:
                skills += re.findall(r'<a class="gem_[^"]*"[^>]*href="(?:/%s/)?([^"]+)"[^>]*>([^<]+)</a>' % locale, markup)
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
    path = source.ROOT / "web" / "implicits.js"
    path.write_text("// 由 scripts/generate-implicits.py 產生。來源 https://poe2db.tw/tw/ 各部位基底頁面。\nglobalThis.IMPLICITS="
                    + json.dumps(dict(mods=mods, skills=skills), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(mods), "implicits,", len(skills), "skills,", unpaired, "unpaired,", path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
