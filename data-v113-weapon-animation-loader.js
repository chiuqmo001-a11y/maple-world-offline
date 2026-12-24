/* Maple Forest - EMS v113 original weapon animation loader.
 * Load this script AFTER data/v113-equipment-catalog-loader.js.
 * It adds the Weapon sprite path to matching catalog rows and exposes a
 * frame-level API. It does not invent frames or alter saved equipment IDs.
 */
(function () {
  'use strict';
  const DATA_PATH = 'gear/Weapon/items/01432800.json';
  const cache = new Map();
  const waitForCatalog = Promise.resolve(window.MAPLE_V113_CATALOG_READY).catch(() => null);

  async function getData() {
    if (!cache.has(DATA_PATH)) {
      cache.set(DATA_PATH, fetch(DATA_PATH, { cache: 'no-store' }).then(r => {
        if (!r.ok) throw new Error(DATA_PATH + ' HTTP ' + r.status);
        return r.json();
      }).catch(err => { cache.delete(DATA_PATH); throw err; }));
    }
    return cache.get(DATA_PATH);
  }

  function itemMatches(item) {
    const id = String(item?.wzId || item?.sourceId || '').replace(/^0+/, '');
    return id === '1432800' || String(item?.id || '') === 'v113-cash-1432800' || String(item?.id || '') === 'v113-wz-1432800';
  }

  async function ready() {
    await waitForCatalog;
    const root = window.MAPLE_REBUILD_DATA;
    const items = root?.resources?.items;
    if (Array.isArray(items)) {
      for (const item of items) {
        if (!itemMatches(item)) continue;
        item.spriteJsonPath = DATA_PATH;
        item.spriteStatus = 'available';
        item.wzCategory = 'Weapon';
      }
    }
    return true;
  }

  async function load(itemId, actionName = 'stand2', frameIndex = 0) {
    await ready();
    const data = await getData();
    const action = data.actions?.[String(actionName)];
    if (!action || !action.frames) {
      return { ok: false, message: '此武器沒有該原始動作影格。', itemId, action: actionName };
    }
    const keys = Object.keys(action.frames).sort((a, b) => Number(a) - Number(b));
    if (!keys.length) return { ok: false, message: '此動作沒有可用影格。', itemId, action: actionName };
    const key = String(frameIndex);
    if (!Object.prototype.hasOwnProperty.call(action.frames, key)) {
      return { ok: false, message: '指定影格不存在；不以其他影格代替。', itemId, action: actionName, availableFrames: keys };
    }
    const frame = action.frames[key];
    const layers = (frame.layers || []).map(layer => ({
      ...layer,
      url: layer.url || data.atlas?.url || 'gear/Weapon/atlas/01432800.png'
    }));
    return {
      ok: true, itemId, action: actionName, frame: key, frameCount: keys.length,
      layers, frameData: frame, atlas: data.atlas, info: data.info,
      timingSource: 'character-action', source: data.source, wzVersion: data.wzVersion,
      region: data.region
    };
  }

  window.MAPLE_V113_WEAPON_SPRITES = {
    ready,
    load,
    getActionNames: async () => Object.keys((await getData()).actions || {}),
    getFrameKeys: async action => Object.keys((await getData()).actions?.[String(action)]?.frames || {}).sort((a, b) => Number(a) - Number(b)),
    getStats: async () => {
      const d = await getData();
      return { itemId: d.itemId, actionCount: Object.keys(d.actions || {}).length,
        frameCount: Object.values(d.actions || {}).reduce((n, a) => n + Object.keys(a.frames || {}).length, 0),
        atlas: d.atlas, region: d.region, wzVersion: d.wzVersion };
    }
  };
  ready().catch(error => console.warn('V113 original weapon loader:', error.message));
})();
