/**
 * Enfermedades en la clínica de Heridas Graves (si está activo): Expedición sigue llevando el contagio, las fases y las
 * salvaciones; HG hace de médico. Se registra como proveedor de afecciones: la clínica las lista, las trata con
 * Medicina por paciente y fabrica los remedios de la selva. Además, los remedios se toman desde la hoja (con o sin HG).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { DISEASES, diseaseStage, diseasesOf, setDiseaseStage } from "./diseases.mjs";
import { MAX_STAGE, isFixedStage } from "./data/diseases.mjs";
import { REMEDIES, REMEDY_ACTIVITY_ID, remedyItemData, remedyOf } from "./data/remedies.mjs";
import { saveContext, saveSpec } from "./saves.mjs";
import { asGM, register } from "./socket.mjs";
import { log } from "./state.mjs";
import { getDay } from "./toa.mjs";
import { hgAfflictions, hgCare } from "./hg-bridge.mjs";

export { REMEDY_ACTIVITY_ID, hgCare };

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const effectOf = (actor, key) => actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === key) ?? null;

/** Enfermedades de un actor, como las muestra la clínica de HG. */
export function afflictionsFor(actor) {
  const ctx = saveContext();
  return diseasesOf(actor).map(key => {
    const staged = !!DISEASES[key].staged;
    const stage = staged ? diseaseStage(actor, key) : 0;
    const dc = saveSpec(DISEASES[key].cure, actor, ctx)?.dc ?? (Number(ctx.rules?.saves?.[key]) || 10);
    return {
      key,
      name: loc(`Save.${key}`),
      img: DISEASES[key].img,
      stage, maxStage: staged ? MAX_STAGE : 0,
      dc,
      since: Number(effectOf(actor, key)?.flags?.[MODULE_ID]?.since) || null,
      summary: esc(staged ? loc(`Disease.Stages.${key}.${stage}`) : loc(`Disease.${key}`)),
      treated: !!actor.getFlag?.(MODULE_ID, `treated.${key}`),
      remedy: !!actor.getFlag?.(MODULE_ID, `remedy.${key}`)
    };
  });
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
    remedies: () => Object.keys(REMEDIES).map(disease => ({ key: REMEDIES[disease].key, data: remedyItemData(disease) }))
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

/**
 * Tomar un remedio (cliente del dueño): +1d4 a la próxima salvación de esa enfermedad. Sólo si la tiene y no lleva ya
 * uno; si no, avisa y no se gasta.
 */
export async function takeRemedy(item) {
  const actor = item?.actor;
  const key = remedyOf(item);
  if (!actor || !key) return null;
  if (actor.isOwner === false) throw new Error(loc("Errors.notOwner"));
  if (!diseasesOf(actor).includes(key)) throw new Error(loc("Remedy.NotSick", { name: actor.name, disease: loc(`Save.${key}`) }));
  if (actor.getFlag?.(MODULE_ID, `remedy.${key}`)) throw new Error(loc("Remedy.Already", { name: actor.name, disease: loc(`Save.${key}`) }));
  await actor.setFlag(MODULE_ID, `remedy.${key}`, true);
  const qty = Number(item.system?.quantity) || 1;
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();
  await postCard(card({
    icon: "fa-solid fa-prescription-bottle-medical", kind: "remedy", tone: "good",
    title: item.name,
    body: `<p>${esc(loc("Remedy.Taken", { name: actor.name, disease: loc(`Save.${key}`) }))}</p>`
  }), { speaker: { alias: actor.name } });
  return key;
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
  Hooks.on("dnd5e.preUseActivity", onPreUseRemedy);
  Hooks.once("ready", () => {
    try { registerWithHG(); } catch (err) { console.warn(`${MODULE_ID} | Heridas Graves`, err); }
  });
}


