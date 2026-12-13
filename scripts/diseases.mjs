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
import { JUNGLE_DISEASES, LOCK_EXHAUSTION_FROM, MAX_STAGE, MOSQUITO_TERRAIN, STAGNANT_TERRAIN, exposuresFor, isFixedStage, stageChanges } from "./data/diseases.mjs";
import { currentZone } from "./zones.mjs";
import { getRules } from "./settings.mjs";

/** Las tres del libro (efecto fijo) y las de la selva (por fases, `staged`). */
export const DISEASES = Object.freeze({
  shivering: { cure: "shiveringCure", img: "icons/magic/water/snowflake-ice-blue.webp" },
  leeches: { cure: "leechesCure", img: "icons/creatures/invertebrates/worm-red.webp" },
  mist: { cure: "mistCure", img: "icons/magic/air/fog-gas-smoke-blue.webp" },
  ...Object.fromEntries(Object.entries(JUNGLE_DISEASES).map(([k, d]) => [k, { cure: `${k}Cure`, img: d.img, staged: true }]))
});

const effectOf = (actor, key) => actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === key) ?? null;

/** Enfermedades que tiene un actor. */
export const diseasesOf = (actor) => Object.keys(DISEASES).filter(k => effectOf(actor, k));

/** Fase de una enfermedad de la selva (0 si no la tiene; las del libro, 1). */
export function diseaseStage(actor, key) {
  const ef = effectOf(actor, key);
  if (!ef) return 0;
  return DISEASES[key]?.staged ? Number(ef.flags?.[MODULE_ID]?.stage) || 1 : 1;
}

/** ¿Alguna enfermedad suya impide que el descanso quite el agotamiento? */
export const locksExhaustion = (actor) => diseasesOf(actor).some(k => k === "leeches" || (DISEASES[k].staged && diseaseStage(actor, k) >= LOCK_EXHAUSTION_FROM));

const stageName = (key, stage) => `${loc(`Save.${key}`)} (${loc("Disease.Stage", { n: stage })})`;

/** Datos del efecto de una enfermedad de la selva en una fase. */
function stagedEffectData(key, stage, flags = {}) {
  const { changes, statuses } = stageChanges(key, stage, CONST.ACTIVE_EFFECT_MODES);
  return {
    name: stageName(key, stage), img: DISEASES[key].img, changes, statuses,
    description: `<p>${loc(`Disease.${key}`)}</p><p><strong>${loc("Disease.Stage", { n: stage })}:</strong> ${loc(`Disease.Stages.${key}.${stage}`)}</p>`,
    flags: { [MODULE_ID]: { disease: key, stage, maxStage: Math.max(stage, Number(flags.maxStage) || 0), since: flags.since ?? getDay() } }
  };
}

/** +1 de agotamiento por cada fase con `exhaustion` en la que se entra al subir. */
async function exhaustionForRise(actor, key, from, to) {
  let n = 0;
  for (let s = from + 1; s <= to; s++) if (JUNGLE_DISEASES[key].stages[s - 1]?.exhaustion) n++;
  if (n) await addExhaustion(actor, n, key);
}

/**
 * Pone una enfermedad de la selva en una fase (0 = curada). Al subir, da el agotamiento de las fases nuevas.
 * @returns {Promise<number>} la fase final
 */
export async function setDiseaseStage(actor, key, stage, { exhaustion = true } = {}) {
  if (!actor || !DISEASES[key]?.staged || !isAuthority()) return 0;
  const target = Math.max(0, Math.min(MAX_STAGE, Math.round(stage)));
  const ef = effectOf(actor, key);
  const from = ef ? diseaseStage(actor, key) : 0;
  if (target === from) return from;
  if (target === 0) { await cureDisease(actor, key); return 0; }
  const flags = ef?.flags?.[MODULE_ID] ?? {};
  const data = stagedEffectData(key, target, flags);
  if (ef) await actor.updateEmbeddedDocuments("ActiveEffect", [{ _id: ef.id, ...data }]);
  else await actor.createEmbeddedDocuments("ActiveEffect", [data]);
  if (target > from && exhaustion) await exhaustionForRise(actor, key, from, target);
  if (ef) await log("disease", loc(target > from ? "Log.diseaseWorse" : "Log.diseaseBetter", { name: actor.name, disease: loc(`Save.${key}`), n: target }));
  return target;
}

/**
 * Resultado de la salvación de una enfermedad de la selva: supera → baja 1 (por 5 o más, 2); falla → sube 1 (por 5 o
 * más, 2). Una fase `fixed` no baja.
 */
export async function advanceDisease(actor, key, { success, total = null, dc = null } = {}) {
  const cur = diseaseStage(actor, key);
  if (!cur) return 0;
  const margin = total != null && dc != null ? Math.abs(Number(total) - Number(dc)) : 0;
  const step = margin >= 5 ? 2 : 1;
  if (success && isFixedStage(key, cur)) return cur;
  return setDiseaseStage(actor, key, success ? cur - step : cur + step);
}

/** Al amanecer: paludismo que termina de incubar y recaídas que tocan. */
export async function diseaseOnsets(list = members(), day = getDay()) {
  if (!isAuthority()) return;
  for (const actor of list) {
    for (const [key, def] of Object.entries(JUNGLE_DISEASES)) {
      const due = Number(actor.getFlag?.(MODULE_ID, `incubating.${key}`));
      if (due && day >= due) {
        await actor.unsetFlag?.(MODULE_ID, `incubating.${key}`);
        if (!effectOf(actor, key)) { await applyDisease(actor, key, { incubate: false }); await log("disease", loc("Log.diseaseOnset", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true }); }
      }
      const back = def.relapse ? Number(actor.getFlag?.(MODULE_ID, `relapse.${key}`)) : 0;
      if (back > 0 && day >= back) {
        await actor.setFlag?.(MODULE_ID, `relapse.${key}`, -1);
        if (!effectOf(actor, key)) { await applyDisease(actor, key, { incubate: false, quiet: true }); await log("disease", loc("Log.diseaseRelapse", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true }); }
      }
    }
  }
}

/**
 * Contagia una enfermedad (una sola vez). Las sanguijuelas dan 1 nivel de cansancio. Las de la selva empiezan en la
 * fase `stage` (1); el paludismo antes incuba unos días sin síntomas (devuelve "incubating").
 */
export async function applyDisease(actor, key, { exhaustion = true, quiet = false, stage = 1, incubate = true } = {}) {
  if (!actor || !DISEASES[key] || !isAuthority() || effectOf(actor, key)) return null;
  if (DISEASES[key].staged) {
    const def = JUNGLE_DISEASES[key];
    if (incubate && def.incubation && stage === 1) {
      if (actor.getFlag?.(MODULE_ID, `incubating.${key}`)) return "incubating";
      const days = (await new Roll(def.incubation).evaluate()).total;
      await actor.setFlag(MODULE_ID, `incubating.${key}`, getDay() + days);
      // Sólo el DM lo sabe: el jugador no ve nada hasta que aparecen los síntomas.
      await ChatMessage.create({ content: `<p><i class="fa-solid fa-mosquito"></i> ${loc("Disease.IncubatingGM", { name: actor.name, disease: loc(`Save.${key}`), days })}</p>`, whisper: game.users?.filter?.(u => u.isGM).map(u => u.id) ?? [] });
      return "incubating";
    }
    await setDiseaseStage(actor, key, stage, { exhaustion });
    if (!quiet) await log("disease", loc("Log.disease", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true });
    return effectOf(actor, key);
  }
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

/** Cura una enfermedad. El paludismo que llegó a la fase 3 deja programada una recaída (una vez). */
export async function cureDisease(actor, key) {
  const ef = effectOf(actor, key);
  if (!ef || !isAuthority()) return false;
  const relapse = JUNGLE_DISEASES[key]?.relapse;
  const reached = Number(ef.flags?.[MODULE_ID]?.maxStage) || 0;
  await actor.deleteEmbeddedDocuments("ActiveEffect", [ef.id]);
  if (relapse && reached >= relapse.fromStage && !actor.getFlag?.(MODULE_ID, `relapse.${key}`)) {
    const days = (await new Roll(relapse.after).evaluate()).total;
    await actor.setFlag?.(MODULE_ID, `relapse.${key}`, getDay() + days);
  }
  await log("disease", loc("Log.cured", { name: actor.name, disease: loc(`Save.${key}`) }));
  return true;
}

/** Resultado de una salvación de enfermedad (lo llama el DM). */
async function onSaveResolved(actor, kind, success, result = {}) {
  if (!isAuthority()) return;
  const staged = kind.endsWith("Cure") ? kind.slice(0, -4) : null;
  if (staged && DISEASES[staged]?.staged) return advanceDisease(actor, staged, { success, total: result.total ?? null, dc: result.dc ?? null });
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
/*  Contagios de la selva                       */
/* -------------------------------------------- */

/** ¿Ya la tiene o la está incubando? */
const hasOrIncubates = (actor, key) => !!effectOf(actor, key) || !!actor?.getFlag?.(MODULE_ID, `incubating.${key}`);

/** Salvaciones de contagio para quien no la tiene ni la incuba y la necesita (interruptor, inmunes…). */
export function exposureSaves(key, actors = members()) {
  return actors.filter(a => !hasOrIncubates(a, key) && saveSpec(key, a)).map(a => ({ actorId: a.id, kind: key }));
}

const terrainNow = () => { try { return currentZone()?.terrain ?? null; } catch { return null; } };

/**
 * Contagios de la cena: disentería (agua sin hervir en pantano o río), pie de pantano (segundo día seguido mojado a
 * pie: pantano, lluvia fuerte o tormenta) y podredumbre fúngica (acampar en ruinas). Lleva la cuenta de días mojados.
 * @returns {Promise<{actorId: string, kind: string}[]>}
 */
export async function supperExposures({ state = getState(), list = members(), rawDrinkers = [], terrain = terrainNow() } = {}) {
  const out = [];
  const drinkers = list.filter(a => rawDrinkers.includes(a.id));
  if (STAGNANT_TERRAIN.includes(terrain)) out.push(...exposureSaves("dysentery", drinkers));
  const onFoot = (state.plan?.means ?? "foot") === "foot" && !state.inPlace;
  const wet = onFoot && (terrain === "swamp" || ["heavy", "storm"].includes(state.weather?.sky));
  const soaked = [];
  for (const a of list) {
    const days = wet ? (Number(a.getFlag?.(MODULE_ID, "wetDays")) || 0) + 1 : 0;
    await a.setFlag?.(MODULE_ID, "wetDays", days);
    if (days >= 2) soaked.push(a);
  }
  out.push(...exposureSaves("bogRot", soaked));
  if (terrain === "ruins") out.push(...exposureSaves("fungal", list));
  return out;
}

/** Al amanecer, sin ungüento y acampados donde hay mosquitos: salvación de paludismo. */
export function dawnMalaria(unprotected, terrain = terrainNow()) {
  return MOSQUITO_TERRAIN.includes(terrain) ? exposureSaves("malaria", unprotected) : [];
}

/** Botones «Exponer: …» de la tarjeta de un encuentro, según su nombre y los interruptores. */
export function exposureButtons(name, rules = null) {
  if (!rules) { try { rules = getRules(); } catch { rules = {}; } }
  return exposuresFor(name)
    .filter(k => !JUNGLE_DISEASES[k] || rules.extras?.[JUNGLE_DISEASES[k].toggle] !== false)
    .map(k => ({ action: "exp-expose", label: loc("Disease.Expose", { disease: loc(`Save.${k}`) }), icon: "fa-solid fa-virus", gmOnly: true, data: { kind: k } }));
}

/** Botón «Exponer»: pide la salvación de contagio a todo el grupo (una vez por tarjeta y enfermedad). */
export async function exposeFromCard(message, kind) {
  if (!game.user?.isGM || !DISEASES[kind]) return null;
  if (message?.flags?.[MODULE_ID]?.exposed?.[kind]) { ui.notifications?.warn?.(loc("Disease.AlreadyExposed")); return null; }
  await message?.setFlag?.(MODULE_ID, `exposed.${kind}`, true);
  const list = exposureSaves(kind);
  return list.length ? requestSaves(list) : null;
}

/* -------------------------------------------- */
/*  Alba                                        */
/* -------------------------------------------- */

const blocked = new Map();

/** Repelente, salvaciones de quien ya está enfermo y guardar el cansancio que no se puede quitar. */
async function dawnDiseases(s = getState()) {
  const list = members().filter(a => !needsProfile(a).diseaseImmune);
  const saves = [];
  const unprotected = [];
  const expose = (actor) => {
    unprotected.push(actor);
    if (!diseasesOf(actor).includes("shivering") && saveSpec("shivering", actor)) saves.push({ actorId: actor.id, kind: "shivering" });
  };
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
  // Los mismos mosquitos, donde los hay, traen el paludismo.
  saves.push(...dawnMalaria(unprotected));
  // Quien ya está enfermo repite su salvación al final del descanso largo (sin descanso, no hay salvación).
  if (canLongRest(s)) for (const actor of members()) for (const key of diseasesOf(actor)) saves.push({ actorId: actor.id, kind: DISEASES[key].cure });
  if (saves.length) await requestSaves(saves);
  // Paludismo que termina de incubar y recaídas (con o sin descanso).
  await diseaseOnsets(members());
  // El descanso no quita el cansancio de las sanguijuelas, de las de la selva desde la fase 3, ni el de quien hoy no
  // comió lo bastante.
  blocked.clear();
  for (const actor of members()) {
    if (locksExhaustion(actor) || actor.getFlag?.(MODULE_ID, "malnourished")) {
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
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action === "exp-expose") await exposeFromCard(message, button.dataset.kind);
  });
}
