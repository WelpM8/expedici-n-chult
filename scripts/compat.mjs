/**
 * Compatibilidad con otros módulos de la mesa: Inspiración Heroica, Afortunado, Midi-QOL, Automated Conditions 5e
 * y Heridas Graves.
 *
 * - Las tiradas que resuelve este módulo (orientación, actividades, salvaciones) se marcan para que Inspiración
 *   Heroica no ofrezca repetirlas luego desde el chat: el resultado ya se aplicó. El aviso de Inspiración Heroica
 *   y el de Afortunado al salir el dado siguen funcionando, porque cambian la tirada antes de que se use.
 * - El mal de los temblores da desventaja en pruebas y ataques: con Midi-QOL lo hacen sus flags; sin Midi, este
 *   módulo la añade en los ganchos de dnd5e (también con Automated Conditions 5e, que suma sus propias ventajas).
 * - Un 20 natural en el campamento da inspiración (regla añadida que se apaga).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { log } from "./state.mjs";

export const IH = "inspiracion-heroica";
export const MIDI = "midi-qol";
export const AC5E = "automated-conditions-5e";
export const HG = "heridas-graves";
export const AF = "afortunado";

/** ¿Está activo el módulo? */
export const active = (id) => !!game.modules?.get?.(id)?.active;
const apiOf = (id) => (active(id) ? game.modules.get(id).api ?? null : null);

/**
 * Tercer argumento de `rollSkill`, `rollSavingThrow`… con la marca para Inspiración Heroica.
 * @param {object} [message]  Configuración del mensaje (p. ej. `{ rollMode, data: { flavor } }`).
 */
export function managedMessage(message = {}) {
  const data = message.data ?? {};
  return { ...message, data: { ...data, flags: { ...(data.flags ?? {}), [IH]: { ...(data.flags?.[IH] ?? {}), managed: MODULE_ID } } } };
}

/**
 * Modo de mensaje de una tirada: en Foundry 14 los nuevos («blind», «gm», «public», «self»); en la 13, los de
 * siempre («blindroll»…), sin tocar CONST.DICE_ROLL_MODES en la 14 (avisa de obsoleto).
 * @param {"blind"|"gm"|"public"|"self"} kind
 */
export function messageMode(kind) {
  if (globalThis.CONFIG?.ChatMessage?.modes?.[kind]) return kind;
  return { blind: "blindroll", gm: "gmroll", public: "publicroll", self: "selfroll" }[kind] ?? "publicroll";
}

/** Dado natural de una tirada de d20 (el que cuenta con ventaja o desventaja). */
export function naturalD20(roll) {
  const die = roll?.dice?.find?.(d => d.faces === 20) ?? null;
  if (!die) return null;
  const n = Number(die.total);
  return Number.isFinite(n) ? n : null;
}

/* -------------------------------------------- */
/*  Inspiración                                 */
/* -------------------------------------------- */

/**
 * Da 1 de inspiración a un personaje: la de Inspiración Heroica si está, si no la de dnd5e.
 * Solo el DM. Devuelve true si la ha dado.
 */
export async function awardInspiration(actor, { reason = "", activity = "" } = {}) {
  if (!actor || actor.type !== "character" || !game.user.isGM) return false;
  const ih = apiOf(IH);
  let given = false;
  if (ih?.add) {
    try { await ih.add(actor, 1, { reason: "expedition" }); given = true; }
    catch (err) { console.warn(`${MODULE_ID} | Inspiración Heroica`, err); }
  } else if (!actor.system?.attributes?.inspiration) {
    await actor.update({ "system.attributes.inspiration": true });
    given = true;
  }
  if (!given) return false;
  const text = loc("Compat.Inspired", { name: actor.name, activity });
  await postCard(card({ icon: "fa-solid fa-star", kind: "inspiration", tone: "good", title: loc("Compat.InspiredTitle"),
    body: `<p>${foundry.utils.escapeHTML(text)}</p>${reason ? `<p class="exp-hint">${foundry.utils.escapeHTML(reason)}</p>` : ""}` }),
  { flags: { kind: "inspiration", actorId: actor.id } });
  await log("inspiration", text);
  return true;
}

/* -------------------------------------------- */
/*  Mal de los temblores sin Midi-QOL           */
/* -------------------------------------------- */

const shivering = (actor) => !!actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === "shivering" && !e.disabled);

function actorOfRoll(config) {
  const s = config?.subject;
  if (s?.documentName === "Actor" || s?.effects) return s;
  return s?.actor ?? s?.item?.actor ?? s?.parent?.actor ?? null;
}

/** Gancho `dnd5e.preRollAbilityCheck` / `dnd5e.preRollAttack`: añade la desventaja del mal de los temblores. */
export function onPreRollShivering(config) {
  try {
    if (active(MIDI)) return;
    const actor = actorOfRoll(config);
    if (!shivering(actor)) return;
    config.disadvantage = true;
    for (const r of config.rolls ?? []) r.options = { ...(r.options ?? {}), disadvantage: true };
  } catch (err) { console.warn(`${MODULE_ID} | mal de los temblores`, err); }
}

export function initCompat() {
  Hooks.on("dnd5e.preRollAbilityCheck", onPreRollShivering);
  Hooks.on("dnd5e.preRollAttack", onPreRollShivering);
}
