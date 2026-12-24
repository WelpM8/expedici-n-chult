/**
 * Tablas propias de la expedición. Inspiradas en las de ToA (ap. B) pero ordenadas por peligro: los resultados
 * bajos son lo más tranquilo y los altos lo más duro, así la amenaza de no-muertos (+15 / +30 al d100) empuja
 * hacia los muertos vivientes sin tablas aparte. Los textos son nuestros; cada resultado enlaza su página del ap. B.
 *
 * `page`: id de la página del ap. B (journal `toaAppBRandomEnc`) si se conoce; si no, `find` busca por nombre en inglés.
 */
export const TABLES_VERSION = 6;

/** Ids fijos (16 caracteres) para poder incrustar las tablas en el journal de reglas. */
export const TABLE_IDS = Object.freeze({ coastal: "expEncCoastal000", jungle: "expEncJungle0000", deep: "expEncDeep000000", cache: "expCacheTable000", loot: "expLootExtra0000" });

const e = (lo, hi, name, page, text, extra = {}) => ({ range: [lo, hi], name, page, text, ...extra });

export const ENCOUNTER_TABLES = Object.freeze({
  coastal: {
    name: "Encuentros: jungla costera",
    description: "Jungla a 1–3 hexágonos de la costa o de un lago. d100; +15 con amenaza menor.",
    results: [
      e(1, 5, "Almiraj", "p00iA5cyvluJ6uJo", "Una liebre con un cuerno los observa desde la maleza y huye al menor ruido."),
      e(6, 7, "Plantas raras", "uK4SZtMPjJiX1Gch", "Un rodal de flora exótica de Chult entre las raíces."),
      e(8, 12, "Exploradores", null, "Otro grupo de aventureros, cansado y con prisa por volver a Puerto Nyanzaru.", { find: "explorer" }),
      e(13, 17, "Puesto del Enclave Esmeralda", "qZB5LogHGOr5MCiX", "Exploradores del Enclave vigilan desde un campamento escondido."),
      e(18, 22, "Chwinga", "Lpishpigkf8xj8Yi", "Un espíritu diminuto juguetea con ellos; quizá deje un regalo."),
      e(23, 28, "Babuinos", "R63BxIRK2nBFntWc", "Una tropa ruidosa exige comida a gritos."),
      e(29, 33, "Aldani", "EueyssZ14vfzWoI0", "Langostos tímidos recolectan junto al agua."),
      e(34, 38, "Cazador tabaxi", "cctGdu5DbVzE5Vbr", "Un cazador felino sigue al grupo con curiosidad."),
      e(39, 44, "Hombres lagarto", "ncslqEvLGnaa8NTR", "Una partida de caza recela; un día de comida por cabeza los calma."),
      e(45, 50, "Grungs", "z2kmxxMriOSuFToQ", "Ranas venenosas y territoriales rodean el sendero."),
      e(51, 55, "Serpiente constrictora", "OtoJI2FPcljr4ZwP", "Una serpiente enorme cae de una rama sobre el primero de la fila."),
      e(56, 60, "Cocodrilos", "I1pk8CtlNcGl0EHw", "En la orilla, lo que parecía un tronco abre los ojos."),
      e(61, 65, "Jabalíes gigantes", "Bk0Ogx4dgFRrluA4", "Una piara hoza en el camino; rodearla exige sigilo."),
      e(66, 70, "Alijo abandonado", "yQOuZPU1fJFsHsU6", "Un escondrijo de otros exploradores, medio cubierto de hojas.", { cache: true }),
      e(71, 74, "Aarakocra", "NOZzGpneqLKGC6ce", "Hombres pájaro los observan desde lo alto."),
      e(75, 78, "Escorpiones gigantes", "h8LPP5SczqaYDrw7", "Pinzas como escudos asoman bajo las raíces."),
      e(79, 82, "Arañas gigantes", "sel6djRdSZ2JWfbu", "Una telaraña invisible cruza el sendero."),
      e(83, 86, "Trasgos batiri", "JKvV92kE2bs7YvVV", "Trasgos con máscaras de madera preparan una emboscada."),
      e(87, 89, "Bruma mágica", "fZbc352jSgQJqkSK", "Una neblina azul repta entre los troncos."),
      e(90, 92, "Velocirraptores", "NK6864xzewpEOj94", "Una manada pequeña acecha con chasquidos."),
      e(93, 95, "Necrófagos", "6B3D5AUPVUAOJ0NW", "Huele a carne podrida: algo hambriento se acerca."),
      e(96, 98, "Yuan-ti", "chw9vy8b5gpJLuL4", "Figuras encapuchadas observan y se retiran."),
      e(99, 100, "Tigre", "6kO9Ky5LEsXn1fRs", "Un tigre salta desde la espesura sobre quien va más cerca.")
    ]
  },
  jungle: {
    name: "Encuentros: jungla",
    description: "Jungla a 4–6 hexágonos de la costa. d100; +15 con amenaza menor y +30 con mayor.",
    results: [
      e(1, 4, "Almiraj", "p00iA5cyvluJ6uJo", "Una liebre con un cuerno cruza el claro."),
      e(5, 8, "Chwinga", "Lpishpigkf8xj8Yi", "Un espíritu diminuto les sigue unos pasos."),
      e(9, 11, "Exploradores", null, "Supervivientes de otra expedición, sin agua y sin guía.", { find: "explorer" }),
      e(12, 13, "Exploradores muertos", null, "Restos de una expedición anterior; quizá quede algo útil entre sus pertenencias."),
      e(14, 16, "Estatua de Ubtao", "YvrekFuRALETGLha", "Una estatua cubierta de musgo guarda un secreto."),
      e(17, 18, "Plantas raras", "uK4SZtMPjJiX1Gch", "Un claro húmedo con plantas raras de Chult."),
      e(19, 23, "Alijo abandonado", "yQOuZPU1fJFsHsU6", "Un escondrijo bajo una losa, señalado con una marca antigua.", { cache: true }),
      e(24, 28, "Simios", "sl7IlZ50V7k70Wsc", "Una familia de simios se enfada si no retroceden despacio."),
      e(29, 33, "Grungs", "z2kmxxMriOSuFToQ", "Ranas venenosas vigilan su territorio."),
      e(34, 38, "Jaculis", "LthcZFEutG3QtnYI", "Serpientes que saltan como lanzas desde los árboles."),
      e(39, 43, "Serpiente venenosa gigante", "4extT2huH6sVDz0e", "Una serpiente enorme se enrosca junto al sendero."),
      e(44, 48, "Girallones", "u5Mz7RuyOYdKPO6S", "Simios de cuatro brazos rugen desde las ramas."),
      e(49, 53, "Trasgos batiri", "JKvV92kE2bs7YvVV", "Trasgos enmascarados acechan entre los helechos."),
      e(54, 58, "Enredaderas asesinas", "SC2qvQBIWpIVFaUs", "Junto a un cadáver, las lianas se mueven solas."),
      e(59, 62, "Montículo andante", "FYgR5ic3WWcghkE6", "Un montón de vegetación se levanta y avanza."),
      e(63, 66, "Arañas gigantes", "sel6djRdSZ2JWfbu", "Hilos gruesos como cuerdas cuelgan de las copas."),
      e(67, 70, "Kamadans", "89ApCbtfbGW5KQLS", "Felinos con serpientes en los hombros cazan en silencio."),
      e(71, 74, "Velocirraptores", "NK6864xzewpEOj94", "Chasquidos a ambos lados del sendero: una manada."),
      e(75, 78, "Caníbales", "ICzRmHEG6xeUgknz", "Guerreros de rostro pintado siguen el rastro del grupo."),
      e(79, 82, "Eblis", "IYHnSuMsA3R1vCo3", "Aves zancudas ofrecen ayuda con voces dulces y malas intenciones."),
      e(83, 85, "Tigre", "6kO9Ky5LEsXn1fRs", "Un tigre acecha a quien se queda atrás."),
      e(86, 88, "Alosaurios", "f7KoXG9EETkOFjWP", "Dos depredadores enormes olfatean el aire."),
      e(89, 91, "Yuan-ti", "chw9vy8b5gpJLuL4", "Hombres serpiente vigilan el camino hacia el interior."),
      e(92, 95, "Necrófagos", "6B3D5AUPVUAOJ0NW", "Una manada de necrófagos rastrea el olor a vivo."),
      e(96, 98, "Zombis", null, "Cadáveres de exploradores caminan sin rumbo.", { find: "zombie|undead" }),
      e(99, 100, "Tiranosaurio", "yqjqgNxgPi00CQrl", "La tierra tiembla: un tiranosaurio caza cerca.")
    ]
  },
  deep: {
    name: "Encuentros: jungla profunda",
    description: "Jungla a 7 o más hexágonos de la costa (o jungla con amenaza mayor). d100; +15 / +30 por amenaza.",
    results: [
      e(1, 3, "Chwinga", "Lpishpigkf8xj8Yi", "Un espíritu diminuto, lo único amable en días."),
      e(4, 5, "Estatua de Ubtao", "YvrekFuRALETGLha", "Una estatua vieja medio tragada por la jungla."),
      e(6, 7, "Plantas raras", "uK4SZtMPjJiX1Gch", "Flora rara y peligrosa brotando entre ruinas cubiertas de musgo."),
      e(8, 11, "Alijo abandonado", "yQOuZPU1fJFsHsU6", "Restos de una expedición que no volvió.", { cache: true }),
      e(12, 13, "Enanos albinos", "kcNFt99uaTAlXhsn", "Enanos de piel blanca observan desde las raíces."),
      e(14, 15, "Exploradores muertos", null, "Cadáveres de exploradores devorados por la selva."),
      e(16, 19, "Simios", "sl7IlZ50V7k70Wsc", "Gritos y ramas rotas: simios defendiendo su árbol."),
      e(20, 24, "Jaculis", "LthcZFEutG3QtnYI", "Serpientes que se lanzan desde lo alto."),
      e(25, 29, "Serpiente venenosa gigante", "4extT2huH6sVDz0e", "Una sombra larga se desliza bajo las hojas."),
      e(30, 34, "Kamadans", "89ApCbtfbGW5KQLS", "Felinos con serpientes que sisean al unísono."),
      e(35, 39, "Girallones", "u5Mz7RuyOYdKPO6S", "Cuatro brazos, colmillos y hambre."),
      e(40, 44, "Enredaderas asesinas", "SC2qvQBIWpIVFaUs", "El olor a muerto delata una trampa vegetal."),
      e(45, 49, "Montículo andante", "FYgR5ic3WWcghkE6", "La maleza respira."),
      e(50, 54, "Arañas gigantes", "sel6djRdSZ2JWfbu", "Una telaraña cierra el paso entre dos troncos."),
      e(55, 58, "Bruma mágica", "fZbc352jSgQJqkSK", "Niebla azul, monos que no existen."),
      e(59, 62, "Caníbales", "ICzRmHEG6xeUgknz", "Tambores lejanos. Luego, silencio."),
      e(63, 66, "Eblis", "IYHnSuMsA3R1vCo3", "Voces amables en una choza sobre pilotes."),
      e(67, 70, "Tigre", "6kO9Ky5LEsXn1fRs", "Un tigre viejo y astuto."),
      e(71, 74, "Velocirraptores", "NK6864xzewpEOj94", "Una manada grande, organizada y paciente."),
      e(75, 78, "Alosaurios", "f7KoXG9EETkOFjWP", "Depredadores enormes rodean el claro."),
      e(79, 82, "Yuan-ti", "chw9vy8b5gpJLuL4", "Malisones patrullan cerca de unas ruinas."),
      e(83, 86, "Tiranosaurio", "yqjqgNxgPi00CQrl", "Un rugido que se siente en el pecho."),
      e(87, 91, "Necrófagos", "6B3D5AUPVUAOJ0NW", "Necrófagos y su hedor dulzón."),
      e(92, 96, "Zombis", null, "Muertos que caminan entre los árboles.", { find: "zombie|undead" }),
      e(97, 100, "Tiranosaurio zombi", null, "Un tiranosaurio muerto que aún caza.", { find: "zombie tyrannosaurus|zombie t-rex|tyrannosaurus zombie" })
    ]
  }
});

/**
 * `give`: lo que reparte. `reserve` suma a la reserva (fórmulas de dados o números);
 * `item` da un objeto: `srd` (compendio de dnd5e), `toa` (compendio de ToA), `gear` (equipo de viaje al azar, `tier` «basic» o «good»), `hg` (Heridas Graves por clave), `basic` (objeto simple).
 * `coins`: piezas de oro.
 */
const r = (lo, hi, name, text, give) => ({ range: [lo, hi], name, text, give });
export const CACHE_TABLE = Object.freeze({
  name: "Alijo abandonado",
  formula: "1d20",
  description: "Lo que hay en un escondrijo de exploradores. Con la picadora de carne se tira dos veces, se queda el mejor y se añade el botín extra.",
  results: [
    r(1, 2, "Alijo saqueado", "Alguien llegó antes. Quedan unas pocas raciones.", [{ kind: "reserve", food: "1d4" }]),
    r(3, 4, "Provisiones de exploradores", "Raciones envueltas en hule, un par de odres, un vial verde y un atadillo de hierbas.", [{ kind: "reserve", food: "2d4", water: "1d4" }, { kind: "item", source: "chult", key: "explorer_1", label: "Poción del explorador (menor)" }, { kind: "item", source: "hamund", rarity: "common", label: "Hierba común de Hamund" }]),
    r(5, 6, "Despensa bien guardada", "Una caja sellada con comida y agua.", [{ kind: "reserve", food: "1d6+2", water: "2d4" }]),
    r(7, 7, "Repelente", "Frascos de ungüento repelente de insectos (20 aplicaciones cada uno).", [{ kind: "reserve", repellent: "1d4+1" }]),
    r(8, 8, "Recolector de lluvia", "Un recolector plegado, en buen estado, y una pieza de equipo de viaje.", [{ kind: "reserve", catchers: 1 }, { kind: "reserve", food: "1d4" }, { kind: "item", source: "gear", tier: "basic", label: "Equipo de viaje" }]),
    r(9, 9, "Cuerda y antorchas", "Material de exploración y una pieza de equipo de viaje.", [{ kind: "item", source: "srd", name: "Rope, Hempen (50 feet)", label: "Cuerda de cáñamo (50 pies)" }, { kind: "item", source: "srd", name: "Torch", label: "Antorcha", qty: "1d4+1" }, { kind: "item", source: "gear", tier: "basic", label: "Equipo de viaje" }]),
    r(10, 10, "Útiles de sanador", "Vendas, torniquete, férula y tablillas.", [{ kind: "item", source: "srd", name: "Healer's Kit", label: "Útiles de sanador" }, { kind: "item", source: "hg", key: "tourniquet", label: "Torniquete" }, { kind: "item", source: "hg", key: "splint", label: "Férula" }]),
    r(11, 11, "Pociones de curación", "Frascos rojos bien tapados.", [{ kind: "item", source: "srd", name: "Potion of Healing", label: "Poción de curación", qty: "1d2" }]),
    r(12, 12, "Ungüento para quemaduras", "Un tarro de pasta herbal y hierbas secas.", [{ kind: "item", source: "hg", key: "burnSalve", label: "Ungüento para quemaduras", qty: "1d2" }, { kind: "item", source: "hamund", rarity: "common", label: "Hierba común de Hamund" }]),
    r(13, 13, "Antitoxina", "Viales con etiqueta de un herbolario de Puerto Nyanzaru.", [{ kind: "item", source: "hg", key: "antitoxin", label: "Antitoxina", qty: "1d2" }]),
    r(14, 14, "Sales y vial de vigía", "Una bolsita estimulante, un vial azul de guardia y una pieza de equipo de viaje.", [{ kind: "item", source: "hg", key: "smellingSalts", label: "Sales aromáticas", qty: "1d2" }, { kind: "item", source: "chult", key: "watcher_1", label: "Poción del vigía (menor)" }, { kind: "item", source: "gear", tier: "basic", label: "Equipo de viaje" }]),
    r(15, 15, "Botiquín del explorador", "Un hatillo médico completo, con un remedio de la selva, hierbas de herbolario y una buena pieza de equipo de viaje.", [{ kind: "item", source: "hg", key: "burnSalve", label: "Ungüento para quemaduras" }, { kind: "item", source: "hg", key: "antitoxin", label: "Antitoxina" }, { kind: "item", source: "srd", name: "Healer's Kit", label: "Útiles de sanador" }, { kind: "item", source: "remedy", label: "Remedio de la selva" }, { kind: "item", source: "hamund", rarity: "common", label: "Hierba común de Hamund", qty: "1d2" }, { kind: "item", source: "gear", tier: "good", label: "Equipo de viaje" }]),
    r(16, 16, "Útiles de sanador refinado", "Un kit de calidad, poco usado.", [{ kind: "item", source: "hg", key: "healersKitRefined", label: "Útiles de sanador refinado" }]),
    r(17, 17, "Material potente", "Preparados de un herbolario experto, un vial reconstituyente, una hierba rara y una buena pieza de equipo de viaje.", [{ kind: "item", source: "hg", key: "antitoxinPotent", label: "Antitoxina potente" }, { kind: "item", source: "hg", key: "burnSalvePotent", label: "Ungüento potente para quemaduras" }, { kind: "item", source: "chult", key: "restorative_1", label: "Poción reconstituyente (menor)" }, { kind: "item", source: "hamund", rarity: "rare", label: "Hierba rara de Hamund" }, { kind: "item", source: "gear", tier: "good", label: "Equipo de viaje" }]),
    r(18, 18, "Poción de curación mayor", "Un frasco grande, casi intacto.", [{ kind: "item", source: "srd", name: "Potion of Greater Healing", label: "Poción de curación mayor" }]),
    r(19, 19, "Bolsa de monedas", "Monedas de varias ciudades en una bolsa de cuero.", [{ kind: "coins", gp: "2d6", mult: 10 }]),
    r(20, 20, "Poción de Restablecimiento", "Un frasco con el sello de un templo de Puerto Nyanzaru.", [{ kind: "item", source: "hg", key: "potionRestoration", label: "Poción de Restablecimiento" }])
  ]
});

/** Botín extra de la picadora de carne (d8). */
export const LOOT_EXTRA = Object.freeze({
  name: "Botín extra (picadora de carne)",
  formula: "1d10",
  description: "Se tira además de la tabla de alijos cuando la picadora de carne está activa.",
  results: [
    r(1, 1, "Monedas", "Un puñado de monedas.", [{ kind: "coins", gp: "2d10" }]),
    r(2, 2, "Más raciones", "Raciones de reserva y una pieza de equipo de viaje.", [{ kind: "reserve", food: "1d4+1" }, { kind: "item", source: "gear", tier: "basic", label: "Equipo de viaje" }]),
    r(3, 3, "Poción de curación", "Un frasco rojo.", [{ kind: "item", source: "srd", name: "Potion of Healing", label: "Poción de curación" }]),
    r(4, 4, "Ungüento superior", "Pasta herbal de máxima pureza y una hierba rara.", [{ kind: "item", source: "hg", key: "burnSalveSuperior", label: "Ungüento superior para quemaduras" }, { kind: "item", source: "hamund", rarity: "rare", label: "Hierba rara de Hamund" }]),
    r(5, 5, "Sales superiores", "Sales aromáticas capaces de reanimar al borde de la muerte.", [{ kind: "item", source: "hg", key: "smellingSaltsSuperior", label: "Sales aromáticas superiores" }]),
    r(6, 6, "Gema", "Una gema tallada (50 po).", [{ kind: "item", source: "basic", label: "Gema tallada (50 po)", price: 50 }]),
    r(7, 7, "Kit refinado y antitoxina", "Un kit de calidad y un vial de antitoxina superior.", [{ kind: "item", source: "hg", key: "healersKitRefined", label: "Útiles de sanador refinado" }, { kind: "item", source: "hg", key: "antitoxinSuperior", label: "Antitoxina superior" }]),
    r(8, 8, "Poción de curación superior", "Un frasco dorado.", [{ kind: "item", source: "srd", name: "Potion of Superior Healing", label: "Poción de curación superior" }]),
    r(9, 9, "Poción de expedición", "Un frasco sellado de explorador y otro de vigía, una hierba común y una buena pieza de equipo de viaje.", [{ kind: "item", source: "chult", key: "explorer_2", label: "Poción del explorador" }, { kind: "item", source: "chult", key: "watcher_2", label: "Poción del vigía" }, { kind: "item", source: "hamund", rarity: "common", label: "Hierba común de Hamund" }, { kind: "item", source: "gear", tier: "good", label: "Equipo de viaje" }]),
    r(10, 10, "Poción reconstituyente", "Un tónico ámbar para aguantar la noche.", [{ kind: "item", source: "chult", key: "restorative_2", label: "Poción reconstituyente" }])
  ]
});
