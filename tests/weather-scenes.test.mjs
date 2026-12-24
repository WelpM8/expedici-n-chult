/**
 * 1.50.74: escenas del clima, hexes que se ganan o se pierden, sucesos que se acaban con el cambio de tiempo y límite de
 * contagios por cena.
 * Uso: node tests/weather-scenes.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = a ?? {}; for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);

let nextDie = 3;
globalThis.Roll = class { constructor(f) { this.formula = f; } static validate(f) { return /^[\dd+\- ]+$/i.test(String(f)); } async evaluate() { this.total = /d/.test(this.formula) ? nextDie : Number(this.formula); this.dice = []; return this; } async toMessage() { return {}; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {}, call() { return true; } };
globalThis.CONST = { ACTIVE_EFFECT_MODES: { OVERRIDE: 5, ADD: 2 } };
const messages = [];
globalThis.ChatMessage = { create: async (d) => { const m = { id: `m${messages.length + 1}`, ...structuredClone(d) }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(m, k, structuredClone(v)); }; messages.push(m); return m; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 20], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.publicCards", {}], ["expedicion-chult.featsAuto", false]]);
const gm = { id: "gm", isGM: true, isActiveGM: true, active: true, targets: new Set() };
const away = { id: "u2", isGM: false, active: false };
const users = [gm, away];
globalThis.game = {
  user: gm, users: Object.assign(users, { activeGM: gm, get: (id) => users.find(u => u.id === id) ?? null, contents: users }),
  socket: { emit() {}, on() {} },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null },
  messages: { get: (id) => messages.find(m => m.id === id) ?? null, [Symbol.iterator]: () => messages[Symbol.iterator](), get contents() { return messages; } },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
function mkActor(id, owner) {
  const a = { id, name: id, type: "character", flags: {}, items: [], effects: [], isOwner: true, uuid: `Actor.${id}`,
    system: { attributes: { exhaustion: 0, hp: { value: 10, max: 30 } }, abilities: { wis: { mod: 0 }, con: { save: 0 } }, skills: { sur: { total: 2, value: 1 } } } };
  a.items.contents = a.items;
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.testUserPermission = (u) => u?.isGM || u?.id === owner;
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const it = { id: Math.random().toString(36).slice(2), ...d }; a.items.push(it); return it; });
  a.updateEmbeddedDocuments = async (_t, ups) => ups;
  a.skillTotals = [];
  a.rollSkill = async (config, dialog, message) => { a.lastSkill = { config, dialog, message }; return [{ total: a.skillTotals.shift() ?? 10, dice: [] }]; };
  a.rollSavingThrow = async () => [{ total: a.nextSave ?? 10, options: { advantageMode: 0 } }];
  return a;
}
const ana = mkActor("ana", "u1"), beto = mkActor("beto", "u2");
const party = [ana, beto];
const group = mkActor("group", "gm");
group.system.members = party.map(actor => ({ actor }));
group.unsetFlag = async () => {};
settings.set("dnd5e.primaryParty", { actor: group });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party, find: (f) => party.find(f) };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));
const hooks = {};
Hooks.on = (k, f) => { (hooks[k] ??= []).push(f); };
const { getState, updateState } = await imp("state.mjs");
const C = await imp("camp.mjs");
const W = await imp("weather-day.mjs");
const D = await imp("diseases.mjs");
C.initCamp();
W.initWeatherDay();
(await imp("shelter-fire.mjs")).initShelterFire();

const Sc = await imp("weather-scenes.mjs");
const { getReserve, setReserve } = await imp("supplies.mjs");
const { SCENES } = await imp("data/weather-events.mjs");
for (const a of party) { a.applyDamage = async (d) => { a.hurt = d[0]; }; a.system.skills.prc = { total: 5 }; a.system.skills.ath = { total: 1 }; a.unsetFlag = async () => {}; }

// 1. Hexes: antes de tirar la distancia se apuntan; de viaje cambian en el acto sin bajar de lo recorrido.
await updateState({ phase: "idle", weather: { sky: "light", event: "cloudSea" } });
beto.skillTotals = []; ana.skillTotals = [20];
let r = await Sc.resolveScene("vista");
assert.equal(r.ok, true); assert.equal(getState().weather.hexMod, 1);
await updateState({ phase: "travel", hexes: { allowed: 1, moved: 1 } });
assert.equal(await Sc.adjustTodayHexes(-1), 0, "lo recorrido no se quita");
await updateState({ hexes: { allowed: 2, moved: 0 } });
ana.skillTotals = [3];
r = await Sc.resolveScene("tracks");
assert.equal(r.ok, false); assert.equal(getState().hexes.allowed, 1, "seguir mal a la manada cuesta 1 hex");
await updateState({ inPlace: true });
assert.equal(await Sc.adjustTodayHexes(1), 0, "si se quedan, no hay hexes");
await updateState({ inPlace: false });

// 2. Daño: la mitad si supera; el socavón, nada.
ana.nextSave = 20; nextDie = 9;
r = await Sc.resolveScene("crevasse", { rand: () => 0 });
assert.deepEqual(ana.hurt, { value: 4, type: "bludgeoning" });
ana.hurt = null;
await Sc.resolveScene("sinkhole", { rand: () => 0 });
assert.equal(ana.hurt, null);
ana.nextSave = 2;
await Sc.resolveScene("sinkhole", { rand: () => 0 });
assert.equal(ana.hurt.value, 9);

// 3. Reserva: los peces se suman; en el incendio se pierde carga.
await setReserve({ food: 10, water: 10 });
ana.skillTotals = [15];
await Sc.resolveScene("gatherFish");
assert.equal(getReserve().food, 19);
ana.skillTotals = [2]; nextDie = 2;
await Sc.resolveScene("firebreak");
assert.equal(getReserve().food, 17);

// 4. Las voces: un efecto que no se repite.
ana.nextSave = 1;
ana.createEmbeddedDocuments = async (_t, docs) => { ana.effects.push(...docs); return docs; };
await Sc.resolveScene("whispers", { rand: () => 0 });
await Sc.resolveScene("whispers", { rand: () => 0 });
assert.equal(ana.effects.length, 1);
assert.equal(ana.effects[0].flags["expedicion-chult"].sporeNightmare, true, "se va con el descanso largo");
ana.effects.length = 0;

// 5. Botones: los de su suceso; la tromba, solo en canoa. Y el botón de cada escena vuelve a su escena.
const actions = (w, means) => W.weatherCardButtons(w, DEFAULT_RULES, { means }).map(b => b.action);
assert.ok(actions({ sky: "clear", event: "giantMigration" }, "foot").includes("exp-scene-tracks"));
assert.ok(!actions({ sky: "storm", event: "waterspout" }, "foot").includes("exp-scene-waterspout"));
assert.ok(actions({ sky: "storm", event: "waterspout" }, "canoe").includes("exp-scene-waterspout"));
for (const k of Object.keys(SCENES)) assert.equal(Sc.sceneOf(Sc.sceneAction(k)), k);
assert.equal(Sc.sceneOf("exp-scene-nada"), null);

// Lo que no cabe con el cielo nuevo se acaba.
const { shiftedWeather } = W;
const doused = shiftedWeather({ sky: "clear", temp: "hot", zone: "jungle", event: "wildfire", streak: { kind: "drought", days: 3 }, shift: { slot: "afternoon", kind: "cloudsIn", sky: "light", temp: "hot" } }, "afternoon");
assert.equal(doused.event, null); assert.equal(doused.endedEvent, "wildfire");
assert.equal(shiftedWeather({ sky: "light", temp: "humid", zone: "jungle", event: "spores", shift: { slot: "afternoon", kind: "downpour", sky: "heavy", temp: "humid" } }, "afternoon").event, "spores");


// 6. Una enfermedad del clima por cena aunque el suceso traiga varias, y dos contagios por persona como mucho.
const plan = { means: "foot" };
const supper = (weather, extra = {}) => D.supperExposures({ state: { plan, inPlace: false, weather }, list: [ana], terrain: "jungle", ...extra });
for (const x of [0, 0.5, 0.99]) {
  const got = await supper({ sky: "light", event: "bloodSwarm" }, { rand: () => x });
  assert.equal(got.length, 1);
  assert.ok(["leeches", "dengue", "yellowFever"].includes(got[0].kind));
}
ana.setFlag("expedicion-chult", "wetDays", 3);
const many = await supper({ sky: "heavy", event: "swampTide" }, { terrain: "swamp", rawDrinkers: ["ana"], rand: () => 0 });
assert.deepEqual(many.map(x => x.kind), ["dysentery", "bogRot"], "primero lo que bebió y pisó");

// Con la Picadora de carne: todas las del suceso y sin tope de salvaciones.
settings.set("expedicion-chult.meatgrinder", true);
{
  const swarm = await supper({ sky: "light", event: "bloodSwarm" }, { rand: () => 0 });
  assert.deepEqual(swarm.map(x => x.kind).sort(), ["dengue", "leeches", "yellowFever"]);
  ana.setFlag("expedicion-chult", "wetDays", 3);
  const every = await supper({ sky: "heavy", event: "swampTide" }, { terrain: "swamp", rawDrinkers: ["ana"], rand: () => 0 });
  assert.ok(every.length > D.MAX_SUPPER_SAVES + 1, `sin tope: ${every.map(x => x.kind)}`);
  assert.equal(new Set(every.map(x => x.kind)).size, every.length, "ninguna repetida");
}
settings.set("expedicion-chult.meatgrinder", false);

// 7. Objetos de viaje: como en un libro (sin nombrar módulos ni automatismos) y hacen lo que dicen.
const G = await imp("data/shelter-gear.mjs");
const docs = G.shelterGearDocs();
assert.equal(docs.length, 26);
for (const d of docs) {
  const text = d.system.description.value;
  assert.doesNotMatch(text, /m[oó]dulo|Expedici[oó]n por Chult|autom[aá]tic|<code>|Ampliadas|undefined/i, d.name);
  assert.ok(text.replace(/<[^>]+>/g, "").length > 250, `${d.name}: descripción floja`);
}
const give = (a, key, extra = {}) => { const it = { id: key, ...G.buildShelterGearItem(G.SHELTER_GEAR_BY_KEY[key]), ...extra }; it.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(it, k, v); }; a.items.push(it); return it; };
const salts = give(ana, "waterSalts");
let pure = await G.purifyWithSalts(party, 12);
assert.equal(pure.purified, 12); assert.equal(salts.system.quantity, 2, "12 galones: 3 sobres");
pure = await G.purifyWithSalts(party, 30);
assert.equal(pure.purified, 10, "con 2 sobres, 10 galones; el resto sigue sin hervir");
// Por rarezas: cada una limpia más, se gastan primero las corrientes y la legendaria no se gasta.
{
  const caro = { id: "caro", name: "Caro", items: [] };
  const tiers = G.SHELTER_GEAR_ITEMS.filter(d => d.gallons);
  assert.deepEqual(tiers.map(d => d.rarity), ["common", "uncommon", "rare", "veryRare", "legendary"]);
  assert.ok(tiers.every((d, i) => !i || (d.gallons > tiers[i - 1].gallons && d.cost > tiers[i - 1].cost)), "más rara, más galones");
  for (const d of tiers) {
    const doc = G.buildShelterGearItem(d);
    assert.equal(G.findShelterGearDef({ name: d.name, flags: {} }), d, `se reconoce por el nombre: ${d.name}`);
    assert.equal(G.findShelterGearDef(doc), d);
    assert.equal(doc.system.rarity, d.rarity);
  }
  const nacre = give(caro, "waterSaltsNacre"), common = give(caro, "waterSalts"), coral = give(caro, "waterSaltsCoral");
  assert.equal((await G.purifyWithSalts([caro], 20)).purified, 20);
  assert.deepEqual([common, coral, nacre].map(i => i.system.quantity), [1, 5, 5]);
  assert.equal((await G.purifyWithSalts([caro], 80)).purified, 80);
  assert.deepEqual([common, coral, nacre].map(i => i.system.quantity), [0, 0, 4], "5 + 50 + 25");
  const rain = give(caro, "waterSaltsFirstRain");
  const all = await G.purifyWithSalts([caro], 500);
  assert.equal(all.purified, 500); assert.equal(all.spent.length, 0);
  assert.deepEqual([nacre, rain].map(i => i.system.quantity), [4, 1], "la primera lluvia no se gasta ni deja gastar las otras");
}
const oil = give(beto, "pitchOil");
assert.equal(await G.spendPitchOil(beto), true); assert.equal(oil.system.quantity, 1);
assert.equal(await G.spendPitchOil(ana), false);
// Los ya repartidos con el texto antiguo se ponen al día; los que alguien haya reescrito, no.
oil.system.description.value = "<p>En Expedición por Chult: viejo</p>";
let changed = [];
beto.updateEmbeddedDocuments = async (_t, u) => { changed = u; };
assert.equal(await G.refreshGearDescriptions(party), 1);
assert.match(changed[0]["system.description.value"], /Calafates/);

// 8. 1.50.77: inquietud con los campos de dnd5e, inspiración, veneno y vadear lo hondo solo a pie.
{
  nextDie = 3;
  const made = [];
  for (const a of party) { a.effects = []; a.createEmbeddedDocuments = async (_t, docs) => { made.push(...docs); return docs; }; a.system.attributes.inspiration = false; }
  ana.system.skills.rel = { total: 3 }; ana.system.skills.nat = { total: 3 }; ana.system.skills.arc = { total: 3 };
  ana.skillTotals = [5];
  r = await Sc.resolveScene("grave");
  assert.equal(r.ok, false); assert.equal(made.length, 1);
  const changes = made[0].changes ?? made[0].system.changes;
  assert.deepEqual(changes.map(c => [c.key, c.value]), [["system.skills.prc.roll.mode", "-1"], ["system.skills.ins.roll.mode", "-1"]]);
  ana.skillTotals = [18];
  r = await Sc.resolveScene("grave");
  assert.equal(r.ok, true); assert.equal(ana.system.attributes.inspiration, true); assert.match(r.text, /Inspired/);
  ana.skillTotals = [18];
  assert.doesNotMatch((await Sc.resolveScene("elmo")).text, /Inspired/, "ya la tenía: no se dice que la gana");
  ana.hurt = null; ana.skillTotals = [4];
  await Sc.resolveScene("mushrooms");
  assert.deepEqual(ana.hurt, { value: 3, type: "poison" });
  const food = getReserve().food;
  ana.skillTotals = [15];
  await Sc.resolveScene("turtles");
  assert.equal(getReserve().food, food + 3);
  assert.ok(actions({ sky: "heavy", event: "floodedForest", streak: { kind: "flooding", days: 3 } }, "foot").includes("exp-scene-ford"));
  assert.ok(!actions({ sky: "heavy", event: "floodedForest", streak: { kind: "flooding", days: 3 } }, "canoe").includes("exp-scene-ford"));
  // Con libélulas no hay fiebres ni donde siempre lo hay.
  assert.equal(D.dawnMosquitoes([ana], "swamp").length, 1);
  assert.equal(D.dawnMosquitoes([ana], "swamp", { none: true }).length, 0);
}

console.log("WEATHER_SCENES_OK");
