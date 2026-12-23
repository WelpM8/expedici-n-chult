/**
 * Catálogo completo de hierbas de Hamund's Herbalism Handbook, Plants & Fungi of the Realms y The Barovian Plant Companion (247 hierbas en 9 biomas; 91 en Barovia)
 * con tablas de recolección (d6 común / 2d8 rara), mapeo a zonas de Chult y generador de ítems dnd5e 6.1+.
 */
import { MODULE_ID } from "../constants.mjs";
import { expCard, rarityPill } from "./item-card.mjs";
import { HAMUND_DESCRIPTIONS } from "./hamund-descriptions.mjs";

export const HERB_ACTIVITY_ID = "expHamundUse0001";

export const HERB_BIOMES = Object.freeze(["arctic", "barovia", "cave", "coast", "desert", "forest", "grassland", "mountain", "swamp"]);

const ICONS = Object.freeze({
  arctic: "icons/svg/ice-aura.svg",
  cave: "icons/svg/oak.svg",
  coast: "icons/svg/oak.svg",
  desert: "icons/svg/sun.svg",
  forest: "icons/svg/oak.svg",
  grassland: "icons/svg/oak.svg",
  mountain: "icons/svg/oak.svg",
  swamp: "icons/svg/acid.svg"
});

const h = (id, name, en, env, rarity, price, prep, summary, extra = {}) => ({
  id, name, en, env, rarity, price, prep, summary,
  charges: extra.charges ?? null,
  tags: extra.tags ?? [],
  img: extra.img ?? ICONS[env]
});

export const HAMUND_HERBS = Object.freeze([
  // ── ARCTIC (6 comunes + 15 raras) ──
  h("nofallLeaves", "Hojas antihundimiento", "Nofall Leaves", "arctic", "common", 1, true, "Frotadas en las suelas: durante 8 h no te hundes en nieve profunda.", { tags: ["travel"] }),
  h("iceVine", "Enredadera helada", "Ice Vine", "arctic", "common", 1, false, "10 pies de enredadera siempre helada sin importar el clima (útil para refrigerar o combatir el calor).", { tags: ["heat", "utility"] }),
  h("coldBrush", "Arbusto frío", "Cold Brush", "arctic", "common", 1, true, "Frotado en la piel: la vuelve azul pálido y helada al tacto durante 4 h (cosmético).", { tags: ["utility"] }),
  h("iceMint", "Menta de hielo", "Ice Mint", "arctic", "common", 1, true, "Durante 8 h tu aliento es visible, huele a menta y escarcha objetos al exhalar.", { tags: ["utility"] }),
  h("thawBud", "Brote de deshielo", "Thaw Bud", "arctic", "common", 1, false, "1d6 cargas. Acción: derrite un cuadro de 5 pies y 1 pulgada de espesor de hielo o nieve.", { charges: "1d6", tags: ["utility"] }),
  h("jingleBerries", "Bayas cascabel", "Jingle Berries", "arctic", "common", 1, false, "1d4 cargas. Acción: al comerla, produces un tintineo audible al dar cada paso durante 10 min.", { charges: "1d4", tags: ["utility"] }),
  h("icestoneTrunk", "Tronco de piedrahelada", "Icestone Trunk", "arctic", "rare", 1000, true, "Hasta 6 usos. Afila 1 arma/10 municiones (4 h): mágico; impacto exige salv. CON CD 17 o velocidad a la mitad y desventaja en DES 1 min (por 5+, apresado y sin reacciones).", { charges: "6", tags: ["weapon"] }),
  h("magicMistletoe", "Muérdago mágico", "Magic Mistletoe", "arctic", "rare", 500, true, "Cubre 1 arma/10 municiones (4 h): impacto exige salv. CON CD 18 o Envenenado 1 min y pierde todas las resistencias al daño.", { tags: ["weapon"] }),
  h("icicleMoss", "Musgo carámbano", "Icicle Moss", "arctic", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño de frío al primer impacto por turno.", { tags: ["weapon"] }),
  h("goldenPine", "Pino dorado", "Golden Pine", "arctic", "rare", 100, false, "Cubre 1 arma/10 municiones (1 h): al impactar a un dragón, salv. CON CD 15 o los ataques contra él tienen ventaja hasta tu siguiente turno.", { tags: ["weapon"] }),
  h("glacierBranch", "Rama glaciar", "Glacier Branch", "arctic", "rare", 50, false, "Acción: crea hasta 20 pies² de hielo sólido (1 pie de grosor; CA 12, 30 PG, vuln. fuego).", { tags: ["utility"] }),
  h("aurilsHair", "Cabello de Auril", "Auril's Hair", "arctic", "rare", 20, false, "3 usos. Acción: cubre de hielo el suelo en 20 pies (terreno difícil 10 min; 5 min en calor).", { charges: "3", tags: ["control"] }),
  h("blubberBulb", "Bulbo de grasa", "Blubber Bulb", "arctic", "rare", 10, true, "Durante 4 h, inmune al daño de frío, fuego, veneno o ácido recibido al tocar o golpear cuerpo a cuerpo.", { tags: ["defense"] }),
  h("yetiBrush", "Hierba de yeti", "Yeti Brush", "arctic", "rare", 10, false, "1 min envolviendo manos y pies: sin penalización en nieve/hielo y ventaja al trepar hielo o nieve.", { tags: ["travel"] }),
  h("rimemoss", "Musgo de escarcha", "Rimemoss", "arctic", "rare", 10, false, "10 min forrando la ropa: éxito automático en salvaciones de CON contra clima y entornos fríos.", { tags: ["defense"] }),
  h("ashfreeBirch", "Abedul sin ceniza", "Ashfree Birch", "arctic", "rare", 20, false, "10 min bajo la ropa: absorbe hasta 30 puntos de daño de fuego antes de consumirse.", { tags: ["defense"] }),
  h("frozenFuel", "Combustible helado", "Frozen Fuel", "arctic", "rare", 50, false, "Arrojadiza (20 pies): explosión de 5 pies, salv. DES CD 15 o cubierto de resina inflamable (vulnerabilidad a fuego).", { tags: ["weapon"] }),
  h("crystalFruit", "Fruta cristalina", "Crystal Fruit", "arctic", "rare", 100, false, "Acción: durante 10 min tu CA pasa a ser 15 si era menor, pero tu velocidad se reduce a la mitad.", { tags: ["armor"] }),
  h("winterlightBloom", "Flor luz invernal", "Winterlight Bloom", "arctic", "rare", 500, true, "Resistencia al daño de frío durante 4 horas.", { tags: ["defense"] }),
  h("pineconeOfCold", "Piña del frío", "Pinecone of Cold", "arctic", "rare", 500, false, "Acción: arrojar a 20 pies; explosión de 5 pies, salv. CON CD 15 o 4d6 daño de frío (mitad si supera).", { tags: ["weapon"] }),
  h("everfrostRoot", "Raíz de hielo eterno", "Everfrost Root", "arctic", "rare", 1000, false, "Como foco arcano: al sacar 1 o 2 en dados de daño de frío de un conjuro, puedes volver a tirar esos dados.", { tags: ["magic"] }),

  // ── CAVE (6 comunes + 15 raras) ──
  h("basilisksAppetiser", "Aperitivo del basilisco", "Basilisk's Appetiser", "cave", "common", 1, true, "1d4 cargas. Te permite digerir rocas durante 24 h (1 lb de piedra = 1 día de nutrición).", { charges: "1d4", tags: ["survival"] }),
  h("soopaMushroom", "Seta Soopa", "Soopa Mushroom", "cave", "common", 1, false, "Acción: creces 1 categoría de tamaño durante 4 h o hasta recibir daño.", { tags: ["utility"] }),
  h("glowmoss", "Musgo brillante", "Glowmoss", "cave", "common", 1, false, "Emite luz tenue en un radio de 5 pies de forma continua.", { tags: ["utility"] }),
  h("compassRose", "Rosa de los vientos", "Compass Rose", "cave", "common", 1, false, "1d6 cargas. Acción: libera esporas que siguen la corriente de aire hacia la salida más cercana.", { charges: "1d6", tags: ["travel"] }),
  h("mendersMold", "Moho reparador", "Mender's Mold", "cave", "common", 1, false, "Cubre 1d6 pies²: sella agujeros o grietas y en 1 h se transforma permanentemente en el material circundante.", { tags: ["utility"] }),
  h("gargoylesLichen", "Liquen de gárgola", "Gargoyle's Lichen", "cave", "common", 1, true, "Durante 8 h tu piel adquiere un aspecto duro y gris como la piedra (cosmético).", { tags: ["utility"] }),
  h("titansField", "Campo del titán", "Titan's Field", "cave", "rare", 200, true, "8 h: sentido sísmico 60 pies, ventaja en Percepción/Perspicacia, teletransporte a cueva conocida (1/descanso) y reacción -1d12 daño (6 usos).", { tags: ["magic", "defense"] }),
  h("hamundsHair", "Barba de Hamund", "Hamund's Hair", "cave", "rare", 500, false, "3 h aplicándolo a una armadura sin bonificador previo: otorga permanentemente +1 a la CA.", { tags: ["armor"] }),
  h("sungi", "Sungi", "Sungi", "cave", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño radiante al primer impacto por turno.", { tags: ["weapon"] }),
  h("creepersFolly", "Locura de la enredadera", "Creeper's Folly", "cave", "rare", 100, true, "Durante 4 h no puedes ser sorprendido y tiras iniciativa con ventaja.", { tags: ["combat"] }),
  h("lolthsThorn", "Espina de Lolth", "Lolth's Thorn", "cave", "rare", 50, false, "Daga. Si impacta a alguien Envenenado, cura su veneno y absorbe esa toxina (CD 15) para el siguiente impacto (24 h).", { tags: ["weapon", "healing"] }),
  h("silverRoot", "Raíz de plata", "Silver Root", "cave", "rare", 20, true, "Cubre 1 arma/10 municiones (1 h): cuenta como arma mágica y plateada.", { tags: ["weapon"] }),
  h("brighteyeCarrots", "Zanahorias ojo brillante", "Brighteye Carrots", "cave", "rare", 10, true, "Durante 8 h ganas visión en la oscuridad 60 pies y tus ojos emiten luz tenue 5 pies.", { tags: ["utility"] }),
  h("flumphFungi", "Hongo flumph", "Flumph Fungi", "cave", "rare", 5, true, "Durante 4 h tienes ventaja en Perspicacia (SAB) para captar el estado emocional de humanoides.", { tags: ["social"] }),
  h("buriedMoonlight", "Luz lunar enterrada", "Buried Moonlight", "cave", "rare", 10, true, "8 h: emites luz brillante 5 pies + tenue 10 pies (incluso invisible); quien toques o golpees brilla hasta el final de tu siguiente turno.", { tags: ["utility"] }),
  h("sporecaster", "Lanzaesporas", "Sporecaster", "cave", "rare", 20, true, "4 usos. Al recibir impacto cuerpo a cuerpo, nube de 5 pies: salv. CON CD 15 o Envenenado 1 min.", { charges: "4", tags: ["defense"] }),
  h("umbraTongue", "Lengua de umbra", "Umbra Tongue", "cave", "rare", 200, true, "Durante 8 h ganas 6 PG temporales cada vez que empieces tu turno en oscuridad.", { tags: ["defense"] }),
  h("rustfern", "Helecho herrumbre", "Rustfern", "cave", "rare", 100, false, "1d4 cargas. Acción: oxida metal ferroso no mágico a 5 pies (-1 CA armadura/escudo o -1 daño arma acumulable; salv. DES CD 14).", { charges: "1d4", tags: ["weapon"] }),
  h("gloomsCloak", "Manto de penumbra", "Gloom's Cloak", "cave", "rare", 200, true, "Resistencia al daño radiante durante 4 horas.", { tags: ["defense"] }),
  h("stonecapMushrooms", "Seta pétrea", "Stonecap Mushrooms", "cave", "rare", 500, true, "Durante 8 h los golpes críticos contra ti se convierten en impactos normales.", { tags: ["defense"] }),
  h("purpleWormBulb", "Bulbo de gusano púrpura", "Purple Worm Bulb", "cave", "rare", 1000, true, "4 h: CA 18, excavar 20 pies, garras 1d4+FUE, sentido sísmico 60 pies y aliento ácido en cono de 10 pies (4d6, CD 15, 1/descanso).", { tags: ["combat", "defense"] }),

  // ── COAST (6 comunes + 15 raras) ──
  h("marinersFriend", "Amiga del marinero", "Mariner's Friend", "coast", "common", 1, true, "Durante 4 h cualquier líquido resbala al instante de tu cuerpo, ropa y equipo (siempre seco).", { tags: ["travel", "utility"] }),
  h("seaSeeds", "Semillas marinas", "Sea Seeds", "coast", "common", 1, false, "1d6 cargas. Acción: atrae a toda la fauna marina (INT < 4) a 100 pies durante 1 minuto.", { charges: "1d6", tags: ["utility"] }),
  h("liftwood", "Madera flotante", "Liftwood", "coast", "common", 1, false, "Acción (1/día al amanecer): otorga velocidad de vuelo de 5 pies hasta el final de tu turno.", { tags: ["travel"] }),
  h("pearvoyance", "Pera clarividente", "Pearvoyance", "coast", "common", 1, true, "Recibes una breve visión profética del futuro a discreción del DJ.", { tags: ["utility"] }),
  h("parrotPoppy", "Amapola loro", "Parrot Poppy", "coast", "common", 1, false, "Acción: imita un sonido costero (1d6) audible a 100 pies (Perspicacia CD 12 para notar que es falso).", { tags: ["utility"] }),
  h("breezeNuts", "Nueces de brisa", "Breeze Nuts", "coast", "common", 1, false, "Acción: genera una suave brisa constante en 5 pies a tu alrededor durante 1 hora.", { tags: ["utility"] }),
  h("sigilsMark", "Marca de Sigil", "Sigil's Mark", "coast", "rare", 1000, false, "1d6 semillas. Acción/arrojadiza (20 pies): durante 1 h cualquier tirada de d20 del objetivo cuenta automáticamente como un 10.", { charges: "1d6", tags: ["magic", "control"] }),
  h("abolethStalk", "Tallo de aboleth", "Aboleth Stalk", "coast", "rare", 500, true, "Preparado entre 2 criaturas: telepatía mutua hasta 500 pies durante 6 horas.", { tags: ["social"] }),
  h("jellyfishVine", "Vid medusa", "Jellyfish Vine", "coast", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño de ácido al primer impacto por turno.", { tags: ["weapon"] }),
  h("scholarsBrush", "Romero del erudito", "Scholar's Brush", "coast", "rare", 100, true, "Al preparar conjuros en descanso largo: te permite preparar 1 conjuro adicional.", { tags: ["magic"] }),
  h("krakenKelp", "Alga de kraken", "Kraken Kelp", "coast", "rare", 50, true, "1d8 cargas. Emite una nube de oscuridad de 10 pies durante 1 h a través de la cual solo tú puedes ver.", { charges: "1d8", tags: ["stealth", "defense"] }),
  h("glideWeed", "Alga deslizante", "Glide Weed", "coast", "rare", 20, true, "Durante 4 h obtienes velocidad de nado igual a tu velocidad de movimiento.", { tags: ["travel"] }),
  h("merrowTrap", "Trampa de merrow", "Merrow Trap", "coast", "rare", 10, false, "1d20 cargas (1 min por flecha/virote): la munición no sufre penalización bajo el agua.", { charges: "1d20", tags: ["weapon"] }),
  h("squirtwort", "Hierba chorro", "Squirtwort", "coast", "rare", 5, false, "1d8 brotes. Acción (30 pies): crea un cuadro de 5 pies resbaladizo (salv. DES CD 12 o Derribado).", { charges: "1d8", tags: ["control"] }),
  h("finMoss", "Musgo aleta", "Fin Moss", "coast", "rare", 10, false, "10 min en 1 arma/10 municiones: sin penalización al usarse bajo el agua.", { tags: ["weapon"] }),
  h("drownersReach", "Alcance del ahogado", "Drowner's Reach", "coast", "rare", 20, false, "5 usos. Envuelto en una mano libre: ventaja en pruebas de presa con esa mano.", { charges: "5", tags: ["combat"] }),
  h("bubblemelon", "Melón burbuja", "Bubblemelon", "coast", "rare", 50, false, "Acción: mientras lo mastiques (hasta 10 min en total) no necesitas respirar.", { tags: ["travel"] }),
  h("maridsTail", "Cola de marid", "Marid's Tail", "coast", "rare", 100, false, "Daga (1 uso). Al impactar estalla: salv. FUE CD 15 o empujado 20 pies.", { tags: ["weapon"] }),
  h("seaSoap", "Jabón marino", "Sea Soap", "coast", "rare", 200, true, "Resistencia al daño de ácido durante 4 horas.", { tags: ["defense"] }),
  h("sailorsOmen", "Presagio del marinero", "Sailor's Omen", "coast", "rare", 500, true, "Inmunidad al daño de veneno y a la condición Envenenado durante 8 horas.", { tags: ["defense"] }),
  h("barrierCoral", "Coral barrera", "Barrier Coral", "coast", "rare", 1000, false, "Traza una línea de 60 pies: celestiales, feéricos, infernales y no muertos deben superar SAB CD 18 para cruzar (o teletransportarse dentro/fuera).", { tags: ["control", "defense"] }),

  // ── DESERT (6 comunes + 15 raras) ──
  h("mirageMelon", "Melón espejismo", "Mirage Melon", "desert", "common", 1, false, "Acción: durante 10 min eructas gas luminoso que forma pequeñas ilusiones visuales.", { tags: ["utility"] }),
  h("nomadsTreasure", "Tesoro del nómada", "Nomad's Treasure", "desert", "common", 1, false, "Al consumirla cuenta como haber bebido el agua dulce de un día completo.", { tags: ["water", "survival"] }),
  h("fumbleweed", "Hierba equilibrista", "Fumbleweed", "desert", "common", 1, true, "1 uso. Reacción: evita ser derribado involuntariamente (se rompe tras usarse).", { tags: ["defense"] }),
  h("yellPepper", "Pimiento gritón", "Yell Pepper", "desert", "common", 1, false, "Acción: durante 1 h puedes gritar tan fuerte como un trueno.", { tags: ["utility"] }),
  h("morticiansCactus", "Cactus del sepulturero", "Mortician's Cactus", "desert", "common", 1, true, "4 h: ataques de mordisco/lengua contra ti tienen desventaja y ventaja para evitar ser tragado.", { tags: ["defense"] }),
  h("snakeskinRoot", "Raíz piel de sierpe", "Snakeskin Root", "desert", "common", 1, false, "Acción: exfoliación acelerada durante 1 h (cosmético).", { tags: ["utility"] }),
  h("firemelon", "Melón de fuego", "Firemelon", "desert", "rare", 1000, false, "Como foco arcano: al sacar 1 o 2 en dados de daño de fuego de un conjuro, puedes volver a tirar esos dados.", { tags: ["magic"] }),
  h("fireplumeFennel", "Hinojo penacho ígneo", "Fireplume Fennel", "desert", "rare", 500, false, "Acción: arrojar a 20 pies; explosión de 5 pies, salv. DES CD 12 o 2d6 daño de fuego (mitad si supera).", { tags: ["weapon"] }),
  h("fireFlower", "Flor de fuego", "Fire Flower", "desert", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño de fuego al primer impacto por turno.", { tags: ["weapon"] }),
  h("stickyFig", "Higo pegajoso", "Sticky Fig", "desert", "rare", 100, false, "Acción (1 h): ventaja contra empujones/movimiento forzado y velocidad de trepar igual a tu velocidad.", { tags: ["travel"] }),
  h("tlincalliThorn", "Espina de tlincalli", "Tlincalli Thorn", "desert", "rare", 20, true, "Tu piel se endurece como escamas: +1 a la CA durante 4 horas.", { tags: ["armor"] }),
  h("needlecloudCactus", "Cactus nube de agujas", "Needlecloud Cactus", "desert", "rare", 20, true, "4 usos. Reacción al recibir golpe cuerpo a cuerpo: criaturas a 5 pies hacen DES CD 14 o sufren 1d6 perforante.", { charges: "4", tags: ["defense"] }),
  h("hoppingBean", "Frijol saltarín", "Hopping Bean", "desert", "rare", 10, false, "Acción: triplica tu distancia de salto durante 1 hora.", { tags: ["travel"] }),
  h("sandtrapPalm", "Palma arena firme", "Sandtrap Palm", "desert", "rare", 5, false, "1 min en manos y pies: sin penalización al moverte en arena y ventaja al trepar superficies arenosas.", { tags: ["travel"] }),
  h("voloTree", "Árbol de Volo", "Volo Tree", "desert", "rare", 10, false, "10 min tejiendo sus fibras: ventaja en salvaciones de CON contra clima caluroso.", { tags: ["heat", "defense"] }),
  h("clericsCane", "Bastón del clérigo", "Cleric's Cane", "desert", "rare", 20, true, "Tira Dados de Golpe como en un descanso corto; puedes volver a tirar cualquier 1 o 2.", { tags: ["healing"] }),
  h("rageroot", "Raíz furiosa", "Rageroot", "desert", "rare", 50, false, "Acción: inmunidad a Aturdido, Asustado y Hechizado durante 10 minutos.", { tags: ["combat"] }),
  h("interrogatorsBaton", "Bastón del interrogador", "Interrogator's Baton", "desert", "rare", 100, false, "1d4 cargas. Cubre 1 arma/10 municiones (10 min): su daño no cuenta como dañino para romper hechizos.", { charges: "1d4", tags: ["weapon"] }),
  h("embergrass", "Hierba brasa", "Embergrass", "desert", "rare", 200, true, "Durante 1 h: resistencia al daño de fuego y éxito automático contra efectos de clima caluroso.", { tags: ["heat", "defense"] }),
  h("foolsCharm", "Amuleto del necio", "Fool's Charm", "desert", "rare", 500, false, "1d8+4 cargas. Al sacar un 1 en d20 (ataque, habilidad o salvación), gasta 1 carga para volver a tirar.", { charges: "1d8+4", tags: ["luck"] }),
  h("sandrainFlower", "Flor drena-arena", "Sandrain Flower", "desert", "rare", 1000, false, "4 cargas. Con un objetivo apresado (acción adicional): salv. CON CD 17 o Aturdido por deshidratación.", { charges: "4", tags: ["combat"] }),

  // ── FOREST (6 comunes + 15 raras) ──
  h("candleRose", "Rosa vela", "Candle Rose", "forest", "common", 1, false, "Arde como una vela perfumada durante 1 h (luz brillante 5 pies, tenue +5 pies).", { tags: ["utility"] }),
  h("crackerNut", "Nuez detonante", "Cracker Nut", "forest", "common", 1, false, "1d8 cargas. Acción: arroja a 30 pies para crear un chasquido audible hasta a 100 pies.", { charges: "1d8", tags: ["utility"] }),
  h("tailorsGamble", "Capricho del sastre", "Tailor's Gamble", "forest", "common", 1, true, "Tiñe permanentemente tela o cabello (hasta 3 pies²) de un color aleatorio (1d8).", { tags: ["utility"] }),
  h("deadwood", "Madera muerta", "Deadwood", "forest", "common", 1, true, "Té calmante: mantiene tus emociones en calma durante 8 h (salvo efectos mágicos).", { tags: ["social"] }),
  h("fabricLeaf", "Hoja textil", "Fabric Leaf", "forest", "common", 1, false, "1d4 pies² de hojas suaves e imputrescibles equivalentes al algodón al coserse.", { tags: ["utility"] }),
  h("knockWood", "Toca madera", "Knock Wood", "forest", "common", 1, false, "1 uso. Reacción: al tener desventaja en una tirada, la realizas normal.", { tags: ["luck"] }),
  h("treantSeed", "Semilla de ent", "Treant Seed", "forest", "rare", 1000, true, "Te transforma en un Ent (Monster Manual) durante 4 h o hasta llegar a 0 PG.", { tags: ["magic", "combat"] }),
  h("keepsakeDaisy", "Margarita recuerdo", "Keepsake Daisy", "forest", "rare", 500, false, "Dividida en dos mitades: acción para teletransportarte al espacio de la otra mitad en el mismo plano.", { tags: ["magic", "travel"] }),
  h("goldenTruffle", "Trufa dorada", "Golden Truffle", "forest", "rare", 200, true, "1d6 cargas. Durante 4 h tu máximo de PG y PG actuales aumentan en el doble de tu nivel.", { charges: "1d6", tags: ["healing"] }),
  h("sharpeyeTwig", "Ramita vista aguda", "Sharpeye Twig", "forest", "rare", 100, false, "Acción adicional (hasta 1 min): al masticarla ignoras la desventaja por alcance largo en ataques a distancia.", { tags: ["weapon"] }),
  h("dryadsSecret", "Secreto de la dríade", "Dryad's Secret", "forest", "rare", 50, true, "Durante 4 h tienes ventaja en Carisma (Persuasión) para convencer a humanoides de confiar en ti.", { tags: ["social"] }),
  h("soldiersDuty", "Deber del soldado", "Soldier's Duty", "forest", "rare", 20, false, "Acción: aplastada bajo la nariz de una criatura a 0 PG a 5 pies, le hace recuperar 1 PG.", { tags: ["healing"] }),
  h("elvenLeaf", "Hoja élfica", "Elven Leaf", "forest", "rare", 10, true, "Durante 4 h tienes ventaja en pruebas y salvaciones para resistir la condición Asustado.", { tags: ["defense"] }),
  h("sylvanBandage", "Vendaje silvano", "Sylvan Bandage", "forest", "rare", 10, true, "Usado en un descanso corto: recuperas todos los Dados de Golpe gastados durante ese descanso.", { tags: ["healing"] }),
  h("nightflameSeed", "Semilla llama nocturna", "Nightflame Seed", "forest", "rare", 10, false, "Arrojada a una hoguera: la vuelve azul sin humo (luz tenue 5 pies; desventaja en Percepción para verla).", { tags: ["stealth", "utility"] }),
  h("toadSkinShrub", "Arbusto piel de sapo", "Toad Skin Shrub", "forest", "rare", 20, false, "Acción: salv. CON CD 15 o Envenenado 1 h; exudado tóxico 1 h que obliga a CON CD 15 al tocarte o golpearte.", { tags: ["defense"] }),
  h("speedApple", "Manzana veloz", "Speed Apple", "forest", "rare", 50, true, "Durante 4 h tu velocidad aumenta en +10 pies e ignoras terreno difícil.", { tags: ["travel"] }),
  h("mordenkainensMint", "Menta de Mordenkainen", "Mordenkainen's Mint", "forest", "rare", 100, false, "Acción adicional (hasta 10 min seguidos): ventaja en salvaciones de CON para mantener concentración.", { tags: ["magic"] }),
  h("peacekeepersLily", "Lirio pacificador", "Peacekeeper's Lily", "forest", "rare", 200, true, "Cubre 1 arma/10 municiones perf./cort. (1 h): salv. CON CD 15 o Envenenado (SAB CD 15 para poder dañar).", { tags: ["weapon"] }),
  h("feysFear", "Terror feérico", "Fey's Fear", "forest", "rare", 500, false, "Daga. Si la dejas clavada al impactar, el objetivo no puede teletransportarse ni viajar entre planos hasta extraerla.", { tags: ["weapon", "control"] }),
  h("steelwoodSap", "Savia de acero", "Steelwood Sap", "forest", "rare", 1000, true, "4 h: CA natural 18, ningún impacto supera 1/4 de tus PG máx., y resistencia a daño contundente/perforante/cortante no mágico.", { tags: ["armor", "defense"] }),

  // ── GRASSLAND (6 comunes + 15 raras) ──
  h("shunflower", "Girasol sombrío", "Shunflower", "grassland", "common", 1, false, "Quien lleve esta flor encima tiene desventaja en pruebas de Carisma.", { tags: ["social"] }),
  h("musicalFruit", "Fruta musical", "Musical Fruit", "grassland", "common", 1, false, "Acción: durante 1 h tienes ventaja en Carisma (Interpretación) al cantar o tocar instrumentos.", { tags: ["social"] }),
  h("soapGrass", "Hierba jabonosa", "Soap Grass", "grassland", "common", 1, false, "10 min frotando: te limpia por completo de suciedad y barro.", { tags: ["utility"] }),
  h("birdSeed", "Semilla ave", "Bird Seed", "grassland", "common", 1, false, "1d4 cargas. Acción: las semillas se transforman en una bandada de pájaros mágicos que vuelan 1 min.", { charges: "1d4", tags: ["utility"] }),
  h("courtersPerfume", "Perfume del galán", "Courter's Perfume", "grassland", "common", 1, true, "Durante 4 h cualquier criatura que te huela percibe su aroma favorito.", { tags: ["social"] }),
  h("shepherdsSoap", "Jabón del pastor", "Shepherd's Soap", "grassland", "common", 1, true, "Durante 4 h tienes ventaja en Trato con Animales (SAB) con animales a 30 pies.", { tags: ["social"] }),
  h("spectrumRose", "Rosa espectro", "Spectrum Rose", "grassland", "rare", 1000, true, "Durante 4 h eres competente en todas las salvaciones (o doblas el bonificador si ya lo eras).", { tags: ["defense"] }),
  h("blightedPollen", "Polen marchito", "Blighted Pollen", "grassland", "rare", 500, false, "1d4 cargas. Acción (5 pies): salv. CON CD 16 o Envenenado 10 min con reacción alérgica grave (1d6).", { charges: "1d4", tags: ["weapon"] }),
  h("crackleBark", "Corteza chispeante", "Crackle Bark", "grassland", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño de relámpago al primer impacto por turno.", { tags: ["weapon"] }),
  h("wizardsFriend", "Amiga del mago", "Wizard's Friend", "grassland", "rare", 100, false, "1 h de molido: tinta púrpura que sustituye hasta 100 po de componentes al copiar conjuros en el libro.", { tags: ["magic"] }),
  h("heartstopperWeed", "Hierba calma-corazón", "Heartstopper Weed", "grassland", "rare", 50, true, "Durante 1 h no puedes ganar ni ventaja ni desventaja en ninguna tirada.", { tags: ["combat"] }),
  h("numbingBush", "Arbusto adormecedor", "Numbing Bush", "grassland", "rare", 20, false, "Acción (1 h): ganas 8 PG temporales al inicio de cada turno, pero tienes desventaja en pruebas y salvaciones de DES.", { tags: ["defense"] }),
  h("boomMaize", "Maíz explosivo", "Boom Maize", "grassland", "rare", 10, false, "6 cargas. Arrojado a 20 pies: salv. FUE CD 10 (+2 por carga extra) o empujado 5 pies.", { charges: "6", tags: ["weapon"] }),
  h("brambleRice", "Arroz zarza", "Bramble Rice", "grassland", "rare", 5, false, "1d4 cargas. Cubre cuadro de 5 pies (abrojos): salv. DES CD 15 o para, sufre 1 perforante y -10 pies velocidad.", { charges: "1d4", tags: ["control"] }),
  h("trackersLeaf", "Hoja del rastreador", "Tracker's Leaf", "grassland", "rare", 10, false, "Acción: ventaja en Percepción (SAB) basada en el olfato durante 10 minutos.", { tags: ["travel"] }),
  h("stencblossom", "Flor hedionda", "Stenchblossom", "grassland", "rare", 20, false, "Acción (10 min): olor nauseabundo a 5 pies (CON CD 12 o ataques con desventaja y ventaja contra ellos).", { tags: ["control"] }),
  h("whisperPuff", "Copo susurro", "Whisper Puff", "grassland", "rare", 50, false, "1d8 cargas. Acción adicional: lanzas tu siguiente conjuro con componente verbal sin hacer ruido audible.", { charges: "1d8", tags: ["magic", "stealth"] }),
  h("touchGrass", "Hierba de toque", "Touch Grass", "grassland", "rare", 100, false, "Almacena 1 conjuro de alcance «Toque» (10 min) y permite arrojarlo como ataque a 20 pies.", { tags: ["magic"] }),
  h("grounderSeed", "Semilla aislante", "Grounder Seed", "grassland", "rare", 200, true, "Resistencia al daño de relámpago durante 4 horas.", { tags: ["defense"] }),
  h("twiceBlessedClover", "Trébol doblemente bendito", "Twice-Blessed Clover", "grassland", "rare", 500, false, "1 uso. Acción adicional: ventaja en todos los ataques, pruebas y salvaciones hasta tu siguiente turno.", { tags: ["luck"] }),
  h("peonyOfPower", "Peonía de poder", "Peony of Power", "grassland", "rare", 1000, false, "Acción: durante 10 min todo conjuro que gastes cuenta como lanzado 1 nivel de espacio superior.", { tags: ["magic"] }),

  // ── MOUNTAIN (6 comunes + 15 raras) ──
  h("fiendsChili", "Chile infernal", "Fiend's Chili", "mountain", "common", 1, true, "Durante 8 h tu piel se vuelve rojo brillante y exhalas vapor continuamente (cosmético).", { tags: ["utility"] }),
  h("killerTomato", "Tomate crítico", "Killer Tomato", "mountain", "common", 1, false, "1 uso. Si alguien falla Interpretación a 30 pies (o lanzan burla/risa sobre ti y superas), vuela y se estrella en su cara.", { tags: ["utility"] }),
  h("dwarfsBane", "Perdición del enano", "Dwarf's Bane", "mountain", "common", 1, false, "Purifica hasta 5 galones de líquido envenenado o alcohólico convirtiéndolo en agua potable.", { tags: ["water", "survival"] }),
  h("repellentLemon", "Limón repelente", "Repellent Lemon", "mountain", "common", 1, true, "4 h: bestias (INT < 4) que puedan olerte deben superar SAB CD 10 al inicio de su turno o no pueden acercarse.", { tags: ["defense"] }),
  h("sentryBush", "Arbusto centinela", "Sentry Bush", "mountain", "common", 1, true, "Te da los beneficios de 8 h de sueño sin dormir (aún requieres descanso ligero de 8 h para descanso largo).", { tags: ["camp", "travel"] }),
  h("aloyleaf", "Hoja aleación", "Aloyleaf", "mountain", "common", 1, false, "1d6 pies² de hojas ligeras pero tan duras como el acero e imputrescibles.", { tags: ["utility"] }),
  h("heavensChance", "Azar del cielo", "Heaven's Chance", "mountain", "rare", 1000, true, "Al sacar el valor máximo en un dado de daño, vuelves a tirarlo y sumas el resultado (sin límite en cadena).", { tags: ["combat"] }),
  h("rushChili", "Chile relámpago", "Rush Chili", "mountain", "rare", 500, true, "Durante 1 hora puedes realizar hasta 2 reacciones por asalto.", { tags: ["combat"] }),
  h("echoWood", "Madera eco", "Echo Wood", "mountain", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño de trueno al primer impacto por turno.", { tags: ["weapon"] }),
  h("platinumStar", "Estrella platino", "Platinum Star", "mountain", "rare", 100, true, "Hasta 6 criaturas simultáneas ganan Inspiración durante 8 horas.", { tags: ["social", "luck"] }),
  h("basiliskTongue", "Lengua de basilisco", "Basilisk Tongues", "mountain", "rare", 50, true, "Cubre 1 arma/10 municiones (10 min): salv. CON CD 12 o avanza fases hacia Petrificado.", { tags: ["weapon"] }),
  h("vampiresFang", "Colmillo de vampiro", "Vampire's Fang", "mountain", "rare", 20, false, "1d8 cargas. Reacción al morir criatura con sangre a 5 pies: ganas PG temporales iguales a su VD (mín. 1).", { charges: "1d8", tags: ["defense"] }),
  h("mountainHeartGinseng", "Ginseng corazón de montaña", "Mountain Heart Ginseng", "mountain", "rare", 10, true, "Ventaja en salvaciones de Constitución durante 8 horas.", { tags: ["defense", "disease"] }),
  h("giantsSilk", "Seda de gigante", "Giant's Silk", "mountain", "rare", 5, false, "Equivale a 60 pies de cuerda: otorga ventaja en pruebas de FUE al empujar, tirar, levantar o trepar con ella.", { tags: ["travel"] }),
  h("fiendsgateWisteria", "Glicinia barrera infernal", "Fiendsgate Wisteria", "mountain", "rare", 10, false, "Traza una línea de 30 pies de pétalos: infernales que intenten cruzar hacen SAB CD 15 o su velocidad pasa a 0.", { tags: ["control"] }),
  h("everwortRoot", "Raíz eterna", "Everwort Root", "mountain", "rare", 20, false, "Acción: vertida en una poción, duplica permanentemente la duración de sus efectos.", { tags: ["magic"] }),
  h("ironleafThicket", "Matorral hoja de hierro", "Ironleaf Thicket", "mountain", "rare", 50, true, "Durante 4 h ganas un bonificador de +2 a la CA y tu piel toma un tono metálico.", { tags: ["armor"] }),
  h("oraclesLeaf", "Hoja del oráculo", "Oracle's Leaf", "mountain", "rare", 100, true, "4 h: reacción cuando seas objetivo de un ataque para imponer desventaja al atacante.", { tags: ["defense"] }),
  h("rumbleCotton", "Algodón sordo", "Rumble Cotton", "mountain", "rare", 200, true, "Resistencia al daño de trueno durante 4 horas.", { tags: ["defense"] }),
  h("kiRinsBounty", "Dádiva del ki-rin", "Ki-Rin's Bounty", "mountain", "rare", 500, true, "Durante 4 h cualquier dado que te cure PG obtiene automáticamente su valor máximo.", { tags: ["healing"] }),
  h("shiftersJasmine", "Jazmín cambiante", "Shifter's Jasmine", "mountain", "rare", 1000, true, "Cambia permanentemente tu apariencia física a otra forma humanoide realista (mantiene estadísticas).", { tags: ["utility"] }),

  // ── SWAMP (6 comunes + 15 raras) ──
  h("odourBegonia", "Begonia inodora", "Odour Begonia", "swamp", "common", 1, false, "Anula por completo tu sentido del olfato durante 4 horas (inmune a hedores nauseabundos).", { tags: ["utility"] }),
  h("huntersMud", "Barro del cazador", "Hunter's Mud", "swamp", "common", 1, true, "Durante 8 h no emites ningún olor corporal y neutralizas cualquier aroma que se te adhiera.", { tags: ["stealth"] }),
  h("sillypad", "Nenúfar bufón", "Sillypad", "swamp", "common", 1, false, "Acción: transformación cómica inofensiva (1d6) durante 4 h o hasta Restablecimiento menor.", { tags: ["utility"] }),
  h("fanana", "Fanana", "Fanana", "swamp", "common", 1, false, "1d6 cargas. Acción: ráfaga de viento de 5 pies de ancho × 5 pies/carga (apaga llamas, tira objetos ligeros).", { charges: "1d6", tags: ["utility"] }),
  h("chefsTrick", "Truco del chef", "Chef's Trick", "swamp", "common", 1, false, "Acción: hace que cualquier comida o bebida sepa exactamente al sabor que imagines (Percepción CD 20).", { tags: ["utility"] }),
  h("trollsSnot", "Moco de trol", "Troll's Snot", "swamp", "common", 1, true, "8 h: ventaja en Atletismo (FUE) para trepar o apresar y no puedes ser desarmado involuntariamente.", { tags: ["combat", "travel"] }),
  h("mudBane", "Azote del fango", "Mud Bane", "swamp", "rare", 1000, true, "1d3 cargas. Cubre 1 arma/10 municiones (10 min): CON CD 18 o Envenenado 1 min (por 5+, Incapacitado por convulsiones).", { charges: "1d3", tags: ["weapon"] }),
  h("lotusOfTheRavenQueen", "Loto de la Reina Cuervo", "Lotus of the Raven Queen", "swamp", "rare", 500, true, "Durante 24 h, si fallas una salvación contra muerte, puedes gastar 1 Dado de Golpe para anular el fallo.", { tags: ["healing", "defense"] }),
  h("corpseHands", "Manos de cadáver", "Corpse Hands", "swamp", "rare", 200, true, "Cubre 1 arma/10 municiones (1 h): mágico y +1d8 daño necrótico al primer impacto por turno.", { tags: ["weapon"] }),
  h("maidenMoss", "Musgo de doncella", "Maiden Moss", "swamp", "rare", 100, true, "Mezclado con 1 vial de sangre (24 h): criaturas de ese tipo con INT ≤ 5 deben superar SAB CD 15 para acercarse a 5 pies.", { tags: ["defense", "camp"] }),
  h("lucidityLavender", "Lavanda lúcida", "Lucidity Lavender", "swamp", "rare", 50, true, "4 h: ves automáticamente la naturaleza real de las ilusiones y ventaja para detectar imitaciones vocales.", { tags: ["utility"] }),
  h("bansheeVine", "Vid banshee", "Banshee Vine", "swamp", "rare", 20, false, "Acción: al partirla, grito agudo en 30 pies; salv. CON CD 14 o Aturdido hasta el inicio de tu siguiente turno.", { tags: ["combat"] }),
  h("fairybedReed", "Junco lecho feérico", "Fairybed Reed", "swamp", "rare", 10, false, "10 min en tu armadura: ignoras cualquier desventaja en Sigilo (DES) impuesta por tu tipo de armadura.", { tags: ["armor", "stealth"] }),
  h("sorkRoot", "Raíz resbaladiza", "Sork Root", "swamp", "rare", 5, false, "Acción (hasta 5 min): desventaja a quienes intenten apresarte y sin penalización al escurrirte por espacios estrechos.", { tags: ["defense"] }),
  h("hagsHair", "Cabello de bruja", "Hag's Hair", "swamp", "rare", 10, true, "Inmunidad a enfermedades durante 24 h y detiene la progresión y síntomas de enfermedades actuales.", { tags: ["disease", "healing"] }),
  h("lichLichen", "Liquen de liche", "Lich Lichen", "swamp", "rare", 20, true, "Los no muertos tienen desventaja en pruebas de Percepción (SAB) para detectarte.", { tags: ["stealth"] }),
  h("gluebell", "Campana pegamento", "Gluebell", "swamp", "rare", 50, false, "1d4 onzas de adhesivo permanente (1 min en fraguar; solo lo rompe disolver universal, aceite etéreo o disipar magia).", { charges: "1d4", tags: ["utility"] }),
  h("prepyrus", "Prepiro", "Prepyrus", "swamp", "rare", 100, false, "1 uso. Durante un descanso corto puedes cambiar tu lista de conjuros preparados (respetando el tiempo normal).", { tags: ["magic"] }),
  h("graveRoot", "Raíz de tumba", "Grave Root", "swamp", "rare", 200, true, "Resistencia al daño necrótico durante 4 horas.", { tags: ["defense"] }),
  h("ghostLeaf", "Hoja espectral", "Ghost Leaf", "swamp", "rare", 500, true, "Durante 1 h al moverte eres incorpóreo (atraviesas criaturas y objetos sólidos como terreno difícil).", { tags: ["travel", "stealth"] }),
  h("naturesCurse", "Maldición de la naturaleza", "Nature's Curse", "swamp", "rare", 1000, true, "1d3 cargas. Cubre 1 arma/10 municiones (10 min): CON CD 18 o Envenenado 1 min (desventaja en salvaciones, velocidad a la mitad, rompe concentración).", { charges: "1d3", tags: ["weapon"] }),
  // ── PLANTS AND FUNGI OF THE REALMS (30 hierbas y hongos adaptados) ──
  h("silverleaf", "Hoja de plata", "Silverleaf", "forest", "rare", 300, true, "Polvo (300 po): repele licántropos a 30 pies; salv. CON CD 15 o Incapacitado 1d4 min.", { tags: ["defense", "barovia"], img: "icons/svg/aura.svg" }),
  h("specterflower", "Flor espectral", "Specterflower", "forest", "rare", 500, true, "Aceite fantasmagórico (500 po): un arma inflige daño completo a criaturas incorpóreas hasta fallar un ataque.", { tags: ["weapon", "barovia"], img: "icons/svg/aura.svg" }),
  h("bloodrootRealms", "Raíz de sangre", "Bloodroot", "forest", "rare", 1000, true, "Vivos: salv. CON CD 15 o Paralizado 1 asalto, luego +2 salv. CON 1d4 h. Vampiros: ventaja en pruebas de CAR 1d4 h (Furia al oler sangre).", { tags: ["utility", "barovia"], img: "icons/svg/blood.svg" }),
  h("grimFlowers", "Flores sombrías", "Grim Flowers", "grassland", "common", 2, false, "Llamadas «trompetas de la muerte». Brotan en tumbas y campos de batalla con hedor a cadáver; útiles en alquimia funeraria y engaño.", { tags: ["utility", "barovia"], img: "icons/svg/skull.svg" }),
  h("gravefist", "Puño de tumba", "Gravefist", "cave", "common", 5, false, "Hongo pálido con forma de mano esquelética que crece en sótanos y criptas; indicador de aire viciado y base para ungüentos necróticos.", { tags: ["utility", "barovia"], img: "icons/svg/bones.svg" }),
  h("darkberry", "Baya oscura", "Darkberry", "forest", "rare", 5, false, "Al aplastar una baya (5 po) genera oscuridad mágica en 5 pies durante 1d6 asaltos.", { tags: ["stealth", "control", "barovia"], img: "icons/svg/blind.svg" }),
  h("twilightBirch", "Abedul del crepúsculo", "Twilight Birch", "forest", "rare", 100, true, "Madera (100 po/lb): una vez por descanso largo de noche, lanza un conjuro de Muerte o Engaño 1 nivel más alto.", { tags: ["magic", "barovia"], img: "icons/svg/aura.svg" }),
  h("darmanzarStalk", "Tallo de Darmanzar", "Darmanzar Stalk", "forest", "rare", 10, false, "10 po/planta. Disuade a no muertos en un radio de 30 pies (salv. SAB CD 8 para acercarse).", { tags: ["defense", "camp", "barovia"], img: "icons/svg/skull.svg" }),
  h("corpsebomb", "Bomba de cadáver", "Corpsebomb", "cave", "rare", 50, false, "Esporas en 40 pies: CON CD 10 acum. 1d6 perforante/h. Con fuego explota en 20 pies (3d6 fuego, DES CD 15 mitad).", { tags: ["weapon", "barovia"], img: "icons/svg/explosion.svg" }),
  h("fleshwort", "Hierba de carne", "Fleshwort", "grassland", "common", 10, true, "10 po/oz. Usada en un descanso corto, recupera +1d6 PG adicionales.", { tags: ["healing", "barovia"], img: "icons/svg/heal.svg" }),
  h("spiritMoss", "Musgo espiritual", "Spirit Moss", "swamp", "rare", 50, false, "Radio de 10 pies: DES CD 13 o apresado (FUE CD 11 para soltarse), 1d6+1 daño por esporas/asalto y desventaja en pruebas.", { tags: ["control", "barovia"], img: "icons/svg/acid.svg" }),
  h("crimsonLadies", "Damas carmesí", "Crimson Ladies", "grassland", "rare", 800, true, "Té (800 po): salv. CON CD 15 o cegado 1d4+2 h con visiones proféticas (ventaja en 1 tirada de habilidad al día siguiente).", { tags: ["magic", "barovia"], img: "icons/svg/blood.svg" }),
  h("rubyBlushrose", "Rosal rubor", "Ruby Blushrose", "grassland", "common", 50, false, "En 10 pies: CON CD 15 o desventaja en salv. CON/SAB 2d6 min. Perfume (50 po, 10 dosis): CON CD 11.", { tags: ["control", "barovia"], img: "icons/svg/aura.svg" }),
  h("weepingTrees", "Árbol llorón", "Weeping Trees", "forest", "common", 2, false, "Sus semillas otoñales suenan como personas llorando suavemente; componente apreciado para distracciones e ilusiones.", { tags: ["utility", "barovia"], img: "icons/svg/oak.svg" }),
  h("mallowTea", "Té de malva", "Mallow Tea", "grassland", "rare", 50, true, "Té (50 po): ventaja en tiradas de salvación contra control mental o posesión hasta el siguiente descanso corto.", { tags: ["defense", "barovia"], img: "icons/svg/aura.svg" }),
  h("fairyBells", "Campanillas feéricas", "Fairy Bells", "forest", "common", 2, false, "2 po/flor. Los infernales deben superar una salvación de SAB CD 10 para acercarse a 10 pies.", { tags: ["defense", "camp", "barovia"], img: "icons/svg/shield.svg" }),
  h("bloodstaunch", "Hierba de sangre", "Bloodstaunch", "desert", "rare", 10, true, "10 po/planta. Otorga 1 PG y permite realizar una nueva tirada de salvación contra sangrado.", { tags: ["healing", "barovia"], img: "icons/svg/heal.svg" }),
  h("dathlilPetals", "Pétalos de dathlil", "Dathlil Petals", "grassland", "common", 5, true, "5 po/oz. Concede un bonificador +1 a las tiradas de salvación contra veneno durante 1 hora.", { tags: ["defense", "poison"], img: "icons/svg/oak.svg" }),
  h("devaTears", "Lágrimas de deva", "Deva Tears", "mountain", "rare", 30, true, "30 po/dosis. Cura 1d4+1 PG; dosis extra el mismo día exigen salv. CON CD 5+ o quedar inconsciente 2d4+1 h.", { tags: ["healing"], img: "icons/svg/heal.svg" }),
  h("goldenweb", "Telaraña dorada", "Goldenweb", "forest", "common", 5, true, "5 po/lb. Anticoagulante natural: +1 a pruebas de Medicina contra toxinas inyectadas.", { tags: ["healing", "poison"], img: "icons/svg/heal.svg" }),
  h("redrootPaste", "Pasta de raíz roja", "Redroot Paste", "forest", "common", 30, true, "30 po/dosis. Recupera +1d4 PG en un descanso corto; ingerirla cruda exige salv. CON CD 15 o náuseas.", { tags: ["healing"], img: "icons/svg/heal.svg" }),
  h("allathorneTea", "Té de allathorne", "Allathorne Tea", "arctic", "rare", 50, true, "50 po/dosis. +1 a las tiradas de salvación contra frío y daño de frío durante 1 hora.", { tags: ["defense"], img: "icons/svg/ice-aura.svg" }),
  h("calithilWine", "Vino de calithil", "Calithil Wine", "mountain", "rare", 200, true, "200 po/botella. Ventaja en tiradas de salvación contra miedo hasta un descanso corto o largo.", { tags: ["defense"], img: "icons/svg/shield.svg" }),
  h("stonewortPaste", "Pasta de piedraflora", "Stonewort Paste", "grassland", "rare", 250, true, "250 po/dosis. +1 CA durante 2d6 min; más de 1 dosis al día impone -1 a pruebas y salvaciones de DES.", { tags: ["armor", "defense"], img: "icons/svg/shield.svg" }),
  h("spellbane", "Azote de conjuros", "Spellbane", "cave", "rare", 25, true, "25 po/hoja. Impide lanzar conjuros durante 3d4 h, pero otorga ventaja en salvaciones contra magia 3d4 h.", { tags: ["magic", "defense"], img: "icons/svg/shield.svg" }),
  h("aadarna", "Aadarna", "Aadarna", "swamp", "rare", 250, true, "250 po/dosis. Concede visión Astral durante 1 hora, pero quedas ciego respecto al Plano Material.", { tags: ["magic", "utility"], img: "icons/svg/eye.svg" }),
  h("guklullaPaste", "Pasta de guklulla", "Guklulla Paste", "swamp", "common", 30, true, "30 po/dosis. Cura 1d4 PG (+1d4 extra para orcos o semiorcos); 1 uso por descanso largo.", { tags: ["healing"], img: "icons/svg/heal.svg" }),
  h("blackrootPoison", "Veneno de raíz negra", "Blackroot Poison", "cave", "rare", 900, true, "900 po/dosis (herida). CON CD 13: 4d6 daño de veneno y Envenenado 1 h (por 5+, Paralizado 1d6 min).", { tags: ["weapon", "poison"], img: "icons/svg/poison.svg" }),
  h("dragonSand", "Arena de dragón", "Dragon Sand", "desert", "rare", 1000, true, "1.000 po/oz. Ácido 1d4/asalto durante 1 min y arde con llama verde el doble de duración.", { tags: ["weapon"], img: "icons/svg/fire.svg" }),
  h("jalapPoultice", "Cataplasma de jalapa", "Jalap Poultice", "swamp", "common", 50, true, "50 po/dosis. Permite realizar una tirada de salvación adicional contra veneno de serpiente.", { tags: ["healing", "poison"], img: "icons/svg/heal.svg" }),
  // ── THE BAROVIAN PLANT COMPANION (24 plantas exclusivas de Barovia) ──
  h("fangLeafedPine", "Pino hoja-colmillo", "Fang-leafed Pine", "forest", "common", 2, false, "Sus agujas afiladas hieren al trepar o rozarlo: salv. CON CD 10 o 2d4 daño perforante.", { tags: ["barovia", "hazard"], img: "icons/svg/daze.svg" }),
  h("darkMirrorweed", "Alga espejo oscura", "Dark Mirrorweed", "coast", "common", 1, false, "Alga lacustre enredadora: salv. DES CD 12 o quedar apresado (1 acción para soltarse).", { tags: ["barovia", "control"], img: "icons/svg/net.svg" }),
  h("coarseSplintervine", "Vid astilla áspera", "Coarse Splintervine", "swamp", "common", 1, false, "Espinas naranjas quebradizas: 1d4 daño perforante y prueba de Acrobacias CD 8 para retirarlas.", { tags: ["barovia", "hazard"], img: "icons/svg/acid.svg" }),
  h("clericsFreshgrass", "Hierba fresca del clérigo", "Cleric's Freshgrass", "swamp", "common", 15, true, "Seca y molida (con kit de alquimia) sirve para elaborar una Poción de curación.", { tags: ["barovia", "healing", "alchemy"], img: "icons/svg/heal.svg" }),
  h("wareratWeed", "Hierba de hombre-rata", "Warerat Weed", "forest", "common", 15, false, "Raíz con cola de rata: al exprimirla libera un veneno insípido e inodoro (2d4 daño de veneno).", { tags: ["barovia", "poison", "weapon"], img: "icons/svg/poison.svg" }),
  h("widowSpruce", "Abeto viudo", "Widow Spruce", "mountain", "common", 1, false, "Sus enormes piñas caen con frecuencia: salv. DES CD 10 o 2d6 daño contundente.", { tags: ["barovia", "hazard"], img: "icons/svg/falling.svg" }),
  h("dudikova", "Dudikova", "Dudikova", "coast", "common", 5, true, "Al comerla exige salv. CON CD 17 o caer inmediatamente en un descanso largo.", { tags: ["barovia", "control"], img: "icons/svg/sleep.svg" }),
  h("zarovichGrass", "Hierba de Zarovich", "Zarovich Grass", "grassland", "common", 1, false, "Espigas con púas finas: al atravesarla, salv. CON CD 10 o 1d6 daño perforante.", { tags: ["barovia", "hazard"], img: "icons/svg/blood.svg" }),
  h("wolftail", "Cola de lobo", "Wolftail", "coast", "common", 5, false, "Como forro en ropa invernal otorga ventaja en todas las pruebas contra el clima frío.", { tags: ["barovia", "defense", "travel"], img: "icons/svg/ice-aura.svg" }),
  h("underbridgeCrista", "Crista bajo el puente", "Underbridge Crista", "coast", "common", 1, false, "Al comerla impone desventaja en pruebas de Sigilo hasta el siguiente descanso largo por su hedor.", { tags: ["barovia", "utility"], img: "icons/svg/skull.svg" }),
  h("heatberryBush", "Arbusto baya-calor", "Heatberry Bush", "mountain", "rare", 20, true, "Bayas naranjas dulces: otorgan resistencia al daño de frío durante 1 hora.", { tags: ["barovia", "defense"], img: "icons/svg/fire.svg" }),
  h("mageTea", "Té de mago", "Mage Tea", "mountain", "rare", 25, true, "Hervida en agua caliente crea un té dulce con el efecto de Purificar comida y bebida.", { tags: ["barovia", "utility", "healing"], img: "icons/svg/aura.svg" }),
  h("sunkenMaple", "Arce hundido", "Sunken Maple", "swamp", "rare", 50, true, "Su savia refinada crea un elixir que otorga +2 a pruebas de Carisma durante 2 horas.", { tags: ["barovia", "social", "alchemy"], img: "icons/svg/regen.svg" }),
  h("roeyenWort", "Hierba de Roeyen", "Roeyen Wort", "swamp", "rare", 30, true, "Su polen mezclado con sal y agua produce una Poción de visión en la oscuridad.", { tags: ["barovia", "utility", "alchemy"], img: "icons/svg/eye.svg" }),
  h("witchButton", "Botón de bruja", "Witch Button", "swamp", "rare", 50, false, "El líquido venenoso de su interior permite destilar una Poción de veneno.", { tags: ["barovia", "poison", "alchemy"], img: "icons/svg/poison.svg" }),
  h("vayaGrass", "Hierba de Vaya", "Vaya Grass", "grassland", "rare", 40, true, "Masticarla otorga ventaja en pruebas de Inteligencia durante 1 minuto.", { tags: ["barovia", "utility"], img: "icons/svg/shield.svg" }),
  h("barovulas", "Baróvulas (hongo esclavo)", "Barovulas (Thrall Fungus)", "forest", "rare", 15, false, "Brota de cadáveres: al interactuar exige salv. CON CD 8 o inhalar esporas (2d4 daño de veneno).", { tags: ["barovia", "poison", "hazard"], img: "icons/svg/skull.svg" }),
  h("daylightEmpathus", "Empatus de la luz del día", "Daylight Empathus", "forest", "rare", 75, true, "Sus hojas secas y molidas permiten elaborar una Poción de leer mentes.", { tags: ["barovia", "magic", "alchemy"], img: "icons/svg/sun.svg" }),
  h("dragonsBreathBarovia", "Aliento de dragón (baroviano)", "Dragon's Breath", "mountain", "rare", 50, true, "Sus flores azules se refinan en un descanso largo en una Poción de resistencia al frío.", { tags: ["barovia", "defense", "alchemy"], img: "icons/svg/ice-aura.svg" }),
  h("gravelsCompanion", "Compañero de grava", "Gravel's Companion", "mountain", "rare", 50, true, "Musgo negro de camino: destilado en poción aumenta la velocidad en +10 pies durante 24 h.", { tags: ["barovia", "travel", "alchemy"], img: "icons/svg/wing.svg" }),
  h("vespertilioAmare", "Vespertilio amare", "Vespertilio Amare", "forest", "rare", 25, false, "Flor tóxica: al comerla, salv. CON CD 10 o 3d6 daño de veneno (superar: vomita sin daño).", { tags: ["barovia", "poison"], img: "icons/svg/poison.svg" }),
  h("apparativeBlossom", "Flor aparativa", "Apparative Blossom", "forest", "rare", 40, true, "Al comerla exige salv. CON CD 10: si supera, ve lo invisible durante 1 minuto (fallo: la vomita).", { tags: ["barovia", "utility", "magic"], img: "icons/svg/eye.svg" }),
  h("blisteringMistwhip", "Látigo de niebla abrasadora", "Blistering Mistwhip", "coast", "rare", 20, false, "Al tocarla exige salv. CON CD 13 o sufrir un sarpullido agudo que impide tomar acciones 1 min.", { tags: ["barovia", "control", "hazard"], img: "icons/svg/explosion.svg" }),
  h("faeRingMushroom", "Seta círculo feérico", "Fae Ring Mushroom", "forest", "rare", 100, true, "En el centro del anillo: Naturaleza CD 14 para recibir 1d4 bendiciones (quitar maldición/enfermedad, poción, Mending o +1 SAB).", { tags: ["barovia", "magic", "healing"], img: "icons/svg/shield.svg" }),
  // ── A BOTANICAL GUIDE TO BAROVIA (25 plantas exclusivas de Barovia) ──
  // Comunes (12)
  h("bonebriarBush", "Arbusto espinahueso", "Bonebriar Bush", "forest", "common", 2, false, "Zarzas pálidas como hueso (CA 15); obstáculo natural y material de construcción equivalente al hueso.", { tags: ["barovia", "hazard"], img: "icons/svg/bones.svg" }),
  h("foolsMoss", "Musgo del bufón", "Fool's Moss", "forest", "common", 1, false, "Crece siempre hacia el castillo Ravenloft: Supervivencia CD 12 para no perder el rumbo (ventaja con brújula).", { tags: ["barovia", "travel"], img: "icons/svg/oak.svg" }),
  h("klob", "Klob", "Klob", "forest", "common", 2, false, "Al sacudirlo caen frutos con púas (1 perforante). Cocido sirve para licor fuerte; 4 nueces = suerte, 7 = mal augurio.", { tags: ["barovia", "utility"], img: "icons/svg/poison.svg" }),
  h("maidensTears", "Lágrimas de doncella", "Maiden's Tears", "grassland", "common", 5, false, "Bayas tóxicas: salv. CON CD 13 o Envenenado hasta descansar o recibir curación.", { tags: ["barovia", "poison"], img: "icons/svg/poison.svg" }),
  h("screamvine", "Vid gritona", "Screamvine", "forest", "common", 5, true, "Té espeso: ventaja en salvaciones contra enfermedad 8 h (cruda: 4 h). Grita al cortarla o quemarla.", { tags: ["barovia", "disease", "healing"], img: "icons/svg/aura.svg" }),
  h("shadowgrass", "Hierba sombría", "Shadowgrass", "forest", "common", 3, false, "Crece a 4 pies al lanzar un conjuro a 10 pies (media cobertura). Cuerda tejida: 4 PG, FUE CD 18 para romper.", { tags: ["barovia", "utility"], img: "icons/svg/net.svg" }),
  h("sunblotterThicket", "Matorral apagasoles", "Sunblotter Thicket", "forest", "common", 1, false, "Zarza parásita que bloquea la luz: zona muy oscura (sin visión en la oscuridad ni luz, cegado).", { tags: ["barovia", "hazard"], img: "icons/svg/blind.svg" }),
  h("woodcress", "Berro de bosque", "Woodcress", "forest", "common", 1, false, "Alimento común baroviano: al comerlo impone desventaja en salvaciones contra Hechizado durante 2 h.", { tags: ["barovia", "survival"], img: "icons/svg/oak.svg" }),
  h("fangleafWeed", "Hierba hoja-colmillo", "Fangleaf Weed", "grassland", "common", 5, false, "Flores secas para fumar que sueltan humo con forma de colmillos; agradable solo para quienes soportan la niebla.", { tags: ["barovia", "utility"], img: "icons/svg/aura.svg" }),
  h("tinderpetals", "Pétalos yesca", "Tinderpetals", "grassland", "common", 10, false, "Al entrar en su espacio: DES CD 12 o 1d4 fuego. Molidos crean polvo azul cegador (CON CD 10, 20 pies).", { tags: ["barovia", "weapon", "hazard"], img: "icons/svg/fire.svg" }),
  h("candlegrass", "Hierba vela", "Candlegrass", "swamp", "common", 1, false, "Junco totalmente comestible; bañado en cera o sebo arde como antorcha o luz tenue.", { tags: ["barovia", "survival", "utility"], img: "icons/svg/fire.svg" }),
  h("ghostOrchid", "Orquídea fantasma", "Ghost Orchid", "swamp", "common", 2, false, "Suelo esponjoso peligroso: terreno difícil y Supervivencia CD 14 para evitar hundirse en el fango.", { tags: ["barovia", "hazard"], img: "icons/svg/sun.svg" }),
  h("grubbon", "Grubbon", "Grubbon", "swamp", "common", 1, false, "Tubérculo gris amarronado comestible de textura arenosa y sabor amargo; habitual en guisos con cebolla.", { tags: ["barovia", "survival"], img: "icons/svg/oak.svg" }),
  h("wolfsbaneBg", "Acónito baroviano", "Wolfsbane", "mountain", "common", 50, true, "Tóxico mortal: salv. CON CD 16 o 4d12 veneno (mitad si supera). Folclore: fresca cura la licantropía el 1er día.", { tags: ["barovia", "poison", "healing"], img: "icons/svg/poison.svg" }),
  h("aivless", "Aivless", "Aivless", "grassland", "common", 5, true, "Té local: vivos con alma sufren CON CD 13 o 1d4 necrótico; no muertos recuperan 1d4 PG (1/día).", { tags: ["barovia", "healing", "hazard"], img: "icons/svg/skull.svg" }),
  h("ammaronna", "Ammaronna", "Ammaronna", "grassland", "common", 10, false, "Polvo carmesí cosmético usado por engendros vampíricos y nobles para ocultar la palidez (funciona como kit de disfraz).", { tags: ["barovia", "utility", "social"], img: "icons/svg/blood.svg" }),
  // Raras / Muy raras / Legendarias (9)
  h("barovianHeartwood", "Árbol corazón de Barovia", "Barovian Heartwood Tree", "forest", "rare", 1000, false, "Árbol único de los Poderes Oscuros: alberga en su centro la estaca legendaria Corazón de Barovia.", { tags: ["barovia", "magic", "legendary"], img: "icons/svg/shield.svg" }),
  h("blackthistleVines", "Enredaderas cardonegro", "Blackthistle Vines", "forest", "rare", 250, false, "Espinas mágicas venenosas de 10 pies; usadas por druidas locales o convertidas en látigo de cardonegro (+1d4 veneno).", { tags: ["barovia", "weapon", "poison"], img: "icons/svg/acid.svg" }),
  h("burnblister", "Ampolla ígnea", "Burnblister", "forest", "rare", 30, false, "Vainas con gas inflamable que estallan con fuego; a veces despierta como criatura planta (vuln. 3x al fuego).", { tags: ["barovia", "hazard"], img: "icons/svg/explosion.svg" }),
  h("daydreamerPeony", "Peonía ensoñadora", "Daydreamer Peony", "forest", "rare", 50, true, "Té alucinógeno: salv. SAB CD 14 (fallo: Envenenado 1 h; éxito: trance de 1 min viendo ecos recientes del lugar).", { tags: ["barovia", "magic", "utility"], img: "icons/svg/eye.svg" }),
  h("janusTree", "Árbol Jano", "Janus Tree", "forest", "rare", 500, false, "Árbol nudoso único cuyos troncos muestran rostros congelados de barovianos sin alma (vivos, muertos o por nacer).", { tags: ["barovia", "magic"], img: "icons/svg/skull.svg" }),
  h("morcantBurl", "Nudo de Morcant", "Morcant Burl", "forest", "rare", 500, false, "Madera mágica púrpura oriunda de la Floresta Temblorosa: armas y armaduras hechas con ella cuentan como +1.", { tags: ["barovia", "weapon", "armor"], img: "icons/svg/shield.svg" }),
  h("bluemoon", "Luna azul", "Bluemoon", "grassland", "rare", 25, false, "Flor mística de pétalos azulados que solo florece cuando una criatura muere cerca; amuleto de suerte vistani.", { tags: ["barovia", "utility"], img: "icons/svg/aura.svg" }),
  h("blushingDamsels", "Doncellas ruborizadas", "Blushing Damsels", "grassland", "rare", 300, true, "Pétalos efímeros que se destilan en veneno viscoso: salv. CON CD 13 o 6d6 daño de veneno (mitad si supera).", { tags: ["barovia", "poison", "weapon"], img: "icons/svg/poison.svg" }),
  h("eabrenkya", "Eabrenkya", "Eabrenkya", "grassland", "rare", 150, false, "Flor blanca predilecta de Sergei von Zarovich, purgada por Strahd; provoca reacciones impredecibles en el conde.", { tags: ["barovia", "utility"], img: "icons/svg/sun.svg" })
]);

export const HERBS_BY_ID = Object.freeze(Object.fromEntries(HAMUND_HERBS.map(x => [x.id, x])));

/** Tablas exactas del apéndice: 1d6 comunes y 2d8 (2–16) raras por bioma. */
export const HAMUND_TABLES = Object.freeze({
  arctic: {
    common: ["nofallLeaves", "iceVine", "coldBrush", "iceMint", "thawBud", "jingleBerries"],
    rare: [
      "icestoneTrunk", "magicMistletoe", "icicleMoss", "goldenPine", "glacierBranch",
      "aurilsHair", "blubberBulb", "yetiBrush", "rimemoss", "ashfreeBirch",
      "frozenFuel", "crystalFruit", "winterlightBloom", "pineconeOfCold", "everfrostRoot",
      "allathorneTea"
    ]
  },
  cave: {
    common: ["basilisksAppetiser", "soopaMushroom", "glowmoss", "compassRose", "mendersMold", "gargoylesLichen",
      "gravefist"
    ],
    rare: [
      "titansField", "hamundsHair", "sungi", "creepersFolly", "lolthsThorn",
      "silverRoot", "brighteyeCarrots", "flumphFungi", "buriedMoonlight", "sporecaster",
      "umbraTongue", "rustfern", "gloomsCloak", "stonecapMushrooms", "purpleWormBulb",
      "corpsebomb", "spellbane", "blackrootPoison"
    ]
  },
  coast: {
    common: ["marinersFriend", "seaSeeds", "liftwood", "pearvoyance", "parrotPoppy", "breezeNuts"],
    rare: [
      "sigilsMark", "abolethStalk", "jellyfishVine", "scholarsBrush", "krakenKelp",
      "glideWeed", "merrowTrap", "squirtwort", "finMoss", "drownersReach",
      "bubblemelon", "maridsTail", "seaSoap", "sailorsOmen", "barrierCoral"
    ]
  },
  desert: {
    common: ["mirageMelon", "nomadsTreasure", "fumbleweed", "yellPepper", "morticiansCactus", "snakeskinRoot"],
    rare: [
      "firemelon", "fireplumeFennel", "fireFlower", "stickyFig", "tlincalliThorn",
      "needlecloudCactus", "hoppingBean", "sandtrapPalm", "voloTree", "clericsCane",
      "rageroot", "interrogatorsBaton", "embergrass", "foolsCharm", "sandrainFlower",
      "bloodstaunch", "dragonSand"
    ]
  },
  forest: {
    common: ["candleRose", "crackerNut", "tailorsGamble", "deadwood", "fabricLeaf", "knockWood",
      "weepingTrees", "fairyBells", "goldenweb", "redrootPaste"
    ],
    rare: [
      "treantSeed", "keepsakeDaisy", "goldenTruffle", "sharpeyeTwig", "dryadsSecret",
      "soldiersDuty", "elvenLeaf", "sylvanBandage", "nightflameSeed", "toadSkinShrub",
      "speedApple", "mordenkainensMint", "peacekeepersLily", "feysFear", "steelwoodSap",
      "silverleaf", "specterflower", "bloodrootRealms", "darkberry", "twilightBirch", "darmanzarStalk"
    ]
  },
  grassland: {
    common: ["shunflower", "musicalFruit", "soapGrass", "birdSeed", "courtersPerfume", "shepherdsSoap",
      "grimFlowers", "fleshwort", "rubyBlushrose", "dathlilPetals"
    ],
    rare: [
      "spectrumRose", "blightedPollen", "crackleBark", "wizardsFriend", "heartstopperWeed",
      "numbingBush", "boomMaize", "brambleRice", "trackersLeaf", "stencblossom",
      "whisperPuff", "touchGrass", "grounderSeed", "twiceBlessedClover", "peonyOfPower",
      "crimsonLadies", "mallowTea", "stonewortPaste"
    ]
  },
  mountain: {
    common: ["fiendsChili", "killerTomato", "dwarfsBane", "repellentLemon", "sentryBush", "aloyleaf"],
    rare: [
      "heavensChance", "rushChili", "echoWood", "platinumStar", "basiliskTongue",
      "vampiresFang", "mountainHeartGinseng", "giantsSilk", "fiendsgateWisteria", "everwortRoot",
      "ironleafThicket", "oraclesLeaf", "rumbleCotton", "kiRinsBounty", "shiftersJasmine",
      "devaTears", "calithilWine"
    ]
  },
  swamp: {
    common: ["odourBegonia", "huntersMud", "sillypad", "fanana", "chefsTrick", "trollsSnot",
      "guklullaPaste", "jalapPoultice"
    ],
    rare: [
      "mudBane", "lotusOfTheRavenQueen", "corpseHands", "maidenMoss", "lucidityLavender",
      "bansheeVine", "fairybedReed", "sorkRoot", "hagsHair", "lichLichen",
      "gluebell", "prepyrus", "graveRoot", "ghostLeaf", "naturesCurse",
      "spiritMoss", "aadarna"
    ]
  },
  barovia: {
    common: [
      "deadwood", "blightedPollen", "corpseHands", "graveRoot", "ghostLeaf",
      "shunflower", "hagsHair", "heartstopperWeed", "candleRose", "gargoylesLichen",
      "grimFlowers", "gravefist", "fleshwort", "rubyBlushrose", "weepingTrees", "fairyBells",
      "fangLeafedPine", "darkMirrorweed", "coarseSplintervine", "clericsFreshgrass", "wareratWeed", "widowSpruce", "dudikova", "zarovichGrass", "wolftail", "underbridgeCrista",
      "bonebriarBush", "foolsMoss", "klob", "maidensTears", "screamvine", "shadowgrass", "sunblotterThicket", "woodcress", "fangleafWeed", "tinderpetals", "candlegrass", "ghostOrchid", "grubbon", "wolfsbaneBg", "aivless", "ammaronna"
    ],
    rare: [
      "vampiresFang", "lotusOfTheRavenQueen", "lichLichen", "bansheeVine", "gloomsCloak",
      "buriedMoonlight", "nightflameSeed", "spectrumRose", "morticiansCactus", "drownersReach",
      "whisperPuff", "naturesCurse", "umbraTongue", "everfrostRoot", "feysFear",
      "silverleaf", "specterflower", "bloodrootRealms", "darkberry", "twilightBirch", "darmanzarStalk", "corpsebomb", "spiritMoss", "crimsonLadies", "mallowTea", "bloodstaunch",
      "heatberryBush", "mageTea", "sunkenMaple", "roeyenWort", "witchButton", "vayaGrass", "barovulas", "daylightEmpathus", "dragonsBreathBarovia", "gravelsCompanion", "vespertilioAmare", "apparativeBlossom", "blisteringMistwhip", "faeRingMushroom",
      "barovianHeartwood", "blackthistleVines", "burnblister", "daydreamerPeony", "janusTree", "morcantBurl", "bluemoon", "blushingDamsels", "eabrenkya"
    ]
  }
});

/** Mapea las zonas de Herbolario y Alquimia a los biomas de Hamund. */
export function zoneToHerbBiomes(zone) {
  switch (zone) {
    case "barovia":
      return ["barovia"];
    case "coast":
    case "lake":
    case "river":
      return ["coast"];
    case "swamp":
      return ["swamp"];
    case "mountain":
    case "hill":
      return ["mountain"];
    case "grassland":
      return ["grassland"];
    case "wasteland":
      return ["desert"];
    case "ruins":
      return ["cave", "forest"];
    case "coastalJungle":
    case "jungle":
    case "deepJungle":
    default:
      return ["forest", "swamp"];
  }
}

export function herbRarityLabel(rarity) {
  return rarity === "rare" ? "uncommon" : "common";
}

const BIOME_ES = Object.freeze({
  arctic: "Ártico",
  cave: "Cuevas",
  coast: "Costa",
  desert: "Desierto",
  forest: "Bosque / Jungla",
  grassland: "Pradera",
  mountain: "Montaña",
  swamp: "Pantano"
});

const SAVE_HERBS = Object.freeze({
  frozenFuel: { ability: "dex", dc: 15 },
  pineconeOfCold: { ability: "con", dc: 15, dmg: "4d6", dmgType: "cold" },
  rustfern: { ability: "dex", dc: 14 },
  squirtwort: { ability: "dex", dc: 12 },
  barrierCoral: { ability: "wis", dc: 18 },
  fireplumeFennel: { ability: "dex", dc: 12, dmg: "2d6", dmgType: "fire" },
  needlecloudCactus: { ability: "dex", dc: 14, dmg: "1d6", dmgType: "piercing" },
  sandrainFlower: { ability: "con", dc: 17 },
  toadSkinShrub: { ability: "con", dc: 15 },
  blightedPollen: { ability: "con", dc: 16 },
  boomMaize: { ability: "str", dc: 10 },
  brambleRice: { ability: "dex", dc: 15, dmg: "1", dmgType: "piercing" },
  stencblossom: { ability: "con", dc: 12 },
  repellentLemon: { ability: "wis", dc: 10 },
  fiendsgateWisteria: { ability: "wis", dc: 15 },
  maidenMoss: { ability: "wis", dc: 15 },
  bansheeVine: { ability: "con", dc: 14 },
  silverleaf: { ability: "con", dc: 15 },
  bloodrootRealms: { ability: "con", dc: 15 },
  darmanzarStalk: { ability: "wis", dc: 8 },
  corpsebomb: { ability: "dex", dc: 15, dmg: "3d6", dmgType: "fire" },
  spiritMoss: { ability: "dex", dc: 13, dmg: "1d6+1", dmgType: "poison" },
  crimsonLadies: { ability: "con", dc: 15 },
  rubyBlushrose: { ability: "con", dc: 15 },
  fairyBells: { ability: "wis", dc: 10 },
  blackrootPoison: { ability: "con", dc: 13, dmg: "4d6", dmgType: "poison" },
  fangLeafedPine: { ability: "con", dc: 10, dmg: "2d4", dmgType: "piercing" },
  darkMirrorweed: { ability: "dex", dc: 12 },
  widowSpruce: { ability: "dex", dc: 10, dmg: "2d6", dmgType: "bludgeoning" },
  dudikova: { ability: "con", dc: 17 },
  zarovichGrass: { ability: "con", dc: 10, dmg: "1d6", dmgType: "piercing" },
  barovulas: { ability: "con", dc: 8, dmg: "2d4", dmgType: "poison" },
  vespertilioAmare: { ability: "con", dc: 10, dmg: "3d6", dmgType: "poison" },
  apparativeBlossom: { ability: "con", dc: 10 },
  blisteringMistwhip: { ability: "con", dc: 13 },
  maidensTears: { ability: "con", dc: 13 },
  tinderpetals: { ability: "dex", dc: 12, dmg: "1d4", dmgType: "fire" },
  wolfsbaneBg: { ability: "con", dc: 16, dmg: "4d12", dmgType: "poison" },
  aivless: { ability: "con", dc: 13, dmg: "1d4", dmgType: "necrotic" },
  daydreamerPeony: { ability: "wis", dc: 14 },
  blushingDamsels: { ability: "con", dc: 13, dmg: "6d6", dmgType: "poison" }
});

const CHECK_HERBS = Object.freeze({
  foolsMoss: { skill: "sur", dc: 12, name: "Orientarse (Supervivencia)" },
  ghostOrchid: { skill: "sur", dc: 14, name: "Evitar hundirse (Supervivencia)" }
});

const EXTRA_ACTIVITIES = Object.freeze({
  tinderpetals: {
    hyatinderdust001: {
      _id: "hyatinderdust001",
      type: "save",
      name: "Polvo yesca azul (cegar)",
      sort: 1,
      activation: { type: "action", value: 1, condition: "", override: false },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
      duration: { units: "round", value: 1, concentration: false, override: false },
      range: { units: "ft", value: 20, override: false },
      target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "creature" }, override: false, prompt: false },
      save: { ability: ["con"], dc: { calculation: "", formula: "10" } },
      damage: { onSave: "none", parts: [] }
    }
  },
  klob: {
    hyaklobspike0001: {
      _id: "hyaklobspike0001",
      type: "damage",
      name: "Sacudir frutos (púas)",
      sort: 1,
      activation: { type: "action", value: 1, condition: "", override: false },
      consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
      duration: { units: "inst", concentration: false, override: false },
      range: { units: "ft", value: 5, override: false },
      target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "creature" }, override: false, prompt: false },
      damage: { parts: [{ custom: { enabled: true, formula: "1" }, types: ["piercing"] }] }
    }
  }
});

const HEAL_HERBS = Object.freeze({
  fleshwort: { formula: "1d6" },
  bloodstaunch: { formula: "1" },
  devaTears: { formula: "1d4+1" },
  redrootPaste: { formula: "1d4" },
  guklullaPaste: { formula: "1d4" }
});

/** Selecciona un icono botánico temático verificado de Foundry según el tipo de hierba. */
export function herbIconFor(h) {
  if (h.img && !Object.values(ICONS).includes(h.img)) return h.img;
  const s = `${h.id} ${h.en}`.toLowerCase();
  if (/mushroom|fungi|mold|truffle/.test(s)) return "icons/svg/poison.svg";
  if (/cactus|thorn|fang/.test(s)) return "icons/svg/acid.svg";
  if (/flower|rose|bloom|poppy|lily|daisy|lotus|peony|jasmine|begonia|lavender|wisteria|blossom|sunflower|shunflower|star/.test(s)) {
    return "icons/svg/sun.svg";
  }
  if (/fern|frost|ice|winter|cold|glacier|snow/.test(s)) return "icons/svg/ice-aura.svg";
  return ICONS[h.env] || "icons/svg/oak.svg";
}

/** Construye los datos de ítem Foundry dnd5e 6.1+ para una hierba de Hamund (o su tintura). */
export function herbItemData(id, qty = 1, { charges = null, tincture = false, identified = true } = {}) {
  const h = HERBS_BY_ID[id];
  if (!h) return null;
  const maxUses = charges ?? (() => {
    if (!h.charges) return 1;
    const m = String(h.charges).trim().match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
    if (!m) return Math.max(1, Number(h.charges) || 1);
    return Math.max(1, Number(m[1]) * Number(m[2]) + (m[3] ? (m[3] === "-" ? -Number(m[4]) : Number(m[4])) : 0));
  })();
  const name = tincture ? `Tintura de ${h.name}` : h.name;
  const price = tincture ? h.price * 2 : h.price;
  const prepText = tincture
    ? "Tintura destilada (1 acción, sin preparación previa)."
    : h.prep
      ? "Requiere preparación (1 hora durante un descanso corto o largo con útiles de herborista)."
      : "Uso directo (sin preparación previa).";
  const chargesNote = !tincture && h.charges ? `<p><strong>Cargas iniciales:</strong> ${h.charges}</p>` : "";
  const full = HAMUND_DESCRIPTIONS[h.id];
  const loreHtml = full?.lore ? `<p>${full.lore}</p>` : "";
  const effHtml = full?.effect ? `<p><strong>Efecto:</strong> ${full.effect}</p>` : `<p>${h.summary}</p>`;
  const noteHtml = full?.note ? `<blockquote><p><em>${full.note}</em></p></blockquote>` : "";
  const biomeLabel = BIOME_ES[h.env] ?? h.env;

  const saveSpec = SAVE_HERBS[h.id];
  const healSpec = HEAL_HERBS[h.id];
  const checkSpec = CHECK_HERBS[h.id];
  const activity = saveSpec
    ? {
      _id: HERB_ACTIVITY_ID,
      type: "save",
      name: tincture ? "Beber / usar tintura" : "Usar hierba",
      sort: 0,
      activation: { type: h.prep && !tincture ? "hour" : "action", value: 1, condition: "", override: false },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
      duration: { units: "inst", concentration: false, override: false },
      range: { units: "self", override: false },
      target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "creature" }, override: false, prompt: false },
      save: { ability: [saveSpec.ability], dc: { calculation: "", formula: String(saveSpec.dc) } },
      damage: saveSpec.dmg
        ? { onSave: "half", parts: [{ custom: { enabled: true, formula: saveSpec.dmg }, types: [saveSpec.dmgType] }] }
        : { onSave: "none", parts: [] }
    }
    : healSpec
      ? {
        _id: HERB_ACTIVITY_ID,
        type: "heal",
        name: tincture ? "Beber tintura curativa" : "Usar hierba curativa",
        sort: 0,
        activation: { type: h.prep && !tincture ? "hour" : "action", value: 1, condition: "", override: false },
        consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
        duration: { units: "inst", concentration: false, override: false },
        range: { units: "self", override: false },
        target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false },
        healing: { custom: { enabled: true, formula: healSpec.formula }, types: ["healing"], scaling: { mode: "", formula: "" } }
      }
      : checkSpec
        ? {
          _id: HERB_ACTIVITY_ID,
          type: "check",
          name: checkSpec.name,
          sort: 0,
          activation: { type: "action", value: 1, condition: "", override: false },
          consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
          duration: { units: "inst", concentration: false, override: false },
          range: { units: "self", override: false },
          target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false },
          check: { associated: [checkSpec.skill], ability: "", dc: { calculation: "", formula: String(checkSpec.dc) } }
        }
        : {
          _id: HERB_ACTIVITY_ID,
          type: "utility",
          name: tincture ? "Beber tintura" : "Usar hierba",
          sort: 0,
          activation: { type: h.prep && !tincture ? "hour" : "action", value: 1, condition: "", override: false },
          consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
          duration: { units: "inst", concentration: false, override: false },
          range: { units: "self", override: false },
          target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false },
          roll: { formula: "", name: "", prompt: false, visible: false }
        };

  return {
    name,
    type: "consumable",
    img: tincture ? "icons/svg/regen.svg" : herbIconFor(h),
    system: {
      type: { value: tincture ? "potion" : "trinket" },
      identified: !!identified,
      ...(!identified ? {
        unidentified: {
          name: "Hierba desconocida",
          description: "<p>Planta silvestre recolectada en Chult. Aún no ha sido identificada.</p>"
        }
      } : {}),
      rarity: herbRarityLabel(h.rarity),
      quantity: qty,
      weight: { value: 0.25, units: "lb" },
      price: { value: price, denomination: "gp" },
      uses: { max: String(maxUses), spent: 0, autoDestroy: !h.charges || tincture, recovery: [] },
      description: {
        value: expCard({
          pills: [
            { text: tincture ? "Tintura alquímica" : "Hierba medicinal", kind: "type", icon: tincture ? "fa-solid fa-flask" : "fa-solid fa-leaf" },
            rarityPill(herbRarityLabel(h.rarity)),
            { text: biomeLabel, kind: "biome", icon: "fa-solid fa-seedling" },
            { text: maxUses > 1 ? `${maxUses} cargas` : "1 uso", kind: "uses", icon: "fa-solid fa-bolt" }
          ],
          lead: `${h.name} (${h.en})`,
          body: `${loreHtml}${effHtml}${chargesNote}`,
          rule: `<strong>Preparación:</strong> ${prepText}`,
          warn: noteHtml ? noteHtml.replace(/^<p>|<\/p>$/g, "") : "",
          source: `Hamund's Herbalism Handbook · Herbolario y Alquimia`
        })
      },
      activities: {
        [HERB_ACTIVITY_ID]: activity,
        ...(EXTRA_ACTIVITIES[h.id] || {})
      }
    },
    flags: { [MODULE_ID]: { hamundHerb: h.id, tincture: !!tincture } }
  };
}
