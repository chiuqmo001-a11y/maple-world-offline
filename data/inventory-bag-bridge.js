/* MapleForest unified bag view v1
 * Displays quest rewards, hunt drops and shop purchases in the existing backpack tab.
 * Equipment equip/unequip remains delegated to the formal equipment controller.
 */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const state={query:"",filter:"all",page:0,pageSize:60};
const data=window.MAPLE_REBUILD_DATA?.resources||{};
const items=Array.isArray(data.items)?data.items:[];
const lookupItems=[...items,...(Array.isArray(data.equipment)?data.equipment:[]),...(Array.isArray(window.MAPLE_REBUILD_DATA?.ordinaryEquipment)?window.MAPLE_REBUILD_DATA.ordinaryEquipment:[]),...(Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:[])];
const normalizeId=id=>String(id??"").replace(/^v113-wz-/,"").replace(/^0+(?=\\d)/,"");
const find=id=>{const key=normalizeId(id),all=[...lookupItems,...(Array.isArray(window.MAPLE_V113_MOUNT_ITEMS)?window.MAPLE_V113_MOUNT_ITEMS:[])];return all.find(x=>normalizeId(x?.id)===key)||all.find(x=>normalizeId(x?.wzId||x?.sourceId)===key)||null;};
const wearableGroups=new Set(["hat","top","overall","pants","shoes","gloves","cape","shield","accessory","ring","weapon"]);
const wearableSlots=new Set(["capId","hatId","coatId","topId","longcoatId","overallId","pantsId","bottomId","shoesId","shoeId","gloveId","glovesId","capeId","shieldId","accessoryId","ringId","weaponId"]);
const isWearable=item=>item?.type==="equipment"&&(wearableGroups.has(String(item.slotGroup||""))||wearableSlots.has(String(item.slot||"")));
function showDetails(row,item){
 const old=$("mapleBagItemDetail");if(old)old.remove();
 const overlay=document.createElement("div");overlay.id="mapleBagItemDetail";overlay.style.cssText="position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px";
 const panel=document.createElement("section");panel.style.cssText="width:min(440px,100%);max-height:82vh;overflow:auto;background:#20362c;color:#f5ecd8;border:1px solid #d4b477;border-radius:12px;padding:16px;box-shadow:0 12px 40px #000b";
 const heading=document.createElement("h3");heading.textContent=String(row.name||item?.name||row.itemId);heading.style.margin="0 0 10px";
 const close=document.createElement("button");close.type="button";close.textContent="關閉";close.style.cssText="float:right;margin-left:12px";close.addEventListener("click",()=>overlay.remove());
 panel.append(close,heading);
 const addLine=(label,value)=>{if(value===undefined||value===null||String(value)==="")return;const line=document.createElement("p");line.style.cssText="margin:7px 0;line-height:1.55;overflow-wrap:anywhere";const strong=document.createElement("b");strong.textContent=label+"：";line.append(strong,document.createTextNode(String(value)));panel.append(line);};
 addLine("數量",Math.max(0,Number(row.amount)||0));
 addLine("分類",item?.category||item?.type||"道具");
 addLine("說明",item?.description||item?.desc||"原始資料未提供道具說明");
 addLine("遊戲內部 ID",row.itemId);
 const audit=window.MAPLE_EMS113_ITEM_WZ_ID_AUDIT?.records?.find(x=>String(x.internalItemId)===String(row.itemId));
 if(audit?.matchStatus==="unique-name-candidate"){
  addLine("WZ 原始 ID 候選",audit.rawWzItemId);
  addLine("WZ 來源","EMS 113 Item.wz｜"+String(audit.wzCategory||""));
  addLine("ID 驗證狀態","名稱唯一候選；尚待圖片像素核對，不視為已驗證");
 }else if(audit?.matchStatus==="ambiguous-name"){
  addLine("WZ 原始 ID","名稱有歧義，暫不指定");
  addLine("候選數量",(audit.candidates||[]).length);
 }else{
  addLine("WZ 原始 ID","尚未配對");
 }
 if(item?.type==="equipment"||isWearable(item)){
  addLine("需求等級",item?.reqLevel??item?.level??0);
  for(const [key,label] of [["atk","物理攻擊"],["matk","魔法攻擊"],["def","防禦"],["STR","力量"],["DEX","敏捷"],["INT","智力"],["LUK","幸運"],["maxHp","最大 HP"],["maxMp","最大 MP"]])addLine(label,item?.[key]);
 }
 if(item?.type==="consumable"){addLine("HP 恢復",item?.healHp??item?.hp??0);addLine("MP 恢復",item?.healMp??item?.mp??0);}
 overlay.addEventListener("click",e=>{if(e.target===overlay)overlay.remove();});
 panel.append(document.createElement("div"));overlay.append(panel);document.body.append(overlay);
}
function render(){
 const list=$("bagList"),status=$("bagStatus");
 if(!list)return;
 const inventory=window.MapleForestInventory;
 const rows=inventory?.getItems?.()||[];
 list.textContent="";
 const filtered=rows.filter(row=>{
  const item=find(row.itemId),type=isWearable(item)?"equipment":item?.type==="consumable"?"consumable":"item";
  if(state.filter==="equipment"&&type!=="equipment")return false;
  if(state.filter==="item"&&type==="equipment")return false;
  const q=state.query.toLowerCase();
  return !q||String(row.name||"").toLowerCase().includes(q)||String(row.itemId||"").toLowerCase().includes(q);
 });
 const pages=Math.max(1,Math.ceil(filtered.length/state.pageSize));state.page=Math.min(state.page,pages-1);const visible=filtered.slice(state.page*state.pageSize,(state.page+1)*state.pageSize);
 if(!filtered.length){list.textContent="目前沒有符合條件的共用背包道具。任務獎勵、怪物掉落及商店購買都會顯示在這裡。";}
 for(const row of visible){
  const item=find(row.itemId),entry=document.createElement("div");entry.className="item";entry.dataset.itemId=String(row.itemId);
  const title=document.createElement("b");title.textContent=row.name||item?.name||row.itemId;
  const meta=document.createElement("small");meta.textContent=(item?.category||item?.type||"道具")+"｜數量："+(Number(row.amount)||0)+"｜來源："+(row.questName||"系統");
  entry.append(title,meta);
  entry.style.cursor="pointer";
  entry.setAttribute("role","button");
  entry.tabIndex=0;
  const openDetails=()=>showDetails(row,item);
  entry.addEventListener("click",event=>{if(event.target.closest("button"))return;openDetails();});
  entry.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openDetails();}});
  if(item?.type==="consumable"){
   const use=document.createElement("button");use.type="button";use.textContent="使用";
   use.addEventListener("click",()=>{const result=inventory.useItem(row.itemId);if(status)status.textContent=result.message|| (result.ok?"使用成功":"使用失敗");render();});
   entry.appendChild(use);
  }else if(item?.type==="mount"){
   const saddleId=String(item.saddleItemId||"");
   const hasSaddle=!!(saddleId&&inventory?.getItem?.(saddleId));
   const mounted=String(window.MapleForestMapMount?.getEquipped?.()?.itemId||"")===String(item.id);
   const note=document.createElement("small");note.textContent=hasSaddle?"原版坐騎｜已持有配對馬鞍":"原版坐騎｜缺少配對馬鞍（"+saddleId+"）";entry.appendChild(note);
   const ride=document.createElement("button");ride.type="button";ride.textContent=mounted?"下坐騎":"騎乘";ride.disabled=!mounted&&!hasSaddle;
   ride.addEventListener("click",()=>{const result=mounted?window.MapleForestMapMount?.unequip?.():window.MapleForestMapMount?.equipOwned?.(item.id);if(status)status.textContent=result?.message||(result?.ok?"坐騎狀態已更新":"坐騎系統尚未就緒");render();});
   entry.appendChild(ride);
  }else if(item?.type==="mount-saddle"){
   const note=document.createElement("small");note.textContent="V113 原版坐騎配件｜不佔用正式裝備格";entry.appendChild(note);
  }else if(isWearable(item)){
   const note=document.createElement("small");note.textContent="正式裝備：可穿戴到對應裝備格";entry.appendChild(note);
  }
  list.appendChild(entry);
 }
 if(filtered.length>state.pageSize){
  const bar=document.createElement("div");bar.className="toolbar";
  const prev=document.createElement("button"),label=document.createElement("span"),next=document.createElement("button");
  prev.type="button";next.type="button";prev.textContent="上一頁";next.textContent="下一頁";
  prev.disabled=state.page<=0;next.disabled=state.page>=pages-1;
  label.textContent=(state.page+1)+" / "+pages+" 頁（共 "+filtered.length+" 件）";
  prev.addEventListener("click",()=>{state.page=Math.max(0,state.page-1);render();});
  next.addEventListener("click",()=>{state.page=Math.min(pages-1,state.page+1);render();});
  bar.append(prev,label,next);list.append(bar);
 }
 if(status)status.textContent="共用背包道具："+filtered.length+" 件｜顯示 "+Math.min(filtered.length,state.page*state.pageSize+1)+"–"+Math.min(filtered.length,(state.page+1)*state.pageSize)+"。";
 window.dispatchEvent(new CustomEvent("mapleforest:bag-rendered"));
 const old=$("questRewardBag");if(old)old.remove();
}
function init(){
 $("bagSearch")?.addEventListener("input",e=>{state.query=e.target.value;state.page=0;render();});
 $("bagFilter")?.addEventListener("change",e=>{state.filter=e.target.value;state.page=0;render();});
 for(const name of ["mapleforest:quest-reward-granted","mapleforest:monster-defeated","mapleforest:inventory-changed","mapleforest:catalog-ready","mapleforest:mount-changed"]){window.addEventListener(name,render);}
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.MapleForestUnifiedBag={refresh:render};
})();