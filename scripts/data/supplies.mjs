/**
 * Las provisiones que se compran en Puerto Nyanzaru (1.86.0): las del mostrador, que van a la reserva, y las mismas en objetos para la tienda
 * de *Armería y Botica Ampliadas*. Un solo precio para las dos. Nombres y textos, en `EXP.Supply.<clave>`.
 */
/** `cp`: cobre por medida; `each`: cuánto de la reserva trae; `hard`: con la Picadora de carne, que escasea todo. El agua se compra en odres llenos. */
export const STOCK = Object.freeze({
  water: { cp: 20, hard: 30, each: 0.5, img: "icons/sundries/survival/waterskin-leather-brown.webp" },
  food: { cp: 50, hard: 80, each: 1, img: "icons/consumables/grains/breadsticks-crackers-wrapped-ration-brown.webp" },
  feed: { cp: 5, hard: 10, each: 10, img: "icons/containers/bags/sack-open-grain-tan.webp" },
  repellent: { cp: 100, hard: 150, each: 20, img: "icons/consumables/potions/bottle-round-corked-green.webp" },
  incense: { cp: 10, hard: 20, each: 1, img: "icons/sundries/lights/candle-unlit-white.webp" },
  tinderbox: { cp: 50, hard: 80, each: 1, img: "icons/sundries/survival/tinderbox-tan.webp" },
  catchers: { cp: 100, hard: 150, each: 1, img: "icons/containers/misc/bucket-steel.webp" },
  canoes: { cp: 5000, hard: 6500, each: 1, img: "icons/items/quaals-feather-token-swan-boat.webp" }
});
export const STOCK_KEYS = Object.freeze(Object.keys(STOCK));

/**
 * Los objetos. `of`: es una medida de esa clave del mostrador y cuesta lo mismo. `gallons`: un recipiente que se vende lleno; vale lo que esa agua
 * en odres por `share`, así que comprar a lo grande sale algo mejor y nunca un chollo. `stock`: cuántos tiene un tendero en un día normal. Los nombres los reconoce `inventory.mjs` al cargar la reserva.
 */
export const SUPPLIES = Object.freeze({
  food: { of: "food", id: "expSupFood000001", type: "consumable", sub: "food", props: ["nutritious"], identifier: "rations", weight: 2, stock: [30, 60] },
  repellent: { of: "repellent", id: "expSupSalve00001", type: "consumable", sub: "trinket", uses: 20, weight: 0.5, stock: [6, 12] },
  incense: { of: "incense", id: "expSupIncense001", type: "consumable", sub: "trinket", weight: 0.5, stock: [12, 24] },
  tinderbox: { of: "tinderbox", id: "expSupTinder0001", type: "loot", sub: "gear", identifier: "tinderbox", weight: 1, stock: [4, 8] },
  catchers: { of: "catchers", id: "expSupCatcher001", type: "loot", sub: "gear", weight: 5, stock: [3, 6] },
  feed: { of: "feed", id: "expSupFeed000001", type: "loot", sub: "gear", weight: 10, stock: [10, 20] },
  canoes: { of: "canoes", id: "expSupCanoe00001", type: "loot", sub: "gear", weight: 100, stock: [1, 3] },
  jug: { gallons: 1, share: 0.9, id: "expSupJug0000001", type: "loot", sub: "gear", weight: 12, stock: [8, 16], img: "icons/containers/kitchenware/jug-terracotta-orange.webp" },
  waterskin: { of: "water", id: "expSupWaterskin1", type: "loot", sub: "gear", identifier: "waterskin", weight: 5, stock: [20, 40] },
  barrel: { gallons: 40, share: 0.85, id: "expSupBarrel0001", type: "loot", sub: "gear", identifier: "barrel", weight: 400, stock: [1, 3], img: "icons/containers/barrels/barrel-oak-banded-tan.webp" },
  tent: { cp: 200, id: "expSupTent000001", type: "loot", sub: "gear", identifier: "tent", weight: 20, stock: [2, 5], img: "icons/environment/settlement/tent.webp" },
  bedroll: { cp: 100, id: "expSupBedroll001", type: "loot", sub: "gear", identifier: "bedroll", weight: 7, stock: [4, 8], img: "icons/sundries/survival/bedroll-grey.webp" },
  rope: { cp: 100, id: "expSupRope000001", type: "loot", sub: "gear", weight: 10, stock: [4, 8], img: "icons/sundries/survival/rope-wrapped-brown.webp" },
  torch: { cp: 1, id: "expSupTorch00001", type: "loot", sub: "gear", identifier: "torch", weight: 1, stock: [20, 40], img: "icons/sundries/lights/torch-brown-lit.webp" },
  climber: { cp: 2500, id: "expSupClimber001", type: "loot", sub: "gear", identifier: "climbers-kit", weight: 12, stock: [1, 3], img: "icons/sundries/survival/climbing-anchor-steel-grey.webp" },
  healer: { cp: 500, id: "expSupHealer0001", type: "consumable", sub: "trinket", identifier: "healers-kit", uses: 10, weight: 3, stock: [2, 5], img: "icons/containers/bags/sack-simple-leather-tan.webp" }
});
export const SUPPLY_KEYS = Object.freeze(Object.keys(SUPPLIES));
export const supplyId = (key) => `ec_sup_${key}`;
/** Libras de un galón de agua (las mismas con las que dnd5e y la reserva convierten las bebidas). */
export const WATER_LB = 8;
/** Un odre de medio galón pesa 1 libra vacío: 2 por galón. Y una ración, que es la comida de un día, 2. */
export const SKIN_LB = 2;
export const RATION_LB = 2;
/** Lo que pesa cada cosa de la reserva, por unidad de la reserva. La comida lleva su propia cuenta (`foodLb`); las canoas no pesan: van por el agua. */
export const RESERVE_LB = Object.freeze({ water: WATER_LB, raw: WATER_LB, feed: 1, repellent: 0.025, incense: 0.5, tinderbox: 1, catchers: 5 });
/** Libras que caben en una canoa y en una carreta (sus 40 galones). */
export const CARGO = Object.freeze({ canoe: 300, wagon: 40 * WATER_LB });
/** Con qué objeto se entrega cada cosa del mostrador, y lo que pesa: lo mismo que en la ficha. */
export const itemOf = (key) => SUPPLY_KEYS.find(k => SUPPLIES[k].of === key);
export const unitLb = (key) => (key === "canoes" ? 0 : SUPPLIES[itemOf(key)].weight);
