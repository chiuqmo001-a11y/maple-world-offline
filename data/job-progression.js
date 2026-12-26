/* MapleForest job advancement system v1 */
(function(){
"use strict";
const D=window.MAPLE_REBUILD_DATA,jobs=Array.isArray(D?.resources?.jobs)?D.resources.jobs:[];
if(!jobs.length){console.error('[轉職系統] 職業資料未載入');return;}
const $=id=>document.getElementById(id),key='mf_job_progress_v1';
function read(){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch(e){return {}}}
let state=read();
state.job=String(state.job||localStorage.getItem('mf_wz_selected_job')||'初心者');
state.kills=Math.max(0,Number(state.kills)||0);state.history=Array.isArray(state.history)?state.history:[];
function persist(){localStorage.setItem(key,JSON.stringify(state));localStorage.setItem('mf_wz_selected_job',state.job);}
function level(){return Math.max(1,Number($('level')?.textContent)||1)}
function current(){return jobs.find(j=>j.name===state.job)||jobs[0]}
function candidates(){return jobs.filter(j=>j.name!==state.job&&String(j.requirements?.from||j.parent)===state.job).sort((a,b)=>(a.stage-b.stage)||(a.jobIndex-b.jobIndex))}
function render(){
 const nav=$('nav'),footer=document.querySelector('.footer');if(!nav||!footer)return;
 if(!$('jobSystemTab')){const b=document.createElement('button');b.id='jobSystemTab';b.type='button';b.dataset.tab='jobSystem';b.textContent='職業／轉職';nav.appendChild(b);}
 if(!$('jobSystem')){const sec=document.createElement('section');sec.id='jobSystem';sec.className='section';sec.innerHTML='<div class="panel"><h2>職業進階與轉職</h2><div class="stats"><div class="stat">目前職業　<b id="jobCurrent">初心者</b></div><div class="stat">角色等級　<b id="jobLevel">1</b></div><div class="stat">本職業擊殺數　<b id="jobKills">0</b></div><div class="stat">職業階級　<b id="jobStage">0</b></div></div><div class="notice">轉職依職業路線、角色等級與目前職業累積擊殺數判定。完成轉職後，擊殺數重新累計；技能系統會同步切換可學習技能。轉職條件為本專案設計值。</div><h3>可進行的轉職</h3><div id="jobChoices" class="list"></div><div id="jobStatus" class="status">累積狩獵怪物以完成轉職試煉。</div><h3>轉職紀錄</h3><div id="jobHistory" class="notice">尚無轉職紀錄。</div></div>';footer.parentNode.insertBefore(sec,footer);}
 const c=current(),reqList=candidates();$('jobCurrent').textContent=state.job;$('jobLevel').textContent=level();$('jobKills').textContent=state.kills;$('jobStage').textContent=c.stage||0;
 const host=$('jobChoices');host.textContent='';
 if(!reqList.length){const n=document.createElement('div');n.className='empty-note';n.textContent='目前職業已到資料中的最高階，或尚無下一階職業資料。';host.appendChild(n);}
 reqList.forEach(j=>{const r=j.requirements||{},needLv=Math.max(1,Number(r.level)||1),needKills=Math.max(0,Number(r.killCount)||0),ok=level()>=needLv&&state.kills>=needKills;const card=document.createElement('div');card.className='item';const title=document.createElement('b');title.textContent=j.name+'（第 '+j.stage+' 階）';const meta=document.createElement('small');meta.textContent='需求等級 '+needLv+'｜試煉擊殺 '+state.kills+'/'+needKills+'｜前置職業 '+(r.from||j.parent);const desc=document.createElement('div');desc.className='muted';desc.textContent=r.taskTitle||j.name+'轉職試煉';const btn=document.createElement('button');btn.type='button';btn.disabled=!ok;btn.textContent=ok?'完成轉職':'條件尚未達成';btn.addEventListener('click',()=>{if(level()<needLv||state.kills<needKills)return;const from=state.job;state.history.push({from,to:j.name,level:level(),kills:state.kills,at:Date.now()});state.job=j.name;state.kills=0;persist();window.dispatchEvent(new CustomEvent('mapleforest:job-changed',{detail:{job:state.job,from}}));$('jobStatus').textContent='轉職成功：'+from+' → '+state.job+'。技能清單已同步。';render();});card.append(title,meta,desc,btn);host.appendChild(card);});
 const hist=$('jobHistory');if(hist)hist.textContent=state.history.length?state.history.slice(-12).reverse().map(h=>h.from+' → '+h.to+'（Lv.'+h.level+'）').join('　／　'):'尚無轉職紀錄。';
}
window.addEventListener('mapleforest:monster-defeated',()=>{state.kills++;persist();render();});
const tab=$('jobSystemTab');if(tab)tab.addEventListener('click',()=>{const sec=$('jobSystem');sec.classList.add('active');document.querySelectorAll('.section').forEach(s=>{if(s!==sec)s.classList.remove('active')});document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b===tab));render();});
document.querySelectorAll('#nav button[data-tab]').forEach(b=>{if(b.id==='jobSystemTab')return;b.addEventListener('click',()=>{$('jobSystem')?.classList.remove('active')})});
window.addEventListener('mapleforest:job-changed',e=>{state.job=String(e.detail?.job||state.job);persist();render();});
persist();render();window.MapleForestJobs={getState:()=>JSON.parse(JSON.stringify(state)),getCandidates:candidates};
})();