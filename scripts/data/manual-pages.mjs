/**
 * Manual del módulo (en español), para el compendio «Expedición por Chult · Manual y reglas».
 * Cada página: [clave, nombre, HTML]. Solo importa datos puros: se prueba con node.
 */
import { MEALS } from "./meals.mjs";
import { MAP_DC, VOLO_MAPS } from "./volo-maps.mjs";
import { KNOWS_DC } from "./guide-places.mjs";
import { JOB_POINTS, KNOWN_AT } from "./inn-regulars.mjs";
import { ARENA_CP, ASK_DC, ASK_MAX, ASK_MORE, BET_MAX, BLESS_CP, BLESS_DAYS, BOLT_BY, DIVES, ERRANDS, EVENT_CHANCE, EVENT_KEYS, FAVOR_MAX, GRINDER, LEGS, PER_CANOE, PER_CATCHER, PRIZES, RACE_EVERY, RIDE_CP, RIDE_EVERY, RIVALS, SERVICES, TIERS, TIER_AT, WAGES, WATER_DAYS } from "./city.mjs";
import { GUIDES } from "./guides.mjs";
import { CARGO, RATION_LB, RESERVE_LB, STOCK } from "./supplies.mjs";
import { INNS, MAX_NIGHTS, MAX_RUMORS, SPA_MAX, STONES_EVERY } from "./inns.mjs";
import { SHELTER_GEAR_ITEMS } from "./shelter-gear.mjs";

/** Los sitios de los mapas de Volo, en español como el resto del manual. */
const VOLO_PLACES = { tiryki: "Fondeadero Tiryki", righteous: "Camp Righteous", jahaka: "Fondeadero Jahaka", firefinger: "Dedo de Fuego", yellyark: "Yellyark", aldani: "Cuenca Aldani", dread: "Valle del Pavor", ash: "Tierra de Cenizas y Humo", vorn: "Vorn", starGoddess: "Pecio de la Diosa de las Estrellas" };

const PAGE = (html) => `<div class="exp-manual">${html}</div>`;
const H3 = (text) => `<h3>${text}</h3>`;
const H2 = (icon, title) => `<h2><i class="${icon}"></i> ${title}</h2>`;
const P = (t) => `<p>${t}</p>`;
const UL = (items) => `<ul>${items.map(i => `<li><p>${i}</p></li>`).join("")}</ul>`;
const OL = (items) => `<ol>${items.map(i => `<li><p>${i}</p></li>`).join("")}</ol>`;
const T = (head, rows) => `<table class="exp-man-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>`
  + rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") + `</tbody></table>`;
const HERO = (icon, title, desc, pills = []) => `<section class="exp-man-hero"><div class="exp-man-hero-top"><i class="${icon}"></i><h3>${title}</h3></div><p>${desc}</p>`
  + (pills.length ? `<div class="exp-man-pills">${pills.map(x => `<span class="exp-man-pill">${x}</span>`).join("")}</div>` : "") + `</section>`;
const CALLOUT = (kind, icon, title, html) => `<div class="exp-man-callout ${kind}"><div class="exp-man-callout-title"><i class="${icon}"></i> ${title}</div>${html}</div>`;
const GRID = (cards) => `<div class="exp-man-grid">${cards.map(([icon, title, body]) => `<div class="exp-man-card"><h4><i class="${icon}"></i> ${title}</h4>${body}</div>`).join("")}</div>`;
const B = (t) => `<strong>${t}</strong>`;
const btn = (t) => `<span class="exp-man-btn">${t}</span>`;
const tag = (t, cls = "") => `<span class="exp-man-tag${cls ? ` ${cls}` : ""}">${t}</span>`;
const CODE = (t) => `<pre class="exp-man-code"><code>${t}</code></pre>`;

export const MANUAL_NAME = "Expedición por Chult — Manual del módulo";

export const MANUAL_PAGES = Object.freeze([
  ["welcome", "Bienvenida", PAGE(
    HERO(
      "fa-solid fa-compass",
      "Expedición por Chult",
      "El día completo de viaje por la jungla de Chult en cuatro fases claras, sin tocar el mapa ni los ajustes originales de Tomb of Annihilation.",
      ["4 fases guiadas", "Marcha y campamento en vivo", "Temporadas, guías y campamentos propios", "HUD y diario automático"]
    )
    + H2("fa-solid fa-bolt", "Flujo en 4 clics")
    + GRID([
      ["fa-solid fa-sun", "1. Empezar el día", P(`Clima secreto, orientación del grupo, distancia en hexágonos y apertura de ${B("Marcha de hoy")}.`)],
      ["fa-solid fa-person-hiking", "2. Viaje y marcha", P("Brújula de 6 direcciones, encuentros diurnos con detección por vigías y tiradas de recolección en marcha.")],
      ["fa-solid fa-campground", "3. Campamento", P("Mini resumen de la marcha, actividades nocturnas, turnos de guardia, magia, pociones e incienso.")],
      ["fa-solid fa-cloud-sun", "4. Amanecer", P("Enfermedades, descanso largo, avance del día (+1 Maldición de la Muerte) y página del diario.")]
    ])
    + H2("fa-solid fa-list-check", "Qué gestiona el módulo")
    + UL([
      `${B("Clima y orientación:")} tira en secreto cielo, temperatura, niebla, tormentas tropicales y la prueba de Supervivencia del orientador (con ayuda y cartógrafo).`,
      `${B("Marcha de hoy en tiempo real:")} los jugadores eligen su rol antes de salir y tiran su recolección durante el viaje (con ayuda modular de un compañero, ${B("Potenciar característica")}, ${B("Pasar sin rastro")} y pociones de 8 h).`,
      `${B("Campamento completo:")} cazar, pescar, forrajear, buscar agua, hervirla, explorar alijos, hierbas, atender heridos o descansar, más turnos de guardia y aviso de comida fresca sobrante.`,
      `${B("Reserva y necesidades:")} controla raciones, agua, pienso, repelentes, inmunidades de raza/dote/objeto y salvaciones con aplicación única de cansancio al fallar.`,
      `${B("La expedición entera:")} temporada, guía, moral de cada personaje, campamentos con nombre, marcas del clima en el mapa y crónica, en la pestaña ${B("Expedición")} del panel.`,
      `${B("Enfermedades y clima vivo:")} treinta y dos enfermedades por fases con su remedio, y sucesos del clima que cambian el viaje, el campamento y los encuentros.`,
      `${B("Compendios propios:")} este manual, el journal de reglas, ${B("Objetos y pociones")}, listo para arrastrar a fichas o tiendas, y ${B("Personajes")}, con las fichas de Roshan, Beatrix, Lyricus y Trece (solo lo ve el DJ).`
    ])
    + CALLOUT("tip", "fa-solid fa-circle-question", "Cómo orientarte siempre", UL([
      `La ${B("línea de guía")} bajo la cabecera del panel indica qué toca ahora y qué hace el botón principal.`,
      `El botón ${B("?")} abre directamente la página de este manual que corresponde a la fase actual.`,
      `Si algo no encaja, abre ${btn("Herramientas")} → ${btn("Diagnóstico de la expedición")} para revisarlo y repararlo en un clic.`
    ]))
    + H2("fa-solid fa-door-open", "Cómo abrirlo")
    + UL([
      "Con la escena «Mapa de Chult» abierta: pulsa el icono del Rastreador de Aventuras o el botón del calendario.",
      `Desde el ${B("HUD")} de la expedición, con el botón de la ruta.`,
      `Por macro de script: <code>ExpedicionChult.open()</code>, o asignando un atajo en Configurar controles.`,
      "Los jugadores no necesitan abrir nada manualmente: las ventanas de Marcha y Campamento se les abren cuando toca."
    ])
  )],

  ["setup", "Antes de empezar", PAGE(
    HERO("fa-solid fa-clipboard-check", "Puesta a punto inicial", "Comprueba estos puntos antes de la primera sesión de viaje.")
    + OL([
      `Activa ${B("Tomb of Annihilation")} y verifica que el ${B("grupo principal")} de dnd5e contiene a los personajes y su token está colocado en el Mapa de Chult.`,
      `En el panel del DJ, elige ${B("ritmo")}, ${B("medio")} (a pie o en canoa) y ${B("orientador")}. Puedes arrastrar PNJs guías directamente al panel.`,
      `En la pestaña ${B("Expedición")}, elige la ${B("temporada")} (o déjala en automático, según el calendario) y el ${B("guía")}: uno de los nueve de la aventura, Artus Cimber con Dragonbait, Roshan Blackwater, Beatrix Flint, Lyricus Notadorada, Trece, o ir sin guía, que pesa.`,
      `Pulsa ${btn("Cargar desde los inventarios")} para pasar comida, agua, pienso, repelentes, recolectores y canoas a la reserva del grupo. Todo eso sale de las fichas.`,
      `Abre ${btn("El grupo")} y revisa las necesidades detectadas automáticamente (constructos, forjados, paladines, bestias montura, transformados en no muerto, etc.).`,
      `Si usas ${B("Rest Recovery")} con comida y agua activas, pulsa ${btn("Pausar su comida y agua")} en el aviso del panel para evitar doble consumo.`,
      `Configura las reglas en Ajustes → ${B("Reglas de la expedición")} (por defecto las del módulo; también disponible el preajuste ${btn("Solo reglas oficiales")}).`
    ])
    + CALLOUT("tip", "fa-solid fa-calendar-days", "Calendario (Calendaria y dnd5e)", P(`Si usas ${B("Calendaria")} o el calendario integrado de ${B("dnd5e")}, ${btn("Amanecer")} avanza automáticamente hasta la ${B("Hora de amanecer")} configurada en Ajustes (por defecto <code>06:00</code>; si desactivas <em>Ajustar el reloj a la hora de amanecer</em>, suma un día completo de <code>86 400 s</code>). Además envía <code>advanceTime: false</code> en el descanso largo grupal para evitar dobles avances si tienes activa la opción <em>Advance time on rest</em> de Calendaria. En ${btn("Corregir el día")} puedes marcar la casilla opcional para mover también la fecha del calendario activo.`))
    + CALLOUT("warn", "fa-solid fa-flask", "Compendio de pociones y manual", P(`El DJ responsable sincroniza automáticamente los compendios ${B("Manual y reglas")} y ${B("Objetos y pociones")} al entrar al mundo. Si quieres editar una página o poción, arrástrala a tu mundo.`))
  )],

  ["panel", "El panel del DJ", PAGE(
    HERO("fa-solid fa-sliders", "El panel del DJ", "Centro de mando de la expedición, en pestañas: Día, Plan, Reserva, Grupo, Expedición, Herramientas y Registro.")
    + T(["Sección", "Qué hace"], [
      [B("Cabecera"), `Muestra el día (Maldición de la Muerte), la zona, la amenaza y las insignias de perdidos, picadora y Omu. ${B("Clic en el día")} para corregirlo; ${B("?")} abre la ayuda del momento.`],
      [B("Línea de guía"), "Justo bajo la cabecera: resume qué toca hacer ahora y qué ejecutará el botón principal."],
      [B("Clima"), "Clima secreto del día con botón de edición manual. Sincroniza el cielo con el clima de la aventura."],
      [B("Plan del día"), `Ritmo, medio, orientador (con la CD estimada y de qué sale), roles de marcha, guía, casilla «Estamos en Omu», destino y acceso rápido a ${btn("Marcha de hoy")}.`],
      [B("Destino"), `Selector de lugar o diana sobre el mapa de Chult. Calcula hexágonos, días estimados y resalta la flecha óptima.`],
      [B("Reserva del grupo"), `Agua potable, sin hervir, comida, ungüento, incienso, recolectores y canoas con +/− (Mayús: ±5). Botones para cargar o devolver a inventarios.`],
      [B("El grupo"), "Necesidades e inmunidades leídas de cada hoja. Clic en cualquier icono para forzar un ajuste manual."],
      [B("Fases y brújula"), `6 flechas de dirección; si están perdidos, el registro revela dirección deseada vs. real. Incluye ${btn("Avanzar por la ruta")}.`],
      [B("Expedición"), "Temporada, guía (lealtad, favor, meta y pagos), moral de cada uno, campamentos con nombre, marcas del mapa, camino recorrido y crónica."],
      [B("Botón principal"), `${btn("Empezar el día")} → ${btn("Final del viaje")} → ${btn("Resolver campamento")} → ${btn("Amanecer")}. En tormenta o encuentro ofrece continuar o refugiarse.`],
      [B("Herramientas"), `${btn("Herbolario")}, ${btn("Diagnóstico")}, ${btn("Resumen")}, ${btn("Ver los dados de la expedición")} (con Dice So Nice), ${btn("Deshacer el último hexágono")}, ${btn("Cancelar el día de hoy")}, ${btn("Borrar el historial…")}, cuidados de los enfermos y limpieza del grupo.`]
    ])
    + H2("fa-solid fa-person-hiking", "Roles de la marcha")
    + P(`Cada jugador elige su rol en ${btn("Marcha de hoy")} antes de ${btn("Empezar el día")} (quien no elija, vigila). El orientador se fija en el panel.`)
    + T(["Rol", "Límite", "Efecto durante el viaje"], [
      [B("Vigila"), "Varios", "Su Percepción pasiva detecta emboscadas diurnas (si no hay vigías, los encuentros diurnos muestran un aviso)."],
      [B("Ayuda al orientador"), "Uno", "Suma un dado escalable según Supervivencia (configurable en Reglas: por defecto +2/+3→1d4, +4/+5→1d6, +6/+7→1d8, +8+→1d10) a la tirada del orientador. No cansa."],
      [B("Cartografía"), "Uno", "Baja −2 la CD de orientación, más su competencia (o ×2 con pericia) en Supervivencia y −1 extra con útiles de cartógrafo. No cansa."],
      [B("Forrajea / Caza / Agua / Alijos / Hierbas"), "Uno cada una", "Se tiran durante el viaje en «Marcha de hoy» (con desventaja por moverse). Cansan para la actividad nocturna."],
      [B("Ayuda en actividad de día"), "Uno por tarea", "Asiste a un recolector con un dado escalable (por defecto según bono total de habilidad: +2/+3→1d4, +4/+5→1d6, +6/+7→1d8, +8+→1d10). Configurable en Reglas."],
      [B("Nada"), "Varios", "Camina sin vigilar ni realizar tareas; llega descansado al campamento."]
    ])
    + CALLOUT("tip", "fa-solid fa-moon", "Estrategia día vs. noche", P(`Quien recoge o ayuda a recoger de día llega ${B("cansado")} al campamento (tira con desventaja de noche, salvo que tome una ${B("Poción reconstituyente")}). Vigilar, orientar, ayudar al orientador o cartografiar no cansan.`))
  )],

  ["hud", "El HUD de la expedición", PAGE(
    HERO("fa-solid fa-gauge-high", "El HUD de la expedición", "Una tarjeta sobre el mapa de Chult con lo que importa ahora mismo. Se arrastra, se pliega y se queda donde la dejes.", ["Solo en el mapa de Chult", "Alt + H la oculta", "Cada jugador ve lo suyo"])
    + T(["Parte", "Qué enseña"], [
      [B("Cabecera"), "El día, la fase y los hexágonos que quedan. Plegada, deja a la vista el cielo y los avisos."],
      [B("Avisos"), "Tormenta, viaje parado por un encuentro, agua o comida para menos de un día y quien tiene 4 niveles de cansancio o más."],
      [B("Lugar"), "La zona, la amenaza de muertos vivientes, el campamento con nombre y la marca del clima. Si están perdidos, los jugadores ven «desconocida»."],
      [B("Clima"), "El cielo, el suceso del día y lo que le hace al viaje. Al pasar el ratón, el detalle."],
      [B("Reserva"), "Agua, comida, pienso, repelente, incienso y yesqueros, con los días que dan. En ámbar si queda poco; en rojo si no llega."],
      [B("Guía"), `Su cara, su favor y el botón para usarlo. Un jugador lo pide con ${btn("Pedir favor")} y el DJ lo concede en el chat. Sin guía, dice cuánto les pesa.`],
      [B("Grupo"), "El ánimo y el retrato de cada uno (con una señal si tiene la virtud lista, está a punto de quebrarse o lleva la falencia encima; un clic en el ánimo abre su moral): qué hace hoy, cansancio, heridas graves, enfermedades, hierba activa, armadura con calor y pólvora mojada. Un clic abre su hoja; con Mayúsculas, selecciona su ficha. Los animales van en su propia fila, sin actividades ni guardias, y el guía contratado solo sale aquí si está cansado, enfermo o herido. Con el botón de al lado del ánimo eliges cómo viaja cada uno y quién sale."],
      [B("CD de hoy") + "<br><small>Solo el DJ</small>", "Orientación, forrajeo, caza, agua, refugio y fuego, con el motivo de cada cambio, y los tres encuentros del día con el d20 que piden."],
      [B("Botones del momento") + "<br><small>Solo el DJ</small>", "Lo que toca hacer ahora, sin abrir el panel."]
    ])
    + CALLOUT("tip", "fa-solid fa-sliders", "A tu gusto", UL([
      `${B("HUD de Chult para los jugadores")} (ajuste del mundo): completo, básico (zona y clima) o nada. Las CD solo las ve el DJ.`,
      `De cada uno: ${B("Plegar el HUD en combate")} y ${B("Ocultar el recuadro de la región de la aventura")}. El atajo se cambia en Configurar controles.`
    ]))
  )],

  ["day", "Un día en el módulo", PAGE(
    HERO("fa-solid fa-route", "Anatomía de un día de viaje", "Desde el amanecer hasta la noche, paso a paso.")
    + T(["Momento", "Qué ocurre", "Quién actúa"], [
      [B("1. Empezar el día"), `Ventana del ungüento repelente (quién se lo pone, si queda en la reserva; si no queda, aviso al DJ), clima secreto, orientación secreta (con ventaja si vuelven a un hexágono donde ya habían estado) y hexágonos del día. Hasta dar el primer paso se puede pulsar ${btn("Quedarse hoy")}.`, "DJ"],
      [B("2. Viaje y Marcha de hoy"), `Al empezar el viaje se abre sola ${btn("Marcha de hoy")} con los botones listos para tirar (el DJ tira por ausentes/PNJs), lanzar ${B("Potenciar característica")} o ${B("Pasar sin rastro")} y beber pociones de 8 h. Al acampar, la marcha queda en solo lectura.`, "Jugadores / DJ"],
      [B("3. Cada hexágono"), "Mover el token dispara encuentros de mañana (tras el 1.º) y tarde (tras el último), calculando Percepción pasiva de los vigías, distancia y lugares descubiertos.", "DJ"],
      [B("4. Final del viaje"), "Dibuja el rastro del día, publica la tarjeta resumen y abre automáticamente la ventana de Campamento a toda la mesa.", "DJ"],
      [B("5. Campamento"), "Cada jugador elige actividad y turno de guardia (las tiradas de marcha pendientes pueden completarse aquí). El DJ tira por los ausentes.", "Jugadores / DJ"],
      [B("6. Resolver y Amanecer"), "Suma botín, lluvia y magia; purifica agua; reparte raciones; enciende incienso; pide salvaciones; encuentro nocturno; enfermedades, descanso largo, día +1 y diario. El cansancio ganado esa jornada (deshidratación, desnutrición, calor, humo, tormenta, refugio fallido) no se quita con ese descanso largo, tampoco si se pide a mano a la mañana siguiente; el de las enfermedades, hasta que se curan.", "DJ"]
    ])
    + H2("fa-solid fa-gears", "Automático o paso a paso")
    + UL([
      `En modo ${B("automático")} (por defecto), ${btn("Empezar el día")} encadena clima, orientación y distancia de golpe, deteniéndose sólo ante una tormenta tropical.`,
      `En modo ${B("paso a paso")}, el DJ avanza bloque a bloque (${btn("Tirar clima")} → ${btn("Orientación y distancia")}) para narrar o ajustar cada resultado.`,
      `Si alguien está recogiendo de día y no hay nadie en ${B("Vigila")}, la tarjeta de encuentro diurno muestra un aviso en rojo.`
    ])
  )],

  ["weather", "El clima vivo", PAGE(
    HERO("fa-solid fa-cloud-bolt", "El clima vivo", "Cada día de Chult trae su cielo, y lo que sale cambia el viaje: CD, vigías, hexágonos, agua, salvaciones y enfermedades.", ["72 sucesos", "Cambio de tarde y noche", "Rachas", "Pronóstico"])
    + H2("fa-solid fa-dice-d20", "Sucesos del día")
    + P(`Un día de cada tres, más o menos, sale un suceso según el cielo, la zona y la temperatura. No se repiten los de los últimos tres días y, tras un día de los duros, los duros salen la mitad. Todo lo que hacen va tras el interruptor ${B("Efectos tácticos del clima")} de las Reglas. Con ${B("Picadora de carne")}, +2 a las CD del barro, del humo y del árbol caído.`)
    + T(["Suceso", "Cuándo", "Qué hace"], [
      [B("Viento de monzón"), "Lluvia intensa o tormenta", "Barro: a pie, −1 hex salvo Supervivencia CD 13 del orientador. Fuego y refugio CD 15."],
      [B("Crecida"), "Lluvia intensa o tormenta en río, lago o pantano", "A pie, barro y salvación de sanguijuelas en la cena; en canoa, +1 hex."],
      [B("Corrimiento de barro"), "Lluvia intensa o tormenta en montaña o colinas", "Barro."],
      [B("Rayos y árboles caídos"), "Tormenta con árboles", `Botón del DJ en la tarjeta: un miembro al azar, salvación de Destreza CD 13 o 2d10 contundente (mitad si la supera). El daño pasa por la hoja (lo ven ${B("Heridas Graves")} y Midi-QOL).`],
      [B("Enjambre de insectos"), "Lluvia, fuera de montaña y yermo", "Sin ungüento, una fiebre de mosquito al amanecer en cualquier sitio."],
      [B("Nube de esporas"), "Lluvia en selva, ruinas o pantano", "Podredumbre fúngica a todos en la cena; −2 CD a las hierbas."],
      [B("Miasma del pantano"), "Niebla en el pantano", "Fiebre de la bruma azul a todos en la cena."],
      [B("Ceniza volcánica"), "Despejado o llovizna en montaña, yermo o ruinas", "Calima (orientación y caza +2, vigías −5 de día); a ritmo rápido, CON CD 11 o cansancio; la lluvia recogida es agua sin hervir."],
      [B("Bruma de vapor"), "Llovizna con calor", "Calima."],
      [B("Incendio en la selva"), "Despejado con racha de sequía, en selva o pradera", "Calima y humo a ritmo rápido; los animales que huyen compensan la caza."],
      [B("Bochorno opresivo"), "Calor", "Salvación de calor y +1 galón de agua por persona."],
      [B("Espejismo"), "Despejado y calor en costa, pradera, yermo o montaña", "+2 a orientación y a encontrar agua."],
      [B("Noche despejada"), "Despejado", "Vigías nocturnos +5; mañana, orientación −2."],
      [B("Arcoíris"), "Llovizna", "Botón del DJ: Inspiración a todo el grupo."],
      [B("Calma chicha"), "Despejado o llovizna sin calor", "Mañana estalla una tormenta tropical."],
      [B("Temblor de tierra"), "Montaña, colinas, yermo, ruinas o selva profunda", "Caza +2, vigías de noche −2, explorar −2. Botón: se abre una grieta (Destreza CD 13 o 2d6 contundente). Mañana puede caer ceniza."],
      [B("Niebla que susurra"), "Niebla en selva, ruinas o pantano", "Orientación y caza +2, vigías de noche −3. Botón: las voces (Sabiduría CD 13 o desventaja en Percepción y Perspicacia hasta el descanso largo)."],
      [B("Paso de los gigantes"), "Despejado o llovizna en pradera, selva, río o lago", "Caza −4, vigías de día −2. Botón: seguir a la manada (Supervivencia CD 13: +1 hex; si falla, −1)."],
      [B("Lluvia de peces"), "Lluvia intensa o tormenta en río, lago, pantano o costa", "Pesca −4. Botón: recogerlos (Supervivencia CD 10: 2d6 lb de comida)."],
      [B("Luna roja"), "Despejado", "Caza y hierbas −2, vigías de noche +2."],
      [B("Aire frío de las cumbres"), "Lluvia en montaña o colinas", "−1 galón de agua; mal de los temblores en la cena."],
      [B("Tromba marina"), "Lluvia intensa o tormenta en costa, océano o lago", "Orientación y pesca +3, vigías de día −5, desgaste de equipo. En canoa, botón: esquivarla (Atletismo CD 14 o −1 hex y 1d4 galones)."],
      [B("Estruendo de cigarras"), "Calor en selva o colinas", "Caza −2, vigías −2 de día y de noche."],
      [B("Mar de nubes"), "Despejado o llovizna en montaña o colinas", "Orientación −4, vigías de día +2. Botón: buscar camino desde lo alto (Percepción CD 12: +1 hex)."],
      [B("Viento salobre"), "Calor en costa u océano", "+1 galón de agua, encontrar agua +2, desgaste de equipo."],
      [B("Lluvia mansa"), "Llovizna sin calor ni niebla", "−1 galón de agua, hierbas −2."],
      [B("Aire recién lavado"), "Despejado o llovizna tras tormenta o lluvia intensa", "Orientación −2, vigías de día +2."],
      [B("Ola que remonta el río"), "Río o costa, sin tormenta", "Pesca +2, vigías de día −2; en canoa, +1 hex. En canoa, botón: cabalgarla (Atletismo CD 14 o −1 hex y 2d6 lb de comida)."],
      [B("Granizada"), "Lluvia intensa o tormenta en montaña, colinas o pradera", "Forrajeo +2, vigías de día −2, −1 galón de agua. Botón: piedras de hielo (Destreza CD 13, 2d6 contundente, mitad si la supera). Mañana puede quedar aire limpio."],
      [B("Columnas de aire caliente"), "Despejado y calor en montaña, colinas, costa, pradera o yermo", "Orientación −2, vigías de día +2. Botón: seguir a los que planean (Naturaleza CD 12: 2d6 galones)."],
      [B("Marcha de hormigas guerreras"), "Despejado o llovizna en selva", "Caza −2, forrajeo +2, vigías de noche −2. Botón: apartarse (Supervivencia CD 13 o −2d6 lb de comida)."],
      [B("Selva anegada"), "Lluvia en selva o pantano con racha de inundación", "A pie, barro y sanguijuelas en la cena; en canoa, +1 hex. Pesca −2. A pie, botón: vadear lo hondo (Atletismo CD 12 de uno al azar o −2d6 lb de comida)."],
      [B("Polvo de Calimshan"), "Despejado en costa, océano o pradera", "Calima y +1 galón de agua. Si llueve por la tarde, se acaba."],
      [B("Frío de tumba"), "Despejado o llovizna sin calor en ruinas, yermo, selva profunda o pantano", "Caza +3, vigías de noche −3, −1 galón de agua. Botón: decir unas palabras (Religión CD 13: inspiración; si falla, desventaja en Percepción y Perspicacia hasta el descanso largo)."],
      [B("Desove de las tortugas"), "Despejado o llovizna en costa", "Forrajeo −3. Botón: buscar nidos (Naturaleza CD 10: 2d6 lb de comida)."],
      [B("Marea roja"), "Calor en costa u océano", "Pesca +5, vigías de noche +2."],
      [B("Fuego de las puntas"), "Tormenta en costa, océano, montaña, colinas o ruinas", "Vigías de noche +5. Botón: acercar la mano (Arcanos CD 13: inspiración)."],
      [B("Brote de setas"), "Despejado o llovizna tras tormenta o lluvia intensa, en selva o pantano", "Forrajeo −3, hierbas −2. Botón: llenar un saco (Naturaleza CD 13: 2d6 lb de comida; si falla, 1d6 de veneno)."],
      [B("Río de mariposas"), "Despejado en selva, río o colinas", "Encontrar agua −3, vigías de día +2."],
      [B("Mediodía negro"), "Lluvia intensa o tormenta en selva", "Orientación +2, caza −2, vigías de día −5. Botón: la oscuridad aprieta (Sabiduría CD 13 de uno al azar o desventaja en Percepción y Perspicacia hasta el descanso largo)."],
      [B("Suelo que hierve"), "Montaña, yermo o ruinas", "Encontrar agua +3. Botón: un chorro de vapor (Destreza CD 13, 2d6 de fuego, mitad si la supera). Mañana puede temblar la tierra."],
      [B("Resplandor del volcán"), "Despejado en montaña, colinas, yermo o pradera", "Orientación −2, vigías de noche +3. Mañana puede caer ceniza."],
      [B("Nube de libélulas"), "Despejado o llovizna en río, lago o pantano", "Sin mosquitos: esa noche no hay fiebres. Pesca −2."],
      [B("Floración de la selva"), "Despejado o llovizna en selva", "Forrajeo −2, hierbas −2. Botón: fruta caída (Supervivencia CD 11: 1d4 días de raciones)."],
      [B("Brisa costera"), "Despejado o llovizna en costa, océano o pradera", "−1 galón de agua, vigías de día +2; en canoa, +1 hex."],
      [B("Galerna"), "Lluvia intensa o tormenta en costa u océano", "Orientación +2, pesca +3, vigías de día −5. En canoa, botón: aguantar el golpe de mar (Atletismo CD 14 o −2d6 lb de comida)."],
      [B("Noche bioluminiscente"), "Despejado o llovizna en selva profunda, pantano o río", "Vigías de noche +3, explorar −2."],
      [B("Relámpagos secos"), "Despejado o llovizna con calor en yermo, pradera o montaña", "Vigías de noche +2, explorar +2. Mañana puede arder la selva."],
      [B("Lluvia sulfurosa"), "Lluvia en montaña o yermo", "Forrajeo +2; la lluvia recogida es agua sin hervir; putrefacción de sangre en la cena a quien vaya a pie; desgaste de equipo."],
      [B("Brisa fresca del dosel"), "Despejado o llovizna muy calurosa en selva, colinas o costa", "−1 galón de agua, vigías de día +2."],
      [B("Bruma cáustica"), "Llovizna en montaña, yermo o ruinas", "Orientación +2, vigías de día −5; la lluvia recogida es agua sin hervir; ceguera de la jungla a todos en la cena; desgaste de equipo."],
      [B("Rocío abundante"), "Despejado sin calor en selva, pradera o pantano", "Encontrar agua −2, forrajeo −1. Botón: recogerlo con telas (Supervivencia CD 10: 2d6 galones)."],
      [B("Ola de calor asesina"), "Calor abrasador, despejado o llovizna", "Salvación de calor, +2 galones de agua por persona, forrajeo +2, explorar +2. Mañana pueden secarse los pozos."],
      [B("Niebla espesa de la jungla"), "Niebla en selva, pantano, río o ruinas", "Orientación +4, caza +3, vigías de día −5; fiebre de la risa a todos en la cena. Botón: mantener el rumbo (CD 14 o −1 hex)."],
      [B("Chubasco eléctrico tropical"), "Tormenta en selva, montaña, colinas, costa u océano", "Barro. Orientación +2, vigías de día −5. Botón: cae un rayo (Destreza CD 14, 2d8 de relámpago, mitad si la supera)."],
      [B("Lluvia de ceniza caliente"), "Despejado o llovizna con calor en montaña, yermo o ruinas", "Calima, y humo a ritmo rápido; la lluvia recogida es agua sin hervir; desgaste de equipo."],
      [B("Viento hirviente"), "Calor y racha de sequía", "+1 galón de agua, forrajeo +2, encontrar agua +2. Botón: asegurar el campamento (CD 13 o −1d4 galones). Mañana puede arder la selva."],
      [B("Nube de hematófagos"), "Lluvia en selva profunda o pantano", "Fiebre de mosquito al amanecer en cualquier sitio; sanguijuelas, dengue o fiebre amarilla en la cena; vigías de día −2."],
      [B("Diluvio de fango"), "Tormenta con racha de inundación", "Barro. Orientación +3, pesca +3; en canoa, +1 hex. Desgaste de equipo. Mañana puede haber un corrimiento."],
      [B("Vaho de esporas febriles"), "Lluvia en selva profunda, ruinas o pantano", "Podredumbre fúngica o verde en la cena, hierbas −2, vigías de noche −3. Botón: pesadillas (Sabiduría CD 13 o desventaja en Percepción)."],
      [B("Socavón en la senda"), "Lluvia intensa o tormenta en selva, colinas, ruinas o montaña", "Barro. Explorar +2; sarna de la jungla en la cena a quien vaya a pie; desgaste de equipo. Botón: el suelo cede (Destreza CD 13 o 2d6 contundente)."],
      [B("Calma asfixiante"), "Despejado y calor en selva, pantano o lago", "+1 galón de agua, vigías de día −2. Mañana estalla una tormenta tropical."],
      [B("Tormenta de langostas"), "Calor sin tormenta en selva, pradera, pantano o colinas", "Orientación +2, forrajeo +4, caza +3, vigías de día −5, +1 galón de agua; viruela de mosca en la cena. Botón: proteger la comida (CD 13; si falla, −4d8 + 10 lb; si la supera, la mitad)."],
      [B("Calor abrasador (pozos secos)"), "Calor abrasador, despejado o con racha de sequía", "+3 galones de agua, encontrar agua +4, forrajeo +3, orientación +2. Botón: resguardar el agua (CD 14; si falla, −4d8 + 10 galones; si la supera, la mitad)."],
      [B("Calima de vapor sofocante"), "Calor con niebla o llovizna en selva, pantano, río o lago", "Orientación +3, vigías de día −5, +2 galones de agua; descamación roja a todos en la cena."],
      [B("Plaga fúngica en frutos"), "Lluvia o tormenta en selva, pantano, pradera o colinas", "Forrajeo +4, caza +2; podredumbre fúngica o dolor de huesos en la cena."],
      [B("Tormenta magnética de cielo negro"), "Tormenta en selva, montaña, ruinas, costa u océano", "Barro. Orientación +5, vigías −5 de día y de noche. Desgaste de equipo."],
      [B("Aguacero de sanguijuelas"), "Lluvia intensa o tormenta en pantano, río, lago o selva profunda", "Barro. Encontrar agua +2, forrajeo +2; fiebre de mosquito en cualquier sitio; sanguijuelas o dengue en la cena; desgaste de equipo."],
      [B("Marea / crecida de pantano"), "Lluvia intensa o tormenta en pantano, costa, río o lago", "A pie, barro; en canoa, +1 hex. Orientación +2, encontrar agua +2; sanguijuelas, locura del pantano o, a pie, oncocercosis en la cena; desgaste de equipo."],
      [B("Noche bochornosa sin brisa"), "Calor, despejado o llovizna", "+2 galones de agua, vigías de noche −3; fiebre de mosquito en cualquier sitio; fiebre del veneno a todos en la cena."],
      [B("Moho negro y termitas"), "Lluvia o tormenta en selva, pantano o ruinas", "Forrajeo +2, hierbas −2; podredumbre fúngica o verde en la cena; desgaste de equipo."],
      [B("Tormenta de ceniza volcánica"), "Lluvia intensa o tormenta en montaña, yermo, ruinas o selva profunda", "Orientación +4, caza +3, vigías de día −10, +1 galón de agua, humo a ritmo rápido; la lluvia recogida es agua sin hervir; pulmón de ceniza a todos en la cena; desgaste de equipo."]
    ])
    + H2("fa-solid fa-droplet", "Lo que le hace al equipo")
    + P(`Los sucesos sucios traen un botón del DJ en su tarjeta. Primero se ensucia el equipo de cada personaje; si vuelve a pasar sin haberlo limpiado, un objeto se ${B("desgasta")}. Los más duros desgastan directamente.`)
    + T(["Estado", "Lo traen", "Qué hace"], [
      [B("Empapado"), "Viento de monzón, crecida, galerna, ola que remonta el río, lluvia de peces, chubasco eléctrico tropical", "−5 pies de velocidad. Se seca con el fuego encendido o con un amanecer despejado."],
      [B("Arenilla"), "Ceniza volcánica, incendio en la selva, polvo de Calimshan, corrimiento de barro, viento hirviente", `Desventaja en Sigilo. Con ${B("Armería y Botica Ampliadas")}, +1 al número de fallo de las armas de fuego.`],
      [B("Moho en las correas"), "Nube de esporas, miasma del pantano, bruma de vapor, calima de vapor sofocante, vaho de esporas febriles", "−2 a la iniciativa."],
      [B("Desgaste (1 a 5)"), "Lluvia sulfurosa, bruma cáustica, lluvia de ceniza caliente, diluvio de fango, socavón en la senda, tormenta magnética de cielo negro, aguacero de sanguijuelas, marea / crecida de pantano, moho negro y termitas, tormenta de ceniza volcánica, tromba marina, viento salobre, granizada, selva anegada y las rachas de inundación", "Un objeto: el arma resta 1 por nivel al ataque y al daño con ella; la armadura, 1 por nivel a la CA mientras se lleva; la poción puede fallar al beberla."]
    ])
    + P(`${B("Mantenimiento de equipo")}, en el campamento, limpia el de todo el grupo y baja el desgaste de un objeto. Libran del agua y del moho la hamaca con dosel, la capa encerada y el bote estanco; del fuego, la manta ignífuga; del desgaste, el aceite de brea.`)
    + H2("fa-solid fa-link", "Un día trae el siguiente")
    + UL([
      `Los ${B("relámpagos secos")} (50 %) y el ${B("viento hirviente")} (40 %) pueden acabar en ${B("incendio")}; el ${B("temblor")}, en ${B("ceniza volcánica")} (40 %); el ${B("diluvio")}, en ${B("corrimiento de barro")} (50 %); la ${B("ola de calor")}, en ${B("pozos secos")} (40 %); la ${B("floración")}, en el ${B("paso de los gigantes")} (30 %); el ${B("suelo que hierve")}, en ${B("temblor")} (40 %); el ${B("resplandor del volcán")}, en ${B("ceniza volcánica")} (30 %); la ${B("granizada")}, en ${B("aire recién lavado")} (50 %); el ${B("monzón")}, en ${B("brote de setas")} (40 %); y la ${B("selva anegada")}, en ${B("libélulas")} (40 %). Solo si el cielo y la zona lo permiten.`,
      `Si el tiempo cambia por la tarde y el suceso ya no cabe, se acaba: la lluvia apaga el incendio y las nubes tapan las estrellas.`,
      `${B("Contagios del clima:")} un suceso con varias enfermedades expone a una sola por cena, al azar, y nadie hace más de dos salvaciones de contagio en la misma cena. Con la ${B("Picadora de carne")} no hay piedad: acechan todas las del suceso y no hay tope de salvaciones.`,
      `El ${B("socavón")}, el ${B("corrimiento de barro")}, el ${B("incendio")}, el ${B("espejismo")}, el ${B("rocío abundante")} y, en canoa, la ${B("galerna")} también tienen botón. Perder el rumbo en la ${B("niebla espesa")} cuesta 1 hex.`
    ])
    + H2("fa-solid fa-clock-rotate-left", "Ayer, rachas y cambio de tiempo")
    + UL([
      `${B("Tras la tormenta:")} si ayer hubo tormenta o monzón, huellas frescas (−2 a cazar). Si llovió fuerte, además, ríos turbios (+2 a pescar). ${B("Rumbo por las estrellas:")} tras una noche despejada, −2 a orientar.`,
      `${B("Inundación")} (3 días de lluvia intensa o tormenta, contando hoy): −2 a encontrar agua y +2 a pescar. ${B("Sequía")} (3 días secos: despejados, o de llovizna con calor): +2 a encontrar agua y +1 galón por persona. Tras un día seco, el calor aprieta: la temperatura se tira con ventaja. En una racha, los sucesos propios de ella (incendio, viento hirviente, diluvio, selva anegada) pesan el triple.`,
      `${B("Cambio de tiempo:")} el de la tarde llega al acampar (el campamento usa ya el tiempo nuevo para fuego, refugio, recolectores y caza); el de la noche, al resolver el campamento. Con una ${B("turbonada")}, quien no tenga el refugio logrado ni ${B("Pequeña choza de Leomund")} hace la prueba de tormenta.`
    ])
    + H2("fa-solid fa-table-cells-large", "Leerlo en el HUD")
    + UL([
      `Bajo el día, un ${B("hilo de cuatro tramos")} (amanecer, viaje, campamento y noche) marca el momento.`,
      `El bloque del ${B("cielo")} dice el tiempo y el suceso; debajo, ${B("lo que le hace al viaje")}: agua por persona, barro o corriente, vigías, mosquitos, contagio, desgaste… Al pasar el ratón, cada icono se explica. Si la tarjeta del clima es solo para el DJ, los jugadores ven el cielo y el suceso, nada más.`,
      `Las ${B("CD de hoy")} (solo el DJ) salen en ámbar si el día las sube y en verde si las baja; al pasar el ratón dicen de qué vienen. La flecha doble es desventaja.`,
      `Plegado, deja a la vista el cielo y los ${B("avisos")}: viaje parado, agua o comida para menos de un día y quien tiene 4 niveles de cansancio o más.`
    ])
    + H2("fa-solid fa-binoculars", "Pronóstico")
    + P(`Al llegar la noche se tira en secreto el clima de mañana. Con ${btn("Leer el cielo")} (Panel o HUD, una vez por noche), el mejor del grupo en Supervivencia o Naturaleza hace una prueba CD 13: si sale, la tarjeta dice el cielo de mañana y todos ven la ficha ${B("Mañana")} en el HUD. El DJ la ve siempre, marcada si nadie la ha leído. Al amanecer el clima es el pronosticado (si empiezan en la misma zona).`)
    + CALLOUT("tip", "fa-solid fa-leaf", "Herbolario", P(`La humedad y las esporas facilitan el forrajeo de hierbas y el calor extremo lo dificulta, también en el Herbolario de ${B("Armería y Botica Ampliadas")}.`))
    + CALLOUT("warn", "fa-solid fa-bolt", "72 sucesos y tarjetas interactivas", P(`El clima vivo incluye ${B("72 sucesos")} con efectos reales sobre agua, navegación, caza, forrajeo, vigías, desgaste de equipo y enfermedades al cenar. Peligros como la ${B("plaga de langostas")} (${tag("CD 13")}), el ${B("pozo seco")} (${tag("CD 14")}) y ${B("asegurar campamento")} (${tag("CD 13")}) se resuelven mediante tarjetas interactivas pendientes con selector de personaje, tirada visible, opción para sumar ayuda o dados adicionales y botón de resolución exclusivo del DJ.`))
  )],

  ["city", "Puerto Nyanzaru de día", PAGE(
    HERO("fa-solid fa-city", "De día en la ciudad", "Trabajar, preguntar, pelear, rezar, meterse donde no toca, apostar a un dinosaurio y salir con todo lo que hace falta.")
    + P(`Se abre con ${btn("A day in the city")} en la tarjeta del mapa de Puerto Nyanzaru, en el Panel o desde la ventana de las posadas. Los jugadores actúan por los suyos.`)
    + H3("Las salidas del día")
    + P(`Cada personaje tiene ${ERRANDS} salidas al día, y no dan para todo: esa es la gracia. El DJ cambia cuántas en la pestaña Today. Comer, comprar, los templos y el spa no gastan ninguna. Al pasar la noche vuelven todas, y lo que hizo cada uno va al diario de la expedición.`)
    + P("Al elegir algo se abre la tirada. Si la pulsa el DJ por un personaje cuyo jugador está conectado, la tarjeta se queda en el chat para que tire él.")
    + T(["Qué", "Salidas", "Cómo va"], [
      ["Trabajar", "2", `Ocho oficios, cada uno con sus habilidades. Con 10 se cobra ${WAGES[1][1] / 100} po; con 15, ${WAGES[2][1] / 100}; con 20, ${WAGES[3][1] / 100}; con 25, ${WAGES[4][1] / 100}. Con menos de 10, ${WAGES[0][1] / 10} pp.`],
      ["Preguntar", "1", `CD ${ASK_DC}; con ${ASK_DC + ASK_MORE} o más, sale mejor. Cada sitio sabe de una cosa: está abajo.`],
      ["Gran Coliseo", "1", `Cuesta ${ARENA_CP / 100} po. Tres asaltos (Atletismo; Acrobacias o Juego de Manos; salvación de Constitución) contra el d20 del rival, a quien gane dos. Premios: ${Object.values(RIVALS).map(r => r[1] / 100).join(", ")} po. Cada asalto perdido hace daño, pero nunca deja por debajo de 1. Una vez al día.`],
      ["Bajos fondos", "1", "La Mueca Torcida, el Nido de Devcka y el Cáliz Gris. Está abajo."],
      ["Montar en las carreras", "2", "Está abajo."],
      ["Día libre", "2", "Sube 1 la moral, hasta +1, se pasa la falencia y devuelve 1 Dado de Golpe."]
    ])
    + H3("Según el nivel y la Picadora de carne")
    + P("Todo lo de la ciudad que se tira o se paga va con el nivel medio del grupo. Arriba en la ventana se ve en qué nivel están.")
    + T(["Nivel medio", "CD", "Rivales", "Daño", "Oro que se gana o se pierde"], TIERS.map((t, i) => [`${TIER_AT[i]}${TIER_AT[i + 1] ? `–${TIER_AT[i + 1] - 1}` : " o más"}`, t.dc ? `+${t.dc}` : "Las de esta página", t.rival ? `+${t.rival}` : "Los de esta página", `Dados × ${t.damage}`, `× ${t.gold}`]))
    + P(`Con la Picadora de carne, además: +${GRINDER.dc} a las CD y a los rivales, ${GRINDER.dice} dado más de daño, y lo que se gana es la mitad más. Nada de esto deja a nadie por debajo de 1 punto de golpe. Los retos de las posadas suben igual en CD y rivales. Los jornales, los templos y las tiendas no cambian.`)
    + H3("Preguntar, y lo que han oído")
    + T(["Dónde", "Qué se saca", `Con ${ASK_DC + ASK_MORE} o más`], [
      ["En los muelles", "Un rumor de la tabla de rumores de Chult de la aventura (o de una tabla del mundo que se llame así). Si no la hay, de las posadas", "Dos rumores"],
      ["En el Gran Zoco", "Un rumor de los diarios de las posadas y, cuando se acaban, una pista del módulo", "Dos rumores"],
      ["En los archivos", "Notas de un lugar: el destino o cualquiera que nombre un rumor. Yendo allí, orientarse baja 1 la CD", "Baja 2. No se suma con un mapa de Volo del mismo sitio"],
      ["Con los vendedores de paraguas", "El tiempo de mañana, el que hará de verdad", "Lo mismo"],
      ["En la Ciudad Vieja", `Si algo que han oído es cierto. Fallando por ${BOLT_BY} o más, además les roban`, "Lo mismo"]
    ])
    + P(`Rumores se sacan ${ASK_MAX} veces al día entre todos. Todo va a la pestaña ${btn("Heard")}, la libreta del grupo: qué han oído, qué día, dónde y quién. También lo que el DJ cuente de las posadas y lo que apunte él a mano.`)
    + P("Al DJ le sale en cada nota cuánto hay de cierto. Los rumores de la aventura no lo dicen, así que esas notas las pone el módulo. Los jugadores no lo ven. Cuando preguntan (en el templo de Savras, pagando; en la Ciudad Vieja, tirando), al DJ le llega una tarjeta para elegir: lo que dice el diario, cierto, a medias, falso o no se sabe. La respuesta la leen todos y queda en la libreta.")
    + H3("Templos")
    + UL([
      `Conjuros por encargo: curar heridas (${SERVICES.heal.cp / 100} po), restablecimiento menor (${SERVICES.disease.cp / 100}), levantar maldición (${SERVICES.curse.cp / 100}) y restablecimiento mayor (${SERVICES.greater.cp / 100}, quita 1 nivel de cansancio). Si no hay nada que curar, no se puede pagar. El DJ sí puede encargar los dos últimos para algo que el módulo no vea, y decir qué quitan.`,
      "Levantar maldición rompe la sintonización con los objetos malditos. La maldición de muerte no se quita, y no se vende resucitar.",
      `Preguntar a Savras (${SERVICES.truth.cp / 100} po): se elige una nota de la libreta y los sacerdotes dicen cuánto hay de cierto.`,
      `Bendiciones, ${BLESS_CP / 100} po: Savras, Sune, Gond o Tymora. Duran ${BLESS_DAYS} días contando ese, así que sirven para salir a la selva. Una a la vez y una al día. La de Tymora se juega a cara o cruz.`
    ])
    + H3("Los bajos fondos")
    + P("Cada cosa, una vez al día por persona. Fallar por mucho puede salir peor que fallar.")
    + T(["Local", "Qué se hace", "Qué se saca"], [
      ["La Mueca Torcida", `Dados (CD ${DIVES.grin.acts.dice.dc}), pelear en la barra (CD ${DIVES.grin.acts.knives.dc}) o buscar el mercado negro (Engaño CD ${DIVES.grin.acts.market.dc})`, "Oro o golpes. Con el mercado negro, la tienda de esa especialidad se abre para ellos ese día; si no hay ninguna, se crea"],
      ["El Nido de Devcka", `Pasar la tarde (Constitución CD ${DIVES.nest.acts.cushions.dc}) o comprarle un secreto (CD ${DIVES.nest.acts.secret.dc})`, "La tarde sube la moral. Si el humo puede con ellos, quedan envenenados 1d4 horas y con la bolsa más ligera. El secreto es un rumor"],
      ["El Cáliz Gris", `Comer y mirar (CD ${DIVES.chalice.acts.stew.dc}), cobrar una deuda (CD ${DIVES.chalice.acts.debt.dc}) o pedir un favor`, `Favores de los príncipes mendigos, hasta ${FAVOR_MAX}. No caducan. Gastar uno da un rumor y el mercado negro ese día`]
    ])
    + H3("Carreras de dinosaurios")
    + UL([
      `Cada ${RACE_EVERY} días, o cuando el DJ pulse ${btn("Hold races today")}. Corren cuatro, los mismos para todos, y se paga más por el que menos gana. La casa siempre se queda algo.`,
      `Se apuesta hasta ${BET_MAX / 100} po, una vez por persona.`,
      `Montar cuesta ${RIDE_CP / 100} po, una vez cada ${RIDE_EVERY} días. Son ${LEGS} tramos: en cada uno, Trato con Animales contra la CD del animal. Si pasa, avanza lo suyo; si no, la mitad. Forzar da ventaja y avanza la mitad más, pero fallando por ${BOLT_BY} o más se desboca y pierde el tramo. No se puede forzar dos seguidos. Premios: ${PRIZES[0] / 100} y ${PRIZES[1] / 100} po.`,
      "Lo que se paga cuenta con quién monta, así que primero se inscriben y luego se apuesta.",
      `El DJ pulsa ${btn("Go to the start")} y todo pasa en una tarjeta del chat, con la pista. Quien monta tira desde ahí; los demás tramos los da el DJ. Si no se corre ese día, se devuelve el dinero.`,
      "Son más cortas que las del libro a propósito. Si prefieren las de la aventura, con su propia ventana, usen esas."
    ])
    + H3("Lo que pasa en la calle")
    + P(`La primera vez que alguien sale en el día hay un ${EVENT_CHANCE} % de que pase algo. Son ${EVENT_KEYS.length} sucesos, y no se repiten hasta que han salido casi todos. La tarjeta se lee en voz alta y trae tres salidas; responde el primero que pulse, con su personaje. Al DJ le llega aparte lo que pasa de verdad. En la pestaña Today cambias el porcentaje (0 los quita) o sacas el que quieras.`)
    + P("Algunos dejan una rebaja para ese día en las tiendas de la ciudad y en el mostrador.")
    + H3("Tiendas (con Armería y Botica Ampliadas 2.17.0)")
    + P("En la pestaña Shops marcas qué mercaderes tuyos están en la ciudad o abres uno nuevo de una plantilla, como la Tienda Patentada de Volo. Los jugadores ven solo esos, ahí y en la tarjeta del mapa, y cada uno entra cuando quiere.")
    + H3("Antes de salir")
    + UL([
      "Pones los días de viaje (si hay un destino marcado, salen de la ruta) y dice qué falta: agua, comida, forraje, repelente, incienso, yesqueros, recolectores y canoas si van por el río.",
      `Con un recolector por cada ${PER_CATCHER} personas basta con agua para ${WATER_DAYS} días. Una canoa lleva a ${PER_CANOE}.`,
      `Lo que falta se compra ahí mismo, cosa por cosa o todo junto, y va a la reserva. Lo que no hace falta también se vende: escriben cuánto quieren y el botón dice lo que cuesta. Paga el fondo o un personaje.`,
      "También avisa del guía (si no hay o si se le debe), de quién orienta, de enfermos, heridas graves, cansancio, puntos de golpe bajos y resacas. No impide salir."
    ])
    + H3("Precios")
    + P(`El DJ los cambia con ${btn("Change prices")}, ahí mismo, o con ${btn("Prices")} en la reserva del Panel y en los ajustes del módulo. Se guarda al momento.`)
    + UL([
      "El agua se compra en odres llenos de medio galón. La jarra y el barril siguen a ese precio, con algo de descuento por cantidad.",
      "Hay cinco pestañas: provisiones (agua, comida, pienso, ungüento, incienso, yesqueros, recolectores, canoas, odres, cuerda…), equipo de viaje, platos, pociones y remedios.",
      "Lo que escribas es lo que se cobra en el mostrador y en las tiendas, y lo que pone la ficha del objeto. Después solo cuentan la rebaja del día y el ajuste de cada tienda.",
      `${btn("The whole group")} multiplica una pestaña entera. No toca lo que tenga precio propio.`,
      `Con la Picadora de carne las provisiones suben solas: el odre pasa de ${STOCK.water.cp / 10} a ${STOCK.water.hard / 10} pp. A lo que tenga precio tuyo no le suma nada.`
    ])
    + H3("Lo que pesan las provisiones")
    + P("Lo que hay en la reserva pesa, y alguien lo lleva. Cada personaje tiene en la ficha «Your Share of the Supplies», que cambia sola de peso según comen, beben y compran. La carga de Heridas Graves la cuenta como un objeto más.")
    + UL([
      `Un galón de agua pesa ${RESERVE_LB.water} libras, una ración ${RATION_LB}, la carne fresca y el pienso lo que dicen, un yesquero ${RESERVE_LB.tinderbox}, un recolector ${RESERVE_LB.catchers}. Los odres, jarras y barriles también pesan, vacíos o llenos. Las canoas no cuentan.`,
      `Primero cargan los demás: el guía que traiga con qué (Zongo, hasta ${GUIDES.faroul.haul} libras), la carreta a pie (${CARGO.wagon}), cada canoa si van por el río (${CARGO.canoe}) y los animales, hasta lo que aguantan.`,
      "Lo que queda se reparte para que todos vayan igual de cargados según su Fuerza y lo que ya llevan puesto. Quien va hasta arriba no recibe más.",
      "En la lista para salir y en la pestaña de provisiones del Panel se ve quién lleva qué. Cada jugador elige si lleva lo que le toca, más, menos o nada.",
      `Para repartir a mano, pon ${btn("Exact weight")} en quien quieras y escribe las libras. Eso se carga primero, antes que el guía o la carreta, y lo demás se acomoda solo. Si nadie se queda con el resto, va entre los que ya cargan y la ventana lo avisa. ${btn("Split evenly")} (solo el DJ) lo deja como al principio.`,
      `En los ajustes, ${btn("Weight of the supplies")}: automático (solo si se juega con carga), siempre o nunca.`,
      "Al comprar eliges si va a la reserva o, en objetos, a la ficha de alguien. En objetos no cuenta como reserva hasta que lo cargues."
    ])
    + H3("La Bota Seca (con Armería y Botica Ampliadas 2.18.0)")
    + P("La plantilla The Dry Boot vende todo lo que hay en este módulo para el viaje: provisiones, equipo, platos, remedios y pociones, y algunas cosas de Armería. La abres en la pestaña Shops, como las demás. Las provisiones están siempre; el resto cambia cada 3 días, o cuando digas en el Creador de mercaderes. Lo que compren en objetos pasa a la reserva con «Cargar desde los inventarios».")
  )],

  ["inns", "Posadas de Puerto Nyanzaru", PAGE(
    HERO("fa-solid fa-bed", "El Lagarto Atronador y la Casa de Reposo de Kaya", "Los días de ciudad: cuartos, carta, rumores y noches que pasan, sin gastar la reserva ni tirar encuentros.")
    + H3("Dónde se abre")
    + UL([
      "En el mapa de la ciudad: si la escena lleva «Nyanzaru» en el nombre, la tarjeta de la expedición cambia y enseña lo que hay en la ciudad y las dos posadas.",
      `En los controles de escena, con las fichas: el botón de la cama. El DJ lo tiene en cualquier mapa; los jugadores, en el de la ciudad o mientras se alojan.`,
      `En el menú de la cabecera del diario de cada posada, ${btn("Open the inn")}. Vale con el diario puesto como nota en el mapa.`,
      `En el Panel, ${btn("Inn")}, con el grupo en Puerto Nyanzaru y sin un día en marcha.`
    ])
    + P(`Se puede comer y beber sin alojarse: cada uno paga lo suyo. Para dormir, el DJ pulsa ${btn("Check in")} y cada jugador elige el cuarto de los suyos.`)
    + CALLOUT("tip", "fa-solid fa-book-open", "Sale de sus diarios", P("Los precios, la carta y los rumores se leen del diario de cada posada que haya en el mundo (en español o en inglés, por su nombre). Si cambian un precio ahí, cambia aquí. Sin diario se usa una carta corta."))
    + H3("Qué da cada una")
    + T(["", "El Lagarto Atronador", "Casa de Reposo de Kaya"], [
      ["Precios de la carta", `Los del diario (× ${INNS.lizard.price})`, `El doble (× ${INNS.kaya.price}); la cama, lo del diario`],
      ["En la mesa", "Lo que dura 1 hora, dura 1 hora", `Lo que dura 1 hora dura ${INNS.kaya.hours}; los puntos de golpe temporales, +${INNS.kaya.temp}`],
      ["Alcohol", `Fuerte: CD +${INNS.lizard.strong} para aguantarlo, y lo que sube, +${INNS.lizard.kick}`, "Lo normal"],
      ["Moral por la noche", "Sube 1, hasta +1", "Sube 1, hasta 0; la primera mañana se pasa la falencia"],
      ["Dados de Golpe", "Los del descanso largo; todos, en la suite", "Todos"],
      ["Equipo sucio", "Limpio en la suite", "Limpio"],
      ["Recuerdo", "La jarra: bebida a mitad de precio allí", "El parche: 10 % menos en la carta de Kaya"]
    ])
    + P("El DJ cambia por cuánto se multiplican los precios en la pestaña de cuartos, en la tarjeta de cada posada. La moral no pasa de esos topes ni da virtudes. Los animales van a la cuadra.")
    + H3("La carta")
    + UL([
      "Todo lo que venden hace algo y tiene su historia; las dos cosas se leen en la carta y salen en el chat al pedirlo.",
      "Va por apartados. Arriba se filtra por grupo o por para qué sirve (moral, calor y sed, hablar con gente…), se busca por nombre o efecto y se ordena por precio. También se puede ver solo lo que hoy haría efecto o lo que alcanza.",
      "Junto al nombre de cada personaje se ve lo que ya ha tomado hoy de cada clase.",
      `Lo que lleva una estrella lo añade el módulo. Se quita en la pestaña de cuartos, con ${btn("Include what the module adds")}.`,
      "De cada clase (plato, bebida, tabaco, juego y teatro) solo hace efecto lo primero del día. Repetir se puede, pero no suma. En los tratamientos cada uno cuenta aparte.",
      `Cada personaje tiene tiempo para ${SPA_MAX} tratamientos al día; la ropa, el corte y el barbero no cuentan. El día de spa de Kaya ya son ${SPA_MAX}.`,
      "En el jacuzzi de Kaya o en la piscina del Lagarto, si entran dos o más del grupo el mismo día, sube 1 la moral de todos ellos, hasta +1.",
      "Los retos (pulso, cuchillos, duelo de copas, contar una hazaña, escenario abierto) se pagan al pedirlos y dejan una tarjeta con su botón. Uno de cada al día. Ganar paga más cuanto mejor es el rival, y un empate devuelve la apuesta. En el duelo de copas cada copa cuenta para la ebriedad, y la última es Sangre de Amn.",
      "Todo se pasa al amanecer. Para el camino, pídanlo la mañana en que salen.",
      `El masaje con piedras calientes quita 1 nivel de cansancio, una vez cada ${STONES_EVERY} días. No quita el que viene de una enfermedad.`,
      "Sangre de Amn es la bebida más dura: CD 22 siempre, y 3 niveles de ebriedad de golpe.",
      "Las botellas (6 medidas), los barriles (8), el tabaco y los juegos van a la mochila y hacen lo mismo al usarlos. Con una pipa, el tabaco dura el doble.",
      "El botón de las personas pide una ronda para todos (solo el DJ).",
      "La carrera de lagartijas es una apuesta: 1d6, y con un 6 pagan 5 veces lo apostado. A la larga gana la casa.",
      `${btn("The bill")} enseña lo que ha gastado cada uno mientras se alojan.`
    ])
    + H3("El trato y los encargos de la casa")
    + P(`Cada casa los va conociendo. Suma 1 el día que piden algo o duermen allí (una vez al día por casa) y ${JOB_POINTS} por cada encargo cumplido. Si se portan muy bien o muy mal, el DJ suma o quita 1 en la tarjeta de la casa, en la pestaña de cuartos. El número solo lo ve él.`)
    + T(["Trato", "El Lagarto Atronador", "Casa de Reposo de Kaya"], [
      [`Caras conocidas (${KNOWN_AT[0]})`, "La primera copa del día de cada uno, gratis (hasta 1 po)", "El primer tratamiento del día de cada uno, a mitad de precio"],
      [`Clientes de siempre (${KNOWN_AT[1]})`, "Un rumor más por noche", "Un tratamiento más al día"],
      [`De la casa (${KNOWN_AT[2]})`, "La suite, al precio de una habitación", "Al irse, comida de un día para cada uno que durmió allí"]
    ])
    + P(`${B("Encargos:")} con ${btn("Que la casa les pida algo")} sale uno a suertes. Todos ven lo que piden; el DJ recibe aparte lo que pasa de verdad, con las CD. Al acabarlo, ${btn("Cumplido")} paga al fondo del grupo. Si lo dejan, puede volver a salir. Hay cuatro en cada casa.`)
    + H3("Beber (con Armería y Botica Ampliadas)")
    + UL([
      "Cada copa pide una salvación de Constitución (CD +2 con la Picadora de carne), con un botón en su tarjeta. Quien falla suma ebriedad: 1 nivel, o 2 con las de CD 17 o más.",
      "Acostarse con ebriedad 3 o más deja resaca: 8 horas con desventaja en iniciativa y Percepción. Con 6 o más, en todas las pruebas de característica. El caldo levantamuertos la quita.",
      "Tres días pasándose, y toca una salvación CD 11 o adicción al alcohol. Un día sin beber baja la cuenta. La adicción se trata en la clínica de Heridas Graves, y mientras tanto cualquier copa la calma unos días.",
      "Junto al nombre del personaje se ve cómo va: ebriedad, resaca, costumbre o adicción."
    ])
    + H3("Descansar")
    + UL([
      `${btn("Short rest")} le abre a cada jugador su descanso corto, para gastar Dados de Golpe. No pasa el día.`,
      `${btn("Long rest")} pasa la noche: de 1 a ${MAX_NIGHTS} de una vez. Antes de confirmar se ve el total, el día de salida, lo que quita la Maldición de la Muerte y lo que se le deberá al guía.`,
      "Cada noche se cobra, se descansa, los enfermos hacen su salvación y pasa un día en el calendario. También corre lo del amanecer de la selva que tiene sentido aquí: mantenimiento de forjados, lo que da el guía, favores que se acaban. La tarjeta dice qué recuperó cada uno.",
      "Quien no paga la comida cena lo que haya pedido ese día o come de la reserva. Sin cenar, el descanso no le quita cansancio.",
      "Se para antes si alguien tiene que salvar contra una enfermedad, si hay heridas graves que tratar, si se acaba el dinero o si se acaba lo pagado al guía.",
      `Se oye un rumor por noche, ${MAX_RUMORS} como mucho cada vez. Llega solo al DJ, con lo que hay de cierto, y un botón para contarlo en la mesa sin decir si es verdad.`,
      "Al empezar un día de viaje se cierra la cuenta sola."
    ])
  )],
  ["temper", "Moral de cada uno", PAGE(
    HERO("fa-solid fa-heart", "Moral de cada uno", "Cada personaje lleva su propia moral. Arriba del todo tiene una virtud de un solo uso; abajo del todo se quiebra y le puede salir la falencia.", ["De −5 a +5", "12 virtudes", "14 falencias", "8 veladas"])
    + H2("fa-solid fa-list-ol", "Cómo funciona, paso a paso")
    + OL([
      `${B("Cada jugador hace el test")} una vez. Salen su virtud, su falencia, lo que lo anima, lo que no soporta, su desahogo y su apoyo. Todo eso está en la página ${B("El test de la moral")}.`,
      `${B("Viajan.")} El módulo apunta lo que les pasa: tiradas, hambre, lluvia, encuentros, sitios nuevos.`,
      `${B("Al amanecer")} la moral de cada uno sube o baja según ese día. La tarjeta del alba lo dice en una línea y su ficha explica por qué.`,
      `${B("Si llega a +5")}, tiene lista su virtud y la usa cuando quiera.`,
      `${B("Si llega a −5")}, está a punto de quebrarse. Se tira 1d20: puede sobreponerse o puede salirle la falencia.`,
      `${B("Después")}, la moral vuelve a 0 y se empieza otra vez.`
    ])
    + P(`Solo cuentan los días de expedición: en la ciudad no se mueve. La moral solo cambia tiradas de la expedición, nunca ataques, daño ni CA. La ficha de cada uno se abre con un clic en el ánimo del HUD.`)
    + H2("fa-solid fa-gauge", "Qué significa cada número")
    + T(["Moral", "Qué pasa"], [
      ["+5", "Virtud lista."], ["+3 y +4", "+1d4 a sus actividades de la expedición."], ["De −2 a +2", "Nada: no cambia las tiradas."],
      ["−3 y −4", "−1d4 a sus actividades. Si saca una pifia en una actividad o una salvación de la expedición, se quiebra en ese momento."], ["−5", "A punto de quebrarse."]
    ])
    + P(`La media del grupo es la que cuenta para la orientación y los vigías.`)
    + H2("fa-solid fa-arrows-up-down", "Qué la mueve")
    + T(["Qué", "Cuánto"], [
      ["Acertar más actividades de las que falla, o al revés", "1 al día, entre −2 y +2. Superar una salvación no suma; fallarla resta."],
      ["La velada", "+1, hasta +2"],
      ["Desahogarse", "+1, hasta +2"],
      ["Un 20 natural o una pifia en una actividad o una salvación", "+2 o −2 (una de cada al día)"],
      ["Llegar a un sitio, dormir en un campamento propio, un buen suceso del clima, una cena especial, el guía cuando anima al grupo, la historia de Faroul y Gondolo", "+1 cada cosa"],
      ["Sed, hambre, dormir calados, andar perdidos, un suceso terrible, una noche sin descanso, 3 o más de cansancio", "−1 cada cosa"],
      ["Lo que lo anima o lo que no soporta", "+1 o −1, una vez al día"],
      ["Su apoyo cae a 0 PG", "−2"],
      ["Una muerte en el grupo", "−3 a todos, aparte del tope"]
    ])
    + P(`Lo que destaca (en la tabla, del 20 natural para abajo) suma o resta como mucho 3 al día. Un día sin viajar no sube a nadie de +2.`)
    + CALLOUT("tip", "fa-solid fa-calculator", "Un ejemplo", P(`Ana empieza el día en −1. Acierta al forrajear (+1) y al grupo le toca una mañana despejada, que es lo que la anima (+1). Pero se pierden (−1) y esa noche le falta agua (−1). Al amanecer sigue en −1. Si además hubiera sacado una pifia (−2), estaría en −3: al día siguiente tira sus actividades con −1d4, y otra pifia la quiebra.`))
    + H2("fa-solid fa-star", "La virtud")
    + P(`Se usa una vez, desde la tarjeta, el HUD o su ficha, y no se pierde aunque baje la moral. Al usarla la moral vuelve a 0 y en cinco días no pasa de +4.`)
    + T(["Virtud", "Qué hace", "Lo pone el módulo"], [
      [B("Escudo"), "Justo después de que un aliado que ve caiga a 0 PG, vuelve a 1 PG y él se coloca a su lado. Heridas Graves cuenta la caída como siempre.", "Los PG"],
      [B("Voz de mando"), "Cada aliado que lo oye suma 1d6 a una tirada de ese día y sube 1 de moral, hasta +4.", "La moral y, con AC5e, el 1d6: sale como casilla en la ventana de la tirada"],
      [B("Sangre fría"), "Tras ver el dado, cambia el d20 de una tirada suya por un 15.", "Se elige la tirada en la lista. Las de la expedición se corrigen solas; las demás, la tarjeta dice el total nuevo"],
      [B("Incansable"), "Pierde un nivel de cansancio y ese día no gana ninguno por el viaje.", "Sí"],
      [B("Hijo de la selva"), "Su próxima actividad de hoy sale bien sin tirar. Comida, agua y hierbas, el doble.", "Sí"],
      [B("Arrebato"), "Una acción más en su turno, que no puede ser lanzar un conjuro.", "Con Midi-QOL, le devuelve la acción. Que no sea un conjuro lo cuidan ustedes"],
      [B("As en la manga"), "Recupera un rasgo de descanso corto o un espacio de conjuro: de nivel 1, de nivel 2 desde el nivel 5 de personaje o de nivel 3 desde el 9.", "No: aplíquenlo ustedes"],
      [B("Manos firmes"), "Con una acción, un aliado al que toca recupera la mitad de sus PG máximos y supera su próxima salvación contra una enfermedad.", "Sí"],
      [B("Ojo avizor"), "Hasta el próximo amanecer nadie del grupo puede quedar sorprendido, y todos suman 1d4 a la iniciativa.", "El 1d4. La sorpresa, ustedes"],
      [B("Carcajada"), "A quien lleve una falencia encima se le pasa, nadie sigue asustado y cada compañero sube 1 de moral, hasta +2.", "Sí"],
      [B("Buena memoria"), "Le hace al DJ una pregunta sobre un sitio, una criatura o un objeto que tenga delante. La respuesta es verdad.", "No: contéstala tú"],
      [B("Hueso duro"), "Justo después de caer a 0 PG vuelve a 1 PG y sigue en pie.", "Los PG"]
    ])
    + H2("fa-solid fa-heart-crack", "Quebrarse")
    + P(`Con −5 está a punto de quebrarse. Si el jugador elige la escena (${btn("Quebrarse ahora")}), tira dos dados y se queda el mejor. También tira dos si pasó la noche desahogándose. Si no, al amanecer se tira uno solo. Una pifia con −3 o menos lo quiebra al momento, también con uno.`)
    + T(["1d20", "Resolución", "Qué pasa"], [
      ["1", B("Arrastra a los demás"), "Le sale la falencia y cada compañero pierde 1 de moral."],
      ["2 a 4", B("Se encierra"), "Le sale la falencia y le dura un día más."],
      ["5 a 11", B("Se quiebra"), "Le sale la falencia."],
      ["12 a 15", B("Se da cuenta"), "Le sale la falencia, pero aguantarse le cuesta CD 10 en vez de 13."],
      ["16 a 18", B("Se sobrepone"), "No le sale nada. Vuelve a 0."],
      ["19", B("Se crece"), "Sube a +2, y el compañero que peor esté sube 1."],
      ["20", B("No se quiebra"), "Tiene lista su virtud."]
    ])
    + P(`El 16 para sobreponerse baja 1 cada vez que lo ayudan a salir de una falencia, hasta 11. Solo se quiebra uno por día, y al día siguiente nadie: si otro llega al fondo, espera en −4.`)
    + H2("fa-solid fa-masks-theater", "Las falencias")
    + P(`Duran hasta el amanecer siguiente; si saltan en el campamento o de noche, hasta el de después. Ninguna quita turnos ni decide por el jugador.`)
    + T(["Falencia", "Qué hace", "Tentación", "Se calma si", "Lo pone el módulo"], [
      [B("Paranoico"), "No acepta Ayudar ni dados de otros.", "Rechazar una ayuda delante de todos.", "Alguien hace la guardia con él.", "En las actividades de marcha"],
      [B("Acaparador"), "Come y bebe el doble.", "Guardarse algo sin decirlo.", "Reparte algo suyo, o hay cena compartida.", "Sí"],
      [B("Temerario"), "Ventaja contra él en la primera ronda de cada combate.", "Ir primero, sin esperar.", "Deja que otro vaya delante.", "Sí, con AC5e"],
      [B("Derrotista"), "Si falla una tirada de la expedición, otro pierde 1 de moral.", "Decir en voz alta que no va a salir.", "Supera una tirada de CD 15 o más.", "Sí"],
      [B("Ausente"), "Desventaja en Percepción y sin guardias.", "Enterarse tarde: actúa el último en la primera ronda.", "Le cuentan historias junto al fuego.", "Sí"],
      [B("Irascible"), "Desventaja en Carisma, salvo Intimidación.", "Contestarle mal a quien no debe.", "Se disculpa con alguien.", "En Engaño, Interpretación y Persuasión"],
      [B("Testarudo"), "En el campamento repite la actividad de ayer.", "Seguir con su plan.", "Reconoce que se equivocó.", "Sí"],
      [B("Asustadizo"), "Desventaja en iniciativa y contra quedar asustado.", "Alejarse todo lo que pueda en su primer movimiento.", "Duerme con alguien a cada lado.", "Sí (lo del miedo, con AC5e)"],
      [B("Insomne"), "Desventaja en concentración, Atletismo y Acrobacias.", "Salir a caminar de noche sin avisar.", "Le cubren la guardia y se quedan con él hasta que se duerme.", "Sí"],
      [B("Huraño"), "No ayuda a nadie: ni Ayudar, ni en la marcha, ni con el refugio y el fuego.", "Levantarse e irse cuando hay que decidir algo.", "Alguien se sienta a su lado sin pedirle nada.", "Todo menos la acción de Ayudar"],
      [B("Fanfarrón"), "Desventaja en Sigilo y Perspicacia.", "Prometer que lo hará solo.", "Reconoce lo que hizo otro. Vale la velada Lo bueno del día.", "Sí"],
      [B("Tembloroso"), "Desventaja en Juego de manos y Medicina.", "Que se le caiga o se le rompa algo delicado.", "Come algo caliente con los demás. Vale la cena compartida.", "Sí"],
      [B("Nostálgico"), "Desventaja en Supervivencia y Naturaleza.", "Quedarse un rato donde algo le recuerda a su casa.", "Suena una canción conocida, o le preguntan por su casa. Vale la velada de música.", "Sí"],
      [B("Supersticioso"), "Desventaja en Arcanos, Historia, Investigación y Religión.", "Negarse a pasar por un sitio.", "Alguien hace con él el ritual que pida, sin reírse.", "Sí"]
    ])
    + H3("Seis maneras de que se le pase antes")
    + T(["Cómo", "Quién", "Qué pasa"], [
      [B("Ceder a la tentación"), "El jugador, o el DJ se lo propone", "Pasa lo que dice, con sus consecuencias. Gana inspiración, si no tenía."],
      [B("Aguantarse"), "El jugador", "Salvación de Sabiduría CD 13 (10 si se dio cuenta), una vez. Con fallo le dura un día más."],
      [B("Hacer lo que lo calma"), "Un compañero; el DJ pulsa " + btn("Lo calmó un compañero"), "Se le pasa. Cuenta como ayuda."],
      [B("Hablarle"), "Un compañero, con " + btn("Hablarle"), "Persuasión, Perspicacia o Medicina CD 13. Hay un intento por falencia en todo el grupo. Su apoyo no tira: siempre funciona. Cuenta como ayuda."],
      [B("Una velada que le vaya bien"), "El grupo", "Se le pasa al amanecer. «Hablar claro» sirve para todas; las demás, según la tabla de arriba. Cuenta como ayuda."],
      [B("Desahogarse"), "El jugador, como actividad del campamento", "Se le pasa al amanecer. Cuenta como ayuda."]
    ])
    + P(`Al pasársele vuelve a 0 y en dos días no baja de −2. «Cuenta como ayuda» quiere decir que la próxima vez necesita 1 menos para sobreponerse.`)
    + H2("fa-solid fa-spa", "Desahogarse")
    + P(`Es una actividad más del campamento: esa noche el personaje no caza, no hierve agua ni monta nada. A cambio sube 1 de moral, hasta +2, se le pasa la falencia si la lleva y, si está a punto de quebrarse, tira dos dados. No se puede repetir en las tres noches siguientes. Lo que hace depende del test (escribir cartas, meterse en el río…); el efecto es el mismo.`)
    + H2("fa-solid fa-hand-fist", "Apretar los dientes")
    + P(`En la tarjeta de una actividad o una salvación fallada, ${btn("Apretar los dientes")} la repite por 2 de moral, que se pagan al momento. Es una vez al día en todo el grupo, no vale tras una pifia y hay que poder pagarlo.`)
    + H2("fa-solid fa-fire", "La velada")
    + P(`En la ventana del campamento, el grupo elige una. Todos suben 1, hasta +2. Al terminar se tira 1d4: son las noches que pasan hasta la siguiente (con un 1, ya puede ser mañana), y la última no se repite dos noches seguidas. ${B("Recordar a los caídos")} no espera ni hace esperar. Si la velada no sale (una historia fallada, una cena sin comida), no cuenta.`)
    + T(["Velada", "Qué pide o qué añade", "Le va bien a"], [
      [B("Historias junto al fuego"), "Que alguien elija Contar historias y supere su CD 12. Si nadie elige otra, cuenta sola. Mientras no toque velada, esa actividad no se puede elegir.", "Ausente"],
      [B("Música"), "Un instrumento.", "Nostálgico"],
      [B("Cena compartida"), "1 lb más de comida por persona.", "Acaparador, Tembloroso"],
      [B("Dados"), "Todos tiran 1d20: quien gana sube 1 más.", "—"],
      [B("Plan de mañana"), "Si mañana avanzan sin perderse, todos suben 1 más. Si se pierden, bajan 1.", "—"],
      [B("Lo bueno del día"), "Quien peor esté sube 1 más.", "Fanfarrón"],
      [B("Hablar claro"), "Solo si alguien lleva una falencia o está en −3 o menos. Quienes estén en −3 o menos suben 1 más.", "Cualquiera"],
      [B("Recordar a los caídos"), "Tras una muerte: todos recuperan 2 más.", "—"]
    ])
    + H2("fa-solid fa-user-shield", "Para el DJ")
    + UL([
      `${btn("Moral alta")} le da la virtud ya. ${btn("Moral baja")} lo quiebra ya, con una tirada. Estos botones no esperan a nada.`,
      `${btn("Tentarlo")} vuelve a poner la tarjeta de su falencia cuando te venga bien en la escena.`,
      `El más y el menos mueven a uno o a todos. ${btn("Reiniciar moral…")} borra el test y la moral de todos.`,
      `En los ajustes, ${B("Moral individual: ritmo")} hace que haya más o menos virtudes y quiebres. En las reglas, ${B("Falencias suaves")} las deja solo para interpretar, y al apagar ${B("Moral de cada personaje")} vuelve el ánimo del grupo que tenían.`
    ])
  )],

  ["tempertest", "El test de la moral", PAGE(
    HERO("fa-solid fa-comments", "El test de la moral", "Una guardia, una fogata y alguien que no se calla. El jugador contesta lo que diría su personaje y de ahí sale todo lo demás.", ["19 preguntas", "Unos siete minutos", "6 respuestas en cada una", "La falencia, en secreto"])
    + H2("fa-solid fa-paper-plane", "Cómo se hace")
    + OL([
      `En la pestaña ${B("Expedición")} del Panel, ${btn("Mandar el test")} lo abre en la pantalla de cada jugador conectado. Si falta alguien, ${btn("Cambiar")} y ${btn("Hacer el test aquí")}.`,
      `Se elige la respuesta que más se parezca a lo que diría el personaje. No hay buenas ni malas, y se puede volver a la anterior. Si se cierra la ventana a medias, sigue donde estaba mientras no se recargue Foundry.`,
      `Al final, el jugador ve su virtud y puede cambiarla por otra de sus cuatro finalistas. Con ${btn("Guardar")} queda puesta, y a ti te llega una tarjeta con todo.`
    ])
    + H2("fa-solid fa-scale-balanced", "Cómo decide")
    + P(`Trece preguntas miran la virtud (seis) y la falencia (siete). Cada respuesta es un voto para un rasgo, y cada rasgo sale en tres preguntas, siempre contra otros cinco. Las cuatro virtudes más votadas se enfrentan en una pregunta final, y las cuatro falencias, en otra: esa respuesta decide. Si hay empate por entrar en la final, lo rompe la suerte. Las últimas cuatro preguntas son para lo que lo anima, lo que no soporta, su desahogo y su apoyo. El orden de las respuestas cambia de un personaje a otro.`)
    + H2("fa-solid fa-user-secret", "La falencia es secreta")
    + P(`El jugador no la ve hasta su primer quiebre. Tú sí, en el Panel y en la tarjeta que te llega. Si no le va al personaje, cámbiala con ${btn("Cambiar")}; ahí puedes ponerlo todo a mano, sin test, y marcar si el jugador ya la conoce.`)
    + H2("fa-solid fa-face-smile", "Lo que lo anima")
    + P(`Si pasa ese día, +1 de moral, una vez.`)
    + T(["Respuesta", "Cuenta cuando"], [
      ["Comer lo que se cazó ese mismo día", "Alguien consigue comida, o hay una cena especial."],
      ["Las historias de la noche", "Sale bien Contar historias."],
      ["Encontrar cosas que otro dejó escondidas", "El grupo encuentra un alijo."],
      ["Dormir en seco, cuando se puede", "El refugio sale bien, o duermen en un campamento propio o en una cabaña mágica."],
      ["Las mañanas despejadas", "El día amanece sin lluvia."],
      ["Llegar a un sitio que no está en el mapa", "Llegan a un lugar o lo descubren."],
      ["Los dados y la música de la noche", "La velada es de dados o de música."],
      ["Oír la tormenta desde un sitio seco", "Lluvia intensa o tormenta, y duermen en seco."],
      ["Una buena pelea", "Hay un encuentro y no lo esquivan."],
      ["Encontrar plantas que no conozco", "Alguien vuelve con hierbas."]
    ])
    + H2("fa-solid fa-face-frown", "Lo que no soporta")
    + P(`Si pasa ese día, −1 de moral, una vez.`)
    + T(["Respuesta", "Cuenta cuando"], [
      ["Pasar la noche con la ropa mojada", "Duermen calados, o llueve fuerte y no hay refugio."],
      ["Dar vueltas sin saber dónde estamos", "El grupo se pierde."],
      ["Racionar la comida y el agua", "Alguien pasa hambre o sed, o come media ración."],
      ["El calor del mediodía", "El día es muy caluroso o abrasador."],
      ["Ir con prisa", "Avanzan a paso rápido."],
      ["Que me despierten a media noche", "Hay un encuentro de noche, o no descansan."],
      ["Pasar el día en el mismo sitio", "Se quedan el día sin viajar."],
      ["Tener que pelear", "Hay un encuentro y no lo esquivan."],
      ["Las nubes de mosquitos", "El clima trae insectos, hormigas o langostas."],
      ["Ver a alguien arrastrando los pies", "Alguien del grupo tiene 3 o más de cansancio."]
    ])
    + H2("fa-solid fa-spa", "Su desahogo")
    + P(`Lo que hace cuando elige ${B("Desahogarse")} en el campamento: contar chistes malos, irse un rato, arreglar algo, soltarlo todo, rezar, escribir cartas, cantar bajito o meterse en el río. Todos tienen el mismo efecto; sirve para contar la escena.`)
    + H2("fa-solid fa-handshake", "Su apoyo")
    + P(`El compañero al que se lo diría. Si el personaje se quiebra, su apoyo lo calma con ${btn("Hablarle")}, sin tirar. A cambio, si su apoyo cae a 0 PG, pierde 2 de moral ese día.`)
    + H2("fa-solid fa-rotate", "Repetirlo")
    + UL([
      `${btn("Repetir el test")} lo vuelve a mandar a todos, y el botón de la charla en la fila de cada uno, solo a él.`,
      `Hasta que lo guarden conservan su virtud y su falencia. La moral no cambia, y si sale otra falencia vuelve a ser secreta.`,
      `Quien hizo el test antes de la versión 1.72 no tiene que repetirlo. Solo le falta el desahogo: ponlo con ${btn("Cambiar")} o déjalo así, que la actividad le funciona igual.`
    ])
  )],

  ["journey", "Temporadas, guías y campamentos", PAGE(
    HERO("fa-solid fa-mountain-sun", "La expedición entera", "Lo que dura más de un día vive en la pestaña Expedición del Panel: temporada, guía, ánimo, campamentos, marcas del mapa y crónica.", ["3 temporadas", "14 guías, 2 ramas cada uno", "10 mejoras", "Crónica para leer"])
    + H2("fa-solid fa-calendar-days", "Temporadas")
    + P(`En los libros, en Chult llueve igual todo el año: las temporadas son un añadido y se apagan en las Reglas. En automático salen del calendario (dnd5e o Calendaria); sin calendario, elígela a mano.`)
    + UL([
      `${B("Seca (noviembre a marzo):")} cuatro de cada diez días sin lluvia y siempre más calor. Cada uno bebe 1 galón más (se cambia en las Reglas), encontrar agua +3 y forrajeo +2. Junto al agua, caza −3. En río y lago, las canoas avanzan 1 hex menos (mínimo 1).`,
      `${B("Lluvias (abril a julio):")} encontrar agua −3, forrajeo y hierbas −2, orientación +2, fuego +2. Con lluvia intensa o tormenta, barro a pie. En la selva hay mosquitos en todas partes.`,
      `${B("Tormentas (agosto a octubre):")} uno de cada cuatro días es de tormenta. Refugio y fuego +2, pesca +3, vigías de noche −2 y, en costa y mar, las canoas avanzan 1 hex menos.`,
      `Los sucesos propios de la temporada salen el doble.`
    ])
    + H2("fa-solid fa-map", "Marcas en el mapa")
    + P(`Algunos sucesos dejan huella en su hexágono y en uno, dos o tres vecinos. El mapa los colorea (se elige quién lo ve) y cambian las CD desde el día siguiente. Llegar a pie a uno anegado o cortado gasta otro de los hexágonos del día.`)
    + T(["Marca", "La dejan", "Dura", "Qué hace"], [
      [B("Selva quemada"), "Incendio", "12 días", "Orientación y explorar −2 CD; forrajeo y caza +4 CD."],
      [B("Terreno anegado"), "Crecida, diluvio, selva anegada, marea de pantano, aguacero de sanguijuelas", "4 días", "A pie cuesta 1 hex más; en canoa se cruza. Agua y pesca −2 CD, forrajeo +2 CD."],
      [B("Manto de ceniza"), "Ceniza, tormenta de ceniza, lluvia de ascuas", "6 días", "Forrajeo y agua +3 CD, caza +2 CD; el agua recogida hay que hervirla."],
      [B("Paso cortado"), "Corrimiento, temblor, árbol caído, socavón", "8 días", "A pie cuesta 1 hex más. Orientación +3 CD; explorar −2 CD."],
      [B("Tierra pelada"), "Langostas, plaga fúngica", "10 días", "Forrajeo +5 CD y caza +3 CD."],
      [B("Selva en flor"), "Floración, brote de setas", "6 días", "Forrajeo −4 CD."]
    ])
    + H3("Camino recorrido")
    + P(`Al acabar cada día, el módulo dibuja en el mapa de Chult la línea del camino. Se va apagando y desaparece sola a los 10 días; en ${B("Camino recorrido")}, en la pestaña Expedición del Panel, eliges otro plazo o que no se borre nunca. ${btn("Borrar el camino")} las quita todas en el momento y, si marcas la casilla, hace que el grupo olvide también los hexágonos conocidos, en los que se orienta con ventaja.`)
    + H2("fa-solid fa-paw", "Encuentros que trae el tiempo")
    + P(`Con un suceso que pega (hormigas, frío de tumba, columnas de aire, crecidas…), el 40 % de los encuentros son de criaturas de ese suceso: primero de la tabla de la zona y, si no hay, del apéndice de la aventura. La tarjeta lo dice.`)
    + H2("fa-solid fa-person-hiking", "Guías")
    + P(`Se elige en la pestaña Plan o Expedición, o en ninguna. El guía puede ser el orientador: usa su hoja si está en el mundo y, si no, sus propios datos. Habla en las tarjetas del clima y del final del viaje. Lo que calla solo lo ve el DJ, con un recordatorio cada pocos días. Las ventajas en cifras son del módulo; los precios, los de la mesa; los nombres y los secretos, de la aventura.`)
    + T(["Guía", "Precio", "Don", "Pega"], [
      [B("Salida"), "10 po al día; 300 po por 30 días", "Sabe sendas que no salen en los mapas: orientación −4 CD en la selva. Pelea, carga y rema si hace falta.", "Hace muchas preguntas sobre adónde van y para qué."],
      [B("Qawasha y Kupalué"), "8 po al día; 240 po por 30 días", "Saben qué se come y qué te come: forrajeo −4 CD y hierbas −2 CD.", "No rodean a los muertos vivientes: donde hay amenaza, los encuentros son más fáciles (−2)."],
      [B("Shago"), "7 po al día; 210 po por 30 días", "Rema, forrajea y aguanta: Supervivencia +7, forrajeo −2 CD, vigías de día +2 y de noche +3. Con él, ventaja en las pruebas de Carisma para influir en el Puño Llameante.", "Busca a los muertos vivientes para lucirse: donde hay amenaza, los encuentros son más fáciles (−1)."],
      [B("Eku"), "6 po al día; 180 po por 30 días", "Conoce las fuentes antiguas: encontrar agua −4 CD y orientación −2 CD.", "Pide perdón a cada presa y espanta a las demás: caza +2 CD."],
      [B("Azaka Stormfang"), "8 po al día; 150 po por 30 días", "Nada se le acerca de noche: vigías de noche +5 y caza −2 CD.", "Las alturas la paralizan: orientación +2 CD en montañas y colinas, y no se arriesga a una caída de más de 60 pies."],
      [B("River Mist y Flask of Wine"), "5 po al día; 50 po por 10 días", "Cazan por gusto y ven por necesidad: caza −3 CD y vigías de día +3.", "Guían sin permiso de Jobal: que no los vean con ellos en Puerto Nyanzaru."],
      [B("Musharib"), "4 po al día; 80 po por 20 días", "Pasa y no deja rastro: los encuentros de día son más raros (+1) y orientación −2 CD en la selva.", "No quiere llamas grandes: fuego +2 CD."],
      [B("Hew Hackinstone"), "3 po al día; 60 po por 20 días", "Lee la piedra como otros leen cartas: orientación −4 CD en montañas y colinas, y refugio −3 CD.", "Ronca, maldice y canta en sueños: de noche es más fácil que algo los encuentre (encuentro −1)."],
      [B("Faroul y Gondolo"), "2 po al día; 20 po por 10 días", "Noches de historias: animan al grupo cada tres días. Forrajeo −1 CD, y su triceratops Zongo carga con lo que haga falta.", "Improvisan el camino: orientación +2 CD."],
      [B("Artus Cimber y Dragonbait"), "No cobra: solo un trato", "Artus lleva un siglo perdiéndose en esta selva y Dragonbait huele la maldad: orientación −2 CD, vigías de noche +3 y, cada noche, 4 galones de agua limpia que nadie explica del todo.", "Los gigantes de escarcha buscan su anillo. Encuentros de día −1, y hay un rastro que crece cada día (2) y cada vez que Artus lo usa: cuanto más alto, más fácil es que al amanecer los encuentren."],
      [B("Roshan Blackwater"), "20 po al día; 600 po por 30 días", "Tortuga, tuerto y antiguo contador de un barco pirata: explorar −4 CD, +2 al buscar alijos y orientación −4 CD en la costa y la jungla costera. Sabe llegar al Fondeadero Jahaka.", "Muy torpe: encuentros de día −1 y refugio +2 CD."],
      [B("Beatrix Flint"), "9 po al día; 225 po por 30 días", "Tabaxi pistolera que cuida las armas mejor que nadie: cada 2 días limpia el equipo de todos y le quita un nivel de desgaste a quien más tenga. Vigías de día +2 y caza −2 CD.", "Muy despistada: vigías de noche −2."],
      [B("Lyricus Notadorada"), "4 po al día; 100 po por 30 días", "Grung bardo: encontrar agua −2 CD, anima al grupo cada 3 días y su rana se come los mosquitos (sin fiebres de mosquito).", "No se calla nunca: caza +2 CD y encuentros de noche −1."],
      [B("Trece"), "15 po al día; 450 po por 30 días. Si prometen no preguntarle por su trabajo, 10 po al día", "Forjado, cartomante y clérigo de Tymora, y no duerme: vigías de noche +5, orientación −2 CD y menos encuentros donde hay muertos vivientes (+2).", "Se le olvida que los demás comen y beben: encontrar agua y forrajeo +2 CD. Es un modelo viejo y necesita ayuda con su mantenimiento cada noche."]
    ])
    + P(`${B("Adónde los puede llevar")} (solo para el DJ): al elegir guía, la pestaña ${btn("Lugares")} dice a qué sitios sabe llegar y de cuáles solo ha oído hablar, con lo que cuenta de cada uno y a cuántos hexágonos están. Arriba, en ${B("¿Adónde van?")}, se elige un sitio y quedan encendidos solo los guías que lo conocen. Si el destino del grupo es un lugar donde el guía ha estado, orientarse baja ${-KNOWS_DC.sure} la CD; si solo ha oído hablar de él, ${-KNOWS_DC.heard}. Los jugadores no ven nada de esto: si quieres que lo sepan, léeles lo que dice.`)
    + P(`${B("Lo que se callan:")} algunos conocen lugares de los que no hablan. Con lealtad 10 el guía ya los contaría, y desde entonces cuentan como los demás. Al entrar en un lugar que el guía conoce, la tarjeta del DJ trae lo que sabe de él.`)
    + P(`${B("Roshan Blackwater")}, ${B("Beatrix Flint")}, ${B("Lyricus Notadorada")} y ${B("Trece")} no salen en la aventura: son de la mesa, y traen su ficha (valor de desafío 4, 3, 2 y 11, con rasgos, ataques y equipo). Al contratarlos entra sola en Actores, en la carpeta ${B("Expedición: personajes")}. También está en el compendio ${B("Expedición por Chult · Personajes")} y, si la borran, con ${btn("Traer su ficha")} en la pestaña Expedición. Si no quieren pagar a Roshan, su trato es un quinto de todo el oro que encuentren, la primera elección de cada tesoro y llevarlo al Fondeadero Jahaka antes de treinta días: eso lo lleva el DJ. Beatrix se conforma con comida, compañía y una promesa. Lyricus cobra en historias: cada noche, uno del grupo le cuenta algo que no le haya contado a nadie. Trece, sin oro, pide que nadie le pregunte por su trabajo y que un día lo acompañen a hablar con alguien.`)
    + P(`${B("Sus tarjetas:")} los cuatro traen una carta de presentación escrita por ellos, y también la tienen los guías de la aventura, menos Artus Cimber. Llevan los precios que trae el módulo: si los cambias en tu mesa, avísalo al enseñarla. ${btn("Enseñar su tarjeta")}, al elegir guía o en la pestaña Expedición, la abre en la pantalla de todos los conectados. Después, cualquier jugador puede volver a verla en la ficha del guía con ${btn("Ver su tarjeta")}.`)
    + P(`${B("Trece y las preguntas:")} al pagarle por adelantado hay una casilla para prometer que nadie le preguntará por su trabajo, y cobra 10 po al día en vez de 15. En la pestaña Expedición, ${btn("Prometen no preguntar")} y ${btn("Han preguntado")} lo cambian cuando haga falta. Lo ya pagado no se toca.`)
    + P(`${B("Su mantenimiento")} tiene su fila en el campamento, aunque Trece no esté en el grupo. Las piezas (10 po por noche) las paga él de lo que cobra, mientras no se le deba nada. Le hace falta alguien que lo ayude, y vale cualquiera, sepa o no del oficio: le gusta, y cuenta como un buen gesto. Si se lo hace solo, amanece con desgaste de fase 1.`)
    + P(`${B("El repaso de Beatrix")} quita la suciedad del clima, el desgaste y, con Armería y Botica 2.11.7 o posterior, deja las armas de fuego secas, limpias y sin averías (menos las saboteadas y las inservibles). Va solo al amanecer y solo se cuenta en el chat si había algo que arreglar.`)
    + P(`${B("Pago:")} ${btn("Pagar por adelantado…")} y ${btn("Pagar")} abren el mismo cuadro: oro por día, días que cubre y monto. El monto se calcula solo, pero se puede escribir otro, y elegir si sale del fondo del grupo. Lo último pactado con cada guía se recuerda. También se le puede contratar por días o con un trato. Cada cinco días de deuda, el DJ recibe un aviso.`)
    + P(`${B("Lealtad")} (regla opcional de la Guía del DM; el número solo lo ve el DJ): de 0 al Carisma más alto del grupo, y empieza en la mitad.`)
    + UL([
      `${B("1 a 4, distante:")} cumple, pero no hace favores.`,
      `${B("5 a 9, trabaja con ustedes:")} hace su favor. No entra en Omu ni en la Tumba de los Nueve Dioses.`,
      `${B("10 o más, leal:")} los sigue a donde sea, su pega deja de contar, su favor es mejor y tarda un día menos en volver.`,
      `${B("0:")} se marcha en cuanto puede. El DJ recibe un aviso.`
    ])
    + P(`${B("Gestos:")} cada guía tiene dos cosas que le gustan y dos que no soporta. Al amanecer, el día que han pasado suma o quita un gesto, y tres gestos mueven 1 de lealtad. Deberle 5 días o más le molesta a cualquiera. Eso va solo.`)
    + P(`${B("Los tres botones del DJ:")} para cuando pasa algo importante en la partida que el módulo no puede ver. Se pulsa uno, el dado se tira solo y la lealtad sube o baja eso. No es un dado de ayuda: no se suma a ninguna tirada de los jugadores.`)
    + T(["Botón", "Lealtad", "Confianza", "Cuándo", "Ejemplo"], [
      [B("Ayudan con su meta"), "+1d4", "+2", "Lo acercan a lo que busca, sin cumplir todavía un paso entero.", "Preguntan en una aldea por Nanny Pu'pu, porque Eku lo necesita."],
      [B("Van contra sus valores"), "−1d4", "−2 con Picadora de carne", "Hacen algo que le parece mal, aunque no sea contra él.", "Talan un árbol sagrado delante de Qawasha."],
      [B("Lo engañan o maltratan"), "−2d4", "−4 con Picadora de carne", "Se lo hacen a él: una mentira grave, una amenaza, una herida, dejarlo tirado.", "Usan a Shago de cebo y se entera."]
    ])
    + P(`${B("Un caso:")} Qawasha tiene lealtad 9 de 17. Pierden medio día buscando las semillas que necesita y el DJ pulsa ${btn("Ayudan con su meta")}: sale un 3 y pasa a 12. Ya es leal: entrará en Omu, su pega deja de contar y su favor mejora. Si después lo engañan y sale un 5, baja a 7 y pierde todo eso, pero sigue haciendo favores. Con lealtad 0 se marcha. Si lo que hicieron cumple un paso de su meta, se marca ${btn("Paso cumplido")} en vez del botón: ya suma su 1d4 y 3 de confianza.`)
    + P(`${B("Favor:")} algo que solo hace ese guía. El DJ lo usa desde el HUD o el Panel; un jugador lo pide desde el HUD con ${btn("Pedir favor")} y el DJ lo concede en el chat.`)
    + P(`${B("Meta y legado:")} cada guía busca algo, en tres pasos que el DJ marca en la pestaña Expedición (al llegar al lugar del mapa que toca, se lo recuerda). Cada paso suma 1d4 de lealtad. Con el tercero, la lealtad llega al tope y el grupo gana su legado para siempre, aunque el guía se vaya. Si lo despiden y vuelve, vuelve como lo dejaron.`)
    + T(["Guía", "Favor", "Con lealtad 10", "Legado"], [
      [B("Salida"), "Una senda que no está en el mapa. Hoy avanzan 1 hexágono más y, si estaban perdidos, dejan de estarlo. Cada 3 días.", "Son 2 hexágonos más.", "Caminos de serpiente. Nadie sabe ya dónde acampan: los encuentros de noche son más raros (+1) y orientación −1 CD."],
      [B("Qawasha y Kupalué"), "La despensa verde. Kupalué reparte lo suyo: 1 libra de comida por cabeza y los enfermos tienen ventaja en su próxima salvación contra la enfermedad. Cada 4 días.", "Son 2 libras por cabeza, y a quien peor esté se le quita un nivel de cansancio.", "Un nieto de Kupalué. Una maceta con un brote que señala lo comestible: forrajeo −2 CD y hierbas −1 CD."],
      [B("Shago"), "¡Detrás de mí! Grito de arena: cada miembro del grupo gana 5 puntos de golpe temporales más su nivel. Cada 3 días.", "Cada personaje gana también inspiración.", "Paso de gladiador. Les enseñó a hacer guardia como en la arena: vigías de día +1 y de noche +2."],
      [B("Eku"), "Una mano en la frente. Quien esté más cansado del grupo se libra de un nivel de cansancio. Cada 5 días.", "Se libran todos los que estén cansados, un nivel cada uno.", "Una pluma de todos los colores. Siempre apunta hacia el agua limpia: encontrar agua −3 CD."],
      [B("Azaka Stormfang"), "Ya los olí. Cuando un encuentro los detiene, Azaka lo supo antes: el grupo elige rodearlo sin que los vean o sorprenderlo. Si lo sorprenden, los enemigos empiezan el combate sorprendidos. Cada 3 días.", "Vuelve también con una presa: 2d6 libras de comida.", "Olfato de tigresa. Aprendieron a leer el viento como ella: caza −2 CD y vigías de noche +1."],
      [B("River Mist y Flask of Wine"), "Un escondite con dueño. Desentierran un alijo ajeno: ungüento para todo el grupo por un día, 1 de incienso, 1d6 galones de agua y 1d6 libras de comida. Cada 5 días.", "El alijo es el doble de grande.", "La marca de las dos colas. Saben leer las señales de los contrabandistas: los encuentros de día son más raros (+1) y caza −1 CD."],
      [B("Musharib"), "El muro de los abuelos. Levanta el campamento como un salón enano: refugio −10 CD y, esta noche, los encuentros son mucho más raros (+4). Cada 4 días.", "Esta noche no los encuentra nadie.", "Runa del clan. La graba en sus escudos y en sus mochilas: refugio −3 CD y fuego −2 CD."],
      [B("Hew Hackinstone"), "Un trago de Hew. Hasta el alba, todos tienen ventaja en las salvaciones de Constitución. No pregunten de qué está hecho. Cada 4 días.", "Suman también 1d4 a esas salvaciones.", "Ojo de minero. Ven la grieta antes de pisarla: orientación −2 CD en montañas y colinas, y refugio −2 CD."],
      [B("Faroul y Gondolo"), "¡Fíense del mapa! Tiran 1d6 y que sea lo que Gondolo quiera: 1, andan en círculos; 2, Zongo se come la compra; 3, una historia que anima; 4, un atajo; 5, un alijo; 6, ¡un tesoro! Cada 2 días.", "Tiran dos dados y se quedan con el mejor.", "Una copia del mapa, sin manchas. Aprendieron a mirar donde nadie mira: explorar −3 CD."],
      [B("Artus Cimber y Dragonbait"), "Un poco de invierno. Artus usa el anillo y eligen qué: un puente de hielo (1 hexágono más hoy), nieve en los odres (3 galones de agua por cabeza) o un muro de hielo esta noche (encuentros mucho más raros, +4). El rastro de los gigantes sube 4. Cada 4 días.", "Lo controla mejor: 2 hexágonos, 5 galones por cabeza o +8 en los encuentros, y el rastro solo sube 2.", "Una lágrima de hielo. Un trozo de hielo que no se derrite y siempre está mojado: 3 galones de agua limpia cada noche. Cuando algo malo se acerca, cruje: vigías de noche +1."],
      [B("Roshan Blackwater"), "Aquí enterré algo. Un escondite de sus años de pirata: 4d6 × 5 po y un alijo, que el DJ abre desde su tarjeta. Se queda con la mitad del oro y, si aún les quedaba camino, avanzan 1 hexágono menos. Cada 5 días.", "Les deja todo el oro y no pierden camino.", "El mapa de Roshan, con todas sus X. Orientación −2 CD en la costa y la jungla costera, y +1 al buscar alijos."],
      [B("Beatrix Flint"), "Todo encima de la manta. Quita la suciedad, un nivel de desgaste a cada uno y las averías de las armas de fuego. Hoy y mañana, todos suman +1 al daño con armas. Cada 4 días.", "Suman también +1 a las tiradas de ataque con armas.", "La caja de la puerta. Cada 3 días dejan limpio el equipo de todos y le quitan un nivel de desgaste a quien más tenga."],
      [B("Lyricus Notadorada"), "Una a petición. El DJ elige la canción que le pidan, y siempre empieza con un verso suyo. Para animar: inspiración para cada personaje que no tenga. Para dormir: esta noche, los encuentros son más raros (+3). Para caminar, solo durante el viaje: 1 hexágono más hoy. Cada 4 días.", "Todos ganan también 5 puntos de golpe temporales.", "La canción de ustedes. Anima al grupo cada 5 días, vaya él o no."],
      [B("Trece"), "Cara o cruz. Lanza la moneda de Tymora por cada uno: todos recuperan 3d8 + 4 puntos de golpe, y a quien le salga cara, el doble. Cada 4 días.", "Si sale cruz, la lanza otra vez.", "La baraja de Trece. Vaya él o no, cada 3 días sale una carta menor, que vale todo el día."]
    ])
    + H3("Ramas y confianza")
    + P(`${B("Confianza:")} lo que han vivido juntos. Solo la ve el DJ. No baja nunca, salvo con la Picadora de carne: 2 si van contra sus valores y 4 si lo engañan o maltratan. Si baja de 8 o de 15, la rama elegida se queda, pero pierde ese rango hasta que la recuperen. Sube así: +1 por cada día que el guía ve algo que le gusta, +1 por cada favor, +2 si ayudan con su meta y +3 por cada paso cumplido.`)
    + P(`${B("Ramas:")} con confianza 3, el guía cuenta en el chat qué dos cosas puede enseñarles. Cualquier jugador puede verlas en la ficha del guía y pulsar ${btn("Queremos…")}: sale en el chat, y el DJ lo confirma allí. El DJ también la marca con ${btn("Elegir rama")}, en la tarjeta o en la pestaña Expedición. ${B("Es para siempre:")} la otra se cierra, aunque el guía se vaya y vuelva. Con confianza 8 y 15, la rama sube de rango, y los tres rangos se suman. Cuenta mientras la lealtad sea 5 o más y el guía vaya con el grupo. Las ventajas, la iniciativa y la velocidad llegan como un efecto a la hoja de cada uno.`)
    + T(["Guía y rama", "Rango 1 (confianza 3)", "Rango 2 (confianza 8)", "Rango 3 (confianza 15)"], [
      [B("Sendas sin nombre") + "<br><small>Salida</small>", "<strong>El atajo de siempre.</strong> orientación: CD −1.", "<strong>La trocha buena.</strong> cada 4 días, 1 hexágono más.", "<strong>Lo que otros dejaron atrás.</strong> +2 al buscar alijos cuando exploran; el favor descansa 1 día menos."],
      [B("Amistades discretas") + "<br><small>Salida</small>", "<strong>Conoce los turnos.</strong> encuentros de día más raros (+1).", "<strong>Un silbido al sur.</strong> vigías de día +2; noches más tranquilas donde la amenaza es mayor (+1).", "<strong>Territorio prestado.</strong> vigías de noche +2; encuentros de noche más raros (+1)."],
      [B("El huerto de Kupalué") + "<br><small>Qawasha y Kupalué</small>", "<strong>Hojas para la olla.</strong> +4 lb de comida para la cena, cada noche.", "<strong>Compresas verdes.</strong> ventaja en la salvación de la mañana contra enfermedades.", "<strong>Dormir sobre musgo.</strong> cada 3 días, un nivel de cansancio menos a quien más tenga."],
      [B("Guardianes del Enclave") + "<br><small>Qawasha y Kupalué</small>", "<strong>Elegir la pelea.</strong> menos encuentros donde hay muertos vivientes (+1).", "<strong>Corteza por dentro.</strong> 5 puntos de golpe temporales al amanecer.", "<strong>Primero la raíz.</strong> +2 a la iniciativa; menos encuentros donde hay muertos vivientes (+1)."],
      [B("El escudo") + "<br><small>Shago</small>", "<strong>Calentamiento de arena.</strong> 5 puntos de golpe temporales al amanecer.", "<strong>Ronda doble.</strong> vigías de noche +2.", "<strong>Muralla.</strong> encuentros de noche más raros (+1); 5 puntos de golpe temporales al amanecer."],
      [B("La lanza") + "<br><small>Shago</small>", "<strong>Partida de caza.</strong> caza: CD −2.", "<strong>A mi señal.</strong> +2 a la iniciativa.", "<strong>¡Shago! ¡Shago!</strong> el favor descansa 1 día menos; ventaja en la iniciativa."],
      [B("El canto del agua") + "<br><small>Eku</small>", "<strong>Pide permiso al manantial.</strong> +3 galones de agua limpia, cada noche.", "<strong>Canción de cuna.</strong> cada 4 días, un nivel de cansancio menos a quien más tenga.", "<strong>Aire limpio.</strong> ventaja en la salvación de la mañana contra enfermedades; sin fiebres de mosquito."],
      [B("Plumas en el viento") + "<br><small>Eku</small>", "<strong>Lo vio al alba.</strong> orientación: CD −1.", "<strong>Sueño vigilado.</strong> encuentros de noche más raros (+1).", "<strong>Serenidad.</strong> encuentros de día más raros (+1); ventaja en salvaciones de Sabiduría."],
      [B("La cazadora") + "<br><small>Azaka Stormfang</small>", "<strong>Paciencia.</strong> caza: CD −2.", "<strong>La parte de la manada.</strong> +5 lb de comida para la cena, cada noche.", "<strong>El salto.</strong> ventaja en la iniciativa."],
      [B("La sombra") + "<br><small>Azaka Stormfang</small>", "<strong>Orejas.</strong> vigías de día +2.", "<strong>Contra el viento.</strong> encuentros de día más raros (+1).", "<strong>Pies de tigresa.</strong> encuentros de noche más raros (+1); ventaja en Sigilo."],
      [B("Los negocios de River Mist") + "<br><small>River Mist y Flask of Wine</small>", "<strong>Marcas en la corteza.</strong> +1 al buscar alijos cuando exploran.", "<strong>Humo de contrabandista.</strong> sin fiebres de mosquito.", "<strong>Deudas cobradas.</strong> el favor descansa 2 días menos."],
      [B("Los saltos de Flask of Wine") + "<br><small>River Mist y Flask of Wine</small>", "<strong>Dormir en una rama.</strong> vigías de noche +2.", "<strong>Por arriba.</strong> cada 4 días, 1 hexágono más.", "<strong>Patas ligeras.</strong> +1 a la iniciativa; +5 pies de velocidad."],
      [B("Maestro cantero") + "<br><small>Musharib</small>", "<strong>Tres piedras bien puestas.</strong> refugio: CD −2; fuego: CD −2.", "<strong>Tronera.</strong> vigías de noche +2.", "<strong>La puerta que no se ve.</strong> encuentros de noche más raros (+2)."],
      [B("La memoria del clan") + "<br><small>Musharib</small>", "<strong>Runas de paso.</strong> explorar: CD −2.", "<strong>Depósitos del clan.</strong> +2 al buscar alijos cuando exploran.", "<strong>Himno de Hrakhamar.</strong> 8 puntos de golpe temporales al amanecer."],
      [B("El brazo que le queda") + "<br><small>Hew Hackinstone</small>", "<strong>Chispa de fragua.</strong> fuego: CD −3.", "<strong>Piel de minero.</strong> 6 puntos de golpe temporales al amanecer.", "<strong>Cuando grite, peguen.</strong> +2 a la iniciativa; ventaja en salvaciones de Constitución."],
      [B("Sendas de enanos") + "<br><small>Hew Hackinstone</small>", "<strong>Veta madre.</strong> orientación: CD −2 en montañas y colinas.", "<strong>Túnel viejo.</strong> cada 4 días, 1 hexágono más.", "<strong>Dormir en roca.</strong> encuentros de noche más raros (+2)."],
      [B("La cocina de Gondolo") + "<br><small>Faroul y Gondolo</small>", "<strong>Sopa de lo que haya.</strong> +3 lb de comida para la cena, cada noche.", "<strong>La despensa de Zongo.</strong> 10 lb de comida fresca no se estropean.", "<strong>Desayuno de campeones.</strong> 5 puntos de golpe temporales al amanecer; anima al grupo cada 2 días."],
      [B("La leyenda de Faroul") + "<br><small>Faroul y Gondolo</small>", "<strong>Como dice mi libro.</strong> explorar: CD −2.", "<strong>El desvío heroico.</strong> cada 5 días, 1 hexágono más.", "<strong>Héroes de verdad.</strong> +2 al buscar alijos cuando exploran; +1 a la iniciativa."],
      [B("El Anillo del Invierno") + "<br><small>Artus Cimber y Dragonbait</small>", "<strong>Escarcha en los odres.</strong> +4 galones de agua limpia, cada noche; el rastro de los gigantes crece 1 más al día.", "<strong>Caminos de hielo.</strong> cada 3 días, 1 hexágono más.", "<strong>La noche blanca.</strong> encuentros de noche más raros (+2); el favor descansa 1 día menos."],
      [B("El camino de Dragonbait") + "<br><small>Artus Cimber y Dragonbait</small>", "<strong>Huele la maldad.</strong> vigías de noche +2; menos encuentros donde hay muertos vivientes (+1).", "<strong>Bendición sin palabras.</strong> 6 puntos de golpe temporales al amanecer; el rastro de los gigantes crece 1 menos al día.", "<strong>Manos de paladín.</strong> ventaja en la salvación de la mañana contra enfermedades; ventaja en salvaciones de Sabiduría."],
      [B("El oficio") + "<br><small>Roshan Blackwater</small>", "<strong>El bolsillo de dentro.</strong> +15 po para el fondo por cada alijo encontrado.", "<strong>Tierra removida.</strong> +2 al buscar alijos cuando exploran.", "<strong>La parte del contador.</strong> +15 po más por cada alijo encontrado; el favor descansa 2 días menos."],
      [B("La tripulación") + "<br><small>Roshan Blackwater</small>", "<strong>Turno de pipa.</strong> vigías de noche +2.", "<strong>Rancho de barco.</strong> +4 lb de comida para la cena, cada noche.", "<strong>Todos a cubierta.</strong> +2 a la iniciativa; 6 puntos de golpe temporales al amanecer."],
      [B("La niña de la puerta") + "<br><small>Beatrix Flint</small>", "<strong>Cada cosa en su gancho.</strong> el repaso del equipo, cada día.", "<strong>Filo de barbero.</strong> +1 al daño con armas.", "<strong>Doble costura.</strong> 5 puntos de golpe temporales al amanecer; el favor descansa 1 día menos."],
      [B("Lo que hacían los clientes") + "<br><small>Beatrix Flint</small>", "<strong>Desenfundar.</strong> +2 a la iniciativa.", "<strong>De espaldas a la pared.</strong> encuentros de día más raros (+1); ventaja en salvaciones de Destreza.", "<strong>Al mediodía.</strong> +2 al daño con armas."],
      [B("La música") + "<br><small>Lyricus Notadorada</small>", "<strong>Se les va a pegar.</strong> anima al grupo cada 2 días.", "<strong>La nana de Odalys.</strong> cada 4 días, un nivel de cansancio menos a quien más tenga.", "<strong>El himno del grupo.</strong> +1 a la iniciativa; ventaja en salvaciones de Sabiduría."],
      [B("La poesía") + "<br><small>Lyricus Notadorada</small>", "<strong>Versos disuasorios.</strong> encuentros de día más raros (+1).", "<strong>Oda a mí mismo.</strong> +2 al buscar alijos cuando exploran.", "<strong>Recital completo, en tres actos.</strong> encuentros de noche más raros (+2)."],
      [B("El mercado negro") + "<br><small>Trece</small>", "<strong>Vienen conmigo.</strong> tiendas 10 % más baratas.", "<strong>Doble fondo.</strong> un frasco del mercado negro en cada alijo.", "<strong>Precio de familia.</strong> +2 al buscar alijos cuando exploran; tiendas 10 % más baratas."],
      [B("El tarot") + "<br><small>Trece</small>", "<strong>Los cuatro palos.</strong> una carta de números cada día.", "<strong>Las figuras.</strong> figuras, la mitad de los días.", "<strong>Los arcanos mayores.</strong> un arcano mayor, la mitad de los días."]
    ])
    + H3("El mercado negro y el tarot de Trece")
    + P(`${B("El mercado negro")} rebaja las tiendas y los encargos de Armería y Botica (2.11.8 o posterior): un 10 % con el primer rango y un 20 % con el tercero, y otro 10 % en las tiendas de mercado negro. El frasco de cada alijo es una droga, un veneno o un licor raro, y el DJ decide a quién dárselo. Sin ese módulo, Trece lo vende y el fondo gana 25 po.`)
    + P(`${B("El tarot:")} cada amanecer sale una carta en el chat, y lo que hace vale hasta el alba siguiente, aunque ese día lo despidan. También se ve en la ficha del guía. Con números salen los cuatro palos: bastos (orientación −1 CD, o −2 del seis en adelante), copas (tantos puntos de golpe temporales como diga la carta), espadas (+1 a la iniciativa, o +2 del seis en adelante) y oros (3 po por punto). Una figura vale por la mejor de su palo (12 puntos temporales, 36 po) y añade lo suyo: la sota, +2 al buscar alijos; el caballo, 1 hexágono más; la reina, un nivel de cansancio menos a quien más tenga; el rey, vigías +2. Con el tercer rango, la mitad de los días sale un arcano mayor:`)
    + T(["Arcano", "Qué hace ese día"], [
      [B("0. El Loco"), "Orientación: CD +2; 1 hexágono más hoy."],
      [B("I. El Mago"), "Orientación: CD −1; forrajeo: CD −1; encontrar agua: CD −1; caza: CD −1; explorar: CD −1."],
      [B("II. La Sacerdotisa"), "Encuentros de noche más raros (+1); ventaja en salvaciones de Sabiduría."],
      [B("III. La Emperatriz"), "Forrajeo: CD −3; +6 lb de comida para la cena."],
      [B("IV. El Emperador"), "Vigías de día +3; vigías de noche +3."],
      [B("V. El Sumo Sacerdote"), "Menos encuentros donde hay muertos vivientes (+3); un nivel de cansancio menos a quien más tenga."],
      [B("VI. Los Enamorados"), "Inspiración para 2 del grupo."],
      [B("VII. El Carro"), "+10 pies de velocidad; 1 hexágono más hoy."],
      [B("VIII. La Fuerza"), "+2 al daño con armas."],
      [B("IX. El Ermitaño"), "Encuentros de día más raros (+2); encuentros de noche más raros (+2)."],
      [B("X. La Rueda de la Fortuna"), "Salen 2 cartas más."],
      [B("XI. La Justicia"), "+1 a la iniciativa; ventaja en salvaciones de Destreza."],
      [B("XII. El Colgado"), "1 hexágono menos hoy; un nivel de cansancio menos a todos."],
      [B("XIII. El arcano sin nombre"), "13 puntos de golpe temporales para todos; ventaja en salvaciones de Constitución."],
      [B("XIV. La Templanza"), "+4 galones de agua limpia; ventaja en la salvación de la mañana contra enfermedades; sin fiebres de mosquito."],
      [B("XV. El Diablo"), "Encuentros de noche más frecuentes (−2); 66 po para el fondo."],
      [B("XVI. La Torre"), "Explorar: CD −2; refugio: CD +3; +3 al buscar alijos cuando exploran."],
      [B("XVII. La Estrella"), "Orientación: CD −4."],
      [B("XVIII. La Luna"), "Orientación: CD +2; ventaja en Sigilo."],
      [B("XIX. El Sol"), "Inspiración para todos."],
      [B("XX. El Juicio"), "+1 al daño con armas; menos encuentros donde hay muertos vivientes (+4)."],
      [B("XXI. El Mundo"), "Orientación: CD −1; encuentros de día más raros (+1); encuentros de noche más raros (+1); 1 hexágono más hoy."]
    ])
    + H3("Artus Cimber y los gigantes de escarcha")
    + P(`Artus lleva el Anillo del Invierno, y una partida de gigantes de escarcha lo busca. El DJ ve un ${B("rastro")} de 0 a 20 en la ficha del guía. Cada amanecer crece 2 (3 con la picadora de carne; 1 menos si Artus es leal; su rama también lo cambia), y cada vez que usa el anillo, 4. La lluvia fuerte y la tormenta lo bajan 2.`)
    + UL([
      `Al amanecer sale 1d20 en secreto: si es la mitad del rastro o menos, los encuentran. Antes hay dos avisos para todos: escarcha en las hojas y huellas heladas.`,
      `Cuántos vienen depende del nivel medio del grupo: por debajo de 5, un gigante y un lobo invernal; de 5 a 8, un gigante y 1d2 lobos; desde 9, tres gigantes y 1d2 lobos. Buscan el anillo, no al grupo: se puede hablar, huir o engañarlos.`,
      `Después, el DJ marca cómo acabó: vencidos o despistados, el rastro vuelve a 0; si escaparon por poco, a 8. También puede subirlo o borrarlo a mano. Si Artus deja al grupo, nadie los busca.`
    ])
    + P(`${B("Sin guía:")} se elige como uno más en ${btn("Elegir guía")}. Nadie conoce la selva: orientación +3 CD, encontrar agua +2, forrajeo +2 y más encuentros de día (−1 al d20 que piden). No cuenta donde ya habían estado ni si el DJ ha puesto un PNJ guía en el Panel. Las cifras se cambian en las reglas.`)
    + P(`${B("Empezar de cero:")} ${btn("Reiniciar guías…")}, en la parte del DJ de la pestaña Expedición, borra lo vivido con el guía de ahora o con todos: lealtad, confianza, rama, meta, legado y descanso del favor. Quien esté contratado sigue contratado.`)
    + P(`Para jugar sin nada de esto, apaga ${B("Lealtad, favores y legados de los guías")} en las reglas: quedan el don y la pega (y a Artus lo siguen buscando).`)
    + H2("fa-solid fa-heart", "Ánimo del grupo")
    + P(`Con la moral de cada uno (página ${B("Moral de cada uno")}), el ánimo es la media de todos y solo cuenta para la orientación y los vigías. Si la apagas en las reglas, funciona así:`)
    + UL([
      `De −3 a 3. Al amanecer va, paso a paso, hacia lo que sumó el día: para seguir arriba hacen falta días buenos.`,
      `${B("Suma:")} comida fresca, golosinas, un plato especial para al menos medio grupo, historias junto al fuego, un buen suceso, un alijo, llegar al destino, dormir en un campamento propio, el altar, las noches en que el guía anima al grupo.`,
      `${B("Resta:")} sed, hambre, andar perdidos, un suceso terrible, dormir calados, alguien con 3 niveles de cansancio o más, una noche sin descanso. Una muerte resta 3.`,
      `${B("Efecto:")} con 2, +1d4 a la orientación y a las actividades; con 3, +1d6. Con −2, −1d4; con −3, −1d6 y vigías de noche −2.`,
      `Actividad nueva: ${B("Contar historias")} (Interpretación CD 12).`
    ])
    + H2("fa-solid fa-campground", "Campamentos con nombre")
    + P(`Al acampar, el DJ puede ponerle nombre al sitio: queda en el mapa y se puede fijar como destino. Con una obra elegida aparece la actividad ${B("Construir")} (Atletismo o Supervivencia CD 12): un trabajo si sale, dos si supera la CD por 5 o más. Las mejoras cuentan mientras el grupo duerme allí.`)
    + T(["Mejora", "Trabajos", "Qué hace"], [
      [B("Hogar de piedra"), "1", "Fuego −5 CD y, encendido, hierve toda el agua."],
      [B("Hamacas altas"), "1", "Sin fiebres de mosquito al amanecer ni noches con los pies mojados."],
      [B("Escondite"), "1", "Guarda comida y agua para la vuelta."],
      [B("Altar de Ubtao"), "1", "Dormir aquí anima al grupo."],
      [B("Techado"), "2", "Refugio −5 CD."],
      [B("Atalaya"), "2", "Vigías de noche +5."],
      [B("Aljibe"), "2", "En ausencia guarda agua de lluvia (hasta 40 galones)."],
      [B("Ahumadero"), "2", "Hasta 20 lb de comida fresca no se estropean."],
      [B("Huerto"), "2", "Forrajear aquí de noche, −3 CD."],
      [B("Empalizada"), "3", "Los encuentros nocturnos son más raros (+2)."]
    ])
    + P(`${B("Volver")} tras dos días o más: 1d20 en secreto. Con 1–2, alguien se ha instalado; con 3–5, falta la mitad del escondite o se ha estropeado una mejora; con 19–20, un regalo. Si el fuego, el agua o un derrumbe pasaron por allí, se pierde una mejora.`)
    + H2("fa-solid fa-cloud-showers-heavy", "El clima en combate y el ambiente")
    + UL([
      `En la tarjeta del encuentro (o en el aviso al empezar la pelea), ${btn("Poner el clima en la escena")} trae la lluvia o la niebla y da a quienes combaten lo que toca: desventaja en Percepción con lluvia intensa, niebla o viento, y en los ataques a distancia con viento fuerte. Al acabar el combate se quita solo.`,
      `En el mapa de Chult se ve y se oye el tiempo de hoy. El sonido es de cada jugador: se apaga o se baja en los ajustes.`
    ])
    + H2("fa-solid fa-book-open-reader", "Crónica")
    + P(`${btn("Contar lo último")} (pestaña Expedición) escribe para todos lo que pasó desde la última vez: el cielo, los encuentros, el peor y el mejor día, quién dio de comer, quién levantó a quién y quién cayó. Se guarda en el diario.`)
  )],

  ["camp", "La ventana del campamento", PAGE(
    HERO("fa-solid fa-fire", "El campamento", "Organiza la noche: resumen diurno, actividades, guardias, magia y pociones.")
    + UL([
      `${B("Mini resumen de marcha:")} si se hicieron tiradas durante el viaje, la cabecera muestra al instante la comida, agua, agua sin hervir y alijos ya conseguidos.`,
      `${B("Actividades:")} cada uno elige una. Solo salen las que puede hacer; están todas en la tabla de abajo.`,
      `${B("La velada:")} cada 1d4 noches el grupo elige una (historias, música, cena, dados, plan de mañana, lo bueno del día, hablar claro o recordar a los caídos) y sube la moral. Se cuenta en ${B("Moral de cada uno")}, igual que ${btn("Apretar los dientes")}, para repetir una tirada fallada.`,
      `${B("Cansancio y etiquetas:")} cada fila muestra la CD, el motivo de desventaja y chips con bonos activos (como ${B("Poción reconstituyente")}, que quita el cansancio diurno).`,
      `${B("Turnos de guardia:")} 3 turnos nocturnos. Si hay encuentro nocturno, un 1d3 secreto decide qué turno estaba vigilando.`,
      `${B("Incienso y magia:")} encender un bloque de incienso (si hay en reserva) y lanzar conjuros de agua, comida, purificación, ${B("Pequeña choza de Leomund")} o ${B("Alarma")}.`,
      `${B("Aviso de comida fresca:")} si sobra comida cazada, pescada o forrajeada respecto a las necesidades del grupo, aparece un aviso recordando que se estropeará al cerrar el campamento, y qué les falta para secarla.`
    ])
    + H2("fa-solid fa-list", "Actividades")
    + T(["Actividad", "Tirada", "Qué consigue"], [
      [B("Cazar"), "Supervivencia, CD de caza", "2d6 + Sab libras de comida. Hace ruido: acerca 1 punto el encuentro nocturno."],
      [B("Pescar"), "Supervivencia, CD de caza; ventaja con aparejos de pesca", "1d6 + Sab libras de comida. Solo en costa, río o lago."],
      [B("Forrajear"), "Supervivencia, CD de forrajeo", "1d6 + Sab libras de comida, 1d6 + Sab galones sin hervir y, con 16 o más, hierbas del bioma."],
      [B("Buscar agua"), "Supervivencia, CD de agua", "2d6 + Sab galones: potable si llueve; si no, sin hervir."],
      [B("Buscar pienso"), "Supervivencia, CD de forrajeo", "2d6 + Sab libras de pienso."],
      [B("Montar campamento"), "Ninguna; con lluvia intensa, Supervivencia", "Hierve el agua sin hervir."],
      [B("Refugio y fuego"), "Supervivencia, CD según el clima", "Solo con mal tiempo. Un buen refugio ayuda al fuego; uno malo cansa al grupo."],
      [B("Explorar los alrededores"), "Percepción o Investigación, CD 15", "1d20: con 18 o más, un alijo (17 con la picadora de carne)."],
      [B("Recolectar hierbas"), "Medicina, CD de forrajeo", "1d4 hierbas medicinales. Con Heridas Graves."],
      [B("Bayas del bien"), "Naturaleza o Supervivencia, CD de forrajeo", "Con el conjuro preparado y un espacio: 10 bayas. Si falla, no gasta nada."],
      [B("Cocinar golosinas") + " / " + B("Preparar ambrosía dichosa"), "Sin tirada", "Con la dote Chef o Ambrosía y sus útiles: tantas como su bonificador de competencia."],
      [B("Destilar poción menor"), "Naturaleza o Medicina, CD 12 o 15", "Una poción de expedición, o el remedio de una enfermedad del grupo."],
      [B("Cuidar enfermos"), "Medicina, CD de la enfermedad más grave", "Mañana, ventaja en las salvaciones de enfermedad. Con Heridas Graves abre su clínica."],
      [B("Secar comida"), "Supervivencia, CD 12; ventaja con útiles de cocinero", "Guarda lo que sobre de la cena. Hace falta el equipo de secado y ahumado. Lo explica el apartado de abajo."],
      [B("Atender heridos"), "La de Heridas Graves", "Abre la clínica."],
      [B("Mantenimiento de equipo"), "Supervivencia", "Limpia el equipo sucio de todo el grupo y quita desgaste a un arma, una armadura o una poción. Mejor con herramientas de hojalatero."],
      [B("Leer libro de Volo"), "Sin tirada", "Un día de estudio en un libro de Volo (Heridas Graves)."],
      [B("Contar historias"), "Interpretación, CD 12", "Anima al grupo. Con la moral de cada uno cuenta como velada: la siguiente, en 1d4 noches."],
      [B("Construir en el campamento"), "Atletismo o Supervivencia, CD 12", "Adelanta la obra: un trabajo, o dos si supera la CD por 5 o más."],
      [B("Desahogarse"), "Sin tirada", "La noche para uno mismo: +1 de moral, hasta +2, y se le pasa la falencia. Cada cuatro noches. Con la moral de cada uno."],
      [B("Descansar"), "Sin tirada", "Esta noche no hace nada más."]
    ])
    + H2("fa-solid fa-bacon", "Secar y ahumar comida")
    + P("En la selva la carne fresca no llega a mañana. Para guardarla hay que cortarla en tiras finas, salarla y colgarla sobre humo de leña verde toda la noche.")
    + UL([
      `${B("Hace falta")} que alguien del grupo lleve el equipo de secado y ahumado. Un personaje dedica la noche a ${B("Secar comida")}: Supervivencia CD 12.`,
      `${B("El tiempo manda:")} sin lluvia −2; lluvia ligera +1, intensa +3, tormenta +5; niebla +2; temporada seca −2, de lluvias +2; en un campamento con ahumadero −4.`,
      `${B("Resultado:")} hasta 10 lb de lo que sobre de la cena pasan a la reserva como raciones que no se estropean, o 20 lb si supera la CD por 5 o más. Con un fallo no se guarda nada, y no se gasta sal.`,
      `${B("Materiales:")} el humo de la hoguera basta para 5 lb. Para el resto, 1 bolsa de sal de curar por cada 10 lb. Si el fuego no se encendió, solo cuenta la sal. Se descuenta sola al resolver el campamento, de quien la lleve.`,
      `${B("Huele:")} esa noche cuenta como un cazador más para el encuentro nocturno.`
    ])
    + H2("fa-solid fa-plus", "Retocar tiradas antes de resolver")
    + UL([
      `${B("Actividades (campamento y marcha):")} la tarjeta de cada actividad tiene ${btn("Añadir")} para quien lleva al personaje y el DJ: un dado o un número (Guía, inspiración bárdica, una dote…). Cerrar el cuadro de una tirada no cuenta como fallo: se puede volver a tirar. Si un fallo pasa a éxito, se tira entonces lo conseguido; un añadido no puede convertir un éxito en fallo. Vale hasta ${btn("Resolver campamento")}. Para repetir con inspiración, Inspiración Heroica pregunta al momento al tirar.`,
      `${B("Refugio y fuego:")} se tiran con Supervivencia de quien monta el campamento (los yesqueros se gastan ya) y quedan ${B("por resolver")}. Su tarjeta tiene ${btn("Añadir (refugio)")}, ${btn("Añadir (fuego)")} y, para el DJ, ${btn("Resolver")}: refugio logrado da −3 a la CD del fuego; fallo por 5 o más, +2 de cansancio al grupo; fallo por 1–4, salvación de escalofrío de quien lo montó en la tarjeta de salvaciones (si la falla, +1 a todo el grupo). Si no se resuelve, se resuelve solo al resolver el campamento.`
    ])
    + CALLOUT("tip", "fa-solid fa-table-list", "Ayuda integrada para jugadores", P(`Al pie de Marcha y Campamento hay un desplegable ${B("¿Qué hace cada actividad?")} con la habilidad, CD actual y recompensa de cada tarea.`))
  )],

  ["potions", "Pociones de expedición", PAGE(
    HERO(
      "fa-solid fa-flask",
      "Pociones de expedición (8 h / turno)",
      "Consumibles propios del módulo guardados en el compendio «Objetos y pociones». Duran toda la jornada de marcha o el turno completo de campamento.",
      ["6 tipos", "3 rarezas: 18 pociones", "Aparecen en alijos", "Botón directo en Marcha y Campamento"]
    )
    + T(["Poción", "Menor (Común)", "Normal (Poco común)", "Superior (Rara)"], [
      [B("Poción del explorador") + "<br><small>Marcha (8 h)</small>", `${tag("+1d4")} a orientación, forrajeo, caza, agua, alijos y hierbas.`, `${tag("+1d6")} a todas las tiradas de marcha.`, `${tag("+1d8", "rare")} y ${B("anula la desventaja")} de marcha (incluye supervivencia en campamento).`],
      [B("Poción del vigía") + "<br><small>Día o noche (8 h)</small>", `${tag("+2")} a Percepción pasiva.`, `${tag("+3")} a Percepción pasiva y anula el −5 de niebla, noche o ritmo rápido.`, `${tag("+5", "rare")} a Percepción pasiva y el grupo ${B("no puede ser sorprendido")} en su turno.`],
      [B("Poción reconstituyente") + "<br><small>Campamento</small>", `${tag("Sin cansancio")} quita la desventaja por haber trabajado de día.`, `${tag("Sin cansancio +1d4")} en la actividad de campamento.`, `${tag("Sin cansancio +1d6", "rare")} en campamento y reduce ${B("1 nivel de cansancio")}.`],
      [B("Poción del buscador") + "<br><small>Al explorar</small>", `${tag("−2")} al d20 que pide un alijo.`, `${tag("−3")} al d20 que pide un alijo.`, `${tag("−5", "rare")} y ventaja. Si ya la tenía, −6 y el hallazgo doble.`],
      [B("Poción del refugio") + "<br><small>Refugio y fuego</small>", `${tag("−2")} a la CD.`, `${tag("−3")} a la CD y ayuda contra los escalofríos.`, `${tag("−5", "rare")} a la CD e inmune al frío nocturno.`],
      [B("Poción de sangre fría") + "<br><small>Calor y sed</small>", `${tag("−2")} a la CD de las salvaciones contra calor y deshidratación.`, `${tag("Ventaja")} en esas salvaciones.`, `${tag("Las supera", "rare")} sin tirar.`]
    ])
    + CALLOUT("tip", "fa-solid fa-box-open", "Cómo se obtienen y usan", UL([
      `Pueden salir al abrir un ${B("Alijo abandonado")} o en el ${B("Botín extra")} de la picadora de carne, o arrastrarse desde el compendio ${B("Expedición por Chult · Objetos y pociones")}.`,
      "Si un personaje lleva una en su inventario, aparece el botón «Beber» en la ventana de Marcha o Campamento, gasta 1 frasco y activa su chip visual. También se puede usar desde la hoja o un HUD: hace lo mismo.",
      `${B("Cuánto dura:")} su turno. Lo que se bebe en la marcha vale hasta acampar; lo que se bebe en el campamento, durante el campamento y la guardia. Al amanecer se acaban todas. Una ${B("Poción del vigía")} bebida de día no cubre la guardia de la noche.`,
      `${B("Dados de las tiradas:")} el dado de la poción (1d4, 1d6 u 1d8 según rareza) se tira y se suma aparte en cada tirada de actividad, y sale en su tarjeta.`,
      `${B("Fuera de momento")} (de noche, ya en la guardia, o sin expedición en marcha) no se puede beber y el frasco no se gasta.`,
      `${B("Alquimia de campamento:")} ${B("Destilar poción menor")} (Naturaleza o Medicina CD 12, con ventaja si gasta 1 hierba medicinal) prepara cualquiera de las seis en su versión menor. Hacen falta unos útiles propios y no haber recogido nada de día.`,
      `${B("Alquimia avanzada:")} con competencia en útiles de herborista o suministros de alquimista y 2 hierbas medicinales, la versión normal (CD 15). Las hierbas sin identificar no cuentan.`
    ]))
  )],

  ["repellent", "Ungüento e incienso repelente", PAGE(
    HERO("fa-solid fa-mosquito", "Protección contra insectos", "Dos formas de repelente de Puerto Nyanzaru. Ninguna protege de insectos gigantes ni de enjambres.")
    + T(["Tipo", "Cuándo", "Duración y efecto"], [
      [B("Ungüento repelente"), "Al amanecer (1 aplicación por persona)", "Protege todo el día. Quien no lleve hace salvación de Constitución (CD 13; 15 con la picadora de carne) contra el mal de los temblores."],
      [B("Incienso repelente"), "Al acampar (1 bloque para todo el grupo)", "Arde 8 horas. Con la regla de la casa activa, es obligatorio para obtener descanso largo y repetir salvaciones de enfermedad."]
    ])
  )],

  ["route", "Destino, ruta y lugares", PAGE(
    HERO("fa-solid fa-map-location-dot", "Navegación y ruta", "Planifica destinos, traza el rastro del viaje y descubre lugares clave.")
    + UL([
      `${B("Destino:")} elige un lugar del mapa o usa la diana para marcar cualquier hexágono. El panel calcula distancia y dirección óptima.`,
      `${btn("Avanzar por la ruta")}: mueve el token paso a paso siguiendo el camino calculado y resalta la flecha correcta en la brújula.`,
      `${B("Terreno conocido:")} el módulo recuerda por dónde ha pasado el grupo. Al ${B("volver")} otro día a un hexágono donde ya habían estado, el orientador tira con ${B("ventaja")}. Haber dormido allí esta noche no cuenta.`,
      `${B("Campamentos propios:")} salen en la lista de destinos, y volver a ellos trae sorpresas (mira «Temporadas, guías y campamentos»).`,
      `${B("Lugares y rastro:")} al entrar en un hexágono con localización, el DJ recibe una tarjeta privada y puede dibujar la ruta diaria en el mapa.`
    ])
  )],

  ["encounters", "Encuentros: distancia y criaturas", PAGE(
    HERO("fa-solid fa-dragon", "Encuentros y detección", "Distancias oficiales de aparición, Percepción pasiva de vigías y colocación rápida en escena.")
    + T(["Zona", "Distancia inicial (DMG)"], [
      ["Jungla, jungla costera, jungla profunda, ruinas", "2d6 × 10 pies"],
      ["Pantano, río", "2d8 × 10 pies"],
      ["Costa, lago, pradera", "6d6 × 10 pies"],
      ["Colinas, tierra baldía", "2d10 × 10 pies"],
      ["Montaña", "4d10 × 10 pies"]
    ])
    + UL([
      `${B("Detección:")} compara la Percepción pasiva de los vigías (incluyendo bonos de ${B("Poción del vigía")}) contra la CD de sigilo de la criatura, aplicando −5 por ritmo rápido, niebla o noche si procede.`,
      `${B("Aviso de seguridad:")} si no hay nadie vigilando de día, la tarjeta avisa en rojo. De noche, ${B("Alarma")} evita sorpresas.`,
      `${btn("Colocar criaturas")}: abre una escena de combate y pulsa el botón para desplegar las criaturas ocultas a su distancia.`
    ])
  )],

  ["reserve", "Reserva: agua y comida", PAGE(
    HERO("fa-solid fa-basket-shopping", "Reserva del grupo", "Almacén común en el actor Grupo. Lo que cuenta cada objeto al cargarlo desde los inventarios:")
    + T(["Objeto en inventario", "Equivalencia en reserva", "Tras cargar"], [
      ["Raciones", `${B("1 ración = 1 día de comida")} (1 lb por defecto)`, "Sale del inventario"],
      ["Comida / Bebida de dnd5e 6.1", "Sus libras (agua: 8 lb = 1 galón)", "Sale del inventario"],
      ["Odre / Jarra / Barril", "½ galón / 1 galón / 40 galones", "Sale del inventario y se guarda con la reserva"],
      ["Ungüento repelente", "20 aplicaciones por frasco", "Sale del inventario"],
      ["Bloque de incienso", "1 bloque por unidad", "Sale del inventario"],
      ["Pienso (feed)", "Sus libras (10 lb si no indica peso)", "Sale del inventario"],
      ["Recolector de lluvia / Canoa", "Uno por unidad", "Sale del inventario y se guarda con la reserva"],
      ["Machetes, botas, tiendas, lonas…", "Nada: funcionan desde la ficha", "Se quedan"]
    ])
    + H3("Dónde va el agua")
    + UL([
      "Cada recipiente lleva una sola clase de agua: limpia, o sin hervir. El módulo las reparte solo y guarda primero la limpia.",
      "En la cena, después de beber, se tira lo que no quepa: antes la que falta hervir. La línea del agua del campamento avisa de cuánta se perdería.",
      `Al pulsar ${btn("Fill barrel")} con agua que no cabe aparte, pregunta: solo la que quepa, o toda junta. Junta se estropea la limpia de ese recipiente, y hay que hervirla o purificarla.`,
      "Si nadie lleva recipientes, no se lleva la cuenta y no se pierde nada. La regla se apaga en las reglas añadidas."
    ])
    + P(`Lo que sale de las fichas pasa a pesar en «Your Share of the Supplies» de cada uno. ${btn("Return to inventories")} lo devuelve: solo comida y agua, o todo. Los recipientes, recolectores y canoas vuelven a su dueño; si ya no está en el grupo, al primero de la lista. Si no hay agua para llenarlos, vuelven vacíos o a medias. Un recipiente con otras cosas dentro se queda en su ficha, vacío. Los recolectores y canoas que desmarques al cargar se quedan en la ficha y siguen contando.`)
  )],

  ["feats", "Dotes y rasgos del campamento", PAGE(
    HERO("fa-solid fa-award", "Dotes y rasgos automáticos", `Reconocidos automáticamente en la hoja del personaje (configurable con ${B("Dotes y rasgos del campamento")}).`)
    + UL([
      `${B("Chef:")} con útiles de cocinero, prepara bocados y aprovecha mejor la comida en el campamento.`,
      `${B("Ambrosía:")} rasgo de clérigo con su herramienta para preparar raciones especiales.`,
      `${B("Mantenimiento (constructo):")} muestra su fila dedicada en el campamento para realizar el mantenimiento diario.`
    ])
    + H2("fa-solid fa-screwdriver-wrench", "Desgaste de los constructos")
    + P(`Cada noche, alguien competente con herramientas de herrero, carpintero u hojalatero dedica una hora del descanso al ${B("Mantenimiento")}, que cuesta 5 po de la bolsa del constructo. No ocupa su actividad. Sin él, al amanecer el constructo no recupera Dados de Golpe ni cansancio y sube una ${B("fase de desgaste")}; con él, el desgaste desaparece. Un modelo viejo, como Trece, cuesta 10 po y necesita ayuda: solo, se queda en la fase 1.`)
    + T(["Fase", "Penalización"], [
      ["1", "CA −1."],
      ["2", "CA −2, velocidad caminando −5 pies."],
      ["3", "CA −3, velocidad −10 pies, desventaja en pruebas de Fuerza y Destreza."],
      ["4", "CA −4, velocidad −15 pies, desventaja en pruebas y salvaciones de Fuerza y Destreza."],
      ["5", "CA −5, velocidad −20 pies, desventaja en pruebas y salvaciones de Fuerza y Destreza y en los ataques, y sin reacciones."],
      ["6", "Según su rasgo, muere. El módulo avisa al DJ y no lo mata: decide él."]
    ])
  )],

  ["magic", "Magia y objetos de supervivencia", PAGE(
    HERO("fa-solid fa-wand-sparkles", "Magia de viaje y campamento", "Conjuros y objetos reconocidos automáticamente o lanzables desde Marcha y Campamento.")
    + T(["Conjuro u objeto", "Ventana", "Efecto en la expedición"], [
      [B("Potenciar característica"), tag("Marcha"), "Anula la desventaja de marcha de un recolector (o da ventaja si no la tenía)."],
      [B("Pasar sin rastro"), tag("Marcha"), "Sube +2 el umbral de encuentros diurnos durante toda la marcha."],
      [B("Pequeña choza de Leomund"), tag("Campamento"), "Protege al grupo de salvaciones por calor y del clima nocturno (ritual)."],
      [B("Alarma"), tag("Campamento"), "Avisa automáticamente al campamento en cualquier encuentro nocturno (ritual)."],
      [B("Crear o destruir agua"), tag("Campamento"), "10 galones por nivel de espacio lanzado."],
      [B("Crear comida y agua"), tag("Campamento"), "30 galones y 15 días de comida (la comida sobrante se estropea esa noche)."],
      [B("Bayas del bien"), tag("Campamento"), "10 días de comida (con la regla alternativa se busca y lanza como actividad)."],
      [B("Purificar comida y bebida"), tag("Campamento"), "Convierte toda el agua sin hervir en potable (también como ritual)."],
      [B("Jarra de agua infinita / alquímica"), tag("Automático"), "Cubre la sed de todo el grupo o aporta 8 galones al día en la cena."]
    ])
  )],

  ["needs", "El grupo: necesidades y protecciones", PAGE(
    HERO("fa-solid fa-users", "Necesidades e inmunidades", "El módulo inspecciona la ficha de cada miembro y aplica sus rasgos automáticamente (editable en «El grupo»):")
    + T(["Rasgo / Tipo / Objeto en ficha", "Efecto automático"], [
      ["Constructo, No muerto o Elemental", "No come, no bebe y no enferma."],
      ["Resiliencia construida (Forjados)", "No come, no bebe y no enferma."],
      ["Naturaleza mecánica (Autognomos)", "No come ni bebe."],
      ["Naturaleza imperecedera (Renacidos)", "No come ni bebe; ventaja contra enfermedades."],
      ["Anillo de sustento (equipado y sintonizado)", "No come ni bebe."],
      ["Amuleto de salud / Salud divina / Pureza de cuerpo", "Inmune a enfermedades."],
      ["Inmune al estado cansancio", "No hace salvaciones que provocan cansancio."],
      ["Resistencia o inmunidad al fuego", "Supera automáticamente la salvación de calor extremo."],
      ["Bestia PNJ (montura, mascota, dinosaurio)", "No hace actividades ni guardias; consume pienso."]
    ])
  )],

  ["saves", "Salvaciones, cansancio y enfermedades", PAGE(
    HERO("fa-solid fa-shield-halved", "Salvaciones y enfermedades", "Control automático al cerrar el día y al amanecer.")
    + UL([
      `${B("Deshidratación y desnutrición:")} sólo tiran quienes no cubrieron su cuota de agua o comida.`,
      `${B("Calor extremo:")} quien no cubrió su agua hace salvación de calor (omitida si el grupo está bajo ${B("Pequeña choza de Leomund")}).`,
      `${B("Agua sin hervir:")} beberla sin hervir ni purificar expone a las sanguijuelas de la garganta y, en pantano o río, a la disentería.`,
      `${B("Enfermedades:")} treinta y dos, con un solo sistema de fases. Sus CD, contagios y remedios están en la página «Enfermedades y remedios».`,
      `${B("El cansancio se gana al final del día")} y no se quita con el descanso largo de esa misma noche: espera al siguiente. El de una enfermedad se queda hasta que se cura.`
    ])
    + H2("fa-solid fa-dice-d20", "La tarjeta de salvaciones")
    + UL([
      `${B("Una sola tarjeta:")} al salir, a cada jugador conectado se le abre el cuadro de salvación de dnd5e de su personaje (normal, ventaja o desventaja, con la CD y la ventaja o desventaja que toque ya marcada). Si no aparece o el jugador no está, su fila espera con el botón ${btn("Tirar")}: lo puede pulsar el DJ o cualquiera con permiso sobre la ficha.`,
      `${B("Tirar no aplica nada:")} la fila queda ${B("por resolver")} con su resultado. Mientras tanto, quien lleva al personaje puede ${btn("Añadir")} un dado o un número (inspiración bárdica, una habilidad, una dote) o ${btn("Repetir")} gastando inspiración (Inspiración Heroica, So Inspired o la de dnd5e): vale la nueva más lo añadido.`,
      `${B("El DJ")} tiene ${btn("Tirar las que faltan")} (de golpe, sin cuadro, para quien no esté) y ${btn("Resolver")}, que aplica todo lo tirado: cansancio, enfermedades, fases. Lo que quede tirado y sin resolver se resuelve solo al amanecer y al empezar el día; si queda algo sin tirar, avisa.`
    ])
    + CALLOUT("tip", "fa-solid fa-hand-holding-medical", "En la mesa", UL([
      `En la tarjeta del DJ de un encuentro que contagia aparece ${B("Exponer: …")}: pide la salvación a todo el grupo una vez y queda marcado ${B("Salvación pedida")}. La bruma loca trae también ${B("Exponer: Fiebre de la bruma azul")}.`,
      `La tarjeta de salvaciones de la mañana dice a qué fase pasa cada enfermo (${B("Fase 2 → 1")}, ${B("Curado")}).`,
      `La fase sale en el efecto del personaje y en el HUD de la expedición. El DJ ve además un reloj de arena en quien ${B("incuba")} una enfermedad, con el día en que aparecerán los síntomas.`,
      `Con Midi-QOL las desventajas las pone Midi; sin él, el módulo (pruebas, habilidades, salvaciones y ataques).`,
      `${B("Sin PG en el descanso largo:")} el mal de los temblores y todas las enfermedades que lo digan en su fase (la malaria, desde la 3) deshacen los PG que daría el descanso largo, con aviso en el chat (funciona también con Rest Recovery).`
    ]))
    + CALLOUT("tip", "fa-solid fa-user-nurse", "Cuidados y curas", UL([
      `${B("Cuidar enfermos")} (actividad del campamento, sólo si alguien está enfermo): Medicina contra la CD de la enfermedad más grave del grupo. Si sale, a la mañana siguiente todos los enfermos tiran sus salvaciones de enfermedad ${B("con ventaja")}.`,
      `${B("Magia:")} al lanzar ${B("restablecimiento menor")}, ${B("imposición de manos")}, ${B("sanar")} o ${B("curar enfermedad")}, el DJ recibe una tarjeta con un botón por enfermedad de los objetivos (o del grupo, si no hay objetivos). Restablecimiento menor e imposición de manos curan una; sanar, todas las de un personaje. También quitan lo que aún incuba.`,
      `Siguen valiendo ${B("Canalizar Divinidad")} de la Ambrosía y las herramientas del DJ. En ${B("Herramientas → Cuidados de los enfermos")} el DJ corrige a mano la fase, el tratamiento y el remedio de cada enfermo (cambiar la fase así no da cansancio).`,
      `${B("Remedios:")} uno por enfermedad, +1d4 a su próxima salvación. La lista está en «Enfermedades y remedios».`,
      `${B("De dónde salen:")} el compendio ${B("Objetos y pociones")}, el ${B("Botiquín del explorador")} de los alijos (uno al azar) y la actividad ${B("Destilar poción menor")}, que ofrece el remedio de cada enfermedad que haya en el grupo (CD 12, ventaja con 1 hierba, como una poción menor). Con la clínica de Heridas Graves (3.9 o posterior) se fabrican allí y no en el campamento.`
    ]))
    + CALLOUT("tip", "fa-solid fa-kit-medical", "Con Heridas Graves (3.9 o posterior)", UL([
      `La clínica tiene una pestaña ${B("Enfermedades")}: cada enfermo con su enfermedad, fase, CD y desde qué día. ${B("Cuidar enfermos")} ya no tira por el grupo: abre esa pestaña.`,
      `${B("Tratar")} es por paciente y por enfermedad, una vez hasta su próxima salvación: Medicina del sanador contra la CD de la enfermedad, con el kit, los Anteojos del sanitario y la inspiración.`,
      `Supera la CD: ${B("ventaja")} en su próxima salvación de esa enfermedad. Por 10 o más: además ${B("baja una fase")} en el acto (de la fase 1, se cura). Falla por 5 o más: se pierde la carga del kit.`,
      `El tratamiento vale para la ${B("salvación de la mañana siguiente")}: si esa noche no hay descanso largo (y por tanto no hay salvación), se pierde al amanecer. El remedio, en cambio, espera a la próxima salvación.`,
      `${B("Remedios")}: se fabrican en Suministros con los útiles de herborista y no en «Destilar poción menor». Tomarlo desde la hoja da ${B("+1d4")} a la próxima salvación de esa enfermedad; si no la tiene, no se gasta.`,
      `${B("Dar un remedio a otro:")} márcalo como objetivo antes de usar el remedio, o usa ${B("Dar remedio")} en la clínica (dice cuántos lleva el sanador).`,
      `El historial del paciente en la clínica apunta contagios, cambios de fase, curas y tratamientos.`
    ]))
  )],

  ["diseases", "Enfermedades y remedios (32)", PAGE(
    HERO(
      "fa-solid fa-virus",
      "Enfermedades de Chult y remedios herbales",
      "Las treinta y dos enfermedades del módulo —incluidas las tres clásicas de Tomb of Annihilation— utilizan un único sistema de cuatro fases con salvación de Constitución diaria, cansancio propio que dura lo que la enfermedad y remedios herbales específicos.",
      ["32 enfermedades", "32 remedios (+1d4)", "Cuatro fases", "Activación automática"]
    )
    + H2("fa-solid fa-scale-balanced", "Reglas generales del sistema por fases")
    + UL([
      `${B("Salvación diaria:")} cada mañana, al finalizar un descanso largo, el personaje afectado repite la tirada de salvación de ${B("Constitución")}. Si la supera, reduce la enfermedad en ${B("1 fase")} (${B("2 fases")} si la supera por 5 o más); si la falla, empeora en ${B("1 fase")} (${B("2 fases")} si la falla por 5 o más). Al llegar a la ${B("fase 0")}, el personaje se cura.`,
      `${B("Cansancio de la enfermedad:")} los niveles que da una enfermedad ${B("se quedan hasta que se cura")}, aunque mejore de fase: no los quitan el descanso largo, la dote Gran Fortaleza ni la poción reconstituyente. El cansancio de otras causas (calor, sed, tormentas) sí se recupera con normalidad; pero nunca con el descanso de la misma jornada en que se ganó: espera al siguiente. La magia que quita cansancio funciona con los dos.`,
      `${B("Incubación oculta:")} las fiebres de mosquito (${B("malaria")}, ${B("dengue")}, ${B("fiebre amarilla")} y ${B("chikungunya")}), la ${B("rabia")}, la ${B("enfermedad del sueño")} y otras marcadas en la tabla permanecen latentes varios días sin síntomas visibles. Solo el DJ recibe un susurro con el día en que se manifestarán.`,
      `${B("Recaída:")} quienes alcancen la fase 3 de ${B("malaria")} o ${B("dengue")}, o la 2 de ${B("chikungunya")}, y se curen pueden sufrir una única recaída días después.`,
      `${B("Inmunidad:")} quien se cura de la ${B("fiebre amarilla")} o del ${B("chikungunya")} no vuelve a contagiarse.`,
      `${B("Sed:")} la ${B("fiebre tifoidea")}, la ${B("fiebre amarilla")}, la ${B("muda de la serpiente")} y la ${B("fiebre de la orquídea")} hacen beber 1 galón más al día desde la fase que dice la tabla de cada una.`,
      `${B("Fase fija:")} al llegar a la última fase de las que lo dicen en la tabla (y a la 3 de la ${B("rabia")}), las tiradas de salvación dejan de mejorar la afección; a partir de ese punto solo la magia curativa puede sanarla.`,
      `${B("Modo Picadora de carne:")} añade ${B("+2 a todas las clases de dificultad")} de enfermedad, tanto en el contagio inicial como en las salvaciones matutinas. En la cena, el clima expone a todas las enfermedades del suceso, no solo a una, y sin tope de salvaciones por persona.`
    ])
    + H2("fa-solid fa-triangle-exclamation", "Vías de contagio")
    + GRID([
      ["fa-solid fa-sun", "1. Al amanecer", P("Quien inicie la jornada sin ungüento repelente se expone al mal de los temblores y, en pantanos, ríos, lagos, costas o durante plagas de insectos, a la fiebre que traigan los mosquitos esa noche: malaria, dengue, chikungunya o fiebre amarilla. Es una sola, la misma para todos.")],
      ["fa-solid fa-cloud-showers-heavy", "2. Terreno, agua y clima", P("Beber agua sin hervir (disentería o fiebre tifoidea), marchar varios días empapado (pie de pantano o, donde se vadea, fiebre del caracol), acampar en ruinas (podredumbre fúngica o sueño del laberinto) o sufrir eventos climáticos concretos genera una tarjeta de exposición al cenar con las CD y el número de afectados.")],
      ["fa-solid fa-skull", "3. Encuentros", P("Las tarjetas de encuentro incluyen el botón <em>Exponer</em> cuando la criatura o el peligro transmite una enfermedad. Si puede transmitir más de dos, un solo botón abre la lista y el DJ elige una o lo deja al azar.")],
      ["fa-solid fa-user-doctor", "4. Clínica (control del DJ)", P("En la pestaña <em>Enfermedades</em> de la Clínica de Heridas Graves, el DJ puede aplicar cualquiera de las treinta y dos enfermedades eligiendo su fase inicial (1 a 4) y si debe incubar.")]
    ])
    + H2("fa-solid fa-table", "Referencia completa de enfermedades y remedios")
    + T(
      ["Enfermedad", "CD (Normal / Picadora de carne)", "Remedio (+1d4 a la salvación)", "Evolución especial", "Origen automático"],
      [
        ["Mal de los temblores", "13 / 15", "Tónico de jengibre (10 po)", "Estándar", "Amanecer sin repelente"],
        ["Sanguijuelas de la garganta", "14 / 16", "Gárgaras de sal y vinagre (5 po)", "Estándar", "Agua sin hervir, crecidas o plagas"],
        ["Fiebre de la bruma azul", "15 / 17", "Infusión de loto azul (10 po)", "Estándar", "Bruma mágica o encuentros"],
        ["Malaria", "14 / 16", "Corteza amarga (10 po)", "Incuba 1d4+2 días; recae desde fase 3", "Amanecer sin repelente"],
        ["Disentería", "13 / 15", "Sales de rehidratación (5 po)", "Estándar", "Agua estancada sin hervir"],
        ["Pie de pantano", "12 / 14", "Polvos secantes (5 po)", "Estándar", "Segundo día consecutivo mojado a pie"],
        ["Podredumbre fúngica", "15 / 17", "Inhalación de hierbas (10 po)", "Estándar", "Ruinas, esporas o moho negro"],
        ["Viruela de mosca", "13 / 15", "Ungüento de pústulas (10 po)", "Estándar", "Tormenta de langostas"],
        ["Ceguera de la jungla", "14 / 16", "Colirio de la selva (10 po)", "Fase 4 fija (solo magia)", "Bruma ácida"],
        ["Putrefacción de sangre", "14 / 16", "Bálsamo cauterizante (15 po)", "Fase 4 fija (solo magia)", "Lluvia sulfurosa (a pie)"],
        ["Fiebre de la risa", "15 / 17", "Brebaje de valeriana (15 po)", "Estándar", "Niebla densa"],
        ["Dolor de huesos", "13 / 15", "Cataplasma de sauce (10 po)", "Incuba 1d3 días", "Plaga de hambruna"],
        ["Podredumbre verde", "14 / 16", "Pasta de ceniza y cal (15 po)", "Fase 4 fija (solo magia)", "Vaho de esporas o moho negro"],
        ["Dengue", "13 / 15", "Infusión de hoja de papaya (10 po)", "Incuba 1d3+1 días; recae desde fase 3", "Amanecer sin repelente, enjambre o monzón de sanguijuelas"],
        ["Fiebre del veneno", "15 / 17", "Infusión de bezoar (20 po)", "Estándar", "Noche bochornosa"],
        ["Sarna de la jungla", "12 / 14", "Aceite de neem y alquitrán (10 po)", "Estándar", "Lluvia que hunde el terreno (a pie)"],
        ["Oncocercosis del río", "14 / 16", "Lavado de manzanilla (15 po)", "Incuba 1d4 días; fase 4 fija (solo magia)", "Marea de pantano (a pie)"],
        ["Pulmón de ceniza", "14 / 16", "Jarabe de miel y menta (15 po)", "Estándar", "Turbonada de ceniza"],
        ["Descamación roja", "16 / 18", "Tónico de sangre de dragón (25 po)", "Incuba 1d3 días; fase 4 fija (solo magia)", "Resplandor de calor extremo"],
        ["Locura del pantano", "15 / 17", "Cocimiento de salvia (15 po)", "Estándar", "Marea de pantano"],
        ["Fiebre amarilla", "15 / 17", "Suero de palma dulce (15 po)", "Incuba 1d4+2 días; inmuniza", "Amanecer sin repelente, nube de hematófagos"],
        ["Chikungunya", "12 / 14", "Friegas de jengibre rojo (10 po)", "Incuba 1d4+1 días; recae desde fase 2; inmuniza", "Amanecer sin repelente"],
        ["Úlcera de los jejenes", "13 / 15", "Emplasto de copal (10 po)", "Incuba 1d6+2 días; fase 4 fija (solo magia)", "Plaga de insectos al amanecer, encuentros"],
        ["Enfermedad del sueño", "14 / 16", "Café de los centinelas (15 po)", "Incuba 1d6+1 días; fase 4 fija (solo magia)", "Plaga de insectos al amanecer, encuentros con rebaños"],
        ["Fiebre del caracol", "12 / 14", "Purga de pepitas de calabaza (10 po)", "Incuba 1d4 días", "Segundo día mojado en pantano, río o lago"],
        ["Fiebre tifoidea", "13 / 15", "Caldo de arroz tostado (10 po)", "Incuba 1d3 días", "Agua estancada sin hervir, exploradores muertos"],
        ["Rabia", "13 / 15", "Tintura de raíz perruna (20 po)", "Incuba 2d6+1 días; fase 3 fija (solo magia)", "Encuentros (murciélagos, babuinos, felinos, hienas)"],
        ["Palidez del sepulcro", "14 / 16", "Ungüento de mirra y ceniza (20 po)", "Fase 4 fija (solo magia)", "Encuentros con no muertos"],
        ["Sueño del laberinto", "13 / 15", "Incienso del camino recto (15 po)", "Estándar", "Acampar en ruinas, estatuas de Ubtao"],
        ["Muda de la serpiente", "14 / 16", "Baño de áloe y coco (15 po)", "Fase 4 fija (solo magia)", "Encuentros con yuan-ti y serpientes"],
        ["Fiebre de la orquídea", "13 / 15", "Vinagre de herbolario (10 po)", "Estándar", "Encuentros con plantas"],
        ["Sangre de tirano", "14 / 16", "Cocimiento de pasiflora (15 po)", "Estándar", "Encuentros con dinosaurios"]
      ]
    )
    + CALLOUT("tip", "fa-solid fa-mortar-pestle", "Integración con Heridas Graves y Armas Ampliadas", P(`Los treinta y dos remedios están disponibles en el compendio de ${B("Expedición por Chult")}, en el módulo ${B("Herbolario y Botica")} de ${B("Armas Ampliadas")} y dentro del generador de botín y alijos de la jungla.`))
  )],

  ["gear", `Equipo de expedición (${SHELTER_GEAR_ITEMS.length})`, PAGE(
    HERO(
      "fa-solid fa-backpack",
      "Equipo de viaje",
      "Objetos para llegar vivos y secos. Basta con que alguien los lleve en su inventario: actúan solos cuando toca, y la tarjeta dice cuál ayudó.",
      [`${SHELTER_GEAR_ITEMS.length} objetos`, `${MEALS.length} platos de viaje`, "Se gastan al usarlos", "Salen en los alijos"]
    )
    + H2("fa-solid fa-screwdriver-wrench", "Cómo se gastan")
    + UL([
      `${B("El equipo con usos")} pierde 1 al amanecer de un día de lluvia intensa, tormenta o tiempo dañino: uno de los que lleve cada personaje. Sin usos, deja de servir. El ${B("bote estanco")} protege todo lo demás de quien lo lleva.`,
      `${B("Los consumibles")} (bálsamos, carbón, sales, ceniza, sidra…) se descuentan solos al servir de algo. Si la ventaja ya viene de otro lado, la sidra y el ron no se tocan.`,
      `${B("En la cena:")} si falta agua limpia se rompen cuentas de agua, y si falta comida se reparte azote del hambre, antes de que nadie pase sed o hambre. La tarjeta lo cuenta en la línea ${B("De la mochila")}.`
    ])
    + H2("fa-solid fa-hand-holding-hand", "En un aprieto")
    + P(`Muchos ayudan cuando el clima se tuerce y pulsas el botón de la escena: ventaja en la tirada, o la mitad de lo que se pierde. Casi siempre basta con que lo lleve alguien del grupo; lo que se lleva puesto (la capa, el mosquitero, la máscara, el amuleto, la manta contra el vapor y las brasas) solo protege a su dueño. No se suman dos ventajas ni dos mitades. Una cuerda cualquiera también da ventaja para vadear.`)
    + T(["Apuro", "Qué ayuda"], [
      ["Árbol caído, granizo, alud", "Escudo de caparazón (mitad)"],
      ["Rayo", "Capa encerada (mitad)"],
      ["Grieta, socavón", "Palo de sondeo (ventaja), garfio de hueso (mitad)"],
      ["Chorro de vapor", "Manta ignífuga (mitad)"],
      ["Lluvia de brasas", "Manta ignífuga (no se estropea el equipo)"],
      ["Barro que frena al grupo", "Palo de sondeo (ventaja al orientador)"],
      ["Vadear lo hondo", "Garfio o cuerda (ventaja), bote estanco o carreta (mitad)"],
      ["Galerna, tromba", "Arnés o ron de Sam (ventaja), flotadores (mitad)"],
      ["Ola de marea, remolino", "Ron de Sam (ventaja), flotadores (mitad)"],
      ["Rodear un incendio", "Machete o una cuenta de agua (ventaja), manta ignífuga (mitad)"],
      ["Evaporación, viento hirviente, rocío", "Lona impermeable (ventaja)"],
      ["Hormigas, langostas", "Ceniza (ventaja), carreta (mitad)"],
      ["Colmena", "Lámpara de citronela (ventaja), mosquitero (mitad)"],
      ["Setas", "Estómago puro (sin daño)"],
      ["Espejismo", "Brújula de obsidiana o gafas de bronce (ventaja)"],
      ["Niebla espesa", "Silbato de hueso (ventaja)"],
      ["Voces de la niebla, mediodía negro, frío de tumba", "Amuleto de Savras (ventaja)"],
      ["Pesadillas de las esporas", "Máscara de esporas o amuleto de Savras (ventaja)"]
    ])
    + H2("fa-solid fa-table", "Catálogo")
    + T(
      ["Objeto", "Precio", "Trae", "Qué hace"],
      SHELTER_GEAR_ITEMS.map(d => [d.name, `${d.cost.toLocaleString("es")} po`, d.maxUses ? `${d.maxUses} usos` : d.quantity > 1 ? `${d.quantity} unidades` : "1",
        d.traits.map(([name, text]) => `<strong>${name}.</strong> ${text}`).join(" ")])
    )
    + H2("fa-solid fa-utensils", "Platos de viaje")
    + P("Se comen desde la hoja del personaje. Cada uno nota el efecto de un solo plato al día, y si al menos la mitad del grupo toma alguno en la misma jornada, cuenta para el ánimo. También se pueden cargar en la reserva: valen por su peso, las bebidas como agua.")
    + T(["Plato", "Precio", "Qué hace"], MEALS.map(m => [m.name, `${m.cost.toLocaleString("es")} po`, m.does]))
    + H2("fa-solid fa-map", "Mapas de Volo")
    + P(`${VOLO_MAPS.length} mapas a sitios pequeños de Chult, carísimos. Se compran en la Tienda Patentada de Volo (un mercader de Armería y Botica Ampliadas) o se dan desde el compendio ${B("Objetos y pociones")}, en ${B("Mapas de Volo")}.`)
    + UL([
      `${B("De camino:")} si alguien del grupo lleva el mapa del destino, orientarse baja ${-MAP_DC} la CD. Se suma a lo que sepa el guía; dos mapas iguales no se suman.`,
      `${B("Al estudiarlo:")} el jugador lo usa desde su hoja y al DJ le llega una tarjeta con la dirección, los hexágonos y un botón para ponerlo de destino. El jugador solo sabe lo que el DJ le cuente.`,
      `${B("Lo que Volo dibujó mal:")} cada mapa tiene un error. Solo lo ve el DJ, en esa tarjeta y al llegar al lugar.`,
      `${B("Si el sitio no está en tu mapa:")} la tarjeta lo avisa. Sale por las notas de la escena de Chult, con su nombre en inglés o en español.`
    ])
    + T(["Lugar", "Precio"], VOLO_MAPS.map(m => [VOLO_PLACES[m.place], `${m.cost.toLocaleString("es")} po`]))
  )],

  ["days", "Días y Maldición de la Muerte", PAGE(
    H2("fa-solid fa-skull", "Corregir el día")
    + UL([
      `Haz clic en el número del día en la cabecera del panel para ajustarlo manualmente.`,
      "Actualiza a la vez el contador de días de Tomb of Annihilation, el calendario de dnd5e (si está activo) y la Maldición de la Muerte."
    ])
  )],

  ["summary", "Textos y resumen", PAGE(
    H2("fa-solid fa-book-open", "Diario y narración")
    + UL([
      `${B("Lecturas ambientales:")} textos para leer en voz alta adaptados al terreno, clima y momento del día.`,
      `${B("Diario de expedición:")} cada amanecer genera una página con ruta, clima, encuentros, ganancias y salud del grupo.`,
      `${B("Resumen global:")} desde ${btn("Herramientas")} → ${btn("Resumen de la expedición")} obtienes totales acumulados de toda la campaña.`
    ])
  )],

  ["tools", "Herramientas", PAGE(
    HERO("fa-solid fa-wrench", "Herramientas de mantenimiento", "Utilidades del DJ para corregir errores de mesa o reiniciar pruebas.")
    + T(["Herramienta", "Qué hace"], [
      [B("Herbolario y Botica"), "Abre el Herbolario de Armería y Botica Ampliadas."],
      [B("Diagnóstico de la expedición"), "Comprueba escena, grupo, tablas, compendios y módulos y repara lo que falte con un clic."],
      [B("Resumen de la expedición"), "Publica la tarjeta y página de resumen acumulado de todos los días registrados."],
      [B("Deshacer el último hexágono"), "Devuelve el token del grupo al hexágono anterior sin perder las tiradas ya hechas."],
      [B("Cancelar el día de hoy"), "El grupo vuelve a su hexágono de salida y el día empieza otra vez desde el amanecer. El favor del guía gastado hoy se devuelve."],
      [B("Borrar el historial…"), "Por partes: registro, diario, tarjetas, día en curso, reserva, hambre, enfermedades, rastro del mapa y lo que dura toda la expedición (guía, ánimo, campamentos y marcas)."],
      [B("Deshacer (copia)"), "Vuelve a como estaba todo antes del último borrado o cancelación. El diario y las tarjetas borradas no vuelven."],
      [B("Cuidados de los enfermos"), "Corrige a mano la fase, el tratamiento y el remedio de cada enfermo. Cambiar la fase no da cansancio."],
      [B("Limpiar enfermedades"), "Sale si hay alguien enfermo: quita las de todo el grupo, también las que incuban."],
      [B("Día de prueba"), "Simula un día entero sin tocar la partida."],
      [B("Limpiar miembros inexistentes"), "Elimina referencias rotas en el grupo principal si se borró un actor."]
    ])
    + CALLOUT("tip", "fa-solid fa-stethoscope", "Qué mira el Diagnóstico", UL([
      `${B("Para viajar:")} la aventura, el mapa, el grupo, su token, el orientador y la reserva de hoy.`,
      `${B("Los datos:")} tablas y compendios, equipo de expedición (${SHELTER_GEAR_ITEMS.length} objetos), remedios de la selva (32 remedios), enfermedades (32 enfermedades) y clima (72 sucesos).`,
      `${B("La mesa:")} calendario, Rest Recovery, el equipo activo del grupo y si ha quedado alguna acción a medias. Lo que se puede arreglar trae su botón ${btn("Arreglar")}.`
    ]))
  )],

  ["modules", "Con otros módulos", PAGE(
    HERO("fa-solid fa-puzzle-piece", "Compatibilidad", "Integración nativa con los módulos recomendados.")
    + T(["Módulo", "Cómo encaja"], [
      [B("Tomb of Annihilation"), "Obligatorio: aporta el mapa de Chult, zonas, hexágonos, token del grupo y contador de días."],
      [B("Heridas Graves"), "Al montar el campamento avisa de quién tiene heridas por tratar (3.22 o posterior), en una sola tarjeta. Aporta objetos médicos en alijos, hierbas medicinales (1 hierba = 1 po al reponer kits en su clínica), recuento de heridas por personaje con acceso directo en Necesidades y sincronización automática del modo Picadora de carne."],
      [B("Inspiración Heroica"), "Permite gastar inspiración o suerte al tirar las actividades y las salvaciones, y un 20 natural en el campamento da 1 de inspiración."],
      [B("Armería y Botica Ampliadas"), "Su Herbolario es el que se abre desde aquí. Lo que se forrajea y las hierbas de los alijos llegan allí sin identificar, y se identifican desde su HUD o en un descanso. Añade hallazgos a los alijos, y la lluvia moja su pólvora. Beatrix deja a punto sus armas de fuego y Trece consigue rebaja en sus tiendas. Quien lleve una armadura Transpirable no hace la salvación por ir acorazado con calor."],
      [B("Rest Recovery"), "Aviso para pausar su consumo de agua y comida mientras dure la expedición."],
      [B("Midi-QOL, DAE y AC5E"), "Las ventajas y desventajas usan los campos de dnd5e 6, que los tres entienden. Las que dependen de una condición (luz tenue, contra veneno…) necesitan AC5E."],
      [B("Calendaria y el calendario de dnd5e"), "Amanecer mueve el reloj, la temporada sale de la fecha y el clima del día se puede enviar a Calendaria."],
      [B("Dice So Nice"), "Un juego de dados 3D para cada tipo de tirada. Las tarjetas esperan a que el dado se pare."]
    ])
  )],

  ["settings", "Ajustes", PAGE(
    HERO("fa-solid fa-sliders", "Ajustes y reglas modulares", "Todo es configurable por campaña desde Ajustes del módulo → Reglas de la expedición.")
    + H2("fa-solid fa-gear", "Ajustes del módulo")
    + T(["Ajuste", "Qué hace"], [
      [B("Reglas"), "El preajuste: las del journal, con los añadidos de la expedición, o solo las oficiales."],
      [B("Picadora de carne"), "+2 a las CD del viaje y a las salvaciones, y más encuentros; a cambio, mejores alijos y más caza. Heridas Graves y Armería y Botica la siguen en modo <em>Auto</em>."],
      [B("Modo del día") + " y " + B("Tirada de orientación"), "Automático o paso a paso; en secreto o la tira el jugador."],
      [B("Tablas de jungla nuevas"), "Las del módulo para las tres junglas, en vez de las de la aventura."],
      [B("Temporada"), "Según el calendario, o fija."],
      [B("Moral individual: ritmo"), "Lento, normal o rápido: cuánto pesa lo que destaca del día."],
      [B("Descanso largo al amanecer") + " y " + B("Regla de la casa: sin incienso no hay descanso largo"), "Preguntar, siempre o nunca; y si hace falta encender incienso."],
      [B("Peso de las provisiones"), "Lo que hay en la reserva pesa y cada uno lleva su parte en la ficha. En automático, solo si se juega con carga. Se puede poner siempre o nunca."],
      [B("Dotes y rasgos del campamento"), "Chef, Ambrosía y Mantenimiento de constructo."],
      [B("Usar el Herbolario de Armería y Botica") + " y " + B("Picadora de carne (Herbolario)"), "Qué Herbolario se abre, y si el propio va con +2 a sus CD."],
      [B("Ajustar el reloj a la hora de amanecer") + " y " + B("Hora de amanecer"), "A qué hora empieza cada día."],
      [B("Sincronizar día cuando cambia Calendaria") + " y " + B("Sincronizar clima con Calendaria"), "El primero viene apagado: si avanzas el día en Calendaria, avanza también aquí."],
      [B("HUD de Chult para los jugadores"), "Completo, básico o nada."],
      [B("Rastro del viaje en el mapa") + " y " + B("Marcas del clima en el mapa"), "Quién los ve."],
      [B("Duración del rastro en el mapa"), "A los 3, 5, 10 (de fábrica), 20 o 30 días, o nunca."],
      [B("Lluvia y niebla en mi pantalla"), "La cambia cada jugador para sí. Apagada, no se le dibuja la lluvia ni la niebla de la expedición: va bien si a alguien Foundry le va lento. Las reglas del clima no cambian."],
      [B("Lluvia y niebla en el mapa") + " y " + B("Avisar del clima en combate"), "El efecto de tiempo de Foundry en el mapa de Chult, y la oferta de ponerlo en la escena de la pelea."],
      [B("Sustituir el Rastreador de Aventuras"), "Sus botones abren la Expedición."],
      [B("Dados temáticos (Dice So Nice)"), "Un juego de dados 3D para cada tipo de tirada."],
      [B("Solo para ti"), `${B("Plegar el HUD en combate")}, ${B("Ocultar el recuadro de la región de la aventura")}, ${B("Sonido ambiente")} y ${B("Volumen del ambiente")}.`]
    ])
    + H2("fa-solid fa-scale-balanced", "Reglas de la expedición")
    + P(`Todas las CD por zona, el clima, el agua, la comida, los encuentros y las salvaciones, además de un interruptor por cada añadido. Se guarda solo lo que cambias, y se puede ${btn("Exportar")} e ${btn("Importar")}.`)
    + UL([
      `${B("Marcha:")} ayuda en tareas de día y su dado, si ayudar cansa, Potenciar característica, conjuros de viaje, pociones y CD estimada en el panel.`,
      `${B("Campamento:")} secar comida, cuidar enfermos, destilar pociones, Bayas del bien, inspiración con un 20 natural y si la comida fresca se estropea.`,
      `${B("Clima:")} sus efectos tácticos, la niebla, la temperatura, la salvación de calor y la tirada para hervir bajo la lluvia.`,
      `${B("La expedición entera:")} temporadas, marcas en el mapa, encuentros del clima, campamentos con nombre, y lealtad, favores y legados de los guías.`,
      `${B("Moral:")} la de cada personaje o, si la apagas, el ánimo del grupo; y falencias suaves, solo para interpretar.`,
      `${B("Ir sin guía:")} un interruptor y cuatro cifras: orientación, agua, forrajeo y encuentros de día.`,
      `${B("Enfermedades:")} una por una, con su CD.`,
      `${B("Hierbas:")} si salen al forrajear y en los alijos.`
    ])
  )],

  ["faq", "Problemas frecuentes", PAGE(
    HERO("fa-solid fa-circle-question", "Preguntas frecuentes", "Soluciones rápidas a las dudas más habituales en partida.")
    + T(["Si ocurre esto…", "Solución"], [
      ["Un dinosaurio u otra bestia sale con actividades o guardias", `En ${btn("El grupo")}, pulsa el icono ${B("Hace actividades")} para excluirlo.`],
      ["El cofre del grupo es un personaje y no quiero que viaje", `No viaja: sin niveles y sin jugador asignado, solo cuenta lo que guarda. Si se equivoca con alguien, ponle ${B("Viajero")} en ${btn("Quién va")}.`],
      ["No sé por qué una tirada va con desventaja", "La propia fila y la tarjeta del chat detallan el motivo (tormenta, marcha, cansancio o condición de ficha)."],
      ["No aparecen las pociones de expedición en el compendio", `Ejecuta <code>await ExpedicionChult.syncItemsPack({ force: true })</code> o revisa ${btn("Diagnóstico")}.`],
      ["No sale un conjuro en Marcha o Campamento", "Comprueba que está preparado en la ficha y que tiene un espacio disponible (o es ritual)."],
      ["Las hierbas salen como «Hierba sin identificar»", "Es a propósito: se identifican en el Herbolario. Con Armería y Botica, desde el botón de su HUD, en un descanso corto o largo."],
      ["La orientación y el forrajeo están más difíciles", "Van sin guía. Contrata uno, o cambia las cifras en las reglas."],
      ["El HUD ha desaparecido", "Pulsa Alt + H. Solo sale en el mapa de Chult."],
      ["El día se queda bloqueado más de 30 s", "El panel ofrece soltar el bloqueo automáticamente; con dados 3D espera máximo 10 s."],
      ["Se gastan raciones dos veces", `Pulsa ${btn("Pausar su comida y agua")} en el aviso de Rest Recovery del panel.`],
      ["Quiero reiniciar tras hacer pruebas", `${btn("Herramientas")} → ${btn("Borrar el historial…")}.`]
    ])
  )],

  ["hamund", "Hierbas", PAGE(
    HERO(
      "fa-solid fa-seedling",
      "Hierbas de la jungla",
      "Expedición las busca; las fichas, la identificación, la toxicidad y las tinturas son del Herbolario de Armería y Botica Ampliadas.",
      ["Forrajeo", "Alijos", "Sin identificar"]
    )
    + CALLOUT("tip", "fa-solid fa-puzzle-piece", "Hace falta Armería y Botica Ampliadas", P(`Todas las hierbas de bioma son de ese módulo: Hamund, la flora de Amethyst Dragon, Medicina Herbal y Medica Plantarum. Sin él, forrajear da comida y agua, y los alijos no traen hierbas. Se apagan en ${btn("Reglas de la expedición")}.`))
    + H2("fa-solid fa-leaf", "Cómo se consiguen")
    + T(["Método", "Tirada", "Resultado"], [
      [B("Forrajear (marcha o campamento)"), "La de siempre, Supervivencia. La humedad y algunos guías la suben para las hierbas; el calor extremo la baja.", "16 o más: 1 hierba común del bioma. 21 o más: además, 1 rara. 18 o más: 35 % de una planta de Medicina Herbal, si crece allí. Y 35 % de un ingrediente de Medica Plantarum."],
      [B("Con la dote Boticario"), "Cualquier forrajeo con éxito.", "1d6 + Sabiduría libras de hierbas medicinales a granel."],
      [B("Alijos"), "Al abrirlos.", "Algunos traen hierbas del bioma donde están."],
      [B("Recolectar hierbas (campamento)"), "Medicina.", "1d4 «Hierbas medicinales de Chult». Son de este módulo, llegan identificadas y sirven de material en Heridas Graves."]
    ])
    + H2("fa-solid fa-magnifying-glass", "Qué se hace con ellas")
    + UL([
      `${B("Llegan sin identificar:")} no se pueden usar hasta saber qué son. El HUD de Armería y Botica enseña un botón con cuántas faltan. Hay 3 intentos por descanso largo y al menos 1 tras uno corto.`,
      `${B("El Herbolario:")} se abre en ${btn("Herramientas")}, en el campamento, con el icono de la hierba activa del HUD o con <code>ExpedicionChult.openHerbalism()</code>. Su manual explica el uso, la toxicidad, las tinturas y las pociones.`,
      `${B("Las de antes:")} las que repartió Expedición cuando llevaba su propio herbolario se pasan solas al abrir el mundo, con su cantidad, sus dosis, las fórmulas aprendidas y las adicciones.`
    ])
    + H2("fa-solid fa-map", "Qué bioma toca")
    + T(["Zona de Expedición", "Bioma"], [
      ["Jungla costera, Jungla, Jungla profunda", "Bosque / Jungla (en los alijos, también Pantano)"],
      ["Costa, Lago, Río", "Costa"],
      ["Pantano", "Pantano"],
      ["Montaña, Colinas", "Montaña"],
      ["Pradera", "Pradera"],
      ["Páramo", "Desierto"],
      ["Ruinas", "Cuevas (en los alijos, también Bosque)"]
    ])
  )],

  ["api", "Para macros", PAGE(
    HERO("fa-solid fa-terminal", "API y Hooks para macros", "Funciones públicas expuestas en el objeto global <code>ExpedicionChult</code>.")
    + CODE([
      "ExpedicionChult.open();                 // panel del DJ",
      "ExpedicionChult.openMarch();            // ventana «Marcha de hoy»",
      "ExpedicionChult.openCamp();             // ventana de campamento",
      "ExpedicionChult.openHerbalism();        // el Herbolario de Armería y Botica Ampliadas",
      "ExpedicionChult.openAt(\"journey\");     // panel en una pestaña: day, plan, supplies, party, journey, tools, log",
      "ExpedicionChult.openRules();            // reglas de la expedición",
      "await ExpedicionChult.startDay();       // y endTravel(), resolveCamp(), dawn()",
      "ExpedicionChult.reserve();              // estado de la reserva del grupo",
      "await ExpedicionChult.changeReserve({ water: 5 });",
      "ExpedicionChult.registerDC((kind, ctx) => [{ label: \"Guía local\", value: -2 }]);  // cambia una CD desde otro módulo",
      "ExpedicionChult.needs(actor);           // perfil de necesidades e inmunidades",
      "await ExpedicionChult.setNeed(actor, \"food\", false);",
      "await ExpedicionChult.setDay(21);       // corrige el día y la Maldición",
      "await ExpedicionChult.syncManual({ force: true });     // rehace el manual",
      "await ExpedicionChult.syncItemsPack({ force: true });  // rehace el compendio de pociones",
      "await ExpedicionChult.diagnostics();    // lista de comprobaciones",
      "await ExpedicionChult.undoStep();       // deshace el último hexágono",
      "await ExpedicionChult.summary();        // tarjeta y página de resumen",
      "await ExpedicionChult.chronicle();      // crónica: lo que pasó desde la última vez",
      "ExpedicionChult.journey();              // guía, ánimo, campamentos y marcas",
      "ExpedicionChult.showGuideCard(\"roshan\"); // su tarjeta, en la pantalla de todos (openGuideCard: solo en la tuya)",
      "await ExpedicionChult.drawCard();       // la carta de hoy de Trece, si toca y no ha salido",
      "await ExpedicionChult.bringGuide(\"trece\"); // trae su ficha a Actores",
      "ExpedicionChult.guideBargain(\"smith\"); // rebaja del guía en esa tienda: { pct, label }",
      "ExpedicionChult.openTemper(actor.id);   // su moral; openTemperQuiz(actor.id) abre su test",
      "ExpedicionChult.season();               // temporada de hoy",
      "await ExpedicionChult.applyCombatWeather();  // clima de hoy en la escena; clearCombatWeather() lo quita",
      "await ExpedicionChult.runTestDay();     // simula un día sin tocar la partida",
      "ExpedicionChult.diseaseKeys();          // lista de las 32 enfermedades",
      "await ExpedicionChult.applyDisease(actor, 'malaria', { stage: 1, incubate: true });",
      "await ExpedicionChult.cureDisease(actor, 'malaria');",
      "Hooks.on(\"expedicion-chult.newDay\", (day) => {});"
    ].join("\n"))
    + CALLOUT("tip", "fa-solid fa-plug", "Hooks disponibles", UL([
      "<code>expedicion-chult.state</code>: al cambiar el estado del día.",
      "<code>expedicion-chult.encounter</code>, <code>.openMarch</code>, <code>.openCamp</code>, <code>.campResolved</code>, <code>.newDay</code>, <code>.dayChanged</code>, <code>.longRest</code>, <code>.arrived</code>, <code>.cacheOpened</code>, <code>.campCache</code>, <code>.disease</code>, <code>.saveResolved</code>, <code>.guideHired</code>, <code>.guidePath</code>, <code>.temper</code>.",
      "<code>expedicion-chult.journeyChanged</code>: cambia el guía, el ánimo, un campamento o una marca. <code>.places</code>: un lugar descubierto. <code>.deed</code>: un momento para la crónica. <code>.cardAction</code>: un botón de una tarjeta."
    ]))
  )]
]);

/**
 * «Historial de actualizaciones», con las notas que recibe el DJ al actualizar: así no hay que escribirlo dos veces.
 * @param {Record<string, string[]>} notes  De la versión más nueva a la más antigua.
 */
export function changelogPage(notes, { limit = 40 } = {}) {
  const list = Object.entries(notes).slice(0, limit);
  return PAGE(
    HERO("fa-solid fa-clock-rotate-left", "Historial de actualizaciones", "Lo que cambió en cada versión, de la más nueva a la más antigua. El historial completo está en el archivo CHANGELOG.md del módulo.", [`Versión ${list[0]?.[0] ?? ""}`])
    + T(["Versión", "Novedades"], list.map(([v, items]) => [tag(v), UL(items)]))
  );
}
