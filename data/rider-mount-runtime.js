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
const riderSeatOffsets={"01902005":[-1,15],"01902020":[-24,0.7],"01902014":[-16.4,11.7],"01902023":[-32,36.7],"01902022":[-50.1,-8],"01902038":[-77.5,-6],"01902039":[-72.7,4.7],"01902015":[-27.4,24],"01902016":[-72.1,-1.7],"01902017":[-76.1,14.7],"01902018":[-56.7,20],"01902036":[-67.8,-40.1],"01902045":[-4,12]};
// Fixed canvas placement: no rider anchor or diagnostic overlay.
function getPlacement(ride,canvas,displayHeight,sourceHeight,displayWidth,face=1,renderScale){
 const x=Number(ride?.x)||0,y=Number(ride?.y)||0;
 if(!mounted||!ride)return {x,y};
 const scale=Number.isFinite(Number(renderScale))&&Number(renderScale)>0?Number(renderScale):Math.max(0,Number(displayHeight)||100)/Math.max(1,Number(sourceHeight)||Number(canvas?.height)||1);
 const width=Math.max(1,Number(displayWidth)||(Number(canvas?.width)||1)*scale);
 const height=(Number(canvas?.height)||1)*scale;
 const offset=riderSeatOffsets[String(ride.spriteId||ride.mountSpriteId||'')];
 return {x:x+(offset?offset[0]:0),y:y+(Number(displayHeight)||100)-height+(offset?offset[1]:0)};
}
window.MapleForestRiderMount={sync,isMounted:()=>mounted,getPlacement,getStatus:()=>({mounted,pose:mounted?'sit':'normal',mountAction:lastMountAction,previousState})};
})();