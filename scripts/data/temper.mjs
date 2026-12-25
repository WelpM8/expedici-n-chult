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
/** Cuánto pesa lo que destaca según el ritmo que elija el DJ. */
export const PACES = Object.freeze({ slow: 0.5, normal: 1, fast: 1.5 });

/** `target`: a quién se le pide; `phase`: solo en marcha o en el campamento. */
export const VIRTUES = Object.freeze({
  protector: { icon: "fa-solid fa-shield-halved", target: "fallen" },
  inspirer: { icon: "fa-solid fa-bullhorn" },
  steady: { icon: "fa-solid fa-snowflake" },
  tireless: { icon: "fa-solid fa-person-hiking" },
  tracker: { icon: "fa-solid fa-leaf", phase: true },
  daring: { icon: "fa-solid fa-bolt" },
  resourceful: { icon: "fa-solid fa-screwdriver-wrench" },
  caring: { icon: "fa-solid fa-hand-holding-medical", target: "ally" }
});
export const VIRTUE_KEYS = Object.freeze(Object.keys(VIRTUES));

/** `roll`: desventaja que lleva el efecto (`rollMode`); `fear`: también contra quedar asustado. */
export const FLAWS = Object.freeze({
  paranoid: { icon: "fa-solid fa-eye", img: "icons/svg/eye.svg" },
  hoarder: { icon: "fa-solid fa-sack-xmark", img: "icons/svg/item-bag.svg" },
  reckless: { icon: "fa-solid fa-person-running", img: "icons/svg/hazard.svg" },
  defeatist: { icon: "fa-solid fa-cloud-rain", img: "icons/svg/downgrade.svg" },
  absent: { icon: "fa-solid fa-cloud", img: "icons/svg/daze.svg", roll: ["skill:prc"] },
  irritable: { icon: "fa-solid fa-fire", img: "icons/svg/fire.svg", roll: ["skill:dec", "skill:prf", "skill:per"] },
  stubborn: { icon: "fa-solid fa-mountain", img: "icons/svg/mountain.svg" },
  jumpy: { icon: "fa-solid fa-triangle-exclamation", img: "icons/svg/terror.svg", roll: ["init"], fear: true }
});
export const FLAW_KEYS = Object.freeze(Object.keys(FLAWS));

/**
 * El test: una conversación de guardia. Cada rasgo sale dos veces, siempre contra otros tres, y la final enfrenta a los
 * tres más votados. El orden importa: la charla va de la noche al amanecer. `beat`: lo que hace quien pregunta.
 */
export const QUIZ = Object.freeze([
  { id: "job", kind: "virtue", picks: ["protector", "steady", "tracker", "resourceful"] },
  { id: "left", kind: "flaw", picks: ["paranoid", "reckless", "absent", "stubborn"] },
  { id: "proud", kind: "virtue", beat: true, picks: ["inspirer", "tireless", "daring", "caring"] },
  { id: "worst", kind: "flaw", picks: ["hoarder", "defeatist", "irritable", "jumpy"] },
  { id: "beast", kind: "virtue", picks: ["protector", "inspirer", "tracker", "daring"] },
  { id: "quiet", kind: "flaw", beat: true, picks: ["paranoid", "hoarder", "absent", "irritable"] },
  { id: "fever", kind: "virtue", picks: ["steady", "tireless", "resourceful", "caring"] },
  { id: "wrong", kind: "flaw", beat: true, picks: ["reckless", "defeatist", "stubborn", "jumpy"] },
  { id: "call", kind: "virtue", final: true },
  { id: "tell", kind: "flaw", final: true },
  { id: "likes", kind: "like", beat: true },
  { id: "hates", kind: "hate" },
  { id: "who", kind: "support" }
].map(Object.freeze));

/** Lo que anima y lo que no se soporta: solo cosas que el módulo ve pasar (`temperFacts`). */
export const LIKES = Object.freeze(["fresh", "tales", "cache", "dry", "clear", "newPlace"]);
export const HATES = Object.freeze(["wet", "lost", "rations", "heat", "rush", "wake"]);

/** Lo que cuenta para todos ese día. El resto de motivos del ánimo del grupo solo cuentan si a uno le gustan. */
export const DAY_UP = Object.freeze(["meals", "arrived", "home", "omen", "guide"]);
export const DAY_DOWN = Object.freeze(["soaked", "lost", "hardship", "noRest"]);

/** Veladas del campamento. `needs`: qué hace falta. */
export const VIGILS = Object.freeze({
  tales: { icon: "fa-solid fa-book-open", needs: "tales" },
  music: { icon: "fa-solid fa-guitar", needs: "instrument" },
  dinner: { icon: "fa-solid fa-utensils", needs: "food" },
  dice: { icon: "fa-solid fa-dice" },
  plan: { icon: "fa-solid fa-map-location-dot" },
  fallen: { icon: "fa-solid fa-candle-holder", needs: "fallen" }
});
export const VIGIL_KEYS = Object.freeze(Object.keys(VIGILS));

/** Los tres rasgos más votados con esas respuestas (`{ idPregunta: rasgo }`). Los empates, según `order` (0–1 por rasgo). */
export function finalists(answers, kind, order = () => 0) {
  const keys = kind === "virtue" ? VIRTUE_KEYS : FLAW_KEYS;
  const votes = (k) => QUIZ.filter(q => q.kind === kind && !q.final && answers[q.id] === k).length;
  return [...keys].sort((a, b) => votes(b) - votes(a) || order(a) - order(b)).slice(0, 3);
}
/** Las preguntas en las que se eligió ese rasgo (para decir de dónde sale). */
export const reasonsFor = (answers, kind, key) => QUIZ.filter(q => q.kind === kind && !q.final && answers[q.id] === key).map(q => q.id);
