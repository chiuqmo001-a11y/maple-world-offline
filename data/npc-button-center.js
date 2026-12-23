/* MapleForest button-only NPC service center v1.0 */
(function(){
"use strict";
const R=window.MAPLE_REBUILD_DATA?.resources||{}, quests=Array.isArray(R.quests)?R.quests:[];
const nav=document.getElementById('nav'), footer=document.querySelector('.footer'); if(!nav||!footer)return;
const groups=new Map();
for(const q of quests){if(q.sourceNpcId===undefined||q.sourceNpcId===null)continue;const id=String(q.sourceNpcId);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(q);}
const root=document.createElement('section');root.id='npcButtonCenter';root.className='section';
root.innerHTML='<div class="panel"><h2>NPC 服務中心</h2><div class="notice">本系統採按鈕互動。NPC 不會生成在地圖上；請在此選擇服務對象，再開啟對話與任務。</div><div class="toolbar"><input id="npcButtonSearch" type="search" placeholder="搜尋 NPC 編號或任務名稱"></div><div id="npcButtonList" class="list"></div><div id="npcButtonDialog" class="item" style="display:none"></div></div>';
footer.parentNode.insertBefore(root,footer);
const tab=document.createElement('button');tab.type='button';tab.dataset.tab='npcButtonCenter';tab.textContent='NPC 服務';nav.appendChild(tab);
function showSection(){document.querySelectorAll('.section').forEach(s=>s.classList.toggle('active',s===root));document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b===tab));render();}
tab.addEventListener('click',showSection);
function render(){const host=root.querySelector('#npcButtonList'),term=root.querySelector('#npcButtonSearch').value.trim().toLowerCase();host.textContent='';
const rows=Array.from(groups.entries()).sort((a,b)=>Number(a[0])-Number(b[0])).filter(([id,list])=>!term||id.includes(term)||list.some(q=>(String(q.name)+' '+String(q.description)).toLowerCase().includes(term)));
for(const [id,list] of rows){const card=document.createElement('div');card.className='item';const title=document.createElement('b');title.textContent='NPC 編號 #'+id;const meta=document.createElement('small');meta.textContent='關聯任務 '+list.length+' 筆';const btn=document.createElement('button');btn.type='button';btn.textContent='開啟對話／服務';btn.addEventListener('click',()=>openDialog(id,list));card.append(title,meta,btn);host.appendChild(card);}
if(!rows.length)host.textContent='沒有符合的 NPC／任務資料。';}
function openDialog(id,list){const box=root.querySelector('#npcButtonDialog');box.textContent='';box.style.display='block';const h=document.createElement('h3');h.textContent='NPC #'+id+'｜服務對話';const p=document.createElement('p');p.textContent='選擇下列任務查看來源描述。原始資料未提供 NPC 名稱或完整對話稿，因此不虛構人物名稱與台詞。';box.append(h,p);
for(const q of list){const row=document.createElement('div');row.className='item';const name=document.createElement('b');name.textContent=q.name||'未命名任務';const desc=document.createElement('div');desc.className='muted';desc.textContent=q.description||'來源未提供任務描述';const detail=document.createElement('small');detail.textContent='等級 '+(q.lowestLevel||0)+'–'+(q.highestLevel||'不限')+'｜來源任務 ID '+q.id;const btn=document.createElement('button');btn.type='button';btn.textContent='前往任務中心查看／接取';btn.addEventListener('click',()=>{const questTab=document.querySelector('#nav button[data-tab="questRuntime"]');if(questTab)questTab.click();else{const legacy=document.querySelector('#nav button[data-tab="wzSystems"]');if(legacy)legacy.click();}});row.append(name,desc,detail,btn);box.appendChild(row);} }
root.querySelector('#npcButtonSearch').addEventListener('input',render);
render();window.MapleForestNPCButtons={open:id=>{showSection();const list=groups.get(String(id));if(list)openDialog(String(id),list);},count:groups.size,mode:'button-only'};
})();