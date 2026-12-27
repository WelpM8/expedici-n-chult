/**
 * CD de las tiradas del viaje según la zona, el ritmo, el clima, el cartógrafo y la picadora de carne.
 */
import { RAINY, WATER_ZONES, loc } from "./constants.mjs";
import { weatherMods } from "./data/weather-events.mjs";

const BASE = {
  nav: (z) => z.nav,
  forage: (z) => z.forage,
  hunt: (z) => z.hunt,
  water: (z) => z.water
};

/** Otras fuentes de CD (guía, marcas del mapa): `(kind, ctx) => [{ label, value }]`. Con `ctx.bare` no se miran. */
export const DC_SOURCES = [];
/** Una fuente de otro módulo (API). Se añade una sola vez, y lo que no sea `{ label, value }` con un número no cuenta. */
const foreign = new Set();
export function registerDC(fn) {
  if (typeof fn !== "function" || foreign.has(fn)) return false;
  foreign.add(fn);
  DC_SOURCES.push((kind, ctx) => [fn(kind, ctx) ?? []].flat().filter(p => p?.label && Number.isFinite(p.value) && p.value));
  return true;
}
const extraParts = (kind, ctx) => (ctx.bare ? [] : DC_SOURCES.flatMap(f => { try { return f(kind, ctx) ?? []; } catch { return []; } }));

/**
 * @param {"nav"|"forage"|"hunt"|"fish"|"water"|"explore"|"boil"} kind
 * @param {{zone: string, pace?: string, weather?: object, cartographer?: boolean, rules: object, meatgrinder?: boolean}} ctx
 * @returns {{dc: number, advantage: boolean, disadvantage: boolean, parts: {label: string, value: number}[]}|null}
 */
export function computeDC(kind, ctx = {}) {
  const { zone, pace = "normal", weather = {}, cartographer = false, rules, meatgrinder = false, brewTier = 1 } = ctx;
  const z = rules.zones[zone];
  const extras = rules.extras ?? {};
  const rainy = RAINY.includes(weather.sky);
  const storm = weather.sky === "storm";
  let base;
  if (kind === "fish") base = WATER_ZONES.includes(zone) ? z?.hunt : null;
  else if (kind === "explore") base = rules.saves.explore;
  else if (kind === "boil") base = (weather.sky === "heavy" || storm) && extras.boilCheck ? rules.saves.boil : null;
  else if (kind === "brew") base = extras.campBrew !== false ? (brewTier === 2 ? 15 : 12) : null;
  else base = z ? BASE[kind]?.(z) : null;
  if (base == null) return null;

  const parts = [{ label: kind === "explore" || kind === "boil" || kind === "brew" ? loc(`DC.Base.${kind}`) : loc(`Zone.${zone}`), value: base }];
  const add = (key, value) => { if (value) parts.push({ label: loc(`DC.Mod.${key}`), value }); };
  let disadvantage = false;

  if (kind === "nav") {
    if (pace === "slow") add("slow", rules.mods.slow);
    if (pace === "fast") add("fast", rules.mods.fast);
    if (weather.fog && extras.fog) add("fog", rules.mods.fog);
    if (extras.weatherEffects !== false) {
      if (weather.sky === "clear" && !(weather.fog && extras.fog)) add("clearNav", rules.mods.clearNav ?? -2);
      if (weather.sky === "heavy") add("heavyNav", rules.mods.heavyNav ?? 2);
    }
    // El cartógrafo: un número (lo que baja hoy, con su competencia) o, como antes, `true` = el modificador de las reglas.
    if (cartographer && extras.cartographer) add("cartographer", typeof cartographer === "number" ? cartographer : rules.mods.cartographer);
    if (storm) disadvantage = true;
  }
  if (kind === "water") {
    if (rainy) add("rainWater", rules.mods.rainWater);
    else if (["hot", "scorching"].includes(weather.temp) && extras.temperature) add("heatWater", rules.mods.heatWater);
  }
  if (kind === "forage") {
    if (weather.temp === "scorching" && extras.temperature) add("scorching", rules.mods.scorchingForage);
    if (storm && extras.stormForage) disadvantage = true;
  }
  if (kind === "hunt" && extras.weatherEffects !== false) {
    if (weather.sky === "light") add("lightHunt", rules.mods.lightHunt ?? -2);
    if (weather.fog && extras.fog) add("fogHunt", rules.mods.fogHunt ?? 2);
  }
  if ((kind === "hunt" || kind === "fish") && storm && extras.stormForage) disadvantage = true;
  // Clima vivo: sucesos, lo que dejó ayer y las rachas (calima, espejismo, estrellas, huellas frescas, inundación, sequía).
  if (["nav", "hunt", "forage", "water", "fish", "explore"].includes(kind)) for (const p of weatherMods(weather, rules)[kind]) add(p.key, p.value);
  parts.push(...extraParts(kind, ctx));
  if (meatgrinder) add("meatgrinder", rules.meatgrinder.dc);

  const dc = Math.max(5, parts.reduce((s, p) => s + p.value, 0));
  return { dc, advantage: false, disadvantage, parts };
}
