/**
 * Notas de actualización susurradas al DJ la primera vez que carga una versión nueva.
 */
import { MODULE_ID, VERSION } from "./constants.mjs";
import { getSetting, setSetting } from "./settings.mjs";

export const UPDATE_NOTES = {
  "1.90.0": [
    "<strong>El agua necesita dónde ir:</strong> en la cena, después de beber, se tira la que no quepa en sus odres, jarras y barriles. El campamento avisa antes de cuánta se perdería.",
    "<strong>Limpia y sin hervir, aparte:</strong> no comparten recipiente. Si llenas un barril con agua sucia y dentro hay limpia, el módulo pregunta: solo la que quepa aparte, o toda junta. Junta, la limpia de ese barril se estropea hasta que la hiervan.",
    "<strong>Ojo la primera noche:</strong> si llevan más agua que recipientes, compren odres o carguen los que tengan en las fichas. Si nadie lleva recipientes, no se pierde nada. Se apaga en las reglas añadidas."
  ],
  "1.89.2": [
    "<strong>Más ligero:</strong> cargar y devolver el equipo de todo el grupo se hace de un golpe, sin que la mesa se quede pensando.",
    "<strong>Ventanas más rápidas:</strong> la lista para salir de la ciudad, el reparto del peso y la tarjeta del mapa se dibujan en menos tiempo, y dejan de redibujarse cuando el cambio no es del grupo."
  ],
  "1.89.1": [
    "<strong>El agua ya no se multiplica:</strong> devolver 25 galones a un barril de 40 lo dejaba lleno. Ahora queda a medias, y pesa lo que lleva.",
    "<strong>Desmarcar no quita nada:</strong> los recolectores y canoas que dejes en una ficha siguen contando para la lluvia y el viaje.",
    "<strong>El reparto sigue a las fichas:</strong> si alguien recoge un cofre o suelta la armadura, el peso se vuelve a acomodar solo.",
    "<strong>Se ve qué guarda la reserva:</strong> el Panel dice de quién es cada odre, barril, recolector y canoa. Los cuadros de cargar y devolver son más claros, y devolver también deja su tarjeta.",
    "<strong>La comida del escondite</strong> de un campamento conserva su peso, y volver a la copia del día tampoco pierde lo comprado después."
  ],
  "1.89.0": [
    "<strong>Lo que cargas sale de las fichas:</strong> con «Load from inventories» también se van los odres, jarras, barriles, recolectores y canoas, y todo pasa a pesar en «Your Share of the Supplies». El equipo que funciona desde la ficha (machetes, tiendas, lonas) se queda, y el cuadro te dice cuál.",
    "<strong>Y se puede devolver:</strong> «Return to inventories» pregunta si solo comida y agua o todo. A cada uno le vuelven sus recipientes.",
    "<strong>Repartir el peso a mano:</strong> pon «Exact weight» en quien quieras y escribe las libras. El resto se acomoda solo, y «Split evenly» lo deja parejo otra vez.",
    "<strong>La comida ya no adelgaza:</strong> una ración pesa 2 libras en la ficha y ahora también en la reserva. Los recipientes también pesan. Puede que vean subir un poco la carga.",
    "<strong>Volver a la copia del día</strong> ya no pierde lo que hayas cargado después de guardarla."
  ],
  "1.88.0": [
    "<strong>Las provisiones pesan:</strong> lo que hay en la reserva se reparte entre quienes viajan, y cada uno tiene en la ficha «Your Share of the Supplies» con su peso. Heridas Graves lo cuenta como cualquier otro objeto. Al comer y beber, pesa menos.",
    "<strong>El reparto es justo:</strong> todos acaban igual de cargados para lo que aguantan. Antes cargan los animales, la carreta, las canoas si van por el río y Zongo, si llevan a Faroul y Gondolo. Cada jugador puede pedir llevar más, menos o nada.",
    "<strong>Se ve antes de salir:</strong> quién lleva qué, quién va cargado y cómo quedarían al comprar lo que falta. También en Provisiones, en el Panel.",
    "<strong>Comprar en objetos:</strong> en el mostrador eliges si va a la reserva o a la ficha de alguien.",
    "<strong>Se apaga en los ajustes</strong> (Weight of the supplies). De fábrica, solo pesan si la mesa juega con carga."
  ],
  "1.87.0": [
    "<strong>El agua se compra en odres llenos</strong> y siempre cuesta: 2 sp el odre de medio galón, 3 con la Picadora de carne. La jarra y el barril siguen a ese precio. Si ya le habías puesto precio al agua, revísalo: antes era por galón.",
    "<strong>El mostrador cuenta en lo que se vende:</strong> 20 odres, 2 frascos, 1 saco. Y suma los odres al agua que puede guardar el grupo.",
    "<strong>Recipientes vacíos:</strong> al pasar a la reserva el agua de un barril, una jarra o un odre de los nuestros, dejan de pesar como si estuvieran llenos.",
    "<strong>The Dry Boot repone sola</strong> cada 3 días, con Armería y Botica Ampliadas 2.19.0."
  ],
  "1.86.0": [
    "<strong>Cambia los precios:</strong> agua, comida, ungüento, incienso, recolectores, yesqueros, canoas, equipo de viaje, platos, pociones y remedios. Está en Before leaving, con Change prices, y también en la reserva del Panel. Cosa por cosa o un grupo entero.",
    "<strong>El mostrador vende de todo,</strong> no solo lo que falta. Pones cuánto quieres y el botón dice lo que cuesta. Buy what's missing sigue comprándolo todo de una vez.",
    "<strong>Con la Picadora de carne</strong> las provisiones cuestan más. Si has puesto tú un precio, se queda en ese.",
    "<strong>Una tienda para el viaje:</strong> The Dry Boot, con Armería y Botica Ampliadas 2.18.0. Vende todo lo de este módulo. Ábrela en Shops.",
    "<strong>Provisiones en el compendio:</strong> raciones, ungüento, incienso, recolector, canoa, odre, tienda, cuerda y más, en su carpeta."
  ],
  "1.85.0": [
    "<strong>La ciudad va con el nivel del grupo:</strong> CD, rivales, daño y oro suben en el 5, el 11 y el 17. Con la Picadora de carne, además, +2 a las CD y a los rivales, un dado más de daño y premios mayores. También en los retos de las posadas.",
    "<strong>Preguntar en la ciudad, rehecho:</strong> cada sitio sabe de una cosa. Los muelles, rumores de la selva (de la tabla Chult Rumors de la aventura, con una nota solo para ti de cuánto hay de cierto); el Gran Zoco, los de las posadas; los archivos, notas para orientarse yendo a un lugar; los vendedores de paraguas, el tiempo de mañana; la Ciudad Vieja, si algo es mentira.",
    "<strong>La libreta del grupo:</strong> una pestaña nueva, Heard, con todo lo que han oído, qué día y dónde. Tú ves además cuánto hay de cierto y puedes apuntar pistas tuyas.",
    "<strong>¿Es verdad?</strong> Desde la libreta preguntan en el templo de Savras o en la Ciudad Vieja. A ti te llega una tarjeta y eliges la respuesta.",
    "<strong>Menos clics:</strong> al elegir algo se abre la tirada. Cada opción enseña el bonificador del personaje, y los oficios salen con los que mejor se le dan arriba.",
    "<strong>El día queda escrito:</strong> lo que hizo cada uno en la ciudad va al diario de la expedición, y al pasar la noche avisa de quién no ha hecho nada."
  ],
  "1.84.0": [
    "<strong>De día en Puerto Nyanzaru:</strong> una ventana nueva, A day in the city, en la tarjeta del mapa y en el Panel. Cada personaje tiene dos salidas al día: trabajar, preguntar, pelear en el Coliseo o tomarse el día libre. Tú cambias cuántas.",
    "<strong>Templos:</strong> curan enfermedades y heridas, levantan maldiciones, dicen si un rumor es cierto y dan bendiciones que duran tres días.",
    "<strong>Los bajos fondos:</strong> la Mueca Torcida, el Nido de Devcka y el Cáliz Gris. Dados, peleas, humo, secretos, favores de los príncipes mendigos y el mercado negro.",
    "<strong>Carreras de dinosaurios, cada semana:</strong> se apuesta o se monta, y se corren en el chat, tramo a tramo.",
    "<strong>Sucesos en la calle:</strong> catorce, con su texto para leer, tres maneras de responder y una nota solo para ti. Los de la noche en las posadas siguen igual.",
    "<strong>Las tiendas, a un clic:</strong> eliges qué mercaderes están en la ciudad y los jugadores entran desde la tarjeta del mapa. Necesita Armería y Botica Ampliadas 2.17.0.",
    "<strong>Antes de salir:</strong> una lista con lo que les falta para los días de viaje. Se compra ahí mismo y va a la reserva."
  ],
  "1.83.0": [
    "<strong>Mapas de Volo:</strong> diez, a sitios pequeños de Chult, de 600 a 3.000 po. Se compran en la Tienda Patentada de Volo (Armería y Botica Ampliadas 2.16.0) o se sacan del compendio.",
    "<strong>Para qué sirven:</strong> yendo a ese sitio con el mapa encima, orientarse baja 2 la CD. Cuando un jugador lo estudia, a ti te llega una tarjeta con la dirección, los hexágonos y un botón para ponerlo de destino.",
    "<strong>Cada mapa tiene un error de Volo.</strong> Solo lo ves tú, en esa tarjeta y al llegar al sitio.",
    "<strong>El compendio de objetos, por carpetas:</strong> pociones, remedios, campamento, ropa, agua y víveres, camino y canoa, botiquín, platos, herramientas y mapas. Antes eran dos carpetas con todo mezclado.",
    "<strong>El equipo de viaje y los platos, también en inglés.</strong> Con Foundry en inglés salían en español. Los que ya llevan los personajes cambian solos al entrar, menos los que hayas retocado."
  ],
  "1.82.0": [
    "<strong>Los lugares de los guías son solo del DJ:</strong> ya no salen en la ficha que ven los jugadores ni se mandan al chat. La CD de orientarse solo dice el nombre del guía.",
    "<strong>El trato de cada posada:</strong> cuanto más van, mejor los tratan. En el Lagarto: la primera copa gratis, un rumor más por noche y la suite más barata. En Kaya: el primer tratamiento a mitad de precio, uno más al día y comida para el camino. Está en Rooms, en la tarjeta de cada casa.",
    "<strong>Encargos de la casa:</strong> cuatro en cada posada, con paga. En Rooms, Have the house ask for something. Lo que piden lo ven todos; lo que pasa de verdad, solo el DJ.",
    "<strong>Quien no come</strong> (un forjado, o un no muerto de Transformaciones) ya no se acuesta «sin cenar»: descansa bien y no gasta la reserva.",
    "<strong>Con Inspiración Heroica:</strong> las tiradas de las posadas y del clima ya no ofrecen repetirse desde el chat, porque ahí no cambiaban el resultado."
  ],
  "1.81.0": [
    "<strong>Adónde los lleva cada guía:</strong> al elegir guía hay una pestaña nueva, Places, con los lugares a los que sabe llegar y de los que solo ha oído hablar, lo que dice de cada uno y a cuántos hexágonos están. Desde ahí se pone el destino.",
    "<strong>¿Adónde van?</strong> Arriba se elige un lugar y quedan encendidos solo los guías que lo conocen.",
    "<strong>Sirve al viajar:</strong> si van a un lugar donde el guía ha estado, orientarse baja 2 la CD. Si solo ha oído hablar de él, baja 1.",
    "<strong>Para los jugadores:</strong> Share in chat manda a todos los lugares que conoce. También salen en la ficha del guía.",
    "<strong>Solo para el DJ:</strong> los lugares que un guía se calla. Con lealtad 10 los cuenta y sabe llevarlos. Y al entrar en un lugar que conoce, tu tarjeta trae lo que sabe de él."
  ],
  "1.80.0": [
    "<strong>El spa de Kaya:</strong> jacuzzi, baño de barro, masaje profundo, de pies y de cabeza, y un día de spa con jacuzzi, masaje y mascarilla a mejor precio. Están en Care.",
    "<strong>El patio del Lagarto:</strong> piscina, barbero del bazar y el masaje del estibador, que a veces sale mal.",
    "<strong>Mejor acompañados:</strong> si dos del grupo entran el mismo día al jacuzzi o a la piscina, suben 1 de moral los dos.",
    "<strong>Tres tratamientos al día</strong> por personaje, como mucho. La ropa, el corte y el barbero no cuentan.",
    "<strong>Retos, con apuesta y rival:</strong> pulso, cuchillos y duelo de copas en el Lagarto. El duelo va copa a copa y acaba en la Sangre de Amn (CD 22). También se puede contar una hazaña en el Lagarto o subir al escenario de Kaya por propinas. Uno de cada al día, con su botón en el chat."
  ],
  "1.79.0": [
    "<strong>Descansar en la posada tiene botones:</strong> Long rest y Short rest, en la ventana y (el largo) en la tarjeta del mapa de la ciudad. El corto le abre a cada jugador el suyo, para gastar Dados de Golpe.",
    "<strong>La noche en la ciudad hace lo mismo que el amanecer de la selva</strong> cuando toca: mantenimiento de forjados, lo que da el guía por la mañana, favores que se acaban y comida que se estropea. Deja su página en el diario. Aquí y en la selva, la tarjeta dice qué recuperó cada uno.",
    "<strong>La comida cuenta:</strong> quien no paga la comida cena de la carta o de la reserva. Sin cenar, el descanso no le quita cansancio.",
    "<strong>El alcohol usa las reglas de Armería y Botica Ampliadas</strong> (2.15.0 o posterior): ebriedad, resaca al día siguiente y, si se hace costumbre, adicción. El caldo levantamuertos quita la resaca. En el Lagarto lo sirven más fuerte (CD +2) y hace más efecto.",
    "<strong>Sangre de Amn:</strong> la más dura. CD 22 siempre, y 3 niveles de ebriedad si falla.",
    "<strong>Con Rest Recovery:</strong> dormir ya no quita el cansancio de una enfermedad ni el de no haber comido, y la noche espera a que termine su descanso antes de seguir. El descanso corto abre su ventana.",
    "<strong>¿Funcionan los efectos?</strong> En el diagnóstico, «Efectos de la carta» los prueba todos en tu Foundry con un personaje temporal."
  ],
  "1.78.0": [
    "<strong>La carta de las posadas, ordenada:</strong> por apartados (platos, sin alcohol, licores, cuidados, para el camino…), con filtros por grupo y por para qué sirve, buscador, orden por precio o nombre, y casillas para ver solo lo que hoy haría efecto o lo que alcanza.",
    "<strong>28 cosas nuevas</strong> entre las dos casas: caldo para la resaca, lavado de ropa, siesta que devuelve un Dado de Golpe, jabón para el camino, helado de coco, langosta, clase de baile, y una carrera de lagartijas para apostar. Llevan una estrella; se quitan con una casilla en la pestaña de cuartos.",
    "<strong>La cuenta:</strong> una pestaña con lo que ha gastado cada uno, día por día. Y arriba de la carta, lo que cada personaje ya ha tomado hoy.",
    "Corregido: si dos jugadores pedían a la vez, a uno le daba error, y una botella usada en ese momento se perdía. Los dados y las cartas del compendio ya no gastan el efecto de la posada al usar su propia tirada."
  ],
  "1.77.0": [
    "<strong>Las posadas se abren desde el mapa de la ciudad:</strong> en una escena con «Nyanzaru» en el nombre, la tarjeta de la expedición enseña El Lagarto Atronador y Kaya. También hay un botón con una cama en los controles de escena y otro en el diario de cada posada.",
    "<strong>Todo lo de la carta hace algo y tiene su historia:</strong> panes, quesos, los nueve cócteles, puros, pipas, tratamientos. De cada clase solo cuenta lo primero del día, y se pasa al amanecer.",
    "<strong>Kaya cobra el doble</strong> por la carta (la cama, no). A cambio, en su mesa los efectos duran 4 horas. Cada posada tiene un selector para cambiarlo.",
    "<strong>Se puede comer sin alojarse</strong>, y pedir una ronda para todos. Las botellas, el tabaco y los juegos van a la mochila y funcionan al usarlos.",
    "La salvación de quien bebe es ahora un botón. Con Armería y Botica Ampliadas, quien falla suma la intoxicación solo."
  ],
  "1.76.0": [
    "<strong>El Lagarto Atronador y la Casa de Reposo de Kaya:</strong> en Puerto Nyanzaru, sin un día en marcha, sale el botón Inn. Cada uno elige cuarto y se pasan de 1 a 10 noches: cobra, da el descanso largo, pasa la fecha y se para si hay una enfermedad, una herida grave, falta dinero o se acaba lo pagado al guía.",
    "<strong>La carta</strong> se lee de sus diarios de las dos posadas, con sus precios. Cada uno pide lo suyo, y lo que tiene efecto lo hace solo. Las raciones y los recuerdos van a la mochila.",
    "<strong>Rumores:</strong> llegan solo al DJ, con lo que hay de cierto, y un botón para contarlos en la mesa.",
    "En la ciudad la moral sube un poco: hasta +1 en el Lagarto y hasta 0 en Kaya. No da virtudes. Todo está en el manual, en «Posadas de Puerto Nyanzaru»."
  ],
  "1.75.3": [
    "<strong>Roshan, historia afinada:</strong> cuadran las cuentas del final y hay una pista más. Sus cifras y rasgos no cambian.",
    "La ficha que ya esté en Actores no se toca: para ver la nueva, bórrenla y tráiganla otra vez."
  ],
  "1.75.2": [
    "<strong>Beatrix, historia afinada:</strong> se cierran los huecos de la noche en que se fue, y hay cómo cumplir su primera misión. Sus cifras y rasgos no cambian.",
    "La ficha que ya esté en Actores no se toca: para ver la nueva, bórrenla y tráiganla otra vez."
  ],
  "1.75.1": [
    "<strong>Lyricus, historia afinada:</strong> cuadran las fechas y lo que se encuentra en la selva, y Dungrunglung queda como en la aventura. Sus cifras y rasgos no cambian.",
    "Como con Trece, la ficha que ya esté en Actores no se toca: para ver la nueva, bórrenla y tráiganla otra vez."
  ],
  "1.75.0": [
    "<strong>Trece, historia reescrita:</strong> menos casualidades y más decisiones. Cada cosa pasa por culpa de la anterior, las pistas van ordenadas por lo que ayudan a descubrir y los finales dicen qué cuesta cada uno. Sus cifras y rasgos no cambian.",
    "Si ya tenían su ficha en Actores, se queda como estaba. Para ver la nueva, bórrenla y tráiganla otra vez desde la pestaña Expedición o desde el compendio de personajes."
  ],
  "1.74.1": [
    "<strong>El cofre del grupo ya no viaja:</strong> si lo tienen hecho como personaje, dejaba de ser un cofre y comía, bebía, contaba para la moral y hasta le podía caer un rayo. Ahora se reconoce solo (sin niveles y sin jugador, o un montón de Item Piles). Lo que guarda sigue contando para la reserva y el equipo de secado.",
    "Si alguna vez se equivoca, en «Quién va y quién sale en la tarjeta» se le pone Viajero o Animal."
  ],
  "1.74.0": [
    "<strong>La velada ya no es de todas las noches:</strong> al terminar se tira 1d4, que son las noches hasta la siguiente. Eligiendo una cada noche, casi nadie llegaba a quebrarse. Contar historias espera lo mismo, porque cuenta como velada. Recordar a los caídos no espera.",
    "<strong>Refugio y fuego:</strong> si alguien elegía la actividad Refugio, quien lo ayudaba no sumaba su dado. Ahora sí. Desde la tarjeta ya funcionaba.",
    "<strong>Picadora de carne y enfermedades:</strong> el manual decía +2 a sus CD, pero no se aplicaba. Ahora cuenta en el contagio, en la salvación de cada mañana y al cuidar enfermos. Se cambia o se quita en las reglas («+ a las CD de enfermedad»). La clínica de Heridas Graves sigue igual: ya sumaba la suya.",
    "La CD de Contar historias, Construir, Mantenimiento, Refugio y Cuidar enfermos dice aparte lo que añade la Picadora.",
    "<strong>El test de la moral se lee mejor:</strong> varias respuestas eran confusas, y tres preguntas daban por hecho cosas que quizá no pasaron. Quien ya lo hizo no tiene que repetirlo."
  ],
  "1.73.0": [
    "<strong>Moral, cuatro rasgos que ya no hay que recordar:</strong>",
    "<strong>Voz de mando:</strong> a cada compañero le sale una casilla con +1d6 en la ventana de cualquier tirada de d20. Se marca una vez y se gasta; si no la usa, se va al día siguiente. Pide AC5e.",
    "<strong>Sangre fría:</strong> se elige la tirada en una lista. Si es de la expedición (actividades, marcha, salvaciones), el 15 se pone solo; si es otra, la tarjeta dice el total nuevo.",
    "<strong>Arrebato:</strong> con Midi-QOL, le devuelve la acción de ese turno.",
    "<strong>Temerario:</strong> los ataques contra él tienen ventaja en la primera ronda de cada combate. Pide AC5e."
  ],
  "1.72.1": [
    "<strong>Entrar al mundo es más rápido para el DJ:</strong> un arreglo de efectos viejos se repetía en cada entrada y recorría todas las fichas de todas las escenas. Ahora se hace una vez y no vuelve.",
    "Las ventanas abiertas se redibujan una sola vez cuando llegan varios cambios seguidos, como al amanecer."
  ],
  "1.72.0": [
    "<strong>El test de la moral es más grande:</strong> 19 preguntas con seis respuestas cada una, 12 virtudes (antes 8), 14 falencias (antes 8), más cosas que animan o no se soportan y una pregunta nueva: qué hace tu personaje cuando ya no da más.",
    "<strong>Quebrarse tiene siete resoluciones</strong> en vez de cuatro: encerrarse, darse cuenta a tiempo, crecerse…",
    "<strong>Más maneras de salir de una falencia:</strong> un compañero puede hablarle (CD 13, y su apoyo no tira), puede desahogarse en el campamento, y algunas veladas la calman. Hay dos veladas nuevas: Lo bueno del día y Hablar claro.",
    "<strong>Quien ya hizo el test conserva lo suyo.</strong> Si el DJ quiere, «Repetir el test» lo vuelve a mandar sin tocar la moral.",
    "El manual lo explica todo en dos páginas: Moral de cada uno y El test de la moral."
  ],
  "1.71.1": [
    "<strong>Para quien le vaya lento:</strong> cada jugador puede apagar la lluvia y la niebla solo en su pantalla (ajustes del módulo, «Lluvia y niebla en mi pantalla»). A los demás no les cambia nada, y las reglas del clima siguen igual.",
    "El HUD de la expedición ya no se rehace cuando no ha cambiado nada."
  ],
  "1.71.0": [
    "<strong>Azaka y la sorpresa:</strong> si el grupo elige sorprender lo que viene, al empezar el combate los enemigos llevan ya el estado «sorprendido», y a cada uno se le quita al acabar su primer turno. Antes solo lo decía la tarjeta.",
    "<strong>Puntos de golpe del alba</strong> (Shago, Hew, Musharib, Artus y otros): si alguien hace el descanso largo desde su hoja, ya no los pierde. Y con «Descanso largo al amanecer: Nunca», el guía reparte lo suyo igual.",
    "<strong>Fichas de Roshan, Beatrix, Lyricus y Trece:</strong> los reflejos de Beatrix y «Ya había salido» de Trece dejan el daño a la mitad; el caparazón de Roshan lo deja quieto, y «¡Agáchate!» da el +2 a la CA; la daga de Lyricus pide sola la salvación de veneno; la carta sin nombre impide curarse. Con Midi-QOL, cada reacción se ofrece solo cuando toca, y los efectos se quitan solos con DAE.",
    "<strong>Ojo:</strong> las fichas que ya están en tu mundo no se tocan. Para tener las nuevas, borra la del guía y vuelve a traerla."
  ],
  "1.70.0": [
    "<strong>Los guías de la aventura ya tienen cara:</strong> Salida, Azaka, Hew, Shago y los demás salen con su retrato al elegir guía, en su ficha y en el HUD, como los de la mesa. Artus Cimber sigue con su icono.",
    "Cuando un guía habla en el chat (al contratarlo, al subir de confianza, al hacer un favor), su cara sale en la tarjeta. Si tiene un actor con imagen propia, se usa la tuya."
  ],
  "1.69.0": [
    "<strong>Tarjetas de los guías de la aventura:</strong> Azaka, Eku, Faroul y Gondolo, Hew, Musharib, Qawasha, River Mist y Flask of Wine, Salida y Shago tienen su propia carta, con el mismo estilo que las de Roshan, Beatrix, Lyricus y Trece. Cada una con su letra, en español latino y con el carácter de siempre: Salida sigue sin hablar bien de nadie.",
    "Se enseñan igual: «Enseñar su tarjeta», al elegir guía o en la pestaña Expedición. Ninguna cuenta lo que el guía calla."
  ],
  "1.68.0": [
    "<strong>Transformaciones de Grim Hollow:</strong> un vampiro, un liche o un primordial ya no pide agua ni comida y no enferma, sin tocar ningún ajuste. Si prefieres que uno coma, márcalo en «El grupo».",
    "<strong>Licántropos en el grupo</strong> (con Transformaciones 1.16): su olfato baja 2 la CD de cazar, y se ve en la tirada, el Panel y el HUD. La luna roja los llama al acabar el campamento."
  ],
  "1.67.0": [
    "<strong>Camino recorrido:</strong> las líneas del viaje en el mapa de Chult se van apagando y se borran solas a los 10 días. El plazo se cambia (o se apaga) en el Panel, pestaña Expedición. <strong>Ojo:</strong> si quieres conservar las que ya tienes, pon «Nunca» antes del próximo amanecer.",
    "<strong>Borrar el camino:</strong> un botón en esa misma sección las quita todas en el momento y, si marcas la casilla, el grupo olvida también los hexágonos conocidos.",
    "<strong>Cancelar el día:</strong> si ya habían acampado, su línea también se borra. Antes, al repetir el día, salía dos veces."
  ],
  "1.66.6": [
    "<strong>Tormenta de ceniza volcánica:</strong> apenas se ve nada, así que los vigías de día van con −10. Orientación +4 y caza +3, como decía su tarjeta."
  ],
  "1.66.5": [
    "<strong>Manual al día:</strong> la página del clima explica ya los 72 sucesos (faltaban 29), y las demás cuentan la velada en el campamento, el aviso de heridas por tratar, las armaduras transpirables, todas las reglas que se apagan y el compendio de personajes.",
    "<strong>Tormenta de ceniza volcánica:</strong> era más dura de lo que decía su tarjeta (orientación +6, caza +5 y vigías −10). Ahora orientación y caza hacen lo que dice: +4 y +3.",
    "<strong>Tarjetas del clima:</strong> cuatro sucesos no avisaban de que desgastan el equipo, y el moho negro, de que ayuda a encontrar hierbas."
  ],
  "1.66.4": [
    "<strong>Faroul y Gondolo:</strong> cuando su favor saca la historia (un 3), ahora sí sube la moral de cada personaje. Con la moral individual encendida no hacía casi nada.",
    "<strong>Trece:</strong> si lo despiden a media jornada, lo que dé la carta de hoy en las hojas (iniciativa, ventajas, velocidad) dura hasta el amanecer, como el resto de la carta."
  ],
  "1.66.3": [
    "<strong>Tarjetas de Roshan, Beatrix, Lyricus y Trece:</strong> texto nuevo. Cada uno cuenta qué sabe, qué sitios conoce, qué busca y cuánto cobra. Trece enseña las tres cartas que echó antes de que ustedes llegaran.",
    "<strong>Nombres de lugares:</strong> Fuerte Beluarian, Campamento Venganza, Fondeadero Jahaka y Dedo de Fuego se llaman igual en todas partes."
  ],
  "1.66.1": [
    "<strong>HUD y panel más ligeros:</strong> con una expedición larga se redibujaban despacio, porque releían el diario entero muchas veces. Ahora lo leen una sola.",
    "<strong>Textos:</strong> dos frases que no sonaban a la mesa, corregidas."
  ],
  "1.66.0": [
    "<strong>Tarjetas para los jugadores:</strong> Roshan, Beatrix, Lyricus y Trece traen su carta de presentación, cada uno con su letra y su papel, como las de los guías de la aventura.",
    "<strong>Enseñar su tarjeta:</strong> botón nuevo al elegir guía y en la pestaña Expedición. La abre en la pantalla de todos los conectados. Los jugadores pueden volver a verla en la ficha del guía."
  ],
  "1.65.1": [
    "<strong>Roshan, Beatrix, Lyricus y Trece</strong> tienen su historia completa en la ficha: de dónde vienen, qué saben, qué callan, lo que ni ellos mismos saben, pistas para el grupo, cómo puede acabar y qué pasa si se cruzan entre ellos. Es solo para ti: los jugadores no la ven.",
    "<strong>Si ya tenías alguna de sus fichas en el mundo</strong>, no cambia sola. Bórrala y pulsa <em>Traer su ficha</em> en la pestaña Expedición. Si la habías retocado, copia antes lo tuyo."
  ],
  "1.65.0": [
    "<strong>Guía nuevo: Trece.</strong> Un forjado viejo, cartomante y clérigo de Tymora, serio y buena gente. Cobra 15 po al día (450 po por 30 días), o 10 si prometen no preguntarle por su trabajo: hay una casilla al pagarle y un botón en la pestaña Expedición. No duerme, así que de noche vigila él.",
    "<strong>Sus ramas:</strong> <em>El mercado negro</em> (tiendas más baratas y un frasco de contrabando en cada alijo; con Armería y Botica 2.11.8) o <em>El tarot</em>: una carta cada amanecer que vale todo el día. Empieza con los números, sigue con las figuras y acaba con los 22 arcanos mayores, cada uno con su efecto.",
    "<strong>Su favor:</strong> cada 4 días lanza la moneda de Tymora por cada uno y cura; con cara, el doble.",
    "<strong>Mantenimiento:</strong> Trece también lo necesita, y es un modelo viejo: 10 po por noche, que pone él, y alguien que le eche una mano. Su fila sale en el campamento aunque no esté en el grupo.",
    "<strong>Trae su ficha</strong>, de desafío 11, con sus conjuros de adivinación ya preparados. Su historia tiene pistas y tres finales: léela antes de contratarlo, en el apartado del DJ de su biografía."
  ],
  "1.64.0": [
    "<strong>Guía nuevo: Lyricus Notadorada.</strong> Un grung bardo, coqueto y buena gente, con una rana al hombro. Cobra 4 po al día (100 po por 30 días), o en historias. Huele el agua, anima al grupo y con él nadie coge fiebres de mosquito, pero no se calla: espanta la caza y de noche ensaya.",
    "<strong>Su favor:</strong> cada 4 días, una canción a petición: para animar (inspiración), para dormir (noche más tranquila) o para caminar (1 hexágono más). Cada una empieza con un verso suyo. Lo sentimos.",
    "<strong>Sus ramas:</strong> <em>La música</em>, que es buena, o <em>La poesía</em>, que es tan mala que las bestias se van.",
    "<strong>Trae su ficha</strong>, con retrato y token, como Roshan y Beatrix."
  ],
  "1.63.0": [
    "<strong>Guía nueva: Beatrix Flint.</strong> Una tabaxi pistolera, alegre y despistada, que viene de muy lejos. Cobra 9 po al día (225 po por 30 días). Cada 2 días limpia el equipo de todos y quita desgaste; ayuda a los vigías de día y a la caza, pero de noche se distrae.",
    "<strong>Su favor:</strong> cada 4 días repasa el equipo de todo el grupo, y hoy y mañana suman +1 al daño con armas. <strong>Sus ramas:</strong> <em>La niña de la puerta</em> (mantenimiento) o <em>Lo que hacían los clientes</em> (pelea).",
    "<strong>Trae su ficha</strong>, con retrato y token. Con <strong>Armería y Botica 2.11.7</strong> también deja a punto las armas de fuego.",
    "<strong>Roshan Blackwater:</strong> su barco es <em>La Santa Sofía</em>, y su historia cuenta ya con que Lucky Jack pueda ir en el grupo. Si ya tenías su ficha en el mundo, bórrala y pulsa <em>Traer su ficha</em> en la pestaña Expedición.",
    "<strong>Elegir guía:</strong> filtro nuevo, <em>Equipo cuidado</em>."
  ],
  "1.62.0": [
    "<strong>Guía nuevo: Roshan Blackwater.</strong> Una tortuga tuerta, amargada y tacaña, que llevaba las cuentas de un barco pirata. Cobra 20 po al día (600 po por 30 días). Busca alijos mejor que nadie y conoce la costa y Jahaka Anchorage, pero es muy torpe.",
    "<strong>Su favor:</strong> cada 5 días los lleva a un escondite, con oro y un alijo. <strong>Sus ramas:</strong> <em>El oficio</em> (más alijos y oro en cada uno) o <em>La tripulación</em> (mejores guardias, cena y combates).",
    "<strong>Trae su ficha</strong>, con retrato, token, rasgos, ataques y equipo. Entra sola en Actores al contratarlo, y está en el compendio nuevo <em>Expedición por Chult · Personajes</em>.",
    "<strong>Elegir guía:</strong> filtro nuevo, <em>Botín</em>, en «¿Qué necesitan?»."
  ],
  "1.61.1": [
    "<strong>Cerrar el cuadro de una tirada</strong> ya no cuenta como fallo en las actividades ni en la orientación: se puede tirar otra vez.",
    "<strong>Moral de cada uno:</strong> la falencia dice cuánto le queda, su efecto se quita al apagar la regla, los muertos dejan de contar y, si se repite el test, la falencia nueva vuelve a ser secreta.",
    "<strong>El día sin avanzar</strong> cuenta como día sin viajar: nadie pasa de +2 y el plan de mañana ni suma ni resta.",
    "<strong>El test</strong> llega a quien lleva al personaje, y quien lleva dos recibe los dos. Ventanas y HUD repasados, también en estrecho y con el tema claro."
  ],
  "1.61.0": [
    "<strong>Moral de cada uno:</strong> cada personaje lleva su moral, de −5 a +5. Con +5 tiene lista su <em>virtud</em>, de un solo uso. Con −5 se quiebra y le puede salir su <em>falencia</em> hasta el amanecer siguiente. Después, vuelta a 0. Está en la pestaña <em>Expedición</em>, y se apaga en las reglas.",
    "<strong>El test:</strong> una charla de guardia de trece preguntas de la que salen la virtud, la falencia, lo que anima al personaje, lo que no soporta y su apoyo. Mándalo con <em>Mandar el test</em>. La falencia es secreta para el jugador hasta su primer quiebre.",
    "<strong>Apretar los dientes:</strong> una vez al día en todo el grupo, alguien repite una actividad o una salvación fallada por 2 de moral.",
    "<strong>La velada:</strong> cada noche, en el campamento, el grupo elige historias, música, cena, dados, plan de mañana o recordar a los caídos. Todos suben 1, hasta +2.",
    "<strong>Tus botones:</strong> <em>Moral alta</em> da la virtud ya, <em>Moral baja</em> quiebra ya y <em>Tentarlo</em> pone la tentación en el chat. En los ajustes hay un ritmo (lento, normal o rápido) y en las reglas, falencias suaves, solo para interpretar.",
    "<strong>El ánimo del grupo</strong> pasa a ser la media de todos y cuenta para la orientación y los vigías. Cada uno suma o resta su propio dado en las actividades. Todos empiezan en 0."
  ],
  "1.60.0": [
    "<strong>Ventanas que se quedaban pegadas:</strong> en la ficha del guía y en los demás cuadros se desplaza ya el contenido, con los botones siempre a la vista.",
    "<strong>Elegir la rama del guía:</strong> los jugadores tienen por fin su botón, <em>Queremos…</em>, en la ficha del guía. Sale en el chat y tú lo confirmas allí. Al elegirla tú, basta un clic, y si no se puede, dice por qué.",
    "<strong>Reiniciar guías:</strong> botón nuevo en la pestaña Expedición. Borra lo vivido con el de ahora o con todos.",
    "<strong>Picadora de carne:</strong> ir contra los valores del guía quita también 2 de confianza, y engañarlo o maltratarlo, 4. Si pierde un rango, la rama elegida se queda."
  ],
  "1.59.0": [
    "<strong>Curar, al acampar:</strong> con Heridas Graves 3.22.0, el aviso de heridas por tratar llega al montar el campamento, en una sola tarjeta, y no al amanecer.",
    "<strong>Lealtad del guía, explicada:</strong> los tres botones del DJ dicen que lo que suman o restan es lealtad (+1d4, −1d4 y −2d4) y, al pasar el ratón, cuándo usarlos. El manual lo cuenta con una tabla y un ejemplo."
  ],
  "1.58.1": [
    "<strong>Al cargar el mundo:</strong> si un efecto antiguo acababa de borrarse, los demás de ese personaje se quedaban sin poner al día. Corregido."
  ],
  "1.58.0": [
    "<strong>El equipo se ensucia antes de estropearse:</strong> 16 climas más tienen botón en su tarjeta. Según el clima, el equipo queda <em>empapado</em> (−5 pies de velocidad), <em>lleno de arenilla</em> (desventaja en Sigilo, y las armas de fuego quedan sucias) o con <em>moho en las correas</em> (−2 a la iniciativa).",
    "<strong>Cómo se quita:</strong> <em>Mantenimiento de equipo</em> limpia el de todo el grupo. Lo empapado también se seca con el fuego encendido o con un amanecer despejado. Si vuelve a caer algo encima sin haberlo limpiado, un objeto se desgasta.",
    "<strong>Desgaste corregido:</strong> un arma desgastada resta solo al atacar con ella (antes restaba a todas las del personaje), y una armadura, solo mientras se lleva puesta. Lo que ya estuviera desgastado se corrige solo.",
    "<strong>También desgastan</strong> la granizada y la selva anegada."
  ],
  "1.57.1": [
    "<strong>Fichas a la altura:</strong> las 18 pociones de expedición tienen ya su descripción de libro (cómo son y qué hacen, sin tecnicismos), y los 32 remedios dejan de hablar de otros módulos. Las que ya repartiste se actualizan solas.",
    "<strong>Arreglado:</strong> los remedios comprados en las tiendas de Armería y Botica no se reconocían al usarlos. Ahora valen igual, también los que ya tuvieran.",
    "<strong>Tiendas y botín:</strong> pociones y remedios salían con su clave interna («bitterBark») en vez de su nombre.",
    "La <em>Poción de sangre fría (superior)</em> dice ya que ese día basta con la mitad de agua, que lo hacía y no lo contaba."
  ],
  "1.57.0": [
    "<strong>Los objetos de Amethyst Dragon hacen algo:</strong> 23 eran solo texto. Las túnicas dan ventaja contra el calor, las pieles contra los temblores, la carreta lleva 40 galones, y los 15 platos se comen desde la hoja, con su efecto y contando para el ánimo.",
    "<strong>Los cinco repetidos con Armería y Botica tienen papel propio:</strong> <em>Sarta de cuentas de agua</em> y <em>Ristra de azote del hambre</em> entran solas en la cena si falta agua o comida; el <em>Barrilete de ron de Sam</em> ayuda en canoa; la <em>Tetera de sidra</em>, contra el frío; y el <em>Frasco de estómago puro</em>, si bebes agua sin hervir. Los que ya tuvieran se cambian solos, con lo que les quedaba.",
    "<strong>El equipo cuenta en las escenas del clima:</strong> cuerda para vadear, palo de sondeo en un socavón, arnés en la galerna, machete ante un incendio… Da ventaja o deja la pérdida a la mitad, y la tarjeta dice qué ayudó y de quién era.",
    "<strong>Seis objetos nuevos</strong> para los peligros que no tenían quien los parase: escudo de caparazón, flotadores de canoa, ceniza contra hormigas, amuleto de Savras, manta ignífuga y silbato de hueso.",
    "<strong>Alijos:</strong> ahora sí traen equipo de viaje, según lo que vale. Las tablas se rehacen solas.",
    "<strong>Arreglado en las tiendas:</strong> lo que viene en paquete (sales, yesca, bálsamos…) se compra entero. Antes daban una unidad al precio de todas."
  ],
  "1.56.0": [
    "<strong>Un solo Herbolario, el de Armería y Botica Ampliadas.</strong> Expedición llevaba una copia antigua de las hierbas, los remedios de Medicina Herbal y Medica Plantarum, con su ventana y su compendio. Fuera: ahora las busca y se las pide a Armería y Botica, que tiene más y mejores.",
    "<strong>No se pierde nada:</strong> al abrir el mundo, lo que repartió la copia antigua se pasa solo, con su cantidad, sus dosis, las fórmulas aprendidas y las adicciones. Las <em>Hierbas medicinales de Chult</em> se quedan, que son de aquí y las usa Heridas Graves.",
    "<strong>El clima y el guía cuentan al forrajear hierbas:</strong> la ventaja de la humedad se anunciaba, pero en el campamento no se sumaba. Y la <em>Antiplaga</em> de Armería y Botica protege de las enfermedades de Chult."
  ],
  "1.55.4": [
    "<strong>Más plantas al forrajear:</strong> con Armería y Botica, el forrajeo y los alijos usan la tabla de su Herbolario, que incluye la flora de <em>Amethyst Dragon</em>. Antes solo podían salir las de Hamund. Llegan sin identificar, como las demás."
  ],
  "1.55.3": [
    "<strong>Hierba activa en el HUD:</strong> con el Herbolario de Armería y Botica, el icono de la hierba que lleva encima cada uno no salía nunca. Ahora sale, y al pulsarlo abre su Herbolario.",
    "<strong>Herbolario propio</strong> (sin Armería y Botica): el cansancio de después se pone una vez, no una por ordenador conectado; el descanso largo apaga la hierba activa; unos <em>Útiles de herbolario</em> ya no dan el máximo de cargas; y los envases vacíos desaparecen.",
    "<strong>Pesadillas de las esporas:</strong> se quitan también cuando descansa el jugador desde su ordenador."
  ],
  "1.55.2": [
    "<strong>Armaduras transpirables:</strong> con Armas Ampliadas 2.7.50, quien lleve una armadura <em>Transpirable</em> (coraza, madera, corteza, mimbre…) no hace la salvación por ir acorazado con calor. La de quedarse sin agua sigue igual."
  ],
  "1.55.1": [
    "<strong>Ver los dados de la expedición:</strong> botón nuevo en la pestaña Herramientas que tira los cinco juegos 3D a la vez, solo en tu pantalla y sin tocar el viaje.",
    "<strong>Lluvia ligera:</strong> su 1d2 no tiene modelo 3D y ahora se pide expresamente con el dado normal, con el color de la tormenta."
  ],
  "1.55.0": [
    "<strong>Dados nuevos en 3D (Dice So Nice):</strong> antes solo cambiaba el color. Ahora cada tipo de tirada tiene su juego esculpido: tormenta con rayos para el clima, espesura con brújula para la orientación, escamas y zarpazos para el peligro, brasas para el campamento y oro con gemas para los alijos.",
    "<strong>Arreglado:</strong> si quien tiraba usaba un juego de dados con modelo 3D propio, los dados de la expedición no se veían.",
    "Los cinco juegos salen también en los ajustes de Dice So Nice, por si alguien quiere usarlos siempre. El ajuste «Dados temáticos» los sigue apagando."
  ],
  "1.54.3": [
    "<strong>Más ligero:</strong> el HUD y el panel leen los ajustes una sola vez y no en cada dato. Se nota sobre todo con muchos módulos.",
    "<strong>Arreglado:</strong> el error «efecto del guía» que salía en la consola al arrancar. El efecto del guía se reparte cuando el mundo ya ha cargado."
  ],
  "1.54.2": [
    "<strong>Heridas Graves, arreglado:</strong> el campamento decía siempre que no había heridos y la pestaña Grupo no los marcaba. Ahora cuentan, también en el aviso de noche húmeda.",
    "<strong>HUD:</strong> la gota de sangre de cada personaje abre la clínica con él."
  ],
  "1.54.1": [
    "<strong>Elegir guía, arreglado:</strong> al marcar uno de los de abajo, la ventana se desplazaba y dejaba un hueco vacío.",
    "<strong>Elegir guía, más fácil:</strong> botones «¿Qué necesitan?» que apagan a quien no ayuda en eso, y la ficha en tres pestañas (la ficha, sus ramas y lo que solo sabes tú).",
    "<strong>Animales fuera de las guardias:</strong> la tarjeta del HUD enseñaba papeles viejos de quien ya no participa. Los animales van ahora aparte, en su propia fila, y el guía contratado no sale repetido.",
    "<strong>«Quién va en la expedición»:</strong> botón nuevo en la tarjeta y en la pestaña Grupo. Para cada uno eliges si viaja como viajero o como animal, y si sale en la tarjeta."
  ],
  "1.54.0": [
    "<strong>Ramas para los guías:</strong> cada uno tiene dos, con tres rangos, y el grupo elige una para siempre. Se abren con la <strong>confianza</strong>, que se gana viajando con ellos y nunca baja. Los guías que ya tenían conservan lo que han vivido con ustedes.",
    "<strong>Fichas más claras:</strong> cada rango dice qué enseña y, debajo, lo que hace en números. «Cómo se leen los números» explica CD, vigías, encuentros, lealtad y confianza.",
    "<strong>Guía nuevo: Artus Cimber y Dragonbait.</strong> No cobran, sacan agua limpia del aire y Artus puede usar el Anillo del Invierno. Pero los gigantes de escarcha lo buscan: hay un rastro que crece cada día y que solo ves tú.",
    "<strong>Doce enfermedades nuevas</strong> con su remedio: fiebre amarilla, chikungunya, rabia, tifoidea, enfermedad del sueño, fiebre del caracol, úlcera de los jejenes, y cinco que solo existen en Chult. La malaria y el dengue ya estaban, y ahora se llaman así. Los mosquitos traen una fiebre al azar por amanecer, no varias.",
    "<strong>Secar comida:</strong> actividad de campamento nueva. Con el equipo de secado y ahumado, fuego y sal de curar, lo que sobra de la cena pasa a la reserva y no se estropea. Los dos objetos están en el compendio.",
    "<strong>Reglas:</strong> las enfermedades tienen su propia sección, con el interruptor y la CD de cada una. Once salían sin nombre.",
    "<strong>Arreglos:</strong> la crónica, el resumen y el diario ponían el texto entero de la tabla en lugar del nombre del encuentro (también en los días ya guardados); «Exponer» ya no ofrece enfermedades por casualidad (los kamadan no dan la fiebre de la risa)."
  ],
  "1.53.1": [
    "<strong>Manual al día:</strong> página nueva del HUD, tabla con todas las actividades del campamento, las 18 pociones, y las hierbas sin identificar. Los ajustes, las herramientas y los demás módulos están repasados uno a uno.",
    "<strong>Corregido en el manual:</strong> las CD de las enfermedades (había dos tablas distintas), cuándo hay ventaja por terreno conocido, y el desgaste de los constructos, que salía como si fuera el cansancio.",
    "<strong>Reglas de viaje:</strong> el journal distingue las CD de la aventura de las del módulo.",
    "El historial de versiones del manual ya se actualiza solo."
  ],
  "1.53.0": [
    "<strong>Ir sin guía ahora pesa:</strong> orientación +3 CD, encontrar agua +2, forrajeo +2 y más encuentros de día. No cuenta donde ya habían estado. «Sin guía» es una opción más al elegir, y las cifras se cambian en las reglas.",
    "<strong>Hierbas del forrajeo en el Herbolario de Armería y Botica:</strong> llegaban con una marca que ese módulo no leía, y no se podían identificar. Ahora llegan sin identificar y se identifican allí. Las que ya tenían se pasan solas al abrir el mundo.",
    "<strong>Arreglo:</strong> la ventaja al orientarse por un hexágono conocido salía todos los días. Ahora solo al volver a un sitio donde ya habían estado.",
    "<strong>Arreglos:</strong> cancelar el día devuelve el favor del guía; el diagnóstico reconoce al guía como orientador; al despedirlo, deja de orientar.",
    "Las hierbas de los alijos también llegan sin identificar, y sin identificar no se pueden usar."
  ],
  "1.52.0": [
    "<strong>Cada guía es único:</strong> tiene un favor que nadie más hace. Azaka rodea un encuentro o los deja sorprenderlo, Eku quita cansancio, Musharib levanta un muro para la noche, Shago los cubre con puntos de golpe temporales…",
    "<strong>La lealtad cuenta:</strong> cambia sola según cómo viajen, porque cada guía tiene sus gustos. Con 10 o más, su pega desaparece y su favor mejora.",
    "<strong>Metas y legados:</strong> ayúdenlo con lo que busca, en tres pasos, y su legado es del grupo para siempre, aunque el guía se vaya.",
    "<strong>HUD:</strong> el guía tiene su franja, con el favor a un clic (los jugadores lo piden y el DJ lo concede). El lugar, el clima y el ánimo están mejor agrupados.",
    "<strong>Elegir guía</strong> es ahora una lista con la ficha de cada uno al lado.",
    "Se puede apagar en las reglas: «Lealtad, favores y legados de los guías»."
  ],
  "1.51.1": [
    "<strong>Guías con sus precios de mesa:</strong> la lista va de la élite a los desesperados, cada uno con su tarifa y su adelanto.",
    "<strong>Pagar abre un cuadro</strong> con el oro por día, los días que cubre y el monto, que puedes cambiar. Recuerda lo último pactado con cada guía.",
    "<strong>Lealtad del guía</strong> (solo la ve el DJ), con botones para subirla o bajarla.",
    "<strong>Virtudes, pegas y secretos</strong> repasados. Shago tiene Supervivencia +7, y con él o con Qawasha hay más encuentros donde rondan los muertos vivientes.",
    "<strong>Arreglo:</strong> la ayuda de Qawasha con las hierbas no se aplicaba en el Herbolario."
  ],
  "1.51.0": [
    "<strong>Pestaña Expedición en el Panel</strong>, con lo que dura más de un día: temporada, guía, ánimo, campamentos, marcas del mapa y crónica. Todo se apaga por separado en las Reglas.",
    "<strong>Temporadas:</strong> seca (más agua por persona y más difícil de encontrar), de lluvias (barro, mosquitos y rumbo borrado, pero agua y fruta de sobra) y de tormentas. Salen del calendario o las eliges tú.",
    "<strong>Nueve guías con voz propia</strong>, o ninguno: cada uno ayuda en algo, estorba en algo, cobra, habla y calla. Lo que calla solo lo ves tú, con un recordatorio cada pocos días.",
    "<strong>Ánimo del grupo:</strong> sube con buena comida, historias y buenos días; baja con hambre, sed y muertes. Suma o resta un dado a la orientación y a las actividades.",
    "<strong>Campamentos con nombre:</strong> guarda un sitio, mejóralo noche a noche (diez mejoras) y vuelve. Actividades nuevas: contar historias y construir.",
    "<strong>El clima deja marcas en el mapa</strong> (quemado, anegado, ceniza…), trae criaturas que le pegan y se puede poner en la escena de combate con un botón.",
    "<strong>Sonido ambiente y lluvia en el mapa</strong> según el tiempo de hoy. Cada jugador apaga o baja el sonido en sus ajustes.",
    "<strong>Crónica:</strong> lo que pasó desde la última vez, contado para leerlo al acabar la sesión.",
    "<strong>Arreglo:</strong> la ventaja al orientarse en un hexágono ya visitado salía en el Panel, pero no se aplicaba a la tirada."
  ],
  "1.50.77": [
    "<strong>Clima, 16 sucesos nuevos (72 en total):</strong> ola que remonta el río, granizada, columnas de aire caliente, hormigas guerreras, selva anegada, polvo de Calimshan, frío de tumba, desove de las tortugas, marea roja, fuego de las puntas, brote de setas, río de mariposas, mediodía negro, suelo que hierve, resplandor del volcán y nube de libélulas (esa noche, sin paludismo).",
    "<strong>Catorce escenas nuevas con botón</strong> (23 en total), también para el espejismo, el rocío y la galerna. Dos pueden dar inspiración.",
    "<strong>La sequía existe:</strong> pedía tres días despejados y calurosos seguidos y casi nunca llegaba, así que el incendio y el viento hirviente tampoco. Ahora cuenta también la llovizna con calor, y tras un día seco el calor aprieta.",
    "<strong>HUD renovado:</strong> el momento del día en un hilo, el cielo con lo que le hace al viaje, el cambio de tiempo que viene, las CD con su porqué al pasar el ratón y avisos a la vista aunque esté plegado. Ocupa menos y nunca se sale de la pantalla.",
    "<strong>Inquietud:</strong> la desventaja de la niebla que susurra no se aplicaba con Midi-QOL; arreglado."
  ],
  "1.50.76": [
    "<strong>Enfermedades, hierbas y pociones con Midi-QOL:</strong> la desventaja en pruebas y salvaciones de una enfermedad (y la de varias hierbas) no se aplicaba, porque Midi-QOL retiró las claves que usaban. Ahora van con los campos propios de D&amp;D 5e, con Midi-QOL o sin él. Lo ya repartido se pone al día solo."
  ],
  "1.50.75": [
    "<strong>Picadora de carne, sin piedad en la cena:</strong> el clima expone a todas las enfermedades del suceso y no hay tope de salvaciones de contagio. Sin ella, todo sigue igual: una sola por cena y dos salvaciones por persona como mucho.",
    "<strong>Sales purificadoras de cinco rarezas:</strong> comunes (5 galones por sobre), de coral (10), de nácar (25), de Eldath (100) y la sal de la primera lluvia, legendaria, que limpia toda el agua y no se gasta. Se usan primero las corrientes. Están en el compendio, la tienda y el botín."
  ],
  "1.50.74": [
    "<strong>El cansancio de la jornada pesa:</strong> lo que se gana ese día (calor, sed, hambre, humo, tormenta, refugio) no se va con el descanso largo de esa noche, tampoco si alguien lo pide a mano por la mañana. Empieza a recuperarse con el siguiente. La magia sí lo quita.",
    "<strong>Clima, 12 sucesos nuevos:</strong> temblor de tierra, niebla que susurra, paso de los gigantes, lluvia de peces, luna roja, aire frío, tromba marina, cigarras, mar de nubes, viento salobre, lluvia mansa y aire recién lavado. Nueve escenas nuevas con botón, que hieren, dan comida o cambian los hexes del día.",
    "<strong>Un día trae el siguiente:</strong> los rayos secos pueden acabar en incendio, el temblor en ceniza… y la lluvia de la tarde apaga el fuego. No se repiten los sucesos de los últimos tres días.",
    "<strong>Contagios:</strong> el clima expone a una sola enfermedad por cena y nadie hace más de dos salvaciones de contagio en la misma.",
    "<strong>Los 22 objetos de viaje, reescritos</strong> como objetos de un libro. Los ya repartidos se ponen al día solos.",
    "<strong>Aceite de brea y sales purificadoras hacen lo que dicen:</strong> el aceite salva tu equipo o tu pólvora una vez por aplicación; cada sobre de sales purifica hasta 5 galones (antes, uno bastaba para toda el agua)."
  ],
  "1.50.73": [
    "<strong>El cansancio de una enfermedad se queda hasta que se cura.</strong> Cada enfermedad recuerda los niveles que dio: ni el descanso largo (tampoco el que se pide desde la hoja), ni <em>Gran Fortaleza</em>, ni la poción reconstituyente los quitan, aunque mejore de fase. El cansancio de otras causas vuelve a recuperarse con normalidad estando enfermo.",
    "<strong>El de campamento y el de no comer</strong> siguen igual: esa noche no se recupera nada.",
    "<strong>Al amanecer</strong>, una sola tarjeta dice quién sigue agotado y por qué enfermedad; en la clínica se ve en cada una.",
    "<strong>Ayudantes de refugio y fuego:</strong> quitar o cambiar a un ayudante lo libera de verdad."
  ],
  "1.50.72": [
    "<strong>Campamento, también para jugadores:</strong> elegir a quién reparar en <em>Mantenimiento</em> o qué libro de Volo leer ya funciona en el cliente del jugador (solo lo guardaba el DJ), y reparar el equipo de otro personaje lo aplica el DJ en vez de dar error de permisos.",
    "<strong>Tirar por ausentes:</strong> el refugio de un ausente monta la tarjeta de refugio y fuego, y su mantenimiento repara de verdad (antes solo salía la tirada).",
    "<strong>Plaga de langostas y pozo seco:</strong> sus botones vuelven a abrir el cuadro (daban error).",
    "<strong>Poción estropeada por el clima:</strong> si falla la tirada, se gasta y no hace efecto. El resultado lo ve todo el mundo.",
    "<strong>Gran Fortaleza</strong> ya no quita el cansancio que esa noche no se puede quitar (campamento, enfermedad, desnutrición).",
    "<strong>Aviso de contagio:</strong> muestra la misma CD que pide la salvación, también con Picadora de carne."
  ],
  "1.50.71": [
    "<strong>Pulido en <em>Leer libro de Volo</em>:</strong> ahora <em>Tirar por ausentes</em> (<code>rollForAbsent</code>) también avanza el libro de Volo correctamente usando el mismo helper <code>runReadActivity</code>.",
  ],
  "1.50.70": [
    "<strong>Nueva actividad de campamento — Leer libro de Volo:</strong> si un personaje lleva un libro estudiable de <em>Heridas Graves</em>, puede elegir <em>Leer libro de Volo</em> en el campamento para avanzar 1 día de estudio (con selector si lleva varios y chip de progreso).",
  ],
  "1.50.69": [
    "<strong>Sinergia con la dote <em>Herborista (Volo)</em>:</strong> al identificar plantas sin identificar en el Herbolario (<code>identifyHamundHerb</code>), los personajes que hayan completado el <em>Códice Botánico de Volo</em> en Heridas Graves reciben automáticamente <code>−1 CD</code> (mínimo CD 5)."
  ],

  "1.50.68": [
    "<strong>3 correcciones de consola e incubación:</strong> sustituido el icono inexistente <code>icons/svg/smoke.svg</code> (404) en <em>Pulmón de ceniza</em> por <code>icons/svg/poison.svg</code>; <code>ensureFolders()</code> ahora desbloquea temporalmente el compendio antes de crear o renombrar carpetas; y la opción <em>Incubar</em> ahora funciona correctamente en <em>Pulmón de ceniza</em> y cualquier enfermedad escalonada (<code>1d3</code> días si no tenía fórmula propia)."
  ],

  "1.50.67": [
    "<strong>Vigilia médica sincronizada con Heridas Graves:</strong> si un sanador lleva el efecto de vigilia (<code>flags.heridas-graves.vigil</code>) tras atender a todo el grupo (<code>treatParty</code>), su fila en el Campamento muestra ahora el aviso <em>Vigilia médica (sin descanso)</em>."
  ],

  "1.50.66": [
    "<strong>Chip de clima en vivo, cocina con fuego y riesgo de infección:</strong> la cabecera de <em>1. Refugio / 2. Fuego</em> ahora muestra el clima actual y su impacto exacto en la CD; encender el fuego añade aviso de agua hervida/cocina segura; y si fallan tanto el refugio como el fuego habiendo heridos graves (Heridas Graves), registra el riesgo de infección por noche húmeda."
  ],

  "1.50.65": [
    "<strong>Reparación de armas rotas en Campamento y sincronización de especímenes:</strong> <em>Mantenimiento</em> con herramientas de chapucero ahora también intenta reparar armas de fuego rotas (<code>broken</code>) de Armas y Armaduras Ampliadas con su regla oficial (<code>ArmasAmpliadas.repair</code>: CD 10 + fallo, o aceite de armero), e informa el resultado en el resumen. Además, el forrajeo de <em>Medica Plantarum</em> ahora une la lista de especímenes ya vistos (<code>mpSeen</code>) con Armas y Armaduras Ampliadas, y se eliminó un <code>console.log</code> sobrante en <code>items-pack.mjs</code>."
  ],

  "1.50.64": [
    "<strong>Integración cerrada con Armas Ampliadas y Heridas Graves:</strong> encender <em>2. Fuego</em> ahora seca automáticamente las armas de pólvora mojadas (<code>ArmasAmpliadas.setWet(it, false)</code>); <em>Mantenimiento</em> con herramientas de chapucero repara atascos de armas de fuego (<code>llFixMalfunction</code>); la cabecera del Campamento incluye atajo a <em>La Forja</em> si está activo; y si el refugio o el fuego fallan con heridos o enfermos, aparece un aviso de noche húmeda."
  ],

  "1.50.63": [
    "<strong>Rareza escalada en los 20 remedios de enfermedades:</strong> ahora <code>remedyItemData()</code> asigna la rareza según su coste/gravedad en lugar de dejar todos en <em>common</em>: 5 po → <em>common</em> (CD 12 / 2 h en Heridas Graves), 10–15 po → <em>uncommon</em> (CD 15 / 6 h), 20–25 po → <em>rare</em> (CD 18 / 12 h)."
  ],

  "1.50.62": [
    "<strong>Tarjeta de forrajeo y Herbolario completos para plantas sin identificar:</strong> <code>gainsText()</code> ahora anuncia también las <em>hierbas medicinales genéricas</em>, <em>plantas medicinales silvestres</em> y <em>especímenes botánicos</em> sin identificar (sin revelar el nombre). La pestaña de inventario del Herbolario muestra los 4 tipos sin identificar con sus botones de <em>Identificar</em> y <em>Revelar</em>."
  ],

  "1.50.61": [
    "<strong>Todas las hierbas del forrajeo sin identificar:</strong> además de las hierbas de Hamund, ahora también las <em>hierbas medicinales genéricas</em>, las plantas de <em>Medicina Herbaria silvestre</em> y los ingredientes de <em>Medica Plantarum</em> se entregan con <code>identified: false</code> al forrajear, se apilan por separado de las identificadas y se identifican con el mismo flujo de <code>identifyHamundHerb()</code> (Naturaleza o Medicina)."
  ],

  "1.50.60": [
    "<strong>Refugio y fuego en línea (sin ventana emergente):</strong> ahora son dos pasos separados y ordenados (<em>1. Refugio</em> y <em>2. Fuego</em>) directamente arriba del panel de Campamento, con selectores de encargado, yesqueros y CD recalculada en vivo.",
    "<strong>Ayudante en Refugio y Fuego:</strong> cualquiera puede ayudar aportando su dado escalado (<code>1d4</code>–<code>1d10</code> según Supervivencia) a cambio de ceder su actividad de campamento esa noche. La tarjeta de chat muestra el pill de ayuda antes y después de tirar, y conserva el botón de <em>Resolver</em> para que el DJ confirme.",
    "<strong>Pulida general:</strong> aviso <em>Esperando a &lt;Nombre&gt;</em> en pasos de otros jugadores, indicador de advertencia en Fuego si falló el Refugio, etiqueta de <em>Poción del refugio</em> localizada (ES/EN) y respeto de <code>shelterPlan</code> en el respaldo de <code>rollMine</code>."
  ],

  "1.45.0": [
    "<strong>Mini-escenas del clima:</strong> nuevos botones en la tarjeta del clima para el DJ — <em>Buscar refugio seco</em> (−3 CD a refugio y fuego), <em>Sortear el remolino</em> (solo en canoa con crecida) y <em>Colmena alterada</em> (jungla con insectos, daño de veneno vía <code>applyDamage</code>).",
    "<strong>Desgaste climático en equipo:</strong> con <em>Lluvia sulfurosa</em> o racha de inundación, el DJ puede marcar a los personajes con el efecto <em>Equipo: requiere mantenimiento</em> (con nota para <em>Armería y Botica</em> si está activo)."
  ],
  "1.44.1": [
    "<strong>Tarjetas de actividad actualizadas en el sitio:</strong> al pulsar <em>+ Añadir</em> en una tarjeta de marcha o campamento, se actualiza esa misma tarjeta en el chat (pasando de fallo rojo a éxito verde) en lugar de dejar la tarjeta vieja arriba y crear otra nueva abajo."
  ],
  "1.44.0": [
    "<strong>Clima vivo ampliado (21 sucesos):</strong> nuevos sucesos para selva, costa, océano, pantano y páramo — <em>Floración de la selva</em>, <em>Brisa costera</em>, <em>Galerna</em>, <em>Noche bioluminiscente</em>, <em>Relámpagos secos</em> y <em>Lluvia sulfurosa</em> — más efecto <em>tras lluvia intensa</em> (pesca +2, caza −2).",
    "<strong>CDs mejor equilibradas:</strong> el incendio ahora da caza −2 neto (antes +2 y −2 se anulaban), <code>forage</code> y <code>explore</code> reaccionan al clima vivo, el agua extra tiene tope (−1 a +2 gal) y las CDs del viaje tienen piso mínimo 5."
  ],
  "1.43.1": [
    "<strong>Marcha y campamento separados:</strong> las tiradas de marcha ahora solo se tiran y ajustan durante el viaje (<code>PHASE.TRAVEL</code>). Al iniciar la marcha del día se abre <em>Marcha de hoy</em> a todos con los botones de tirar listos.",
    "<strong>Campamento limpio:</strong> la ventana de campamento muestra lo ya conseguido en la marcha en solo lectura (o <em>Sin tirar en la marcha</em>) y <em>Tirar ausentes</em> ya no mezcla actividades de marcha con las de campamento. Si queda alguien sin tirar marcha al acampar, el DJ recibe un aviso."
  ],
  "1.43.0": [
    "<strong>Salvaciones en una sola tarjeta (sin Flash):</strong> al salir, a cada jugador conectado se le abre el cuadro de salvación de dnd5e de su personaje (normal, ventaja o desventaja). Si no está, su fila espera con el botón <em>Tirar</em> para el DJ o para quien tenga permiso; el DJ tiene además <em>Tirar las que faltan</em>, de golpe.",
    "<strong>Retocar antes de aplicar:</strong> tirar ya no aplica nada. Hasta que el DJ pulse <em>Resolver</em>, cada uno puede <em>Añadir</em> un dado o un número a su tirada (inspiración bárdica, una habilidad, una dote) o <em>Repetir</em> gastando inspiración (Inspiración Heroica, So Inspired o la de dnd5e). Lo que quede tirado y sin resolver se resuelve solo al amanecer y al empezar el día.",
    "Fuera Flash Token Bar de las tiradas de la expedición: desaparece el ajuste <em>Flash Token Bar automático en salvaciones</em> (generaba una segunda tirada) y los botones <em>Pedir con Flash</em> del campamento y de la marcha; la orientación a la vista usa la prueba normal de dnd5e. Todo pasa por las tarjetas del módulo.",
    "<strong>Retocar también el campamento:</strong> la tarjeta de cada actividad (campamento y marcha) tiene <em>Añadir</em> hasta resolver el campamento; si un fallo pasa a éxito, se tira entonces lo conseguido. <em>Refugio y fuego</em> se tira con Supervivencia de dnd5e y queda por resolver, con <em>Añadir (refugio)</em>, <em>Añadir (fuego)</em> y <em>Resolver</em>; el escalofrío de un refugio fallido por poco va en la tarjeta de salvaciones y decide por todo el grupo."
  ],
  "1.42.1": [
    "<strong>Salvaciones del campamento con Flash Token Bar:</strong> el resultado se recoge también cuando el DJ tira en local por jugadores desconectados (antes podía perderse: la tarjeta no se cerraba y no se ponía el cansancio). Nunca se aplica dos veces.",
    "<strong>El cansancio de la noche se queda:</strong> lo que se gana en el campamento o de noche (deshidratación, desnutrición, calor, humo, tormenta, refugio fallido, enfermedades) no se quita con el descanso largo de esa misma noche.",
    "<strong>Ungüento repelente:</strong> la ventana para elegir quién se lo pone sale al empezar el día también en modo automático (antes solo paso a paso). Si no queda ungüento en la reserva, avisa al DJ."
  ],
  "1.42.0": [
    "<strong>Clima vivo:</strong> lo que sale en el cielo cambia el viaje. Quince sucesos de Chult, según el cielo, la zona y la temperatura: monzón, crecida y corrimiento de barro (−1 hex a pie salvo Supervivencia CD 13 del orientador; la crecida empuja las canoas), rayos y árboles caídos (botón del DJ: salvación de Destreza o 2d10), enjambre de insectos (paludismo al amanecer sin ungüento), esporas y miasma (contagio en la cena), ceniza, bruma de vapor e incendio (calima: orientación y caza +2, vigías −5; humo a ritmo rápido), bochorno, espejismo, noche despejada (vigías +5 y mañana −2 a orientar), arcoíris (Inspiración) y calma chicha (mañana, tormenta).",
    "<strong>Ayer y rachas:</strong> tras una tormenta, huellas frescas (−2 a cazar); tres días de lluvia fuerte son inundación (agua −2, pesca +2) y tres de sol y calor, sequía (agua +2 y +1 galón). Salen como fichas en el HUD.",
    "<strong>Cambio de tiempo de verdad:</strong> el de la tarde llega al acampar (fuego, refugio, recolectores y caza lo usan) y el de la noche al resolver el campamento; con una turbonada, quien no tenga refugio logrado ni choza diminuta hace la prueba de tormenta.",
    "<strong>Pronóstico:</strong> al anochecer se tira en secreto el clima de mañana. Con <em>Leer el cielo</em> (Panel o HUD, una vez por noche) el mejor en Supervivencia o Naturaleza hace CD 13 y, si sale, todos ven la ficha <em>Mañana</em> en el HUD. Al amanecer se cumple.",
    "<strong>Heridas Graves:</strong> un descanso largo cancelado (quien veló al grupo) ya no deja PG guardados que se restaban en el siguiente; el <em>Yelmo del Caballero Vampiro</em> y el <em>Amuleto de la Quimera</em> cuentan solos en las salvaciones contra enfermedades. La ventaja contra enfermedades (Renacidos, yelmo) vale también en la salvación de cada mañana.",
    "El forrajeo de hierbas (también el Herbolario de Armería) usa el clima: humedad y esporas lo facilitan, el calor extremo lo dificulta. Nueva página del manual: <em>El clima vivo</em>."
  ],
  "1.41.3": [
    "<strong>HUD de la expedición con mando:</strong> el DJ tiene en el propio HUD los botones del momento (partir, viajar al siguiente hex, terminar el viaje, refugiarse de la tormenta, pasar al campamento o a la noche…), los mismos que el pie del Panel.",
    "<strong>Más a la vista:</strong> puntos con los hexes recorridos y por recorrer del día, y las tres comprobaciones de encuentro (mañana, tarde, noche) con su resultado. Cada miembro lleva el icono de su papel (orientador, vigía, actividad del campamento, guardia), y los jugadores ven resaltado su propio personaje.",
    "<strong>Atajos:</strong> pulsar las provisiones abre el Panel en <em>Suministros</em>, y las CD en <em>Día</em>; mayúsculas + clic en un retrato selecciona su ficha en el mapa y la centra.",
    "<strong>Combate:</strong> el HUD se pliega solo al empezar un combate en la escena y se despliega al terminar (se puede desactivar en los ajustes: <em>Plegar el HUD en combate</em>). <strong>Alt+H</strong> lo oculta o lo vuelve a mostrar (se cambia en <em>Configurar controles</em>)."
  ],
  "1.41.2": [
    "<strong>Listas desplegables legibles:</strong> al abrir un desplegable de la expedición (roles, orientador, actividades…) la lista sale con los colores del tema, no gris claro con letra blanca.",
    "<strong>Recuadro de la región oculto:</strong> en el mapa de Chult se oculta el recuadro de terreno, amenaza y tiempo de la aventura (el botón del Rastreador de Aventuras se queda); el HUD de la expedición ya los enseña, ahora también la amenaza. Cada usuario puede volver a verlo en los ajustes del módulo (<em>Ocultar el recuadro de la región de la aventura</em>)."
  ],
  "1.41.1": [
    "<strong>Pestañas del Panel:</strong> pulsar Día, Reserva, Grupo, Herramientas o Diario daba un error y no cambiaba de pestaña. Arreglado.",
    "<strong>Desplegables de roles y actividades</strong> (Plan, Marcha y Campamento) a todo el ancho de su columna: ya se lee la opción entera.",
    "<strong>HUD más claro:</strong> la zona en grande, la reserva con una barra de lo que queda y debajo los días (o qué es), retratos más grandes y las CD del DJ como fichas."
  ],
  "1.41.0": [
    "<strong>Ventanas nuevas.</strong> El Panel, la Marcha, el Campamento, el Generador de encuentros, las Reglas, el Diagnóstico y el Herbolario comparten un marco: placa con el día y la zona, una línea con lo que toca ahora y una barra fija abajo con el botón de la fase siempre a la vista.",
    "<strong>Panel por pestañas.</strong> Día, Plan, Reserva, Grupo, Herramientas y Diario; se abre solo en la que toca según la fase. En el día de viaje, la rosa de hexágonos para mover al grupo está arriba del todo.",
    "<strong>Marcha y Campamento</strong> con la tabla del grupo alineada (actividad, resultado y guardia) y el resultado como sello verde o rojo.",
    "<strong>Diálogos y tarjetas del chat</strong> con el mismo aspecto, en tema claro y oscuro. La tarjeta de <em>Refugio y fuego</em> ya sale en el idioma de la mesa.",
    "<strong>HUD propio.</strong> Ya no va dentro del panel de Chult de la aventura: es una tarjeta que puedes arrastrar y plegar, y cada usuario guarda dónde la deja. El DJ tiene un botón para abrir el Panel y ve las CD del día; los jugadores, lo mismo que antes según el ajuste «HUD de jugadores»."
  ],
  "1.40.0": [
    "<strong>Vocabulario oficial del SRD 5.1.</strong> Los textos usan los términos del manual: <em>útiles de herborista</em>, <em>útiles de envenenador</em>, <em>útiles de sanador</em>, <em>suministros de alquimista</em> y <em>cansancio</em> (antes «kit de herbolario», «botiquín de sanador», «agotamiento»…). Solo cambia el texto: las reglas y los objetos que ya tienes funcionan igual.",
    "Las dotes y oficios reconocen los útiles de herborista y las herramientas de manitas por su nombre oficial."
  ],
  "1.39.3": [
    "<strong>Cancelar en Refugio y fuego:</strong> el botón <em>Cancelar</em> del selector de yesqueros extra ahora anula la acción; antes la prueba se hacía igualmente con el yesquero base."
  ],
  "1.39.2": [
    "<strong>Idioma del diálogo de Refugio y fuego:</strong> el botón, su tooltip y el selector de yesqueros extra ahora usan claves traducidas (ES/EN), así se muestran correctamente también con Foundry en inglés."
  ],
  "1.39.1": [
    "<strong>Selector de yesqueros extra en Campamento:</strong> al pulsar <em>Refugio y fuego</em> con más de 1 yesquero en reserva, puedes elegir gastar <code>0</code>, <code>+1</code> (<code>-2 CD</code>) o <code>+2</code> (<code>-4 CD</code>) yesqueros adicionales para facilitar el encendido bajo mal tiempo.",
    "<strong>Flash Token 5e completo en Refugio y fuego:</strong> las solicitudes automáticas cubren ahora tanto <em>Refugio</em> y <em>Fuego</em> (Supervivencia) como la salvación de Constitución por <em>Escalofríos</em>."
  ],
  "1.39.0": [
    "<strong>Un solo Herbolario:</strong> con Armería y Botica Ampliadas activa, los botones del Herbolario de Expedición (Herramientas, campamento y el icono de hierba del HUD) abren su <em>Herbolario y Botica</em>, que ya incluye Hamund, Medica Plantarum y la flora de Amethyst Dragon; ya no hay dos ventanas distintas. Nuevo ajuste del mundo <em>Usar el Herbolario de Armería y Botica</em> (activado) para volver al propio.",
    "<strong>Textos compartidos:</strong> los textos del herbolario que también trae Armería y Botica son ahora idénticos en los dos módulos, así no cambian según cuál cargue último."
  ],
  "1.38.5": [
    "<strong>Descripciones:</strong> los objetos de <em>Amethyst Dragon</em> de Expedición (comidas, ropa de clima, carreta de jabalíes…) salían con la tarjeta vacía; ahora muestran su texto, rareza y fuente.",
    "<strong>Pulido:</strong> el historial de cambios recupera las versiones 1.24 a 1.38.4, el corredor de pruebas incluye las de arranque, día de prueba y descripciones, y el código queda limpio de importaciones sin usar."
  ],
  "1.38.4": [
    "<strong>Redacción precisa de ayuda única:</strong> aclarado en la guía de actividades (ES/EN) y en <code>day.mjs</code> que <strong>sólo una persona puede tomar el rol de ayudar al orientador</strong> (ya estaba bloqueado como rol único en <code>UNIQUE_ROLES</code> y <code>takenBy()</code>, igual que cada <code>assist:&lt;actividad&gt;</code>)."
  ],
  "1.38.3": [
    "<strong>Ayuda al orientador unificada con el dado escalable:</strong> <code>navHelper()</code> y <code>roleHint()</code> en <code>day.mjs</code> ahora usan <code>rules.marchAssistMode</code> (por defecto <code>total</code>: <code>+2→1d4</code>, <code>+4→1d6</code>, <code>+6→1d8</code>, <code>+8→1d10</code> según Supervivencia) en lugar del antiguo <code>1d6 + BC</code> fijo. La guía <em>¿Qué hace cada actividad?</em> refleja dinámicamente el modo activo en las reglas."
  ],
  "1.38.2": [
    "<strong>Compatibilidad Midi-QOL en el herbolario local:</strong> añadida la clave <code>flags.midi-qol.advantage.concentration</code> en <em>Menta de Mordenkainen</em> (<code>mordenkainensMint</code>) junto con las de <code>dnd5e</code> y <code>ac5e</code>, dejando el respaldo local y la suite de pruebas completamente en verde."
  ],
  "1.38.1": [
    "<strong>Pulido general y corrección crítica:</strong> importación faltante de <code>changeReserve</code> en <code>camp-app.mjs</code> (evita error al gastar yesqueros desde la reserva), indicador de <strong>yesqueros</strong> y <strong>eventos/rachas climáticas</strong> en el HUD junto con CDs de Refugio/Fuego para el DJ, <em>Día de prueba</em> alineado con <code>weatherEffects()</code> y Picadora de carne, clave <code>EXP.Hamund.EmptyCatalog</code> restaurada y pruebas obsoletas actualizadas (473 documentos en <code>objetos</code>)."
  ],
  "1.38.0": [
    "<strong>Yesqueros (<code>tinderbox</code>) añadidos a la Reserva del grupo:</strong> ahora forman parte de <code>RESERVE_KEYS</code> en <code>supplies.mjs</code> y de <em>Cargar desde los inventarios</em> en <code>inventory.mjs</code>. Al pulsar <em>Refugio y fuego</em>, consume primero de la reserva del grupo (y si no quedan, del inventario personal)."
  ],
  "1.37.0": [
    "<strong>Uso real de Yesqueros (<code>Tinderbox</code>) en el campamento:</strong> bajo lluvia intensa, tormenta o monzón, <em>Refugio y fuego</em> busca yesqueros en el grupo. Sin yesquero la CD del fuego sube <strong>+3</strong>; con <strong>1</strong> yesquero se usa la CD normal; quemar hasta <strong>2</strong> extra baja <strong>-2 CD</strong> cada uno (hasta <strong>-4</strong>) y se descuentan automáticamente del inventario."
  ],
  "1.36.0": [
    "<strong>Actividad <code>shelter</code>, ayuda escalada en campamento y Flash Token 5e:</strong> registrado <em>Refugio y fuego</em> dentro de <code>ACTIVITIES</code> (ocupa la acción nocturna del jugador y es compatible con <em>Flash Token 5e</em>). Añadidos <code>campHelpDie()</code> (dado escalado <code>1d4</code>–<code>1d10</code> según modificador), <code>assignCampAssist()</code> (el ayudante cede su acción de campamento), reparto de agotamiento a todo el grupo en <code>runShelterAndFireCheck()</code> y soporte opcional de <code>useFlash</code>."
  ],
  "1.35.0": [
    "<strong>Botón «Refugio y fuego» en el Campamento (escalado con Picadora de carne):</strong> bajo lluvia intensa, tormenta o monzón aparece el botón directo en el HUD de campamento. Éxito en refugio da <strong>-3 CD</strong> al fuego; fallo de 1–4 pide salvación de CON (<em>escalofríos</em>, +1 agotamiento si falla); <strong>fallo por 5 o más</strong> aplica <strong>+2 niveles de agotamiento</strong> directos. En Picadora de carne todas las CDs suben <strong>+2</strong>."
  ],
  "1.34.0": [
    "<strong>Rachas climáticas, refugio y checklist DJ:</strong> añadidos <code>computeWeatherStreak()</code> (inundación tras 3+ días de lluvia, sequía tras 3+ días calurosos despejados), <code>shelterDC()</code> (Supervivencia CD 13/15 para levantar refugio y bajar -3 la CD del fuego), <code>formatWeatherBrief()</code> en el <em>Día de prueba</em> y exposición completa en <code>ExpedicionChult.weather</code>."
  ],
  "1.33.0": [
    "<strong>Clima enriquecido y dinámico:</strong> nuevos fenómenos raros (<em>monzón</em>, <em>enjambre de insectos</em>, <em>ceniza volcánica</em>, <em>bochorno opresivo</em> y <em>noche estrellada</em>), cambios de clima a mitad del día (mañana → tarde/noche) y función de pronóstico de mañana (<code>forecastWeather</code>, Supervivencia/Naturaleza CD 13).",
    "<strong>Tiradas y decisiones prácticas del clima:</strong> aviso de <strong>fuego de campamento difícil de encender</strong> (CD 13 lluvia intensa, CD 15 tormenta/monzón), pregunta explícita para <strong>quitarse armadura media/pesada</strong> en calor/bochorno, sinergia con el <strong>Herbolario</strong> (-2 CD tras lluvia, +2 CD en calor abrasador) y regla clara de <strong>barro/terreno difícil</strong>."
  ],
  "1.32.0": [
    "<strong>Día de prueba ampliado (actividades, alijos, hierbas y puentes):</strong> ahora <code>runTestDay()</code> también simula las actividades de viaje (Caza, Buscar agua, Explorar alijos), tira un alijo real de <code>CACHE_TABLE</code> (+ <code>LOOT_EXTRA</code> en Picadora de carne), comprueba la entrega de hierbas y si llegan sin identificar desde <em>Armas Ampliadas</em>, y muestra el estado de los puentes (<code>AA</code>, <code>Herbolario</code>, <code>HG</code>)."
  ],
  "1.31.0": [
    "<strong>Día de prueba mejorado (dados reales, skills y encuentros):</strong> ahora <code>runTestDay()</code> usa dados reales de Foundry (<code>Roll</code>) cuando está disponible, muestra exactamente qué pruebas/salvaciones pide el día (Supervivencia, Percepción, CON por calor) y resuelve un nombre real de encuentro de Chult al dispararse."
  ],
  "1.30.0": [
    "<strong>Nuevo «Día de prueba» (dry-run, solo DM):</strong> botón en las acciones del panel y método <code>ExpedicionChult.runTestDay()</code> para simular clima, orientación, encuentros en las tres franjas y forrajeo (con vista previa de hierba de <em>Armería y Botica Ampliadas</em> o respaldo local) sin modificar el día, la reserva, los PG ni el hexágono."
  ],
  "1.29.0": [
    "<strong>Rediseño visual del HUD:</strong> nueva paleta de selva profunda y latón envejecido en <code>styles/expedicion.css</code>, números tabulares y mejor contraste en cabecera, fases, brújula, acciones y registro."
  ],
  "1.28.0": [
    "<strong>Delegación limpia al herbolario unificado:</strong> actualizado el manifiesto y pruebas (247 hierbas de Hamund) para delegar catálogo y panel a <em>Armería y Botica Ampliadas</em> cuando está activo."
  ],
  "1.25.0": [
    "<strong>Guía de actividades y forrajeo corregidos:</strong> añadida la clave faltante <code>EXP.Guide.Act.forageFeed</code> en español e inglés (ya no aparece el texto crudo en la tabla de Marcha).",
    "<strong>Explicación completa de <em>Forrajear</em> y <em>Recolectar hierbas</em>:</strong> la guía ahora detalla que <em>Forrajear</em> también obtiene hierbas de bioma (16–20: 1 común; 21+: 1 común + 1 rara), hierbas de <em>Medicina Herbal</em>, 35 % de ingrediente de <em>Medica Plantarum</em> y <code>1d6 + Sab</code> lb medicinales con Boticario/Códice; <em>Recolectar hierbas</em> aclara que es específicamente para el kit de <em>Heridas Graves</em>.",
    "<strong>Localización <code>CD/DC</code> en inglés:</strong> <code>activity-guide.mjs</code>, <code>day.mjs</code> y <code>camp-app.mjs</code> ahora muestran <code>DC</code> en inglés y <code>CD</code> en español."
  ],
  "1.24.4": [
    "<strong>Hotfix crítico en el Herbolario (<code>hamund-app.mjs</code>):</strong> restaurada la importación faltante de <code>herbStatus</code> desde <code>hamund.mjs</code>, que causaba <code>ReferenceError: herbStatus is not defined</code> al abrir la pestaña de hierbas del actor."
  ],
  "1.24.3": [
    "<strong>Manual actualizado (página «En Foundry: Expedición por Chult»):</strong> añadida la sección <em>Herbolario ampliado (v1.24+ · 247 hierbas y 9 biomas)</em> con Barovia (91 plantas), tablas aleatorias automáticas, actividades nativas v14, protección multiusuario y puente con <em>Armas Ampliadas</em> y <em>Heridas Graves</em>."
  ],
  "1.24.2": [
    "<strong>Pulidora de localización y comentarios:</strong> actualizada la etiqueta inglesa de ajustes (<code>168 → 247 biome herbs</code>) y los comentarios internos de <code>items-pack.mjs</code> para reflejar las 247 hierbas y los 9 biomas (incluido Barovia)."
  ],
  "1.24.1": [
    "<strong>Pulidora de multiusuario y textos:</strong> añadida comprobación <code>actor.isOwner</code> en los ganchos <code>dnd5e.postUseActivity</code>, <code>deleteActiveEffect</code> y <code>dnd5e.restCompleted</code> para evitar tiradas o avisos duplicados entre DJ y jugadores, y actualizada la etiqueta de ajustes de <code>168 → 247 hierbas</code>."
  ],
  "1.24.0": [
    "<strong>Sincronización completa con <em>Herbolario y Alquimia</em> (168 → 247 hierbas, 9 biomas):</strong> incorporadas las expansiones <em>Plants and Fungi of the Realms</em> (+30), <em>The Barovian Plant Companion</em> (+24) y <em>A Botanical Guide to Barovia</em> (+25), sumando el bioma <strong>Barovia</strong> (91 plantas: 42 comunes y 49 raras) al HUD de herbolario.",
    "<strong>Automatización, iconos v14 y tablas aleatorias:</strong> añadidos <code>CHECK_HERBS</code> (<em>Musgo del bufón</em> y <em>Orquídea fantasma</em>), actividades secundarias (<em>Polvo yesca azul</em> y <em>Klob</em>), <code>HEAL_HERBS</code>, efectos activos v14 actualizados, iconos SVG oficiales del núcleo, reparto uniforme en tablas ampliadas de <code>rollBiomeHerb()</code> y <code>rollHerbRandomEffect()</code> (<em>Polen marchito</em> 1d6, <em>Apuesta del sastre</em> 1d8, <em>Nenúfar tonto</em> 1d6 y <em>Seta círculo feérico</em> 1d4)."
  ],
  "1.23.4": [
    "<strong>Flash Token Bar y cancelación segura en salvaciones:</strong> <code>rollSave()</code> ahora devuelve <code>null</code> si se cancela el diálogo (sin aplicar cansancio/enfermedad falso), <code>requestWithFlash()</code> fuerza <code>skipRollDialog: false</code> y el botón <em>Tirar todas</em> prioriza automáticamente <em>Flash Token Bar</em> cuando está activo."
  ],
  "1.23.3": [
    "<strong>Diálogos nativos en todas las tiradas:</strong> cambiados los 7 puntos con <code>{ configure: false }</code> (<code>hamund-app.mjs</code>, <code>hamund.mjs</code>, <code>saves.mjs</code>, <code>camp.mjs</code> y <code>navigation.mjs</code>) a <code>{ configure: true }</code> para elegir ventaja, desventaja y bonificadores."
  ],
  "1.23.2": [
    "<strong>Pulido final de descripciones (371/371):</strong> corregido el texto <code>[object Object]</code> en los sustitutos de <em>Poción de trepar</em>, <em>Poción de amistad animal</em> y <em>Poción de invisibilidad</em>; aplicadas tarjetas <code>.exp-item-desc</code> a los últimos 6 extras de <em>Hamund</em> (2 dotes, 3 conjuros y 1 trasfondo) y sustituidos sus iconos <code>.webp</code> por SVG nativos."
  ],
  "1.23.1": [
    "<strong>Fichas completas de herramientas (estilo Xanathar):</strong> añadidos <em>Componentes</em>, sinergias con habilidades, reglas de fabricación en descanso largo (<code>1 lb / 50 po</code>) y <strong>tablas de Actividades y CD</strong> en <em>Suministros de alquimista</em> y <em>Útiles de herbolario</em>."
  ],
  "1.23.0": [
    "<strong>Rediseño profesional de todas las descripciones (371 objetos):</strong> adoptado el mismo formato de tarjeta de <em>Armas y Armaduras Ampliadas</em> (<code>.exp-item-desc</code>) con barra de insignias (tipo, rareza por color, bioma, cargas, CD), encabezados, listas, recuadros de regla/toxicidad y pie de fuente en herramientas, <em>Hamund</em>, <em>Medicina Herbal</em>, <em>Medica Plantarum</em>, pociones y remedios."
  ],
  "1.22.11": [
    "<strong>Descripciones completas de herramientas:</strong> ampliados <em>Útiles de herbolario</em> y <em>Suministros de alquimista</em> con su contenido, usos oficiales de D&amp;D 5e y mecánicas en el módulo."
  ],
  "1.22.10": [
    "<strong>Descripciones ampliadas en <em>Medica Plantarum</em>:</strong> las 41 pociones ahora detallan su <em>Uso</em> (acción, consumo, CD de salvación), <em>Tipo</em> de receta, requisito de <em>Suministros de alquimista</em> y <em>Sustitutos</em>; los 99 ingredientes indican también cómo recolectarlos en su bioma."
  ],
  "1.22.9": [
    "<strong>Uso alquímico en las descripciones de <em>Medica Plantarum</em>:</strong> ahora los 99 ingredientes indican en qué pociones exactas se usan (<code>Se usa en: ...</code>) o si funcionan como reactivo/sustituto elemental."
  ],
  "1.22.8": [
    "<strong>Carpetas de <em>Medica Plantarum</em> corregidas en el compendio:</strong> los 99 ingredientes ahora se distribuyen en sus 10 biomas reales (antes caían todos en <em>Bosque tropical</em>) y se renombran las 4 carpetas desalineadas (<em>Alpino</em>, <em>Agua dulce</em>, <em>Marino</em> y <em>Urbano / Cultivo</em>) sin duplicarlas."
  ],
  "1.22.7": [
    "<strong>Pulido Foundry v14 (ActiveEffects de adicción):</strong> migrados los cambios de adicción en <code>hamund.mjs</code> a <code>aeChange()</code> para evitar el aviso de <code>mode</code> obsoleto en Foundry v14."
  ],
  "1.22.6": [
    "<strong>Corrección crítica de arranque (<code>main.mjs</code>):</strong> importados <code>MedicaPlantarum</code> y <code>loc</code> al exponer el API del módulo; el módulo vuelve a inicializar su <em>Adventure Tracker</em>, el compendio de 371 objetos en 22 carpetas y la sección de <em>Toxicidad y Herbolario</em> en <em>Heridas Graves</em>."
  ],
  "1.22.5": [
    "<strong>Registro de sincronización del compendio:</strong> ahora la consola muestra <code>expedicion-chult | objetos actualizados: 371 (22 carpetas)</code> al completar la carga del compendio de objetos."
  ],
  "1.22.4": [
    "<strong>Integración con Armas y Armaduras Ampliadas (1.78.5+):</strong> puente de catálogo (<code>chultCatalog</code> / <code>buildCatalogItem</code>) que expone los 360 objetos botánicos y alquímicos de Chult al Generador de Botín y a las Tiendas.",
    "<strong>Compendio organizado en 22 carpetas por bioma y categoría (371 objetos):</strong> añadidas las 99 especies y 41 pociones de <em>Medica Plantarum</em> y las herramientas tipadas (<code>Útiles de herbolario</code> y <code>Suministros de alquimista</code>), además de actualizar el manual interno."
  ],
  "1.22.3": [
    "<strong>Pulido final de Herbolario y Medica Plantarum:</strong> corregidos todos los iconos de <code>hamund-herbs.mjs</code> y pociones a SVG base (cero 404), añadida función de deformulación (<code>mpDeformulate</code>) y filtro rápido (<em>Todas / En mi cuaderno / Estándar</em>) en la pestaña <em>Medica Plantarum</em>."
  ],
  "1.22.2": [
    "<strong>Compatibilidad Foundry v14 / dnd5e 6.1+ / Midi-QOL / AC5e / Nik's:</strong> actualizados todos los efectos de <em>Medica Plantarum</em> con <code>aeChange()</code> (<code>type</code> en lugar de <code>mode</code>), rutas <code>movement.speeds.*</code>, ventajas para Midi-QOL y Automated Conditions 5e, bonificador de daño de <em>Rastreador</em>, envenenamiento automático al expirar <em>Gato de la suerte</em> y <code>managedMessage()</code> para <em>Inspiración Heroica</em>."
  ],
  "1.22.1": [
    "<strong>Pociones e ingredientes completos (dnd5e 6.1+):</strong> añadidas actividades reales (<code>heal</code>, <code>save</code>, <code>utility</code>) y <code>ActiveEffect</code>s automáticos (Fuerza de gigante, Celeridad, Invisibilidad, Visión en la oscuridad, Heroísmo, Gato de la suerte, Invulnerabilidad, etc.) con escalado de CD en <em>Picadora de carne</em> y descripciones botánicas completas."
  ],
  "1.22.0": [
    "<strong>Integración de Medica Plantarum (v1.0):</strong> añadida la pestaña <em>Medica Plantarum</em> al Herbolario con 10 biomas botánicos, ~95 ingredientes reales, 40 fórmulas de pociones (34 básicas + 6 homebrew, con las 5 estándar en el Cuaderno), forrajeo por Naturaleza (con escalado +2 de <em>Picadora de carne</em>) y descifrado de recetas."
  ],
  "1.21.6": [
    "<strong>Pulido del Herbolario:</strong> corregida la referencia a <code>isHamundMeatgrinder()</code> en recolección dirigida (CD 25/27), CD dinámica en tarjetas de veneno y coste en <code>lb</code> visible al marcar pago con hierbas medicinales."
  ],
  "1.21.5": [
    "<strong>Interruptor propio de Picadora de carne para Herbolario (<code>hamundMeatgrinder</code>):</strong> selector <em>Automático / Activada / Desactivada</em> en Ajustes y en la cabecera de la ventana del Herbolario.",
    "<strong>Corrección de pestañas e iconos en el Herbolario:</strong> corregido el error de <code>ApplicationV2.changeTab</code> al cambiar de pestaña (<code>switchTab</code>), actualizado el título de recolección dirigida (CD 25 / 27), fondo opaco legible e iconos sin errores 404."
  ],
  "1.21.4": [
    "<strong>CD exacta de veneno en <code>herbStatus</code>:</strong> registra <code>hamundPoisonBaseDC</code> al fallar salvaciones contra <em>Troll Styptic</em>, <em>Hobgoblin Draught</em> o toxicidad herbal, exponiendo <code>poisonBaseDC</code> y <code>poisonDC</code> (con escalado de <em>Picadora de carne</em> <code>+2</code>) para el <em>Botiquín de antídotos</em> en <em>Heridas Graves</em>."
  ],
  "1.21.3": [
    "<strong>Picadora de carne en Herbolario y Toxicidad:</strong> cuando el modo <em>Picadora de carne</em> está activo, añade <code>+2</code> a las CD de toxicidad de Hamund, recolección dirigida (CD 27) y salvaciones de adicción/envenenamiento de Medicina Herbal, exponiéndolo en <code>herbStatus(actor)</code> para <em>Heridas Graves</em>."
  ],
  "1.21.2": [
    "<strong>Plantas silvestres de Medicina Herbal al forrajear:</strong> las 9 especies botánicas en estado natural (<em>Ajo</em>, <em>Salvia nocturna</em>, <em>Té de meditación</em>, <em>Corteza de sanguijuela</em>, <em>Hoja de desollador</em>, <em>Raíz melosa</em>, <em>Liquen de camuflaje</em>, <em>Té nocturno</em> y <em>Mordedura invernal</em>) pueden encontrarse ahora al forrajear en su bioma con 18+, mientras que los preparados alquímicos siguen fabricándose en la pestaña <em>Boticario</em>."
  ],
  "1.21.1": [
    "<strong>Toxicidad y adicciones de Medicina Herbal:</strong> las sustancias ingeridas cuentan para la toxicidad de Hamund (<code>CD 10 + 5 × dosis</code>), <em>Allnight</em>/<em>Hoja de desollador</em>/<em>Lágrimas de amapola</em> aplican <code>+1</code> agotamiento al terminar, <em>Hoja de desollador</em> y <em>Lágrimas de amapola</em> evalúan adicción (y recuperación en descanso largo) y <em>Estíptico de trol</em>/<em>Brebaje hobgoblin</em> aplican <em>envenenado</em> al fallar CON CD 15."
  ],
  "1.21.0": [
    "<strong>Integración de Medicina Herbal (Boticario y Códice):</strong> añadidos el <em>Códice de Medicina Herbal</em>, la dote <em>Boticario</em>, <em>Hierbas medicinales</em> (5 po/lb) y los <strong>34 objetos herbales</strong> al compendio (229 objetos en total) y a la nueva pestaña <em>Boticario</em> del Herbolario.",
    "<strong>Sinergia con Hamund, Midi-QOL y AC5e:</strong> lotes dobles (×2) y CD de Boticario (<code>8 + BC + INT</code>), descuento del 50 % con el Códice, recolección de <code>1d6 + SAB</code> lb al forrajear, cataplasmas, ventaja con <em>Antiplaga</em> en salvaciones de enfermedad y 17 <code>ActiveEffect</code> automáticos (incluido <code>OverTime</code> en <em>Estíptico de trol</em>)."
  ],
  "1.20.7": [
    "<strong>Notas de actualización al día:</strong> añadidas las notas susurradas al DJ para toda la serie <code>1.20.1–1.20.7</code> y verificación automática en la suite de pruebas."
  ],
  "1.20.6": [
    "<strong>Puente con Heridas Graves y API:</strong> añadido <code>ExpedicionChult.hamund.herbStatus(actor)</code> para consultar hierba activa, dosis usadas y próxima CD de toxicidad, y documentado <code>ExpedicionChult.openHerbalism()</code> en el Manual."
  ],
  "1.20.5": [
    "<strong>Campamento, HUD de Chult y permisos:</strong> acceso directo a <em>Herbolario de Hamund</em> en Campamento, insignia verde de hierba activa en el retrato del HUD, <em>Mercader Harry / Mona / Dar (+)</em> exclusivos del DJ y limpieza automática al caducar el <code>ActiveEffect</code>."
  ],
  "1.20.4": [
    "<strong>Toxicidad desde la hoja y pulido visual:</strong> usar hierbas desde la ficha (<code>dnd5e.postUseActivity</code>) evalúa toxicidad y aplica el efecto; corregidas cargas máximas en el compendio, iconos en todas las pestañas y botón <em>Limpiar</em>."
  ],
  "1.20.3": [
    "<strong>Active Effects y compatibilidad total:</strong> 50 hierbas automatizadas con <code>ActiveEffect</code> nativo de Foundry v14 (<code>type: 'base'</code>), compatible con <strong>Midi-QOL</strong> (incluyendo <code>OverTime</code>), <strong>Automated Conditions 5e (AC5e)</strong> y <strong>Nik's</strong>."
  ],
  "1.20.2": [
    "<strong>Diagnóstico, apilado y actividades dnd5e:</strong> Diagnóstico verifica los 192 documentos del compendio, las hierbas sin cargas aleatorias se apilan en el inventario y las 17 hierbas tácticas incluyen actividades de salvación y daño."
  ],
  "1.20.1": [
    "<strong>Textos completos y Mercader Harry:</strong> descripciones íntegras en español para las 168 hierbas, 2 dotes, 3 conjuros y trasfondo <em>Herbolario</em>, iconos botánicos y tienda ambulante de Harry Holderhek (con descuento del 20 %)."
  ],
  "1.20.0": [
    "<strong>Expansión Hamund's Herbalism Handbook:</strong> añadidas las <strong>168 hierbas</strong> por bioma (8 entornos, comunes 1d6 y raras 2d8), forrajeo automático en Marcha/Campamento (16+ común, 21+ rara), recolección dirigida (CD 25), toxicidad opcional, destilación de tinturas, 2 dotes, 3 conjuros, trasfondo <em>Herbolario</em> y hierbas en alijos y botín.",
    "<strong>Herbolario de Hamund:</strong> nueva ventana en <em>Herramientas</em> (y <code>ExpedicionChult.openHerbalism()</code>) con buscador A–Z, uso con toxicidad y destilación normal o con Mona."
  ],
  "1.19.3": [
    "<strong>Aviso de actualizaciones:</strong> al actualizar el módulo recibirás un resumen susurrado al DJ en el chat con las novedades de la versión, además del <em>Historial de actualizaciones</em> al día en el Manual."
  ],
  "1.19.2": [
    "<strong>Manual actualizado:</strong> documentada la sincronización del modo <em>Picadora de carne</em> con <em>Heridas Graves</em> y <em>Armas Ampliadas</em>, el uso de <em>Hierbas medicinales</em> en la Clínica y el acceso directo de heridas en <em>Necesidades</em>."
  ],
  "1.19.1": [
    "<strong>Sinergia ampliada con Heridas Graves:</strong> el indicador de <em>Atender heridos</em> en Campamento muestra el desglose por personaje y la sección <em>El grupo</em> añade una insignia roja que abre la Clínica sobre el paciente."
  ],
  "1.19.0": [
    "<strong>Reglas exportables y clima editable:</strong> botones Exportar/Importar JSON en Reglas y edición directa de los nuevos modificadores climáticos.",
    "<strong>Brújula y HUD:</strong> botón rápido para deshacer el último hexágono e indicadores en el HUD para armadura en calor y pólvora mojada."
  ]
};

const MAX_NOTES = 8;
const cmpVersion = (a, b) => {
  const x = String(a).split(".").map(Number);
  const y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
};

export function notesSince(previous, current = VERSION) {
  const valid = /^\d+\.\d+\.\d+$/.test(String(previous ?? ""));
  return Object.keys(UPDATE_NOTES)
    .filter(v => cmpVersion(v, current) <= 0 && (valid ? cmpVersion(v, previous) > 0 : v === current))
    .sort((a, b) => cmpVersion(b, a))
    .slice(0, MAX_NOTES)
    .map(v => ({ version: v, items: UPDATE_NOTES[v] }));
}

export async function notifyUpdate() {
  if (!game.user?.isGM) return false;
  const current = game.modules?.get?.(MODULE_ID)?.version ?? VERSION;
  const previous = getSetting("lastNotifiedVersion") ?? "";
  if (previous === current) return false;

  const notes = notesSince(previous, current);
  if (notes.length && typeof ChatMessage !== "undefined") {
    const list = notes.length === 1
      ? notes[0].items.map(li => `<li>${li}</li>`).join("")
      : notes.map(n => `<li><strong>v${n.version}</strong><ul style="margin:2px 0 0 14px;padding:0;">${n.items.map(li => `<li>${li}</li>`).join("")}</ul></li>`).join("");
    await ChatMessage.create({
      whisper: [game.user.id],
      speaker: { alias: "Expedición por Chult" },
      content: `
        <div style="padding:8px 10px;">
          <div style="font-weight:700;margin-bottom:6px;"><i class="fa-solid fa-compass"></i> Expedición por Chult — Actualización v${current}${notes.length > 1 && previous ? ` <span style="font-weight:400;opacity:0.8;">(desde la v${previous})</span>` : ""}</div>
          <ul style="margin:0 0 6px 16px;padding:0;display:flex;flex-direction:column;gap:4px;font-size:12px;">${list}</ul>
          <div style="font-size:11px;opacity:0.8;">Consulta el historial completo en el Manual del módulo o en <code>CHANGELOG.md</code>.</div>
        </div>`
    });
  }
  await setSetting("lastNotifiedVersion", current);
  return true;
}
