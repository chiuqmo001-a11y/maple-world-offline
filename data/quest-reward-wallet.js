/* MapleForest shared system-item wallet v1.1 */
(function(){
"use strict";
const R=window.MAPLE_REBUILD_DATA?.resources||{},items=Array.isArray(R.items)?R.items:[],KEY='mf_quest_reward_wallet_v1';
const $=id=>document.getElementById(id);
function read(){try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');return {exp:Math.max(0,Number(s.exp)||0),gold:Math.max(0,Number(s.gold)||0),spentGold:Math.max(0,Number(s.spentGold)||0),items:Array.isArray(s.items)?s.items:[],claimed:Array.isArray(s.claimed)?s.claimed:[],log:Array.isArray(s.log)?s.log:[]};}catch(e){return {exp:0,gold:0,spentGold:0,items:[],claimed:[],log:[]};}}
const state=read();
const baseExp=Math.max(0,Number($('exp')?.textContent)||0),baseGold=Math.max(0,Number($('gold')?.textContent)||0);
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function findItem(id){return items.find(x=>String(x.id)===String(id))||items.find(x=>String(x.sourceId)===String(id))||null;}
function addItem(itemId,amount=1,sourceName='系統取得'){const item=findItem(itemId);if(!item)return {ok:false,message:'找不到對應道具：'+itemId};const key=String(item.id),n=Math.max(1,Math.floor(Number(amount)||1));let owned=state.items.find(x=>String(x.itemId)===key);if(owned)owned.amount=Math.max(0,Number(owned.amount)||0)+n;else{owned={itemId:key,sourceItemId:item.sourceId??null,name:item.name||key,amount:n,questName:String(sourceName)};state.items.push(owned);}save();render();return {ok:true,itemId:key,name:owned.name,amount:n};}
function addItems(entries,sourceName='系統批次取得'){
 const rows=Array.isArray(entries)?entries:[];let added=0,skipped=0;
 for(const row of rows){
  const item=findItem(row?.itemId??row?.id);if(!item){skipped++;continue;}
  const key=String(item.id),n=Math.max(1,Math.floor(Number(row?.amount)||1));
  let owned=state.items.find(x=>String(x.itemId)===key);
  if(owned)owned.amount=Math.max(0,Number(owned.amount)||0)+n;
  else{owned={itemId:key,sourceItemId:item.sourceId??null,name:item.name||key,amount:n,questName:String(sourceName)};state.items.push(owned);}
  added++;
 }
 if(added){save();}
 return {ok:added>0,added,skipped};
}
function removeItem(itemId,amount=1){const key=String(findItem(itemId)?.id||itemId),owned=state.items.find(x=>String(x.itemId)===key),n=Math.max(1,Math.floor(Number(amount)||1));if(!owned||Number(owned.amount)<n)return {ok:false,message:'道具數量不足'};owned.amount-=n;if(owned.amount<=0)state.items=state.items.filter(x=>x!==owned);save();render();return {ok:true,message:'已移除道具'};}
function addExp(amount,source='系統'){const n=Math.max(0,Math.floor(Number(amount)||0));state.exp+=n;state.log.push({type:'exp',amount:n,source:String(source),at:Date.now()});save();render();return {ok:true,amount:n,total:state.exp};}
function addGold(amount,source='系統'){const n=Math.max(0,Math.floor(Number(amount)||0));state.gold+=n;state.log.push({type:'gold',amount:n,source:String(source),at:Date.now()});save();render();return {ok:true,amount:n,total:state.gold};}
function spendGold(amount){const n=Math.max(0,Math.floor(Number(amount)||0)),total=Math.max(0,baseGold+state.gold-state.spentGold);if(total<n)return {ok:false,message:'楓幣餘額不足',total};state.spentGold+=n;save();render();return {ok:true,spent:n,total:Math.max(0,total-n)};}
function sourceNumber(q,patterns){const t=String(q.description||'')+' '+String(q.name||'');for(const re of patterns){const m=t.match(re);if(m)return Math.max(0,Number(m[1])||0);}return 0;}
function useItem(itemId){const item=findItem(itemId),key=String(item?.id||itemId),owned=state.items.find(x=>String(x.itemId)===key);if(!owned||owned.amount<=0)return {ok:false,message:'道具數量不足'};if(!item||item.type!=='consumable')return {ok:false,message:'此道具目前不能直接使用'};const hp=Math.max(0,Number(item.healHp)||0),mp=Math.max(0,Number(item.healMp)||0);if(mp>0){const r=window.MapleForestSkills?.restoreMP?.(mp);if(!r?.ok)return {ok:false,message:'MP 已滿或技能系統尚未就緒，未扣除道具'};}if(hp>0){const heal=window.MapleForestMapCombat?.healPlayer?.(hp);if(!heal?.ok)return {ok:false,message:'HP 藥水尚未接上地圖戰鬥生命值，未扣除道具'};}return removeItem(key,1);}
function grant(q){const id=String(q?.id||'');if(!id)return {ok:false,message:'任務 ID 不存在'};if(state.claimed.includes(id))return {ok:false,message:'此任務獎勵已領取'};const exp=sourceNumber(q,[/(?:經驗值|EXP|經驗)\s*\+\s*(\d+)/i]),gold=sourceNumber(q,[/(?:楓幣|金幣|mesos?)\s*\+\s*(\d+)/i]);const awarded=[];for(const raw of (Array.isArray(q.sourceRewards)?q.sourceRewards:[])){const sourceId=Number(raw.sourceItemId);if(!sourceId)continue;const result=addItem(sourceId,raw.amount||1,q.name||id);if(result.ok)awarded.push({itemId:result.itemId,name:result.name,amount:result.amount});}state.exp+=exp;state.gold+=gold;state.claimed.push(id);state.log.push({type:'quest',questId:id,questName:q.name||id,exp,gold,items:awarded,at:Date.now()});save();render();window.dispatchEvent(new CustomEvent('mapleforest:quest-reward-granted',{detail:{questId:id,exp,gold,items:awarded}}));return {ok:true,exp,gold,items:awarded};}
function render(){const expEl=$('exp'),goldEl=$('gold');if(expEl)expEl.textContent=String(baseExp+state.exp);if(goldEl)goldEl.textContent=String(Math.max(0,baseGold+state.gold-state.spentGold));const bag=$('bag');if(!bag)return;let panel=$('questRewardBag');if(!panel){panel=document.createElement('div');panel.id='questRewardBag';panel.className='panel';panel.innerHTML='<h3>系統道具收納</h3><div class="muted">任務獎勵及後續系統發放的道具會集中顯示於此；尚未取代正式裝備背包。</div><div id="questRewardStats" class="stats"></div><div id="questRewardItems" class="list"></div><div id="questRewardStatus" class="status"></div>';bag.appendChild(panel);}const stats=$('questRewardStats'),list=$('questRewardItems');if(!stats||!list)return;stats.textContent='';const a=document.createElement('span');a.className='stat';a.textContent='系統 EXP：'+state.exp;const b=document.createElement('span');b.className='stat';b.textContent='系統楓幣：'+state.gold;const d=document.createElement('span');d.className='stat';d.textContent='道具種類：'+state.items.length;stats.append(a,b,d);list.textContent='';if(!state.items.length){list.textContent='尚無系統道具。';return;}for(const it of state.items){const row=document.createElement('div');row.className='item';const name=document.createElement('b');name.textContent=it.name;const meta=document.createElement('small');meta.textContent='數量：'+it.amount+'｜來源：'+it.questName;row.append(name,meta);const data=findItem(it.itemId);if(data?.type==='consumable'){const use=document.createElement('button');use.type='button';use.textContent='使用';use.addEventListener('click',()=>{const result=useItem(it.itemId);const note=$('questRewardStatus');if(note)note.textContent=result.message||'已使用';});row.appendChild(use);}list.appendChild(row);}}
window.MapleForestRewards={grant,useItem,addItem,removeItem,addExp,addGold,spendGold,getState:()=>JSON.parse(JSON.stringify(state)),refresh:render};
window.MapleForestInventory={addItem,addItems,removeItem,useItem,getItem:id=>{const item=findItem(id),owned=state.items.find(x=>String(x.itemId)===String(item?.id||id));return owned?JSON.parse(JSON.stringify(owned)):null;},getItems:()=>JSON.parse(JSON.stringify(state.items))};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
