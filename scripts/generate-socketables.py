"""Generate per-equipment augment effects from cached bilingual PoE2DB pages."""
import importlib, json, re
from pathlib import Path
source=importlib.import_module('fetch-equipment')
groups=('Rune','SoulCore','UniqueRune','Idol')
# The buckler row of Idol of Silk exposes a hidden stat. PoB and a second game export show the block line.
SILK={'tw':'當你的盟友位於你的存在範圍時增加15%格擋機率','us':'15% increased Block chance while your Companion is in your Presence'}
def localized(text,locale='tw'):
    text=text.replace('companions gain onslaught when you parry [1]',SILK[locale]).replace('\ndisplay additional socketable mods for idols [1]','').replace('\nlocal maximum mods allowed + [1]','')
    return re.sub(r'\[\w+\|([^\]]+)\]',r'\1',text)
index=json.loads((source.CACHE/'index.json').read_text(encoding='utf-8'))
items={}
pools={}
bound_page=source.fetch('Socket-bound_Augments')
bound=set(re.findall(r'<a class="whiteitem SoulCore"[^>]*href="([^"]+)"',bound_page))
for slug in list(index['classes'])+['Grasping_Mail']:
    _,zh,_=source.parse(slug)
    _,en,_=source.parse(slug,'us')
    def href(r):
        return re.search(r'href="([^"]+)"',r['Name']).group(1)
    rules={}
    for kind in groups:
        english={href(r):r for r in en.get(kind,[])}
        for row in zh.get(kind,[]):
            key=href(row)
            name=source.text(row['Name'])
            if not name:continue
            other=english.get(key)
            items[key]={'name':name,'kind':kind,'unique':bool(row.get('Unique')),'bound':key in bound,'level':int(row['Level']),'english':source.text(other['Name']) if other else key.replace('_',' ')}
            rules[key]={'effect':localized(source.text(row['str'])),'english':localized(source.text(other['str']),'us') if other else ''}
    for row in zh.get('bonded',[]):
        key=href(row)
        if key in rules:rules[key]['bonded']=localized(source.text(row['str']))
    if rules:pools['Body_Armours_Grasping_Mail' if slug=='Grasping_Mail' else slug]=rules
path=source.ROOT/'web'/'socketables.js'
path.write_text('globalThis.SOCKETABLES='+json.dumps({'items':items,'pools':pools},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(len(items),'augments',len(pools),'pools')
