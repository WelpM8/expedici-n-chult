/**
 * Los guías de Puerto Nyanzaru (y los que trabajan por su cuenta), con lo que aportan y lo que cuestan. Los nombres, lo
 * que buscan y lo que callan son los de Tomb of Annihilation; los precios, los de la mesa; las ventajas en cifras, del módulo.
 * Los textos están en `Guides.<clave>`: Name, Title, Perk, Flaw, Deal, Secret, Cue y Say (su voz).
 *
 * `match`: para encontrar su hoja en el mundo. `sur`: su Supervivencia si orienta y no hay hoja. `fee`: po al día;
 * `advance`: lo que pide por adelantado, `[días, po]`; `tier`: grupo de la lista, del más caro al más barato. `dc`: partes de CD `{ kinds, value, zones? }`. `watchDay`/`watchNight`:
 * vigías. `day`/`night`: lo que sube (o baja) el d20 de un encuentro; `undead`, solo donde hay amenaza de muertos vivientes. `shelter`/`fire`: esas CD. `cheer`: cada cuántos
 * días anima al grupo. `cue`: cada cuántos días recuerda al DJ lo que trama, y `when` si solo pasa en ciertos días.
 */
const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
const PEAKS = ["mountain", "hill"];

export const GUIDES = Object.freeze({
  salida: { tier: 1, icon: "fa-solid fa-map-location-dot", match: /\bsalida\b/i, sur: 5, fee: 10, advance: [30, 300], dc: [{ kinds: ["nav"], value: -4, zones: JUNGLE }], secretNight: -1, cue: { every: 5 } },
  qawasha: { tier: 1, icon: "fa-solid fa-leaf", match: /qawasha|kupalu/i, sur: 5, fee: 8, advance: [30, 240], dc: [{ kinds: ["forage"], value: -4 }], herb: -2, undead: -2, cue: { every: 6 } },
  shago: { tier: 1, icon: "fa-solid fa-shield-halved", match: /\bshago\b/i, sur: 7, fee: 7, advance: [30, 210], dc: [{ kinds: ["forage"], value: -2 }], watchDay: 2, watchNight: 3, undead: -1, cue: { every: 6 } },
  eku: { tier: 1, icon: "fa-solid fa-feather-pointed", match: /\beku\b/i, sur: 6, fee: 6, advance: [30, 180], dc: [{ kinds: ["water"], value: -4 }, { kinds: ["nav"], value: -2 }, { kinds: ["hunt"], value: 2 }], cue: { every: 6 } },
  azaka: { tier: 2, icon: "fa-solid fa-paw", match: /azaka/i, sur: 5, fee: 8, advance: [30, 150], dc: [{ kinds: ["hunt"], value: -2 }, { kinds: ["nav"], value: 2, zones: PEAKS }], watchNight: 5, cue: { every: 7 } },
  river: { tier: 3, icon: "fa-solid fa-cat", match: /river mist|flask of wine|niebla de r[ií]o|bruma del r[ií]o|frasco de vino/i, sur: 6, fee: 5, advance: [10, 50], dc: [{ kinds: ["hunt"], value: -3 }], watchDay: 3, cue: { every: 6 } },
  musharib: { tier: 4, icon: "fa-solid fa-bone", match: /musharib/i, sur: 5, fee: 4, advance: [20, 80], dc: [{ kinds: ["nav"], value: -2, zones: JUNGLE }], day: 1, fire: 2, cue: { every: 6 } },
  hew: { tier: 4, icon: "fa-solid fa-hammer", match: /hackinstone|\bhew\b/i, sur: 4, fee: 3, advance: [20, 60], dc: [{ kinds: ["nav"], value: -4, zones: PEAKS }], shelter: -3, night: -1, cue: { every: 4 } },
  faroul: { tier: 5, icon: "fa-solid fa-guitar", match: /faroul|gondolo/i, sur: 5, fee: 2, advance: [10, 20], dc: [{ kinds: ["forage"], value: -1 }, { kinds: ["nav"], value: 2 }], cheer: 3, cue: { every: 6 } }
});
export const GUIDE_KEYS = Object.freeze(Object.keys(GUIDES));
/** Momentos en los que habla. */
export const SAY = Object.freeze(["hello", "clear", "light", "heavy", "storm", "bad", "good", "lost", "camp", "home", "low", "scar"]);
