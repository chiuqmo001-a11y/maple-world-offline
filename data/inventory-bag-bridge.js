/* MapleForest unified bag view v1
 * Displays quest rewards, hunt drops and shop purchases in the existing backpack tab.
 * Equipment equip/unequip remains delegated to the formal equipment controller.
 */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const state={query:"",filter:"all"};
const data=window.MAPLE_REBUILD_DATA?.resources||{};
const items=Array.isArray(data.items)?data.items:[];
const find=id=>items.find(x=>String(x.id)===String(id))||null;
function render(){
 const list=$("bagList"),status=$("bagStatus");
 if(!list)return;
 const inventory=window.MapleForestInventory;
 const rows=inventory?.getItems?.()||[];
 list.textContent="";
 const filtered=rows.filter(row=>{
  const item=find(row.itemId),type=item?.type==="equipment"?"equipment":item?.type==="consumable"?"consumable":"item";
  if(state.filter==="equipment"&&type!=="equipment")return false;
  if(state.filter==="item"&&type==="equipment")return false;
  const q=state.query.toLowerCase();
  return !q||String(row.name||"").toLowerCase().includes(q)||String(row.itemId||"").toLowerCase().includes(q);
 });
 if(!filtered.length){list.textContent="目前沒有符合條件的共用背包道具。任務獎勵、怪物掉落及商店購買都會顯示在這裡。";}
 for(const row of filtered){
  const item=find(row.itemId),entry=document.createElement("div");entry.className="item";entry.dataset.itemId=String(row.itemId);
  const title=document.createElement("b");title.textContent=row.name||item?.name||row.itemId;
  const meta=document.createElement("small");meta.textContent=(item?.category||item?.type||"道具")+"｜數量："+(Number(row.amount)||0)+"｜來源："+(row.questName||"系統");
  entry.append(title,meta);
  if(item?.type==="consumable"){
   const use=document.createElement("button");use.type="button";use.textContent="使用";
   use.addEventListener("click",()=>{const result=inventory.useItem(row.itemId);if(status)status.textContent=result.message|| (result.ok?"使用成功":"使用失敗");render();});
   entry.appendChild(use);
  }else if(item?.type==="equipment"){
   const note=document.createElement("small");note.textContent="正式裝備：穿戴控制器尚未完成共用背包接線";entry.appendChild(note);
  }
  list.appendChild(entry);
 }
 if(status)status.textContent="共用背包道具："+rows.length+" 種｜任務、狩獵與商店來源同步顯示。";
 const old=$("questRewardBag");if(old)old.remove();
}
function init(){
 $("bagSearch")?.addEventListener("input",e=>{state.query=e.target.value;render();});
 window.addEventListener("mapleforest:catalog-ready",render);
 $("bagFilter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
 for(const name of ["mapleforest:quest-reward-granted","mapleforest:monster-defeated"]){window.addEventListener(name,render);}
 const add=window.MapleForestInventory?.addItem;
 if(add&&!add.__bagBridgeWrapped){
  const wrapped=function(...args){const result=add.apply(this,args);render();return result;};
  wrapped.__bagBridgeWrapped=true;window.MapleForestInventory.addItem=wrapped;
 }
 const remove=window.MapleForestInventory?.removeItem;
 if(remove&&!remove.__bagBridgeWrapped){
  const wrapped=function(...args){const result=remove.apply(this,args);render();return result;};
  wrapped.__bagBridgeWrapped=true;window.MapleForestInventory.removeItem=wrapped;
 }
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.MapleForestUnifiedBag={refresh:render};
})();