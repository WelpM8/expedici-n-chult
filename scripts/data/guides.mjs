/**
 * Los guías de Puerto Nyanzaru (y los que trabajan por su cuenta), con lo que aportan y lo que cuestan. Los nombres, lo
 * que cobran, lo que buscan y lo que callan son los de Tomb of Annihilation; las ventajas en cifras son del módulo.
 * Los textos están en `Guides.<clave>`: Name, Title, Perk, Flaw, Deal, Secret, Cue y Say (su voz).
 *
 * `match`: para encontrar su hoja en el mundo. `sur`: su Supervivencia si orienta y no hay hoja. `fee`: po al día;
 * `advance`: días que pide por adelantado. `dc`: partes de CD `{ kinds, value, zones? }`. `watchDay`/`watchNight`:
 * vigías. `day`/`night`: lo que sube (o baja) el d20 de un encuentro. `shelter`/`fire`: esas CD. `cheer`: cada cuántos
 * días anima al grupo. `cue`: cada cuántos días recuerda al DJ lo que trama, y `when` si solo pasa en ciertos días.
 */
const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
const PEAKS = ["mountain", "hill"];

export const GUIDES = Object.freeze({
  azaka: { icon: "fa-solid fa-paw", match: /azaka/i, sur: 5, fee: 5, advance: 30, dc: [{ kinds: ["hunt"], value: -2 }, { kinds: ["nav"], value: 2, zones: PEAKS }], watchNight: 5, cue: { every: 7 } },
  eku: { icon: "fa-solid fa-feather-pointed", match: /\beku\b/i, sur: 6, fee: 5, advance: 30, dc: [{ kinds: ["water"], value: -4 }, { kinds: ["nav"], value: -2 }, { kinds: ["hunt"], value: 2 }], cue: { every: 6 } },
  faroul: { icon: "fa-solid fa-guitar", match: /faroul|gondolo/i, sur: 5, fee: 5, advance: 30, dc: [{ kinds: ["forage"], value: -1 }, { kinds: ["nav"], value: 2 }], cheer: 3, cue: { every: 6 } },
  hew: { icon: "fa-solid fa-hammer", match: /hackinstone|\bhew\b/i, sur: 4, fee: 5, advance: 30, dc: [{ kinds: ["nav"], value: -4, zones: PEAKS }], shelter: -3, night: -1, cue: { every: 4 } },
  musharib: { icon: "fa-solid fa-bone", match: /musharib/i, sur: 5, fee: 5, advance: 0, dc: [{ kinds: ["nav"], value: -2, zones: JUNGLE }], day: 1, fire: 2, cue: { every: 6 } },
  qawasha: { icon: "fa-solid fa-leaf", match: /qawasha|kupalu/i, sur: 5, fee: 5, advance: 0, dc: [{ kinds: ["forage"], value: -4 }], herb: -2, shelter: 2, cue: { every: 6 } },
  river: { icon: "fa-solid fa-cat", match: /river mist|flask of wine|bruma del r[ií]o/i, sur: 6, fee: 4, advance: 0, dc: [{ kinds: ["hunt"], value: -3 }], watchDay: 3, cue: { every: 6 } },
  salida: { icon: "fa-solid fa-map-location-dot", match: /\bsalida\b/i, sur: 5, fee: 5, advance: 30, dc: [{ kinds: ["nav"], value: -4, zones: JUNGLE }], secretNight: -1, cue: { every: 5 } },
  shago: { icon: "fa-solid fa-shield-halved", match: /\bshago\b/i, sur: 3, fee: 5, advance: 30, dc: [{ kinds: ["nav"], value: 1 }], watchDay: 2, watchNight: 3, fire: -2, cue: { every: 6 } }
});
export const GUIDE_KEYS = Object.freeze(Object.keys(GUIDES));
/** Momentos en los que habla. */
export const SAY = Object.freeze(["hello", "clear", "light", "heavy", "storm", "bad", "good", "lost", "camp", "home", "low", "scar"]);
