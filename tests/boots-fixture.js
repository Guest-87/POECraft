// 合成詞池只供驗算，不代表台服行情或權重。
const family=(id,side)=>({id,name:id,side,tiers:[{statText:'test',displayTier:1,ilvlReq:1,valueRange:[1,1],weight:1}]})
globalThis.POOLS={Boots_str:[family('IncreasedLife','prefix'),family('FireResistance','suffix'),family('MovementVelocity','prefix'),family('ColdResistance','suffix'),family('LightningResistance','suffix'),family('IncreasedMana','prefix')]}
globalThis.ABYSS={Boots_str:[family('Abyss','prefix')]}
