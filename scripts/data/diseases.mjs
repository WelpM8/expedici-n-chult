/**
 * Enfermedades de la selva (1.14.0), con fases. Ideas de Pathfinder 2e (fases que suben o bajan con cada salvación,
 * incubación y recaídas de la malaria) adaptadas a 5e con el cansancio como moneda. Textos propios.
 *
 * Cada fase acumula los efectos de las anteriores (la velocidad, la última que la fija). `exhaustion`: al ENTRAR en
 * esa fase se gana 1 nivel. `fixed`: esa fase ya no baja con salvaciones (sólo con magia).
 *
 * Efectos: "checkDis" (todas las pruebas de característica), "checkDis:<car>", "saveDis:<car>", "skillDis:<hab>",
 * "speed:<n>" (pies; negativo), "blinded", "noHeal" (no recupera PG en el descanso largo; lo aplica el DM), "thirst" (un
 * galón de agua más al día: `needsFor`). `immune`: quien se cura ya no vuelve a contagiarse.
 */
import { rollModeKeys } from "../roll-modes.mjs";
export const JUNGLE_DISEASES = Object.freeze({
  shivering: {
    icon: "fa-snowflake", img: "icons/magic/water/snowflake-ice-blue.webp",
    stages: [
      { effects: ["checkDis", "attackDis"] },
      { exhaustion: true, effects: ["noHeal"] },
      { exhaustion: true, effects: ["speed:-10"] },
      { exhaustion: true, effects: ["saveDis:con"] }
    ]
  },
  leeches: {
    icon: "fa-worm", img: "icons/creatures/invertebrates/worm-red.webp",
    stages: [
      { exhaustion: true, effects: ["skillDis:prc"] },
      { exhaustion: true, effects: ["saveDis:con"] },
      { exhaustion: true, effects: ["noHeal"] },
      { exhaustion: true, effects: ["checkDis", "speed:-10"] }
    ]
  },
  mist: {
    icon: "fa-smog", img: "icons/magic/air/fog-gas-smoke-blue.webp",
    stages: [
      { effects: ["skillDis:ins", "skillDis:prc"] },
      { exhaustion: true, effects: ["checkDis:wis", "checkDis:int"] },
      { exhaustion: true, effects: ["attackDis"] },
      { exhaustion: true, effects: ["saveDis:wis", "noHeal"] }
    ]
  },
  malaria: {
    icon: "fa-mosquito", img: "icons/svg/degen.svg", toggle: "diseaseMalaria",
    incubation: "1d4+2", relapse: { fromStage: 3, after: "2d6" },
    stages: [
      { effects: ["checkDis"] },
      { exhaustion: true },
      { exhaustion: true, effects: ["noHeal"] },
      { exhaustion: true }
    ]
  },
  dysentery: {
    icon: "fa-toilet-paper", img: "icons/svg/poison.svg", toggle: "diseaseDysentery",
    stages: [
      { effects: ["saveDis:con"] },
      { exhaustion: true, effects: ["speed:-10"] },
      { exhaustion: true },
      { exhaustion: true }
    ]
  },
  bogRot: {
    icon: "fa-shoe-prints", img: "icons/svg/downgrade.svg", toggle: "diseaseBogRot",
    stages: [
      { effects: ["speed:-5"] },
      { effects: ["speed:-10"] },
      { exhaustion: true },
      { exhaustion: true }
    ]
  },
  fungal: {
    icon: "fa-disease", img: "icons/svg/biohazard.svg", toggle: "diseaseFungal",
    stages: [
      { effects: ["skillDis:ste"] },
      { exhaustion: true, effects: ["saveDis:con"] },
      { exhaustion: true },
      { exhaustion: true }
    ]
  },
  flyPox: {
    icon: "fa-bugs", img: "icons/svg/acid.svg", toggle: "diseaseFlyPox",
    stages: [
      { effects: ["checkDis:str", "saveDis:str"] },
      { exhaustion: true, effects: ["checkDis:cha", "speed:-5"] },
      { exhaustion: true, effects: ["noHeal", "speed:-10"] },
      { exhaustion: true, effects: ["saveDis:con", "attackDis"] }
    ]
  },
  blinding: {
    icon: "fa-eye-slash", img: "icons/svg/blind.svg", toggle: "diseaseBlinding",
    stages: [
      { effects: ["skillDis:prc"] },
      { exhaustion: true },
      { exhaustion: true, effects: ["blinded"] },
      { fixed: true }
    ]
  },
  bloodRot: {
    icon: "fa-droplet", img: "icons/svg/blood.svg", toggle: "diseaseBloodRot",
    stages: [
      { effects: ["noHeal"] },
      { exhaustion: true, effects: ["saveDis:con"] },
      { exhaustion: true, effects: ["speed:-10", "checkDis:str"] },
      { exhaustion: true, effects: ["attackDis"], fixed: true }
    ]
  },
  cackleFever: {
    icon: "fa-face-grin-tears", img: "icons/svg/terror.svg", toggle: "diseaseCackleFever",
    stages: [
      { effects: ["skillDis:ste", "checkDis:cha"] },
      { exhaustion: true, effects: ["checkDis:wis", "saveDis:wis"] },
      { exhaustion: true, effects: ["attackDis"] },
      { exhaustion: true, effects: ["saveDis:con", "noHeal"] }
    ]
  },
  boneAche: {
    icon: "fa-bone", img: "icons/svg/bones.svg", toggle: "diseaseBoneAche",
    incubation: "1d3",
    stages: [
      { effects: ["speed:-5", "checkDis:dex"] },
      { exhaustion: true, effects: ["speed:-10", "saveDis:dex"] },
      { exhaustion: true, effects: ["attackDis", "checkDis:str"] },
      { exhaustion: true, effects: ["speed:-15", "noHeal"] }
    ]
  },
  greenRot: {
    icon: "fa-seedling", img: "icons/svg/oak.svg", toggle: "diseaseGreenRot",
    stages: [
      { effects: ["speed:-5", "skillDis:acr"] },
      { exhaustion: true, effects: ["speed:-10", "checkDis:dex"] },
      { exhaustion: true, effects: ["noHeal", "saveDis:dex"] },
      { exhaustion: true, effects: ["attackDis"], fixed: true }
    ]
  },
  dengue: {
    icon: "fa-temperature-high", img: "icons/svg/fire.svg", toggle: "diseaseDengue",
    incubation: "1d3+1", relapse: { fromStage: 3, after: "2d4" },
    stages: [
      { effects: ["checkDis:con"] },
      { exhaustion: true, effects: ["speed:-5", "skillDis:ath"] },
      { exhaustion: true, effects: ["noHeal", "saveDis:con"] },
      { exhaustion: true, effects: ["checkDis", "attackDis"] }
    ]
  },
  venomFever: {
    icon: "fa-staff-snake", img: "icons/svg/poison.svg", toggle: "diseaseVenomFever",
    stages: [
      { effects: ["saveDis:con"] },
      { exhaustion: true, effects: ["skillDis:prc", "checkDis:str"] },
      { exhaustion: true, effects: ["attackDis", "noHeal"] },
      { exhaustion: true, effects: ["blinded", "speed:-10"] }
    ]
  },
  jungleScab: {
    icon: "fa-hand-dots", img: "icons/svg/net.svg", toggle: "diseaseJungleScab",
    stages: [
      { effects: ["skillDis:ste", "skillDis:slt"] },
      { exhaustion: true, effects: ["checkDis:cha"] },
      { exhaustion: true, effects: ["checkDis:dex", "speed:-5"] },
      { exhaustion: true, effects: ["noHeal", "saveDis:con"] }
    ]
  },
  riverBlind: {
    icon: "fa-water", img: "icons/svg/eye.svg", toggle: "diseaseRiverBlind",
    incubation: "1d4",
    stages: [
      { effects: ["skillDis:prc", "skillDis:inv"] },
      { exhaustion: true, effects: ["checkDis:wis"] },
      { exhaustion: true, effects: ["blinded"] },
      { exhaustion: true, effects: ["noHeal"], fixed: true }
    ]
  },
  ashLung: {
    icon: "fa-lungs", img: "icons/svg/poison.svg", toggle: "diseaseAshLung",
    incubation: "1d3",
    stages: [
      { effects: ["skillDis:ath", "skillDis:ste"] },
      { exhaustion: true, effects: ["saveDis:con"] },
      { exhaustion: true, effects: ["speed:-10", "noHeal"] },
      { exhaustion: true, effects: ["checkDis", "saveDis:str"] }
    ]
  },
  redSlough: {
    icon: "fa-skull-crossbones", img: "icons/svg/skull.svg", toggle: "diseaseRedSlough",
    incubation: "1d3",
    stages: [
      { effects: ["noHeal", "checkDis:con"] },
      { exhaustion: true, effects: ["saveDis:con", "speed:-5"] },
      { exhaustion: true, effects: ["attackDis", "checkDis:str"] },
      { exhaustion: true, effects: ["blinded", "speed:-15"], fixed: true }
    ]
  },
  swampMadness: {
    icon: "fa-brain", img: "icons/svg/daze.svg", toggle: "diseaseSwampMadness",
    stages: [
      { effects: ["skillDis:ins", "skillDis:sur"] },
      { exhaustion: true, effects: ["checkDis:wis", "checkDis:int"] },
      { exhaustion: true, effects: ["saveDis:wis", "attackDis"] },
      { exhaustion: true, effects: ["checkDis", "noHeal"] }
    ]
  },
  // 1.54.0: las que faltaban de verdad…
  yellowFever: {
    icon: "fa-sun", img: "icons/svg/sun.svg", toggle: "diseaseYellowFever", incubation: "1d4+2", immune: true,
    stages: [
      { effects: ["checkDis:str"] },
      { exhaustion: true, effects: ["thirst"] },
      { exhaustion: true, effects: ["noHeal", "saveDis:con"] },
      { exhaustion: true, effects: ["checkDis", "attackDis"] }
    ]
  },
  chikungunya: {
    icon: "fa-person-cane", img: "icons/svg/falling.svg", toggle: "diseaseChikungunya", incubation: "1d4+1", relapse: { fromStage: 2, after: "3d6" }, immune: true,
    stages: [
      { effects: ["speed:-5", "checkDis:dex"] },
      { exhaustion: true, effects: ["speed:-10", "attackDis"] },
      { exhaustion: true, effects: ["saveDis:dex"] },
      { exhaustion: true, effects: ["speed:-15", "noHeal"] }
    ]
  },
  sandflyUlcer: {
    icon: "fa-bandage", img: "icons/svg/target.svg", toggle: "diseaseSandflyUlcer", incubation: "1d6+2",
    stages: [
      { effects: ["checkDis:cha"] },
      { exhaustion: true, effects: ["noHeal"] },
      { exhaustion: true, effects: ["checkDis:dex"] },
      { exhaustion: true, effects: ["saveDis:con"], fixed: true }
    ]
  },
  sleepingSickness: {
    icon: "fa-bed", img: "icons/svg/sleep.svg", toggle: "diseaseSleepingSickness", incubation: "1d6+1",
    stages: [
      { effects: ["skillDis:prc", "skillDis:inv"] },
      { exhaustion: true, effects: ["checkDis:int", "saveDis:wis"] },
      { exhaustion: true, effects: ["speed:-10", "attackDis"] },
      { exhaustion: true, effects: ["checkDis", "noHeal"], fixed: true }
    ]
  },
  snailFever: {
    icon: "fa-shrimp", img: "icons/svg/waterfall.svg", toggle: "diseaseSnailFever", incubation: "1d4",
    stages: [
      { effects: ["skillDis:ath"] },
      { exhaustion: true, effects: ["checkDis:con", "noHeal"] },
      { exhaustion: true, effects: ["speed:-5", "saveDis:str"] },
      { exhaustion: true, effects: ["checkDis:str", "saveDis:con"] }
    ]
  },
  typhoid: {
    icon: "fa-glass-water-droplet", img: "icons/svg/tankard.svg", toggle: "diseaseTyphoid", incubation: "1d3",
    stages: [
      { effects: ["thirst"] },
      { exhaustion: true, effects: ["checkDis:con", "checkDis:int"] },
      { exhaustion: true, effects: ["speed:-10", "noHeal"] },
      { exhaustion: true, effects: ["checkDis", "saveDis:con"] }
    ]
  },
  rabies: {
    icon: "fa-dog", img: "icons/svg/pawprint.svg", toggle: "diseaseRabies", incubation: "2d6+1",
    stages: [
      { effects: ["skillDis:ins", "checkDis:cha"] },
      { exhaustion: true, effects: ["saveDis:wis"] },
      { exhaustion: true, effects: ["attackDis", "noHeal"], fixed: true },
      { exhaustion: true, effects: ["checkDis", "saveDis:con"], fixed: true }
    ]
  },
  // …y las que solo existen en Chult.
  tombPallor: {
    icon: "fa-ghost", img: "icons/svg/skull.svg", toggle: "diseaseTombPallor",
    stages: [
      { effects: ["noHeal"] },
      { exhaustion: true, effects: ["checkDis:cha", "saveDis:con"] },
      { exhaustion: true, effects: ["speed:-10", "checkDis:dex"] },
      { exhaustion: true, effects: ["checkDis", "attackDis"], fixed: true }
    ]
  },
  mazeDream: {
    icon: "fa-dungeon", img: "icons/svg/ruins.svg", toggle: "diseaseMazeDream",
    stages: [
      { effects: ["skillDis:sur"] },
      { exhaustion: true, effects: ["checkDis:wis"] },
      { exhaustion: true, effects: ["saveDis:wis"] },
      { exhaustion: true, effects: ["checkDis:int", "noHeal"] }
    ]
  },
  serpentMolt: {
    icon: "fa-worm", img: "icons/svg/degen.svg", toggle: "diseaseSerpentMolt",
    stages: [
      { effects: ["skillDis:slt", "checkDis:cha"] },
      { exhaustion: true, effects: ["thirst", "checkDis:dex"] },
      { exhaustion: true, effects: ["saveDis:dex", "saveDis:con"] },
      { exhaustion: true, effects: ["speed:-15", "noHeal"], fixed: true }
    ]
  },
  orchidFever: {
    icon: "fa-spa", img: "icons/svg/oak.svg", toggle: "diseaseOrchidFever",
    stages: [
      { effects: ["skillDis:ste"] },
      { exhaustion: true, effects: ["thirst", "checkDis:str"] },
      { exhaustion: true, effects: ["speed:-10", "saveDis:str"] },
      { exhaustion: true, effects: ["attackDis", "noHeal"] }
    ]
  },
  tyrantBlood: {
    icon: "fa-tooth", img: "icons/svg/combat.svg", toggle: "diseaseTyrantBlood",
    stages: [
      { effects: ["skillDis:ins", "skillDis:ste"] },
      { exhaustion: true, effects: ["checkDis:cha", "saveDis:wis"] },
      { exhaustion: true, effects: ["skillDis:prc", "checkDis:int"] },
      { exhaustion: true, effects: ["saveDis:con", "noHeal"] }
    ]
  }
});

export const JUNGLE_KEYS = Object.freeze(Object.keys(JUNGLE_DISEASES));
export const MAX_STAGE = 4;

/** Efectos de una fase (acumulados). */
export function stageEffects(key, stage) {
  const def = JUNGLE_DISEASES[key];
  if (!def) return [];
  const out = [];
  let speed = null;
  for (const s of def.stages.slice(0, Math.max(0, Math.min(MAX_STAGE, stage)))) {
    for (const e of s.effects ?? []) {
      if (e.startsWith("speed:")) speed = e;
      else if (!out.includes(e)) out.push(e);
    }
  }
  return speed ? [...out, speed] : out;
}

/** ¿Esa fase ya no baja con salvaciones? */
export const isFixedStage = (key, stage) => !!JUNGLE_DISEASES[key]?.stages?.[stage - 1]?.fixed;

/**
 * Fase tras la salvación de la mañana: supera → −1 (−2 si por 5 o más); falla → +1 (+2 si por 5 o más). Tope 4; una
 * fase fija no baja.
 */
export function nextStage(key, cur, { success, total = null, dc = null } = {}) {
  if (!cur) return 0;
  const margin = total != null && dc != null ? Math.abs(Number(total) - Number(dc)) : 0;
  const step = margin >= 5 ? 2 : 1;
  if (success && isFixedStage(key, cur)) return cur;
  return Math.max(0, Math.min(MAX_STAGE, success ? cur - step : cur + step));
}

/** Conjuros y rasgos que curan enfermedades: «one» = una a elegir, «all» = todas. */
export const CURE_SOURCES = Object.freeze([
  { ids: ["lesser-restoration"], re: /lesser restoration|restablecimiento menor|restauraci[oó]n menor/i, mode: "one" },
  { ids: ["heal"], re: /^(heal|sanar|curar)$/i, mode: "all" },
  { ids: ["lay-on-hands"], re: /lay on hands|imposici[oó]n de manos/i, mode: "one" },
  { ids: ["panacea", "remove-disease"], re: /panacea|remove disease|curar enfermedad/i, mode: "all" }
]);
export function cureSourceOf(item) {
  if (!item) return null;
  const id = item.system?.identifier ?? "";
  return CURE_SOURCES.find(s => s.ids.includes(id) || s.re.test(String(item.name ?? "").trim())) ?? null;
}

/** Cambios de ActiveEffect (desventajas y movimiento) y estados para una fase. */
const AE_V13 = { override: 5, add: 2 };
const makeChange = (key, kind, value, modes = null) => ((Number(globalThis.game?.release?.generation) || 14) >= 14 && !modes)
  ? { key, type: kind, value: String(value), priority: null }
  : { key, mode: (kind === "override" ? modes?.OVERRIDE : modes?.ADD) ?? AE_V13[kind] ?? 2, value: String(value), priority: null };

export function stageChanges(key, stage, modes = null) {
  const changes = [], statuses = [];
  const dis = (target) => changes.push(...rollModeKeys(target).map(k => makeChange(k, "add", "-1", modes)));
  for (const e of stageEffects(key, stage)) {
    const [type, arg] = e.split(":");
    if (type === "checkDis") dis(arg ? `check:${arg}` : "check:all");
    else if (type === "saveDis") dis(`save:${arg}`);
    else if (type === "skillDis") dis(`skill:${arg}`);
    else if (type === "speed") changes.push(makeChange("system.attributes.movement.speeds.walk", "add", Number(arg) || 0, modes));
    else if (type === "attackDis") dis("attack:all");
    else if (type === "blinded") statuses.push("blinded");
  }
  return { changes, statuses };
}

/** Palabras de los encuentros que exponen a cada enfermedad (minúsculas). «mist» es la bruma azul del libro. */
export const ENCOUNTER_EXPOSURE = Object.freeze({
  flyPox: ["stirge", "estirge", "giant wasp", "avispa gigante", "giant fly", "mosca gigante", "insect", "insecto", "enjambre", "swarm of"],
  malaria: ["mosquito", "stirge", "estirge"],
  fungal: ["vegepygmy", "vegepygmies", "vegepigmeo", "myconid", "micónido", "miconido", "yellow musk", "almizcle amarillo", "violet fungus", "hongo violeta", "shrieker", "chillón", "fungus", "hongo", "spore", "espora"],
  blinding: ["crocodile", "cocodrilo", "giant frog", "rana gigante", "giant toad", "sapo gigante", "bullywug", "hombre rana", "zombie", "zombi"],
  mist: ["mad monkey mist", "bruma loca", "bruma mágica", "bruma magica", "bruma azul"],
  bloodRot: ["ghoul", "necrófago", "ghast", "wight", "troll", "dinosaur", "dinosaurio", "allosaurus", "raptor", "tyrannosaurus", "velociraptor", "deinonychus", "batiri", "goblin"],
  cackleFever: ["yuan-ti", "hag", "bruja", "medusa", "gargoyle", "gárgola", "cultist", "cultista", "mad", "loco"],
  boneAche: ["skeleton", "esqueleto", "wraith", "espectro", "specter", "mummy", "momia", "banshee", "ruin"],
  greenRot: ["shambling", "montículo", "vine", "enredadera", "blight", "marchito", "assassin vine", "mantrap", "plant", "planta", "dryad"],
  dengue: ["mosquito", "stirge", "estirge", "enjambre", "swarm of"],
  venomFever: ["snake", "serpiente", "viper", "víbora", "cobra", "scorpion", "escorpión", "spider", "araña", "centipede", "ciempiés", "yuan-ti"],
  jungleScab: ["boar", "jabalí", "ape", "simio", "monkey", "mono", "baboon", "babuino", "hyena", "hiena", "gnoll"],
  riverBlind: ["river", "río", "crocodile", "cocodrilo", "quipper", "piraña", "hippo", "lizardfolk", "hombre lagarto"],
  ashLung: ["firenewt", "mephit", "mefit", "elemental", "volcano", "volcán", "ash", "ceniza", "magma", "smoke", "humo"],
  redSlough: ["troll", "hydra", "hidra", "catoblepas", "basilisk", "basilisco", "grung", "batiri"],
  yellowFever: ["mosquito", "stirge", "estirge", "ape", "simio", "monkey", "mono", "girallon"],
  chikungunya: ["mosquito"],
  sandflyUlcer: ["giant fly", "mosca gigante", "insect", "insecto", "ruin", "explorer", "explorador"],
  sleepingSickness: ["giant fly", "mosca gigante", "triceratops", "hadrosaur", "hadrosaurio", "ankylosaurus", "anquilosaurio", "herd", "rebaño"],
  snailFever: ["giant frog", "rana gigante", "grung", "lizardfolk", "hombre lagarto", "aldani", "quipper", "piraña"],
  typhoid: ["dead explorers", "exploradores muertos", "cannibal", "caníbal", "corpse", "cadáver"],
  rabies: ["bat", "murciélago", "baboon", "babuino", "hyena", "hiena", "jackal", "chacal", "tiger", "tigre", "panther", "pantera"],
  tombPallor: ["zombie", "zombi", "ghoul", "necrófago", "ghast", "wight", "mummy", "mummies", "momia"],
  mazeDream: ["statue of ubtao", "estatua de ubtao", "chwinga", "eblis", "minotaur"],
  serpentMolt: ["yuan-ti", "jaculi", "serpiente", "snake", "naga"],
  orchidFever: ["rare plant", "plantas raras", "yellow musk", "almizcle amarillo", "assassin vine", "enredadera", "mantrap", "vegepygmy", "vegepygmies", "vegepigmeo"],
  tyrantBlood: ["tyrannosaurus", "tiranosaurio", "allosaurus", "alosaurio", "velociraptor", "velocirraptor", "deinonychus", "dinosaur", "dinosaurio"],
  swampMadness: ["hag", "bruja", "will-o", "fuego fatuo", "shambling", "black dragon", "dragón negro", "bullywug", "mud", "barro"]
});

const bare = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
/** Cada palabra entera y con su plural: «bat» no sale en «batiri» ni «mad» en «kamadan», y «hombre lagarto» sale en «hombres lagarto». */
const EXPOSURE_RE = Object.entries(ENCOUNTER_EXPOSURE).map(([key, words]) => [key, new RegExp(`(?<![a-z])(?:${words.map(w => bare(w).split(" ").map(x => `${x}(?:es|s)?`).join(" ")).join("|")})(?![a-z])`)]);

/** Enfermedades a las que expone un encuentro por su nombre. */
export function exposuresFor(name) {
  const low = bare(name);
  return low ? EXPOSURE_RE.filter(([, re]) => re.test(low)).map(([k]) => k) : [];
}

/**
 * Fiebres que traen los mosquitos al amanecer, con su peso: cada amanecer, una sola. `anywhere`: solo cuando hay nubes de
 * insectos en todas partes.
 */
export const MOSQUITO_FEVERS = Object.freeze([
  { key: "malaria", weight: 3 }, { key: "dengue", weight: 2 }, { key: "chikungunya", weight: 2 }, { key: "yellowFever", weight: 1 },
  { key: "sandflyUlcer", weight: 1, anywhere: true }, { key: "sleepingSickness", weight: 1, anywhere: true }
]);
/** Terrenos con mosquitos, con agua estancada y con agua mansa que se vadea. */
export const MOSQUITO_TERRAIN = Object.freeze(["swamp", "river", "lake", "coast"]);
export const STAGNANT_TERRAIN = Object.freeze(["swamp", "river"]);
export const WADING_TERRAIN = Object.freeze(["swamp", "river", "lake"]);
