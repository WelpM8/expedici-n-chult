/**
 * Subtablas oficiales de encuentros de Tomb of Annihilation traducidas al español.
 * Se tiran automáticamente en las tarjetas del DM cuando el encuentro corresponde a
 * Exploradores, Exploradores muertos, Estatua de Ubtao o Plantas raras.
 */

const row = (lo, hi, text, extra = {}) => ({ range: [lo, hi], text, ...extra });

/** Situación del grupo de exploradores (1d6, `toaAppBExplorers`). */
export const EXPLORER_SITUATION_TABLE = Object.freeze({
  title: "Situación del grupo de exploradores",
  formula: "1d6",
  uuid: "Compendium.dnd-tomb-annihilation.tables.RollTable.toaAppBExplorers",
  results: [
    row(1, 2, "Los exploradores están perdidos y hambrientos."),
    row(3, 4, "Están en buena forma, pero son perseguidos activamente por tritones de fuego (firenewts), necrófagos, trasgos o grungs."),
    row(5, 5, "Están sanos y se dirigen hacia el punto de referencia más cercano con intención de explorarlo."),
    row(6, 6, "Están sanos y regresan a Puerto Nyanzaru para descansar y reponer suministros.")
  ]
});

/** Exploradores muertos (1d20, `dmgRanEncDeadExp`). */
export const DEAD_EXPLORERS_TABLE = Object.freeze({
  title: "Exploradores muertos",
  formula: "1d20",
  uuid: "Compendium.dnd-tomb-annihilation.tables.RollTable.dmgRanEncDeadExp",
  results: [
    row(1, 1, "El cadáver hinchado de un mediano, acribillado a flechitas y colgando de una liana. (Invadió terreno sagrado de los grungs y lo colgaron como advertencia.)"),
    row(2, 2, "Los huesos de un humanoide sin armadura, atados a un árbol con lianas. (Lo capturaron trasgos batiri, lo untaron en miel y lo dejaron para los insectos.)"),
    row(3, 3, "Los restos aplastados de una enana sin armadura, con señales de haber sido pisoteada por un dinosaurio en estampida."),
    row(4, 4, "Huesos roídos y chamuscados de un humanoide. (Fue asesinado y devorado por sus propios compañeros, hambrientos y delirantes.)"),
    row(5, 5, "El cuerpo destrozado de una semielfa, aparentemente apaleado hasta morir. (La dejaron caer desde gran altura los pterafolk.)"),
    row(6, 6, "Huesos esparcidos de un enano, despedazados antes de ser devorados. (Una manada de velocirraptores acabó con él.)"),
    row(7, 7, "El cadáver hinchado y amoratado de un elfo, muerto hace pocos días por la mordedura de una serpiente venenosa."),
    row(8, 8, "Un cadáver humano fresco metido dentro de un árbol hueco. (Unos girallones planean volver para devorarlo más tarde.)"),
    row(9, 9, "El esqueleto de un humanoide sentado en un taburete plegable de campaña, aferrando un cuchillo y un tenedor con sus manos óseas."),
    row(10, 10, "La cáscara reseca de un gnomo, envuelta en un capullo de telarañas de araña gigante."),
    row(11, 11, "El cuerpo de un humano… de cintura para arriba. Se arrastró bastante tras ser partido en dos por un tiranosaurio. (Un salvoconducto del Puño Llameante lo identifica como lord Onovan IV, de los Valles.)"),
    row(12, 12, "El esqueleto carbonizado de un elfo dentro del esqueleto carbonizado de una serpiente constrictora. (Ambos murieron por un conjuro de @UUID[Compendium.dnd5e.spells.Item.IyikgTEOTv701jgQ]{Relámpago}.)"),
    row(13, 13, "El cuerpo putrefacto de una rana gigante con la hoja de una espada corta asomando por la espalda. (Si se abre la rana, dentro está el cuerpo medio digerido de un mediano.)"),
    row(14, 14, "Un tabaxi tendido boca arriba en el suelo, con las extremidades y la cabeza cercenadas y cosidas burdamente en el orden equivocado."),
    row(15, 15, "Un semiorco empalado contra un árbol enorme por el cuerno roto de un triceratops."),
    row(16, 16, "Un gnomo ensartado sobre una hoguera apagada y demasiado asado, pero sin comer. (Hay armas y herramientas de trasgos esparcidas entre huellas de velocirraptor.)"),
    row(17, 17, "Un humanoide decapitado, colgado cabeza abajo de un árbol y atravesado simétricamente por seis lanzas de trasgos batiri. (Por las túnicas era un Mago Rojo; la cabeza no aparece.)"),
    row(18, 18, "Un elfo en equilibrio sobre una rama a 40 pies del suelo, con brazos y piernas colgando. (Una nota entre el cuerpo y la rama explica que subió huyendo de un alosaurio y murió demasiado aterrado para bajar.)"),
    row(19, 19, "Los restos mohosos de un humano con casco del Puño Llameante y las piernas rotas. (Sucumbió al aliento eufórico de un dragón feérico y cayó por un acantilado; un compañero intentó llevarlo a Fuerte Beluarian, pero murió en el camino.)"),
    row(20, 20, "Una enana con seis grandes agujeros atravesándole la armadura y el pecho. (Un estegosaurio la alcanzó de lleno con un coletazo.)")
  ]
});

/** Estatua de Ubtao (1d4, `toaStatueofUbtao`). */
export const STATUE_OF_UBTAO_TABLE = Object.freeze({
  title: "Estatua de Ubtao",
  formula: "1d4",
  uuid: "Compendium.dnd-tomb-annihilation.tables.RollTable.toaStatueofUbtao",
  results: [
    row(1, 1, "Hay un tesoro al pie de la estatua, dejado como tributo por alguna criatura de la jungla.", { treasure: true }),
    row(2, 2, "Cráneos de trasgo, grung y su-monster se apilan alrededor de la base de la estatua."),
    row(3, 3, "Un @UUID[Compendium.dnd5e.spells.Item.pB7XVYwdGNcUG935]{glifo custodiado} está inscrito en la estatua (Investigación CD 15 para verlo). Si alguien la toca, estalla en una esfera de 20 pies: salvación de Destreza CD 14 o 5d8 de daño de trueno (mitad si supera). El estruendo tiene un 75 % de probabilidades de atraer estiges o un trol cercanos."),
    row(4, 4, "La estatua tiene surcos grabados en el vientre formando un laberinto. Quien los estudie y supere Inteligencia CD 10 ve un camino claro y recibe el poder de lanzar @UUID[Compendium.dnd5e.spells.Item.cYI4RNNjI5GAmLhy]{Encontrar el camino} una vez como acción, sin componentes, recorriendo el surco con el dedo (hasta el próximo amanecer).")
  ]
});

/** Plantas raras (1d6, `toaRarePlants000`). */
export const RARE_PLANTS_TABLE = Object.freeze({
  title: "Plantas raras",
  formula: "1d6",
  uuid: "Compendium.dnd-tomb-annihilation.tables.RollTable.toaRarePlants000",
  results: [
    row(1, 1, "@UUID[Compendium.dnd-tomb-annihilation.items.Item.toafafDancingMon]{frutos del mono danzarín} creciendo en un árbol", { qty: "2d6" }),
    row(2, 2, "Arbusto menga con @UUID[Compendium.dnd-tomb-annihilation.items.Item.toafafMengaLeave]{onzas de hojas de menga}", { qty: "2d6" }),
    row(3, 3, "@UUID[Compendium.dnd-tomb-annihilation.items.Item.toafafRyathRoot0]{raíces ryath} creciendo en el suelo", { qty: "1d4" }),
    row(4, 4, "@UUID[Compendium.dnd-tomb-annihilation.items.Item.toafafSindaBerri]{bayas sinda} creciendo en un arbusto", { qty: "4d6" }),
    row(5, 5, "Árbol wukka con @UUID[Compendium.dnd-tomb-annihilation.items.Item.toafafWukkaNuts0]{nueces wukka}", { qty: "2d6" }),
    row(6, 6, "@UUID[Compendium.dnd-tomb-annihilation.items.Item.toafafZabou00000]{setas zabou} creciendo en un árbol muerto", { qty: "1d6" })
  ]
});

/** Botín / Treasure Drops (1d100, `dmgTreasureDrops`). */
export const TREASURE_DROPS_TABLE = Object.freeze({
  title: "Botín (Treasure Drops)",
  formula: "1d100",
  uuid: "Compendium.dnd-tomb-annihilation.tables.RollTable.dmgTreasureDrops",
  results: [
    row(1, 50, "Nada.", { empty: true }),
    row(51, 52, "Un mapa tosco dibujado en un trozo de piel de dinosaurio curtida, con una ruta a Puerto Nyanzaru y la ubicación de un lugar o guarida al azar (250 po)."),
    row(53, 54, "Una bolsita con gemas (10 po cada una).", { qty: "1d4" }),
    row(55, 56, "Un anillo de malaquita con incrustaciones de electro (50 po)."),
    row(57, 58, "Un vial vacío con tapón tallado en hueso de ala de aarakocra (5 po)."),
    row(59, 60, "Un @UUID[Compendium.dnd5e.items.Item.4MtQKPn9qMWCFjDA]{carcaj} podrido con @UUID[Compendium.dnd5e.items.Item.3c7JXOzsv55gqJS5]{flechas plateadas}.", { qty: "1d10" }),
    row(61, 62, "Una pepita de oro del tamaño del puño de un enano (50 po)."),
    row(63, 64, "Un vial tapado de @UUID[Compendium.dnd-tomb-annihilation.items.Item.toaSerpentVenom0]{veneno de serpiente}."),
    row(65, 66, "Una pipa de marfil grabada (25 po)."),
    row(67, 68, "Un estuche con bloques de incienso repelente de insectos.", { qty: "2d12" }),
    row(69, 70, "Una ficha de hierro con el símbolo de un triceratops (la insignia de la Sociedad Ytepka), que vale 50 po en Puerto Nyanzaru."),
    row(71, 72, "@UUID[Compendium.dnd5e.items.Item.nXWevqtV6p484N59]{Poción de amistad animal}."),
    row(73, 74, "Poción de vitalidad (Guía del DM)."),
    row(75, 76, "@UUID[Compendium.dnd5e.items.Item.9GSfMg0VOA2b4uFN]{Pergamino de conjuro} (elige un conjuro de nivel 1)."),
    row(77, 78, "Un vial tapado de @UUID[Compendium.dnd-tomb-annihilation.items.Item.toaWyvernPoison0]{veneno de guiverno}."),
    row(79, 80, "Un cuchillo de obsidiana (25 po)."),
    row(81, 82, "Un tubo de madera tapado con gemas (50 po cada una).", { qty: "1d4" }),
    row(83, 84, "Un pequeño orbe de ónice con patrones de laberinto tallados (75 po), utilizable como foco arcano o druídico."),
    row(85, 86, "Una máscara de trasgo batiri de madera pintada, engastada con nueve gemas (10 po cada una)."),
    row(87, 88, "Un @UUID[Compendium.dnd5e.items.Item.WCafDVKITxwnlf2x]{catalejo} (1.000 po)."),
    row(89, 90, "Un @UUID[Compendium.dnd5e.items.Item.qBydtUUIkv520DT7]{laúd} (35 po) con una cuerda rota."),
    row(91, 92, "Un juego de @UUID[Compendium.dnd5e.items.Item.woWZ1sO5IUVGzo58]{herramientas de ladrón} (25 po)."),
    row(93, 94, "Una @UUID[Compendium.dnd5e.items.Item.xwUWrV15s9jLnmfZ]{cerradura} excelente (50 po; Destreza CD 20 con herramientas de ladrón para forzarla; falta la llave)."),
    row(95, 96, "Tarro de ungüento de Keoghtom (Guía del DM)."),
    row(97, 98, "@UUID[Compendium.dnd5e.items.Item.t7GfyRp3dB3lqS9i]{Cuerno de estallido}."),
    row(99, 100, "@UUID[Compendium.dnd5e.items.Item.VQ6NWjWV37wiB29O]{Varita de secretos}.")
  ]
});
