/**
 * Los precios de la expedición (1.86.0): lo que cobra el mostrador, lo que valen las provisiones en la tienda y lo que cambia el DJ. La
 * ventana está en `apps/prices-app.mjs`; la cuenta, en `data/price-book.mjs`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { coinOf, cleanBook, groupOf, listCp, ownCp, priceCp, setBook, tidy } from "./data/price-book.mjs";
import { STOCK, SUPPLIES, SUPPLY_KEYS, supplyId } from "./data/supplies.mjs";
import { expCard } from "./data/item-card.mjs";
import { getSetting, isMeatgrinder, readRules, setSetting } from "./settings.mjs";

/** Pone en memoria lo guardado. Se llama al arrancar y cada vez que cambia el ajuste, en todas las pantallas. */
export function loadPrices() { try { setBook(getSetting("prices")); } catch { setBook(null); } }
const conf = () => cleanBook(getSetting("prices"));
const needGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };
async function save(next) { needGM(); await setSetting("prices", cleanBook(next)); loadPrices(); }

/** Pone precio a una cosa, en cobre; con `null`, vuelve al de fábrica. */
export async function setPrice(id, cp) { const c = conf(); if (cp === null) delete c.own[id]; else c.own[id] = cp; await save(c); }
/** Por cuánto se multiplica un grupo entero. */
export async function setGroupFactor(group, n) { const c = conf(); c.by[group] = Number(n); await save(c); }
/** Todo el grupo, como venía. */
export async function resetGroup(group) { const c = conf(); for (const id of Object.keys(c.own)) if (groupOf(id) === group) delete c.own[id]; delete c.by[group]; await save(c); }

/* ---------- el mostrador ---------- */

/** El precio de fábrica de hoy, en cobre por medida: con la Picadora, otro. */
const stockBase = (key) => (isMeatgrinder() ? STOCK[key].hard : STOCK[key].cp);
/** Cuánto de la reserva trae una medida. La de comida es una ración: las libras que pida la regla para un día. */
export const eachOf = (key) => (key === "food" ? Math.max(0.1, Number(readRules().food) || 1) : STOCK[key].each);
/** `{ cp, each }`: lo que cuesta una medida y cuánto de la reserva trae, sin la rebaja del día. */
export const stockPrice = (key) => ({ cp: priceCp(supplyId(key), stockBase(key)), each: eachOf(key) });

/* ---------- los objetos ---------- */

/** Lo que vale uno si el DJ no le pone precio propio, en cobre. Un recipiente lleno sigue al precio del agua. */
function supplyBase(key) {
  const s = SUPPLIES[key];
  if (s.of) return stockPrice(s.of).cp;
  if (!s.gallons) return listCp(supplyId(key), s.cp);
  const { cp, each } = stockPrice("water");
  return tidy(s.gallons / each * cp * s.share);
}
/** Lo que vale uno, en cobre. */
export const supplyCp = (key) => (SUPPLIES[key].of ? null : ownCp(supplyId(key))) ?? supplyBase(key);
/** ¿Está ya cerrado el precio? Entonces la tienda no le suma la Picadora: o la lleva dentro, o lo ha puesto el DJ. */
const isFixed = (key) => !!SUPPLIES[key].of || !!SUPPLIES[key].gallons || ownCp(supplyId(key)) !== null;
const imgOf = (key) => SUPPLIES[key].img ?? STOCK[SUPPLIES[key].of].img;
export const supplyName = (key) => loc(`Supply.${key}.Name`);

/** Para la tienda de *Armería y Botica Ampliadas*: `{ id, cat, en, es, img, rarity, cost, fixed, stock }`. */
export const supplyCatalog = () => SUPPLY_KEYS.map(key => ({ id: supplyId(key), rawId: key, source: "chult", chultKind: "supply", cat: "supplies", en: supplyName(key), es: supplyName(key), img: imgOf(key),
  rarity: "common", cost: supplyCp(key) / 100, fixed: isFixed(key), stock: [...SUPPLIES[key].stock] }));

/** Los datos del objeto de Foundry. */
export function supplyItemData(key, qty = 1) {
  const s = SUPPLIES[key];
  if (!s) return null;
  return {
    _id: s.id, name: supplyName(key), type: s.type, img: imgOf(key), flags: { [MODULE_ID]: { supply: key } },
    system: {
      quantity: Math.max(1, Math.floor(Number(qty) || 1)), weight: { value: s.weight, units: "lb" }, price: coinOf(supplyCp(key)), rarity: "common", identified: true,
      ...(s.identifier ? { identifier: s.identifier } : {}), type: { value: s.sub }, ...(s.props ? { properties: [...s.props] } : {}),
      ...(s.uses ? { uses: { max: String(s.uses), spent: 0, autoDestroy: true, recovery: [] } } : {}),
      description: { value: expCard({ pills: [{ text: loc("Supply.Kind"), kind: "type", icon: "fa-solid fa-campground" }], body: `<p>${loc(`Supply.${key}.Text`)}</p>`, rule: loc(`Supply.${key}.Does`) }) }
    }
  };
}

/** Todo lo que se puede cambiar de las provisiones: lo del mostrador y, aparte, lo que solo vende la tienda. */
export const supplyRows = () => [
  ...Object.keys(STOCK).map(key => ({ id: supplyId(key), name: loc(`Reserve.${key}`), note: loc(`Prices.Measure.${key}`, { n: eachOf(key) }), img: STOCK[key].img, base: listCp(supplyId(key), stockBase(key)) })),
  ...SUPPLY_KEYS.filter(k => !SUPPLIES[k].of).map(key => ({ id: supplyId(key), name: supplyName(key), note: SUPPLIES[key].gallons ? loc("Prices.Full", { n: SUPPLIES[key].gallons }) : "", img: imgOf(key), base: supplyBase(key) }))
];
