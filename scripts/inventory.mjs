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
import { byText } from "./memo.mjs";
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

export const containerOf = (item) => (item ? boxOf(`${item.system?.identifier ?? ""}\n${item.name ?? ""}`) : null);
const boxOf = byText(t => {
  const at = t.indexOf("\n"), id = t.slice(0, at), name = t.slice(at + 1);
  if (Object.values(SOURCES).some(s => s.kind === "item" && (s.ids.includes(id) || s.re.test(name)))) return null;
  if (NON_WATER_BARREL.test(name) && !/\b(agua|water)\b/i.test(name)) return null;
  return CONTAINERS.find(c => c.ids.includes(id) || c.re.test(name)) ?? null;
});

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
const inSheets = (kind) => scanInventories().rows.filter(r => r.kind === kind).reduce((n, r) => n + r.qty, 0);
/**
 * De los que cuenta la reserva, cuántos siguen en una ficha. Hasta la 1.88.0 los recolectores y las canoas se contaban sin moverlos, y quien los
 * desmarca al cargar los deja allí: siguen valiendo para la lluvia y el viaje, pero ni pesan ni se suman dos veces.
 */
function heldCount(kind, reserve = getReserve()) {
  const held = party()?.getFlag?.(MODULE_ID, "held")?.[kind] ?? (party()?.getFlag?.(MODULE_ID, "countsMoved") ? 0 : Infinity);
  return held > 0 ? Math.min(held, inSheets(kind), reserve[kind]) : 0;
}
const COUNTED = ["catchers", "canoes"];
/** Cuántos hay en la reserva que no estén también en una ficha. */
export const looseCount = (kind, reserve = getReserve()) => Math.max(0, reserve[kind] - heldCount(kind, reserve));

/** Al comprar agua se rellenan primero los odres vacíos: solo se suman los que de verdad hagan falta. */
export async function keepSkins(bought) {
  const old = boughtSkins(), need = getReserve().water - stowed("water").reduce((n, x) => n + x.qty * x.gallons, 0);
  await party().setFlag(MODULE_ID, "skins", r2(Math.min(old + bought, Math.max(old, need))));
}

/** Dar una provisión del módulo: lo que ya lleva igual y sin empezar se amontona. `spent`: usos gastados. Devuelve `{ create }` o `{ update }`. */
function supplyChange(actor, key, qty, { spent = 0 } = {}) {
  const same = spent ? null : [...(actor.items ?? [])].find(i => i.flags?.[MODULE_ID]?.supply === key && !i.getFlag?.(MODULE_ID, "emptied") && !i.flags[MODULE_ID].holds && !Number(i.system?.uses?.spent));
  if (same) return { update: { _id: same.id, "system.quantity": qtyOf(same) + qty } };
  const { _id, ...data } = supplyItemData(key, qty);
  if (spent) data.system.uses.spent = spent;
  return { create: data };
}
/** Hace todos los cambios de una ficha de una vez: `[{ create } | { update }]`. */
async function applyChanges(actor, list) {
  const ups = list.map(x => x.update).filter(Boolean), docs = list.map(x => x.create).filter(Boolean);
  if (ups.length) await actor.updateEmbeddedDocuments("Item", ups);
  if (docs.length) await actor.createEmbeddedDocuments("Item", docs);
}
export async function giveSupply(actor, key, qty, opts) { if (qty > 0) await applyChanges(actor, [supplyChange(actor, key, qty, opts)]); }

/** Galones que caben en los odres comprados en el mostrador (van con la reserva, no en una ficha). */
export const boughtSkins = () => Math.max(0, Number(party()?.getFlag?.(MODULE_ID, "skins")) || 0);

/** Capacidad total de agua en galones según los recipientes del grupo. */
export function waterCapacity() {
  const carried = r2(partyContainers().reduce((sum, c) => sum + c.totalGallons, 0) + gearCapacity(members()));
  // Sin ningún recipiente en las fichas no se lleva la cuenta, y los odres del mostrador no la empiezan.
  return carried > 0 ? r2(carried + boughtSkins()) : 0;
}
/** Lo que cabe en cada recipiente: los grandes, uno a uno; odres y jarras, juntos. `null` si no se lleva la cuenta. */
function vessels() {
  if (!waterCapacity()) return null;
  const each = [...partyContainers().map(c => [c.gallons, c.qty]), ...members().flatMap(a => [...(a.items ?? [])]).map(i => [findShelterGearDef(i)?.capacity ?? 0, Math.max(0, Number(i.system?.quantity ?? 1))])];
  return { big: each.filter(([g]) => g >= 5).map(([size, n]) => ({ size, n })), small: r2(each.filter(([g]) => g < 5).reduce((n, [g, q]) => n + g * q, 0) + boughtSkins()) };
}
/**
 * El agua limpia y la que falta hervir no comparten recipiente. Reparte los que hay para guardar toda la limpia que quepa y, después, la otra:
 * `{ water, raw, lost: { water, raw } }`.
 */
export function fitWater(water, raw, has = vessels()) {
  if (!has) return { water, raw, lost: { water: 0, raw: 0 } };
  let best = null;
  const total = has.big.reduce((n, b) => n + b.size * b.n, 0);
  const pick = (i, forClean) => {
    if (i < has.big.length) { for (let n = 0; n <= has.big[i].n; n++) { pick(i + 1, forClean + n * has.big[i].size); if (forClean + n * has.big[i].size >= water) break; } return; }
    const clean = Math.min(water, forClean + has.small), used = Math.min(has.small, Math.ceil(Math.max(0, clean - forClean) * 2 - 1e-9) / 2), dirty = Math.min(raw, total - forClean + has.small - used);
    if (!best || clean > best.water + 1e-9 || (Math.abs(clean - best.water) < 1e-9 && dirty > best.raw)) best = { water: r2(clean), raw: r2(dirty) };
  };
  pick(0, 0);
  return { ...best, lost: { water: r2(water - best.water), raw: r2(raw - best.raw) } };
}
const spills = (f) => f.lost.water + f.lost.raw > 1e-9;
/** Los que se pueden añadir sin tirar ni mezclar nada, y lo que pasaría mezclando: `{ apart, mixed, spoiled }` (galones). */
export function pourPlan(kind, gallons, r = getReserve(), has = vessels()) {
  const at = (n, bad = 0) => fitWater(r.water + (kind === "raw" ? 0 : n) - bad, r.raw + (kind === "raw" ? n : 0) + bad, has);
  let apart = gallons; while (apart > 0 && spills(at(apart))) apart = Math.max(0, r2(Math.ceil(apart * 2 - 1e-9) / 2 - 0.5));
  if (apart >= gallons) return { apart: gallons, mixed: 0, spoiled: 0 };
  // Mezclada: en el recipiente donde se echa, la limpia se estropea. Solo esa: la de los demás sigue limpia.
  const room = r2(has.big.reduce((n, b) => n + b.size * b.n, 0) + has.small - r.water - r.raw), mixed = r2(Math.min(gallons, Math.max(0, room)));
  if (mixed <= apart) return { apart, mixed: 0, spoiled: 0 };
  const clean = r2(r.water + (kind === "raw" ? 0 : mixed)); let spoiled = 0;
  while (spoiled < clean && spills(at(mixed, spoiled))) spoiled = r2(Math.min(clean, spoiled + 0.5));
  return { apart, mixed, spoiled };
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
        rows.push({ ...base, kind: "water", amount: gallonsIn(item, box), unit: "gal", action: "empty", rule: loc("Transfer.Rule.boxed", { n: box.gallons }) });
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

/** Galones que lleva ahora un recipiente (o un montón): lleno, salvo que esté vacío o a medias (`holds`). */
const gallonsIn = (item, box) => { const all = r2(qtyOf(item) * box.gallons), holds = item.flags?.[MODULE_ID]?.holds; return item.getFlag?.(MODULE_ID, "emptied") ? 0 : Number.isFinite(holds) ? Math.min(holds, all) : all; };
/**
 * Deja un recipiente con esa agua: `{ banderas, peso }`. Un odre de 5 libras, vacío, se queda en 1. Si en la ficha pesa menos que su agua, es que ya
 * se contaba vacío y el peso no se toca (`weight: null`).
 */
function waterState({ full, units = "lb", gallons, qty, each }) {
  const all = r2(qty * each), water = each * WATER_LB, some = gallons > 0 && gallons < all - 1e-9, converts = units === "lb" && full > water;
  return { flags: { emptied: gallons <= 0, holds: some ? gallons : null, fullWeight: converts && gallons < all - 1e-9 ? full : null }, weight: converts ? r2(full - water * (1 - Math.min(1, gallons / all))) : null };
}
async function setWater(item, gallons) {
  const { flags, weight } = waterState({ full: Number(item.getFlag?.(MODULE_ID, "fullWeight")) || weightOf(item), units: item.system?.weight?.units, gallons, qty: qtyOf(item), each: containerOf(item)?.gallons ?? 0 });
  return item.update({ ...Object.fromEntries(Object.entries(flags).map(([k, v]) => [`flags.${MODULE_ID}.${k}`, v])), ...(weight === null ? {} : { "system.weight.value": weight }) });
}

/** ¿Se puede llevar entero? No, si dentro hay otras cosas: se quedarían sueltas. */
const canStow = (actor, item) => typeof item.toObject === "function" && !!party() && ![...(actor.items ?? [])].some(i => i.system?.container === item.id);
/** Un objeto listo para guardarlo: con su peso de lleno, y en `lb` lo que pesa sin el agua. */
function pack(actor, item, kind) {
  const data = item.toObject(), box = kind === "water" ? containerOf(item) : null, own = data.flags?.[MODULE_ID] ?? {}, qty = qtyOf(item), now = weightOf(item);
  const full = Number(own.fullWeight) || now, water = (box?.gallons ?? 0) * WATER_LB, k = (item.system?.weight?.units ?? "lb") === "kg" ? 15 / 6.8 : 1;
  for (const k of ["emptied", "holds", "fullWeight"]) delete own[k];
  if (full !== now) foundry.utils.setProperty(data, "system.weight.value", full);
  return { id: `${actor.id}.${item.id}`, actorId: actor.id, kind, name: item.name, qty, gallons: box?.gallons ?? 0, lb: r2(qty * k * (full * k > water ? full - water / k : full)), data };
}

/**
 * La copia de seguridad del día no devuelve objetos a las fichas. Lo que entra o sale de la reserva por ellos se apunta también en la copia: si no,
 * al volver a ella se perdería lo cargado (o se tendría dos veces lo devuelto). `before`: la reserva y el peso de la comida de antes.
 */
export async function alsoInSnapshot(before, lb) {
  const snap = getSetting("snapshot"), now = getReserve(); if (!snap?.reserve) return;
  const reserve = { ...snap.reserve }; for (const k of Object.keys(now)) reserve[k] = r2(Math.max(0, (Number(reserve[k]) || 0) + now[k] - before[k]));
  await setSetting("snapshot", { ...snap, reserve, ...(Number.isFinite(snap.foodLb) ? { foodLb: r2(Math.max(0, snap.foodLb + foodLb() - lb)) } : {}) });
}

/**
 * Pasa a la reserva las filas elegidas: todo sale de la ficha. Lo que se gasta desaparece; los recipientes, recolectores y canoas se guardan con la
 * reserva para poder devolverlos. Se apuntan antes de borrarlos: si algo falla a medias, no se pierde nada.
 */
export const applyTransfer = (rows) => inLine(() => transferImpl(rows));
/** Cargar y devolver, de uno en uno: dos clics no pueden pisarse. */
let line = Promise.resolve();
const inLine = (fn) => { const run = line.then(fn); line = run.catch(() => {}); return run; };
const lost = (row, err) => console.warn(`${MODULE_ID} | ${row.itemName} (${row.actorName}) no ha pasado a la reserva`, err);
async function transferImpl(rows) {
  const done = [], foodWeight = [], keep = stowed(), held = Object.fromEntries(COUNTED.map(k => [k, heldCount(k)]));
  // Los que ya se gastaron de la reserva no vuelven: no dejan sitio a los que entran ahora.
  for (const kind of COUNTED) { let n = looseCount(kind); for (const x of keep.filter(k => k.kind === kind)) { const q = Math.min(x.qty, n); n -= q; if (q <= 0) keep.splice(keep.indexOf(x), 1); else if (q < x.qty) keep.splice(keep.indexOf(x), 1, { ...x, qty: q, lb: r2(x.lb * q / x.qty) }); } }
  // Todo de una vez: primero se apunta lo que se guarda y después sale de cada ficha en un solo borrado. De uno en uno, la mesa se congelaba.
  const going = new Map();
  for (const row of rows) {
    const actor = game.actors.get(row.actorId), item = actor?.items?.get?.(row.itemId);
    if (!item || row.action === "count" || going.get(actor)?.some(x => x.item === item)) continue;
    const vessel = ["stow", "empty"].includes(row.action);
    if (row.action === "empty" && !canStow(actor, item)) { try { await setWater(item, 0); done.push(row); } catch (err) { lost(row, err); } continue; }
    const saved = vessel && typeof item.toObject === "function" ? pack(actor, item, row.kind === "vessel" ? "water" : row.kind) : null;
    if (saved) keep.splice(0, keep.length, ...keep.filter(k => k.id !== saved.id), saved);
    going.set(actor, [...(going.get(actor) ?? []), { row, item, saved, lb: row.kind === "food" ? qtyOf(item) * weightOf(item) || row.amount : 0 }]);
  }
  const all = [...going.values()].flat();
  if (all.some(x => x.saved)) await saveStowed([...keep]);
  const stay = [];
  for (const [actor, list] of going) {
    try { await actor.deleteEmbeddedDocuments("Item", list.map(x => x.item.id)); }
    // Si algo no se deja, de uno en uno: el que falle sigue en la ficha, y no puede quedar también guardado.
    catch { for (const x of list) if (actor.items.get(x.item.id)) try { await actor.deleteEmbeddedDocuments("Item", [x.item.id]); } catch (err) { stay.push(x); lost(x.row, err); } }
  }
  for (const x of all) if (!stay.includes(x)) { foodWeight.push(x.lb); done.push(x.row); }
  if (stay.some(x => x.saved)) await saveStowed(keep.filter(k => !stay.some(x => x.saved === k)));
  const totals = totalsOf(done);
  // La reserva se lee ahora: mientras salían los objetos, alguien ha podido comprar o gastar.
  const r = getReserve(), lb0 = foodLb(), next = { ...r };
  for (const k of Object.keys(r)) next[k] = r[k] + (COUNTED.includes(k) ? Math.max(0, totals[k] - held[k]) : totals[k] ?? 0);
  if (party()) await party().setFlag(MODULE_ID, "held", Object.fromEntries(COUNTED.map(k => [k, Math.max(0, held[k] - totals[k])])));
  await setReserve(next, { foodLb: foodWeight.reduce((n, x) => n + x, 0) });
  await alsoInSnapshot(r, lb0);
  await log("reserve", loc("Transfer.Sum", { list: sumText(totals) }) + (totals.raw ? ` ${loc("Reserve.LoadedRaw", { n: totals.raw })}` : ""));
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

/** Los datos para volver a crear un objeto guardado. De un montón con agua para la mitad salen los llenos, el que quede a medias y los vacíos. */
function unpack(actor, x, { qty = x.qty, gallons = 0 } = {}) {
  const at = (n, water) => {
    const d = foundry.utils.deepClone(x.data); delete d._id;
    foundry.utils.setProperty(d, "system.quantity", n);
    if (d.system?.container && !actor.items?.get?.(d.system.container)) d.system.container = null;
    if (x.gallons && water < n * x.gallons - 1e-9) {
      const { flags, weight } = waterState({ full: weightOf(d), units: d.system?.weight?.units, gallons: water, qty: n, each: x.gallons });
      foundry.utils.setProperty(d, `flags.${MODULE_ID}`, { ...(d.flags?.[MODULE_ID] ?? {}), ...flags });
      if (weight !== null) d.system.weight.value = weight;
    }
    return d;
  };
  if (!x.gallons) return [{ create: at(qty, 0) }];
  const full = Math.min(qty, Math.floor(gallons / x.gallons + 1e-9)), rest = full < qty ? r2(gallons - full * x.gallons) : 0, half = rest > 0 ? 1 : 0, empty = qty - full - half;
  return [...(full ? [at(full, full * x.gallons)] : []), ...(half ? [at(1, rest)] : []), ...(empty > 0 ? [at(empty, 0)] : [])].map(create => ({ create }));
}

function rationChange(actor, n, lb = RATION_LB) {
  const have = [...(actor.items ?? [])].find(i => isRation(i) && Math.abs(weightOf(i) - lb) < 0.05);
  if (have) return { update: { _id: have.id, "system.quantity": qtyOf(have) + n } };
  return { create: {
    name: loc("Transfer.RationName"), type: "consumable", img: "icons/consumables/food/bowl-stew-tofu-potato-red.webp",
    system: { identifier: "rations", quantity: n, weight: { value: lb, units: "lb" }, type: { value: "food" }, price: { value: 5, denomination: "sp" },
      description: { value: `<p>${esc(loc("Transfer.RationHint"))}</p>` } }
  } };
}

/** Reparte la reserva en los inventarios según `plan` y la descuenta. */
export const applyReturn = (plan = null, opts = {}) => inLine(() => returnImpl(plan ?? planReturn(), opts));
async function returnImpl(plan, { goods = false } = {}) {
  const rules = getRules(), actorOf = (x) => game.actors.get(x.actorId), kept = new Map(stowed().map(x => [x.id, x]));
  const each = getReserve().food > 0 ? r2(foodLb() / getReserve().food * (rules.food || 1)) : RATION_LB;
  // Se junta lo de cada ficha y se escribe de una vez.
  const todo = new Map(), give = (a, ...list) => todo.set(a, [...(todo.get(a) ?? []), ...list]);
  for (const x of plan.food) { const a = actorOf(x); if (a) give(a, rationChange(a, x.rations, each)); }
  for (const x of plan.water) { const it = actorOf(x)?.items?.get?.(x.itemId); if (it) await setWater(it, x.gallons); }
  for (const x of plan.vessels ?? []) { const a = actorOf(x), it = kept.get(x.id); if (!a || !it) continue; give(a, ...unpack(a, it, { gallons: x.gallons })); kept.delete(x.id); }
  for (const x of plan.skins ?? []) { const a = actorOf(x); if (a) give(a, supplyChange(a, "waterskin", x.n)); }
  const r = getReserve(), next = { ...r };
  if (goods) {
    for (const k of COUNTED) next[k] = looseCount(k, r);
    if (party()) await party().setFlag(MODULE_ID, "held", { catchers: 0, canoes: 0 });
    for (const x of plan.goods ?? []) {
      const a = actorOf(x), it = x.id ? kept.get(x.id) : null; if (!a || (x.id && !it)) continue;
      if (it) { give(a, ...unpack(a, it, { qty: x.n })); kept.delete(x.id); } else give(a, supplyChange(a, x.key, x.n, { spent: x.spent ?? 0 }));
      next[x.key] -= x.n * (x.key === "repellent" ? SALVE_PER_VIAL : x.key === "feed" ? 10 : 1) - (x.spent ?? 0);
    }
  }
  for (const [a, list] of todo) await applyChanges(a, list);
  // Lo guardado que ya no está en la reserva (se perdió por el camino) no vuelve.
  if (goods) for (const [id, x] of kept) if (COUNTED.includes(x.kind)) kept.delete(id);
  if (party() && kept.size !== stowed().length) await saveStowed([...kept.values()]);
  const skins = r2((plan.skins ?? []).reduce((n, x) => n + x.n, 0) * 0.5);
  if (skins) await party().setFlag(MODULE_ID, "skins", r2(Math.max(0, boughtSkins() - skins)));
  const food = plan.food.reduce((n, x) => n + x.rations, 0) * (rules.food || 1);
  const water = r2([...plan.water, ...(plan.vessels ?? [])].reduce((n, x) => n + x.gallons, 0) + skins);
  // Se descuenta de lo que haya ahora: mientras se escribían las fichas, alguien ha podido comprar o gastar.
  const now = getReserve(), lb0 = foodLb(); next.food -= food; next.water -= water;
  await setReserve(Object.fromEntries(Object.keys(now).map(k => [k, now[k] + next[k] - r[k]])));
  await alsoInSnapshot(now, lb0);
  await log("reserve", loc("Transfer.Returned", { food, water }));
  return { food, water };
}

/* -------------------------------------------- */
/*  Diálogos                                    */
/* -------------------------------------------- */

const unitText = (row) => (row.kind === "vessel" ? "—" : row.unit ? `${row.amount} ${row.unit}` : String(row.amount));

const UNITS = { food: "lb", feed: "lb", water: "gal", raw: "gal" };
/** Lo que se ha cargado, dicho: «Comida 6 lb, Agua 42 gal». Solo lo que haya. */
const sumText = (t) => Object.entries(t).filter(([k, n]) => n > 0 && k in getReserve()).map(([k, n]) => `${loc(`Reserve.${k}`)} ${n}${UNITS[k] ? ` ${UNITS[k]}` : ""}`).join(", ");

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
    + `<p class="exp-hint">${esc(loc("Transfer.Sum", { list: sumText(t) }))}</p>`
    + (stays.length ? `<p class="exp-hint">${esc(loc("Transfer.Stays", { list: stays.map(r => `${r.itemName}${r.qty > 1 ? ` ×${r.qty}` : ""} (${r.actorName})`).join(", ") }))}</p>` : "");
  const picked = await expDialog("wait", {
    title: loc("Transfer.Title"), icon: "fa-solid fa-boxes-packing", width: 660, lead: loc(burdenOn() ? "Transfer.Intro" : "Transfer.IntroLight"), content, rejectClose: false,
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
  await postCard(card({ icon: "fa-solid fa-boxes-packing", kind: "reserve", title: loc("Transfer.Title"), body: `<p>${esc(loc("Transfer.Sum", { list: sumText(done.totals) }))}</p>${rawNote}${await sharedOut()}` }), { gmOnly: true, flags: { kind: "reserve" } });
  return done;
}

/** Diálogo «Devolver a los inventarios»: solo comida y agua, o todo. */
export async function returnDialog() {
  const plan = planReturn(), basic = plan.food.length || plan.water.length || plan.vessels.length || plan.skins.length;
  if (!basic && !plan.goods.length) { ui.notifications.info(loc("Transfer.NoBack")); return null; }
  const times = (name, n) => (n > 1 ? `${name} ×${n}` : name), water = (n) => (n > 0 ? loc("Transfer.Water", { n }) : loc("Transfer.Empty"));
  // Un renglón por persona, con todo lo suyo.
  const byWho = (list) => { const who = new Map(); for (const [x, text] of list) who.set(x.actorName, [...(who.get(x.actorName) ?? []), text]); return who.size ? `<ul class="exp-back">${[...who].map(([name, l]) => `<li><strong>${esc(name)}</strong> ${esc(l.join(", "))}</li>`).join("")}</ul>` : ""; };
  const mine = [...plan.food.map(x => [x, loc(x.rations === 1 ? "Transfer.RationOne" : "Transfer.RationMany", { n: x.rations })]), ...plan.water.map(x => [x, `${x.itemName} (${water(x.gallons)})`]),
    ...plan.vessels.map(x => [x, `${times(x.itemName, x.qty)} (${water(x.gallons)})`]), ...plan.skins.map(x => [x, `${times(supplyName("waterskin"), x.n)} (${water(r2(x.n * 0.5))})`])];
  const rest = plan.goods.map(x => [x, times(x.name, x.n)]), lines = byWho(mine), goods = byWho(rest);
  const how = await expDialog("wait", {
    title: loc("Transfer.BackTitle"), icon: "fa-solid fa-people-carry-box", lead: loc("Transfer.BackIntro"), rejectClose: false,
    content: `${lines}<p class="exp-hint">${esc(loc("Transfer.BackRest", { food: plan.leftFood, water: plan.leftWater }))}</p>${goods ? `<p>${esc(loc("Transfer.BackAlso"))}</p>${goods}` : ""}`,
    buttons: [...(basic ? [{ action: "basic", label: loc("Transfer.BackBasic"), icon: "fa-solid fa-utensils", default: true }] : []), ...(goods ? [{ action: "all", label: loc("Transfer.BackAll"), icon: "fa-solid fa-boxes-packing", default: !basic }] : []),
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark" }]
  });
  if (how !== "basic" && how !== "all") return null;
  // Se vuelve a calcular: con el cuadro abierto, alguien ha podido comer o beber.
  const out = await applyReturn(null, { goods: how === "all" });
  await postCard(card({ icon: "fa-solid fa-people-carry-box", kind: "reserve", title: loc("Transfer.BackTitle"), body: `${byWho(how === "all" ? [...mine, ...rest] : mine)}${await sharedOut()}` }), { gmOnly: true, flags: { kind: "reserve" } });
  return out;
}

const KIND_ICONS = { vessel: "fa-solid fa-jug-detergent", food: "fa-solid fa-drumstick-bite", water: "fa-solid fa-droplet", repellent: "fa-solid fa-spray-can", incense: "fa-solid fa-fire-flame-curved", feed: "fa-solid fa-wheat-awn", catchers: "fa-solid fa-umbrella", canoes: "fa-solid fa-sailboat", tinderbox: "fa-solid fa-fire-burner" };
