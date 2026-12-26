/* MapleForest gameplay systems framework v1
 * Uses existing MSv113 catalog records only. It does not fabricate raw WZ mechanics.
 */
(function(){
"use strict";
var D=window.MAPLE_REBUILD_DATA;
if(!D||!D.resources){console.error("[WZ systems] MAPLE_REBUILD_DATA unavailable");return;}
var R=D.resources, skills=Array.isArray(R.skills)?R.skills:[], jobs=Array.isArray(R.jobs)?R.jobs:[], quests=Array.isArray(R.quests)?R.quests:[];
var tracked=localStorage.getItem("mf_wz_tracked_quest")||"";
var selectedJob=localStorage.getItem("mf_wz_selected_job")||"初心者";
var root=document.createElement("section");root.className="section";root.id="wzSystems";
root.innerHTML='<div class="panel"><h2>技能・職業・任務系統框架</h2><div class="notice" id="wzSysSummary">正在讀取現有資料…</div><div class="toolbar" id="wzSysTabs"><button type="button" data-view="skills">技能資料庫</button><button type="button" data-view="jobs">職業資料庫</button><button type="button" data-view="quests">任務資料庫</button><button type="button" data-view="etc">其他系統模組</button></div><div id="wzSysBody"></div><div class="status" id="wzSysStatus"></div></div>';
var nav=document.getElementById("nav"),footer=document.querySelector(".footer");
if(!nav||!footer)return;
var tab=document.createElement("button");tab.type="button";tab.dataset.tab="wzSystems";tab.textContent="技能／職業／任務";nav.appendChild(tab);
footer.parentNode.insertBefore(root,footer);
var active="skills",q="";
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function safe(v){return v===undefined||v===null||v===""?"—":String(v);}
function switchView(v){active=v;root.querySelectorAll("[data-view]").forEach(function(b){b.classList.toggle("active",b.dataset.view===v);});render();}
root.querySelector("#wzSysTabs").addEventListener("click",function(e){var b=e.target.closest("[data-view]");if(b)switchView(b.dataset.view);});
function makeSearch(placeholder){var x=el("input");x.type="search";x.placeholder=placeholder;x.value=q;x.style.cssText="min-width:160px;flex:1;background:#102019;color:white;border:1px solid #6b8067;border-radius:8px;padding:9px";x.addEventListener("input",function(){q=x.value;renderListOnly();});return x;}
function render(){
var body=root.querySelector("#wzSysBody");body.textContent="";
if(active==="skills"){
 var bar=el("div","toolbar");var search=makeSearch("搜尋技能名稱／描述");bar.appendChild(search);
 var job=el("select");job.style.cssText="min-width:140px;flex:1;background:#102019;color:white;border:1px solid #6b8067;border-radius:8px;padding:9px";
 var all=el("option");all.value="";all.textContent="全部職業";job.appendChild(all);
 jobs.forEach(function(j){var o=el("option");o.value=j.name;o.textContent=j.name;job.appendChild(o);});job.value=selectedJob==="全部職業"?"":selectedJob;
 job.addEventListener("change",function(){selectedJob=job.value||"全部職業";localStorage.setItem("mf_wz_selected_job",selectedJob);renderListOnly();});
 bar.appendChild(job);body.appendChild(bar);
 var note=el("div","notice","技能資料庫收錄現有 "+skills.length+" 筆技能資料。資料中的傷害／冷卻欄位若標示 custom，代表專案自訂平衡值，不等於原廠 WZ 技能機制。此階段先完成技能查閱與分類，尚未接入角色戰鬥施放。");body.appendChild(note);
 var list=el("div","list");list.id="wzSysList";body.appendChild(list);renderSkillList(list);
}else if(active==="jobs"){
 var search2=makeSearch("搜尋職業名稱／上級職業");body.appendChild(el("div","toolbar")).appendChild(search2);
 var note2=el("div","notice","職業資料庫收錄 "+jobs.length+" 筆既有職業節點。此頁提供職業樹資料查閱；實際轉職條件、轉職流程與技能解鎖仍需接入角色成長控制器。");body.appendChild(note2);
 var list2=el("div","list");list2.id="wzSysList";body.appendChild(list2);renderJobList(list2);
}else if(active==="quests"){
 var search3=makeSearch("搜尋任務名稱／描述");body.appendChild(el("div","toolbar")).appendChild(search3);
 var note3=el("div","notice","任務資料庫收錄 "+quests.length+" 筆現有任務記錄。標示「目錄資料」的任務目前只有來源／名稱資訊，沒有完整目標與獎勵流程；此處可查閱及追蹤，不會假裝已能接取或完成任務。");body.appendChild(note3);
 var list3=el("div","list");list3.id="wzSysList";body.appendChild(list3);renderQuestList(list3);
}else{
 var modules=[["技能系統","技能資料庫與分類","已接入資料目錄；戰鬥施放尚未接線"],["職業系統","職業節點與上級職業","已接入資料目錄；轉職流程待接線"],["任務系統","任務來源、條件、對話與獎勵欄位","現有任務資料可查閱；任務引擎待接線"],["NPC 對話","NPC 對話、選項、任務觸發","待建立執行器"],["掉落／楓幣","怪物掉落與楓幣結算","沿用既有狩獵系統，不在此重複造資料"],["商城／消耗品","購買、使用、冷卻與效果","待建立執行器"],["製作／合成","材料、配方、成功率","待建立執行器"],["成就／圖鑑","收集與里程碑","待建立執行器"]];
 var grid=el("div","list");modules.forEach(function(m){var c=el("div","item");c.appendChild(el("b",null,m[0]));c.appendChild(el("small",null,m[1]));c.appendChild(el("div","muted",m[2]));grid.appendChild(c);});body.appendChild(grid);
}
}
function renderListOnly(){var list=root.querySelector("#wzSysList");if(!list)return;if(active==="skills")renderSkillList(list);else if(active==="jobs")renderJobList(list);else if(active==="quests")renderQuestList(list);}
function renderSkillList(list){
 list.textContent="";var chosen=root.querySelector("select");var filter=chosen?chosen.value:"";
 var rows=skills.filter(function(s){var text=(safe(s.name)+" "+safe(s.description)+" "+(s.jobs||[]).join(" ")).toLowerCase();return (!q||text.includes(q.toLowerCase()))&&(!filter||(s.jobs||[]).includes(filter));});
 rows.slice(0,300).forEach(function(s){var c=el("div","item");c.appendChild(el("b",null,safe(s.name)));c.appendChild(el("small",null,"ID："+safe(s.id)+"｜職業："+((s.jobs||[]).join("、")||"未分類")));c.appendChild(el("div","muted",safe(s.description)));c.appendChild(el("small",null,"需求等級 "+safe(s.requiredLevel)+"｜最高等級 "+safe(s.maxLevel)+"｜MP "+safe(s.mpCost)+"｜冷卻 "+safe(s.cooldownMs)+"ms"));c.appendChild(el("small",null,"機制來源："+safe(s.mechanicSource||s.sourceVersion)));list.appendChild(c);});
 if(!rows.length)list.appendChild(el("div","empty-note", "沒有符合的技能。"));
}
function renderJobList(list){
 list.textContent="";var rows=jobs.filter(function(j){return !q||(safe(j.name)+" "+safe(j.parent)).toLowerCase().includes(q.toLowerCase());});
 rows.forEach(function(j){var c=el("div","item");c.appendChild(el("b",null,safe(j.name)));c.appendChild(el("small",null,"階段："+safe(j.stage)+"｜上級職業："+safe(j.parent)+"｜節點："+safe(j.jobIndex)));c.appendChild(el("small",null,"資料需求等級："+safe(j.requirements&&j.requirements.level)));list.appendChild(c);});
 if(!rows.length)list.appendChild(el("div","empty-note","沒有符合的職業。"));
}
function renderQuestList(list){
 list.textContent="";var rows=quests.filter(function(j){return !q||(safe(j.name)+" "+safe(j.description)).toLowerCase().includes(q.toLowerCase());});
 rows.forEach(function(j){var c=el("div","item");c.appendChild(el("b",null,safe(j.name)));c.appendChild(el("small",null,"ID："+safe(j.id)+"｜等級："+safe(j.lowestLevel)+"–"+safe(j.highestLevel)));c.appendChild(el("div","muted",safe(j.description)));c.appendChild(el("small",null,j.catalogOnly?"狀態：目錄資料（尚無可執行目標）":"狀態：有任務欄位資料"));var b=el("button",null,tracked===j.id?"取消追蹤":"追蹤任務");b.type="button";b.addEventListener("click",function(){tracked=tracked===j.id?"":j.id;localStorage.setItem("mf_wz_tracked_quest",tracked);renderQuestList(list);root.querySelector("#wzSysStatus").textContent=tracked?"已追蹤："+j.name:"已取消任務追蹤。";});c.appendChild(b);list.appendChild(c);});
 if(!rows.length)list.appendChild(el("div","empty-note","沒有符合的任務。"));
}
root.querySelector("#wzSysSummary").textContent="框架已載入｜技能 "+skills.length+" 筆｜職業 "+jobs.length+" 筆｜任務 "+quests.length+" 筆。這是現有專案資料的可操作查閱框架，不代表缺失的完整 WZ 原始資料已恢復。";
var originalNav=nav;
originalNav.addEventListener("click",function(e){var b=e.target.closest("[data-tab]");if(b&&b.dataset.tab==="wzSystems"){root.classList.add("active");tab.classList.add("active");switchView("skills");}});
switchView("skills");
window.MAPLE_WZ_SYSTEMS={version:"framework-1.0",skills:skills,jobs:jobs,quests:quests,trackedQuest:function(){return tracked;}};
})();