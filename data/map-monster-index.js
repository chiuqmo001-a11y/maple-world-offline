/* MapleForest Map.wz monster index
 * Builds an exact map -> monster index from each loaded map's original life[type=m] entries.
 * This is an index only: it never invents spawns or substitutes missing monster assets.
 */
(()=>{
 'use strict';
 const byMap=new Map(),byMonster=new Map();
 const normalize=v=>String(v??'').trim();
 function registerMap(scene,mapRecord,displayName){
  const mapId=normalize(scene?.id||mapRecord?.id);
  if(!mapId)return null;
  const life=Object.values(scene?.life||{}).filter(v=>v&&normalize(v.type)==='m'&&Number(v.hide)!==1);
  const grouped=new Map();
  for(let i=0;i<life.length;i++){
   const entry=life[i],mobId=normalize(entry.id);
   if(!mobId)continue;
   let mob=grouped.get(mobId);
   if(!mob){mob={mobId,count:0,spawns:[]};grouped.set(mobId,mob);}
   mob.count++;
   mob.spawns.push({x:Number(entry.x),y:Number(entry.cy??entry.y),foothold:entry.fh??null,mobTime:entry.mobTime??null,lifeIndex:i});
  }
  const info=mapRecord?.info||scene?.info||{};
  const record={
   mapId,
   name:normalize(displayName)||normalize(info.mapName)||normalize(info.mapMark)||('地圖 '+mapId),
   mapMark:normalize(info.mapMark),
   source:'Map.wz life[type=m]',
   totalSpawns:life.length,
   uniqueMonsterCount:grouped.size,
   monsters:[...grouped.values()].map(v=>({...v,source:'Map.wz'}))
  };
  const previous=byMap.get(mapId);
  if(previous){
   for(const mob of previous.monsters){
    const set=byMonster.get(mob.mobId);
    if(set){set.delete(mapId);if(!set.size)byMonster.delete(mob.mobId);}
   }
  }
  byMap.set(mapId,record);
  for(const mob of record.monsters){
   if(!byMonster.has(mob.mobId))byMonster.set(mob.mobId,new Set());
   byMonster.get(mob.mobId).add(mapId);
  }
  return structuredCloneSafe(record);
 }
 function structuredCloneSafe(value){return JSON.parse(JSON.stringify(value));}
 function getMap(mapId){const v=byMap.get(normalize(mapId));return v?structuredCloneSafe(v):null;}
 function getMonsterMaps(mobId){
  return [...(byMonster.get(normalize(mobId))||[])].map(id=>{
   const map=byMap.get(id),mob=map?.monsters.find(v=>v.mobId===normalize(mobId));
   return map&&mob?{mapId:id,mapName:map.name,mapMark:map.mapMark,count:mob.count,source:mob.source}:null;
  }).filter(Boolean);
 }
 function listMaps(options={}){
  const rows=[...byMap.values()].filter(v=>!options.withMonsters||v.totalSpawns>0);
  return rows.map(v=>({mapId:v.mapId,name:v.name,mapMark:v.mapMark,totalSpawns:v.totalSpawns,uniqueMonsterCount:v.uniqueMonsterCount,source:v.source}));
 }
 function audit(){
  let totalSpawns=0,uniquePairs=0;
  for(const map of byMap.values()){totalSpawns+=map.totalSpawns;uniquePairs+=map.uniqueMonsterCount;}
  return {indexedMaps:byMap.size,indexedMonsterTypes:byMonster.size,totalSpawns,uniqueMapMonsterPairs:uniquePairs,source:'loaded Map.wz life[type=m] only'};
 }
 window.MapleForestMapMonsterIndex={registerMap,getMap,getMonsterMaps,listMaps,audit};
})();
