/**
 * Enfermedades de la selva (1.14.0), con fases. Ideas de Pathfinder 2e (fases que suben o bajan con cada salvación,
 * incubación y recaídas del paludismo) adaptadas a 5e con el agotamiento como moneda. Textos propios.
 *
 * Cada fase acumula los efectos de las anteriores (la velocidad, la última que la fija). `exhaustion`: al ENTRAR en
 * esa fase se gana 1 nivel. `fixed`: esa fase ya no baja con salvaciones (sólo con magia).
 *
 * Efectos: "checkDis" (todas las pruebas de característica), "checkDis:<car>", "saveDis:<car>", "skillDis:<hab>",
 * "speed:<n>" (pies; negativo), "blinded", "noHeal" (no recupera PG en el descanso largo; lo aplica el DM).
 */
export const JUNGLE_DISEASES = Object.freeze({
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
      {},
      { exhaustion: true },
      { exhaustion: true }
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
  }
});

export const JUNGLE_KEYS = Object.freeze(Object.keys(JUNGLE_DISEASES));
export const MAX_STAGE = 4;
/** Desde esta fase el descanso largo no quita el agotamiento. */
export const LOCK_EXHAUSTION_FROM = 3;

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

/** Cambios de ActiveEffect (Midi-QOL y movimiento) y estados para una fase. */
export function stageChanges(key, stage, modes = { OVERRIDE: 5, ADD: 2 }) {
  const changes = [], statuses = [];
  const midi = (path) => changes.push({ key: `flags.midi-qol.disadvantage.${path}`, mode: modes.OVERRIDE, value: "1" });
  for (const e of stageEffects(key, stage)) {
    const [type, arg] = e.split(":");
    if (type === "checkDis") midi(arg ? `ability.check.${arg}` : "ability.check.all");
    else if (type === "saveDis") midi(`ability.save.${arg}`);
    else if (type === "skillDis") midi(`skill.${arg}`);
    else if (type === "speed") changes.push({ key: "system.attributes.movement.walk", mode: modes.ADD, value: String(Number(arg) || 0) });
    else if (type === "blinded") statuses.push("blinded");
  }
  return { changes, statuses };
}

/** Palabras de los encuentros que exponen a cada enfermedad (minúsculas). «mist» es la bruma azul del libro. */
export const ENCOUNTER_EXPOSURE = Object.freeze({
  flyPox: ["stirge", "estirge", "giant wasp", "avispa gigante", "giant fly", "mosca gigante", "insect", "insecto", "enjambre", "swarm of"],
  malaria: ["mosquito", "stirge", "estirge"],
  fungal: ["vegepygmy", "vegepigmeo", "myconid", "micónido", "miconido", "yellow musk", "almizcle amarillo", "violet fungus", "hongo violeta", "shrieker", "chillón", "fungus", "hongo", "spore", "espora"],
  blinding: ["crocodile", "cocodrilo", "giant frog", "rana gigante", "giant toad", "sapo gigante", "bullywug", "hombre rana", "zombie", "zombi"],
  mist: ["mad monkey mist", "bruma loca", "bruma mágica", "bruma magica", "bruma azul"]
});

/** Enfermedades a las que expone un encuentro por su nombre. */
export function exposuresFor(name) {
  const low = String(name ?? "").toLowerCase();
  if (!low) return [];
  return Object.entries(ENCOUNTER_EXPOSURE).filter(([, words]) => words.some(w => low.includes(w))).map(([k]) => k);
}

/** Terrenos con mosquitos (paludismo al amanecer) y con agua estancada (disentería). */
export const MOSQUITO_TERRAIN = Object.freeze(["swamp", "river", "lake", "coast"]);
export const STAGNANT_TERRAIN = Object.freeze(["swamp", "river"]);
