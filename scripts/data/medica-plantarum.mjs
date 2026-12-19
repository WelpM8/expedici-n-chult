/**
 * Datos completos de «Medica Plantarum (v1.0)» por Rishi R. Masalia:
 * - 10 biomas botánicos y ~91 ingredientes reales con rareza, daño elemental y ficha botánica.
 * - 39 fórmulas de pociones (33 básicas de 5e + 6 homebrew, incluidas las 5 recetas estándar).
 * - Generador de ítems dnd5e 6.1+ (sin rutas de iconos rotas).
 */
import { MODULE_ID } from "../constants.mjs";
import { expCard, expList, expSubhead, rarityPill } from "./item-card.mjs";
import { aeChange } from "../compat.mjs";

export const MP_BIOMES = Object.freeze([
  "alpine", "coastal", "desert", "freshwater", "grassland",
  "marine", "temperateForest", "tropicalForest", "urban", "tundra"
]);

export const MP_DAMAGE_TYPES = Object.freeze({
  acid: ["commonReed", "pineapple", "pitcherPlant"],
  bludgeoning: ["australianBuloke", "bamboo"],
  cold: ["arcticMoss", "bearberry", "bogLabradorTea"],
  fire: ["carolinaReaper", "eucalyptus"],
  force: ["bamboo", "dynamiteTree"],
  lightning: ["hawthorn", "lightningJewelOrchid"],
  necrotic: ["mediterraneanCypress", "yewTree"],
  piercing: ["burnetRose", "fantsiolotse", "pricklyPear", "saguaro"],
  poison: ["castorBean", "elderberry", "mistletoe", "yewTree"],
  psychic: ["ayahuasca", "cannabis"],
  radiant: ["citron", "fig", "lotus", "tulsi", "willow"],
  slashing: ["agave", "daggerPlant", "sawPalmetto"],
  thunder: ["furze", "scotchBroom"]
});

const ing = (id, name, en, scientific, biomes, summary, dmg = []) => ({
  id, name, en, scientific, biomes, summary, dmg,
  img: dmg.includes("poison") ? "icons/svg/poison.svg" : "icons/svg/oak.svg"
});

export const MP_INGREDIENTS = Object.freeze([
  ing("africanDreamRoot", "Raíz de sueño africano", "African Dream Root", "Silene undulata", { coastal: "uncommon", grassland: "uncommon" }, "Raíz aromática sudafricana usada por chamanes xhosa para inducir sueños lúcidos."),
  ing("agave", "Agave", "Agave", "Agave", { coastal: "common", desert: "common" }, "Suculenta xerófita de hojas afiladas; su savia produce mezcal, pulque y tequila.", ["slashing"]),
  ing("algae", "Algas", "Algae", "Chlorophyta", { coastal: "common", freshwater: "common", marine: "common" }, "Organismos fotosintéticos acuáticos de rápido crecimiento."),
  ing("arcticMoss", "Musgo ártico", "Arctic Moss", "Calliergon giganteum", { freshwater: "rare", tundra: "common" }, "Musgo acuático de lagos helados que almacena nutrientes bajo el hielo.", ["cold"]),
  ing("artemisia", "Artemisia", "Artemisia", "Artemisia", { temperateForest: "uncommon" }, "Género medicinal fuente de artemisinina (antimalárico) y ajenjo."),
  ing("ashwagandha", "Ashwagandha (raíz)", "Ashwagandha", "Withania somnifera", { alpine: "uncommon" }, "Cereza de invierno ayurvédica; calma los nervios y fortalece el sistema inmune."),
  ing("australianBuloke", "Buloke australiano (corteza)", "Australian Buloke", "Allocasuarina luehmannii", { temperateForest: "uncommon" }, "La madera más dura del mundo según la escala Janka.", ["bludgeoning"]),
  ing("ayahuasca", "Ayahuasca (liana)", "Ayahuasca", "Banisteriopsis caapi", { tropicalForest: "common" }, "Liana amazónica psicoactiva usada en ceremonias visionarias.", ["psychic"]),
  ing("bamboo", "Bambú (brote)", "Bamboo", "Bambusoideae", { tropicalForest: "uncommon", urban: "uncommon" }, "Crece hasta 91 cm al día con fuerza capaz de romper recipientes.", ["bludgeoning", "force"]),
  ing("banana", "Plátano (cáscara/hoja)", "Banana", "Mus acuminata", { tropicalForest: "common", urban: "common" }, "Hoja impermeable y cáscara célebre por su superficie resbaladiza."),
  ing("baobab", "Baobab (corteza)", "Baobab", "Adansonia digitata", { coastal: "rare", grassland: "uncommon" }, "Árbol milenario del folclore africano asociado a espíritus ancestrales."),
  ing("bearberry", "Gayuba (baya)", "Bearberry", "Arctostaphylos", { alpine: "uncommon", tundra: "uncommon" }, "Arbusto enano ártico de bayas rojas usado en ceremonias.", ["cold"]),
  ing("bogLabradorTea", "Té de Labrador (hojas)", "Bog Labrador Tea", "Rhododendron groenlandicum", { tundra: "common" }, "Planta de turbera cuyas hojas en infusión alivian tos y resfriados.", ["cold"]),
  ing("borage", "Borraja (flor seca)", "Borage", "Borago officinalis", { urban: "uncommon" }, "Flor estrellada consumida por guerreros celtas para infundir valor."),
  ing("brassica", "Brásica (col/brócoli)", "Brassica", "Brassica oleracea", { grassland: "uncommon", urban: "common" }, "Familia crucífera versátil (brócoli, col, coliflor)."),
  ing("burmeseLacquer", "Laca birmana", "Burmese Lacquer", "Gluta usitata", { tropicalForest: "uncommon" }, "Árbol del sudeste asiático con frutos alados que planean con el viento."),
  ing("burnetRose", "Rosa espinosa (pétalos/espinas)", "Burnet Rose", "Rosa pimpinellifolia", { coastal: "uncommon", grassland: "uncommon", temperateForest: "common", urban: "uncommon" }, "Rosal costero de espinas rectas y escarlata.", ["piercing"]),
  ing("californiaRedwood", "Secuoya de California (corteza)", "California Redwood", "Sequoia sempervirens", { temperateForest: "rare" }, "El árbol más alto de la Tierra; su corteza fibrosa resiste el fuego."),
  ing("cannabis", "Cannabis (cogollos)", "Cannabis", "Cannabis sativa", { alpine: "rare", grassland: "uncommon", temperateForest: "common", tropicalForest: "uncommon", urban: "uncommon" }, "Planta milenaria rica en cannabinoides y terpenos.", ["psychic"]),
  ing("carolinaReaper", "Carolina Reaper", "Carolina Reaper", "Capsicum chinense", { tropicalForest: "common" }, "El chile más picante del mundo (>1,6 M SHU), puro calor líquido.", ["fire"]),
  ing("carrot", "Zanahoria (raíz)", "Carrot", "Daucus carota", { coastal: "uncommon", grassland: "uncommon", urban: "common" }, "Raíz rica en betacaroteno (vitamina A) asociada a la visión nocturna."),
  ing("castorBean", "Ricino (semilla/aceite)", "Castor Bean", "Ricinus communis", { tropicalForest: "common" }, "Fuente de ricina, una de las toxinas vegetales más potentes.", ["poison"]),
  ing("catnip", "Hierba gatera", "Catnip", "Nepeta cataria", { temperateForest: "common", urban: "uncommon" }, "Menta cuyos aceites volátiles cautivan a los felinos."),
  ing("cayenne", "Cayena (fruto)", "Cayenne", "Capsicum annuum", { tropicalForest: "common", urban: "uncommon" }, "Chile rico en capsaicina usado como analgésico tópico y agente ígneo."),
  ing("citron", "Cidro (pitam intacto)", "Citron", "Citrus medica", { coastal: "uncommon", grassland: "rare" }, "Cítrico sagrado contra el escorbuto y la enfermedad.", ["radiant"]),
  ing("clover", "Trébol de cuatro hojas", "Clover (Four-Leafed)", "Trifolium repens", { grassland: "common", temperateForest: "common", urban: "uncommon" }, "Mutación de 1 entre 5.000, símbolo universal de buena fortuna."),
  ing("coca", "Coca (hojas)", "Coca", "Erythroxylaceae coca", { tropicalForest: "uncommon" }, "Hojas andinas estimulantes que combaten fatiga, hambre y sed."),
  ing("coffee", "Café (semillas)", "Coffee", "Coffea arabica", { tropicalForest: "common" }, "Semillas tropicales ricas en cafeína estimulante."),
  ing("comfrey", "Consuelda (hojas/raíz)", "Comfrey", "Symphytum officinale", { grassland: "uncommon" }, "Usada tradicionalmente en cataplasmas para fracturas y esguinces."),
  ing("commonReed", "Carrizo común", "Common Reed", "Phragmites australis", { freshwater: "common" }, "Junco de humedal adaptado a aguas ácidas.", ["acid"]),
  ing("corpseFlower", "Flor cadáver", "Corpse Flower", "Amorphophallus titanum", { tropicalForest: "legendary" }, "Inflorescencia gigante que florece cada 7–10 años con olor a carroña."),
  ing("daggerPlant", "Yuca daga (hojas)", "Dagger Plant", "Yucca aloifolia", { coastal: "common", desert: "uncommon" }, "Yuca costera armada con hojas rígidas como dagas.", ["slashing"]),
  ing("damiana", "Damiana (hojas)", "Damiana", "Turnera diffusa", { alpine: "rare", grassland: "rare", urban: "rare" }, "Arbusto aromático subtropical usado tradicionalmente como afrodisíaco."),
  ing("dandelion", "Diente de león (raíz/hojas/vilano)", "Dandelion", "Taraxacum officinale", { grassland: "common", urban: "common" }, "Asterácea antioxidante cuyas semillas planean en paracaídas."),
  ing("deadlyNightshade", "Belladona (bayas)", "Deadly Nightshade", "Atropa belladonna", { temperateForest: "uncommon" }, "Bayas negras alucinógenas y letales nombradas por Átropos."),
  ing("duckweed", "Lenteja de agua", "Duckweed", "Wolffia", { freshwater: "common" }, "La planta con flor más pequeña conocida (0,3 mm)."),
  ing("dynamiteTree", "Árbol dinamita (cápsulas)", "Dynamite Tree", "Hura crepitans", { tropicalForest: "uncommon" }, "Sus cápsulas explotan lanzando semillas a 70 m/s.", ["force"]),
  ing("echinacea", "Equinácea", "Echinacea", "Echinacea purpurea", { grassland: "common" }, "Estimula el sistema inmune y combate infecciones."),
  ing("elderberry", "Saúco (bayas)", "Elderberry", "Sambucus nigra", { temperateForest: "common" }, "Bayas contra la fiebre y la tos; tóxicas crudas y ligadas al folclore.", ["poison"]),
  ing("ergotFungus", "Cornezuelo del centeno", "Ergot Fungus", "Claviceps purpurea", { grassland: "rare", urban: "rare" }, "Hongo con alcaloides precursores del LSD usado en el kykeon griego."),
  ing("eucalyptus", "Eucalipto (hojas/aceite)", "Eucalyptus", "Eucalyptus globulus", { temperateForest: "uncommon" }, "Su aceite es inflamable y sus brotes rebrotan tras los incendios.", ["fire"]),
  ing("fairyFire", "Hongo fuego fatuo", "Fairy Fire", "Panellus stipticus", { temperateForest: "common" }, "Hongo bioluminiscente en madera muerta asociado a los fuegos fatuos."),
  ing("fantsiolotse", "Fantsiolotse (espinas)", "Fantsiolotse", "Alluaudia ascendens", { desert: "rare", grassland: "rare" }, "Suculenta espinosa endémica de Madagascar.", ["piercing"]),
  ing("fig", "Higo (fruto)", "Fig", "Ficus carica", { grassland: "common", temperateForest: "common", urban: "common" }, "Fruto sagrado en múltiples tradiciones religiosas.", ["radiant"]),
  ing("flycatcherSandwort", "Arenaria voladora", "Flycatcher Sandwort", "Arenaria bryophylla", { alpine: "legendary" }, "Planta alpina extrema que crece hasta los 6.180 m en el Himalaya."),
  ing("furze", "Tojo (vainas)", "Furze", "Ulex europaeus", { temperateForest: "uncommon" }, "Sus vainas estallan con un chasquido audible al calor.", ["thunder"]),
  ing("ghostFungi", "Hongo fantasma", "Ghost Fungi", "Omphalotus nidiformis", { temperateForest: "common" }, "Hongo bioluminiscente de resplandor pálido verdoso."),
  ing("ghostPipe", "Pipa fantasma", "Ghost Pipe", "Monotropa uniflora", { temperateForest: "uncommon" }, "Planta translúcida sin clorofila oculta en sotobosques oscuros."),
  ing("ginkgo", "Ginkgo", "Ginkgo", "Ginkgo biloba", { temperateForest: "uncommon" }, "Fósil viviente de 200 millones de años sin senescencia celular."),
  ing("grapevine", "Vid (zarcillos)", "Grapevine", "Vitis vinifera", { temperateForest: "uncommon", urban: "common" }, "Zarcillos tigmotrópicos que trepan en contacto con cualquier soporte."),
  ing("haworthia", "Haworthia", "Haworthia", "Haworthia cooperi", { coastal: "rare" }, "Suculenta con ventanas translúcidas que vive enterrada bajo la arena."),
  ing("hawthorn", "Espino albar (corteza)", "Hawthorn", "Crataegus monogyna", { coastal: "uncommon", desert: "uncommon", grassland: "common" }, "Asociado en el folclore a rayos, hadas y valor.", ["lightning"]),
  ing("herbofGrace", "Ruda (hierba de gracia)", "Herb-of-Grace", "Ruta graveolens", { coastal: "rare", grassland: "uncommon", temperateForest: "common" }, "Usada medievalmente contra plagas, maldiciones y venenos."),
  ing("hornyGoatWeed", "Epimedio", "Horny Goat Weed", "Epimedium alpinum", { temperateForest: "uncommon" }, "Planta tradicional vasodilatadora y afrodisíaca."),
  ing("hyssop", "Hisopo", "Hyssop", "Hyssopus officinalis", { grassland: "uncommon" }, "Arbusto aromático antiséptico para heridas y garganta."),
  ing("jadePlant", "Planta de jade", "Jade Plant", "Crassula ovata", { coastal: "rare", grassland: "uncommon", urban: "uncommon" }, "Suculenta ornamental símbolo de buena suerte en el Feng Shui."),
  ing("jewelweed", "Balsamina (Impatiens)", "Jewelweed", "Impatiens capensis", { temperateForest: "common" }, "Remedio tradicional norteamericano contra la hiedra venenosa."),
  ing("kelp", "Quelpo (alga parda)", "Kelp", "Laminariales", { marine: "common" }, "Alga marina gigante rica en yodo y alginatos."),
  ing("kudzu", "Kudzu", "Kudzu", "Pueraria montana", { temperateForest: "common", urban: "uncommon" }, "Enredadera trepadora de crecimiento implacable."),
  ing("lightningJewelOrchid", "Orquídea joya relámpago", "Lightning Jewel Orchid", "Macodes petola", { tropicalForest: "rare" }, "Orquídea tropical con venación dorada como un rayo congelado.", ["lightning"]),
  ing("livingStone", "Piedra viva (Lithops)", "Living Stone", "Lithops fulviceps", { desert: "rare" }, "Suculenta camuflada idéntica a una piedra del desierto."),
  ing("lotus", "Loto (flor)", "Lotus", "Nelumbo nucifera", { freshwater: "rare" }, "Flor sagrada de pureza espiritual y energía vital.", ["radiant"]),
  ing("magicMushroom", "Hongo mágico", "Magic Mushroom", "Psilocybe cubensis", { temperateForest: "common", tropicalForest: "rare", urban: "uncommon" }, "Hongo psilocibio que induce visiones y estados alterados."),
  ing("maize", "Maíz", "Maize", "Zea mays", { alpine: "common", grassland: "common", urban: "common" }, "Cereal básico americano y modelo genético universal."),
  ing("marshmallow", "Malvavisco (raíz)", "Marsh-mallow", "Althaea officinalis", { coastal: "uncommon", freshwater: "common" }, "Raíz mucilaginosa calmante y lubricante."),
  ing("mediterraneanCypress", "Ciprés mediterráneo", "Mediterranean Cypress", "Cupressus sempervirens", { grassland: "uncommon", temperateForest: "common", urban: "uncommon" }, "Árbol clásico de cementerios ligado al duelo.", ["necrotic"]),
  ing("mistletoe", "Muérdago (bayas)", "Mistletoe", "Viscum album", { temperateForest: "uncommon" }, "Hemiparásito tóxico de hojas y bayas blancas.", ["poison"]),
  ing("mossSunray", "Musgo rayo de sol", "Moss Sunray", "Hyalosperma demissum", { grassland: "rare", temperateForest: "rare" }, "Diminuta margarita endémica amenazada de Tasmania."),
  ing("motherwort", "Agripalma", "Motherwort", "Leonurus cardiaca", { grassland: "uncommon", urban: "rare" }, "Planta calmante asociada a la protección contra maldiciones."),
  ing("nutmeg", "Nuez moscada (semilla)", "Nutmeg", "Myristica fragrans", { tropicalForest: "uncommon", urban: "uncommon" }, "Especia que en dosis altas induce sueños lúcidos y clarividencia."),
  ing("oats", "Avena (estadio lechoso)", "Oats (Milky)", "Avena sativa", { grassland: "common", urban: "common" }, "Espigas tiernas con savia blanca calmante contra el agotamiento."),
  ing("opium", "Amapola de opio (cápsulas)", "Opium (Poppy)", "Papaver somniferum", { grassland: "rare" }, "Látex analgésico potente (morfina y codeína)."),
  ing("passionflower", "Pasiflora", "Passionflower", "Passiflora incarnata", { freshwater: "uncommon", temperateForest: "common", tropicalForest: "uncommon" }, "Enredadera sedante de flores púrpuras que alivia fatiga y vista."),
  ing("pennyroyal", "Poleo (hojas)", "Pennyroyal", "Mentha pulegium", { grassland: "uncommon", temperateForest: "uncommon", urban: "rare" }, "Menta intensa usada en brebajes psicoactivos antiguos."),
  ing("peyote", "Peyote (botones)", "Peyote", "Lophophora williamsii", { desert: "uncommon" }, "Cactus sin espinas rico en mescalina visionaria."),
  ing("pineapple", "Piña (fruto)", "Pineapple", "Ananas comosus", { tropicalForest: "uncommon", urban: "common" }, "Contiene bromelina, enzima proteolítica ácida.", ["acid"]),
  ing("pitcherPlant", "Planta jarro", "Pitcher Plant", "Sarracenia purpurea", { freshwater: "common" }, "Planta carnívora con jarros digestivos ácidos.", ["acid"]),
  ing("pricklyPear", "Nopal / Chumbera (gloquidios)", "Prickly Pear", "Opuntia basilaris", { desert: "common" }, "Cactus cubierto de finas espinas barbadas.", ["piercing"]),
  ing("reishiMushroom", "Hongo Reishi", "Reishi Mushroom", "Ganoderma lingzhi", { temperateForest: "rare" }, "«Hongo de la inmortalidad» en la medicina tradicional asiática."),
  ing("resurrectionMoss", "Rosa de Jericó (musgo de resurrección)", "Resurrection Moss", "Selaginella lepidophylla", { desert: "legendary" }, "Revive tras años desecado al entrar en contacto con el agua."),
  ing("rice", "Arroz", "Rice", "Oryza sativa", { freshwater: "common", urban: "common" }, "Cereal cultivado en terrenos inundados."),
  ing("saguaro", "Saguaro (espinas)", "Saguaro", "Carnegiea gigantea", { desert: "uncommon" }, "Cactus gigante del desierto armado con espinas de 3 pulgadas.", ["piercing"]),
  ing("sawPalmetto", "Palmito aserrado (hojas)", "Saw Palmetto", "Serenoa repens", { temperateForest: "uncommon" }, "Palma costera de pecíolos con dientes cortantes.", ["slashing"]),
  ing("scotchBroom", "Retama negra (vainas)", "Scotch Broom", "Cytisus scoparius", { temperateForest: "common" }, "Vainas negras que restallan al abrirse con el calor.", ["thunder"]),
  ing("slipperyElm", "Olmo resbaladizo", "Slippery Elm", "Ulmus rubra", { freshwater: "common", temperateForest: "uncommon" }, "Corteza interna mucilaginosa altamente lubricante."),
  ing("smallPoranthera", "Porantera menor", "Small Poranthera", "Poranthera microphylla", { grassland: "rare" }, "Diminuta anual silvestre de flores blancas."),
  ing("spottedWaterHemlock", "Cicuta acuática moteada", "Spotted Water Hemlock", "Cicuta maculata", { freshwater: "rare" }, "Una de las plantas más tóxicas de Norteamérica (cicutoxina)."),
  ing("stJohnsWort", "Hipérico (Hierba de San Juan)", "St. John's Wort", "Hypericum perforatum", { grassland: "common", temperateForest: "common" }, "Extracto aceitoso rojo usado por caballeros hospitalarios en heridas."),
  ing("sunflower", "Girasol (cabeza/semillas/aceite)", "Sunflower", "Helianthus annuus", { coastal: "uncommon", grassland: "common", urban: "uncommon" }, "Planta heliotrópica símbolo solar de vitalidad y fortuna."),
  ing("tulsi", "Tulsi (albahaca sagrada)", "Tulsi", "Ocimum tenuiflorum", { tropicalForest: "common" }, "Planta sagrada devocional de gran valor medicinal.", ["radiant"]),
  ing("turmeric", "Cúrcuma (rizoma)", "Turmeric", "Curcuma longa", { tropicalForest: "uncommon", urban: "uncommon" }, "Rizoma naranja brillante antiinflamatorio y reconstituyente."),
  ing("vervain", "Verbena", "Vervain", "Verbena hastata", { freshwater: "common", grassland: "uncommon" }, "Planta sagrada asociada al rayo, el altar y el ánimo."),
  ing("waterLily", "Nenúfar", "Water Lily", "Nymphaea odorata", { freshwater: "common" }, "Planta acuática asociada al renacimiento y la resurrección."),
  ing("waxMilkweed", "Algodoncillo ceroso", "Wax Milkweed", "Asclepias albicans", { desert: "uncommon" }, "Arbusto desértico recubierto de cera protectora."),
  ing("whiteSage", "Salvia blanca", "White Sage", "Salvia apiana", { coastal: "uncommon", desert: "uncommon" }, "Arbusto purificador quemado en sahumerios."),
  ing("willow", "Sauce (corteza)", "Willow", "Salix alba", { freshwater: "common", temperateForest: "common" }, "Fuente natural de salicina (precursor de la aspirina).", ["radiant"]),
  ing("wormwood", "Ajenjo", "Wormwood", "Artemisia absinthium", { grassland: "common", temperateForest: "uncommon", urban: "uncommon" }, "Planta amarga base de la absenta."),
  ing("yarrow", "Milenrama", "Yarrow", "Achillea millefolium", { coastal: "common", grassland: "common", urban: "common" }, "Usada por Aquiles para restañar heridas en el campo de batalla."),
  ing("yewTree", "Tejo (corteza)", "Yew Tree", "Taxus baccata", { temperateForest: "uncommon", urban: "uncommon" }, "Árbol longevo de cementerios; contiene taxina letal.", ["necrotic", "poison"])
]);

export const MP_ING_BY_ID = Object.freeze(Object.fromEntries(MP_INGREDIENTS.map(i => [i.id, i])));

/** Fórmulas completas: 33 básicas + 6 homebrew (las 5 estándar marcadas con standard: true). */
const rec = (id, name, en, rarity, ingredients, effect, opts = {}) => ({
  id, name, en, rarity, ingredients, effect,
  standard: !!opts.standard,
  homebrew: !!opts.homebrew,
  copyHours: { common: 1, uncommon: 4, rare: 10, veryRare: 20, legendary: 20 }[rarity] ?? 1,
  substitutes: opts.substitutes ?? null,
  saveDC: opts.saveDC ?? null,
  healFormula: opts.healFormula ?? null,
  img: opts.img ?? (id.includes("Poison") || id === "mpLuckyCat" ? "icons/svg/poison.svg" : "icons/svg/heal.svg")
});

export const MP_RECIPES = Object.freeze([
  // ── 5 RECETAS ESTÁNDAR ──
  rec("mpHealingBasic", "Poción de curación básica", "Healing Potion, Basic", "common",
    [{ id: "dandelion", qty: 1 }, { id: "echinacea", qty: 1 }, { id: "willow", qty: 1 }, { id: "yarrow", qty: 1 }],
    "Recupera 2d4 + 2 PG.", { standard: true, healFormula: "2d4 + 2" }),
  rec("mpDarkvision", "Poción de visión en la oscuridad", "Potion of Darkvision", "common",
    [{ id: "cannabis", qty: 1 }, { id: "carrot", qty: 1 }, { id: "passionflower", qty: 1 }],
    "Otorga visión en la oscuridad hasta 60 pies durante 1 h (o +60 pies si ya tenía).", { standard: true }),
  rec("mpAcademicPursuit", "Poción de estudio académico", "Potion of Academic Pursuit", "common",
    [{ id: "brassica", qty: 1 }, { id: "coffee", qty: 1 }, { id: "cannabis", qty: 1 }, { id: "maize", qty: 1 }, { id: "sunflower", qty: 1 }],
    "Ventaja en pruebas de Inteligencia y con herramientas de manitas durante 1 h.", { standard: true }),
  rec("mpClimbing", "Poción de trepar", "Potion of Climbing", "common",
    [{ id: "grapevine", qty: 1 }, { id: "passionflower", qty: 1 }],
    "Velocidad de trepada igual a la de caminar 1 h y ventaja en Fuerza (Atletismo) al trepar. Puedes sustituir cualquier ingrediente por Kudzu.",
    { standard: true, substitutes: { anyWith: ["kudzu"] } }),
  rec("mpWaterBreathing", "Poción de respirar bajo el agua", "Potion of Water Breathing", "uncommon",
    [{ id: "rice", qty: 1 }, { id: "waterLily", qty: 1 }, { anyOf: ["algae", "kelp"], qty: 1, label: "Algas o Quelpo" }],
    "Permite respirar bajo el agua durante 1 h.", { standard: true }),

  // ── RESTO DE LAS 33 POCIONES BÁSICAS (5e) ──
  rec("mpElixirHealth", "Elixir de salud", "Elixir of Health", "rare",
    [{ id: "jewelweed", qty: 1 }, { id: "artemisia", qty: 2 }, { id: "coca", qty: 1 }],
    "Cura cualquier enfermedad y elimina cegado, ensordecido, paralizado y envenenado."),
  rec("mpGiantHill", "Poción de fuerza de gigante de las colinas", "Potion of Hill Giant Strength", "uncommon",
    [{ id: "californiaRedwood", qty: 1 }, { anyDmg: ["piercing", "slashing", "bludgeoning"], qty: 3, label: "3× daño físico (Perf/Cort/Cont)" }],
    "Tu puntuación de Fuerza pasa a ser 21 durante 1 h."),
  rec("mpGiantStone", "Poción de fuerza de gigante de piedra", "Potion of Stone Giant Strength", "rare",
    [{ id: "californiaRedwood", qty: 1 }, { id: "livingStone", qty: 1 }, { id: "australianBuloke", qty: 1 }],
    "Tu puntuación de Fuerza pasa a ser 23 durante 1 h."),
  rec("mpGiantFrost", "Poción de fuerza de gigante de escarcha", "Potion of Frost Giant Strength", "rare",
    [{ id: "californiaRedwood", qty: 1 }, { anyDmg: ["cold"], qty: 2, label: "2× daño de Frío" }],
    "Tu puntuación de Fuerza pasa a ser 23 durante 1 h."),
  rec("mpGiantFire", "Poción de fuerza de gigante de fuego", "Potion of Fire Giant Strength", "rare",
    [{ id: "californiaRedwood", qty: 1 }, { id: "carolinaReaper", qty: 2 }, { id: "turmeric", qty: 1 }],
    "Tu puntuación de Fuerza pasa a ser 25 durante 1 h."),
  rec("mpGiantCloud", "Poción de fuerza de gigante de las nubes", "Potion of Cloud Giant Strength", "veryRare",
    [{ id: "californiaRedwood", qty: 1 }, { id: "flycatcherSandwort", qty: 1 }, { id: "lightningJewelOrchid", qty: 1 }],
    "Tu puntuación de Fuerza pasa a ser 27 durante 1 h."),
  rec("mpGiantStorm", "Poción de fuerza de gigante de las tormentas", "Potion of Storm Giant Strength", "legendary",
    [{ id: "californiaRedwood", qty: 1 }, { id: "flycatcherSandwort", qty: 1 }, { id: "lightningJewelOrchid", qty: 1 }, { id: "vervain", qty: 1 }, { anyDmg: ["thunder"], qty: 1, label: "1× daño de Trueno" }],
    "Tu puntuación de Fuerza pasa a ser 29 durante 1 h."),
  rec("mpHealingGreater", "Poción de curación mayor", "Healing Potion, Greater", "uncommon",
    [{ id: "echinacea", qty: 1 }, { id: "willow", qty: 1 }, { id: "yarrow", qty: 1 }, { id: "stJohnsWort", qty: 1 }, { id: "hyssop", qty: 1 }],
    "Recupera 4d4 + 4 PG.", { healFormula: "4d4 + 4" }),
  rec("mpHealingSuperior", "Poción de curación superior", "Healing Potion, Superior", "rare",
    [{ id: "echinacea", qty: 1 }, { id: "willow", qty: 1 }, { id: "yarrow", qty: 1 }, { id: "stJohnsWort", qty: 1 }, { id: "comfrey", qty: 1 }, { id: "opium", qty: 1 }],
    "Recupera 8d4 + 8 PG.", { healFormula: "8d4 + 8" }),
  rec("mpHealingSupreme", "Poción de curación suprema", "Healing Potion, Supreme", "veryRare",
    [{ id: "echinacea", qty: 1 }, { id: "willow", qty: 1 }, { id: "yarrow", qty: 1 }, { id: "comfrey", qty: 1 }, { id: "opium", qty: 1 }, { id: "resurrectionMoss", qty: 1 }],
    "Recupera 10d4 + 20 PG.", { healFormula: "10d4 + 20" }),
  rec("mpOilEtherealness", "Aceite de eterealidad", "Oil of Etherealness", "rare",
    [{ id: "ayahuasca", qty: 1 }, { id: "ergotFungus", qty: 1 }, { id: "magicMushroom", qty: 1 }, { id: "pennyroyal", qty: 1 }],
    "10 min para aplicar; otorga el efecto de Forma etérea durante 1 h."),
  rec("mpOilSlipperiness", "Aceite de resbaladizo", "Oil of Slipperiness", "uncommon",
    [{ id: "banana", qty: 1 }, { id: "marshmallow", qty: 1 }, { id: "slipperyElm", qty: 1 }],
    "10 min para aplicar: Libertad de movimiento 8 h, o área de 10×10 pies con Grasa 8 h."),
  rec("mpPhilterLove", "Filtro de amor", "Philter of Love", "uncommon",
    [{ id: "catnip", qty: 1 }, { id: "damiana", qty: 1 }, { id: "hornyGoatWeed", qty: 1 }, { id: "burnetRose", qty: 1 }],
    "Hechizado por la siguiente criatura que vea en 10 min durante 1 h."),
  rec("mpAnimalFriendship", "Poción de amistad animal", "Potion of Animal Friendship", "uncommon",
    [{ id: "catnip", qty: 1 }, { id: "carrot", qty: 1 }, { id: "oats", qty: 1 }],
    "Lanza Amistad animal (CD 13) a voluntad durante 1 h. Puedes sustituir cualquier ingrediente por Retama negra.",
    { saveDC: 13, substitutes: { anyWith: ["scotchBroom"] } }),
  rec("mpClairvoyance", "Poción de clarividencia", "Potion of Clairvoyance", "rare",
    [{ id: "africanDreamRoot", qty: 1 }, { id: "cannabis", qty: 1 }, { id: "carrot", qty: 1 }, { id: "nutmeg", qty: 1 }, { id: "wormwood", qty: 1 }],
    "Otorga el efecto del conjuro Clarividencia."),
  rec("mpDiminution", "Poción de disminución", "Potion of Diminution", "rare",
    [{ id: "californiaRedwood", qty: 1 }, { id: "duckweed", qty: 1 }, { id: "mossSunray", qty: 1 }],
    "Efecto «reducir» de Agrandar/Reducir durante 1d4 horas (sin concentración)."),
  rec("mpFireBreath", "Poción de aliento de fuego", "Potion of Fire Breath", "uncommon",
    [{ id: "carolinaReaper", qty: 1 }, { id: "cayenne", qty: 2 }, { id: "turmeric", qty: 1 }],
    "Acción adicional: exhala fuego a 30 pies (4d6 fuego, salv. DES CD 13 mitad; hasta 3 usos o 1 h).", { saveDC: 13 }),
  rec("mpFlying", "Poción de vuelo", "Potion of Flying", "veryRare",
    [{ id: "burmeseLacquer", qty: 1 }, { id: "dandelion", qty: 1 }, { id: "maize", qty: 1 }, { anyOf: ["opium", "magicMushroom"], qty: 1, label: "Opio o Hongo mágico" }, { anyBiome: "alpine", qty: 1, label: "1× planta Alpina" }],
    "Velocidad de vuelo igual a tu velocidad de caminar durante 1 h."),
  rec("mpGaseousForm", "Poción de forma gaseosa", "Potion of Gaseous Form", "rare",
    [{ id: "brassica", qty: 3 }, { id: "dandelion", qty: 1 }],
    "Otorga Forma gaseosa durante 1 h (sin concentración)."),
  rec("mpGrowth", "Poción de crecimiento", "Potion of Growth", "uncommon",
    [{ id: "algae", qty: 1 }, { id: "bamboo", qty: 1 }, { id: "kudzu", qty: 1 }],
    "Efecto «agrandar» de Agrandar/Reducir durante 1d4 horas (sin concentración)."),
  rec("mpHaste", "Poción de celeridad", "Potion of Haste", "veryRare",
    [{ id: "coca", qty: 1 }, { id: "coffee", qty: 1 }, { id: "lotus", qty: 1 }, { id: "oats", qty: 1 }],
    "Otorga el efecto del conjuro Celeridad durante 1 minuto (sin concentración)."),
  rec("mpHeroism", "Poción de heroísmo", "Potion of Heroism", "rare",
    [{ id: "borage", qty: 1 }, { id: "hawthorn", qty: 2 }, { id: "vervain", qty: 1 }],
    "10 PG temporales durante 1 h y efecto de Bendición (sin concentración)."),
  rec("mpInvisibility", "Poción de invisibilidad", "Potion of Invisibility", "veryRare",
    [{ id: "ghostPipe", qty: 1 }, { id: "haworthia", qty: 1 }, { id: "spottedWaterHemlock", qty: 1 }],
    "Invisible 1 h (termina si atacas o lanzas un conjuro). Puedes sustituir cualquier ingrediente por Piedra viva.",
    { substitutes: { anyWith: ["livingStone"] } }),
  rec("mpInvulnerability", "Poción de invulnerabilidad", "Potion of Invulnerability", "rare",
    [{ id: "ashwagandha", qty: 1 }, { id: "borage", qty: 1 }, { id: "whiteSage", qty: 1 }, { anyOf: ["agave", "elderberry", "grapevine", "maize", "rice", "wormwood"], qty: 4, distinct: true, label: "4 distintas de Agave/Saúco/Vid/Maíz/Arroz/Ajenjo" }],
    "Resistencia a todo tipo de daño durante 1 minuto."),
  rec("mpLongevity", "Poción de longevidad", "Potion of Longevity", "veryRare",
    [{ id: "ginkgo", qty: 1 }, { id: "reishiMushroom", qty: 1 }, { id: "yewTree", qty: 1 }],
    "Reduce la edad física 1d6+6 años (mín. 13). 10% acumulativo de envejecer en usos posteriores."),
  rec("mpMindReading", "Poción de lectura de mentes", "Potion of Mind Reading", "rare",
    [{ id: "ayahuasca", qty: 2 }, { id: "magicMushroom", qty: 1 }, { id: "peyote", qty: 1 }],
    "Otorga Detectar pensamientos (CD 13).", { saveDC: 13 }),
  rec("mpPoison", "Poción de veneno", "Potion of Poison", "uncommon",
    [{ id: "castorBean", qty: 1 }, { anyOf: ["deadlyNightshade", "spottedWaterHemlock"], qty: 1, label: "Belladona o Cicuta acuática" }],
    "3d6 daño de veneno y salv. CON CD 13 o Envenenado (3d6/turno; repite salv. al final de su turno reduciendo 1d6).", { saveDC: 13 }),
  rec("mpResistance", "Poción de resistencia", "Potion of Resistance", "uncommon",
    [{ id: "banana", qty: 1 }, { id: "herbofGrace", qty: 1 }, { id: "waxMilkweed", qty: 1 }, { anyDmg: ["acid", "cold", "fire", "force", "lightning", "necrotic", "poison", "psychic", "radiant", "thunder"], qty: 1, label: "1× planta del daño deseado" }],
    "Resistencia a un tipo de daño durante 1 h."),
  rec("mpVitality", "Poción de vitalidad", "Potion of Vitality", "veryRare",
    [{ id: "reishiMushroom", qty: 1 }, { id: "sunflower", qty: 1 }, { id: "turmeric", qty: 1 }],
    "Elimina agotamiento, cura enfermedades y venenos; durante 24 h recuperas el máximo al gastar Dados de Golpe."),

  // ── 6 POCIONES HOMEBREW (MEDICA PLANTARUM) ──
  rec("mpResurrection", "Poción de resurrección", "Potion of Resurrection", "legendary",
    [{ id: "baobab", qty: 1 }, { id: "corpseFlower", qty: 1 }, { id: "resurrectionMoss", qty: 1 }, { id: "waterLily", qty: 1 }, { anyDmg: ["necrotic"], qty: 1, label: "1× daño Necrótico" }, { anyDmg: ["radiant"], qty: 1, label: "1× daño Radiante" }],
    "Si murió en el último minuto, recibe el efecto de Revivir.", { homebrew: true }),
  rec("mpCommune", "Poción de comunión", "Potion of Commune", "rare",
    [{ anyDmg: ["radiant"], qty: 3, label: "3× daño Radiante" }],
    "Permite contactar con una deidad o enviado divino (efecto de Comunión).", { homebrew: true }),
  rec("mpLuckyCat", "Gato de la suerte (Lucky Cat)", "Lucky Cat", "veryRare",
    [{ id: "clover", qty: 1 }, { id: "jadePlant", qty: 1 }, { id: "sunflower", qty: 1 }],
    "+3 a todos los ataques, pruebas y salvaciones 1 h. Al terminar, tira 1d6: con 3 o menos quedas envenenado 1 h.", { homebrew: true }),
  rec("mpCurseRemoval", "Poción de quitar maldición", "Potion of Curse Removal", "veryRare",
    [{ id: "baobab", qty: 1 }, { id: "herbofGrace", qty: 1 }, { id: "motherwort", qty: 1 }, { id: "whiteSage", qty: 1 }],
    "Otorga el efecto del conjuro Quitar maldición.", { homebrew: true }),
  rec("mpGlowstick", "Poción luminiscente", "Potion of Glowstick", "common",
    [{ id: "fairyFire", qty: 1 }, { id: "ghostFungi", qty: 1 }],
    "Al agitarla emite luz brillante azul-verdosa en 20 pies y tenue en +20 pies durante 1 h.", { homebrew: true }),
  rec("mpTracker", "Poción de rastreador", "Potion of Tracker", "uncommon",
    [{ id: "pitcherPlant", qty: 1 }, { id: "sunflower", qty: 1 }],
    "Otorga los beneficios de Marca del cazador durante 1 h.", { homebrew: true }),
  rec("mpRestfulness", "Poción de descanso pleno", "Potion of Restfulness", "rare",
    [{ id: "ashwagandha", qty: 1 }, { id: "coffee", qty: 3 }, { id: "passionflower", qty: 1 }, { id: "oats", qty: 1 }],
    "Reemplaza los beneficios de un descanso largo.", { homebrew: true })
]);

export const MP_REC_BY_ID = Object.freeze(Object.fromEntries(MP_RECIPES.map(r => [r.id, r])));
export const MP_STANDARD_IDS = Object.freeze(MP_RECIPES.filter(r => r.standard).map(r => r.id));

/** Mapea zonas de Chult a biomas de Medica Plantarum. */
export function zoneToMpBiomes(zoneId = "") {
  const z = String(zoneId).toLowerCase();
  if (z.includes("coast") || z.includes("sea") || z.includes("bay")) return ["coastal", "marine"];
  if (z.includes("river") || z.includes("swamp") || z.includes("marsh") || z.includes("lake")) return ["freshwater", "tropicalForest"];
  if (z.includes("mountain") || z.includes("peak")) return ["alpine", "tropicalForest"];
  if (z.includes("wasteland") || z.includes("ash") || z.includes("desert")) return ["desert"];
  if (z.includes("city") || z.includes("port") || z.includes("nyanzaru")) return ["urban", "tropicalForest"];
  return ["tropicalForest", "freshwater"];
}

const BIOME_ES = {
  alpine: "Alpino", coastal: "Costero", desert: "Desierto", freshwater: "Agua dulce",
  grassland: "Pradera", marine: "Marino", temperateForest: "Bosque templado",
  tropicalForest: "Selva tropical", urban: "Urbano", tundra: "Tundra"
};
const RARITY_ES = { common: "Común", uncommon: "Poco común", rare: "Rara", veryRare: "Muy rara", legendary: "Legendaria" };
const DMG_ES = {
  acid: "Ácido", bludgeoning: "Contundente", cold: "Frío", fire: "Fuego", force: "Fuerza",
  lightning: "Relámpago", necrotic: "Necrótico", piercing: "Perforante", poison: "Veneno",
  psychic: "Psíquico", radiant: "Radiante", slashing: "Cortante", thunder: "Trueno"
};

/** Datos de ítem Foundry dnd5e 6.1+ para un ingrediente de Medica Plantarum. */
export function mpIngredientItemData(ingId, qty = 1) {
  const spec = MP_ING_BY_ID[ingId];
  if (!spec) return null;
  const biomesText = Object.entries(spec.biomes ?? {})
    .map(([b, r]) => `${BIOME_ES[b] ?? b} (${RARITY_ES[r] ?? r})`)
    .join(", ");
  const dmgLine = spec.dmg.length
    ? `<p><strong>Afinidad elemental:</strong> ${spec.dmg.map(d => DMG_ES[d] ?? d).join(", ")}</p>`
    : "";
  const usedIn = MP_RECIPES
    .filter(r => (r.ingredients ?? []).some(req => req.id === ingId))
    .map(r => r.name);
  const useLine = usedIn.length
    ? `<p><strong>Se usa en:</strong> ${usedIn.join(", ")}.</p>`
    : spec.dmg.length
      ? `<p><strong>Uso alquímico:</strong> Reactivo elemental de <em>Medica Plantarum</em> (sustituto en fórmulas de afinidad ${spec.dmg.map(d => DMG_ES[d] ?? d).join(", ")}).</p>`
      : `<p><strong>Uso alquímico:</strong> Espécimen botánico de <em>Medica Plantarum</em>; úsalo con <em>Suministros de alquimista</em> como ingrediente de reserva o según el criterio del DJ.</p>`;
  return {
    name: `${spec.name} (${spec.en})`,
    type: "loot",
    img: spec.img,
    system: {
      quantity: qty,
      weight: { value: 0.1, units: "lb" },
      price: { value: 1, denomination: "gp" },
      description: {
        value: expCard({
          pills: [
            { text: "Ingrediente botánico", kind: "type", icon: "fa-solid fa-seedling" },
            rarityPill(Object.values(spec.biomes ?? {})[0] ?? "common"),
            ...Object.keys(spec.biomes ?? {}).slice(0, 2).map(b => ({ text: BIOME_ES[b] ?? b, kind: "biome", icon: "fa-solid fa-map-pin" }))
          ],
          lead: spec.scientific,
          body: [
            `<p>${spec.summary}</p>`,
            expSubhead("Datos de campo"),
            expList([
              `<strong>Biomas:</strong> ${biomesText}`,
              spec.dmg.length ? `<strong>Afinidad elemental:</strong> ${spec.dmg.map(d => DMG_ES[d] ?? d).join(", ")}` : "",
              `<strong>Recolección:</strong> Tirada de <em>Naturaleza</em> en su bioma desde la pestaña <em>Medica Plantarum</em> del Herbolario.`
            ])
          ].join(""),
          rule: usedIn.length
            ? `<strong>Se usa en:</strong> ${usedIn.join(", ")}.`
            : spec.dmg.length
              ? `<strong>Uso alquímico:</strong> Reactivo elemental de sustitución en fórmulas de afinidad ${spec.dmg.map(d => DMG_ES[d] ?? d).join(", ")}.`
              : `<strong>Uso alquímico:</strong> Espécimen botánico de reserva para <em>Suministros de alquimista</em> o investigación del DJ.`,
          source: `Medica Plantarum (v1.0) · Expedición por Chult`
        })
      }
    },
    flags: { [MODULE_ID]: { mpIngredient: spec.id } }
  };
}

const ALL_DR_TYPES = ["bludgeoning", "piercing", "slashing", "acid", "cold", "fire", "force", "lightning", "necrotic", "poison", "psychic", "radiant", "thunder"];

const MP_EFFECT_SPECS = {
  mpGiantHill: { sec: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "21")] },
  mpGiantStone: { sec: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "23")] },
  mpGiantFrost: { sec: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "23")] },
  mpGiantFire: { sec: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "25")] },
  mpGiantCloud: { sec: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "27")] },
  mpGiantStorm: { sec: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "29")] },
  mpDarkvision: { sec: 3600, changes: [aeChange("system.attributes.senses.ranges.darkvision", "add", "60")] },
  mpAcademicPursuit: {
    sec: 3600,
    changes: [
      aeChange("flags.midi-qol.advantage.ability.check.int", "override", "1"),
      aeChange("flags.automated-conditions-5e.check.advantage.int", "override", "1"),
      aeChange("flags.midi-qol.advantage.tool.tinker", "override", "1")
    ]
  },
  mpClimbing: {
    sec: 3600,
    changes: [
      aeChange("system.attributes.movement.speeds.climb", "upgrade", "@attributes.movement.speeds.walk"),
      aeChange("flags.midi-qol.advantage.skill.ath", "override", "1")
    ]
  },
  mpFlying: {
    sec: 3600,
    changes: [aeChange("system.attributes.movement.speeds.fly", "upgrade", "@attributes.movement.speeds.walk")]
  },
  mpHaste: {
    sec: 60,
    changes: [
      aeChange("system.attributes.ac.bonus", "add", "2"),
      aeChange("system.attributes.movement.speeds.walk", "multiply", "2"),
      aeChange("flags.midi-qol.advantage.ability.save.dex", "override", "1")
    ]
  },
  mpInvisibility: { sec: 3600, statuses: ["invisible"], changes: [] },
  mpInvulnerability: {
    sec: 60,
    changes: ALL_DR_TYPES.map(t => aeChange("system.traits.dr.value", "add", t))
  },
  mpHeroism: {
    sec: 3600,
    changes: [
      aeChange("system.bonuses.mwak.attack", "add", "+1d4"),
      aeChange("system.bonuses.rwak.attack", "add", "+1d4"),
      aeChange("system.bonuses.msak.attack", "add", "+1d4"),
      aeChange("system.bonuses.rsak.attack", "add", "+1d4"),
      aeChange("system.bonuses.abilities.save", "add", "+1d4")
    ]
  },
  mpTracker: {
    sec: 3600,
    changes: [
      aeChange("system.bonuses.mwak.damage", "add", "+1d6"),
      aeChange("system.bonuses.rwak.damage", "add", "+1d6"),
      aeChange("flags.midi-qol.advantage.skill.sur", "override", "1"),
      aeChange("flags.midi-qol.advantage.skill.prc", "override", "1")
    ]
  },
  mpLuckyCat: {
    sec: 3600,
    flags: { [MODULE_ID]: { hmLuckyCatOnEnd: true } },
    changes: [
      aeChange("system.bonuses.mwak.attack", "add", "+3"),
      aeChange("system.bonuses.rwak.attack", "add", "+3"),
      aeChange("system.bonuses.msak.attack", "add", "+3"),
      aeChange("system.bonuses.rsak.attack", "add", "+3"),
      aeChange("system.bonuses.abilities.check", "add", "+3"),
      aeChange("system.bonuses.abilities.save", "add", "+3")
    ]
  }
};

/** Datos de ítem Foundry dnd5e 6.1+ (con actividades y ActiveEffects) para una poción de Medica Plantarum. */
export function mpPotionItemData(recId, qty = 1, { meatgrinder = false } = {}) {
  const r = MP_REC_BY_ID[recId];
  if (!r) return null;
  const dc = r.saveDC ? r.saveDC + (meatgrinder ? 2 : 0) : null;
  const desc = dc ? r.effect.replace(/CD \d+/g, `CD ${dc}`) : r.effect;
  const priceMap = { common: 50, uncommon: 150, rare: 500, veryRare: 2500, legendary: 10000 };
  const ingList = r.ingredients.map(req => {
    if (req.id) return `${MP_ING_BY_ID[req.id]?.name ?? req.id}${req.qty > 1 ? ` ×${req.qty}` : ""}`;
    return req.label ?? "Ingrediente";
  }).join(", ");

  const activities = {};
  const effects = [];
  const effSpec = MP_EFFECT_SPECS[r.id];
  if (effSpec) {
    effects.push({
      _id: "expMpEff00000001",
      name: r.name,
      img: r.img,
      transfer: false,
      disabled: false,
      duration: { seconds: effSpec.sec },
      statuses: effSpec.statuses ?? [],
      changes: effSpec.changes ?? [],
      ...(effSpec.flags ? { flags: effSpec.flags } : {})
    });
  }

  if (r.healFormula) {
    const m = /^(\d+)d(\d+)\s*\+\s*(\d+)$/.exec(r.healFormula);
    activities.expMpHeal0000001 = {
      _id: "expMpHeal0000001",
      type: "heal",
      name: "Beber",
      activation: { type: "action", value: 1 },
      healing: m
        ? { number: Number(m[1]), denomination: Number(m[2]), bonus: m[3], types: ["healing"] }
        : { custom: { enabled: true, formula: r.healFormula }, types: ["healing"] },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  } else if (r.id === "mpFireBreath" || r.id === "mpPoison") {
    const isFire = r.id === "mpFireBreath";
    activities.expMpSave0000001 = {
      _id: "expMpSave0000001",
      type: "save",
      name: isFire ? "Exhalar fuego" : "Aplicar veneno",
      activation: { type: isFire ? "bonus" : "action", value: 1 },
      save: { ability: [isFire ? "dex" : "con"], dc: { calculation: "", formula: String(dc) } },
      damage: {
        onSave: isFire ? "half" : "none",
        parts: [{ number: isFire ? 4 : 3, denomination: 6, types: [isFire ? "fire" : "poison"] }]
      },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  } else if (dc) {
    activities.expMpSave0000001 = {
      _id: "expMpSave0000001",
      type: "save",
      name: "Beber",
      activation: { type: "action", value: 1 },
      save: { ability: ["wis"], dc: { calculation: "", formula: String(dc) } },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  } else {
    activities.expMpUse00000001 = {
      _id: "expMpUse00000001",
      type: "utility",
      name: "Usar poción",
      activation: { type: "action", value: 1 },
      effects: effSpec ? [{ _id: "expMpEff00000001" }] : [],
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  }

  return {
    name: `${r.name} (${r.en})`,
    type: "consumable",
    img: r.img,
    system: {
      type: { value: "potion" },
      quantity: qty,
      weight: { value: 0.5, units: "lb" },
      price: { value: priceMap[r.rarity] ?? 50, denomination: "gp" },
      uses: { max: 1, spent: 0, autoDestroy: true },
      activities,
      description: {
        value: expCard({
          pills: [
            { text: "Poción alquímica", kind: "type", icon: "fa-solid fa-flask" },
            rarityPill(r.rarity),
            { text: r.standard ? "Estándar" : r.homebrew ? "Homebrew" : "Avanzada", kind: "craft", icon: "fa-solid fa-book-open" },
            { text: "1 uso", kind: "uses", icon: "fa-solid fa-bolt" },
            dc ? { text: `CD ${dc}`, kind: "tox", icon: "fa-solid fa-shield-halved" } : null
          ],
          lead: r.en,
          body: [
            `<p>${desc}</p>`,
            expSubhead("Elaboración y fórmula"),
            expList([
              `<strong>Herramienta:</strong> <em>Suministros de alquimista</em> (1 h de elaboración · ${r.copyHours} h de copia al cuaderno).`,
              `<strong>Fórmula:</strong> ${ingList}.`,
              r.substitutes
                ? `<strong>Sustitutos:</strong> ${typeof r.substitutes === "string" ? r.substitutes : `Cualquier ingrediente en lugar de ${(r.substitutes.anyWith ?? []).map(id => MP_ING_BY_ID[id]?.name ?? id).join(", ")}.`}`
                : ""
            ])
          ].join(""),
          rule: `<strong>Uso:</strong> ${r.id === "mpPoison" ? "Aplicar como acción sobre un arma o munición (1 uso; se consume al utilizarse)." : "Beber o administrar como acción (1 uso; se consume al utilizarse)."}${dc ? ` Salvación CD ${dc}${meatgrinder ? " (+2 Picadora de carne)" : ""}.` : ""}`,
          source: `Medica Plantarum (v1.0) · Expedición por Chult`
        })
      }
    },
    effects,
    flags: { [MODULE_ID]: { mpPotion: r.id, saveDC: dc } }
  };
}
