/* MapleWorld V113 rider pose + mount anchor bridge. */
(()=>{'use strict';
const BODY=window.MAPLE_MAP_BODY_ACTIONS;
const BODY_PNG='data:image/png;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/wAAAP8AAAD/AAAA/wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/AAAA/4jM//+IzP//iMz//4jM//93u///AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/iMz//4jM//+IzP//iMz//4jM//+q3f//iMz//4jM//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/Ipn//4jM//+q3f//iMz//93u//+q3f//qt3//6rd//+IzP//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/6rd//8AAAD/qt3//93u///d7v//qt3//4jM//93u///Ipn//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/6rd//8AAAD/qt3//93u///d7v//3e7//6rd//+IzP//d7v//yKZ//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8imf//AAAA/6rd///d7v//3e7//93u//+q3f//iMz//3e7//8imf//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/Ipn//wAAAP/d7v//3e7//93u///d7v//qt3//4jM//93u///Ipn//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/qt3//wAAAP+q3f//3e7//6rd//+q3f//qt3//6rd//+IzP//d7v//yKZ//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAD/AAAA/yKZ//8AAAD/qt3//6rd//+q3f//qt3//6rd//+q3f//iMz//3e7//8imf//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/d7v//3e7//4jM//8AAAD/AAAA/6rd//+q3f//qt3//6rd//+q3f//iMz//3e7//93u///Ipn//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/d7v//3e7//4jM//+IzP//iMz//wAAAP+q3f//qt3//6rd//+IzP//iMz//3e7//93u///d7v//yKZ//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3e7//4jM//+IzP//Ipn//yKZ//8AAAD/d7v//3e7//93u///d7v//4jM//93u///d7v//3e7//8imf//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/wAAAP8AAAD/AAAA/wAAAP8AAAD/d7v//wAAAP8AAAD/AAAA/wAAAP8AAAD/d7v//3e7//93u///Ipn//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/d7v//3e7//93u//+IzP//iMz//wAAAP+q3f//qt3//6rd//+q3f//qt3//6rd//93u///Ipn//yKZ//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/d7v//3e7//4jM//+IzP//iMz//wAAAP/d7v//qt3//4jM//8imf//d7v//3e7//93u///Ipn//yKZ//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3e7//4jM//+IzP//Ipn//wAAAP8AAAD/3e7//4jM//8imf//AAAA/wAAAP8AAAD/AAAA/wAAAP8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/zO7//7vu//+IzP//M6r//wAAAP8AAAAAAAAA/8zu//+q3f//d7v//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8zu///M7v//iMz//zOq//8AAAD/AAAAAAAAAP/M7v//zO7//5nM//8zqv//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/M7v//zO7//5nd//9Vqv//AAAA/wAAAAAAAAD/zO7//8zu//+Z3f//RKr//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/M7v//zO7//8zu//+ZzP//RKr//wAAAP8AAAAAAAAA/8zu///M7v//qt3//2a7//8zqv//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAD/AAAA/wAAAP8AAAD/AAAA/8zu//+73f//mcz//0Sq//8AAAD/AAAA/wAAAP8AAAD/AAAA/8zu//+73f//RKr//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/d7v//7v///8zu///M7v//u93//7vd//+q3f//mcz//1W7//8AAAD/zO7//8zu///M7v//zO7//8zu//+q3f//d8z//zOq//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3e7//8zu///M7v//zO7//6rd//+ZzP//mcz//3e7//8zqv//AAAA/8zu///M7v//u93//6rd//+ZzP//d8z//1W7//8zqv//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAD/AAAA/wAAAP8AAAD/AAAA/wAAAP8AAAD/AAAA/wAAAP8AAAD/AAAA/wAAAP8AAAD/AAAA/wAAAP8AAAD/AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
const ARM_PNG='data:image/png;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACq3f//d7v//3e7//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP93u///d7v//wAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/93u//93u///AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3e7//3e7//93u///AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/qt3//3e7//8AAAD/AAAAAAAAAAAAAAAAAAAA/wAAAP8AAAD/AAAAAAAAAP+q3f//d7v//wAAAP8AAAAAAAAAAAAAAP+q3f//qt3//6rd//8AAAD/AAAA/6rd//93u///AAAA/wAAAAAAAAD/qt3//6rd//+q3f//qt3//6rd//93u///d7v//3e7//8AAAD/AAAA/6rd///d7v//3e7//93u//+q3f//qt3//6rd//93u///d7v//wAAAP8AAAD/qt3//93u///d7v//3e7//93u//+q3f//d7v//3e7//8AAAD/AAAAAAAAAP+q3f//3e7//93u///d7v//qt3//3e7//8imf//AAAA/wAAAAAAAAAAAAAAAAAAAP/d7v//3e7//3e7//93u///d7v//yKZ//8AAAD/AAAAAAAAAAAAAAAAAAAAAAAAAP93u///Ipn//yKZ//8imf//AAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAD/AAAA/wAAAP8AAAAAAAAAAAAAAAAAAAAA';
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
function getPlacement(ride,canvas,displayHeight,sourceHeight,displayWidth,face=1){
 if(!mounted||!ride)return {x:Number(ride?.x)||0,y:Number(ride?.y)||0};
 const sh=Math.max(1,Number(sourceHeight)||Number(canvas?.height)||1),scale=Math.max(0,Number(displayHeight)||100)/sh;
 const ax=Number(canvas?.dataset?.mapRiderAnchorX),ay=Number(canvas?.dataset?.mapRiderAnchorY);
 if(!Number.isFinite(ax)||!Number.isFinite(ay))return {x:Number(ride.x)||0,y:Number(ride.y)||0};
 const width=Math.max(1,Number(displayWidth)||((Number(canvas?.width)||1)*scale));
 const anchorX=face<0?width-ax*scale:ax*scale;
 return {x:(Number(ride.x)||0)+width/2-anchorX,y:(Number(ride.y)||0)+Number(displayHeight||100)-ay*scale};
}
window.MapleForestRiderMount={sync,isMounted:()=>mounted,getPlacement,getStatus:()=>({mounted,pose:mounted?'sit':'normal',mountAction:lastMountAction,previousState})};
})();