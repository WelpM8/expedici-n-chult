/**
 * Los guías de la aventura: lo que cobran, lo que aportan y lo que los hace únicos. Datos puros; los textos están en
 * `EXP.Guides.<clave>` (nombre, don, pega, favor, meta, legado, secreto y lo que dicen, cada uno con su voz). Los nombres,
 * lo que buscan y lo que callan son los de Tomb of Annihilation; los precios, los de la mesa; lo demás, del módulo.
 *
 * `sur`: su Supervivencia si orienta y no hay hoja. `fee`: po al día. `advance`: lo que pide por adelantado, `[días, po]`.
 * `tier`: grupo de la lista, del más caro al más barato. `match`: cómo reconocer su hoja en el mundo.
 *
 * El don (siempre) son los campos sueltos: `dc`: partes de CD `{ kinds, value, zones? }`; `watchDay`/`watchNight`: vigías;
 * `day`/`night`: lo que sube (o baja) el d20 de un encuentro; `undead`: lo mismo, solo donde hay amenaza de muertos
 * vivientes; `greaterNight`: solo de noche y con amenaza mayor; `shelter`/`fire`/`herb`: esas CD; `cheer`: cada cuántos días
 * anima al grupo. `flaw` usa los mismos campos y deja de contar con lealtad 10 o más. `legacy`, también: se gana al cumplir
 * su meta y es del grupo para siempre, aunque el guía se vaya.
 *
 * `favor`: `{ rest, when }`: cada cuántos días lo hace y en qué momento (guide-favors.mjs). `likes`/`dislikes`: lo que mueve
 * su lealtad al amanecer (DAY_SIGNS en guide-bond.mjs). `places`: lugares del mapa donde se cumple cada paso de su meta.
 * `cue`: cada cuántos días recuerda al DJ lo que trama.
 */
const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
export const PEAKS = Object.freeze(["mountain", "hill"]);

export const GUIDES = Object.freeze({
  salida: {
    tier: 1, icon: "fa-solid fa-map-location-dot", match: /\bsalida\b/i, sur: 5, fee: 10, advance: [30, 300], cue: { every: 5 },
    dc: [{ kinds: ["nav"], value: -4, zones: JUNGLE }], flaw: { greaterNight: -1 },
    favor: { rest: 3, when: "travel" }, likes: ["arrived", "rushed"], dislikes: ["lost", "idle"],
    legacy: { dc: [{ kinds: ["nav"], value: -1 }], night: 1 }, places: []
  },
  qawasha: {
    tier: 1, icon: "fa-solid fa-leaf", match: /qawasha|kupalu/i, sur: 5, fee: 8, advance: [30, 240], cue: { every: 6 },
    dc: [{ kinds: ["forage"], value: -4 }], herb: -2, flaw: { undead: -2 },
    favor: { rest: 4, when: "any" }, likes: ["foraged", "steady"], dislikes: ["rushed", "spent"],
    legacy: { dc: [{ kinds: ["forage"], value: -2 }], herb: -1 }, places: []
  },
  shago: {
    tier: 1, icon: "fa-solid fa-shield-halved", match: /\bshago\b/i, sur: 7, fee: 7, advance: [30, 210], cue: { every: 6 },
    dc: [{ kinds: ["forage"], value: -2 }], watchDay: 2, watchNight: 3, flaw: { undead: -1 },
    favor: { rest: 3, when: "any" }, likes: ["fought", "tales"], dislikes: ["dodged", "death"],
    legacy: { watchDay: 1, watchNight: 2 }, places: [null, null, /beluarian/i]
  },
  eku: {
    tier: 1, icon: "fa-solid fa-feather-pointed", match: /\beku\b/i, sur: 6, fee: 6, advance: [30, 180], cue: { every: 6 },
    dc: [{ kinds: ["water"], value: -4 }, { kinds: ["nav"], value: -2 }], flaw: { dc: [{ kinds: ["hunt"], value: 2 }] },
    favor: { rest: 5, when: "any" }, likes: ["cared", "omen"], dislikes: ["hunted", "death"],
    legacy: { dc: [{ kinds: ["water"], value: -3 }] }, places: [null, /mbala/i]
  },
  azaka: {
    tier: 2, icon: "fa-solid fa-paw", match: /azaka/i, sur: 5, fee: 8, advance: [30, 150], cue: { every: 7 },
    dc: [{ kinds: ["hunt"], value: -2 }], watchNight: 5, flaw: { dc: [{ kinds: ["nav"], value: 2, zones: PEAKS }] },
    favor: { rest: 3, when: "encounter" }, likes: ["hunted", "home"], dislikes: ["soaked", "rushed"],
    legacy: { dc: [{ kinds: ["hunt"], value: -2 }], watchNight: 1 }, places: [/firefinger|dedo de fuego/i]
  },
  river: {
    tier: 3, icon: "fa-solid fa-cat", match: /river mist|flask of wine|niebla de r[ií]o|bruma del r[ií]o|frasco de vino/i, sur: 6, fee: 5, advance: [10, 50], cue: { every: 6 },
    dc: [{ kinds: ["hunt"], value: -3 }], watchDay: 3, flaw: {},
    favor: { rest: 5, when: "any" }, likes: ["hunted", "cache"], dislikes: ["soaked", "hunger"],
    legacy: { dc: [{ kinds: ["hunt"], value: -1 }], day: 1 }, places: []
  },
  musharib: {
    tier: 4, icon: "fa-solid fa-bone", match: /musharib/i, sur: 5, fee: 4, advance: [20, 80], cue: { every: 6 },
    dc: [{ kinds: ["nav"], value: -2, zones: JUNGLE }], day: 1, flaw: { fire: 2 },
    favor: { rest: 4, when: "camp" }, likes: ["built", "home"], dislikes: ["lost", "noRest"],
    legacy: { shelter: -3, fire: -2 }, places: [/hrakhamar/i]
  },
  hew: {
    tier: 4, icon: "fa-solid fa-hammer", match: /hackinstone|\bhew\b/i, sur: 4, fee: 3, advance: [20, 60], cue: { every: 4 },
    dc: [{ kinds: ["nav"], value: -4, zones: PEAKS }], shelter: -3, flaw: { night: -1 },
    favor: { rest: 4, when: "any" }, likes: ["fought", "built"], dislikes: ["dodged", "thirst"],
    legacy: { dc: [{ kinds: ["nav"], value: -2, zones: PEAKS }], shelter: -2 }, places: [null, /wyrmheart/i]
  },
  faroul: {
    tier: 5, icon: "fa-solid fa-guitar", match: /faroul|gondolo/i, sur: 5, fee: 2, advance: [10, 20], cue: { every: 6 },
    dc: [{ kinds: ["forage"], value: -1 }], cheer: 3, flaw: { dc: [{ kinds: ["nav"], value: 2 }] },
    favor: { rest: 2, when: "travel" }, likes: ["tales", "cook"], dislikes: ["rushed", "hunger"],
    legacy: { dc: [{ kinds: ["explore"], value: -3 }] }, places: [null, /needle|huesos de aguja/i]
  }
});
export const GUIDE_KEYS = Object.freeze(Object.keys(GUIDES));
/** Momentos en los que habla. */
export const SAY = Object.freeze(["hello", "clear", "light", "heavy", "storm", "bad", "good", "lost", "camp", "home", "low", "scar", "clear2", "light2", "camp2", "favor", "loyal", "goal1", "goal2", "legacy"]);
