/**
 * Las dos posadas de Puerto Nyanzaru (1.76.0; carta completa, 1.77.0): cuartos, precios de reserva y lo que hace cada cosa.
 *
 * La carta, los precios y los rumores salen del diario de la mesa (`inn-journal.mjs`), que manda sobre lo de aquí. Esto es
 * lo que el módulo necesita saber para darles efecto, y una carta corta para quien no tenga esos diarios. Los precios van
 * en piezas de cobre. No copies aquí textos de esos diarios: vienen de un suplemento de otro autor. La historia de cada
 * cosa (`Inn.Fare.<clave>.Lore`) es nuestra.
 */
import { WHEN, rollWhen } from "../roll-modes.mjs";

export const HOUR = 3600;
const add = (key, value) => ({ key, type: "add", value: String(value), priority: null });

/** Hexágono de Puerto Nyanzaru en el mapa de Chult, y cómo se reconoce la escena de la ciudad. */
export const PORT_KEY = "0045-0063", PORT_SCENE = /nyanzaru/i;
/** Noches seguidas que se pueden pasar de una vez, y rumores que se oyen como mucho en esa tanda. */
export const MAX_NIGHTS = 10, MAX_RUMORS = 3;
/** Días que han de pasar entre dos masajes de piedras calientes. */
export const STONES_EVERY = 2;
/** Estampas de la noche de cada posada (`Inn.Night.<posada>.<n>`). */
export const NIGHT_TALES = 6;

/**
 * `rooms`: precio sin comida (`bed`) y con comida (`full`); `hd`: devuelve todos los Dados de Golpe. `mood`: tope hasta el
 * que una noche allí sube la moral. `quiet`: a la primera mañana se pasa una falencia. `price`: por cuánto se multiplica
 * la carta (el DJ lo cambia en la ventana). `hours` y `temp`: en su mesa, lo que dura 1 hora dura eso, y los puntos de
 * golpe temporales de más.
 */
export const INNS = Object.freeze({
  lizard: { icon: "fa-solid fa-beer-mug-empty", journal: /lagarto atronador|thundering lizard/i, mood: 1, price: 1, hours: 1, temp: 0,
    rooms: { dorm: { bed: 50, full: 100 }, room: { bed: 60, full: 110 }, suite: { bed: 90, full: 140, hd: true } } },
  kaya: { icon: "fa-solid fa-moon", journal: /casa de reposo de kaya|kaya.?s house of repose/i, mood: 0, quiet: true, price: 2, hours: 4, temp: 2,
    rooms: { room: { bed: 100, full: 160, hd: true } } }
});
export const INN_KEYS = Object.freeze(Object.keys(INNS));
export const PRICE_STEPS = Object.freeze([1, 1.5, 2, 2.5, 3, 4]);
/** Cuadra y pienso de un día, para los animales del grupo. */
export const STABLES = Object.freeze({ herbivore: { stall: 100, feed: 10 }, carnivore: { stall: 300, feed: 50 } });
export const STABLE_KEYS = Object.freeze(Object.keys(STABLES));

/** Lo que se puede subir o bajar: la clave de `Inn.Stat` y el campo de dnd5e. */
const FIELD = { init: "system.attributes.init.roll.bonus", conc: "system.attributes.concentration.roll.bonus", speed: "system.attributes.movement.bonus",
  conSave: "system.abilities.con.save.roll.bonus", wisSave: "system.abilities.wis.save.roll.bonus" };
export const STATS = Object.freeze(["acr", "ani", "arc", "ath", "dec", "his", "ins", "itm", "inv", "med", "nat", "prc", "prf", "per", "rel", "slt", "ste", "sur", ...Object.keys(FIELD)]);
/** Los cambios de efecto de `up` (`[estadística, cuánto]`) y `adv` («afraid», «charm»). */
export const changesOf = ({ up = [], adv = null }) => [...up.map(([stat, n]) => add(FIELD[stat] ?? `system.skills.${stat}.roll.bonus`, n)),
  ...(adv === "afraid" ? [rollWhen("save:all", "adv", WHEN.frightened)] : adv === "charm" ? [rollWhen("save:all", "adv", "riderStatuses?.charmed")] : [])];

const IMG = { drinks: "icons/consumables/drinks/", food: "icons/consumables/food/", potions: "icons/consumables/potions/", games: "icons/sundries/gaming/" };
const cup = (x) => `${IMG.drinks}${x}.webp`, plate = (x) => `${IMG.food}${x}.webp`, vial = (x) => `${IMG.potions}${x}.webp`;
const STEW = plate("bowl-stew-brown"), RED = plate("bowl-stew-tofu-potato-red"), SOUP = plate("soup-broth-bowl-wooden-yellow"), LEG = plate("cooked-drumstick-chicken-turkey-brown"), RIBS = plate("cooked-ribs-rack-glazed-bones-brown-white");
const BREAD = "icons/consumables/grains/bread-loaf-boule-rustic-brown.webp", GRAIN = "icons/consumables/grains/sack-oats-glowing-white.webp", FRUIT = "icons/consumables/fruit/huckleberry.webp", LEAF = "icons/consumables/plants/leaf-herb-green.webp", HERBS = "icons/consumables/plants/herb-marjoram-basil-oregano-leaf-bunch-green.webp";
const BOWL = "icons/tools/cooking/bowl-steaming-brown.webp", JUG = "icons/consumables/drinks/alcohol-jug-spirits-brown.webp";

/**
 * Cada cosa de la carta. `find`: cómo se reconoce por su nombre (español o inglés); gana la primera de la lista.
 * `slot`: qué clase de cosa es. De cada clase, solo la primera del día hace efecto: `dish`, `drink`, `smoke`, `game` y
 * `show`; en `spa`, cada tratamiento cuenta aparte y no se repite el mismo día. `goods` y `gear` se compran, sin más.
 * Lo que hace: `up`, `adv`, `fills` (no hace falta más comida), `plain` (llena, pero no gasta el plato del día), `temp`,
 * `thirst` y `cool` (CD de la sed y del calor), `warm` (temblores), `mood` (anima), `cheer` (velada), `stones`, `flip`
 * (una u otra, a suertes), `day` (hasta el amanecer). `drink`: CD contra la intoxicación (la escala de Armería).
 * `carry`: va a la mochila, `{ kind, uses, weight }`; si tiene efecto, lo hace al usarla.
 */
const dish = (find, img, x = {}) => ({ find, slot: "dish", img, ...x }), pour = (find, img, x = {}) => ({ find, slot: "drink", img, ...x });
const smoke = (find, img, uses, x = {}) => ({ find, slot: "smoke", img, carry: { kind: "smoke", uses, weight: 0 }, ...x }), spa = (find, img, x = {}) => ({ find, slot: "spa", img, day: true, ...x });
const mix = (find, img, x) => ({ find, slot: "drink", img, drink: 13, cocktail: true, ...x });
const DEFS = {
  // Cócteles de la casa: se reconocen por el nombre, antes que el café o el té que lleven dentro.
  zariel: mix(/zariel/i, vial("bottle-round-corked-red"), { up: [["itm", 2], ["per", -2]] }),
  blueMoon: mix(/luna azul|blue moon|moonsea/i, vial("bottle-round-corked-blue"), { up: [["prc", 2], ["init", -2]] }),
  halruaa: mix(/halrua/i, vial("bottle-round-corked-cyan"), { up: [["arc", 2], ["ath", -2]] }),
  beach: mix(/en la playa|on the beach/i, vial("bottle-round-corked-orange"), { up: [["prf", 2], ["ste", -2]] }),
  mule: mix(/immilmar/i, vial("bottle-round-corked-yellow"), { up: [["ath", 2], ["acr", -2]] }),
  matron: mix(/madre matrona|matron mother/i, vial("bottle-round-corked-pink"), { up: [["dec", 2], ["ins", -2]] }),
  moonshae: mix(/moonshae/i, cup("mug-brown"), { up: [["init", 2], ["slt", -2]] }),
  twoMoons: mix(/shar y sel|shar and sel/i, vial("potion-bottle-corked-purple"), { flip: [[["ste", 2]], [["prc", 2]]] }),
  rashemi: mix(/rashem/i, cup("bottle-ceramic-white"), { up: [["sur", 2], ["inv", -2]] }),
  // Para llevar.
  rations: { find: /para llevar|packed lunch|\brations?\b|raciones/i, slot: "goods", img: BREAD, carry: { kind: "rations", weight: 2 } },
  groundnuts: { find: /cacahuetes molidos|groundnuts/i, slot: "goods", img: GRAIN, carry: { kind: "food", weight: 0.5 } },
  dried: { find: /secado al sol|sun.dried/i, slot: "goods", img: FRUIT, carry: { kind: "food", weight: 0.5 } },
  dragonAnte: { find: /tres dragones|three.dragon/i, slot: "game", img: `${IMG.games}playing-cards-black.webp`, up: [["dec", 1]], carry: { kind: "card", weight: 0 } },
  cards: { find: /cartas|playing card/i, slot: "game", img: `${IMG.games}playing-cards.webp`, up: [["ins", 1]], carry: { kind: "card", weight: 0 } },
  dice: { find: /\bdados\b|\bdice\b/i, slot: "game", img: `${IMG.games}dice-runed-brown.webp`, up: [["init", 1]], carry: { kind: "dice", weight: 0 } },
  tankard: { find: /jarra del lagarto|lizard tankard|kikombe/i, slot: "gear", img: cup("alcohol-beer-stein-wooden-brown"), carry: { kind: "gear", weight: 1 } },
  patch: { find: /parche|\bpatch\b/i, slot: "gear", img: "icons/sundries/gaming/rune-card.webp", carry: { kind: "gear", weight: 0 } },
  waterPipe: { find: /pipa de agua|cachimba|water.?pipe|hookah/i, slot: "smoke", img: cup("tea-jug-gourd-brown"), up: [["arc", 1]] },
  woodPipe: { find: /pipa de madera|wooden pipe/i, slot: "gear", img: cup("cup-wooden-brown"), carry: { kind: "gear", weight: 0 } },
  nettle: smoke(/ortiga|nettle/i, HERBS, 5, { up: [["speed", 5]] }),
  nexalan: smoke(/nexal/i, LEAF, 5, { up: [["rel", 1]] }),
  murkyCigar: smoke(/caballero turbio|murky gentleman/i, HERBS, 1, { up: [["dec", 1]] }),
  cigar: smoke(/\bpuro\b|\bcigar\b/i, LEAF, 1, { up: [["itm", 1]] }),
  cigarette: smoke(/cigarrillo|cigarette/i, LEAF, 1, { up: [["slt", 1]] }),
  tobacco: smoke(/tabaco|tobacco|pipeweed/i, LEAF, 5, { up: [["nat", 1]] }),
  // La casa.
  theater: { find: /teatro|theat(er|re)/i, slot: "show", img: "icons/sundries/gaming/rune-card.webp", mood: true },
  mask: spa(/mascarilla|face mask|facial/i, vial("potion-flask-corked-green"), { cool: 1 }),
  stones: spa(/piedras volc|hot stone/i, "icons/commodities/gems/gem-rough-ball-purple.webp", { stones: true }),
  massage: spa(/masaje|massage/i, vial("bottle-round-yellow"), { mood: true }),
  trim: spa(/cabello|\bbarba\b|\btrim\b/i, vial("bottle-spray-blue"), { up: [["per", 1]] }),
  manicure: spa(/manicur/i, vial("bottle-heart-pink"), { up: [["slt", 1]] }),
  pedicure: spa(/pedicur/i, vial("bottle-corked-brown"), { up: [["ste", 1]] }),
  // Bebidas con alcohol.
  evermead: pour(/evermead|aguamiel eterna/i, cup("mug-gold-honey"), { drink: 15, temp: "2d6", adv: "charm", mood: true }),
  akpeteshie: pour(/akpeteshie/i, cup("bottle-ceramic-white"), { drink: 15, adv: "afraid" }),
  whiskey: pour(/whisk/i, cup("alcohol-spirits-bottle-blue"), { drink: 14, up: [["wisSave", 1]] }),
  figBrandy: pour(/brandy/i, cup("bottle-wine-purple"), { drink: 13, up: [["conSave", 1]] }),
  fireWine: pour(/vino de fuego|wine, fire|fire ?wine/i, cup("bottle-wine-red"), { drink: 12, temp: "1d6" }),
  fineWine: pour(/vino de calidad|fine wine|wine, fine/i, cup("bottle-wine-red"), { drink: 12, up: [["his", 1]] }),
  lycheeWine: pour(/lichi|lychee/i, cup("cup-ceramic-white"), { drink: 10, up: [["ins", 1]] }),
  mangoWine: pour(/vino de mango|mango wine/i, cup("mug-amber-spice"), { drink: 10, up: [["per", 1]] }),
  spicedWine: pour(/vino especiado|spiced wine/i, cup("mug-amber-spice"), { drink: 10, warm: true }),
  wine: pour(/\bvino\b|\bwine\b/i, cup("bottle-wine-red"), { drink: 10, up: [["ins", 1]] }),
  stout: pour(/negra enana|\bstout\b/i, cup("mug-beer-dark"), { drink: 11, temp: "1d4" }),
  cider: pour(/\bsidra\b|\bcider\b/i, cup("mug-beer-light"), { drink: 11, up: [["acr", 1]] }),
  darkAle: pour(/sombr[ií]a|shadowdark/i, cup("mug-beer-dark"), { drink: 9, up: [["ste", 1]] }),
  goldenAle: pour(/dorado|golden/i, cup("mug-beer-yellow"), { drink: 9, up: [["ath", 1]] }),
  ale: pour(/cerveza|\bale\b|\bbeer\b/i, cup("mug-beer-amber"), { drink: 9, up: [["ath", 1]] }),
  tej: pour(/\btej\b/i, cup("mug-gold-honey"), { drink: 10, up: [["prf", 1]] }),
  // Bebidas sin alcohol.
  coffee: pour(/\bcaf[eé]|coffee|kaeth|kahwa/i, cup("mug-brown"), { up: [["prc", 1]] }),
  cocoa: pour(/cacao|cocoa|kakao/i, cup("cup-wooden-brown"), { up: [["per", 1]] }),
  highTea: dish(/t[eé] de la tarde|afternoon tea|high tea/i, cup("cup-tea-green"), { up: [["conc", 1], ["his", 1]] }),
  tea: pour(/(?:^|\s)té(?=[\s,(:]|$)|\btea\b|chatali/i, cup("cup-tea-green"), { up: [["conc", 1]] }),
  juice: pour(/zumo|jugo|juice/i, vial("bottle-round-corked-orange"), { thirst: 2 }),
  water: pour(/\bagua\b|\bwater\b/i, cup("cup-ceramic-white"), { thirst: 1 }),
  // Platos. Los que llevan pan de acompañamiento, antes que el pan.
  feast: dish(/barbacoa|nyama choma|barbe[cq]ue/i, RIBS, { fills: true, cheer: 2, mood: true }),
  hearty: dish(/desayuno abundante|hearty breakfast|panceta de anquilosaurio|ankylosaur/i, LEG, { fills: true, temp: "1d4" }),
  porridge: dish(/desayuno|breakfast|gachas|porridge/i, BOWL, { fills: true, up: [["init", 1]] }),
  chickpeas: dish(/garbanzo|chickpea|ndengu/i, STEW, { fills: true, up: [["sur", 1]] }),
  chakalaka: dish(/chakalaka/i, RED, { fills: true, warm: true }),
  pumpkin: dish(/calabaza|pumpkin|squash/i, SOUP, { fills: true, warm: true }),
  hadroStew: dish(/estofado de hadrosaurio|hadrosaur stew|ndizi/i, STEW, { fills: true, temp: "1d6" }),
  hadroSteak: dish(/hadrosaur/i, RIBS, { fills: true, temp: "1d6" }),
  raptor: dish(/velociraptor|raptor|miguu/i, LEG, { fills: true, up: [["speed", 5]] }),
  shrimp: dish(/camar[oó]n|shrimp|sisi/i, RED, { fills: true, up: [["acr", 1]] }),
  kapenta: dish(/kapenta/i, STEW, { fills: true, up: [["nat", 1]] }),
  quipper: dish(/quipper/i, STEW, { fills: true, up: [["itm", 1]] }),
  fishBalls: dish(/bolas de pescado|fish ?balls|samaki/i, SOUP, { fills: true, up: [["slt", 1]] }),
  egusi: dish(/egusi|semillas molidas/i, SOUP, { fills: true, up: [["med", 1]] }),
  bananaBread: dish(/pan de pl[aá]tano|banana bread|ziba/i, BREAD, { up: [["ath", 1]] }),
  fruitCake: dish(/pastel de fruta|fruit ?cake|tamu/i, FRUIT, { up: [["rel", 1]] }),
  custard: dish(/crema athkatla|custard|\bflan\b/i, SOUP, { up: [["prf", 1]] }),
  pepperCheese: dish(/queso a la pimienta|pepper cheese|tethyr/i, plate("cheese-wedge-swiss-yellow"), { up: [["dec", 1]] }),
  cheese: dish(/queso|cheese/i, plate("cheese-wheel-white"), { up: [["inv", 1]] }),
  popcorn: dish(/palomitas|popcorn/i, GRAIN, { up: [["ins", 1]] }),
  melon: dish(/mel[oó]n|kankwe/i, FRUIT, { thirst: 1 }),
  mango: dish(/mango|\bembe\b/i, FRUIT, { thirst: 1 }),
  blackBread: dish(/pan negro|black bread/i, BREAD, { fills: true, plain: true, cheer: 0 }),
  bread: dish(/hogaza|\bpan\b|\bbread\b|\bloaf\b/i, BREAD, { fills: true, plain: true, cheer: 0 }),
  meal: dish(/estofado|stew|filete|steak|brocheta|skewer|sopa|soup|arroz|rice|asado|roast/i, STEW, { fills: true, plain: true, cheer: 0 })
};
export const FARE = Object.freeze(Object.fromEntries(Object.entries(DEFS).map(([key, def]) => [key, Object.freeze({ key, id: `inn-${key}`, ...def })])));
/** Un cóctel que el módulo no conoce: a quien lo bebe le toca una de estas (1d6), durante una hora. */
export const COCKTAIL = Object.freeze({ key: "cocktail", id: "inn-cocktail", slot: "drink", img: vial("bottle-round-corked-green"), drink: 13, cocktail: true,
  flip: Object.freeze([[["prf", 2]], [["ste", -2]], [["speed", 5]], [["itm", 2]], [["init", -2]], [["ath", 2]]]) });
export const fareByKey = (key) => (key === "cocktail" ? COCKTAIL : FARE[key] ?? null);

const LIST = Object.values(FARE), FULL = /gal[oó]n|gallon|barrilito|\bcask\b/i, BOTTLE = /botella|bottle/i;
/** Una botella o un barrilito: lo que lleva dentro y cuántas medidas. */
const jar = (inside, uses, weight, img) => Object.freeze({ key: "jar", id: "inn-jar", slot: "goods", img, pour: inside.key, carry: { kind: "drink", uses, weight } });
/** Qué es ese renglón de la carta, por su nombre y la sección donde está; null si el módulo no lo conoce. */
export function fareOf(name, section = "") {
  const f = LIST.find(d => d.find.test(name));
  if (f?.drink && !f.cocktail) { if (FULL.test(name)) return jar(f, 8, 8, JUG); if (BOTTLE.test(name)) return jar(f, 6, 2, f.img); }
  if (!f?.cocktail && /c[oó]ctel|cocktail/i.test(section)) return COCKTAIL;
  return f ?? null;
}
/** Todo lo que se come o se bebe allí, por la clave que se apunta en la jornada (`meals.mjs`). */
export const DISH_BY_ID = Object.freeze(Object.fromEntries([...LIST, COCKTAIL].map(d => [d.id, d])));

/** Carta corta, para quien no tenga los diarios: claves de `Inn.Fare` y su precio. */
export const PLAIN_MENU = Object.freeze({
  lizard: [["bread", 2], ["porridge", 30], ["hearty", 50], ["pumpkin", 30], ["hadroSteak", 70], ["melon", 10], ["coffee", 20], ["juice", 4], ["tej", 4], ["akpeteshie", 40], ["rations", 50], ["dice", 10], ["tankard", 30]],
  kaya: [["highTea", 50], ["porridge", 30], ["egusi", 30], ["feast", 70], ["fruitCake", 20], ["tea", 6], ["mangoWine", 20], ["fineWine", 100], ["mask", 30], ["trim", 30], ["massage", 60], ["stones", 70], ["manicure", 30], ["pedicure", 30], ["theater", 70], ["rations", 50], ["patch", 50]]
});
