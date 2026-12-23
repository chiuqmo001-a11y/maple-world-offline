import fs from "node:fs";
import path from "node:path";

const root=process.cwd();
const readJsonAssignment=(file,marker)=>{
  const text=fs.readFileSync(file,"utf8");
  const start=text.indexOf(marker);
  if(start<0)throw new Error("Missing assignment: "+marker);
  const jsonStart=text.indexOf("{",start+marker.length);
  const jsonEnd=text.indexOf("};\n",jsonStart);
  if(jsonEnd<0)throw new Error("Cannot find JSON end: "+file);
  return JSON.parse(text.slice(jsonStart,jsonEnd+1));
};
const mapIndex=JSON.parse(fs.readFileSync(path.join(root,"data/map-index.js"),"utf8").slice(
  fs.readFileSync(path.join(root,"data/map-index.js"),"utf8").indexOf("[")
).replace(/;\s*$/,""));
const gameplay=readJsonAssignment(path.join(root,"data/wz-gameplay-data.js"),"window.MAPLE_WZ_GAMEPLAY_DATA=");
const monsterById=new Map(gameplay.monsters.map(m=>[String(m.id),m]));
const mapById=new Map(mapIndex.map(m=>[String(m.id),m]));
const mapByNum=new Map(mapIndex.map(m=>[String(parseInt(m.id,10)),m]));
const mapDir=path.join(root,"data/maps");
const files=new Set(fs.readdirSync(mapDir).filter(f=>f.endsWith(".json")));
const assetText=fs.readFileSync(path.join(root,"data/raw-map-assets.js"),"utf8");
const assetKeys=new Set([...assetText.matchAll(/"([^"]+)":\s*"assets\/(?:wz|inline)\//g)].map(m=>m[1]));
const names={
 Henesys:"弓箭手村",Perion:"勇士之村",Ellinia:"魔法森林",KerningCity:"墮落城市",
 Dungeon:"地城",MushCatle:"菇菇王國",MushroomVillage:"菇菇村",Ereb:"天空之城",
 Rien:"瑞恩",Murueng:"武陵",Rith:"里斯",Amherst:"楓之島－明珠港",
 Nautilus:"鯨魚號",Ludibrium:"玩具城",ElNath:"冰原雪域",ElNathDungeon:"冰原雪域地城",
 KerningParty:"墮落城市組隊任務",Quest:"任務地圖",Event:"活動地圖",
 SouthPerry:"南港",None:"楓之谷地圖",Orbis:"天空之城",Ariant:"阿里安特",
 Magatia:"瑪迦提亞",Leafre:"神木村",AquaRoad:"水世界",Singapore:"新加坡",
 Tokyo:"東京",TimeTemple:"時間神殿",NLC:"新葉城",OmegaSector:"地球防衛總部",
 Goldrich:"黃金海灘活動",MuruengRaid:"武陵道場"
};
const parseErrors=[],missingFiles=[],missingAssets=[],blankScenes=[],unresolvedLinks=[];
const specialMarks=new Set(["Event","Quest","Wedding","FreeMarket","PcZone","Goldrich","HappyVillage","GoddessTower","DevijonParty","RomioJuliet","Halloween","Guild","MuruengRaid","KerningParty"]);
const excludedTrainingMobIds=new Set(["9619999"]);
const sceneById=new Map();
let assetReferences=0,monsterSpawns=0,unknownMonsterSpawns=0;
for(const record of mapIndex){
 const id=String(record.id),file=id+".json";
 if(!files.has(file)){missingFiles.push(id);continue;}
 try{
  const scene=JSON.parse(fs.readFileSync(path.join(mapDir,file),"utf8"));
  sceneById.set(id,scene);
  const backs=Object.values(scene.back||{});
  for(const b of backs){
   if(!b?.bS||Number(b.ani)===1)continue;
   const key="Back__"+b.bS+".img__back__"+(b.no??0)+".png";
   assetReferences++;if(!assetKeys.has(key))missingAssets.push({mapId:id,key});
  }
  for(const layer of scene.layers||[]){
   const ts=layer.info?.tS;
   if(ts)for(const tile of Object.values(layer.tiles||{})){
    const key="Tile__"+ts+".img__"+tile.u+"__"+tile.no+".png";
    assetReferences++;if(!assetKeys.has(key))missingAssets.push({mapId:id,key});
   }
   for(const obj of Object.values(layer.objects||{})){
    if(!obj?.oS||obj.l0===undefined||obj.l1===undefined||obj.l2===undefined)continue;
    const key="Obj__"+obj.oS+".img__"+obj.l0+"__"+obj.l1+"__"+obj.l2+"__"+(obj.f??0)+".png";
    assetReferences++;if(!assetKeys.has(key))missingAssets.push({mapId:id,key});
   }
  }
  const hasBack=backs.some(b=>b?.bS);
  const hasLayers=(scene.layers||[]).some(l=>Object.keys(l.tiles||{}).length||Object.keys(l.objects||{}).length);
  const hasFootholds=Object.values(scene.foothold||{}).some(g=>Object.values(g||{}).some(c=>Object.keys(c||{}).length));
  if(!hasBack&&!hasLayers&&!hasFootholds&&!scene.info?.link)blankScenes.push(id);
 }catch(error){parseErrors.push({mapId:id,error:String(error.message||error)});}
}
function resolvedLife(id,seen=new Set()){
 if(!id||seen.has(id))return [];
 seen.add(id);
 const scene=sceneById.get(id);
 if(!scene)return [];
 const life=Object.values(scene.life||{}).filter(v=>v&&String(v.type)==="m"&&Number(v.hide)!==1);
 if(life.length)return life;
 const link=scene.info?.link;
 if(link!==undefined&&link!==null&&String(link)!==""){
  const target=mapById.get(String(link))||mapByNum.get(String(parseInt(String(link),10)));
  if(target)return resolvedLife(String(target.id),seen);
  unresolvedLinks.push({mapId:id,link:String(link)});
 }
 return [];
}
const progression=[],noMonsterMaps=[];
for(const record of mapIndex){
 const id=String(record.id),scene=sceneById.get(id);
 if(!scene)continue;
 const life=resolvedLife(id);
 const levels=[],used=new Map();
 for(const entry of life){
  const mobId=String(entry.id??"");
  if(!mobId)continue;
  monsterSpawns++;
  const mob=monsterById.get(mobId);
  if(!mob||!Number.isFinite(Number(mob.level))){unknownMonsterSpawns++;continue;}
  const lv=Math.max(1,Number(mob.level));
  const hp=Math.max(0,Number(mob.hp)||0),exp=Math.max(0,Number(mob.exp)||0);
  // WZ 中部分活動／頭目資料沒有有效練功等級，會以 Lv.1、1 HP 或 0 EXP 表示；不可誤列新手怪。
  if(excludedTrainingMobIds.has(mobId)||(lv<=1&&(hp<=1||exp<=0))){excludedTrainingMobIds.add(mobId);continue;}
  levels.push(lv);
  const old=used.get(mobId)||{id:mobId,name:mob.name||mobId,level:lv,count:0};
  old.count++;used.set(mobId,old);
 }
 const info={...(record.info||{}),...(scene.info||{})};
 const rawName=String(info.mapName||"").trim();
 const displayName=/[\u4e00-\u9fff]/.test(rawName)?rawName:(names[info.mapMark]||rawName||("地圖 "+id));
 const special=specialMarks.has(String(info.mapMark||""));
 if(!levels.length||special||Number(info.town)===1||Number(info.mobRate)===0){noMonsterMaps.push({mapId:id,name:displayName,mapMark:info.mapMark||"",town:Number(info.town)===1,special});continue;}
 const sorted=[...levels].sort((a,b)=>a-b);
 const median=sorted[Math.floor((sorted.length-1)/2)];
 progression.push({
  mapId:id,name:displayName,mapMark:info.mapMark||"",recommendedLevel:median,
  minMonsterLevel:sorted[0],maxMonsterLevel:sorted[sorted.length-1],
  spawnCount:life.length,knownSpawnCount:levels.length,
  monsters:[...used.values()].sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name)).slice(0,8)
 });
}
progression.sort((a,b)=>a.recommendedLevel-b.recommendedLevel||a.name.localeCompare(b.name,"zh-Hant")||a.mapId.localeCompare(b.mapId));
const audit={
 generatedAt:new Date().toISOString(),mapIndexCount:mapIndex.length,mapFilesFound:sceneById.size,
 missingMapFiles:missingFiles.length,parseErrors:parseErrors.length,blankScenes:blankScenes.length,
 assetKeyCount:assetKeys.size,assetReferences,missingAssetReferences:missingAssets.length,
 mapsWithMonsterLevels:progression.length,mapsWithoutKnownMonsters:noMonsterMaps.length,
 monsterSpawns,unknownMonsterSpawns,excludedTrainingMobIds:[...excludedTrainingMobIds],unresolvedLinks:unresolvedLinks.length,
 details:{missingFiles,parseErrors,blankScenes,missingAssets:missingAssets.slice(0,500),unresolvedLinks}
};
const output="/* Generated from all Map.wz JSON scenes and EMS 113 Mob.wz levels. Do not edit by hand. */\nwindow.MAPWZ_MAP_PROGRESSION_INDEX="+JSON.stringify({maps:progression,noMonsterMaps,audit})+";\n";
fs.writeFileSync(path.join(root,"data/map-progression-index.js"),output);
console.log(JSON.stringify({audit,progressionCount:progression.length,outputBytes:Buffer.byteLength(output)},null,2));
