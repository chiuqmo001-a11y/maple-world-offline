/* MapleForest formal equipment runtime v2 — 11 ordinary equipment slots.
 * Preserves the shared inventory wallet and existing character event contract.
 * Cash-fashion remains separate; no combat/stat tuning is performed here.
 */
(function(){
"use strict";
const KEY="mf_formal_equipment_runtime_v1";
const $=id=>document.getElementById(id);
const resources=window.MAPLE_REBUILD_DATA?.resources||{};
const items=Array.isArray(resources.items)?resources.items:[];
const equipment=Array.isArray(resources.equipment)?resources.equipment:items.filter(x=>x.type==="equipment");
const slots=[
 {id:"hat",label:"帽子",aliases:["capId","hatId"]},
 {id:"top",label:"上衣",aliases:["coatId","topId"]},
 {id:"overall",label:"套服",aliases:["longcoatId","overallId"]},
 {id:"pants",label:"褲子",aliases:["pantsId","bottomId"]},
 {id:"shoes",label:"鞋子",aliases:["shoesId","shoeId"]},
 {id:"gloves",label:"手套",aliases:["gloveId","glovesId"]},
 {id:"cape",label:"披風",aliases:["capeId"]},
 {id:"shield",label:"盾牌",aliases:["shieldId"]},
 {id:"accessory",label:"飾品",aliases:["accessoryId"]},
 {id:"ring",label:"戒指",aliases:["ringId"]},
 {id:"weapon",label:"武器",aliases:["weaponId"]}
];
const empty=()=>Object.fromEntries(slots.map(s=>[s.id,null]));
function read(){
 try{
  const x=JSON.parse(localStorage.getItem(KEY)||"{}"),e=empty(),old=x.equipped||{};
  for(const s of slots)if(old[s.id])e[s.id]=String(old[s.id]);
  // Preserve all six original equipped pieces during the six-to-eleven migration.
  return {equipped:e};
 }catch(e){return {equipped:empty()};}
}
const state=read();
const runtimeEquipped=window.MapleForestCharacterState?.getEquipped?.()||{};
const runtimeToFormal={capId:"hat",coatId:"top",longcoatId:"overall",pantsId:"pants",shoesId:"shoes",gloveId:"gloves",capeId:"cape",shieldId:"shield",accessoryId:"accessory",ringId:"ring",weaponId:"weapon"};
let seeded=false;
for(const [runtimeSlot,formalSlot] of Object.entries(runtimeToFormal))if(!state.equipped[formalSlot]&&runtimeEquipped[runtimeSlot]){state.equipped[formalSlot]=String(runtimeEquipped[runtimeSlot]);seeded=true;}
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
if(seeded)save();
const find=id=>{
 const raw=String(id??"").replace(/^v113-wz-/,"");
 const normalized=raw.replace(/^0+/,"");
 const canonical=window.MAPLE_V113_CANONICAL_EQUIPMENT||[];
 const lists=[canonical,equipment,items,window.MAPLE_REBUILD_DATA?.ordinaryEquipment||[],window.MAPLE_REBUILD_DATA?.wzAppearance?.catalog||[]];
 return lists.map(list=>list.find(x=>String(x?.id)===raw&&x?.type==="equipment")).find(Boolean)
  ||lists.map(list=>list.find(x=>String(x?.wzId||x?.sourceId||"").replace(/^0+/,"")===normalized&&x?.type==="equipment")).find(Boolean)||null;
};
function slotOf(item){
 const group=String(item?.slotGroup||"");
 const groupMap={hat:"hat",top:"top",overall:"overall",pants:"pants",shoes:"shoes",gloves:"gloves",cape:"cape",shield:"shield",accessory:"accessory",ring:"ring",weapon:"weapon"};
 if(groupMap[group])return slots.find(s=>s.id===groupMap[group])||null;
 const raw=String(item?.slot||"");
 if(raw==="coatId"&&String(item?.wzCategory||"")==="Longcoat")return slots.find(s=>s.id==="overall")||null;
 return slots.find(s=>s.aliases.includes(raw))||null;
}
function amount(id){return Number(window.MapleForestInventory?.getItem?.(id)?.amount)||0;}
function itemLabel(id){const x=find(id);return x?.name||String(id||"");}
function notify(msg){const el=$("gearStatus");if(el)el.textContent=msg;const test=$("gear11TestStatus");if(test)test.textContent=msg;const b=$("bagStatus");if(b)b.textContent=msg;}
function legacySnapshot(){
 const out={};
 for(const slot of slots){const alias=slot.aliases[0],id=state.equipped[slot.id];if(alias&&id)out[alias]=String(id);}
 return out;
}
function syncCharacter(){window.MapleForestCharacterState?.syncEquipped?.(legacySnapshot());}
function publish(slotId,itemId,previousId){
 syncCharacter();
 window.dispatchEvent(new CustomEvent("mapleforest:equipment-changed",{detail:{slot:slotId,itemId,previousId,slots:JSON.parse(JSON.stringify(state.equipped))}}));
 window.dispatchEvent(new CustomEvent("mapleforest:character-equipment-changed",{detail:{equipped:JSON.parse(JSON.stringify(state.equipped))}}));
}
function equip(id){
 const item=find(id),slot=slotOf(item),inv=window.MapleForestInventory;
 if(!item||!slot)return {ok:false,message:"此道具尚未對應到 11 格正式裝備部位。"};
 if(!inv?.removeItem||!inv?.addItem)return {ok:false,message:"共用背包尚未就緒。"};
 if(amount(item.id)<1)return {ok:false,message:"背包中沒有這件裝備。"};
 const old=state.equipped[slot.id],removed=inv.removeItem(item.id,1);if(!removed?.ok)return removed;
 if(old){const returned=inv.addItem(old,1,"卸下替換裝備");if(!returned?.ok){inv.addItem(item.id,1,"穿戴回復");return {ok:false,message:"替換失敗，已回復背包。"};}}
 state.equipped[slot.id]=String(item.id);save();render();publish(slot.id,item.id,old);
 return {ok:true,message:"已穿戴："+item.name};
}
function unequip(slotId){
 const slot=slots.find(s=>s.id===slotId),id=state.equipped[slotId],inv=window.MapleForestInventory;
 if(!slot||!id)return {ok:false,message:"此裝備格目前是空的。"};
 const result=inv?.addItem?.(id,1,"卸下正式裝備");if(!result?.ok)return {ok:false,message:result?.message||"退回背包失敗。"};
 state.equipped[slotId]=null;save();render();publish(slotId,null,id);
 return {ok:true,message:"已卸下："+itemLabel(id)};
}
function totals(){const out={atk:0,def:0,str:0,dex:0};for(const id of Object.values(state.equipped)){const x=id&&find(id);if(!x)continue;out.atk+=Number(x.atk??x.incPAD)||0;out.def+=Number(x.def??x.incPDD)||0;out.str+=Number(x.STR??x.str??x.incSTR)||0;out.dex+=Number(x.DEX??x.dex??x.incDEX)||0;}return out;}
function renderGear(){
 const targets=[{gridId:"gearGrid",stats:["gearAtk","gearDef","gearStr","gearDex"]},{gridId:"gear11TestGrid",stats:["gear11TestAtk","gear11TestDef","gear11TestStr","gear11TestDex"]}];
 const t=totals();
 for(const target of targets){
  const grid=$(target.gridId);if(!grid)continue;grid.textContent="";
  for(const slot of slots){
   const id=state.equipped[slot.id],item=id&&find(id),card=document.createElement("div");
   card.className="slot"+(item?"":" empty");card.dataset.slotId=slot.id;
   const name=document.createElement("span");name.className="slotname";name.textContent=slot.label;
   const title=document.createElement("span");title.className="itemname";title.textContent=item?.name||"未裝備";
   const meta=document.createElement("small");meta.textContent=item?"攻擊 "+(Number(item.atk??item.incPAD)||0)+"｜防禦 "+(Number(item.def??item.incPDD)||0):"此格尚未穿戴";
   card.append(name,title,meta);
   if(item){const btn=document.createElement("button");btn.type="button";btn.textContent="卸下";btn.addEventListener("click",()=>{const r=unequip(slot.id);notify(r.message);});card.appendChild(btn);}
   grid.appendChild(card);
  }
  for(const [id,v] of target.stats.map((id,i)=>[id,[t.atk,t.def,t.str,t.dex][i]]))if($(id))$(id).textContent=String(Math.round(v*100)/100);
 }
 const count=$("gearSlotCount");if(count)count.textContent="正式裝備欄位：11 / 11 格（全部欄位均可獨立穿戴與卸下）";
}
function renderBag(){
 const list=$("bagList");if(!list)return;
 for(const entry of list.querySelectorAll(".item")){const id=entry.dataset.itemId,row=(window.MapleForestInventory?.getItems?.()||[]).find(x=>String(x.itemId)===String(id));if(!row)continue;
  const item=find(row.itemId),slot=slotOf(item);if(item?.type!=="equipment"||!slot||entry.querySelector("[data-formal-equip]"))continue;
  const btn=document.createElement("button");btn.type="button";btn.dataset.formalEquip="1";btn.textContent="穿戴到"+slot.label;btn.addEventListener("click",()=>{const r=equip(item.id);notify(r.message);window.MapleForestUnifiedBag?.refresh?.();});entry.appendChild(btn);
 }
}
function render(){renderGear();renderBag();}
function init(){
 window.addEventListener("mapleforest:catalog-ready",render);
 window.addEventListener("mapleforest:character-created",()=>{
  // Reset formal slots, then grant the original MapleStory three-piece starter set.
  state.equipped=empty();
  save();render();syncCharacter();
  // Wait until all synchronous character-created reset listeners (including wallet clear) finish.
  window.setTimeout(()=>{
   const starterIds=["1060006","1040006","1302000"];
   const inv=window.MapleForestInventory;
   let addedCount=0,equippedCount=0;
   for(const id of starterIds){
    const added=inv?.addItem?.(id,1,"新角色初始裝備");
    if(added?.ok){addedCount++;const result=equip(id);if(result?.ok)equippedCount++;}
   }
   syncCharacter();save();render();publish("character-created",null,null);
   const status=$("homeStatus");
   if(status)status.textContent="新角色初始裝備："+addedCount+" / 3 件已發放，"+equippedCount+" / 3 件已穿戴（褲子 1060006、白色背心 1040006、劍 1302000）。卸下後會留在背包。";
  },0);
 });
 window.addEventListener("mapleforest:bag-rendered",renderBag);
 // 以 11 格正式資料為準，在頁面載入時同步人物 Canvas／戰鬥端的相容資料。
 syncCharacter();
 render();
}
window.MapleForestEquipment={equip,unequip,getState:()=>JSON.parse(JSON.stringify(state)),getItem:find,getTotals:totals,refresh:render,slots:slots.map(s=>({id:s.id,label:s.label,aliases:s.aliases.slice()}))};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();