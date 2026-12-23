/* MapleForest hunt loot bridge v1.0 */
(()=>{'use strict';
const R=window.MAPLE_REBUILD_DATA?.resources||{},mobs=Array.isArray(R.monsters)?R.monsters:[],items=Array.isArray(R.items)?R.items:[];
const KEY='mf_hunt_ground_drops_v1', $=id=>document.getElementById(id);
let ground=[];try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(v))ground=v;}catch(e){}
const save=()=>localStorage.setItem(KEY,JSON.stringify(ground));
const itemById=id=>items.find(x=>String(x.id)===String(id))||items.find(x=>String(x.sourceId)===String(id));
function mobById(id,name){return mobs.find(m=>String(m.id)===String(id)||String(m.sourceId)===String(id))||mobs.find(m=>m.name===name)||null;}
function renderMapDrops(){
 const canvas=$('worldCanvas');if(!canvas?.parentElement)return;
 const host=canvas.parentElement;host.style.position=host.style.position||'relative';
 let panel=$('mapGroundDrops');
 if(!panel){panel=document.createElement('div');panel.id='mapGroundDrops';panel.style.cssText='position:absolute;right:10px;bottom:10px;z-index:20;max-width:min(230px,55%);max-height:42%;overflow:auto;padding:8px;border:1px solid #d6b46a;border-radius:9px;background:rgba(22,28,24,.92);color:#fff;font:12px system-ui;';host.appendChild(panel);}
 panel.textContent='';
 const head=document.createElement('b');head.textContent='地圖掉落物（'+ground.length+'）';panel.appendChild(head);
 if(!ground.length){const empty=document.createElement('div');empty.textContent='擊敗怪物後，掉落物會出現在這裡。';panel.appendChild(empty);return;}
 for(let i=0;i<ground.length;i++){const d=ground[i],row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:5px;';
  const label=document.createElement('span');label.textContent=d.name+' ×'+d.amount;
  const btn=document.createElement('button');btn.type='button';btn.textContent='撿取';btn.addEventListener('click',()=>pickOne(i));row.append(label,btn);panel.appendChild(row);
 }
}
function render(){
 const box=$('huntDrops');
 if(box){box.textContent='';if(!ground.length)box.textContent='目前沒有掉落物。';for(const d of ground){const row=document.createElement('div');row.className='item';const title=document.createElement('b');title.textContent=d.name+' ×'+d.amount;const sub=document.createElement('small');sub.textContent='來源：'+d.mobName;row.append(title,sub);box.appendChild(row);}}
 const status=$('huntBagStatus');if(status)status.textContent='地面掉落 '+ground.length+' 種，地圖右下角也可直接撿取。';
 renderMapDrops();
}
function pickOne(index){
 const d=ground[index],api=window.MapleForestInventory;if(!d||!api?.addItem)return;
 const result=api.addItem(d.itemId,d.amount,'狩獵：'+d.mobName);
 if(result?.ok){ground.splice(index,1);save();render();}
}
function onDefeat(ev){const d=ev.detail||{},mob=mobById(d.mobId,d.name);if(!mob)return;const exp=Math.max(0,Number(d.exp)||0),gold=Math.max(0,Number(d.gold)||0);if(exp)window.MapleForestRewards?.addExp?.(exp,'狩獵：'+(mob.name||d.name));if(gold)window.MapleForestRewards?.addGold?.(gold,'狩獵：'+(mob.name||d.name));const table=Array.isArray(mob.dropTable)?mob.dropTable:[];for(const entry of table){const chance=Math.max(0,Math.min(1,Number(entry.chance)||0));if(Math.random()>chance)continue;const item=itemById(entry.itemId||entry.item);if(!item)continue;const min=Math.max(1,Math.floor(Number(entry.min)||1)),max=Math.max(min,Math.floor(Number(entry.max)||min)),amount=min+Math.floor(Math.random()*(max-min+1));ground.push({itemId:item.id,name:item.name||String(item.id),amount,mobName:mob.name||d.name||'怪物'});}save();render();}
function pickAll(){if(!ground.length){const s=$('huntBagStatus');if(s)s.textContent='目前沒有可撿取的掉落物。';return;}const api=window.MapleForestInventory;if(!api?.addItem){const s=$('huntBagStatus');if(s)s.textContent='共用道具收納尚未載入，掉落物保留在地面。';return;}const remain=[],picked=[];for(const d of ground){const r=api.addItem(d.itemId,d.amount,'狩獵：'+d.mobName);if(r?.ok)picked.push(d);else remain.push(d);}ground=remain;save();render();const s=$('huntBagStatus');if(s)s.textContent=picked.length?'已撿取 '+picked.length+' 種掉落道具；'+(remain.length?'仍有 '+remain.length+' 種未成功收入。':'全部收入共用道具收納。'):'沒有道具成功收入，掉落物已保留。';}
function init(){const b=$('huntPickAll');if(b&&!b.dataset.lootBound){b.dataset.lootBound='1';b.addEventListener('click',pickAll);}render();}
window.addEventListener('mapleforest:monster-defeated',onDefeat);window.MapleForestHuntLoot={getGround:()=>JSON.parse(JSON.stringify(ground)),pickAll,refresh:render};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
