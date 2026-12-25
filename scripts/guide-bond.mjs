/**
 * El vínculo con cada guía: lealtad, gestos, pasos de su meta y legado. Se guarda en `journey.bonds[clave]` y no se pierde
 * al despedirlo: si vuelve, vuelve como se fue.
 *
 * Lealtad (regla opcional de la Guía del DM, cap. 4): de 0 al Carisma más alto del grupo, y empieza en la mitad.
 *   0: se marcha · 1–4: cumple, sin favores · 5–9: hace favores · 10 o más: los sigue a donde sea, su pega ya no cuenta y su
 *   favor mejora. Cada amanecer, lo que vieron de ustedes ese día suma o quita un gesto; tres gestos mueven 1 de lealtad.
 *
 * Confianza (`shared`): lo que han vivido juntos. Solo sube (con la Picadora de carne, fallarle también la quita): un día bueno o un favor, 1; ayudar con su meta, 2; un paso de la
 * meta, 3. Con 3 eligen una de sus dos ramas (`path`), para siempre, y con 8 y 15 la rama sube de rango. La rama cuenta
 * mientras la lealtad sea 5 o más.
 */
import { GUIDES, GUIDE_KEYS } from "./data/guides.mjs";
import { readJourney, replaceJourney, updateJourney } from "./journey.mjs";
import { dayReasons } from "./morale.mjs";
import { isMeatgrinder, readRules } from "./settings.mjs";
import { members } from "./toa.mjs";

export const FAVOR_AT = 5, LOYAL_AT = 10, GESTURES = 3, GOAL_STEPS = 3;
/** Confianza que pide cada rango de la rama. Con la primera se elige. */
export const PATH_AT = Object.freeze([3, 8, 15]);
export const TRUST = Object.freeze({ day: 1, favor: 1, help: 2, goal: 3 });
/** Rango (0 a 3) que da esa confianza. */
export const rankOf = (shared) => PATH_AT.filter(n => shared >= n).length;
/** Lo que mueve la lealtad de golpe, con su dado (Guía del DM). */
export const LOYALTY_MOVES = Object.freeze({ help: "1d4", against: "-1d4", harm: "-2d4" });
/** Lo que mueve la confianza. Fallarle solo la quita con la Picadora de carne. */
export const trustMove = (move) => (move === "help" ? TRUST.help : isMeatgrinder() ? ({ against: -2, harm: -4 })[move] ?? 0 : 0);

export const bondsOn = () => { try { return readRules().extras?.guideBond !== false; } catch { return false; } };

/** Tope: el Carisma más alto del grupo, entre 10 y 20. */
export function loyaltyMax() {
  const cha = members().filter(a => a.type === "character").map(a => Number(a.system?.abilities?.cha?.value) || 10);
  return Math.min(20, Math.max(10, ...cha));
}
export const loyaltyStart = () => Math.round(loyaltyMax() / 2);

/** Vínculo con un guía: `{ loyalty, trust, goal, favorDay, opened, last, known, shared, path, rank }`. */
export function bondOf(key, journey = readJourney()) {
  const b = journey.bonds?.[key] ?? null, old = journey.guide?.id === key ? journey.guide.loyalty : null;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));
  const loyalty = clamp(b?.loyalty ?? old ?? loyaltyStart(), 0, loyaltyMax()), goal = clamp(b?.goal, 0, GOAL_STEPS);
  // Quien ya viajaba con ustedes antes de la 1.54.0 conserva lo vivido: su meta y lo que creció su lealtad.
  const shared = clamp(b?.shared ?? (b ? goal * TRUST.goal + Math.max(0, loyalty - loyaltyStart()) : 0), 0, 99);
  return { loyalty, trust: clamp(b?.trust, -GESTURES, GESTURES), goal, shared, rank: rankOf(shared), path: GUIDES[key]?.paths?.[b?.path] ? b.path : null,
    favorDay: b?.favorDay ?? null, opened: !!b?.opened, last: b?.last ?? null, known: !!b };
}
/** Olvida lo vivido con esos guías (todos, sin decir cuáles): lealtad, confianza, rama, meta, legado y descanso del favor. */
export async function resetBonds(keys = GUIDE_KEYS) {
  const journey = readJourney(), bonds = Object.fromEntries(Object.entries(journey.bonds ?? {}).filter(([k]) => !keys.includes(k)));
  const hired = journey.guide?.id;
  if (keys.includes(hired)) bonds[hired] = { loyalty: loyaltyStart(), trust: 0, goal: 0, shared: 0 };
  return replaceJourney({ ...journey, bonds, ...(journey.guide ? { guide: { ...journey.guide, loyalty: null } } : {}) });
}
export const patchBond = (key, patch) => updateJourney({ bonds: { [key]: patch } });

export const isFriend = (b) => b.goal >= GOAL_STEPS;
export const isLoyal = (b) => bondsOn() && b.loyalty >= LOYAL_AT;
/** Los rangos de su rama que cuentan hoy: `[{ def, n }]`. Hace falta que confíe en el grupo. */
export const activeRanks = (key, b) => (bondsOn() && b.path && b.loyalty >= FAVOR_AT ? GUIDES[key].paths[b.path].slice(0, b.rank).map((def, i) => ({ def, n: i + 1 })) : []);
/** ¿Puede el grupo elegir ya su rama? */
export const canChoosePath = (b) => bondsOn() && !b.path && b.rank > 0;
/** «gone», «cold», «wary», «firm» o «friend». */
export const loyaltyState = (b) => (b.loyalty <= 0 ? "gone" : b.loyalty < FAVOR_AT ? "cold" : b.loyalty < LOYAL_AT ? "wary" : isFriend(b) ? "friend" : "firm");

/** Guías cuyo legado ya es del grupo, sigan o no con él. */
export const legacyKeys = (journey = readJourney()) => (bondsOn() ? GUIDE_KEYS.filter(k => (journey.bonds?.[k]?.goal ?? 0) >= GOAL_STEPS) : []);

/* -------------------------------------------- */
/*  Lo que un guía ve en el día                 */
/* -------------------------------------------- */

/** Señales del día que termina (`s`, antes de reiniciarlo). Las del ánimo y las que solo miran los guías. */
export function daySigns(s, { rested = true, home = null, reasons = [], debt = 0 } = {}) {
  const out = new Set([...dayReasons(s, { rested, home }), ...reasons]);
  const done = [...Object.values(s.camp?.results ?? {}), ...Object.values(s.camp?.march ?? {})].filter(r => r?.success);
  const did = (...keys) => done.some(r => keys.includes(r.key));
  if (out.has("story")) out.add("tales");
  if (did("hunt", "fish")) out.add("hunted");
  if (did("forage", "herbs")) out.add("foraged");
  if (did("nurse", "tend")) out.add("cared");
  if (Object.values(s.camp?.results ?? {}).some(r => r?.key === "build" && r.work > 0)) out.add("built");
  // Alguien le ha hecho el mantenimiento a otro.
  if (Object.entries(s.camp?.maint ?? {}).some(([construct, by]) => by && by !== construct)) out.add("mended");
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
