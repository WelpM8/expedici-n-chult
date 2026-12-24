/**
 * Equipo especializado de expedición para Chult (28 ítems).
 * Se sincroniza automáticamente al compendio `objetos` (carpeta Extras) y al catálogo de Armas Ampliadas.
 * Se escriben como en un libro de D&D (qué es, qué hace, quién lo vende), en español: por ahora no llevan versión inglesa.
 * Incluye los 3 ítems de refugio (precios ajustados) y 25 ítems de clima, navegación, supervivencia y salud de campaña.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { expCard, rarityPill } from "./item-card.mjs";

export const SHELTER_GEAR_ITEMS = Object.freeze([
  {
    _id: "expShltTarp00001",
    key: "chultTarp",
    name: "Lona impermeable de Chult",
    en: "Chult Waterproof Tarp",
    type: "equipment",
    subtype: "gear",
    img: "icons/commodities/cloth/cloth-bolt-green.webp",
    cost: 120,
    weight: 5,
    quantity: 1,
    maxUses: 10,
    flag: "tarp",
    re: /lona impermeable|waterproof tarp/i,
    look: "Lona de tres varas trenzada en Puerto Nyanzaru y encerada con cera de abeja y savia de caucho. Las gotas resbalan por ella como por la hoja de un platanero. Las costureras del Gran Zoco cosen en una esquina el nombre de quien la encargó, para que alguien sepa a quién devolverla.",
    traits: [
      ["Techo", "La CD para levantar un refugio se reduce en <b>2</b> bajo lluvia intensa, tormenta o monzón, o en <b>3</b> si el grupo lleva también cuerda para tensarla."],
      ["Al abrigo", "Si el refugio aguanta, la CD para encender el fuego se reduce en <b>1</b>."]
    ],
    origin: "Costureras del Gran Zoco, Puerto Nyanzaru"
  },
  {
    _id: "expShltHammock01",
    key: "canopyHammock",
    name: "Hamaca con dosel de lona",
    en: "Canopy Hammock",
    type: "equipment",
    subtype: "gear",
    img: "icons/containers/bags/pack-leather-tan.webp",
    cost: 110,
    weight: 6,
    quantity: 1,
    maxUses: 12,
    flag: "hammock",
    re: /hamaca.*dosel|canopy hammock/i,
    look: "Una hamaca de fibra trenzada con su propio tejado: un dosel de lona y una malla tan fina que no pasa ni un jején. Los guías duermen en ellas por costumbre y los forasteros por experiencia, normalmente tras la primera noche en el suelo.",
    traits: [
      ["Lejos del barro", "Si el refugio falla, tu equipo no se estropea por la humedad."],
      ["Mejor que nada", "Si el grupo no lleva lona ni tiendas, la CD para levantar un refugio se reduce en <b>1</b>."]
    ],
    origin: "Guías de Puerto Nyanzaru"
  },
  {
    _id: "expShltPitch0001",
    key: "pitchTinder",
    name: "Yesca resinosa impermeable",
    en: "Waterproof Pitch Tinder",
    type: "consumable",
    subtype: "trinket",
    img: "icons/sundries/survival/tinderbox-tan.webp",
    cost: 60,
    weight: 1,
    quantity: 3,
    flag: "pitchTinder",
    re: /yesca resinosa|pitch tinder/i,
    look: "Un atado de astillas envueltas en brea y cera de colmena. Arden con llama amarilla y mucho humo, huelen a barco viejo y no les importa que llueva.",
    traits: [
      ["Arde mojada", "Cuando haces la prueba para encender un fuego con mal tiempo, gastas una y la CD se reduce en <b>3</b>. La madera húmeda no te penaliza."]
    ],
    origin: "Calafates de la dársena"
  },
  {
    _id: "expGearCloak0001",
    key: "waxCloak",
    name: "Capa encerada de caucho",
    en: "Rubberized Wax Cloak",
    type: "equipment",
    subtype: "clothing",
    img: "icons/equipment/back/cloak-hooded-green.webp",
    cost: 75,
    weight: 2,
    quantity: 1,
    maxUses: 10,
    flag: "waxCloak",
    re: /capa encerada|wax cloak|rubberized cloak/i,
    look: "Capa pesada, tratada con cera de palma y savia gomosa, que cruje al doblarse y no deja pasar el agua. Da calor, pesa y hace sudar. Nadie que haya pasado una estación de lluvias en Chult se la quita.",
    traits: [
      ["Todo seco debajo", "Si el refugio falla, tu equipo no se estropea por la humedad."]
    ],
    origin: "Curtidores de Fuerte Beluarian"
  },
  {
    _id: "expGearOil000001",
    key: "pitchOil",
    name: "Aceite de brea impermeabilizante",
    en: "Waterproofing Pitch Oil",
    type: "consumable",
    subtype: "potion",
    img: "icons/consumables/potions/bottle-corked-brown.webp",
    cost: 45,
    weight: 1,
    quantity: 2,
    flag: "pitchOil",
    re: /aceite de brea|pitch oil/i,
    look: "Dos aplicaciones de un aceite denso de brea y resina de cedro. Deja sobre el acero y los mecanismos una película negra que el agua no atraviesa y que las manos no olvidan en una semana.",
    traits: [
      ["Sellar el equipo", "Cuando el clima fuera a estropear un arma o una armadura que lleves, o a mojar tu pólvora, se gasta <b>1 aplicación</b> y no ocurre."]
    ],
    origin: "Calafates de la dársena"
  },
  {
    _id: "expGearBoots0001",
    key: "jungleBoots",
    name: "Botas de jungla impermeables",
    en: "Waterproof Jungle Boots",
    type: "equipment",
    subtype: "clothing",
    img: "icons/equipment/feet/boots-leather-green.webp",
    cost: 90,
    weight: 3,
    quantity: 1,
    maxUses: 10,
    flag: "jungleBoots",
    re: /botas de jungla|jungle boots/i,
    look: "Botas altas de cuero engrasado, con suela acanalada y dos ojales por los que sale el agua que entra. Porque entra. El secreto, dicen los rastreadores, no es que no se mojen: es que se sequen.",
    traits: [
      ["Pies sanos", "Tienes <b>ventaja</b> en las tiradas de salvación contra el pie de pantano, la podredumbre verde y la fiebre del caracol."]
    ],
    origin: "Zapateros del barrio del puerto"
  },
  {
    _id: "expGearNet000001",
    key: "mosquitoNet",
    name: "Mosquitero de campamento",
    en: "Camp Mosquito Net",
    type: "equipment",
    subtype: "gear",
    img: "icons/commodities/cloth/cloth-bolt-white.webp",
    cost: 85,
    weight: 4,
    quantity: 1,
    maxUses: 8,
    flag: "mosquitoNet",
    re: /mosquitero|mosquito net/i,
    look: "Una red ligera impregnada de citronela que se cuelga sobre la cama y se remete por debajo. Tiene más remiendos que malla original, y cada remiendo es la lección de una noche.",
    traits: [
      ["Dormir de un tirón", "Tienes <b>ventaja</b> en las tiradas de salvación contra la malaria, el dengue, la fiebre amarilla, el chikungunya, la úlcera de los jejenes y la enfermedad del sueño, y también para no contagiarte del mal de los temblores."]
    ],
    origin: "Guías de Puerto Nyanzaru"
  },
  {
    _id: "expGearComp00001",
    key: "obsidianCompass",
    name: "Brújula de obsidiana",
    en: "Obsidian Compass",
    type: "equipment",
    subtype: "gear",
    img: "icons/tools/navigation/compass-brass-blue-glow.webp",
    cost: 250,
    weight: 1,
    quantity: 1,
    flag: "obsidianCompass",
    re: /br[uú]jula de obsidiana|obsidian compass/i,
    look: "La aguja es una esquirla de obsidiana de los Picos de las Llamas, montada en latón y flotando en aceite. No señala el norte: señala la montaña de la que salió. Con un poco de práctica, sirve igual y se equivoca menos.",
    traits: [
      ["Siempre hacia la montaña", "Cuando orientas al grupo con ella, sumas <b>2</b> a la prueba para no perderos."]
    ],
    origin: "Orfebres enanos de las montañas"
  },
  {
    _id: "expGearProbe0001",
    key: "probePole",
    name: "Palo de sondeo reforzado",
    en: "Reinforced Probe Pole",
    type: "equipment",
    subtype: "gear",
    img: "icons/weapons/staves/staff-simple-brown.webp",
    cost: 55,
    weight: 3,
    quantity: 1,
    maxUses: 10,
    flag: "probePole",
    re: /palo de sondeo|probe pole/i,
    look: "Ocho pies de madera dura con marcas cada palmo y una punta de hierro. Encuentra el fondo del fango, el hueco bajo las raíces y, de vez en cuando, algo que alguien escondió creyendo que nadie metería ahí un palo.",
    traits: [
      ["Tantear", "Cuando exploras los alrededores del campamento, encuentras un alijo con <b>1 menos</b> en el d20."]
    ],
    origin: "Batidores del Puño Llameante"
  },
  {
    _id: "expGearLamp00001",
    key: "citronellaLamp",
    name: "Lámpara de aceite de citronela",
    en: "Citronella Oil Lamp",
    type: "equipment",
    subtype: "gear",
    img: "icons/sundries/lights/lantern-iron-yellow.webp",
    cost: 80,
    weight: 2,
    quantity: 1,
    maxUses: 6,
    flag: "citronellaLamp",
    re: /l[aá]mpara de.*citronela|citronella.*lamp/i,
    look: "Un farol cerrado que quema aceite de citronela con una llama pequeña y verdosa. Alumbra lo justo y perfuma demasiado. Los insectos se quedan en el borde de la luz, como si alguien hubiera trazado un círculo.",
    traits: [
      ["Luz", "Da luz brillante en un radio de 20 pies y luz tenue 20 pies más allá."],
      ["Círculo limpio", "Mientras alguien del grupo la lleva, todos tienen <b>ventaja</b> en las tiradas de salvación para no contagiaros del mal de los temblores."]
    ],
    origin: "Perfumistas del Gran Zoco"
  },
  {
    _id: "expGearSalts0001",
    key: "waterSalts",
    name: "Sales purificadoras de agua",
    en: "Water Purifying Salts",
    type: "consumable",
    subtype: "potion",
    img: "icons/consumables/potions/vial-corked-blue.webp",
    cost: 65,
    weight: 0.5,
    quantity: 5,
    rarity: "common",
    gallons: 5,
    flag: "waterSalts",
    re: /^(?!.*(?:coral|n[aá]car|nacre|eldath)).*(?:sales (?:purificadoras|potabilizadoras)|purifying salts)/i,
    look: "Cinco sobres de un polvo gris que, al caer en el agua turbia, arrastra al fondo todo lo que no debería estar ahí. Lo que queda arriba sabe a moneda, pero no mata a nadie.",
    traits: [
      ["Agua limpia sin fuego", "Si por la noche no pueden hervir el agua, cada sobre purifica hasta <b>5 galones</b>."]
    ],
    origin: "Alquimistas del barrio de los mercaderes"
  },
  {
    _id: "expGearSalts0002",
    key: "waterSaltsCoral",
    name: "Sales purificadoras de coral",
    en: "Coral Purifying Salts",
    type: "consumable",
    subtype: "potion",
    img: "icons/commodities/materials/bowl-powder-pink.webp",
    cost: 150,
    weight: 0.5,
    quantity: 5,
    rarity: "uncommon",
    gallons: 10,
    flag: "waterSaltsCoral",
    re: /sales purificadoras de coral|coral purifying salts/i,
    look: "Cinco sobres de coral rosado molido tan fino que se pega a los dedos. Los buceadores de la bahía de Chult lo recogen con la luna llena, y juran que el coral cogido en cualquier otra noche no limpia ni un cuenco. En el agua burbujea un instante y deja un regusto a mar.",
    traits: [
      ["Agua limpia sin fuego", "Si por la noche no pueden hervir el agua, cada sobre purifica hasta <b>10 galones</b>."]
    ],
    origin: "Buceadores de la bahía de Chult"
  },
  {
    _id: "expGearSalts0003",
    key: "waterSaltsNacre",
    name: "Sales purificadoras de nácar",
    en: "Nacre Purifying Salts",
    type: "consumable",
    subtype: "potion",
    img: "icons/commodities/gems/pearl-natural.webp",
    cost: 500,
    weight: 0.5,
    quantity: 5,
    rarity: "rare",
    gallons: 25,
    flag: "waterSaltsNacre",
    re: /sales purificadoras de n[aá]car|nacre purifying salts/i,
    look: "Cinco conchas selladas con lacre, cada una con una pizca de polvo que cambia de color según se mira. Al abrirlas en el agua, el cieno se aparta como si alguien le hubiera pedido paso. Los capitanes que bajan el río Soshenstar llevan siempre una escondida, y nunca dicen dónde.",
    traits: [
      ["Agua limpia sin fuego", "Si por la noche no pueden hervir el agua, cada concha purifica hasta <b>25 galones</b>."]
    ],
    origin: "Joyeros de Puerto Nyanzaru"
  },
  {
    _id: "expGearSalts0004",
    key: "waterSaltsEldath",
    name: "Sales purificadoras de Eldath",
    en: "Purifying Salts of Eldath",
    type: "consumable",
    subtype: "potion",
    img: "icons/commodities/gems/pearl-water.webp",
    cost: 2500,
    weight: 0.5,
    quantity: 3,
    rarity: "veryRare",
    gallons: 100,
    flag: "waterSaltsEldath",
    re: /sales purificadoras de eldath|purifying salts of eldath/i,
    look: "Tres lágrimas de sal del tamaño de un huevo de paloma, talladas por los fieles de la Diosa de las Aguas que Cantan en un manantial que ningún mapa recoge. Siempre están húmedas. Quien se lleva una al oído oye una cascada muy lejos, y a la mayoría le da pena gastarla.",
    traits: [
      ["Aguas en calma", "Si por la noche no pueden hervir el agua, cada lágrima purifica hasta <b>100 galones</b>: una charca entera, con sus ranas dentro y algo sorprendidas."]
    ],
    origin: "Fieles de Eldath"
  },
  {
    _id: "expGearSalts0005",
    key: "waterSaltsFirstRain",
    name: "Sal purificadora de la primera lluvia",
    en: "Purifying Salt of the First Rain",
    type: "consumable",
    subtype: "potion",
    img: "icons/commodities/gems/powder-raw-white.webp",
    cost: 12000,
    weight: 1,
    quantity: 1,
    rarity: "legendary",
    gallons: 100000,
    endless: true,
    flag: "waterSaltsFirstRain",
    re: /sal purificadora de la primera lluvia|purifying salt of the first rain/i,
    look: "Un cristal blanco como un puño, frío incluso al mediodía. Los sacerdotes de Ubtao cuentan que cuajó con la primera lluvia que cayó sobre Chult, cuando aún no había nadie para mojarse. Se sumerge, se espera a que el agua quede quieta y se saca tan entero como entró. Más de una aldea ha ido a la guerra por él, y siempre en la estación seca.",
    traits: [
      ["Agua de antes del mundo", "Si por la noche no pueden hervir el agua, el cristal purifica <b>toda la que lleven</b>."],
      ["No se gasta", "El cristal no se consume al usarlo."]
    ],
    origin: "Santuarios olvidados de Ubtao"
  },
  {
    _id: "expGearCharc0001",
    key: "charcoalTabs",
    name: "Pastillas de carbón activado",
    en: "Activated Charcoal Tablets",
    type: "consumable",
    subtype: "potion",
    img: "icons/commodities/materials/powder-black.webp",
    cost: 55,
    weight: 0.5,
    quantity: 3,
    flag: "charcoalTabs",
    re: /carb[oó]n activado|activated charcoal/i,
    look: "Tabletas negras de carbón prensado con hierbas amargas. Se tragan sin mirar, sin masticar y sin preguntar qué bebió uno la noche anterior.",
    traits: [
      ["Antes de que haga efecto", "Tienes <b>ventaja</b> en las tiradas de salvación contra la disentería, la fiebre tifoidea y la fiebre del veneno, y también para no contagiarte de las sanguijuelas de la garganta. Se gasta una por tirada."]
    ],
    origin: "Boticarios del barrio del puerto"
  },
  {
    _id: "expGearMask00001",
    key: "sporeMask",
    name: "Máscara de esporas con filtro de carbón",
    en: "Charcoal-Filter Spore Mask",
    type: "equipment",
    subtype: "clothing",
    img: "icons/equipment/head/mask-cloth-brown.webp",
    cost: 110,
    weight: 1,
    quantity: 1,
    maxUses: 6,
    flag: "sporeMask",
    re: /m[aá]scara de esporas|spore mask/i,
    look: "Una máscara de tela encerada con un cartucho de carbón y gasa húmeda. Quien la lleva suena como si hablara dentro de una jarra y huele el mundo como si no existiera, que en ciertas ruinas es exactamente lo que se busca.",
    traits: [
      ["Aire filtrado", "Tienes <b>ventaja</b> en las tiradas de salvación contra la podredumbre fúngica, el pulmón de ceniza y el humo."]
    ],
    origin: "Alquimistas del barrio de los mercaderes"
  },
  {
    _id: "expGearSulfur001",
    key: "sulfurBalm",
    name: "Bálsamo de alquitrán y azufre",
    en: "Tar and Sulfur Balm",
    type: "consumable",
    subtype: "potion",
    img: "icons/consumables/potions/bottle-round-yellow.webp",
    cost: 75,
    weight: 1,
    quantity: 3,
    flag: "sulfurBalm",
    re: /b[aá]lsamo de alquitr[aá]n|sulfur balm/i,
    look: "Una pasta amarilla de azufre, aceite de palma y alquitrán. Ninguna mosca se acerca a quien la lleva. Tampoco nadie más.",
    traits: [
      ["Piel sellada", "Tienes <b>ventaja</b> en las tiradas de salvación contra la viruela de mosca y la sarna de la jungla. Se gasta una dosis por tirada."]
    ],
    origin: "Boticarios del barrio del puerto"
  },
  {
    _id: "expGearGogg00001",
    key: "jungleGoggles",
    name: "Gafas de bronce ahumadas",
    en: "Smoked Brass Goggles",
    type: "equipment",
    subtype: "clothing",
    img: "icons/equipment/head/goggles-leather-yellow.webp",
    cost: 120,
    weight: 0.5,
    quantity: 1,
    flag: "jungleGoggles",
    re: /gafas de bronce|smoked.*goggles|jungle goggles/i,
    look: "Gafas de bronce ajustadas con una correa de cuero y cristales ahumados sobre hollín de vela. El mundo se vuelve pardo y un poco triste, pero el polen, el barro y las moscas se quedan fuera.",
    traits: [
      ["Ojos cubiertos", "Tienes <b>ventaja</b> en las tiradas de salvación contra la ceguera de la jungla y la oncocercosis del río."]
    ],
    origin: "Orfebres enanos de las montañas"
  },
  {
    _id: "expGearCamph0001",
    key: "camphorSalve",
    name: "Ungüento de alcanfor y eucalipto",
    en: "Camphor and Eucalyptus Salve",
    type: "consumable",
    subtype: "potion",
    img: "icons/consumables/potions/vial-corked-green.webp",
    cost: 70,
    weight: 0.5,
    quantity: 3,
    flag: "camphorSalve",
    re: /ung[uü]ento de alcanfor|camphor salve/i,
    look: "Un tarrito de bálsamo que se frota bajo la nariz y en el pecho. El primer respiro hace llorar. El segundo despeja la cabeza de cualquier cosa que no sea alcanfor, incluidos los monos azules.",
    traits: [
      ["Cabeza despejada", "Tienes <b>ventaja</b> en las tiradas de salvación contra la locura del pantano, y también para no contagiarte de la fiebre de la bruma azul. Se gasta una aplicación por tirada."]
    ],
    origin: "Boticarios del barrio del puerto"
  },
  {
    _id: "expGearSunHat001",
    key: "sunVeilHat",
    name: "Sombrero de ala ancha con velo",
    en: "Wide-Brim Sun Veil Hat",
    type: "equipment",
    subtype: "clothing",
    img: "icons/equipment/head/hat-wide-brown.webp",
    cost: 90,
    weight: 1,
    quantity: 1,
    maxUses: 10,
    flag: "sunVeilHat",
    re: /sombrero de ala ancha|sun veil hat/i,
    look: "Un sombrero de palma tan ancho que exige andar de lado entre los árboles, con un velo que cubre la nuca. En Puerto Nyanzaru, quien lo lleva es alguien que piensa volver.",
    traits: [
      ["Sombra propia", "La CD de tus tiradas de salvación contra el calor extremo y la deshidratación se reduce en <b>1</b>."]
    ],
    origin: "Trenzadoras del Gran Zoco"
  },
  {
    _id: "expGearPalmS0001",
    key: "palmSalts",
    name: "Sales de electrolitos de palma",
    en: "Palm Electrolyte Salts",
    type: "consumable",
    subtype: "potion",
    img: "icons/commodities/materials/powder-white.webp",
    cost: 65,
    weight: 0.5,
    quantity: 4,
    flag: "palmSalts",
    re: /sales de electrolitos|electrolyte salts|palm salts/i,
    look: "Cuatro sobres de sal mineral y azúcar de palma. Disueltos en agua tibia saben a sudor dulce. Los corredores de dinosaurios no salen a la pista sin uno.",
    traits: [
      ["Reponer lo perdido", "La CD de tus tiradas de salvación contra el calor extremo y la deshidratación se reduce en <b>1</b>, y se suma a la del sombrero de ala ancha. Se gasta un sobre por tirada."]
    ],
    origin: "Cuadras de las carreras de Puerto Nyanzaru"
  },
  {
    _id: "expGearHarn00001",
    key: "stormHarness",
    name: "Cinturón de anclaje con mosquetón",
    en: "Storm Anchor Harness",
    type: "equipment",
    subtype: "gear",
    img: "icons/equipment/waist/belt-leather-brown.webp",
    cost: 125,
    weight: 3,
    quantity: 1,
    flag: "stormHarness",
    re: /cintur[oó]n de anclaje|storm.*harness/i,
    look: "Un arnés de cuero doble con anillas de latón y un mosquetón de acero forjado. Se cierra alrededor de un tronco, de una borda o de un compañero de confianza, por ese orden de preferencia.",
    traits: [
      ["Bien sujeto", "Tienes <b>ventaja</b> en las pruebas para resistir una tormenta a la intemperie."]
    ],
    origin: "Cordeleros de la dársena"
  },
  {
    _id: "expGearMach00001",
    key: "jungleMachete",
    name: "Machete de desbroce de acero",
    en: "Steel Brush Machete",
    type: "equipment",
    subtype: "gear",
    img: "icons/weapons/swords/scimitar-guard-brown.webp",
    cost: 75,
    weight: 2,
    quantity: 1,
    maxUses: 12,
    flag: "jungleMachete",
    re: /machete de desbroce|brush machete|jungle machete/i,
    look: "Hoja ancha y curva de acero templado, con una empuñadura de madera aceitada que ya no resbala. Se afila cada noche. La selva se cierra detrás en una semana, como si nadie hubiera pasado.",
    traits: [
      ["Abrir trocha", "Mientras alguien del grupo lo lleva, la CD para forrajear y para explorar los alrededores del campamento se reduce en <b>1</b>."]
    ],
    origin: "Herreros de Fuerte Beluarian"
  },
  {
    _id: "expGearGrap00001",
    key: "boneGrapnel",
    name: "Garfio de hueso y cuerda encerada",
    en: "Bone Grapnel & Waxed Line",
    type: "equipment",
    subtype: "gear",
    img: "icons/sundries/survival/rope-wrapped-brown.webp",
    cost: 120,
    weight: 5,
    quantity: 1,
    flag: "boneGrapnel",
    re: /garfio de hueso|bone grapnel|cuerda encerada/i,
    look: "Tres garras talladas en costilla de dinosaurio y 50 pies de cuerda encerada. Es más ligero que uno de hierro, no se oxida y muerde la piedra mojada donde el metal resbala.",
    traits: [
      ["Cuerda", "Vale por 50 pies de cuerda, también para tensar una lona impermeable."]
    ],
    origin: "Cordeleros de la dársena"
  },
  {
    _id: "expGearCanis0001",
    key: "dryCanister",
    name: "Bote estanco para raciones y pólvora",
    en: "Watertight Supply Canister",
    type: "equipment",
    subtype: "gear",
    img: "icons/containers/bags/pouch-leather-tan.webp",
    cost: 150,
    weight: 3,
    quantity: 1,
    flag: "dryCanister",
    re: /bote estanco|watertight.*canister|dry canister/i,
    look: "Un cilindro de latón con junta de goma que se cierra con media vuelta y un suspiro. Lo que entra seco sale seco, aunque entre medias haya habido un río.",
    traits: [
      ["Hermético", "Si el refugio falla, tu equipo no se estropea por la humedad. Además, tus demás objetos de viaje no se desgastan con el mal tiempo."]
    ],
    origin: "Caldereros enanos de Puerto Nyanzaru"
  },
  {
    _id: "expGearDryKit001",
    key: "dryingKit",
    name: "Equipo de secado y ahumado",
    en: "Drying and Smoking Kit",
    type: "equipment",
    subtype: "gear",
    img: "icons/tools/cooking/pot-camping-iron-black.webp",
    cost: 60,
    weight: 8,
    quantity: 1,
    maxUses: 15,
    flag: "dryingKit",
    re: /equipo de secado|drying and smoking kit/i,
    look: "Una parrilla plegable de caña verde, dos docenas de ganchos de hueso, un cuchillo fino como una hoja y una malla por la que no pasa ni una mosca. En Fuerte Beluarian la llaman «bucán», y de ahí el nombre que les pusieron a ciertos marineros.",
    traits: [
      ["Secar comida", "Al acampar, mientras alguien del grupo lo lleve, un personaje puede dedicar la noche a cortar en tiras, salar y ahumar lo que sobre de la cena. Hace una prueba de Sabiduría (Supervivencia) con CD 12, más difícil con lluvia o niebla y más fácil con el cielo despejado o en la temporada seca. Tiene <b>ventaja</b> si lleva útiles de cocinero."],
      ["Lo que se conserva", "Con un éxito, hasta <b>10 libras</b> de comida fresca pasan a ser raciones que no se estropean; <b>20 libras</b> si supera la CD por 5 o más. El humo de la hoguera basta para 5 libras. Para el resto hace falta <b>1 bolsa de sal de curar</b> por cada 10 libras."],
      ["Huele a cena", "El humo viaja. Esa noche es más fácil que algo los encuentre, igual que si hubieran salido a cazar."],
      ["Uso", "Cada noche de trabajo gasta 1 uso."]
    ],
    origin: "Carniceros del Gran Zoco, Puerto Nyanzaru"
  },
  {
    _id: "expGearCurSalt01",
    key: "curingSalt",
    name: "Sal de curar",
    en: "Curing Salt",
    type: "consumable",
    subtype: "trinket",
    img: "icons/commodities/materials/powder-white.webp",
    cost: 2,
    weight: 1,
    quantity: 5,
    flag: "curingSalt",
    re: /sal de curar|curing salt/i,
    look: "Sal gruesa de las salinas de la bahía, mezclada con pimienta y semilla de papaya. Una bolsa es un puñado grande. En la selva, donde un filete se pone verde antes de que se haga la sopa, un puñado grande es la diferencia entre comer mañana y acordarse de lo de ayer.",
    traits: [
      ["Curar", "Cada bolsa conserva hasta <b>10 libras</b> de comida fresca cuando alguien la seca con un equipo de secado y ahumado. Solo se gasta la que haga falta."]
    ],
    origin: "Salineros de la bahía de Chult"
  }
]);

export const SHELTER_GEAR_BY_KEY = Object.freeze(Object.fromEntries(SHELTER_GEAR_ITEMS.map(it => [it.key, it])));

const matchesName = (item, re) => re.test(String(item?.name ?? ""));
const itemsOf = (actor) => actor?.items?.contents ?? (Array.isArray(actor?.items) ? actor.items : []);

/** Los objetos con usos se gastan con el mal tiempo (`decayGearOnDawn`). */
const WEAR = "<p><strong>Desgaste.</strong> Al amanecer de un día de lluvia intensa, tormenta o tiempo dañino, uno de tus objetos de viaje pierde 1 uso. Cuando se queda sin usos, deja de servir.</p>";

/** Construye un ítem Foundry dnd5e 6.1+ para cualquier objeto de equipo de expedición. */
export function buildShelterGearItem(it, qty = null) {
  if (!it) return null;
  return {
    _id: it._id,
    name: it.name,
    type: it.type,
    img: it.img,
    ownership: { default: 2 },
    flags: { [MODULE_ID]: { shelterGear: it.flag } },
    system: {
      ...(it.rarity ? { rarity: it.rarity } : {}),
      ...(it.rarity && it.rarity !== "common" ? { properties: ["mgc"] } : {}),
      quantity: Math.max(1, Number(qty ?? it.quantity) || 1),
      weight: { value: it.weight, units: "lb" },
      price: { value: it.cost, denomination: "gp" },
      identified: true,
      type: { value: it.subtype },
      ...(it.maxUses ? { uses: { max: String(it.maxUses), spent: 0, recovery: [] } } : {}),
      description: {
        value: expCard({
          pills: [
            rarityPill(it.rarity),
            { text: it.type === "consumable" ? "Consumible · Supervivencia" : "Equipo · Supervivencia", kind: "type", icon: "fa-solid fa-compass" },
            { text: `${it.cost} po · ${it.weight} lb${it.maxUses ? ` · ${it.maxUses} usos` : ""}`, kind: "craft", icon: "fa-solid fa-coins" }
          ],
          body: `<p>${it.look}</p>${it.traits.map(([name, text]) => `<p><strong>${name}.</strong> ${text}</p>`).join("")}${it.maxUses ? WEAR : ""}`,
          source: it.origin
        })
      }
    }
  };
}

/** Construye todos los documentos de ítem para el compendio `objetos`. */
export const shelterGearDocs = () => SHELTER_GEAR_ITEMS.map(it => buildShelterGearItem(it));

const gearRemaining = (it) => {
  if (Number(it?.system?.quantity ?? 1) <= 0) return 0;
  const max = Number(it?.system?.uses?.max) || 0;
  if (max > 0) return Math.max(0, max - (Number(it?.system?.uses?.spent) || 0));
  return Number(it?.system?.quantity ?? 1);
};

export const hasGearFlag = (actor, flag, re) =>
  itemsOf(actor).some(it => (it?.flags?.[MODULE_ID]?.shelterGear === flag || matchesName(it, re)) && gearRemaining(it) > 0);

export const isShelterTarp = (item) => item?.flags?.[MODULE_ID]?.shelterGear === "tarp" || matchesName(item, /lona impermeable|waterproof tarp/i);
export const isCanopyHammock = (item) => item?.flags?.[MODULE_ID]?.shelterGear === "hammock" || matchesName(item, /hamaca.*dosel|canopy hammock/i);
export const isPitchTinder = (item) => item?.flags?.[MODULE_ID]?.shelterGear === "pitchTinder" || matchesName(item, /yesca resinosa|pitch tinder/i);
export const isTentItem = (item) => String(item?.system?.identifier ?? "").toLowerCase() === "tent" || matchesName(item, /tienda( de campa[ñn]a)?|\btent\b|\bcarpa\b/i);

export const hasCanopyHammock = (actor) => hasGearFlag(actor, "hammock", /hamaca.*dosel|canopy hammock/i) || hasGearFlag(actor, "waxCloak", /capa encerada|wax cloak|rubberized cloak/i) || hasGearFlag(actor, "dryCanister", /bote estanco|watertight.*canister|dry canister/i);
export const hasJungleBoots = (actor) => hasGearFlag(actor, "jungleBoots", /botas de jungla|jungle boots/i);
export const hasMosquitoNet = (actor) => hasGearFlag(actor, "mosquitoNet", /mosquitero|mosquito net/i);
export const hasProbePole = (actor) => hasGearFlag(actor, "probePole", /palo de sondeo|probe pole/i);
export const hasCharcoalTabs = (actor) => hasGearFlag(actor, "charcoalTabs", /carb[oó]n activado|activated charcoal/i);
export const hasObsidianCompass = (actor) => hasGearFlag(actor, "obsidianCompass", /br[uú]jula de obsidiana|obsidian compass/i);
export const hasSporeMask = (actor) => hasGearFlag(actor, "sporeMask", /m[aá]scara de esporas|spore mask/i);
export const hasSulfurBalm = (actor) => hasGearFlag(actor, "sulfurBalm", /b[aá]lsamo de alquitr[aá]n|sulfur balm/i);
export const hasJungleGoggles = (actor) => hasGearFlag(actor, "jungleGoggles", /gafas de bronce|smoked.*goggles|jungle goggles/i);
export const hasCamphorSalve = (actor) => hasGearFlag(actor, "camphorSalve", /ung[uü]ento de alcanfor|camphor salve/i);
export const hasSunVeilHat = (actor) => hasGearFlag(actor, "sunVeilHat", /sombrero de ala ancha|sun veil hat/i);
export const hasPalmSalts = (actor) => hasGearFlag(actor, "palmSalts", /sales de electrolitos|electrolyte salts|palm salts/i);
export const hasStormHarness = (actor) => hasGearFlag(actor, "stormHarness", /cintur[oó]n de anclaje|storm.*harness/i);
export const hasBoneGrapnel = (actor) => hasGearFlag(actor, "boneGrapnel", /garfio de hueso|bone grapnel|cuerda encerada/i);
export const hasDryCanister = (actor) => hasGearFlag(actor, "dryCanister", /bote estanco|watertight.*canister|dry canister/i);
export const hasJungleMachete = (actor) => hasGearFlag(actor, "jungleMachete", /machete de desbroce|brush machete|jungle machete/i);
/** Sales de cualquier rareza que le quedan, con los galones de cada sobre (`def.gallons`). */
const saltsOf = (actor) => itemsOf(actor).map(item => ({ actor, item, def: findShelterGearDef(item) })).filter(x => x.def?.gallons && gearRemaining(x.item) > 0);
export const hasWaterSalts = (actor) => saltsOf(actor).length > 0;
export const hasPitchOil = (actor) => hasGearFlag(actor, "pitchOil", /aceite de brea|pitch oil/i);
export const hasCitronellaLamp = (actor) => hasGearFlag(actor, "citronellaLamp", /l[aá]mpara de.*citronela|citronella.*lamp/i);
export const partyHasCitronellaLamp = (actors = []) => (Array.isArray(actors) ? actors : []).some(a => hasCitronellaLamp(a));
export const partyHasWaterSalts = (actors = []) => (Array.isArray(actors) ? actors : []).some(a => hasWaterSalts(a));

/** Resumen compacto de equipo protector y utilitario detectado en el grupo (excluye los 3 de refugio ya mostrados). */
export function partyGearSummary(actors = []) {
  const list = Array.isArray(actors) ? actors.filter(Boolean) : [];
  const skip = new Set(["chultTarp", "canopyHammock", "pitchTinder"]);
  const found = [];
  for (const def of SHELTER_GEAR_ITEMS) {
    if (skip.has(def.key)) continue;
    const bearers = list.filter(a => hasGearFlag(a, def.flag, def.re));
    if (bearers.length) found.push(`${def.name}${bearers.length > 1 ? ` ×${bearers.length}` : ""}`);
  }
  return found;
}


export function findPitchTinder(actor) {
  return itemsOf(actor).find(it => isPitchTinder(it) && Number(it?.system?.quantity ?? 0) > 0) ?? null;
}


/** Encuentra la definición de cualquier objeto de expedición (de `SHELTER_GEAR_ITEMS`) a partir de un Item de Foundry. */
export function findShelterGearDef(item) {
  if (!item) return null;
  const flag = item?.flags?.[MODULE_ID]?.shelterGear;
  if (flag) {
    const byFlag = SHELTER_GEAR_ITEMS.find(d => d.flag === flag);
    if (byFlag) return byFlag;
  }
  const name = String(item?.name ?? "");
  return SHELTER_GEAR_ITEMS.find(d => d.re.test(name)) ?? null;
}

/** Busca el primer ítem activo (quantity > 0) de un actor para un `flag` de equipo de expedición. */
export function findGearByFlag(actor, flag) {
  const def = SHELTER_GEAR_ITEMS.find(d => d.flag === flag);
  if (!def) return null;
  return itemsOf(actor).find(it => (it?.flags?.[MODULE_ID]?.shelterGear === flag || matchesName(it, def.re)) && gearRemaining(it) > 0) ?? null;
}

/** Descuenta `n` usos de un equipo duradero (`system.uses.spent`) o cargas de un consumible (`system.quantity`). */
export const consumeGearUse = (actor, flag, n = 1) => consumeItemUse(findGearByFlag(actor, flag), n);

/** Lo mismo, con el objeto ya elegido. */
async function consumeItemUse(it, n = 1) {
  if (!it || !it.update || n <= 0) return { item: null, used: 0, left: 0, broken: false };
  const max = Number(it.system?.uses?.max) || 0;
  if (max > 0) {
    const spent = Number(it.system?.uses?.spent) || 0;
    const avail = Math.max(0, max - spent);
    const used = Math.min(avail, n);
    const nextSpent = spent + used;
    const left = Math.max(0, max - nextSpent);
    if (used > 0) await it.update({ "system.uses.spent": nextSpent });
    return { item: it, used, left, broken: left === 0 };
  }
  const qty = Math.max(0, Number(it.system?.quantity ?? 0));
  const used = Math.min(qty, n);
  const left = qty - used;
  if (used > 0) await it.update({ "system.quantity": left });
  return { item: it, used, left, broken: left === 0 };
}

/** Desgasta 1 uso de un objeto duradero del personaje al amanecer bajo clima duro (si no lleva Bote estanco). */
export async function decayGearOnDawn(actors = [], { sky = "clear", event = null, rand = Math.random } = {}) {
  const harsh = sky === "heavy" || sky === "storm" || ["blackMold", "ashSquall", "swampTide", "sulfurRain", "acidMist", "deluge", "leechMonsoon"].includes(event);
  if (!harsh) return [];
  const worn = [];
  for (const actor of (Array.isArray(actors) ? actors : [])) {
    if (!actor || hasDryCanister(actor)) continue;
    const durable = itemsOf(actor).filter(it => {
      const f = it?.flags?.[MODULE_ID]?.shelterGear;
      return f && Number(it?.system?.uses?.max) > 0 && gearRemaining(it) > 0;
    });
    if (!durable.length) continue;
    const pick = durable[Math.min(durable.length - 1, Math.floor(rand() * durable.length))];
    const flag = pick.flags[MODULE_ID].shelterGear;
    const res = await consumeGearUse(actor, flag, 1);
    if (res.used > 0) worn.push({ actorName: actor.name, itemName: pick.name, left: res.left, broken: res.broken });
  }
  return worn;
}

/** Descuenta `n` cargas de un consumible de expedición por su `flag`. */
export async function consumeGearByFlag(actor, flag, n = 1) {
  const it = findGearByFlag(actor, flag);
  if (!it || !it.update || n <= 0) return { item: null, used: 0, left: 0 };
  const qty = Math.max(0, Number(it.system?.quantity ?? 0));
  const used = Math.min(qty, n);
  const left = qty - used;
  if (used > 0) await it.update({ "system.quantity": left });
  return { item: it, used, left };
}

export async function consumePitchTinder(actor, n = 1) {
  const it = findPitchTinder(actor);
  if (!it || !it.update || n <= 0) return 0;
  const qty = Math.max(0, Number(it.system?.quantity ?? 0));
  const used = Math.min(qty, n);
  if (used > 0) await it.update({ "system.quantity": qty - used });
  return used;
}

/**
 * Revisa el equipo de refugio disponible entre los miembros del grupo.
 * El bono total a la CD de Refugio se limita a −5 para mantener tensión en tormentas.
 */
export function inspectShelterGear(actors = []) {
  const list = Array.isArray(actors) ? actors.filter(Boolean) : [];
  const charCount = list.filter(a => !a.type || a.type === "character").length || list.length;
  let tarp = null;
  let hasRope = false;
  let tentCount = 0;
  let pitchTinderItem = null;
  let pitchTinderOwner = null;
  const hammockIds = [];

  for (const actor of list) {
    const items = itemsOf(actor);
    if (!tarp) tarp = items.find(it => isShelterTarp(it) && Number(it?.system?.quantity ?? 1) > 0) ?? null;
    if (!hasRope && (hasBoneGrapnel(actor) || items.some(it => matchesName(it, /\b(rope|cuerda|soga)\b/i) && Number(it?.system?.quantity ?? 1) > 0))) {
      hasRope = true;
    }
    for (const it of items) {
      const q = Math.max(0, Number(it?.system?.quantity ?? 0));
      if (q > 0 && isTentItem(it)) tentCount += q;
    }
    // Solo la hamaca de verdad: la capa encerada y el bote estanco protegen a quien los lleva, pero no son refugio.
    if (actor.id && hasGearFlag(actor, "hammock", /hamaca.*dosel|canopy hammock/i)) hammockIds.push(actor.id);
    if (!pitchTinderItem) {
      const pt = findPitchTinder(actor);
      if (pt) {
        pitchTinderItem = pt;
        pitchTinderOwner = actor;
      }
    }
  }

  let shelterBonus = 0;
  let fireBonusOnHold = 0;
  const labels = [];

  if (tarp) {
    shelterBonus += hasRope ? -3 : -2;
    fireBonusOnHold = -1;
    labels.push(hasRope ? loc("Gear.TarpRope", { item: tarp.name }) : loc("Gear.Tarp", { item: tarp.name }));
  }
  if (tentCount > 0) {
    const enough = charCount > 0 && tentCount * 2 >= charCount;
    const tb = enough ? -2 : -1;
    shelterBonus += tb;
    labels.push(loc(enough ? "Gear.Tent" : "Gear.TentFew", { n: tentCount, dc: tb }));
  }
  if (!tarp && tentCount === 0 && hammockIds.length) {
    shelterBonus += -1;
    labels.push(loc("Gear.Hammock"));
  }
  if (pitchTinderItem) labels.push(loc("Gear.PitchTinder"));

  shelterBonus = Math.max(-5, shelterBonus);

  return {
    tarp,
    hasRope,
    tentCount,
    hammockIds,
    pitchTinderItem,
    pitchTinderOwner,
    shelterBonus,
    fireBonusOnHold,
    labels
  };
}

/** ¿Lo salva su aceite de brea? Gasta 1 aplicación si lleva (arma, armadura o pólvora que el clima fuera a estropear). */
export async function spendPitchOil(actor) {
  if (!hasPitchOil(actor)) return false;
  return (await consumeGearUse(actor, "pitchOil", 1)).used > 0;
}

/**
 * Purifica agua sin hervir con las sales del grupo. Primero lo que no se gasta (el cristal de la primera lluvia) y luego
 * las más corrientes: las raras, solo si las otras no alcanzan.
 * @returns {Promise<{purified: number, spent: {actor: object, item: object, used: number, left: number}[]}>}
 */
export async function purifyWithSalts(actors = [], raw = 0) {
  let left = Math.max(0, Number(raw) || 0), purified = 0;
  const spent = [];
  const salts = actors.flatMap(saltsOf).sort((a, b) => (b.def.endless ? 1 : 0) - (a.def.endless ? 1 : 0) || a.def.gallons - b.def.gallons);
  for (const { actor, item, def } of salts) {
    if (left <= 0) break;
    if (def.endless) { purified += left; left = 0; break; }
    const r = await consumeItemUse(item, Math.ceil(left / def.gallons));
    if (!r.used) continue;
    const g = Math.min(left, r.used * def.gallons);
    left -= g; purified += g;
    spent.push({ actor, item: r.item, used: r.used, left: r.left });
  }
  return { purified, spent };
}

/** Pone al día la descripción de los que ya están repartidos y aún llevan el texto antiguo (nombraba al módulo). */
export async function refreshGearDescriptions(actors = []) {
  let n = 0;
  for (const actor of actors) {
    const updates = itemsOf(actor).filter(it => it?.flags?.[MODULE_ID]?.shelterGear && /En Expedici[oó]n por Chult/.test(it.system?.description?.value ?? ""))
      .map(it => ({ it, def: findShelterGearDef(it) })).filter(x => x.def)
      .map(({ it, def }) => ({ _id: it.id, "system.description.value": buildShelterGearItem(def).system.description.value }));
    if (updates.length) { await actor.updateEmbeddedDocuments("Item", updates); n += updates.length; }
  }
  return n;
}
