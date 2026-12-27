/**
 * Secar y ahumar la comida fresca para que no se pierda. Hace falta el equipo de secado (alguien del grupo) y con qué: sal
 * de curar (una bolsa por cada 10 lb) o, sin sal, humo de leña verde, que da para poco. La selva es húmeda: con lluvia o
 * niebla cuesta más, y en la temporada seca, menos. Se tira al acampar, pero se seca lo que de verdad sobra de la cena, y
 * solo entonces se gasta la sal (consume.mjs).
 */
import { loc } from "./constants.mjs";
import { consumeGearUse, findGearByFlag, hasGearFlag } from "./data/shelter-gear.mjs";
import { campHas } from "./named-camps.mjs";
import { getRules } from "./settings.mjs";
import { getState } from "./state.mjs";
import { carriers } from "./toa.mjs";

/** Lo que cura una bolsa de sal, lo que conserva el humo solo y el tope de una persona en una noche (libras). */
export const SALT_LB = 10, SMOKE_LB = 5, DRY_LB = 10, DRY_BIG_LB = 20;
const SKY = { clear: -2, light: 1, heavy: 3, storm: 5 };

export const hasDryingKit = (actor) => hasGearFlag(actor, "dryingKit", /equipo de secado|drying (?:kit|rack)/i);
const saltBags = (actor) => { const it = findGearByFlag(actor, "curingSalt"); return it ? Math.max(0, Number(it.system?.quantity) || 0) : 0; };
export const partySalt = (list = carriers()) => list.reduce((n, a) => n + saltBags(a), 0);
/** Se puede hoy: la comida fresca se estropea en esta mesa y alguien lleva el equipo. */
export const canPreserve = (rules = getRules(), list = carriers()) => rules.extras?.preserveFood !== false && rules.extras?.freshFood !== false && list.some(hasDryingKit);

/** CD de secar hoy, con sus partes. */
export function preserveDC({ weather = {}, rules = getRules(), meatgrinder = false } = {}) {
  const part = (key, value, label = loc(`Preserve.${key}`)) => ({ label, value });
  const parts = [part("Base", Number(rules.saves?.preserve) || 12)];
  const sky = SKY[weather.sky] ?? 0;
  if (sky) parts.push(part("Sky", sky, loc(`Weather.Sky.${weather.sky}`)));
  if (weather.fog) parts.push(part("Fog", 2));
  if (weather.season === "dry") parts.push(part("Dry", -2));
  if (weather.season === "rains") parts.push(part("Rains", 2));
  if (campHas("keepFood")) parts.push(part("Smokehouse", -4, loc("Upgrade.smokehouse.Name")));
  if (meatgrinder) parts.push(part("Meatgrinder", 2, loc("Rules.Meatgrinder")));
  return { dc: Math.max(5, parts.reduce((n, p) => n + p.value, 0)), advantage: false, disadvantage: false, parts };
}

/** Libras que deja listas una tirada: 10, o 20 si la supera por 5 o más. */
export const dryCapacity = (total, dc) => (total < dc ? 0 : total >= dc + 5 ? DRY_BIG_LB : DRY_LB);

/** Quienes secan esta noche, hayan tirado ya o no: el olor se huele de lejos. */
export const driers = (state = getState()) => Object.values(state.camp?.choices ?? {}).filter(k => k === "preserve").length;

/**
 * Cuánto se seca de lo que sobra y con cuánta sal. `room`: lo que permiten las tiradas; `fire`: hay fuego.
 * Primero lo que da la sal; sin sal, lo que pueda el humo.
 */
export function dryPlan(surplus, { room = 0, salt = 0, fire = true } = {}) {
  const want = Math.max(0, Math.min(surplus, room));
  const smoke = fire ? SMOKE_LB : 0;
  // Lo que cabe en el humo no gasta sal.
  if (want <= smoke) return { dried: want, salt: 0 };
  const bags = Math.min(salt, Math.ceil((want - smoke) / SALT_LB));
  return { dried: Math.min(want, bags * SALT_LB + smoke), salt: bags };
}

/** Al resolver el campamento: seca lo que sobra, gasta la sal y un uso del equipo. `{ dried, salt }`. */
export async function drySurplus(surplus, state = getState(), list = carriers()) {
  const room = Object.values(state.camp?.results ?? {}).reduce((n, r) => n + (Number(r?.dry) || 0), 0);
  const plan = dryPlan(surplus, { room, salt: partySalt(list), fire: state.camp?.shelter?.fireLit !== false });
  if (!plan.dried) return { dried: 0, salt: 0, room };
  let left = plan.salt;
  for (const a of list) { if (left <= 0) break; left -= (await consumeGearUse(a, "curingSalt", Math.min(left, saltBags(a)))).used; }
  const owner = list.find(hasDryingKit);
  if (owner) await consumeGearUse(owner, "dryingKit", 1);
  return { dried: Math.round(plan.dried * 100) / 100, salt: plan.salt, room };
}
