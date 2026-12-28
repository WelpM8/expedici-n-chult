/**
 * Antes de salir de Puerto Nyanzaru (1.84.0): qué llevan, qué les falta para los días que calculan y dónde se consigue.
 *
 * No guarda nada: se calcula cada vez de la reserva, las fichas y el guía. Cada renglón es `{ key, group, state, text, short, tab }`:
 * `state` es «ok», «warn» o «bad»; `short`, cuánto falta de la reserva (se compra en el mostrador); `tab`, adónde ir a arreglarlo.
 * No impide salir a nadie. Lo ve todo el grupo, así que aquí no entra nada que sea solo del DJ.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { boughtSkins } from "./inventory.mjs";
import { card, postCard } from "./chat.mjs";
import { PER_CANOE, PER_CATCHER, TRIP_DAYS, WATER_DAYS } from "./data/city.mjs";
import { RESERVE_LB, STOCK, STOCK_KEYS, SUPPLIES } from "./data/supplies.mjs";
import { diseasesOf } from "./diseases.mjs";
import { purseCp } from "./feats.mjs";
import { currentGuide, guideDebt, guideName } from "./guides.mjs";
import { grievousOf } from "./hg-bridge.mjs";
import { isAnimal, needsProfile, participates } from "./needs.mjs";
import { incenseRule } from "./repellent.mjs";
import { drinkingOf } from "./rest-report.mjs";
import { burdenOn, sharePlan } from "./burden.mjs";
import { stockPrice, supplyItemData } from "./prices.mjs";
import { currentRoute, daysFor } from "./route.mjs";
import { readRules } from "./settings.mjs";
import { asGM, register } from "./socket.mjs";
import { getState } from "./state.mjs";
import { charge, coins, getStay, mustBeInCity, owns, queued } from "./stay.mjs";
import { changeReserve, getReserve, needsFor } from "./supplies.mjs";
import { getDay, members, party } from "./toa.mjs";
import { C, bargain, esc } from "./city.mjs";

const clampDays = (n) => Math.min(TRIP_DAYS.max, Math.max(TRIP_DAYS.min, Math.round(Number(n) || TRIP_DAYS.usual)));
/** Los días de viaje: los del destino que haya puesto el DJ, o una semana. */
export function tripDays() {
  try { const s = getState(), r = currentRoute(s); if (r && !r.blocked && r.length) return clampDays(daysFor(r.length, s.plan)); } catch { /* sin mapa */ }
  return TRIP_DAYS.usual;
}
/** Lo que gasta el grupo en un día de selva, sin contar el calor de ese día. */
function daily() {
  const rules = readRules(), d = { water: 0, food: 0, feed: 0, repellent: 0, people: 0 };
  for (const a of members()) {
    const n = needsFor(a, {}, rules);
    if (n) { d.water += n.water; d[isAnimal(a) ? "feed" : "food"] += n.food; }
    if (!needsProfile(a).diseaseImmune) d.repellent++;
    if (!isAnimal(a)) d.people++;
  }
  return d;
}
/** Cuánto conviene llevar de cada cosa para `days` días. Lo que sale 0 no hace falta. */
export function wanted(days = tripDays(), state = getState()) {
  const d = daily(), catchers = Math.ceil(d.people / PER_CATCHER), n = clampDays(days);
  const caught = getReserve().catchers >= catchers;
  return { water: d.water * (caught ? Math.min(n, WATER_DAYS) : n), food: d.food * n, feed: d.feed * n, repellent: d.repellent * n, incense: incenseRule() ? n : 0, tinderbox: n, catchers,
    canoes: state.plan?.means === "canoe" ? Math.ceil(d.people / PER_CANOE) : 0 };
}
const names = (list) => list.map(a => a.name).join(", ");
/** La lista entera. */
export function departure(days = tripDays()) {
  const n = clampDays(days), state = getState(), want = wanted(n, state), have = getReserve(), rows = [], add = (group, key, st, data = {}, extra = {}) => rows.push({ group, key, state: st, text: C(`Leave.${key}.${st}`, data), short: 0, tab: "", ...extra });
  for (const k of STOCK_KEYS) {
    if (!want[k]) continue;
    const short = Math.max(0, Math.ceil(want[k] - have[k])), st = !short ? "ok" : have[k] <= 0 && ["water", "food"].includes(k) ? "bad" : "warn";
    rows.push({ group: "stock", key: k, state: st, text: C(short ? "Leave.Short" : "Leave.Has", { have: Math.round(have[k] * 10) / 10, want: Math.ceil(want[k]), n: short }), short, tab: "" });
  }
  const all = members(), people = all.filter(a => !isAnimal(a)), g = currentGuide(), debt = g ? guideDebt(g, getDay()) : 0;
  add("crew", "guide", !g ? "warn" : debt > 0 ? "bad" : "ok", { name: g ? guideName(g.key) : "", n: debt });
  const nav = state.plan?.navigatorId, who = people.find(a => a.id === nav && participates(a));
  add("crew", "navigator", who || (g && nav) ? "ok" : "warn", { name: who?.name ?? (g ? guideName(g.key) : "") });
  const sick = all.filter(a => diseasesOf(a).length), hurt = people.filter(a => grievousOf(a)?.length), tired = people.filter(a => Number(a.system?.attributes?.exhaustion) > 0);
  const low = people.filter(a => { const hp = a.system?.attributes?.hp ?? {}, max = Number(hp.effectiveMax ?? hp.max) || 0; return max > 0 && (Number(hp.value) || 0) < max / 2; });
  const drunk = people.filter(a => { const d = drinkingOf(a); return d && (d.hangover || d.level > 0); });
  add("body", "sick", sick.length ? "bad" : "ok", { who: names(sick) }, sick.length ? { tab: "temples" } : {});
  if (hurt.length) add("body", "hurt", "bad", { who: names(hurt) }, { tab: "clinic" });
  add("body", "tired", tired.length ? "warn" : "ok", { who: tired.map(a => `${a.name} (${a.system.attributes.exhaustion})`).join(", ") }, tired.length ? { tab: "inn" } : {});
  const heavy = burdenOn() ? sharePlan().people.filter(x => !x.animal && x.tier) : [];
  if (heavy.length) add("body", "heavy", heavy.some(x => x.tier > 1) ? "bad" : "warn", { who: heavy.map(x => `${x.actor.name} (${Math.round(x.pct * 100)} %)`).join(", ") });
  if (low.length) add("body", "low", "warn", { who: names(low) }, { tab: "temples" });
  if (drunk.length) add("body", "drunk", "warn", { who: names(drunk) }, { tab: "inn" });
  return { days: n, rows, short: Object.fromEntries(rows.filter(r => r.short).map(r => [r.key, r.short])), bad: rows.filter(r => r.state === "bad").length, warn: rows.filter(r => r.state === "warn").length };
}

/* ---------- el mostrador ---------- */

/** Lo que cuesta esa cantidad: se vende por medidas enteras, con la rebaja que haya hoy. */
export function stockCost(key, n) { const { cp, each } = stockPrice(key); return Math.ceil(Math.ceil(n / each) * cp * (1 - bargain("expedition").pct / 100)); }
/** Lo que entra en la reserva al comprar `n`: medidas enteras. */
export const stockGives = (key, n) => Math.ceil(n / STOCK[key].each) * STOCK[key].each;
/** Lo más que se compra de una vez de cada cosa. */
export const BUY_MAX = 999;
/** Por medidas enteras: un frasco son 20 aplicaciones, un odre medio galón. */
const listed = (items) => STOCK_KEYS.map(k => [k, stockGives(k, Math.min(BUY_MAX, Math.max(0, Number(items?.[k]) || 0)))]).filter(([, n]) => n > 0);
/** Cuántas medidas son `n` de la reserva, dicho: «20 odres». */
export const unitsText = (key, n) => { const u = Math.round(n / STOCK[key].each); return `${u} ${loc(`Prices.Unit.${key}.${u === 1 ? "one" : "many"}`)}`; };
export const totalCost = (items) => listed(items).reduce((sum, [k, n]) => sum + stockCost(k, n), 0);
/** Libras de esa compra. */
export const stockLb = (items) => Math.round(listed(items).reduce((n, [k, x]) => n + x * (RESERVE_LB[k] ?? 0), 0) * 10) / 10;
/** Con qué objeto se entrega cada cosa del mostrador. */
const itemOf = (key) => Object.keys(SUPPLIES).find(k => SUPPLIES[k].of === key);
/** Se lo da en objetos: lo que ya lleva igual y sin empezar se amontona. */
async function handOver(actor, list) {
  const per = Math.max(1, Math.ceil(Number(readRules().food) || 1));
  for (const [k, n] of list) {
    const key = itemOf(k), qty = Math.ceil(n / STOCK[k].each / (k === "food" ? per : 1)), same = [...(actor.items ?? [])].find(i => i.flags?.[MODULE_ID]?.supply === key && !i.getFlag?.(MODULE_ID, "emptied") && !Number(i.system?.uses?.spent));
    if (same) await same.update({ "system.quantity": (Number(same.system?.quantity) || 0) + qty });
    else { const data = supplyItemData(key, qty); delete data._id; await actor.createEmbeddedDocuments("Item", [data]); }
  }
}
/**
 * Compra. `payer`: «fund» o un personaje; un jugador solo puede pagar de lo suyo. `to`: «reserve» (la del grupo) o el personaje que se lleva los
 * objetos, que tiene que ser suyo.
 */
export const buyStock = (items, payer = "fund", to = "reserve") => asGM("cityStock", { items, payer, to });
async function buyImpl({ items, payer, to = "reserve" }, from) {
  const taker = to === "reserve" ? null : members().find(a => a.id === to);
  const list = listed(items), gm = !from || !!game.users?.get?.(from)?.isGM, actor = payer === "fund" ? party() : members().find(a => a.id === payer);
  if (!party()) throw new Error(C("Err.NoFund"));
  if (!list.length || !actor) throw new Error(C("Err.What"));
  if (payer === "fund" ? !(gm || getStay()?.payer === "fund") : !owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  if (to !== "reserve" && !taker) throw new Error(C("Err.What"));
  if (taker && !owns(taker, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  const total = totalCost(items), short = await charge([[actor, total]], { payer: payer === "fund" ? "fund" : "each" });
  if (short.length) throw new Error(loc("Inn.Stop.money", { who: short.join(", ") }));
  if (taker) await handOver(taker, list);
  else {
    await changeReserve(Object.fromEntries(list));
    // Los odres se quedan con el grupo: cuentan para el agua que pueden guardar.
    const water = list.find(([k]) => k === "water")?.[1] ?? 0;
    if (water) await party().setFlag(MODULE_ID, "skins", boughtSkins() + water);
  }
  const lb = stockLb(items), where = taker ? C("Stock.ToWho", { name: taker.name }) : C("Stock.ToReserve");
  await postCard(card({ icon: "fa-solid fa-basket-shopping", kind: "city", tone: "good", title: C("Stock.Title"), subtitle: `${actor.name}, ${coins(total)}`, body: `<ul>${list.map(([k, n]) => `<li>${esc(`${loc(`Reserve.${k}`)}: ${unitsText(k, n)}`)}</li>`).join("")}</ul><p>${esc(`${where}. ${C("Stock.Lb", { n: lb })}`)}</p>` }), { flags: { kind: "city" } });
  return total;
}
/** Lo que lleva encima quien paga, para enseñarlo. */
export const purseText = (payer) => coins(purseCp(payer === "fund" ? party() : members().find(a => a.id === payer)));
export function initDeparture() { register("cityStock", (p, from) => queued(() => buyImpl(p, from))); }
