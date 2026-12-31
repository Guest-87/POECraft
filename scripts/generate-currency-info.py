"""Build offline currency descriptions from the Taiwan PoE2DB public item listings."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import importlib
import json
import subprocess

source = importlib.import_module('fetch-equipment')
artwork = importlib.import_module('generate-artwork')


class CurrencyDescriptions(HTMLParser):
    def __init__(self, wanted):
        super().__init__(convert_charrefs=True)
        self.wanted = wanted
        self.results = {}
        self.anchor = None
        self.waiting = None
        self.current = None
        self.depth = 0
        self.block = None

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if self.current:
            if tag == 'div':
                self.depth += 1
                classes = attr.get('class', '').split()
                if not self.block and ('property' in classes or any(k in classes for k in ('explicitMod','implicitMod','bondedMod'))):
                    self.block = (self.depth, 'properties' if 'property' in classes else 'effects', [])
            elif tag == 'br' and self.block:
                self.block[2].append('\n')
            return
        if self.waiting:
            if tag == 'div':
                self.current = self.waiting, {'properties': [], 'effects': []}
                self.depth = 1
                self.waiting = None
                return
            self.waiting = None
        if tag == 'a':
            path = unquote(urlsplit(attr.get('href', '')).path).removeprefix('/tw/').strip('/')
            self.anchor = self.wanted.get(path)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag == 'div':
            self.handle_endtag(tag)

    def handle_data(self, text):
        if self.block:
            self.block[2].append(text)

    def handle_endtag(self, tag):
        if self.current and tag == 'div':
            if self.block and self.block[0] == self.depth:
                _, kind, parts = self.block
                normalized = '\n'.join(' '.join(line.split()) for line in ''.join(parts).splitlines() if line.strip())
                if normalized:
                    self.current[1][kind].append(normalized)
                self.block = None
            self.depth -= 1
            if not self.depth:
                name, record = self.current
                if record['effects']:
                    previous = self.results.get(name, {})
                    if len(''.join(record['effects'])) > len(''.join(previous.get('effects', []))):
                        self.results[name] = record
                self.current = None
            return
        if not self.current and tag == 'a' and self.anchor:
            self.waiting = self.anchor
            self.anchor = None


def main():
    program = 'require("./web/artwork.js");console.log(JSON.stringify(globalThis.MARKET_PAGES))'
    pages = json.loads(subprocess.check_output(['node', '-e', program], cwd=source.ROOT, text=True, encoding='utf-8'))
    result = {}
    for slug in artwork.CURRENCY_PAGES:
        parser = CurrencyDescriptions({page: name for name, page in pages.items()})
        parser.feed(source.fetch(slug))
        for name, record in parser.results.items():
            if len(''.join(record['effects'])) > len(''.join(result.get(name, {}).get('effects', []))):
                result[name] = record
    # A legacy augment name can share the market page with its current form.
    # Use its own verified per-part descriptions if no standalone card exists.
    socket_path=source.ROOT/'web'/'socketables.js'
    if socket_path.exists():
        sockets=json.loads(socket_path.read_text(encoding='utf-8').split('=',1)[1])
        for key,item in sockets['items'].items():
            if item['name'] in result:continue
            effects=list(dict.fromkeys(pool[key]['effect'] for pool in sockets['pools'].values() if key in pool))
            if effects:result[item['name']]={'properties':['增幅','需求等級 '+str(item['level'])],'effects':effects}
    missing = sorted(set(pages) - result.keys())
    for card in result.values():
        card['effects']=[text.replace('[Martial|軍用]','軍用').replace('[UnLucky|帶來厄運]','帶來厄運').replace('\nlocal jewel effect base radius [300]','').replace('Empowered Spells inflict Corrupted Blood on\nHit equal to (20—30)% of Damage Dealt','賦能法術擊中時造成等同於傷害(20—30)%的腐化之血（暫譯）').replace('companions gain onslaught when you parry [1]','當你的盟友位於你的存在範圍時增加15%格擋機率').replace(', local maximum mods allowed + [1]','').replace(', display additional socketable mods for idols [1]','') for text in card['effects']]
    print('Currency descriptions:', len(result), '/', len(pages), 'missing:', ', '.join(missing))
    path = source.ROOT / 'web' / 'currency-info.js'
    path.write_bytes(('// Taiwan PoE2DB item listing data. Game descriptions and icons © Grinding Gear Games.\n'
                      + 'globalThis.CURRENCY_INFO = ' + json.dumps(result, ensure_ascii=False, indent=1) + ';\n').encode('utf-8'))


if __name__ == '__main__':
    main()
