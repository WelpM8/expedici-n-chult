/**
 * Amethyst Dragon — Comidas, Supervivencia Climática, Raciones y Carreta para Expedición por Chult
 * Total: 23 ítems (conviven con todas las plantas de Hamund, Herbal Medicine y Medica Plantarum).
 */
import { expCard, rarityPill } from "./item-card.mjs";

const makeId = (seed) => {
  let h1 = 0xdeadbeef ^ seed.length, h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const hex = (n) => (n >>> 0).toString(16).padStart(8, "0");
  return (hex(h1) + hex(h2)).slice(0, 16);
};

export const AD_EXP_ITEMS = Object.freeze([
  {
    "id": "ad-water-bead",
    "name": "Cuenta de agua",
    "en": "Water Bead",
    "cost": 15,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/commodities/gems/pearl-white.webp",
    "desc": "Pequeña cápsula que al romperse genera 2 galones de agua pura, perfecta para apagar llamas o sobrevivir en desiertos."
  },
  {
    "id": "ad-food-bork",
    "name": "Bork",
    "en": "Bork",
    "cost": 0.5,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/meat-cooked-brown.webp",
    "desc": "Guiso espeso de raíz y carne seca; llena el estómago por un día entero."
  },
  {
    "id": "ad-food-bubble-juice",
    "name": "Zumo burbujeante",
    "en": "Bubble Juice",
    "cost": 0.5,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/cup-glass-pink.webp",
    "desc": "Bebida dulce y efervescente favorita en ferias y mercados."
  },
  {
    "id": "ad-food-cranberry-muffin",
    "name": "Magdalena de arándano y limón",
    "en": "Cranberry Lemon Muffin",
    "cost": 0.3,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/bread-muffin-gold.webp",
    "desc": "Bollo cítrico y dulce, ideal para desayunos en ruta."
  },
  {
    "id": "ad-food-crystal-leaf-tea",
    "name": "Té de hoja de cristal",
    "en": "Crystal Leaf Tea",
    "cost": 2,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/drinks/cup-tea-blue.webp",
    "desc": "Infusión aromática que despeja la mente (+1 en pruebas de Concentración no mágicas por 1 hora)."
  },
  {
    "id": "ad-food-dragonwing-salad",
    "name": "Ensalada ala de dragón",
    "en": "Dragonwing Salad",
    "cost": 3,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/salad-bowl-green.webp",
    "desc": "Hojas crujientes con salsa picante de pimienta roja."
  },
  {
    "id": "ad-food-earthen-loaf",
    "name": "Hogaza de tierra",
    "en": "Earthen Loaf",
    "cost": 0.4,
    "weight": 1.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/bread-loaf-brown.webp",
    "desc": "Pan enano denso con nueces y miel; se conserva semanas sin endurecerse."
  },
  {
    "id": "ad-food-floating-snowball",
    "name": "Bola de nieve flotante",
    "en": "Floating Snowball",
    "cost": 1.5,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/food/dessert-cream-white.webp",
    "desc": "Postre frío de merengue y esencia de menta que nunca se derrite en clima templado."
  },
  {
    "id": "ad-food-fried-devourer",
    "name": "Devorador frito",
    "en": "Fried Devourer",
    "cost": 4,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/meat-skewers-brown.webp",
    "desc": "Exótico plato crujiente de carne especiada típica de puertos lejanos."
  },
  {
    "id": "ad-food-frost-bun",
    "name": "Bollo de escarcha",
    "en": "Frost Bun",
    "cost": 0.5,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/bread-bun-white.webp",
    "desc": "Bollo dulce glaseado con azúcar frío que refresca en verano."
  },
  {
    "id": "ad-food-gold-nuggets",
    "name": "Pepitas doradas",
    "en": "Gold Nuggets",
    "cost": 1,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/cheese-nuggets-gold.webp",
    "desc": "Bocados fritos dorados con queso derretido y especias."
  },
  {
    "id": "ad-food-pickled-orb",
    "name": "Orbe gelatinoso encurtido",
    "en": "Pickled Gelatinous Orb",
    "cost": 2,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/food/egg-pickled-green.webp",
    "desc": "Rareza culinaria ácida y temblorosa; un bocado inolvidable."
  },
  {
    "id": "ad-food-rhinobeast-roast",
    "name": "Asado de rinobestia",
    "en": "Rhinobeast Roast",
    "cost": 5,
    "weight": 2,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/meat-roast-red.webp",
    "desc": "Corte jugoso de carne magra asada lentamente con hierbas."
  },
  {
    "id": "ad-food-roasted-gold",
    "name": "Oro tostado",
    "en": "Roasted Gold",
    "cost": 1.5,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/corn-roasted-yellow.webp",
    "desc": "Granos caramelizados tostados en mantequilla salada."
  },
  {
    "id": "ad-food-rock-apple-candy",
    "name": "Caramelo de manzana pétrea",
    "en": "Rock Apple Candy",
    "cost": 0.2,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/apple-candied-red.webp",
    "desc": "Golosina dura con sabor a manzana ácida que dura horas."
  },
  {
    "id": "ad-food-sparkle-cookie",
    "name": "Galleta destellante",
    "en": "Sparkle Cookie",
    "cost": 0.5,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/food/cookie-stars-yellow.webp",
    "desc": "Galleta horneada con azúcar chispeante que deja pequeñas motas brillantes."
  },
  {
    "id": "ad-herb-hungers-bane",
    "name": "Azote del hambre",
    "en": "Hunger's Bane",
    "cost": 15,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/plants/herb-root-brown.webp",
    "desc": "Una sola raíz sustituye por completo la comida necesaria para un día."
  },
  {
    "id": "ad-herb-sea-leg-rum",
    "name": "Ron mareo de Sam el Patafirme",
    "en": "Sea Leg Sam's OK Rum",
    "cost": 15,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/bottle-glass-amber.webp",
    "desc": "Quita el mareo en barco y da ventaja contra náuseas durante 4 horas."
  },
  {
    "id": "ad-herb-thrice-mulled-cider",
    "name": "Sidra tres veces especiada",
    "en": "Thrice-Mulled Cider",
    "cost": 10,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-amber-spice.webp",
    "desc": "Calienta el cuerpo y protege contra tiritonas durante 2 horas en climas fríos."
  },
  {
    "id": "ad-herb-pure-stomach",
    "name": "Tintura del estómago puro",
    "en": "Tincture of the Pure Stomach",
    "cost": 25,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/vial-glass-amber.webp",
    "desc": "Neutraliza comida o agua ligeramente en mal estado antes de enfermar."
  },
  {
    "id": "ad-desert-robes",
    "name": "Túnicas del desierto",
    "en": "Desert Robes",
    "cost": 5,
    "weight": 3,
    "kind": "equipment",
    "subtype": "clothing",
    "rarity": "common",
    "img": "icons/equipment/chest/robe-cloth-tan.webp",
    "desc": "Telas holgadas que reflejan el sol; ventaja en salvaciones contra calor extremo."
  },
  {
    "id": "ad-winter-furs",
    "name": "Pieles de invierno",
    "en": "Winter Furs",
    "cost": 10,
    "weight": 6,
    "kind": "equipment",
    "subtype": "clothing",
    "rarity": "common",
    "img": "icons/equipment/chest/coat-fur-brown.webp",
    "desc": "Abrigo grueso forrado; ventaja en salvaciones contra frío extremo."
  },
  {
    "id": "ad-warboar-wagon",
    "name": "Carreta de jabalíes de guerra",
    "en": "Warboar Wagon",
    "cost": 250,
    "weight": 350,
    "kind": "equipment",
    "subtype": "vehicle",
    "rarity": "uncommon",
    "img": "icons/equipment/misc/wagon-wood.webp",
    "desc": "Carreta reforzada con frontal metálico pensada para ser tirada por jabalíes de guerra."
  }
]);

export function ad_expItemData(entry, moduleId) {
  const meta = [];
  if (entry.alcoholDC) meta.push(`<strong>Toxicidad / Alcohol CD:</strong> ${entry.alcoholDC} (${entry.toxicity})`);
  meta.push(`<strong>Origen:</strong> The Amethyst Dragon's Hoard of Everything`);
  const body = `<p>${entry.desc}</p><p>${meta.join(" · ")}</p>`;
  const sys = {
    // expCard recibe un objeto; con argumentos sueltos la tarjeta salía vacía.
    description: { value: expCard({
      pills: [rarityPill(entry.rarity === "veryRare" ? "veryRare" : (entry.rarity || "common"))],
      lead: entry.en ?? "",
      body,
      source: "The Amethyst Dragon's Hoard of Everything"
    }) },
    source: { custom: "The Amethyst Dragon's Hoard of Everything" },
    price: { value: Number(entry.cost) || 0, denomination: "gp" },
    weight: { value: Number(entry.weight) || 0, units: "lb" },
    rarity: entry.rarity === "veryRare" ? "veryRare" : (entry.rarity || "common"),
    identified: true
  };
  if (entry.kind === "consumable") {
    sys.type = { value: entry.subtype === "food" ? "food" : entry.subtype === "potion" ? "potion" : "trinket" };
  } else if (entry.kind === "equipment") {
    sys.type = { value: entry.subtype === "clothing" ? "clothing" : "trinket" };
  } else if (entry.kind === "tool") {
    sys.type = { value: "art" };
  }
  return {
    _id: makeId(`${moduleId}:${entry.id}`),
    name: entry.name,
    type: entry.kind === "tool" ? "tool" : entry.kind === "equipment" ? "equipment" : "consumable",
    img: entry.img,
    system: sys,
    flags: {
      [moduleId]: {
        amethystDragon: true,
        adId: entry.id,
        ...(entry.alcoholDC ? { alcoholDC: entry.alcoholDC, toxicity: entry.toxicity } : {})
      }
    }
  };
}
