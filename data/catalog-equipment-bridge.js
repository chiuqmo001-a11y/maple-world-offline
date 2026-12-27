/* Catalog-driven ordinary equipment selection.
 * The WZ ordinary-equipment catalog is the source of truth; no bulk import path.
 */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const PAGE_SIZE=50;
const state={query:"",page:0,slot:"all"};
const slotLabels={hat:"帽子",top:"上衣",overall:"套服",pants:"褲子",shoes:"鞋子",gloves:"手套",cape:"披風",shield:"盾牌",accessory:"飾品",ring:"戒指",weapon:"武器"};
function resolveItem(src){
 const root=window.MAPLE_REBUILD_DATA||{};
 const wz=String(src?.wz_id??"").replace(/^0+/,"");
 const canonical=Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:(Array.isArray(root.ordinaryEquipment)?root.ordinaryEquipment:[]);
 return canonical.find(item=>item?.type==="equipment"&&String(item.wzId||item.sourceId||item.id).replace(/^0+/,"")===wz&&String(item.slotGroup||"")===String(src?.slot_group||""))||null;
}
function equipFromCatalog(src){
 const status=$("catalogStatus"),inv=window.MapleForestInventory,controller=window.MapleForestEquipment,item=resolveItem(src);
 if(!item||item.type!=="equipment"||!slotLabels[String(item.slotGroup||"")]){
  if(status)status.textContent="這筆圖鑑資料尚未對應到有效的 11 格裝備欄位，無法穿戴。";
  return;
 }
 if(!inv?.addItem||!controller?.equip){if(status)status.textContent="背包或 11 格裝備控制器尚未就緒，請稍後再試。";return;}
 const result=inv.addItem(item.id,1,"資料圖鑑單件穿戴");
 if(!result?.ok){if(status)status.textContent=result?.message||"取得圖鑑裝備失敗。";return;}
 const worn=controller.equip(item.id);
 if(!worn?.ok){
  if(status)status.textContent=(worn?.message||"穿戴失敗。")+"；裝備已保留在背包，可稍後再穿戴。";
 }else if(status){
  status.textContent="已從資料圖鑑直接穿戴："+(item.name||src.name)+"（"+slotLabels[item.slotGroup]+"）。";
 }
 window.MapleForestUnifiedBag?.refresh?.();
 controller.refresh?.();
}
function ensureSlotFilter(list){
 let bar=$("catalogSlotFilterBar");
 if(!bar){bar=document.createElement("div");bar.id="catalogSlotFilterBar";bar.className="toolbar";const label=document.createElement("label");label.textContent="裝備部位：";const select=document.createElement("select");select.id="catalogSlotFilter";select.style.cssText="min-width:150px;background:#102019;color:white;border:1px solid #6b8067;border-radius:8px;padding:9px";const all=document.createElement("option");all.value="all";all.textContent="全部 11 個部位";select.appendChild(all);for(const [value,name] of Object.entries(slotLabels)){const option=document.createElement("option");option.value=value;option.textContent=name;select.appendChild(option);}select.value=state.slot;select.addEventListener("change",()=>{state.slot=select.value;state.page=0;render();});bar.append(label,select);list.parentNode.insertBefore(bar,list);}else{const select=$("catalogSlotFilter");if(select)select.value=state.slot;}
 }
const catalogIconPromises=new Map();
function loadCatalogIcon(src,host){
 const id=String(src?.wz_id||"").padStart(8,"0"),category=String(src?.category||"");
 if(!id||!category){host.textContent="缺圖";return;}
 const path="gear/"+category+"/items/"+id+".json";
 if(!catalogIconPromises.has(path))catalogIconPromises.set(path,fetch(path,{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}));
 catalogIconPromises.get(path).then(data=>{
  const candidates=[data?.icons?.icon,data?.icons?.iconRaw].filter(Boolean);
  const icon=candidates.find(value=>value?.url&&value?.srcRect);
  const atlas=data?.atlas||{},rect=icon?.srcRect;
  if(!icon||!rect||String(data.itemId||"").replace(/^0+/,"")!==String(src.wz_id||"").replace(/^0+/,""))throw new Error("裝備圖示 ID 或圖集資料不符");
  host.textContent="";host.style.backgroundImage="url(\""+icon.url+"\")";host.style.backgroundSize=(Number(atlas.width)||128)+"px "+(Number(atlas.height)||128)+"px";host.style.backgroundPosition="-"+(Number(rect.x)||0)+"px -"+(Number(rect.y)||0)+"px";host.style.backgroundRepeat="no-repeat";host.style.backgroundColor="transparent";
  host.style.width=(Number(icon.w)||32)+"px";host.style.height=(Number(icon.h)||32)+"px";host.style.flex="0 0 "+(Number(icon.w)||32)+"px";
 }).catch(error=>{host.textContent="缺圖";host.title=String(error.message||error);});
}

function renderWzItems(){
 const list=$("catalogList"),status=$("catalogStatus"),counts=$("catalogCounts");if(!list)return;
 const rows=Array.isArray(window.MAPLE_V113_WZ_ITEM_CATALOG)?window.MAPLE_V113_WZ_ITEM_CATALOG:[];
 const index=window.MAPLE_EMS113_ITEM_ICON_INDEX?.item||{};
 const query=state.query.trim().toLowerCase(),category=$("catalogWzCategory")?.value||"all";
 const filtered=rows.filter(src=>{
  if(category!=="all"&&String(src.category||"")!==category)return false;
  return !query||String(src.name||"").toLowerCase().includes(query)||String(src.id||"").includes(query)||String(src.category||"").toLowerCase().includes(query);
 });
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));state.page=Math.max(0,Math.min(state.page,pages-1));
 const visible=filtered.slice(state.page*PAGE_SIZE,(state.page+1)*PAGE_SIZE);list.textContent="";
 let bar=$("catalogSlotFilterBar");if(bar)bar.hidden=true;
 let catBar=$("catalogWzFilterBar");
 if(!catBar){
  catBar=document.createElement("div");catBar.id="catalogWzFilterBar";catBar.className="toolbar";
  const label=document.createElement("label");label.textContent="道具分類：";
  const select=document.createElement("select");select.id="catalogWzCategory";select.style.cssText="min-width:145px;background:#102019;color:white;border:1px solid #6b8067;border-radius:8px;padding:9px";
  const all=document.createElement("option");all.value="all";all.textContent="全部道具";select.appendChild(all);
  for(const c of ["Consume","Etc","Install","Cash","Pet","Special"]){const op=document.createElement("option");op.value=c;op.textContent=({Consume:"消耗品",Etc:"其他道具",Install:"設置道具",Cash:"點數道具",Pet:"寵物道具",Special:"特殊道具"})[c];select.appendChild(op);}
  select.addEventListener("change",()=>{state.page=0;renderWzItems();});catBar.append(label,select);
  list.parentNode.insertBefore(catBar,list);
 }else catBar.hidden=false;
 if(counts){counts.textContent="";for(const [label,value] of [["EMS 113 道具圖鑑",rows.length],["符合條件",filtered.length],["已析出圖示",Object.keys(index).length]]){const c=document.createElement("div");c.className="stat";c.textContent=label+"："+Number(value).toLocaleString();counts.append(c);}}
 if(!visible.length){list.textContent="沒有符合條件的道具。";if(status)status.textContent="請調整搜尋條件。";return;}
 for(const src of visible){
  const id=String(src.id||src.sourceId||""),cat=String(src.category||""),iconId=id.replace(/\D/g,"").padStart(8,"0"),entry=index[cat+"/"+iconId],card=document.createElement("div");card.className="item";card.style.cssText="display:flex;align-items:center;gap:10px";
  const icon=document.createElement("div");icon.className="catalog-wz-item-icon";icon.style.cssText="width:38px;height:38px;flex:0 0 38px;border:1px solid #536b5c;border-radius:7px;background:#101b17 center center/contain no-repeat;display:flex;align-items:center;justify-content:center;color:#9ca99f;font-size:9px";
  if(entry){icon.style.backgroundImage='url("'+entry.file+'")';icon.style.backgroundSize="contain";icon.style.backgroundPosition="center";icon.style.backgroundRepeat="no-repeat";icon.style.imageRendering="pixelated";}else{icon.textContent="缺圖";icon.title="此筆原始 WZ ID 沒有對應的 EMS 113 Item.wz icon";}
  const content=document.createElement("div");content.style.cssText="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px";
  const title=document.createElement("b");title.textContent=String(src.name||("WZ "+id));
  const meta=document.createElement("small");meta.textContent=({Consume:"消耗品",Etc:"其他道具",Install:"設置道具",Cash:"點數道具",Pet:"寵物道具",Special:"特殊道具"})[cat]||cat+"｜道具";
  const detail=document.createElement("small");detail.textContent="Item.wz EMS 113｜原始 WZ ID："+id+"｜"+(entry?"有離線小圖":"尚無圖示");
  content.append(title,meta,detail);
  const button=document.createElement("button");button.type="button";button.textContent="放入背包";button.disabled=!window.MapleForestInventory?.addItem;
  button.addEventListener("click",()=>{const result=window.MapleForestInventory?.addItem?.(id,1,"資料圖鑑取得");if(status)status.textContent=result?.ok?"已放入背包："+(src.name||id):result?.message||"背包尚未就緒";window.MapleForestUnifiedBag?.refresh?.();});
  content.append(button);card.append(icon,content);list.append(card);
 }
 if(filtered.length>PAGE_SIZE){const nav=document.createElement("div");nav.className="toolbar";const prev=document.createElement("button"),label=document.createElement("span"),next=document.createElement("button");prev.type=next.type="button";prev.textContent="上一頁";next.textContent="下一頁";prev.disabled=state.page===0;next.disabled=state.page>=pages-1;label.textContent=(state.page+1)+" / "+pages+" 頁";prev.addEventListener("click",()=>{state.page--;renderWzItems();});next.addEventListener("click",()=>{state.page++;renderWzItems();});nav.append(prev,label,next);list.append(nav);}
 if(status)status.textContent="EMS 113 Item.wz 道具圖鑑："+rows.length.toLocaleString()+" 件；點選「放入背包」可取得單件道具。";
}

function render(){
 const list=$("catalogList"),status=$("catalogStatus"),counts=$("catalogCounts");
 if(!list)return;
 if(($("catalogType")?.value||"equipment")==="items"){renderWzItems();return;}
 const wzBar=$("catalogWzFilterBar");if(wzBar)wzBar.hidden=true;
 const slotBar=$("catalogSlotFilterBar");if(slotBar)slotBar.hidden=false;
 ensureSlotFilter(list);
 const catalog=window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG;
 if(!Array.isArray(catalog)){list.textContent="裝備圖鑑載入中…";return;}
 const query=state.query.trim().toLowerCase();
 const groupOrder=Object.keys(slotLabels);
 const filtered=catalog.filter(src=>{
  if(state.slot!=="all"&&String(src.slot_group||"")!==state.slot)return false;
  const item=resolveItem(src),name=String(src.name||item?.name||"").toLowerCase();
  return !query||name.includes(query)||String(src.wz_id||"").includes(query)||String(src.category||"").toLowerCase().includes(query)||String(src.slot_group||"").toLowerCase().includes(query);
 }).sort((a,b)=>groupOrder.indexOf(String(a.slot_group||""))-groupOrder.indexOf(String(b.slot_group||"")));
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
 state.page=Math.max(0,Math.min(state.page,pages-1));
 const visible=filtered.slice(state.page*PAGE_SIZE,(state.page+1)*PAGE_SIZE);
 list.textContent="";
 if(counts){counts.textContent="";const card=document.createElement("div");card.className="stat";card.textContent="普通裝備圖鑑："+catalog.length.toLocaleString()+" 件";counts.append(card);const current=document.createElement("div");current.className="stat";current.textContent="符合條件："+filtered.length.toLocaleString()+" 件"+(state.slot==="all"?"":"｜"+slotLabels[state.slot]);counts.append(current);}
 if(!visible.length){list.textContent="沒有符合條件的圖鑑裝備。";if(status)status.textContent="請調整搜尋關鍵字。";return;}
 for(const src of visible){
  const item=resolveItem(src),card=document.createElement("div");card.className="item";card.style.cssText="display:flex;align-items:center;gap:10px";
  const icon=document.createElement("div");icon.className="catalog-equipment-icon";icon.style.cssText="width:44px;height:38px;flex:0 0 44px;border:1px solid #536b5c;border-radius:7px;background:#101b17 center center/contain no-repeat;display:flex;align-items:center;justify-content:center;color:#9ca99f;font-size:10px";icon.textContent="讀取";
  const content=document.createElement("div");content.style.cssText="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px";
  const title=document.createElement("b");title.textContent=String(src.name||item?.name||("WZ "+src.wz_id));
  const meta=document.createElement("small");meta.textContent=(slotLabels[String(src.slot_group||"")]||String(src.slot_group||"未分類"))+"｜Lv."+String(src.reqLevel??item?.reqLevel??0)+"｜WZ "+String(src.wz_id);
  const detail=document.createElement("small");detail.textContent="來源：Character.wz v113｜"+String(src.category||"普通裝備");
  content.append(title,meta,detail);card.append(icon,content);
  const button=document.createElement("button");button.type="button";button.textContent="穿戴此裝備";button.disabled=!item||item.type!=="equipment"||!slotLabels[String(item.slotGroup||"")];button.addEventListener("click",()=>equipFromCatalog(src));content.append(button);
  if(button.disabled){const unavailable=document.createElement("small");unavailable.textContent="尚未對應到可穿戴裝備資料";content.append(unavailable);}
  list.append(card);loadCatalogIcon(src,icon);
 }
 if(filtered.length>PAGE_SIZE){
  const bar=document.createElement("div");bar.className="toolbar";
  const prev=document.createElement("button"),label=document.createElement("span"),next=document.createElement("button");
  prev.type="button";next.type="button";prev.textContent="上一頁";next.textContent="下一頁";prev.disabled=state.page===0;next.disabled=state.page>=pages-1;
  label.textContent=(state.page+1)+" / "+pages+" 頁";
  prev.addEventListener("click",()=>{state.page--;render();});next.addEventListener("click",()=>{state.page++;render();});
  bar.append(prev,label,next);list.append(bar);
 }
 if(status)status.textContent="圖鑑裝備依 WZ 編號及 11 格部位顯示；點選單件即可直接穿戴，不經商店或批次匯入。";
}
function init(){
 $("catalogSearch")?.addEventListener("input",event=>{state.query=event.target.value;state.page=0;render();});
 $("catalogType")?.addEventListener("change",event=>{
  if(event.target.value==="equipment")render();
  else if(event.target.value==="items")renderWzItems();
  else {const list=$("catalogList"),status=$("catalogStatus");if(list)list.textContent="此分類目前使用原始資料索引顯示。";if(status)status.textContent="怪物、技能、任務與職業資料不受道具圖鑑整合影響。";}
 });
 if(window.MAPLE_V113_CATALOG_READY&&typeof window.MAPLE_V113_CATALOG_READY.then==="function"){
  window.MAPLE_V113_CATALOG_READY.then(render).catch(error=>{console.error("裝備圖鑑載入失敗",error);const status=$("catalogStatus");if(status)status.textContent="裝備圖鑑載入失敗，請重新整理頁面。";});
 }else render();
 window.addEventListener("mapleforest:catalog-ready",render);
}
window.MapleForestCatalogBridge={refresh:render};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
