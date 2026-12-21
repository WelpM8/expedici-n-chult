/**
 * Repelente de insectos, con las dos formas que se venden en Puerto Nyanzaru:
 *  · Ungüento (frasco de 20 aplicaciones; 1 aplicación protege 24 horas): se lo ponen al empezar el día y es lo que
 *    protege del mal de los temblores.
 *  · Bloque de incienso (arde 8 horas y protege 20 pies a la redonda): se enciende al acampar; con la regla de la casa
 *    `incenseRest`, sin él no hay descanso largo.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { getSetting } from "./settings.mjs";
import { getState, log, updateState } from "./state.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { getDay, members } from "./toa.mjs";
import { needsProfile } from "./needs.mjs";
import { DAWN_STEPS_EXTRA } from "./day.mjs";

import { expDialog } from "./ui.mjs";
/** Aplicaciones de un frasco de ungüento cuando el objeto no lleva la cuenta. */
export const SALVE_PER_VIAL = 20;

/**
 * Aplicaciones de ungüento de un objeto: si lleva usos, los que le quedan al frasco empezado más los llenos;
 * si no, 20 por frasco.
 */
export function salveApplications(item, qty = Number(item?.system?.quantity) || 0) {
  const q = Math.max(0, Number(qty) || 0);
  if (!q) return 0;
  const max = Number(item?.system?.uses?.max) || 0;
  if (max > 0) {
    const spent = Math.min(max, Math.max(0, Number(item.system.uses.spent) || 0));
    return (q - 1) * max + (max - spent);
  }
  return q * SALVE_PER_VIAL;
}

/* -------------------------------------------- */
/*  Efectos                                     */
/* -------------------------------------------- */


const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const IMG = { salve: "icons/consumables/potions/bottle-round-corked-green.webp", incense: "icons/sundries/lights/candle-unlit-white.webp" };
const namesOf = (ids) => ids.map(id => game.actors.get(id)?.name).filter(Boolean).join(", ");

/** Efecto de repelente («salve» o «incense») de un personaje. */
export const repelEffect = (actor, kind) => [...(actor?.effects ?? [])].find(e => e.flags?.[MODULE_ID]?.repel === kind) ?? null;
export const hasRepel = (actor, kind) => !!repelEffect(actor, kind);

/** Quien puede ponerse ungüento: los miembros que no son inmunes a las enfermedades. */
export const salveCandidates = () => members().filter(a => !needsProfile(a).diseaseImmune);

/** Pone el efecto (sin duración: no sale en el token y lo quita la Expedición al amanecer). */
async function putEffect(actor, kind) {
  if (!actor || hasRepel(actor, kind)) return null;
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc(`Repel.${kind}.Effect`), img: IMG[kind], description: `<p>${loc(`Repel.${kind}.EffectHint`)}</p>`,
    flags: { [MODULE_ID]: { repel: kind, day: getDay() } }
  }]);
  return ef;
}

/** Quita los efectos de repelente de ese tipo. */
export async function clearRepel(kind, actors = members()) {
  for (const actor of actors) {
    const ef = repelEffect(actor, kind);
    if (ef) await actor.deleteEmbeddedDocuments("ActiveEffect", [ef.id]);
  }
}

/* -------------------------------------------- */
/*  Ungüento al empezar el día                  */
/* -------------------------------------------- */

function salveDialog(list, have, already) {
  const left = have === 1 ? loc("Repel.salve.LeftOne") : loc("Repel.salve.Left", { n: have });
  let free = have;
  const rows = list.map(a => {
    const on = already.has(a.id) || (free > 0 && free--);
    return `<label class="exp-check exp-salve-row"><input type="checkbox" name="salve" value="${a.id}"${on ? " checked" : ""}>`
      + `<img src="${esc(a.img)}" alt=""><span>${esc(a.name)}</span>${already.has(a.id) ? `<small class="exp-muted">${esc(loc("Repel.salve.Already"))}</small>` : ""}</label>`;
  }).join("");
  const short = list.length - already.size - have;
  const content = `<p class="exp-hint"><i class="fa-solid fa-spray-can"></i> ${esc(left)}</p>`
    + `<div class="exp-salve-list">${rows}</div>`
    + (short > 0 ? `<p class="exp-warn">${esc(loc("Repel.salve.Short", { n: short }))}</p>` : "");
  return expDialog("wait", {
    title: loc("Repel.salve.Title"), icon: "fa-solid fa-spray-can", width: 460, lead: loc("Repel.salve.Intro"), content, rejectClose: false,
    buttons: [
      { action: "apply", label: loc("Repel.salve.Apply"), icon: "fa-solid fa-check", default: true,
        callback: (ev, button) => [...button.form.querySelectorAll("input[name=salve]:checked")].map(i => i.value) },
      { action: "cancel", label: loc("Repel.salve.NotYet"), icon: "fa-solid fa-xmark" }
    ]
  });
}

/**
 * Al empezar el día: quién se pone ungüento. Si hay ungüento en la reserva pregunta siempre (también en el modo
 * automático; con `ask: false`, se lo ponen los primeros que alcance la reserva). Gasta 1 aplicación por personaje (no a quien ya lo lleva puesto hoy) y pone el
 * efecto «Ungüento repelente».
 * @returns {Promise<string[]|null>} quiénes lo llevan, o null si el DM cerró la ventana (no se empieza el día)
 */
export async function startOfDaySalve({ ask = true } = {}) {
  const list = salveCandidates();
  const already = new Set(list.filter(a => hasRepel(a, "salve")).map(a => a.id));
  const have = Math.max(0, Math.floor(getReserve().repellent));
  const auto = () => [...already, ...list.filter(a => !already.has(a.id)).slice(0, have).map(a => a.id)];
  let ids;
  // Sin ungüento en la reserva: no hay nada que elegir, pero el DJ lo sabe (hoy nadie más va protegido).
  if (list.length && have <= 0 && already.size < list.length) ui.notifications?.warn?.(loc("Repel.salve.NoneLeft"));
  if (!list.length || (have <= 0 && !already.size)) ids = [...already];
  else if (!ask) ids = auto();
  else {
    const answer = await salveDialog(list, have, already);
    if (answer == null || answer === "cancel") return null;
    ids = Array.isArray(answer) ? answer : auto();
  }
  // En el orden del grupo, sin repetir, y sólo los que alcance la reserva.
  const wanted = list.filter(a => ids.includes(a.id));
  const fresh = wanted.filter(a => !already.has(a.id));
  if (fresh.length > have) ui.notifications?.warn(loc("Repel.salve.TooMany", { n: have }));
  const applied = [...wanted.filter(a => already.has(a.id)), ...fresh.slice(0, have)];
  const paid = Math.min(fresh.length, have);
  if (paid) await changeReserve({ repellent: -paid });
  for (const a of applied) await putEffect(a, "salve");
  const ordered = list.filter(a => applied.includes(a)).map(a => a.id);
  await updateState({ repel: { asked: true, salve: ordered } });
  const missing = list.filter(a => !ordered.includes(a.id)).map(a => a.id);
  await log("repel", ordered.length
    ? loc("Repel.salve.Log", { names: namesOf(ordered) }) + (missing.length ? ` ${loc("Repel.salve.LogMissing", { names: namesOf(missing) })}` : "")
    : loc("Repel.salve.LogNone"));
  return ordered;
}

/* -------------------------------------------- */
/*  Incienso al acampar                         */
/* -------------------------------------------- */

/** Regla de la casa: sin incienso encendido no hay descanso largo. */
export const incenseRule = () => !!getSetting("incenseRest");

/**
 * ¿Hay descanso largo esta noche? Con la regla de la casa, sólo si se encendió incienso. Una noche que empezó con una
 * versión anterior del módulo (sin decidir el incienso) sí descansa.
 */
export const canLongRest = (s = getState()) => !incenseRule() || s.incense !== false;

/** ¿Van a encender un bloque esta noche? (por defecto, sí si quedan). */
export const wantsIncense = (s = getState()) => (s.camp?.incense ?? null) ?? (getReserve().incense > 0);

/** El DM marca o desmarca la casilla del campamento. */
export async function setIncense(on) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  await updateState({ camp: { incense: !!on } });
}

/**
 * Al resolver el campamento: si quieren y quedan bloques, se enciende uno (cubre todo el campamento), con el efecto
 * «Incienso repelente» para todos.
 * @returns {Promise<{lit: boolean, left: number}>}
 */
export async function burnIncense(s = getState()) {
  const want = s.camp?.incense ?? true;
  const have = getReserve().incense;
  const lit = !!want && have >= 1;
  if (lit) {
    await changeReserve({ incense: -1 });
    for (const actor of members()) await putEffect(actor, "incense");
  }
  await updateState({ incense: lit });
  const left = getReserve().incense;
  await log("repel", lit ? loc("Repel.incense.Log", { n: left }) : loc(want ? "Repel.incense.LogNone" : "Repel.incense.LogOff"));
  return { lit, left };
}

/** Fila de la tarjeta de la cena. */
export function incenseRow(x) {
  const value = x.lit ? loc("Repel.incense.Lit", { n: x.left }) : loc(incenseRule() ? "Repel.incense.NoRest" : "Repel.incense.Unlit");
  return { label: loc("Repel.incense.Row"), value };
}

/** Bloque de la ventana del campamento: casilla para el DM y estado para los jugadores. */
export function incenseCampHTML(s, { gm, open }) {
  const blocks = Math.floor(getReserve().incense);
  const rule = incenseRule();
  if (gm && open) {
    const want = wantsIncense(s) && blocks > 0;
    let note = "";
    if (!blocks) note = `<p class="exp-warn">${esc(loc(rule ? "Repel.incense.NoneLeftRest" : "Repel.incense.NoneLeft"))}</p>`;
    else if (!want && rule) note = `<p class="exp-warn">${esc(loc("Repel.incense.OffRest"))}</p>`;
    return `<div class="exp-incense"><label class="exp-check"><input type="checkbox" data-incense${want ? " checked" : ""}${blocks ? "" : " disabled"}>`
      + ` <i class="fa-solid fa-fire-flame-curved"></i> ${esc(loc("Repel.incense.Light", { n: blocks }))}</label>`
      + `<small class="exp-hint">${esc(loc("Repel.incense.Hint"))}</small>${note}</div>`;
  }
  const lit = s.camp?.resolved ? s.incense === true : wantsIncense(s) && blocks > 0;
  return `<p class="exp-incense-status"><i class="fa-solid fa-fire-flame-curved"></i> ${esc(loc(lit ? "Repel.incense.StatusOn" : (rule ? "Repel.incense.StatusOffRest" : "Repel.incense.StatusOff")))}</p>`;
}

/* -------------------------------------------- */
/*  Amanecer                                    */
/* -------------------------------------------- */

/** Al amanecer (después de las salvaciones): el ungüento y el incienso de ayer ya no protegen. */
async function dawnRepel() {
  await clearRepel("salve");
  await clearRepel("incense");
}

export function initRepellent() {
  if (!DAWN_STEPS_EXTRA.includes(dawnRepel)) DAWN_STEPS_EXTRA.push(dawnRepel);
}
