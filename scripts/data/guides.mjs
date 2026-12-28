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
 * `quiet`: lo que cobra al día si prometen no hacerle preguntas. `cue`: cada cuántos días recuerda al DJ lo que trama. `noPay`: no trabaja por oro, solo por un trato.
 *
 * `paths`: sus dos ramas. El grupo elige una, para siempre; cada una tiene tres rangos (con confianza 3, 8 y 15) que se
 * suman. Usan los campos de arriba y estos: `supplyFood`/`supplyWater`: lo que añade cada noche; `keepFood`: libras frescas
 * que no se estropean; `nurse`: ventaja en la salvación de la mañana contra enfermedades; `noMosquitoes`; `cache`: al buscar
 * alijos; `favorRest`: días menos de descanso del favor (negativo); `stride`: cada cuántos días, 1 hexágono más; `restEvery`:
 * cada cuántos días quita un nivel de cansancio; `dawnHP`: puntos de golpe temporales al amanecer; `init`, `speed` y `adv`
 * (tiradas de roll-modes.mjs): en un efecto que lleva cada miembro del grupo (guide-paths.mjs); `trail`: lo que cambia el
 * rastro de los gigantes de escarcha cada día (giants.mjs); `coin`: po para el fondo por cada alijo encontrado;
 * `bargain`: tanto por ciento menos en las tiendas de Armería y Botica (10 más en el mercado negro); `stash`: frascos del
 * mercado negro en cada alijo que abren; `tarot`: hasta dónde llega el mazo de la carta diaria (tarot.mjs); `reading`: cada
 * cuántos días sale una carta menor sin él;
 * `tidy`: cada cuántos días limpia el equipo de todos y quita un nivel de desgaste; `hone`: daño de más con armas (efecto del grupo).
 *
 * `card`: tiene tarjeta para los jugadores (assets/cards, guide-cards.mjs; se dibujan con tools/cards). Dice su precio: si cambia aquí, hay que rehacerla. `img`: su cara para las ventanas y el chat (la da `guideImg`); solo Artus no la trae. Los que no son de la aventura son de la mesa.
 */
const JUNGLE = ["jungle", "deepJungle", "coastalJungle"];
export const PEAKS = Object.freeze(["mountain", "hill"]);
export const COAST = Object.freeze(["coast", "coastalJungle"]);

export const GUIDES = Object.freeze({
  salida: {
    tier: 1, icon: "fa-solid fa-map-location-dot", img: "modules/expedicion-chult/assets/guides/salida-face.webp", card: true, match: /\bsalida\b/i, sur: 5, fee: 10, advance: [30, 300], cue: { every: 5 },
    dc: [{ kinds: ["nav"], value: -4, zones: JUNGLE }], flaw: { greaterNight: -1 },
    favor: { rest: 3, when: "travel" }, likes: ["arrived", "rushed"], dislikes: ["lost", "idle"],
    legacy: { dc: [{ kinds: ["nav"], value: -1 }], night: 1 }, places: [],
    paths: {
      trails: [{ dc: [{ kinds: ["nav"], value: -1 }] }, { stride: 4 }, { cache: 2, favorRest: -1 }],
      friends: [{ day: 1 }, { watchDay: 2, greaterNight: 1 }, { night: 1, watchNight: 2 }]
    }
  },
  qawasha: {
    tier: 1, icon: "fa-solid fa-leaf", img: "modules/expedicion-chult/assets/guides/qawasha-face.webp", card: true, match: /qawasha|kupalu/i, sur: 5, fee: 8, advance: [30, 240], cue: { every: 6 },
    dc: [{ kinds: ["forage"], value: -4 }], herb: -2, flaw: { undead: -2 },
    favor: { rest: 4, when: "any" }, likes: ["foraged", "steady"], dislikes: ["rushed", "spent"],
    legacy: { dc: [{ kinds: ["forage"], value: -2 }], herb: -1 }, places: [],
    paths: {
      garden: [{ supplyFood: 4 }, { nurse: 1 }, { restEvery: 3 }],
      wardens: [{ undead: 1 }, { dawnHP: 5 }, { undead: 1, init: 2 }]
    }
  },
  shago: {
    tier: 1, icon: "fa-solid fa-shield-halved", img: "modules/expedicion-chult/assets/guides/shago-face.webp", card: true, match: /\bshago\b/i, sur: 7, fee: 7, advance: [30, 210], cue: { every: 6 },
    dc: [{ kinds: ["forage"], value: -2 }], watchDay: 2, watchNight: 3, flaw: { undead: -1 },
    favor: { rest: 3, when: "any" }, likes: ["fought", "tales"], dislikes: ["dodged", "death"],
    legacy: { watchDay: 1, watchNight: 2 }, places: [null, null, /beluarian/i],
    paths: {
      shield: [{ dawnHP: 5 }, { watchNight: 2 }, { dawnHP: 5, night: 1 }],
      spear: [{ dc: [{ kinds: ["hunt"], value: -2 }] }, { init: 2 }, { adv: ["init"], favorRest: -1 }]
    }
  },
  eku: {
    tier: 1, icon: "fa-solid fa-feather-pointed", img: "modules/expedicion-chult/assets/guides/eku-face.webp", card: true, match: /\beku\b/i, sur: 6, fee: 6, advance: [30, 180], cue: { every: 6 },
    dc: [{ kinds: ["water"], value: -4 }, { kinds: ["nav"], value: -2 }], flaw: { dc: [{ kinds: ["hunt"], value: 2 }] },
    favor: { rest: 5, when: "any" }, likes: ["cared", "omen"], dislikes: ["hunted", "death"],
    legacy: { dc: [{ kinds: ["water"], value: -3 }] }, places: [null, /mbala/i],
    paths: {
      springs: [{ supplyWater: 3 }, { restEvery: 4 }, { nurse: 1, noMosquitoes: 1 }],
      feathers: [{ dc: [{ kinds: ["nav"], value: -1 }] }, { night: 1 }, { day: 1, adv: ["save:wis"] }]
    }
  },
  azaka: {
    tier: 2, icon: "fa-solid fa-paw", img: "modules/expedicion-chult/assets/guides/azaka-face.webp", card: true, match: /azaka/i, sur: 5, fee: 8, advance: [30, 150], cue: { every: 7 },
    dc: [{ kinds: ["hunt"], value: -2 }], watchNight: 5, flaw: { dc: [{ kinds: ["nav"], value: 2, zones: PEAKS }] },
    favor: { rest: 3, when: "encounter" }, likes: ["hunted", "home"], dislikes: ["soaked", "rushed"],
    legacy: { dc: [{ kinds: ["hunt"], value: -2 }], watchNight: 1 }, places: [/firefinger|dedo de fuego/i],
    paths: {
      huntress: [{ dc: [{ kinds: ["hunt"], value: -2 }] }, { supplyFood: 5 }, { adv: ["init"] }],
      shadow: [{ watchDay: 2 }, { day: 1 }, { night: 1, adv: ["skill:ste"] }]
    }
  },
  river: {
    tier: 3, icon: "fa-solid fa-cat", img: "modules/expedicion-chult/assets/guides/river-face.webp", card: true, match: /river mist|flask of wine|niebla de r[ií]o|bruma del r[ií]o|frasco de vino/i, sur: 6, fee: 5, advance: [10, 50], cue: { every: 6 },
    dc: [{ kinds: ["hunt"], value: -3 }], watchDay: 3, flaw: {},
    favor: { rest: 5, when: "any" }, likes: ["hunted", "cache"], dislikes: ["soaked", "hunger"],
    legacy: { dc: [{ kinds: ["hunt"], value: -1 }], day: 1 }, places: [],
    paths: {
      smugglers: [{ cache: 1 }, { noMosquitoes: 1 }, { favorRest: -2 }],
      acrobat: [{ watchNight: 2 }, { stride: 4 }, { speed: 5, init: 1 }]
    }
  },
  musharib: {
    tier: 4, icon: "fa-solid fa-bone", img: "modules/expedicion-chult/assets/guides/musharib-face.webp", card: true, match: /musharib/i, sur: 5, fee: 4, advance: [20, 80], cue: { every: 6 },
    dc: [{ kinds: ["nav"], value: -2, zones: JUNGLE }], day: 1, flaw: { fire: 2 },
    favor: { rest: 4, when: "camp" }, likes: ["built", "home"], dislikes: ["lost", "noRest"],
    legacy: { shelter: -3, fire: -2 }, places: [/hrakhamar/i],
    paths: {
      mason: [{ shelter: -2, fire: -2 }, { watchNight: 2 }, { night: 2 }],
      clan: [{ dc: [{ kinds: ["explore"], value: -2 }] }, { cache: 2 }, { dawnHP: 8 }]
    }
  },
  hew: {
    tier: 4, icon: "fa-solid fa-hammer", img: "modules/expedicion-chult/assets/guides/hew-face.webp", card: true, match: /hackinstone|\bhew\b/i, sur: 4, fee: 3, advance: [20, 60], cue: { every: 4 },
    dc: [{ kinds: ["nav"], value: -4, zones: PEAKS }], shelter: -3, flaw: { night: -1 },
    favor: { rest: 4, when: "any" }, likes: ["fought", "built"], dislikes: ["dodged", "thirst"],
    legacy: { dc: [{ kinds: ["nav"], value: -2, zones: PEAKS }], shelter: -2 }, places: [null, /wyrmheart/i],
    paths: {
      forge: [{ fire: -3 }, { dawnHP: 6 }, { init: 2, adv: ["save:con"] }],
      tunnels: [{ dc: [{ kinds: ["nav"], value: -2, zones: PEAKS }] }, { stride: 4 }, { night: 2 }]
    }
  },
  faroul: {
    tier: 5, icon: "fa-solid fa-guitar", img: "modules/expedicion-chult/assets/guides/faroul-face.webp", card: true, match: /faroul|gondolo/i, sur: 5, fee: 2, advance: [10, 20], cue: { every: 6 },
    dc: [{ kinds: ["forage"], value: -1 }], cheer: 3, haul: 600, flaw: { dc: [{ kinds: ["nav"], value: 2 }] },
    favor: { rest: 2, when: "travel" }, likes: ["tales", "cook"], dislikes: ["rushed", "hunger"],
    legacy: { dc: [{ kinds: ["explore"], value: -3 }] }, places: [null, /needle|huesos de aguja/i],
    paths: {
      kitchen: [{ supplyFood: 3 }, { keepFood: 10 }, { cheer: 2, dawnHP: 5 }],
      star: [{ dc: [{ kinds: ["explore"], value: -2 }] }, { stride: 5 }, { cache: 2, init: 1 }]
    }
  },
  // Artus lleva el Anillo del Invierno: no cuesta oro, cuesta gigantes de escarcha (giants.mjs).
  artus: {
    tier: 6, icon: "fa-solid fa-snowflake", match: /artus|dragonbait/i, sur: 6, fee: 0, advance: [0, 0], noPay: true, cue: { every: 5 },
    dc: [{ kinds: ["nav"], value: -2 }], watchNight: 3, supplyWater: 4, flaw: { day: -1 },
    favor: { rest: 4, when: "any" }, likes: ["arrived", "cared"], dislikes: ["idle", "death"],
    legacy: { supplyWater: 3, watchNight: 1 }, places: [/orolunga/i, /mezro/i],
    paths: {
      ring: [{ supplyWater: 4, trail: 1 }, { stride: 3 }, { night: 2, favorRest: -1 }],
      dragonbait: [{ watchNight: 2, undead: 1 }, { dawnHP: 6, trail: -1 }, { nurse: 1, adv: ["save:wis"] }]
    }
  },
  // De la mesa: tortuga, contador del barco de Lucky Jack. El más caro, y él sabe por qué necesita la plata.
  roshan: {
    tier: 0, icon: "fa-solid fa-coins", img: "modules/expedicion-chult/assets/guides/roshan-face.webp", card: true, match: /roshan|blackwater/i, sur: 4, fee: 20, advance: [30, 600], cue: { every: 5 },
    dc: [{ kinds: ["explore"], value: -4 }, { kinds: ["nav"], value: -4, zones: COAST }], cache: 2, flaw: { day: -1, shelter: 2 },
    favor: { rest: 5, when: "travel" }, likes: ["cache", "steady"], dislikes: ["rushed", "lost"],
    legacy: { dc: [{ kinds: ["nav"], value: -2, zones: COAST }], cache: 1 }, places: [/jahaka/i, /bay of chult|bah[ií]a de chult/i],
    paths: {
      plunder: [{ coin: 15 }, { cache: 2 }, { coin: 15, favorRest: -2 }],
      crew: [{ watchNight: 2 }, { supplyFood: 4 }, { init: 2, dawnHP: 6 }]
    }
  },
  // De la mesa: tabaxi de otro plano. Cuida las armas mejor que nadie, y huye de una deuda que no es suya.
  beatrix: {
    tier: 2, icon: "fa-solid fa-gun", img: "modules/expedicion-chult/assets/guides/beatrix-face.webp", card: true, match: /beatrix/i, sur: 5, fee: 9, advance: [30, 225], cue: { every: 5 },
    dc: [{ kinds: ["hunt"], value: -2 }], watchDay: 2, tidy: 2, flaw: { watchNight: -2 },
    favor: { rest: 4, when: "any" }, likes: ["tales", "cared"], dislikes: ["soaked", "spent"],
    legacy: { tidy: 3 }, places: [/beluarian/i],
    paths: {
      door: [{ tidy: 1 }, { hone: 1 }, { dawnHP: 5, favorRest: -1 }],
      duel: [{ init: 2 }, { day: 1, adv: ["save:dex"] }, { hone: 2 }]
    }
  },
  // De la mesa: grung bardo. Su música es buena; su poesía, un arma. A cada favor le pone un verso (`Poems`).
  lyricus: {
    tier: 4, icon: "fa-solid fa-frog", img: "modules/expedicion-chult/assets/guides/lyricus-face.webp", card: true, match: /lyricus/i, sur: 4, fee: 4, advance: [30, 100], cue: { every: 5 },
    dc: [{ kinds: ["water"], value: -2 }], cheer: 3, noMosquitoes: 1, flaw: { dc: [{ kinds: ["hunt"], value: 2 }], night: -1 },
    favor: { rest: 4, when: "any" }, likes: ["soaked", "tales"], dislikes: ["dodged", "idle"],
    legacy: { cheer: 5 }, places: [/dungrunglung/i, /star goddess|diosa de las estrellas|narwhal|narval|camp righteous|campamento (justo|recto)/i, /nyanzaru/i],
    paths: {
      songs: [{ cheer: 2 }, { restEvery: 4 }, { init: 1, adv: ["save:wis"] }],
      poems: [{ day: 1 }, { cache: 2 }, { night: 2 }]
    }
  },
  // De la mesa: forjado, cartomante y clérigo de Tymora. Cobra menos a quien no pregunta. Su mazo está en data/tarot.mjs.
  trece: {
    tier: 2, icon: "fa-solid fa-clone", img: "modules/expedicion-chult/assets/guides/trece-face.webp", card: true, match: /\btrece\b|\bthirteen\b/i, sur: 9, fee: 15, quiet: 10, advance: [30, 450], cue: { every: 5 },
    dc: [{ kinds: ["nav"], value: -2 }], watchNight: 5, undead: 2, flaw: { dc: [{ kinds: ["water", "forage"], value: 2 }] },
    favor: { rest: 4, when: "any" }, likes: ["cared", "mended"], dislikes: ["spent", "death"],
    legacy: { reading: 3 }, places: [null, null, /nyanzaru/i],
    paths: {
      market: [{ bargain: 10 }, { stash: 1 }, { bargain: 10, cache: 2 }],
      tarot: [{ tarot: 1 }, { tarot: 2 }, { tarot: 3 }]
    }
  }
});
export const GUIDE_KEYS = Object.freeze(Object.keys(GUIDES));
/** Grupos de la lista, en su orden. */
export const TIERS = Object.freeze([0, 1, 2, 3, 4, 5, 6]);
/** En qué ayuda cada campo, para buscar guía por lo que hace falta. */
const HELPS = Object.freeze({
  route: { dc: ["nav"], fields: ["stride", "speed"] }, food: { dc: ["forage", "hunt"], fields: ["supplyFood", "keepFood"] }, water: { dc: ["water"], fields: ["supplyWater"] },
  night: { dc: [], fields: ["watchNight", "night", "shelter", "fire"] }, health: { dc: [], fields: ["herb", "nurse", "noMosquitoes", "restEvery", "dawnHP"] }, fight: { dc: [], fields: ["init", "adv", "hone"] }, gear: { dc: [], fields: ["tidy", "hone"] }, loot: { dc: ["explore"], fields: ["cache", "coin", "bargain", "stash"] }
});
export const NEED_KEYS = Object.freeze(Object.keys(HELPS));
/** En qué ayuda un guía: con su don («now») o con alguna de sus ramas («path»). */
export function guideHelps(key, need) {
  const { dc, fields } = HELPS[need], g = GUIDES[key];
  const good = (def) => (def.dc ?? []).some(p => p.value < 0 && p.kinds.some(k => dc.includes(k))) || fields.some(f => (["shelter", "fire", "herb"].includes(f) ? def[f] < 0 : Array.isArray(def[f]) ? def[f].length : def[f] > 0));
  return good(g) ? "now" : Object.values(g.paths).flat().some(good) ? "path" : null;
}
/** Momentos en los que habla. */
export const SAY = Object.freeze(["hello", "clear", "light", "heavy", "storm", "bad", "good", "lost", "camp", "home", "low", "scar", "clear2", "light2", "camp2", "favor", "loyal", "path", "rank", "goal1", "goal2", "legacy"]);
