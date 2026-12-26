/* MapleForest Zakum renderer — Stage 5 encounter-ready adapter.
 * WZ frame origins are used as the shared attachment anchor; no guessed offsets.
 * The eight arms remain outside the normal mob index.
 */
(function(root){
 'use strict';
 const BODY=8800002, ARMS=[8800003,8800004,8800005,8800006,8800007,8800008,8800009,8800010];
 let instance=null, loading=null, active=false, anchor={x:0,y:0,scale:.72};
 const cache=new Map();
 function imageFor(frame,base){
  if(!frame||!frame.image)return null;
  const url=base.replace(/\/?$/,'/')+String(frame.image).replace(/^\//,'');
  let im=cache.get(url);if(!im){im=new Image();im.src=url;cache.set(url,im);}
  return im.complete&&im.naturalWidth?im:null;
 }
 function actionOf(part){
  const actions=part.mob?.actions||[];
  return actions.find(a=>a.name===part.action)||actions.find(a=>a.name==='stand');
 }
 function frameAt(part,now){
  const frames=actionOf(part)?.frames||[];if(!frames.length)return null;
  const elapsed=Math.max(0,now-part.startedAt);
  const total=frames.reduce((n,f)=>n+Math.max(40,Number(f.delay)||130),0);
  if(part.loop===false&&elapsed>=total&&part.action!=='die1'){part.action='stand';part.startedAt=now;part.loop=true;return frameAt(part,now);}
  let tick=part.loop===false?Math.min(elapsed,Math.max(0,total-1)):elapsed%total;
  for(const f of frames){tick-=Math.max(40,Number(f.delay)||130);if(tick<0)return f;}
  return frames[frames.length-1];
 }
 function boundsFor(part,now){
  if(!part||!part.visible)return null;
  const f=frameAt(part,Number(now)||performance.now());if(!f)return null;
  const im=imageFor(f,instance.assetBase);if(!im)return null;
  const origin=String(f.origin||'0,0').split(',').map(Number),s=anchor.scale;
  const ox=Number.isFinite(origin[0])?origin[0]:0,oy=Number.isFinite(origin[1])?origin[1]:0;
  const w=im.naturalWidth*s,h=im.naturalHeight*s;
  return {id:part.id,left:anchor.x-ox*s,top:anchor.y-oy*s,right:anchor.x-ox*s+w,bottom:anchor.y-oy*s+h,width:w,height:h,frame:f,loaded:true};
 }
 async function load(indexUrl,assetBase){
  if(instance)return true;if(loading)return loading;
  loading=(async()=>{
   const res=await fetch(indexUrl);if(!res.ok)throw new Error('Zakum index HTTP '+res.status);
   const index=await res.json(),ids=[BODY,...ARMS];
   const parts=ids.map(id=>({id,mob:index.monsters.find(m=>Number(m.id)===id),action:'stand',startedAt:performance.now(),visible:true,loop:true}));
   if(parts.some(p=>!p.mob))throw new Error('Zakum part missing from index');
   instance={parts,assetBase:assetBase||'./'};return true;
  })();
  try{return await loading;}finally{loading=null;}
 }
 function setPartAction(id,next,now,loop){
  if(!instance)return false;
  const p=instance.parts.find(v=>v.id===Number(id));if(!p)return false;
  const name=String(next||'stand'),names=(p.mob.actions||[]).map(a=>a.name);
  p.action=names.includes(name)?name:'stand';p.startedAt=Number(now)||performance.now();p.loop=loop!==false;return true;
 }
 function setAction(next,now){
  if(!instance)return false;
  for(const p of instance.parts)setPartAction(p.id,next,now,true);
  return true;
 }
 function setPartVisible(id,visible){const p=instance?.parts.find(v=>v.id===Number(id));if(!p)return false;p.visible=!!visible;return true;}
 function spawn(opts){
  opts=opts||{};anchor={x:Number(opts.x)||0,y:Number(opts.y)||0,scale:Math.max(.15,Math.min(1.5,Number(opts.scale)||.72))};
  active=true;for(const p of instance?.parts||[]){p.visible=true;setPartAction(p.id,'stand',performance.now(),true);}return true;
 }
 function despawn(){active=false;}
 function draw(ctx,now){
  if(!active||!instance||!ctx)return;
  const t=Number(now)||performance.now();ctx.save();ctx.imageSmoothingEnabled=false;
  // Provisional order: body then ascending arm ID. Must be visually reviewed in-game.
  for(const p of instance.parts){
   if(!p.visible)continue;
   const f=frameAt(p,t),im=imageFor(f,instance.assetBase);if(!im)continue;
   const origin=String(f.origin||'0,0').split(',').map(Number),ox=Number.isFinite(origin[0])?origin[0]:0,oy=Number.isFinite(origin[1])?origin[1]:0,s=anchor.scale;
   ctx.drawImage(im,anchor.x-ox*s,anchor.y-oy*s,im.naturalWidth*s,im.naturalHeight*s);
  }
  ctx.restore();
 }
 function hitTest(x,y,now){
  if(!active||!instance)return null;
  // Reverse draw order so visually uppermost arm wins.
  for(const p of [...instance.parts].reverse()){
   const b=boundsFor(p,now);if(b&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)return p.id;
  }
  return null;
 }
 function getPartBounds(id,now){return boundsFor(instance?.parts.find(p=>p.id===Number(id)),now);}
 function getPartAction(id){return instance?.parts.find(p=>p.id===Number(id))?.action||null;}
 root.MapleForestZakumWorldBoss={load,spawn,despawn,setAction,setPartAction,setPartVisible,draw,hitTest,getPartBounds,getPartAction,isActive:()=>active,partIds:[BODY,...ARMS]};
})(typeof window!=='undefined'?window:globalThis);
