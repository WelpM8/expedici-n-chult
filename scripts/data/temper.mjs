/**
 * Moral individual (1.61.0): virtudes, falencias, el test y las veladas. Aquí solo claves y cifras; los textos, en
 * `EXP.Temper`. Los topes salen de las simulaciones del diseño (docs/superpowers/specs/2026-12-24-moral-individual-design.md).
 */
export const LOW = -5, HIGH = 5;
/** Desde aquí se nota en las actividades (+1d4 o −1d4). */
export const NOTICE = 3;
/** Lo de cada día (acertar o fallar) y la velada no pasan de aquí, ni por arriba ni por abajo. */
export const ROUTINE = 2;
/** Lo más que se mueve en un día por lo que destaca. Una muerte va aparte. */
export const DAY_CAP = 3;
export const DEATH = -3;
/** Tras usar la virtud, días sin pasar de +4. Tras una falencia, días sin bajar de −2. */
export const REST_DAYS = 5, EASE_DAYS = 2;
export const PUSH_COST = 2, HOLD_DC = 13;
/** Con este número o más se sobrepone. Baja 1 cada vez que un compañero lo calma, hasta `STEADY_MIN`. */
export const STEADY_AT = 16, STEADY_MIN = 11;
/** «A medias»: desde este número, aguantarse la falencia cuesta `HALF_DC`. «Se encierra»: hasta `DEEP_TO`, dura un día más. */
export const HALF_AT = 12, HALF_DC = 10, DEEP_TO = 4;
/** Hablarle a quien se quebró: una prueba de un compañero, una vez por falencia. */
/** «Sangre fría»: el d20 pasa a ser este número. */
export const COOL_D20 = 15;
export const TALK_DC = 13, TALK_SKILLS = Object.freeze(["per", "ins", "med"]);
/** Tras una velada, noches hasta la siguiente: con 1, la de mañana. Recordar a los caídos no espera ni hace esperar. */
export const VIGIL_REST = "1d4", VIGIL_REST_MAX = 4;
/** Tras desahogarse, noches sin poder repetirlo. */
export const UNWIND_DAYS = 3;
/** Cuánto pesa lo que destaca según el ritmo que elija el DJ. */
export const PACES = Object.freeze({ slow: 0.5, normal: 1, fast: 1.5 });

/** `target`: a quién se le pide; `phase`: solo en marcha o en el campamento; `down`: solo si uno mismo está a 0 PG;
 * `picksRoll`: se elige una tirada ya hecha (cool-head.mjs). */
export const VIRTUES = Object.freeze({
  protector: { icon: "fa-solid fa-shield-halved", target: "fallen" },
  inspirer: { icon: "fa-solid fa-bullhorn", img: "icons/svg/sound.svg" },
  steady: { icon: "fa-solid fa-snowflake", picksRoll: true },
  tireless: { icon: "fa-solid fa-person-hiking" },
  tracker: { icon: "fa-solid fa-leaf", phase: true },
  daring: { icon: "fa-solid fa-bolt" },
  resourceful: { icon: "fa-solid fa-screwdriver-wrench" },
  caring: { icon: "fa-solid fa-hand-holding-medical", target: "ally" },
  watchful: { icon: "fa-solid fa-binoculars", img: "icons/svg/eye.svg" },
  joker: { icon: "fa-solid fa-face-grin-tears" },
  scholar: { icon: "fa-solid fa-book" },
  survivor: { icon: "fa-solid fa-heart-pulse", down: true }
});
export const VIRTUE_KEYS = Object.freeze(Object.keys(VIRTUES));

/** `roll`: desventaja que lleva el efecto (`rollMode`); `fear`: también contra quedar asustado; `soothe`: la velada que lo calma;
 * `rushed`: ventaja contra él en la primera ronda. */
export const FLAWS = Object.freeze({
  paranoid: { icon: "fa-solid fa-eye", img: "icons/svg/eye.svg" },
  hoarder: { icon: "fa-solid fa-sack-xmark", img: "icons/svg/item-bag.svg", soothe: "dinner" },
  reckless: { icon: "fa-solid fa-person-running", img: "icons/svg/hazard.svg", rushed: true },
  defeatist: { icon: "fa-solid fa-cloud-rain", img: "icons/svg/downgrade.svg" },
  absent: { icon: "fa-solid fa-cloud", img: "icons/svg/daze.svg", roll: ["skill:prc"], soothe: "tales" },
  irritable: { icon: "fa-solid fa-fire", img: "icons/svg/fire.svg", roll: ["skill:dec", "skill:prf", "skill:per"] },
  stubborn: { icon: "fa-solid fa-mountain", img: "icons/svg/mountain.svg" },
  jumpy: { icon: "fa-solid fa-triangle-exclamation", img: "icons/svg/terror.svg", roll: ["init"], fear: true },
  sleepless: { icon: "fa-solid fa-moon", img: "icons/svg/sleep.svg", roll: ["concentration", "skill:ath", "skill:acr"] },
  aloof: { icon: "fa-solid fa-person-walking-arrow-right", img: "icons/svg/door-exit.svg" },
  boastful: { icon: "fa-solid fa-crown", img: "icons/svg/sound.svg", roll: ["skill:ste", "skill:ins"], soothe: "praise" },
  shaky: { icon: "fa-solid fa-hand-dots", img: "icons/svg/paralysis.svg", roll: ["skill:slt", "skill:med"], soothe: "dinner" },
  homesick: { icon: "fa-solid fa-house-chimney", img: "icons/svg/house.svg", roll: ["skill:sur", "skill:nat"], soothe: "music" },
  superstitious: { icon: "fa-solid fa-feather", img: "icons/svg/skull.svg", roll: ["skill:arc", "skill:his", "skill:inv", "skill:rel"] }
});
export const FLAW_KEYS = Object.freeze(Object.keys(FLAWS));

/** Los rasgos más votados que se enfrentan en la pregunta final. */
export const FINALISTS = 4;
/**
 * El test: una conversación de guardia. Cada rasgo sale tres veces, siempre entre seis, y la final enfrenta a los cuatro
 * más votados. Dos rasgos no coinciden en más de dos preguntas. El orden importa: la charla va de la noche al amanecer.
 * `beat`: lo que hace quien pregunta.
 */
export const QUIZ = Object.freeze([
  { id: "job", kind: "virtue", picks: ["protector", "steady", "tracker", "resourceful", "scholar", "joker"] },
  { id: "left", kind: "flaw", picks: ["paranoid", "reckless", "absent", "stubborn", "homesick", "aloof"] },
  { id: "proud", kind: "virtue", beat: true, picks: ["inspirer", "tireless", "daring", "caring", "scholar", "joker"] },
  { id: "worst", kind: "flaw", picks: ["hoarder", "defeatist", "irritable", "jumpy", "sleepless", "boastful"] },
  { id: "pack", kind: "virtue", picks: ["protector", "steady", "tireless", "inspirer", "joker", "watchful"] },
  { id: "stop", kind: "flaw", picks: ["hoarder", "absent", "jumpy", "aloof", "shaky", "superstitious"] },
  { id: "beast", kind: "virtue", beat: true, picks: ["protector", "inspirer", "tracker", "daring", "survivor", "watchful"] },
  { id: "quiet", kind: "flaw", beat: true, picks: ["paranoid", "hoarder", "absent", "irritable", "homesick", "sleepless"] },
  { id: "bridge", kind: "virtue", picks: ["tracker", "daring", "caring", "resourceful", "scholar", "survivor"] },
  { id: "others", kind: "flaw", picks: ["paranoid", "reckless", "defeatist", "irritable", "boastful", "superstitious"] },
  { id: "fever", kind: "virtue", picks: ["steady", "tireless", "resourceful", "caring", "watchful", "survivor"] },
  { id: "wrong", kind: "flaw", beat: true, picks: ["reckless", "defeatist", "stubborn", "jumpy", "superstitious", "shaky"] },
  { id: "regret", kind: "flaw", beat: true, picks: ["stubborn", "sleepless", "homesick", "shaky", "boastful", "aloof"] },
  { id: "call", kind: "virtue", final: true },
  { id: "tell", kind: "flaw", final: true },
  { id: "likes", kind: "like", beat: true },
  { id: "hates", kind: "hate" },
  { id: "relief", kind: "relief" },
  { id: "who", kind: "support" }
].map(Object.freeze));

/** Lo que anima y lo que no se soporta: solo cosas que el módulo ve pasar (`temperFacts`). */
export const LIKES = Object.freeze(["fresh", "tales", "cache", "dry", "clear", "newPlace", "games", "storm", "fight", "herbs"]);
export const HATES = Object.freeze(["wet", "lost", "rations", "heat", "rush", "wake", "still", "swords", "bugs", "spent"]);
/** Cómo se desahoga cada uno en el campamento. Todas hacen lo mismo: cambia lo que se cuenta. */
export const RELIEFS = Object.freeze(["laugh", "alone", "work", "talk", "pray", "write", "sing", "wash"]);

/** Lo que cuenta para todos ese día. El resto de motivos del ánimo del grupo solo cuentan si a uno le gustan. */
export const DAY_UP = Object.freeze(["meals", "arrived", "home", "omen", "guide", "story"]);
export const DAY_DOWN = Object.freeze(["soaked", "lost", "hardship", "noRest"]);

/** Veladas del campamento. `needs`: qué hace falta. */
export const VIGILS = Object.freeze({
  tales: { icon: "fa-solid fa-book-open", needs: "tales" },
  music: { icon: "fa-solid fa-guitar", needs: "instrument" },
  dinner: { icon: "fa-solid fa-utensils", needs: "food" },
  dice: { icon: "fa-solid fa-dice" },
  plan: { icon: "fa-solid fa-map-location-dot" },
  praise: { icon: "fa-solid fa-champagne-glasses" },
  truths: { icon: "fa-solid fa-comments", needs: "low" },
  fallen: { icon: "fa-solid fa-dove", needs: "fallen" }
});
export const VIGIL_KEYS = Object.freeze(Object.keys(VIGILS));

/** Los rasgos más votados con esas respuestas (`{ idPregunta: rasgo }`). Los empates, según `order` (0–1 por rasgo). */
export function finalists(answers, kind, order = () => 0) {
  const keys = kind === "virtue" ? VIRTUE_KEYS : FLAW_KEYS;
  const votes = (k) => QUIZ.filter(q => q.kind === kind && !q.final && answers[q.id] === k).length;
  return [...keys].sort((a, b) => votes(b) - votes(a) || order(a) - order(b)).slice(0, FINALISTS);
}
/** Las preguntas en las que se eligió ese rasgo (para decir de dónde sale). */
export const reasonsFor = (answers, kind, key) => QUIZ.filter(q => q.kind === kind && !q.final && answers[q.id] === key).map(q => q.id);
