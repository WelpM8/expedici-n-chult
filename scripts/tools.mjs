/**
 * Herramientas del DJ: borrar el historial (por partes), cancelar el día en curso, copia de seguridad para
 * deshacerlo y limpiar del grupo a los miembros que ya no existen.
 *
 * Antes de borrar se guarda una copia del estado del día, la reserva, las marcas de cada personaje, sus
 * enfermedades, el día y la posición del grupo. El diario y las tarjetas del chat no se pueden recuperar.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { getSetting, setSetting } from "./settings.mjs";
import { defaultState, getState, log, replaceState, updateState } from "./state.mjs";
import { foodLb, getReserve, setReserve } from "./supplies.mjs";
import { DISEASES, applyDisease, cureDisease, diseaseStage, diseasesOf, incubatingOf, isTreated, setDiseaseStage } from "./diseases.mjs";
import { isAuthority } from "./socket.mjs";
import { getDay, hexKey, members, moveTokenTo, party, partyOffset, setDay, setTravelFlags, travelFlags } from "./toa.mjs";
import { syncDeathCurse } from "./days.mjs";
import { clearTrails, drawTrail } from "./route.mjs";
import { clearStats } from "./summary.mjs";
import { getJourney, replaceJourney, updateJourney } from "./journey.mjs";
import { tidyFlawEffects } from "./temper.mjs";
import { clearGrog, clearHoned } from "./guide-favors.mjs";

/** Partes del historial que se pueden borrar. */
export const CLEAR_PARTS = Object.freeze(["log", "diary", "cards", "trail", "day", "reserve", "marks", "diseases", "journey"]);
const MARK_FLAGS = ["daysUnfed", "malnourished"];

const requireGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };
const keyToOffset = (key) => { const [i, j] = String(key ?? "").split("-").map(Number); return Number.isFinite(i) && Number.isFinite(j) ? { i, j } : null; };

/* -------------------------------------------- */
/*  Copia de seguridad                          */
/* -------------------------------------------- */

export const getSnapshot = () => getSetting("snapshot") ?? null;

/** Guarda una copia de lo que se puede deshacer. */
export async function snapshot(reason = "") {
  const off = partyOffset();
  const snap = {
    at: Date.now(), reason, day: getDay(), journey: getJourney(), state: getState(), reserve: getReserve(), foodLb: foodLb(), lost: travelFlags().lost,
    hex: off ? hexKey(off) : null,
    marks: Object.fromEntries(members().map(a => [a.id, Object.fromEntries(MARK_FLAGS.map(k => [k, a.getFlag(MODULE_ID, k) ?? null]))])),
    diseases: members().flatMap(a => diseasesOf(a).map(key => ({ actorId: a.id, key, stage: diseaseStage(a, key), flags: a.effects.find(e => e.flags?.[MODULE_ID]?.disease === key)?.flags?.[MODULE_ID] ?? null }))),
    incubating: members().flatMap(a => incubatingOf(a).map(({ key, day }) => ({ actorId: a.id, key, day })))
  };
  await setSetting("snapshot", snap);
  return snap;
}

/** Vuelve a la copia de seguridad. */
export async function restoreSnapshot() {
  requireGM();
  const snap = getSnapshot();
  if (!snap) throw new Error(loc("Tools.NoSnapshot"));
  await replaceState(snap.state);
  if (snap.journey) { await replaceJourney(snap.journey); await tidyFlawEffects(); }
  await setReserve(snap.reserve ?? {}, { exactLb: snap.foodLb ?? null });
  for (const [id, marks] of Object.entries(snap.marks ?? {})) {
    const a = game.actors.get(id);
    if (a) await a.update(Object.fromEntries(Object.entries(marks).map(([k, v]) => [`flags.${MODULE_ID}.${k}`, v])));
  }
  for (const { actorId, key, stage, flags } of snap.diseases ?? []) {
    const a = game.actors.get(actorId);
    // Sin volver a dar el cansancio (ya está en la hoja) ni a incubar: tal como estaba, en su fase.
    if (a && !diseasesOf(a).includes(key)) await applyDisease(a, key, { exhaustion: false, quiet: true, stage: stage || 1, incubate: false, flags });
  }
  for (const { actorId, key, day } of snap.incubating ?? []) {
    const a = game.actors.get(actorId);
    if (a && !diseasesOf(a).includes(key) && Number(day) > 0) await a.setFlag(MODULE_ID, `incubating.${key}`, Number(day));
  }
  await setTravelFlags({ lost: !!snap.lost });
  if (snap.hex) await moveTokenTo(keyToOffset(snap.hex));
  if (Number.isFinite(snap.day) && snap.day !== getDay()) { await setDay(snap.day); await syncDeathCurse(snap.day); }
  if (snap.state?.phase === PHASE.CAMP && !snap.state.inPlace) await drawTrail(snap.state.hexes?.path ?? [], snap.day);
  await log("tools", loc("Tools.Restored"));
  return snap;
}

/* -------------------------------------------- */
/*  Borrar el historial                         */
/* -------------------------------------------- */

/**
 * Borra las partes marcadas del historial (guarda antes una copia).
 * @param {{log?: boolean, diary?: boolean, cards?: boolean, day?: boolean, reserve?: boolean, marks?: boolean, diseases?: boolean}} parts
 */
export async function clearHistory(parts = {}) {
  requireGM();
  const want = Object.fromEntries(CLEAR_PARTS.map(k => [k, !!parts[k]]));
  if (!Object.values(want).some(Boolean)) return want;
  await snapshot("clear");
  // Primero lo que deja rastro en el registro; el registro y el día, al final.
  if (want.diseases) {
    for (const a of members()) {
      for (const key of diseasesOf(a)) await cureDisease(a, key);
      await forgetDiseases(a);
    }
  }
  if (want.marks) for (const a of members()) await a.update(Object.fromEntries(MARK_FLAGS.map(k => [`flags.${MODULE_ID}.${k}`, k === "daysUnfed" ? 0 : false])));
  if (want.reserve) await setReserve({});
  if (want.trail) await clearTrails();
  if (want.journey) { await replaceJourney({}); await tidyFlawEffects(); }
  if (want.diary) {
    await clearStats();
    for (const j of [...(game.journal ?? [])].filter(j => j.getFlag?.(MODULE_ID, "diary"))) await j.delete();
  }
  if (want.cards) {
    const ids = [...(game.messages ?? [])].filter(m => m.flags?.[MODULE_ID]).map(m => m.id);
    const Cls = ChatMessage.implementation ?? ChatMessage;
    if (typeof Cls.deleteDocuments === "function") await Cls.deleteDocuments(ids);
    else for (const id of ids) await game.messages.get(id)?.delete();
  }
  const s = getState();
  if (want.day) {
    const fresh = defaultState();
    fresh.plan = s.plan; fresh.omu = s.omu;
    if (!want.log) fresh.log = s.log;
    await replaceState(fresh);
  } else if (want.log) await updateState({ log: [] });
  if (!want.log) await log("tools", loc("Tools.Cleared", { parts: CLEAR_PARTS.filter(k => want[k]).map(k => loc(`Tools.Part.${k}`)).join(", ") }));
  return want;
}

/* -------------------------------------------- */
/*  Cancelar el día                             */
/* -------------------------------------------- */

/** Deshace el día en curso: el grupo vuelve a su hexágono de salida y se empieza de nuevo el amanecer. */
export async function cancelDay() {
  requireGM();
  const s = getState();
  if (s.phase === PHASE.IDLE && !s.dawnStep) throw new Error(loc("Tools.NothingToCancel"));
  await snapshot("cancel");
  const start = keyToOffset(s.startKey ?? s.hexes?.path?.[0]);
  if (start) await moveTokenTo(start);
  if (s.nav) await setTravelFlags({ lost: !!s.nav.wasLost });
  const fresh = defaultState();
  // Lo que no es de hoy se conserva: los hexágonos conocidos y el historial del clima.
  fresh.plan = s.plan; fresh.omu = s.omu; fresh.log = s.log; fresh.visitedHexes = s.visitedHexes ?? []; fresh.ground = s.startGround ?? null; fresh.weatherHistory = s.weatherHistory ?? [];
  await replaceState(fresh);
  // Si ya habían acampado, la línea de hoy estaba en el mapa.
  await clearTrails({ day: getDay() });
  // El favor que el guía hizo hoy tampoco ha pasado, ni lo que dejó puesto.
  await clearGrog(); await clearHoned();
  const g = getJourney().guide?.id;
  if (g && getJourney().bonds?.[g]?.favorDay === getDay()) await updateJourney({ bonds: { [g]: { favorDay: null, lull: null } } });
  await log("tools", loc("Tools.Cancelled"));
  return true;
}

/* -------------------------------------------- */
/*  Miembros que ya no existen                  */
/* -------------------------------------------- */

const sourceMembers = () => {
  const p = party();
  return p?._source?.system?.members ?? p?.toObject?.()?.system?.members ?? [];
};
const memberId = (m) => (typeof m?.actor === "string" ? m.actor : m?.actor?.id ?? m?.actor?._id ?? null);

/** Cuántos miembros del grupo apuntan a actores que ya no existen (dnd5e avisa en la consola con cada cambio). */
export const missingMembers = () => sourceMembers().filter(m => !game.actors.get(memberId(m))).length;

/** Quita del grupo a los miembros que ya no existen. */
export async function cleanParty() {
  requireGM();
  const list = sourceMembers();
  const keep = list.filter(m => game.actors.get(memberId(m)));
  const removed = list.length - keep.length;
  if (!removed) return 0;
  await party().update({ "system.members": keep });
  await log("tools", loc("Tools.Cleaned", { n: removed }));
  return removed;
}

/* -------------------------------------------- */
/*  Cuidados de los enfermos (corregir a mano)  */
/* -------------------------------------------- */

/** Una fila por enfermedad de cada miembro del grupo: fase, si está tratada y si lleva remedio. */
export function careRows(list = members()) {
  return list.flatMap(actor => diseasesOf(actor).map(key => ({
    actorId: actor.id, name: actor.name, key, label: loc(`Save.${key}`),
    staged: !!DISEASES[key]?.staged, stage: diseaseStage(actor, key),
    treated: isTreated(actor, key), remedy: !!actor.getFlag?.(MODULE_ID, `remedy.${key}`)
  })));
}

/**
 * Aplica lo que el DM marca en la herramienta de cuidados. La fase se corrige sin dar cansancio (fase 0 = curada).
 * @param {{actorId: string, key: string, treated: boolean, remedy: boolean, stage?: number}[]} changes
 * @returns {Promise<number>} filas que cambiaron
 */
export async function applyCare(changes = []) {
  if (!isAuthority()) throw new Error(loc("Errors.gmOnly"));
  let changed = 0;
  for (const c of changes) {
    const actor = game.actors.get(c.actorId);
    if (!actor || !diseasesOf(actor).includes(c.key)) continue;
    let touched = false;
    if (!!c.treated !== isTreated(actor, c.key)) {
      if (c.treated) await actor.setFlag(MODULE_ID, `treated.${c.key}`, { by: loc("Tools.Care.ByGM"), day: getDay() });
      else await actor.unsetFlag(MODULE_ID, `treated.${c.key}`);
      touched = true;
    }
    if (!!c.remedy !== !!actor.getFlag?.(MODULE_ID, `remedy.${c.key}`)) {
      if (c.remedy) await actor.setFlag(MODULE_ID, `remedy.${c.key}`, true);
      else await actor.unsetFlag(MODULE_ID, `remedy.${c.key}`);
      touched = true;
    }
    const stage = Number(c.stage);
    if (DISEASES[c.key]?.staged && Number.isFinite(stage) && stage !== diseaseStage(actor, c.key)) {
      await setDiseaseStage(actor, c.key, stage, { exhaustion: false });
      touched = true;
    }
    if (touched) changed++;
  }
  if (changed) await log("disease", loc("Log.careEdited", { n: changed }));
  return changed;
}

/** Lo que las enfermedades dejan apuntado: lo que incuba, las recaídas y las que ya no vuelve a coger. */
async function forgetDiseases(a) {
  for (const flag of ["incubating", "relapse", "immuneTo"]) if (a.getFlag?.(MODULE_ID, flag)) await a.unsetFlag?.(MODULE_ID, flag);
}

/** Limpia todas las enfermedades activas y en incubación de todo el grupo (guarda antes una copia). */
export async function clearAllDiseases() {
  requireGM();
  await snapshot("clearDiseases");
  let cured = 0;
  let clearedIncubating = 0;
  for (const a of members()) {
    for (const key of diseasesOf(a)) {
      if (await cureDisease(a, key)) cured += 1;
    }
    const incub = incubatingOf(a);
    if (incub.length || a.getFlag?.(MODULE_ID, "incubating")) {
      clearedIncubating += incub.length || 1;
    }
    await forgetDiseases(a);
  }
  await log("tools", loc("Tools.ClearDiseasesDone", { cured, incubating: clearedIncubating }));
  return { cured, clearedIncubating };
}
