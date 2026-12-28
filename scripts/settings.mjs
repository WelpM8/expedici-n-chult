/**
 * Ajustes del módulo y lectura de las reglas (preajuste + personalización del DM).
 */
import { MODULE_ID } from "./constants.mjs";
import { DEFAULT_RULES, OFFICIAL_PATCH } from "./data/rules.mjs";

const { mergeObject, deepClone } = foundry.utils;

/** Tarjetas que ven todos (el resto solo el DM). */
export const PUBLIC_CARDS_DEFAULT = Object.freeze({ weather: true, endTravel: true, camp: true, dawn: true, navigation: false, encounter: false });

/**
 * Los ajustes se recuerdan: en Foundry cada lectura recorre todos los del mundo, y dibujar el panel pide muchas.
 * Se olvidan en cuanto cambia cualquiera, antes de avisar a nadie.
 */
const remembered = new Map();
let remember = false;
const built = new Map();
export const forgetSettings = () => { remembered.clear(); built.clear(); };

/** Un ajuste ya montado con sus valores por defecto, una sola vez y compartido por todos: es SOLO PARA LEER. */
export function shared(key, build) {
  if (!remember) return build();
  if (!built.has(key)) built.set(key, build());
  return built.get(key);
}

export function registerSettings() {
  remember = true;
  for (const h of ["createSetting", "updateSetting", "deleteSetting", "clientSettingChanged"]) Hooks.on(h, forgetSettings);
  const reg = (key, cfg) => game.settings.register(MODULE_ID, key, { scope: "world", config: false, ...cfg, onChange: (...a) => { forgetSettings(); return cfg.onChange?.(...a); } });
  const opts = (key, choices) => Object.fromEntries(choices.map(c => [c, `EXP.Settings.${key}.${c}`]));

  reg("preset", { name: "EXP.Settings.preset.Name", hint: "EXP.Settings.preset.Hint", config: true, type: String,
    choices: opts("preset", ["journal", "official"]), default: "journal" });
  reg("meatgrinder", { name: "EXP.Settings.meatgrinder.Name", hint: "EXP.Settings.meatgrinder.Hint", config: true, type: Boolean, default: false });
  reg("mode", { name: "EXP.Settings.mode.Name", hint: "EXP.Settings.mode.Hint", config: true, type: String,
    choices: opts("mode", ["auto", "step"]), default: "auto" });
  reg("navRoll", { name: "EXP.Settings.navRoll.Name", hint: "EXP.Settings.navRoll.Hint", config: true, type: String,
    choices: opts("navRoll", ["gm", "player"]), default: "gm" });
  reg("useNewTables", { name: "EXP.Settings.useNewTables.Name", hint: "EXP.Settings.useNewTables.Hint", config: true, type: Boolean, default: true });
  reg("featsAuto", { name: "EXP.Settings.featsAuto.Name", hint: "EXP.Settings.featsAuto.Hint", config: true, type: Boolean, default: true });
  reg("incenseRest", { name: "EXP.Settings.incenseRest.Name", hint: "EXP.Settings.incenseRest.Hint", config: true, type: Boolean, default: true });
  reg("longRest", { name: "EXP.Settings.longRest.Name", hint: "EXP.Settings.longRest.Hint", config: true, type: String,
    choices: opts("longRest", ["ask", "always", "never"]), default: "ask" });
  reg("dawnSyncTime", { name: "EXP.Settings.dawnSyncTime.Name", hint: "EXP.Settings.dawnSyncTime.Hint", config: true, type: Boolean, default: true });
  reg("dawnHour", { name: "EXP.Settings.dawnHour.Name", hint: "EXP.Settings.dawnHour.Hint", config: true, type: Number, range: { min: 0, max: 23, step: 1 }, default: 6 });
  reg("calendariaSyncDay", { name: "EXP.Settings.calendariaSyncDay.Name", hint: "EXP.Settings.calendariaSyncDay.Hint", config: true, type: Boolean, default: false });
  reg("calendariaSyncWeather", { name: "EXP.Settings.calendariaSyncWeather.Name", hint: "EXP.Settings.calendariaSyncWeather.Hint", config: true, type: Boolean, default: true });
  reg("hudPlayers", { name: "EXP.Settings.hudPlayers.Name", hint: "EXP.Settings.hudPlayers.Hint", config: true, type: String,
    choices: opts("hudPlayers", ["full", "basic", "none"]), default: "full" });
  /** Por cuánto se multiplica la carta de cada posada (data/inns.mjs tiene lo de fábrica). */
  reg("innPrices", { type: Object, default: {}, onChange: () => Hooks.callAll(`${MODULE_ID}.journeyChanged`) });
  reg("reserveWeight", { name: "EXP.Settings.reserveWeight.Name", hint: "EXP.Settings.reserveWeight.Hint", config: true, type: String,
    choices: { auto: "EXP.Burden.Modes.auto", on: "EXP.Burden.Modes.on", off: "EXP.Burden.Modes.off" }, default: "auto", onChange: () => { Hooks.callAll(`${MODULE_ID}.burden`); Hooks.callAll(`${MODULE_ID}.journeyChanged`); } });
  /** Los precios que ha cambiado el DJ (`data/price-book.mjs`): `{ own, by }`. */
  reg("prices", { type: Object, default: {}, onChange: () => Hooks.callAll(`${MODULE_ID}.prices`) });
  /** Si la carta lleva también lo que añade el módulo, y cómo la ordena cada usuario. */
  reg("innExtras", { type: Boolean, default: true, onChange: () => Hooks.callAll(`${MODULE_ID}.innBooks`) });
  /** De día en la ciudad (city.mjs): `{ errands, chance, shops }`; lo que falte, de fábrica. */
  reg("city", { type: Object, default: {}, onChange: () => Hooks.callAll(`${MODULE_ID}.journeyChanged`) });
  reg("innView", { scope: "client", type: Object, default: {} });
  reg("stats", { scope: "world", config: false, type: Object, default: { days: [] } });
  reg("hudCard", { scope: "client", type: Object, default: {} });
  reg("hudCombatFold", { name: "EXP.Settings.hudCombatFold.Name", hint: "EXP.Settings.hudCombatFold.Hint", scope: "client", config: true, type: Boolean, default: true });
  reg("hideToaRegion", { name: "EXP.Settings.hideToaRegion.Name", hint: "EXP.Settings.hideToaRegion.Hint", scope: "client", config: true, type: Boolean, default: true,
    onChange: () => { try { globalThis.canvas?.manager?.hud?.render?.(); } catch { /* sin escena de Chult */ } } });
  reg("trail", { name: "EXP.Settings.trail.Name", hint: "EXP.Settings.trail.Hint", config: true, type: String,
    choices: opts("trail", ["none", "gm", "all"]), default: "gm", onChange: () => Hooks.callAll(`${MODULE_ID}.trail`) });
  reg("trailDays", { name: "EXP.Settings.trailDays.Name", hint: "EXP.Settings.trailDays.Hint", config: true, type: Number,
    choices: opts("trailDays", [0, 3, 5, 10, 20, 30]), default: 10, onChange: () => Hooks.callAll(`${MODULE_ID}.trail`) });
  reg("season", { name: "EXP.Settings.season.Name", hint: "EXP.Settings.season.Hint", config: true, type: String,
    choices: { auto: "EXP.Season.auto", dry: "EXP.Season.dry.Name", rains: "EXP.Season.rains.Name", storms: "EXP.Season.storms.Name", off: "EXP.Season.off" }, default: "auto",
    onChange: () => Hooks.callAll(`${MODULE_ID}.refreshPanel`) });
  reg("scarsMap", { name: "EXP.Settings.scarsMap.Name", hint: "EXP.Settings.scarsMap.Hint", config: true, type: String,
    choices: opts("trail", ["none", "gm", "all"]), default: "all", onChange: () => Hooks.callAll(`${MODULE_ID}.journeyChanged`) });
  reg("mapWeather", { name: "EXP.Settings.mapWeather.Name", hint: "EXP.Settings.mapWeather.Hint", config: true, type: Boolean, default: true, onChange: () => Hooks.callAll(`${MODULE_ID}.state`) });
  reg("myWeather", { name: "EXP.Settings.myWeather.Name", hint: "EXP.Settings.myWeather.Hint", scope: "client", config: true, type: Boolean, default: true, onChange: () => Hooks.callAll(`${MODULE_ID}.myWeather`) });
  reg("combatWeather", { name: "EXP.Settings.combatWeather.Name", hint: "EXP.Settings.combatWeather.Hint", config: true, type: Boolean, default: true });
  reg("ambience", { name: "EXP.Settings.ambience.Name", hint: "EXP.Settings.ambience.Hint", scope: "client", config: true, type: Boolean, default: true, onChange: () => Hooks.callAll(`${MODULE_ID}.ambience`) });
  reg("ambienceVolume", { name: "EXP.Settings.ambienceVolume.Name", hint: "EXP.Settings.ambienceVolume.Hint", scope: "client", config: true, type: Number, range: { min: 0, max: 1, step: 0.05 }, default: 0.35, onChange: () => Hooks.callAll(`${MODULE_ID}.ambience`) });
  reg("temperPace", { name: "EXP.Settings.temperPace.Name", hint: "EXP.Settings.temperPace.Hint", config: true, type: String,
    choices: opts("temperPace", ["slow", "normal", "fast"]), default: "normal" });
  reg("journey", { type: Object, default: {}, onChange: () => Hooks.callAll(`${MODULE_ID}.journeyChanged`) });
  reg("dsnTheme", { name: "EXP.Settings.dsnTheme.Name", hint: "EXP.Settings.dsnTheme.Hint", config: true, type: Boolean, default: true });
  reg("replaceTracker", { name: "EXP.Settings.replaceTracker.Name", hint: "EXP.Settings.replaceTracker.Hint", config: true, type: Boolean, default: true });
  reg("publicCards", { type: Object, default: { ...PUBLIC_CARDS_DEFAULT } });
  reg("rules", { type: Object, default: {} });
  reg("state", { type: Object, default: {}, onChange: () => Hooks.callAll(`${MODULE_ID}.state`) });
  reg("guides", { type: Array, default: [] });
  reg("tables", { type: Object, default: null });
  reg("rollModesDone", { type: Boolean, default: false });
  reg("rrBackup", { type: Object, default: null });
  reg("snapshot", { type: Object, default: null });
  reg("lastNotifiedVersion", { type: String, default: "" });
  game.settings.register(MODULE_ID, "welcomed", { scope: "client", config: false, type: Boolean, default: false });
}

/** Lee un ajuste propio. */
export function getSetting(key) {
  if (!remember) return game.settings.get(MODULE_ID, key);
  if (!remembered.has(key)) remembered.set(key, game.settings.get(MODULE_ID, key));
  // Listas y objetos, en copia: quien los pide puede cambiarlos sin tocar lo recordado.
  const value = remembered.get(key);
  return value && typeof value === "object" ? deepClone(value) : value;
}
export async function setSetting(key, value) {
  try { return await game.settings.set(MODULE_ID, key, value); } finally { forgetSettings(); }
}

/** Reglas efectivas: por defecto ← preajuste ← personalización del DM. */
export const getRules = () => deepClone(readRules());
/** Las mismas, sin copiar: solo para leerlas. */
export const readRules = () => shared("rules", buildRules);
function buildRules() {
  const rules = deepClone(DEFAULT_RULES);
  if (getSetting("preset") === "official") mergeObject(rules, deepClone(OFFICIAL_PATCH));
  mergeObject(rules, deepClone(getSetting("rules") ?? {}));
  return rules;
}

/** Guarda cambios del DM sobre las reglas (se fusionan con lo ya guardado). */
export async function saveRules(patch) {
  const custom = mergeObject(deepClone(getSetting("rules") ?? {}), deepClone(patch));
  return setSetting("rules", custom);
}

/** Borra la personalización (vuelve al preajuste). */
export const resetRules = () => setSetting("rules", {});

export const isMeatgrinder = () => !!getSetting("meatgrinder");

/** ¿Es pública esta tarjeta? */
export const isPublic = (kind) => ({ ...PUBLIC_CARDS_DEFAULT, ...(getSetting("publicCards") ?? {}) })[kind] ?? false;
