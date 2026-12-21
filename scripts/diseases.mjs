/**
 * Enfermedades de Chult (mal de los temblores, sanguijuelas de la garganta, fiebre de la bruma azul),
 * repelente al amanecer y el cansancio que el descanso largo no quita.
 */
import { canLongRest, hasRepel } from "./repellent.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { aeChange } from "./compat.mjs";
import { DAWN_STEPS_EXTRA } from "./day.mjs";
import { addExhaustion, isTreated, requestSaves, saveSpec } from "./saves.mjs";

export { isTreated };
import { isAuthority } from "./socket.mjs";
import { getState, log } from "./state.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { needsProfile } from "./needs.mjs";
import { getDay, members } from "./toa.mjs";
import { JUNGLE_DISEASES, LOCK_EXHAUSTION_FROM, MAX_STAGE, MOSQUITO_TERRAIN, STAGNANT_TERRAIN, cureSourceOf, exposuresFor, nextStage, stageChanges, stageEffects } from "./data/diseases.mjs";
import { card, postCard } from "./chat.mjs";
import { currentZone } from "./zones.mjs";
import { getRules } from "./settings.mjs";
import { hgLog } from "./hg-bridge.mjs";
import { weatherMods } from "./data/weather-events.mjs";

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

/** ¿Alguna enfermedad suya impide que el descanso quite el cansancio? */
export const locksExhaustion = (actor) => diseasesOf(actor).some(k => k === "leeches" || (DISEASES[k].staged && diseaseStage(actor, k) >= LOCK_EXHAUSTION_FROM));

const stageName = (key, stage) => `${loc(`Save.${key}`)} (${loc("Disease.Stage", { n: stage })})`;

/** Datos del efecto de una enfermedad de la selva en una fase. */
function stagedEffectData(key, stage, flags = {}) {
  const { changes, statuses } = stageChanges(key, stage);
  return {
    name: stageName(key, stage), img: DISEASES[key].img, changes, statuses,
    description: `<p>${loc(`Disease.${key}`)}</p><p><strong>${loc("Disease.Stage", { n: stage })}:</strong> ${loc(`Disease.Stages.${key}.${stage}`)}</p>`,
    flags: { [MODULE_ID]: { disease: key, stage, maxStage: Math.max(stage, Number(flags.maxStage) || 0), since: flags.since ?? getDay() } }
  };
}

/** +1 de cansancio por cada fase con `exhaustion` en la que se entra al subir. */
async function exhaustionForRise(actor, key, from, to) {
  let n = 0;
  for (let s = from + 1; s <= to; s++) if (JUNGLE_DISEASES[key].stages[s - 1]?.exhaustion) n++;
  if (n) await addExhaustion(actor, n, key);
}

/**
 * Pone una enfermedad de la selva en una fase (0 = curada). Al subir, da el cansancio de las fases nuevas.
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
  if (ef) {
    const text = loc(target > from ? "Log.diseaseWorse" : "Log.diseaseBetter", { name: actor.name, disease: loc(`Save.${key}`), n: target });
    await log("disease", text);
    await hgLog(actor, text, target > from ? "bad" : "good");
  }
  return target;
}

/**
 * Resultado de la salvación de una enfermedad de la selva: supera → baja 1 (por 5 o más, 2); falla → sube 1 (por 5 o
 * más, 2). Una fase `fixed` no baja.
 */
export async function advanceDisease(actor, key, { success, total = null, dc = null } = {}) {
  const cur = diseaseStage(actor, key);
  if (!cur) return 0;
  const to = nextStage(key, cur, { success, total, dc });
  return to === cur ? cur : setDiseaseStage(actor, key, to);
}

/** Paludismo (u otra) que incuba sin síntomas: [{ key, day }] (para el DM). */
export function incubatingOf(actor) {
  return Object.entries(actor?.getFlag?.(MODULE_ID, "incubating") ?? {}).filter(([, d]) => Number(d) > 0).map(([key, day]) => ({ key, day: Number(day) }));
}

/* -------------------------------------------- */
/*  Descanso: sin PG                            */
/* -------------------------------------------- */

/** ¿Alguna enfermedad le impide recuperar PG en el descanso largo? (mal de los temblores; paludismo desde la fase 3) */
export const preventsHealing = (actor) => diseasesOf(actor).some(k => k === "shivering" || (DISEASES[k].staged && stageEffects(k, diseaseStage(actor, k)).includes("noHeal")));

const hpBefore = new Map();
const isLong = (result, config) => (result?.type ?? config?.type) === "long" || !!result?.longRest || !!config?.longRest;

/**
 * Gancho `dnd5e.preRestCompleted`: guarda los PG de quien no debe recuperarlos. Antes borra lo de un descanso anterior
 * que no llegó a terminar (Heridas Graves cancela el descanso largo de quien veló al grupo, y entonces no hay
 * `restCompleted`): si no, el siguiente descanso deshacía los PG con un valor viejo aunque ya estuviera sano.
 */
export function onPreRest(actor, result, config) {
  if (!actor) return;
  hpBefore.delete(actor.id);
  if (isLong(result, config) && preventsHealing(actor)) hpBefore.set(actor.id, Number(actor.system?.attributes?.hp?.value) || 0);
}

/** Gancho `dnd5e.restCompleted`: deshace los PG ganados (funciona con o sin Rest Recovery). */
export async function onRestDone(actor, result, config) {
  if (!actor || !hpBefore.has(actor.id)) return;
  const before = hpBefore.get(actor.id);
  hpBefore.delete(actor.id);
  if (!isLong(result, config)) return;
  const now = Number(actor.system?.attributes?.hp?.value) || 0;
  if (now <= before) return;
  await actor.update({ "system.attributes.hp.value": before });
  await postCard(card({ icon: "fa-solid fa-heart-crack", kind: "diseaseRest", tone: "bad", title: loc("Disease.NoHealTitle"),
    body: `<p>${foundry.utils.escapeHTML(loc("Disease.NoHeal", { name: actor.name, n: now - before }))}</p>` }));
}

/* -------------------------------------------- */
/*  Curar con magia                             */
/* -------------------------------------------- */

const cureButtonsHTML = (entries) => entries.map(({ actorId, name, kind, label }) =>
  `<button type="button" class="exp-btn" data-action="exp-cure" data-actor="${actorId}" data-kind="${kind}" data-gm-only><i class="fa-solid fa-hand-holding-medical"></i> ${foundry.utils.escapeHTML(loc("Disease.CureButton", { disease: label, name }))}</button>`).join("");

/**
 * Gancho `dnd5e.postUseActivity`: al lanzar restablecimiento menor, sanar, imposición de manos, etc., tarjeta para el DM
 * con un botón por enfermedad de los objetivos (o del grupo, si no hay objetivos).
 */
export async function onCureSpell(activity) {
  const item = activity?.item ?? activity?.parent?.parent ?? null;
  const src = cureSourceOf(item);
  if (!src) return null;
  const caster = activity?.actor ?? item?.actor ?? null;
  const targets = [...(game.user?.targets ?? [])].map(t => t.actor).filter(Boolean);
  const pool = (targets.length ? targets : members()).filter(a => diseasesOf(a).length);
  if (!pool.length) return null;
  const entries = [];
  for (const a of pool) {
    if (src.mode === "all") entries.push({ actorId: a.id, name: a.name, kind: "all", label: loc("Disease.All") });
    else for (const k of diseasesOf(a)) entries.push({ actorId: a.id, name: a.name, kind: k, label: loc(`Save.${k}`) });
  }
  const body = `<p>${foundry.utils.escapeHTML(loc("Disease.CureIntro", { caster: caster?.name ?? "—", spell: item?.name ?? "" }))}</p><div class="exp-buttons exp-cure-list">${cureButtonsHTML(entries)}</div>`;
  return postCard(card({ icon: "fa-solid fa-hand-holding-medical", kind: "diseaseCure", tone: "good", title: loc("Disease.CureTitle"), body }),
    { gmOnly: true, flags: { kind: "diseaseCure", cure: { mode: src.mode, entries } } });
}

/** Botón «Curar …» de esa tarjeta (DM). `kind` = "all" cura todas las de ese personaje. */
export async function cureFromCard(message, actorId, kind) {
  if (!isAuthority()) return false;
  const actor = game.actors?.get?.(actorId);
  if (!actor) return false;
  const keys = kind === "all" ? diseasesOf(actor) : [kind];
  let any = false;
  for (const k of keys) any = (await cureDisease(actor, k)) || any;
  if (actor.getFlag?.(MODULE_ID, "incubating")) { await actor.unsetFlag?.(MODULE_ID, "incubating"); any = true; }
  const flags = message?.flags?.[MODULE_ID]?.cure;
  if (flags) {
    // «Uno a elegir»: con usar uno, se acaba la tarjeta; «todas»: se quita sólo el de ese personaje.
    const left = flags.mode === "one" ? [] : flags.entries.filter(e => e.actorId !== actorId);
    const done = `<p class="exp-good"><i class="fa-solid fa-check"></i> ${foundry.utils.escapeHTML(loc("Disease.CuredBy", { name: actor.name }))}</p>`;
    const content = String(message.content ?? "").replace(/<div class="exp-buttons exp-cure-list">[\s\S]*?<\/div>/, `${done}<div class="exp-buttons exp-cure-list">${cureButtonsHTML(left)}</div>`);
    await message.update({ content, [`flags.${MODULE_ID}.cure.entries`]: left });
  }
  return any;
}

/* -------------------------------------------- */
/*  Cuidar enfermos                             */
/* -------------------------------------------- */

/** Personajes del grupo con alguna enfermedad. */
export const sickMembers = (list = members()) => list.filter(a => diseasesOf(a).length);

/** CD de «Cuidar enfermos»: la más alta de las enfermedades del grupo (null si nadie está enfermo). */
export function nurseDC(rules = getRules(), list = members()) {
  const dcs = sickMembers(list).flatMap(a => diseasesOf(a).map(k => Number(rules.saves?.[k]) || 0));
  return dcs.length ? Math.max(...dcs) : null;
}

/** Al amanecer: si alguien cuidó a los enfermos con éxito anoche, sus salvaciones de esta mañana van con ventaja. */
export async function markNursed(state = getState(), list = members()) {
  // Con Heridas Graves no hay tirada de grupo («hg»): cada enfermo se trata en la clínica.
  const ok = Object.values(state?.camp?.results ?? {}).some(r => r?.key === "nurse" && r.success && !r.hg);
  for (const a of list) {
    if (ok && diseasesOf(a).length) await a.setFlag?.(MODULE_ID, "nursed", true);
    else if (a.getFlag?.(MODULE_ID, "nursed")) await a.unsetFlag?.(MODULE_ID, "nursed");
  }
}

/** Al amanecer: paludismo que termina de incubar y recaídas que tocan. */
export async function diseaseOnsets(list = members(), day = getDay()) {
  if (!isAuthority()) return;
  for (const actor of list) {
    for (const [key, def] of Object.entries(JUNGLE_DISEASES)) {
      const due = Number(actor.getFlag?.(MODULE_ID, `incubating.${key}`));
      if (due && day >= due) {
        await actor.unsetFlag?.(MODULE_ID, `incubating.${key}`);
        if (!effectOf(actor, key)) { await applyDisease(actor, key, { incubate: false, quiet: true }); await note(actor, loc("Log.diseaseOnset", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true }); }
      }
      const back = def.relapse ? Number(actor.getFlag?.(MODULE_ID, `relapse.${key}`)) : 0;
      if (back > 0 && day >= back) {
        await actor.setFlag?.(MODULE_ID, `relapse.${key}`, -1);
        if (!effectOf(actor, key)) { await applyDisease(actor, key, { incubate: false, quiet: true }); await note(actor, loc("Log.diseaseRelapse", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true }); }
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
    if (!quiet) await note(actor, loc("Log.disease", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true });
    return effectOf(actor, key);
  }
  const changes = [];
  // Las flags de Midi-QOL van siempre (sin Midi no hacen nada); sin Midi, la desventaja la pone compat.mjs.
  if (key === "shivering") {
    changes.push(aeChange("flags.midi-qol.disadvantage.ability.check.all", "override", "1"),
      aeChange("flags.midi-qol.disadvantage.attack.all", "override", "1"));
  }
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc(`Save.${key}`), img: DISEASES[key].img, changes,
    description: `<p>${loc(`Disease.${key}`)}</p>`,
    flags: { [MODULE_ID]: { disease: key, since: getDay() } }
  }]);
  if (!quiet) await note(actor, loc("Log.disease", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true });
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
  await clearCare(actor, key);
  await note(actor, loc("Log.cured", { name: actor.name, disease: loc(`Save.${key}`) }), {}, "good");
  return true;
}

/**
 * Al amanecer: sin descanso largo no hay salvación de la mañana, así que el tratamiento de la clínica se pierde; con
 * descanso se queda para esa salvación. Los caducados (de hace más de un día) se borran siempre. El remedio no caduca.
 */
export async function expireTreatments({ rested = true, list = members(), day = getDay() } = {}) {
  if (!isAuthority()) return [];
  const lost = [];
  for (const actor of list) {
    for (const key of Object.keys(actor.getFlag?.(MODULE_ID, "treated") ?? {})) {
      const valid = isTreated(actor, key, day);
      if (rested && valid) continue;
      await actor.unsetFlag(MODULE_ID, `treated.${key}`);
      // Sólo se cuenta como «perdido» el que aún valía y sigue enfermo (los caducados ya no daban nada).
      if (valid && diseasesOf(actor).includes(key)) {
        lost.push({ name: actor.name, key });
        await log("disease", loc("Log.treatmentLost", { name: actor.name, disease: loc(`Save.${key}`) }));
      }
    }
  }
  return lost;
}

/** Diario de la expedición y, si está Heridas Graves, historial del paciente. */
async function note(actor, text, extra = {}, tone = "bad") {
  await log("disease", text, extra);
  await hgLog(actor, text, tone);
}

/** La salvación (o la cura) gasta la ventaja del tratamiento de la clínica y el remedio de esa enfermedad. */
export async function clearCare(actor, key) {
  for (const flag of [`treated.${key}`, `remedy.${key}`]) {
    if (actor?.getFlag?.(MODULE_ID, flag)) await actor.unsetFlag(MODULE_ID, flag);
  }
}

/** Resultado de una salvación de enfermedad (lo llama el DM). */
export async function resolveDiseaseSave(actor, kind, success, result = {}) {
  if (!isAuthority()) return;
  const staged = kind.endsWith("Cure") ? kind.slice(0, -4) : null;
  if (staged && DISEASES[staged]) await clearCare(actor, staged);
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
  // Clima vivo: esporas y miasma a todos; la crecida, a quien la vadea a pie.
  let rules = null;
  try { rules = getRules(); } catch { rules = {}; }
  for (const { kind, who } of weatherMods(state.weather ?? {}, rules).supper) {
    const targets = who === "foot" ? (onFoot ? list : []) : list;
    for (const x of exposureSaves(kind, targets)) if (!out.some(o => o.actorId === x.actorId && o.kind === x.kind)) out.push(x);
  }
  return out;
}

/** Al amanecer, sin ungüento y acampados donde hay mosquitos: salvación de paludismo. */
export function dawnMalaria(unprotected, terrain = terrainNow(), { anywhere = false } = {}) {
  return anywhere || MOSQUITO_TERRAIN.includes(terrain) ? exposureSaves("malaria", unprotected) : [];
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
  if (message?.content) {
    const done = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${foundry.utils.escapeHTML(loc("Disease.Exposed", { disease: loc(`Save.${kind}`) }))}</span>`;
    const re = new RegExp(`<button[^>]*data-action="exp-expose"[^>]*data-kind="${kind}"[^>]*>[\\s\\S]*?<\\/button>`);
    await message.update?.({ content: String(message.content).replace(re, done) });
  }
  const list = exposureSaves(kind);
  return list.length ? requestSaves(list) : null;
}

/* -------------------------------------------- */
/*  Alba                                        */
/* -------------------------------------------- */

const blocked = new Map();

/**
 * ¿El descanso largo de esta noche no le quita cansancio? Las de la selva desde la fase 3, las sanguijuelas, quien hoy
 * no comió lo bastante y quien ganó cansancio en el campamento o de noche (lo apunta `noteNightExhaustion`).
 */
export function exhaustionLocked(actor, day = getDay()) {
  return !!(locksExhaustion(actor) || actor?.getFlag?.(MODULE_ID, "malnourished") || actor?.getFlag?.(MODULE_ID, "exhaustionNight") === day);
}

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
  // Quien fue cuidado anoche tira con ventaja esta mañana; el tratamiento de la clínica, sólo si hay descanso.
  await markNursed(s);
  await expireTreatments({ rested: canLongRest(s) });
  // Los mismos mosquitos, donde los hay, traen el paludismo.
  // Con enjambre de insectos, en cualquier sitio (clima vivo).
  let anywhere = false;
  try { anywhere = weatherMods(s.weather ?? {}, getRules()).malariaAnywhere; } catch { anywhere = false; }
  saves.push(...dawnMalaria(unprotected, terrainNow(), { anywhere }));
  // Quien ya está enfermo repite su salvación al final del descanso largo (sin descanso, no hay salvación).
  if (canLongRest(s)) for (const actor of members()) for (const key of diseasesOf(actor)) saves.push({ actorId: actor.id, kind: DISEASES[key].cure });
  if (saves.length) await requestSaves(saves);
  // Paludismo que termina de incubar y recaídas (con o sin descanso).
  await diseaseOnsets(members());
  // El descanso no quita el cansancio de las sanguijuelas, de las de la selva desde la fase 3, ni el de quien hoy no
  // comió lo bastante.
  blocked.clear();
  for (const actor of members()) {
    if (exhaustionLocked(actor)) {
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
  Hooks.on(`${MODULE_ID}.saveResolved`, resolveDiseaseSave);
  Hooks.on(`${MODULE_ID}.longRest`, afterLongRest);
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action === "exp-expose") await exposeFromCard(message, button.dataset.kind);
    else if (action === "exp-cure" && game.user.isGM) await cureFromCard(message, button.dataset.actor, button.dataset.kind);
  });
  Hooks.on("dnd5e.preRestCompleted", (actor, result, config) => { try { onPreRest(actor, result, config); } catch (err) { console.warn(`${MODULE_ID} | descanso`, err); } });
  Hooks.on("dnd5e.restCompleted", (actor, result, config) => { onRestDone(actor, result, config).catch(err => console.warn(`${MODULE_ID} | descanso`, err)); });
  Hooks.on("dnd5e.postUseActivity", (activity) => { onCureSpell(activity).catch(err => console.warn(`${MODULE_ID} | curar enfermedad`, err)); });
}
