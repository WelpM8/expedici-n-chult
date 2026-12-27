/**
 * Las dos posadas de Puerto Nyanzaru (1.76.0): cuartos, precios de reserva y lo que hace cada cosa de la carta.
 *
 * La carta, los precios y los rumores salen del diario de la mesa (`inn-journal.mjs`), que manda sobre lo de aquí. Esto es
 * lo que el módulo necesita saber para darles efecto, y una carta corta para quien no tenga esos diarios. Los precios van
 * en piezas de cobre. No copies aquí textos de esos diarios: vienen de un suplemento de otro autor.
 */
const HOUR = 3600;
const add = (key, value) => ({ key, type: "add", value: String(value), priority: null });

/** Hexágono de Puerto Nyanzaru en el mapa de Chult. */
export const PORT_KEY = "0045-0063";
/** Noches seguidas que se pueden pasar de una vez, y rumores que se oyen como mucho en esa tanda. */
export const MAX_NIGHTS = 10, MAX_RUMORS = 3;
/** Días que han de pasar entre dos masajes de piedras calientes. */
export const STONES_EVERY = 2;

/**
 * `rooms`: precio sin comida (`bed`) y con comida (`full`); `hd`: devuelve todos los Dados de Golpe. `mood`: tope hasta el
 * que una noche allí sube la moral. `quiet`: a la primera mañana se pasa una falencia.
 */
export const INNS = Object.freeze({
  lizard: { icon: "fa-solid fa-beer-mug-empty", journal: /lagarto atronador|thundering lizard/i, mood: 1,
    rooms: { dorm: { bed: 50, full: 100 }, room: { bed: 60, full: 110 }, suite: { bed: 90, full: 140, hd: true } } },
  kaya: { icon: "fa-solid fa-moon", journal: /casa de reposo de kaya|kaya.?s house of repose/i, mood: 0, quiet: true,
    rooms: { room: { bed: 100, full: 160, hd: true } } }
});
export const INN_KEYS = Object.freeze(Object.keys(INNS));
/** Cuadra y pienso de un día, para los animales del grupo. */
export const STABLES = Object.freeze({ herbivore: { stall: 100, feed: 10 }, carnivore: { stall: 300, feed: 50 } });
export const STABLE_KEYS = Object.freeze(Object.keys(STABLES));

/**
 * Lo que hace cada cosa. `find`: cómo se reconoce por su nombre (español o inglés); gana la primera de la lista.
 * Comidas especiales (`special`), una por persona y día, con las mismas claves que `data/meals.mjs`. `mood`: anima.
 * `drink`: CD de la salvación contra la intoxicación (la escala de Armería). `carry`: se lleva en la mochila.
 */
const DEFS = [
  // Para llevar: envases enteros antes que la bebida servida.
  ["cask", { find: /gal[oó]n|gallon|barrilito|\bcask\b|botella|bottle/i, carry: "drink", weight: 8 }],
  ["rations", { find: /para llevar|packed lunch|\brations?\b|raciones/i, carry: "rations", weight: 2 }],
  ["cards", { find: /cartas|playing card|three.dragon/i, carry: "card", weight: 0 }],
  ["dice", { find: /\bdados\b|dice/i, carry: "dice", weight: 0 }],
  ["smoke", { find: /tabaco|tobacco|puro\b|cigar|pipa|\bpipe|hierba de pipa/i, carry: "loot", weight: 0 }],
  ["keepsake", { find: /parche|patch|jarra del lagarto|tankard|kikombe/i, carry: "loot", weight: 1 }],
  ["dried", { find: /secado al sol|sun.dried|cacahuetes molidos|groundnuts/i, carry: "food", weight: 0.5 }],
  // La casa.
  ["theater", { find: /teatro|theat(er|re)/i, mood: true }],
  ["stones", { find: /piedras volc|hot stone/i, stones: true }],
  ["massage", { find: /masaje|massage/i, mood: true }],
  ["trim", { find: /cabello|\bbarba\b|\btrim\b/i, fx: { secs: 24 * HOUR, changes: () => [add("system.skills.per.roll.bonus", 1)] } }],
  // Bebidas con alcohol.
  ["evermead", { find: /evermead|aguamiel eterna/i, drink: 15 }],
  ["akpeteshie", { find: /akpeteshie/i, drink: 15 }],
  ["whiskey", { find: /whisk/i, drink: 14 }],
  ["brandy", { find: /brandy/i, drink: 13 }],
  ["fireWine", { find: /vino de fuego|wine, fire|fire wine/i, drink: 12 }],
  ["wine", { find: /\bvino\b|\bwine\b/i, drink: 10 }],
  ["stout", { find: /negra enana|\bstout\b/i, drink: 11 }],
  ["cider", { find: /\bsidra\b|\bcider\b/i, drink: 11 }],
  ["ale", { find: /cerveza|\bale\b|\bbeer\b/i, drink: 9 }],
  ["tej", { find: /\btej\b/i, drink: 10 }],
  // Comidas especiales.
  ["feast", { find: /barbacoa|nyama choma|barbe[cq]ue/i, special: true, fills: true, cheer: 2, mood: true }],
  ["hearty", { find: /desayuno abundante|ankylosaur|anquilosaurio/i, special: true, fills: true, temp: "1d4" }],
  ["spicy", { find: /chakalaka|pimientos|squash and pepper/i, special: true, fills: true, warm: true }],
  ["coffee", { find: /\bcaf[eé]|coffee|kaeth|kahwa/i, special: true, fx: { secs: HOUR, changes: () => [add("system.skills.prc.roll.bonus", 1)] } }],
  ["cocoa", { find: /cacao|cocoa|kakao/i, special: true, fx: { secs: HOUR, changes: () => [add("system.skills.per.roll.bonus", 1)] } }],
  ["tea", { find: /(?:^|\s)té(?=[\s,(]|$)|\btea\b|chatali/i, special: true, fx: { secs: HOUR, changes: () => [add("system.attributes.concentration.roll.bonus", 1)] } }],
  // Comidas de diario: llenan, y nada más. Antes que la fruta: hay gachas con mango.
  ["meal", { find: /desayuno|breakfast|estofado|stew|filete|steak|brocheta|skewer|sopa|soup|quipper|kapenta|muslos|drumstick|bolas de pescado|fish balls/i, fills: true }],
  ["fruit", { find: /zumo|juice|mango|mel[oó]n/i, special: true, thirst: 1 }]
];
export const FARE = Object.freeze(Object.fromEntries(DEFS.map(([key, def]) => [key, Object.freeze({ key, id: `inn-${key}`, ...def })])));
/** Un cóctel de la casa: CD, y lo que le toca a quien lo bebe (1d6), durante una hora. */
export const COCKTAIL = Object.freeze({ key: "cocktail", id: "inn-cocktail", drink: 13, surprise: Object.freeze([
  () => [add("system.skills.prf.roll.bonus", 2)], () => [add("system.skills.ste.roll.bonus", -2)], () => [add("system.attributes.movement.walk", 5)],
  () => [add("system.skills.itm.roll.bonus", 2)], () => [add("system.attributes.init.roll.bonus", -2)], () => [add("system.skills.ath.roll.bonus", 2)]
]) });
/** Qué es ese renglón de la carta, por su nombre y la sección donde está; null si es solo para contarlo. */
export function fareOf(name, section = "") {
  if (/c[oó]ctel|cocktail/i.test(section)) return COCKTAIL;
  return DEFS.map(([key]) => FARE[key]).find(d => d.find.test(name)) ?? null;
}
/** Los platos especiales, por la clave que se apunta en la jornada (`meals.mjs` los lee como un plato de viaje más). */
export const DISH_BY_ID = Object.freeze(Object.fromEntries(Object.values(FARE).filter(d => d.special).map(d => [d.id, d])));

/** Carta corta, para quien no tenga los diarios: claves de `Inn.Fare` y su precio. */
export const PLAIN_MENU = Object.freeze({
  lizard: [["meal", 30], ["hearty", 50], ["spicy", 30], ["fruit", 10], ["coffee", 20], ["tej", 4], ["rations", 50]],
  kaya: [["meal", 30], ["feast", 70], ["tea", 50], ["fruit", 10], ["tej", 4], ["massage", 60], ["stones", 70], ["trim", 30], ["theater", 70], ["rations", 50]]
});
