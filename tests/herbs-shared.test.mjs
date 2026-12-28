/** 1.56.0: las hierbas son del Herbolario de Armería y Botica; terreno conocido e ir sin guía (1.53.0). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { members, setState, settings } from "./helpers/world.mjs";
import { dice, here, hexKeyOf, messages, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const [H, Camp, G, Day, S] = await Promise.all(["herbs", "camp", "guides", "day", "state"].map(imp));
const { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { navPreviewInfo } = await imp("apps/panel"), { guideCardHTML, chooseGuide } = await imp("apps/guide-view"), { hudCardHTML } = await imp("hud");
(await imp("trip-mods")).initTripMods();
setDay(20);

// 1. Todas las hierbas son del Herbolario de Armería y Botica: sin él no salen; con él, su tabla y sus fichas.
let aa = false, needId = true, bounty = false; const calls = [];
const get = game.modules.get, sget = game.settings.get;
game.modules.get = (id) => (id === "armas-ampliadas" ? { active: aa } : get(id));
game.settings.get = (m, k) => (m === "armas-ampliadas" ? needId : sget(m, k));
const actor = (o = {}) => {
  const a = { id: "x", type: "character", name: "Ana", items: [], effects: [], flags: {}, system: {}, getFlag: (m, k) => a.flags[m]?.[k], setFlag: async (m, k, v) => { (a.flags[m] ??= {})[k] = v; }, unsetFlag: async (m, k) => { delete a.flags[m]?.[k]; }, createEmbeddedDocuments: async (_t, d) => { a.items.push(...d); return d; }, ...o };
  return a;
};
const own = actor();
assert.equal(H.herbsOn(rules), false); assert.deepEqual(H.forageFinds(own, 30, "jungle"), {}); assert.equal(H.lootHerb("rare"), null); assert.equal(await H.giveHerb("hamund", own, "ghostLeaf"), null); assert.equal(H.foragesBulk(own), false);
const warned = []; const warn = ui.notifications.warn; ui.notifications.warn = (t) => warned.push(t); assert.equal(H.openHerbalism("x"), null); assert.equal(warned.length, 1); assert.doesNotMatch(warned[0], /EXP\./); ui.notifications.warn = warn;
aa = true;
const spy = (kind) => async (...a) => { calls.push([kind, ...a.slice(1)]); return [{ id: kind, update: async (u) => calls.push(["update", u]) }]; };
const opened = []; let refreshed = 0;
globalThis.HerbolarioAlquimia = { openHerbalism: (id) => { opened.push(id); return "aa"; }, refreshHerbalItems: async (o) => { refreshed++; assert.deepEqual(o, { texts: false }); },
  hamund: { giveHamundHerb: spy("hamund"), giveWildHerbalMed: spy("wild"), giveMedicinalHerbs: spy("bulk"), hasApothecary: () => bounty, zoneToHerbBiomes: () => ["forest", "swamp"],
    herbsFromForage: (total, biome) => [["ad_umbraleaf", "Hojaumbra", "Umbraleaf", 16], ["ghostLeaf", "Hoja espectral", "Ghost Leaf", 21]].filter(h => total >= h[3]).map(([id, name, en]) => ({ id, name, en, biome })),
    wildHerbalMedForage: (total) => (total >= 18 ? { id: "hmTrollOil", name: "Aceite de trol", enName: "Troll Oil" } : null), pickHerbForLoot: ({ rarity }) => ({ id: "ad_umbraleaf", name: "Hojaumbra", en: "Umbraleaf", rarity }) },
  medicaPlantarum: { giveMpIngredient: spy("mp"), zoneToMpBiomes: () => ["tropicalForest"], mpRollForage: (biome) => ({ id: "kudzu", name: "Kudzu", en: "Kudzu", biome }) } };
assert.equal(H.openHerbalism("actor1"), "aa"); assert.deepEqual(opened, ["actor1"]);
assert.equal(H.herbsOn(rules), true); assert.equal(H.herbsOn({ ...rules, extras: { ...rules.extras, hamundHerbs: false } }), false, "la regla las apaga");
const real = Math.random; Math.random = () => 0;
const lang = game.i18n.lang; game.i18n.lang = "es"; assert.deepEqual(H.forageFinds(own, 21, "jungle"), { hamundHerbs: [{ id: "ad_umbraleaf", name: "Hojaumbra" }, { id: "ghostLeaf", name: "Hoja espectral" }], wildHerbalMed: { id: "hmTrollOil", name: "Aceite de trol" }, mpIngredient: { id: "kudzu", name: "Kudzu" } });
game.i18n.lang = "en"; assert.equal(H.lootHerb("rare").name, "Umbraleaf"); Math.random = () => 0.9; assert.deepEqual(H.forageFinds(own, 15, "jungle"), {}); Math.random = real; game.i18n.lang = lang;
await H.giveHerb("hamund", own, "ad_umbraleaf"); await H.giveHerb("bulk", own, null, 3); await H.giveHerb("wild", own, "hmTrollOil"); await H.giveHerb("mp", own, "kudzu", 2); await H.giveHerb("hamund", own, "ghostLeaf", 1, { known: true });
assert.deepEqual(calls, [["hamund", "ad_umbraleaf", 1, { identified: null }], ["bulk", 3, { identified: null }], ["wild", "hmTrollOil", 1, { identified: null }], ["mp", "kudzu", 2, { identified: null }], ["hamund", "ghostLeaf", 1, { identified: true }]]);
assert.equal(own.items.length, 0, "nada con la marca de Expedición");
const found = { hamundHerbs: [{ id: "ghostLeaf", name: "Ghost Leaf" }], wildHerbalMed: { id: "hmTrollOil", name: "Troll Oil" }, medicinalHerbs: 2 };
assert.doesNotMatch(Camp.gainsText(found), /Ghost|Troll/); needId = false; assert.match(Camp.gainsText(found), /Ghost Leaf, Troll Oil/); needId = true;

// 2. No queda copia: ni datos, ni ventana, ni compendio. Las hierbas medicinales de Chult, sí.
for (const f of ["hamund.mjs", "medica-plantarum.mjs", "apps/hamund-app.mjs", "data/hamund-herbs.mjs", "data/herbal-medicine.mjs", "data/medica-plantarum.mjs"]) assert.equal(fs.existsSync(new URL(`../scripts/${f}`, import.meta.url)), false, f);
{
  const { itemDocs, itemFolders } = await imp("items-pack"), docs = itemDocs(), folders = itemFolders().map(f => f._id);
  assert.ok(docs.every(d => !["hamundHerb", "herbalMed", "mpIngredient", "mpPotion", "hamundExtra", "herbalMedExtra"].some(k => d.flags?.["expedicion-chult"]?.[k]))); assert.ok(docs.every(d => folders.includes(d.folder)));
  assert.equal(new Set(docs.map(d => d._id)).size, docs.length); assert.ok(docs.some(d => d.flags?.["expedicion-chult"]?.herbalTool));
  const { buildChultCatalogItem, chultCatalogEntries } = await imp("aa-bridge"); assert.equal(buildChultCatalogItem("ec_herb_ghostLeaf"), null); assert.ok(chultCatalogEntries().every(e => !/^ec_(herb|hm|mp)_/.test(e.id)));
  const herbs = actor(); await Camp.giveHerbs(herbs, 3); assert.equal(Camp.herbQty(herbs), 3, "para Heridas Graves");
}

// El compendio que ya está en el mundo se queda sin las hierbas y sin sus carpetas; las que haya puesto el DJ, ni tocarlas.
{
  const P = await imp("items-pack"), store = new Map([["expHamHrb0000001", { _id: "expHamHrb0000001" }]]), folders = new Map([["expFldHamForest1", { id: "expFldHamForest1", name: "Hamund" }], ["mia", { id: "mia", name: "Mía" }]]);
  const pack = { collection: "expedicion-chult.objetos", locked: false, configure: async () => {}, folders: { get contents() { return [...folders.values()]; }, [Symbol.iterator]: () => folders.values() }, getIndex: async () => [...store.values()],
    documentClass: { deleteDocuments: async (ids) => ids.forEach(i => store.delete(i)), createDocuments: async (d) => d.forEach(x => store.set(x._id, x)) } };
  const packs = game.packs, F = globalThis.Folder; game.packs = { get: () => pack };
  globalThis.Folder = { implementation: { createDocuments: async (d) => d.forEach(x => folders.set(x._id, { id: x._id, name: x.name })), updateDocuments: async () => {}, deleteDocuments: async (ids) => ids.forEach(i => folders.delete(i)) } };
  assert.equal(await P.syncItemsPack(), "updated"); assert.equal(store.size, P.itemDocs().length); assert.equal(store.has("expHamHrb0000001"), false); assert.deepEqual([...folders.keys()].sort(), [...P.itemFolders().map(f => f._id), "mia"].sort()); assert.equal(await P.syncItemsPack(), "current");
  game.packs = packs; globalThis.Folder = F;
}

// 3. Lo que se repartió con la copia antigua se pasa: los montones, por los suyos; lo demás, cambiando la marca. Una sola vez.
{
  const EC = "expedicion-chult", AA = "armas-ampliadas", a = actor({ type: "npc" });
  const put = (d, k, v) => { const p = k.split("."); let t = d; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
  const mk = (flags, system = {}, type = "consumable") => { const i = { type, flags: { [EC]: flags }, system: { quantity: 1, identified: false, ...system }, update: async (u) => { for (const [k, v] of Object.entries(u)) put(i, k, v); }, delete: async () => { a.items.splice(a.items.indexOf(i), 1); } }; return i; };
  a.items = [mk({ hamundHerb: "ghostLeaf" }, { quantity: 3 }), mk({ hamundHerb: "ghostLeaf" }, { identified: true, uses: { max: "4", spent: 1 } }), mk({ hamundHerb: "ghostLeaf", tincture: true }, { identified: true }), mk({ herbalMedExtra: "medicinalHerbs" }, { quantity: 5 }), mk({ mpPotion: "mpDarkvision" }, { identified: true }), mk({ hamundExtra: "naturesBounty" }, { identified: true }, "feat"), mk({ remedy: "malaria" })];
  a.effects = [mk({ hmAddiction: { id: "hmFlayleaf" } })]; a.flags = { [EC]: { mpNotebook: ["mpDarkvision"], mpSeen: ["kudzu"] }, [AA]: { mpNotebook: ["mpTracker"] } };
  const loose = mk({ hamundHerb: "fanana" }, { identified: true });
  aa = false; assert.equal(await H.adoptHerbs([a], [loose]), 0); aa = true;
  calls.length = 0; assert.equal(await H.adoptHerbs([a], [loose]), 7); assert.equal(refreshed, 1);
  assert.deepEqual(calls, [["hamund", "ghostLeaf", 3, { identified: null }], ["hamund", "ghostLeaf", 1, { identified: true }], ["update", { "system.uses.max": "4", "system.uses.spent": 1 }], ["bulk", 5, { identified: null }]]);
  assert.deepEqual(a.items.map(i => i.flags[AA]), [{ hamundHerb: "ghostLeaf", tincture: true }, { mpPotion: "mpDarkvision" }, { hamundExtra: "naturesBounty" }, undefined]); assert.deepEqual(loose.flags[AA], { hamundHerb: "fanana" });
  assert.equal(a.effects[0].flags[AA].hmAddiction.id, "hmFlayleaf"); assert.deepEqual(a.flags[AA].mpNotebook, ["mpTracker", "mpDarkvision"]); assert.deepEqual(a.flags[AA].mpSeen, ["kudzu"]); assert.equal(a.flags[EC].mpNotebook, undefined);
  assert.equal(await H.adoptHerbs([a], [loose]), 0, "la segunda vez no hay nada");
  globalThis.HerbolarioAlquimia.hamund.giveHamundHerb = async () => []; a.items = [mk({ hamundHerb: "ghostLeaf" })]; assert.equal(await H.adoptHerbs([a], []), 0); assert.equal(a.items.length, 1, "si no se puede crear, no se pierde");
}
{ // La Antiplaga es la suya, y sirve contra las enfermedades de Chult.
  const { saveSpec } = await imp("saves"), sick = { ...members[0], effects: [] }, base = saveSpec("dysentery", sick), safe = saveSpec("dysentery", { ...sick, effects: [{ flags: { "armas-ampliadas": { hamundEffect: "hmAntiplague" } } }] });
  assert.notDeepEqual(safe, base);
}

// 4. Terreno conocido: solo al volver, no por haber dormido allí.
const at = hexKeyOf(10, 24); Object.assign(here, { i: 10, j: 24 });
const known = () => S.knownGround(S.getState(), at), base = { phase: "idle", dawnStep: 0, visitedHexes: [at], ground: { key: at, known: false } };
setState(base); assert.equal(known(), false); assert.equal(navPreviewInfo(S.getState(), { zone: "jungle", key: at }, rules, false).revisitAdv, false, "ayer durmieron aquí: no es ventaja");
setState({ ...base, phase: "travel", stopped: null, inPlace: false, hexes: { allowed: 3, moved: 0, path: [at] }, encounters: [{ slot: "morning" }, { slot: "afternoon" }], startKey: at, plan: { destination: null } });
const token = game.scenes.get("chult").tokens[0]; token.update = async ({ x, y }) => { here.i = x; here.j = y; }; game.scenes.get("chult").grid.getTopLeftPoint = (o) => ({ x: o.i, y: o.j });
await Day.step(0); const first = S.getState().ground; assert.equal(first.known, false, "la primera vez que lo pisan");
await Day.step(3); assert.deepEqual(S.getState().ground, { key: at, known: true }, "han vuelto"); assert.equal(known(), true);
await S.resetDay({ day: 20 }); assert.equal(known(), true, "y al día siguiente lo siguen conociendo");

// 5. Ir sin guía: pesa en la orientación, el agua, el forrajeo y los encuentros de día.
const extra = (kind, zone = "jungle") => { const [a, b] = [false, true].map(bare => computeDC(kind, { zone, rules, weather: { sky: "light" }, bare }).parts.reduce((n, p) => n + p.value, 0)); return a - b; };
assert.equal(extra("nav"), 0, "donde ya habían estado, no");
setState(base); assert.deepEqual(["nav", "water", "forage", "hunt"].map(k => extra(k)), [3, 2, 2, 0]); assert.equal(Day.nightOrDay("morning"), -1); assert.equal(Day.nightOrDay("night"), 0);
assert.match(guideCardHTML(), /Navigation \+3 DC/); assert.match(hudCardHTML({ gm: true }), /data-guide-do="choose"/); assert.match(hudCardHTML({ gm: false }), /Navigation \+3 DC/); assert.doesNotMatch(hudCardHTML({ gm: false }), /data-guide-do="choose"/);
settings.set("expedicion-chult.guides", ["b"]); assert.equal(extra("nav"), 0, "un PNJ guía del DJ también vale"); settings.set("expedicion-chult.guides", []);
const off = structuredClone(rules); off.extras.noGuide = false; settings.set("expedicion-chult.rules", off); assert.equal(extra("nav"), 0); assert.equal(G.noGuideText({ anywhere: true }), "");
settings.set("expedicion-chult.rules", { ...structuredClone(rules), mods: { ...rules.mods, noGuideNav: 5, noGuideWater: 0 } }); assert.equal(G.noGuideText(), "Navigation +5 DC, forage +2 DC, more daytime encounters (−1)"); settings.set("expedicion-chult.rules", structuredClone(rules));
// Contratar a alguien lo quita y, si nadie orientaba, orienta él; despedirlo lo devuelve.
setState({ ...base, plan: { navigatorId: null } }); await G.hireGuide("shago", "deal"); assert.equal(extra("water"), 0); assert.equal(S.getState().plan.navigatorId, "guide");
await G.dismissGuide(); assert.equal(S.getState().plan.navigatorId, null); assert.equal(extra("water"), 2);
// El cuadro empieza en «Sin guía», y elegirlo con uno contratado lo despide.
const DV = foundry.applications.api.DialogV2; let html = ""; DV.wait = async (o) => { html = o.content; return { key: "none" }; };
await chooseGuide(); assert.match(html, /value="none" checked/); assert.doesNotMatch(html, /undefined|NaN|EXP\.[A-Z]/);
await G.hireGuide("eku", "deal"); await chooseGuide(); assert.match(html, /value="eku" checked/); assert.equal(G.currentGuide(), null);
assert.ok(members.length && dice && messages.length); console.log("HERBS_SHARED_OK");
