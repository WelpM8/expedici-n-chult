/**
 * Los precios que ha cambiado el DJ (1.86.0). Aquí solo se guarda la copia en memoria y se hace la cuenta: no lee ajustes, así que la pueden
 * usar los datos al cargar. La llena `prices.mjs`, que es quien escribe el ajuste `prices`: `{ own: { <id>: cobre }, by: { <grupo>: × } }`.
 *
 * - `own`: el precio de una cosa. Es lo que se cobra, con Picadora o sin ella.
 * - `by`: por cuánto se multiplica un grupo entero. No toca lo que tenga precio propio.
 */
export const PRICE_GROUPS = Object.freeze({ supplies: "ec_sup_", gear: "ec_shlt_", meals: "ec_meal_", potions: "ec_pot_", remedies: "ec_rem_" });
export const GROUP_STEPS = Object.freeze([0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5]);
/** Lo más que se puede pedir: cien mil piezas de oro. */
export const MAX_CP = 10_000_000;

let book = { own: {}, by: {} };
/** Deja solo lo que vale: así un ajuste roto no cobra precios raros. */
export function cleanBook(raw) {
  const own = {}, by = {};
  for (const [id, v] of Object.entries(raw?.own ?? {})) { const n = Math.round(Number(v)); if (groupOf(id) && v !== null && v !== "" && n >= 0 && n <= MAX_CP) own[id] = n; }
  for (const g of Object.keys(PRICE_GROUPS)) { const n = Number(raw?.by?.[g]); if (GROUP_STEPS.includes(n) && n !== 1) by[g] = n; }
  return { own, by };
}
export const setBook = (raw) => { book = cleanBook(raw); };
export const groupOf = (id) => Object.keys(PRICE_GROUPS).find(g => String(id).startsWith(PRICE_GROUPS[g])) ?? "";

/** El precio propio, en cobre, o null. */
export const ownCp = (id) => book.own[id] ?? null;
export const groupFactor = (group) => book.by[group] ?? 1;
/** Redondeado hacia arriba a algo que se pueda decir: desde 10 po, oro entero; desde 1 po, plata; por debajo, cobre. */
export const tidy = (cp) => { const step = cp >= 1000 ? 100 : cp >= 100 ? 10 : 1; return Math.ceil(cp / step - 1e-6) * step; };
/** Lo que valdría sin precio propio: lo de la ficha por lo de su grupo. */
export const listCp = (id, cp) => { const f = groupFactor(groupOf(id)); return f === 1 ? cp : tidy(cp * f); };
export const priceCp = (id, cp) => ownCp(id) ?? listCp(id, cp);
/** Lo mismo en piezas de oro. Sin cambios del DJ devuelve justo lo que recibe. */
export const priceGp = (id, gp) => (ownCp(id) === null && groupFactor(groupOf(id)) === 1 ? gp : priceCp(id, Math.round(gp * 100)) / 100);
/** El precio de un objeto de Foundry, en la moneda más grande que dé un número entero. */
export const coinOf = (cp) => (cp % 100 === 0 ? { value: cp / 100, denomination: "gp" } : cp % 10 === 0 ? { value: cp / 10, denomination: "sp" } : { value: cp, denomination: "cp" });
