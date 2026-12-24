/* EMS v113 weapon frame renderer.
 * Draws the original WZ weapon canvas against the character's hand map anchor.
 * It is additive: callers supply the active character action/frame timing and hand point.
 */
(function(){
  "use strict";
  const imageCache = new Map();
  const imageFor = (url) => {
    if (!url) return Promise.reject(new Error("weapon atlas URL missing"));
    if (!imageCache.has(url)) {
      imageCache.set(url, new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => { imageCache.delete(url); reject(new Error("weapon atlas load failed: " + url)); };
        img.src = url;
      }));
    }
    return imageCache.get(url);
  };
  const frameAt = (data, action, index) => {
    const frames = data?.actions?.[String(action)]?.frames || {};
    const keys = Object.keys(frames).sort((a,b)=>Number(a)-Number(b));
    if (!keys.length) return null;
    const key = String(index);
    return Object.prototype.hasOwnProperty.call(frames,key) ? frames[key] : null;
  };
  function characterFrameMeta(handData, bodyId, action, index) {
    const frame = handData?.bodies?.[String(bodyId)]?.actions?.[String(action)]?.frames?.[String(index)];
    if (!frame || !frame.handAnchor) return null;
    return { handAnchor: frame.handAnchor, delay: frame.delay, handSource: frame.handSource, layers: frame.layers || [] };
  }
  async function drawFrame(ctx, data, action, index, handAnchor, options={}) {
    if (!ctx || !data) return {ok:false, reason:"missing-context-or-data"};
    const frame = frameAt(data, action, index);
    if (!frame) return {ok:false, reason:"frame-not-found", action, index};
    const layers = (frame.layers || []).slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
    const anchor = handAnchor || {x:0,y:0};
    const flipX = !!options.flipX;
    const scale = Number.isFinite(Number(options.scale)) ? Number(options.scale) : 1;
    const drawn=[];
    for (const layer of layers) {
      const img = await imageFor(layer.url || data.atlas?.url);
      const r = layer.srcRect || {x:0,y:0,w:layer.w||img.width,h:layer.h||img.height};
      const map = layer.maps?.hand || null;
      const origin = layer.origin || {x:0,y:0};
      // WZ map.hand is the attachment point. origin remains available for
      // fallback alignment when a frame has no hand map.
      const dx = map ? Number(anchor.x||0)-Number(map.x||0) : Number(anchor.x||0)-Number(origin.x||0);
      const dy = map ? Number(anchor.y||0)-Number(map.y||0) : Number(anchor.y||0)-Number(origin.y||0);
      ctx.save();
      ctx.translate(Number(anchor.x||0), Number(anchor.y||0));
      if (flipX) ctx.scale(-1,1);
      ctx.scale(scale,scale);
      ctx.drawImage(img, Number(r.x)||0, Number(r.y)||0, Number(r.w)||layer.w, Number(r.h)||layer.h,
        dx-Number(anchor.x||0), dy-Number(anchor.y||0), Number(r.w)||layer.w, Number(r.h)||layer.h);
      ctx.restore();
      drawn.push({name:layer.name,z:layer.z,order:layer.order,source:layer.source});
    }
    return {ok:true,action:String(action),frame:String(index),drawn};
  }
  async function drawSyncedFrame(ctx, weaponData, handData, bodyId, action, index, options={}) {
    const meta = characterFrameMeta(handData, bodyId, action, index);
    if (!meta) return {ok:false, reason:"character-hand-anchor-not-found", bodyId, action, index};
    const result = await drawFrame(ctx, weaponData, action, index, meta.handAnchor, options);
    return {...result, character: {bodyId:String(bodyId), action:String(action), frame:String(index), delay:meta.delay, handSource:meta.handSource, handAnchor:meta.handAnchor}};
  }
  window.MAPLE_V113_WEAPON_RENDERER = {
    drawFrame,
    drawSyncedFrame,
    getCharacterFrameMeta:characterFrameMeta,
    getFrame:frameAt,
    preload(data){
      const urls=new Set();
      for(const action of Object.values(data?.actions||{})) for(const frame of Object.values(action.frames||{}))
        for(const layer of frame.layers||[]) if(layer.url||data.atlas?.url) urls.add(layer.url||data.atlas.url);
      return Promise.all([...urls].map(imageFor));
    },
    clearCache(){imageCache.clear();},
    getStats(){return {cachedAtlases:imageCache.size};}
  };
})();
