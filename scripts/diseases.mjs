/**
 * Enfermedades de Chult (mal de los temblores, sanguijuelas de la garganta, fiebre de la bruma azul),
 * repelente al amanecer y el cansancio que el descanso largo no quita.
 */
import { canLongRest, hasRepel } from "./repellent.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { DAWN_STEPS_EXTRA } from "./day.mjs";
import { addExhaustion, requestSaves, saveSpec } from "./saves.mjs";
import { isAuthority } from "./socket.mjs";
import { getState, log } from "./state.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { needsProfile } from "./needs.mjs";
import { getDay, members } from "./toa.mjs";

export const DISEASES = Object.freeze({
  shivering: { cure: "shiveringCure", img: "icons/magic/water/snowflake-ice-blue.webp" },
  leeches: { cure: "leechesCure", img: "icons/creatures/invertebrates/worm-red.webp" },
  mist: { cure: "mistCure", img: "icons/magic/air/fog-gas-smoke-blue.webp" }
});

const effectOf = (actor, key) => actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === key) ?? null;

/** Enfermedades que tiene un actor. */
export const diseasesOf = (actor) => Object.keys(DISEASES).filter(k => effectOf(actor, k));

/** Contagia una enfermedad (una sola vez). Las sanguijuelas dan 1 nivel de cansancio. */
export async function applyDisease(actor, key, { exhaustion = true, quiet = false } = {}) {
  if (!actor || !DISEASES[key] || !isAuthority() || effectOf(actor, key)) return null;
  const changes = [];
  // Las flags de Midi-QOL van siempre (sin Midi no hacen nada); sin Midi, la desventaja la pone compat.mjs.
  if (key === "shivering") {
    const O = CONST.ACTIVE_EFFECT_MODES.OVERRIDE;
    changes.push({ key: "flags.midi-qol.disadvantage.ability.check.all", mode: O, value: "1" },
      { key: "flags.midi-qol.disadvantage.attack.all", mode: O, value: "1" });
  }
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc(`Save.${key}`), img: DISEASES[key].img, changes,
    description: `<p>${loc(`Disease.${key}`)}</p>`,
    flags: { [MODULE_ID]: { disease: key, since: getDay() } }
  }]);
  if (!quiet) await log("disease", loc("Log.disease", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true });
  if (key === "leeches" && exhaustion) await addExhaustion(actor, 1, "leeches");
  return ef;
}

/** Cura una enfermedad. */
export async function cureDisease(actor, key) {
  const ef = effectOf(actor, key);
  if (!ef || !isAuthority()) return false;
  await actor.deleteEmbeddedDocuments("ActiveEffect", [ef.id]);
  await log("disease", loc("Log.cured", { name: actor.name, disease: loc(`Save.${key}`) }));
  return true;
}

/** Resultado de una salvación de enfermedad (lo llama el DM). */
async function onSaveResolved(actor, kind, success) {
  if (!isAuthority()) return;
  if (kind === "shiveringCure" && success) return cureDisease(actor, "shivering");
  if (kind === "mistCure" && success) return cureDisease(actor, "mist");
  if (kind === "leechesCure") {
    const exh = Number(actor.system?.attributes?.exhaustion) || 0;
    if (!success) return addExhaustion(actor, 1, "leeches");
    if (exh - 1 < 1) { await actor.update({ "system.attributes.exhaustion": Math.max(0, exh - 1) }); return cureDisease(actor, "leeches"); }
    return actor.update({ "system.attributes.exhaustion": exh - 1 });
  }
}

/* -------------------------------------------- */
/*  Alba                                        */
/* -------------------------------------------- */

const blocked = new Map();

/** Repelente, salvaciones de quien ya está enfermo y guardar el cansancio que no se puede quitar. */
async function dawnDiseases(s = getState()) {
  const list = members().filter(a => !needsProfile(a).diseaseImmune);
  const saves = [];
  const expose = (actor) => { if (!diseasesOf(actor).includes("shivering") && saveSpec("shivering", actor)) saves.push({ actorId: actor.id, kind: "shivering" }); };
  if (s.repel?.asked) {
    // El ungüento se puso al empezar el día: tira quien no lleva su efecto (el DM puede ponerlo o quitarlo a mano).
    for (const actor of list) if (!hasRepel(actor, "salve")) expose(actor);
  } else {
    // Día empezado con una versión anterior: 1 aplicación por personaje al amanecer, en orden del grupo.
    let left = getReserve().repellent;
    const used = Math.min(left, list.length);
    for (const actor of list) {
      if (left > 0) { left--; continue; }
      expose(actor);
    }
    if (used) await changeReserve({ repellent: -used });
  }
  // Quien ya está enfermo repite su salvación al final del descanso largo (sin descanso, no hay salvación).
  if (canLongRest(s)) for (const actor of members()) for (const key of diseasesOf(actor)) saves.push({ actorId: actor.id, kind: DISEASES[key].cure });
  if (saves.length) await requestSaves(saves);
  // El descanso no quita el cansancio de las sanguijuelas ni el de quien hoy no comió lo bastante.
  blocked.clear();
  for (const actor of members()) {
    if (diseasesOf(actor).includes("leeches") || actor.getFlag?.(MODULE_ID, "malnourished")) {
      blocked.set(actor.id, Number(actor.system?.attributes?.exhaustion) || 0);
    }
  }
}

async function afterLongRest() {
  for (const [id, before] of blocked) {
    const actor = game.actors.get(id);
    const now = Number(actor?.system?.attributes?.exhaustion) || 0;
    if (actor && now < before) await actor.update({ "system.attributes.exhaustion": before });
  }
  blocked.clear();
}

export function initDiseases() {
  if (!DAWN_STEPS_EXTRA.includes(dawnDiseases)) DAWN_STEPS_EXTRA.push(dawnDiseases);
  Hooks.on(`${MODULE_ID}.disease`, (actor, key) => applyDisease(actor, key));
  Hooks.on(`${MODULE_ID}.saveResolved`, onSaveResolved);
  Hooks.on(`${MODULE_ID}.longRest`, afterLongRest);
}
