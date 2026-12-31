"""Generate the unique modifier lookup from public PoE2DB pages (zh-TW and English).

PoE2DB publishes no tags for unique modifiers. web/mod-index.js takes them from ordinary
modifiers with the same text and classifies the rest from their wording.
"""
import html
import importlib
import json
import re

source = importlib.import_module("fetch-equipment")
generator = importlib.import_module("generate-equipment")

AFFINITY_TAGS = {"spell": "caster"}
KINDS = {"explicitMod": "", "mutatedMod": "mutated", "empowerMod": "empower"}
AFFINITY_ITEM = "Pale Sovereign's Demand"


def balanced(markup, start):
    """Return the inner markup of the div that opens at start."""
    depth = 0
    for match in re.finditer(r"<(/?)div\b[^>]*>", markup[start:]):
        depth += -1 if match[1] else 1
        if not depth:
            return markup[start:start + match.start()].split(">", 1)[1]
    raise ValueError("Unbalanced unique item markup")


def modifiers(card):
    found = []
    for match in re.finditer(r'<div class="(?:poe2 )?(explicitMod|mutatedMod|empowerMod)"', card):
        template, bounds = generator.stat({"str": balanced(card, match.start())})
        template = re.sub(r"\[[^\]|]+\|([^\]]+)\]", r"\1", template)
        # 遊戲內部的外觀與隱藏數值，如 unique shadowstep [1]，不是玩家看得到的詞綴。
        if re.fullmatch(r"[a-z][^\u4e00-\u9fff]*\[-?\d+\]", template):
            continue
        if template:
            found.append((KINDS[match[1]], template, bounds))
    return found


def items(locale):
    page = source.fetch("Unique_item", locale)
    result = []
    for card in page.split('<div class="d-flex border-top rounded">')[1:]:
        href = re.search(r'class="UniqueItems UniqueItem"[^>]*href="([^"]+)"', card)
        if not href:
            continue
        name = re.search(r'class="uniqueName">([^<]+)', card)
        base = re.search(r'class="uniqueTypeLine">([^<]*)', card)
        part = re.search(r'uniqueTypeLine">[^<]*</span></a></div><div>([^<]*)</div>', card)
        level = re.search(r"(?:等級|Level) (\d+)", source.text(card))
        clean = lambda m: html.unescape(m[1]).strip() if m else ""
        result.append(dict(href=href[1], name=clean(name), base=clean(base), part=clean(part),
                           level=int(level[1]) if level else 0, mods=modifiers(card)))
    return result


def pair_english(zh, en):
    """English template with its values renumbered to the localized order, else ''."""
    if len(zh[2]) != len(en[2]):
        return ""
    if zh[2] == en[2]:
        return en[1]
    order = []
    for bound in en[2]:
        choices = [n for n, other in enumerate(zh[2]) if other == bound]
        if len(choices) != 1:
            return ""
        order.append(choices[0])
    return re.sub(r"\{(\d+)\}", lambda m: "{" + str(order[int(m[1])]) + "}", en[1])


def affinities():
    def rows(locale):
        page = source.fetch("Affinity_Modifier", locale)
        for card in page.split('<div class="d-flex border-top rounded">')[1:]:
            head = re.search(r'<span data-hover="[^"]*">([^<]+)</span><div><span class="text-secondary">Tag:</span>\s*([^<]+)</div>(.*)', card, re.S)
            if head:
                lines = re.findall(r'text-start">(\d+):</span>\s*<span class="explicitMod[^"]*">(.*?)</span></div>', head[3], re.S)
                yield (html.unescape(head[1]).strip(), html.unescape(head[2]).strip(),
                       [re.sub(r"\[[^\]|]+\|([^\]]+)\]", r"\1", source.text(text)).strip() for _, text in lines])
    zh, en = list(rows("tw")), list(rows("us"))
    if len(zh) != len(en) or any(len(a[2]) != len(b[2]) for a, b in zip(zh, en)):
        raise SystemExit("Affinity pages do not line up between locales")
    result = []
    for (name, _, lines), (english, tag, english_lines) in zip(zh, en):
        result.append(dict(name=name, english=english, tag=AFFINITY_TAGS.get(tag.lower(), tag.lower().replace(" ", "_")), lines=lines, englishLines=english_lines))
    return result


def main():
    zh_items, en_items = items("tw"), items("us")
    if [i["href"] for i in zh_items] != [i["href"] for i in en_items]:
        raise SystemExit("Unique pages do not line up between locales. Refresh both.")
    records, table, uniques = {}, {}, []
    missing = 0
    for zh, en in zip(zh_items, en_items):
        record = records.get(zh["href"]) if not zh["name"] else None
        if zh["name"]:
            record = dict(name=zh["name"], english=en["name"], base=zh["base"], part=zh["part"], level=zh["level"], mods=[])
            records.setdefault(zh["href"], record)
            uniques.append(record)
        if record is None:
            raise SystemExit("Cultivated entry without its unique: " + zh["href"])
        same = len(zh["mods"]) == len(en["mods"])
        for index, mod in enumerate(zh["mods"]):
            kind, template, bounds = mod
            english = pair_english(mod, en["mods"][index]) if same else ""
            missing += not english
            if template not in table:
                table[template] = dict(id=len(table), t=template, e=english)
            elif english and not table[template]["e"]:
                table[template]["e"] = english
            row = [table[template]["id"], [[int(v) if v == int(v) else v for v in b] for b in bounds]]
            record["mods"].append(row + [kind] if kind else row)
    if not any(r["english"] == AFFINITY_ITEM for r in uniques):
        raise SystemExit("Affinity unique is missing")
    links = affinities()
    data = dict(mods=[{k: v for k, v in m.items() if k != "id"} for m in table.values()], items=uniques,
                affinities=dict(item=AFFINITY_ITEM, rows=links))
    path = source.ROOT / "web" / "uniques.js"
    path.write_text("// 由 scripts/generate-uniques.py 產生。來源 https://poe2db.tw/tw/Unique_item 與 https://poe2db.tw/tw/Affinity_Modifier\n"
                    "globalThis.UNIQUES=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(uniques), "uniques,", len(table), "modifiers,", len(links), "affinities,", path.stat().st_size, "bytes")
    print("English missing:", missing, " untranslated by the Taiwan site:",
          sum(not re.search(r"[\u4e00-\u9fff]", m["t"]) for m in table.values()))


if __name__ == "__main__":
    main()
