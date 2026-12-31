"""Calibrate the existing Taiwan catalog against the public CoE community snapshot.

Only matched numeric weights are added to our own catalog. The source JSON is
cached under build/ and is never shipped. Unconfirmed pools retain their complete
previous model; mixing unrelated weight scales would distort the denominator.
"""
from collections import Counter, defaultdict
from pathlib import Path
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
VERSION = "1.0.1.1"
URL = "https://beta.craftofexile.com/json/poe2/1.0.1.1/data.json?v=1798083935"
SHA256 = "ee3ab73749dfa87f3d4a5d87f68730e7d06e5c6472d1a7ea5222f27f9f6757dc"
MARKER = "globalThis.EQUIPMENT="


def snapshot():
    path = ROOT / "build" / f"coe-{VERSION}.raw"
    if not path.exists():
        path.parent.mkdir(exist_ok=True)
        temp = path.with_suffix(".download")
        subprocess.run(["curl.exe", "-fsSL", "--retry", "2", "--max-time", "60", URL, "-o", str(temp)], check=True)
        temp.replace(path)
    raw = path.read_bytes().strip()
    if not raw.startswith(b"coedata=") or not raw.endswith(b";"):
        raise ValueError("Unexpected CoE snapshot wrapper")
    payload = raw[8:-1]
    if hashlib.sha256(payload).hexdigest() != SHA256:
        raise ValueError("CoE snapshot changed; review the version and digest before calibrating")
    return json.loads(payload)


def base_key(name):
    # The localized catalog drops apostrophes that CoE and PoB keep (Scout's Vest).
    return name.replace("'", "").replace("\u2019", "").casefold()


def bounds(values, variable=False):
    return tuple(sorted(tuple(sorted(b)) for b in values if not variable or b[0] != b[1]))


def rows(pool):
    return [(family, tier) for family in pool for tier in family["tiers"]]


def matching(table, family, tier):
    key = (family["id"], 1 if family["side"] == "prefix" else 2, tier["ilvlReq"])
    candidates = table.get(key, [])
    exact = [m for m in candidates if bounds(m["ranges"]) == bounds(tier["valueRange"])]
    matches = exact or [m for m in candidates if bounds(m["ranges"], True) == bounds(tier["valueRange"], True)]
    # Elemental spell-level lines have identical ranges but distinct identities.
    # A restricted wand/staff may omit only one of these families.
    if len(matches) > 1 and family["id"] == "IncreaseSocketedGemLevel":
        text = tier.get("englishTemplate", "")
        elements = [e for e in ("Fire", "Cold", "Lightning", "Chaos", "Physical") if f" {e} Spell Skills" in text]
        if len(elements) == 1:
            specific = [m for m in matches if m["key"].startswith(f"Global{elements[0]}SpellGemsLevel")]
            if len(specific) == 1:
                return specific
    return matches


def calibrate(catalog, source):
    index = lambda name: {r["id"]: r for r in source[name]["entries"]}
    mods, groups, families = map(index, ("mods", "modgroups", "families"))
    items = defaultdict(set)
    for item in source["items"]["entries"]:
        if item.get("wiki"):
            items[base_key(item["wiki"])].add(item["class"])
    tables = {}
    for cls, weights in source["classmods"].items():
        table = defaultdict(list)
        for mid, weight in weights.items():
            mod = mods[int(mid)]
            group = groups[mod["group"]]
            if group["type"] not in (1, 2) or group["influence"] != 6:
                continue
            # Preserve only game-natural affix identities and numeric ranges.
            for family in group["families"]:
                table[(families[family]["key"], group["type"], mod["minlvl"])].append(
                    {"key": mod["key"], "ranges": [s["range"] for s in mod["stats"]], "weight": weight}
                )
        tables[int(cls)] = table

    report = {}
    for slug, entry in catalog.items():
        tiers = rows(entry["normal"])
        old = [t["weight"] for _, t in tiers]
        classes = Counter(cls for en in entry["bases"].values() for cls in items[base_key(en)])
        # The generic class normally has the widest pool. Individual restricted
        # bases are checked below against their own class.
        choices = []
        for cls in classes:
            table = tables.get(cls, {})
            matches = [matching(table, f, t) for f, t in tiers]
            weights = [set(m["weight"] for m in candidates) for candidates in matches]
            good = sum(len(w) == 1 and next(iter(w)) > 1 for w in weights)
            source_keys = {m["key"] for values in table.values() for m in values}
            matched_keys = {m["key"] for candidates in matches for m in candidates}
            complete = good == len(tiers) and len(source_keys) == len(tiers) and source_keys == matched_keys
            choices.append((complete, good, classes[cls], cls, matches, weights))
        best = max(choices, key=lambda x: x[:4]) if choices else (False, 0, 0, None, [], [])
        complete, good, _, primary, matches, weights = best
        status = {"version": VERSION, "source": "CoE community", "status": "calibrated" if complete else "fallback",
                  "matched": good, "total": len(tiers), "changed": 0, "class": primary, "baseStatus": {}}
        entry["weightModel"] = status
        if not complete:
            status["reason"] = "placeholder, incomplete or conflicting source pool"
            report[slug] = status
            continue
        calibrated = [next(iter(w)) for w in weights]
        status["changed"] = sum(a != b for a, b in zip(old, calibrated))
        for (_, tier), weight in zip(tiers, calibrated):
            tier["weight"] = weight
        overrides = {}
        for name, en in {**entry["bases"], **entry.get("specialBases", {})}.items():
            cs = items[base_key(en)]
            if not cs:
                # Runeforged variants without their own source class inherit the
                # normal pool only as an explicitly unverified estimate.
                if name in entry.get("specialBases", {}):
                    status["baseStatus"][name] = "inherited"
                else:
                    overrides[name] = old
                    status["baseStatus"][name] = "fallback"
                continue
            if cs == {primary}:
                continue
            if len(cs) != 1:
                overrides[name] = old
                status["baseStatus"][name] = "fallback"
                continue
            cls = next(iter(cs))
            table = tables.get(cls, {})
            by_key = {m["key"]: m["weight"] for values in table.values() for m in values}
            found = set()
            values = []
            for candidates in matches:
                keys = {m["key"] for m in candidates}
                present = keys & by_key.keys()
                found.update(present)
                possible = {by_key[k] for k in present}
                # Ambiguous identities are safe only if every candidate has
                # the same legal status and the same numeric weight.
                if not present:
                    values.append(0)
                elif present == keys and len(possible) == 1 and next(iter(possible)) > 1:
                    values.append(next(iter(possible)))
                else:
                    break
            if len(values) == len(tiers) and found == by_key.keys() and any(values):
                if values != calibrated:
                    overrides[name] = values
                status["baseStatus"][name] = "calibrated"
            else:
                overrides[name] = old
                status["baseStatus"][name] = "fallback"
        entry["baseWeights"] = overrides
        report[slug] = status
    return report


def main():
    path = ROOT / "web" / "data.js"
    head, data = path.read_text(encoding="utf-8-sig").split(MARKER, 1)
    catalog = json.loads(data)
    if any("weightModel" in e for e in catalog.values()):
        raise ValueError("Regenerate original equipment data before recalibration")
    report = calibrate(catalog, snapshot())
    path.write_text(head + MARKER + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    (ROOT / "build" / "coe-weight-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    counts = Counter(s["status"] for s in report.values())
    print("CoE", VERSION, counts, "tiers", sum(s["matched"] for s in report.values()),
          "changed", sum(s["changed"] for s in report.values()))
    print("Fallback pools:", ", ".join(k for k, v in report.items() if v["status"] == "fallback"))


if __name__ == "__main__":
    main()
