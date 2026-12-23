/**
 * Equipo especializado de expedición para Chult (22 ítems).
 * Se sincroniza automáticamente al compendio `objetos` (carpeta Extras) y al catálogo de Armas Ampliadas.
 * Incluye los 3 ítems de refugio (precios ajustados) y 19 ítems nuevos de clima, navegación, supervivencia y salud de campaña.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { expCard, expList, expSubhead } from "./item-card.mjs";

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
    lead: "Chult Waterproof Tarp · Lona encerada con resina selvática",
    body: [
      "<p>Una lona gruesa trenzada en Puerto Nyanzaru, sellada con cera de abeja y savia de caucho para desviar la lluvia torrencial y las turbonadas de Chult.</p>",
      expSubhead("Ventajas en campamento"),
      expList([
        "<strong>−2 CD</strong> a la prueba de <em>Refugio</em> bajo lluvia intensa, tormenta o monzón.",
        "<strong>−3 CD</strong> si el grupo además lleva <em>cuerda</em> (rope/soga).",
        "<strong>−1 CD</strong> adicional a la prueba de <em>Fuego</em> si el refugio aguanta."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Se detecta automáticamente en el inventario de cualquier miembro del grupo al tirar <em>Refugio y fuego</em>."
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
    lead: "Canopy Hammock · Hamaca suspendida con techo impermeable y mosquitera",
    body: [
      "<p>Hamaca de fibra trenzada con dosel de lona desmontable y malla fina contra insectos. Permite dormir elevado sobre el suelo anegado.</p>",
      expSubhead("Ventajas en campamento"),
      expList([
        "<strong>Protege al portador</strong> del desgaste por humedad cuando falla <em>Refugio</em>.",
        "Otorga <strong>−1 CD</strong> a <em>Refugio</em> si el grupo no lleva lona ni tiendas."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Se aplica automáticamente al portador al resolver <em>Refugio y fuego</em>."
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
    lead: "Waterproof Pitch Tinder · Astillas impregnadas en cera y brea vegetal",
    body: [
      "<p>Atado de tres cargas de astillas secas envueltas en brea vegetal y cera de colmena que arden incluso bajo lluvia torrencial.</p>",
      expSubhead("Ventajas en campamento"),
      expList([
        "<strong>−3 CD</strong> a la prueba de <em>Fuego</em> (superior al −2 CD de un yesquero extra común).",
        "Evita la penalización de <strong>+3 CD</strong> por madera húmeda."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Consume 1 carga automáticamente al encender fuego bajo mal tiempo."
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
    lead: "Rubberized Wax Cloak · Prenda impermeable para monzón selvático",
    body: [
      "<p>Capa gruesa tratada con cera de palma y savia gomosa que repele el agua ácida y las lluvias persistentes de la península de Chult.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "<strong>Protege al portador</strong> del desgaste por humedad cuando falla la prueba de <em>Refugio</em>.",
        "Ayuda a resguardar armas y ropa ligera durante la marcha bajo aguaceros."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Evita automáticamente el desgaste climático en el portador al fallar el refugio."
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
    lead: "Waterproofing Pitch Oil · Sellante hidrofóbico para armas y pólvora",
    body: [
      "<p>Frasco con dos aplicaciones de aceite denso a base de brea vegetal y resina de cedro. Forma una película impermeable sobre mecanismos de chispa, aceros y vainas.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Impermeabiliza un arma de pólvora o metálica durante <strong>24 horas</strong>.",
        "Compatible con las mecánicas de pólvora mojada de <em>Armería y Botica Ampliadas</em>."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Reconocido en el equipo de expedición; protege armas y equipo frente a la humedad en tormentas."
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
    lead: "Waterproof Jungle Boots · Calzado sellado de suela alta y drenaje",
    body: [
      "<p>Botas altas reforzadas con cuero engrasado y suela acanalada pensadas para vadear marismas, pantanos y senderos anegados sin retener humedad.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en tiradas de salvación contra <em>Podredumbre del pantano</em> (<code>bogRot</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Otorga <strong>ventaja</strong> automática en salvaciones contra <em>pie de pantano</em> y <em>podredumbre verde</em>."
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
    lead: "Camp Mosquito Net · Malla fina impregnada con citronela",
    body: [
      "<p>Red ligera de malla tupida tratada con esencias repelentes que se cuelga sobre hamacas o tiendas para aislar a quienes duermen de nubes de mosquitos.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en salvaciones contra <em>Malaria</em> y <em>Mal de los temblores</em> (<code>shivering</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Otorga <strong>ventaja</strong> automática en salvaciones contra <em>paludismo</em>, <em>fiebre quebrantahuesos</em> y contagio de <em>mal de los temblores</em>."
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
    lead: "Obsidian Compass · Instrumento de orientación selvática de precisión",
    body: [
      "<p>Brújula artesanal calibrada con aguja magnetizada de obsidiana y caja de latón sellada contra la humedad.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>+2</strong> a las pruebas de <em>Navegación</em> para no perderse en la jungla o pantanos."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Herramienta de alto valor para orientadores en hexágonos densos sin visibilidad."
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
    lead: "Reinforced Probe Pole · Vara graduada con punta de hierro",
    body: [
      "<p>Vara robusta de 8 pies con punta metálica diseñada para tantear fango, raíces huecas y sumideros ocultos bajo la maleza.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Reduce en <strong>−1</strong> el umbral del d20 para encontrar un <em>alijo</em> al explorar en campamento (se acumula con la <em>Poción del buscador</em>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Se aplica automáticamente en la actividad de campamento <em>Explorar</em>."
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
    lead: "Citronella Oil Lamp · Farol cerrado con aceite aromático repelente",
    body: [
      "<p>Farol metálico con mecha protegida del viento que quema aceite de citronela, despejando enjambres alrededor del campamento mientras ilumina la guardia.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Ilumina 20 pies de luz brillante (40 pies tenue) y ayuda a repeler insectos portadores de <em>mal de los temblores</em>."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Otorga <strong>ventaja grupal</strong> automática en salvaciones contra <em>mal de los temblores</em>."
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
    flag: "waterSalts",
    re: /sales purificadoras|purifying salts/i,
    lead: "Water Purifying Salts · Reactivo mineral en polvo para agua turbia",
    body: [
      "<p>Cinco sobres de sales alquímicas que precipitan impurezas y eliminan parásitos de agua estancada sin necesidad de hacer fuego.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Cada dosis purifica hasta <strong>1 galón</strong> de agua sin hervir al instante, incluso con la hoguera apagada."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Permite <strong>purificar agua automáticamente sin fuego</strong> cuando la hoguera está apagada."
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
    lead: "Activated Charcoal Tablets · Tabletas absorbentes contra toxinas digestivas",
    body: [
      "<p>Tres tabletas de carbón vegetal muy poroso prensadas con hierbas amargas, usadas por exploradores tras beber agua sospechosa.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en tiradas de salvación contra <em>Disentería</em> y <em>Sanguijuelas</em> (<code>leeches</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Descuenta 1 carga automáticamente al otorgar ventaja contra <em>disentería</em>, <em>fiebre del veneno</em> o contagio de <em>sanguijuelas</em>."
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
    lead: "Charcoal-Filter Spore Mask · Filtro respiratorio multicapa",
    body: [
      "<p>Máscara ajustada de tela encerada con un cartucho de carbón vegetal triturado y gasa húmeda que retiene esporas selváticas y humo denso.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en salvaciones contra <em>Enfermedad fúngica</em> (<code>fungal</code>) y <em>Humo / ceniza</em> (<code>smoke</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Otorga <strong>ventaja</strong> automática contra <em>podredumbre fúngica</em>, <em>pulmón de ceniza</em> y <em>humo</em>."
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
    lead: "Tar and Sulfur Balm · Ungüento protector contra picaduras",
    body: [
      "<p>Tarro con tres dosis de pasta espesa a base de azufre molido, aceite de palma y alquitrán vegetal que sella la piel frente a moscas parásitas.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en salvaciones contra <em>Viruela de las moscas</em> (<code>flyPox</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Descuenta 1 carga automáticamente al otorgar ventaja contra <em>viruela de mosca</em> o <em>sarna de la jungla</em>."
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
    lead: "Smoked Brass Goggles · Protección ocular con lentes teñidos",
    body: [
      "<p>Gafas herméticas con montura de bronce engrasado y cristales ahumados que protegen los ojos del polen irritante, salpicaduras fétidas y mosquitos.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en salvaciones contra <em>Enfermedad cegadora</em> (<code>blinding</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Otorga <strong>ventaja</strong> automática contra <em>ceguera de la jungla</em> y <em>oncocercosis del río</em>."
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
    lead: "Camphor and Eucalyptus Salve · Bálsamo respiratorio aromático",
    body: [
      "<p>Tres aplicaciones de bálsamo mentolado que se frotan bajo la nariz y en el pecho para despejar las vías respiratorias entre brumas húmedas.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en salvaciones contra <em>Fiebre de la niebla</em> (<code>mist</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Descuenta 1 carga automáticamente al otorgar ventaja contra <em>locura del pantano</em> o contagio de <em>fiebre de la bruma azul</em>."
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
    lead: "Wide-Brim Sun Veil Hat · Sombra portátil contra el bochorno",
    body: [
      "<p>Sombrero tejido de palma tratada con un velo transpirable que mantiene la cara y la nuca a la sombra durante marchas bajo el sol ecuatorial.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Reduce en <strong>−1 CD</strong> las salvaciones de <em>Calor extremo</em> y <em>Deshidratación</em> (se acumula con las <em>Sales de electrolitos</em> y pociones)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Se aplica automáticamente en las tiradas diarias de calor y sed."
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
    lead: "Palm Electrolyte Salts · Mezcla rehidratante para el calor de Chult",
    body: [
      "<p>Cuatro sobres de sales minerales y azúcar de palma que se disuelven en agua tibia para reponer lo perdido por sudoración excesiva.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Reduce en <strong>−1 CD</strong> las salvaciones de <em>Deshidratación</em> y <em>Calor extremo</em> (se acumula con el <em>Sombrero de ala ancha</em>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Descuenta 1 sobre automáticamente al tirar una salvación de calor extremo o deshidratación (no se gasta si pasas en automático)."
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
    lead: "Storm Anchor Harness · Arnés reforzado para vendavales y crecidas",
    body: [
      "<p>Arnés de cuero doble con anillas de latón y mosquetón de acero forjado para asegurarse a árboles, canoas o cuerdas guía durante tormentas violentas.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Otorga <strong>ventaja</strong> automática en las pruebas contra <em>Tormenta</em> (<code>storm</code>)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Aplicado automáticamente en las tiradas de tormenta."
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
    lead: "Steel Brush Machete · Herramienta de corte para maleza densa",
    body: [
      "<p>Hoja ancha y curva de acero templado con empuñadura estriada de madera aceitada, pensada para abrir trochas a través de enredaderas, lianas y bambú.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "Facilita el avance y la recolección en terreno selvático espeso; ideal para exploradores y forrajeadores."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Aplica automáticamente <strong>−1 CD</strong> al forrajear o explorar en campamento."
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
    lead: "Bone Grapnel & Waxed Line · Equipo de escalada y amarre impermeable",
    body: [
      "<p>Garfio liviano de hueso reforzado con herrajes y 50 pies de cuerda tratada con cera para cruzar barrancos húmedos, asegurar hamacas y tensar lonas.</p>",
      expSubhead("Ventajas en campamento"),
      expList([
        "<strong>Cuenta como cuerda</strong> para potenciar la <em>Lona impermeable de Chult</em> (<strong>−3 CD</strong> a <em>Refugio</em> en lugar de −2 CD)."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Se detecta automáticamente al calcular bonificadores de <em>Refugio</em>."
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
    lead: "Watertight Supply Canister · Cilindro hermético sellado con caucho",
    body: [
      "<p>Contenedor cilíndrico de latón grueso con junta de goma vegetal que mantiene secas raciones, pólvora, yesca y pergaminos incluso al vadear ríos profundos.</p>",
      expSubhead("Efecto de expedición"),
      expList([
        "<strong>Protege al portador</strong> del desgaste por humedad cuando falla la prueba de <em>Refugio</em>."
      ])
    ].join(""),
    rule: "<strong>En Expedición por Chult:</strong> Evita automáticamente el deterioro climático de equipo al fallar el refugio."
  }
]);

export const SHELTER_GEAR_BY_KEY = Object.freeze(Object.fromEntries(SHELTER_GEAR_ITEMS.map(it => [it.key, it])));

const matchesName = (item, re) => re.test(String(item?.name ?? ""));
const itemsOf = (actor) => actor?.items?.contents ?? (Array.isArray(actor?.items) ? actor.items : []);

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
      quantity: Math.max(1, Number(qty ?? it.quantity) || 1),
      weight: { value: it.weight, units: "lb" },
      price: { value: it.cost, denomination: "gp" },
      identified: true,
      type: { value: it.subtype },
      ...(it.maxUses ? { uses: { max: String(it.maxUses), spent: 0, recovery: [] } } : {}),
      description: {
        value: expCard({
          pills: [
            { text: it.type === "consumable" ? "Consumible · Supervivencia" : "Equipo · Supervivencia", kind: "type", icon: "fa-solid fa-compass" },
            { text: `${it.cost} po · ${it.weight} lb${it.maxUses ? ` · ${it.maxUses} usos` : ""}`, kind: "craft", icon: "fa-solid fa-coins" }
          ],
          lead: it.lead,
          body: it.body,
          rule: it.rule,
          source: "Expedición por Chult"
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
export const hasWaterSalts = (actor) => hasGearFlag(actor, "waterSalts", /sales purificadoras|purifying salts/i);
export const hasPitchOil = (actor) => hasGearFlag(actor, "pitchOil", /aceite de brea|pitch oil/i);
export const hasCitronellaLamp = (actor) => hasGearFlag(actor, "citronellaLamp", /l[aá]mpara de.*citronela|citronella.*lamp/i);
export const partyHasCitronellaLamp = (actors = []) => (Array.isArray(actors) ? actors : []).some(a => hasCitronellaLamp(a));
export const partyHasWaterSalts = (actors = []) => (Array.isArray(actors) ? actors : []).some(a => hasWaterSalts(a));

/** Nombre visible de un equipo de expedición, en el idioma de la mesa. */
export const gearName = (def) => (String(globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? def?.en : def?.name) ?? def?.name ?? "";

/** Resumen compacto de equipo protector y utilitario detectado en el grupo (excluye los 3 de refugio ya mostrados). */
export function partyGearSummary(actors = []) {
  const list = Array.isArray(actors) ? actors.filter(Boolean) : [];
  const skip = new Set(["chultTarp", "canopyHammock", "pitchTinder"]);
  const found = [];
  for (const def of SHELTER_GEAR_ITEMS) {
    if (skip.has(def.key)) continue;
    const bearers = list.filter(a => hasGearFlag(a, def.flag, def.re));
    if (bearers.length) found.push(`${gearName(def)}${bearers.length > 1 ? ` ×${bearers.length}` : ""}`);
  }
  return found;
}


export function findPitchTinder(actor) {
  return itemsOf(actor).find(it => isPitchTinder(it) && Number(it?.system?.quantity ?? 0) > 0) ?? null;
}


/** Encuentra la definición de cualquier objeto de expedición (de los 22) a partir de un Item de Foundry. */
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
export async function consumeGearUse(actor, flag, n = 1) {
  const it = findGearByFlag(actor, flag);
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
