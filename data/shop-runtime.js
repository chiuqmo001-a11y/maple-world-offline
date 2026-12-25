/* MapleForest shop runtime v2
 * All wearable equipment sold by the shop is resolved from the canonical v113
 * ordinary-equipment catalog. Purchases use that exact catalog-backed item ID.
 */
(function(){
"use strict";
const root=()=>window.MAPLE_REBUILD_DATA||{};
const resources=()=>root().resources||{};
const $=id=>document.getElementById(id);
const state={mode:"buy",filter:"all",query:""};
const wearableGroups=new Set(["hat","top","overall","pants","shoes","gloves","cape","shield","accessory","ring","weapon"]);
const wearableSlots=new Set(["capId","coatId","longcoatId","pantsId","shoesId","gloveId","capeId","shieldId","accessoryId","ringId","weaponId"]);
const norm=s=>String(s??"").toLowerCase();
function isWearable(item){return item?.type==="equipment"&&(wearableGroups.has(String(item.slotGroup||""))||wearableSlots.has(String(item.slot||"")));}
function catalogEquipment(){
 const rows=window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG;
 if(!Array.isArray(rows))return null;
 const all=Array.isArray(resources().items)?resources().items:[];
 const seen=new Set(),result=[];
 for(const src of rows){
  const expectedId="v113-wz-"+String(src.wz_id);
  const item=all.find(x=>String(x?.id)===expectedId)
   ||all.find(x=>x?.type==="equipment"&&String(x.wzId||"")===String(src.wz_id)&&String(x.slotGroup||"")===String(src.slot_group||""));
  if(!item||!isWearable(item)||!wearableGroups.has(String(src.slot_group||""))||seen.has(String(item.id)))continue;
  seen.add(String(item.id));
  result.push({...item,_catalogRow:src,_catalogEquipment:true});
 }
 return result;
}
function shopItems(){
 const all=Array.isArray(resources().items)?resources().items:[];
 const catalogGear=catalogEquipment();
 if(!catalogGear)return null;
 // Never sell equipment from an independent legacy shop list. The catalog is
 // the sole source for all wearable products; non-equipment shop goods remain.
 const other=all.filter(item=>!isWearable(item)&&item?.type!=="equipment");
 return [...catalogGear,...other];
}
function price(item){
 const raw=item?._catalogRow?.price??item?.value;
 return Math.max(1,Math.floor(Number(raw)||1));
}
function owned(item){return window.MapleForestInventory?.getItem(item.id)||null;}
function status(msg){const el=$("shopStatus");if(el)el.textContent=msg;}
function render(){
 const list=$("shopList"),gold=$("shopGold"),count=$("shopCount");
 if(!list)return;
 const items=shopItems();
 if(!items){list.textContent="裝備圖鑑載入中…";if(count)count.textContent="—";return;}
 const base=Math.max(0,Number($("gold")?.textContent)||0);
 if(gold)gold.textContent=String(base);
 if(count)count.textContent=String(items.length);
 list.textContent="";
 const filtered=items.filter(it=>{
  const q=norm(state.query);
  if(q&&!norm(it.name).includes(q)&&!norm(it.id).includes(q)&&!norm(it._catalogRow?.wz_id).includes(q))return false;
  const equipment=isWearable(it);
  if(state.filter==="equipment"&&!equipment)return false;
  if(state.filter==="consumable"&&it.type!=="consumable")return false;
  if(state.filter==="other"&&(equipment||it.type==="consumable"))return false;
  return true;
 }).slice(0,240);
 if(!filtered.length){list.textContent="沒有符合條件的商品。";return;}
 for(const item of filtered){
  const row=document.createElement("div");row.className="item";
  const title=document.createElement("b");title.textContent=item.name||item.id;
  const meta=document.createElement("small");
  const cost=price(item),stock=owned(item),catalogRow=item._catalogRow;
  const slot=({hat:"帽子",top:"上衣",overall:"套服",pants:"褲子",shoes:"鞋子",gloves:"手套",cape:"披風",shield:"盾牌",accessory:"飾品",ring:"戒指",weapon:"武器"})[catalogRow?.slot_group];
  meta.textContent=(catalogRow?"資料圖鑑｜"+(slot||"裝備")+"｜WZ "+catalogRow.wz_id:(item.category||item.type||"道具"))+"｜價格："+cost+" 楓幣"+(stock?"｜庫存："+stock.amount:"");
  row.append(title,meta);
  const action=document.createElement("button");action.type="button";
  if(state.mode==="buy"){
   action.textContent="購買";
   action.addEventListener("click",()=>{
    const api=window.MapleForestRewards,inv=window.MapleForestInventory;
    if(!api?.spendGold||!inv?.addItem){status("系統錢包尚未載入，無法購買。");return;}
    if(item._catalogEquipment&&(!isWearable(item)||!item._catalogRow)){status("這件商品未通過圖鑑裝備部位核對，無法購買。");return;}
    const paid=api.spendGold(cost);
    if(!paid.ok){status("楓幣不足：需要 "+cost+"，目前系統獎勵楓幣 "+paid.total+"。");return;}
    const added=inv.addItem(item.id,1,"系統商店購買（"+(item._catalogEquipment?"資料圖鑑":"一般商品")+"）");
    if(!added?.ok){api.addGold(cost,"商店購買失敗退款");status("購買失敗，已退還楓幣："+(added?.message||"背包拒絕此商品"));return;}
    status("購買成功："+item.name+" ×1，花費 "+cost+" 楓幣。"+(item._catalogEquipment?"此裝備對應資料圖鑑，可穿戴到 "+slot+" 欄位。":""));
    window.MapleForestUnifiedBag?.refresh?.();render();
   });
  }else{
   action.textContent="出售";
   action.disabled=!stock||stock.amount<1;
   action.addEventListener("click",()=>{
    const api=window.MapleForestRewards,inv=window.MapleForestInventory;
    if(!api?.addGold||!inv?.removeItem){status("系統錢包尚未載入，無法出售。");return;}
    const removed=inv.removeItem(item.id,1);
    if(!removed.ok){status(removed.message||"出售失敗。");return;}
    const revenue=Math.max(1,Math.floor(cost/2));
    api.addGold(revenue,"系統商店出售："+item.name);
    status("出售成功："+item.name+" ×1，取得 "+revenue+" 楓幣。");render();
   });
  }
  row.appendChild(action);list.appendChild(row);
 }
 const note=$("shopLimit");if(note)note.textContent="裝備商品完全取自普通裝備資料圖鑑（"+(catalogEquipment()?.length||0)+" 件），購買時使用圖鑑對應的裝備 ID 與部位；一般道具維持原有商店流程。出售價為售價的一半。";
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
 for(const eventName of ["mapleforest:quest-reward-granted","mapleforest:monster-defeated","mapleforest:inventory-changed","mapleforest:catalog-ready"])window.addEventListener(eventName,render);
 const ready=window.MAPLE_V113_CATALOG_READY;
 if(ready&&typeof ready.then==="function")ready.then(render).catch(error=>{console.error("Shop catalog load failed",error);status("裝備圖鑑載入失敗，商店暫時不販售裝備。");});
 else render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.MapleForestShop={refresh:render,setMode,getMode:()=>state.mode};
})();