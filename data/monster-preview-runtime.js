(()=>{'use strict';
const R=window.MAPLE_REBUILD_DATA?.resources||{};
const mobs=Array.isArray(R.monsters)?R.monsters:[];
const items=Array.isArray(R.items)?R.items:[];
const anims=new Map((window.MAPLE_MOB_ANIM_INDEX||[]).map(m=>[String(m.gameId),m]));
const itemById=new Map(items.map(i=>[String(i.id),i]));
const combatMobs=mobs.filter(m=>Number(m.exp)>0);
const missingCombatAnimation=combatMobs.filter(m=>!anims.has(String(m.id))).length;
const missingCombatDrops=combatMobs.filter(m=>!Array.isArray(m.dropTable)||!m.dropTable.length).length;
const flyOnly=Array.from(anims.values()).filter(m=>!(m.animations?.stand||[]).length&&(m.animations?.fly||[]).length).length;
const missingFrameCount=Array.from(anims.values()).reduce((sum,m)=>sum+Object.entries(m.animations||{}).reduce((n,pair)=>n+pair[1].filter(f=>!window.MAPLE_MOB_FRAME_OFFSETS?.[String(m.mobId)+'/'+pair[0]+'/'+String(f.f)]).length,0),0);
const $=id=>document.getElementById(id);
const canvas=$('mobCanvas'),ctx=canvas.getContext('2d');
let current=null,action='',frame=0,timer=null,playing=false,drawToken=0;
function stop(){if(timer)clearTimeout(timer);timer=null;playing=false;$('mobPlay').textContent='播放';}
function anim(){return current?anims.get(String(current.id))||null:null;}
function frames(name){const a=anim(),all=a?.animations?.[name]||[];return all.filter(f=>window.MAPLE_MOB_FRAME_OFFSETS?.[String(a.mobId)+'/'+name+'/'+String(f.f)]);}
function message(msg){drawToken++;ctx.clearRect(0,0,360,260);ctx.fillStyle='#101a16';ctx.fillRect(0,0,360,260);ctx.fillStyle='#b9c6b3';ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText(msg,180,132);}
function draw(){
 const a=anim(),fs=frames(action);ctx.clearRect(0,0,360,260);ctx.fillStyle='#101a16';ctx.fillRect(0,0,360,260);
 if(!current){message('尚未選擇怪物');return;}
 if(!a){message('此怪物尚無原版動畫索引');$('animStatus').textContent='缺少動畫索引｜不使用其他怪物圖片代替';return;}
 if(!fs.length){message('此動作沒有可用影格');$('animStatus').textContent='缺少 '+action+' 動作影格';return;}
 frame=Math.max(0,Math.min(frame,fs.length-1));
 const meta=fs[frame],url=window.getMapleMobEmbeddedFrameURL?.(String(a.mobId)+'/'+action+'/'+String(meta.f));
 if(!url){message('找不到內嵌影格素材');return;}
 const token=++drawToken,img=new Image();
 img.onload=()=>{
  if(token!==drawToken)return;
  ctx.clearRect(0,0,360,260);ctx.fillStyle='#101a16';ctx.fillRect(0,0,360,260);
  const w=Number(meta.w)||img.naturalWidth,h=Number(meta.h)||img.naturalHeight;
  const scale=Math.min(2.2,280/Math.max(1,w),205/Math.max(1,h));
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,180-(Number(meta.o?.[0])||0)*scale,226-(Number(meta.o?.[1])||0)*scale,w*scale,h*scale);
 };
 img.onerror=()=>{if(token===drawToken)message('影格載入失敗');};
 img.src=url;
 const missing=(a.animations?.[action]||[]).length-fs.length;
 $('animStatus').textContent=current.name+'｜'+action+'｜第 '+(frame+1)+'/'+fs.length+' 格'+(missing?'｜另有 '+missing+' 格缺少素材':'')+'｜'+(meta.d||150)+' ms';
}
function setAction(name,auto){stop();action=name;frame=0;draw();if(auto)play();}
function step(delta){const fs=frames(action);if(!fs.length)return;frame=(frame+delta+fs.length)%fs.length;draw();}
function play(){
 const fs=frames(action);if(fs.length<2)return;
 if(playing){stop();return;}
 playing=true;$('mobPlay').textContent='停止';
 const tick=()=>{if(!playing)return;const now=frames(action);if(!now.length){stop();return;}frame=(frame+1)%now.length;draw();timer=setTimeout(tick,Math.max(40,Math.min(1200,Number(now[frame]?.d)||150)));};
 timer=setTimeout(tick,Math.max(40,Math.min(1200,Number(fs[frame]?.d)||150)));
}
function renderActions(){
 const a=anim(),sel=$('mobAction');sel.replaceChildren();
 if(!a){sel.disabled=true;$('mobPrev').disabled=true;$('mobNext').disabled=true;$('mobPlay').disabled=true;action='';draw();return;}
 const names=Object.keys(a.animations||{});
 for(const name of names){const opt=document.createElement('option'),available=frames(name).length;opt.value=name;opt.textContent=name+'（'+available+'/'+(a.animations[name]?.length||0)+'格）';sel.append(opt);}
 const preferred=['stand','fly','move','die1','hit1'].find(k=>frames(k).length)||names.find(k=>frames(k).length)||names[0]||'';
 sel.disabled=!preferred;sel.value=preferred;action=preferred;
 $('mobPrev').disabled=!preferred;$('mobNext').disabled=!preferred;$('mobPlay').disabled=!preferred;frame=0;draw();
}
function renderDrops(){
 const box=$('drops');box.replaceChildren();
 const table=Array.isArray(current?.dropTable)?current.dropTable:[];
 if(!table.length){const p=document.createElement('div');p.className='muted';p.textContent='目前沒有可用的掉落表資料。';box.append(p);return;}
 for(const d of table){
  const it=itemById.get(String(d.itemId||d.item)),row=document.createElement('div');row.className='drop';
  const name=document.createElement('span');name.textContent=(it?.name||'未知道具')+'（'+String(d.itemId||d.item||'')+'）';
  const chance=Math.max(0,Math.min(1,Number(d.chance)||0))*100;
  const qty=Math.max(1,Number(d.min)||1)+'–'+Math.max(1,Number(d.max)||Number(d.min)||1);
  const val=document.createElement('span');val.textContent=chance.toFixed(1)+'%｜'+qty;
  row.append(name,val);box.append(row);
 }
}
function render(){
 if(!current)return;
 const a=anim(),stats=[
  ['怪物編號',current.id],['等級',current.level],['HP',Number(current.hp||0).toLocaleString()],
  ['MP',Number(current.mp||0).toLocaleString()],['攻擊',current.atk],['防禦',current.def],
  ['EXP',Number(current.exp||0).toLocaleString()],['掉落項目',(current.dropTable||[]).length],
  ['關聯地圖',(current.mapIds||[]).length]
 ];
 const box=$('mobStats');box.replaceChildren();
 for(const pair of stats){const d=document.createElement('div');d.className='stat';const l=document.createElement('span'),b=document.createElement('b');l.textContent=pair[0];b.textContent=String(pair[1]??'未提供');d.append(l,b);box.append(d);}
 const actions=a?.animations||{},stand=actions.stand?.length||0,fly=actions.fly?.length||0;
 $('mobSummary').textContent='怪物資料 '+mobs.length+' 筆｜戰鬥怪物 '+combatMobs.length+' 隻｜動畫索引 '+anims.size+' 隻｜缺動畫 '+missingCombatAnimation+' 隻｜飛行待機 '+flyOnly+' 隻｜無掉落項目 '+missingCombatDrops+' 隻｜目前：'+current.name+'（'+current.id+'）';
 $('mobDataStatus').textContent=(a?'動畫動作：'+Object.keys(actions).join('、')+'。':'缺少原版動畫索引。')+(stand?' 有站立動畫。':fly?' 沒有站立動畫，地圖待機可使用飛行動畫。':' 沒有可用的站立／飛行動畫。')+((current.dropTable||[]).length?' 掉落表已建立。':' 尚無掉落表。')+' 資料來源：'+(current.sourceVersion||'未標示')+'；地圖關聯 '+(current.mapIds||[]).length+' 筆。';
 renderDrops();renderActions();
 $('dropResult').textContent='模擬結果只顯示於此預覽頁，不會加入正式背包或楓幣。';
}
function choose(id){stop();current=mobs.find(m=>String(m.id)===String(id))||null;if(current)render();else message('沒有符合的怪物');}
function fillSelect(list){
 const sel=$('mobSelect'),old=sel.value;sel.replaceChildren();
 for(const m of list){const o=document.createElement('option');o.value=m.id;o.textContent=(m.name||m.id)+'｜Lv.'+(m.level||1)+'｜'+(anims.has(String(m.id))?'有動畫':'缺動畫');sel.append(o);}
 if(list.some(m=>String(m.id)===old))sel.value=old;else if(list.length)sel.value=list[0].id;
 if(list.length)choose(sel.value);else{current=null;message('沒有符合搜尋的怪物');$('mobSummary').textContent='沒有符合搜尋的怪物';}
}
function search(){const q=$('mobSearch').value.trim().toLowerCase();fillSelect(mobs.filter(m=>String(m.name||'').toLowerCase().includes(q)||String(m.id).toLowerCase().includes(q)));}
$('mobSearch').addEventListener('input',search);
$('mobSelect').addEventListener('change',e=>choose(e.target.value));
$('mobAction').addEventListener('change',e=>setAction(e.target.value,true));
$('mobPrev').addEventListener('click',()=>{stop();step(-1);});
$('mobNext').addEventListener('click',()=>{stop();step(1);});
$('mobPlay').addEventListener('click',play);
$('simulateDrop').addEventListener('click',()=>{
 if(!current)return;
 const wins=(current.dropTable||[]).filter(d=>Math.random()<Math.max(0,Math.min(1,Number(d.chance)||0))).map(d=>{
  const it=itemById.get(String(d.itemId||d.item)),min=Math.max(1,Number(d.min)||1),max=Math.max(min,Number(d.max)||min);
  return (it?.name||d.itemId||d.item)+' ×'+(min+Math.floor(Math.random()*(max-min+1)));
 });
 $('dropResult').textContent=wins.length?'模擬結果：'+wins.join('、'):'這次沒有道具掉落。';
});
fillSelect(mobs);
})();