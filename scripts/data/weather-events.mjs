/**
 * Clima vivo (1.42.0): los sucesos del clima de Chult y lo que cambia cada uno. Datos puros (sin Foundry): lo usan la
 * tirada del clima, las CD del día (`computeDC`), los encuentros, la distancia, la cena y el amanecer.
 *
 * Un suceso sale el ~30 % de los días (d20 ≥ 15, como antes) y se elige por peso entre los posibles con ese cielo, esa
 * zona y esa temperatura. `weatherMods(w, rules)` traduce el clima del día (con `after`, lo que dejó ayer, y `streak`,
 * la racha) a modificadores; con `rules.extras.weatherEffects` apagado no devuelve ninguno.
 */
import { SEASONS, seasonMods } from "./seasons.mjs";

const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
const WATERY = ["river", "lake", "swamp"];
const RAIN = ["light", "heavy"];
const WET = ["heavy", "storm"];
const HOT = ["hot", "scorching"];
const has = (list, v) => list.includes(v);

/**
 * Sucesos: `when(w)` dice si puede salir (w: { sky, temp, zone, fog, streak }), `weight` su peso al elegir y `streak`, si es
 * propio de una racha.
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
  wildfire: { icon: "fa-solid fa-fire", tone: "coral", weight: 3, streak: true, when: (w) => w.sky === "clear" && (w.streak?.kind ?? w.streak) === "drought" && has([...JUNGLE, "grassland"], w.zone) },
  oppressiveHeat: { icon: "fa-solid fa-sun", tone: "amber", weight: 3, when: (w) => has(HOT, w.temp) },
  mirage: { icon: "fa-solid fa-eye-low-vision", tone: "amber", weight: 2, when: (w) => w.sky === "clear" && has(HOT, w.temp) && has(["coast", "grassland", "wasteland", "mountain"], w.zone) },
  starryNight: { icon: "fa-solid fa-star", tone: "jade", weight: 3, when: (w) => w.sky === "clear" },
  rainbow: { icon: "fa-solid fa-rainbow", tone: "jade", weight: 1, when: (w) => w.sky === "light" },
  eerieCalm: { icon: "fa-solid fa-wind", tone: "amber", weight: 1, when: (w) => has(["clear", "light"], w.sky) && (w.temp ?? "humid") === "humid" },
  jungleBloom: { icon: "fa-solid fa-seedling", tone: "jade", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(JUNGLE, w.zone) },
  tradeWind: { icon: "fa-solid fa-wind", tone: "jade", weight: 3, when: (w) => has(["clear", "light"], w.sky) && has(["coast", "ocean", "grassland"], w.zone) },
  squall: { icon: "fa-solid fa-water", tone: "coral", weight: 3, when: (w) => has(WET, w.sky) && has(["coast", "ocean"], w.zone) },
  bioluminescence: { icon: "fa-solid fa-sparkles", tone: "jade", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(["deepJungle", "swamp", "river"], w.zone) },
  dryLightning: { icon: "fa-solid fa-bolt", tone: "amber", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(HOT, w.temp) && has(["wasteland", "grassland", "mountain"], w.zone) },
  sulfurRain: { icon: "fa-solid fa-cloud-rain", tone: "amber", weight: 2, when: (w) => has(RAIN, w.sky) && has(["mountain", "wasteland"], w.zone) },
  coolBreeze: { icon: "fa-solid fa-wind", tone: "jade", weight: 2, when: (w) => has(["clear", "light"], w.sky) && w.temp === "hot" && has([...JUNGLE, "hill", "coast"], w.zone) },
  acidMist: { icon: "fa-solid fa-skull-crossbones", tone: "coral", weight: 2, when: (w) => w.sky === "light" && has(["mountain", "wasteland", "ruins"], w.zone) },
  heavyDew: { icon: "fa-solid fa-droplet", tone: "jade", weight: 2, when: (w) => w.sky === "clear" && (w.temp ?? "humid") === "humid" && has([...JUNGLE, "grassland", "swamp"], w.zone) },
  heatwave: { icon: "fa-solid fa-temperature-arrow-up", tone: "coral", weight: 2, when: (w) => has(["clear", "light"], w.sky) && w.temp === "scorching" },
  denseFog: { icon: "fa-solid fa-smog", tone: "coral", weight: 2, when: (w) => !!w.fog && has([...JUNGLE, "swamp", "river", "ruins"], w.zone) },
  lightningSquall: { icon: "fa-solid fa-bolt-lightning", tone: "coral", weight: 2, when: (w) => w.sky === "storm" && has([...JUNGLE, "mountain", "coast", "ocean", "hill"], w.zone) },
  emberRain: { icon: "fa-solid fa-fire-flame-curved", tone: "coral", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(HOT, w.temp) && has(["mountain", "wasteland", "ruins"], w.zone) },
  scirocco: { icon: "fa-solid fa-wind", tone: "coral", weight: 2, streak: true, when: (w) => has(["clear", "light"], w.sky) && has(HOT, w.temp) && (w.streak?.kind ?? w.streak) === "drought" },
  bloodSwarm: { icon: "fa-solid fa-bugs", tone: "coral", weight: 2, when: (w) => has(RAIN, w.sky) && has(["deepJungle", "swamp"], w.zone) },
  deluge: { icon: "fa-solid fa-cloud-showers-water", tone: "coral", weight: 2, streak: true, when: (w) => w.sky === "storm" && (w.streak?.kind ?? w.streak) === "flooding" },
  feverSpore: { icon: "fa-solid fa-lungs-virus", tone: "coral", weight: 2, when: (w) => has(RAIN, w.sky) && has(["deepJungle", "ruins", "swamp"], w.zone) },
  sinkholeRain: { icon: "fa-solid fa-person-falling-burst", tone: "coral", weight: 1, when: (w) => has(WET, w.sky) && has([...JUNGLE, "hill", "ruins", "mountain"], w.zone) },
  deadCalmHeat: { icon: "fa-solid fa-temperature-full", tone: "amber", weight: 2, when: (w) => w.sky === "clear" && has(HOT, w.temp) && has([...JUNGLE, "swamp", "lake"], w.zone) },
  locustStorm: { icon: "fa-solid fa-locust", tone: "coral", weight: 2, when: (w) => has(["clear", "light", "heavy"], w.sky) && has(HOT, w.temp) && has([...JUNGLE, "grassland", "swamp", "hill"], w.zone) },
  dryWell: { icon: "fa-solid fa-droplet-slash", tone: "coral", weight: 2, when: (w) => w.temp === "scorching" && (w.sky === "clear" || (w.streak?.kind ?? w.streak) === "drought") },
  whiteoutHeat: { icon: "fa-solid fa-smog", tone: "amber", weight: 2, when: (w) => has(HOT, w.temp) && (!!w.fog || w.sky === "light") && has([...JUNGLE, "swamp", "river", "lake"], w.zone) },
  famineBlight: { icon: "fa-solid fa-wheat-awn-circle-exclamation", tone: "coral", weight: 2, when: (w) => has([...RAIN, "storm"], w.sky) && has([...JUNGLE, "swamp", "grassland", "hill"], w.zone) },
  magneticSquall: { icon: "fa-solid fa-bolt-lightning", tone: "coral", weight: 1, when: (w) => w.sky === "storm" && has([...JUNGLE, "mountain", "ruins", "coast", "ocean"], w.zone) },
  leechMonsoon: { icon: "fa-solid fa-biohazard", tone: "coral", weight: 2, when: (w) => has(WET, w.sky) && has(["swamp", "river", "lake", "deepJungle"], w.zone) },
  swampTide: { icon: "fa-solid fa-water", tone: "coral", weight: 2, when: (w) => has(WET, w.sky) && has(["swamp", "coast", "river", "lake"], w.zone) },
  stiflingNight: { icon: "fa-solid fa-temperature-arrow-up", tone: "amber", weight: 2, when: (w) => has(HOT, w.temp) && has(["clear", "light"], w.sky) },
  blackMold: { icon: "fa-solid fa-virus", tone: "coral", weight: 2, when: (w) => has(["light", "heavy", "storm"], w.sky) && has([...JUNGLE, "swamp", "ruins"], w.zone) },
  ashSquall: { icon: "fa-solid fa-volcano", tone: "coral", weight: 1, when: (w) => has(["storm", "heavy"], w.sky) && has(["mountain", "wasteland", "ruins", "deepJungle"], w.zone) },
  earthTremor: { icon: "fa-solid fa-house-crack", tone: "amber", weight: 1, when: (w) => has(["mountain", "hill", "wasteland", "ruins", "deepJungle"], w.zone) },
  whisperFog: { icon: "fa-solid fa-ghost", tone: "coral", weight: 1, when: (w) => !!w.fog && has(["jungle", "deepJungle", "ruins", "swamp"], w.zone) },
  giantMigration: { icon: "fa-solid fa-hippo", tone: "jade", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(["grassland", "jungle", "coastalJungle", "river", "lake"], w.zone) },
  fishRain: { icon: "fa-solid fa-fish-fins", tone: "jade", weight: 1, when: (w) => has(WET, w.sky) && has([...WATERY, "coast"], w.zone) },
  bloodMoon: { icon: "fa-solid fa-moon", tone: "amber", weight: 1, when: (w) => w.sky === "clear" },
  coldFront: { icon: "fa-solid fa-temperature-low", tone: "amber", weight: 2, when: (w) => has(RAIN, w.sky) && (w.temp ?? "humid") === "humid" && has(["mountain", "hill"], w.zone) },
  waterspout: { icon: "fa-solid fa-tornado", tone: "coral", weight: 2, when: (w) => has(WET, w.sky) && has(["coast", "ocean", "lake"], w.zone) },
  cicadaSong: { icon: "fa-solid fa-volume-high", tone: "amber", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(HOT, w.temp) && has([...JUNGLE, "hill"], w.zone) },
  cloudSea: { icon: "fa-solid fa-mountain-sun", tone: "jade", weight: 3, when: (w) => has(["clear", "light"], w.sky) && has(["mountain", "hill"], w.zone) },
  saltWind: { icon: "fa-solid fa-wind", tone: "amber", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(HOT, w.temp) && has(["coast", "ocean"], w.zone) },
  quietRain: { icon: "fa-solid fa-cloud-rain", tone: "jade", weight: 3, when: (w) => w.sky === "light" && (w.temp ?? "humid") === "humid" && !w.fog },
  washedAir: { icon: "fa-solid fa-sun", tone: "jade", weight: 4, when: (w) => has(["clear", "light"], w.sky) && has(["storm", "heavy"], w.after) },
  riverBore: { icon: "fa-solid fa-water", tone: "amber", weight: 2, when: (w) => w.sky !== "storm" && has(["river", "coast"], w.zone) },
  hailstorm: { icon: "fa-solid fa-cloud-meatball", tone: "coral", weight: 2, when: (w) => has(WET, w.sky) && has(["mountain", "hill", "grassland"], w.zone) },
  thermals: { icon: "fa-solid fa-dove", tone: "jade", weight: 2, when: (w) => w.sky === "clear" && has(HOT, w.temp) && has(["mountain", "hill", "coast", "grassland", "wasteland"], w.zone) },
  antMarch: { icon: "fa-solid fa-bug", tone: "coral", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(JUNGLE, w.zone) },
  floodedForest: { icon: "fa-solid fa-house-flood-water", tone: "amber", weight: 3, streak: true, when: (w) => has([...RAIN, "storm"], w.sky) && (w.streak?.kind ?? w.streak) === "flooding" && has([...JUNGLE, "swamp"], w.zone) },
  desertDust: { icon: "fa-solid fa-smog", tone: "amber", weight: 2, when: (w) => w.sky === "clear" && has(["coast", "ocean", "grassland"], w.zone) },
  graveChill: { icon: "fa-solid fa-skull", tone: "amber", weight: 1, when: (w) => has(["clear", "light"], w.sky) && (w.temp ?? "humid") === "humid" && has(["ruins", "wasteland", "deepJungle", "swamp"], w.zone) },
  turtleNight: { icon: "fa-solid fa-egg", tone: "jade", weight: 2, when: (w) => has(["clear", "light"], w.sky) && w.zone === "coast" },
  redTide: { icon: "fa-solid fa-water", tone: "amber", weight: 2, when: (w) => has(["clear", "light"], w.sky) && has(HOT, w.temp) && has(["coast", "ocean"], w.zone) },
  saintElmo: { icon: "fa-solid fa-wand-sparkles", tone: "jade", weight: 2, when: (w) => w.sky === "storm" && has(["coast", "ocean", "mountain", "hill", "ruins"], w.zone) },
  mushroomFlush: { icon: "fa-solid fa-plant-wilt", tone: "jade", weight: 3, when: (w) => has(["clear", "light"], w.sky) && has(["storm", "heavy"], w.after) && has([...JUNGLE, "swamp"], w.zone) },
  butterflyRiver: { icon: "fa-solid fa-feather", tone: "jade", weight: 2, when: (w) => w.sky === "clear" && has([...JUNGLE, "river", "hill"], w.zone) },
  darkNoon: { icon: "fa-solid fa-cloud-moon", tone: "amber", weight: 2, when: (w) => has(WET, w.sky) && has(JUNGLE, w.zone) },
  boilingGround: { icon: "fa-solid fa-hot-tub-person", tone: "amber", weight: 2, when: (w) => has(["mountain", "wasteland", "ruins"], w.zone) },
  volcanoGlow: { icon: "fa-solid fa-volcano", tone: "jade", weight: 2, when: (w) => w.sky === "clear" && has(["mountain", "hill", "wasteland", "grassland"], w.zone) },
  dragonflies: { icon: "fa-solid fa-mosquito-net", tone: "jade", weight: 3, when: (w) => has(["clear", "light"], w.sky) && has(WATERY, w.zone) }
});

export const WEATHER_EVENTS = Object.freeze(Object.keys(EVENTS));
export const EVENT_ICON = Object.freeze(Object.fromEntries(WEATHER_EVENTS.map(k => [k, EVENTS[k].icon])));
export const EVENT_TONE = Object.freeze(Object.fromEntries(WEATHER_EVENTS.map(k => [k, EVENTS[k].tone])));

/** ¿Puede salir ese suceso con ese clima? (w: { sky, temp, zone, fog, streak }) */
export const eventPossible = (event, w = {}) => !!EVENTS[event]?.when({ temp: "humid", ...w });

/** Lo que un suceso puede traer al día siguiente, si el cielo y la zona lo permiten: `[suceso, probabilidad]`. */
export const FOLLOW_UPS = Object.freeze({
  dryLightning: ["wildfire", 0.5],
  scirocco: ["wildfire", 0.4],
  earthTremor: ["volcanicAsh", 0.4],
  deluge: ["mudslide", 0.5],
  heatwave: ["dryWell", 0.4],
  jungleBloom: ["giantMigration", 0.3],
  boilingGround: ["earthTremor", 0.4],
  volcanoGlow: ["volcanicAsh", 0.3],
  hailstorm: ["washedAir", 0.5],
  monsoon: ["mushroomFlush", 0.4],
  floodedForest: ["dragonflies", 0.4]
});

/** El suceso de ayer que continúa hoy, o null. */
export function rollFollowUp(yesterday, w = {}, rand = Math.random) {
  const [event, chance] = FOLLOW_UPS[yesterday] ?? [];
  // El incendio pide sequía: si ayer cayeron rayos secos o sopló el viento hirviente, la maleza ya está lista.
  if (!event || !eventPossible(event, event === "wildfire" ? { ...w, streak: "drought" } : w)) return null;
  return rand() < chance ? event : null;
}

/**
 * Suceso del día, o null: d20 ≥ 15 y, entre los posibles, uno por peso. Los de los últimos días (`recent`, del más
 * antiguo al último) no se repiten, y tras un día de los duros los duros pesan la mitad. Los de una racha (`streak`)
 * pesan el triple: solo caben en ella; los propios de la temporada (`season`), el doble.
 */
export function rollWeatherEvent({ zone = "jungle", sky = "light", temp = "humid", fog = false, streak = null, after = null, season = null, recent = [], rand = Math.random } = {}) {
  const trigger = Math.floor(rand() * 20) + 1;
  if (trigger < 15) return null;
  const w = { zone, sky, temp, fog, streak, after };
  const possible = WEATHER_EVENTS.filter(k => eventPossible(k, w));
  const fresh = possible.filter(k => !recent.includes(k));
  const pool = fresh.length ? fresh : possible;
  if (!pool.length) return null;
  const relief = EVENTS[recent.at(-1)]?.tone === "coral";
  const weightOf = (k) => EVENTS[k].weight * (EVENTS[k].streak ? 3 : 1) * (SEASONS[season]?.events.includes(k) ? 2 : 1) * (relief && EVENTS[k].tone === "coral" ? 0.5 : 1);
  const total = pool.reduce((n, k) => n + weightOf(k), 0);
  let r = rand() * total;
  for (const k of pool) { r -= weightOf(k); if (r < 0) return k; }
  return pool.at(-1);
}

/** Sucesos que se acaban si el tiempo cambia y ya no caben con el cielo nuevo (la lluvia apaga el incendio…). */
const FRAGILE_EVENTS = Object.freeze(["starryNight", "bloodMoon", "wildfire", "stiflingNight", "cicadaSong", "mirage", "thermals", "desertDust", "butterflyRiver", "volcanoGlow", "turtleNight"]);
export const eventEnds = (event, w = {}) => FRAGILE_EVENTS.includes(event) && !eventPossible(event, w);

/** Sucesos que tapan la vista (calima): orientación y caza +2, vigías −5 de día. */
export const HAZE_EVENTS = Object.freeze(["volcanicAsh", "steamHaze", "wildfire", "emberRain", "ashSquall", "desertDust"]);
/** Sucesos con humo o ceniza: a ritmo rápido, salvación de Constitución o cansancio. */
export const SMOKE_EVENTS = Object.freeze(["volcanicAsh", "wildfire", "emberRain", "ashSquall"]);
/** Sucesos que embarran el camino: a pie, −1 hex salvo Supervivencia del orientador. */
export const SLOG_EVENTS = Object.freeze(["monsoon", "flashFlood", "mudslide", "lightningSquall", "deluge", "sinkholeRain", "magneticSquall", "leechMonsoon", "swampTide", "floodedForest"]);
/** Sucesos que estropean el equipo (botón de desgaste). */
export const GEAR_WEAR_EVENTS = Object.freeze(["sulfurRain", "acidMist", "emberRain", "deluge", "sinkholeRain", "magneticSquall", "leechMonsoon", "swampTide", "blackMold", "ashSquall", "waterspout", "saltWind", "hailstorm", "floodedForest"]);
/** Sucesos que solo lo ensucian (`gear-grime.mjs`): agua, arenilla o moho. Si no se limpia, el siguiente ya lo estropea. */
export const GEAR_GRIME = Object.freeze({
  soaked: ["monsoon", "flashFlood", "squall", "riverBore", "fishRain", "lightningSquall"],
  gritty: ["volcanicAsh", "wildfire", "desertDust", "mudslide", "scirocco"],
  moldy: ["spores", "miasma", "steamHaze", "whiteoutHeat", "feverSpore"]
});
export const grimeOf = (event) => Object.keys(GEAR_GRIME).find(k => GEAR_GRIME[k].includes(event)) ?? null;
/** CD de Supervivencia para no perder el hex en el barro (+2 en Picadora de carne). */
export const SLOG_DC = 13;
/** CD del árbol caído (Destreza) y su daño. */
export const TREEFALL = Object.freeze({ dc: 13, damage: "2d10", type: "bludgeoning" });
/** Cueva o ruina seca: prueba de Supervivencia/Percepción para bajar −3 CD a refugio y fuego. */
export const DRY_CAVE = Object.freeze({ dc: 12, bonus: -3 });
/** Remolino en el río (solo en canoa con crecida): Atletismo/Destreza o perder 1d4 de raciones o agua. */
export const WHIRLPOOL = Object.freeze({ dc: 13, loss: "1d4" });
/** Colmena alterada (jungla con enjambre de insectos): salvación de CON o 2d6 de veneno (mitad si supera). */
export const BEE_HIVE = Object.freeze({ dc: 12, damage: "2d6", type: "poison" });
/** Fruta caída tras tormenta o floración: Supervivencia para ganar +1d4 días de raciones. */
export const WINDFALL_FRUIT = Object.freeze({ dc: 11, bonus: "1d4" });
/** Rayo en chubasco eléctrico: salvación de Destreza (prioriza armadura metálica) o 2d8 relámpago. */
export const LIGHTNING_STRIKE = Object.freeze({ dc: 14, damage: "2d8", type: "lightning" });
/** Pérdida de pista en niebla espesa: Supervivencia o Percepción. */
export const LOST_IN_FOG = Object.freeze({ dc: 14 });
/** Asegurar el campamento ante viento hirviente: Supervivencia o Atletismo o perder 1d4 de agua. */
export const SECURE_CAMP = Object.freeze({ dc: 13, loss: "1d4" });
/** Pesadillas por esporas febriles: salvación de Sabiduría durante la guardia. */
export const SPORE_NIGHTMARE = Object.freeze({ dc: 13 });
/** Plaga de langostas: Supervivencia CD 13 para proteger víveres o devoran 4d8 + 10 lb de comida. */
export const LOCUST_PLAGUE = Object.freeze({ dc: 13, loss: "4d8+10" });
/** Evaporación extrema: Supervivencia CD 14 para sellar/sombrear odres o se pierden 4d8 + 10 gal de agua. */
export const DRY_WELL = Object.freeze({ dc: 14, loss: "4d8+10" });

/**
 * Escenas del clima que resuelve un botón del DJ (`weather-scenes.mjs`). `who`: "best" (quien mejor lo hace) o "random".
 * `ok` y `fail`: lo que pasa, con `damage`, `hex` (±1 hoy), `reserve` ({ food | water: fórmula, con signo }), `effect`
 * (inquietud hasta el próximo descanso largo; su nombre, `Weather.Scene.<clave>.Effect`) o `inspire` (inspiración a quien
 * tira). Textos: `Weather.Scene.<clave>.{Button,Ok,Fail}`.
 */
export const SCENES = Object.freeze({
  crevasse: { event: "earthTremor", icon: "fa-solid fa-house-crack", who: "random", save: "dex", dc: 13, ok: { damage: "2d6", half: true }, fail: { damage: "2d6" }, type: "bludgeoning" },
  sinkhole: { event: "sinkholeRain", icon: "fa-solid fa-person-falling", who: "random", save: "dex", dc: 13, ok: {}, fail: { damage: "2d6" }, type: "bludgeoning" },
  rockfall: { event: "mudslide", icon: "fa-solid fa-hill-rockslide", who: "random", save: "dex", dc: 13, ok: { damage: "2d8", half: true }, fail: { damage: "2d8" }, type: "bludgeoning" },
  whispers: { event: "whisperFog", icon: "fa-solid fa-ghost", who: "random", save: "wis", dc: 13, ok: {}, fail: { effect: true } },
  tracks: { event: "giantMigration", icon: "fa-solid fa-paw", who: "best", skill: "sur", dc: 13, ok: { hex: 1 }, fail: { hex: -1 } },
  vista: { event: "cloudSea", icon: "fa-solid fa-binoculars", who: "best", skill: "prc", dc: 12, ok: { hex: 1 }, fail: {} },
  gatherFish: { event: "fishRain", icon: "fa-solid fa-fish-fins", who: "best", skill: "sur", dc: 10, ok: { reserve: { food: "2d6" } }, fail: {} },
  firebreak: { event: "wildfire", icon: "fa-solid fa-fire-extinguisher", who: "best", skill: "sur", dc: 14, ok: {}, fail: { hex: -1, reserve: { food: "-1d4" } } },
  waterspout: { event: "waterspout", icon: "fa-solid fa-tornado", who: "best", skill: "ath", dc: 14, means: "canoe", ok: {}, fail: { hex: -1, reserve: { water: "-1d4" } } },
  mirage: { event: "mirage", icon: "fa-solid fa-eye-low-vision", who: "best", skill: "sur", dc: 13, ok: {}, fail: { hex: -1 } },
  dew: { event: "heavyDew", icon: "fa-solid fa-droplet", who: "best", skill: "sur", dc: 10, ok: { reserve: { water: "2d6" } }, fail: {} },
  squall: { event: "squall", icon: "fa-solid fa-sailboat", who: "best", skill: "ath", dc: 14, means: "canoe", ok: {}, fail: { reserve: { food: "-2d6" } } },
  bore: { event: "riverBore", icon: "fa-solid fa-water", who: "best", skill: "ath", dc: 14, means: "canoe", ok: {}, fail: { hex: -1, reserve: { food: "-2d6" } } },
  hail: { event: "hailstorm", icon: "fa-solid fa-cloud-meatball", who: "random", save: "dex", dc: 13, ok: { damage: "2d6", half: true }, fail: { damage: "2d6" }, type: "bludgeoning" },
  thermals: { event: "thermals", icon: "fa-solid fa-dove", who: "best", skill: "nat", dc: 12, ok: { reserve: { water: "2d6" } }, fail: {} },
  ants: { event: "antMarch", icon: "fa-solid fa-bug", who: "best", skill: "sur", dc: 13, ok: {}, fail: { reserve: { food: "-2d6" } } },
  ford: { event: "floodedForest", icon: "fa-solid fa-person-swimming", who: "random", skill: "ath", dc: 12, means: "foot", ok: {}, fail: { reserve: { food: "-2d6" } } },
  grave: { event: "graveChill", icon: "fa-solid fa-skull", who: "best", skill: "rel", dc: 13, ok: { inspire: true }, fail: { effect: true } },
  turtles: { event: "turtleNight", icon: "fa-solid fa-egg", who: "best", skill: "nat", dc: 10, ok: { reserve: { food: "2d6" } }, fail: {} },
  elmo: { event: "saintElmo", icon: "fa-solid fa-wand-sparkles", who: "best", skill: "arc", dc: 13, ok: { inspire: true }, fail: {} },
  mushrooms: { event: "mushroomFlush", icon: "fa-solid fa-plant-wilt", who: "best", skill: "nat", dc: 13, ok: { reserve: { food: "2d6" } }, fail: { damage: "1d6" }, type: "poison" },
  darkNoon: { event: "darkNoon", icon: "fa-solid fa-cloud-moon", who: "random", save: "wis", dc: 13, ok: {}, fail: { effect: true } },
  geyser: { event: "boilingGround", icon: "fa-solid fa-hot-tub-person", who: "random", save: "dex", dc: 13, ok: { damage: "2d6", half: true }, fail: { damage: "2d6" }, type: "fire" }
});

/** Racha del clima como texto (`"flooding"`, `"drought"`) o null. */
const streakOf = (w) => (typeof w?.streak === "string" ? w.streak : w?.streak?.kind) ?? null;

/**
 * Lo que cambia el clima de hoy. Las listas `nav`, `hunt`, `water`, `fish` son partes de CD `{ key, value }`
 * (etiqueta `DC.Mod.<key>`).
 */
export function weatherMods(w = {}, rules = {}) {
  const out = { nav: [], hunt: [], forage: [], water: [], fish: [], explore: [], watchDay: 0, watchNight: 0, slog: false, canoeHex: 0, smoke: false, rainRaw: false,
    extraWater: 0, supper: [], malariaAnywhere: false, noMosquitoes: false, herb: 0, card: null, stormTomorrow: false, haze: false };
  if (rules?.extras?.weatherEffects === false || !w) return out;
  const ev = w.event ?? null;
  const add = (list, key, value) => out[list].push({ key, value });
  // La tormenta de ceniza trae su propia calima, más dura: sus cifras van abajo y no se suman a estas.
  if (ev === "ashSquall") out.haze = true;
  else if (HAZE_EVENTS.includes(ev)) {
    out.haze = true;
    add("nav", "haze", 2);
    // En un incendio, los animales huyen: no se suma la penalización de calima a caza para no anular `flee`.
    if (ev !== "wildfire") add("hunt", "haze", 2);
    out.watchDay -= 5;
  }
  if (SMOKE_EVENTS.includes(ev)) out.smoke = true;
  if (ev === "volcanicAsh") out.rainRaw = true;
  if (ev === "wildfire") add("hunt", "flee", -2);
  if (ev === "mirage") { add("nav", "mirage", 2); add("water", "mirage", 2); }
  if (SLOG_EVENTS.includes(ev)) out.slog = true;
  if (ev === "flashFlood") { out.canoeHex += 1; out.supper.push({ kind: "leeches", who: "foot" }); }
  if (ev === "spores") { out.supper.push({ kind: "fungal", who: "all" }); out.herb -= 2; }
  if (ev === "miasma") out.supper.push({ kind: "mist", who: "all" });
  if (ev === "insects") out.malariaAnywhere = true;
  if (ev === "oppressiveHeat") out.extraWater += 1;
  if (ev === "starryNight") out.watchNight += 5;
  if (ev === "treefall" || ev === "rainbow") out.card = ev;
  if (ev === "eerieCalm") out.stormTomorrow = true;
  if (ev === "jungleBloom") { add("forage", "jungleBloom", -2); out.herb -= 2; }
  if (ev === "tradeWind") { out.extraWater -= 1; out.watchDay += 2; out.canoeHex += 1; }
  if (ev === "squall") { add("fish", "squall", 3); add("nav", "squall", 2); out.watchDay -= 5; }
  if (ev === "bioluminescence") { out.watchNight += 3; add("explore", "bioluminescence", -2); }
  if (ev === "dryLightning") { out.watchNight += 2; add("explore", "dryLightning", 2); }
  if (ev === "sulfurRain") { out.rainRaw = true; add("forage", "sulfurRain", 2); out.supper.push({ kind: "bloodRot", who: "foot" }); }
  if (ev === "coolBreeze") { out.extraWater -= 1; out.watchDay += 2; }
  if (ev === "acidMist") { out.rainRaw = true; add("nav", "acidMist", 2); out.watchDay -= 5; out.supper.push({ kind: "blinding", who: "all" }); }
  if (ev === "heavyDew") { add("water", "heavyDew", -2); add("forage", "heavyDew", -1); }
  if (ev === "heatwave") { out.extraWater += 2; add("explore", "heatwave", 2); add("forage", "heatwave", 2); }
  if (ev === "denseFog") { out.haze = true; add("nav", "denseFog", 4); add("hunt", "denseFog", 3); out.watchDay -= 5; out.supper.push({ kind: "cackleFever", who: "all" }); }
  if (ev === "lightningSquall") { add("nav", "lightningSquall", 2); out.watchDay -= 5; }
  if (ev === "emberRain") { out.rainRaw = true; }
  if (ev === "scirocco") { out.extraWater += 1; add("forage", "scirocco", 2); add("water", "scirocco", 2); }
  if (ev === "bloodSwarm") { out.malariaAnywhere = true; out.supper.push({ kind: "leeches", who: "all" }, { kind: "dengue", who: "all" }, { kind: "yellowFever", who: "all" }); out.watchDay -= 2; }
  if (ev === "deluge") { out.canoeHex += 1; add("nav", "deluge", 3); add("fish", "deluge", 3); }
  if (ev === "feverSpore") { out.supper.push({ kind: "fungal", who: "all" }, { kind: "greenRot", who: "all" }); out.herb -= 2; out.watchNight -= 3; }
  if (ev === "sinkholeRain") { add("explore", "sinkholeRain", 2); out.supper.push({ kind: "jungleScab", who: "foot" }); }
  if (ev === "deadCalmHeat") { out.extraWater += 1; out.watchDay -= 2; out.stormTomorrow = true; }
  if (ev === "locustStorm") { out.haze = true; add("nav", "locustStorm", 2); add("forage", "locustStorm", 4); add("hunt", "locustStorm", 3); out.watchDay -= 5; out.extraWater += 1; out.supper.push({ kind: "flyPox", who: "all" }); }
  if (ev === "dryWell") { out.extraWater += 3; add("water", "dryWell", 4); add("forage", "dryWell", 3); add("nav", "dryWell", 2); }
  if (ev === "whiteoutHeat") { out.haze = true; add("nav", "whiteoutHeat", 3); out.extraWater += 2; out.watchDay -= 5; out.supper.push({ kind: "redSlough", who: "all" }); }
  if (ev === "famineBlight") { add("forage", "famineBlight", 4); add("hunt", "famineBlight", 2); out.supper.push({ kind: "fungal", who: "all" }, { kind: "boneAche", who: "all" }); }
  if (ev === "magneticSquall") { add("nav", "magneticSquall", 5); out.watchDay -= 5; out.watchNight -= 5; }
  if (ev === "leechMonsoon") { out.malariaAnywhere = true; add("water", "leechMonsoon", 2); add("forage", "leechMonsoon", 2); out.supper.push({ kind: "leeches", who: "all" }, { kind: "dengue", who: "all" }); }
  if (ev === "swampTide") { add("nav", "swampTide", 2); add("water", "swampTide", 2); out.canoeHex += 1; out.supper.push({ kind: "leeches", who: "all" }, { kind: "swampMadness", who: "all" }, { kind: "riverBlind", who: "foot" }); }
  if (ev === "stiflingNight") { out.extraWater += 2; out.watchNight -= 3; out.malariaAnywhere = true; out.supper.push({ kind: "venomFever", who: "all" }); }
  if (ev === "blackMold") { add("forage", "blackMold", 2); out.herb -= 2; out.supper.push({ kind: "fungal", who: "all" }, { kind: "greenRot", who: "all" }); }
  if (ev === "ashSquall") { out.rainRaw = true; add("nav", "ashSquall", 4); add("hunt", "ashSquall", 3); out.watchDay -= 10; out.extraWater += 1; out.supper.push({ kind: "ashLung", who: "all" }); }
  if (ev === "earthTremor") { add("hunt", "earthTremor", 2); add("explore", "earthTremor", -2); out.watchNight -= 2; }
  if (ev === "whisperFog") { add("nav", "whisperFog", 2); add("hunt", "whisperFog", 2); out.watchNight -= 3; }
  if (ev === "giantMigration") { add("hunt", "giantMigration", -4); out.watchDay -= 2; }
  if (ev === "fishRain") add("fish", "fishRain", -4);
  if (ev === "bloodMoon") { add("hunt", "bloodMoon", -2); out.herb -= 2; out.watchNight += 2; }
  if (ev === "coldFront") { out.extraWater -= 1; out.supper.push({ kind: "shivering", who: "all" }); }
  if (ev === "waterspout") { add("nav", "waterspout", 3); add("fish", "waterspout", 3); out.watchDay -= 5; }
  if (ev === "cicadaSong") { add("hunt", "cicadaSong", -2); out.watchDay -= 2; out.watchNight -= 2; }
  if (ev === "cloudSea") { add("nav", "cloudSea", -4); out.watchDay += 2; }
  if (ev === "saltWind") { add("water", "saltWind", 2); out.extraWater += 1; }
  if (ev === "quietRain") { out.extraWater -= 1; out.herb -= 2; }
  if (ev === "washedAir") { add("nav", "washedAir", -2); out.watchDay += 2; }
  if (ev === "riverBore") { add("fish", "riverBore", 2); out.canoeHex += 1; out.watchDay -= 2; }
  if (ev === "hailstorm") { add("forage", "hailstorm", 2); out.extraWater -= 1; out.watchDay -= 2; }
  if (ev === "thermals") { add("nav", "thermals", -2); out.watchDay += 2; }
  if (ev === "antMarch") { add("hunt", "antMarch", -2); add("forage", "antMarch", 2); out.watchNight -= 2; }
  if (ev === "floodedForest") { add("fish", "floodedForest", -2); out.canoeHex += 1; out.supper.push({ kind: "leeches", who: "foot" }); }
  if (ev === "desertDust") out.extraWater += 1;
  if (ev === "graveChill") { add("hunt", "graveChill", 3); out.extraWater -= 1; out.watchNight -= 3; }
  if (ev === "turtleNight") add("forage", "turtleNight", -3);
  if (ev === "redTide") { add("fish", "redTide", 5); out.watchNight += 2; }
  if (ev === "saintElmo") out.watchNight += 5;
  if (ev === "mushroomFlush") { add("forage", "mushroomFlush", -3); out.herb -= 2; }
  if (ev === "butterflyRiver") { add("water", "butterflyRiver", -3); out.watchDay += 2; }
  if (ev === "darkNoon") { add("nav", "darkNoon", 2); add("hunt", "darkNoon", -2); out.watchDay -= 5; }
  if (ev === "boilingGround") add("water", "boilingGround", 3);
  if (ev === "volcanoGlow") { add("nav", "volcanoGlow", -2); out.watchNight += 3; }
  if (ev === "dragonflies") { add("fish", "dragonflies", -2); out.noMosquitoes = true; }
  if (w.after === "stars") add("nav", "stars", -2);
  if (w.after === "storm") add("hunt", "afterStorm", -2);
  if (w.after === "heavy") { add("fish", "afterHeavy", 2); add("hunt", "afterHeavy", -2); }
  const streak = streakOf(w);
  if (streak === "flooding") { add("water", "flooding", -2); add("fish", "flooding", 2); }
  if (streak === "drought") { add("water", "drought", 2); out.extraWater += 1; }
  if (SEASONS[w.season]) seasonMods(out, w, rules);
  out.extraWater = Math.min(5, Math.max(-1, out.extraWater));
  return out;
}

/**
 * Hexes del día con el clima: en canoa, la crecida empuja (+`canoeHex`); a pie, el barro quita 1 hex si la prueba de
 * Supervivencia del orientador (`total`) no llega a `dc`. Sin hexes no hay barro que tirar.
 * @returns {{hexes: number, slog: {dc: number, total: number|null, ok: boolean}|null, current?: number}}
 */
/** Mini-escenas / botones interactivos del DJ aplicables al clima actual. */
export function weatherHazardKeys(w = {}, rules = {}, { means = "foot" } = {}) {
  if (rules?.extras?.weatherEffects === false || !w) return [];
  const keys = [];
  const ev = w.event ?? null;
  if (ev === "treefall" || ev === "rainbow") keys.push(ev);
  if (has(WET, w.sky) && has(["mountain", "ruins"], w.zone)) keys.push("dryCave");
  if ((ev === "flashFlood" || ev === "deluge") && means === "canoe") keys.push("whirlpool");
  if (ev === "insects" && has(JUNGLE, w.zone)) keys.push("beeHive");
  if (GEAR_WEAR_EVENTS.includes(ev) || streakOf(w) === "flooding") keys.push("gearWear");
  else if (grimeOf(ev)) keys.push("gearGrime");
  if (w.after === "storm" || ev === "jungleBloom") keys.push("windfallFruit");
  if (ev === "lightningSquall") keys.push("lightningStrike");
  if (ev === "denseFog") keys.push("lostInFog");
  if (ev === "scirocco") keys.push("secureCamp");
  if (ev === "feverSpore") keys.push("sporeNightmare");
  if (ev === "locustStorm") keys.push("locustPlague");
  if (ev === "dryWell") keys.push("dryWell");
  for (const [key, scene] of Object.entries(SCENES)) if (scene.event === ev && (!scene.means || scene.means === means)) keys.push(key);
  return keys;
}

export function weatherDistance(hexes, { means = "foot", mods = {}, total = null, dc = SLOG_DC } = {}) {
  const n = Math.max(0, Number(hexes) || 0);
  if (means === "canoe") return mods.canoeHex && n > 0 ? { hexes: Math.max(1, n + mods.canoeHex), slog: null, current: mods.canoeHex } : { hexes: n, slog: null };
  if (!mods.slog || n <= 0) return { hexes: n, slog: null };
  const ok = total != null && Number(total) >= dc;
  return { hexes: ok ? n : n - 1, slog: { dc, total: total ?? null, ok } };
}
