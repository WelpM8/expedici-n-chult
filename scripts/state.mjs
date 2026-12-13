/**
 * Estado del día de expedición, guardado en un ajuste del mundo para que sobreviva a recargas.
 * Solo el DM lo escribe; los jugadores usan acciones concretas por socket (campamento).
 */
import { PHASE, loc } from "./constants.mjs";
import { getSetting, setSetting } from "./settings.mjs";
import { isAuthority } from "./socket.mjs";

const { mergeObject, deepClone } = foundry.utils;

let busy = false, since = 0, token = 0;
/** Una sola acción del día a la vez: un doble clic no la repite. */
export async function exclusive(fn) {
  if (busy) { const err = new Error(loc("Errors.busy")); err.code = "busy"; throw err; }
  busy = true; since = Date.now();
  const mine = ++token;
  try { return await fn(); } finally { if (token === mine) busy = false; }
}

/** ¿Hay una acción en curso? */
export const isBusy = () => busy;

/** Milisegundos que lleva la acción en curso (0 si no hay ninguna). */
export const lockAge = () => (busy ? Date.now() - since : 0);

/** Suelta el bloqueo de una acción que no terminó (un dado 3D que no acabó, una tirada que no volvió). */
export function forceUnlock() { busy = false; token++; }

/** Tiempo tras el que una acción en curso se considera atascada. */
export const STALE_MS = 30000;

/**
 * Hace `call()`; si hay otra acción atascada desde hace más de `staleMs`, pregunta (`confirm(edad)`) si soltarla
 * y, si se dice que sí, la suelta y lo intenta otra vez.
 */
export async function withStaleRecovery(call, confirm, { staleMs = STALE_MS } = {}) {
  try { return await call(); } catch (err) {
    if (err?.code !== "busy" || lockAge() < staleMs) throw err;
    if (!await confirm(lockAge())) throw err;
    forceUnlock();
    return call();
  }
}

export const emptyCamp = () => ({ choices: {}, brewTarget: {}, results: {}, march: {}, enhance: {}, potions: {}, marchStealth: null, campWard: {}, maint: {}, watches: [[], [], []], gains: { food: 0, water: 0, raw: 0 }, magic: [], resolved: false });

export function defaultState() {
  return {
    phase: PHASE.IDLE,
    plan: { pace: "normal", means: "foot", navigatorId: null, roles: {}, destination: null },
    dawnStep: 0,
    weather: null,
    nav: null,
    hexes: { allowed: 0, moved: 0, path: [] },
    encounters: [],
    camp: emptyCamp(),
    log: [],
    stopped: null,
    inPlace: false,
    stormGo: false,
    omu: false,
    startZone: null,
    dayStartedAt: null,
    placesSeen: [],
    visitedHexes: [],
    repel: null,
    incense: null
  };
}

/** Estado actual completo. */
export function getState() {
  return mergeObject(defaultState(), deepClone(getSetting("state") ?? {}));
}

/** Cambia el estado (solo el DM). Devuelve el estado nuevo, o null si este cliente no puede. */
export async function updateState(patch) {
  if (!isAuthority()) {
    console.warn("expedicion-chult | solo el DM cambia el estado del día");
    return null;
  }
  const next = mergeObject(getState(), deepClone(patch));
  await setSetting("state", next);
  return next;
}

/** Sustituye el estado entero (solo el DM). */
export async function replaceState(state) {
  if (!isAuthority()) return null;
  await setSetting("state", deepClone(state));
  return state;
}

/** Añade una línea al registro del día. */
export async function log(kind, text, extra = {}) {
  const s = getState();
  const entry = { kind, text, ...extra };
  return updateState({ log: [...s.log, entry] });
}

/** Nuevo día: conserva el plan, Omu y si alguien cartografió ayer. */
export async function resetDay() {
  const s = getState();
  const next = defaultState();
  next.plan = s.plan; next.omu = s.omu; next.visitedHexes = s.visitedHexes ?? [];
  return replaceState(next);
}
