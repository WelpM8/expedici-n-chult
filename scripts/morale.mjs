/**
 * El ánimo del grupo, de −3 a 3. Cambia al amanecer, un paso o dos, hacia lo que sumó el día anterior, y sin nada
 * que contar vuelve a la calma. Con ánimo alto se suma un dado a la orientación y a las actividades; bajo,
 * se resta.
 *
 * Con la moral individual (temper.mjs, puesta por defecto) cada personaje lleva la suya: este ánimo pasa a ser la media de
 * todos, cuenta para la orientación y los vigías, y lo guardado aquí se queda tal cual por si se apaga.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { EVENT_TONE } from "./data/weather-events.mjs";
import { readRules } from "./settings.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { isAuthority } from "./socket.mjs";
import { mealsCheer } from "./meals.mjs";
import { participates } from "./needs.mjs";
import { log } from "./state.mjs";
import { members } from "./toa.mjs";

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const moraleOn = () => { try { return readRules().extras?.morale !== false; } catch { return false; } };
/** ¿Lleva cada uno su moral? */
export const temperOn = () => { try { const x = readRules().extras; return x?.morale !== false && x?.temper !== false; } catch { return false; } };
/** Los personajes que viajan y hacen algo (ni animales, ni PNJ, ni ausentes, ni muertos): los únicos con moral propia. */
export const travellers = () => members().filter(a => a?.type === "character" && !a.statuses?.has?.("dead") && participates(a));
/** La media del grupo, en la escala del ánimo (−3 a 3). */
function averageTemper(journey) {
  const all = travellers().map(a => Number(journey.temper?.chars?.[a.id]?.value) || 0);
  return all.length ? clamp(Math.round((all.reduce((n, v) => n + v, 0) / all.length) * 3 / 5), -3, 3) : 0;
}

/** Puntos de cada motivo. Los que no salen del estado del día se apuntan con `noteMorale`. */
export const MORALE_REASONS = Object.freeze({
  cook: 1, meals: 1, fresh: 1, tales: 1, story: 1, omen: 1, cache: 1, arrived: 1, home: 1, comfort: 1, guide: 1,
  thirst: -1, hunger: -1, lost: -1, hardship: -1, soaked: -1, spent: -1, noRest: -1, death: -3
});

export const moraleValue = (journey = readJourney()) => (temperOn() ? averageTemper(journey) : moraleOn() ? clamp(Math.round(Number(journey.morale?.value) || 0), -3, 3) : 0);
export const moraleLabel = (v = moraleValue()) => loc(`Morale.Level.${v < 0 ? `m${-v}` : v}`);
export const moraleLook = (v = moraleValue()) => ({
  icon: `fa-solid ${v >= 3 ? "fa-face-grin-stars" : v === 2 ? "fa-face-laugh-beam" : v === 1 ? "fa-face-smile" : v === 0 ? "fa-face-meh" : v === -1 ? "fa-face-frown-open" : v === -2 ? "fa-face-sad-tear" : "fa-face-dizzy"}`,
  tone: v >= 1 ? "jade" : v <= -2 ? "coral" : v < 0 ? "amber" : "", label: moraleLabel(v)
});

/** Dado que se suma (o se resta) a la orientación y a las actividades, o null. */
export const moraleDie = (v = moraleValue()) => ({ 3: "1d6", 2: "1d4", "-2": "-1d4", "-3": "-1d6" })[v] ?? null;

/** Apunta algo que contará al amanecer (un muerto, llegar a un sitio…). Cada motivo, una vez al día. */
export async function noteMorale(reason) {
  if (!isAuthority() || !moraleOn() || !(reason in MORALE_REASONS)) return false;
  const pending = readJourney().morale?.pending ?? [];
  if (pending.includes(reason)) return false;
  await updateJourney({ morale: { pending: [...pending, reason] } });
  return true;
}

/** Motivos del día que termina: `[clave]`. `s` es el estado antes de reiniciarlo. */
export function dayReasons(s, { rested = true, home = null, pending = [], cheer = false } = {}) {
  const out = new Set(pending);
  const results = Object.values(s.camp?.results ?? {}), march = Object.values(s.camp?.march ?? {}), c = s.camp?.consumption ?? {};
  if (results.some(r => r.key === "cook")) out.add("cook");
  if (mealsCheer(s)) out.add("meals");
  if ([...results, ...march].some(r => r.food > 0)) out.add("fresh");
  if (results.some(r => r.key === "tales" && r.success)) out.add("tales");
  if ([...results, ...march].some(r => r.cache) || (s.log ?? []).some(l => l.kind === "cache")) out.add("cache");
  const tone = EVENT_TONE[s.weather?.event];
  if (tone === "jade") out.add("omen");
  if (tone === "coral") out.add("hardship");
  if (c.shortWater?.length) out.add("thirst");
  if (c.shortFood?.length) out.add("hunger");
  if (s.nav && s.nav.success === false && !s.inPlace) out.add("lost");
  if (s.camp?.shelter && s.camp.shelter.success === false) out.add("soaked");
  if (members().some(a => (Number(a.system?.attributes?.exhaustion) || 0) >= 3)) out.add("spent");
  if (!rested) out.add("noRest");
  if (home) out.add("home");
  if (home?.comfort) out.add("comfort");
  if (cheer) out.add("guide");
  return [...out].filter(k => k in MORALE_REASONS);
}

/**
 * Cuánto cambia con esos motivos: el ánimo va, paso a paso, hacia lo que suma el día. Para seguir arriba hacen falta
 * días buenos; un día sin nada que contar devuelve la calma. Dos pasos si el día suma 3 o más (o −3 o menos).
 */
export function moraleShift(value, reasons) {
  const sum = clamp(reasons.reduce((n, k) => n + MORALE_REASONS[k], 0), -6, 6), gap = sum - value;
  if (!gap || (value === 3 && gap > 0) || (value === -3 && gap < 0)) return 0;
  const dir = Math.sign(gap);
  return dir * (Math.abs(sum) >= 3 && Math.sign(sum) === dir && Math.abs(gap) >= 2 ? 2 : 1);
}

/** Al amanecer: aplica el día y devuelve `{ before, value, reasons }` (null si está apagado). */
export async function settleMorale(s, ctx = {}) {
  if (!moraleOn()) return null;
  const j = readJourney(), before = moraleValue(j);
  const reasons = dayReasons(s, { ...ctx, pending: j.morale?.pending ?? [] });
  if (temperOn()) {
    const { settleTemper } = await import("./temper.mjs");
    const temper = await settleTemper(s, { reasons, rested: ctx.rested });
    await updateJourney({ morale: { last: { before, reasons }, pending: [] } });
    return { before, value: moraleValue(), reasons, temper };
  }
  const value = clamp(before + moraleShift(before, reasons), -3, 3);
  await updateJourney({ morale: { value, last: { before, reasons }, pending: [] } });
  if (value !== before) await log("morale", loc(value > before ? "Morale.LogUp" : "Morale.LogDown", { level: moraleLabel(value) }));
  return { before, value, reasons };
}

/** El DJ lo corrige a mano. */
export async function setMorale(value) {
  return updateJourney({ morale: { value: clamp(Math.round(Number(value) || 0), -3, 3), last: null } });
}

export const reasonsText = (reasons = []) => reasons.map(k => loc(`Morale.Reason.${k}`)).join(", ");

export function initMorale() {
  // Un miembro del grupo que muere: lo pagan todos.
  Hooks.on("createActiveEffect", (effect) => {
    if (!effect?.statuses?.has?.("dead")) return;
    const actor = effect.parent;
    if (actor?.type === "character" && members().some(m => m.id === actor.id)) noteMorale("death").catch(err => console.warn(`${MODULE_ID} | ánimo`, err));
  });
  Hooks.on(`${MODULE_ID}.arrived`, () => { noteMorale("arrived"); });
}
