/* MapleForest active skill progression v1 */
(function(){
"use strict";
const D=window.MAPLE_REBUILD_DATA,skills=Array.isArray(D?.resources?.skills)?D.resources.skills:[];
if(!skills.length){console.error("[技能系統] 技能資料未載入");return;}
const $=id=>document.getElementById(id);
const key="mf_active_skill_state_v1";
function read(){try{return JSON.parse(localStorage.getItem(key)||"{}");}catch(e){return {};}}
let state=read();
state.learned=state.learned&&typeof state.learned==="object"?state.learned:{};
state.mp=Number.isFinite(Number(state.mp))?Number(state.mp):100;
state.maxMp=Number.isFinite(Number(state.maxMp))?Number(state.maxMp):100;
state.selected=String(state.selected||"");
state.job=String(state.job||localStorage.getItem("mf_wz_selected_job")||"初心者");
function persist(){localStorage.setItem(key,JSON.stringify(state));}
function liveVitals(){try{return window.MapleForestMapCombat?.getPlayerVitals?.()||null;}catch(e){return null;}}
function currentMp(){const v=liveVitals();return v&&Number.isFinite(Number(v.mp))?Math.max(0,Number(v.mp)):state.mp;}
function currentMaxMp(){const v=liveVitals();return v&&Number.isFinite(Number(v.maxMp))?Math.max(1,Number(v.maxMp)):state.maxMp;}
function level(){return Math.max(1,Number($("level")?.textContent)||1);}
function totalSP(){return level();}
function usedSP(){return Object.values(state.learned).reduce((n,v)=>n+Math.max(0,Number(v)||0),0);}
function skillById(id){return skills.find(s=>String(s.id)===String(id));}
function eligible(s){return !Array.isArray(s.jobs)||!s.jobs.length||s.jobs.includes(state.job)||s.jobs.includes("all");}
function panel(){
 const nav=$("nav");
 if(nav&&!$("skillSystemTab")){const b=document.createElement("button");b.id="skillSystemTab";b.type="button";b.dataset.tab="skillSystem";b.textContent="技能系統";nav.appendChild(b);}
 if(!$("skillSystem")){
  const sec=document.createElement("section");sec.id="skillSystem";sec.className="section";
  sec.innerHTML='<div class="panel"><h2>技能學習與施放</h2><div class="stats"><div class="stat">技能點數　<b id="skillSP">0</b></div><div class="stat">魔力 MP　<b id="skillMP">100 / 100</b></div><div class="stat">目前職業　<b id="skillJobLabel">初心者</b></div></div><div class="toolbar"><label for="skillJob">職業</label><select id="skillJob"></select><input id="skillSearch" placeholder="搜尋技能名稱／描述"></div><div class="notice">技能點數依目前角色等級計算（每級 1 點，初始 1 點）。學習與 MP 會保存在本機。現有技能中標示 custom 的傷害數值屬專案自訂平衡，並非原廠 WZ 原始公式。</div><div class="layout"><div class="panel"><h3>技能清單</h3><div id="skillList" class="list"></div></div><div class="panel"><h3>快捷技能</h3><div id="skillSelected" class="notice">尚未設定快捷技能。</div><div class="toolbar"><button id="skillCast" type="button" disabled>施放技能（地圖）</button><button id="skillClear" type="button">解除快捷</button></div><div id="skillStatus" class="status">先學習技能，再設定快捷技能。</div></div></div></div>';
  const lastSection=document.querySelector(".section:last-of-type");if(lastSection?.parentNode)lastSection.parentNode.insertBefore(sec,lastSection.nextSibling);else (document.querySelector("main")||document.body).appendChild(sec);
 }
}
function render(){
 const sp=$("skillSP"),mp=$("skillMP"),jobLabel=$("skillJobLabel"),job=$("skillJob"),list=$("skillList");
 if(!list)return;
 const earned=totalSP(),spent=usedSP();
 if(sp)sp.textContent=Math.max(0,earned-spent)+" / "+earned;
 if(mp)mp.textContent=Math.floor(currentMp())+" / "+currentMaxMp();
 if(jobLabel)jobLabel.textContent=state.job;
 if(job&&job.options.length===0){
  (D.resources.jobs||[]).forEach(j=>{const o=document.createElement("option");o.value=j.name;o.textContent=j.name;job.appendChild(o);});
  job.value=state.job;job.disabled=true;
 }
 const term=($("skillSearch")?.value||"").trim().toLowerCase();
 list.textContent="";
 const rows=skills.filter(s=>eligible(s)&&(!term||(String(s.name)+" "+String(s.description||"")).toLowerCase().includes(term)));
 rows.slice(0,160).forEach(s=>{
  const lv=Math.max(0,Number(state.learned[s.id])||0),max=Math.max(1,Number(s.maxLevel)||1),canLearn=lv<max&&spent<earned&&level()>=(Number(s.requiredLevel)||1);
  const c=document.createElement("div");c.className="item";
  const title=document.createElement("b");title.textContent=s.name||s.id;c.appendChild(title);
  const meta=document.createElement("small");meta.textContent="Lv."+lv+"/"+max+"｜需求等級 "+(s.requiredLevel||1)+"｜MP "+(s.mpCost||0)+"｜冷卻 "+(s.cooldownMs||0)+"ms";c.appendChild(meta);
  const desc=document.createElement("div");desc.className="muted";desc.textContent=s.description||"無技能描述";c.appendChild(desc);
  const actions=document.createElement("div");actions.className="toolbar";
  const learn=document.createElement("button");learn.type="button";learn.textContent=lv>=max?"已滿級":(canLearn?"學習／升級":"點數或等級不足");learn.disabled=!canLearn;learn.addEventListener("click",()=>{state.learned[s.id]=lv+1;persist();render();$("skillStatus").textContent="已學習 "+s.name+" Lv."+state.learned[s.id];});
  const assign=document.createElement("button");assign.type="button";assign.textContent=state.selected===s.id?"目前快捷技能":"設為快捷技能";assign.disabled=lv<=0;assign.addEventListener("click",()=>{state.selected=s.id;persist();render();$("skillStatus").textContent="快捷技能已設定："+s.name;});
  actions.append(learn,assign);c.appendChild(actions);list.appendChild(c);
 });
 if(!rows.length){const n=document.createElement("div");n.className="empty-note";n.textContent="沒有符合目前職業的技能。";list.appendChild(n);}
 const selected=skillById(state.selected),lv=selected?Number(state.learned[selected.id])||0:0;
 $("skillSelected").textContent=selected&&lv?selected.name+" Lv."+lv+"｜MP "+(selected.mpCost||0)+"｜冷卻 "+(selected.cooldownMs||0)+"ms":"尚未設定快捷技能。";
 $("skillCast").disabled=!selected||lv<=0||currentMp()<Math.max(0,Number(selected.mpCost)||0);
}
function cast(){
 const s=skillById(state.selected),lv=s?Number(state.learned[s.id])||0:0;
 if(!s||lv<=0){$("skillStatus").textContent="請先學習並設定快捷技能。";return;}
 const cost=Math.max(0,Number(s.mpCost)||0),cooldown=Math.max(0,Number(s.cooldownMs)||0),now=Date.now();
 if(currentMp()<cost){$("skillStatus").textContent="MP 不足，等待自然恢復。";return;}
 if(now-(Number(state.lastCast)||0)<cooldown){$("skillStatus").textContent="技能冷卻中。";return;}
 const mpResult=window.MapleForestMapCombat?.spendMp?.(cost);if(mpResult&&!mpResult.ok){$("skillStatus").textContent=mpResult.message||"MP 不足。";return;}if(!mpResult)state.mp=Math.max(0,state.mp-cost);state.lastCast=now;persist();render();
 const detail={skillId:s.id,name:s.name,level:lv,mpCost:cost,cooldownMs:cooldown,statScale:Number(s.statScale)||1,damagePerLevel:Number(s.damagePerLevel)||0,damageType:s.damageType||"physical",target:s.target||"enemy"};
 const event=new CustomEvent("mapleforest:cast-skill",{detail});
 window.dispatchEvent(event);
 if(detail.result&&detail.result.ok){$("skillStatus").textContent=s.name+" 施放成功，造成 "+detail.result.damage+" 傷害。";}
 else{$("skillStatus").textContent=s.name+" 已消耗 "+cost+" MP；"+(detail.result?.message||"請切換至地圖並確認附近有怪物。");}
}
panel();
window.addEventListener("mapleforest:level-up",()=>{render();});
window.addEventListener("mapleforest:job-changed",e=>{state.job=String(e.detail?.job||state.job);localStorage.setItem("mf_wz_selected_job",state.job);persist();const j=$("skillJob");if(j)j.value=state.job;render();});
$("skillSearch").addEventListener("input",render);
$("skillCast").addEventListener("click",cast);
$("skillClear").addEventListener("click",()=>{state.selected="";persist();render();$("skillStatus").textContent="已解除快捷技能。";});
const tab=$("skillSystemTab"),section=$("skillSystem");
tab.addEventListener("click",()=>{section.classList.add("active");document.querySelectorAll(".section").forEach(s=>{if(s!==section)s.classList.remove("active");});document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("active",b===tab));render();});
document.querySelectorAll("#nav button[data-tab]").forEach(b=>{if(b===tab)return;b.addEventListener("click",()=>{section.classList.remove("active");});});
setInterval(()=>{const api=window.MapleForestMapCombat;if(typeof api?.restoreMp==="function")api.restoreMp(1);else if(state.mp<state.maxMp){state.mp=Math.min(state.maxMp,state.mp+1);persist();}const m=$("skillMP");if(m)m.textContent=Math.floor(currentMp())+" / "+currentMaxMp();const selected=skillById(state.selected),button=$("skillCast");if(button)button.disabled=!selected||(Number(state.learned[state.selected])||0)<=0||currentMp()<(Number(selected?.mpCost)||0);},1000);
render();
function restoreMP(amount){const api=window.MapleForestMapCombat;if(typeof api?.restoreMp==="function")return api.restoreMp(amount);const n=Math.max(0,Number(amount)||0),before=state.mp;state.mp=Math.min(state.maxMp,state.mp+n);persist();render();return {ok:state.mp>before,restored:state.mp-before,mp:state.mp,maxMp:state.maxMp};}
window.MapleForestSkills={getState:()=>({...JSON.parse(JSON.stringify(state)),mp:currentMp(),maxMp:currentMaxMp()}),cast:cast,restoreMP:restoreMP};
})();