/* MapleForest formal equipment + cash fashion runtime v2
 * Expands MapleStory-style equipment slots and keeps cash fashion in a separate overlay layer.
 * Existing six-slot save data is migrated without changing item IDs or inventory records.
 */
(function(){
"use strict";
const start=function(){
const KEY="mf_formal_equipment_runtime_v1";
const FASHION_KEY="mf_fashion_equipment_runtime_v1";
const $=id=>document.getElementById(id);
const resources=window.MAPLE_REBUILD_DATA?.resources||{};
const items=Array.isArray(resources.items)?resources.items:[];
const ordinaryEquipment=Array.isArray(window.MAPLE_REBUILD_DATA?.ordinaryEquipment)?window.MAPLE_REBUILD_DATA.ordinaryEquipment:[];
const equipment=[...(Array.isArray(resources.equipment)?resources.equipment:items.filter(x=>x.type==="equipment")),...ordinaryEquipment];
const slots=[
 {id:"hat",label:"帽子",aliases:["capId","hatId"]},
 {id:"top",label:"上衣",aliases:["coatId","topId"]},
 {id:"overall",label:"套服",aliases:["longcoatId","overallId","MaPn"]},
 {id:"pants",label:"褲子",aliases:["pantsId","bottomId"]},
 {id:"shoes",label:"鞋子",aliases:["shoesId","shoeId"]},
 {id:"gloves",label:"手套",aliases:["gloveId","glovesId"]},
 {id:"cape",label:"披風",aliases:["capeId"]},
 {id:"shield",label:"盾牌",aliases:["shieldId"]},
 {id:"accessory",label:"飾品",aliases:["accessoryId"]},
 {id:"ring",label:"戒指",aliases:["ringId"]},
 {id:"weapon",label:"武器",aliases:["weaponId"]}
];
const fashionSlots=[
 {id:"hair",label:"髮型"},
 {id:"face",label:"臉型"},
 {id:"hat",label:"時裝帽子"},
 {id:"faceAccessory",label:"臉部裝飾"},
 {id:"eyeAccessory",label:"眼部裝飾"},
 {id:"earring",label:"耳環"},
 {id:"top",label:"時裝上衣"},
 {id:"overall",label:"時裝套服"},
 {id:"pants",label:"時裝褲子"},
 {id:"shoes",label:"時裝鞋子"},
 {id:"gloves",label:"時裝手套"},
 {id:"cape",label:"時裝披風"},
 {id:"weapon",label:"時裝武器"},
 {id:"shield",label:"時裝盾牌"},
 {id:"ring",label:"時裝戒指"},
 {id:"effect",label:"技能／特效"},
 {id:"mount",label:"騎乘／坐騎"},
 {id:"pet",label:"寵物裝備"}
];
const empty=()=>Object.fromEntries(slots.map(s=>[s.id,null]));
const emptyFashion=()=>Object.fromEntries(fashionSlots.map(s=>[s.id,null]));
function readFormal(){
 try{const x=JSON.parse(localStorage.getItem(KEY)||"{}"),e=empty();for(const s of slots){const v=x.equipped?.[s.id];e[s.id]=v?String(v):null;}return {equipped:e};}
 catch(e){return {equipped:empty()};}
}
function readFashion(){
 try{const x=JSON.parse(localStorage.getItem(FASHION_KEY)||"{}"),e=emptyFashion();for(const s of fashionSlots){const v=x.equipped?.[s.id];e[s.id]=v?String(v):null;}return {equipped:e};}
 catch(e){return {equipped:emptyFashion()};}
}
const state=readFormal(),fashionState=readFashion();
// The original character's six equipment fields are authoritative; the expanded panel only adds slots around them.
const originalEquipped=window.MapleForestCharacterState?.getEquipped?.()||{};
const originalToFormal={capId:'hat',coatId:'top',pantsId:'pants',shoesId:'shoes',gloveId:'gloves',weaponId:'weapon'};
for(const [legacy,formal] of Object.entries(originalToFormal)){const id=originalEquipped[legacy];if(id!==null&&id!==undefined&&id!=='')state.equipped[formal]=String(id);}
const find=id=>equipment.find(x=>String(x.id)===String(id))||items.find(x=>String(x.id)===String(id)&&x.type==="equipment")||ordinaryEquipment.find(x=>String(x.id)===String(id))||null;
const isCashItem=item=>!!item&&(Number(item.cash)===1||item.isCash===true||item.type==="fashion"||item.category==="時裝"||item.category==="現金裝備");
function slotOf(item){return slots.find(s=>s.aliases.includes(String(item?.slot||"")))||null;}
function fashionSlotOf(item){
 if(!isCashItem(item))return null;
 const cat=String(item.wzCategory||item.sourceCategory||item.category||"").toLowerCase(),islot=String(item.islot||"");
 if(cat==="hair")return fashionSlots.find(s=>s.id==="hair");
 if(cat==="face")return fashionSlots.find(s=>s.id==="face");
 if(cat==="cap")return fashionSlots.find(s=>s.id==="hat");
 if(cat==="coat"||cat==="longcoat")return fashionSlots.find(s=>s.id===(islot==="MaPn"||cat==="longcoat"?"overall":"top"));
 if(cat==="pants")return fashionSlots.find(s=>s.id==="pants");
 if(cat==="shoes")return fashionSlots.find(s=>s.id==="shoes");
 if(cat==="glove")return fashionSlots.find(s=>s.id==="gloves");
 if(cat==="cape")return fashionSlots.find(s=>s.id==="cape");
 if(cat==="weapon")return fashionSlots.find(s=>s.id===(islot==="Ri"?"effect":"weapon"));
 if(cat==="shield")return fashionSlots.find(s=>s.id==="shield");
 if(cat==="accessory"){
  const id=islot==="Af"?"faceAccessory":islot==="Ay"?"eyeAccessory":islot==="Ae"?"earring":"faceAccessory";
  return fashionSlots.find(s=>s.id===id);
 }
 if(cat==="tamingmob")return fashionSlots.find(s=>s.id==="mount");
 if(cat==="petequip")return fashionSlots.find(s=>s.id==="pet");
 if(cat==="ring")return fashionSlots.find(s=>s.id==="ring");
 return null;
}
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function saveFashion(){localStorage.setItem(FASHION_KEY,JSON.stringify(fashionState));}
function amount(id){return Number(window.MapleForestInventory?.getItem?.(id)?.amount)||0;}
function itemLabel(id){const x=find(id);return x?.name||String(id||"");}
function notify(msg){const el=$("gearStatus");if(el)el.textContent=msg;const b=$("bagStatus");if(b)b.textContent=msg;const f=$("fashionStatus");if(f)f.textContent=msg;}
function emit(name,detail){window.dispatchEvent(new CustomEvent(name,{detail}));}
function equip(id){
 const item=find(id),slot=slotOf(item),inv=window.MapleForestInventory;
 if(isCashItem(item))return {ok:false,message:"這是時裝，請穿戴至時裝欄位。"};
 if(!item||!slot)return {ok:false,message:"此道具不屬於目前的正式裝備欄位。"};
 if(!inv?.removeItem||!inv?.addItem)return {ok:false,message:"共用背包尚未就緒。"};
 if(amount(item.id)<1)return {ok:false,message:"背包中沒有這件裝備。"};
 const old=state.equipped[slot.id],removed=inv.removeItem(item.id,1);
 if(!removed?.ok)return removed;
 if(old){const returned=inv.addItem(old,1,"卸下替換裝備");if(!returned?.ok){inv.addItem(item.id,1,"穿戴回復");return {ok:false,message:"替換失敗，已回復背包。"};}}
 state.equipped[slot.id]=String(item.id);save();render();
 emit("mapleforest:equipment-changed",{slot:slot.id,itemId:item.id,previousId:old});
 return {ok:true,message:"已穿戴正式裝備："+item.name};
}
function unequip(slotId){
 const slot=slots.find(s=>s.id===slotId),id=state.equipped[slotId],inv=window.MapleForestInventory;
 if(!slot||!id)return {ok:false,message:"此裝備格目前是空的。"};
 const result=inv?.addItem?.(id,1,"卸下正式裝備");if(!result?.ok)return {ok:false,message:result?.message||"退回背包失敗。"};
 state.equipped[slotId]=null;save();render();
 emit("mapleforest:equipment-changed",{slot:slotId,itemId:null,previousId:id});
 return {ok:true,message:"已卸下："+itemLabel(id)};
}
function equipFashion(id,slotId){
 const item=find(id),slot=fashionSlots.find(s=>s.id===slotId),matched=fashionSlotOf(item),inv=window.MapleForestInventory;
 if(!item||!isCashItem(item)||!slot||!matched)return {ok:false,message:"此道具不是可穿戴的時裝。"};
 if(matched.id!==slot.id)return {ok:false,message:"這件時裝不能穿戴在「"+slot.label+"」欄位。"};
 if(!inv?.removeItem||!inv?.addItem)return {ok:false,message:"共用背包尚未就緒。"};
 if(amount(item.id)<1)return {ok:false,message:"背包中沒有這件時裝。"};
 const old=fashionState.equipped[slot.id],removed=inv.removeItem(item.id,1);
 if(!removed?.ok)return removed;
 if(old){const returned=inv.addItem(old,1,"替換時裝");if(!returned?.ok){inv.addItem(item.id,1,"時裝穿戴回復");return {ok:false,message:"時裝替換失敗，已回復背包。"};}}
 fashionState.equipped[slot.id]=String(item.id);saveFashion();render();
 emit("mapleforest:fashion-changed",{slot:slot.id,itemId:item.id,previousId:old});
 return {ok:true,message:"已穿戴時裝："+item.name};
}
function unequipFashion(slotId){
 const slot=fashionSlots.find(s=>s.id===slotId),id=fashionState.equipped[slotId],inv=window.MapleForestInventory;
 if(!slot||!id)return {ok:false,message:"此時裝欄位目前是空的。"};
 const result=inv?.addItem?.(id,1,"卸下時裝");if(!result?.ok)return {ok:false,message:result?.message||"時裝退回背包失敗。"};
 fashionState.equipped[slotId]=null;saveFashion();render();
 emit("mapleforest:fashion-changed",{slot:slotId,itemId:null,previousId:id});
 return {ok:true,message:"已卸下時裝："+itemLabel(id)};
}
function totals(){
 const out={atk:0,matk:0,def:0,str:0,dex:0,int:0,luk:0,acc:0,eva:0,speed:0,jump:0};
 for(const id of Object.values(state.equipped)){const x=id&&find(id);if(!x)continue;
  out.atk+=Number(x.atk??x.incPAD)||0;out.matk+=Number(x.matk??x.incMAD)||0;
  out.def+=(Number(x.def)||0)+(Number(x.incPDD)||0)+(Number(x.incMDD)||0);
  out.str+=Number(x.STR??x.str??x.incSTR)||0;out.dex+=Number(x.DEX??x.dex??x.incDEX)||0;
  out.int+=Number(x.INT??x.int??x.incINT)||0;out.luk+=Number(x.LUK??x.luk??x.incLUK)||0;
  out.acc+=Number(x.incACC??x.acc)||0;out.eva+=Number(x.incEVA??x.eva)||0;
  out.speed+=Number(x.incSpeed??x.speed)||0;out.jump+=Number(x.incJump??x.jump)||0;
 }
 return out;
}
function makeCard(slot,id,isFashion){
 const item=id&&find(id),card=document.createElement("div");card.className="item";
 const title=document.createElement("b");title.textContent=slot.label+"｜"+(item?.name||"未裝備");
 const meta=document.createElement("small");
 meta.textContent=item?(isFashion?("外觀覆蓋，不增加正式裝備能力值"+(item.spriteJsonPath?"｜角色圖層資料可載入":"｜目前無角色圖層檔")):"攻擊 "+(Number(item.atk??item.incPAD)||0)+"｜魔攻 "+(Number(item.matk??item.incMAD)||0)+"｜防禦 "+(Number(item.def??item.incPDD)||0)):"欄位已建立，目前未穿戴";
 card.append(title,meta);
 if(item){const btn=document.createElement("button");btn.type="button";btn.textContent="卸下";btn.addEventListener("click",()=>{const r=isFashion?unequipFashion(slot.id):unequip(slot.id);notify(r.message);});card.appendChild(btn);}
 return card;
}
function renderGear(){
 const grid=$("gearGrid");if(!grid)return;
 // Reuse the six original character equipment cells; append only the five missing positions.
 const originalOrder=["hat","top","pants","shoes","gloves","weapon"],existing=[...grid.children];
 const drawCell=(cell,slot)=>{cell.dataset.formalSlot=slot.id;cell.classList.add("slot");const item=state.equipped[slot.id]&&find(state.equipped[slot.id]);cell.classList.toggle("empty",!item);let name=cell.querySelector(".slotname"),value=cell.querySelector(".itemname");if(!name){name=document.createElement("div");name.className="slotname";cell.prepend(name);}if(!value){value=document.createElement("div");value.className="itemname";cell.append(value);}name.textContent=slot.label;value.textContent=item?item.name+"（ID "+(item.sourceId||item.id)+"）":"空";let button=cell.querySelector("button");if(item){if(!button){button=document.createElement("button");cell.append(button);}button.type="button";button.textContent="卸下";button.onclick=()=>{const result=unequip(slot.id);notify(result.message);};}else if(button)button.remove();};
 for(let i=0;i<originalOrder.length;i++){const slot=slots.find(s=>s.id===originalOrder[i]);if(!slot)continue;const cell=existing[i]||document.createElement("div");if(!cell.parentNode)grid.appendChild(cell);drawCell(cell,slot);}
 for(const slot of slots.filter(s=>!originalOrder.includes(s.id))){let cell=grid.querySelector('[data-formal-slot="'+slot.id+'"]');if(!cell){cell=document.createElement("div");cell.className="slot empty";grid.appendChild(cell);}drawCell(cell,slot);}
 const t=totals();
 for(const [id,v] of [["gearAtk",t.atk],["gearDef",t.def],["gearStr",t.str],["gearDex",t.dex]])if($(id))$(id).textContent=String(Math.round(v*100)/100);
 const more=$("gearMoreStats");
 if(more)more.textContent="魔攻 "+t.matk+"｜智力 "+t.int+"｜幸運 "+t.luk+"｜命中 "+t.acc+"｜迴避 "+t.eva+"｜移動 "+t.speed+"｜跳躍 "+t.jump;
}
function ensureFashionPanel(){
 const gear=$("gear");if(!gear||$("fashionGrid"))return;
 const panel=document.createElement("div");panel.className="panel";panel.style.marginTop="14px";
 panel.innerHTML='<h2>時裝欄位｜外觀覆蓋</h2><div class="muted">時裝與正式裝備分開保存；穿戴時裝不會取代正式裝備，也不會重複增加能力值。時裝欄位已建立，需有 cash=1 的時裝資料才可從背包穿戴。</div><div class="toolbar" style="margin-top:10px"><button id="addFashionDemo" type="button" class="secondary">加入四件換裝測試時裝</button></div><div id="fashionGrid" class="slotgrid" style="margin-top:12px"></div><div id="fashionStatus" class="status">時裝欄位已就緒。</div>';
 gear.querySelector(".panel")?.appendChild(panel);
}
function renderFashion(){
 const grid=$("fashionGrid");if(!grid)return;grid.textContent="";
 for(const slot of fashionSlots)grid.appendChild(makeCard(slot,fashionState.equipped[slot.id],true));
 const count=items.filter(isCashItem).length;
 const status=$("fashionStatus");
 if(status&&count===0)status.textContent="欄位已建立；目前遊戲資料庫尚未匯入 WZ 現金時裝目錄（cash=1），因此暫無可穿戴時裝。";
 else if(status){const sprite=window.MAPLE_V113_FASHION_SPRITES?.getStats?.()||{supported:0,catalogOnly:count};status.textContent="可用時裝："+count+" 件｜已找到角色圖層檔："+sprite.supported+" 件｜尚無圖層檔："+sprite.catalogOnly+" 件；穿戴狀態獨立保存。";}
}
function renderBag(){
 const list=$("bagList");if(!list)return;
 for(const entry of list.querySelectorAll(".item")){
  const id=entry.dataset.itemId,row=(window.MapleForestInventory?.getItems?.()||[]).find(x=>String(x.itemId)===String(id));
  if(!row)continue;const item=find(row.itemId);if(!item)continue;
  if(isCashItem(item)){
   const fashionSlot=fashionSlotOf(item);if(!fashionSlot||entry.querySelector("[data-fashion-equip]"))continue;
   const btn=document.createElement("button");btn.type="button";btn.dataset.fashionEquip="1";btn.textContent="穿戴時裝到「"+fashionSlot.label+"」";
   btn.addEventListener("click",()=>{const r=equipFashion(item.id,fashionSlot.id);notify(r.message);window.MapleForestUnifiedBag?.refresh?.();});entry.appendChild(btn);
  }else{
   const slot=slotOf(item);if(!slot||entry.querySelector("[data-formal-equip]"))continue;
   const btn=document.createElement("button");btn.type="button";btn.dataset.formalEquip="1";btn.textContent="穿戴到"+slot.label;
   btn.addEventListener("click",()=>{const r=equip(item.id);notify(r.message);window.MapleForestUnifiedBag?.refresh?.();});entry.appendChild(btn);
  }
 }
}
function render(){ensureFashionPanel();renderGear();renderFashion();renderBag();}
function importAll(){
 const inv=window.MapleForestInventory;if(!inv?.addItems){notify("共用背包批次匯入功能尚未就緒。");return;}
 const rows=equipment.filter(item=>item.type==="equipment"&&!isCashItem(item)).map(item=>({itemId:item.id,amount:1}));
 const result=inv.addItems(rows,"普通裝備資料匯入");
 notify("已匯入普通裝備 "+result.added+" 件"+(result.skipped?"；略過 "+result.skipped+" 件無效資料":"")+"；時裝資料分開處理。");
 window.MapleForestUnifiedBag?.refresh?.();render();
}
function importFashionDemo(){
 const inv=window.MapleForestInventory;if(!inv?.addItem){notify("共用背包尚未就緒。");return;}
 const ids=["v113-cash-01002796","v113-cash-01042002","v113-cash-01062098","v113-cash-01070001"];
 let added=0,missing=0;
 for(const id of ids){const item=find(id);if(!item||!isCashItem(item)){missing++;continue;}if(inv.addItem(id,1,"紙娃娃四部位測試").ok)added++;}
 notify("已加入測試時裝 "+added+" 件"+(missing?"；未找到 "+missing+" 件":"")+"。請到背包逐件穿戴。");
 window.MapleForestUnifiedBag?.refresh?.();render();
}
function importAllFashion(){
 const inv=window.MapleForestInventory;if(!inv?.addItem){notify("共用背包尚未就緒。");return;}
 const cash=items.filter(isCashItem);let n=0;for(const item of cash){if(inv.addItem(item.id,1,"時裝資料匯入").ok)n++;}
 notify(cash.length?"已匯入時裝 "+n+" 件。":"目前時裝目錄尚未匯入；欄位已建立，尚無 cash=1 道具資料。");
 window.MapleForestUnifiedBag?.refresh?.();render();
}
function addDemo(){
 const inv=window.MapleForestInventory;if(!inv?.addItem){notify("共用背包尚未就緒。");return;}
 let n=0;for(const slot of slots){const item=equipment.find(x=>!isCashItem(x)&&slotOf(x)?.id===slot.id);if(item&&inv.addItem(item.id,1,"多部位穿戴測試").ok)n++;}
 notify("已加入多部位測試裝備 "+n+" 件。");window.MapleForestUnifiedBag?.refresh?.();render();
}
function resetEquipmentForNewCharacter(event){
 const incoming=event?.detail?.equipped&&typeof event.detail.equipped==='object'?event.detail.equipped:{};
 if(window.MAPLE_FOREST_PENDING_CHARACTER_RESET===event?.detail)delete window.MAPLE_FOREST_PENDING_CHARACTER_RESET;
 state.equipped=empty();
 for(const [legacy,formal] of Object.entries(originalToFormal)){const id=incoming[legacy];if(id!==null&&id!==undefined&&id!=='')state.equipped[formal]=String(id);}
 fashionState.equipped=emptyFashion();
 save();saveFashion();render();
 emit('mapleforest:equipment-changed',{equipped:{...state.equipped},snapshot:true,newCharacter:true});
}
function init(){
 ensureFashionPanel();
 window.addEventListener('mapleforest:character-created',resetEquipmentForNewCharacter);
 if(window.MAPLE_FOREST_PENDING_CHARACTER_RESET)resetEquipmentForNewCharacter({detail:window.MAPLE_FOREST_PENDING_CHARACTER_RESET});
 $("importAllOrdinary")?.addEventListener("click",importAll);
 $("importAllFashion")?.addEventListener("click",importAllFashion);
 $("addFashionDemo")?.addEventListener("click",importFashionDemo);
 $("addDemo")?.addEventListener("click",addDemo);
 const bag=$("bagList");if(bag&&typeof MutationObserver!=="undefined")new MutationObserver(renderBag).observe(bag,{childList:true});
 window.addEventListener("mapleforest:inventory-changed",renderGear);
 window.addEventListener("mapleforest:character-rendered",renderGear);
 render();
 emit("mapleforest:equipment-changed",{equipped:{...state.equipped},snapshot:true});
}
window.MapleForestEquipment={equip,unequip,getState:()=>JSON.parse(JSON.stringify(state)),getTotals:totals,refresh:render,slots:slots.map(s=>({id:s.id,label:s.label}))};
window.MapleForestFashion={equip:equipFashion,unequip:unequipFashion,getState:()=>JSON.parse(JSON.stringify(fashionState)),refresh:render,slots:fashionSlots.map(s=>({id:s.id,label:s.label})),getCatalogCount:()=>items.filter(isCashItem).length,loadSprite:id=>window.MAPLE_V113_FASHION_SPRITES?.load?.(id)||Promise.resolve({ok:false,message:"時裝圖層載入器尚未就緒。"}),getSpriteStats:()=>window.MAPLE_V113_FASHION_SPRITES?.getStats?.()||{supported:0,catalogOnly:items.filter(isCashItem).length,cached:0}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
};
Promise.resolve(window.MAPLE_V113_CATALOG_READY).then(start).catch(e=>console.error("Equipment runtime initialization failed",e));
})();