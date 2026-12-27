/* MapleWorld v113 world-map mount bridge.
 * Uses the original mount + saddle atlas runtime; does not alter formal gear or cash fashion slots.
 */
(()=>{'use strict';
const KEY='mapleworld-mounted-mount-v1',PREVIEW_KEY='mapleworld-mount-preview-v1';
let runtime=null,catalog=[],saddleManifest=null,equipped=null,currentAction='',mountMeta=null,ready=false,activeStorageKey=KEY;
const $=id=>document.getElementById(id);
const status=msg=>{const el=$('mountWorldStatus');if(el)el.textContent=msg;};
function saddleFor(itemId){
 const key=String(itemId);
 for(const [spriteId,data] of Object.entries(saddleManifest?.saddles||{})){
  if((data.frames||[]).some(f=>String(f.mountItemId)===key))return spriteId;
 }
 return '';
}
function selectedMeta(itemId){return catalog.find(x=>x.kind==='mount'&&String(x.itemId)===String(itemId))||null;}
function saddleItemFor(itemId){const sprite=saddleFor(itemId);return sprite?String(sprite).replace(/^0+/, ''):'';}
function refreshSelect(){
 const select=$('mountWorldSelect');if(!select)return;
 const old=select.value;select.replaceChildren();
 const first=document.createElement('option');first.value='';first.textContent='選擇原版坐騎…';select.append(first);
 for(const item of catalog.filter(x=>x.kind==='mount')){
  const option=document.createElement('option');option.value=String(item.itemId);option.textContent=(item.name||item.itemId)+'（'+item.itemId+'）';select.append(option);
 }
 select.value=selectedMeta(old)?old:(equipped||'');
}
function mountItem(itemId,storageKey=KEY){
 const meta=selectedMeta(itemId);if(!meta)return {ok:false,message:'找不到這個 V113 坐騎資料。'};
 const saddle=saddleFor(itemId);if(!saddle)return {ok:false,message:'找不到這個坐騎對應的原始馬鞍。'};
 try{
  runtime.setMount(meta.spriteId,meta.itemId);
  runtime.setSaddle(saddle);
  currentAction='';
  runtime.setAction('stand1');
  runtime.play();
  equipped=String(meta.itemId);mountMeta={...meta,saddleSpriteId:saddle,saddleItemId:saddleItemFor(meta.itemId)};activeStorageKey=storageKey;
  try{localStorage.setItem(storageKey,equipped);}catch(e){}
  refreshSelect();
  status('已騎乘：'+meta.name+'｜坐騎 '+meta.spriteId+'｜原始馬鞍 '+saddle+'。地圖中會依坐騎動作同步。');
  window.dispatchEvent(new CustomEvent('mapleforest:mount-changed',{detail:{itemId:equipped,spriteId:meta.spriteId,saddleSpriteId:saddle}}));
  return {ok:true,message:'已騎乘：'+meta.name};
 }catch(error){status('坐騎載入失敗：'+error.message);return {ok:false,message:error.message};}
}
function equipOwned(itemId){
 const inventory=window.MapleForestInventory,meta=selectedMeta(itemId),saddleItemId=saddleItemFor(itemId);
 if(!meta)return {ok:false,message:'找不到這個 V113 坐騎資料。'};
 if(!inventory?.getItem)return {ok:false,message:'共用背包尚未就緒。'};
 if(!inventory.getItem(itemId))return {ok:false,message:'背包中沒有這隻坐騎。'};
 if(!saddleItemId||!inventory.getItem(saddleItemId))return {ok:false,message:'缺少配對馬鞍：'+(saddleItemId||'未知')+'。'};
 return mountItem(itemId,KEY);
}
function equipTest(itemId){return mountItem(itemId,PREVIEW_KEY);}
function syncFashionMount(){
 if(!ready)return;
 const fashion=window.MapleForestFashion;
 const state=fashion?.getState?.();
 const fashionItem=state?.equipped?.mount?fashion?.getItem?.(state.equipped.mount):null;
 if(fashionItem?.mountKind==='mount'&&fashionItem.mountSpriteId){
  const itemId=String(fashionItem.wzId||fashionItem.sourceId||'').replace(/^0+/,'');
  if(itemId&&(!mountMeta||String(mountMeta.itemId)!==itemId||activeStorageKey!==KEY))mountItem(itemId,KEY);
  return;
 }
 if(activeStorageKey===KEY&&equipped)unequip();
}
function unequip(){
 if(runtime)runtime.pause();
 equipped=null;mountMeta=null;currentAction='';
 try{localStorage.removeItem(activeStorageKey||KEY);}catch(e){}
 refreshSelect();status('目前沒有騎乘坐騎。正式裝備 11 格與時裝 13 格不受影響。');
 window.dispatchEvent(new CustomEvent('mapleforest:mount-changed',{detail:{itemId:null}}));
 return {ok:true,message:'已下坐騎。'};
}
function draw(ctx,x,y,face=1,action='stand1'){
 if(!ready||!runtime||!equipped||!mountMeta)return null;
 if(action!==currentAction){runtime.setAction(action);currentAction=action;}
 const bounds=runtime.getStableBounds()||runtime.getBounds();
 const calibratedScaleIds=new Set(['01902005','01902006','01902019','01902020','01902014','01902023','01902022','01902038','01902039','01902036','01902015','01902016','01902017','01902018']);
 const configuredScale=runtime.getSeatScale?.()||1;
 const scale=calibratedScaleIds.has(mountMeta.spriteId)?configuredScale:(bounds&&bounds.height>0?Math.min(2.4,108/bounds.height):1);
 const defaults={"01902005":{"x":-1,"y":15},"01902020":{"x":-24,"y":0.7},"01902014":{"x":-16.4,"y":11.7},"01902023":{"x":-32,"y":36.7},"01902022":{"x":-50.1,"y":-8},"01902038":{"x":-77.5,"y":-6},"01902039":{"x":-72.7,"y":4.7},"01902015":{"x":-27.4,"y":24},"01902016":{"x":-72.1,"y":-1.7},"01902017":{"x":-76.1,"y":14.7},"01902018":{"x":-56.7,"y":20},"01902036":{"x":-67.8,"y":-40.1},"01902045":{"x":-4,"y":12}};
 const key=String(mountMeta.spriteId);
 const offsets=window.__mountTouchOffsets||(window.__mountTouchOffsets={});
 const off=offsets[key]||(offsets[key]=defaults[key]||{x:0,y:0});
 runtime.drawAt(ctx,x+off.x,y+off.y,scale,face,'back');
 const anchor=runtime.getSeatAnchor(face)||{x:0,y:0};
 return {x:anchor.x*scale,y:anchor.y*scale,scale,itemId:equipped,spriteId:mountMeta.spriteId,seatAnchor:{x:anchor.x,y:anchor.y},drawFront:(targetCtx,tx,ty,direction)=>runtime.drawAt(targetCtx,tx+off.x,ty+off.y,scale,direction,'front')};
}
async function init(){
 const select=$('mountWorldSelect'),equipButton=$('mountWorldEquip'),offButton=$('mountWorldUnequip');
 if(!select||!equipButton||!offButton)return;
 try{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  runtime=window.MapleMountRuntime.create(canvas,{frameIntervalMs:120,maxScale:3});
  const [data,saddles]=await Promise.all([
   fetch('data/v113-mount-catalog.json').then(r=>{if(!r.ok)throw Error('坐騎圖鑑 HTTP '+r.status);return r.json();}),
   fetch('data/saddle-atlas-manifest.json').then(r=>{if(!r.ok)throw Error('馬鞍資料 HTTP '+r.status);return r.json();})
  ]);
  const runtimeData=await runtime.init();
  catalog=runtimeData.catalog||data.items||[];saddleManifest=saddles;window.MAPLE_V113_MOUNT_ITEMS=[...catalog.filter(x=>x.kind==='mount').map(x=>({id:String(x.itemId),sourceId:String(x.itemId),name:x.name||String(x.itemId),type:'mount',kind:'mount',category:'坐騎',mountSpriteId:x.spriteId,saddleItemId:saddleItemFor(x.itemId),icons:{icon:{url:'assets/mounts/v113-mount-icons.png',srcRect:x.iconRect?{x:x.iconRect.x,y:x.iconRect.y,w:x.iconRect.width,h:x.iconRect.height}:null}},description:'EMS V113 原版坐騎'})),...catalog.filter(x=>x.kind==='saddle').map(x=>({id:String(x.itemId),sourceId:String(x.itemId),name:x.name||String(x.itemId),type:'mount-saddle',kind:'saddle',category:'坐騎配件',description:'EMS V113 原版馬鞍'}))];ready=true;runtime.pause();refreshSelect();window.dispatchEvent(new CustomEvent('mapleforest:catalog-ready'));
  let saved='';try{saved=localStorage.getItem(KEY)||'';}catch(e){}
  const inventory=window.MapleForestInventory,hasSavedMount=!!(saved&&selectedMeta(saved)&&inventory?.getItem?.(saved)&&inventory?.getItem?.(saddleItemFor(saved)));
  if(hasSavedMount){mountItem(saved,KEY);select.value=saved;}else{try{localStorage.removeItem(KEY);}catch(e){}status('V113 原版坐騎資料已載入，共 '+catalog.filter(x=>x.kind==='mount').length+' 種坐騎。正式騎乘需從背包持有坐騎與配對馬鞍；此選擇器只供素材測試。');}
  syncFashionMount();
  select.addEventListener('change',()=>{if(select.value)status('已選擇 '+(selectedMeta(select.value)?.name||select.value)+'，按「騎乘」後才會套用到地圖。');});
  equipButton.addEventListener('click',()=>{if(!select.value){status('請先選擇坐騎。');return;}const result=equipTest(select.value);if(!result.ok)status(result.message);});
  offButton.addEventListener('click',unequip);
 }catch(error){status('坐騎系統初始化失敗：'+error.message);console.error('[MountWorld]',error);}
}
window.addEventListener('mapleforest:fashion-changed',syncFashionMount);
window.MapleForestMapMount={draw,isEquipped:()=>!!equipped,getEquipped:()=>mountMeta?{...mountMeta}:null,equip:equipTest,equipOwned,unequip,ready:()=>ready};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();