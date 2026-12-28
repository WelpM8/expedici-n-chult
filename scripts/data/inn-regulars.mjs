/**
 * El trato de cada posada (1.82.0): cómo los van conociendo, lo que gana el grupo y los encargos de la casa. Datos puros; los textos,
 * en `Inn.Known` (nombre del trato, lo que pasa al subir y lo que da) y en `Inn.Job` (`Ask` lo ven todos; `Note`, solo el DJ).
 *
 * Suma 1 cada día que el grupo pide algo o duerme en esa casa, y `JOB_POINTS` por encargo cumplido. El DJ puede dar o quitar 1.
 */
export const KNOWN_AT = Object.freeze([2, 5, 10]);
export const JOB_POINTS = 2;
/** Lo que da cada trato, en su orden. */
export const PERKS = Object.freeze({ lizard: Object.freeze(["round", "rumor", "suite"]), kaya: Object.freeze(["care", "spa", "packed"]) });
/** La copa de la casa: hasta este precio de carta, en cobre. */
export const ROUND_MAX = 100;
/** Encargos y lo que paga cada uno, en cobre. */
export const JOBS = Object.freeze({
  lizard: Object.freeze({ cask: 1000, tab: 1500, band: 800, knife: 2500 }),
  kaya: Object.freeze({ guest: 2500, tea: 1500, bubbles: 1000, towels: 1000 })
});
/** El trato (0 a 3) con esos puntos. */
export const levelOf = (pts) => KNOWN_AT.filter(n => pts >= n).length;
