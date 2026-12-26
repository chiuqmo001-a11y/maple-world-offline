/* MapleForest map-first progression bridge v1
 * One authoritative player/monster state for map combat, XP, level, HP and MP-facing APIs.
 */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const R=window.MAPLE_REBUILD_DATA?.resources||{};
const monsters=Array.isArray(R.monsters)?R.monsters:[];
const KEY="mf_map_progression_v1";
function read(){try{const s=JSON.parse(localStorage.getItem(KEY)||"{}"),character=window.MapleForestCharacterState?.getState?.()||{};let legacy={};try{legacy=JSON.parse(localStorage.getItem("mf_active_skill_state_v1")||"{}");}catch(e){}const maxHp=Math.max(1,Number(s.maxHp??character.maxHp)||100),rawHp=Number(s.hp??character.hp),maxMp=Math.max(1,Number(s.maxMp??character.maxMp)||Number(legacy.maxMp)||100),rawMp=Number(s.mp??character.mp??legacy.mp),totalExp=Math.max(0,Number(s.totalExp??character.exp)||0);return {level:Math.max(1,Number(s.level??character.level)||1),hp:Number.isFinite(rawHp)?Math.max(0,Math.min(maxHp,rawHp)):maxHp,maxHp,mp:Number.isFinite(rawMp)?Math.max(0,Math.min(maxMp,rawMp)):maxMp,maxMp,totalExp};}catch(e){return {level:1,hp:100,maxHp:100,mp:100,maxMp:100,totalExp:0};}}
const state=read();
if(state.totalExp===0){const prior=Number(window.MapleForestRewards?.getState?.()?.exp)||0;if(prior>0)state.totalExp=prior;}
const baseLevel=Math.max(1,Number($("level")?.textContent)||1);
const baseAtk=Math.max(1,Number($("atk")?.textContent)||4);
const baseHp=100;
function save(){localStorage.setItem(KEY,JSON.stringify(state));try{window.MapleForestCharacterState?.syncVitals?.({hp:state.hp,maxHp:state.maxHp,mp:state.mp,maxMp:state.maxMp,level:state.level,exp:state.totalExp});}catch(e){console.warn("角色狀態同步失敗",e);}}
function required(level){return Math.floor(100*Math.pow(Math.max(1,level),1.35));}
function levelFromTotal(total){let lv=1,remain=Math.max(0,total);while(lv<250){const need=required(lv);if(remain<need)break;remain-=need;lv++;}return {level:lv,into:remain,need:required(lv)};}
function render(){
 const p=levelFromTotal(state.totalExp);state.level=p.level;
 const level=$("level"),exp=$("exp"),hp=$("hp");
 if(level)level.textContent=String(state.level);
 if(exp)exp.textContent=p.into+" / "+p.need;
 if(hp)hp.textContent=Math.ceil(state.hp)+" / "+state.maxHp;
 const skillMp=$("skillMP");if(skillMp)skillMp.textContent=Math.floor(state.mp)+" / "+state.maxMp;
 const atk=$("atk");if(atk)atk.textContent=String(getPlayerAttack());
 const status=$("homeStatus");if(status)status.textContent="地圖角色狀態已同步｜Lv."+state.level+"｜EXP "+p.into+"/"+p.need+"｜HP "+Math.ceil(state.hp)+"/"+state.maxHp;
 save();
}
function getMonster(id){
 const raw=String(id??"");
 return monsters.find(m=>String(m.id)===raw)||monsters.find(m=>String(m.sourceId)===raw)||monsters.find(m=>String(m.id).endsWith("-"+raw))||(window.MAPLE_WZ_GAMEPLAY_DATA?.monsters||[]).find(m=>String(m.id)===raw)||null;
}
function equipmentTotals(){try{return window.MapleForestEquipment?.getTotals?.()||{atk:0,def:0,str:0,dex:0};}catch(e){return {atk:0,def:0,str:0,dex:0};}}
function getPlayerAttack(){try{const actual=window.MapleForestCharacterState?.getAttack?.();if(Number.isFinite(Number(actual)))return Math.max(1,Number(actual));}catch(e){}const e=equipmentTotals();return Math.max(1,baseAtk+(Number(e.atk)||0)+Math.floor((Number(e.str)||0)*.25));}
function getPlayerDefense(){try{const actual=window.MapleForestCharacterState?.getDefense?.();if(Number.isFinite(Number(actual)))return Math.max(0,Number(actual));}catch(e){}return Math.max(0,Number(equipmentTotals().def)||0);}
function getPlayerDexterity(){const e=equipmentTotals();return Math.max(0,Number(e.dex)||0);}
function getPlayerAccuracy(){const lv=state.level,dex=getPlayerDexterity();return Math.max(1,Math.floor(lv*3+dex*0.8+10));}
function getPlayerAvoid(){const lv=state.level,dex=getPlayerDexterity();return Math.max(1,Math.floor(lv*1.5+dex*0.5));}
function hit(id,currentHp,overrideDamage){
 const m=getMonster(id);if(!m)return {ok:false,message:"找不到怪物資料："+id};
 const hp=Math.max(0,Number(currentHp)||Number(m.hp)||1),level=Math.max(1,Number(m.level)||1);
 const accuracy=getPlayerAccuracy(),evasion=Math.max(0,Number(m.eva)||0);
 const hitRate=Math.max(5,Math.min(95,Math.floor(100*(accuracy+1)/(accuracy+evasion+1))-(level-state.level>0?Math.min(35,(level-state.level)*2):0)));
 if(Math.random()*100>=hitRate)return {ok:false,missed:true,message:"攻擊未命中｜命中率 "+hitRate+"%",hitRate,id:String(m.id),name:m.name||String(id),hp,maxHp:Math.max(1,Number(m.hp)||hp)};
 const attack=Math.max(1,Number(overrideDamage)||getPlayerAttack());
 const defense=Math.max(0,Number(m.def)||0);
 const variance=0.9+Math.random()*0.2;
 const damage=Math.max(1,Math.floor(Math.max(1,attack-defense*0.5)*variance));
 const next=Math.max(0,hp-damage),killed=next<=0;
 return {ok:true,id:String(m.id),name:m.name||String(id),damage,hp:next,maxHp:Math.max(1,Number(m.hp)||hp),killed,hitRate,exp:Math.max(0,Number(m.exp)||0),gold:Math.max(1,Math.floor((Number(m.level)||1)*1.5+Math.random()*Math.max(1,Number(m.level)||1)))};
}
function getPlayerVitals(){return {hp:state.hp,maxHp:state.maxHp,mp:state.mp,maxMp:state.maxMp,level:state.level};}
function spendMp(amount){const cost=Math.max(0,Math.floor(Number(amount)||0));if(state.mp<cost)return {ok:false,message:"MP 不足",mp:state.mp,maxMp:state.maxMp};state.mp=Math.max(0,state.mp-cost);render();return {ok:true,spent:cost,mp:state.mp,maxMp:state.maxMp};}
function restoreMp(amount){const n=Math.max(0,Math.floor(Number(amount)||0)),before=state.mp;state.mp=Math.min(state.maxMp,state.mp+n);render();return {ok:state.mp>before,restored:state.mp-before,mp:state.mp,maxMp:state.maxMp};}
let playerInvulnerable=false;
function setInvulnerable(value){playerInvulnerable=!!value;return playerInvulnerable;}
function isInvulnerable(){return playerInvulnerable;}
function receiveDamage(amount,source){const before=state.hp,requested=Math.max(0,Math.floor(Number(amount)||0));if(playerInvulnerable)return {ok:false,damage:0,hp:state.hp,maxHp:state.maxHp,dead:false,invulnerable:true,source:String(source||"傷害")};state.hp=Math.max(0,state.hp-requested);const damage=before-state.hp;render();return {ok:damage>0,damage,hp:state.hp,maxHp:state.maxHp,dead:state.hp<=0,source:String(source||"傷害")};}
function receiveMonsterAttack(id){
 const m=getMonster(id);if(!m)return {ok:false,message:"找不到怪物攻擊資料："+id};
 const level=Math.max(1,Number(m.level)||1),accuracy=Math.max(1,Number(m.acc)||1),avoid=getPlayerAvoid();
 const hitRate=Math.max(5,Math.min(95,Math.floor(100*(accuracy+1)/(accuracy+avoid+1))-(state.level-level>0?Math.min(25,(state.level-level)):0)));
 if(Math.random()*100>=hitRate)return {ok:false,missed:true,damage:0,hp:state.hp,maxHp:state.maxHp,dead:false,hitRate,source:"怪物攻擊"};
 const raw=Math.max(1,Number(m.atk)||5),def=getPlayerDefense();
 const damage=Math.max(1,Math.floor(Math.max(1,raw-def*0.5)*(0.9+Math.random()*0.2)));
 return {...receiveDamage(damage,"怪物攻擊"),hitRate};
}
function receiveFallDamage(amount=10){return receiveDamage(amount,"跌落");}
function healPlayer(amount){const before=state.hp;state.hp=Math.min(state.maxHp,state.hp+Math.max(0,Number(amount)||0));render();return {ok:state.hp>before,healed:state.hp-before,hp:state.hp,maxHp:state.maxHp};}
function respawnPlayer(){state.hp=state.maxHp;render();return {ok:true,hp:state.hp,maxHp:state.maxHp};}
function gainExp(amount,source){
 const n=Math.max(0,Math.floor(Number(amount)||0));if(!n)return;
 const before=state.level;state.totalExp+=n;render();
 if(state.level>before){state.hp=state.maxHp;render();window.dispatchEvent(new CustomEvent("mapleforest:level-up",{detail:{level:state.level,previousLevel:before,exp:n,source:String(source||"地圖狩獵")}}));}
}
function bindRewards(){
 const api=window.MapleForestRewards;if(!api||api.__mapProgressionBound)return false;
 const original=api.addExp;
 api.addExp=function(amount,source){const result=original.call(this,amount,source);gainExp(amount,source);return result;};
 for(const name of ["addGold","addItem","removeItem","spendGold","grant","useItem","refresh"]){const fn=api[name];if(typeof fn!=="function"||fn.__mapProgressionWrapped)continue;const wrapped=function(...args){const result=fn.apply(this,args);render();return result;};wrapped.__mapProgressionWrapped=true;api[name]=wrapped;}
 api.__mapProgressionBound=true;
 const inv=window.MapleForestInventory;if(inv&&!inv.__mapProgressionBound){for(const name of ["addItem","removeItem","useItem"]){const fn=inv[name];if(typeof fn!=="function")continue;inv[name]=function(...args){const result=fn.apply(this,args);render();return result;};}inv.__mapProgressionBound=true;}
 return true;
}
window.MapleForestMapCombat={getMonster,hit,getPlayerAttack,getPlayerVitals,spendMp,restoreMp,receiveDamage,receiveMonsterAttack,receiveFallDamage,healPlayer,respawnPlayer,setInvulnerable,isInvulnerable};
window.MapleForestMapProgression={getState:()=>JSON.parse(JSON.stringify(state)),gainExp,refresh:render,requiredExp:required};
if(!bindRewards()){
 const timer=setInterval(()=>{if(bindRewards()){clearInterval(timer);}},100);
}
window.addEventListener("mapleforest:quest-reward-granted",e=>{const n=Math.max(0,Number(e.detail?.exp)||0);if(n)gainExp(n,"任務獎勵");});
window.addEventListener("mapleforest:equipment-changed",render);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render);else render();
})();