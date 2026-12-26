/* MapleForest Zakum encounter core.
 * This module delegates damage calculation and rewards to the existing MapleForestMapCombat
 * and mapleforest:monster-defeated event pipeline. It does not create normal mob instances.
 */
(function(root){
 'use strict';
 const BODY=8800002, ARMS=[8800003,8800004,8800005,8800006,8800007,8800008,8800009,8800010];
 let active=false, selected=null, state=new Map(), notice='殘暴炎魔尚未進入戰鬥',nextAttackAt=0,attackCycle=0;
 const renderer=()=>root.MapleForestZakumWorldBoss;
 const combat=()=>root.MapleForestMapCombat;
 function record(id){try{return combat()?.getMonster?.(String(id))||combat()?.getMonster?.(id)||null;}catch(e){return null;}}
 function reset(){
  state.clear();
  for(const id of [BODY,...ARMS]){
   const m=record(id),hp=Math.max(1,Number(m?.hp)||1);
   state.set(id,{id,hp,maxHp:hp,name:m?.name||('怪物 '+id),dead:false,rewarded:false});
  }
  selected=null;notice='殘暴炎魔出現！先破壞八隻手臂。';nextAttackAt=performance.now()+2600;attackCycle=0;
 }
 function armsDown(){return ARMS.every(id=>state.get(id)?.dead);}
 function targetable(id){return id===BODY?armsDown():ARMS.includes(id)&&!state.get(id)?.dead;}
 function status(){
  const parts=[...state.values()].map(v=>({...v,targetable:targetable(v.id)}));
  return {active,selected,notice,armsDown:armsDown(),parts};
 }
 function select(id){
  id=Number(id);if(!active||!targetable(id))return false;
  selected=id;notice=state.get(id).name+'｜已選取';return true;
 }
 function selectAt(wx,wy,now){
  const id=renderer()?.hitTest?.(wx,wy,now);
  if(id&&select(id))return id;
  return null;
 }
 function hit(id,overrideDamage,sourceName){
  id=Number(id);
  if(!active)return {ok:false,message:'殘暴炎魔尚未啟動。'};
  if(!targetable(id))return {ok:false,message:id===BODY?'必須先擊破八隻手臂才能攻擊本體。':'這隻手臂已被擊破。'};
  const part=state.get(id),bridge=combat();
  // Zakum test encounter guarantees at least 9,999 damage per player hit.
  const playerAttack=Math.max(0,Number(bridge?.getPlayerAttack?.())||0);
  const damage=Math.max(9999,playerAttack,Math.floor(Number(overrideDamage)||0));
  let result=null;
  try{result=bridge?.hit?.(String(id),part.hp,damage)||null;}catch(e){return {ok:false,message:'炎魔傷害結算失敗。',error:String(e)};}
  if(!result?.ok)return {ok:false,message:'現有戰鬥系統無法結算此部位傷害。'};
  part.hp=Math.max(0,Number(result.hp)||0);
  part.maxHp=Math.max(1,Number(result.maxHp)||part.maxHp);
  if(part.hp<=0||result.killed){
   part.hp=0;part.dead=true;
   renderer()?.setPartAction?.(id,'die1',performance.now(),false);
   if(!part.rewarded){
    part.rewarded=true;
    // Use the same defeated event as ordinary map monsters so existing EXP/drop handlers remain authoritative.
    root.dispatchEvent(new CustomEvent('mapleforest:monster-defeated',{detail:{mobId:String(id),name:part.name,exp:Number(result.exp)||0,gold:Number(result.gold)||0,source:'zakum'} }));
   }
   if(id===BODY){notice='殘暴炎魔已被擊敗！';active=false;selected=null;renderer()?.despawn?.();}
   else notice=part.name+' 已被擊破！'+(armsDown()?' 八隻手臂全數破壞，可以攻擊本體。':'');
   return {ok:true,id,damage:Number(result.damage)||0,hp:0,maxHp:part.maxHp,killed:true,exp:Number(result.exp)||0,gold:Number(result.gold)||0,armsDown:armsDown()};
  }
  renderer()?.setPartAction?.(id,'hit1',performance.now(),false);
  notice=(sourceName||'攻擊')+' 對 '+part.name+' 造成 '+(Number(result.damage)||0)+' 傷害';
  return {ok:true,id,damage:Number(result.damage)||0,hp:part.hp,maxHp:part.maxHp,killed:false,armsDown:armsDown()};
 }
 function start(opts){
  if(!renderer())return Promise.resolve(false);
  const ready=root.MapleForestZakumWorldBossReady||Promise.resolve(false);
  return Promise.resolve(ready).then(ok=>{
   if(!ok)return false;reset();active=true;renderer().spawn(opts||{x:0,y:-210,scale:.72});return true;
  });
 }
 function updateAI(now,playerProtected){
  if(!active)return null;
  const t=Number(now)||performance.now();
  if(t<nextAttackAt)return null;
  nextAttackAt=t+3200;
  const bodyActions=['attack1','skill1','attack2','skill2','attack3','skill3'];
  const bodyAction=bodyActions[attackCycle%bodyActions.length];
  renderer()?.setPartAction?.(BODY,bodyAction,t,false);
  for(const id of ARMS){
   if(state.get(id)?.dead)continue;
   const action=(id===8800005||id===8800007||id===8800008)?'skill1':'attack1';
   renderer()?.setPartAction?.(id,action,t,false);
  }
  attackCycle++;
  let hit=null;
  if(!playerProtected){
   try{hit=combat()?.receiveMonsterAttack?.(String(BODY))||null;}catch(e){notice='殘暴炎魔攻擊結算失敗：'+String(e);}
   if(hit?.ok)notice='殘暴炎魔發動攻擊！玩家 HP -'+hit.damage+'（'+hit.hp+'/'+hit.maxHp+'）';
   else notice='殘暴炎魔發動攻擊！';
  }else notice='殘暴炎魔攻擊動畫播放中｜玩家無敵保護';
  return hit;
 }
 function stop(){active=false;selected=null;renderer()?.despawn?.();}
 root.MapleForestZakumEncounter={start,stop,reset,select,selectAt,hit,status,updateAI,getSelected:()=>selected,isActive:()=>active,armsDown};
})(typeof window!=='undefined'?window:globalThis);
