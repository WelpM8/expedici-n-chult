/**
 * Historial del clima: cada día que termina deja su cielo y su temperatura (con el día) para que las rachas de
 * inundación y sequía (`computeWeatherStreak`) existan de verdad. Antes nadie lo escribía y `resetDay()` lo habría
 * borrado igualmente.
 * Uso: node tests/weather-history.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = a ?? {}; for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }

globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o) } };
const settings = new Map([["expedicion-chult.state", {}]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true }, users: { activeGM: null },
  i18n: { lang: "es", localize: (k) => k, format: (k) => k },
  settings: { get: (m, k) => structuredClone(settings.get(`${m}.${k}`)), set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;

const { appendWeatherHistory, getState, resetDay, updateState, WEATHER_HISTORY_MAX } = await imp("state.mjs");
const { computeWeatherStreak } = await imp("weather.mjs");

// 1. Lo que se guarda: sólo cielo, temperatura y día; sin clima no se añade nada; tope de días.
assert.deepEqual(appendWeatherHistory([], { sky: "heavy", temp: "humid", fog: true, event: "insects" }, 3), [{ day: 3, sky: "heavy", temp: "humid", event: "insects" }]);
assert.deepEqual(appendWeatherHistory([], { sky: "clear", temp: "hot" }, 4), [{ day: 4, sky: "clear", temp: "hot" }], "sin suceso, sin clave");
assert.deepEqual(appendWeatherHistory([{ day: 1, sky: "clear", temp: "hot" }], null, 2), [{ day: 1, sky: "clear", temp: "hot" }]);
let long = [];
for (let d = 1; d <= WEATHER_HISTORY_MAX + 4; d++) long = appendWeatherHistory(long, { sky: "light" }, d);
assert.equal(long.length, WEATHER_HISTORY_MAX);
assert.equal(long.at(-1).day, WEATHER_HISTORY_MAX + 4);
// El mismo día no se apunta dos veces (se corrige: el último clima de ese día manda).
assert.deepEqual(appendWeatherHistory([{ day: 5, sky: "light", temp: "humid" }], { sky: "storm", temp: "humid" }, 5), [{ day: 5, sky: "storm", temp: "humid" }]);

// 2. Al terminar el día, `resetDay()` guarda su clima y conserva el historial.
for (const [day, sky] of [[10, "heavy"], [11, "storm"], [12, "heavy"]]) {
  await updateState({ weather: { sky, temp: "humid", fog: false } });
  await resetDay({ day });
}
const s = getState();
assert.equal(s.weather, null, "el día nuevo empieza sin clima");
assert.deepEqual(s.weatherHistory.map(h => h.day), [10, 11, 12]);
assert.equal(computeWeatherStreak(s.weatherHistory).kind, "flooding", "tres días de lluvia fuerte: racha de inundación");

// 3. Lo que dejó ayer: tormenta (o monzón) y noche estrellada; y el clima de hoy lo recoge al tirarse.
const { afterOf } = await imp("weather.mjs");
assert.equal(afterOf([{ day: 1, sky: "storm" }]), "storm");
assert.equal(afterOf([{ day: 1, sky: "heavy", event: "monsoon" }]), "storm");
assert.equal(afterOf([{ day: 1, sky: "clear", event: "starryNight" }]), "stars");
assert.equal(afterOf([{ day: 1, sky: "storm" }, { day: 2, sky: "light" }]), null, "solo cuenta ayer");
assert.equal(afterOf([]), null);
await updateState({ weather: { sky: "clear", temp: "humid", event: "starryNight" } });
await resetDay({ day: 13 });
assert.equal(getState().weatherHistory.at(-1).event, "starryNight");

console.log("weather-history OK");
