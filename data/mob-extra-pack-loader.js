(()=>{'use strict';
const PACK_URL='data/mob-extra-pack.bin';
let loadPromise=null;
const extraObjectUrls=new Map();
window.loadMapleMobExtraPack=function(){
 if(window.MAPLE_MOB_EXTRA_READY)return Promise.resolve(window.MAPLE_MOB_EXTRA_META||null);
 if(loadPromise)return loadPromise;
 loadPromise=fetch(new URL(PACK_URL,document.baseURI).toString(),{cache:'force-cache'}).then(async response=>{
  if(!response.ok)throw new Error('怪物補齊素材包讀取失敗：HTTP '+response.status);
  const buffer=await response.arrayBuffer();
  if(buffer.byteLength<12)throw new Error('怪物補齊素材包不完整');
  const bytes=new Uint8Array(buffer);
  const magic=String.fromCharCode(...bytes.subarray(0,8));
  if(magic!=='MFMOBPK1')throw new Error('怪物補齊素材包格式不符');
  const metaLength=new DataView(buffer).getUint32(8,true);
  const payloadStart=12+metaLength;
  if(payloadStart>buffer.byteLength)throw new Error('怪物補齊素材包索引長度錯誤');
  const meta=JSON.parse(new TextDecoder().decode(bytes.subarray(12,payloadStart)));
  const payload=buffer.slice(payloadStart);
  window.MAPLE_MOB_EXTRA_META=meta;
  window.MAPLE_MOB_EXTRA_FRAME_DATA=payload;
  window.MAPLE_MOB_EXTRA_FRAME_OFFSETS=meta.frameOffsets||{};
  window.MAPLE_MOB_LINK_ALIASES=meta.linkAliases||{};
  const index=window.MAPLE_MOB_ANIM_INDEX||(window.MAPLE_MOB_ANIM_INDEX=[]);
  const known=new Set(index.map(v=>String(v.mobId)));
  for(const mob of (meta.mobs||[])){if(!known.has(String(mob.mobId))){index.push(mob);known.add(String(mob.mobId));}}
  const original=window.getMapleMobEmbeddedFrameURL;
  window.getMapleMobEmbeddedFrameURL=function(key){
   const base=original?.(key);if(base)return base;
   key=String(key);
   if(extraObjectUrls.has(key))return extraObjectUrls.get(key);
   const rec=window.MAPLE_MOB_EXTRA_FRAME_OFFSETS?.[key],data=window.MAPLE_MOB_EXTRA_FRAME_DATA;
   if(!rec||!data)return null;
   const url=URL.createObjectURL(new Blob([data.slice(rec[0],rec[0]+rec[1])],{type:'image/webp'}));
   extraObjectUrls.set(key,url);return url;
  };
  window.MAPLE_MOB_EXTRA_READY=true;
  return meta;
 }).catch(error=>{window.MAPLE_MOB_EXTRA_FAILED=true;console.error('[MapleForest] 怪物補齊素材包載入失敗',error);throw error;});
 return loadPromise;
};
})();