/**
 * Clima vivo (1.42.0): el cambio de tiempo de la tarde y de la noche pasa de verdad (y la turbonada pide la prueba de
 * tormenta a quien duerme sin refugio), y el pronóstico: se tira en secreto al llegar la noche, se puede leer el cielo
 * una vez y al amanecer el clima es el pronosticado.
 * Uso: node tests/weather-day.test.mjs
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

let nextD20 = 15;
globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { const m = /\+ (\d+)/.exec(this.formula); this.total = /1d100/.test(this.formula) ? 99 : nextD20 + (m ? Number(m[1]) : 0); return this; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {}, call() { return true; } };
const posted = [];
globalThis.ChatMessage = { create: async (d) => { posted.push(d); return d; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 10], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.publicCards", {}]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true, targets: new Set() }, users: { activeGM: null, filter: (f) => [game.user].filter(f) },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null }, messages: { get: () => null }, dice3d: null,
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;
function mkActor(id, { sur = 0, nat = 0 } = {}) {
  const a = { id, name: id, type: "character", flags: {}, items: [], effects: [], isOwner: true,
    system: { attributes: { exhaustion: 0, hp: { value: 10, max: 30 } }, skills: { sur: { total: sur }, nat: { total: nat } } } };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  return a;
}
const party = [mkActor("ana", { sur: 2, nat: 6 }), mkActor("beto", { sur: 4 })];
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party, find: (f) => party.find(f) };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));

const WD = await imp("weather-day.mjs");
const { getState, updateState, resetDay } = await imp("state.mjs");

// 1. Cambio de tiempo: puro.
const day = { sky: "light", temp: "humid", fog: true, event: null, shift: { slot: "afternoon", kind: "downpour", sky: "heavy", temp: "humid" } };
assert.equal(WD.shiftedWeather(day, "night"), null, "no es su momento");
const pm = WD.shiftedWeather(day, "afternoon");
assert.equal(pm.sky, "heavy"); assert.equal(pm.fog, false, "por la tarde ya no hay niebla");
assert.deepEqual(pm.morning, { sky: "light", temp: "humid", fog: true });
assert.equal(pm.shift.applied, true);
assert.equal(WD.shiftedWeather(pm, "afternoon"), null, "una sola vez");

// 2. Al acampar se aplica y sale su tarjeta.
await updateState({ phase: "travel", weather: day });
posted.length = 0;
await WD.applyWeatherShift("afternoon");
assert.equal(getState().weather.sky, "heavy");
assert.match(posted.at(-1)?.content ?? "", /Weather\.Shift\.downpour/);

// 3. Turbonada de noche: prueba de tormenta para quien no tiene refugio logrado ni choza diminuta.
const squall = { sky: "heavy", temp: "humid", shift: { slot: "night", kind: "squall", sky: "storm", temp: "humid" } };
assert.deepEqual(WD.squallSaves({ weather: squall, camp: { shelter: { success: true } } }, party), [], "con refugio, a cubierto");
assert.deepEqual(WD.squallSaves({ weather: squall, camp: { campWard: { tinyHut: true } } }, party), [], "choza diminuta");
assert.deepEqual(WD.squallSaves({ weather: squall, camp: {} }, party).map(x => `${x.actorId}:${x.kind}`), ["ana:storm", "beto:storm"]);
assert.deepEqual(WD.squallSaves({ weather: { ...squall, shift: { ...squall.shift, kind: "calms", sky: "light" } }, camp: {} }, party), []);

// 4. Pronóstico: se tira en secreto al llegar la noche (con calma chicha, tormenta segura) y sobrevive al cambio de día.
settings.set("dnd-tomb-annihilation.day", 10);
await updateState({ phase: "night", startZone: "jungle", weather: { sky: "clear", temp: "humid", event: "eerieCalm" }, camp: {} });
await WD.prepareForecast({ zone: "jungle" });
let f = getState().forecast;
assert.equal(f.day, 11); assert.equal(f.weather.sky, "storm", "tras la calma chicha, tormenta");
assert.equal(f.zone, "jungle"); assert.equal(f.read, null);
await WD.prepareForecast({ zone: "jungle" });
assert.equal(getState().forecast.weather.sky, "storm", "no se vuelve a tirar");

// 5. Leer el cielo: el mejor en Supervivencia o Naturaleza (Ana, Naturaleza +6), CD 13, una vez por noche.
nextD20 = 9; posted.length = 0;
let r = await WD.readSky();
assert.equal(r.ok, true); assert.equal(r.name, "ana"); assert.equal(r.skill, "nat"); assert.equal(r.total, 15);
assert.match(posted.at(-1).content, /Forecast\.Ok/);
await assert.rejects(() => WD.readSky(), /Forecast\.AlreadyRead/);
assert.equal(WD.forecastChip(getState(), { gm: false }).includes("Weather.Sky.storm"), true, "leído: lo ven todos");

// 6. Al día siguiente el clima es el pronosticado (si empiezan en la misma zona) y el pronóstico se gasta.
await resetDay({ day: 10 });
settings.set("dnd-tomb-annihilation.day", 11);
assert.equal(getState().forecast.day, 11, "sobrevive al cambio de día");
const w = await WD.weatherForToday({ zone: "jungle", rules: DEFAULT_RULES });
assert.equal(w.sky, "storm"); assert.equal(w.forecast, true);
assert.equal(getState().forecast, null);
// Sin pronóstico (o de otra zona), se tira como siempre.
await updateState({ forecast: { day: 11, zone: "swamp", weather: { sky: "clear", temp: "humid" }, read: null } });
const w2 = await WD.weatherForToday({ zone: "jungle", rules: DEFAULT_RULES });
assert.equal(w2.forecast, undefined);

// 7. Fallar la lectura: el cielo engaña; los jugadores no ven nada, el DJ sí (marcado como no leído).
await updateState({ phase: "night", forecast: { day: 12, zone: "jungle", weather: { sky: "heavy", temp: "humid" }, read: null } });
nextD20 = 2;
r = await WD.readSky();
assert.equal(r.ok, false);
assert.equal(WD.forecastChip(getState(), { gm: false }), "", "fallo: los jugadores no lo ven");
assert.match(WD.forecastChip(getState(), { gm: true }), /Weather\.Sky\.heavy/);
assert.match(WD.forecastChip(getState(), { gm: true }), /Forecast\.Unread/);

console.log("weather-day OK");
