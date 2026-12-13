/**
 * Quién detecta cada encuentro (Percepción pasiva necesaria), del ap. B de ToA según nuestro journal (página «Marcha, guardias y emboscadas»).
 * Se busca por palabras clave en el nombre del resultado (en inglés o en español).
 */
export const DETECTION = Object.freeze([
  { keys: ["aarakocra"], dc: 15 },
  { keys: ["albino dwar", "enanos albinos", "enano albino"], dc: 13 },
  { keys: ["aldani"], dc: 12 },
  { keys: ["almiraj"], dc: 12 },
  { keys: ["chwinga"], dc: 17 },
  { keys: ["giant crocodile", "cocodrilo gigante"], dc: null, note: "stealth" },
  { keys: ["crocodile", "cocodrilo"], dc: 12 },
  { keys: ["emerald enclave", "enclave esmeralda"], dc: 13 },
  { keys: ["giant scorpion", "escorpion", "escorpión"], dc: 11 },
  { keys: ["grung"], dc: 14, night: { dc: 14, disadvantage: true } },
  { keys: ["jaculi"], dc: 14 },
  { keys: ["kamadan"], dc: 16 },
  { keys: ["mad monkey mist", "mist", "bruma"], dc: 13 },
  { keys: ["shambling mound", "montículo", "monticulo"], dc: 15 },
  { keys: ["constrictor"], dc: 12 },
  { keys: ["giant poisonous snake", "serpiente venenosa"], dc: 14 },
  { keys: ["spider", "araña", "arana"], dc: 13 },
  { keys: ["statue of ubtao", "estatua de ubtao"], dc: 12 },
  { keys: ["tabaxi"], dc: 15 },
  { keys: ["tiger", "tigre"], dc: 16 },
  { keys: ["kobold", "kóbold"], dc: 12 },
  { keys: ["ghoul", "necrófago", "necrofago"], dc: 12 },
  { keys: ["batiri", "goblin", "trasgo"], dc: 16, check: "prc/sur", night: { dc: 16, disadvantage: true } },
  { keys: ["cannibal", "caníbal", "canibal"], dc: null, night: { dc: 10, disadvantage: false } },
  { keys: ["velociraptor", "velocirraptor"], dc: null, note: "stealthPack" }
]);

/** Palabras que marcan un alijo en cualquier tabla. */
export const CACHE_WORDS = Object.freeze(["cache", "alijo"]);
