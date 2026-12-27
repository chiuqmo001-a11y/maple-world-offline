/* MapleForest map-ground loot sprites: drops are drawn on the map, not in a text panel. */
(()=>{'use strict';
const R=window.MAPLE_REBUILD_DATA?.resources||{},mobs=Array.isArray(R.monsters)?R.monsters:[],wzMobs=Array.isArray(window.MAPLE_WZ_GAMEPLAY_DATA?.monsters)?window.MAPLE_WZ_GAMEPLAY_DATA.monsters:[],items=Array.isArray(R.items)?R.items:[],KEY='mf_map_ground_drops_v1',OLD='mf_hunt_ground_drops_v1',$=id=>document.getElementById(id);
let ground=[];try{const v=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLD)||'[]');if(Array.isArray(v))ground=v;}catch(e){}
const images=new Map(),save=()=>localStorage.setItem(KEY,JSON.stringify(ground)),itemById=id=>items.find(x=>String(x.id)===String(id))||items.find(x=>String(x.sourceId)===String(id))||(Array.isArray(window.MAPLE_V113_MOUNT_ITEMS)?window.MAPLE_V113_MOUNT_ITEMS.find(x=>String(x.id)===String(id)||String(x.sourceId)===String(id)):null),mobById=(id,name)=>mobs.find(m=>String(m.id)===String(id)||String(m.sourceId)===String(id))||mobs.find(m=>m.name===name)||wzMobs.find(m=>String(m.id)===String(id)||m.name===name)||null;
const normName=v=>String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ');
function resolveWz(item){
 if(!item)return null;
 const name=normName(item.name),wzItems=Array.isArray(window.MAPLE_WZ_GAMEPLAY_DATA?.items)?window.MAPLE_WZ_GAMEPLAY_DATA.items:[];
 const ordinary=Array.isArray(window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG)?window.MAPLE_V113_ORDINARY_EQUIPMENT_CATALOG:(Array.isArray(window.MAPLE_REBUILD_DATA?.ordinaryEquipment)?window.MAPLE_REBUILD_DATA.ordinaryEquipment:[]);
 const equipmentLike=item.type==="equipment"||!!item.slot||item.category==="防具";
 const itemMatches=wzItems.filter(v=>normName(v.name)===name);
 const equipmentMatches=ordinary.filter(v=>normName(v.name)===name);
 const fromEquipment=()=>{
  if(equipmentMatches.length===1)return {rawWzId:String(equipmentMatches[0].wz_id||equipmentMatches[0].sourceId||equipmentMatches[0].id).padStart(8,'0'),category:equipmentMatches[0].category||'Equipment',version:'EMS113',source:'Character.wz',match:'unique-name'};
  if(equipmentMatches.length>1)return {match:'ambiguous-name',source:'Character.wz',candidates:equipmentMatches.map(v=>String(v.wz_id||v.sourceId||v.id).padStart(8,'0'))};
  return null;
 };
 const fromItem=()=>{
  if(itemMatches.length===1)return {rawWzId:String(itemMatches[0].sourceId||itemMatches[0].id),category:itemMatches[0].category,version:itemMatches[0].sourceVersion||'EMS113',source:'Item.wz',match:'unique-name'};
  if(itemMatches.length>1)return {match:'ambiguous-name',source:'Item.wz',candidates:itemMatches.map(v=>String(v.sourceId||v.id))};
  return null;
 };
 const first=equipmentLike?fromEquipment():fromItem();
 if(first)return first;
 const second=equipmentLike?fromItem():fromEquipment();
 return second||{match:'unmatched'};
}
function iconInfo(item,drop){
 const icon=item?.icons?.icon||item?.icon||item?.iconUrl||item?.image;
 if(typeof icon==='string')return {url:icon};
 if(icon&&typeof icon==='object')return {url:icon.url||icon.src,rect:icon.srcRect||null};
 const wz=drop?.rawWzId?{rawWzId:drop.rawWzId,category:drop.rawWzCategory,source:drop.rawWzSource}:resolveWz(item);
 const raw=wz?.rawWzId,category=wz?.category,source=wz?.source;
 const resolved=raw&&window.MapleForestWzItemIcons?.getIcon?.(raw,category,source);
 if(typeof resolved==='string')return {url:resolved};
 if(resolved&&typeof resolved==='object')return {url:resolved.url||resolved.src,rect:resolved.srcRect||null};
 return null;
}
function getImage(url){if(!url)return null;let im=images.get(url);if(!im){im=new Image();im.src=url;images.set(url,im);}return im.complete&&im.naturalWidth?im:null;}
function render(){/* Deliberately no text panel below/over the map. */const oldPanel=$('mapGroundDrops');if(oldPanel)oldPanel.remove();}
function draw(ctx){if(!ctx||!ground.length)return;for(let i=0;i<ground.length;i++){const d=ground[i],item=itemById(d.itemId),info=iconInfo(item,d),im=getImage(info?.url);const x=Number(d.x)||0,y=Number(d.y)||0;
ctx.save();ctx.globalAlpha=1;ctx.shadowColor='rgba(0,0,0,.8)';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
if(im){if(info.rect){const r=info.rect;ctx.drawImage(im,Number(r.x)||0,Number(r.y)||0,Number(r.w)||im.width,Number(r.h)||im.height,x-13,y-34,26,26);}else ctx.drawImage(im,x-13,y-34,26,26);}

ctx.shadowBlur=0;ctx.fillStyle='rgba(18,25,20,.88)';ctx.strokeStyle='rgba(242,211,137,.9)';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-16,y-8,32,14,4);ctx.fill();ctx.stroke();ctx.fillStyle='#fff4d0';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(String(Math.max(1,Number(d.amount)||1)),x,y+2);ctx.restore();}}
function hitTest(x,y){for(let i=ground.length-1;i>=0;i--){const d=ground[i],dx=x-(Number(d.x)||0),dy=y-((Number(d.y)||0)-21);if(Math.abs(dx)<=20&&Math.abs(dy)<=24)return i;}return null;}
function pickOne(index){const d=ground[index],api=window.MapleForestInventory;if(!d||!api?.addItem)return;const r=api.addItem(d.itemId,d.amount,'地圖掉落：'+d.mobName);if(r?.ok){ground.splice(index,1);save();render();}}
function onDefeat(ev){const d=ev.detail||{},mob=mobById(d.mobId,d.name);if(!mob)return;const exp=Math.max(0,Number(d.exp)||0),gold=Math.max(0,Number(d.gold)||0);if(exp)window.MapleForestRewards?.addExp?.(exp,'地圖戰鬥：'+(mob.name||d.name));if(gold)window.MapleForestRewards?.addGold?.(gold,'地圖戰鬥：'+(mob.name||d.name));for(const e of (Array.isArray(mob.dropTable)?mob.dropTable:[])){const chance=Math.max(0,Math.min(1,Number(e.chance)||0));if(Math.random()>chance)continue;const it=itemById(e.itemId||e.item);if(!it)continue;const min=Math.max(1,Math.floor(Number(e.min)||1)),max=Math.max(min,Math.floor(Number(e.max)||min)),amount=min+Math.floor(Math.random()*(max-min+1));const wz=resolveWz(it);ground.push({itemId:it.id,name:it.name||String(it.id),rawWzId:wz?.rawWzId||null,rawWzCategory:wz?.category||null,rawWzSource:wz?.source||null,rawWzVersion:wz?.version||null,wzMatch:wz?.match||'unmatched',amount,mobName:mob.name||d.name||'怪物',x:Number(d.x)||0,y:Number(d.y)||0});}save();render();}
function autoPickup(px,py,radius=42){
 const x=Number(px),y=Number(py),r=Math.max(1,Number(radius)||42);if(!Number.isFinite(x)||!Number.isFinite(y))return 0;
 let picked=0;
 for(let i=ground.length-1;i>=0;i--){const d=ground[i],dx=x-(Number(d.x)||0),dy=y-(Number(d.y)||0);if(Math.hypot(dx,dy)>r)continue;const before=ground.length;pickOne(i);if(ground.length<before)picked++;}
 return picked;
}
window.MapleForestMapDrops={getGround:()=>JSON.parse(JSON.stringify(ground)),pickOne,autoPickup,resolveWz,refresh:render,draw,hitTest};
window.addEventListener('mapleforest:monster-defeated',onDefeat);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();