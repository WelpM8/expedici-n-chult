/**
 * Datos completos de «Herbal Medicine» (Códice de Medicina Herbal, dote Boticario,
 * Hierbas medicinales y 34 objetos herbales consumibles) en español e integrados con Hamund.
 */
import { MODULE_ID } from "../constants.mjs";
import { expCard, expList, expSubhead, rarityPill } from "./item-card.mjs";

export const HERBAL_MEDICINE_ITEMS = Object.freeze([
  {
    id: "hmAllnight",
    ingested: true,
    name: "Allnight (oblea)",
    enName: "Allnight (wafer)",
    price: 75,
    weight: 0,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: null,
    summary: "Ignora efectos de cansancio 8 h; desventaja en pruebas de característica; +1 cansancio al terminar.",
    lore: "Esta oblea tratada se disuelve en una pasta calcárea bajo la lengua y aporta una sacudida de energía inquieta.",
    effect: "Tarda 1 minuto en hacer efecto; durante las siguientes 8 horas ignoras todos los efectos del cansancio, pero sufres desventaja en todas las pruebas de característica. Al terminar el efecto, sufres 1 nivel de cansancio."
  },
  {
    id: "hmAmbrosia",
    ingested: true,
    name: "Ambrosía (frasco)",
    enName: "Ambrosia (flask)",
    price: 75,
    weight: 1,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "1 frasco de agua bendita (25 po)",
    summary: "1 h: resistencia a daño necrótico, reduce a la mitad pérdidas de característica y ventaja contra efectos de muerte.",
    lore: "Elixir celestial destilado con agua bendita y hierbas consagradas.",
    effect: "Como acción, bebes el frasco. Durante 1 hora obtienes resistencia al daño necrótico, cualquier reducción a tus puntuaciones de característica se reduce a la mitad y tienes ventaja en salvaciones contra efectos de muerte. Afecta a infernales y no muertos como agua bendita."
  },
  {
    id: "hmAntidoteKit",
    name: "Botiquín de antídotos",
    enName: "Antidote Kit",
    price: 100,
    weight: 3,
    uses: 10,
    img: "icons/svg/item-bag.svg",
    ingredient: null,
    activity: { type: "check", ability: "wis", skill: "med" },
    summary: "10 usos. Acción: prueba de Sabiduría (Medicina) contra la CD del veneno para eliminar la condición envenenado.",
    lore: "Pequeña caja con remedios, purgantes y tratamientos contra múltiples venenos y vías de exposición.",
    effect: "Como acción, gastas 1 uso para hacer una prueba de Sabiduría (Medicina) con CD igual a la CD del veneno que afecta a una criatura. Si tiene éxito, termina la condición envenenado."
  },
  {
    id: "hmAntiplague",
    ingested: true,
    name: "Antiplaga (vial)",
    enName: "Antiplague (vial)",
    price: 50,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: null,
    summary: "1 h: ventaja en tiradas de salvación contra enfermedades (no afecta a no muertos ni constructos).",
    lore: "Tónico lechoso de sabor desagradable preparado con hierbas depurativas.",
    effect: "Quien bebe este vial obtiene ventaja en las tiradas de salvación contra enfermedades durante 1 hora. No otorga beneficio alguno a no muertos ni constructos."
  },
  {
    id: "hmBarbarianChew",
    ingested: true,
    name: "Masticable bárbaro",
    enName: "Barbarian Chew",
    price: 25,
    weight: 0.5,
    uses: 5,
    img: "icons/svg/oak.svg",
    ingredient: "Hojas de raíz de hiel carmesí (desierto cálido o pradera)",
    summary: "5 porciones. Acción: entras en furia 1 min (ventaja en FUE y +2 daño cuerpo a cuerpo).",
    lore: "Mezcla de cal, hojas de raíz de hiel carmesí y sangre animal que tiñe los dientes de rojo y enciende el ímpetu.",
    effect: "Como acción, masticas 1 porción para entrar en furia durante 1 minuto. Si tienes el rasgo Furia, obtienes sus beneficios sin gastar un uso diario; si no, tienes ventaja en pruebas y salvaciones de Fuerza y +2 al daño cuerpo a cuerpo con Fuerza (no puedes lanzar conjuros ni concentrarte)."
  },
  {
    id: "hmBeastScent",
    name: "Aroma de bestia (vial)",
    enName: "Beast-Scent (vial)",
    price: 75,
    weight: 0.5,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Glándulas odoríferas de animal",
    summary: "1 h: ventaja en Trato con Animales; desventaja para rastrear tu olor original (+10 si siguen el propio aroma).",
    lore: "Mezcla de extractos glandulares y hierbas aromáticas que sirve como reclamo y camuflaje olfativo.",
    effect: "Como acción, lo aplicas sobre una criatura Mediana o menor (se duplica por cada categoría superior). Otorga ventaja en Sabiduría (Trato con Animales) y desventaja al rastrearte por tu olor original durante 1 hora."
  },
  {
    id: "hmBlackAmaranth",
    name: "Pasta de amaranto negro",
    enName: "Black Amaranth Paste",
    price: 10,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Amaranto negro (bosque o pradera)",
    activity: { type: "check", ability: "wis", skill: "med" },
    summary: "1 h aplicando a un cadáver: evita descomposición y alzamiento como no muerto (Medicina/5 días).",
    lore: "El amaranto negro crece junto a tumbas antiguas; sus flores y tallos se muelen con cuidado en una pasta densa.",
    effect: "1 dosis basta para un cadáver Diminuto (×4 por categoría: 16 para Mediano). Tras 1 hora de aplicación, haz una prueba de Sabiduría (Medicina): protege contra la descomposición y contra convertirse en no muerto durante resultado/5 días (mínimo 1), pausando el límite de tiempo de alzar a los muertos."
  },
  {
    id: "hmBloodblock",
    name: "Coagulante (vial)",
    enName: "Bloodblock (vial)",
    price: 1,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: null,
    activity: { type: "heal", formula: "1" },
    summary: "Ventaja en Medicina para estabilizar (0 PG) o tratar hemorragias; si tiene éxito, recupera 1 PG.",
    lore: "Sustancia rosácea y espesa que sella hemorragias al instante.",
    effect: "Al hacer una prueba de Sabiduría (Medicina) para estabilizar a una criatura con 0 PG o tratar una herida sangrante, gastas una dosis para tener ventaja. Si superas la prueba, la criatura recupera 1 PG."
  },
  {
    id: "hmClearEar",
    ingested: true,
    name: "Oído claro (vial)",
    enName: "Clear Ear (vial)",
    price: 15,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: null,
    summary: "Tras 2 h, dura 6 h: ventaja en pruebas de INT y Percepción; desventaja en pruebas de CAR.",
    lore: "Gel verde que se vierte en el oído y agudiza la memoria y los sentidos a costa de irritabilidad.",
    effect: "Tarda 2 horas en hacer efecto. Durante 6 horas, la criatura tiene ventaja en todas las pruebas de Inteligencia y de Sabiduría (Percepción), pero desventaja en todas las pruebas de Carisma."
  },
  {
    id: "hmDragonRose",
    name: "Rosa dragón",
    enName: "Dragon Rose",
    price: 25,
    weight: 0,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: "Flores de rosa dragón (bosque o montaña)",
    summary: "Acción: untar un arma cuerpo a cuerpo; cuenta como mágica durante 1 hora.",
    lore: "Rosa espinosa de pétalos endurecidos macerados en su propia savia.",
    effect: "Como acción, aplastas los pétalos preparados y los untas en un arma cuerpo a cuerpo. Durante 1 hora, el arma cuenta como mágica para superar resistencia e inmunidad a ataques y daño no mágicos."
  },
  {
    id: "hmDreamersStar",
    name: "Estrella del soñador (té)",
    enName: "Dreamer's Star (tea bag)",
    price: 5,
    weight: 0,
    uses: 6,
    img: "icons/svg/heal.svg",
    ingredient: "Hojas de estrella del soñador (bosque o pradera)",
    summary: "Sirve para 6. Permite obtener otro descanso largo antes de que pasen 24 horas.",
    lore: "Sus pétalos anaranjados curados producen una infusión aromática que induce un sueño profundo y reparador.",
    effect: "Una bolsita sirve para 6 criaturas. Tomada antes de dormir, permite beneficiarse de un descanso largo incluso si ya se completó otro en las últimas 24 horas."
  },
  {
    id: "hmFlayleaf",
    wildBiomes: ["forest", "grassland"],
    ingested: true,
    name: "Hoja de desollador",
    enName: "Flayleaf",
    price: 10,
    weight: 1,
    uses: 10,
    img: "icons/svg/oak.svg",
    ingredient: "Hoja de desollador (bosque cálido o pradera)",
    activity: { type: "save", ability: "con", dc: 11 },
    summary: "10 usos. 1 h: ventaja vs hechizado/asustado, desventaja en resto de SAB; CON CD 11 adicción; +1 cansancio al terminar.",
    lore: "Hojas estrechas de color óxido cuyo humo levemente alucinógeno actúa como potente sedante.",
    effect: "Dura 1 hora: ventaja en salvaciones contra hechizado o asustado, pero desventaja en las demás salvaciones y pruebas de Sabiduría; al terminar sufres 1 nivel de cansancio. Salvación de CON CD 11 o contraes adicción (−número máx. de Dados de Golpe en PG máximos hasta curarse con CON CD 11 al final de un descanso largo)."
  },
  {
    id: "hmGarlic",
    wildBiomes: ["forest", "grassland", "mountain"],
    name: "Ajo (ristra)",
    enName: "Garlic",
    price: 0.1,
    weight: 1,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: null,
    summary: "Los vampiros sufren desventaja en pruebas de característica en áreas impregnadas de su olor.",
    lore: "Dientes blancos y acres empleados en cocina, medicina y ritos de purificación.",
    effect: "Un vampiro sufre desventaja en sus pruebas de característica mientras se encuentre en un área impregnada del olor del ajo."
  },
  {
    id: "hmHealyMyrrh",
    name: "Mirra curativa (vara)",
    enName: "Healy Myrrh (stick)",
    price: 50,
    weight: 0,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: "Savia de árbol Commiphora myrrha (desierto cálido)",
    summary: "Arde 8 h (8000 pies³): en un descanso largo en el humo recuperas todos tus Dados de Golpe gastados.",
    lore: "Resina aromática poderosa cuya combustión llena el campamento de un humo balsámico persistente.",
    effect: "Arde durante 8 horas cubriendo 8000 pies cúbicos. Toda criatura que complete un descanso largo dentro del humo recupera todos sus Dados de Golpe gastados en lugar de la mitad."
  },
  {
    id: "hmHobgoblinDraught",
    ingested: true,
    name: "Brebaje de guerra hobgoblin",
    enName: "Hobgoblin War Draught",
    price: 10,
    weight: 1,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Tallos de col fétida (pantano templado)",
    activity: { type: "save", ability: "con", dc: 15 },
    summary: "Ignora cansancio e inmune a asustado (10 min trasgos / 1 min otros tras CON CD 15); luego riesgo de envenenamiento.",
    lore: "Brebaje herbal fétido de alcohol crudo, larvas machacadas y hongos medicinales.",
    effect: "Sin efecto en inmunes a envenenado. Un goblinoide ignora cansancio y es inmune a asustado 10 min (luego CON CD 15 o envenenado 1 h). Otros deben superar CON CD 15 o quedar envenenados 1 h; si la superan, obtienen el beneficio 1 min y luego quedan envenenados 10 min."
  },
  {
    id: "hmHoundsBlood",
    name: "Sangre de sabueso",
    enName: "Hound's Blood",
    price: 110,
    weight: 0.25,
    uses: 10,
    img: "icons/svg/heal.svg",
    ingredient: "Astrágalo / milkvetch (pradera templada)",
    summary: "10 usos. Acción: 1 h de ventaja en Percepción por olfato (los gnomos ven estelas de olor 5 min).",
    lore: "Pasta herbal roja y espesa que se aplica bajo la nariz para agudizar el olfato al extremo.",
    effect: "Durante 1 hora tienes ventaja en pruebas de Sabiduría (Percepción) basadas en el olfato. En gnomos, además permite ver olores como estelas de color y rastrear por olor durante 5 minutos."
  },
  {
    id: "hmIncense",
    name: "Incienso aromático (10 varas)",
    enName: "Incense (10 sticks)",
    price: 10,
    weight: 1,
    uses: 10,
    img: "icons/svg/oak.svg",
    ingredient: null,
    summary: "10 varas. Cada vara arde durante 1 hora en ceremonias o meditación.",
    lore: "Resina aromática impregnada con aceites fragantes moldeada en varas.",
    effect: "Cada vara de incienso arde de forma continua durante 1 hora."
  },
  {
    id: "hmLeechwort",
    wildBiomes: ["forest", "swamp"],
    name: "Corteza de sanguijuela",
    enName: "Leechwort",
    price: 2,
    weight: 1,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: "Corteza de leechwort (bosque cálido o pantano)",
    summary: "30 min con útiles de herborista: recarga por completo unos útiles de sanador vacíos.",
    lore: "Corteza moteada roja y gris seca y molida en polvo muy apreciada por sanadores.",
    effect: "Con 30 minutos de trabajo usando útiles de herborista, 1 libra de corteza de sanguijuela recarga por completo unos útiles de sanador agotados."
  },
  {
    id: "hmCamouflageLichen",
    wildBiomes: ["forest", "cavern"],
    name: "Liquen de camuflaje",
    enName: "Lichen, Camouflage",
    price: 100,
    weight: 0,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: "Esporas de liquen de camuflaje (bosque cálido o subterráneo)",
    summary: "Sobre piel pétrea/terrosa: ventaja en Sigilo en el entorno del color del liquen durante 3 días.",
    lore: "Cepa de musgo y liquen creada por herbolarios firbolg para crecer sobre elementales de tierra.",
    effect: "Se aplica en 1 minuto sobre piel pétrea o terrosa y brota al amanecer. Durante 3 días otorga ventaja en Destreza (Sigilo) en entornos acordes a su color."
  },
  {
    id: "hmMellowroot",
    wildBiomes: ["forest", "grassland"],
    ingested: true,
    name: "Raíz melosa",
    enName: "Mellowroot",
    price: 25,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Raíz melosa fresca (bosque o pradera)",
    activity: { type: "save", ability: "wis", dc: 15 },
    summary: "1 h: ventaja contra asustado; SAB CD 15 para poder salir del alcance de un enemigo visible.",
    lore: "Pasta anaranjada que los jefes goblins dan a sus guerreros antes de incursiones temerarias.",
    effect: "Durante 1 hora tienes ventaja en salvaciones contra asustado, pero cada vez que intentes salir del alcance de una criatura hostil que veas debes superar SAB CD 15 o no podrás alejarte."
  },
  {
    id: "hmNightsage",
    wildBiomes: ["forest"],
    name: "Salvia nocturna (manojo)",
    enName: "Nightsage (bundle)",
    price: 75,
    weight: 0,
    uses: 10,
    img: "icons/svg/oak.svg",
    ingredient: "Hojas frescas de salvia nocturna (jungla) + 1 frasco de agua bendita (25 po)",
    summary: "Arde 10 min (en tramos de 1 min): no muertos corpóreos a 10 pies tienen ventaja vs Expulsar muertos vivientes.",
    lore: "Manojo de flores púrpuras casi negras rociadas con agua bendita y secadas al sol.",
    effect: "Al encenderse produce un humo de 10 pies de radio y 10 de altura durante 10 minutos (gasta incrementos de 1 min). Los no muertos corpóreos dentro tienen ventaja contra Expulsar muertos vivientes."
  },
  {
    id: "hmPoppyTears",
    ingested: true,
    name: "Lágrimas de amapola",
    enName: "Poppy Tears",
    price: 20,
    weight: 0,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: "Cápsulas de amapola (desierto cálido o pradera)",
    activity: { type: "save", ability: "con", dc: 17 },
    summary: "1 h: ventaja en ataques/pruebas FUE; desventaja vs ilusiones/hechizado/asustado; CON CD 17 adicción; +1 cansancio.",
    lore: "Leche de cactus mezclada con resinas que cuaja en trozos negros pegajosos de sabor agrio.",
    effect: "Dura 1 hora: ventaja en ataques y pruebas de Fuerza, desventaja contra ilusiones y contra ser hechizado o asustado; al terminar sufres 1 nivel de cansancio. Salvación de CON CD 17 o adicción (reduce PG máx. y da desventaja en FUE)."
  },
  {
    id: "hmItchingPowder",
    name: "Polvo urticante (sobre)",
    enName: "Powder, Itching",
    price: 50,
    weight: 2,
    uses: 1,
    img: "icons/svg/item-bag.svg",
    ingredient: "Sámaras de arce y escaramujo (bosque o pradera)",
    activity: { type: "save", ability: "dex", dc: 12 },
    summary: "Arrojadizo 20/60 pies (5 pies radio, DES CD 12): desventaja en ataques y pruebas 1 min (CON CD 12 al final del turno).",
    lore: "Sobre de polvo blanco muy fino que estalla al impactar y se cuela por las esquinas.",
    effect: "Ataque improvisado a distancia 20/60 pies contra objetivo o punto (CA 5). Criaturas a 5 pies hacen salvación de DES CD 12 o sufren desventaja en ataques y pruebas de característica durante 1 minuto (salvación de CON CD 12 al final de cada turno para terminar)."
  },
  {
    id: "hmSneezingPowder",
    name: "Polvo estornudador (sobre)",
    enName: "Powder, Sneezing",
    price: 50,
    weight: 2,
    uses: 1,
    img: "icons/svg/item-bag.svg",
    ingredient: "Hierba estornudadora (bosque o pradera)",
    activity: { type: "save", ability: "dex", dc: 12 },
    summary: "Arrojadizo 20/60 pies (5 pies radio, DES CD 12): 1d6 asaltos, CON CD 12 al inicio del turno o incapacitado.",
    lore: "Sobre de polvo grueso amarillo rojizo que provoca ataques incontrolables de estornudos.",
    effect: "Ataque improvisado a distancia 20/60 pies. Criaturas a 5 pies hacen DES CD 12 o quedan afectadas 1d6 asaltos: al inicio de su turno deben superar CON CD 12 o quedar incapacitadas hasta el inicio de su siguiente turno."
  },
  {
    id: "hmVerminRepellent",
    name: "Repelente de alimañas (tarro)",
    enName: "Repellent, Vermin",
    price: 5,
    weight: 0.25,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Cebolla silvestre (pradera)",
    activity: { type: "save", ability: "con", dc: 15 },
    summary: "4 h: las bestias Diminutas te evitan; enjambres de Diminutas deben superar CON CD 15 para entrar en tu espacio.",
    lore: "Pasta blanca de olor nauseabundo que mantiene alejados insectos y alimañas.",
    effect: "Aplicarlo toma 1 minuto. Durante 4 horas (o hasta lavarlo en 1 min), las bestias Diminutas te evitan y los enjambres de bestias Diminutas deben superar CON CD 15 para poder entrar en tu espacio."
  },
  {
    id: "hmScentCloak",
    name: "Manto de olor (frasco)",
    enName: "Scent Cloak (flask)",
    price: 20,
    weight: 2,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: null,
    summary: "1 h: impide que las criaturas obtengan ventaja en Percepción basada en el olfato contra ti.",
    lore: "Mezcla de especias molidas, semillas y fragancias herbales que enmascara tu olor corporal.",
    effect: "Aplicarlo toma 1 minuto. Durante 1 hora (o hasta sumergirte o lavarlo), anula tu olor de forma que ninguna criatura obtiene ventaja en Sabiduría (Percepción) basada en el olfato."
  },
  {
    id: "hmSeeingSlime",
    name: "Baba vidente (tarro)",
    enName: "Seeing Slime (jar)",
    price: 160,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Moho mucilaginoso violeta (subterráneo)",
    summary: "Acción: otorga visión en la oscuridad de 30 pies (provoca leve irritación en los párpados).",
    lore: "Sustancia viscosa extraída de moho subterráneo que se aplica bajo los ojos.",
    effect: "Como acción, se aplica en los párpados y bajo los ojos de una criatura, otorgándole visión en la oscuridad de 30 pies."
  },
  {
    id: "hmMeditationTea",
    wildBiomes: ["forest", "swamp"],
    ingested: true,
    name: "Té de meditación",
    enName: "Tea, Meditation",
    price: 30,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Hojas de toronjil / melisa (entornos tropicales — jungla de Chult)",
    summary: "10 min: ventaja contra hechizado y asustado; si ya lo estás, permite repetir la salvación con ventaja (1/descanso largo).",
    lore: "Infusión turbia de efecto calmante que aclara la mente tras 5 minutos de cocción.",
    effect: "Durante 10 minutos tras beberlo, tienes ventaja en salvaciones contra hechizado o asustado. Si lo bebes sufriendo una de esas condiciones, repites de inmediato la salvación con ventaja (una vez por descanso largo)."
  },
  {
    id: "hmNightTea",
    wildBiomes: ["forest", "grassland"],
    name: "Té nocturno",
    enName: "Tea, Night",
    price: 0.1,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Hojas de té nocturno (bosque o pradera)",
    summary: "Infusión tradicional herbal preparada en 10 minutos de cocción.",
    lore: "Té espumoso elaborado con las hojas blancas y triangulares de la planta del té nocturno.",
    effect: "Se prepara hirviendo las hojas durante 10 minutos. Efecto anticonceptivo herbal si se consume diariamente durante 3 meses."
  },
  {
    id: "hmTerrapSap",
    name: "Savia de terrap destilada",
    enName: "Terrap Sap, Distilled",
    price: 20,
    weight: 0.5,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Savia de árbol terrap (bosque frío) · Herramienta adicional: suministros de cervecero",
    summary: "1d6+4 asaltos (20 pies): +5 a salvaciones contra ataques de hedor/olor; fallo automático en Percepción por olfato.",
    lore: "Tarro sellado que al abrirse libera un olor antiséptico abrumador.",
    effect: "Durante 1d6+4 asaltos a 20 pies del tarro, las criaturas obtienen +5 a las salvaciones contra ataques y rasgos basados en olor (como hedor de troglodita), pero fallan automáticamente pruebas de Percepción basadas en olfato."
  },
  {
    id: "hmTwitchTonic",
    ingested: true,
    name: "Tónico espasmódico",
    enName: "Tonic, Twitch",
    price: 45,
    weight: 0,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "Loto púrpura (pantano o lago de agua dulce)",
    summary: "1 h: ventaja contra paralizado y sueño; puede administrarse a inconscientes/paralizados para repetir salvación con ventaja.",
    lore: "Jarabe espeso extraído de hierbas amargas que sacude el sistema nervioso.",
    effect: "Durante 1 hora otorga ventaja contra ser paralizado o dormido. Si se bebe o administra como poción a alguien que ya sufre esos efectos, permite repetir de inmediato la salvación con ventaja (1/descanso largo)."
  },
  {
    id: "hmTrollOil",
    ingested: true,
    name: "Aceite de trol (vial)",
    enName: "Troll Oil (vial)",
    price: 25,
    weight: 1,
    uses: 1,
    img: "icons/svg/heal.svg",
    ingredient: "1 pinta de sangre de trol",
    summary: "1 h: te estabilizas automáticamente al caer a 0 PG (se suspende 1 min si recibes daño de fuego o ácido).",
    lore: "Líquido carmesí viscoso y de sabor repugnante destilado con sangre de trol.",
    effect: "Durante 1 hora tras beberlo, te estabilizas automáticamente si caes a 0 PG (salvo muerte instantánea). Si recibes daño de fuego o ácido, el beneficio se suspende durante 1 minuto."
  },
  {
    id: "hmTrollStyptic",
    name: "Estíptico de trol (sobre)",
    enName: "Troll Styptic (packet)",
    price: 50,
    weight: 0.25,
    uses: 1,
    img: "icons/svg/item-bag.svg",
    ingredient: "8 oz de sangre de trol",
    activity: { type: "save", ability: "con", dc: 15 },
    summary: "2d4+2 asaltos: regenera 2 PG al inicio de cada turno; CON CD 15 o envenenado mientras dure.",
    lore: "Mezcla bruja de sangre de trol, extractos en polvo y coagulantes para heridas graves en campaña.",
    effect: "Al aplicarse directamente sobre heridas, la criatura recupera 2 PG al inicio de cada turno durante 2d4+2 asaltos. Es una cura dolorosa: debe superar CON CD 15 o quedar envenenada durante ese tiempo."
  },
  {
    id: "hmWinterbite",
    wildBiomes: ["arctic", "mountain"],
    name: "Mordedura invernal (hojas)",
    enName: "Winterbite (leaves)",
    price: 20,
    weight: 0,
    uses: 1,
    img: "icons/svg/oak.svg",
    ingredient: "Hojas frescas de mordedura invernal (entornos fríos)",
    summary: "Acción: 1 h de ventaja en Percepción basada en el olfato.",
    lore: "Ramita mentolada de hojas veteadas de blanco con aroma dulce y penetrante.",
    effect: "Como acción, machacas las hojas e inhalas su aroma para despejar los sentidos y obtener ventaja en Sabiduría (Percepción) basada en el olfato durante 1 hora."
  }
]);

export const HM_BY_ID = Object.freeze(Object.fromEntries(HERBAL_MEDICINE_ITEMS.map(x => [x.id, x])));

/** Construye los datos de Item dnd5e para un objeto de Herbal Medicine. */
export function hmItemData(id, qty = 1, { customDC = null, identified = true } = {}) {
  const spec = HM_BY_ID[id];
  if (!spec) return null;
  const uses = Number(spec.uses ?? 1) || 1;
  const dc = customDC && spec.activity?.type === "save" ? Math.max(Number(spec.activity.dc ?? 10), Number(customDC)) : spec.activity?.dc;

  const desc = expCard({
    pills: [
      { text: "Preparado herbal", kind: "type", icon: "fa-solid fa-mortar-pestle" },
      rarityPill("common"),
      { text: uses > 1 ? `${uses} usos` : "1 uso", kind: "uses", icon: "fa-solid fa-bolt" },
      spec.price ? { text: `${spec.price} po`, kind: "craft", icon: "fa-solid fa-coins" } : null
    ],
    lead: spec.enName ? `${spec.name} (${spec.enName})` : "",
    body: `<p>${spec.lore}</p>${expSubhead("Efecto")}<p>${spec.effect}</p>`,
    rule: spec.ingredient
      ? `<strong>Ingrediente requerido:</strong> ${spec.ingredient}${dc ? ` · <strong>CD:</strong> ${dc}` : ""}`
      : (dc ? `<strong>CD de salvación:</strong> ${dc}` : ""),
    source: `Medicina Herbal (Codex of Herbal Medicine) · Expedición por Chult`
  });

  const activities = {};
  if (spec.activity?.type === "save") {
    activities.expHmSave0000001 = {
      _id: "expHmSave0000001",
      type: "save",
      name: "Efecto / Salvación",
      activation: { type: "action", value: 1 },
      save: { ability: [spec.activity.ability], dc: { calculation: "", formula: String(dc) } },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  } else if (spec.activity?.type === "check") {
    activities.expHmChk00000001 = {
      _id: "expHmChk00000001",
      type: "check",
      name: "Usar",
      activation: { type: "action", value: 1 },
      check: { associated: [spec.activity.skill], ability: spec.activity.ability },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  } else if (spec.activity?.type === "heal") {
    activities.expHmHeal0000001 = {
      _id: "expHmHeal0000001",
      type: "heal",
      name: "Aplicar",
      activation: { type: "action", value: 1 },
      healing: { number: 1, denomination: null, bonus: "1", types: ["healing"] },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  } else {
    activities.expHmUse00000001 = {
      _id: "expHmUse00000001",
      type: "utility",
      name: "Usar",
      activation: { type: "action", value: 1 },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }
    };
  }

  return {
    name: spec.name,
    type: "consumable",
    img: spec.img,
    system: {
      type: { value: "potion" },
      quantity: qty,
      identified: Boolean(identified),
      unidentified: {
        name: "Planta medicinal sin identificar",
        description: "<p>Una planta silvestre desconocida. Requiere una prueba de Naturaleza o Medicina para identificarla.</p>"
      },
      weight: { value: spec.weight, units: "lb" },
      price: { value: spec.price, denomination: "gp" },
      uses: { max: String(uses), spent: 0, autoDestroy: true },
      activities,
      description: { value: desc }
    },
    flags: { [MODULE_ID]: { herbalMed: spec.id } }
  };
}

/** Datos de Item dnd5e para el Códice, la dote Boticario y Hierbas medicinales. */
export function hmCoreExtraDocs() {
  return [
    {
      _id: "expHmCodex000001",
      name: "Códice de Medicina Herbal",
      type: "equipment",
      img: "icons/svg/book.svg",
      ownership: { default: 2 },
      system: {
        type: { value: "trinket" },
        rarity: "common",
        weight: { value: 2, units: "lb" },
        price: { value: 50, denomination: "gp" },
        properties: ["mgc"],
        description: {
          value: expCard({
            pills: [
              { text: "Objeto maravilloso", kind: "type", icon: "fa-solid fa-book" },
              rarityPill("common"),
              { text: "Competencia: Herbolario", kind: "biome", icon: "fa-solid fa-leaf" }
            ],
            lead: "Codex of Herbal Medicine · Manual mágico de herbolaria",
            body: [
              "<p>Este libro contiene las fórmulas de múltiples remedios herbales y te otorga acceso a la dote <strong>Boticario</strong>. Mientras lo tengas en tu posesión, se te considera competente con <strong>útiles de herborista</strong>.</p>",
              expSubhead("Elaboración en descanso largo"),
              "<p>Puedes invertir dinero en materias primas (1 lb por cada 50 po). Como parte de un <strong>descanso largo</strong>, usa este códice junto con unos útiles de herborista para crear una dosis de antitoxina, unos útiles de sanador, una <em>poción de curación</em> común o cualquier objeto de <em>Medicina Herbal</em> con valor base de <strong>50 po o menos</strong>, descontando la mitad de su valor en materias primas.</p>"
            ].join(""),
            rule: "<strong>En el módulo:</strong> Se detecta automáticamente al abrir el Herbolario y en las opciones de fabricación del campamento.",
            source: "Medicina Herbal (Codex of Herbal Medicine) · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { herbalMedExtra: "codex" } }
    },
    {
      _id: "expHmFeatApoth01",
      name: "Boticario",
      type: "feat",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        type: { value: "feat" },
        requirements: "Competencia con útiles de herborista",
        description: {
          value: expCard({
            pills: [
              { text: "Dote", kind: "type", icon: "fa-solid fa-star" },
              { text: "Prerreq.: Útiles de herborista", kind: "biome", icon: "fa-solid fa-leaf" }
            ],
            lead: "Apothecary · Especialista en remedios y botánica aplicada",
            body: expList([
              "Aumenta tu puntuación de <strong>Inteligencia</strong> o <strong>Sabiduría</strong> en 1 (hasta un máximo de 20).",
              "Puedes usar útiles de herborista para elaborar brebajes herbales mágicos cuya fórmula conozcas.",
              "<strong>Lotes dobles:</strong> en el tiempo que lleva fabricar un consumible con útiles de herborista, puedes crear <strong>dos</strong> ejemplares iguales (gastando materiales para cada uno).",
              "<strong>CD de Boticario:</strong> al preparar un consumible con útiles de herborista, puedes fijar su CD de salvación en <code>8 + bonificador de competencia + modificador de Inteligencia</code>.",
              "<strong>Recolección al forrajear:</strong> al tener éxito forrajeando comida o agua, tira <code>1d6 + modificador de Sabiduría</code> libras de <strong>hierbas medicinales</strong> (5 po/lb).",
              "<strong>Cataplasma:</strong> con 1 minuto de trabajo y útiles de herborista, conviertes 1 lb de hierbas medicinales en un cataplasma (equivale a 1 uso de útiles de sanador)."
            ]),
            rule: "<strong>En el módulo:</strong> Activa automáticamente la creación de cataplasmas desde la Clínica de <em>Heridas Graves</em> y el escalado de CD en el Herbolario.",
            source: "Medicina Herbal (Codex of Herbal Medicine) · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { herbalMedExtra: "apothecary" } }
    },
    {
      _id: "expHmMedHerbs001",
      name: "Hierbas medicinales (1 lb)",
      type: "loot",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        weight: { value: 1, units: "lb" },
        price: { value: 5, denomination: "gp" },
        description: {
          value: expCard({
            pills: [
              { text: "Material botánico", kind: "type", icon: "fa-solid fa-leaf" },
              rarityPill("common"),
              { text: "1 lb = 5 po", kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: "Medicinal Herbs · Materia prima de herbolaria",
            body: "<p>Plantas medicinales variadas recolectadas en la naturaleza. Sirven como base de fabricación para <strong>antitoxinas</strong>, <strong>pociones de curación</strong>, remedios de Chult y preparados de <em>Medicina Herbal</em>.</p>",
            rule: "<strong>Cataplasma (Boticario):</strong> Con la dote <em>Boticario</em> y 1 minuto usando útiles de herborista, 1 lb se convierte en 1 uso de útiles de sanador.",
            source: "Medicina Herbal (Codex of Herbal Medicine) · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { herbalMedExtra: "medicinalHerbs" } }
    }
  ];
}
