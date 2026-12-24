/* Additive loader for original EMS v113 weapon WZ sprites.
 * Does not replace the existing equipment catalog or renderer.
 */
(function () {
  "use strict";
  const cache = new Map();
  const normalizeWeaponId = value => {
    const raw = String(value == null ? "" : value).replace(/\.img$/i, "").replace(/^0+/, "");
    if (!/^\d{7,8}$/.test(raw)) return "";
    return raw.padStart(8, "0");
  };
  const getJson = async path => {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(path + " HTTP " + response.status);
    return response.json();
  };
  window.MAPLE_V113_WEAPON_SPRITES = {
    getPath(value) {
      const id = normalizeWeaponId(value);
      return id ? "gear/Weapon/items/" + id + ".json" : "";
    },
    async load(value) {
      const path = this.getPath(value);
      if (!path) return { ok: false, message: "無效的 WZ 武器 ID。" };
      if (!cache.has(path)) cache.set(path, getJson(path).catch(error => {
        cache.delete(path);
        throw error;
      }));
      const data = await cache.get(path);
      return {
        ok: true,
        itemId: data.itemId,
        category: data.category,
        path,
        actions: data.actions || {},
        actionNames: Object.keys(data.actions || {}),
        icons: data.icons || {},
        atlas: data.atlas || null,
        data,
        timingSource: "character-action",
        note: "武器 WZ 未提供獨立 frame delay；請沿用角色對應動作的原始影格時間。"
      };
    },
    getFrame(loaded, actionName, frameIndex) {
      if (!loaded || !loaded.ok) return null;
      const frames = loaded.actions?.[String(actionName)]?.frames;
      if (!frames) return null;
      const key = String(frameIndex);
      return Object.prototype.hasOwnProperty.call(frames, key) ? frames[key] : null;
    },
    getFrames(loaded, actionName) {
      if (!loaded || !loaded.ok) return [];
      const frames = loaded.actions?.[String(actionName)]?.frames || {};
      return Object.keys(frames)
        .sort((a, b) => Number(a) - Number(b))
        .map(key => ({ index: key, frame: frames[key] }));
    },
    clearCache() { cache.clear(); },
    getStats() { return { cached: cache.size }; }
  };
})();
