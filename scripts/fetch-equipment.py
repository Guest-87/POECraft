"""Download public Taiwan PoE2DB modifier pages, cache and generate equipment metadata."""
import concurrent.futures
import html
import json
import re
import subprocess
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "build" / "poedb"
CACHE.mkdir(parents=True, exist_ok=True)
REFRESH = '--refresh' in sys.argv
REFRESH_ENGLISH = '--refresh-english' in sys.argv
CURL = shutil.which('curl.exe') or shutil.which('curl') or 'curl'

def fetch(slug, locale="tw"):
    path = CACHE / (slug + ("" if locale == "tw" else "." + locale) + ".html")
    if REFRESH or (locale == "us" and REFRESH_ENGLISH) or not path.exists():
        temporary = path.with_suffix(".download")
        subprocess.run([CURL, "-fsSL", "--retry", "2", "--max-time", "45",
                        "https://poe2db.tw/" + locale + "/" + slug, "-o", str(temporary)], check=True)
        temporary.replace(path)
    return path.read_text(encoding="utf-8")

def text(markup):
    return html.unescape(re.sub(r"<[^>]+>", "", markup.replace("<br/>", "\n").replace("<br>", "\n"))).strip()

def parse(slug, locale="tw"):
    page = fetch(slug, locale)
    data = json.JSONDecoder().raw_decode(page.split("new ModsView(", 1)[1])[0]
    item_class = data["opt"]["ItemClassesCode"].replace(" ", "")
    bases = dict((html.unescape(n), href.replace("_", " ")) for cls, href, n in re.findall(
        r'<a class="whiteitem ([^"]*)"[^>]*href="([^"]+)"[^>]*>([^<]+)</a>', page)
        if item_class in cls.split())
    return slug, data, bases

def main():
    index = fetch("Modifiers")
    classes = dict(re.findall(r'href="/tw/([^"#]+)#ModifiersCalc"[^>]*>([^<]+)</a>', index))
    # Equipment pages only; map and relic crafting have separate rules.
    classes = {k: text(v) for k, v in classes.items() if not k.endswith("_Relic")}
    results = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(parse, slug): slug for slug in classes}
        for future in concurrent.futures.as_completed(futures):
            slug = futures[future]
            try:
                _, data, bases = future.result()
                results[slug] = (data, bases)
                print(slug, len(bases), len(data["normal"]), len(data["essence"]), len(data["bloodmark"]), len(data["desecrated"]), flush=True)
            except Exception as error:
                print("ERROR", slug, error, flush=True)
    if len(results) != len(classes):
        raise SystemExit("Incomplete equipment catalog. Retry to fill missing cached pages.")
    # Cached raw data is only used for generation.
    (CACHE / "index.json").write_text(json.dumps({"classes": classes, "results": {k: {"bases": b} for k, (_, b) in results.items()}}, ensure_ascii=False), encoding="utf-8")

if __name__ == "__main__":
    main()
