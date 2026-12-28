/**
 * Traspaso entre los inventarios del grupo y la reserva de la expedición.
 *
 * Conversiones:
 *  · Raciones: 1 ración = 1 día de comida (las libras de comida que pida la regla, 1 por defecto).
 *  · Comida de dnd5e 6.1 («nutritiva»): sus libras. Bebida («hidratante»): 8 libras = 1 galón.
 *  · Odres y cantimploras: ½ galón cada uno. Jarras de agua: 1 galón. Barriles de agua: 40 galones.
 *  · Los recipientes, los recolectores y las canoas salen de la ficha y se guardan enteros con la reserva (`stowed`): al devolver, vuelve a cada
 *    uno el suyo. Solo se queda, vacío, el recipiente que lleve algo dentro.
 *  · Ungüento repelente: 20 aplicaciones por frasco (o las que le queden, si el objeto lleva usos).
 *  · Bloque de incienso repelente: 1 por bloque (una noche). El equipo de viaje no se mueve: funciona desde la ficha.
 *  · Los objetos mágicos de agua (jarra de agua infinita, jarra alquímica) no se vacían: cuentan solos en la cena.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { SOURCES } from "./provisions.mjs";
import { getRules, getSetting, setSetting } from "./settings.mjs";
import { log } from "./state.mjs";
import { foodLb, getReserve, setReserve } from "./supplies.mjs";
import { carriers, members, party } from "./toa.mjs";
import { RATION_LB, SKIN_LB, WATER_LB } from "./data/supplies.mjs";
import { burdenOn, sharePlan, syncBurden } from "./burden.mjs";
import { isAnimal, needsProfile } from "./needs.mjs";
import { supplyItemData, supplyName } from "./prices.mjs";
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
  for (const x of stowed("water")) list.push({ actorId: x.actorId, actorName: loc("Reserve.Title"), itemId: null, itemName: x.name, qty: x.qty, gallons: x.gallons, totalGallons: r2(x.qty * x.gallons), emptied: true });
  return list;
}

/* ---------- lo que se guarda con la reserva ---------- */

/** Objetos que salieron de una ficha y volverán a ella: `{ id, actorId, kind, name, qty, gallons, lb, data }`. `lb`, lo que pesa todo, vacío. */
export const stowed = (kind = null) => { const l = party()?.getFlag?.(MODULE_ID, "stowed"); return (Array.isArray(l) ? l : []).filter(x => !kind || x.kind === kind); };
const saveStowed = (list) => party().setFlag(MODULE_ID, "stowed", list);
/** Libras de los recipientes que van con la reserva, sin el agua: los guardados y los odres del mostrador. */
export const vesselsLb = () => r2(stowed("water").reduce((n, x) => n + x.lb, 0) + boughtSkins() * SKIN_LB);
/** Desde la 1.89.0 los recolectores y las canoas pasan a la reserva. Antes se quedaban en la ficha y la reserva los contaba también. */
const countsMoved = () => !!party()?.getFlag?.(MODULE_ID, "countsMoved");
const inSheets = (kind) => scanInventories().rows.filter(r => r.kind === kind).reduce((n, r) => n + r.qty, 0);
/** Cuántos hay en la reserva que no estén también en una ficha. */
export const looseCount = (kind, reserve = getReserve()) => Math.max(0, reserve[kind] - (countsMoved() ? 0 : inSheets(kind)));

/** Al comprar agua se rellenan primero los odres vacíos: solo se suman los que de verdad hagan falta. */
export async function keepSkins(bought) {
  const old = boughtSkins(), need = getReserve().water - stowed("water").reduce((n, x) => n + x.qty * x.gallons, 0);
  await party().setFlag(MODULE_ID, "skins", r2(Math.min(old + bought, Math.max(old, need))));
}

/** Da una provisión del módulo: lo que ya lleva igual y sin empezar se amontona. `spent`: usos gastados. */
export async function giveSupply(actor, key, qty, { spent = 0 } = {}) {
  if (!(qty > 0)) return;
  const same = spent ? null : [...(actor.items ?? [])].find(i => i.flags?.[MODULE_ID]?.supply === key && !i.getFlag?.(MODULE_ID, "emptied") && !Number(i.system?.uses?.spent));
  if (same) return void await same.update({ "system.quantity": qtyOf(same) + qty });
  const { _id, ...data } = supplyItemData(key, qty);
  if (spent) data.system.uses.spent = spent;
  await actor.createEmbeddedDocuments("Item", [data]);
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
 * @returns {{rows: {actorId: string, actorName: string, itemId: string, itemName: string, kind: string, qty: number, amount: number, unit: string, action: "move"|"empty"|"stow"|"count", rule: string}[], totals: object}}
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
      if (CATCHER.test(item.name ?? "")) { rows.push({ ...base, kind: "catchers", amount: q, unit: "", action: "stow", rule: loc("Transfer.Rule.kept") }); continue; }
      if (isShelterTarp(item)) { rows.push({ ...base, kind: "shelterTarp", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.shelterTarp") }); continue; }
      if (isCanopyHammock(item)) { rows.push({ ...base, kind: "shelterHammock", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.shelterHammock") }); continue; }
      if (isPitchTinder(item)) { rows.push({ ...base, kind: "pitchTinder", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.pitchTinder") }); continue; }
      if (isTentItem(item)) { rows.push({ ...base, kind: "tent", amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.tent") }); continue; }
      const expDef = findShelterGearDef(item);
      if (expDef) { rows.push({ ...base, kind: `gear:${expDef.key}`, amount: q, unit: "", action: "count", rule: loc("Transfer.Rule.expeditionGear", { cost: expDef.cost }) }); continue; }
      if (CANOE.test(item.name ?? "")) { rows.push({ ...base, kind: "canoes", amount: q, unit: "", action: "stow", rule: loc("Transfer.Rule.kept") }); continue; }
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
        if (item.getFlag?.(MODULE_ID, "emptied")) {
          if (canStow(actor, item)) rows.push({ ...base, kind: "vessel", amount: r2(q * box.gallons), unit: "gal", action: "stow", rule: loc("Transfer.Rule.vessel") });
          continue;
        }
        rows.push({ ...base, kind: "water", amount: r2(q * box.gallons), unit: "gal", action: "empty", rule: loc("Transfer.Rule.boxed", { n: box.gallons }) });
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

/** ¿Se puede llevar entero? No, si dentro hay otras cosas: se quedarían sueltas. */
const canStow = (actor, item) => typeof item.toObject === "function" && !!party() && ![...(actor.items ?? [])].some(i => i.system?.container === item.id);
/** Un objeto listo para guardarlo: con su peso de lleno, y en `lb` lo que pesa sin el agua. */
function pack(actor, item, kind) {
  const data = item.toObject(), box = kind === "water" ? containerOf(item) : null, own = data.flags?.[MODULE_ID] ?? {}, qty = qtyOf(item), now = weightOf(item);
  const full = own.emptied ? own.fullWeight ?? now : now, water = (box?.gallons ?? 0) * WATER_LB, k = (item.system?.weight?.units ?? "lb") === "kg" ? 15 / 6.8 : 1;
  if (own.emptied) { delete own.emptied; delete own.fullWeight; foundry.utils.setProperty(data, "system.weight.value", full); }
  return { id: `${actor.id}.${item.id}`, actorId: actor.id, kind, name: item.name, qty, gallons: box?.gallons ?? 0, lb: r2(qty * (own.emptied ? now * k : full * k > water ? full * k - water : now * k)), data };
}

/**
 * La copia de seguridad del día no devuelve objetos a las fichas. Lo que entra o sale de la reserva por ellos se apunta también en la copia: si no,
 * al volver a ella se perdería lo cargado (o se tendría dos veces lo devuelto). `before`: la reserva y el peso de la comida de antes.
 */
async function alsoInSnapshot(before, lb) {
  const snap = getSetting("snapshot"), now = getReserve(); if (!snap?.reserve) return;
  const reserve = { ...snap.reserve }; for (const k of Object.keys(now)) reserve[k] = r2(Math.max(0, (Number(reserve[k]) || 0) + now[k] - before[k]));
  await setSetting("snapshot", { ...snap, reserve, ...(Number.isFinite(snap.foodLb) ? { foodLb: r2(Math.max(0, snap.foodLb + foodLb() - lb)) } : {}) });
}

/**
 * Pasa a la reserva las filas elegidas: todo sale de la ficha. Lo que se gasta desaparece; los recipientes, recolectores y canoas se guardan con la
 * reserva para poder devolverlos. Se apuntan antes de borrarlos: si algo falla a medias, no se pierde nada.
 */
export async function applyTransfer(rows) {
  const done = [], r = getReserve(), lb0 = foodLb(), base = { catchers: looseCount("catchers", r), canoes: looseCount("canoes", r) }, keep = stowed(), foodWeight = [];
  // Los que ya se gastaron de la reserva no vuelven: no dejan sitio a los que entran ahora.
  for (const kind of ["catchers", "canoes"]) { let n = base[kind]; for (const x of keep.filter(k => k.kind === kind)) { const q = Math.min(x.qty, n); n -= q; if (q <= 0) keep.splice(keep.indexOf(x), 1); else if (q < x.qty) keep.splice(keep.indexOf(x), 1, { ...x, qty: q, lb: r2(x.lb * q / x.qty) }); } }
  const move = async (row) => {
    const actor = game.actors.get(row.actorId), item = actor?.items?.get?.(row.itemId);
    if (!item || row.action === "count") return;
    const kind = row.kind === "vessel" ? "water" : row.kind;
    if (row.action === "stow" || row.action === "empty") {
      if (row.action === "empty" && !canStow(actor, item)) { await setEmptied(item, true); done.push(row); return; }
      if (typeof item.toObject === "function") { const x = pack(actor, item, kind); keep.splice(0, keep.length, ...keep.filter(k => k.id !== x.id), x); await saveStowed([...keep]); }
    }
    const heavy = row.kind === "food" ? qtyOf(item) * weightOf(item) || row.amount : 0;
    await actor.deleteEmbeddedDocuments("Item", [item.id]);
    foodWeight.push(heavy); done.push(row);
  };
  // Un objeto que no se deje no puede dejar sin apuntar los que ya salieron.
  for (const row of rows) try { await move(row); } catch (err) { console.warn(`${MODULE_ID} | ${row.itemName} (${row.actorName}) no ha pasado a la reserva`, err); }
  const totals = totalsOf(done);
  if (party() && !countsMoved()) await party().setFlag(MODULE_ID, "countsMoved", true);
  await setReserve({ ...r, food: r.food + totals.food, water: r.water + totals.water, raw: r.raw + totals.raw, repellent: r.repellent + totals.repellent,
    incense: r.incense + totals.incense, feed: r.feed + totals.feed, catchers: base.catchers + totals.catchers, canoes: base.canoes + totals.canoes, tinderbox: (r.tinderbox ?? 0) + totals.tinderbox },
  { foodLb: foodWeight.reduce((n, x) => n + x, 0) });
  await alsoInSnapshot(r, lb0);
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
  // Lo que se guardó vuelve a su dueño (o al primero del grupo, si ya no está), con el agua que quede.
  const here = carriers(), home = (id) => here.find(a => a.id === id) ?? members()[0], vessels = [];
  for (const x of stowed("water")) {
    const actor = home(x.actorId); if (!actor) continue;
    const gallons = r2(Math.min(x.qty * x.gallons, left)); left = r2(left - gallons);
    vessels.push({ id: x.id, actorId: actor.id, actorName: actor.name, itemName: x.name, qty: x.qty, gallons });
  }
  const drinkers = members().filter(a => needsProfile(a).water), full = drinkers.length ? Math.floor(Math.min(left, boughtSkins()) / 0.5 + 1e-9) : 0;
  const skins = deal(full, drinkers).map(([a, n]) => ({ actorId: a.id, actorName: a.name, n })); left = r2(left - full * 0.5);
  const usedFood = food.reduce((n, x) => n + x.rations, 0) * (rules.food || 1);
  return { food, water, vessels, skins, goods: planGoods(r, home), leftFood: r2(r.food - usedFood), leftWater: left };
}
/** `n` cosas a partes iguales, y lo que sobre, a los primeros: `[[actor, cuántas]]`. */
const deal = (n, list) => list.map((a, i) => [a, Math.floor(n / list.length) + (i < n % list.length ? 1 : 0)]).filter(([, k]) => k > 0);
/** Lo demás de la reserva, en objetos: `[{ key, actorId, actorName, name, n, spent?, id? }]`. Con `id`, es uno guardado y vuelve el mismo. */
function planGoods(r, home) {
  const out = [], folk = members().filter(a => !isAnimal(a)), give = (key, n) => { for (const [a, k] of deal(n, folk)) out.push({ key, actorId: a.id, actorName: a.name, name: supplyName(key), n: k }); };
  for (const kind of ["catchers", "canoes"]) {
    let n = Math.floor(looseCount(kind, r));
    for (const x of stowed(kind)) { const actor = home(x.actorId), k = Math.min(n, x.qty); if (!actor || k <= 0) continue; out.push({ key: kind, id: x.id, actorId: actor.id, actorName: actor.name, name: x.name, n: k }); n -= k; }
    give(kind, n);
  }
  give("tinderbox", Math.floor(r.tinderbox)); give("incense", Math.floor(r.incense)); give("feed", Math.floor(r.feed / 10)); give("repellent", Math.floor(r.repellent / SALVE_PER_VIAL));
  const rest = Math.floor(r.repellent % SALVE_PER_VIAL);
  if (rest && folk.length) out.push({ key: "repellent", actorId: folk[0].id, actorName: folk[0].name, name: supplyName("repellent"), n: 1, spent: SALVE_PER_VIAL - rest });
  return out;
}

/** Vuelve a crear un objeto guardado. De un montón a medio llenar salen dos: los llenos y los vacíos. */
async function unpack(actor, x, { qty = x.qty, gallons = 0 } = {}) {
  const at = (n, empty) => {
    const d = foundry.utils.deepClone(x.data); delete d._id;
    foundry.utils.setProperty(d, "system.quantity", n);
    if (d.system?.container && !actor.items?.get?.(d.system.container)) d.system.container = null;
    if (empty) { const w = Number(d.system?.weight?.value) || 0, water = x.gallons * WATER_LB; foundry.utils.setProperty(d, `flags.${MODULE_ID}`, { ...(d.flags?.[MODULE_ID] ?? {}), emptied: true, fullWeight: w }); if (w > water) d.system.weight.value = r2(w - water); }
    return d;
  };
  const filled = x.gallons ? Math.min(qty, Math.ceil(gallons / x.gallons - 1e-9)) : qty;
  await actor.createEmbeddedDocuments("Item", [...(filled > 0 ? [at(filled, false)] : []), ...(qty - filled > 0 ? [at(qty - filled, true)] : [])]);
}

async function giveRations(actor, n, lb = RATION_LB) {
  const have = [...(actor.items ?? [])].find(i => isRation(i) && Math.abs(weightOf(i) - lb) < 0.05);
  if (have) return have.update({ "system.quantity": qtyOf(have) + n });
  return actor.createEmbeddedDocuments("Item", [{
    name: loc("Transfer.RationName"), type: "consumable", img: "icons/consumables/food/bowl-stew-tofu-potato-red.webp",
    system: { identifier: "rations", quantity: n, weight: { value: lb, units: "lb" }, type: { value: "food" }, price: { value: 5, denomination: "sp" },
      description: { value: `<p>${esc(loc("Transfer.RationHint"))}</p>` } }
  }]);
}

/** Reparte la reserva en los inventarios según `plan` y la descuenta. */
export async function applyReturn(plan = planReturn(), { goods = false } = {}) {
  const rules = getRules(), actorOf = (x) => game.actors.get(x.actorId), kept = new Map(stowed().map(x => [x.id, x]));
  const each = getReserve().food > 0 ? r2(foodLb() / getReserve().food * (rules.food || 1)) : RATION_LB;
  for (const x of plan.food) { const a = actorOf(x); if (a) await giveRations(a, x.rations, each); }
  for (const x of plan.water) { const it = actorOf(x)?.items?.get?.(x.itemId); if (it) await setEmptied(it, false); }
  for (const x of plan.vessels ?? []) { const a = actorOf(x), it = kept.get(x.id); if (!a || !it) continue; await unpack(a, it, { gallons: x.gallons }); kept.delete(x.id); }
  for (const x of plan.skins ?? []) { const a = actorOf(x); if (a) await giveSupply(a, "waterskin", x.n); }
  const r = getReserve(), lb0 = foodLb(), next = { ...r };
  if (goods) {
    if (!countsMoved()) { next.catchers = looseCount("catchers", r); next.canoes = looseCount("canoes", r); await party().setFlag(MODULE_ID, "countsMoved", true); }
    for (const x of plan.goods ?? []) {
      const a = actorOf(x), it = x.id ? kept.get(x.id) : null; if (!a || (x.id && !it)) continue;
      if (it) { await unpack(a, it, { qty: x.n }); kept.delete(x.id); } else await giveSupply(a, x.key, x.n, { spent: x.spent ?? 0 });
      next[x.key] -= x.n * (x.key === "repellent" ? SALVE_PER_VIAL : x.key === "feed" ? 10 : 1) - (x.spent ?? 0);
    }
  }
  if (party() && kept.size !== stowed().length) await saveStowed([...kept.values()]);
  const skins = r2((plan.skins ?? []).reduce((n, x) => n + x.n, 0) * 0.5);
  if (skins) await party().setFlag(MODULE_ID, "skins", r2(Math.max(0, boughtSkins() - skins)));
  const food = plan.food.reduce((n, x) => n + x.rations, 0) * (rules.food || 1);
  const water = r2([...plan.water, ...(plan.vessels ?? [])].reduce((n, x) => n + x.gallons, 0) + skins);
  await setReserve({ ...next, food: r.food - food, water: r.water - water });
  await alsoInSnapshot(r, lb0);
  await log("reserve", loc("Transfer.Returned", { food, water }));
  return { food, water };
}

/* -------------------------------------------- */
/*  Diálogos                                    */
/* -------------------------------------------- */

const unitText = (row) => (row.kind === "vessel" ? "—" : row.unit ? `${row.amount} ${row.unit}` : String(row.amount));

/** Tras cargar o devolver, pone al día lo que lleva cada uno en su ficha y lo cuenta. */
async function sharedOut() {
  if (!burdenOn()) return "";
  await syncBurden();
  const who = sharePlan().people.filter(x => x.lb > 0);
  return who.length ? `<p>${esc(loc("Burden.Split", { list: who.map(x => `${x.actor.name} ${loc("Burden.Lb", { n: Math.round(x.lb) })}`).join(", ") }))}</p>` : "";
}

/** Diálogo «Cargar desde los inventarios»: lista con la conversión de cada cosa; se carga lo marcado. */
export async function transferDialog() {
  const all = scanInventories().rows, scan = { rows: all.filter(r => r.action !== "count") }, stays = all.filter(r => r.action === "count");
  scan.totals = totalsOf(scan.rows);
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
    + `<p class="exp-hint">${esc(loc("Transfer.Totals", t))}</p>`
    + (stays.length ? `<p class="exp-hint">${esc(loc("Transfer.Stays", { list: stays.map(r => `${r.itemName}${r.qty > 1 ? ` ×${r.qty}` : ""} (${r.actorName})`).join(", ") }))}</p>` : "");
  const picked = await expDialog("wait", {
    title: loc("Transfer.Title"), icon: "fa-solid fa-boxes-packing", width: 660, lead: loc("Transfer.Intro"), content, rejectClose: false,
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
  await postCard(card({ icon: "fa-solid fa-boxes-packing", kind: "reserve", title: loc("Transfer.Title"), body: `<p>${esc(loc("Transfer.Totals", done.totals))}</p>${rawNote}${await sharedOut()}` }), { gmOnly: true, flags: { kind: "reserve" } });
  return done;
}

/** Diálogo «Devolver a los inventarios»: solo comida y agua, o todo. */
export async function returnDialog() {
  const plan = planReturn(), basic = plan.food.length || plan.water.length || plan.vessels.length || plan.skins.length;
  if (!basic && !plan.goods.length) { ui.notifications.info(loc("Transfer.NoBack")); return null; }
  const li = (key, data, extra = "") => `<li>${esc(loc(`Transfer.${key}`, data))}${extra}</li>`, partial = ` <small class="exp-muted">(${esc(loc("Transfer.BackPartial"))})</small>`;
  const lines = [...plan.food.map(x => li("BackFood", { name: x.actorName, n: x.rations })), ...plan.water.map(x => li("BackWater", { name: x.actorName, item: x.itemName, n: x.gallons }, x.partial ? partial : "")),
    ...plan.vessels.map(x => li("BackVessel", { name: x.actorName, item: x.qty > 1 ? `${x.itemName} ×${x.qty}` : x.itemName, n: x.gallons })), ...plan.skins.map(x => li("BackSkins", { name: x.actorName, n: x.n }))].join("");
  const goods = plan.goods.map(x => li("BackGoods", { name: x.actorName, item: x.n > 1 ? `${x.name} ×${x.n}` : x.name })).join("");
  const how = await expDialog("wait", {
    title: loc("Transfer.BackTitle"), icon: "fa-solid fa-people-carry-box", lead: loc("Transfer.BackIntro"), rejectClose: false,
    content: `${lines ? `<ul>${lines}</ul>` : ""}<p class="exp-hint">${esc(loc("Transfer.BackRest", { food: plan.leftFood, water: plan.leftWater }))}</p>${goods ? `<p>${esc(loc("Transfer.BackAlso"))}</p><ul>${goods}</ul>` : ""}`,
    buttons: [...(basic ? [{ action: "basic", label: loc("Transfer.BackBasic"), icon: "fa-solid fa-utensils", default: true }] : []), ...(goods ? [{ action: "all", label: loc("Transfer.BackAll"), icon: "fa-solid fa-boxes-packing", default: !basic }] : []),
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark" }]
  });
  if (how !== "basic" && how !== "all") return null;
  const out = await applyReturn(plan, { goods: how === "all" });
  await sharedOut();
  return out;
}

const KIND_ICONS = { vessel: "fa-solid fa-jug-detergent", food: "fa-solid fa-drumstick-bite", water: "fa-solid fa-droplet", repellent: "fa-solid fa-spray-can", incense: "fa-solid fa-fire-flame-curved", feed: "fa-solid fa-wheat-awn", catchers: "fa-solid fa-umbrella", canoes: "fa-solid fa-sailboat", tinderbox: "fa-solid fa-fire-burner" };
