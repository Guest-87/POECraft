"""逐基底交叉核對自然詞池，並輸出貪婪鎧甲的 CoE 相對權重。

用法：python3 scripts/verify-base-pools.py <CoE 1.0.1.1 快照> <PoB 目錄> [--mail]
PoB 目錄放 PathOfBuilding-PoE2 v0.28.0 的 src/Data/ModItem.lua 與 src/Data/Bases/*.lua。
只讀取來源，不修改專案檔案。PoB 的數值 1 只代表可出現，不當成權重。
"""
from collections import Counter, defaultdict
from pathlib import Path
import importlib.util
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("weights", ROOT / "scripts" / "generate-weights.py")
weights = importlib.util.module_from_spec(spec)
spec.loader.exec_module(weights)
# 所有戒指也帶有這兩個標籤，但編年史與 CoE 都把它們列在創世之樹，不在一般詞池。
GENESIS = {"genesis_tree_caster", "genesis_tree_minion"}
MAIL = "Body_Armours_Grasping_Mail"


def coe_pools(source):
    mods = {m["id"]: m for m in source["mods"]["entries"]}
    groups = {g["id"]: g for g in source["modgroups"]["entries"]}
    natural = lambda m: groups[m["group"]]["type"] in (1, 2) and groups[m["group"]]["influence"] == 6
    return {int(c): {mods[int(i)]["key"]: w for i, w in rows.items() if natural(mods[int(i)])}
            for c, rows in source["classmods"].items()}


def pob_legal(folder):
    spawn = {}
    for line in (folder / "ModItem.lua").read_text(encoding="utf-8").splitlines():
        m = re.match(r'\t\["([^"]+)"\] = \{ type = "(?:Prefix|Suffix)".*?weightKey = \{([^}]*)\}, weightVal = \{([^}]*)\}', line)
        if m:
            spawn[m[1]] = list(zip(re.findall('"([^"]+)"', m[2]), map(int, re.findall(r"\d+", m[3]))))
    result = defaultdict(set)
    for path in (folder / "Bases").glob("*.lua"):
        name = None
        for line in path.read_text(encoding="utf-8").splitlines():
            if m := re.match(r'\tname = "([^"]+)"', line):
                name = m[1]
            if (m := re.match(r"\ttags = \{([^}]*)\}", line)) and name:
                tags = set(re.findall(r"(\w+) = true", m[1])) - GENESIS
                result[weights.base_key(name)].add(frozenset(
                    key for key, rows in spawn.items() if next((v for tag, v in rows if tag in tags), 0)))
    return result


def main():
    payload = Path(sys.argv[1]).read_bytes().strip()[8:-1]
    if weights.hashlib.sha256(payload).hexdigest() != weights.SHA256:
        raise ValueError("CoE snapshot changed")
    source = json.loads(payload)
    catalog = json.loads((ROOT / "web" / "data.js").read_text(encoding="utf-8-sig").split(weights.MARKER, 1)[1])
    pools, legal = coe_pools(source), pob_legal(Path(sys.argv[2]))
    classes = defaultdict(set)
    for item in source["items"]["entries"]:
        if item.get("wiki"):
            classes[weights.base_key(item["wiki"])].add(item["class"])
    if "--mail" in sys.argv:
        mods = {m["id"]: m for m in source["mods"]["entries"]}
        groups = {g["id"]: g for g in source["modgroups"]["entries"]}
        families = {f["id"]: f for f in source["families"]["entries"]}
        table = defaultdict(list)
        for mid, weight in source["classmods"]["105"].items():
            mod = mods[int(mid)]
            group = groups[mod["group"]]
            if group["type"] in (1, 2) and group["influence"] == 6:
                for f in group["families"]:
                    table[(families[f]["key"], group["type"], mod["minlvl"])].append(
                        {"key": mod["key"], "ranges": [s["range"] for s in mod["stats"]], "weight": weight})
        kept, used = {}, set()
        for family in catalog[MAIL]["normal"]:
            found = [weights.matching(table, family, tier) for tier in family["tiers"]]
            if not any(found):
                continue
            values = [{m["weight"] for m in rows} for rows in found]
            assert all(len(v) == 1 for v in values), family["name"]
            used |= {m["key"] for rows in found for m in rows}
            kept[family["id"] + "|" + family["name"]] = [v.pop() for v in values]
        assert used == set(pools[105]) and sum(map(len, kept.values())) == len(used)
        print(json.dumps(kept, ensure_ascii=False, separators=(",", ":")))
        return
    counts = Counter()
    for slug, entry in catalog.items():
        for name, english in {**entry["bases"], **entry["specialBases"]}.items():
            key = weights.base_key(english)
            cs, sets = classes[key], legal[key]
            pool = pools.get(next(iter(cs)), {}) if len(cs) == 1 else {}
            home = cs == {entry["weightModel"]["class"]}
            if min(pool.values(), default=0) <= 1:
                state = "無公開權重"
            elif not home:
                state = "屬於其他詞池"
            else:
                state = "已核對" if sets == {frozenset(pool)} else "PoB 不一致或缺少"
            counts[state] += 1
            if state != "已核對":
                print(state, slug, name, english, sorted(cs), [len(s) for s in sets], len(pool), sep="\t")
    print(dict(counts))


if __name__ == "__main__":
    main()
