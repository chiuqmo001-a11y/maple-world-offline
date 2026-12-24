/* MapleForest shop runtime v1
 * Uses the shared system wallet; separate from formal equipment backpack.
 */
(function(){
"use strict";
const DATA=window.MAPLE_REBUILD_DATA?.resources||{};
const items=Array.isArray(DATA.items)?DATA.items:[];
const $=id=>document.getElementById(id);
const state={mode:"buy",filter:"all",query:""};
const norm=s=>String(s??"").toLowerCase();
function price(item){return Math.max(1,Math.floor(Number(item?.value)||1));}
function owned(item){
 if(item?.type==="equipment"){
  const api=window.MapleForestCharacterState;
  if(!api?.getInventory)return null;
  const amount=api.getInventory().filter(x=>String(x.id)===String(item.id)).length;
  return {amount};
 }
 return window.MapleForestInventory?.getItem(item.id)||null;
}
function addOwned(item){
 if(item?.type==="equipment")return window.MapleForestCharacterState?.addInventoryItem?.(item.id,1,"系統商店購買")||{ok:false,message:"原背包尚未載入"};
 return window.MapleForestInventory?.addItem?.(item.id,1,"系統商店購買")||{ok:false,message:"道具背包尚未載入"};
}
function removeOwned(item){
 if(item?.type==="equipment")return window.MapleForestCharacterState?.removeInventoryItem?.(item.id,1)||{ok:false,message:"原背包尚未載入"};
 return window.MapleForestInventory?.removeItem?.(item.id,1)||{ok:false,message:"道具背包尚未載入"};
}
function status(msg){const el=$("shopStatus");if(el)el.textContent=msg;}
function render(){
 const list=$("shopList"),gold=$("shopGold"),count=$("shopCount");
 if(!list)return;
 const wallet=window.MapleForestRewards?.getState?.();
 const base=Math.max(0,Number($("gold")?.textContent)||0);
 if(gold)gold.textContent=String(base);
 if(count)count.textContent=String(items.length);
 list.textContent="";
 const filtered=items.filter(it=>{
  const q=norm(state.query);
  if(q&&!norm(it.name).includes(q)&&!norm(it.id).includes(q))return false;
  if(state.filter==="equipment"&&it.type!=="equipment")return false;
  if(state.filter==="consumable"&&it.type!=="consumable")return false;
  if(state.filter==="other"&&(it.type==="equipment"||it.type==="consumable"))return false;
  return true;
 }).slice(0,160);
 if(!filtered.length){list.textContent="沒有符合條件的商品。";return;}
 for(const item of filtered){
  const row=document.createElement("div");row.className="item";
  const title=document.createElement("b");title.textContent=item.name||item.id;
  const meta=document.createElement("small");
  const cost=price(item),stock=owned(item);
  meta.textContent=(item.category||item.type||"道具")+"｜價格："+cost+" 楓幣"+(stock?"｜系統庫存："+stock.amount:"");
  row.append(title,meta);
  const action=document.createElement("button");action.type="button";
  if(state.mode==="buy"){
   action.textContent="購買";
   action.addEventListener("click",()=>{
    const api=window.MapleForestRewards;
    if(!api?.spendGold||(item.type==="equipment"?!window.MapleForestCharacterState?.addInventoryItem:!window.MapleForestInventory?.addItem)){status("背包或系統錢包尚未載入，無法購買。");return;}
    const result=api.spendGold(cost);
    if(!result.ok){status("楓幣不足：需要 "+cost+"，目前系統獎勵楓幣 "+result.total+"。");return;}
    const added=addOwned(item);
    if(!added.ok){api.addGold(cost,"商店購買失敗退款");status("購買失敗，已退還楓幣："+added.message);return;}
    status("購買成功："+item.name+" ×1，花費 "+cost+" 楓幣。");render();
   });
  }else{
   action.textContent="出售";
   action.disabled=!stock||stock.amount<1;
   action.addEventListener("click",()=>{
    const api=window.MapleForestRewards,inv=window.MapleForestInventory;
    if(!api?.addGold||(item.type==="equipment"?!window.MapleForestCharacterState?.removeInventoryItem:!inv?.removeItem)){status("背包或系統錢包尚未載入，無法出售。");return;}
    const removed=removeOwned(item);
    if(!removed.ok){status(removed.message||"出售失敗。");return;}
    const revenue=Math.max(1,Math.floor(cost/2));
    api.addGold(revenue,"系統商店出售："+item.name);
    status("出售成功："+item.name+" ×1，取得 "+revenue+" 楓幣。");render();
   });
  }
  row.appendChild(action);list.appendChild(row);
 }
 const note=$("shopLimit");if(note)note.textContent="目前顯示符合條件的前 "+filtered.length+" 件；商店價格沿用資料 value，出售價為 value 的一半（向下取整）。";
}
function setMode(mode){
 state.mode=mode;
 $("shopBuyMode")?.classList.toggle("active",mode==="buy");
 $("shopSellMode")?.classList.toggle("active",mode==="sell");
 render();
}
function init(){
 const nav=$("nav");
 if(nav&&!nav.querySelector('[data-tab="shop"]')){
  const b=document.createElement("button");b.type="button";b.dataset.tab="shop";b.textContent="商店";nav.appendChild(b);
 }
 document.querySelectorAll("#nav [data-tab]").forEach(btn=>btn.addEventListener("click",()=>{
  const id=btn.dataset.tab;
  document.querySelectorAll("#nav [data-tab]").forEach(x=>x.classList.toggle("active",x===btn));
  document.querySelectorAll(".section").forEach(x=>x.classList.toggle("active",x.id===id));
 }));
 $("shopBuyMode")?.addEventListener("click",()=>setMode("buy"));
 $("shopSellMode")?.addEventListener("click",()=>setMode("sell"));
 $("shopSearch")?.addEventListener("input",e=>{state.query=e.target.value;render();});
 $("shopFilter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
 window.addEventListener("mapleforest:catalog-ready",render,{once:true});
 window.MAPLE_V113_CATALOG_READY?.then(render).catch(()=>status("裝備目錄載入失敗，請檢查資料檔。"));
 window.addEventListener("mapleforest:quest-reward-granted",render);
 window.addEventListener("mapleforest:monster-defeated",render);
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.MapleForestShop={refresh:render,setMode,getMode:()=>state.mode};
})();