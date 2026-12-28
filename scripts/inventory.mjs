/**
 * Traspaso entre los inventarios del grupo y la reserva de la expedición.
 *
 * Conversiones:
 *  · Raciones: 1 ración = 1 día de comida (las libras de comida que pida la regla, 1 por defecto).
 *  · Comida de dnd5e 6.1 («nutritiva»): sus libras. Bebida («hidratante»): 8 libras = 1 galón.
 *  · Odres y cantimploras: ½ galón cada uno. Jarras de agua: 1 galón. Barriles de agua: 40 galones.
 *    Los recipientes se quedan en el inventario, vacíos (y se rellenan al devolver el agua).
 *  · Ungüento repelente: 20 aplicaciones por frasco (o las que le queden, si el objeto lleva usos).
 *  · Bloque de incienso repelente: 1 por bloque (una noche). Recolectores de lluvia y canoas: sólo se cuentan.
 *  · Los objetos mágicos de agua (jarra de agua infinita, jarra alquímica) no se vacían: cuentan solos en la cena.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { SOURCES } from "./provisions.mjs";
import { getRules } from "./settings.mjs";
import { log } from "./state.mjs";
import { getReserve, setReserve } from "./supplies.mjs";
import { carriers, members, party } from "./toa.mjs";
import { WATER_LB } from "./data/supplies.mjs";
import { needsProfile } from "./needs.mjs";
import { SALVE_PER_VIAL, salveApplications } from "./repellent.mjs";
import { findShelterGearDef, gearCapacity, isCanopyHammock, isPitchTinder, isShelterTarp, isTentItem } from "./data/shelter-gear.mjs";

import { expDialog } from "./ui.mjs";
const r2 = (n) => Math.round(n * 100) / 100;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const qtyOf = (item) => Math.max(0, Number(item.system?.quantity) || 0);
const weightOf = (item) => Number(item.system?.weight?.value ?? item.system?.weight) || 0;
const propsOf = (item) => {
  const p = item.system?.properties;
  return p instanceof Set ? p : new Set(Array.isArray(p) ? p : []);
};

const RATION = /\b(raci[oó]n(es)?|rations?)\b/i;
const REPELLENT = /(repelente|repellent)/i;
const INCENSE = /(incienso|incense|bloques?|blocks?)/i;
const FEED = /\b(pienso|forraje|feed|fodder)\b/i;
const CATCHER = /(recolector(es)? de lluvia|rain catchers?)/i;
const CANOE = /\b(canoas?|canoes?)\b/i;
const TINDERBOX = /(yesqueros?|tinderbox(es)?)/i;
const NON_WATER_BARREL = /\b(p[oó]lvora|gunpowder|aceite|oil|cerveza|beer|ale|vino|wine|salaz[oó]n|pickled|pitch|brea|tar)\b/i;
/** Recipientes de agua y lo que caben. */
export const CONTAINERS = Object.freeze([
  { re: /\b(odres?|waterskins?|cantimploras?|canteens?)\b/i, ids: ["waterskin"], gallons: 0.5 },
  { re: /\b(jarras?|c[aá]ntaros?|jugs?|pitchers?)\b.*\b(agua|water)\b/i, ids: [], gallons: 1 },
  { re: /\b(barril(es)?|toneles?|barrels?|casks?)\b/i, ids: ["barrel"], gallons: 40 }
]);

const isMagicWater = (item) => Object.values(SOURCES).some(s => s.kind === "item" && (s.ids.includes(item.system?.identifier ?? "") || s.re.test(item.name ?? "")));
export function containerOf(item) {
  if (!item || isMagicWater(item)) return null;
  const name = item.name ?? "", id = item.system?.identifier ?? "";
  if (NON_WATER_BARREL.test(name) && !/\b(agua|water)\b/i.test(name)) return null;
  return CONTAINERS.find(c => c.ids.includes(id) || c.re.test(name)) ?? null;
}

/** Recipientes de agua detectados en los inventarios del grupo. */
export function partyContainers() {
  const list = [];
  for (const actor of carriers()) {
    for (const item of actor.items ?? []) {
      const box = containerOf(item);
      if (!box) continue;
      const qty = qtyOf(item);
      if (!qty) continue;
      list.push({
        actorId: actor.id, actorName: actor.name, itemId: item.id, itemName: item.name,
        qty, gallons: box.gallons, totalGallons: r2(qty * box.gallons),
        emptied: !!item.getFlag?.(MODULE_ID, "emptied")
      });
    }
  }
  return list;
}

/** Galones que caben en los odres comprados en el mostrador (van con la reserva, no en una ficha). */
export const boughtSkins = () => Math.max(0, Number(party()?.getFlag?.(MODULE_ID, "skins")) || 0);

/** Capacidad total de agua en galones según los recipientes del grupo. */
export function waterCapacity() {
  const carried = r2(partyContainers().reduce((sum, c) => sum + c.totalGallons, 0) + gearCapacity(members()));
  // Sin ningún recipiente en las fichas no se lleva la cuenta, y los odres del mostrador no la empiezan.
  return carried > 0 ? r2(carried + boughtSkins()) : 0;
}
const isRation = (item) => item.system?.identifier === "rations" || RATION.test(item.name ?? "");

/**
 * Qué se puede pasar a la reserva, objeto a objeto, con su conversión.
 * @returns {{rows: {actorId: string, actorName: string, itemId: string, itemName: string, kind: string, qty: number, amount: number, unit: string, action: "move"|"empty"|"count", rule: string}[], totals: object}}
 */
export function scanInventories() {
  const rules = getRules();
  const rows = [];
  for (const actor of carriers()) {
    for (const item of actor.items ?? []) {
      const q = qtyOf(item);
      if (!q) continue;
      // Las bebidas, el tabaco y los recuerdos de las posadas no son provisiones; lo de comer, sí.
      const inn = item.flags?.[MODULE_ID]?.innFare;
      if (inn && !["rations", "dried", "groundnuts"].includes(inn)) continue;
      if (item.flags?.[MODULE_ID]?.burden) continue;
      const base = { actorId: actor.id, actorName: actor.name, itemId: item.id, itemName: item.name, qty: q };
      if (CATCHER.test(item.name ?? "")) { rows.push({ ...base, kind: "catchers", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.count") }); continue; }
      if (isShelterTarp(item)) { rows.push({ ...base, kind: "shelterTarp", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.shelterTarp") }); continue; }
      if (isCanopyHammock(item)) { rows.push({ ...base, kind: "shelterHammock", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.shelterHammock") }); continue; }
      if (isPitchTinder(item)) { rows.push({ ...base, kind: "pitchTinder", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.pitchTinder") }); continue; }
      if (isTentItem(item)) { rows.push({ ...base, kind: "tent", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.tent") }); continue; }
      const expDef = findShelterGearDef(item);
      if (expDef) { rows.push({ ...base, kind: `gear:${expDef.key}`, amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.expeditionGear", { cost: expDef.cost }) }); continue; }
      if (CANOE.test(item.name ?? "")) { rows.push({ ...base, kind: "canoes", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.count") }); continue; }
      if (TINDERBOX.test(item.name ?? "")) { rows.push({ ...base, kind: "tinderbox", amount: q, unit: "", action: "move", rule: loc("Transfer.Rule.tinderbox") }); continue; }
      if (FEED.test(item.name ?? "")) { rows.push({ ...base, kind: "feed", amount: r2(q * (weightOf(item) || 10)), unit: "lb", action: "move", rule: loc("Transfer.Rule.feed") }); continue; }
      if (isRation(item)) { rows.push({ ...base, kind: "food", amount: r2(q * rules.food), unit: "lb", action: "move", rule: loc("Transfer.Rule.ration", { n: rules.food }) }); continue; }
      if (REPELLENT.test(item.name ?? "")) {
        if (INCENSE.test(item.name ?? "")) rows.push({ ...base, kind: "incense", amount: q, unit: "", action: "move", rule: loc("Transfer.Rule.incense") });
        else rows.push({ ...base, kind: "repellent", amount: salveApplications(item, q), unit: "", action: "move", rule: loc("Transfer.Rule.repellent", { n: SALVE_PER_VIAL }) });
        continue;
      }
      const box = containerOf(item);
      if (box) {
        if (item.getFlag?.(MODULE_ID, "emptied")) continue;
        rows.push({ ...base, kind: "water", amount: r2(q * box.gallons), unit: "gal", action: "empty", rule: loc("Transfer.Rule.container", { n: box.gallons }) });
        continue;
      }
      if (item.type === "consumable" && item.system?.type?.value === "food") {
        const props = propsOf(item), w = weightOf(item) || 1;
        if (props.has("hydrating") && !props.has("nutritious")) rows.push({ ...base, kind: "water", amount: r2(q * w / 8), unit: "gal", action: "move", rule: loc("Transfer.Rule.drink") });
        else rows.push({ ...base, kind: "food", amount: r2(q * w), unit: "lb", action: "move", rule: loc("Transfer.Rule.food") });
      }
    }
  }
  return { rows, totals: totalsOf(rows) };
}

function totalsOf(rows) {
  const t = { food: 0, water: 0, raw: 0, feed: 0, repellent: 0, incense: 0, catchers: 0, canoes: 0, tinderbox: 0 };
  for (const r of rows) {
    const k = r.kind === "water" && r.waterKind === "raw" ? "raw" : r.kind;
    t[k] = r2((t[k] ?? 0) + r.amount);
  }
  return t;
}

/**
 * Vacía o llena un recipiente. El agua que sale ya pesa en la reserva: el recipiente deja de pesarla (un odre de 5 libras se queda en 1) y al
 * llenarlo vuelve a lo de antes. Si en la ficha pesa menos que su agua, es que ya se contaba vacío y no se toca.
 */
async function setEmptied(item, on) {
  const now = Number(item.system?.weight?.value) || 0, full = item.getFlag?.(MODULE_ID, "fullWeight"), water = (containerOf(item)?.gallons ?? 0) * WATER_LB;
  const next = !on ? full ?? null : (item.system?.weight?.units ?? "lb") === "lb" && now > water ? r2(now - water) : null;
  if (next === null) return item.setFlag(MODULE_ID, "emptied", on);
  return item.update({ [`flags.${MODULE_ID}.emptied`]: on, [`flags.${MODULE_ID}.fullWeight`]: on ? now : null, "system.weight.value": next });
}

/** Pasa a la reserva las filas elegidas: la comida y el repelente salen del inventario; los recipientes quedan vacíos. */
export async function applyTransfer(rows) {
  const done = [];
  for (const row of rows) {
    const actor = game.actors.get(row.actorId), item = actor?.items?.get?.(row.itemId);
    if (!item) continue;
    if (row.action === "move") await actor.deleteEmbeddedDocuments("Item", [item.id]);
    else if (row.action === "empty") await setEmptied(item, true);
    done.push(row);
  }
  const totals = totalsOf(done);
  const r = getReserve();
  await setReserve({ ...r, food: r.food + totals.food, water: r.water + totals.water, raw: r.raw + totals.raw, repellent: r.repellent + totals.repellent,
    incense: r.incense + totals.incense, feed: r.feed + totals.feed, catchers: Math.max(r.catchers, totals.catchers), canoes: Math.max(r.canoes, totals.canoes), tinderbox: (r.tinderbox ?? 0) + totals.tinderbox });
  await log("reserve", loc("Reserve.Loaded", { food: totals.food, water: totals.water, repellent: totals.repellent, incense: totals.incense })
    + (totals.raw ? ` ${loc("Reserve.LoadedRaw", { n: totals.raw })}` : "")
    + (totals.feed ? ` ${loc("Feed.Loaded", { n: totals.feed })}` : ""));
  return { rows: done, totals };
}

/* -------------------------------------------- */
/*  Devolver                                    */
/* -------------------------------------------- */

/**
 * Cómo se repartiría la reserva en los inventarios: raciones a partes iguales entre quienes comen (lo que sobra,
 * a los primeros) y agua en sus recipientes vacíos.
 */
export function planReturn() {
  const rules = getRules();
  const r = getReserve();
  const eaters = members().filter(a => needsProfile(a).food);
  const rations = Math.floor(r.food / (rules.food || 1));
  const food = eaters.map((a, i) => ({ actorId: a.id, actorName: a.name, rations: Math.floor(rations / eaters.length) + (i < rations % eaters.length ? 1 : 0) }))
    .filter(x => x.rations > 0);
  let left = r.water;
  const water = [];
  for (const actor of carriers()) {
    for (const item of actor.items ?? []) {
      if (left <= 1e-9) break;
      const box = containerOf(item);
      if (!box || !item.getFlag?.(MODULE_ID, "emptied")) continue;
      const maxGal = r2(qtyOf(item) * box.gallons);
      const gallons = r2(Math.min(maxGal, left));
      if (gallons <= 1e-9) continue;
      water.push({ actorId: actor.id, actorName: actor.name, itemId: item.id, itemName: item.name, gallons, partial: gallons < maxGal - 1e-9 });
      left = r2(left - gallons);
    }
  }
  const usedFood = food.reduce((n, x) => n + x.rations, 0) * (rules.food || 1);
  return { food, water, leftFood: r2(r.food - usedFood), leftWater: left };
}

async function giveRations(actor, n) {
  const have = [...(actor.items ?? [])].find(isRation);
  if (have) return have.update({ "system.quantity": qtyOf(have) + n });
  return actor.createEmbeddedDocuments("Item", [{
    name: loc("Transfer.RationName"), type: "consumable", img: "icons/consumables/food/bowl-stew-tofu-potato-red.webp",
    system: { identifier: "rations", quantity: n, weight: { value: 2, units: "lb" }, type: { value: "food" }, price: { value: 5, denomination: "sp" },
      description: { value: `<p>${esc(loc("Transfer.RationHint"))}</p>` } }
  }]);
}

/** Reparte la reserva en los inventarios según `plan` y la descuenta. */
export async function applyReturn(plan = planReturn()) {
  const rules = getRules();
  for (const x of plan.food) { const a = game.actors.get(x.actorId); if (a) await giveRations(a, x.rations); }
  for (const x of plan.water) { const it = game.actors.get(x.actorId)?.items?.get?.(x.itemId); if (it) await setEmptied(it, false); }
  const r = getReserve();
  const food = plan.food.reduce((n, x) => n + x.rations, 0) * (rules.food || 1);
  const water = plan.water.reduce((n, x) => n + x.gallons, 0);
  await setReserve({ ...r, food: r.food - food, water: r.water - water });
  await log("reserve", loc("Transfer.Returned", { food, water: r2(water) }));
  return { food, water };
}

/* -------------------------------------------- */
/*  Diálogos                                    */
/* -------------------------------------------- */

const unitText = (row) => (row.unit ? `${row.amount} ${row.unit}` : String(row.amount));

/** Diálogo «Cargar desde los inventarios»: lista con la conversión de cada cosa; se carga lo marcado. */
export async function transferDialog() {
  const scan = scanInventories();
  if (!scan.rows.length) { ui.notifications.info(loc("Transfer.Nothing")); return null; }
  const rows = scan.rows.map((r, i) => {
    const waterChoice = r.action === "empty"
      ? ` <select name="waterKind-${i}" class="exp-transfer-water"><option value="water">${esc(loc("Transfer.WaterClean"))}</option><option value="raw">${esc(loc("Transfer.WaterDirty"))}</option></select>`
      : "";
    return `<tr><td><input type="checkbox" name="row" value="${i}" checked></td><td>${esc(r.actorName)}</td>`
      + `<td>${esc(r.itemName)} ×${r.qty}</td><td><i class="${KIND_ICONS[r.kind]}"></i> ${esc(unitText(r))}${waterChoice}</td><td class="exp-muted">${esc(r.rule)}</td></tr>`;
  }).join("");
  const t = scan.totals;
  const content = `<table class="exp-transfer"><thead><tr><th></th><th>${esc(loc("Transfer.Who"))}</th><th>${esc(loc("Transfer.Item"))}</th>`
    + `<th>${esc(loc("Transfer.Gives"))}</th><th>${esc(loc("Transfer.Rule.Title"))}</th></tr></thead><tbody>${rows}</tbody></table>`
    + `<p class="exp-hint">${esc(loc("Transfer.Totals", t))}</p>`;
  const picked = await expDialog("wait", {
    title: loc("Transfer.Title"), icon: "fa-solid fa-boxes-packing", width: 660, lead: loc("Transfer.Hint"), content, rejectClose: false,
    buttons: [
      { action: "load", label: loc("Transfer.Load"), icon: "fa-solid fa-check", default: true,
        callback: (ev, button) => [...button.form.querySelectorAll("input[name=row]:checked")].map(x => {
          const idx = Number(x.value);
          const sel = button.form.querySelector(`select[name="waterKind-${idx}"]`);
          return { idx, waterKind: sel?.value || "water" };
        }) },
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark" }
    ]
  });
  if (!Array.isArray(picked) || !picked.length) return null;
  const done = await applyTransfer(picked.map(p => ({ ...scan.rows[p.idx], waterKind: p.waterKind })));
  const rawNote = done.totals.raw ? `<p>${esc(loc("Reserve.LoadedRaw", { n: done.totals.raw }))}</p>` : "";
  await postCard(card({ icon: "fa-solid fa-boxes-packing", kind: "reserve", title: loc("Transfer.Title"), body: `<p>${esc(loc("Transfer.Totals", done.totals))}</p>${rawNote}` }), { gmOnly: true, flags: { kind: "reserve" } });
  return done;
}

/** Diálogo «Devolver a los inventarios». */
export async function returnDialog() {
  const plan = planReturn();
  if (!plan.food.length && !plan.water.length) { ui.notifications.info(loc("Transfer.NothingBack")); return null; }
  const lines = [...plan.food.map(x => `<li>${esc(loc("Transfer.BackFood", { name: x.actorName, n: x.rations }))}</li>`),
    ...plan.water.map(x => `<li>${esc(loc("Transfer.BackWater", { name: x.actorName, item: x.itemName, n: x.gallons }))}${x.partial ? ` <small class="exp-muted">(${esc(loc("Transfer.BackPartial"))})</small>` : ""}</li>`)].join("");
  const ok = await expDialog("confirm", {
    title: loc("Transfer.BackTitle"), icon: "fa-solid fa-people-carry-box",
    lead: loc("Transfer.BackHint"), content: `<ul>${lines}</ul><p class="exp-hint">${esc(loc("Transfer.BackLeft", { food: plan.leftFood, water: plan.leftWater }))}</p>`,
    rejectClose: false
  });
  return ok ? applyReturn(plan) : null;
}

const KIND_ICONS = { food: "fa-solid fa-drumstick-bite", water: "fa-solid fa-droplet", repellent: "fa-solid fa-spray-can", incense: "fa-solid fa-fire-flame-curved", feed: "fa-solid fa-wheat-awn", catchers: "fa-solid fa-umbrella", canoes: "fa-solid fa-sailboat", tinderbox: "fa-solid fa-fire-burner" };
