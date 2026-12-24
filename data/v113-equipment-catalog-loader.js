/* Load MapleStory v113 EMS ordinary equipment metadata and connect extracted Character.wz sprites. */
(function(){
"use strict";
window.MAPLE_V113_CATALOG_READY=(async function(){
 const response=await fetch("data/v113-ordinary-equipment.json",{cache:"no-store"});
 if(!response.ok)throw new Error("V113 equipment catalog HTTP "+response.status);
 const catalog=await response.json(),root=window.MAPLE_REBUILD_DATA;
 if(!root||!root.resources)throw new Error("MAPLE_REBUILD_DATA is not ready");
 const resources=root.resources;
 if(!Array.isArray(resources.items))resources.items=[];
 if(!Array.isArray(resources.equipment))resources.equipment=[];
 const spriteRows=Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[];
 const spriteById=new Map(spriteRows.map(x=>[String(x.sourceId||x.id||"").replace(/^0+/,""),x]));
 const slotMap={hat:"capId",top:"coatId",overall:"longcoatId",pants:"pantsId",shoes:"shoesId",gloves:"gloveId",cape:"capeId",shield:"shieldId",accessory:"accessoryId",ring:"ringId",weapon:"weaponId"};
 const existing=new Set(resources.items.map(x=>String(x.id)));
 let added=0,matchedSprites=0;
 for(const src of catalog.ordinary||[]){
  const id="v113-wz-"+String(src.wz_id);
  if(existing.has(id))continue;
  const sprite=spriteById.get(String(src.wz_id).replace(/^0+/,""));
  const item={id,sourceId:String(src.wz_id).padStart(8,"0"),sourceVersion:"MSv113 EMS",name:src.name||("裝備 "+src.wz_id),type:"equipment",category:"原版普通裝備",wzCategory:src.category,slot:slotMap[src.slot_group]||"",slotGroup:src.slot_group,cash:0,isCash:false,tradable:true,job:src.reqJob==null?"all":String(src.reqJob),level:Number(src.reqLevel)||0,reqLevel:Number(src.reqLevel)||0,atk:Number(src.incPAD)||0,matk:Number(src.incMAD)||0,def:0,STR:Number(src.incSTR)||0,DEX:Number(src.incDEX)||0,INT:Number(src.incINT)||0,LUK:Number(src.incLUK)||0,maxHp:Number(src.incMHP)||0,maxMp:Number(src.incMMP)||0,acc:Number(src.incACC)||0,eva:Number(src.incEVA)||0,speed:Number(src.incSpeed)||0,jump:Number(src.incJump)||0,incPAD:Number(src.incPAD)||0,incMAD:Number(src.incMAD)||0,incPDD:Number(src.incPDD)||0,incMDD:Number(src.incMDD)||0,incSTR:Number(src.incSTR)||0,incDEX:Number(src.incDEX)||0,incINT:Number(src.incINT)||0,incLUK:Number(src.incLUK)||0,incMHP:Number(src.incMHP)||0,incMMP:Number(src.incMMP)||0,incACC:Number(src.incACC)||0,incEVA:Number(src.incEVA)||0,incSpeed:Number(src.incSpeed)||0,incJump:Number(src.incJump)||0,tuc:Number(src.tuc)||0,value:Number(src.price)||0,islot:src.islot||"",vslot:src.vslot||"",wzId:String(src.wz_id)};
  if(sprite&&Array.isArray(sprite.spriteLayers)){item.spriteLayers=sprite.spriteLayers;item.spriteVerified=!!sprite.spriteVerified;item.wzExtracted=sprite.wzExtracted||null;matchedSprites++;}
  resources.items.push(item);resources.equipment.push(item);existing.add(id);added++;
 }
 window.MAPLE_V113_CATALOG_INFO={ordinary:catalog.ordinary?.length||0,added,matchedSprites,version:catalog.version,region:catalog.region};
 return window.MAPLE_V113_CATALOG_INFO;
})();
})();