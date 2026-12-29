const BASES={
  "Boots_str": [
    "粗糙脛甲",
    "鐵鍛脛甲",
    "青銅脛甲",
    "鑲邊脛甲",
    "岩石脛甲",
    "礁鋼脛甲",
    "豐碑脛甲",
    "圖騰脛甲",
    "黃金脛甲",
    "鎧甲脛甲",
    "獅心脛甲",
    "優雅脛甲",
    "雕刻脛甲",
    "壁壘脛甲",
    "華麗脛甲",
    "瓦爾脛甲",
    "塔薩里奧脛甲"
  ],
  "Boots_dex": [
    "生皮長靴",
    "飾帶長靴",
    "浮雕長靴",
    "蜥蜴鱗長靴",
    "閃耀長靴",
    "皮甲長靴",
    "刺繡長靴",
    "綑綁長靴",
    "光滑長靴",
    "蛇鱗長靴",
    "繫帶長靴",
    "騎兵長靴",
    "龍鱗長靴",
    "龍膚長靴"
  ],
  "Boots_int": [
    "乾草便鞋",
    "裹腳便鞋",
    "格子便鞋",
    "絲綢便鞋",
    "羽毛便鞋",
    "亞麻便鞋",
    "鑲釘便鞋",
    "精美便鞋",
    "飾帶便鞋",
    "鐲子便鞋",
    "優雅便鞋",
    "沙丘行者便鞋",
    "綑綁便鞋",
    "奢華便鞋",
    "沙誓便鞋",
    "絲克瑪便鞋"
  ],
  "Boots_str_dex": [
    "鎖甲鎧靴",
    "加固鎧靴",
    "疊層鎧靴",
    "遮蓋鎧靴",
    "易曲鎧靴",
    "醒目鎧靴",
    "軍旅鎧靴",
    "金刺繡鎧靴",
    "堅堡鎧靴",
    "老兵鎧靴",
    "高貴鎧靴",
    "要塞鎧靴",
    "烏鋼鎧靴"
  ],
  "Boots_str_int": [
    "襯墊護腿",
    "牢固護腿",
    "堅皮護腿",
    "編織者護腿",
    "鍍金護腿",
    "虔誠護腿",
    "遠古護腿",
    "信徒護腿",
    "綑綁護腿",
    "薩滿護腿",
    "信仰護腿",
    "使徒護腿",
    "術士護腿",
    "隱祕護腿"
  ],
  "Boots_dex_int": [
    "磨損輕鞋",
    "縫紉輕鞋",
    "狩獵輕鞋",
    "鋼尖輕鞋",
    "絲絨輕鞋",
    "片狀輕鞋",
    "旅行者輕鞋",
    "銀扣輕鞋",
    "樹行者輕鞋",
    "漫遊者輕鞋",
    "護符輕鞋",
    "速行輕鞋",
    "捷足輕鞋"
  ]
}

// 英文基底對照：pob2 0.3.0 zh-TW 翻譯匯出，六種便鞋由台服編年史補齊。
const ENGLISH_BASES={
  "Adherent Leggings": "信徒護腿",
  "Ancient Leggings": "遠古護腿",
  "Apostle Leggings": "使徒護腿",
  "Bangled Sandals": "鐲子便鞋",
  "Bastion Sabatons": "堅堡鎧靴",
  "Blacksteel Sabatons": "烏鋼鎧靴",
  "Bladed Shoes": "片狀輕鞋",
  "Bold Sabatons": "醒目鎧靴",
  "Bound Boots": "綑綁長靴",
  "Bound Leggings": "綑綁護腿",
  "Bound Sandals": "綑綁便鞋",
  "Braced Sabatons": "加固鎧靴",
  "Bronze Greaves": "青銅脛甲",
  "Bulwark Greaves": "壁壘脛甲",
  "Carved Greaves": "雕刻脛甲",
  "Cavalry Boots": "騎兵長靴",
  "Charmed Shoes": "護符輕鞋",
  "Cinched Boots": "繫帶長靴",
  "Covered Sabatons": "遮蓋鎧靴",
  "Cryptic Leggings": "隱祕護腿",
  "Daggerfoot Shoes": "捷足輕鞋",
  "Dragonscale Boots": "龍鱗長靴",
  "Drakeskin Boots": "龍膚長靴",
  "Dunerunner Sandals": "沙丘行者便鞋",
  "Elaborate Sandals": "精美便鞋",
  "Elegant Greaves": "優雅脛甲",
  "Elegant Slippers": "優雅便鞋",
  "Embossed Boots": "浮雕長靴",
  "Embroidered Boots": "刺繡長靴",
  "Faithful Leggings": "信仰護腿",
  "Feathered Sandals": "羽毛便鞋",
  "Flared Boots": "閃耀長靴",
  "Flax Sandals": "亞麻便鞋",
  "Flexile Sabatons": "易曲鎧靴",
  "Fortress Sabatons": "要塞鎧靴",
  "Frayed Shoes": "磨損輕鞋",
  "Gilt Leggings": "鍍金護腿",
  "Golden Greaves": "黃金脛甲",
  "Goldwork Sabatons": "金刺繡鎧靴",
  "Hunting Shoes": "狩獵輕鞋",
  "Iron Greaves": "鐵鍛脛甲",
  "Laced Boots": "飾帶長靴",
  "Laced Sandals": "飾帶便鞋",
  "Lattice Sandals": "格子便鞋",
  "Leatherplate Boots": "皮甲長靴",
  "Lionheart Greaves": "獅心脛甲",
  "Lizardscale Boots": "蜥蜴鱗長靴",
  "Luxurious Slippers": "奢華便鞋",
  "Mail Sabatons": "鎖甲鎧靴",
  "Monument Greaves": "豐碑脛甲",
  "Noble Sabatons": "高貴鎧靴",
  "Ornate Greaves": "華麗脛甲",
  "Padded Leggings": "襯墊護腿",
  "Pelt Leggings": "堅皮護腿",
  "Pious Leggings": "虔誠護腿",
  "Plated Greaves": "鎧甲脛甲",
  "Quickslip Shoes": "速行輕鞋",
  "Rawhide Boots": "生皮長靴",
  "Reefsteel Greaves": "礁鋼脛甲",
  "Rough Greaves": "粗糙脛甲",
  "Sandsworn Sandals": "沙誓便鞋",
  "Secured Leggings": "牢固護腿",
  "Sekhema Sandals": "絲克瑪便鞋",
  "Serpentscale Boots": "蛇鱗長靴",
  "Shamanistic Leggings": "薩滿護腿",
  "Silk Slippers": "絲綢便鞋",
  "Silverbuckled Shoes": "銀扣輕鞋",
  "Sleek Boots": "光滑長靴",
  "Soldiering Sabatons": "軍旅鎧靴",
  "Stacked Sabatons": "疊層鎧靴",
  "Steelpoint Shoes": "鋼尖輕鞋",
  "Stone Greaves": "岩石脛甲",
  "Straw Sandals": "乾草便鞋",
  "Studded Sandals": "鑲釘便鞋",
  "Tasalian Greaves": "塔薩里奧脛甲",
  "Threaded Shoes": "縫紉輕鞋",
  "Totemic Greaves": "圖騰脛甲",
  "Treerunner Shoes": "樹行者輕鞋",
  "Trimmed Greaves": "鑲邊脛甲",
  "Vaal Greaves": "瓦爾脛甲",
  "Velour Shoes": "絲絨輕鞋",
  "Veteran Sabatons": "老兵鎧靴",
  "Wanderer Shoes": "漫遊者輕鞋",
  "Warlock Leggings": "術士護腿",
  "Wayfarer Shoes": "旅行者輕鞋",
  "Weaver Leggings": "編織者護腿",
  "Wrapped Sandals": "裹腳便鞋"
}
const equipmentCatalog=globalThis.EQUIPMENT||{}
const specialBases=new Set()
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 if(!BASES[slug]){
  BASES[slug]=Object.keys(entry.bases)
  POOLS[slug]=entry.normal
  ABYSS[slug]=entry.abyss
 }else{
  BASES[slug]=[...new Set([...BASES[slug],...Object.keys(entry.bases)])]
 }
 for(const [zh,en] of Object.entries(entry.bases))if(!ENGLISH_BASES[en])ENGLISH_BASES[en]=zh
 for(const [zh,en] of Object.entries(entry.specialBases||{})){
  specialBases.add(zh)
  if(!BASES[slug].includes(zh))BASES[slug].push(zh)
  if(!ENGLISH_BASES[en])ENGLISH_BASES[en]=zh
 }
}

// PoB2 1.0.0 zh-TW base-to-slug mapping. Fixed/variant-specific effects are not random affixes.
const verifiedSpecialBases={"符煉串珠頭環":"Helmets_int","符煉乾草便鞋":"Boots_int","符煉伐倒巨棍棒":"Two_Hand_Maces","符煉俠客鎧甲":"Body_Armours_str","符煉修士裝束":"Body_Armours_dex_int","符煉假面之盔":"Helmets_str_dex","符煉元素使長袍":"Body_Armours_int","符煉兇猛巨盔":"Helmets_str","符煉先祖鎖甲":"Body_Armours_str_dex","符煉冰川堡壘":"Tower_Shields","符煉凱斯之衣":"Body_Armours_int","符煉分層鎖甲":"Body_Armours_str_dex","符煉分段護腕":"Gloves_dex","符煉制裁者外衣":"Body_Armours_dex_int","符煉刺客裝束":"Body_Armours_dex_int","符煉刺繡手套":"Gloves_int","符煉加固塔盾":"Tower_Shields","符煉加固鎧靴":"Boots_str_dex","符煉加固長手套":"Gloves_str","符煉加長細杖":"Quarterstaves","符煉古老護衛盾":"Targes","符煉吸血長劍":"Two_Hand_Swords","符煉咒術師長袍":"Body_Armours_int","符煉堅固之面":"Helmets_dex_int","符煉堅鋼鎧甲":"Body_Armours_str","符煉壁壘塔盾":"Tower_Shields","符煉士兵巨盔":"Helmets_str","符煉天鵝絨便帽":"Helmets_dex","符煉奢華之冠":"Helmets_str_int","符煉奧術之衣":"Body_Armours_int","符煉嫩枝頭環":"Helmets_int","符煉學士法衣":"Body_Armours_int","符煉宏偉華服":"Body_Armours_str_dex_int","符煉家徽紋章盾":"Crest_Shields","符煉家族魔符":"Talismans","符煉實用裹手":"Gloves_dex_int","符煉寶石手套":"Gloves_int","符煉尊敬法衣":"Body_Armours_str_int","符煉尖刺輕盾":"Bucklers","符煉尖頂巨盔":"Helmets_str","符煉層壓輕盾":"Bucklers","符煉層板護手":"Gloves_str_dex","符煉岩石脛甲":"Boots_str","符煉巨靈巨盔":"Helmets_str","符煉巫毒法器":"Foci","符煉帶扣裹手":"Gloves_dex_int","符煉幻象鎖鏈":"Amulets","符煉幽暗寶冠":"Helmets_str_int","符煉庇護之盔":"Helmets_str_dex","符煉庇護細杖":"Quarterstaves","符煉彩繪塔盾":"Tower_Shields","符煉徽印紋章盾":"Crest_Shields","符煉怪異攻城錘":"Two_Hand_Maces","符煉恐喙鳥皮外套":"Body_Armours_dex","符煉戰士巨盔":"Helmets_str","符煉打蠟外衣":"Body_Armours_dex_int","符煉投機者外衣":"Body_Armours_dex_int","符煉拋光護手":"Gloves_str_dex","符煉排列輕盾":"Bucklers","符煉探索者護甲":"Body_Armours_str_dex","符煉撕裂手套":"Gloves_int","符煉教士法衣":"Body_Armours_str_int","符煉教徒之冠":"Helmets_str_int","符煉斗篷之盔":"Helmets_str_dex","符煉斗篷鎖甲":"Body_Armours_str_dex","符煉斥侯背心":"Body_Armours_dex","符煉新月圓盾":"Targes","符煉旅人外衣":"Body_Armours_dex_int","符煉暗淡手套":"Gloves_int","符煉暮光頭冠":"Helmets_int","符煉朝聖者法衣":"Body_Armours_str_int","符煉木製棍棒":"One_Hand_Maces","符煉木頭輕盾":"Bucklers","符煉朽木塔盾":"Tower_Shields","符煉枝條法器":"Foci","符煉枝條頭冠":"Helmets_int","符煉格子便鞋":"Boots_int","符煉棘刺護腕":"Gloves_dex","符煉橡木巨錘":"Two_Hand_Maces","符煉歌德細杖":"Quarterstaves","符煉死亡之面":"Helmets_dex_int","符煉殉難之冠":"Helmets_str_int","符煉殘毀手套":"Gloves_str","符煉殘破長袍":"Body_Armours_int","符煉毒蛇便帽":"Helmets_dex","符煉毛氈便帽":"Helmets_dex","符煉水晶法器":"Foci","符煉沉重之冠":"Helmets_str_int","符煉泰坦長手套":"Gloves_str","符煉流浪者護甲":"Body_Armours_str_dex","符煉浮雕長靴":"Boots_dex","符煉海盜便帽":"Helmets_dex","符煉海靈鱗手套":"Gloves_int","符煉淬鍊長手套":"Gloves_str","符煉潮汐先知披肩":"Body_Armours_str_int","符煉烏鴉披肩":"Body_Armours_str_int","符煉牢固護腿":"Boots_str_int","符煉犄角之冠":"Helmets_str_int","符煉狩獵輕鞋":"Boots_dex_int","符煉獵者之兜":"Helmets_dex","符煉獻祭披肩":"Body_Armours_str_int","符煉獻祭法衣":"Body_Armours_str_dex_int","符煉瑪格思頭冠":"Helmets_int","符煉環鎖護手":"Gloves_str_dex","符煉瓦爾塔盾":"Tower_Shields","符煉瓦爾胸甲":"Body_Armours_str","符煉生鏽胸甲":"Body_Armours_str","符煉疊層鎧靴":"Boots_str_dex","符煉疾行者背心":"Body_Armours_dex","符煉皮革兜帽":"Helmets_dex","符煉皮革背心":"Body_Armours_dex","符煉皮革輕盾":"Bucklers","符煉盜賊護甲":"Body_Armours_str_dex","符煉盤繞裹手":"Gloves_dex_int","符煉硬木圓盾":"Targes","符煉磨損輕鞋":"Boots_dex_int","符煉磨煉塔盾":"Tower_Shields","符煉磨難棍棒":"One_Hand_Maces","符煉礁鋼脛甲":"Boots_str","符煉神化紋章盾":"Crest_Shields","符煉祭壇長袍":"Body_Armours_int","符煉禍害之衣":"Body_Armours_int","符煉穩固護腕":"Gloves_dex","符煉符印紋章盾":"Crest_Shields","符煉符文尖叉":"Wands","符煉籠罩背心":"Body_Armours_dex","符煉粗糙脛甲":"Boots_str","符煉粗製之面":"Helmets_dex_int","符煉精妙手套":"Gloves_int","符煉精美背心":"Body_Armours_dex","符煉精良護腕":"Gloves_dex","符煉紋刻法器":"Foci","符煉紋章塔盾":"Tower_Shields","符煉結實長手套":"Gloves_str","符煉絲絨輕鞋":"Boots_dex_int","符煉絲綢便鞋":"Boots_int","符煉絲質之袍":"Body_Armours_int","符煉綁帶兜帽":"Helmets_dex","符煉維里西姆腕帶":"Gloves_str_int","符煉緊繃十字弓":"Crossbows","符煉緊閉之盔":"Helmets_str_dex","符煉編織法器":"Foci","符煉縫合手套":"Gloves_int","符煉縫紉輕鞋":"Boots_dex_int","符煉繩索腕帶":"Gloves_str_int","符煉繫帶長靴":"Boots_dex","符煉纏繞巨盔":"Helmets_str","符煉羽毛便帽":"Helmets_dex","符煉羽毛便鞋":"Boots_int","符煉羽毛長袍":"Body_Armours_int","符煉羽毛頭冠":"Helmets_int","符煉羽飾法器":"Foci","符煉翠玉頭冠":"Helmets_int","符煉脊狀輕盾":"Bucklers","符煉苦行者裝束":"Body_Armours_dex_int","符煉英雄護甲":"Body_Armours_str_dex","符煉菁英巨盔":"Helmets_str","符煉華貴環甲":"Body_Armours_str_int","符煉華麗輕盾":"Bucklers","符煉蕁麻魔符":"Talismans","符煉薩滿披肩":"Body_Armours_str_int","符煉蛇鱗外套":"Body_Armours_dex","符煉蜥蜴鱗長靴":"Boots_dex","符煉衛士護甲":"Body_Armours_str_dex","符煉裝飾之盔":"Helmets_str_dex","符煉裹腳便鞋":"Boots_int","符煉襯墊背心":"Body_Armours_dex","符煉警惕之盔":"Helmets_str_dex","符煉護臉之面":"Helmets_dex_int","符煉豐碑脛甲":"Boots_str","符煉貪婪鎧甲":"Body_Armours_str_dex_int","符煉走私者外套":"Body_Armours_dex","符煉追獵者外套":"Body_Armours_dex","符煉連身鎧甲":"Body_Armours_str","符煉遠古護腿":"Boots_str_int","符煉遠古護面盔":"Helmets_str_dex","符煉遠古鎖甲":"Body_Armours_str_int","符煉遮蓋鎧靴":"Boots_str_dex","符煉還願之衣":"Body_Armours_int","符煉邊緣之盔":"Helmets_str_dex","符煉部落之面":"Helmets_dex_int","符煉酋長胸甲":"Body_Armours_str","符煉醒目鎧靴":"Boots_str_dex","符煉重革腰帶":"Belts","符煉野性標記":"Body_Armours_dex_int","符煉金鑄腕帶":"Gloves_str_int","符煉鉚接長手套":"Gloves_str","符煉鉚釘長靴":"Boots_dex","符煉鋼板輕盾":"Bucklers","符煉錯綜紋章盾":"Crest_Shields","符煉鍍金法衣":"Body_Armours_str_int","符煉鍍金頭環":"Helmets_int","符煉鍛鐵之冠":"Helmets_str_int","符煉鍛鐵胸甲":"Body_Armours_str","符煉鍛鐵輕盾":"Bucklers","符煉鎖甲法衣":"Body_Armours_str_int","符煉鎖甲鎧靴":"Boots_str_dex","符煉鎖鍊鎖甲":"Body_Armours_str_dex","符煉鎖鍊頭冠":"Helmets_int","符煉鎧甲護手":"Gloves_str_dex","符煉鏽蝕巨盔":"Helmets_str","符煉鐵木長矛":"Spears","符煉鐵甲法衣":"Body_Armours_str_int","符煉鐵鍛脛甲":"Boots_str","符煉鑄模長手套":"Gloves_str","符煉鑲邊脛甲":"Boots_str","符煉鑲釘巨棍棒":"Two_Hand_Maces","符煉鑲釘背心":"Body_Armours_dex","符煉陰影之面":"Helmets_dex_int","符煉陳舊腕帶":"Gloves_str_int","符煉障壁塔盾":"Tower_Shields","符煉隱匿之面":"Helmets_dex_int","符煉隱士裝束":"Body_Armours_dex_int","符煉隱秘裹手":"Gloves_dex_int","符煉隱者裝束":"Body_Armours_dex_int","符煉隱蔽兜帽":"Helmets_dex","符煉雙層護手":"Gloves_str_dex","符煉雙生十字弓":"Crossbows","符煉靈像塔盾":"Tower_Shields","符煉靈鹿法器":"Foci","符煉青銅脛甲":"Boots_str","符煉音調法器":"Foci","符煉響聲紋章盾":"Crest_Shields","符煉預兆紋章盾":"Crest_Shields","符煉風帽之面":"Helmets_dex_int","符煉飾帶長靴":"Boots_dex","符煉飾裝大衣":"Body_Armours_dex","符煉馬拉克斯胸甲":"Body_Armours_str","符煉騎士護甲":"Body_Armours_str_dex","符煉骸骨之衣":"Body_Armours_int","符煉魂骨之冠":"Helmets_str_int","符煉鱗片鎖甲":"Body_Armours_str_dex","符煉麂皮護腕":"Gloves_dex","符煉麻布裹手":"Gloves_dex_int","符煉黃金頭環":"Helmets_int","符煉黑鋼塔盾":"Tower_Shields","符鍛串珠頭環":"Helmets_int","符鍛乾草便鞋":"Boots_int","符鍛亞麻便鞋":"Boots_int","符鍛亮澤護腕":"Gloves_dex","符鍛伐倒巨棍棒":"Two_Hand_Maces","符鍛使徒護腿":"Boots_str_int","符鍛保衛之盔":"Helmets_str_dex","符鍛俠客鎧甲":"Body_Armours_str","符鍛信仰護腿":"Boots_str_int","符鍛信徒之衣":"Body_Armours_int","符鍛修士裝束":"Body_Armours_dex_int","符鍛假面之盔":"Helmets_str_dex","符鍛假面巨盔":"Helmets_str","符鍛僧侶裝束":"Body_Armours_dex_int","符鍛儀式長袍":"Body_Armours_int","符鍛優雅便鞋":"Boots_int","符鍛優雅巨盔":"Helmets_str","符鍛優雅脛甲":"Boots_str","符鍛優雅裹手":"Gloves_dex_int","符鍛優雅鎧甲":"Body_Armours_str","符鍛元素使長袍":"Body_Armours_int","符鍛兇猛巨盔":"Helmets_str","符鍛先知紋章盾":"Crest_Shields","符鍛先祖塔盾":"Tower_Shields","符鍛先祖鎖甲":"Body_Armours_str_dex","符鍛先祖頭冠":"Helmets_int","符鍛光滑外衣":"Body_Armours_dex_int","符鍛冠軍胸甲":"Body_Armours_str","符鍛冷酷手套":"Gloves_int","符鍛凱斯之衣":"Body_Armours_int","符鍛出血匕首":"Daggers","符鍛刃緣輕盾":"Bucklers","符鍛刃衛輕盾":"Bucklers","符鍛分層圓盾":"Targes","符鍛分層背心":"Body_Armours_dex","符鍛分層鎖甲":"Body_Armours_str_dex","符鍛分段護腕":"Gloves_dex","符鍛判官之冠":"Helmets_str_int","符鍛制裁者外衣":"Body_Armours_dex_int","符鍛刺客裝束":"Body_Armours_dex_int","符鍛刺繡手套":"Gloves_int","符鍛刺繡長靴":"Boots_dex","符鍛剛愎紋章盾":"Crest_Shields","符鍛加固塔盾":"Tower_Shields","符鍛加固鎧靴":"Boots_str_dex","符鍛加固長手套":"Gloves_str","符鍛加長細杖":"Quarterstaves","符鍛勇士之盔":"Helmets_str_dex","符鍛勇士鎧甲":"Body_Armours_str","符鍛半手劍":"Two_Hand_Swords","符鍛卡爾葛腕帶":"Gloves_str_int","符鍛卡爾葛鍛造錘":"One_Hand_Maces","符鍛卡瑪薩頭冠":"Helmets_int","符鍛原始印記":"Body_Armours_dex_int","符鍛叉狀長矛":"Spears","符鍛反曲弓":"Bows","符鍛叢林頭冠":"Helmets_int","符鍛合成弓":"Bows","符鍛吸血長劍":"Two_Hand_Swords","符鍛咒術師長袍":"Body_Armours_int","符鍛啟蒙長袍":"Body_Armours_int","符鍛四分紋章盾":"Crest_Shields","符鍛圖騰脛甲":"Boots_str","符鍛地脈法器":"Foci","符鍛堅固之面":"Helmets_dex_int","符鍛堅固十字弓":"Crossbows","符鍛堅堡鎧靴":"Boots_str_dex","符鍛堅忍紋章盾":"Crest_Shields","符鍛堅皮披肩":"Body_Armours_str_int","符鍛堅皮護腿":"Boots_str_int","符鍛堅鋼鎧甲":"Body_Armours_str","符鍛塔薩里奧法器":"Foci","符鍛塔薩里奧脛甲":"Boots_str","符鍛塔赫亞塔盾":"Tower_Shields","符鍛壁壘塔盾":"Tower_Shields","符鍛壁壘脛甲":"Boots_str","符鍛士兵巨盔":"Helmets_str","符鍛士兵胸甲":"Body_Armours_str","符鍛天冠頭冠":"Helmets_int","符鍛天鵝絨便帽":"Helmets_dex","符鍛奔流之衣":"Body_Armours_int","符鍛奔走者背心":"Body_Armours_dex","符鍛奢華之冠":"Helmets_str_int","符鍛奢華便鞋":"Boots_int","符鍛奢華手套":"Gloves_int","符鍛奢靡手套":"Gloves_int","符鍛奧札爾胸甲":"Body_Armours_str","符鍛奧術之衣":"Body_Armours_int","符鍛嫩枝頭環":"Helmets_int","符鍛學士法衣":"Body_Armours_int","符鍛守望巨盔":"Helmets_str","符鍛守護塔盾":"Tower_Shields","符鍛守護者之弓":"Bows","符鍛守護者巨盔":"Helmets_str","符鍛宏偉圓盾":"Targes","符鍛宏偉華服":"Body_Armours_str_dex_int","符鍛宏偉護腕":"Gloves_dex","符鍛宗派紋章盾":"Crest_Shields","符鍛家徽紋章盾":"Crest_Shields","符鍛家族魔符":"Talismans","符鍛實用裹手":"Gloves_dex_int","符鍛寶石手套":"Gloves_int","符鍛尊敬法衣":"Body_Armours_str_int","符鍛尖刺護腕":"Gloves_dex","符鍛尖刺輕盾":"Bucklers","符鍛尖衛輕盾":"Bucklers","符鍛尖銳重錘":"Two_Hand_Maces","符鍛尖頂巨盔":"Helmets_str","符鍛層壓輕盾":"Bucklers","符鍛層板護手":"Gloves_str_dex","符鍛岩石圓盾":"Targes","符鍛岩石塔盾":"Tower_Shields","符鍛岩石胸甲":"Body_Armours_str","符鍛岩石脛甲":"Boots_str","符鍛崇敬披肩":"Body_Armours_str_int","符鍛崩毀重錘":"Two_Hand_Maces","符鍛巨型長手套":"Gloves_str","符鍛巨靈巨盔":"Helmets_str","符鍛巫婆小刀":"Daggers","符鍛巫毒法器":"Foci","符鍛巫術師披肩":"Body_Armours_str_int","符鍛巫術頭冠":"Helmets_int","符鍛巴洛克圓盾":"Targes","符鍛巴洛克手套":"Gloves_int","符鍛帝國巨盔":"Helmets_str","符鍛帝國長袍":"Body_Armours_int","符鍛帶扣裹手":"Gloves_dex_int","符鍛庇護之盔":"Helmets_str_dex","符鍛弧形彎刀":"Two_Hand_Swords","符鍛強盜之面":"Helmets_dex_int","符鍛彩繪塔盾":"Tower_Shields","符鍛征服者鎧甲":"Body_Armours_str","符鍛德魯伊之冠":"Helmets_str_int","符鍛德魯伊法器":"Foci","符鍛徽印紋章盾":"Crest_Shields","符鍛徽印腕帶":"Gloves_str_int","符鍛忤逆塔盾":"Tower_Shields","符鍛快速打擊背心":"Body_Armours_dex","符鍛怒視紋章盾":"Crest_Shields","符鍛恐喙鳥皮外套":"Body_Armours_dex","符鍛惡徒護甲":"Body_Armours_str_dex","符鍛惡毒長袍":"Body_Armours_int","符鍛惡毒魔符":"Talismans","符鍛戰士巨盔":"Helmets_str","符鍛戰爭裹手":"Gloves_dex_int","符鍛戰爭長矛":"Spears","符鍛戰鎬":"One_Hand_Maces","符鍛打蠟外衣":"Body_Armours_dex_int","符鍛投機者外衣":"Body_Armours_dex_int","符鍛披風鎖甲":"Body_Armours_str_dex","符鍛拋光圓盾":"Targes","符鍛拋光護手":"Gloves_str_dex","符鍛指揮官巨盔":"Helmets_str","符鍛指揮官護手":"Gloves_str_dex","符鍛挑腸輕盾":"Bucklers","符鍛捷足輕鞋":"Boots_dex_int","符鍛排列輕盾":"Bucklers","符鍛探索者護甲":"Body_Armours_str_dex","符鍛撕裂手套":"Gloves_int","符鍛教士法衣":"Body_Armours_str_int","符鍛教徒之冠":"Helmets_str_int","符鍛教徒巨錘":"Two_Hand_Maces","符鍛教徒法器":"Foci","符鍛教徒護手":"Gloves_str_dex","符鍛斗篷之盔":"Helmets_str_dex","符鍛斗篷鎖甲":"Body_Armours_str_dex","符鍛斥侯背心":"Body_Armours_dex","符鍛新月圓盾":"Targes","符鍛新月細杖":"Quarterstaves","符鍛方陣塔盾":"Tower_Shields","符鍛旅人外衣":"Body_Armours_dex_int","符鍛易曲鎧靴":"Boots_str_dex","符鍛晨星":"One_Hand_Maces","符鍛暗淡手套":"Gloves_int","符鍛暮光頭冠":"Helmets_int","符鍛朝聖者法衣":"Body_Armours_str_int","符鍛木製棍棒":"One_Hand_Maces","符鍛木頭輕盾":"Bucklers","符鍛朽木塔盾":"Tower_Shields","符鍛束帶外套":"Body_Armours_dex","符鍛枝條法器":"Foci","符鍛枝條頭冠":"Helmets_int","符鍛格子便鞋":"Boots_int","符鍛棘刺護腕":"Gloves_dex","符鍛極盛法衣":"Body_Armours_str_int","符鍛楷模巨盔":"Helmets_str","符鍛榮耀戰鎧":"Body_Armours_str","符鍛樸素裝束":"Body_Armours_dex_int","符鍛樹行者輕鞋":"Boots_dex_int","符鍛橡木巨錘":"Two_Hand_Maces","符鍛歌德細杖":"Quarterstaves","符鍛正義腕帶":"Gloves_str_int","符鍛死亡之面":"Helmets_dex_int","符鍛死亡披肩":"Body_Armours_str_int","符鍛死亡鎖甲":"Body_Armours_str_dex","符鍛殉難之冠":"Helmets_str_int","符鍛殘毀手套":"Gloves_str","符鍛殘破長袍":"Body_Armours_int","符鍛毒蛇便帽":"Helmets_dex","符鍛毛氈便帽":"Helmets_dex","符鍛毛皮圓盾":"Targes","符鍛毛皮鎧甲":"Body_Armours_str","符鍛水晶法器":"Foci","符鍛決鬥之鎧":"Body_Armours_str","符鍛沉重之冠":"Helmets_str_int","符鍛沙丘行者便鞋":"Boots_int","符鍛沙漠便帽":"Helmets_dex","符鍛沙漠輕盾":"Bucklers","符鍛沙誓便鞋":"Boots_int","符鍛沙誓頭冠":"Helmets_int","符鍛河流之衣":"Body_Armours_int","符鍛法里登之面":"Helmets_dex_int","符鍛泰坦長手套":"Gloves_str","符鍛流氓外衣":"Body_Armours_dex_int","符鍛流浪者護甲":"Body_Armours_str_dex","符鍛浮雕長靴":"Boots_dex","符鍛海妖鱗手套":"Gloves_int","符鍛海洋風暴披肩":"Body_Armours_str_int","符鍛海盜便帽":"Helmets_dex","符鍛海盜外套":"Body_Armours_dex","符鍛海盜背心":"Body_Armours_dex","符鍛海靈鱗手套":"Gloves_int","符鍛淬鍊長手套":"Gloves_str","符鍛深淵胸甲":"Body_Armours_str","符鍛漫步者外衣":"Body_Armours_dex_int","符鍛漫遊者輕鞋":"Boots_dex_int","符鍛潛獵護腕":"Gloves_dex","符鍛潮汐先知披肩":"Body_Armours_str_int","符鍛烏鋼紋章盾":"Crest_Shields","符鍛烏鋼鎧靴":"Boots_str_dex","符鍛烏鐵護手":"Gloves_str_dex","符鍛烏鴉披肩":"Body_Armours_str_int","符鍛無畏之盔":"Helmets_str_dex","符鍛片狀輕鞋":"Boots_dex_int","符鍛牢固裹手":"Gloves_dex_int","符鍛牢固護腿":"Boots_str_int","符鍛犄角之冠":"Helmets_str_int","符鍛狂戰者巨盔":"Helmets_str","符鍛狂熱者之弓":"Bows","符鍛狂熱護手":"Gloves_str_dex","符鍛狩獵輕鞋":"Boots_dex_int","符鍛狩獵長矛":"Spears","符鍛狼皮披肩":"Body_Armours_str_int","符鍛猛獁圓盾":"Targes","符鍛獰笑之面":"Helmets_dex_int","符鍛獵者之兜":"Helmets_dex","符鍛獵鹿者之兜":"Helmets_dex","符鍛獻祭披肩":"Body_Armours_str_int","符鍛獻祭法衣":"Body_Armours_str_dex_int","符鍛玻璃利片":"Daggers","符鍛珍珠輕盾":"Bucklers","符鍛瑪格思法器":"Foci","符鍛瑪格思頭冠":"Helmets_int","符鍛環紋輕盾":"Bucklers","符鍛環鎖護手":"Gloves_str_dex","符鍛瓦爾塔盾":"Tower_Shields","符鍛瓦爾手套":"Gloves_int","符鍛瓦爾紋章盾":"Crest_Shields","符鍛瓦爾胸甲":"Body_Armours_str","符鍛瓦爾脛甲":"Boots_str","符鍛瓦爾裹手":"Gloves_dex_int","符鍛瓦爾長手套":"Gloves_str","符鍛生皮長靴":"Boots_dex","符鍛生鏽胸甲":"Body_Armours_str","符鍛疊層鎧靴":"Boots_str_dex","符鍛疾行者背心":"Body_Armours_dex","符鍛皇族塔盾":"Tower_Shields","符鍛皮甲長靴":"Boots_dex","符鍛皮革兜帽":"Helmets_dex","符鍛皮革背心":"Body_Armours_dex","符鍛皮革輕盾":"Bucklers","符鍛盜賊護甲":"Body_Armours_str_dex","符鍛盤繞裹手":"Gloves_dex_int","符鍛短劍":"One_Hand_Swords","符鍛短弓":"Bows","符鍛破舊兜帽":"Helmets_dex","符鍛硬化護腕":"Gloves_dex","符鍛硬木圓盾":"Targes","符鍛硬木長矛":"Spears","符鍛硬皮外套":"Body_Armours_dex","符鍛磨損輕鞋":"Boots_dex_int","符鍛磨煉塔盾":"Tower_Shields","符鍛礁鋼脛甲":"Boots_str","符鍛神化紋章盾":"Crest_Shields","符鍛神殿重錘":"Two_Hand_Maces","符鍛神禦輕盾":"Bucklers","符鍛神秘之衣":"Body_Armours_int","符鍛神聖之冠":"Helmets_str_int","符鍛神聖法器":"Foci","符鍛祭壇長袍":"Body_Armours_int","符鍛禍害之衣":"Body_Armours_int","符鍛秘術師之盔":"Helmets_str_dex","符鍛秘術披肩":"Body_Armours_str_int","符鍛穩固護腕":"Gloves_dex","符鍛穿刺十字弓":"Crossbows","符鍛競技鎖甲":"Body_Armours_str_dex","符鍛符印紋章盾":"Crest_Shields","符鍛符文法器":"Foci","符鍛符鍛劫掠者便帽":"Helmets_dex","符鍛符鍛捕獵者之兜":"Helmets_dex","符鍛籠罩背心":"Body_Armours_dex","符鍛粗糙脛甲":"Boots_str","符鍛粗製之面":"Helmets_dex_int","符鍛粗製弓":"Bows","符鍛精妙手套":"Gloves_int","符鍛精細長手套":"Gloves_str","符鍛精美便鞋":"Boots_int","符鍛精美背心":"Body_Armours_dex","符鍛精良護腕":"Gloves_dex","符鍛精製護腕":"Gloves_dex","符鍛紋刻法器":"Foci","符鍛紋刻護腕":"Gloves_dex","符鍛紋章塔盾":"Tower_Shields","符鍛紗布裹手":"Gloves_dex_int","符鍛結實長手套":"Gloves_str","符鍛統治者之冠":"Helmets_str_int","符鍛絲克瑪便鞋":"Boots_int","符鍛絲克瑪紋章盾":"Crest_Shields","符鍛絲絨輕鞋":"Boots_dex_int","符鍛絲綢便鞋":"Boots_int","符鍛絲質之袍":"Body_Armours_int","符鍛綁帶兜帽":"Helmets_dex","符鍛綑綁便鞋":"Boots_int","符鍛綑綁腕帶":"Gloves_str_int","符鍛緊縛護腕":"Gloves_dex","符鍛緊繃十字弓":"Crossbows","符鍛緊閉之盔":"Helmets_str_dex","符鍛編織便帽":"Helmets_dex","符鍛編織法器":"Foci","符鍛編織者護腿":"Boots_str_int","符鍛縫合手套":"Gloves_int","符鍛縫紉輕鞋":"Boots_dex_int","符鍛總督胸甲":"Body_Armours_str","符鍛繩索腕帶":"Gloves_str_int","符鍛繫帶長靴":"Boots_dex","符鍛纏繞便帽":"Helmets_dex","符鍛纏繞巨盔":"Helmets_str","符鍛纏繞細杖":"Quarterstaves","符鍛纖細之錘":"One_Hand_Maces","符鍛羽毛便帽":"Helmets_dex","符鍛羽毛便鞋":"Boots_int","符鍛羽毛圓盾":"Targes","符鍛羽毛長手套":"Gloves_str","符鍛羽毛長袍":"Body_Armours_int","符鍛羽毛頭冠":"Helmets_int","符鍛羽絨之衣":"Body_Armours_int","符鍛羽翅長矛":"Spears","符鍛羽飾法器":"Foci","符鍛翠玉頭冠":"Helmets_int","符鍛翱翔之面":"Helmets_dex_int","符鍛翱翔圓盾":"Targes","符鍛耀金圓盾":"Targes","符鍛耀金鎖甲":"Body_Armours_str_dex","符鍛老兵鎧靴":"Boots_str_dex","符鍛聖域之劍":"One_Hand_Swords","符鍛聖徒之冠":"Helmets_str_int","符鍛聖潔之冠":"Helmets_str_int","符鍛聖潔法器":"Foci","符鍛聖禮長袍":"Body_Armours_int","符鍛脊狀輕盾":"Bucklers","符鍛臨時十字弓":"Crossbows","符鍛苦行者裝束":"Body_Armours_dex_int","符鍛英雄護甲":"Body_Armours_str_dex","符鍛菁英巨盔":"Helmets_str","符鍛華麗脛甲":"Boots_str","符鍛華麗腕帶":"Gloves_str_int","符鍛華麗護手":"Gloves_str_dex","符鍛華麗輕盾":"Bucklers","符鍛華麗鎧甲":"Body_Armours_str","符鍛華麗長手套":"Gloves_str","符鍛蒼天紋章盾":"Crest_Shields","符鍛蕁麻魔符":"Talismans","符鍛薩滿披肩":"Body_Armours_str_int","符鍛薩滿護腿":"Boots_str_int","符鍛虔誠裝束":"Body_Armours_dex_int","符鍛虔誠護腿":"Boots_str_int","符鍛蛇鱗外套":"Body_Armours_dex","符鍛蛇鱗長靴":"Boots_dex","符鍛蜥蜴鱗外套":"Body_Armours_dex","符鍛蜥蜴鱗長靴":"Boots_dex","符鍛螺旋法器":"Foci","符鍛行軍之錘":"One_Hand_Maces","符鍛術士護腿":"Boots_str_int","符鍛衛士之盔":"Helmets_str_dex","符鍛衛士護甲":"Body_Armours_str_dex","符鍛裝飾之盔":"Helmets_str_dex","符鍛裝飾裹手":"Gloves_dex_int","符鍛裹腳便鞋":"Boots_int","符鍛裹頭便帽":"Helmets_dex","符鍛襯墊背心":"Body_Armours_dex","符鍛襯墊護腿":"Boots_str_int","符鍛要塞塔盾":"Tower_Shields","符鍛要塞鎧靴":"Boots_str_dex","符鍛訓鷹者外衣":"Body_Armours_dex_int","符鍛調和法器":"Foci","符鍛警惕之盔":"Helmets_str_dex","符鍛護符輕鞋":"Boots_dex_int","符鍛護臉之面":"Helmets_dex_int","符鍛變形魔符":"Talismans","符鍛豐碑脛甲":"Boots_str","符鍛貪婪鎧甲":"Body_Armours_str_dex_int","符鍛貴族頭環":"Helmets_int","符鍛走私者外套":"Body_Armours_dex","符鍛超載護甲":"Body_Armours_str_dex","符鍛輕蔑之面":"Helmets_dex_int","符鍛輝光腕帶":"Gloves_str_int","符鍛轟擊十字弓":"Crossbows","符鍛迅疾潛獵者外套":"Body_Armours_dex","符鍛追獵者外套":"Body_Armours_dex","符鍛追隨者腕帶":"Gloves_str_int","符鍛速行輕鞋":"Boots_dex_int","符鍛連身鎧甲":"Body_Armours_str","符鍛遊歷者外衣":"Body_Armours_dex_int","符鍛遠古腕帶":"Gloves_str_int","符鍛遠古輕盾":"Bucklers","符鍛遠古長手套":"Gloves_str","符鍛遮蓋鎧靴":"Boots_str_dex","符鍛遮蔽鎖甲":"Body_Armours_str_dex","符鍛還願之衣":"Body_Armours_int","符鍛邊緣之盔":"Helmets_str_dex","符鍛部下紋章盾":"Crest_Shields","符鍛部落之面":"Helmets_dex_int","符鍛酋長胸甲":"Body_Armours_str","符鍛醒目鎧靴":"Boots_str_dex","符鍛重型鎧甲":"Body_Armours_str","符鍛金鑄腕帶":"Gloves_str_int","符鍛鈍釘木棒":"One_Hand_Maces","符鍛鉚接長手套":"Gloves_str","符鍛鉚釘長靴":"Boots_dex","符鍛鉤刺護腕":"Gloves_dex","符鍛鉤刺長矛":"Spears","符鍛鋼尖細杖":"Quarterstaves","符鍛鋼尖輕鞋":"Boots_dex_int","符鍛鋼板輕盾":"Bucklers","符鍛鋼鎖護手":"Gloves_str_dex","符鍛錯綜紋章盾":"Crest_Shields","符鍛鍍金圓盾":"Targes","符鍛鍍金法衣":"Body_Armours_str_int","符鍛鍍金護腿":"Boots_str_int","符鍛鍍金頭環":"Helmets_int","符鍛鍛造重錘":"Two_Hand_Maces","符鍛鍛鐵之冠":"Helmets_str_int","符鍛鍛鐵胸甲":"Body_Armours_str","符鍛鍛鐵輕盾":"Bucklers","符鍛鎖甲法衣":"Body_Armours_str_int","符鍛鎖甲鎧靴":"Boots_str_dex","符鍛鎖鍊鎖甲":"Body_Armours_str_dex","符鍛鎖鍊頭冠":"Helmets_int","符鍛鎧甲法衣":"Body_Armours_str_int","符鍛鎧甲護手":"Gloves_str_dex","符鍛鏽蝕巨盔":"Helmets_str","符鍛鐵木長矛":"Spears","符鍛鐵甲法衣":"Body_Armours_str_int","符鍛鐵鍛脛甲":"Boots_str","符鍛鑄模長手套":"Gloves_str","符鍛鑲嵌圓盾":"Targes","符鍛鑲邊脛甲":"Boots_str","符鍛鑲釘便鞋":"Boots_int","符鍛鑲釘圓盾":"Targes","符鍛鑲釘巨棍棒":"Two_Hand_Maces","符鍛鑲釘背心":"Body_Armours_dex","符鍛鑲釘長靴":"Boots_dex","符鍛鑿刻圓盾":"Targes","符鍛閃耀長靴":"Boots_dex","符鍛開拓者護甲":"Body_Armours_str_dex","符鍛陣列法器":"Foci","符鍛陰影之面":"Helmets_dex_int","符鍛陳舊腕帶":"Gloves_str_int","符鍛障壁塔盾":"Tower_Shields","符鍛隱匿之面":"Helmets_dex_int","符鍛隱士裝束":"Body_Armours_dex_int","符鍛隱祕之冠":"Helmets_str_int","符鍛隱祕護腿":"Boots_str_int","符鍛隱秘之盔":"Helmets_str_dex","符鍛隱秘裹手":"Gloves_dex_int","符鍛隱者裝束":"Body_Armours_dex_int","符鍛隱蔽兜帽":"Helmets_dex","符鍛隱蔽外衣":"Body_Armours_dex_int","符鍛雕刻圓盾":"Targes","符鍛雕刻脛甲":"Boots_str","符鍛雕心者披肩":"Body_Armours_str_int","符鍛雙層護手":"Gloves_str_dex","符鍛雙弦弓":"Bows","符鍛雙生十字弓":"Crossbows","符鍛靈像塔盾":"Tower_Shields","符鍛靈語者裝束":"Body_Armours_dex_int","符鍛靈鹿法器":"Foci","符鍛青銅脛甲":"Boots_str","符鍛音調法器":"Foci","符鍛響聲紋章盾":"Crest_Shields","符鍛響聲輕盾":"Bucklers","符鍛預兆紋章盾":"Crest_Shields","符鍛領主鎖甲":"Body_Armours_str_dex","符鍛風帽之面":"Helmets_dex_int","符鍛飛羽之面":"Helmets_dex_int","符鍛飛羽圓盾":"Targes","符鍛飼鷹者外衣":"Body_Armours_dex_int","符鍛飾帶長靴":"Boots_dex","符鍛飾裝大衣":"Body_Armours_dex","符鍛馬拉克斯胸甲":"Body_Armours_str","符鍛騎兵長靴":"Boots_dex","符鍛騎士護甲":"Body_Armours_str_dex","符鍛騎士長手套":"Gloves_str","符鍛骸骨之衣":"Body_Armours_int","符鍛高貴塔盾":"Tower_Shields","符鍛高貴巨盔":"Helmets_str","符鍛高貴鎧靴":"Boots_str_dex","符鍛高雅法器":"Foci","符鍛魂骨之冠":"Helmets_str_int","符鍛鱗片鎖甲":"Body_Armours_str_dex","符鍛麂皮護腕":"Gloves_dex","符鍛麻布裹手":"Gloves_dex_int","符鍛麻木巨錘":"Two_Hand_Maces","符鍛黃金塔盾":"Tower_Shields","符鍛黃金手套":"Gloves_int","符鍛黃金頭環":"Helmets_int","符鍛黑鋼塔盾":"Tower_Shields","符鍛龍膚長靴":"Boots_dex","符鍛龍鱗外套":"Body_Armours_dex","符鍛龍鱗長靴":"Boots_dex"}

// Undying Hate 1.0, Taiwan PoE2DB: 18 visible modifier descriptions; one blank row excluded.
const historicPool=[["被征服的能力值天賦也會賦予+{0}全部能力值",2.0,3.0],["被征服的能力值天賦也會賦予+{0}敏捷",4.0,8.0],["被征服的能力值天賦也會賦予+{0}智慧",4.0,8.0],["被征服的能力值天賦也會賦予+{0}力量",4.0,8.0],["被征服的能力值天賦技能也會賦予+{0}貢禮",2.0,5.0],["被征服的小型天賦也會賦予增加{0}%護甲值",2.0,4.0],["被征服的小型天賦也會賦予增加{0}%攻擊傷害",3.0,5.0],["被征服的小型天賦也會賦予增加{0}%混沌傷害",3.0,5.0],["被征服的小型天賦也會賦予增加{0}%元素異常狀態門檻",3.0,6.0],["被征服的小型天賦也會賦予增加{0}%元素傷害",3.0,5.0],["被征服的小型天賦也會賦予增加{0}%能量護盾",2.0,4.0],["被征服的小型天賦也會賦予增加{0}%閃避值",2.0,4.0],["被征服的小型天賦也會賦予增加{0}%生命回復率",2.0,3.0],["被征服的小型天賦也會賦予增加{0}%魔力回復率",2.0,3.0],["被征服的小型天賦也會賦予召喚物增加{0}%造成的傷害",3.0,5.0],["被征服的小型天賦也會賦予增加{0}%物理傷害",3.0,5.0],["被征服的小型天賦也會賦予增加{0}%法術傷害",3.0,5.0],["被征服的小型天賦也會賦予增加{0}%暈眩門檻",3.0,6.0]]
BASES.Historic_Jewels=["不朽恨意"]
POOLS.Historic_Jewels=[]
ABYSS.Historic_Jewels=[]
ENGLISH_BASES["Undying Hate"]="不朽恨意"
