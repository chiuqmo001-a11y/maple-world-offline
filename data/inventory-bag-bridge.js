/* MapleForest unified bag view v2
 * Separates formal equipment, cash fashion, and ordinary items in the shared bag.
 * Formal and fashion equip actions are attached by formal-equipment-runtime.js.
 */
(function(){
"use strict";
const start=function(){
const $=id=>document.getElementById(id);
const state={query:"",filter:"all"};
const data=window.MAPLE_REBUILD_DATA?.resources||{};
const items=[...(Array.isArray(data.items)?data.items:[]),...(Array.isArray(data.equipment)?data.equipment:[]),...(Array.isArray(window.MAPLE_REBUILD_DATA?.ordinaryEquipment)?window.MAPLE_REBUILD_DATA.ordinaryEquipment:[])];
const find=id=>items.find(x=>String(x.id)===String(id))||items.find(x=>String(x.sourceId)===String(id))||null;
const isFashion=item=>!!item&&(Number(item.cash)===1||item.isCash===true||item.type==="fashion"||item.category==="時裝"||item.category==="現金裝備");
function kind(item){
 if(item?.type==="equipment"&&isFashion(item))return "fashion";
 if(item?.type==="equipment")return "equipment";
 if(item?.type==="consumable")return "consumable";
 return "item";
}
function render(){
 const list=$("bagList"),status=$("bagStatus");
 if(!list)return;
 const inventory=window.MapleForestInventory,rows=inventory?.getItems?.()||[];
 list.textContent="";
 const filtered=rows.filter(row=>{
  const item=find(row.itemId),type=kind(item);
  if(state.filter==="equipment"&&type!=="equipment")return false;
  if(state.filter==="fashion"&&type!=="fashion")return false;
  if(state.filter==="item"&&(type==="equipment"||type==="fashion"))return false;
  const q=state.query.toLowerCase();
  return !q||String(row.name||"").toLowerCase().includes(q)||String(row.itemId||"").toLowerCase().includes(q);
 });
 if(!filtered.length)list.textContent="目前沒有符合條件的背包道具。";
 const visible=filtered.slice(0,120);
 for(const row of visible){
  const item=find(row.itemId),entry=document.createElement("div");entry.className="item";entry.dataset.itemId=String(row.itemId);
  const title=document.createElement("b");title.textContent=row.name||item?.name||row.itemId;
  const type=kind(item),typeLabel=type==="fashion"?"時裝":type==="equipment"?"正式裝備":type==="consumable"?"消耗品":"一般道具";
  const meta=document.createElement("small");meta.textContent=typeLabel+"｜數量："+(Number(row.amount)||0)+"｜來源："+(row.questName||"系統");
  entry.append(title,meta);
  if(type==="consumable"){
   const use=document.createElement("button");use.type="button";use.textContent="使用";
   use.addEventListener("click",()=>{const result=inventory.useItem(row.itemId);if(status)status.textContent=result.message||(result.ok?"使用成功":"使用失敗");render();});
   entry.appendChild(use);
  }else if(type==="equipment"){
   const note=document.createElement("small");note.textContent="正式裝備：穿戴後能力值計入正式裝備欄。";entry.appendChild(note);
  }else if(type==="fashion"){
   const note=document.createElement("small");note.textContent="時裝：獨立外觀欄位，不取代正式裝備能力值。";entry.appendChild(note);
  }
  list.appendChild(entry);
 }
 if(status)status.textContent="共用背包道具："+rows.length+" 種｜目前顯示 "+visible.length+" 件（最多 120 件，請用搜尋縮小範圍）｜正式裝備與時裝分開分類。";
 const old=$("questRewardBag");if(old)old.remove();
}
function init(){
 $("bagSearch")?.addEventListener("input",e=>{state.query=e.target.value;render();});
 $("bagFilter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
 for(const name of ["mapleforest:quest-reward-granted","mapleforest:monster-defeated","mapleforest:equipment-changed","mapleforest:fashion-changed","mapleforest:inventory-changed"])window.addEventListener(name,render);
 const inv=window.MapleForestInventory;
 for(const method of ["addItem","removeItem"]){
  const original=inv?.[method];if(typeof original!=="function"||original.__bagBridgeWrapped)continue;
  const wrapped=function(...args){const result=original.apply(this,args);render();return result;};
  wrapped.__bagBridgeWrapped=true;inv[method]=wrapped;
 }
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.MapleForestUnifiedBag={refresh:render};
};
Promise.resolve(window.MAPLE_V113_CATALOG_READY).then(start).catch(e=>console.error("Inventory bridge initialization failed",e));
})();