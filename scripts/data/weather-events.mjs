/**
 * Clima vivo (1.42.0): los sucesos del clima de Chult y lo que cambia cada uno. Datos puros (sin Foundry): lo usan la
 * tirada del clima, las CD del día (`computeDC`), los encuentros, la distancia, la cena y el amanecer.
 *
 * Un suceso sale el ~30 % de los días (d20 ≥ 15, como antes) y se elige por peso entre los posibles con ese cielo, esa
 * zona y esa temperatura. `weatherMods(w, rules)` traduce el clima del día (con `after`, lo que dejó ayer, y `streak`,
 * la racha) a modificadores; con `rules.extras.weatherEffects` apagado no devuelve ninguno.
 */
const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
const WATERY = ["river", "lake", "swamp"];
const RAIN = ["light", "heavy"];
const WET = ["heavy", "storm"];
const HOT = ["hot", "scorching"];
const has = (list, v) => list.includes(v);

/**
 * Sucesos: `when(w)` dice si puede salir (w: { sky, temp, zone, fog, streak }), `weight` su peso al elegir.
 * El orden es el de la lista de sucesos (iconos, textos, pruebas).
 */
export const EVENTS = Object.freeze({
  monsoon: { icon: "fa-solid fa-wind", tone: "amber", weight: 3, when: (w) => has(WET, w.sky) },
  flashFlood: { icon: "fa-solid fa-house-flood-water", tone: "amber", weight: 3, when: (w) => has(WET, w.sky) && has(WATERY, w.zone) },
  mudslide: { icon: "fa-solid fa-hill-rockslide", tone: "amber", weight: 3, when: (w) => has(WET, w.sky) && has(["mountain", "hill"], w.zone) },
  treefall: { icon: "fa-solid fa-tree", tone: "coral", weight: 3, when: (w) => w.sky === "storm" && has([...JUNGLE, "swamp", "river", "ruins", "hill"], w.zone) },
  insects: { icon: "fa-solid fa-mosquito", tone: "amber", weight: 3, when: (w) => has(RAIN, w.sky) && !has(["mountain", "wasteland"], w.zone) },
  spores: { icon: "fa-solid fa-disease", tone: "amber", weight: 2, when: (w) => has(RAIN, w.sky) && has([...JUNGLE, "ruins", "swamp"], w.zone) },
  miasma: { icon: "fa-solid fa-smog", tone: "amber", weight: 3, when: (w) => !!w.fog && w.zone === "swamp" },
  volcanicAsh: { icon: "fa-solid fa-volcano", tone: "amber", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(["mountain", "wasteland", "ruins"], w.zone) },
  steamHaze: { icon: "fa-solid fa-water", tone: "amber", weight: 2, when: (w) => w.sky === "light" && has(HOT, w.temp) },
  wildfire: { icon: "fa-solid fa-fire", tone: "coral", weight: 3, when: (w) => w.sky === "clear" && has(HOT, w.temp) && (w.streak?.kind ?? w.streak) === "drought" && has([...JUNGLE, "grassland"], w.zone) },
  oppressiveHeat: { icon: "fa-solid fa-sun", tone: "amber", weight: 3, when: (w) => has(HOT, w.temp) },
  mirage: { icon: "fa-solid fa-eye-low-vision", tone: "amber", weight: 2, when: (w) => w.sky === "clear" && has(HOT, w.temp) && has(["coast", "grassland", "wasteland", "mountain"], w.zone) },
  starryNight: { icon: "fa-solid fa-star", tone: "jade", weight: 3, when: (w) => w.sky === "clear" },
  rainbow: { icon: "fa-solid fa-rainbow", tone: "jade", weight: 1, when: (w) => w.sky === "light" },
  eerieCalm: { icon: "fa-solid fa-wind", tone: "amber", weight: 1, when: (w) => has(["clear", "light"], w.sky) && (w.temp ?? "humid") === "humid" }
});

export const WEATHER_EVENTS = Object.freeze(Object.keys(EVENTS));
export const EVENT_ICON = Object.freeze(Object.fromEntries(WEATHER_EVENTS.map(k => [k, EVENTS[k].icon])));
export const EVENT_TONE = Object.freeze(Object.fromEntries(WEATHER_EVENTS.map(k => [k, EVENTS[k].tone])));

/** ¿Puede salir ese suceso con ese clima? (w: { sky, temp, zone, fog, streak }) */
export const eventPossible = (event, w = {}) => !!EVENTS[event]?.when({ temp: "humid", ...w });

/** Suceso del día, o null: d20 ≥ 15 y, entre los posibles, uno por peso. */
export function rollWeatherEvent({ zone = "jungle", sky = "light", temp = "humid", fog = false, streak = null, rand = Math.random } = {}) {
  const trigger = Math.floor(rand() * 20) + 1;
  if (trigger < 15) return null;
  const w = { zone, sky, temp, fog, streak };
  const pool = WEATHER_EVENTS.filter(k => eventPossible(k, w));
  if (!pool.length) return null;
  const total = pool.reduce((n, k) => n + EVENTS[k].weight, 0);
  let r = rand() * total;
  for (const k of pool) { r -= EVENTS[k].weight; if (r < 0) return k; }
  return pool.at(-1);
}

/** Sucesos que tapan la vista (calima): orientación y caza +2, vigías −5 de día. */
export const HAZE_EVENTS = Object.freeze(["volcanicAsh", "steamHaze", "wildfire"]);
/** Sucesos con humo o ceniza: a ritmo rápido, salvación de Constitución o cansancio. */
export const SMOKE_EVENTS = Object.freeze(["volcanicAsh", "wildfire"]);
/** Sucesos que embarran el camino: a pie, −1 hex salvo Supervivencia del orientador. */
export const SLOG_EVENTS = Object.freeze(["monsoon", "flashFlood", "mudslide"]);
/** CD de Supervivencia para no perder el hex en el barro (+2 en Picadora de carne). */
export const SLOG_DC = 13;
/** CD del árbol caído (Destreza) y su daño. */
export const TREEFALL = Object.freeze({ dc: 13, damage: "2d10", type: "bludgeoning" });

/** Racha del clima como texto (`"flooding"`, `"drought"`) o null. */
const streakOf = (w) => (typeof w?.streak === "string" ? w.streak : w?.streak?.kind) ?? null;

/**
 * Lo que cambia el clima de hoy. Las listas `nav`, `hunt`, `water`, `fish` son partes de CD `{ key, value }`
 * (etiqueta `DC.Mod.<key>`).
 */
export function weatherMods(w = {}, rules = {}) {
  const out = { nav: [], hunt: [], water: [], fish: [], watchDay: 0, watchNight: 0, slog: false, canoeHex: 0, smoke: false, rainRaw: false,
    extraWater: 0, supper: [], malariaAnywhere: false, herb: 0, card: null, stormTomorrow: false, haze: false };
  if (rules?.extras?.weatherEffects === false || !w) return out;
  const ev = w.event ?? null;
  const add = (list, key, value) => out[list].push({ key, value });
  if (HAZE_EVENTS.includes(ev)) { out.haze = true; add("nav", "haze", 2); add("hunt", "haze", 2); out.watchDay = -5; }
  if (SMOKE_EVENTS.includes(ev)) out.smoke = true;
  if (ev === "volcanicAsh") out.rainRaw = true;
  if (ev === "wildfire") add("hunt", "flee", -2);
  if (ev === "mirage") { add("nav", "mirage", 2); add("water", "mirage", 2); }
  if (SLOG_EVENTS.includes(ev)) out.slog = true;
  if (ev === "flashFlood") { out.canoeHex = 1; out.supper.push({ kind: "leeches", who: "foot" }); }
  if (ev === "spores") { out.supper.push({ kind: "fungal", who: "all" }); out.herb -= 2; }
  if (ev === "miasma") out.supper.push({ kind: "mist", who: "all" });
  if (ev === "insects") out.malariaAnywhere = true;
  if (ev === "oppressiveHeat") out.extraWater += 1;
  if (ev === "starryNight") out.watchNight = 5;
  if (ev === "treefall" || ev === "rainbow") out.card = ev;
  if (ev === "eerieCalm") out.stormTomorrow = true;
  if (w.after === "stars") add("nav", "stars", -2);
  if (w.after === "storm") add("hunt", "afterStorm", -2);
  const streak = streakOf(w);
  if (streak === "flooding") { add("water", "flooding", -2); add("fish", "flooding", 2); }
  if (streak === "drought") { add("water", "drought", 2); out.extraWater += 1; }
  return out;
}

/**
 * Hexes del día con el clima: en canoa, la crecida empuja (+`canoeHex`); a pie, el barro quita 1 hex si la prueba de
 * Supervivencia del orientador (`total`) no llega a `dc`. Sin hexes no hay barro que tirar.
 * @returns {{hexes: number, slog: {dc: number, total: number|null, ok: boolean}|null, current?: number}}
 */
export function weatherDistance(hexes, { means = "foot", mods = {}, total = null, dc = SLOG_DC } = {}) {
  const n = Math.max(0, Number(hexes) || 0);
  if (means === "canoe") return mods.canoeHex ? { hexes: n + mods.canoeHex, slog: null, current: mods.canoeHex } : { hexes: n, slog: null };
  if (!mods.slog || n <= 0) return { hexes: n, slog: null };
  const ok = total != null && Number(total) >= dc;
  return { hexes: ok ? n : n - 1, slog: { dc, total: total ?? null, ok } };
}
