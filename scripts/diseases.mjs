/**
 * Enfermedades de Chult (mal de los temblores, sanguijuelas de la garganta, fiebre de la bruma azul),
 * repelente al amanecer y el cansancio que el descanso largo no quita.
 */
import { canLongRest, hasRepel } from "./repellent.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { DAWN_STEPS_EXTRA } from "./day.mjs";
import { addExhaustion, isTreated, requestSaves, saveSpec } from "./saves.mjs";

export { isTreated };
import { isAuthority } from "./socket.mjs";
import { getState, log } from "./state.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { needsProfile } from "./needs.mjs";
import { getDay, members } from "./toa.mjs";
import { holdRest, registerRestGuard } from "./rest-guard.mjs";
import { JUNGLE_DISEASES, MAX_STAGE, MOSQUITO_FEVERS, MOSQUITO_TERRAIN, STAGNANT_TERRAIN, WADING_TERRAIN, cureSourceOf, exposuresFor, nextStage, stageChanges, stageEffects } from "./data/diseases.mjs";
import { card, postCard } from "./chat.mjs";
import { expDialog } from "./ui.mjs";
import { currentZone } from "./zones.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { hgLog } from "./hg-bridge.mjs";
import { campHas } from "./named-camps.mjs";
import { guideNumber } from "./guides.mjs";
import { weatherMods } from "./data/weather-events.mjs";

/** Todas las enfermedades de Chult (las 3 del libro y las de la selva), todas por fases (`staged`). */
export const DISEASES = Object.freeze(
  Object.fromEntries(Object.entries(JUNGLE_DISEASES).map(([k, d]) => [k, { cure: `${k}Cure`, img: d.img, staged: true }]))
);

const effectOf = (actor, key) => actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === key) ?? null;

/** Enfermedades que tiene un actor. */
export const diseasesOf = (actor) => Object.keys(DISEASES).filter(k => effectOf(actor, k));

/** Fase de una enfermedad de la selva (0 si no la tiene; las del libro, 1). */
export function diseaseStage(actor, key) {
  const ef = effectOf(actor, key);
  if (!ef) return 0;
  return DISEASES[key]?.staged ? Number(ef.flags?.[MODULE_ID]?.stage) || 1 : 1;
}

/** CD para no contagiarse: la misma que usa la salvación (`saveSpec`). */
export const exposureDC = (key, rules = getRules(), meatgrinder = isMeatgrinder()) => (Number(rules?.saves?.[key]) || 12) + (meatgrinder ? Number(rules?.meatgrinder?.diseases ?? 2) || 0 : 0);

/**
 * Cansancio que dio una enfermedad y que se queda mientras dure (lo apunta su propio efecto, así que al curarse se
 * suelta solo). Quien ya estaba enfermo antes de la 1.50.73 no lo tiene apuntado: vale lo que dan las fases que pasó.
 */
export function exhaustionFrom(actor, key) {
  const f = effectOf(actor, key)?.flags?.[MODULE_ID];
  if (!f) return 0;
  if (f.exhaustion !== undefined && f.exhaustion !== null) return Math.max(0, Number(f.exhaustion) || 0);
  const reached = Math.max(Number(f.stage) || 1, Number(f.maxStage) || 0);
  return JUNGLE_DISEASES[key].stages.slice(0, reached).filter(s => s?.exhaustion).length;
}

const exhaustionOf = (actor) => Math.max(0, Number(actor?.system?.attributes?.exhaustion) || 0);

/** Niveles de su cansancio que son de sus enfermedades: no se quitan hasta curarse (salvo con magia o a mano). */
export const diseaseExhaustion = (actor) => Math.min(exhaustionOf(actor), diseasesOf(actor).reduce((n, k) => n + exhaustionFrom(actor, k), 0));

/** Niveles que sí se pueden recuperar: los que no son de una enfermedad activa. */
export const recoverableExhaustion = (actor) => exhaustionOf(actor) - diseaseExhaustion(actor);

/** Apunta en el efecto cuánto cansancio ha dado esa enfermedad. */
async function noteDiseaseExhaustion(actor, key, n) {
  const ef = effectOf(actor, key);
  if (ef) await actor.updateEmbeddedDocuments("ActiveEffect", [{ _id: ef.id, flags: { ...ef.flags, [MODULE_ID]: { ...ef.flags?.[MODULE_ID], exhaustion: Math.max(0, n) } } }]);
}

/** Gancho `updateActor` (DM): si la magia o el DJ quitan cansancio de una enfermedad, deja de contar como suyo. */
export async function onExhaustionDrop(actor, changes, options = {}) {
  const now = changes?.system?.attributes?.exhaustion;
  if (now === undefined || options?.isRest || !isAuthority() || blocked.has(actor?.id)) return;
  let extra = diseasesOf(actor).reduce((n, k) => n + exhaustionFrom(actor, k), 0) - Math.max(0, Number(now) || 0);
  for (const key of diseasesOf(actor).reverse()) {
    if (extra <= 0) return;
    const had = exhaustionFrom(actor, key);
    const cut = Math.min(had, extra);
    if (cut) { await noteDiseaseExhaustion(actor, key, had - cut); extra -= cut; }
  }
}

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

/** +1 de cansancio por cada fase con `exhaustion` en la que se entra al subir. Devuelve los niveles ganados. */
async function exhaustionForRise(actor, key, from, to) {
  let n = 0;
  for (let s = from + 1; s <= to; s++) if (JUNGLE_DISEASES[key].stages[s - 1]?.exhaustion) n++;
  if (!n) return 0;
  const before = exhaustionOf(actor);
  await addExhaustion(actor, n, key);
  return Math.max(0, exhaustionOf(actor) - before);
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
  const own = ef ? exhaustionFrom(actor, key) : 0;
  const data = stagedEffectData(key, target, flags);
  data.flags[MODULE_ID].exhaustion = own;
  if (ef) await actor.updateEmbeddedDocuments("ActiveEffect", [{ _id: ef.id, ...data }]);
  else await actor.createEmbeddedDocuments("ActiveEffect", [data]);
  if (target > from && exhaustion) {
    const gained = await exhaustionForRise(actor, key, from, target);
    if (gained) await noteDiseaseExhaustion(actor, key, own + gained);
  }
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

/** Malaria (u otra) que incuba sin síntomas: [{ key, day }] (para el DM). */
export function incubatingOf(actor) {
  return Object.entries(actor?.getFlag?.(MODULE_ID, "incubating") ?? {}).filter(([, d]) => Number(d) > 0).map(([key, day]) => ({ key, day: Number(day) }));
}

/* -------------------------------------------- */
/*  Descanso: sin PG                            */
/* -------------------------------------------- */

/** ¿Alguna enfermedad le impide recuperar PG en el descanso largo? (mal de los temblores; malaria desde la fase 3) */
export const preventsHealing = (actor) => diseasesOf(actor).some(k => DISEASES[k].staged && stageEffects(k, diseaseStage(actor, k)).includes("noHeal"));

const hpBefore = new Map();
/** Cansancio mínimo de cada uno tras el descanso de esta noche (lo apunta el amanecer). */
const blocked = new Map();
const isLong = (result, config) => (result?.type ?? config?.type) === "long" || !!result?.longRest || !!config?.longRest;

/**
 * Gancho `dnd5e.preRestCompleted`: guarda los PG de quien no debe recuperarlos. Antes borra lo de un descanso anterior
 * que no llegó a terminar (Heridas Graves cancela el descanso largo de quien veló al grupo, y entonces no hay
 * `restCompleted`): si no, el siguiente descanso deshacía los PG con un valor viejo aunque ya estuviera sano.
 */
export function onPreRest(actor, result, config) {
  if (!actor) return;
  hpBefore.delete(actor.id);
  if (!isLong(result, config)) return;
  if (preventsHealing(actor)) hpBefore.set(actor.id, Number(actor.system?.attributes?.hp?.value) || 0);
  // El cansancio de las enfermedades (y todo, la noche en que se ganó o sin comer) no baja: vale también para el
  // descanso largo pedido desde la hoja, no solo al amanecer de la expedición.
  const path = "system.attributes.exhaustion";
  const next = result?.updateData?.[path];
  const floor = restFloor(actor);
  if (next !== undefined && next < floor) result.updateData[path] = floor;
  if (floor > 0) holdRest(actor, { exhaustion: floor });
}

/** Cansancio con el que se queda, como poco, tras el descanso largo de esta noche. */
export const restFloor = (actor) => (exhaustionLocked(actor) ? exhaustionOf(actor) : diseaseExhaustion(actor));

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

/** Galones de más al día que le piden sus enfermedades. */
export const diseaseThirst = (actor) => (diseasesOf(actor).some(k => stageEffects(k, diseaseStage(actor, k)).includes("thirst")) ? 1 : 0);

/** Personajes del grupo con alguna enfermedad. */
export const sickMembers = (list = members()) => list.filter(a => diseasesOf(a).length);

/** CD de «Cuidar enfermos»: la más alta de las enfermedades del grupo (null si nadie está enfermo). */
export function nurseDC(rules = getRules(), list = members(), meatgrinder = isMeatgrinder()) {
  const dcs = sickMembers(list).flatMap(a => diseasesOf(a).map(k => exposureDC(k, rules, meatgrinder)));
  return dcs.length ? Math.max(...dcs) : null;
}

/** Al amanecer: si alguien cuidó a los enfermos con éxito anoche, sus salvaciones de esta mañana van con ventaja. */
export async function markNursed(state = getState(), list = members()) {
  // Con Heridas Graves no hay tirada de grupo («hg»): cada enfermo se trata en la clínica.
  // O si los vela el guía (su rama).
  const ok = Object.values(state?.camp?.results ?? {}).some(r => r?.key === "nurse" && r.success && !r.hg) || guideNumber("nurse") > 0;
  for (const a of list) {
    if (ok && diseasesOf(a).length) await a.setFlag?.(MODULE_ID, "nursed", true);
    else if (a.getFlag?.(MODULE_ID, "nursed")) await a.unsetFlag?.(MODULE_ID, "nursed");
  }
}

/** Al amanecer: lo que termina de incubar y recaídas que tocan. */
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
 * Contagia una enfermedad (una sola vez). Empieza en la fase `stage` (1); la malaria y otras antes incuban unos días sin síntomas (devuelve "incubating").
 */
export async function applyDisease(actor, key, { exhaustion = true, quiet = false, stage = 1, incubate = true, flags = null } = {}) {
  if (!actor || !DISEASES[key] || !isAuthority() || effectOf(actor, key)) return null;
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
  // Al volver de una copia: desde cuándo, la peor fase y su cansancio, tal como estaban.
  const ef = flags ? effectOf(actor, key) : null;
  if (ef) await actor.updateEmbeddedDocuments("ActiveEffect", [{ _id: ef.id, flags: { ...ef.flags, [MODULE_ID]: { ...ef.flags?.[MODULE_ID], ...flags } } }]);
  if (!quiet) await note(actor, loc("Log.disease", { name: actor.name, disease: loc(`Save.${key}`) }), { contracted: true });
  return effectOf(actor, key);
}

/** Cura una enfermedad. Las que recaen (malaria, dengue…) dejan programada una recaída (una vez); las que inmunizan, lo apuntan. */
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
  if (JUNGLE_DISEASES[key]?.immune) await actor.setFlag?.(MODULE_ID, `immuneTo.${key}`, true);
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
}

/* -------------------------------------------- */
/*  Contagios de la selva                       */
/* -------------------------------------------- */

/** ¿Ya la tiene, la está incubando o la pasó y es de las que inmunizan? */
const hasOrIncubates = (actor, key) => !!effectOf(actor, key) || !!actor?.getFlag?.(MODULE_ID, `incubating.${key}`) || !!actor?.getFlag?.(MODULE_ID, `immuneTo.${key}`);

/** Salvaciones de contagio para quien no la tiene ni la incuba y la necesita (interruptor, inmunes…). */
export function exposureSaves(key, actors = members()) {
  return actors.filter(a => !hasOrIncubates(a, key) && saveSpec(key, a)).map(a => ({ actorId: a.id, kind: key }));
}

/** De varias enfermedades (`[{ key, weight }]`), las salvaciones de una sola, al azar entre las que puedan contagiar a alguien. */
function exposureToOne(list, actors, rand) {
  const pool = list.map(x => ({ ...x, saves: exposureSaves(x.key, actors) })).filter(x => x.saves.length);
  let n = rand() * pool.reduce((sum, x) => sum + x.weight, 0);
  return pool.find(x => (n -= x.weight) < 0)?.saves ?? pool.at(-1)?.saves ?? [];
}

const terrainNow = () => { try { return currentZone()?.terrain ?? null; } catch { return null; } };

/** Salvaciones de contagio que puede hacer una persona en una cena, como mucho. */
export const MAX_SUPPER_SAVES = 2;

/**
 * Contagios de la cena: agua sin hervir en pantano o río (disentería o fiebre tifoidea), segundo día seguido mojado a pie
 * (pie de pantano o, donde se vadea agua mansa, fiebre del caracol) y acampar en ruinas (podredumbre fúngica o sueño del
 * laberinto). De cada cosa, una enfermedad. Lleva la cuenta de días mojados.
 * @returns {Promise<{actorId: string, kind: string}[]>}
 */
export async function supperExposures({ state = getState(), list = members(), rawDrinkers = [], terrain = terrainNow(), rand = Math.random } = {}) {
  const out = [];
  const drinkers = list.filter(a => rawDrinkers.includes(a.id));
  if (STAGNANT_TERRAIN.includes(terrain)) out.push(...exposureToOne([{ key: "dysentery", weight: 2 }, { key: "typhoid", weight: 1 }], drinkers, rand));
  const onFoot = (state.plan?.means ?? "foot") === "foot" && !state.inPlace;
  // En hamaca se duerme en seco.
  const wet = onFoot && !campHas("noMosquitoes") && (terrain === "swamp" || ["heavy", "storm"].includes(state.weather?.sky));
  const soaked = [];
  for (const a of list) {
    const days = wet ? (Number(a.getFlag?.(MODULE_ID, "wetDays")) || 0) + 1 : 0;
    await a.setFlag?.(MODULE_ID, "wetDays", days);
    if (days >= 2) soaked.push(a);
  }
  out.push(...exposureToOne([{ key: "bogRot", weight: 2 }, ...(WADING_TERRAIN.includes(terrain) ? [{ key: "snailFever", weight: 2 }] : [])], soaked, rand));
  if (terrain === "ruins") out.push(...exposureToOne([{ key: "fungal", weight: 2 }, { key: "mazeDream", weight: 1 }], list, rand));
  // Clima vivo: esporas y miasma a todos; la crecida, a quien la vadea a pie.
  let rules = null;
  try { rules = getRules(); } catch { rules = {}; }
  // Un suceso con varias enfermedades expone a una sola por cena, al azar entre las que puedan contagiar a alguien, y
  // nadie hace más de dos salvaciones (primero, lo que bebió y pisó). Con la Picadora de carne, a todas y sin tope.
  const merciless = isMeatgrinder();
  const pool = weatherMods(state.weather ?? {}, rules).supper
    .map(({ kind, who }) => exposureSaves(kind, who === "foot" && !onFoot ? [] : list)
      .filter(x => !out.some(o => o.actorId === x.actorId && o.kind === x.kind)))
    .filter(found => found.length);
  if (merciless) out.push(...pool.flat());
  else if (pool.length) out.push(...pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]);
  const perActor = new Map();
  for (let i = 0; !merciless && i < out.length; i++) {
    const n = (perActor.get(out[i].actorId) ?? 0) + 1;
    perActor.set(out[i].actorId, n);
    if (n > MAX_SUPPER_SAVES) out.splice(i--, 1);
  }
  if (out.length && isAuthority()) {
    const counts = new Map();
    for (const x of out) counts.set(x.kind, (counts.get(x.kind) || 0) + 1);
    const items = [...counts.entries()].map(([k, n]) => {
      return `<li><strong>${foundry.utils.escapeHTML(loc(`Save.${k}`))}</strong> (${loc("Gear.DC", { n: exposureDC(k, rules) })}) — ${loc("Disease.ExposureCount", { n })}</li>`;
    }).join("");
    await postCard(card({
      icon: "fa-solid fa-virus",
      kind: "diseaseExposure",
      tone: "warn",
      title: loc("Disease.ExposureCardTitle"),
      body: `<p>${foundry.utils.escapeHTML(loc("Disease.ExposureCardIntro"))}</p><ul>${items}</ul>`
    }));
  }
  return out;
}

/** Al amanecer, sin ungüento y acampados donde hay mosquitos: la fiebre que traigan los de esta noche (una, para todos la misma). */
export function dawnMosquitoes(unprotected, terrain = terrainNow(), { anywhere = false, none = false, rand = Math.random } = {}) {
  if (none || !(anywhere || MOSQUITO_TERRAIN.includes(terrain))) return [];
  return exposureToOne(MOSQUITO_FEVERS.filter(f => anywhere || !f.anywhere), unprotected, rand);
}

const MAX_EXPOSE_BUTTONS = 2;
/** Botones «Exponer: …» de la tarjeta de un encuentro, según su nombre y los interruptores. */
export function exposureButtons(name, rules = null) {
  if (!rules) { try { rules = getRules(); } catch { rules = {}; } }
  const kinds = exposuresFor(name).filter(k => !JUNGLE_DISEASES[k]?.toggle || rules.extras?.[JUNGLE_DISEASES[k].toggle] !== false);
  // Con muchas posibles, un solo botón que las enseña: la tarjeta no se llena.
  if (kinds.length > MAX_EXPOSE_BUTTONS) return [{ action: "exp-expose-pick", label: loc("Disease.ExposePick"), icon: "fa-solid fa-virus", gmOnly: true, data: { kinds: kinds.join(" ") } }];
  return kinds.map(k => ({ action: "exp-expose", label: loc("Disease.Expose", { disease: loc(`Save.${k}`) }), icon: "fa-solid fa-virus", gmOnly: true, data: { kind: k } }));
}

/** El DJ elige a cuál de las que puede traer el encuentro se exponen (o que lo decida el azar). */
export async function pickExposure(message, kinds) {
  if (!game.user?.isGM) return null;
  const left = kinds.filter(k => DISEASES[k] && !message?.flags?.[MODULE_ID]?.exposed?.[k]);
  if (!left.length) { ui.notifications?.warn?.(loc("Disease.AlreadyExposed")); return null; }
  const esc = foundry.utils.escapeHTML, rules = getRules();
  const row = (value, title, note, on) => `<label class="xp-check"><input type="radio" name="kind" value="${value}"${on ? " checked" : ""}> <span><strong>${esc(title)}</strong> ${esc(note)}</span></label>`;
  const kind = await expDialog("prompt", {
    title: loc("Disease.ExposePick"), icon: "fa-solid fa-virus", width: 460, lead: loc("Disease.ExposePickLead"),
    content: `<div class="exp-expose-list">${row("random", loc("Disease.ExposeRandom"), "", true)}${left.map(k => row(k, loc(`Save.${k}`), `(${loc("Gear.DC", { n: exposureDC(k, rules) })})`, false)).join("")}</div>`,
    ok: { label: loc("Disease.ExposeGo"), icon: "fa-solid fa-virus", callback: (_ev, button) => button.form.elements.kind.value }
  });
  if (typeof kind !== "string" || !kind) return null;
  return exposeFromCard(message, kind === "random" ? left[Math.floor(Math.random() * left.length)] : kind);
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

/**
 * ¿El descanso largo de esta noche no le quita nada de cansancio? Quien hoy no comió lo bastante y quien ganó cansancio esa jornada (lo apunta `noteNightExhaustion`).
 */
export function exhaustionLocked(actor, day = getDay()) {
  if (actor?.getFlag?.(MODULE_ID, "malnourished")) return true;
  const gained = actor?.getFlag?.(MODULE_ID, "exhaustionNight");
  if (gained === undefined || gained === null) return false;
  if (gained === day) return true;
  // Un descanso pedido a mano por la mañana, con el día ya cambiado, es todavía el de anoche.
  let phase = null;
  try { phase = getState().phase; } catch { phase = null; }
  return gained === day - 1 && (phase === PHASE.IDLE || phase === PHASE.TRAVEL);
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
  // Los mismos mosquitos, donde los hay, traen una fiebre: malaria, dengue, chikungunya o fiebre amarilla.
  // Con enjambre de insectos, en cualquier sitio (clima vivo).
  // Con libélulas, en ninguno.
  let mods = {};
  try { mods = weatherMods(s.weather ?? {}, getRules()); } catch { mods = {}; }
  saves.push(...dawnMosquitoes(unprotected, terrainNow(), { anywhere: !!mods.malariaAnywhere, none: !!mods.noMosquitoes || campHas("noMosquitoes") || guideNumber("noMosquitoes") > 0 }));
  // Quien ya está enfermo repite su salvación al final del descanso largo (sin descanso, no hay salvación).
  if (canLongRest(s)) for (const actor of members()) for (const key of diseasesOf(actor)) saves.push({ actorId: actor.id, kind: DISEASES[key].cure });
  if (saves.length) await requestSaves(saves);
  // Lo que termina de incubar y recaídas (con o sin descanso).
  await diseaseOnsets(members());
  // Lo que este descanso no puede quitar (por si otro módulo hace el descanso a su manera y no pasa por el gancho).
  blocked.clear();
  for (const actor of members()) {
    const floor = restFloor(actor);
    if (floor > 0) blocked.set(actor.id, floor);
  }
}

/** Una noche en la ciudad: sin mosquitos ni repelente, pero quien está enfermo tira como cada mañana. @returns {Promise<number>} salvaciones pedidas. */
export async function cityDiseases(list = members()) {
  const saves = [];
  await expireTreatments({ rested: true });
  for (const actor of list) for (const key of diseasesOf(actor)) saves.push({ actorId: actor.id, kind: DISEASES[key].cure });
  if (saves.length) await requestSaves(saves);
  await diseaseOnsets(list);
  blocked.clear();
  for (const actor of list) { const floor = restFloor(actor); if (floor > 0) blocked.set(actor.id, floor); }
  return saves.length;
}

async function afterLongRest() {
  // Quien sigue agotado por su enfermedad, en una sola tarjeta.
  const sick = [...blocked.keys()].map(id => game.actors.get(id)).filter(a => a && diseaseExhaustion(a) > 0);
  for (const [id, before] of blocked) {
    const actor = game.actors.get(id);
    const now = Number(actor?.system?.attributes?.exhaustion) || 0;
    if (actor && now < before) await actor.update({ "system.attributes.exhaustion": before });
  }
  blocked.clear();
  if (!sick.length || !isAuthority()) return;
  const esc = foundry.utils.escapeHTML;
  const rows = sick.map(a => ({ label: esc(a.name), tone: "bad",
    value: esc(loc("Disease.ExhaustionKept", { n: diseaseExhaustion(a), diseases: diseasesOf(a).filter(k => exhaustionFrom(a, k)).map(k => loc(`Save.${k}`)).join(", ") })) }));
  await postCard(card({ icon: "fa-solid fa-bed-pulse", kind: "diseaseRest", tone: "bad", title: loc("Disease.ExhaustionKeptTitle"), rows,
    body: `<p>${esc(loc("Disease.ExhaustionKeptBody"))}</p>` }));
}

export function initDiseases() {
  dawnDiseases.jungle = true; // en la ciudad no hay mosquitos: las posadas usan `cityDiseases`
  if (!DAWN_STEPS_EXTRA.includes(dawnDiseases)) DAWN_STEPS_EXTRA.push(dawnDiseases);
  Hooks.on(`${MODULE_ID}.disease`, (actor, key) => applyDisease(actor, key));
  Hooks.on(`${MODULE_ID}.saveResolved`, resolveDiseaseSave);
  Hooks.on(`${MODULE_ID}.longRest`, afterLongRest);
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action === "exp-expose") await exposeFromCard(message, button.dataset.kind);
    else if (action === "exp-expose-pick") await pickExposure(message, String(button.dataset.kinds ?? "").split(" "));
    else if (action === "exp-cure" && game.user.isGM) await cureFromCard(message, button.dataset.actor, button.dataset.kind);
  });
  Hooks.on("updateActor", (actor, changes, options) => { onExhaustionDrop(actor, changes, options).catch(err => console.warn(`${MODULE_ID} | cansancio`, err)); });
  registerRestGuard();
  Hooks.on("dnd5e.preRestCompleted", (actor, result, config) => { try { onPreRest(actor, result, config); } catch (err) { console.warn(`${MODULE_ID} | descanso`, err); } });
  Hooks.on("dnd5e.restCompleted", (actor, result, config) => { onRestDone(actor, result, config).catch(err => console.warn(`${MODULE_ID} | descanso`, err)); });
  Hooks.on("dnd5e.postUseActivity", (activity) => { onCureSpell(activity).catch(err => console.warn(`${MODULE_ID} | curar enfermedad`, err)); });
}
