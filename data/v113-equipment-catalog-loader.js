/* Load MapleStory v113 EMS ordinary equipment and cash-fashion metadata. */
(function(){
"use strict";
window.MAPLE_V113_CATALOG_READY=(async function(){
 const root=window.MAPLE_REBUILD_DATA;
 if(!root||!root.resources)throw new Error("MAPLE_REBUILD_DATA is not ready");
 const resources=root.resources;
 if(!Array.isArray(resources.items))resources.items=[];
 if(!Array.isArray(resources.equipment))resources.equipment=[];
 // A legacy database may label a real WZ wearable as a generic item.
 // Its verified WZ slot/category is authoritative for equipability.
 const slotGroups={hat:"capId",top:"coatId",overall:"longcoatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
 const promoteVerifiedWearable=(item,slot)=>{
  if(!item||!slot||!Object.values(slotGroups).includes(slot))return false;
  item.type="equipment";item.category="原版普通裝備";item.slot=slot;item.cash=0;item.isCash=false;
  item.slotGroup=Object.keys(slotGroups).find(key=>slotGroups[key]===slot)||item.slotGroup||"";
  if(!resources.equipment.includes(item))resources.equipment.push(item);
  if(!resources.items.includes(item))resources.items.push(item);
  return true;
 };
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
 for(const item of [...resources.items,...resources.equipment,...(root.ordinaryEquipment||[])]){
  const match=String(item.id||"").match(/^v113-item-(\d+)$/);
  if(!match)continue;
  const corrected=legacySlotCorrections[match[1]];
  if(corrected)promoteVerifiedWearable(item,corrected);
 }

 const getJson=async path=>{const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw new Error(path+" HTTP "+r.status);return r.json();};
 const catalog=await getJson("data/v113-ordinary-equipment.json");
 window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG=Array.isArray(catalog.ordinary)?catalog.ordinary:[];
 const gearSourceIndex=await getJson("data/v113-character-gear-source-index.json");
 // Full EMS 113 Item.wz catalog: keep original raw WZ IDs as inventory IDs.
 // Icon index and atlas PNGs are local project assets; missing images remain visibly unassigned.
 try{window.MAPLE_EMS113_WZ_ICON_INDEX=await getJson("data/ems113-wz-icon-index.json");}catch(error){console.warn("EMS113 WZ icon index is not installed yet:",error.message);}
 const ordinaryItemCategories=new Set(["Cash","Consume","Etc","Install"]);const wzItemRows=(Array.isArray(window.MAPLE_WZ_GAMEPLAY_DATA?.items)?window.MAPLE_WZ_GAMEPLAY_DATA.items:[]).filter(src=>ordinaryItemCategories.has(String(src.category||""))&&!(src.info&&Number(src.info.follow)===1)&&!!String(src.name||"").trim());
 for(const src of wzItemRows){src.wzId=String(src.id||src.sourceId||"");src.wzCategory=String(src.category||"");src.sourceRegion="EMS";src.sourceVersion=113;src.source=src.source||"Item.wz + String.wz";}
 window.MAPLE_V113_WZ_ITEM_CATALOG=wzItemRows;
 // Full original EMS 113 Item.wz icon index, generated from the supplied extraction manifest.
 try{
  window.MAPLE_EMS113_ITEM_ICON_INDEX=await getJson("data/ems113-item-icon-index.json");
  window.MapleForestItemIconIndexPromise=Promise.resolve(window.MAPLE_EMS113_ITEM_ICON_INDEX);
 }catch(error){console.warn("EMS113 original Item.wz icon index unavailable:",error.message);}

 // Load the original v113 layer order table for the live character renderer.
 // If unavailable, the renderer keeps its existing safe fallback ordering.
 try{const zmap=await getJson("gear/zmap-order.json");const standard=zmap.standard||{};const overrides=Object.fromEntries(Object.entries(zmap.overrides||{}).map(([key,value])=>[key,Number(value?.order)]).filter(([,value])=>Number.isFinite(value)));window.MAPLE_WZ_ZMAP_ORDER={...standard,...overrides};}catch(error){console.warn("WZ zmap order unavailable; using renderer fallback:",error.message);}
 const availableSpriteCategories=new Set(["Cap","Accessory","Coat","Longcoat","Pants","Shoes","Glove","Cape","Shield","Weapon","Ring"]);
 const gearSourceSets=Object.fromEntries(Object.entries(gearSourceIndex.categories||{}).filter(([category])=>availableSpriteCategories.has(category)).map(([category,ids])=>[category,new Set((ids||[]).map(String))]));
 // Ring is present in the v113 ordinary catalog and has matching extracted item JSON,
 // although the legacy source index predates this category.
 gearSourceSets.Ring=new Set((catalog.ordinary||[]).filter(x=>x.category==="Ring").map(x=>String(x.wz_id)));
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
 for(const raw of gearSourceSets.Ring){const fileId=String(raw).padStart(8,"0"),entry={category:"Ring",fileId};liveGearIndex[fileId]=entry;liveGearIndex[String(Number(fileId))]=entry;}
 window.MAPLE_WZ_GEAR_INDEX=liveGearIndex;
 const gearSourcePath=(category,id)=>gearSourceSets[String(category||"")]?.has(String(id||"").padStart(8,"0"))?"gear/"+String(category)+"/items/"+String(id||"").padStart(8,"0")+".json":"";
 // Existing records with canonical v113 WZ IDs must receive the same source metadata as newly inserted records.
 const verifiedFormalSlots={hat:"capId",top:"coatId",overall:"longcoatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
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
  promoteVerifiedWearable(item,slot);
  item.slotGroup=String(row.slot_group);
  item.wzCategory=String(row.category||"");
  item.sourceId=String(row.wz_id||"").padStart(8,"0");
  item.wzId=String(row.wz_id||"");
  item.spriteJsonPath=gearSourcePath(row.category,row.wz_id);
  item.spriteStatus=item.spriteJsonPath?"available":"catalog-only";
  if(!legacyReconciledIds.has(String(item.id))){legacyReconciledIds.add(String(item.id));legacySlotsReconciled++;}
 }
 // Legacy starter item v113-item-2 is the original white maple headband record.
 // Bind it to its actual v113 WZ sprite so old saves render without changing the saved item ID.
 for(const list of [resources.items,resources.equipment]){
  const legacyHeadband=list.find(x=>String(x.id)==="v113-item-2");
  if(legacyHeadband){promoteVerifiedWearable(legacyHeadband,"capId");legacyHeadband.wzCategory="Cap";legacyHeadband.sourceId="01002603";legacyHeadband.wzId="1002603";legacyHeadband.spriteJsonPath="gear/Cap/items/01002603.json";legacyHeadband.spriteStatus="available";}
  const legacySaunaSuit=list.find(x=>String(x.id)==="v113-item-1");
  if(legacySaunaSuit){promoteVerifiedWearable(legacySaunaSuit,"longcoatId");legacySaunaSuit.wzCategory="Longcoat";legacySaunaSuit.sourceId="01050018";legacySaunaSuit.wzId="1050018";legacySaunaSuit.spriteJsonPath="gear/Longcoat/items/01050018.json";legacySaunaSuit.spriteStatus="available";}
  const legacyTrainingSuit=list.find(x=>String(x.id)==="v113-item-827");
  if(legacyTrainingSuit){promoteVerifiedWearable(legacyTrainingSuit,"coatId");legacyTrainingSuit.wzCategory="Coat";legacyTrainingSuit.sourceId="01040017";legacyTrainingSuit.wzId="1040017";legacyTrainingSuit.spriteJsonPath="gear/Coat/items/01040017.json";legacyTrainingSuit.spriteStatus="available";}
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
  if(existing.has(id)){
   const prior=[...resources.items,...resources.equipment,...(Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[])].find(x=>String(x.id)===id);
   if(prior){
    // Canonical WZ equipment data is authoritative when a matching ID was
    // previously loaded as a generic item from the base resource pack.
    const verifiedSlot=ordinaryFormalSlots[String(src.slot_group||"")];
    if(verifiedSlot){
     prior.type="equipment";
     prior.category="原版普通裝備";
     prior.slot=verifiedSlot;
     prior.slotGroup=String(src.slot_group||"");
     prior.wzCategory=String(src.category||"");
     prior.islot=String(src.islot||prior.islot||"");prior.vslot=String(src.vslot||prior.vslot||"");
     prior.sourceId=String(src.wz_id).padStart(8,"0");
     prior.wzId=String(src.wz_id);
     prior.spriteJsonPath=sourcePath;
     prior.spriteStatus=sourcePath?"available":"catalog-only";
     prior.cash=0;
     prior.isCash=false;
    }
    if(!resources.items.includes(prior))resources.items.push(prior);
    if(!resources.equipment.includes(prior))resources.equipment.push(prior);
   }
   continue;
  }
  const sprite=spriteById.get(String(src.wz_id).replace(/^0+/,""));
  const hasSourceName=!!(src.name&&String(src.name).trim());
  const sourceDescription=String(src.description||src.desc||"");
  if(!hasSourceName)ordinaryMissingNames++;
  if(sourceDescription.trim())ordinaryWithDescriptions++;
  const item={id,sourceId:String(src.wz_id).padStart(8,"0"),sourceVersion:"MSv113 EMS",name:hasSourceName?String(src.name).trim():"未收錄名稱（WZ ID "+src.wz_id+"）",nameStatus:hasSourceName?"source-name-present":"source-name-missing",description:sourceDescription,descriptionSource:sourceDescription.trim()?"ordinary-catalog":"not-provided",type:"equipment",category:"原版普通裝備",wzCategory:src.category,slot:formalSlots[src.slot_group]||"",slotGroup:src.slot_group,cash:0,isCash:false,tradable:true,job:src.reqJob==null?"all":String(src.reqJob),level:Number(src.reqLevel)||0,reqLevel:Number(src.reqLevel)||0,atk:Number(src.incPAD)||0,matk:Number(src.incMAD)||0,def:Number(src.incPDD)||0,STR:Number(src.incSTR)||0,DEX:Number(src.incDEX)||0,INT:Number(src.incINT)||0,LUK:Number(src.incLUK)||0,maxHp:Number(src.incMHP)||0,maxMp:Number(src.incMMP)||0,acc:Number(src.incACC)||0,eva:Number(src.incEVA)||0,speed:Number(src.incSpeed)||0,jump:Number(src.incJump)||0,incPAD:Number(src.incPAD)||0,incMAD:Number(src.incMAD)||0,incPDD:Number(src.incPDD)||0,incMDD:Number(src.incMDD)||0,incSTR:Number(src.incSTR)||0,incDEX:Number(src.incDEX)||0,incINT:Number(src.incINT)||0,incLUK:Number(src.incLUK)||0,incMHP:Number(src.incMHP)||0,incMMP:Number(src.incMMP)||0,incACC:Number(src.incACC)||0,incEVA:Number(src.incEVA)||0,incSpeed:Number(src.incSpeed)||0,incJump:Number(src.incJump)||0,tuc:Number(src.tuc)||0,value:Number(src.price)||0,islot:src.islot||"",vslot:src.vslot||"",wzId:String(src.wz_id),spriteJsonPath:sourcePath,spriteStatus:sourcePath?"available":"catalog-only"};
  if(sprite&&Array.isArray(sprite.spriteLayers)){if(String(src.wz_id)!=="1002924"){item.spriteLayers=sprite.spriteLayers;item.spriteVerified=!!sprite.spriteVerified;item.wzExtracted=sprite.wzExtracted||null;ordinarySprites++;}else{item.spriteLayers=[];item.spriteVerified=false;item.wzLayerDisabled="cap-layer-alignment-fix";}}
  const embeddedAppearance=(root.wzAppearance?.catalog||[]).find(x=>String(x.id||x.wz_id||x.sourceId||"").replace(/^0+(?=\d)/,"")===String(src.wz_id||"").replace(/^0+(?=\d)/,""));
  if(embeddedAppearance?.spriteLayers?.length&&!item.spriteLayers?.length){item.spriteLayers=embeddedAppearance.spriteLayers;item.spriteVerified=true;item.spriteStatus="available-embedded";}
  resources.items.push(item);resources.equipment.push(item);if(Array.isArray(root.ordinaryEquipment))root.ordinaryEquipment.push(item);existing.add(id);ordinaryAdded++;
 }
 // Canonicalize the WZ catalog onto the original ordinary-equipment records.
 // Existing v113 ordinary records keep their original numeric IDs and sprite data;
 // new WZ-only slots use the numeric WZ ID too. Never expose a parallel v113-wz-* item ID.
 const canonicalSlotAliases={hat:"capId",top:"coatId",overall:"longcoatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
 const normalizeWzId=value=>String(value??"").replace(/^0+(?=\d)/,"");
 const originalRows=Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[];
 const canonicalEquipment=[];
 for(const src of catalog.ordinary||[]){
  const wzId=String(src.wz_id),normalized=normalizeWzId(wzId),slotGroup=String(src.slot_group||"");
  const original=originalRows.find(x=>x&&x.type==="equipment"&&normalizeWzId(x.wzId||x.sourceId||x.id)===normalized);
  const generatedId="v113-wz-"+wzId;
  const generated=[...resources.items,...resources.equipment].find(x=>String(x?.id)===generatedId);
  const existingNumeric=[...resources.items,...resources.equipment].find(x=>String(x?.id)===wzId&&x?.type==="equipment");
  const item=original||existingNumeric||generated;
  if(!item)continue;
  if(generated&&item!==generated&&!Array.isArray(item.spriteLayers)&&Array.isArray(generated.spriteLayers))item.spriteLayers=generated.spriteLayers;
  item.id=wzId;
  item.type="equipment";item.category="原版普通裝備";item.cash=0;item.isCash=false;
  item.wzId=wzId;item.sourceId=wzId.padStart(8,"0");item.wzCategory=String(src.category||"");
  item.islot=String(src.islot||item.islot||"");item.vslot=String(src.vslot||item.vslot||"");
  item.slotGroup=slotGroup;item.slot=canonicalSlotAliases[slotGroup]||item.slot||"";
  item.reqLevel=Number(src.reqLevel)||Number(item.reqLevel)||0;
  item.spriteJsonPath=gearSourcePath(src.category,wzId);
  item.spriteStatus=item.spriteJsonPath?"available":(item.spriteLayers?.length?"available-embedded":"catalog-only");
  for(const key of ["incPAD","incMAD","incPDD","incMDD","incSTR","incDEX","incINT","incLUK","incMHP","incMMP","incACC","incEVA","incSpeed","incJump"]){
   if(item[key]==null)item[key]=Number(src[key])||0;
  }
  if(item.atk==null)item.atk=Number(src.incPAD)||0;
  if(item.def==null)item.def=Number(src.incPDD)||0;
  if(item.STR==null)item.STR=Number(src.incSTR)||0;
  if(item.DEX==null)item.DEX=Number(src.incDEX)||0;
  if(!originalRows.includes(item))originalRows.push(item);
  canonicalEquipment.push(item);
  if(generated&&item!==generated){
   for(const list of [resources.items,resources.equipment,originalRows]){
    const at=list.indexOf(generated);if(at>=0)list.splice(at,1);
   }
  }
  for(const list of [resources.items,resources.equipment])if(!list.includes(item))list.push(item);
 }
 root.ordinaryEquipment=originalRows;
 window.MAPLE_V113_CANONICAL_EQUIPMENT=canonicalEquipment;
 const fashionStatus="not-integrated";
 window.MAPLE_V113_CATALOG_INFO={ordinary:catalog.ordinary?.length||0,ordinaryAdded,ordinarySprites,ordinaryMissingNames,ordinaryWithDescriptions,legacySlotsReconciled,legacySlotAmbiguous,cashFashion:cashCount,cashAdded,cashSpriteReady,cashSpriteCatalogOnly,fashionStatus,version:catalog.version,region:catalog.region};
 window.dispatchEvent(new CustomEvent("mapleforest:catalog-ready",{detail:window.MAPLE_V113_CATALOG_INFO}));
 return window.MAPLE_V113_CATALOG_INFO;
})();
})();
