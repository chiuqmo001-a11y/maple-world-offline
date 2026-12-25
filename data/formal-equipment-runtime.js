/* MapleForest formal equipment runtime v1
 * Six-slot equipment controller backed by the shared inventory wallet.
 * Cosmetic/WZ fashion is deliberately excluded.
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
 {id:"top",label:"上衣",aliases:["coatId","topId","overallId"]},
 {id:"pants",label:"褲子",aliases:["pantsId","bottomId"]},
 {id:"shoes",label:"鞋子",aliases:["shoesId","shoeId"]},
 {id:"gloves",label:"手套",aliases:["gloveId","glovesId"]},
 {id:"weapon",label:"武器",aliases:["weaponId"]}
];
const empty=()=>Object.fromEntries(slots.map(s=>[s.id,null]));
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||"{}");const e=empty();for(const s of slots){const v=x.equipped?.[s.id];e[s.id]=v?String(v):null;}return {equipped:e};}catch(e){return {equipped:empty()};}}
const state=read();
const runtimeEquipped=window.MapleForestCharacterState?.getEquipped?.()||{};
const runtimeToFormal={capId:"hat",coatId:"top",pantsId:"pants",shoesId:"shoes",gloveId:"gloves",weaponId:"weapon"};
let seededFromRuntime=false;
for(const [runtimeSlot,formalSlot] of Object.entries(runtimeToFormal)){if(!state.equipped[formalSlot]&&runtimeEquipped[runtimeSlot]){state.equipped[formalSlot]=String(runtimeEquipped[runtimeSlot]);seededFromRuntime=true;}}
if(seededFromRuntime)save();
const find=id=>{
 const key=String(id),normalized=key.replace(/^0+(?=\d)/,'');
 const lists=[equipment,items,window.MAPLE_REBUILD_DATA?.ordinaryEquipment||[],window.MAPLE_REBUILD_DATA?.wzAppearance?.catalog||[]];
 return lists.map(list=>list.find(x=>String(x.id)===key)).find(Boolean)||lists.map(list=>list.find(x=>String(x.wzId||x.sourceId||'').replace(/^0+(?=\d)/,'')===normalized&&x.type==="equipment")).find(Boolean)||null;
};
function slotOf(item){return slots.find(s=>s.aliases.includes(String(item?.slot||"")))||null;}
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function amount(id){return Number(window.MapleForestInventory?.getItem?.(id)?.amount)||0;}
function itemLabel(id){const x=find(id);return x?.name||String(id||"");}
function notify(msg){const el=$("gearStatus");if(el)el.textContent=msg;const b=$("bagStatus");if(b)b.textContent=msg;}
function equip(id){
 const item=find(id),slot=slotOf(item),inv=window.MapleForestInventory;
 if(!item||!slot)return {ok:false,message:"此道具不是六格正式裝備。"};
 if(!inv?.removeItem||!inv?.addItem)return {ok:false,message:"共用背包尚未就緒。"};
 if(amount(item.id)<1)return {ok:false,message:"背包中沒有這件裝備。"};
 const old=state.equipped[slot.id];
 const removed=inv.removeItem(item.id,1);if(!removed?.ok)return removed;
 if(old){const returned=inv.addItem(old,1,"卸下替換裝備");if(!returned?.ok){inv.addItem(item.id,1,"穿戴回復");return {ok:false,message:"替換失敗，已回復背包。"};}}
 state.equipped[slot.id]=String(item.id);save();render();
 window.dispatchEvent(new CustomEvent("mapleforest:equipment-changed",{detail:{slot:slot.id,itemId:item.id,previousId:old}}));
 return {ok:true,message:"已穿戴："+item.name};
}
function unequip(slotId){
 const slot=slots.find(s=>s.id===slotId),id=state.equipped[slotId],inv=window.MapleForestInventory;
 if(!slot||!id)return {ok:false,message:"此裝備格目前是空的。"};
 const result=inv?.addItem?.(id,1,"卸下正式裝備");if(!result?.ok)return {ok:false,message:result?.message||"退回背包失敗。"};
 state.equipped[slotId]=null;save();render();
 window.dispatchEvent(new CustomEvent("mapleforest:equipment-changed",{detail:{slot:slotId,itemId:null,previousId:id}}));
 return {ok:true,message:"已卸下："+itemLabel(id)};
}
function totals(){const out={atk:0,def:0,str:0,dex:0};for(const id of Object.values(state.equipped)){const x=id&&find(id);if(!x)continue;out.atk+=Number(x.atk)||0;out.def+=Number(x.def)||0;out.str+=Number(x.STR??x.str)||0;out.dex+=Number(x.DEX??x.dex)||0;}return out;}
function renderGear(){
 const grid=$("gearGrid");if(!grid)return;grid.textContent="";
 for(const slot of slots){const id=state.equipped[slot.id],item=id&&find(id),card=document.createElement("div");card.className="item";
 const title=document.createElement("b");title.textContent=slot.label+"｜"+(item?.name||"未裝備");
 const meta=document.createElement("small");meta.textContent=item?"攻擊 "+(Number(item.atk)||0)+"｜防禦 "+(Number(item.def)||0)+"｜"+String(item.rarity||"正式裝備"):"此格尚未穿戴";
 card.append(title,meta);
 if(item){const btn=document.createElement("button");btn.type="button";btn.textContent="卸下";btn.addEventListener("click",()=>{const r=unequip(slot.id);notify(r.message);});card.appendChild(btn);}
 grid.appendChild(card);
 }
 const t=totals();for(const [id,v] of [["gearAtk",t.atk],["gearDef",t.def],["gearStr",t.str],["gearDex",t.dex]])if($(id))$(id).textContent=String(Math.round(v*100)/100);
}
function renderBag(){
 const list=$("bagList");if(!list)return;
 for(const entry of list.querySelectorAll(".item")){const id=entry.dataset.itemId;const row=(window.MapleForestInventory?.getItems?.()||[]).find(x=>String(x.itemId)===String(id));if(!row)continue;const item=find(row.itemId),slot=slotOf(item);if(!slot)continue;
  if(entry.querySelector("[data-formal-equip]"))continue;
  const btn=document.createElement("button");btn.type="button";btn.dataset.formalEquip="1";btn.textContent="穿戴到"+slot.label;btn.addEventListener("click",()=>{const r=equip(item.id);notify(r.message);window.MapleForestUnifiedBag?.refresh?.();});entry.appendChild(btn);
 }
}
function render(){renderGear();renderBag();}
function importAll(){const inv=window.MapleForestInventory;if(!inv?.addItem){notify("共用背包尚未就緒。");return;}const rows=equipment.filter(item=>item.type==="equipment");let n=0;if(typeof inv.addItems==="function"){n=Number(inv.addItems(rows.map(item=>item.id),"普通裝備資料匯入").added)||0;}else{for(const item of rows){if(inv.addItem(item.id,1,"普通裝備資料匯入").ok)n++;}}notify("已匯入普通裝備 "+n+" 件；時裝未混入。");window.MapleForestUnifiedBag?.refresh?.();render();}
function addDemo(){const inv=window.MapleForestInventory;if(!inv?.addItem){notify("共用背包尚未就緒。");return;}const rows=slots.map(slot=>equipment.find(x=>slotOf(x)?.id===slot.id)).filter(Boolean);let n=0;if(typeof inv.addItems==="function"){n=Number(inv.addItems(rows.map(item=>item.id),"六格穿戴測試").added)||0;}else{for(const item of rows){if(inv.addItem(item.id,1,"六格穿戴測試").ok)n++;}}notify("已加入六格測試裝備 "+n+" 件。");window.MapleForestUnifiedBag?.refresh?.();render();}
function init(){
 $("importAllOrdinary")?.addEventListener("click",importAll);
 window.addEventListener("mapleforest:catalog-ready",render);
 window.addEventListener("mapleforest:character-created",event=>{
  const runtime=event.detail?.equipped||{};
  state.equipped=empty();
  const map={capId:"hat",coatId:"top",pantsId:"pants",shoesId:"shoes",gloveId:"gloves",weaponId:"weapon"};
  for(const [runtimeSlot,formalSlot] of Object.entries(map))if(runtime[runtimeSlot])state.equipped[formalSlot]=String(runtime[runtimeSlot]);
  save();render();
 });
 $("addDemo")?.addEventListener("click",addDemo);
 const bag=$("bagList");if(bag){new MutationObserver(renderBag).observe(bag,{childList:true});}
 render();
}
window.MapleForestEquipment={equip,unequip,getState:()=>JSON.parse(JSON.stringify(state)),getTotals:totals,refresh:render,slots:slots.map(s=>({id:s.id,label:s.label}))};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();