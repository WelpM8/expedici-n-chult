/**
 * Reserva común del grupo: agua (potable y sin hervir), comida, repelente, recolectores de lluvia y canoas.
 * Se guarda en el actor Grupo. Necesidades de agua y comida de cada miembro.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { PANEL_SECTIONS } from "./apps/panel.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { getRules } from "./settings.mjs";
import { log } from "./state.mjs";
import { members, party } from "./toa.mjs";
import { weatherEffects } from "./weather.mjs";
import { needsProfile } from "./needs.mjs";
import { applyTransfer, returnDialog, scanInventories, transferDialog } from "./inventory.mjs";

export const RESERVE_KEYS = Object.freeze(["water", "raw", "food", "feed", "repellent", "incense", "catchers", "canoes", "tinderbox"]);
const ICONS = { water: "fa-solid fa-droplet", raw: "fa-solid fa-bacteria", food: "fa-solid fa-drumstick-bite", feed: "fa-solid fa-wheat-awn", repellent: "fa-solid fa-spray-can", incense: "fa-solid fa-fire-flame-curved", catchers: "fa-solid fa-umbrella", canoes: "fa-solid fa-sailboat", tinderbox: "fa-solid fa-fire-burner" };
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const round = (n) => Math.round(n * 100) / 100;

/** Reserva actual. */
export function getReserve() {
  const stored = party()?.getFlag(MODULE_ID, "reserve") ?? {};
  return Object.fromEntries(RESERVE_KEYS.map(k => [k, Math.max(0, Number(stored[k]) || 0)]));
}

/** Guarda la reserva entera (solo el DM). */
export async function setReserve(reserve) {
  const p = party();
  if (!p || !game.user.isGM) return null;
  const clean = Object.fromEntries(RESERVE_KEYS.map(k => [k, round(Math.max(0, Number(reserve[k]) || 0))]));
  await p.setFlag(MODULE_ID, "reserve", clean);
  return clean;
}

/** Suma o resta a la reserva (nunca por debajo de 0). */
export async function changeReserve(delta, reason = null) {
  const r = getReserve();
  for (const [k, v] of Object.entries(delta)) if (k in r) r[k] = r[k] + (Number(v) || 0);
  const out = await setReserve(r);
  if (reason) await log("reserve", reason);
  return out;
}

/** ¿Este actor no come ni bebe? (no-muertos, constructos, forjados, anillo de sustento… o el DJ lo ha dicho). */
export function hasNoNeeds(actor) {
  const p = needsProfile(actor);
  return !p.food && !p.water;
}

/** ¿Es un animal del grupo (bestia PNJ: montura, mascota, dinosaurio)? Come pienso. */
export const isAnimal = (actor) => actor?.type === "npc" && actor?.system?.details?.type?.value === "beast";

/**
 * Agua (galones) y comida (libras) que necesita hoy un miembro, o null si no las necesita.
 * Personajes y humanoides: el agua del clima (2, 3 o 4) y 1 libra (×tamaño si es Grande o mayor).
 * Bestias: la tabla de tamaños para las dos cosas.
 */
export function needsFor(actor, weather, rules = getRules()) {
  if (!actor) return null;
  const p = needsProfile(actor);
  if (!p.food && !p.water) return null;
  const size = actor.system?.traits?.size ?? "med";
  const mult = rules.sizes[size] ?? 1;
  const type = actor.system?.details?.type?.value;
  let need;
  if (isAnimal(actor)) need = { water: mult, food: rules.food * mult };
  else {
    const water = weatherEffects(weather ?? {}, rules).waterNeed;
    const big = mult > 1 ? mult : 1;
    need = { water: water * big, food: rules.food * big };
  }
  return { water: p.water ? need.water : 0, food: p.food ? need.food : 0 };
}

/* -------------------------------------------- */
/*  Cargar desde los inventarios                */
/* -------------------------------------------- */

/**
 * Pasa a la reserva todo lo que se puede de los inventarios (sin preguntar). Las conversiones están en
 * `inventory.mjs`; el panel abre antes la lista para elegir.
 */
export async function loadFromInventories() {
  const scan = scanInventories();
  const done = await applyTransfer(scan.rows);
  return { moved: done.rows.filter(r => r.action !== "count").map(r => ({ actor: r.actorName, item: r.itemName, qty: r.qty })), delta: done.totals };
}

/* -------------------------------------------- */
/*  Sección del panel                           */
/* -------------------------------------------- */

function reserveSection() {
  if (!party()) return "";
  const r = getReserve();
  const stock = (k) => `<div class="exp-stock" data-tooltip="${esc(loc(`Reserve.Hint.${k}`))}"><i class="${ICONS[k]}"></i><span>${esc(loc(`Reserve.${k}`))}</span><strong>${round(r[k])}</strong>`
    + `<button type="button" class="exp-icon" data-action="panelAction" data-key="reserve" data-field="${k}" data-delta="-1" data-tooltip="${esc(loc("Tip.reserveMinus"))}"><i class="fa-solid fa-minus"></i></button>`
    + `<button type="button" class="exp-icon" data-action="panelAction" data-key="reserve" data-field="${k}" data-delta="1" data-tooltip="${esc(loc("Tip.reservePlus"))}"><i class="fa-solid fa-plus"></i></button></div>`;
  return `<fieldset class="exp-plan exp-reserve-box"><legend>${esc(loc("Reserve.Title"))}</legend><div class="exp-reserve">${RESERVE_KEYS.map(stock).join("")}</div>`
    + `<div class="exp-actions exp-load-row"><button type="button" class="exp-btn exp-load" data-action="panelAction" data-key="loadInventories" data-tooltip="${esc(loc("Tip.load"))}"><i class="fa-solid fa-boxes-packing"></i> ${esc(loc("Reserve.Load"))}</button>`
    + `<button type="button" class="exp-btn exp-load" data-action="panelAction" data-key="returnInventories" data-tooltip="${esc(loc("Transfer.BackHint"))}"><i class="fa-solid fa-people-carry-box"></i> ${esc(loc("Transfer.BackTitle"))}</button></div></fieldset>`;
}

/** Engancha la reserva al panel. */
export function registerSupplies() {
  if (!PANEL_SECTIONS.includes(reserveSection)) PANEL_SECTIONS.push(reserveSection);
  Hooks.on(`${MODULE_ID}.panelAction`, async (key, target, event) => {
    if (key === "reserve") {
      const step = (Number(target.dataset.delta) || 0) * (event?.shiftKey ? 5 : 1);
      await changeReserve({ [target.dataset.field]: step });
    } else if (key === "loadInventories") await transferDialog();
    else if (key === "returnInventories") await returnDialog();
  });
}

/** Pide al DM sumar agua (limpia o sucia) a la reserva al llenar un barril o recipiente. */
export function fillWater({ gallons, kind = "water", containerName = null, actorId = null } = {}) {
  return asGM("fillWater", { gallons, kind, containerName, actorId });
}

async function fillWaterImpl({ gallons, kind = "water", containerName = null, actorId = null } = {}) {
  const g = round(Math.max(0, Number(gallons) || 0));
  if (!g) return null;
  const field = kind === "raw" ? "raw" : "water";
  const who = game.actors.get(actorId)?.name || loc("Camp.FillWaterParty");
  const item = containerName || loc("Camp.FillWaterGeneric");
  const kindLabel = loc(field === "raw" ? "Camp.WaterDirty" : "Camp.WaterClean");
  const msg = loc("Camp.FillWaterLog", { who, item, n: g, kind: kindLabel });
  const out = await changeReserve({ [field]: g }, msg);
  await postCard(card({ icon: "fa-solid fa-fill-drip", kind: "reserve", title: loc("Camp.FillWaterTitle"), body: `<p>${esc(msg)}</p>` }), { flags: { kind: "reserve" } });
  return out;
}

/** Registra el socket para llenar recipientes desde el campamento. */
export function initSupplies() {
  register("fillWater", async (payload, from) => {
    const user = game.users.get(from);
    if (!user) throw new Error(loc("Errors.notOwner"));
    if (payload?.actorId) {
      const actor = game.actors.get(payload.actorId);
      if (actor && !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    }
    if (!isAuthority()) return null;
    return fillWaterImpl(payload);
  });
}
