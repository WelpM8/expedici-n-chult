/** Identificadores y valores compartidos de Expedición por Chult. */
export const MODULE_ID = "expedicion-chult";
export const TOA_ID = "dnd-tomb-annihilation";
export const VERSION = "1.50.76";

/** Fases del día. */
export const PHASE = Object.freeze({ IDLE: "idle", TRAVEL: "travel", CAMP: "camp", NIGHT: "night" });

/** Zonas en el orden en que se muestran. */
export const ZONES = Object.freeze([
  "coast", "lake", "river", "grassland", "hill", "coastalJungle", "jungle", "deepJungle",
  "swamp", "mountain", "wasteland", "ruins", "ocean"
]);

/** Zonas de jungla (con tablas nuevas y niebla). */
export const JUNGLE_ZONES = Object.freeze(["coastalJungle", "jungle", "deepJungle"]);

/** Zonas con agua navegable o pescable. */
export const WATER_ZONES = Object.freeze(["coast", "lake", "river"]);

/** Cielo (mismas claves que el clima de ToA) y temperatura. */
export const SKIES = Object.freeze(["clear", "light", "heavy", "storm"]);
export const TEMPS = Object.freeze(["humid", "hot", "scorching"]);
export const RAINY = Object.freeze(["light", "heavy", "storm"]);

/** Atajo de traducción. */
export const loc = (key, data) => data ? game.i18n.format(`EXP.${key}`, data) : game.i18n.localize(`EXP.${key}`);
