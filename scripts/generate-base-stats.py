"""由 Path of Building PoE2 的基底資料產生武器與防具的基礎數值，依英文名稱對應台服基底。

用法：python scripts/generate-base-stats.py <pathofbuilding-poe2 目錄>
需要 web/data.js、web/bases.js 與 Node.js。查無對應的基底列在輸出，程式內標示為缺少資料。"""
import json,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1]).resolve()
commit=subprocess.run(['git','-C',str(source),'rev-parse','HEAD'],capture_output=True,text=True,check=True).stdout.strip()
number=r'(-?\d+(?:\.\d+)?)'
# 台服基底的英文名稱不含撇號。
plain=lambda name:re.sub("['’]",'',name)
stats={}
for path in sorted((source/'src/Data/Bases').glob('*.lua')):
 text=path.read_text(encoding='utf-8')
 for block in re.split(r'\nitemBases\[',text)[1:]:
  name=re.search(r'\n\tname = "([^"]+)"',block)
  name=name.group(1) if name else re.match(r'"([^"]+)"',block).group(1)
  name=plain(name)
  weapon=re.search(r'\n\tweapon = \{([^}]*)\}',block);armour=re.search(r'\n\tarmour = \{([^}]*)\}',block)
  fields={k:float(v) for k,v in re.findall(r'(\w+) = '+number,(weapon or armour).group(1))} if weapon or armour else {}
  if weapon and 'AttackRateBase' in fields:
   # 部分基底本身就是元素傷害，依物理、火焰、冰冷、閃電、混沌順序記錄。
   damage=[[fields.get(t+'Min',0),fields.get(t+'Max',0)] for t in ('Physical','Fire','Cold','Lightning','Chaos')]
   value={'d':damage if any(b for _,b in damage[1:]) else damage[:1],'s':fields['AttackRateBase']}
  elif armour and any(k in fields for k in ('Armour','Evasion','EnergyShield')):
   value={'a':fields.get('Armour',0),'e':fields.get('Evasion',0),'es':fields.get('EnergyShield',0)}
  else: continue
  # 數值隨角色等級變動的基底無法由裝備本身算出。
  if re.search(r'implicit = "[^"]*per 2 player levels',block): value=None
  if value: value=json.loads(json.dumps(value),parse_float=lambda s:int(float(s)) if float(s).is_integer() else float(s))
  if name in stats and stats[name]!=value: value=None
  stats[name]=value
query="""const fs=require('fs'),vm=require('vm');for(const f of ['data','bases'])vm.runInThisContext(fs.readFileSync('web/'+f+'.js','utf8'))
vm.runInThisContext(`const out=[];for(const [slug,e] of Object.entries(equipmentCatalog))for(const [tw,en] of [...Object.entries(e.bases||{}),...Object.entries(e.specialBases||{})])out.push([slug,tw,en]);
for(const [en,tw] of Object.entries(ENGLISH_BASES))if(!out.some(r=>r[1]===tw))out.push(['',tw,en]);console.log(JSON.stringify(out))`)"""
bases=json.loads(subprocess.run(['node','-e',query],cwd=ROOT,capture_output=True,text=True,check=True,encoding='utf-8').stdout)
result={tw:stats[en] for _,tw,en in bases if stats.get(plain(en))}
relevant=re.compile(r'Boots|Gloves|Helmets|Body_Armours|Shields|Targes|Bucklers|Foci|Sword|Axe|Mace|Bows|Crossbows|Daggers|Claws|Spears|Flails|Quarterstaves|Talismans')
missing=[(slug,tw,en,'衝突' if plain(en) in stats else '查無') for slug,tw,en in bases if relevant.search(slug) and tw not in result]
rows=',\n'.join(json.dumps(k,ensure_ascii=False)+':'+json.dumps(v,separators=(',',':')) for k,v in sorted(result.items()))
(ROOT/'web/base-stats.js').write_text("'use strict'\n// 由 scripts/generate-base-stats.py 產生。來源 Path of Building Community（MIT 授權）PoE2 "+commit+"，資料 © Grinding Gear Games。\n// d 為物理、火焰、冰冷、閃電、混沌傷害，s 為每秒攻擊次數；a、e、es 為護甲、閃避、能量護盾。\nconst BASE_STATS={\n"+rows+"\n}\n",encoding='utf-8',newline='\n')
print(len(result),'基底；缺少',len(missing))
for row in missing:print(*row)
