/**
 * La baraja de Trece: 40 cartas de números, 16 figuras y los 22 arcanos mayores. Datos puros. Los nombres y lo que él dice
 * de cada una están en `EXP.Tarot`; lo que hacen se escribe solo con `numbersOf` (guides.mjs).
 *
 * Una carta usa los mismos campos que un guía (data/guides.mjs) y vale todo el día, noche incluida: la suma `sources()`.
 * Además: `hexes`: hexágonos de más o de menos ese día; y lo que pasa al sacarla (tarot.mjs): `temp`: puntos de golpe
 * temporales para todos; `rest`: a cuántos quita un nivel de cansancio; `inspire`: a cuántos da inspiración (ALL, a todos);
 * `gp`: po para el fondo; `draw`: saca otras tantas cartas menores.
 */
export const ALL = 99;
export const SUITS = Object.freeze({ wands: "fa-solid fa-fire-flame-curved", cups: "fa-solid fa-wine-glass", swords: "fa-solid fa-swords", coins: "fa-solid fa-coins" });
/** Las figuras valen por la carta más alta de su palo y añaden lo suyo. */
export const FIGURES = Object.freeze({ page: { cache: 2 }, knight: { hexes: 1 }, queen: { rest: 1 }, king: { watchDay: 2, watchNight: 2 } });
const FIGURE_WORTH = 12;
const PALO = Object.freeze({
  wands: (n) => ({ dc: [{ kinds: ["nav"], value: n > 5 ? -2 : -1 }] }),
  cups: (n) => ({ temp: n }),
  swords: (n) => ({ init: n > 5 ? 2 : 1 }),
  coins: (n) => ({ gp: 3 * n })
});

const nav = (value) => ({ kinds: ["nav"], value });
/** Los arcanos mayores, en su orden. La XIII no lleva nombre. */
export const MAJOR = Object.freeze([
  { icon: "fa-person-hiking", def: { hexes: 1, dc: [nav(2)] } },
  { icon: "fa-wand-sparkles", def: { dc: [{ kinds: ["nav", "forage", "water", "hunt", "explore"], value: -1 }] } },
  { icon: "fa-book-open", def: { night: 1, adv: ["save:wis"] } },
  { icon: "fa-wheat-awn", def: { supplyFood: 6, dc: [{ kinds: ["forage"], value: -3 }] } },
  { icon: "fa-chess-king", def: { watchDay: 3, watchNight: 3 } },
  { icon: "fa-hands-praying", def: { undead: 3, rest: 1 } },
  { icon: "fa-heart", def: { inspire: 2 } },
  { icon: "fa-horse", def: { hexes: 1, speed: 10 } },
  { icon: "fa-hand-fist", def: { hone: 2 } },
  { icon: "fa-person-cane", def: { day: 2, night: 2 } },
  { icon: "fa-arrows-spin", def: { draw: 2 } },
  { icon: "fa-scale-balanced", def: { init: 1, adv: ["save:dex"] } },
  { icon: "fa-person-falling", def: { hexes: -1, rest: ALL } },
  { icon: "fa-skull", def: { temp: 13, adv: ["save:con"] } },
  { icon: "fa-glass-water", def: { supplyWater: 4, nurse: 1, noMosquitoes: 1 } },
  { icon: "fa-fire", def: { gp: 66, night: -2 } },
  { icon: "fa-tower-observation", def: { cache: 3, shelter: 3, dc: [{ kinds: ["explore"], value: -2 }] } },
  { icon: "fa-star", def: { dc: [nav(-4)] } },
  { icon: "fa-moon", def: { dc: [nav(2)], adv: ["skill:ste"] } },
  { icon: "fa-sun", def: { inspire: ALL } },
  { icon: "fa-bell", def: { undead: 4, hone: 1 } },
  { icon: "fa-earth-americas", def: { hexes: 1, day: 1, night: 1, dc: [nav(-1)] } }
]);
export const ROMAN = Object.freeze(["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]);

const suits = Object.keys(SUITS), figures = Object.keys(FIGURES);
/** Los tres montones: `wands-7`, `cups-queen`, `major-13`. */
export const DECK = Object.freeze({
  numbers: Object.freeze(suits.flatMap(s => Array.from({ length: 10 }, (_, i) => `${s}-${i + 1}`))),
  figures: Object.freeze(suits.flatMap(s => figures.map(f => `${s}-${f}`))),
  major: Object.freeze(MAJOR.map((_, i) => `major-${i}`))
});

/** Una carta por su clave: `{ id, kind, suit, rank, icon, mark, def }`, o null si no existe. */
export function cardOf(id) {
  const [suit, rank] = String(id ?? "").split("-");
  if (suit === "major") { const c = MAJOR[Number(rank)]; return c ? { id, kind: "major", suit, rank: Number(rank), icon: `fa-solid ${c.icon}`, mark: ROMAN[Number(rank)], def: c.def } : null; }
  if (!SUITS[suit]) return null;
  if (FIGURES[rank]) return { id, kind: "figures", suit, rank, icon: SUITS[suit], mark: "", def: { ...PALO[suit](FIGURE_WORTH), ...FIGURES[rank] } };
  const n = Number(rank);
  return n >= 1 && n <= 10 ? { id, kind: "numbers", suit, rank: n, icon: SUITS[suit], mark: String(n), def: PALO[suit](n) } : null;
}
