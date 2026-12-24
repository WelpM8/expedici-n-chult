/**
 * 1.58.0: el equipo se ensucia (empapado, arenilla, moho) antes de desgastarse, y el desgaste solo pesa en lo desgastado.
 * Uso: node tests/gear-grime.test.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import { members, setState, settings } from "./helpers/world.mjs";

const MOD = "expedicion-chult", ROOT = new URL("../", import.meta.url);
const [es, en] = ["es", "en"].map(l => JSON.parse(fs.readFileSync(new URL(`lang/${l}.json`, ROOT), "utf8")).EXP);
const setPath = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const hooks = {}, fire = async (k, ...a) => { for (const f of hooks[k] ?? []) await f(...a); await new Promise(r => setTimeout(r, 5)); };
Hooks.on = (k, f) => { (hooks[k] ??= []).push(f); }; Hooks.once = Hooks.on;
globalThis.Roll = class { constructor(f) { this.formula = String(f); } static validate() { return true; } async evaluate() { this.total = 1; this.dice = []; return this; } async toMessage() { return {}; } };
globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (d) => d };
game.user.isActiveGM = true; game.users = Object.assign([game.user], { activeGM: game.user, get: () => game.user, contents: [game.user], filter: () => [] });
const partyDoc = settings.get("dnd5e.primaryParty").actor;
let seq = 0;
for (const a of [...members, partyDoc]) {
  a.update = async (p) => { for (const [k, v] of Object.entries(p)) setPath(a, k, v); };
  a.setFlag = async (s, k, v) => setPath(a, `flags.${s}.${k}`, structuredClone(v)); a.testUserPermission = () => true;
  a.createEmbeddedDocuments = async (_t, docs) => { for (const d of docs) { const e = { id: `e${++seq}`, ...structuredClone(d) }; e.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(e, k, structuredClone(v)); }; e.delete = async () => { a.effects.splice(a.effects.indexOf(e), 1); }; a.effects.push(e); } return docs; };
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) a.effects.splice(a.effects.findIndex(e => e.id === id), 1); };
}
const D = await import("../scripts/data/weather-events.mjs"), G = await import("../scripts/gear-grime.mjs"), W = await import("../scripts/weather-day.mjs"), Sh = await import("../scripts/data/shelter-gear.mjs");
const { availableActivities, gainsText } = await import("../scripts/camp.mjs"), { getRules } = await import("../scripts/settings.mjs"), { weatherImpacts } = await import("../scripts/weather.mjs");
W.initWeatherDay();
const [ana, beto] = members, people = members.filter(a => a.type === "character");
const give = (a, doc) => { const it = { ...structuredClone(doc), id: `it${++seq}`, actor: a }; it.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(it, k, v); }; it.getFlag = (s, k) => it.flags?.[s]?.[k]; a.items.push(it); return it; };
const arm = (a, name = "Espada") => give(a, { name, type: "weapon", system: { equipped: true, quantity: 1 } });
const empty = () => { for (const a of members) { a.items.length = 0; a.effects.length = 0; } };
const hit = async (weather) => { setState({ weather }); return W.applyGearWear({ flags: {} }, { rand: () => 0 }); };
const rain = { sky: "heavy", temp: "humid", event: "monsoon" }, ash = { sky: "clear", temp: "hot", event: "volcanicAsh" };

/* 1. Datos: cada suceso ensucia o desgasta, no las dos; textos en los dos idiomas; el manual los nombra todos. */
{
  const dirty = Object.values(D.GEAR_GRIME).flat();
  assert.equal(new Set(dirty).size, dirty.length);
  for (const e of [...dirty, ...D.GEAR_WEAR_EVENTS]) assert.ok(D.WEATHER_EVENTS.includes(e), e);
  for (const e of dirty) { assert.ok(!D.GEAR_WEAR_EVENTS.includes(e), e); assert.ok(D.weatherHazardKeys({ event: e }).includes("gearGrime"), e); }
  assert.ok(!D.weatherHazardKeys({ event: "monsoon", streak: { kind: "flooding" } }).includes("gearGrime"), "con inundación ya desgasta");
  assert.deepEqual(D.weatherHazardKeys({ event: "monsoon" }, { extras: { weatherEffects: false } }), []);
  for (const k of Object.keys(G.GRIME)) for (const l of [es, en]) { for (const t of ["Name", "Desc", "Button", "Applied"]) assert.ok(l.Weather.Grime[k][t], `${k}.${t}`); assert.ok(l.Hud.Impact.grime[k]); }
  const page = (await import("../scripts/data/manual-pages.mjs")).MANUAL_PAGES.find(p => p[0] === "weather")[2].toLowerCase();
  const rows = page.slice(page.indexOf("lo que le hace al equipo"));
  for (const e of [...dirty, ...D.GEAR_WEAR_EVENTS]) assert.ok(rows.includes(es.Weather.Event[e].toLowerCase()), `manual: ${e}`);
  assert.equal(W.weatherCardButtons(rain, getRules()).filter(b => b.action === "exp-gear-wear").length, 1);
  assert.ok(weatherImpacts(ash, getRules()).some(x => x.key === "grime.gritty"), "y en el HUD");
}

/* 2. Primero se ensucia; a la segunda sin limpiar, se desgasta. Protege quien debe. */
empty();
{
  arm(ana); arm(beto); give(beto, Sh.buildShelterGearItem(Sh.SHELTER_GEAR_BY_KEY.waxCloak));
  let r = await hit(rain);
  assert.equal(G.grimeOn(ana), "soaked"); assert.equal(G.grimeOn(beto), null, "la capa encerada"); assert.ok(r.protected.some(t => t.startsWith(beto.name)));
  assert.equal(W.gearWearInfo(ana), null, "aún no se desgasta"); assert.equal(String(ana.effects[0].changes[0].value), "-5");
  r = await hit(ash);
  assert.equal(G.grimeOn(ana), "gritty"); assert.equal(ana.effects.filter(e => e.flags[MOD].gearGrime).length, 1, "uno a la vez"); assert.equal(W.gearWearInfo(ana).level, 1); assert.equal(G.grimeOn(beto), "gritty", "la capa no para la ceniza"); assert.equal(W.gearWearInfo(beto), null);
  assert.ok(availableActivities({ zone: "jungle", pace: "normal", rules: getRules() }).includes("maintain"));
}

/* 3. Limpiar: el fuego y el sol solo secan; el mantenimiento limpia todo. */
{
  await G.soilGear(beto, "soaked"); assert.deepEqual(await G.cleanGrime(people, ["soaked"]), [beto.name]); assert.equal(G.grimeOn(ana), "gritty");
  await G.cleanGrime(); assert.equal(G.grimyMembers().length, 0); assert.equal(W.gearWearInfo(ana).level, 1, "el desgaste no se va con un trapo");
  assert.match(gainsText({ key: "maintain", cleanedGear: "Ana" }), /^[^,]*Ana$/, "sin decir que falta mantenimiento");
}

/* 4. El arma desgastada resta solo al usarla; la armadura, solo puesta; y lo de antes se corrige al cargar. */
empty();
{
  const sword = arm(ana), dagger = arm(ana, "Daga");
  await hit({ sky: "light", temp: "humid", event: "acidMist" }); await hit({ sky: "light", temp: "humid", event: "acidMist" });
  const info = W.gearWearInfo(ana); assert.equal(info.level, 2); assert.equal(info.itemId, sword.id); assert.deepEqual(info.eff.changes, []);
  const roll = async (item) => { const atk = { parts: [] }, dmg = { subject: { item, actor: ana }, rolls: [{ parts: ["1d8"] }] }; await fire("dnd5e.postBuildAttackRollConfig", { subject: { item, actor: ana } }, atk); await fire("dnd5e.preRollDamage", dmg); return [atk.parts, dmg.rolls[0].parts]; };
  assert.deepEqual(await roll(sword), [["-2"], ["1d8", "-2"]]); assert.deepEqual(await roll(dagger), [[], ["1d8"]]);
  info.eff.changes = [{ key: "system.rolls.attack.mwak.bonus", type: "add", value: "-2" }]; game.actors = Object.assign([...members], { get: (id) => members.find(a => a.id === id) });
  await fire("ready"); assert.deepEqual(info.eff.changes, [], "lo de versiones anteriores");
  empty();
  const mail = give(ana, { name: "Cota", type: "equipment", system: { equipped: true, quantity: 1 } });
  await hit({ sky: "light", temp: "humid", event: "acidMist" }); const w = W.gearWearInfo(ana); assert.equal(w.eff.changes[0].value, "-1");
  mail.system.equipped = false; await fire("updateItem", mail, { system: { equipped: false } }); assert.deepEqual(w.eff.changes, []);
  mail.system.equipped = true; await fire("updateItem", mail, { system: { equipped: true } }); assert.equal(w.eff.changes.length, 1);
}

/* 5. Con Armería y Botica, la arenilla ensucia las armas de fuego. */
empty();
{
  game.modules = new Map([["armas-ampliadas", { active: true }]]); globalThis.ArmasAmpliadas = { foulFirearms: async (a) => [`Mosquete de ${a.name}`] };
  const msg = { flags: {}, content: '<button data-action="exp-gear-wear">x</button>', setFlag: async () => {}, update: async (u) => { msg.content = u.content; } };
  setState({ weather: ash }); await W.applyGearWear(msg, { rand: () => 0 }); assert.match(msg.content, /Mosquete de/);
}
console.log("gear-grime OK");
