/**
 * Reserva común del grupo: agua (potable y sin hervir), comida, repelente, recolectores de lluvia y canoas.
 * Se guarda en el actor Grupo. Necesidades de agua y comida de cada miembro.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { PANEL_SECTIONS } from "./apps/panel.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { readRules } from "./settings.mjs";
import { log } from "./state.mjs";
import { getState } from "./state.mjs";
import { activePotions, potionSpec } from "./data/potions.mjs";
import { members, party } from "./toa.mjs";
import { xpIconBtn, xpBtn, xpSection } from "./ui.mjs";
import { weatherEffects } from "./weather.mjs";
import { isAnimal, needsProfile } from "./needs.mjs";
import { diseaseThirst } from "./diseases.mjs";
import { hasFlaw } from "./temper.mjs";
import { RATION_LB } from "./data/supplies.mjs";
import { applyTransfer, boughtSkins, pourPlan, stowed, returnDialog, scanInventories, transferDialog } from "./inventory.mjs";

export const RESERVE_KEYS = Object.freeze(["water", "raw", "food", "feed", "repellent", "incense", "catchers", "canoes", "tinderbox"]);
const ICONS = { water: "fa-solid fa-droplet", raw: "fa-solid fa-bacteria", food: "fa-solid fa-drumstick-bite", feed: "fa-solid fa-wheat-awn", repellent: "fa-solid fa-spray-can", incense: "fa-solid fa-fire-flame-curved", catchers: "fa-solid fa-umbrella", canoes: "fa-solid fa-sailboat", tinderbox: "fa-solid fa-fire-burner" };
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const round = (n) => Math.round(n * 100) / 100;

/** Reserva actual. */
export function getReserve() {
  const stored = party()?.getFlag(MODULE_ID, "reserve") ?? {};
  return Object.fromEntries(RESERVE_KEYS.map(k => [k, Math.max(0, Number(stored[k]) || 0)]));
}

/**
 * Libras que pesa la comida de la reserva. Se cuenta por días de comida, pero una ración pesa 2 libras y la carne fresca lo que dice: el peso va
 * aparte, junto a la reserva. Lo guardado antes de la 1.89.0 se toma por raciones.
 */
export function foodLb() {
  const stored = party()?.getFlag(MODULE_ID, "reserve") ?? {}, food = Math.max(0, Number(stored.food) || 0), lb = stored.foodLb;
  if (!food) return 0;
  return Number.isFinite(lb) && lb >= 0 ? lb : round(food / (Number(readRules().food) || 1) * RATION_LB);
}

/**
 * Guarda la reserva entera (solo el DM). Al gastar comida, su peso baja en proporción; la que entra pesa sus libras, o las que diga `added`
 * (las raciones). `exactLb`: el peso tal cual, al volver a una copia.
 */
export async function setReserve(reserve, { foodLb: added = null, exactLb = null } = {}) {
  const p = party();
  if (!p || !game.user.isGM) return null;
  const clean = Object.fromEntries(RESERVE_KEYS.map(k => [k, round(Math.max(0, Number(reserve[k]) || 0))]));
  const had = getReserve().food, lb = foodLb(), more = clean.food - had;
  await p.setFlag(MODULE_ID, "reserve", { ...clean, foodLb: exactLb ?? round(more >= 0 ? lb + (added ?? more) : had > 0 ? lb * clean.food / had : 0) });
  return clean;
}

/** Suma o resta a la reserva (nunca por debajo de 0). */
export async function changeReserve(delta, reason = null, opts = {}) {
  const r = getReserve();
  for (const [k, v] of Object.entries(delta)) if (k in r) r[k] = r[k] + (Number(v) || 0);
  const out = await setReserve(r, opts);
  if (reason) await log("reserve", reason);
  return out;
}

/** ¿Este actor no come ni bebe? (no-muertos, constructos, forjados, anillo de sustento… o el DJ lo ha dicho). */
export function hasNoNeeds(actor) {
  const p = needsProfile(actor);
  return !p.food && !p.water;
}

export { isAnimal };

/**
 * Agua (galones) y comida (libras) que necesita hoy un miembro, o null si no las necesita.
 * Personajes y humanoides: el agua del clima (2, 3 o 4) y 1 libra (×tamaño si es Grande o mayor).
 * Bestias: la tabla de tamaños para las dos cosas.
 */
export function needsFor(actor, weather, rules = readRules()) {
  if (!actor) return null;
  const p = needsProfile(actor);
  if (!p.food && !p.water) return null;
  const size = actor.system?.traits?.size ?? "med";
  const mult = rules.sizes[size] ?? 1;
  let need;
  if (isAnimal(actor)) need = { water: mult, food: rules.food * mult };
  else {
    const water = weatherEffects(weather ?? {}, rules).waterNeed;
    const big = mult > 1 ? mult : 1;
    need = { water: water * big, food: rules.food * big };
  }
  // Fiebre tifoidea, fiebre amarilla…: un galón más.
  need.water += diseaseThirst(actor);
  const accEntry = activePotions(getState(), actor.id)?.acclimate;
  const accPot = accEntry?.key ? potionSpec(accEntry.key) : null;
  // Acaparador (moral individual): come y bebe el doble.
  const greedy = hasFlaw(actor, "hoarder") ? 2 : 1;
  const foodMult = (p.halfNeeds ? 0.5 : 1) * greedy;
  const waterMult = ((p.halfNeeds || accPot?.halfWater) ? 0.5 : 1) * greedy;
  return { water: p.water ? round(need.water * waterMult) : 0, food: p.food ? round(need.food * foodMult) : 0 };
}

/** Días que da la reserva para todo el grupo con el clima de hoy (agua, comida, forraje, repelente). */
export function supplyDays(reserve, weather, rules) {
  let water = 0, food = 0, feed = 0, rep = 0;
  for (const a of members()) {
    const n = needsFor(a, weather, rules);
    if (n) {
      water += n.water;
      if (isAnimal(a)) feed += n.food;
      else food += n.food;
    }
    if (!needsProfile(a).diseaseImmune) rep += 1;
  }
  return {
    water: water > 0 ? Math.floor(reserve.water / water) : null,
    food: food > 0 ? Math.floor(reserve.food / food) : null,
    feed: feed > 0 ? Math.floor((reserve.feed ?? 0) / feed) : null,
    repellent: rep > 0 ? Math.floor((reserve.repellent ?? 0) / rep) : null
  };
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
  return { moved: done.rows.map(r => ({ actor: r.actorName, item: r.itemName, qty: r.qty })), delta: done.totals };
}

/* -------------------------------------------- */
/*  Sección del panel                           */
/* -------------------------------------------- */

/** Tono de un recurso según los días que da: coral si no llega a un día, ámbar si es el último. */
export const daysTone = (d) => (d == null ? "" : d < 1 ? "coral" : d < 2 ? "amber" : "");

/** De quién es cada odre, barril, recolector o canoa que va con la reserva. */
function storedHTML() {
  const list = stowed().map(x => `${x.name}${x.qty > 1 ? ` ×${x.qty}` : ""} (${game.actors.get(x.actorId)?.name ?? loc("Transfer.Gone")})`);
  const skins = Math.round(boughtSkins() * 2); if (skins) list.push(`${loc("Supply.waterskin.Name")}${skins > 1 ? ` ×${skins}` : ""}`);
  return list.length ? `<p class="xp-sub">${esc(loc("Transfer.Stored", { list: list.join(", ") }))}</p>` : "";
}

function reserveSection(s) {
  if (!party()) return "";
  const r = getReserve();
  const days = supplyDays(r, s?.weather ?? {}, readRules());
  const dayTxt = (d) => (d == null ? "" : loc(d < 1 ? "Hud.Less" : d === 1 ? "Hud.Day1" : "Hud.Days", { n: d }));
  const stock = (k) => {
    const tone = daysTone(days[k] ?? null);
    const sub = days[k] != null ? dayTxt(days[k]) : loc(`Reserve.${k}`);
    return `<div class="xp-stock${tone ? ` is-${tone}` : ""}" data-tooltip="${esc(loc(`Reserve.Hint.${k}`))}"><i class="${ICONS[k]}" inert></i>`
      + `<strong>${round(r[k])} <span class="xp-sub">${esc(loc(`Reserve.${k}`))}</span></strong>`
      + `<span class="xp-stock-btns">${xpIconBtn({ action: "panelAction", icon: "fa-solid fa-plus", tip: loc("Tip.reservePlus"), data: { key: "reserve", field: k, delta: 1 } })}`
      + `${xpIconBtn({ action: "panelAction", icon: "fa-solid fa-minus", tip: loc("Tip.reserveMinus"), data: { key: "reserve", field: k, delta: -1 } })}</span>`
      + `<small>${esc(days[k] != null ? sub : "")}</small></div>`;
  };
  return xpSection({
    icon: "fa-solid fa-sack-xmark", title: loc("Reserve.Title"), hint: loc("Reserve.ShiftHint"),
    body: `<div class="xp-stocks">${RESERVE_KEYS.map(stock).join("")}</div>`
      + storedHTML()
      + `<div class="xp-row-btns">${xpBtn({ action: "panelAction", icon: "fa-solid fa-boxes-packing", label: loc("Reserve.Load"), tip: loc("Tip.load"), data: { key: "loadInventories" } })}`
      + `${xpBtn({ action: "panelAction", icon: "fa-solid fa-people-carry-box", label: loc("Transfer.BackTitle"), tip: loc("Transfer.BackIntro"), data: { key: "returnInventories" } })}`
      + `${game.user?.isGM ? xpBtn({ action: "panelAction", icon: "fa-solid fa-tags", label: loc("Prices.Open"), tip: loc("Prices.Sub"), data: { key: "prices" } }) : ""}</div>`
  });
}
reserveSection.panelTab = "supplies";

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
export function fillWater({ gallons, kind = "water", containerName = null, actorId = null, how = null } = {}) {
  return asGM("fillWater", { gallons, kind, containerName, actorId, how });
}

/** `how`: «apart» (solo lo que quepa sin mezclar) o «mix» (toda la que quepa, y la limpia de ese recipiente se estropea). */
async function fillWaterImpl({ gallons, kind = "water", containerName = null, actorId = null, how = null } = {}) {
  const field = kind === "raw" ? "raw" : "water";
  let g = round(Math.max(0, Number(gallons) || 0)), spoiled = 0;
  if (g && how) { const p = pourPlan(field, g); g = how === "mix" && p.mixed ? p.mixed : p.apart; spoiled = how === "mix" ? p.spoiled : 0; }
  if (!g) return null;
  const who = game.actors.get(actorId)?.name || loc("Camp.FillWaterParty");
  const item = containerName || loc("Camp.FillWaterGeneric");
  const kindLabel = loc(field === "raw" ? "Camp.WaterDirty" : "Camp.WaterClean");
  const msg = loc("Camp.FillWaterLog", { who, item, n: g, kind: kindLabel });
  const ruined = spoiled ? loc("Camp.WaterRuined", { n: spoiled }) : "";
  const out = await changeReserve({ water: (field === "water" ? g : 0) - spoiled, raw: (field === "raw" ? g : 0) + spoiled }, [msg, ruined].filter(Boolean).join(" "));
  await postCard(card({ icon: "fa-solid fa-fill-drip", kind: "reserve", title: loc("Camp.FillWaterTitle"), body: `<p>${esc(msg)}</p>${ruined ? `<p>${esc(ruined)}</p>` : ""}` }), { flags: { kind: "reserve" } });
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
