/**
 * Platos de viaje de The Amethyst Dragon's Hoard of Everything (15). Hasta la 1.56.0 eran solo texto; los otros ocho
 * objetos de aquel archivo están en `shelter-gear.mjs`.
 *
 * Cada plato, al comerlo (`meals.mjs`), hace lo suyo una vez por persona y jornada:
 *  · `fills`: ese día no necesita más comida.
 *  · `temp`: fórmula de puntos de golpe temporales.
 *  · `cool`: lo que baja la CD contra el calor extremo y la deshidratación; `thirst`, solo la de la deshidratación.
 *  · `warm`: ventaja contra el mal de los temblores y tras una noche de refugio fallido.
 *  · `fx`: efecto en el personaje, `{ changes, secs }`.
 *  · `cheer`: raciones que cuenta para el ánimo del grupo (1 por defecto).
 * `does` es lo que dice su ficha: si cambia un número, cambia en los dos sitios.
 */
import { MODULE_ID } from "../constants.mjs";
import { sameText } from "./shelter-gear.mjs";
import { WHEN, rollWhen } from "../roll-modes.mjs";
import { MEAL_EN, SHARE_EN } from "./gear-texts.en.mjs";
import { expCard, rarityPill, spanish } from "./item-card.mjs";

const HOUR = 3600;
const add = (key, value) => ({ key, type: "add", value: String(value), priority: null });
const BOOK = "The Amethyst Dragon's Hoard of Everything";

export const MEALS = Object.freeze([
  { id: "ad-food-bork", _id: "expMealBork00001", name: "Bork", en: "Bork", cost: 0.5, weight: 1, img: "icons/consumables/food/bowl-stew-brown.webp",
    look: "Guiso espeso de raíz y carne seca que se puede cortar con cuchillo. Nadie sabe de dónde viene el nombre; hay quien dice que es el ruido que hace al caer en el plato.",
    fills: true, does: "No necesitas más comida ese día." },
  { id: "ad-food-bubble-juice", _id: "expMealBubble001", name: "Zumo burbujeante", en: "Bubble Juice", cost: 0.5, weight: 0.5, drink: true, img: "icons/consumables/potions/bottle-round-corked-pink.webp",
    look: "Dulce, rosa y lleno de burbujas que hacen cosquillas en la nariz. En las ferias se vende a los niños; en los mercados, a quien tiene que cerrar un trato.",
    fx: { secs: HOUR, changes: () => [add("system.skills.per.roll.bonus", 1)] }, does: "Durante 1 hora sumas <b>1</b> a tus pruebas de Carisma (Persuasión)." },
  { id: "ad-food-cranberry-muffin", _id: "expMealMuffin001", name: "Magdalena de arándano y limón", en: "Cranberry Lemon Muffin", cost: 0.3, weight: 0.25, img: "icons/consumables/fruit/huckleberry.webp",
    look: "Un bollo ácido y dulce a la vez que despierta mejor que un cubo de agua fría. Se desmigaja en la mochila, y las migas también valen.",
    fx: { secs: HOUR, changes: () => [add("system.attributes.init.roll.bonus", 1)] }, does: "Durante 1 hora sumas <b>1</b> a tu iniciativa." },
  { id: "ad-food-crystal-leaf-tea", _id: "expMealCrysTea01", name: "Té de hoja de cristal", en: "Crystal Leaf Tea", cost: 2, weight: 0.25, drink: true, rarity: "uncommon", img: "icons/tools/cooking/bowl-steaming-brown.webp",
    look: "Las hojas parecen vidrio y crujen al partirse. La infusión es clara, no sabe casi a nada y deja la cabeza tan limpia que se oye pensar al de al lado.",
    fx: { secs: HOUR, changes: () => [add("system.attributes.concentration.roll.bonus", 1)] }, does: "Durante 1 hora sumas <b>1</b> a tus salvaciones para mantener la concentración." },
  { id: "ad-food-dragonwing-salad", _id: "expMealDragSal01", name: "Ensalada ala de dragón", en: "Dragonwing Salad", cost: 3, weight: 0.5, img: "icons/consumables/plants/herb-marjoram-basil-oregano-leaf-bunch-green.webp",
    look: "Hojas anchas y crujientes con una salsa de pimienta roja que tarda tres segundos en hacer efecto. Al cuarto, quien la prueba entiende el nombre.",
    warm: true, does: "Hasta el amanecer tienes <b>ventaja</b> en la salvación contra el mal de los temblores y en la que se hace por el grupo tras una noche de refugio fallido." },
  { id: "ad-food-earthen-loaf", _id: "expMealEarLoaf01", name: "Hogaza de tierra", en: "Earthen Loaf", cost: 0.4, weight: 1.5, img: "icons/consumables/grains/bread-loaf-boule-rustic-brown.webp",
    look: "Pan enano de nueces y miel, tan denso que en una pelea de taberna cuenta como arma. Aguanta semanas sin ponerse duro, porque ya lo estaba.",
    fills: true, does: "No necesitas más comida ese día." },
  { id: "ad-food-floating-snowball", _id: "expMealSnowbal01", name: "Bola de nieve flotante", en: "Floating Snowball", cost: 6, weight: 0.25, rarity: "uncommon", img: "icons/commodities/gems/pearl-rough-white.webp",
    look: "Merengue helado con menta que flota a un dedo del plato y no se derrite. En Puerto Nyanzaru se paga lo que pidan por ella a partir del mediodía.",
    cool: 2, does: "Ese día, la CD de tus salvaciones contra el calor extremo y la deshidratación se reduce en <b>2</b>." },
  { id: "ad-food-fried-devourer", _id: "expMealDevour001", name: "Devorador frito", en: "Fried Devourer", cost: 4, weight: 1, img: "icons/consumables/food/cooked-drumstick-chicken-turkey-brown.webp",
    look: "Carne muy especiada con un rebozado que cruje. Los puestos de los puertos lejanos juran que es devorador de verdad, y ningún cliente ha pedido nunca que se lo demuestren.",
    fills: true, temp: "1d6", does: "No necesitas más comida ese día y ganas <b>1d6</b> puntos de golpe temporales." },
  { id: "ad-food-frost-bun", _id: "expMealFrostBun1", name: "Bollo de escarcha", en: "Frost Bun", cost: 2, weight: 0.25, img: "icons/commodities/gems/powder-raw-white.webp",
    look: "Un bollo dulce con glaseado que se queda frío todo el día. Hay quien se lo pone en la nuca antes de comérselo.",
    cool: 1, does: "Ese día, la CD de tus salvaciones contra el calor extremo y la deshidratación se reduce en <b>1</b>." },
  { id: "ad-food-gold-nuggets", _id: "expMealGoldNug01", name: "Pepitas doradas", en: "Gold Nuggets", cost: 1, weight: 0.5, img: "icons/consumables/food/cheese-wedge-swiss-yellow.webp",
    look: "Bocados fritos con queso fundido dentro. Queman. Todo el mundo lo sabe, y todo el mundo se quema con el primero.",
    temp: "1d4", does: "Ganas <b>1d4</b> puntos de golpe temporales." },
  { id: "ad-food-pickled-orb", _id: "expMealPicklOrb1", name: "Orbe gelatinoso encurtido", en: "Pickled Gelatinous Orb", cost: 2, weight: 0.5, rarity: "uncommon", img: "icons/commodities/materials/slime-green.webp",
    look: "Verde, ácido y tembloroso. Conserva la forma de lo que fue y se resiste un poco al tenedor. Quien consigue tragarlo no vuelve a tenerle miedo a nada que venga en un plato.",
    fx: { secs: HOUR, changes: () => [rollWhen("save:con", "adv", WHEN.poison)] }, does: "Durante 1 hora tienes <b>ventaja</b> en las salvaciones de Constitución contra el veneno." },
  { id: "ad-food-rhinobeast-roast", _id: "expMealRhinoRst1", name: "Asado de rinobestia", en: "Rhinobeast Roast", cost: 5, weight: 2, img: "icons/consumables/food/cooked-ribs-rack-glazed-bones-brown-white.webp",
    look: "Una pieza de carne magra asada despacio con hierbas, hasta que se deshace con mirarla. Es la clase de cena de la que se habla en las tres siguientes.",
    fills: true, temp: "1d8", does: "No necesitas más comida ese día y ganas <b>1d8</b> puntos de golpe temporales." },
  { id: "ad-food-roasted-gold", _id: "expMealRoastGld1", name: "Oro tostado", en: "Roasted Gold", cost: 1.5, weight: 0.5, img: "icons/consumables/grains/sack-oats-glowing-white.webp",
    look: "Granos de maíz caramelizados con mantequilla salada. Los centinelas los comen de uno en uno, y así aguantan la guardia entera sin pegar ojo ni parar de crujir.",
    fx: { secs: 8 * HOUR, changes: () => [add("system.skills.prc.roll.bonus", 1)] }, does: "Durante 8 horas sumas <b>1</b> a tus pruebas de Sabiduría (Percepción)." },
  { id: "ad-food-rock-apple-candy", _id: "expMealRockAppl1", name: "Caramelo de manzana pétrea", en: "Rock Apple Candy", cost: 0.2, weight: 0.1, img: "icons/commodities/gems/gem-rough-ball-purple.webp",
    look: "Duro como un guijarro y ácido como una mala noticia. Dura horas en la boca, y mientras dura no se piensa en la sed.",
    thirst: 1, does: "Ese día, la CD de tu salvación contra la deshidratación se reduce en <b>1</b>." },
  { id: "ad-food-sparkle-cookie", _id: "expMealSparkCok1", name: "Galleta destellante", en: "Sparkle Cookie", cost: 0.5, weight: 0.1, img: "icons/commodities/materials/bowl-powder-gold.webp",
    look: "El azúcar chispea al morderla y deja motas de luz en los labios un buen rato. Nadie se ha comido una de estas con cara de pena.",
    cheer: 2, does: "No hay quien siga serio alrededor: para el ánimo del grupo cuenta como si la hubieran comido <b>dos</b> personas." }
]);

export const MEAL_BY_ID = Object.freeze(Object.fromEntries(MEALS.map(m => [m.id, m])));
/** El plato que es un objeto, o null. */
export const mealOf = (item) => MEAL_BY_ID[item?.flags?.[MODULE_ID]?.adId] ?? null;

/** Nombre y efecto de un plato en el idioma de Foundry (el inglés, en `gear-texts.en.mjs`). */
export const mealName = (meal, es = spanish()) => (es ? meal.name : meal.en ?? meal.name);
export const mealDoes = (meal, es = spanish()) => (es ? meal.does : MEAL_EN[meal.id]?.does ?? meal.does);

/** Id fijo de la actividad «Comer» (16 caracteres). */
export const EAT_ACTIVITY_ID = "expMealEat000001";
const SHARE = "Quien toma un plato especial nota su efecto una vez al día. Si al menos la mitad del grupo toma alguno en la misma jornada, por la mañana todos se levantan con mejor ánimo.";

export function mealItemData(meal, qty = 1, es = spanish()) {
  if (!meal) return null;
  const { look, does } = es ? meal : MEAL_EN[meal.id], T = (a, b) => (es ? a : b);
  return {
    _id: meal._id, name: mealName(meal, es), type: "consumable", img: meal.img, ownership: { default: 2 },
    flags: { [MODULE_ID]: { amethystDragon: true, adId: meal.id } },
    system: {
      type: { value: "food" }, rarity: meal.rarity ?? "common", identified: true,
      properties: [meal.drink ? "hydrating" : "nutritious"],
      quantity: Math.max(1, Number(qty) || 1), weight: { value: meal.weight, units: "lb" },
      price: priceOf(meal.cost), source: { custom: BOOK },
      uses: { max: "1", spent: 0, autoDestroy: true, recovery: [] },
      description: { value: expCard({
        pills: [rarityPill(meal.rarity ?? "common", es), { text: meal.drink ? T("Bebida · Viaje", "Drink · Travel") : T("Comida · Viaje", "Food · Travel"), kind: "type", icon: meal.drink ? "fa-solid fa-mug-hot" : "fa-solid fa-utensils" }],
        body: `<p>${look}</p><p><strong>${meal.drink ? T("Al beberlo", "When You Drink It") : T("Al comerlo", "When You Eat It")}.</strong> ${does}</p><p><strong>${T("Compartir", "Sharing")}.</strong> ${T(SHARE, SHARE_EN)}</p>`,
        source: BOOK
      }) },
      activities: { [EAT_ACTIVITY_ID]: {
        _id: EAT_ACTIVITY_ID, type: "utility", name: "", sort: 0,
        activation: { type: "minute", value: 1, condition: "", override: false },
        consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
        duration: { units: "inst", concentration: false, override: false },
        range: { units: "self", override: false },
        target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false },
        roll: { formula: "", name: "", prompt: false, visible: false }
      } }
    }
  };
}

/** Precio en la moneda que toque: 0,5 po son 5 pp. */
function priceOf(gp) {
  return gp >= 1 && Number.isInteger(gp) ? { value: gp, denomination: "gp" } : { value: Math.round(gp * 10), denomination: "sp" };
}

export const mealDocs = () => MEALS.map(m => mealItemData(m));

/** Pone al día un plato repartido antes de la 1.57.0 (sin actividad ni efecto), o null. */
export function mealUpgrade(it) {
  const meal = mealOf(it);
  if (!meal) return null;
  // Repartido en español con Foundry en inglés (hasta la 1.82.0), si nadie lo ha tocado.
  if (!spanish() && sameText(it.system?.description?.value, mealItemData(meal, 1, true).system.description.value)) {
    return { "system.description.value": mealItemData(meal).system.description.value, ...(it.name === meal.name ? { name: mealName(meal) } : {}) };
  }
  if (Object.keys(it.system?.activities?.contents ?? it.system?.activities ?? {}).length || it.system?.activities?.size) return null;
  const doc = mealItemData(meal);
  return { img: doc.img, "system.description.value": doc.system.description.value, "system.properties": doc.system.properties,
    "system.price": doc.system.price, "system.uses": doc.system.uses, "system.activities": doc.system.activities };
}
