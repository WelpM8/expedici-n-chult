// 1.74.0: lo que hace la Picadora de carne con cada actividad, las ayudas, el refugio y las enfermedades.
import assert from "node:assert/strict";
import { T, members, setState, settings } from "./helpers/world.mjs";
import { dice, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const Camp = await imp("camp"), Day = await imp("day"), D = await imp("diseases"), S = await imp("saves"), Care = await imp("disease-care"), SF = await imp("shelter-fire"), { DEFAULT_RULES } = await imp("data/rules"), { JUNGLE_DISEASES } = await imp("data/diseases"), { getState } = await imp("state");
Camp.initCamp(); SF.initShelterFire();
const mg = (on) => settings.set("expedicion-chult.meatgrinder", on), both = (fn) => [false, true].map(on => { mg(on); return fn(); });
const [ana, bru, caro] = members, rules = structuredClone(DEFAULT_RULES);
setDay(5); settings.set("expedicion-chult.rules", {});
const storm = { sky: "storm", temp: "humid", event: null, season: null };
setState({ phase: "camp", inPlace: false, weather: storm, plan: { pace: "normal", means: "foot", roles: {} }, camp: { choices: {}, results: {}, march: {}, assist: {}, resolved: false } });

// Toda actividad con tirada sube 2, de día y de noche, y dice de dónde sale.
const zones = { fish: "river" }, sick = { id: "ef", name: "Malaria", disabled: false, flags: { "expedicion-chult": { disease: "malaria", stage: 1, managed: true } } };
bru.effects.push(sick);
assert.deepEqual(D.diseasesOf(bru), ["malaria"]);
const rolled = Object.keys(Camp.ACTIVITIES).filter(k => Camp.ACTIVITIES[k].dc);
assert.ok(rolled.length >= 14);
for (const key of rolled) {
  const [a, b] = [false, true].map(on => { mg(on); return Camp.activityDC(key, { zone: zones[key] ?? "jungle", pace: "normal", weather: storm, rules, meatgrinder: on, actor: ana, brewTier: 1 }); });
  assert.ok(a && b, key); assert.equal(b.dc - a.dc, 2, `${key}: ${a.dc} → ${b.dc}`);
  assert.ok(b.parts.some(p => p.value === 2 && (p.label === T["EXP.DC.Mod.meatgrinder"] || p.label === T["EXP.Rules.Meatgrinder"])), `${key} lo dice: ${JSON.stringify(b.parts)}`);
  assert.equal(b.parts.reduce((n, p) => n + p.value, 0), b.dc, key);
}

// Las ayudas de la marcha y al orientador dan el mismo dado: la Picadora no lo toca.
for (const a of [bru]) for (const k of ["sur", "prc", "inv", "med"]) a.system.skills[k] = { total: 6, value: 1, ability: "wis" };
for (const k of Camp.MARCH_KEYS.filter(k => k !== "herbs")) { const f = both(() => Day.assistFormula(bru, k, rules).formula); assert.deepEqual(f, ["1d8", "1d8"], k); }

// Refugio y fuego desde la actividad: quien ayuda suma su dado (antes se perdía) y las dos CD llevan la Picadora.
for (const a of [ana, bru, caro]) { a.system.skills.sur = { total: 4, value: 1 }; a.rollSkill = async () => [{ total: 12, dice: [] }]; }
const camp = async (on) => {
  mg(on); setState({ ...getState(), phase: "camp", weather: storm, camp: { choices: {}, results: {}, march: {}, assist: {}, resolved: false, shelterFire: null } });
  dice.queue.length = 0; dice.queue.push(5, 4);
  return SF.rollShelterFire({ actor: ana, shelterHelperId: bru.id, fireHelperId: caro.id, actors: [ana, bru, caro], weather: storm, rules, extraTinderboxes: 0, reserve: { tinderbox: 1 }, onSpendReserve: async () => {} });
};
const calm = await camp(false), hard = await camp(true);
assert.equal(calm.shelter.total, 17, "12 + 5 de quien ayuda"); assert.equal(calm.fire.total, 16); assert.match(calm.shelter.adds[0].reason, new RegExp(bru.name));
assert.equal(hard.shelter.dc - calm.shelter.dc, 2); assert.equal(hard.fire.baseDC - calm.fire.baseDC, 2); assert.equal(hard.shivDC - calm.shivDC, 2); assert.equal(hard.boilDC - calm.boilDC, 2);

// Enfermedades: contagio, salvación de la mañana y el aviso, los tres con la misma CD. Se puede cambiar en las reglas.
for (const k of Object.keys(JUNGLE_DISEASES)) for (const kind of [k, `${k}Cure`]) {
  const [a, b] = [false, true].map(on => S.saveSpec(kind, ana, { rules, meatgrinder: on }));
  if (!a) continue;
  assert.equal(b.dc - a.dc, 2, kind); mg(true); assert.equal(D.exposureDC(k, rules), b.dc, k);
}
assert.equal(S.saveSpec("malaria", ana, { rules: { ...rules, meatgrinder: { ...rules.meatgrinder, diseases: 0 } }, meatgrinder: true }).dc, 14);
// La clínica suma la suya: aquí se le pasa la CD sin ella.
assert.deepEqual(both(() => Care.afflictionsFor(bru).find(x => x.key === "malaria").dc), [14, 14]);
// Agua, comida y calor, como siempre.
for (const kind of ["malnutrition", "heat"]) { const [a, b] = [false, true].map(on => S.saveSpec(kind, ana, { rules, meatgrinder: on })); if (a) assert.equal(b.dc - a.dc, 2, kind); }
mg(false);
console.log(`MEATGRINDER_OK (${rolled.length} actividades)`);
