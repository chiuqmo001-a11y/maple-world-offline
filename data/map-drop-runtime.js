/* MapleForest map-ground loot sprites: WZ-backed icons only; automatic proximity pickup. */
(()=>{'use strict';
const R=window.MAPLE_REBUILD_DATA?.resources||{},mobs=Array.isArray(R.monsters)?R.monsters:[],wzMobs=Array.isArray(window.MAPLE_WZ_GAMEPLAY_DATA?.monsters)?window.MAPLE_WZ_GAMEPLAY_DATA.monsters:[],items=Array.isArray(R.items)?R.items:[],KEY='mf_map_ground_drops_v1',OLD='mf_hunt_ground_drops_v1',$=id=>document.getElementById(id);
let ground=[];try{const v=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLD)||'[]');if(Array.isArray(v))ground=v;}catch(e){}
const images=new Map(),iconMeta=new Map(),crosswalk=()=>window.MAPLE_EMS113_ITEM_CROSSWALK?.items||{},save=()=>localStorage.setItem(KEY,JSON.stringify(ground)),itemById=id=>items.find(x=>String(x.id)===String(id))||items.find(x=>String(x.sourceId)===String(id))||(Array.isArray(window.MAPLE_V113_MOUNT_ITEMS)?window.MAPLE_V113_MOUNT_ITEMS.find(x=>String(x.id)===String(id)||String(x.sourceId)===String(id)):null),mobById=(id,name)=>mobs.find(m=>String(m.id)===String(id)||String(m.sourceId)===String(id))||mobs.find(m=>m.name===name)||wzMobs.find(m=>String(m.id)===String(id)||m.name===name)||null;
function iconInfo(itemId,item){
 const key=String(itemId),meta=crosswalk()[key];if(!meta)return null;
 if(meta.source==='Item.wz'){
  const atlas=window.MAPLE_EMS113_ITEM_ICON_ATLAS;
  if(atlas&&meta.iconSrcRect)return {url:atlas,rect:meta.iconSrcRect,atlasWidth:280,atlasHeight:280};
  return null;
 }
 if(meta.source!=='Character.wz'||!meta.iconJsonPath||meta.assetIndexPresent===false)return null;
 let cached=iconMeta.get(key);
 if(!cached){
  cached={loading:true,info:null};iconMeta.set(key,cached);
  fetch(meta.iconJsonPath,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('gear icon JSON unavailable');return r.json();}).then(data=>{
   const actual=String(data.itemId||'').replace(/^0+/,'');
   const expected=String(meta.rawWzId||'').replace(/^0+/,'');
   const icon=data.icons?.icon,atlas=data.atlas||{};
   if(actual!==expected||!icon?.url||!icon?.srcRect||!atlas.url)throw new Error('WZ icon ID mismatch');
   cached.info={url:atlas.url,rect:icon.srcRect,atlasWidth:Number(atlas.width)||0,atlasHeight:Number(atlas.height)||0};
   cached.loading=false;
  }).catch(()=>{cached.loading=false;cached.failed=true;});
 }
 return cached.info;
}
function getImage(url){if(!url)return null;let im=images.get(url);if(!im){im=new Image();im.src=url;images.set(url,im);}return im.complete&&im.naturalWidth?im:null;}
function render(){const oldPanel=$('mapGroundDrops');if(oldPanel)oldPanel.remove();}
function draw(ctx){
 if(!ctx||!ground.length)return;
 for(let i=0;i<ground.length;i++){
  const d=ground[i],item=itemById(d.itemId),info=iconInfo(d.itemId,item),im=getImage(info?.url),x=Number(d.x)||0,y=Number(d.y)||0;
  ctx.save();ctx.globalAlpha=1;
  if(im&&info?.rect){const r=info.rect;ctx.drawImage(im,Number(r.x)||0,Number(r.y)||0,Number(r.w)||im.width,Number(r.h)||im.height,x-13,y-34,26,26);}
  else if(im){ctx.drawImage(im,x-13,y-34,26,26);}
  // No emoji, star, generic symbol, or unverified placeholder is drawn when an icon is missing.
  ctx.shadowBlur=0;ctx.fillStyle='rgba(18,25,20,.88)';ctx.strokeStyle='rgba(242,211,137,.9)';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-16,y-8,32,14,4);ctx.fill();ctx.stroke();ctx.fillStyle='#fff4d0';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(String(Math.max(1,Number(d.amount)||1)),x,y+2);ctx.restore();
 }
}
function updatePlayerPosition(px,py){
 if(!Number.isFinite(Number(px))||!Number.isFinite(Number(py)))return 0;
 const api=window.MapleForestInventory;if(typeof api?.addItem!=='function')return 0;
 let picked=0;
 for(let i=ground.length-1;i>=0;i--){
  const d=ground[i],dx=Math.abs(Number(px)-(Number(d.x)||0)),dy=Math.abs(Number(py)-(Number(d.y)||0));
  if(dx>34||dy>48)continue;
  const result=api.addItem(d.itemId,Math.max(1,Number(d.amount)||1),'地圖掉落：'+(d.mobName||'怪物'));
  if(result?.ok){ground.splice(i,1);picked++;}
 }
 if(picked){save();render();}
 return picked;
}
function onDefeat(ev){
 const d=ev.detail||{},mob=mobById(d.mobId,d.name);if(!mob)return;
 const exp=Math.max(0,Number(d.exp)||0),gold=Math.max(0,Number(d.gold)||0);
 if(exp)window.MapleForestRewards?.addExp?.(exp,'地圖戰鬥：'+(mob.name||d.name));
 if(gold)window.MapleForestRewards?.addGold?.(gold,'地圖戰鬥：'+(mob.name||d.name));
 for(const e of (Array.isArray(mob.dropTable)?mob.dropTable:[])){
  const chance=Math.max(0,Math.min(1,Number(e.chance)||0));if(Math.random()>chance)continue;
  const it=itemById(e.itemId||e.item);if(!it)continue;
  const min=Math.max(1,Math.floor(Number(e.min)||1)),max=Math.max(min,Math.floor(Number(e.max)||min)),amount=min+Math.floor(Math.random()*(max-min+1));
  const meta=crosswalk()[String(it.id)]||{};
  ground.push({itemId:it.id,name:it.name||String(it.id),amount,mobName:mob.name||d.name||'怪物',x:Number(d.x)||0,y:Number(d.y)||0,rawWzId:meta.rawWzId||null,wzSource:meta.source||null,wzCategory:meta.category||null,wzRegion:meta.sourceRegion||null,wzVersion:meta.sourceVersion||null});
 }
 save();render();
}
window.MapleForestMapDrops={getGround:()=>JSON.parse(JSON.stringify(ground)),refresh:render,draw,updatePlayerPosition};
window.addEventListener('mapleforest:monster-defeated',onDefeat);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();