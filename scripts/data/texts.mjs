/**
 * Textos para leer en voz alta: al amanecer, al acabar la marcha, cuando están perdidos y al caer la noche.
 * Cambian con la zona y con el día: el mismo día siempre sale el mismo texto (si se vuelve a publicar una tarjeta
 * no cambia) y dos días seguidos nunca repiten.
 *
 * Los textos son propios del módulo. Cada grupo tiene sus variantes en español y en inglés, en el mismo orden.
 */

/** Zona del módulo → grupo de textos. */
export const ZONE_GROUP = Object.freeze({
  coastalJungle: "jungle", jungle: "jungle", deepJungle: "deep",
  river: "water", lake: "water", coast: "coast", swamp: "swamp",
  mountain: "high", hill: "high", grassland: "open", wasteland: "open", ruins: "ruins"
});

export const TEXTS = Object.freeze({
  es: {
    dawn: {
      jungle: [
        "La jungla despierta entre chillidos y vapor. Recogen el campamento con la ropa todavía húmeda; el camino espera.",
        "Un coro de pájaros que nadie sabría nombrar saluda al día. Las hojas gotean rocío tibio y el aire ya pesa como una manta mojada.",
        "Entre las raíces, las huellas de algo grande que pasó de noche junto al campamento. Nadie oyó nada. Es hora de irse."
      ],
      deep: [
        "La luz apenas llega al suelo: amanece en verde y en penumbra. Huele a tierra removida y a flores que nadie ha plantado.",
        "Los troncos aquí son más viejos que cualquier reino. Algo los observa desde lo alto mientras cargan las mochilas en silencio.",
        "Despiertan con el cuerpo dolorido y la sensación de que la jungla se ha cerrado un poco más a su alrededor durante la noche."
      ],
      water: [
        "La niebla flota sobre el agua como humo. Una garza levanta el vuelo y, en la otra orilla, algo se desliza sin hacer ruido.",
        "El rumor del agua los ha acompañado toda la noche. Al alba, la corriente brilla parda y tranquila, engañosamente mansa.",
        "Se lavan la cara en la orilla con un ojo puesto en el agua. Las moscas ya zumban; el calor no tardará en llegar."
      ],
      coast: [
        "El mar amanece gris y luego dorado. Las gaviotas pelean por algo en la arena mientras el viento trae olor a sal y a podredumbre.",
        "La marea ha borrado sus huellas de ayer. Hacia el interior, la línea verde de la jungla espera, espesa y paciente.",
        "Un cangrejo del tamaño de un escudo se escabulle entre las rocas. El sol sale del agua y promete otro día de calor."
      ],
      swamp: [
        "Amanece entre juncos y aguas quietas. Las sanguijuelas ya buscan piel y cada paso suena a lodo que no quiere soltar.",
        "La bruma del pantano huele a huevo podrido. Las ranas callan de golpe cuando alguien se mueve, y luego vuelven a empezar.",
        "Todo está mojado: las botas, las mantas, el pan. El pantano no deja secar nada y, aun así, hay que seguir."
      ],
      high: [
        "Desde la ladera, el mar de copas se extiende hasta el horizonte. El aire es más fresco aquí, y por un momento se respira.",
        "El amanecer tiñe de rojo las rocas. Abajo, la jungla humea; arriba, el viento silba entre las grietas.",
        "Las piedras sueltas resbalan con el rocío. Hoy el camino sube, y las piernas lo notan antes del primer paso."
      ],
      open: [
        "Por una vez el cielo está entero sobre sus cabezas. La hierba alta ondula y, a lo lejos, algo enorme pasta tranquilo.",
        "Amanece sobre tierra abierta y quemada por el sol. Sin árboles no hay sombra, y la cantimplora parece más ligera que ayer.",
        "El viento peina la llanura. Se ve lejos, pero también los ven a ellos."
      ],
      ruins: [
        "Las piedras talladas asoman entre las raíces: rostros sin nariz, serpientes, dioses olvidados. Amanece sobre lo que fue una ciudad.",
        "Un muro derrumbado les ha dado refugio esta noche. Con la luz se ven los glifos, gastados por siglos de lluvia.",
        "En las ruinas, el silencio del alba pesa más. Ningún pájaro canta cerca de estas piedras."
      ],
      any: [
        "Otro amanecer en Chult. El calor llega antes que la luz y el día promete ser largo.",
        "Recogen el campamento sin prisa y sin pausa. Cada día cuenta, y todos lo saben.",
        "La mañana huele a humedad y a ceniza del fuego de anoche. Toca ponerse en marcha."
      ]
    },
    end: {
      jungle: [
        "El sol se hunde tras las copas y la jungla cambia de voz. Toca buscar un claro, montar el campamento y repartir lo que queda.",
        "Las sombras se alargan entre los troncos y los insectos salen a cazar. Un claro pequeño, un fuego humilde: suficiente por hoy.",
        "Con las piernas llenas de arañazos y la ropa empapada en sudor, se detienen bajo un árbol enorme. Hoy han avanzado; mañana, más."
      ],
      deep: [
        "En la jungla profunda la noche llega antes. Montan el campamento a tientas, rodeados de ruidos que no saben explicar.",
        "Un claro entre raíces gigantes les sirve de refugio. Alguien enciende un fuego y la oscuridad retrocede, pero solo un poco.",
        "Se detienen agotados. Aquí las heridas tardan en cerrar y los ánimos también; nadie habla mucho mientras cae la tarde."
      ],
      water: [
        "Arrastran las canoas a la orilla y buscan tierra firme. El río sigue hablando mientras cae la tarde.",
        "La corriente se oscurece con el atardecer. Montan el campamento lejos del agua: lo que bebe de noche en la orilla no es amistoso.",
        "Junto al agua corre una brisa que alivia el calor. Las ranas empiezan su concierto mientras encienden el fuego."
      ],
      coast: [
        "El sol se pone sobre el mar en un incendio de naranjas. Acampan donde la arena se vuelve hierba, lejos de la marea.",
        "La brisa marina espanta a los mosquitos. Por una noche, el campamento huele a sal y a pescado asado.",
        "Las olas rompen en la oscuridad. Alguien recoge leña de la playa mientras los demás vigilan la línea de la jungla."
      ],
      swamp: [
        "Buscan el trozo de tierra menos mojado y se conforman con él. El pantano no ofrece nada mejor.",
        "Cae la tarde entre nubes de mosquitos. Montan las hamacas en los árboles más firmes que encuentran y rezan por no despertar en el agua.",
        "Se arrancan sanguijuelas a la luz del fuego. Hoy ha sido duro; el pantano cobra cada paso."
      ],
      high: [
        "Acampan al abrigo de unas rocas. Desde aquí se ven los fuegos lejanos de otros, y no saben si eso es bueno.",
        "El viento sube por la ladera con el atardecer. La noche será fresca: por una vez, se agradecen las mantas.",
        "Con los pies doloridos de tanta piedra, se sientan a ver cómo el sol se apaga sobre la jungla, muy abajo."
      ],
      open: [
        "No hay dónde esconderse en terreno abierto. Acampan en una hondonada y mantienen el fuego pequeño.",
        "El cielo se tiñe de violeta sobre la llanura. Se oyen bramidos lejanos, enormes, mientras reparten la cena.",
        "La tierra todavía quema bajo las botas cuando el sol se va. Beben con cuidado: aquí el agua escasea."
      ],
      ruins: [
        "Acampan entre muros caídos, con la espalda contra piedra tallada. Las estatuas los miran con ojos vacíos mientras oscurece.",
        "Las ruinas dan refugio, pero no tranquilidad. Alguien jura haber visto una luz moverse entre las piedras.",
        "Cae la tarde sobre la ciudad muerta. Las sombras de los templos se alargan hasta tocar el campamento."
      ],
      any: [
        "Cae la tarde y el cansancio pesa. Es hora de montar el campamento y repartir lo que queda.",
        "Hoy han hecho camino. Ahora toca descansar, comer lo que haya y elegir guardias.",
        "El día se apaga en Chult. Montan el campamento con las últimas luces."
      ]
    },
    lost: {
      jungle: [
        "Cae la tarde y nada a su alrededor se parece a lo que esperaban. Aun así, hay que acampar antes de que oscurezca.",
        "Ese árbol partido por un rayo… ¿no lo habían visto ya esta mañana? Nadie lo dice en voz alta mientras montan el campamento.",
        "El mapa no coincide con nada. La jungla es igual en todas direcciones y la noche se les echa encima."
      ],
      deep: [
        "Ya no saben hacia dónde queda la costa. Las copas tapan el sol y cada sendero acaba en otra pared verde.",
        "Caminan en círculos y lo saben. Acampan donde pueden, con la inquietud de no saber qué hay a una legua.",
        "La jungla se los ha tragado. Montan el campamento en silencio, esperando que mañana el cielo les dé una pista."
      ],
      any: [
        "Cae la tarde y nada a su alrededor se parece a lo que esperaban. Aun así, hay que acampar antes de que oscurezca.",
        "Han caminado todo el día y no saben si están más cerca o más lejos. Acampan con el mapa abierto y las caras serias.",
        "El orientador frunce el ceño mirando el horizonte. Mañana habrá que volver a intentarlo.",
        "Ni el sol ni las estrellas parecen estar donde deberían. Paran a pasar la noche donde los sorprende la oscuridad.",
        "Perdidos, pero juntos. Montan el campamento y se reparten las guardias sin hablar de lo que todos piensan."
      ]
    },
    night: {
      jungle: [
        "La noche en la jungla nunca está en silencio: chirridos, aullidos, algo que se arrastra entre las hojas. El fuego crepita.",
        "Las luciérnagas encienden la oscuridad como estrellas caídas. Quienes no vigilan intentan dormir entre el zumbido de los mosquitos.",
        "Un rugido lejano hace callar a toda la jungla durante un instante. Luego, poco a poco, el ruido vuelve."
      ],
      deep: [
        "La oscuridad es total más allá del fuego. A veces, entre los troncos, brillan unos ojos que no parpadean.",
        "Se oyen tambores muy lejos, o quizá es solo el corazón. Nadie duerme del todo esta noche.",
        "Un olor dulzón a carne podrida llega con la brisa y se va. La guardia aprieta el arma y no aparta la vista de la negrura."
      ],
      water: [
        "El agua chapotea en la oscuridad. Algo grande sale a respirar y vuelve a hundirse.",
        "La luna se refleja en la corriente. Los mosquitos son una nube; el río, una voz que no se calla nunca.",
        "En la orilla, las ranas y los grillos compiten por llenar la noche. De vez en cuando, un chapoteo los hace callar a todos."
      ],
      swamp: [
        "Luces pálidas flotan sobre el pantano, lejos. Nadie propone ir a ver qué son.",
        "El lodo burbujea en la oscuridad. Cada crujido de las hamacas suena demasiado fuerte.",
        "La humedad se mete en los huesos. Las guardias se pasan la noche espantando mosquitos y escuchando el agua."
      ],
      high: [
        "Arriba, las estrellas son tantas que marean. Abajo, la jungla es un océano negro que respira.",
        "El viento silba entre las rocas toda la noche. Es fácil confundirlo con pasos.",
        "Hace frío por primera vez en días. Se acurrucan junto al fuego mientras la guardia mira hacia el valle."
      ],
      any: [
        "La noche cae sobre el campamento. Las brasas crepitan y las guardias se reparten el silencio.",
        "Duermen como pueden, con un ojo abierto. En Chult, la noche es de los cazadores.",
        "El fuego es lo único que separa el campamento de la oscuridad. Alguien echa otra rama.",
        "Ruidos en la maleza, el zumbido de los insectos, el calor que no se va ni de noche: otra noche en Chult."
      ]
    }
  },
  en: {
    dawn: {
      jungle: [
        "The jungle wakes in shrieks and steam. They break camp with their clothes still damp; the road awaits.",
        "A chorus of birds no one could name greets the day. The leaves drip warm dew and the air already weighs like a wet blanket.",
        "Among the roots, the tracks of something big that passed by the camp in the night. Nobody heard a thing. Time to go."
      ],
      deep: [
        "The light barely reaches the ground: dawn comes green and dim. It smells of turned earth and flowers no one planted.",
        "The trunks here are older than any kingdom. Something watches from high above as they shoulder their packs in silence.",
        "They wake sore, with the feeling that the jungle closed in a little more around them during the night."
      ],
      water: [
        "Mist floats over the water like smoke. A heron takes off and, on the far bank, something slides away without a sound.",
        "The murmur of the water has kept them company all night. At dawn the current shines brown and calm, deceptively tame.",
        "They wash their faces at the bank with one eye on the water. The flies are already buzzing; the heat won't be long."
      ],
      coast: [
        "The sea dawns grey, then golden. Gulls fight over something on the sand while the wind brings salt and rot.",
        "The tide has erased yesterday's footprints. Inland, the green line of the jungle waits, thick and patient.",
        "A crab the size of a shield scuttles between the rocks. The sun rises from the water and promises another hot day."
      ],
      swamp: [
        "Dawn breaks among reeds and still water. The leeches are already looking for skin, and every step sounds like mud that won't let go.",
        "The swamp mist smells of rotten eggs. The frogs fall silent when someone moves, then start again.",
        "Everything is wet: boots, blankets, bread. The swamp lets nothing dry and, still, they must go on."
      ],
      high: [
        "From the slope, the sea of treetops stretches to the horizon. The air is cooler up here, and for a moment they can breathe.",
        "Dawn paints the rocks red. Below, the jungle steams; above, the wind whistles through the cracks.",
        "Loose stones slip with the dew. Today the path climbs, and their legs know it before the first step."
      ],
      open: [
        "For once the whole sky is above them. The tall grass ripples and, far away, something enormous grazes calmly.",
        "Dawn over open, sun-scorched land. Without trees there's no shade, and the canteen feels lighter than yesterday.",
        "The wind combs the plain. They can see far, but they can be seen too."
      ],
      ruins: [
        "Carved stones peek between the roots: noseless faces, serpents, forgotten gods. Dawn rises over what was once a city.",
        "A collapsed wall sheltered them tonight. In the light the glyphs show, worn by centuries of rain.",
        "In the ruins, the dawn silence weighs more. No bird sings near these stones."
      ],
      any: [
        "Another dawn in Chult. The heat arrives before the light, and the day promises to be long.",
        "They break camp without hurry and without pause. Every day counts, and they all know it.",
        "The morning smells of damp and of last night's ashes. Time to get moving."
      ]
    },
    end: {
      jungle: [
        "The sun sinks behind the canopy and the jungle changes its voice. Time to find a clearing, make camp and share what's left.",
        "Shadows stretch between the trunks and the insects come out to hunt. A small clearing, a humble fire: enough for today.",
        "Legs covered in scratches and clothes soaked in sweat, they stop under a huge tree. Today they made progress; tomorrow, more."
      ],
      deep: [
        "In the deep jungle night comes early. They make camp by touch, surrounded by noises they can't explain.",
        "A clearing among giant roots serves as shelter. Someone lights a fire and the darkness steps back, but only a little.",
        "They stop, exhausted. Here wounds are slow to close, and so are spirits; nobody talks much as evening falls."
      ],
      water: [
        "They drag the canoes ashore and look for firm ground. The river keeps talking as evening falls.",
        "The current darkens at sunset. They camp away from the water: what drinks at the bank at night isn't friendly.",
        "A breeze runs along the water and eases the heat. The frogs begin their concert as they light the fire."
      ],
      coast: [
        "The sun sets over the sea in a blaze of orange. They camp where the sand turns to grass, away from the tide.",
        "The sea breeze keeps the mosquitoes away. For one night, the camp smells of salt and grilled fish.",
        "Waves break in the dark. Someone gathers driftwood while the others watch the jungle's edge."
      ],
      swamp: [
        "They look for the least soggy patch of ground and settle for it. The swamp offers nothing better.",
        "Evening falls among clouds of mosquitoes. They hang hammocks from the sturdiest trees they find and pray not to wake up in the water.",
        "They pull leeches off by firelight. Today was hard; the swamp charges for every step."
      ],
      high: [
        "They camp in the shelter of some rocks. From here they can see other people's distant fires, and aren't sure that's good.",
        "The wind climbs the slope at sunset. The night will be cool: for once, the blankets are welcome.",
        "Feet aching from so much stone, they sit and watch the sun go out over the jungle far below."
      ],
      open: [
        "There's nowhere to hide on open ground. They camp in a hollow and keep the fire small.",
        "The sky turns violet over the plain. Distant, enormous bellows ring out as they share supper.",
        "The ground still burns under their boots when the sun leaves. They drink carefully: water is scarce here."
      ],
      ruins: [
        "They camp among fallen walls, backs against carved stone. The statues watch with empty eyes as it gets dark.",
        "The ruins give shelter, but not peace. Someone swears they saw a light moving between the stones.",
        "Evening falls over the dead city. The temples' shadows stretch until they touch the camp."
      ],
      any: [
        "Evening falls and weariness weighs. Time to make camp and share what's left.",
        "They've covered ground today. Now it's time to rest, eat what there is and pick the watches.",
        "The day fades in Chult. They make camp in the last light."
      ]
    },
    lost: {
      jungle: [
        "Evening falls and nothing around them looks like what they expected. Even so, they must camp before dark.",
        "That lightning-split tree… didn't they see it this morning? Nobody says it out loud as they make camp.",
        "The map matches nothing. The jungle looks the same in every direction and night is closing in."
      ],
      deep: [
        "They no longer know which way the coast lies. The canopy hides the sun and every trail ends in another green wall.",
        "They're walking in circles and they know it. They camp where they can, uneasy about what lies a league away.",
        "The jungle has swallowed them. They make camp in silence, hoping tomorrow the sky gives them a clue."
      ],
      any: [
        "Evening falls and nothing around them looks like what they expected. Even so, they must camp before dark.",
        "They've walked all day and don't know if they're closer or farther. They camp with the map open and serious faces.",
        "The navigator frowns at the horizon. Tomorrow they'll have to try again.",
        "Neither the sun nor the stars seem to be where they should. They stop for the night wherever darkness catches them.",
        "Lost, but together. They make camp and split the watches without talking about what everyone is thinking."
      ]
    },
    night: {
      jungle: [
        "Night in the jungle is never silent: chirps, howls, something dragging through the leaves. The fire crackles.",
        "Fireflies light the darkness like fallen stars. Those not on watch try to sleep through the buzz of mosquitoes.",
        "A distant roar silences the whole jungle for an instant. Then, little by little, the noise returns."
      ],
      deep: [
        "Beyond the fire the darkness is total. Sometimes, between the trunks, eyes shine that don't blink.",
        "Drums sound far away, or maybe it's just their hearts. Nobody fully sleeps tonight.",
        "A sweet smell of rotting flesh comes with the breeze and goes. The watch grips their weapon and keeps staring into the black."
      ],
      water: [
        "Water splashes in the dark. Something big surfaces to breathe and sinks again.",
        "The moon shines on the current. The mosquitoes are a cloud; the river, a voice that never stops.",
        "On the bank, frogs and crickets compete to fill the night. Now and then a splash silences them all."
      ],
      swamp: [
        "Pale lights float over the swamp, far off. Nobody suggests going to see what they are.",
        "The mud bubbles in the dark. Every creak of the hammocks sounds too loud.",
        "The damp gets into their bones. The watches spend the night swatting mosquitoes and listening to the water."
      ],
      high: [
        "Above, so many stars it's dizzying. Below, the jungle is a black ocean that breathes.",
        "The wind whistles through the rocks all night. It's easy to mistake it for footsteps.",
        "It's cold for the first time in days. They huddle by the fire while the watch looks down at the valley."
      ],
      any: [
        "Night falls over the camp. The embers crackle and the watches share the silence.",
        "They sleep as they can, with one eye open. In Chult, the night belongs to the hunters.",
        "The fire is all that separates the camp from the dark. Someone throws on another branch.",
        "Noises in the undergrowth, the hum of insects, heat that won't leave even at night: another night in Chult."
      ]
    }
  }
});

const lang = () => (String(globalThis.game?.i18n?.lang ?? "es").startsWith("es") ? "es" : "en");

/** Grupo de textos para ese momento y zona (o «any»). */
export function groupOf(moment, zone) {
  const g = ZONE_GROUP[zone];
  return g && TEXTS.es[moment]?.[g] ? g : "any";
}

const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffled = (n, seed) => { const r = rng(seed), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * Variante del día: cada vuelta de `n` días es una permutación de las variantes (salen todas), y entre una vuelta
 * y la siguiente se evita repetir la del día anterior.
 */
export function variantIndex(n, seed, day) {
  if (n <= 1) return 0;
  const d = Math.max(0, Math.floor(Number(day) || 0));
  const cycle = Math.floor(d / n);
  let prev = null, cur = null;
  for (let c = 0; c <= cycle; c++) {
    cur = shuffled(n, (seed + c * 7919) >>> 0);
    if (prev && cur[0] === prev[n - 1]) [cur[0], cur[1]] = [cur[1], cur[0]];
    prev = cur;
  }
  return cur[d % n];
}

/** Texto para leer de ese momento («dawn», «end», «lost», «night»), zona y día. */
export function pickText(moment, zone, { day = 0 } = {}) {
  const g = groupOf(moment, zone);
  const list = TEXTS[lang()][moment]?.[g] ?? TEXTS[lang()][moment]?.any ?? [];
  if (!list.length) return "";
  return list[variantIndex(list.length, hash(`${moment}|${g}`), day)];
}
