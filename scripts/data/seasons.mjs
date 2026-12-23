/**
 * Temporadas de Chult (añadido propio: en los libros hace calor y llueve todo el año). Datos puros.
 *
 * `from`: día del año (de 365) en que empieza. `sky`, `storm`: las bandas del d20 del cielo y el % de que la lluvia
 * intensa sea tormenta. `events`: sucesos que pesan el doble. `shelter`, `fire`: lo que suben esas CD.
 * Lo demás (agua, orientación, caza…) lo suma `seasonMods` a los modificadores del clima.
 */
const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
const WATERY = ["river", "lake", "swamp"];

export const SEASONS = Object.freeze({
  dry: {
    icon: "fa-solid fa-sun-plant-wilt", tone: "amber", from: 305, sky: { clear: [1, 8], light: [9, 17], heavy: [18, 20] }, storm: 15, hot: true, shelter: 0, fire: 0,
    events: ["wildfire", "scirocco", "mirage", "dryLightning", "desertDust", "dryWell", "heatwave", "thermals", "deadCalmHeat", "locustStorm", "oppressiveHeat", "volcanoGlow", "starryNight"]
  },
  rains: {
    icon: "fa-solid fa-cloud-showers-heavy", tone: "jade", from: 91, sky: { clear: [1, 2], light: [3, 10], heavy: [11, 20] }, storm: 25, hot: false, shelter: 0, fire: 2,
    events: ["floodedForest", "flashFlood", "mudslide", "mushroomFlush", "leechMonsoon", "jungleBloom", "swampTide", "riverBore", "quietRain", "insects", "dragonflies", "fishRain", "blackMold"]
  },
  storms: {
    icon: "fa-solid fa-hurricane", tone: "coral", from: 213, sky: { clear: [1, 3], light: [4, 9], heavy: [10, 20] }, storm: 45, hot: false, shelter: 2, fire: 2,
    events: ["squall", "waterspout", "lightningSquall", "magneticSquall", "saintElmo", "treefall", "hailstorm", "deluge", "darkNoon", "monsoon", "washedAir"]
  }
});
export const SEASON_KEYS = Object.freeze(Object.keys(SEASONS));

/** La temporada de un día del año (0 a 1, la parte del año que ha pasado). */
export function seasonOfYear(fraction) {
  const day = (((Number(fraction) || 0) % 1) + 1) % 1 * 365 + 1e-6;
  const order = SEASON_KEYS.map(k => [k, SEASONS[k].from]).sort((a, b) => a[1] - b[1]);
  return (order.filter(([, from]) => day >= from).at(-1) ?? order.at(-1))[0];
}

/**
 * Lo que la temporada cambia, sobre `out` (los modificadores de `weatherMods`). `w`: { season, sky, zone }.
 * - Seca: más agua por persona y más lejos; las fieras se juntan en los abrevaderos; los ríos bajan sin fuerza.
 * - Lluvias: el agua sobra y la fruta también, pero el suelo es barro, el rumbo se borra y hay mosquitos en la selva.
 * - Tormentas: refugio y fuego cuestan más, el mar no da pesca ni deja avanzar, y de noche no se oye nada.
 */
export function seasonMods(out, w = {}, rules = {}) {
  const add = (list, value) => out[list].push({ key: `season_${w.season}`, value });
  const at = (zones) => zones.includes(w.zone);
  if (w.season === "dry") {
    out.extraWater += Math.max(0, Number(rules.seasonDryWater ?? 1) || 0);
    add("water", 3); add("forage", 2);
    if (at(WATERY)) add("hunt", -3);
    if (at(["river", "lake"])) out.canoeHex -= 1;
  } else if (w.season === "rains") {
    add("water", -3); add("forage", -2); add("nav", 2);
    out.herb -= 2;
    if (["heavy", "storm"].includes(w.sky) && !at(["coast", "ocean", "lake"])) out.slog = true;
    if (at(JUNGLE)) out.malariaAnywhere = true;
  } else if (w.season === "storms") {
    add("fish", 3);
    out.watchNight -= 2;
    if (at(["coast", "ocean"])) out.canoeHex -= 1;
  }
  return out;
}
