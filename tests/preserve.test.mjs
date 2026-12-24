/** 1.54.0: secar y ahumar lo que sobra de la cena. Equipo, sal, humo, tiempo y ruido. */
import assert from "node:assert/strict";
import { T, members, partyActor, setState, settings } from "./helpers/world.mjs";
import { dice, liven, messages, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const P = await imp("preserve"), Camp = await imp("camp"), { DEFAULT_RULES: rules } = await imp("data/rules"), { getState } = await imp("state"), { getReserve, needsFor } = await imp("supplies");
const { resolveCamp } = await imp("consume"), { buildShelterGearItem, SHELTER_GEAR_BY_KEY: GEAR } = await imp("data/shelter-gear"), { activityGuideHTML } = await imp("apps/activity-guide"), { CampApp } = await imp("apps/camp-app");
members.forEach(liven); setDay(30);
const [ana, beto] = members;
const kinds = () => Camp.availableActivities({ zone: "jungle", pace: "normal", rules });

// 1. Sin equipo no sale; con él, sí; y con las reglas apagadas, tampoco.
assert.ok(!kinds().includes("preserve"));
const [kit] = await beto.createEmbeddedDocuments("Item", [buildShelterGearItem(GEAR.dryingKit)]);
assert.ok(kinds().includes("preserve"));
for (const k of ["preserveFood", "freshFood"]) assert.equal(P.canPreserve({ ...rules, extras: { ...rules.extras, [k]: false } }), false, k);

// 2. La CD: el sol y la temporada seca ayudan; la lluvia, la niebla y la picadora, no.
const dc = (weather, extra = {}) => Camp.activityDC("preserve", { zone: "jungle", rules, weather, ...extra }).dc;
assert.equal(dc({ sky: "clear" }), 10); assert.equal(dc({ sky: "clear", season: "dry" }), 8); assert.equal(dc({ sky: "light" }), 13);
assert.equal(dc({ sky: "heavy", fog: true, season: "rains" }), 19); assert.equal(dc({ sky: "storm" }), 17); assert.equal(dc({ sky: "clear" }, { meatgrinder: true }), 12);
for (const p of P.preserveDC({ weather: { sky: "storm", fog: true, season: "rains" }, meatgrinder: true }).parts) assert.doesNotMatch(p.label, /EXP\./);

// 3. Cuánto se seca: primero el humo; con sal, 10 lb por bolsa; nunca más de lo que permite la tirada ni de lo que sobra.
assert.deepEqual([P.dryCapacity(9, 10), P.dryCapacity(10, 10), P.dryCapacity(15, 10)], [0, 10, 20]);
assert.deepEqual(P.dryPlan(12, { room: 20, salt: 0 }), { dried: 5, salt: 0 }, "solo humo");
assert.deepEqual(P.dryPlan(12, { room: 20, salt: 5 }), { dried: 12, salt: 1 });
assert.deepEqual(P.dryPlan(40, { room: 20, salt: 5 }), { dried: 20, salt: 2 });
assert.deepEqual(P.dryPlan(4, { room: 10, salt: 5 }), { dried: 4, salt: 0 }, "poco: basta el humo");
assert.deepEqual(P.dryPlan(12, { room: 20, salt: 1, fire: false }), { dried: 10, salt: 1 }, "sin fuego, solo la sal");
assert.deepEqual(P.dryPlan(12, { room: 20, salt: 0, fire: false }), { dried: 0, salt: 0 });

// 4. Un campamento entero: cazan de más, uno seca, y la sal sale de quien la lleva.
const reserve = () => partyActor.flags["expedicion-chult"].reserve;
const need = members.reduce((n, a) => n + needsFor(a, { sky: "clear", temp: "humid" }, rules).food, 0);
const evening = async ({ choice = "preserve", dry = 20, shelter = {} } = {}) => {
  Object.assign(reserve(), { water: 60, raw: 0, food: 3, feed: 0 });
  settings.set("expedicion-chult.state", {}); setState({ phase: "camp", inPlace: true, weather: { sky: "clear", temp: "humid", fog: false, event: null }, camp: { shelter,
    choices: { a: "hunt", b: choice }, results: { a: { key: "hunt", success: true, food: need + 14 }, b: { key: choice, success: dry > 0, dry } } } });
  dice.value = 1; messages.length = 0;
  const c = await resolveCamp();
  return { c, food: getReserve().food, card: messages.find(m => m.flags?.["expedicion-chult"]?.kind === "supper")?.content ?? "" };
};
let r = await evening({ choice: "rest", dry: 0 });
assert.equal(r.food, 3); assert.equal(r.c.freshSpoiled, 14); assert.equal(r.c.dried, 0);
r = await evening();
assert.equal(r.food, 8, "sin sal: 5 lb al humo"); assert.equal(r.c.freshSpoiled, 9); assert.equal(kit.system.uses.spent, 1); assert.ok(r.card.includes("smoked"), r.card);
const [salt] = await ana.createEmbeddedDocuments("Item", [buildShelterGearItem(GEAR.curingSalt)]);
assert.equal(P.partySalt(), 5);
r = await evening();
assert.equal(r.food, 17); assert.equal(r.c.freshSpoiled, 0); assert.equal(salt.system.quantity, 4, "solo la que hizo falta"); assert.ok(r.card.includes(T["EXP.Preserve.Dried"]));
r = await evening({ dry: 0 });
assert.equal(r.food, 3, "con un fallo no se guarda nada"); assert.equal(salt.system.quantity, 4); assert.equal(kit.system.uses.spent, 2);

// 5. La tirada: ventaja con útiles de cocinero, y el resultado dice cuánto deja lista.
setState({ phase: "camp", plan: { roles: { b: "none", c: "none" } }, weather: { sky: "clear", temp: "humid", fog: false } });
let config; beto.rollSkill = async (c) => { config = c; return [{ total: 16, dice: [] }]; }; beto.isOwner = true;
let res = await Camp.rollActivity(beto, "preserve", { zone: "jungle", rules, weather: { sky: "clear" }, travelled: true });
assert.equal(config.skill, "sur"); assert.equal(config.advantage, undefined); assert.equal(res.dry, 20); assert.match(Camp.gainsText(res), /20 lb/);
await beto.createEmbeddedDocuments("Item", [{ name: "Cook's Utensils", type: "tool", system: {} }]);
await Camp.rollActivity(beto, "preserve", { zone: "jungle", rules, weather: { sky: "clear" } }); assert.equal(config.advantage, true);

// 6. Se huele de lejos: cuenta como un cazador más. Y las ventanas lo explican.
assert.equal(P.driers({ camp: { choices: { a: "preserve", b: "hunt" } } }), 1);
assert.ok(activityGuideHTML("camp", { zone: "jungle", rules, weather: { sky: "clear" }, pace: "normal" }).includes(T["EXP.Guide.Act.preserve"].replace(/'/g, "'")));
setState({ phase: "camp", camp: { choices: { a: "hunt" }, results: { a: { key: "hunt", success: true, food: 40 } } } });
const html = await new CampApp()._renderHTML();
assert.match(html, /4 bags of curing salt left/); assert.doesNotMatch(html, /undefined|EXP\.Preserve/);
assert.ok(getState());
console.log("PRESERVE_OK");
