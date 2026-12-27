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
const wzItems=Array.isArray(window.MAPLE_WZ_GAMEPLAY_DATA?.items)?window.MAPLE_WZ_GAMEPLAY_DATA.items:[];
const uniqueWzMatch=item=>{if(!item)return null;const direct=String(item.rawWzId||item.wzId||'').trim(),catalog=Array.isArray(window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG)?window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG:[];if(/^\d{8}$/.test(direct)){const exact=wzItems.find(w=>String(w.id)===direct);if(exact)return {kind:'Item',id:exact.id,category:exact.category,record:exact};}if(/^\d+$/.test(direct)){const exact=catalog.filter(e=>String(e.wz_id).replace(/^0+/,'')===direct.replace(/^0+/,''));if(exact.length===1)return {kind:'Character',id:String(exact[0].wz_id).padStart(8,'0'),category:exact[0].category,record:exact[0]};}const name=String(item.name||'').trim(),candidates=[...catalog.filter(e=>e.name&&String(e.name).trim()===name).map(e=>({kind:'Character',id:String(e.wz_id).padStart(8,'0'),category:e.category,record:e})),...wzItems.filter(w=>w.name&&String(w.name).trim()===name).map(w=>({kind:'Item',id:w.id,category:w.category,record:w}))];return candidates.length===1?candidates[0]:null;};
const iconPath=(item,wz)=>{if(!wz||!wz.id||!wz.category)return '';return 'assets/wz-item-icons/'+wz.kind+'/'+wz.category+'/icon/'+String(wz.id)+'.png';};
const lookupItems=[...items,...(Array.isArray(data.equipment)?data.equipment:[]),...(Array.isArray(window.MAPLE_REBUILD_DATA?.ordinaryEquipment)?window.MAPLE_REBUILD_DATA.ordinaryEquipment:[]),...(Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:[])];
const normalizeId=id=>String(id??"").replace(/^v113-wz-/,"").replace(/^0+(?=\\d)/,"");
const find=id=>{const key=normalizeId(id),all=[...lookupItems,...(Array.isArray(window.MAPLE_V113_MOUNT_ITEMS)?window.MAPLE_V113_MOUNT_ITEMS:[])];return all.find(x=>normalizeId(x?.id)===key)||all.find(x=>normalizeId(x?.wzId||x?.sourceId)===key)||null;};
const wearableGroups=new Set(["hat","top","overall","pants","shoes","gloves","cape","shield","accessory","ring","weapon"]);
const wearableSlots=new Set(["capId","hatId","coatId","topId","longcoatId","overallId","pantsId","bottomId","shoesId","shoeId","gloveId","glovesId","capeId","shieldId","accessoryId","ringId","weaponId"]);
const isWearable=item=>item?.type==="equipment"&&(wearableGroups.has(String(item.slotGroup||""))||wearableSlots.has(String(item.slot||"")));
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
  const item=find(row.itemId),wz=uniqueWzMatch(item||{name:row.name}),entry=document.createElement("div");entry.className="item";entry.dataset.itemId=String(row.itemId);
  const icon=iconPath(item,wz);if(icon){const image=document.createElement('img');image.src=icon;image.alt='';image.loading='lazy';image.width=42;image.height=42;image.style.cssText='width:42px;height:42px;object-fit:contain;image-rendering:pixelated;align-self:center';image.onerror=()=>{image.remove();const pending=document.createElement('small');pending.textContent='原始圖示檔案尚未安裝';entry.insertBefore(pending,title);};entry.appendChild(image);}else{const pending=document.createElement('small');pending.textContent='圖示待原始 WZ ID 驗證';pending.style.cssText='min-width:42px;max-width:72px;align-self:center;text-align:center';entry.appendChild(pending);}
  const title=document.createElement("b");title.textContent=row.name||item?.name||row.itemId;
  const meta=document.createElement("small");meta.textContent=(item?.category||item?.type||"道具")+"｜數量："+(Number(row.amount)||0)+"｜來源："+(row.questName||"系統");
  entry.append(title,meta);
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
  const detail=document.createElement('div');detail.className='muted';detail.hidden=true;const rawId=wz?.id||item?.rawWzId||item?.wzId||'尚未驗證';const detailLines=[];detailLines.push('遊戲內部 ID：'+String(row.itemId));detailLines.push('原始 WZ ID：'+rawId);detailLines.push('素材來源：'+(wz?.kind==='Character'?'EMS 113 Character.wz':wz?.record?.sourceVersion||item?.sourceVersion||'未確認'));detailLines.push('WZ 分類：'+(wz?.category||'未確認'));detailLines.push('道具說明：'+(item?.description||wz?.description||'原始資料未提供文字說明'));const record=wz?.record||null;if(record?.slotMax!=null)detailLines.push('堆疊上限：'+record.slotMax);if(record?.price!=null)detailLines.push('商店價格：'+record.price);if(record?.info)detailLines.push('WZ Info：'+JSON.stringify(record.info));if(record?.spec&&Object.keys(record.spec).length)detailLines.push('WZ Spec：'+JSON.stringify(record.spec));if(record?.reqLevel!=null)detailLines.push('需求等級：'+record.reqLevel);if(record?.slot_group)detailLines.push('裝備部位：'+record.slot_group);detail.textContent=detailLines.join('｜');entry.appendChild(detail);entry.addEventListener('click',e=>{if(e.target.closest('button'))return;detail.hidden=!detail.hidden;});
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