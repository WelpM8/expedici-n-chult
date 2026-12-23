/**
 * El vínculo con cada guía: lealtad, gestos, pasos de su meta y legado. Se guarda en `journey.bonds[clave]` y no se pierde
 * al despedirlo: si vuelve, vuelve como se fue.
 *
 * Lealtad (regla opcional de la Guía del DM, cap. 4): de 0 al Carisma más alto del grupo, y empieza en la mitad.
 *   0: se marcha · 1–4: cumple, sin favores · 5–9: hace favores · 10 o más: los sigue a donde sea, su pega ya no cuenta y su
 *   favor mejora. Cada amanecer, lo que vieron de ustedes ese día suma o quita un gesto; tres gestos mueven 1 de lealtad.
 */
import { GUIDES, GUIDE_KEYS } from "./data/guides.mjs";
import { getJourney, updateJourney } from "./journey.mjs";
import { dayReasons } from "./morale.mjs";
import { getRules } from "./settings.mjs";
import { members } from "./toa.mjs";

export const FAVOR_AT = 5, LOYAL_AT = 10, GESTURES = 3, GOAL_STEPS = 3;
/** Lo que mueve la lealtad de golpe, con su dado (Guía del DM). */
export const LOYALTY_MOVES = Object.freeze({ help: "1d4", against: "-1d4", harm: "-2d4" });

export const bondsOn = () => { try { return getRules().extras?.guideBond !== false; } catch { return false; } };

/** Tope: el Carisma más alto del grupo, entre 10 y 20. */
export function loyaltyMax() {
  const cha = members().filter(a => a.type === "character").map(a => Number(a.system?.abilities?.cha?.value) || 10);
  return Math.min(20, Math.max(10, ...cha));
}
export const loyaltyStart = () => Math.round(loyaltyMax() / 2);

/** Vínculo con un guía: `{ loyalty, trust, goal, favorDay, opened, last, known }`. */
export function bondOf(key, journey = getJourney()) {
  const b = journey.bonds?.[key] ?? null, old = journey.guide?.id === key ? journey.guide.loyalty : null;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));
  return { loyalty: clamp(b?.loyalty ?? old ?? loyaltyStart(), 0, loyaltyMax()), trust: clamp(b?.trust, -GESTURES, GESTURES), goal: clamp(b?.goal, 0, GOAL_STEPS),
    favorDay: b?.favorDay ?? null, opened: !!b?.opened, last: b?.last ?? null, known: !!b };
}
export const patchBond = (key, patch) => updateJourney({ bonds: { [key]: patch } });

export const isFriend = (b) => b.goal >= GOAL_STEPS;
export const isLoyal = (b) => bondsOn() && b.loyalty >= LOYAL_AT;
/** «gone», «cold», «wary», «firm» o «friend». */
export const loyaltyState = (b) => (b.loyalty <= 0 ? "gone" : b.loyalty < FAVOR_AT ? "cold" : b.loyalty < LOYAL_AT ? "wary" : isFriend(b) ? "friend" : "firm");

/** Guías cuyo legado ya es del grupo, sigan o no con él. */
export const legacyKeys = (journey = getJourney()) => (bondsOn() ? GUIDE_KEYS.filter(k => (journey.bonds?.[k]?.goal ?? 0) >= GOAL_STEPS) : []);

/* -------------------------------------------- */
/*  Lo que un guía ve en el día                 */
/* -------------------------------------------- */

/** Señales del día que termina (`s`, antes de reiniciarlo). Las del ánimo y las que solo miran los guías. */
export function daySigns(s, { rested = true, home = null, reasons = [], debt = 0 } = {}) {
  const out = new Set([...dayReasons(s, { rested, home }), ...reasons]);
  const done = [...Object.values(s.camp?.results ?? {}), ...Object.values(s.camp?.march ?? {})].filter(r => r?.success);
  const did = (...keys) => done.some(r => keys.includes(r.key));
  if (did("hunt", "fish")) out.add("hunted");
  if (did("forage", "herbs")) out.add("foraged");
  if (did("nurse", "tend")) out.add("cared");
  if (Object.values(s.camp?.results ?? {}).some(r => r?.key === "build" && r.work > 0)) out.add("built");
  const met = (s.encounters ?? []).filter(e => e.hit && e.countsAsEncounter !== false);
  if (met.some(e => !e.avoided)) out.add("fought");
  if (met.some(e => e.avoided)) out.add("dodged");
  if (s.inPlace) out.add("idle");
  else if (s.plan?.pace === "fast") out.add("rushed");
  else if (s.plan?.pace === "slow") out.add("steady");
  if (debt >= 5) out.add("owed");
  return out;
}

/** Gesto del día para ese guía: `{ delta: −1, 0 o 1, why: [señales] }`. Que se le deba dinero le molesta a cualquiera. */
export function gestureOf(key, signs) {
  const def = GUIDES[key], up = def.likes.filter(k => signs.has(k)), down = [...def.dislikes, "owed"].filter(k => signs.has(k));
  const delta = Math.sign(up.length - down.length);
  return { delta, why: delta > 0 ? up : delta < 0 ? down : [] };
}
