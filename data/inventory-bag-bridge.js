/* MapleForest unified bag view v2: real WZ icons, quantities, details, and existing actions. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const state={query:"",filter:"all",page:0,pageSize:60};
const data=window.MAPLE_REBUILD_DATA?.resources||{};
const items=Array.isArray(data.items)?data.items:[];
const lookupItems=[...items,...(Array.isArray(data.equipment)?data.equipment:[]),...(Array.isArray(window.MAPLE_REBUILD_DATA?.ordinaryEquipment)?window.MAPLE_REBUILD_DATA.ordinaryEquipment:[]),...(Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:[])];
const normalizeId=id=>String(id??"").replace(/^v113-wz-/,"").replace(/^0+(?=[0-9])/,"");
const find=id=>{const key=normalizeId(id),wzRows=Array.isArray(window.MAPLE_V113_WZ_ITEM_CATALOG)?window.MAPLE_V113_WZ_ITEM_CATALOG:[],wzItem=wzRows.find(x=>normalizeId(x?.id)===key||normalizeId(x?.sourceId)===key);if(wzItem)return wzItem;const canonicalGear=Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT.find(x=>normalizeId(x?.id)===key||normalizeId(x?.wzId||x?.sourceId)===key):null;if(canonicalGear)return canonicalGear;const all=[...lookupItems,...(Array.isArray(window.MAPLE_V113_MOUNT_ITEMS)?window.MAPLE_V113_MOUNT_ITEMS:[])];return all.find(x=>normalizeId(x?.id)===key)||all.find(x=>normalizeId(x?.wzId||x?.sourceId)===key)||null;};
const crosswalk=()=>window.MAPLE_EMS113_ITEM_CROSSWALK?.items||{},iconCache=new Map();
const wearableGroups=new Set(["hat","top","overall","pants","shoes","gloves","cape","shield","accessory","ring","weapon"]);
const wearableSlots=new Set(["capId","hatId","coatId","topId","longcoatId","overallId","pantsId","bottomId","shoesId","shoeId","gloveId","glovesId","capeId","shieldId","accessoryId","ringId","weaponId"]);
const isWearable=item=>item?.type==="equipment"&&(wearableGroups.has(String(item.slotGroup||""))||wearableSlots.has(String(item.slot||"")));
function applyIcon(host,info){
 if(!host||!info?.url)return;
 const r=info.rect;host.style.width=(Number(r?.w)||32)+"px";host.style.height=(Number(r?.h)||32)+"px";host.style.flex="0 0 auto";
 host.style.backgroundImage='url("'+info.url+'")';host.style.backgroundRepeat="no-repeat";host.style.backgroundPosition=r?("-"+(Number(r.x)||0)+"px -"+(Number(r.y)||0)+"px"):"center";
 host.style.backgroundSize=info.atlasWidth&&info.atlasHeight?(info.atlasWidth+"px "+info.atlasHeight+"px"):"contain";host.style.imageRendering="pixelated";host.style.display="inline-block";
}
function loadIcon(itemId,item,host){
 const key=String(itemId),meta=crosswalk()[key]||{};
 const raw=String(meta.rawWzId||item?.wzId||item?.sourceId||"");
 const category=String(meta.category||item?.wzCategory||"");
 if(["Pet","PetEquip"].includes(category))return; // Pet bodies and pet equipment are intentionally excluded from this integration.
 const source=meta.source||(item?.type==="equipment"?"Character.wz":item?.source==="Item.wz + String.wz"||["Consume","Etc","Install","Cash"].includes(category)?"Item.wz":category?"Character.wz":null);
 const group=source==="Item.wz"?"item":source==="Character.wz"?"character":"",gearMeta={...meta,iconJsonPath:meta.iconJsonPath||item?.spriteJsonPath||item?.iconJsonPath,rawWzId:meta.rawWzId||item?.wzId||item?.sourceId};
 const staleGearCache=iconCache.get(key);if(staleGearCache?.failed&&source==="Character.wz"&&gearMeta.iconJsonPath&&gearMeta.assetIndexPresent!==false)iconCache.delete(key);
 if(source==="Item.wz"&&raw&&category){
  if(!window.MapleForestWZIconIndexPromise)window.MapleForestWZIconIndexPromise=fetch("data/ems113-wz-icon-index.json",{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("WZ icon index unavailable");return r.json();}).then(index=>{window.MAPLE_EMS113_WZ_ICON_INDEX=index;return index;});
  window.MapleForestWZIconIndexPromise.then(index=>{
   const entry=index?.item?.[category+"/"+String(raw).padStart(8,"0")];
   if(entry)applyIcon(host,{url:entry.file,rect:{x:entry.x,y:entry.y,w:entry.w||32,h:entry.h||32},atlasWidth:256,atlasHeight:256});
   else if(String(raw)==="04032181")applyIcon(host,{url:"assets/wz-icons/item/ems113-meso-coin.png"});
  }).catch(()=>{});
  return;
 }
 if(group&&raw&&category){
  if(!window.MapleForestWZIconIndexPromise)window.MapleForestWZIconIndexPromise=fetch("data/ems113-wz-icon-index.json",{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("WZ icon index unavailable");return r.json();}).then(index=>{window.MAPLE_EMS113_WZ_ICON_INDEX=index;return index;});
  window.MapleForestWZIconIndexPromise.then(index=>{
   const entry=index?.[group]?.[category+"/"+raw];
   if(entry){applyIcon(host,{url:entry.file,rect:{x:entry.x,y:entry.y,w:32,h:32},atlasWidth:256,atlasHeight:256});return;}
   if(source==="Character.wz"&&gearMeta.iconJsonPath&&gearMeta.assetIndexPresent!==false)loadLegacyGearIcon(key,gearMeta,host);
  }).catch(()=>{if(source==="Character.wz"&&gearMeta.iconJsonPath&&gearMeta.assetIndexPresent!==false)loadLegacyGearIcon(key,gearMeta,host);});
  return;
 }
 if(source==="Character.wz"&&gearMeta.iconJsonPath&&gearMeta.assetIndexPresent!==false)loadLegacyGearIcon(key,gearMeta,host);
}
function loadLegacyGearIcon(key,meta,host){
 let cached=iconCache.get(key);
 if(!cached){
  cached={loading:true,info:null};iconCache.set(key,cached);
  fetch(meta.iconJsonPath,{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("gear icon JSON unavailable");return r.json();}).then(d=>{
   const actual=String(d.itemId||"").replace(/^0+/,""),expected=String(meta.rawWzId||"").replace(/^0+/,""),atlas=d.atlas||{};
   const icon=[d.icons?.icon,d.icons?.iconRaw].find(value=>value?.srcRect);
   if(actual!==expected||!icon?.srcRect||!atlas.url)throw new Error("WZ item ID mismatch");
   cached.info={url:icon.url||atlas.url,rect:icon.srcRect,atlasWidth:Number(atlas.width)||0,atlasHeight:Number(atlas.height)||0};cached.loading=false;
   document.querySelectorAll('[data-item-id="'+CSS.escape(key)+'"] .mf-bag-icon').forEach(el=>applyIcon(el,cached.info));
  }).catch(()=>{cached.loading=false;cached.failed=true;});
 }
 if(cached.info)applyIcon(host,cached.info);
}
function detailText(item,row,meta){
 const lines=[],desc=item?.description||item?.desc||item?.tooltip||item?.info?.description||item?.spec?.description||"目前資料沒有可驗證的原始文字說明。";
 lines.push(desc);lines.push("原始 WZ ID："+(meta?.rawWzId||item?.wzId||item?.sourceId||"尚未配對"));
 if(meta?.source||item?.source)lines.push("素材來源："+(meta?.source||item?.source)+"｜"+(meta?.sourceRegion||item?.sourceRegion||"")+" v"+(meta?.sourceVersion||item?.sourceVersion||""));else lines.push("素材來源：尚未完成原始 WZ ID 配對");
 if(meta?.matchStatus==="unique_name_candidate")lines.push("配對狀態：唯一名稱候選，仍待逐筆確認");
 const stats=item?.info||item?.spec||{};
 for(const [k,label] of [["requiredLevel","需求等級"],["level","等級"],["attack","攻擊力"],["magicAttack","魔法攻擊"],["defense","防禦力"],["str","力量"],["dex","敏捷"],["int","智力"],["luk","幸運"],["hp","HP"],["mp","MP"],["price","價格"],["slotMax","堆疊上限"]]){
  const v=item?.[k]??stats?.[k];if(v!==undefined&&v!==null&&v!=="")lines.push(label+"："+v);
 }
 lines.push("數量："+(Number(row.amount)||0));return lines.join("\n");
}
function render(){
 const list=$("bagList"),status=$("bagStatus");if(!list)return;
 const inventory=window.MapleForestInventory,rows=inventory?.getItems?.()||[];list.textContent="";
 const filtered=rows.filter(row=>{
  const item=find(row.itemId),type=isWearable(item)?"equipment":item?.type==="consumable"?"consumable":"item";
  if(state.filter==="equipment"&&type!=="equipment")return false;if(state.filter==="item"&&type==="equipment")return false;
  const q=state.query.toLowerCase();return !q||String(row.name||"").toLowerCase().includes(q)||String(row.itemId||"").toLowerCase().includes(q);
 });
 const pages=Math.max(1,Math.ceil(filtered.length/state.pageSize));state.page=Math.min(state.page,pages-1);const visible=filtered.slice(state.page*state.pageSize,(state.page+1)*state.pageSize);
 if(!filtered.length)list.textContent="目前沒有符合條件的共用背包道具。任務獎勵、怪物掉落及商店購買都會顯示在這裡。";
 for(const row of visible){
  const item=find(row.itemId),metaWz=crosswalk()[String(row.itemId)]||{},entry=document.createElement("div");entry.className="item";entry.dataset.itemId=String(row.itemId);entry.style.cursor="pointer";
  const icon=document.createElement("span");icon.className="mf-bag-icon";icon.setAttribute("aria-hidden","true");icon.style.display="none";loadIcon(row.itemId,item,icon);
  const title=document.createElement("b");title.textContent=row.name||item?.name||row.itemId;
  const meta=document.createElement("small");meta.textContent=(item?.category||item?.type||"道具")+"｜數量："+(Number(row.amount)||0)+"｜來源："+(row.questName||"系統");
  entry.append(icon,title,meta);
  if(item?.type==="consumable"){
   const use=document.createElement("button");use.type="button";use.textContent="使用";
   use.addEventListener("click",e=>{e.stopPropagation();const result=inventory.useItem(row.itemId);if(status)status.textContent=result.message||(result.ok?"使用成功":"使用失敗");render();});entry.appendChild(use);
  }else if(item?.type==="mount"){
   const saddleId=String(item.saddleItemId||""),hasSaddle=!!(saddleId&&inventory?.getItem?.(saddleId)),mounted=String(window.MapleForestMapMount?.getEquipped?.()?.itemId||"")===String(item.id);
   const note=document.createElement("small");note.textContent=hasSaddle?"原版坐騎｜已持有配對馬鞍":"原版坐騎｜缺少配對馬鞍（"+saddleId+"）";entry.appendChild(note);
   const ride=document.createElement("button");ride.type="button";ride.textContent=mounted?"下坐騎":"騎乘";ride.disabled=!mounted&&!hasSaddle;
   ride.addEventListener("click",e=>{e.stopPropagation();const result=mounted?window.MapleForestMapMount?.unequip?.():window.MapleForestMapMount?.equipOwned?.(item.id);if(status)status.textContent=result?.message||(result?.ok?"坐騎狀態已更新":"坐騎系統尚未就緒");render();});entry.appendChild(ride);
  }else if(item?.type==="mount-saddle"){const note=document.createElement("small");note.textContent="V113 原版坐騎配件｜不佔用正式裝備格";entry.appendChild(note);}
  else if(isWearable(item)){const note=document.createElement("small");note.textContent="正式裝備：可穿戴到對應裝備格";entry.appendChild(note);}
  const details=document.createElement("div");details.className="mf-bag-details";details.hidden=true;details.style.whiteSpace="pre-line";details.style.padding="8px 10px";details.style.marginTop="6px";details.style.borderTop="1px solid rgba(180,180,180,.25)";details.textContent=detailText(item,row,metaWz);entry.appendChild(details);
  entry.addEventListener("click",e=>{if(e.target.closest("button"))return;details.hidden=!details.hidden;entry.setAttribute("aria-expanded",String(!details.hidden));});
  list.appendChild(entry);
 }
 if(filtered.length>state.pageSize){
  const bar=document.createElement("div");bar.className="toolbar";const prev=document.createElement("button"),label=document.createElement("span"),next=document.createElement("button");
  prev.type="button";next.type="button";prev.textContent="上一頁";next.textContent="下一頁";prev.disabled=state.page<=0;next.disabled=state.page>=pages-1;
  label.textContent=(state.page+1)+" / "+pages+" 頁（共 "+filtered.length+" 件）";
  prev.addEventListener("click",()=>{state.page=Math.max(0,state.page-1);render();});next.addEventListener("click",()=>{state.page=Math.min(pages-1,state.page+1);render();});
  bar.append(prev,label,next);list.append(bar);
 }
 if(status)status.textContent="共用背包道具："+filtered.length+" 件｜點擊道具可展開原始 ID、素材來源與說明。";
 window.dispatchEvent(new CustomEvent("mapleforest:bag-rendered"));const old=$("questRewardBag");if(old)old.remove();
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