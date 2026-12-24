/** 1.53.0: las hierbas llegan al Herbolario que se use, sin identificar; terreno conocido e ir sin guía. */
import assert from "node:assert/strict";
import { members, setState, settings } from "./helpers/world.mjs";
import { dice, here, hexKeyOf, messages, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const [Ham, MP, Camp, Adopt, G, Day, S] = await Promise.all(["hamund", "medica-plantarum", "camp", "herb-adopt", "guides", "day", "state"].map(imp));
const { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { navPreviewInfo } = await imp("apps/panel"), { guideCardHTML, chooseGuide } = await imp("apps/guide-view"), { hudCardHTML } = await imp("hud");
(await imp("trip-mods")).initTripMods();
setDay(20);

// 1. Con Armería y Botica activa, todo lo entrega su Herbolario; lo del forrajeo, según su ajuste.
let aa = true, needId = true; const calls = [];
const get = game.modules.get, sget = game.settings.get;
game.modules.get = (id) => (id === "armas-ampliadas" ? { active: aa } : get(id));
game.settings.get = (m, k) => (m === "armas-ampliadas" ? needId : sget(m, k));
const spy = (kind) => async (...a) => { calls.push([kind, ...a.slice(1)]); return [{ id: kind, update: async (u) => calls.push(["update", u]) }]; };
globalThis.HerbolarioAlquimia = { openHerbalism() {}, hamund: { giveHamundHerb: spy("hamund"), giveWildHerbalMed: spy("wild"), giveMedicinalHerbs: spy("bulk") }, medicaPlantarum: { giveMpIngredient: spy("mp") } };
const own = { id: "x", type: "character", name: "Ana", items: [], getFlag: () => null, setFlag: async () => {}, createEmbeddedDocuments: async (_t, d) => { own.items.push(...d); return d; } };
await Ham.giveHamundHerb(own, "ghostLeaf", 1, { identified: false }); await Ham.giveMedicinalHerbs(own, 3, { identified: false }); await Ham.giveWildHerbalMed(own, "hmTrollOil", 1, { identified: false }); await MP.giveMpIngredient(own, "kudzu", 2, { identified: false });
await Ham.giveHamundHerb(own, "ghostLeaf", 1);
assert.deepEqual(calls, [["hamund", "ghostLeaf", 1, { identified: null }], ["bulk", 3, { identified: null }], ["wild", "hmTrollOil", 1, { identified: null }], ["mp", "kudzu", 2, { identified: null }], ["hamund", "ghostLeaf", 1, { identified: true }]]);
assert.equal(own.items.length, 0, "nada con la marca de Expedición");
const found = { hamundHerbs: [{ id: "ghostLeaf", name: "Ghost Leaf" }], wildHerbalMed: { id: "hmTrollOil", name: "Troll Oil" }, medicinalHerbs: 2 };
assert.doesNotMatch(Camp.gainsText(found), /Ghost|Troll/); needId = false; assert.match(Camp.gainsText(found), /Ghost Leaf, Troll Oil/); needId = true;

// Lo que se encuentra sale de su tabla, que trae la flora de Amethyst Dragon; y esa también se entrega.
globalThis.HerbolarioAlquimia.hamund.rollBiomeHerb = (biome, rarity) => ({ id: "ad_umbraleaf", name: "Hojaumbra", en: "Umbraleaf", biome, rarity });
assert.deepEqual(Ham.herbsFromForage(21, "forest").map(h => [h.id, h.rarity]), [["ad_umbraleaf", "common"], ["ad_umbraleaf", "rare"]]);
assert.equal(Ham.pickHerbForLoot({ rarity: "rare" }).id, "ad_umbraleaf", "en los alijos, también");
calls.length = 0; await Ham.giveHamundHerb(own, "ad_umbraleaf", 1, { identified: false }); assert.deepEqual(calls, [["hamund", "ad_umbraleaf", 1, { identified: null }]]);
delete globalThis.HerbolarioAlquimia.hamund.rollBiomeHerb; assert.ok(Ham.herbsFromForage(21, "forest").every(h => !h.id.startsWith("ad_")));

// 2. Las de antes se pasan, con su cantidad y sus cargas; las tinturas y lo demás, ni tocarlos.
const mk = (flags, system = {}) => ({ flags: { "expedicion-chult": flags }, system: { quantity: 1, identified: false, ...system }, delete: async function () { own.items.splice(own.items.indexOf(this), 1); } });
own.items = [mk({ hamundHerb: "ghostLeaf" }, { quantity: 3 }), mk({ hamundHerb: "ghostLeaf" }, { identified: true, uses: { max: "4", spent: 1 } }), mk({ hamundHerb: "ghostLeaf", tincture: true }), mk({ herbalMedExtra: "medicinalHerbs" }, { quantity: 5 }), { flags: {}, system: {} }];
calls.length = 0; assert.equal(await Adopt.adoptHerbs([own]), 3); assert.equal(own.items.length, 2);
assert.deepEqual(calls, [["hamund", "ghostLeaf", 3, { identified: null }], ["hamund", "ghostLeaf", 1, { identified: true }], ["update", { "system.uses.max": "4", "system.uses.spent": 1 }], ["bulk", 5, { identified: null }]]);
globalThis.HerbolarioAlquimia.hamund.giveHamundHerb = async () => []; own.items = [mk({ hamundHerb: "ghostLeaf" })]; assert.equal(await Adopt.adoptHerbs([own]), 0); assert.equal(own.items.length, 1, "si no se puede crear, no se pierde");

// 3. Sin Armería y Botica, las propias: sin identificar, y no valen para cocer hasta saber qué son.
aa = false; own.items = []; assert.equal(await Adopt.adoptHerbs([own]), 0); await Ham.giveMedicinalHerbs(own, 2, { identified: false });
assert.equal(own.items[0].system.identified, false); assert.equal(Ham.medicinalHerbsQty(own), 0); assert.equal(Camp.herbQty(own), 0); own.items[0].system.identified = true; assert.equal(Ham.medicinalHerbsQty(own), 2);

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
