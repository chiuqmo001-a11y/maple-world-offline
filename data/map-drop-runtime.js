/* MapleForest map-ground loot sprites: WZ-backed icons only; automatic proximity pickup. */
(()=>{'use strict';
const R=window.MAPLE_REBUILD_DATA?.resources||{},mobs=Array.isArray(R.monsters)?R.monsters:[],wzMobs=Array.isArray(window.MAPLE_WZ_GAMEPLAY_DATA?.monsters)?window.MAPLE_WZ_GAMEPLAY_DATA.monsters:[],items=Array.isArray(R.items)?R.items:[],KEY='mf_map_ground_drops_v1',OLD='mf_hunt_ground_drops_v1',$=id=>document.getElementById(id);
let ground=[];try{const v=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLD)||'[]');if(Array.isArray(v))ground=v;}catch(e){}
const images=new Map(),iconMeta=new Map(),crosswalk=()=>window.MAPLE_EMS113_ITEM_CROSSWALK?.items||{},save=()=>localStorage.setItem(KEY,JSON.stringify(ground)),itemById=id=>(Array.isArray(window.MAPLE_V113_WZ_ITEM_CATALOG)?window.MAPLE_V113_WZ_ITEM_CATALOG.find(x=>String(x.id)===String(id)||String(x.sourceId)===String(id)):null)||(Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT.find(x=>String(x.id)===String(id)||String(x.sourceId)===String(id)||String(x.wzId)===String(id)):null)||items.find(x=>String(x.id)===String(id))||items.find(x=>String(x.sourceId)===String(id))||(Array.isArray(window.MAPLE_V113_MOUNT_ITEMS)?window.MAPLE_V113_MOUNT_ITEMS.find(x=>String(x.id)===String(id)||String(x.sourceId)===String(id)):null),mobById=(id,name)=>mobs.find(m=>String(m.id)===String(id)||String(m.sourceId)===String(id))||mobs.find(m=>m.name===name)||wzMobs.find(m=>String(m.id)===String(id)||m.name===name)||null;
function iconInfo(itemId,item){
 const key=String(itemId),meta=crosswalk()[key]||{};
 const raw=String(meta.rawWzId||item?.wzId||item?.sourceId||"");
 const category=String(meta.category||item?.wzCategory||"");
 const source=meta.source||(item?.type==="equipment"?"Character.wz":item?.source==="Item.wz + String.wz"||["Consume","Etc","Install","Cash"].includes(category)?"Item.wz":category?"Character.wz":null);
 const group=source==="Item.wz"?"item":source==="Character.wz"?"character":"",gearIconPath=meta.iconJsonPath||item?.spriteJsonPath||item?.iconJsonPath,expectedRaw=meta.rawWzId||item?.wzId||item?.sourceId;
 const staleGearCache=iconMeta.get(key);if(staleGearCache?.failed&&source==="Character.wz"&&gearIconPath&&meta.assetIndexPresent!==false)iconMeta.delete(key);
 if(source==="Item.wz"&&raw&&category){
  let cached=iconMeta.get(key);
  if(!cached){
   cached={loading:true,info:null};iconMeta.set(key,cached);
   if(!window.MapleForestWZIconIndexPromise)window.MapleForestWZIconIndexPromise=fetch("data/ems113-wz-icon-index.json",{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("WZ icon index unavailable");return r.json();}).then(index=>{window.MAPLE_EMS113_WZ_ICON_INDEX=index;return index;});
   window.MapleForestWZIconIndexPromise.then(index=>{
    const entry=index?.item?.[category+"/"+String(raw).padStart(8,"0")];
    if(entry){cached.info={url:entry.file,rect:{x:entry.x,y:entry.y,w:entry.w||32,h:entry.h||32},atlasWidth:256,atlasHeight:256};}
    else if(String(raw)==="04032181"){cached.info={url:"assets/wz-icons/item/ems113-meso-coin.png"};}
    else cached.failed=true;
    cached.loading=false;
   }).catch(()=>{cached.loading=false;cached.failed=true;});
  }
  return cached.info;
 }
 if(group&&raw&&category){
  let cached=iconMeta.get(key);
  if(!cached){
   cached={loading:true,info:null};iconMeta.set(key,cached);
   if(!window.MapleForestWZIconIndexPromise)window.MapleForestWZIconIndexPromise=fetch("data/ems113-wz-icon-index.json",{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("WZ icon index unavailable");return r.json();}).then(index=>{window.MAPLE_EMS113_WZ_ICON_INDEX=index;return index;});
   const loadCharacterGearIcon=()=>{
    if(source!=="Character.wz"||!gearIconPath||meta.assetIndexPresent===false){cached.loading=false;cached.failed=true;return;}
    fetch(gearIconPath,{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("gear icon JSON unavailable");return r.json();}).then(data=>{
     const actual=String(data.itemId||"").replace(/^0+/,""),expected=String(expectedRaw||"").replace(/^0+/,""),atlas=data.atlas||{};
     const icon=[data.icons?.icon,data.icons?.iconRaw].find(value=>value?.url&&value?.srcRect);
     if(actual!==expected||!icon||!atlas.url)throw new Error("WZ icon ID mismatch");
     cached.info={url:icon.url||atlas.url,rect:icon.srcRect,atlasWidth:Number(atlas.width)||0,atlasHeight:Number(atlas.height)||0};cached.loading=false;
    }).catch(()=>{cached.loading=false;cached.failed=true;});
   };
   window.MapleForestWZIconIndexPromise.then(index=>{
    const entry=index?.[group]?.[category+"/"+raw];
    if(entry){cached.info={url:entry.file,rect:{x:entry.x,y:entry.y,w:32,h:32},atlasWidth:256,atlasHeight:256};cached.loading=false;}
    else if(source==="Character.wz"&&gearIconPath&&meta.assetIndexPresent!==false)loadCharacterGearIcon();
    else{cached.loading=false;cached.failed=true;}
   }).catch(()=>loadCharacterGearIcon());
  }
  return cached.info;
 }
 if(source!=="Character.wz"||!gearIconPath||meta.assetIndexPresent===false)return null;
 let cached=iconMeta.get(key);
 if(!cached){
  cached={loading:true,info:null};iconMeta.set(key,cached);
  fetch(gearIconPath,{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("gear icon JSON unavailable");return r.json();}).then(data=>{
   const actual=String(data.itemId||"").replace(/^0+/,""),expected=String(expectedRaw||"").replace(/^0+/,""),icon=data.icons?.icon,atlas=data.atlas||{};
   if(actual!==expected||!icon?.url||!icon?.srcRect||!atlas.url)throw new Error("WZ icon ID mismatch");
   cached.info={url:atlas.url,rect:icon.srcRect,atlasWidth:Number(atlas.width)||0,atlasHeight:Number(atlas.height)||0};cached.loading=false;
  }).catch(()=>{cached.loading=false;cached.failed=true;});
 }
 return cached.info;
}
function canonicalDropItem(value){const rows=Array.isArray(window.MAPLE_V113_WZ_ITEM_CATALOG)?window.MAPLE_V113_WZ_ITEM_CATALOG:[],key=String(value??""),meta=crosswalk()[key]||{};if(["Pet","PetEquip"].includes(String(meta.category||"")))return null;const raw=String(meta.rawWzId||"").replace(/^0+/,"");if(meta.source==="Character.wz"){if(!raw)return null;const gear=Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:[];return gear.find(x=>x?.type==="equipment"&&String(x.wzId||x.sourceId||x.id).replace(/^0+/,"")===raw&&String(x.wzCategory||"")===String(meta.category||""))||null;}if(meta.matchStatus==="ambiguous"||meta.matchStatus==="unmatched")return null;if(meta.source==="Item.wz"){if(!raw)return null;return rows.find(x=>String(x.id||x.sourceId||x.wzId||"").replace(/^0+/,"")===raw&&String(x.category||"")===String(meta.category||""))||null;}const direct=rows.find(x=>String(x.id)===key||String(x.sourceId)===key||String(x.wzId)===key);if(direct)return direct;const item=itemById(value);if(!item)return null;const name=String(item.name||"").trim();if(!name)return null;const matches=rows.filter(x=>String(x.name||"").trim()===name&& !["Pet","PetEquip"].includes(String(x.category||"")));return matches.length===1?matches[0]:null;}
function auditDropTables(){const result={monsterCount:mobs.filter(m=>Array.isArray(m.dropTable)&&m.dropTable.length>0).length,totalEntries:0,uniqueIds:0,resolvedItemWz:0,resolvedEquipment:0,excludedAmbiguous:0,excludedUnmatched:0,otherUnresolved:0,byCategory:{},byStatus:{},uniqueByStatus:{}};const ids=new Map();for(const mob of mobs){for(const entry of (Array.isArray(mob.dropTable)?mob.dropTable:[])){const key=String(entry.itemId||entry.item||"");const meta=crosswalk()[key]||{};const item=canonicalDropItem(key);let status="otherUnresolved";if(item){if(meta.source==="Character.wz"){status="resolvedEquipment";result.resolvedEquipment++;}else{status="resolvedItemWz";result.resolvedItemWz++;}const category=String(meta.category||item.wzCategory||item.category||"unknown");result.byCategory[category]=(result.byCategory[category]||0)+1;}else if(meta.matchStatus==="ambiguous"){status="excludedAmbiguous";result.excludedAmbiguous++;}else if(meta.matchStatus==="unmatched"){status="excludedUnmatched";result.excludedUnmatched++;}else result.otherUnresolved++;result.totalEntries++;result.byStatus[status]=(result.byStatus[status]||0)+1;if(!ids.has(key))ids.set(key,status);}}result.uniqueIds=ids.size;for(const status of ids.values())result.uniqueByStatus[status]=(result.uniqueByStatus[status]||0)+1;return result;}
function getImage(url){if(!url)return null;let im=images.get(url);if(!im){im=new Image();im.src=url;images.set(url,im);}return im.complete&&im.naturalWidth?im:null;}
function render(){const oldPanel=$('mapGroundDrops');if(oldPanel)oldPanel.remove();}
function draw(ctx){
 if(!ctx||!ground.length)return;
 for(let i=0;i<ground.length;i++){
  const d=ground[i],gearRows=Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:[],gearItem=d.wzSource==="Character.wz"?gearRows.find(x=>String(x.wzId||x.sourceId||"").replace(/^0+/,"")===String(d.rawWzId||"").replace(/^0+/,"")&&String(x.wzCategory||"")===String(d.wzCategory||"")):null,item=d.kind==="meso"?{wzId:"04032181",sourceId:"04032181",wzCategory:"Etc",source:"Item.wz + String.wz"}:(gearItem||itemById(d.itemId));
  const info=iconInfo(d.itemId,item),im=getImage(info?.url),x=Number(d.x)||0,y=Number(d.y)||0;
  ctx.save();ctx.globalAlpha=1;
  if(im){if(info?.rect){const r=info.rect;ctx.drawImage(im,Number(r.x)||0,Number(r.y)||0,Number(r.w)||im.width,Number(r.h)||im.height,x-13,y-34,26,26);}else{ctx.drawImage(im,x-13,y-34,26,26);}}
  else if(d.kind==="meso"){ctx.fillStyle="#e7b83f";ctx.strokeStyle="#fff0a8";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-21,10,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#805516";ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillText("楓",x,y-17);}
  ctx.shadowBlur=0;ctx.fillStyle="rgba(18,25,20,.9)";ctx.strokeStyle="rgba(242,211,137,.9)";ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-23,y-8,46,14,4);ctx.fill();ctx.stroke();ctx.fillStyle="#fff4d0";ctx.font="bold 10px sans-serif";ctx.textAlign="center";
  ctx.fillText(d.kind==="meso"?"楓幣 "+Math.max(1,Number(d.amount)||1):String(Math.max(1,Number(d.amount)||1)),x,y+2);ctx.restore();
 }
}
function updatePlayerPosition(px,py){
 if(!Number.isFinite(Number(px))||!Number.isFinite(Number(py)))return 0;
 const api=window.MapleForestInventory,rewards=window.MapleForestRewards;
 let picked=0;
 for(let i=ground.length-1;i>=0;i--){
  const d=ground[i],dx=Math.abs(Number(px)-(Number(d.x)||0)),dy=Math.abs(Number(py)-(Number(d.y)||0));
  if(dx>34||dy>48)continue;
  let result=null;
  if(d.kind==="meso")result=rewards?.addGold?.(Math.max(1,Number(d.amount)||1),"地圖楓幣掉落："+(d.mobName||"怪物"));
  else if(typeof api?.addItem==="function")result=api.addItem(d.itemId,Math.max(1,Number(d.amount)||1),"地圖掉落："+(d.mobName||"怪物"));
  if(result?.ok){ground.splice(i,1);picked++;}
 }
 if(picked){save();render();window.MapleForestUnifiedBag?.refresh?.();}
 return picked;
}
function onDefeat(ev){
 const d=ev.detail||{},mob=mobById(d.mobId,d.name);if(!mob)return;
 const exp=Math.max(0,Number(d.exp)||0),gold=Math.max(0,Number(d.gold)||0);
 if(exp)window.MapleForestRewards?.addExp?.(exp,'地圖戰鬥：'+(mob.name||d.name));
 if(gold)ground.push({kind:'meso',itemId:'04032181',name:'楓幣',amount:gold,mobName:mob.name||d.name||'怪物',x:(Number(d.x)||0)+Math.round((Math.random()-.5)*28),y:(Number(d.y)||0)});
 for(const e of (Array.isArray(mob.dropTable)?mob.dropTable:[])){
  const chance=Math.max(0,Math.min(1,Number(e.chance)||0));if(Math.random()>chance)continue;
  const it=canonicalDropItem(e.itemId||e.item);if(!it)continue;if(["Pet","PetEquip"].includes(String(it.wzCategory||it.category||"")))continue;
  const min=Math.max(1,Math.floor(Number(e.min)||1)),max=Math.max(min,Math.floor(Number(e.max)||min)),amount=min+Math.floor(Math.random()*(max-min+1));
  const meta=crosswalk()[String(it.id)]||{};
  ground.push({kind:'item',itemId:it.id,name:it.name||String(it.id),amount,mobName:mob.name||d.name||'怪物',x:(Number(d.x)||0)+Math.round((Math.random()-.5)*44),y:(Number(d.y)||0),rawWzId:meta.rawWzId||it.wzId||it.sourceId||null,wzSource:meta.source||it.source||null,wzCategory:meta.category||it.wzCategory||null,wzRegion:meta.sourceRegion||it.sourceRegion||null,wzVersion:meta.sourceVersion||it.sourceVersion||null});
 }
 save();render();
}
function auditDropTablesV2(){const catalog=Array.isArray(window.MAPLE_V113_WZ_ITEM_CATALOG)?window.MAPLE_V113_WZ_ITEM_CATALOG:[],gear=Array.isArray(window.MAPLE_V113_CANONICAL_EQUIPMENT)?window.MAPLE_V113_CANONICAL_EQUIPMENT:[];const result={monsterCount:mobs.filter(m=>Array.isArray(m.dropTable)&&m.dropTable.length>0).length,totalEntries:0,uniqueIds:0,resolvedItemWz:0,resolvedEquipment:0,excludedAmbiguous:0,excludedUnmatched:0,otherUnresolved:0,byCategory:{},byStatus:{},uniqueByStatus:{},catalogCounts:{item:catalog.length,equipment:gear.length},examples:{}};const ids=new Map();for(const mob of mobs)for(const entry of(Array.isArray(mob.dropTable)?mob.dropTable:[])){const key=String(entry.itemId||entry.item||""),meta=crosswalk()[key]||{};let status="otherUnresolved",category="";const raw=String(meta.rawWzId||"").replace(/^0+/,"");if(meta.source==="Item.wz"&&raw){const row=catalog.find(x=>String(x.id||x.sourceId||x.wzId||"").replace(/^0+/,"")===raw&&String(x.category||"")===String(meta.category||""));if(row){status="resolvedItemWz";category=String(row.category||meta.category);result.resolvedItemWz++;}}else if(meta.source==="Character.wz"&&raw){const row=gear.find(x=>x?.type==="equipment"&&String(x.wzId||x.sourceId||x.id||"").replace(/^0+/,"")===raw&&String(x.wzCategory||"")===String(meta.category||""));if(row){status="resolvedEquipment";category=String(row.wzCategory||meta.category);result.resolvedEquipment++;}}if(status==="otherUnresolved"){if(meta.matchStatus==="ambiguous"){status="excludedAmbiguous";result.excludedAmbiguous++;}else if(meta.matchStatus==="unmatched"){status="excludedUnmatched";result.excludedUnmatched++;}else result.otherUnresolved++;}else result.byCategory[category]=(result.byCategory[category]||0)+1;result.totalEntries++;result.byStatus[status]=(result.byStatus[status]||0)+1;if(!ids.has(key))ids.set(key,status);if(result.examples[status]===undefined)result.examples[status]=[];if(result.examples[status].length<4)result.examples[status].push({mob:mob.id,legacyId:key,rawWzId:meta.rawWzId||null,category:meta.category||null});}result.uniqueIds=ids.size;for(const status of ids.values())result.uniqueByStatus[status]=(result.uniqueByStatus[status]||0)+1;return result;}
window.MapleForestMapDrops={getGround:()=>JSON.parse(JSON.stringify(ground)),refresh:render,draw,updatePlayerPosition,auditDropTables,auditDropTablesV2};
window.addEventListener('mapleforest:monster-defeated',onDefeat);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();