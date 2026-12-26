#!/usr/bin/env python3
# Apply to a local copy of the current MapleForest index.html (V55.1.2 main).
from pathlib import Path
import shutil, sys

p = Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
if not p.is_file():
    raise SystemExit("找不到 index.html；請將此程式放在遊戲根目錄執行，或傳入 index.html 路徑。")
s = p.read_text(encoding="utf-8")
original = s
def once(old, new, label):
    global s
    n=s.count(old)
    if n != 1:
        raise SystemExit(f"停止：{label} 預期找到 1 個位置，實際 {n} 個。未寫入檔案。")
    s=s.replace(old,new,1)

# Load both modules after existing mob runtime. Keep the game's other scripts unchanged.
once('<script src="data/mob-runtime.js"></script>',
     '<script src="data/mob-runtime.js"></script>\n'
     '<script src="data/zakum/zakum-world-boss.js"></script>\n'
     '<script src="data/zakum/zakum-encounter.js"></script>',
     "Zakum script tags")

# Add the async asset loader before the encounter functions are first used.
once('function resetWorldMobInstances(){',
     "window.MapleForestZakumWorldBossReady = window.MapleForestZakumWorldBoss.load('data/zakum/zakum-animation-index.json','data/zakum/')"
     ".catch(error => { console.error('Zakum load failed', error); return false; });\n"
     "function resetWorldMobInstances(){\n"
     " if(String(current?.id)==='280030000'){\n"
     "  worldMobInstances=[];selectedWorldMob=null;worldMobNotice='殘暴炎魔｜先破壞八隻手臂';\n"
     "  window.MapleForestZakumEncounter.start({x:0,y:-210,scale:.72});updateWorldMobTargetLabel();return;\n"
     " }\n"
     " window.MapleForestZakumEncounter.stop();",
     "boss map spawn gate")

# Target label and attack button: boss target is independent of normal mobs.
once("function updateWorldMobTargetLabel(){\n ensureWorldMobAttackPanel();",
     "function updateWorldMobTargetLabel(){\n"
     " ensureWorldMobAttackPanel();\n"
     " if(window.MapleForestZakumEncounter?.isActive()){\n"
     "  const z=window.MapleForestZakumEncounter.status(),part=z.parts.find(v=>v.id===z.selected);\n"
     "  const label=document.getElementById('worldMobTargetLabel'),button=document.getElementById('worldMobAttackButton');\n"
     "  if(label)label.textContent=part?`${part.name}｜HP ${part.hp}/${part.maxHp}`:`殘暴炎魔｜${z.armsDown?'手臂全數擊破，可攻擊本體':'手臂尚未全數擊破'}`;\n"
     "  if(button)button.disabled=worldPlayerDead||bridgeVitalsHp()<=0||worldMobAttackCooldown>0||!part;\n"
     "  const hpLabel=document.getElementById('worldPlayerHpLabel');if(hpLabel)hpLabel.textContent=`玩家 HP ${bridgeVitalsHp()}`;\n"
     "  return;\n"
     " }",
     "boss target UI")

# Render boss inside the existing world-coordinate transform.
once(" drawWorldMobInstances(last);\n ctx.restore();",
     " drawWorldMobInstances(last);\n"
     " if(window.MapleForestZakumWorldBoss?.isActive())window.MapleForestZakumWorldBoss.draw(ctx,last);\n"
     " ctx.restore();",
     "boss draw hook")

# Pointer selection before ordinary monster hit-testing.
once(" const wx=x+(sx-canvas.width/2)/getWorldZoom(),wy=(y-50)+(sy-canvas.height/2 )/getWorldZoom();\n let best=null,dist=Infinity;",
     " const wx=x+(sx-canvas.width/2)/getWorldZoom(),wy=(y-50)+(sy-canvas.height/2 )/getWorldZoom();\n"
     " if(String(current?.id)==='280030000'&&window.MapleForestZakumEncounter?.isActive()){\n"
     "  const partId=window.MapleForestZakumEncounter.selectAt(wx,wy,performance.now());\n"
     "  if(partId){selectedWorldMob=null;worldMobNotice='殘暴炎魔部位 '+partId+'｜已選取';updateWorldMobTargetLabel();return;}\n"
     " }\n"
     " let best=null,dist=Infinity;",
     "boss pointer selection")

# Ordinary attack button / F key routes to selected Zakum part.
once(" if(worldMobAttackCooldown>0)return;\n // 若玩家尚未點選怪物",
     " if(worldMobAttackCooldown>0)return;\n"
     " if(String(current?.id)==='280030000'&&window.MapleForestZakumEncounter?.isActive()){\n"
     "  const id=window.MapleForestZakumEncounter.getSelected();\n"
     "  const result=id?window.MapleForestZakumEncounter.hit(id):{ok:false,message:'請先點選炎魔手臂。'};\n"
     "  worldMobAttackCooldown=420;worldMobNotice=result.message||(result.killed?'部位已擊破':`造成 ${result.damage||0} 傷害`);updateWorldMobTargetLabel();return;\n"
     " }\n // 若玩家尚未點選怪物",
     "boss normal attack route")

# Skill route after existing skill damage calculation, before ordinary mob lookup.
once(" const damage=Math.max(1,Math.floor(base*scale*(1+per*(rank-1))));\n let result=null;",
     " const damage=Math.max(1,Math.floor(base*scale*(1+per*(rank-1))));\n"
     " if(String(current?.id)==='280030000'&&window.MapleForestZakumEncounter?.isActive()){\n"
     "  const id=window.MapleForestZakumEncounter.getSelected();\n"
     "  const zr=id?window.MapleForestZakumEncounter.hit(id,damage,d.name):{ok:false,message:'請先點選炎魔手臂。'};\n"
     "  d.result=zr;worldMobNotice=zr.message||`${d.name} 造成 ${zr.damage||0} 傷害`;updateWorldMobTargetLabel();return;\n"
     " }\n let result=null;",
     "boss skill route")

if s == original:
    raise SystemExit("沒有任何變更。")
backup=p.with_suffix(p.suffix+".before-zakum-stage5")
if backup.exists():
    raise SystemExit(f"備份已存在：{backup}；為避免覆蓋，停止。")
shutil.copy2(p,backup)
p.write_text(s,encoding="utf-8")
print("Stage 5 接合完成。")
print("備份：",backup)
print("已加入：腳本載入、280030000 地圖啟動／一般怪物清空、Boss 繪製、點選、普通攻擊、技能攻擊、目標血量文字。")
print("注意：Boss 主動攻擊 AI、專用血條版面、掉落表資料與視覺遮擋排序仍需遊戲內測試。")
