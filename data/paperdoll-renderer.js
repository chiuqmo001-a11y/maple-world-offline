/* MapleForest paper-doll renderer v1
 * Composes the existing V113 WZ base pose with formal equipment and cash-fashion layers.
 * Cash-fashion layers remain visual-only; stats continue to come from formal equipment.
 */
(function(){
"use strict";
const DATA=window.MAPLE_REBUILD_DATA||{};
const BASE=DATA.wzBasePose||{};
const cache=new Map(),failed=new Set();
const canvases=["avatar","creatorAvatar"];
let started=false,rendering=false,queued=false,lastRender={state:"not-rendered"};
const defaultHair="30310",defaultFace="20005";
function image(url){
 if(!url)return Promise.reject(new Error("empty sprite URL"));
 if(cache.has(url))return cache.get(url);
 const resolved=DATA.wzAssets?.[url]||(window.MAPWZ_INLINE_ASSETS||{})[url]||url;
 const p=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{failed.add(url);cache.delete(url);reject(new Error("sprite image failed: "+resolved));};im.src=resolved;});
 cache.set(url,p);return p;
}
function point(x,y){return {x:Number(x)||0,y:Number(y)||0};}
let actionDataPromise=null;
function loadActionData(){
 if(!actionDataPromise)actionDataPromise=fetch("assets/character-actions/character-actions.json",{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("Character action JSON HTTP "+r.status);return r.json();}).catch(e=>{actionDataPromise=null;throw e;});
 return actionDataPromise;
}
function pickBaseFrame(data,action,frameIndex){
 const actions=data?.actions||{},name=actions[action]?action:actions.stand1?"stand1":Object.keys(actions)[0]||"";
 const frames=actions[name]?.frames||{},keys=Object.keys(frames).sort((a,b)=>Number(a)-Number(b));
 if(!keys.length)return {layers:[]};
 const key=keys[Math.max(0,Number(frameIndex)||0)%keys.length];
 return {layers:frames[key]?.layers||[]};
}
function makeBase(action="stand1",frameIndex=0,actionData=null){
 const frame=pickBaseFrame(actionData,action,frameIndex);
 const body=frame.layers.find(x=>x.name==="body")||(BASE.body||[]).find(x=>x.name==="body")||(BASE.body||[])[0];
 const arms=frame.layers.filter(x=>x.name==="arm"||x.name==="armOverHair"||x.name==="armOverHairBelowWeapon"||String(x.name||"").startsWith("armOverHair"));
 const head=(BASE.head||[]).find(x=>x.name==="head");
 if(!body||!head)return [];
 const bodyTL={x:-Number(body.origin?.x||0),y:-Number(body.origin?.y||0)},maps={};
 function register(layer,tl){const ox=Number(layer.origin?.x)||0,oy=Number(layer.origin?.y)||0;for(const [k,v] of Object.entries(layer.maps||{}))maps[k]={x:tl.x+ox+(Number(v.x)||0),y:tl.y+oy+(Number(v.y)||0)};}
 register(body,bodyTL);
 const headNeck=point(head.maps?.neck?.x,head.maps?.neck?.y),bodyNeck=maps.neck||{x:0,y:-32};
 const headTL={x:bodyNeck.x-(Number(head.origin?.x)||0)-headNeck.x,y:bodyNeck.y-(Number(head.origin?.y)||0)-headNeck.y};
 register(head,headTL);
 const layers=[];
 for(const x of (BASE.head||[])){
  let tl=headTL;const match=Object.keys(x.maps||{}).find(k=>maps[k]);
  if(match)tl={x:maps[match].x-(Number(x.origin?.x)||0)-(Number(x.maps[match].x)||0),y:maps[match].y-(Number(x.origin?.y)||0)-(Number(x.maps[match].y)||0)};
  layers.push({...x,_x:tl.x,_y:tl.y});
 }
 layers.push({...body,_x:bodyTL.x,_y:bodyTL.y,_url:body.url});
 for(const arm of arms){
  const n=maps.navel||{x:0,y:0},a=point((Number(arm.origin?.x)||0)+(Number(arm.maps?.navel?.x)||0),(Number(arm.origin?.y)||0)+(Number(arm.maps?.navel?.y)||0)),tl={x:n.x-a.x,y:n.y-a.y};
  register(arm,tl);layers.push({...arm,_x:tl.x,_y:tl.y,_url:arm.url});
 }
 const face=(DATA.wzFace||{})[defaultFace]||[],hair=(DATA.wzHair||{})[defaultHair]||[];
 for(const x of face.concat(hair)){
  const anchor=Object.keys(x.maps||{}).find(k=>maps[k]);if(!anchor)continue;
  const tl={x:maps[anchor].x-(Number(x.origin?.x)||0)-(Number(x.maps[anchor].x)||0),y:maps[anchor].y-(Number(x.origin?.y)||0)-(Number(x.maps[anchor].y)||0)};
  layers.push({...x,_x:tl.x,_y:tl.y});
 }
 return layers;
}
function currentItems(){
 const result=[];
 const formal=window.MapleForestEquipment?.getState?.()?.equipped||{};
 const fashion=window.MapleForestFashion?.getState?.()?.equipped||{};
 const items=DATA.resources?.items||[];
 for(const id of Object.values(formal)){if(!id)continue;const item=items.find(x=>String(x.id)===String(id));if(item)result.push({item,kind:"formal"});}
 for(const id of Object.values(fashion)){if(!id)continue;const item=items.find(x=>String(x.id)===String(id));if(item)result.push({item,kind:"fashion"});}
 return result;
}
const itemDataCache=new Map();
async function loadItemData(item){
 const category=String(item.wzCategory||"");
 const file=String(item.sourceId||item.wzId||"").padStart(8,"0");
 const path=item.spriteJsonPath||((category&&/^\d{8}$/.test(file))?"gear/"+category+"/items/"+file+".json":"");
 if(!path)return null;
 if(!itemDataCache.has(path))itemDataCache.set(path,fetch(path,{cache:"force-cache"}).then(r=>{if(!r.ok)throw new Error("WZ item JSON HTTP "+r.status);return r.json();}).catch(e=>{itemDataCache.delete(path);throw e;}));
 try{return await itemDataCache.get(path);}catch(e){return null;}
}
function pickActionFrame(data,action,frameIndex){
 const actions=data?.actions||{};
 const name=actions[action]?action:(actions.stand1?"stand1":actions.stand2?"stand2":Object.keys(actions)[0]||"");
 const frames=actions[name]?.frames||{};
 const keys=Object.keys(frames).sort((a,b)=>Number(a)-Number(b));
 if(!keys.length)return {action:name,frame:"",layers:[]};
 const index=Math.max(0,Number(frameIndex)||0)%keys.length;
 const key=keys[index];
 return {action:name,frame:key,layers:frames[key]?.layers||[]};
}
function resolveEquipmentAction(item,action){
 const category=String(item?.wzCategory||item?.category||"").toLowerCase();
 if(category!=="weapon")return action;
 const aliases={
  stand1:"stand2",stand2:"stand2",walk1:"walk2",walk2:"walk2",
  swingO1:"swingT2",swingO2:"swingT2",swingO3:"swingT2",
  swingT1:"swingT2",swingT2:"swingT2",swingT3:"swingT2",
  stabO1:"stabT1",stabO2:"stabT2",stabT1:"stabT1",stabT2:"stabT2",
  jump:"jump",prone:"prone",ladder:"fly",rope:"fly",dead:"prone"
 };
 return aliases[action]||"stand2";
}
async function itemLayers(entry,action,frameIndex){
 const item=entry.item;
 if(entry.kind==="formal"){
  const data=await loadItemData(item);
  if(data){const itemAction=resolveEquipmentAction(item,action);const selected=pickActionFrame(data,itemAction,frameIndex);return selected.layers.map(l=>({...l,_item:item,_atlas:data.atlas?.url||l.url}));}
  return (item.spriteLayers||[]).map(l=>({...l,_item:item}));
 }
 if(entry.kind==="fashion"){
  const loaded=await window.MAPLE_V113_FASHION_SPRITES?.load?.(item.id);
  if(!loaded?.ok)return [];
  const selected=pickActionFrame(loaded.data,action,frameIndex);
  return selected.layers.map(l=>({...l,_item:item,_atlas:loaded.data.atlas?.url||l.url}));
 }
 return [];
}
function readActionState(){
 const preview=window.MAPLE_PAPERDOLL_PREVIEW_ACTION;
 const state=window.MAPLE_MAP_ACTION_STATE||{};
 const source=preview||state;
 return {action:String(source.action||"stand1"),frame:Math.max(0,Number(source.frame)||0),active:!!(state.active||state.attackActive)};
}
function resolveAnchor(layer,anchors,category=""){
 const maps=layer.maps||{};
 const keys=Object.keys(maps);
 const cat=String(category||"").toLowerCase();
 // Choose the anatomical pivot by equipment slot. Do not let an incidental
 // map key (for example brow on a coat layer) pull the whole item away.
 const preferred=cat==="cap"?["brow","ear","neck"]:
  ["coat","longcoat","pants","cape"].includes(cat)?["navel","neck"]:
  cat==="shoes"?["ankle","foot","navel"]:
  ["glove","weapon","shield"].includes(cat)?["hand","navel"]:
  ["earring","face","eye","ring"].includes(cat)?["ear","brow","neck"]:
  ["navel","brow","neck","hand","ankle","foot"];
 const key=[...preferred,...keys].find(k=>maps[k]&&anchors[k]);
 if(key)return {x:anchors[key].x-(Number(layer.origin?.x)||0)-(Number(maps[key].x)||0),y:anchors[key].y-(Number(layer.origin?.y)||0)-(Number(maps[key].y)||0)};
 return {x:-Number(layer.origin?.x||0),y:-Number(layer.origin?.y||0)};
}
async function renderOne(canvas,base,entries,action,frameIndex){
 if(!canvas?.getContext)return {canvasId:canvas?.id||"missing",state:"canvas-missing"};
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const anchors={};
 const baseLayers=base.slice();
 // Build a complete anchor table: torso anchors first, then head/face/hair
 // anchors (brow, eye, ear, etc.). Never let arm pivots overwrite the torso.
 const orderedAnchors=[
  ...baseLayers.filter(layer=>layer.name==="body"),
  ...baseLayers.filter(layer=>layer.name!=="body"&&!String(layer.name||"").toLowerCase().includes("arm")),
  ...baseLayers.filter(layer=>String(layer.name||"").toLowerCase().includes("arm"))
 ];
 for(const layer of orderedAnchors){
  const x=Number(layer._x)||0,y=Number(layer._y)||0;
  const ox=Number(layer.origin?.x)||0,oy=Number(layer.origin?.y)||0;
  for(const [k,v] of Object.entries(layer.maps||{})){
   if(anchors[k])continue;
   anchors[k]={x:x+ox+(Number(v.x)||0),y:y+oy+(Number(v.y)||0)};
  }
 }
 const all=baseLayers.map(l=>({...l,_url:l.url,_order:Number(l.order)||0,_base:true}));
 const pending=[];
 for(const entry of entries){
  const layers=await itemLayers(entry,action,frameIndex);
  for(const l of layers){
   const pos=resolveAnchor(l,anchors,entry.item.wzCategory||entry.item.slot||entry.item.category||"");
   all.push({...l,_url:l._atlas||l.url,_x:pos.x,_y:pos.y,_order:Number(l.order)||0,_base:false});
  }
 }
 const loaded=await Promise.all(all.map(async l=>{try{return {l,im:await image(l._url)};}catch(e){return {l,error:String(e)};}}));
 const ready=loaded.filter(x=>x.im);
 const failedLayers=loaded.filter(x=>x.error).map(x=>({url:x.l._url,name:x.l.name||x.l.z,error:x.error}));
 if(!ready.some(x=>x.l._base&&x.l.name==="body"))return {canvasId:canvas.id,state:"base-body-missing",layerCount:all.length,loaded:ready.length,failed:failedLayers};
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.translate(canvas.width/2,174);ctx.scale(1.45,1.45);
 ready.sort((a,b)=>b.l._order-a.l._order);
 for(const {l,im} of ready){
  const x=Number(l._x)||0,y=Number(l._y)||0,r=l.srcRect||null;
  const w=Number(l.w)||Number(r?.w)||im.naturalWidth,h=Number(l.h)||Number(r?.h)||im.naturalHeight;
  if(r){ctx.drawImage(im,Number(r.x)||0,Number(r.y)||0,Number(r.w)||w,Number(r.h)||h,x,y,w,h);}
  else ctx.drawImage(im,x,y,w,h);
 }
 ctx.restore();
 return {canvasId:canvas.id,state:"rendered",layerCount:all.length,loaded:ready.length,failed:failedLayers};
}
async function render(){
 if(rendering){queued=true;return;}
 rendering=true;
 try{
  const motion=readActionState();
  let actionData=null;try{actionData=await loadActionData();}catch(e){console.warn("[PaperDoll] action data unavailable; static pose fallback",e);}
  const base=makeBase(motion.action,motion.frame,actionData),entries=currentItems();
  const results=await Promise.all(canvases.map(id=>renderOne(document.getElementById(id),base,entries,motion.action,motion.frame)));
  lastRender={state:"complete",at:Date.now(),action:motion.action,frame:motion.frame,baseLayers:base.length,equippedItems:entries.length,canvases:results};
 }catch(e){console.warn("[PaperDoll] render failed",e);}
 finally{rendering=false;if(queued){queued=false;requestAnimationFrame(render);}}
}
function schedule(){if(started)render();}
function start(){
 if(started)return;started=true;
 if(!BASE.body?.length||!BASE.head?.length){console.warn("[PaperDoll] WZ base pose unavailable");return;}
 function playMapAttack(){
  const state=window.MAPLE_MAP_ACTION_STATE||(window.MAPLE_MAP_ACTION_STATE={});
  const token=(Number(state.token)||0)+1;
  state.token=token;state.active=true;state.attackActive=true;state.action="swingO1";state.frame=0;
  let cancelled=false;
  const finish=()=>{if(cancelled||state.token!==token)return;state.active=false;state.attackActive=false;state.action="stand1";state.frame=0;schedule();};
  const advance=(index)=>{
   if(cancelled||state.token!==token)return;
   loadActionData().then(data=>{
    if(cancelled||state.token!==token)return;
    const list=Object.values(data.actions?.swingO1?.frames||{});
    if(index>=list.length){finish();return;}
    state.action="swingO1";state.frame=index;schedule();
    const delay=Math.max(70,Number(list[index]?.delay)||150);
    setTimeout(()=>advance(index+1),delay);
   }).catch(()=>{finish();});
  };
  advance(0);
  return 460;
 }
 window.MAPLE_PLAY_MAP_ATTACK=playMapAttack;
 render();
 window.addEventListener("mapleforest:fashion-changed",schedule);
 window.addEventListener("mapleforest:equipment-changed",schedule);
 window.addEventListener("storage",schedule);
 window.drawAvatar=function(id,force){if(force||id==="avatar"||id==="creatorAvatar")render();};
 let lastMotion="";
 setInterval(()=>{if(!started)return;const m=readActionState(),sig=m.action+":"+m.frame;if(sig!==lastMotion){lastMotion=sig;schedule();}},80);
 window.MapleForestPaperDoll={render,setAction:(action,frame=0)=>{window.MAPLE_PAPERDOLL_PREVIEW_ACTION={action:String(action||"stand1"),frame:Number(frame)||0};schedule();},getStatus:()=>({started,baseBody:!!BASE.body?.length,baseHead:!!BASE.head?.length,wzAssetMapCount:Object.keys(DATA.wzAssets||{}).length,cachedImages:cache.size,failedImages:failed.size,itemJsonCached:itemDataCache.size,defaultHair,defaultFace,lastRender}),clearCache:()=>{cache.clear();failed.clear();itemDataCache.clear();render();}};
}
function boot(){
 const ready=()=>setTimeout(start,0);
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ready,{once:true});else ready();
}
Promise.resolve(window.MAPLE_V113_CATALOG_READY).catch(()=>null).then(boot);
})();