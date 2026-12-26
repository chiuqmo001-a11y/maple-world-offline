/* MapleForest independent 13-slot cash fashion system. */
(function(){
"use strict";
const root=window.MAPLE_REBUILD_DATA||{},resources=root.resources||(root.resources={});
if(!Array.isArray(resources.fashion))resources.fashion=[];
const SLOT_DEFS=[
{id:"hat",label:"帽子",categories:["Cap"]},{id:"top",label:"上衣",categories:["Coat"]},
{id:"overall",label:"套服",categories:["Longcoat"]},{id:"pants",label:"褲子",categories:["Pants"]},
{id:"shoes",label:"鞋子",categories:["Shoes"]},{id:"gloves",label:"手套",categories:["Glove"]},
{id:"cape",label:"披風",categories:["Cape"]},{id:"shield",label:"盾牌",categories:["Shield"]},
{id:"accessory",label:"飾品",categories:["Accessory"]},{id:"ring",label:"戒指",categories:["Ring"]},
{id:"weapon",label:"武器",categories:["Weapon"]},{id:"mount",label:"坐騎",categories:["TamingMob"]},
{id:"pet",label:"寵物",categories:["Pet"]}
];
const slotFor=x=>{
 const c=String(x.category||"").toLowerCase(),s=String(x.islot||"");
 if(c==="cap")return "hat";if(c==="coat")return s==="MaPn"?"overall":"top";
 if(c==="longcoat")return "overall";if(c==="pants")return "pants";if(c==="shoes")return "shoes";
 if(c==="glove")return "gloves";if(c==="cape")return "cape";if(c==="shield")return "shield";
 if(c==="accessory")return "accessory";if(c==="ring"||(c==="weapon"&&s==="Ri"))return "ring";
 if(c==="weapon")return "weapon";if(c==="tamingmob")return "mount";return "";
};
const folder={Cap:"Cap",Coat:"Coat",Longcoat:"Longcoat",Pants:"Pants",Shoes:"Shoes",Glove:"Glove",Cape:"Cape",Shield:"Shield",Accessory:"Accessory",Ring:"Ring",Weapon:"Weapon"};
const cache=new Map();
let catalog=[],mountRows=[],mountById=new Map(),state={owned:[],equipped:{}},activeChar="";
const $=id=>document.getElementById(id);
function charKey(){return String($("charName")?.value||$("creatorName")?.value||"default").trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff_-]/g,"_")||"default";}
function save(){try{localStorage.setItem("mapleforest:fashion:v1:"+charKey(),JSON.stringify(state));}catch(e){console.warn("[Fashion] save failed",e);}}
function load(){activeChar=charKey();try{const x=JSON.parse(localStorage.getItem("mapleforest:fashion:v1:"+activeChar)||"null");state={owned:Array.isArray(x?.owned)?x.owned.map(String):[],equipped:x?.equipped&&typeof x.equipped==="object"?x.equipped:{}};}catch(e){state={owned:[],equipped:{}};}
 for(const s of SLOT_DEFS)if(state.equipped[s.id]&&!state.owned.includes(String(state.equipped[s.id])))state.owned.push(String(state.equipped[s.id]));
}
function itemById(id){return resources.fashion.find(x=>String(x.id)===String(id))||null;}
function buildRecords(data){
 const rows=Array.isArray(data?.items)?data.items:[];
 catalog=rows.map(src=>{
  const wz=String(src.item_id||"");if(!wz)return null;
  const c=String(src.category||"");if(c==="PetEquip")return null;const mountInfo=mountById.get(wz.replace(/^0+/,""))||mountById.get(wz);const slot=mountInfo?(mountInfo.kind==="mount"?"mount":""):slotFor(src),isRingEffect=c==="Weapon"&&String(src.islot||"")==="Ri";
  const sf=folder[c]&& !isRingEffect?folder[c]:"";
  const spriteJsonPath=sf?"gear/"+sf+"/items/"+wz.padStart(8,"0")+".json":"";
  return {id:"v113-cash-"+wz,wzId:wz,sourceId:wz.padStart(8,"0"),sourceVersion:"MSv113 EMS",name:mountInfo?.name||src.name||("時裝 "+wz),type:"fashion",category:"時裝",wzCategory:c,mountKind:mountInfo?.kind||"",mountSpriteId:mountInfo?.spriteId||"",mountIconPath:mountInfo?.iconPath||"",mountIconRect:mountInfo?.iconRect||null,mountActions:mountInfo?.actions||[],fashionRole:slot==="mount"?"mount":(mountInfo?.kind==="saddle"?"mount-accessory":slot?"character-fashion":(c==="Hair"||c==="Face"?"creator-appearance":c==="PetEquip"?"pet-equipment":"unmapped")),slot,cash:1,isCash:true,islot:src.islot||"",vslot:src.vslot||"",spriteJsonPath,spriteStatus:spriteJsonPath?"available":"catalog-only",incPAD:0,incMAD:0,incPDD:0,incMDD:0,incSTR:0,incDEX:0,incINT:0,incLUK:0};
 }).filter(Boolean);
 const knownMountIds=new Set(catalog.map(x=>String(x.wzId||"").replace(/^0+/,"")));
 for(const m of mountRows){const itemId=String(m.itemId||"");if(!itemId||knownMountIds.has(itemId))continue;const wz="0"+itemId;catalog.push({id:"v113-cash-"+wz,wzId:wz,sourceId:wz,sourceVersion:"MSv113 EMS",name:m.name||("坐騎 "+itemId),type:"fashion",category:"時裝",wzCategory:"TamingMob",mountKind:m.kind||"mount",mountSpriteId:m.spriteId||"",mountIconPath:m.iconPath||"",mountIconRect:m.iconRect||null,mountActions:m.actions||[],fashionRole:m.kind==="saddle"?"mount-accessory":"mount",slot:m.kind==="saddle"?"":"mount",cash:1,isCash:true,islot:"Tm",vslot:"Tm",spriteJsonPath:"",spriteStatus:"catalog-only",mountCatalogOnly:true,incPAD:0,incMAD:0,incPDD:0,incMDD:0,incSTR:0,incDEX:0,incINT:0,incLUK:0});knownMountIds.add(itemId);}
 resources.fashion.splice(0,resources.fashion.length,...catalog);
 window.MAPLE_V113_FASHION_SPRITES={
  getPath:id=>itemById(id)?.spriteJsonPath||"",
  load:async id=>{
   const item=itemById(id);if(!item)return {ok:false,message:"找不到時裝"};
   if(item.mountKind!=="mount"&&!item.spriteJsonPath)return {ok:false,message:"此項目目前只有目錄資料，尚無角色圖層檔",status:"catalog-only"};
   const path=item.spriteJsonPath;if(!cache.has(path))cache.set(path,fetch(path,{cache:"force-cache"}).then(r=>{if(!r.ok)throw Error(path+" HTTP "+r.status);return r.json();}).catch(e=>{cache.delete(path);throw e;}));
   try{return {ok:true,itemId:item.id,path,data:await cache.get(path)};}catch(e){return {ok:false,message:String(e)};}
  },
  getStats:()=>({count:catalog.length,spritePaths:catalog.filter(x=>x.spriteJsonPath).length,cached:cache.size})
 };
 const info=window.MAPLE_V113_CATALOG_INFO||{};info.cashFashion=rows.length;info.cashAdded=catalog.length;info.fashionStatus="loaded-independent-13-slot";window.MAPLE_V113_CATALOG_INFO=info;
 window.dispatchEvent(new CustomEvent("mapleforest:fashion-catalog-ready",{detail:info}));
}
function addToWardrobe(id){if(!state.owned.includes(String(id)))state.owned.push(String(id));save();render();}
function equip(id){const item=itemById(id);if(!item||!item.slot)return {ok:false,message:"此項目不屬於 13 格時裝部位。"};if(item.mountKind!=="mount"&&!item.spriteJsonPath)return {ok:false,message:"此時裝目前只有目錄資料，尚無角色圖層素材，暫時不能穿戴。"};
 if(!state.owned.includes(String(id)))return {ok:false,message:"請先收藏到時裝衣櫃。"};
 const old=state.equipped[item.slot];state.equipped[item.slot]=String(id);save();render();
 window.dispatchEvent(new CustomEvent("mapleforest:fashion-changed",{detail:{slot:item.slot,itemId:String(id),previousId:old||null,equipped:{...state.equipped}}}));
 return {ok:true,message:"已穿戴："+item.name};
}
function unequip(slot){const old=state.equipped[slot];if(!old)return {ok:false,message:"此時裝欄目前是空的。"};delete state.equipped[slot];save();render();window.dispatchEvent(new CustomEvent("mapleforest:fashion-changed",{detail:{slot,itemId:null,previousId:old,equipped:{...state.equipped}}}));return {ok:true,message:"已卸下時裝並保留在衣櫃。"};}
let category="all",query="",page=0;
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;}
function renderSlots(){
 const grid=$("fashionSlotGrid");if(!grid)return;grid.textContent="";
 for(const s of SLOT_DEFS){const id=state.equipped[s.id],item=id&&itemById(id),card=el("div","slot"+(item?"":" empty"));
  card.append(el("span","slotname",s.label),el("span","itemname",item?.name||(s.id==="pet"?"尚無寵物本體資料":"未裝備")));
  if(item){const b=el("button","","卸下");b.type="button";b.onclick=()=>{const r=unequip(s.id);$("fashionStatus").textContent=r.message;};card.append(b);}
  if(s.id==="pet"&&!item)card.append(el("small","","暫時保留空欄。寵物本體到位後，另開獨立寵物專區；不匯入 PetEquip。"));
  if(s.id==="mount"&&!item)card.append(el("small","","坐騎與原版馬鞍已接入角色及地圖騎乘預覽。"));
  grid.append(card);
 }
}
function renderLists(){
 const list=$("fashionCatalogList"),owned=$("fashionOwnedList");if(!list||!owned)return;
 const filtered=catalog.filter(x=>{
  if(!x.slot&&x.mountKind!=="saddle")return false;
  const c=String(x.wzCategory||"");if(category!=="all"&&c!==category)return false;
  const q=query.toLowerCase();return !q||x.name.toLowerCase().includes(q)||x.wzId.includes(q);
 });
 const pageSize=60,pages=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.min(page,pages-1);list.textContent="";
 for(const item of filtered.slice(page*pageSize,(page+1)*pageSize)){
  const card=el("div","item");if(item.mountKind==="mount"&&item.mountIconPath&&item.mountIconRect){const preview=el("div","mount-catalog-preview");const r=item.mountIconRect;preview.style.cssText="display:inline-block;width:32px;height:32px;margin:0 8px 6px 0;vertical-align:middle;background-image:url(\""+item.mountIconPath+"\");background-repeat:no-repeat;background-size:144px 120px;background-position:-"+r.x+"px -"+r.y+"px;image-rendering:pixelated";card.append(preview);}else if(item.mountKind==="saddle"){const preview=el("span","mount-catalog-preview","馬鞍／坐騎配件");preview.style.cssText="display:inline-flex;align-items:center;justify-content:center;min-height:24px;margin:0 0 6px;padding:3px 8px;border:1px solid #52685a;border-radius:6px;font-size:11px;color:#a9c8ae";card.append(preview);}card.append(el("b","",item.name),el("small","",item.wzCategory+"｜WZ "+item.wzId+"｜"+(item.mountKind==="saddle"?"馬鞍／坐騎配件":item.slot||item.fashionRole)));
  const b=el("button","",state.owned.includes(item.id)?"已收藏":"收藏到時裝衣櫃");b.type="button";b.disabled=state.owned.includes(item.id)||!item.slot||(item.mountKind!=="mount"&&!item.spriteJsonPath);
  if(item.mountKind==="saddle"){b.textContent="自動配對坐騎";b.disabled=true;}else if(!item.slot){b.textContent=item.fashionRole==="creator-appearance"?"創角外觀分類":"非 13 格穿戴項目";b.disabled=true;}else if(item.mountKind!=="mount"&&!item.spriteJsonPath){b.textContent="外觀素材待補";b.disabled=true;}
  b.onclick=()=>addToWardrobe(item.id);card.append(b);list.append(card);
 }
 $("fashionCatalogCount").textContent="可穿戴時裝 "+catalog.filter(x=>!!x.slot).length+" 筆｜原版坐騎 "+catalog.filter(x=>x.mountKind==="mount").length+" 種｜馬鞍／配件 "+catalog.filter(x=>x.mountKind==="saddle").length+" 件｜符合條件 "+filtered.length+" 筆｜第 "+(page+1)+"/"+pages+" 頁";
 const pager=$("fashionCatalogPager");if(pager){pager.textContent="";const prev=el("button","","上一頁");prev.type="button";prev.disabled=page<=0;prev.onclick=()=>{page=Math.max(0,page-1);renderLists();};const pageLabel=el("span","muted","第 "+(page+1)+" / "+pages+" 頁");const next=el("button","","下一頁");next.type="button";next.disabled=page>=pages-1;next.onclick=()=>{page=Math.min(pages-1,page+1);renderLists();};pager.append(prev,pageLabel,next);}
 owned.textContent="";
 const ownedItems=state.owned.map(itemById).filter(Boolean);
 for(const item of ownedItems){const card=el("div","item");card.append(el("b","",item.name),el("small","",item.wzCategory+"｜"+(SLOT_DEFS.find(s=>s.id===item.slot)?.label||"未分類")));
  const actions=el("div","actions");const b=el("button","",state.equipped[item.slot]===item.id?"穿戴中":"穿戴");b.type="button";b.disabled=!item.slot||(item.mountKind!=="mount"&&!item.spriteJsonPath)||state.equipped[item.slot]===item.id;b.onclick=()=>{const r=equip(item.id);$("fashionStatus").textContent=r.message;};actions.append(b);
  const remove=el("button","","從衣櫃移除");remove.type="button";remove.disabled=state.equipped[item.slot]===item.id;remove.onclick=()=>{state.owned=state.owned.filter(x=>x!==item.id);save();render();};actions.append(remove);card.append(actions);owned.append(card);
 }
 if(!ownedItems.length)owned.append(el("div","empty-note","尚未收藏時裝。請從上方目錄選擇單件加入衣櫃。"));
}
function announceFashionState(){window.dispatchEvent(new CustomEvent("mapleforest:fashion-changed",{detail:{equipped:{...state.equipped},reason:"state-loaded"}}));}
function render(){renderSlots();renderLists();$("fashionStatus").textContent="時裝衣櫃 "+state.owned.length+" 件｜時裝穿戴 "+Object.keys(state.equipped).filter(k=>state.equipped[k]).length+" / 13 格。正式裝備 11 格不受影響。";}
function createMountPreview(){
 const avatar=document.querySelector("#home .avatar");const characterCanvas=$("avatar");
 if(!avatar||!characterCanvas||!window.MapleMountRuntime||avatar.querySelector("#mountPreviewCanvas"))return;
 avatar.style.position="relative";
 const canvas=document.createElement("canvas");canvas.id="mountPreviewCanvas";canvas.width=180;canvas.height=220;
 canvas.style.cssText="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:220px;height:260px;z-index:1;pointer-events:none;image-rendering:pixelated";
 characterCanvas.style.position="relative";characterCanvas.style.zIndex="2";avatar.insertBefore(canvas,characterCanvas);
 const runtime=window.MapleMountRuntime.create(canvas,{drawGuides:false,maxScale:1.35,frameIntervalMs:180,padding:12});
 window.MapleForestMountPreview={runtime,canvas,sync(){
  const equipped=window.MapleForestFashion?.getState?.()?.equipped||{};const item=equipped.mount?window.MapleForestFashion?.getItem?.(equipped.mount):null;
  if(!item||item.mountKind!=="mount"||!item.mountSpriteId){runtime.pause();const ctx=canvas.getContext("2d");ctx.clearRect(0,0,canvas.width,canvas.height);return;}
  const mountItemId=String(item.wzId||"").replace(/^0+/,"");const saddle=mountRows.find(x=>x.kind==="saddle"&&(x.actions||[]).includes(mountItemId));runtime.setMount(item.mountSpriteId,mountItemId);runtime.setSaddle(saddle?.spriteId||"");runtime.setAction("stand1");runtime.play();
 }};
 let mapSeatBlend=null,mapSeatMountKey="";
 window.MapleForestMapMount={
  isEquipped(){const equipped=window.MapleForestFashion?.getState?.()?.equipped||{};const item=equipped.mount?window.MapleForestFashion?.getItem?.(equipped.mount):null;return !!(item&&item.mountKind==="mount"&&item.mountSpriteId);},
  draw(ctx,x,y,face=1,action="stand1"){
   const equipped=window.MapleForestFashion?.getState?.()?.equipped||{},item=equipped.mount?window.MapleForestFashion?.getItem?.(equipped.mount):null;
   if(!item||item.mountKind!=="mount"||!item.mountSpriteId){mapSeatBlend=null;mapSeatMountKey="";return null;}
   runtime.setAction(action);
   const stableBounds=runtime.getStableBounds?.()||runtime.getBounds();if(!stableBounds)return null;
   // 攀爬姿勢的原始 WZ 外框可能遠高於站立姿勢；僅在梯子／繩索動作使用該動作完整外框計算縮放，避免坐騎被畫布邊界裁切。一般動作仍維持穩定比例。
   const bounds=(action==="ladder"||action==="rope")?(runtime.getActionBounds?.(action)||stableBounds):stableBounds;
   const scale=Math.min(1.8,100/Math.max(1,bounds.height));
   const drawn=runtime.drawAt(ctx,x,y,scale,face);
   if(!drawn)return null;
   const seat=runtime.getSeatAnchor(),mountKey=String(equipped.mount)+":"+String(item.wzId||item.mountSpriteId);
   if(!mapSeatBlend||mapSeatMountKey!==mountKey){mapSeatBlend={x:seat.x,y:seat.y};mapSeatMountKey=mountKey;}
   else{mapSeatBlend.x+=(seat.x-mapSeatBlend.x)*0.28;mapSeatBlend.y+=(seat.y-mapSeatBlend.y)*0.28;}
   return {x:(face<0?-mapSeatBlend.x:mapSeatBlend.x)*scale,y:mapSeatBlend.y*scale,scale};
  }
 };
 runtime.init().then(()=>window.MapleForestMountPreview.sync()).catch(e=>console.warn("[MountPreview] init failed",e));
}
function createUI(){
 if($("fashion"))return;
 const nav=$("nav"),button=el("button","","時裝工坊");button.dataset.tab="fashion";nav.append(button);
 const section=el("section","section");section.id="fashion";
 const panel=el("div","panel");panel.append(el("h2","","時裝工坊｜獨立 13 格"));
 panel.append(el("div","notice","時裝只改變外觀，不增加正式裝備屬性。正式裝備仍維持原本 11 格、原本背包與原本穿脫流程。時裝有獨立衣櫃與穿戴資料。PetEquip 寵物裝備資料不匯入；寵物本體日後另開獨立寵物專區。"));
 const homeAppearance=document.querySelector("#home .layout>.panel:first-child");
 const avatar=homeAppearance?.querySelector(".avatar");
 const stats=homeAppearance?.querySelector(".stats");
 const formalGear=document.querySelector("#gear11test");
 const grid=el("div","slotgrid");grid.id="fashionSlotGrid";grid.style.marginTop="12px";grid.style.gridTemplateColumns="repeat(2,minmax(0,1fr))";
 const heading=el("h3","","時裝穿戴欄位｜外觀專用");heading.style.marginTop="18px";
 // 順序固定：角色外觀 → 基本數值 → 正式裝備 11 格 → 時裝外觀 13 格。
 if(homeAppearance&&avatar&&stats){avatar.after(stats);}
 if(formalGear){formalGear.after(heading,grid);}
 else if(homeAppearance&&stats){stats.after(heading,grid);}
 else{panel.append(heading,grid);}
 const toolbar=el("div","toolbar");const search=el("input");search.id="fashionSearch";search.placeholder="搜尋時裝名稱或 WZ ID";search.oninput=()=>{query=search.value;page=0;renderLists();};
 const select=el("select");select.id="fashionCategory";for(const [v,t] of [["all","全部可穿戴時裝"],["Cap","帽子"],["Coat","上衣"],["Longcoat","套服"],["Pants","褲子"],["Shoes","鞋子"],["Glove","手套"],["Cape","披風"],["Shield","盾牌"],["Accessory","飾品"],["Ring","戒指"],["Weapon","武器"],["TamingMob","坐騎"]]){const o=el("option","",t);o.value=v;select.append(o);}select.onchange=()=>{category=select.value;page=0;renderLists();};
 toolbar.append(search,select);panel.append(el("h3","","時裝資料圖鑑"),toolbar);
 const count=el("div","muted");count.id="fashionCatalogCount";panel.append(count);
 const pager=el("div","toolbar");pager.id="fashionCatalogPager";panel.append(pager);
 const catalogList=el("div","list");catalogList.id="fashionCatalogList";panel.append(catalogList);
 panel.append(el("div","notice","上方 13 格時裝穿戴欄位已整合至「角色外觀」；此頁只管理時裝目錄與獨立衣櫃。時裝不進入正式裝備背包，也不增加戰鬥屬性。"));
 panel.append(el("h3","","我的時裝衣櫃"));const owned=el("div","list");owned.id="fashionOwnedList";panel.append(owned);
 const status=el("div","status");status.id="fashionStatus";panel.append(status);
 section.append(panel);document.querySelector("#catalog")?.before(section)||document.querySelector(".app")?.append(section);
 createMountPreview();
 button.addEventListener("click",()=>{document.querySelectorAll(".section").forEach(x=>x.classList.remove("active"));document.querySelectorAll("#nav button").forEach(x=>x.classList.remove("active"));section.classList.add("active");button.classList.add("active");load();render();announceFashionState();});
}
function init(){
 Promise.all([fetch("data/v113-cash-fashion.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("時裝目錄 HTTP "+r.status);return r.json();}),fetch("data/v113-mount-catalog.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("坐騎目錄 HTTP "+r.status);return r.json();})]).then(([data,mountData])=>{mountRows=Array.isArray(mountData?.items)?mountData.items:[];mountById=new Map(mountRows.map(x=>[String(x.itemId),x]));buildRecords(data);createUI();window.addEventListener("mapleforest:fashion-changed",()=>window.MapleForestMountPreview?.sync?.());load();render();announceFashionState();const info=window.MAPLE_V113_CATALOG_INFO||{};info.mounts=mountData.mountCount||0;info.saddles=mountData.saddleCount||0;info.mountCatalogItems=mountRows.length;info.mountIcons=mountRows.filter(x=>x.kind==="mount"&&x.iconPath&&x.iconRect).length;info.mountCatalogStatus="loaded-v113";window.MAPLE_V113_CATALOG_INFO=info;})
 .catch(e=>{console.error("[Fashion] catalog load failed",e);});
 const name=$("charName");name?.addEventListener("change",()=>{load();render();announceFashionState();});
 window.addEventListener("mapleforest:character-created",()=>{load();render();announceFashionState();});
 window.addEventListener("mapleforest:fashion-catalog-ready",()=>{});
}
window.MapleForestFashion={equip,unequip,getState:()=>JSON.parse(JSON.stringify(state)),getItem:itemById,getCatalog:()=>catalog.slice(),getSlots:()=>SLOT_DEFS.map(x=>({...x})),refresh:render};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();