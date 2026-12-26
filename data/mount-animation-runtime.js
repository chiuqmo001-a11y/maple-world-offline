/* MapleWorld v113 mount animation runtime; isolated from character renderer. */
(()=>{'use strict';
const DEFAULT_FRAME_MS=120;
function create(canvas,options={}){
 if(!canvas||typeof canvas.getContext!=='function')throw new Error('需要提供 Canvas');
 const ctx=canvas.getContext('2d'),manifestUrl=options.manifestUrl||'data/mount-atlas-manifest.json',catalogUrl=options.catalogUrl||'data/v113-mount-catalog.json',atlasBase=options.atlasBase||'assets/mounts/atlases/';
 let manifest=null,catalog=[],mountId='',action='',groups=[],image=null,index=0,playing=false,last=0,raf=0,destroyed=false,viewBox=null;
 const images=new Map(),listeners=new Set();
 const emit=()=>{const state=getState();for(const fn of listeners){try{fn(state)}catch(e){console.warn('[MountRuntime] listener',e)}}};
 const getState=()=>({ready:!!manifest,mountId,action,frame:index,frameCount:groups.length,playing,scale:viewBox?.scale||0});
 const status=msg=>{for(const fn of listeners){try{fn({...getState(),message:msg})}catch(e){}}};
 function rows(){return manifest?.mounts?.[mountId]?.frames||[];}
 function imageFor(id){if(!images.has(id)){const im=new Image();im.onload=()=>draw();im.onerror=()=>status('坐騎圖集載入失敗：'+id);im.src=atlasBase+id+'.png';images.set(id,im);}return images.get(id);}
 function groupFrames(list){const map=new Map();for(const f of list){const k=Number(f.actionFrame)||0;if(!map.has(k))map.set(k,[]);map.get(k).push(f);}return [...map.entries()].sort((a,b)=>a[0]-b[0]).map(([frame,parts])=>({frame,parts:parts.sort((a,b)=>String(a.imageFrame).localeCompare(String(b.imageFrame),undefined,{numeric:true}))}));}
 function fit(){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const g of groups)for(const f of g.parts){const x=-Number(f.origin.x),y=-Number(f.origin.y),w=Number(f.rect.w),h=Number(f.rect.h);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+w);maxY=Math.max(maxY,y+h);}if(!Number.isFinite(minX)){viewBox=null;return;}const pad=Number(options.padding??24),cw=canvas.width,ch=canvas.height,spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY),scale=Math.min(Number(options.maxScale||3),(cw-pad*2)/spanX,(ch-pad*2)/spanY);viewBox={scale,offsetX:(cw-spanX*scale)/2-minX*scale,offsetY:(ch-spanY*scale)/2-minY*scale};}
 function draw(){if(destroyed)return;ctx.clearRect(0,0,canvas.width,canvas.height);if(options.drawGuides!==false){ctx.save();ctx.strokeStyle='rgba(255,255,255,.2)';ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(8,canvas.height-24);ctx.lineTo(canvas.width-8,canvas.height-24);ctx.stroke();ctx.restore();}const g=groups[index];if(!g||!viewBox||!image?.complete||!image.naturalWidth)return;ctx.imageSmoothingEnabled=false;const reverseLayers=mountId==='01902013'||mountId==='01902007',parts=reverseLayers?[...g.parts].reverse():g.parts;for(const f of parts){const r=f.rect,dx=viewBox.offsetX-Number(f.origin.x)*viewBox.scale,dy=viewBox.offsetY-Number(f.origin.y)*viewBox.scale;ctx.drawImage(image,Number(r.x),Number(r.y),Number(r.w),Number(r.h),dx,dy,Number(r.w)*viewBox.scale,Number(r.h)*viewBox.scale);}}
 function selectAction(next){const actions=[...new Set(rows().map(f=>f.action))];action=actions.includes(next)?next:(actions.includes('stand1')?'stand1':actions[0]||'');groups=groupFrames(rows().filter(f=>f.action===action));index=0;fit();draw();emit();return actions;}
 function setMount(id){if(!manifest?.mounts?.[id])throw new Error('找不到坐騎動畫：'+id);mountId=id;image=imageFor(id);const actions=selectAction('stand1');emit();return actions;}
 function tick(t){if(destroyed)return;if(playing&&groups.length&&t-last>=Number(options.frameIntervalMs||DEFAULT_FRAME_MS)){last=t;index=(index+1)%groups.length;draw();}raf=requestAnimationFrame(tick);}
 async function init(){const [m,c]=await Promise.all([fetch(manifestUrl).then(r=>{if(!r.ok)throw Error('manifest HTTP '+r.status);return r.json()}),fetch(catalogUrl).then(r=>{if(!r.ok)throw Error('catalog HTTP '+r.status);return r.json()})]);manifest=m;catalog=c.items||[];const names=new Map(catalog.filter(x=>x.kind==='mount').map(x=>[x.spriteId,x.name]));if(!mountId){const first=Object.keys(manifest.mounts)[0];setMount(first);}if(!raf)raf=requestAnimationFrame(tick);return {mounts:Object.keys(manifest.mounts).map(id=>({id,name:names.get(id)||id,actions:[...new Set(manifest.mounts[id].frames.map(f=>f.action))]})),catalog};}
 function play(){playing=true;last=0;emit();}function pause(){playing=false;emit();}function restart(){index=0;last=0;draw();emit();}
 function subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}
 function destroy(){destroyed=true;playing=false;if(raf)cancelAnimationFrame(raf);listeners.clear();}
 return {init,setMount,setAction:selectAction,play,pause,restart,subscribe,getState,destroy};
}
window.MapleMountRuntime={create,defaultFrameMs:DEFAULT_FRAME_MS};
})();