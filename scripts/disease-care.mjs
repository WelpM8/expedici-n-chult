/**
 * Enfermedades en la clínica de Heridas Graves (si está activo): Expedición sigue llevando el contagio, las fases y las
 * salvaciones; HG hace de médico. Se registra como proveedor de afecciones: la clínica las lista, las trata con
 * Medicina por paciente y fabrica los remedios de la selva. Además, los remedios se toman desde la hoja (con o sin HG).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { DISEASES, diseaseStage, diseasesOf, exhaustionFrom, incubatingOf, setDiseaseStage } from "./diseases.mjs";
import { MAX_STAGE, isFixedStage } from "./data/diseases.mjs";
import { REMEDIES, REMEDY_ACTIVITY_ID, remedyItemData, remedyOf } from "./data/remedies.mjs";
import { isTreated, saveContext, saveSpec } from "./saves.mjs";
import { asGM, register } from "./socket.mjs";
import { log } from "./state.mjs";
import { getDay } from "./toa.mjs";
import { hgAfflictions, hgCare } from "./hg-bridge.mjs";

export { REMEDY_ACTIVITY_ID, hgCare };

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const effectOf = (actor, key) => actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === key) ?? null;

/** Enfermedades de un actor, como las muestra la clínica de HG (las que incuban solo para el DJ). */
export function afflictionsFor(actor) {
  // La CD sin la Picadora: la clínica ya suma la suya al tratar.
  const ctx = { ...saveContext(), meatgrinder: false };
  const activeKeys = diseasesOf(actor);
  const out = activeKeys.map(key => {
    const staged = !!DISEASES[key].staged;
    const stage = staged ? diseaseStage(actor, key) : 0;
    const dc = saveSpec(DISEASES[key].cure, actor, ctx)?.dc ?? (Number(ctx.rules?.saves?.[key]) || 10);
    const own = exhaustionFrom(actor, key);
    return {
      key,
      name: loc(`Save.${key}`),
      img: DISEASES[key].img,
      stage, maxStage: staged ? MAX_STAGE : 0,
      dc,
      since: Number(effectOf(actor, key)?.flags?.[MODULE_ID]?.since) || null,
      summary: esc([staged ? loc(`Disease.Stages.${key}.${stage}`) : loc(`Disease.${key}`), own ? loc("Disease.ExhaustionOwn", { n: own }) : ""].filter(Boolean).join(" ")),
      treated: isTreated(actor, key),
      remedy: !!actor.getFlag?.(MODULE_ID, `remedy.${key}`)
    };
  });
  if (globalThis.game?.user?.isGM) {
    const today = getDay();
    for (const { key, day } of incubatingOf(actor)) {
      if (activeKeys.includes(key) || !DISEASES[key]) continue;
      const dc = saveSpec(DISEASES[key].cure, actor, ctx)?.dc ?? (Number(ctx.rules?.saves?.[key]) || 10);
      const daysLeft = Math.max(0, day - today);
      out.push({
        key: `incubating:${key}`,
        name: loc(`Save.${key}`),
        img: DISEASES[key].img,
        stage: 0, maxStage: 0,
        dc,
        since: null,
        incubating: true,
        gmOnly: true,
        onsetDay: day,
        daysLeft,
        summary: esc(loc("Disease.IncubatingClinicSummary", { day, days: daysLeft })),
        treated: false,
        remedy: false
      });
    }
  }
  return out;
}

/**
 * Lado del DM: lo que hace un tratamiento de la clínica. Supera la CD → ventaja en la próxima salvación de esa
 * enfermedad; por 10 o más → además baja una fase ya (no en una fase fija ni en las del libro, que no tienen fases).
 * @returns {Promise<{result: string, stage?: number}>} el resultado que de verdad se aplicó
 */
export async function treatDisease(actor, key, { result, healerName = "" } = {}) {
  if (!actor || !diseasesOf(actor).includes(key)) throw new Error(loc("Remedy.NotSick", { name: actor?.name ?? "—", disease: loc(`Save.${key}`) }));
  if (!["improve", "advantage"].includes(result)) return { result };
  let applied = result;
  const stage = diseaseStage(actor, key);
  if (result === "improve") {
    if (DISEASES[key].staged && stage > 0 && !isFixedStage(key, stage)) {
      const to = await setDiseaseStage(actor, key, stage - 1);
      if (to === 0) {
        if (actor.getFlag?.(MODULE_ID, `treated.${key}`)) await actor.unsetFlag(MODULE_ID, `treated.${key}`);
        return { result: applied, stage: 0 };
      }
    } else applied = "advantage";
  }
  await actor.setFlag(MODULE_ID, `treated.${key}`, { by: healerName, day: getDay() });
  await log("disease", loc("Log.diseaseTreated", { name: actor.name, disease: loc(`Save.${key}`), healer: healerName }));
  return { result: applied, stage: diseaseStage(actor, key) };
}

/** Petición del sanador al DM: sólo quien lleva al sanador (o el DM) puede pedirla. */
async function onTreatRequest({ actorId, key, result, healerId, healerName }, from) {
  const actor = game.actors.get(actorId);
  const user = game.users?.get?.(from);
  if (user && !user.isGM && !game.actors.get(healerId)?.testUserPermission?.(user, "OWNER")) throw new Error(loc("Errors.notOwner"));
  return treatDisease(actor, key, { result, healerName });
}

/** El proveedor que se registra en Heridas Graves. */
function provider() {
  return {
    id: MODULE_ID,
    label: loc("Title"),
    list: (actor) => afflictionsFor(actor),
    treat: (patient, key, { result, healerId, healerName }) => asGM("hgTreat", { actorId: patient.id, key, result, healerId, healerName }),
    remedies: () => Object.keys(REMEDIES).map(disease => ({ key: REMEDIES[disease].key, data: remedyItemData(disease) })),
    remedyStock: (healer, key) => remedyStock(healer, key),
    giveRemedy: (patient, key, options) => giveFromClinic(patient, key, options)
  };
}

/** Se registra en Heridas Graves si está (y trae la API de afecciones). */
export function registerWithHG() {
  if (!hgCare()) return false;
  hgAfflictions().register(provider());
  return true;
}

/* -------------------------------------------- */
/*  Remedios                                    */
/* -------------------------------------------- */

/** Unidades de remedio contra una enfermedad que lleva un personaje. */
export const remedyStock = (actor, key) => (actor?.items ?? []).filter(i => remedyOf(i) === key)
  .reduce((n, i) => n + Math.max(0, Number(i.system?.quantity ?? 1) || 0), 0);

/** El primer remedio contra esa enfermedad del inventario (o null). */
const remedyItemOf = (actor, key) => (actor?.items ?? []).find(i => remedyOf(i) === key && (Number(i.system?.quantity ?? 1) || 0) > 0) ?? null;

/** A quién va un remedio usado desde la hoja: al único objetivo marcado, si es otro personaje; si no, a quien lo lleva. */
export function remedyTarget(item) {
  const targets = [...(game.user?.targets ?? [])];
  const target = targets.length === 1 ? targets[0]?.actor : null;
  return target && target.id !== item?.actor?.id && game.actors?.get?.(target.id) ? target : item?.actor ?? null;
}

/**
 * Da un remedio (cliente de quien lo lleva) a un paciente, que puede ser él mismo: +1d4 a la próxima salvación de esa
 * enfermedad. Sólo si el paciente la tiene y no lleva ya uno; si no, avisa y no se gasta. La bandera la pone el DM
 * (el paciente puede ser de otro jugador); el objeto se gasta después, para no perderlo si algo falla.
 */
export async function applyRemedy(item, patient) {
  const giver = item?.actor;
  const key = remedyOf(item);
  if (!giver || !key || !patient) return null;
  if (giver.isOwner === false) throw new Error(loc("Errors.notOwner"));
  checkRemedy(patient, key);
  await asGM("remedyApply", { actorId: patient.id, key, giverId: giver.id });
  const qty = Number(item.system?.quantity) || 1;
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();
  const self = giver.id === patient.id;
  const data = { name: patient.name, giver: giver.name, disease: loc(`Save.${key}`) };
  await postCard(card({
    icon: "fa-solid fa-prescription-bottle-medical", kind: "remedy", tone: "good",
    title: item.name,
    body: `<p>${esc(loc(self ? "Remedy.Taken" : "Remedy.Given", data))}</p>`
  }), { speaker: { alias: giver.name } });
  return key;
}

/** Tomar (o dar al objetivo marcado) un remedio desde la hoja. */
export const takeRemedy = (item) => applyRemedy(item, remedyTarget(item));

/** Se puede dar ese remedio a ese paciente? (lanza el aviso si no). */
function checkRemedy(patient, key) {
  const data = { name: patient.name, disease: loc(`Save.${key}`) };
  if (!diseasesOf(patient).includes(key)) throw new Error(loc("Remedy.NotSick", data));
  if (patient.getFlag?.(MODULE_ID, `remedy.${key}`)) throw new Error(loc("Remedy.Already", data));
}

/** Lado del DM: pone el remedio al paciente (lo pide quien lleva al que lo da). */
async function onRemedyRequest({ actorId, key, giverId }, from) {
  const patient = game.actors.get(actorId);
  const user = game.users?.get?.(from);
  if (user && !user.isGM && !game.actors.get(giverId)?.testUserPermission?.(user, "OWNER")) throw new Error(loc("Errors.notOwner"));
  if (!patient || !REMEDIES[key]) throw new Error(loc("Errors.notOwner"));
  checkRemedy(patient, key);
  await patient.setFlag(MODULE_ID, `remedy.${key}`, true);
  return true;
}

/** Desde la clínica de HG: el sanador da al paciente uno de sus remedios contra esa enfermedad. */
async function giveFromClinic(patient, key, { healer } = {}) {
  const item = remedyItemOf(healer, key);
  if (!item) throw new Error(loc("Remedy.NoneLeft", { name: healer?.name ?? "—", disease: loc(`Save.${key}`) }));
  return applyRemedy(item, patient);
}

/** «Usar» un remedio desde la hoja (o un HUD): se intercepta en vez de la actividad de dnd5e. */
export function onPreUseRemedy(activity) {
  const item = activity?.item;
  if (!remedyOf(item) || !item.actor) return undefined;
  takeRemedy(item).catch(err => ui.notifications?.warn?.(err.message));
  return false;
}

export function initDiseaseCare() {
  register("hgTreat", onTreatRequest);
  register("remedyApply", onRemedyRequest);
  Hooks.on("dnd5e.preUseActivity", onPreUseRemedy);
  Hooks.once("ready", () => {
    try { registerWithHG(); } catch (err) { console.warn(`${MODULE_ID} | Heridas Graves`, err); }
  });
}


