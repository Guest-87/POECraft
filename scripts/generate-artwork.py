"""Build the icon reference catalog from the public Taiwan item pages.

The catalog contains URL references only. Image content remains at its source.
Run after the equipment catalog is generated; the resulting JS is checked in.
"""
from collections import defaultdict
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit
import importlib
import json
import re
from concurrent.futures import ThreadPoolExecutor
import subprocess

source = importlib.import_module('fetch-equipment')
ROOT = source.ROOT
CURRENCY_PAGES = ['Stackable_Currency', 'Essence_league', 'Omen', 'Rune', 'Soul_Core', 'Idol', 'Bloodmarks', 'Forgemarks', 'Upgrading_Forgemarks', 'Abyss', 'Liquid_Emotions', 'Waystones']

class ItemLinks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.anchor = None
        self.images = defaultdict(set)
        self.names = defaultdict(set)

    def finish(self):
        if not self.anchor:
            return
        href, text, urls = self.anchor
        name = ''.join(text).strip()
        if name:
            self.names[href].add(name)
        self.images[href].update(urls)
        self.anchor = None

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == 'a':
            self.finish()
            url = urlsplit(attributes.get('href', ''))
            href = unquote(url.path).removeprefix('/tw/').strip('/')
            if href and not url.netloc and not href.startswith('?'):
                self.anchor = (href, [], [])
        elif tag == 'img' and self.anchor:
            url = attributes.get('src', '')
            if url.startswith('https://cdn.poe2db.tw/image/Art/2DItems/') and urlsplit(url).path.endswith(('.webp', '.png')):
                self.anchor[2].append(url)

    def handle_data(self, text):
        if self.anchor:
            self.anchor[1].append(text)

    def handle_endtag(self, tag):
        if tag == 'a':
            self.finish()

    def close(self):
        super().close()
        self.finish()


def load_names():
    program = """const fs=require('fs'),vm=require('vm');global.document={addEventListener(){}};
for(const n of ['data','bases','socketables','engine','planner','abyss','advanced','workshop'])vm.runInThisContext(fs.readFileSync('web/'+n+'.js','utf8'));
initPools();console.log(JSON.stringify({bases:Object.keys(baseMap),english:ENGLISH_BASES,materials:[...new Set([...coins,...grades.slice(1).flatMap(g=>coins.filter((_,n)=>n!==4).map(c=>g+c)),'神聖石',...materials,...advancedMaterials,...socketNames,...extraCraftNames,...retiredCrafts])]}));"""
    return json.loads(subprocess.check_output(['node', '-e', program], cwd=ROOT, text=True, encoding='utf-8'))


def main():
    catalog = load_names()
    index = json.loads((source.CACHE/'index.json').read_text(encoding='utf-8'))
    images = defaultdict(set)
    names = defaultdict(set)
    for slug in sorted(set(index['classes']) | set(CURRENCY_PAGES) | {'Modifiers'}):
        links = ItemLinks()
        links.feed(source.fetch(slug)); links.close()
        for key, values in links.images.items():
            images[key].update(values)
        for key, values in links.names.items():
            names[key].update(values)
    by_name = defaultdict(set)
    for href, urls in images.items():
        if len(urls) != 1:
            continue
        for name in names[href]:
            by_name[name].update(urls)
    for english, zh in catalog['english'].items():
        urls = images[english.replace(' ', '_')]
        if len(urls) == 1 and not by_name[zh]:
            by_name[zh].update(urls)
    # Jewel pages and a few ambiguous base names expose exact inventory art in their page metadata.
    # Resolve against the existing English base crosswalk instead of guessing from a related item.
    unresolved = [name for name in catalog['bases'] if len(by_name[name]) != 1]
    def detail(name):
        english = next((en for en, zh in catalog['english'].items() if zh == name), None)
        if not english:
            return name, None
        try:
            page = source.fetch(english.replace(' ', '_'))
        except Exception:
            return name, None
        match = re.search(r'<meta property="og:image" content="(https://cdn\.poe2db\.tw/image/Art/2DItems/[^"\s]+\.(?:webp|png))"', page)
        return name, match.group(1) if match else None
    with ThreadPoolExecutor(max_workers=4) as pool:
        for name, url in pool.map(detail, unresolved):
            if url:
                by_name[name] = {url}
    result = {}
    for name in sorted(set(catalog['bases'] + catalog['materials'])):
        urls = by_name[name]
        if len(urls)==1:
            result[name] = next(iter(urls))
    for kind in ('bases', 'materials'):
        missing = sorted(set(catalog[kind])-result.keys())
        print(kind, len(catalog[kind])-len(missing), '/', len(catalog[kind]), 'missing:', ', '.join(missing))
    # Currency detail page slugs serve the same Taiwan exchange's hourly history.
    market_pages = {}
    for name in catalog['materials']:
        matches = [href for href, labels in names.items() if name in labels and result.get(name) in images[href]
                   and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_\-()]{0,100}', href)]
        if len(matches) == 1:
            market_pages[name] = matches[0]
    path = ROOT/'web'/'artwork.js'
    path.write_bytes(('// Public game artwork references, generated by scripts/generate-artwork.py. Art © Grinding Gear Games.\n// Source: Taiwan PoE2DB item and currency pages.\nglobalThis.ARTWORK = '+json.dumps(result, ensure_ascii=False, indent=1)+';\nglobalThis.MARKET_PAGES = '+json.dumps(market_pages, ensure_ascii=False, indent=1)+';\n').encode('utf-8'))

if __name__ == '__main__':
    main()
