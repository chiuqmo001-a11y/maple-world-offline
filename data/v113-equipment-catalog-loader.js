/* Load MapleStory v113 EMS ordinary equipment and cash-fashion metadata. */
(function(){
"use strict";
window.MAPLE_V113_CATALOG_READY=(async function(){
 const root=window.MAPLE_REBUILD_DATA;
 if(!root||!root.resources)throw new Error("MAPLE_REBUILD_DATA is not ready");
 const resources=root.resources;
 if(!Array.isArray(resources.items))resources.items=[];
 if(!Array.isArray(resources.equipment))resources.equipment=[];
 // Repair verified legacy slot-label mistakes before the catalog is exposed to
 // the bag, equip controls, character renderer, or shop. These are old
 // v113-item-* records; the canonical v113 WZ catalog was used to cross-check
 // matching names and their actual equipment categories.
 const legacySlotCorrections={
  "4":"capId","5":"capId","6":"capId","7":"capId","8":"capId",
  "208":"capeId",
  "434":"gloveId","435":"gloveId","436":"gloveId","437":"gloveId",
  "573":"coatId","574":"coatId",
  "644":"coatId","645":"coatId","646":"coatId",
  "800":"capId","801":"capId","802":"capId","803":"capId",
  "809":"capId","810":"capId","811":"capId",
  "890":"coatId","891":"coatId","892":"coatId","893":"coatId","894":"coatId",
  "150":"accessoryId"
 };
 for(const item of [...resources.items,...resources.equipment]){
  const match=String(item.id||"").match(/^v113-item-(\d+)$/);
  if(!match)continue;
  const corrected=legacySlotCorrections[match[1]];
  if(corrected)item.slot=corrected;
 }

 const getJson=async path=>{const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw new Error(path+" HTTP "+r.status);return r.json();};
 const catalog=await getJson("data/v113-ordinary-equipment.json");
 const gearSourceIndex=await getJson("data/v113-character-gear-source-index.json");
 // Load the original v113 layer order table for the live character renderer.
 // If unavailable, the renderer keeps its existing safe fallback ordering.
 try{const zmap=await getJson("gear/zmap-order.json");const standard=zmap.standard||{};const overrides=Object.fromEntries(Object.entries(zmap.overrides||{}).map(([key,value])=>[key,Number(value?.order)]).filter(([,value])=>Number.isFinite(value)));window.MAPLE_WZ_ZMAP_ORDER={...standard,...overrides};}catch(error){console.warn("WZ zmap order unavailable; using renderer fallback:",error.message);}
 const availableSpriteCategories=new Set(["Cap","Accessory","Coat","Longcoat","Pants","Shoes","Glove"]);
 const gearSourceSets=Object.fromEntries(Object.entries(gearSourceIndex.categories||{}).filter(([category])=>availableSpriteCategories.has(category)).map(([category,ids])=>[category,new Set((ids||[]).map(String))]));
 // The live character renderer resolves WZ IDs through this keyed index.
 // The source file stores category -> ID arrays, so expose both padded and
 // normalized IDs without changing the original source-index data.
 const liveGearIndex=window.MAPLE_WZ_GEAR_INDEX||{};
 for(const [category,ids] of Object.entries(gearSourceIndex.categories||{}).filter(([category])=>availableSpriteCategories.has(category))){
  for(const raw of ids||[]){
   const fileId=String(raw).padStart(8,"0");
   const entry={category,fileId};
   liveGearIndex[fileId]=entry;
   liveGearIndex[String(Number(fileId))]=entry;
  }
 }
 window.MAPLE_WZ_GEAR_INDEX=liveGearIndex;
 const gearSourcePath=(category,id)=>gearSourceSets[String(category||"")]?.has(String(id||"").padStart(8,"0"))?"gear/"+String(category)+"/items/"+String(id||"").padStart(8,"0")+".json":"";
 // Existing records with canonical v113 WZ IDs must receive the same source metadata as newly inserted records.
 const verifiedFormalSlots={hat:"capId",top:"coatId",overall:"coatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
 for(const src of catalog.ordinary||[]){
  const id="v113-wz-"+String(src.wz_id),path=gearSourcePath(src.category,src.wz_id);
  const slot=verifiedFormalSlots[String(src.slot_group||"")];
  for(const list of [resources.items,resources.equipment,root.ordinaryEquipment||[]]){
   for(const item of list){
    if(String(item?.id)!==id)continue;
    item.sourceId=String(src.wz_id).padStart(8,"0");item.wzId=String(src.wz_id);
    item.wzCategory=String(src.category||"");item.slotGroup=String(src.slot_group||"");
    if(slot)item.slot=slot;
    item.spriteJsonPath=path;
    item.spriteStatus=path?"available":"catalog-only";
   }
  }
 }
 // Reconcile legacy v113-item records against the canonical WZ catalog by
 // exact, unique item name. This corrects old slot labels such as hats filed
 // under tops without guessing from translated names or sprite appearance.
 const formalSlots={hat:"capId",top:"coatId",overall:"longcoatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
 const canonicalByName=new Map();
 for(const row of catalog.ordinary||[]){
  const name=String(row.name||"").trim();
  if(!name)continue;
  if(!canonicalByName.has(name))canonicalByName.set(name,[]);
  canonicalByName.get(name).push(row);
 }
 let legacySlotsReconciled=0,legacySlotAmbiguous=0;
 const legacyReconciledIds=new Set(),legacyAmbiguousIds=new Set();
 for(const item of [...resources.items,...resources.equipment]){
  if(!/^v113-item-\d+$/.test(String(item.id||"")))continue;
  const matches=canonicalByName.get(String(item.name||"").trim())||[];
  if(matches.length!==1){if(matches.length>1&&!legacyAmbiguousIds.has(String(item.id))){legacyAmbiguousIds.add(String(item.id));legacySlotAmbiguous++;}continue;}
  const row=matches[0],slot=formalSlots[String(row.slot_group||"")];
  if(!slot)continue;
  item.slot=slot;
  item.slotGroup=String(row.slot_group);
  item.wzCategory=String(row.category||"");
  item.sourceId=String(row.wz_id||"");
  item.wzId=String(row.wz_id||"");
  item.spriteJsonPath=gearSourcePath(row.category,row.wz_id);
  item.spriteStatus=item.spriteJsonPath?"available":"catalog-only";
  if(!legacyReconciledIds.has(String(item.id))){legacyReconciledIds.add(String(item.id));legacySlotsReconciled++;}
 }
 // Legacy starter item v113-item-2 is the original white maple headband record.
 // Bind it to its actual v113 WZ sprite so old saves render without changing the saved item ID.
 for(const list of [resources.items,resources.equipment]){
  const legacyHeadband=list.find(x=>String(x.id)==="v113-item-2");
  if(legacyHeadband){legacyHeadband.slot="capId";legacyHeadband.wzCategory="Cap";legacyHeadband.sourceId="1002603";legacyHeadband.spriteJsonPath="gear/Cap/items/01002603.json";legacyHeadband.spriteStatus="available";}
  const legacySaunaSuit=list.find(x=>String(x.id)==="v113-item-1");
  if(legacySaunaSuit){legacySaunaSuit.slot="coatId";legacySaunaSuit.wzCategory="Longcoat";legacySaunaSuit.sourceId="1050018";legacySaunaSuit.wzId="1050018";legacySaunaSuit.spriteJsonPath="gear/Longcoat/items/01050018.json";legacySaunaSuit.spriteStatus="available";}
  const legacyTrainingSuit=list.find(x=>String(x.id)==="v113-item-827");
  if(legacyTrainingSuit){legacyTrainingSuit.slot="coatId";legacyTrainingSuit.wzCategory="Coat";legacyTrainingSuit.sourceId="1040017";legacyTrainingSuit.spriteJsonPath="gear/Coat/items/01040017.json";legacyTrainingSuit.spriteStatus="available";}
 }
 const spriteRows=Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[];
 const spriteById=new Map(spriteRows.map(x=>[String(x.sourceId||x.id||"").replace(/^0+/,""),x]));
 const ordinaryFormalSlots={hat:"capId",top:"coatId",overall:"longcoatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
 const existing=new Set([...resources.items,...resources.equipment,...(Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[])].map(x=>String(x.id)));
 let ordinaryAdded=0,ordinarySprites=0,ordinaryMissingNames=0,ordinaryWithDescriptions=0,cashAdded=0,cashCount=0,cashSpriteReady=0,cashSpriteCatalogOnly=0;
 const fashionSpriteFolders={Cap:"Cap",Coat:"Coat",Longcoat:"Longcoat",Pants:"Pants",Shoes:"Shoes",Glove:"Glove",Accessory:"Accessory",Cape:"Cape",Shield:"Shield",Weapon:"Weapon"};
 const fashionSpriteCache=new Map();
 for(const src of catalog.ordinary||[]){
  const id="v113-wz-"+String(src.wz_id);
  const sourcePath=gearSourcePath(src.category,src.wz_id);
  if(existing.has(id)){const prior=[...resources.items,...resources.equipment,...(Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[])].find(x=>String(x.id)===id);if(prior){if(!resources.items.includes(prior))resources.items.push(prior);if(!resources.equipment.includes(prior))resources.equipment.push(prior);}continue;}
  const sprite=spriteById.get(String(src.wz_id).replace(/^0+/,""));
  const hasSourceName=!!(src.name&&String(src.name).trim());
  const sourceDescription=String(src.description||src.desc||"");
  if(!hasSourceName)ordinaryMissingNames++;
  if(sourceDescription.trim())ordinaryWithDescriptions++;
  const item={id,sourceId:String(src.wz_id).padStart(8,"0"),sourceVersion:"MSv113 EMS",name:hasSourceName?String(src.name).trim():"未收錄名稱（WZ ID "+src.wz_id+"）",nameStatus:hasSourceName?"source-name-present":"source-name-missing",description:sourceDescription,descriptionSource:sourceDescription.trim()?"ordinary-catalog":"not-provided",type:"equipment",category:"原版普通裝備",wzCategory:src.category,slot:formalSlots[src.slot_group]||"",slotGroup:src.slot_group,cash:0,isCash:false,tradable:true,job:src.reqJob==null?"all":String(src.reqJob),level:Number(src.reqLevel)||0,reqLevel:Number(src.reqLevel)||0,atk:Number(src.incPAD)||0,matk:Number(src.incMAD)||0,def:Number(src.incPDD)||0,STR:Number(src.incSTR)||0,DEX:Number(src.incDEX)||0,INT:Number(src.incINT)||0,LUK:Number(src.incLUK)||0,maxHp:Number(src.incMHP)||0,maxMp:Number(src.incMMP)||0,acc:Number(src.incACC)||0,eva:Number(src.incEVA)||0,speed:Number(src.incSpeed)||0,jump:Number(src.incJump)||0,incPAD:Number(src.incPAD)||0,incMAD:Number(src.incMAD)||0,incPDD:Number(src.incPDD)||0,incMDD:Number(src.incMDD)||0,incSTR:Number(src.incSTR)||0,incDEX:Number(src.incDEX)||0,incINT:Number(src.incINT)||0,incLUK:Number(src.incLUK)||0,incMHP:Number(src.incMHP)||0,incMMP:Number(src.incMMP)||0,incACC:Number(src.incACC)||0,incEVA:Number(src.incEVA)||0,incSpeed:Number(src.incSpeed)||0,incJump:Number(src.incJump)||0,tuc:Number(src.tuc)||0,value:Number(src.price)||0,islot:src.islot||"",vslot:src.vslot||"",wzId:String(src.wz_id),spriteJsonPath:sourcePath,spriteStatus:sourcePath?"available":"catalog-only"};
  if(sprite&&Array.isArray(sprite.spriteLayers)){if(String(src.wz_id)!=="1002924"){item.spriteLayers=sprite.spriteLayers;item.spriteVerified=!!sprite.spriteVerified;item.wzExtracted=sprite.wzExtracted||null;ordinarySprites++;}else{item.spriteLayers=[];item.spriteVerified=false;item.wzLayerDisabled="cap-layer-alignment-fix";}}
  resources.items.push(item);resources.equipment.push(item);if(Array.isArray(root.ordinaryEquipment))root.ordinaryEquipment.push(item);existing.add(id);ordinaryAdded++;
 }
 let fashionStatus="missing";
 try{
  const fashion=await getJson("data/v113-cash-fashion.json");
  const rows=Array.isArray(fashion.items)?fashion.items:[];
  // Map cash-fashion records into the game's fixed 11 character-fashion slots.
  // islot MaPn means the item occupies the combined body+pants appearance slot;
  // the eight Weapon/Ri records are ring-slot skill-effect items, not hand weapons.
  // Face/Hair remain character-creator choices; PetEquip/TamingMob belong to
  // separate pet/mount systems and must not create extra character equipment slots.
  const slotFor=(x)=>{
   const c=String(x.category||"").toLowerCase(),s=String(x.islot||"");
   if(c==="cap")return "hat";
   if(c==="coat")return s==="MaPn"?"overall":"top";
   if(c==="longcoat")return "overall";
   if(c==="pants")return "pants";
   if(c==="shoes")return "shoes";
   if(c==="glove")return "gloves";
   if(c==="cape")return "cape";
   if(c==="shield")return "shield";
   if(c==="accessory")return "accessory";
   if(c==="ring"||(c==="weapon"&&s==="Ri"))return "ring";
   if(c==="weapon")return "weapon";
   return "";
  };
  const fashionRoleFor=(x)=>{
   const c=String(x.category||"").toLowerCase();
   if(c==="hair"||c==="face")return "creator-appearance";
   if(c==="petequip")return "pet-equipment";
   if(c==="tamingmob")return "mount";
   return slotFor(x)?"character-fashion":"unmapped";
  };
  for(const src of rows){
   const wz=String(src.item_id||src.wz_id||"");if(!wz)continue;
   const id="v113-cash-"+wz;if(existing.has(id))continue;
   const fashionCategory=String(src.category||"");
   const folder=fashionSpriteFolders[fashionCategory]&&!(fashionCategory==="Weapon"&&String(src.islot||"")==="Ri")?fashionSpriteFolders[fashionCategory]:"";
   const spriteJsonPath=folder?"gear/"+folder+"/items/"+wz.padStart(8,"0")+".json":"";
   if(spriteJsonPath)cashSpriteReady++;else cashSpriteCatalogOnly++;
   const item={id,sourceId:wz.padStart(8,"0"),sourceVersion:"MSv113 EMS",name:src.name||("時裝 "+wz),type:"equipment",category:"時裝",wzCategory:src.category,slot:slotFor(src),slotGroup:src.category,fashionRole:fashionRoleFor(src),cash:1,isCash:true,tradable:true,reqLevel:Number(src.reqLevel)||0,reqJob:src.reqJob??0,islot:src.islot||"",vslot:src.vslot||"",wzId:wz,spriteJsonPath,spriteStatus:spriteJsonPath?"available":"catalog-only",incPAD:Number(src.incPAD)||0,incMAD:Number(src.incMAD)||0,incPDD:Number(src.incPDD)||0,incMDD:Number(src.incMDD)||0,incSTR:Number(src.incSTR)||0,incDEX:Number(src.incDEX)||0,incINT:Number(src.incINT)||0,incLUK:Number(src.incLUK)||0};
   resources.items.push(item);resources.equipment.push(item);existing.add(id);cashAdded++;
  }
  cashCount=rows.length;fashionStatus="loaded";
  window.MAPLE_V113_FASHION_SPRITES={
   getPath:function(id){const item=resources.items.find(x=>String(x.id)===String(id));return item?.spriteJsonPath||"";},
   load:async function(id){
    const item=resources.items.find(x=>String(x.id)===String(id));
    if(!item||!item.isCash)return {ok:false,message:"找不到時裝道具。"};
    if(!item.spriteJsonPath)return {ok:false,message:"此分類目前只有目錄資料，尚無角色圖層檔。",status:"catalog-only",itemId:item.id};
    const path=item.spriteJsonPath;
    if(!fashionSpriteCache.has(path))fashionSpriteCache.set(path,getJson(path).catch(error=>{fashionSpriteCache.delete(path);throw error;}));
    const data=await fashionSpriteCache.get(path);
    const actions=data.actions||{},actionName=actions.stand1?"stand1":actions.stand2?"stand2":actions.default?"default":Object.keys(actions)[0]||"";
    const frames=actionName?(actions[actionName]?.frames||{}):{};
    const frameKey=Object.keys(frames).sort((a,b)=>Number(a)-Number(b))[0]||"";
    return {ok:true,itemId:item.id,path,category:data.category,action:actionName,frame:frameKey,data};
   },
   getStats:function(){return {supported:cashSpriteReady,catalogOnly:cashSpriteCatalogOnly,cached:fashionSpriteCache.size};}
  };
 }catch(e){fashionStatus="missing";console.warn("V113 cash fashion catalog not loaded:",e.message);}
 window.MAPLE_V113_CATALOG_INFO={ordinary:catalog.ordinary?.length||0,ordinaryAdded,ordinarySprites,ordinaryMissingNames,ordinaryWithDescriptions,legacySlotsReconciled,legacySlotAmbiguous,cashFashion:cashCount,cashAdded,cashSpriteReady,cashSpriteCatalogOnly,fashionStatus,version:catalog.version,region:catalog.region};
 window.dispatchEvent(new CustomEvent("mapleforest:catalog-ready",{detail:window.MAPLE_V113_CATALOG_INFO}));
 return window.MAPLE_V113_CATALOG_INFO;
})();
})();
