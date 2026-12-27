/* MapleWorld V113 rider pose + mount anchor bridge. */
(()=>{'use strict';
const BODY=window.MAPLE_MAP_BODY_ACTIONS;
const BODY_PNG='assets/character-rider/v113-sit-body.png';
const ARM_PNG='assets/character-rider/v113-sit-arm.png';
if(!BODY?.actions){console.warn('[RiderMount] MAPLE_MAP_BODY_ACTIONS unavailable');return;}
// EMS v113 Character.wz / 00002000.img / sit / 0. V113 has no ride1/ride2 node;
// use the source-authored seated body and arm layers as the rider's native posture.
BODY.actions.sit=[{index:0,delay:500,layers:[
 {name:'body',z:'body',origin:{x:19,y:28},maps:{neck:{x:-1,y:-28},navel:{x:-2,y:-17}},w:25,h:25,order:79,url:BODY_PNG},
 {name:'arm',z:'arm',origin:{x:5,y:7},maps:{navel:{x:-4,y:2},hand:{x:-1,y:-7}},w:11,h:15,order:54,url:ARM_PNG}
]}];
let mounted=false,previousState=null,lastMountAction='stand1';
window.MAPLE_MOUNT_ANCHOR_DIAGNOSTIC=new URLSearchParams(location.search).get('mountAnchorDebug')==='1';
function actionState(){return window.MAPLE_MAP_ACTION_STATE||(window.MAPLE_MAP_ACTION_STATE={active:false,action:'stand1',frame:0,token:0,attackActive:false});}
function redraw(){try{window.drawAvatar?.('avatar',true);}catch(e){console.warn('[RiderMount] avatar redraw failed',e);}}
function sync(nextMounted,mountAction='stand1'){
 const s=actionState();nextMounted=!!nextMounted;lastMountAction=String(mountAction||'stand1');
 if(nextMounted){
  if(!mounted){previousState={active:!!s.active,action:String(s.action||'stand1'),frame:Number(s.frame)||0,attackActive:!!s.attackActive};mounted=true;}
  if(!s.attackActive&&(!s.active||s.action!=='sit'||Number(s.frame)!==0)){s.token=(Number(s.token)||0)+1;s.active=true;s.attackActive=false;s.action='sit';s.frame=0;redraw();}
 }else if(mounted){
  mounted=false;const old=previousState||{active:false,action:'stand1',frame:0,attackActive:false};previousState=null;
  s.token=(Number(s.token)||0)+1;s.active=!!old.active;s.attackActive=!!old.attackActive;s.action=String(old.action||'stand1');s.frame=Math.max(0,Number(old.frame)||0);redraw();
 }
 return mounted;
}
let lastAnchorDiagnostic=null,diagnosticPanel=null;
function showDiagnostic(data){
 lastAnchorDiagnostic=data;
 if(!window.MAPLE_MOUNT_ANCHOR_DIAGNOSTIC)return;
 if(!diagnosticPanel){
  diagnosticPanel=document.createElement('div');diagnosticPanel.id='mapleMountAnchorDiagnostic';
  Object.assign(diagnosticPanel.style,{position:'fixed',right:'8px',top:'90px',zIndex:'999999',background:'rgba(0,0,0,.88)',color:'#fff',padding:'10px 12px',font:'12px/1.5 monospace',border:'1px solid #ffd54a',borderRadius:'8px',maxWidth:'calc(100vw - 24px)',whiteSpace:'pre-wrap',pointerEvents:'none'});
  document.body.appendChild(diagnosticPanel);
 }
 const fmt=p=>p?('('+Number(p.x).toFixed(2)+', '+Number(p.y).toFixed(2)+')'):'未取得';
 diagnosticPanel.textContent='坐騎錨點診斷｜'+(data.spriteId||'mount')+'\n人物坐下錨點：'+fmt(data.riderLocal)+'\n人物錨點畫面座標：'+fmt(data.riderWorld)+'\n坐騎目標錨點：'+fmt(data.mountWorld)+'\n兩點差距：'+fmt(data.delta)+'\n縮放：'+data.scale.toFixed(3)+'｜面向：'+(data.face<0?'左':'右');
}
if(window.MAPLE_MOUNT_ANCHOR_DIAGNOSTIC){diagnosticPanel=document.createElement('div');diagnosticPanel.id='mapleMountAnchorDiagnostic';Object.assign(diagnosticPanel.style,{position:'fixed',right:'8px',top:'90px',zIndex:'999999',background:'rgba(0,0,0,.92)',color:'#fff',padding:'10px 12px',font:'12px/1.5 monospace',border:'2px solid #ffd54a',borderRadius:'8px',maxWidth:'calc(100vw - 24px)',whiteSpace:'pre-wrap',pointerEvents:'none'});diagnosticPanel.textContent='坐騎錨點診斷已啟動\n等待人物騎乘坐騎…';document.body.appendChild(diagnosticPanel);}\nfunction getPlacement(ride,canvas,displayHeight,sourceHeight,displayWidth,face=1,renderScale){
 if(!mounted||!ride)return {x:Number(ride?.x)||0,y:Number(ride?.y)||0};
 const sh=Math.max(1,Number(sourceHeight)||Number(canvas?.height)||1),scale=Number.isFinite(Number(renderScale))&&Number(renderScale)>0?Number(renderScale):Math.max(0,Number(displayHeight)||100)/sh;
 const ax=Number(canvas?.dataset?.mapRiderAnchorX),ay=Number(canvas?.dataset?.mapRiderAnchorY);
 if(!Number.isFinite(ax)||!Number.isFinite(ay))return {x:Number(ride.x)||0,y:Number(ride.y)||0};
 const width=Math.max(1,Number(displayWidth)||((Number(canvas?.width)||1)*scale));
 const anchorX=face<0?width-ax*scale:ax*scale;
 const seatOffsets={'01902005':[-1,15],'01902020':[-24,0.7],'01902014':[-16.4,11.7],'01902023':[-32,36.7],'01902022':[-50.1,-8],'01902038':[-77.5,-6],'01902039':[-72.7,4.7],'01902015':[-27.4,24],'01902016':[-72.1,-1.7],'01902017':[-76.1,14.7],'01902018':[-56.7,20],'01902036':[-67.8,-40.1],'01902045':[-4,12]};
 const id=String(ride.spriteId||ride.itemId||'');
 const target=seatOffsets[id];
 const live=target?window.__mountTouchOffsets?.[id]:null;
 const dx=target?Number(live?.x??target[0]):0,dy=target?Number(live?.y??target[1]):0;
 const placed=target?{x:(Number(ride.x)||0)+dx+width/2-anchorX,y:(Number(ride.y)||0)+dy+Number(displayHeight||100)-ay*scale}:{x:(Number(ride.x)||0)+width/2-anchorX,y:(Number(ride.y)||0)+Number(displayHeight||100)-ay*scale};
 const riderWorld={x:placed.x+anchorX,y:placed.y+ay*scale};
 const mountWorld={x:(Number(ride.x)||0)+width/2,y:(Number(ride.y)||0)+Number(displayHeight||100)};
 showDiagnostic({spriteId:ride.spriteId||ride.mountSpriteId||'',riderLocal:{x:face<0?width/scale-ax:ax,y:ay},riderWorld,mountWorld,delta:{x:riderWorld.x-mountWorld.x,y:riderWorld.y-mountWorld.y},scale,face});
 return placed;
}
window.MapleMountAnchorDiagnostic={enable(v=true){window.MAPLE_MOUNT_ANCHOR_DIAGNOSTIC=!!v;if(!v&&diagnosticPanel){diagnosticPanel.remove();diagnosticPanel=null;}return window.MAPLE_MOUNT_ANCHOR_DIAGNOSTIC;},getLast:()=>lastAnchorDiagnostic};
window.MapleForestRiderMount={sync,isMounted:()=>mounted,getPlacement,getStatus:()=>({mounted,pose:mounted?'sit':'normal',mountAction:lastMountAction,previousState})};
})();