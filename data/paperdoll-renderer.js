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
function makeBase(){
 const body=(BASE.body||[]).find(x=>x.name==="body")||(BASE.body||[])[0];
 const arm=(BASE.body||[]).find(x=>x.name==="arm");
 const head=(BASE.head||[]).find(x=>x.name==="head");
 if(!body||!head)return [];
 const bodyTL={x:-Number(body.origin?.x||0),y:-Number(body.origin?.y||0)};
 const maps={};
 function register(layer,tl){for(const [k,v] of Object.entries(layer.maps||{}))maps[k]={x:tl.x+(Number(v.x)||0),y:tl.y+(Number(v.y)||0)};}
 register(body,bodyTL);
 const headNeck=point(head.maps?.neck?.x,head.maps?.neck?.y);
 const bodyNeck=maps.neck||{x:0,y:-32};
 const headTL={x:bodyTL.x+bodyNeck.x-headNeck.x,y:bodyTL.y+bodyNeck.y-headNeck.y};
 register(head,headTL);
 const layers=[];
 for(const x of (BASE.head||[])){
  let tl=headTL;
  const anchorNames=Object.keys(x.maps||{});
  const match=anchorNames.find(k=>maps[k]);
  if(match)tl={x:maps[match].x-(Number(x.maps[match].x)||0),y:maps[match].y-(Number(x.maps[match].y)||0)};
  layers.push({...x,_x:tl.x,_y:tl.y});
 }
 layers.push({...body,_x:bodyTL.x,_y:bodyTL.y});
 if(arm){
  const n=maps.navel||{x:0,y:0},a=point(arm.maps?.navel?.x,arm.maps?.navel?.y);
  const tl={x:n.x-a.x,y:n.y-a.y};register(arm,tl);layers.push({...arm,_x:tl.x,_y:tl.y});
 }
 const face=(DATA.wzFace||{})[defaultFace]||[];
 const hair=(DATA.wzHair||{})[defaultHair]||[];
 for(const x of face.concat(hair)){
  const anchor=Object.keys(x.maps||{}).find(k=>maps[k]);
  if(!anchor)continue;
  const tl={x:maps[anchor].x-(Number(x.maps[anchor].x)||0),y:maps[anchor].y-(Number(x.maps[anchor].y)||0)};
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
async function itemLayers(entry){
 const item=entry.item;
 if(entry.kind==="formal")return (item.spriteLayers||[]).map(l=>({...l,_item:item}));
 if(entry.kind==="fashion"){
  const loaded=await window.MapleForestFashion?.loadSprite?.(item.id);
  if(!loaded?.ok)return [];
  const frame=loaded.data?.actions?.[loaded.action]?.frames?.[loaded.frame];
  return (frame?.layers||[]).map(l=>({...l,_item:item,_atlas:loaded.data.atlas?.url||l.url}));
 }
 return [];
}
function resolveAnchor(layer,anchors){
 const maps=layer.maps||{};
 const keys=Object.keys(maps);
 for(const key of keys)if(anchors[key])return {x:anchors[key].x-(Number(maps[key].x)||0),y:anchors[key].y-(Number(maps[key].y)||0)};
 return {x:-Number(layer.origin?.x||0),y:-Number(layer.origin?.y||0)};
}
async function renderOne(canvas,base,entries){
 if(!canvas?.getContext)return {canvasId:canvas?.id||"missing",state:"canvas-missing"};
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const anchors={};
 const baseLayers=base.slice();
 for(const layer of baseLayers){
  const x=Number(layer._x)||0,y=Number(layer._y)||0;
  for(const [k,v] of Object.entries(layer.maps||{}))anchors[k]={x:x+(Number(v.x)||0),y:y+(Number(v.y)||0)};
 }
 const all=baseLayers.map(l=>({...l,_url:l.url,_order:Number(l.order)||0,_base:true}));
 const pending=[];
 for(const entry of entries){
  const layers=await itemLayers(entry);
  for(const l of layers){
   const pos=resolveAnchor(l,anchors);
   all.push({...l,_url:l._atlas||l.url,_x:pos.x,_y:pos.y,_order:Number(l.order)||0,_base:false});
  }
 }
 const loaded=await Promise.all(all.map(async l=>{try{return {l,im:await image(l._url)};}catch(e){return {l,error:String(e)};}}));
 const ready=loaded.filter(x=>x.im);
 const failedLayers=loaded.filter(x=>x.error).map(x=>({url:x.l._url,name:x.l.name||x.l.z,error:x.error}));
 if(!ready.some(x=>x.l._base&&x.l.name==="body"))return {canvasId:canvas.id,state:"base-body-missing",layerCount:all.length,loaded:ready.length,failed:failedLayers};
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.translate(canvas.width/2,174);ctx.scale(1.45,1.45);
 ready.sort((a,b)=>a.l._order-b.l._order);
 for(const {l,im} of ready){
  const x=Number(l._x)||0,y=Number(l._y)||0,w=Number(l.w)||im.naturalWidth,h=Number(l.h)||im.naturalHeight;
  if(l.srcRect){const r=l.srcRect;ctx.drawImage(im,Number(r.x)||0,Number(r.y)||0,Number(r.w)||w,Number(r.h)||h,x,y,w,h);}
  else ctx.drawImage(im,x,y,w,h);
 }
 ctx.restore();
 return {canvasId:canvas.id,state:"rendered",layerCount:all.length,loaded:ready.length,failed:failedLayers};
}
async function render(){
 if(rendering){queued=true;return;}
 rendering=true;
 try{
  const base=makeBase(),entries=currentItems();
  const results=await Promise.all(canvases.map(id=>renderOne(document.getElementById(id),base,entries)));
  lastRender={state:"complete",at:Date.now(),baseLayers:base.length,equippedItems:entries.length,canvases:results};
 }catch(e){console.warn("[PaperDoll] render failed",e);}
 finally{rendering=false;if(queued){queued=false;requestAnimationFrame(render);}}
}
function schedule(){if(started)render();}
function start(){
 if(started)return;started=true;
 if(!BASE.body?.length||!BASE.head?.length){console.warn("[PaperDoll] WZ base pose unavailable");return;}
 render();
 window.addEventListener("mapleforest:fashion-changed",schedule);
 window.addEventListener("mapleforest:equipment-changed",schedule);
 window.addEventListener("storage",schedule);
 window.drawAvatar=function(id,force){if(force||id==="avatar"||id==="creatorAvatar")render();};
 window.MapleForestPaperDoll={render,getStatus:()=>({started,baseBody:!!BASE.body?.length,baseHead:!!BASE.head?.length,wzAssetMapCount:Object.keys(DATA.wzAssets||{}).length,cachedImages:cache.size,failedImages:failed.size,defaultHair,defaultFace,lastRender}),clearCache:()=>{cache.clear();failed.clear();render();}};
}
function boot(){
 const ready=()=>setTimeout(start,0);
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ready,{once:true});else ready();
}
Promise.resolve(window.MAPLE_V113_CATALOG_READY).catch(()=>null).then(boot);
})();