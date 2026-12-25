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
 const key=String(id),normalized=key.replace(/^0+(?=\d)/,"");
 const lists=[equipment,items,window.MAPLE_REBUILD_DATA?.ordinaryEquipment||[],window.MAPLE_REBUILD_DATA?.wzAppearance?.catalog||[]];
 return lists.map(list=>list.find(x=>String(x.id)===key)).find(Boolean)||lists.map(list=>list.find(x=>String(x.wzId||x.sourceId||"").replace(/^0+(?=\d)/,"")===normalized&&x.type==="equipment")).find(Boolean)||null;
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
function notify(msg){const el=$("gearStatus");if(el)el.textContent=msg;const b=$("bagStatus");if(b)b.textContent=msg;}
function publish(slotId,itemId,previousId){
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
 const grid=$("gearGrid");if(!grid)return;grid.textContent="";
 for(const slot of slots){const id=state.equipped[slot.id],item=id&&find(id),card=document.createElement("div");card.className="item";
 const title=document.createElement("b");title.textContent=slot.label+"｜"+(item?.name||"未裝備");
 const meta=document.createElement("small");meta.textContent=item?"攻擊 "+(Number(item.atk??item.incPAD)||0)+"｜防禦 "+(Number(item.def??item.incPDD)||0)+"｜"+String(item.rarity||"普通裝備"):"此格尚未穿戴";
 card.append(title,meta);
 if(item){const btn=document.createElement("button");btn.type="button";btn.textContent="卸下";btn.addEventListener("click",()=>{const r=unequip(slot.id);notify(r.message);});card.appendChild(btn);}
 grid.appendChild(card);
 }
 const t=totals();for(const [id,v] of [["gearAtk",t.atk],["gearDef",t.def],["gearStr",t.str],["gearDex",t.dex]])if($(id))$(id).textContent=String(Math.round(v*100)/100);
}
function renderBag(){
 const list=$("bagList");if(!list)return;
 for(const entry of list.querySelectorAll(".item")){const id=entry.dataset.itemId,row=(window.MapleForestInventory?.getItems?.()||[]).find(x=>String(x.itemId)===String(id));if(!row)continue;
  const item=find(row.itemId),slot=slotOf(item);if(item?.type!=="equipment"||!slot||entry.querySelector("[data-formal-equip]"))continue;
  const btn=document.createElement("button");btn.type="button";btn.dataset.formalEquip="1";btn.textContent="穿戴到"+slot.label;btn.addEventListener("click",()=>{const r=equip(item.id);notify(r.message);window.MapleForestUnifiedBag?.refresh?.();});entry.appendChild(btn);
 }
}
function render(){renderGear();renderBag();}
async function importAll(){
 const inv=window.MapleForestInventory;
 if(!inv?.addItem){notify("共用背包尚未就緒。");return;}
 try{
  if(window.MAPLE_V113_CATALOG_READY)await window.MAPLE_V113_CATALOG_READY;
  const catalog=window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG;
  if(!Array.isArray(catalog)||!catalog.length){notify("普通裝備圖鑑尚未載入，未執行匯入。");return;}
  const root=window.MAPLE_REBUILD_DATA||{},res=root.resources||{};
  const all=[...(Array.isArray(res.equipment)?res.equipment:[]),...(Array.isArray(res.items)?res.items:[]),...(Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[])];
  const norm=value=>String(value||"").replace(/^0+(?=\d)/,"");
  const byWz=new Map(),rows=[],seen=new Set();let missing=0;
  for(const item of all){
   const key=norm(item?.wzId||item?.sourceId);
   if(!key||item?.type!=="equipment"||!slotOf(item))continue;
   if(!byWz.has(key))byWz.set(key,[]);
   byWz.get(key).push(item);
  }
  for(const src of catalog){
   const wz=norm(src.wz_id);
   const candidates=byWz.get(wz)||[];
   const item=candidates.find(x=>/^v113-item-/.test(String(x.id)))||candidates.find(x=>String(x.id)==="v113-wz-"+String(src.wz_id))||candidates[0];
   if(!item){missing++;continue;}
   if(seen.has(String(item.id)))continue;
   seen.add(String(item.id));rows.push(item);
  }
  if(!rows.length){notify("圖鑑中沒有可匯入的有效穿戴裝備；未將一般道具塞入背包。");return;}
  let n=0;
  if(typeof inv.addItems==="function")n=Number(inv.addItems(rows.map(item=>item.id),"圖鑑普通可穿戴裝備匯入").added)||0;
  else for(const item of rows)if(inv.addItem(item.id,1,"圖鑑普通可穿戴裝備匯入").ok)n++;
  notify("已依裝備圖鑑匯入可穿戴普通裝備 "+n+" 件；未匹配 "+missing+" 件，非裝備資料不匯入。");
  window.MapleForestUnifiedBag?.refresh?.();render();
 }catch(error){console.error("普通裝備匯入失敗",error);notify("裝備圖鑑載入失敗，沒有執行匯入。");}
}
function addDemo(){const inv=window.MapleForestInventory;if(!inv?.addItem){notify("共用背包尚未就緒。");return;}const rows=slots.map(slot=>equipment.find(x=>slotOf(x)?.id===slot.id)).filter(Boolean);let n=0;if(typeof inv.addItems==="function")n=Number(inv.addItems(rows.map(item=>item.id),"11格穿戴測試").added)||0;else for(const item of rows)if(inv.addItem(item.id,1,"11格穿戴測試").ok)n++;notify("已加入 11 格測試裝備 "+n+" 件。");window.MapleForestUnifiedBag?.refresh?.();render();}
function init(){
 $("importAllOrdinary")?.addEventListener("click",importAll);
 window.addEventListener("mapleforest:catalog-ready",render);
 window.addEventListener("mapleforest:character-created",event=>{
  const runtime=event.detail?.equipped||{};state.equipped=empty();
  for(const [runtimeSlot,formalSlot] of Object.entries(runtimeToFormal))if(runtime[runtimeSlot])state.equipped[formalSlot]=String(runtime[runtimeSlot]);
  save();render();publish("character-created",null,null);
 });
 $("addDemo")?.addEventListener("click",addDemo);
 window.addEventListener("mapleforest:bag-rendered",renderBag);
 render();
}
window.MapleForestEquipment={equip,unequip,getState:()=>JSON.parse(JSON.stringify(state)),getTotals:totals,refresh:render,slots:slots.map(s=>({id:s.id,label:s.label,aliases:s.aliases.slice()}))};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();