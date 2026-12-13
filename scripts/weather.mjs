/**
 * Clima del día: cielo (tabla del journal), temperatura y niebla matinal (añadidos).
 */
import { RAINY, loc } from "./constants.mjs";
import { rollD20, secretRoll } from "./dice.mjs";
import { isPublic } from "./settings.mjs";

const band = (table, n) => Object.entries(table).find(([, [lo, hi]]) => n >= lo && n <= hi)?.[0];

/**
 * @returns {Promise<{sky: string, temp: string, fog: boolean, rolls: object}>}
 */
export async function rollWeather({ zone, rules }) {
  const W = rules.weather, extras = rules.extras ?? {};
  const rolls = {};
  // Los dados del clima los ve rodar toda la mesa si su tarjeta es pública.
  const dice = { theme: "weather", public: isPublic("weather") };
  rolls.sky = (await rollD20(dice)).total;
  let sky = band(W.sky, Math.min(20, Math.max(1, rolls.sky))) ?? "light";
  if (sky === "heavy") {
    rolls.storm = (await secretRoll("1d100", dice)).total;
    if (rolls.storm <= W.storm) sky = "storm";
  }
  let temp = "humid";
  if (extras.temperature && (sky === "clear" || sky === "light")) {
    rolls.temp = (await rollD20({ ...dice, advantage: sky === "clear" })).total;
    temp = band(W.temp, Math.min(20, Math.max(1, rolls.temp))) ?? "humid";
  }
  let fog = false;
  if (extras.fog && sky !== "storm" && W.fog.zones.includes(zone)) {
    rolls.fog = (await rollD20(dice)).total;
    fog = rolls.fog >= W.fog.min;
  }
  return { sky, temp, fog, rolls };
}

/** Efectos del clima en el juego. */
export function weatherEffects(w, rules) {
  const temp = rules.extras?.temperature ? (w.temp ?? "humid") : "humid";
  const heavy = w.sky === "heavy" || w.sky === "storm";
  return {
    waterNeed: rules.water[temp] ?? rules.water.humid,
    rangedHalf: RAINY.includes(w.sky),
    obscured: heavy,
    flamesOut: heavy,
    stormTravel: w.sky === "storm",
    navDisadvantage: w.sky === "storm",
    riverBlocked: w.sky === "storm",
    heatSave: temp === "scorching" && !!rules.extras?.heatSave,
    catcher: w.sky === "clear" ? null : w.sky === "storm" ? "full" : rules.rain.inches[w.sky]
  };
}

/** Galones de lluvia que recogen los recolectores del grupo. */
export async function rainGallons(w, catchers, rules) {
  const n = Math.max(0, Number(catchers) || 0);
  if (!n || !RAINY.includes(w.sky)) return 0;
  if (w.sky === "storm") return rules.rain.max * n;
  const inches = (await secretRoll(rules.rain.inches[w.sky], { theme: "weather", public: isPublic("camp") })).total;
  return Math.min(inches * rules.rain.perInch, rules.rain.max) * n;
}

/** «Lluvia ligera · Muy caluroso · Niebla matinal». */
export function weatherLabel(w) {
  if (!w) return "—";
  const parts = [loc(`Weather.Sky.${w.sky}`)];
  if (w.temp && w.temp !== "humid") parts.push(loc(`Weather.Temp.${w.temp}`));
  if (w.fog) parts.push(loc("Weather.Fog"));
  return parts.join(" · ");
}

/** Texto para leer en voz alta del día. */
export function weatherReadAloud(w) {
  const t = [loc(`Weather.Read.${w.sky}`)];
  if (w.temp && w.temp !== "humid") t.push(loc(`Weather.Read.${w.temp}`));
  if (w.fog) t.push(loc("Weather.Read.fog"));
  return t.join(" ");
}

/** Líneas de efectos para la tarjeta. */
export function effectLines(w, rules) {
  const e = weatherEffects(w, rules), out = [];
  if (e.rangedHalf) out.push(loc("Weather.Effect.ranged"));
  if (e.obscured) out.push(loc("Weather.Effect.obscured"));
  if (e.stormTravel) out.push(loc("Weather.Effect.storm"));
  out.push(loc("Weather.Effect.water", { n: e.waterNeed }));
  if (e.heatSave) out.push(loc("Weather.Effect.heat"));
  if (w.fog && rules.extras?.fog) out.push(loc("Weather.Effect.fog"));
  return out;
}
