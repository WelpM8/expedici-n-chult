/**
 * Manual del módulo (en español), para el compendio «Expedición por Chult · Manual y reglas».
 * Cada página: [clave, nombre, HTML]. Sin imports: se prueba con node.
 */
const PAGE = (html) => `<div class="exp-manual">${html}</div>`;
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
      ["4 fases guiadas", "Marcha y campamento en vivo", "Pociones y conjuros de viaje", "Diario automático"]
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
      `${B("Compendios propios:")} incluye este manual actualizado, el journal oficial de reglas y el compendio ${B("Objetos y pociones")} listo para arrastrar a fichas o tiendas.`
    ])
    + CALLOUT("tip", "fa-solid fa-circle-question", "Cómo orientarte siempre", UL([
      `La ${B("línea de guía")} bajo la cabecera del panel indica qué toca ahora y qué hace el botón principal.`,
      `El botón ${B("?")} abre directamente la página de este manual que corresponde a la fase actual.`,
      `Si algo no encaja, abre ${btn("Herramientas")} → ${btn("Diagnóstico de la expedición")} para revisarlo y repararlo en un clic.`
    ]))
    + H2("fa-solid fa-door-open", "Cómo abrirlo")
    + UL([
      "Con la escena «Mapa de Chult» abierta: pulsa el icono del Rastreador de Aventuras o el botón del calendario.",
      `Por macro de script: <code>ExpedicionChult.open()</code>, o asignando un atajo en Configurar controles.`,
      "Los jugadores no necesitan abrir nada manualmente: las ventanas de Marcha y Campamento se les abren cuando toca."
    ])
  )],

  ["setup", "Antes de empezar", PAGE(
    HERO("fa-solid fa-clipboard-check", "Puesta a punto inicial", "Comprueba estos cinco puntos antes de la primera sesión de viaje.")
    + OL([
      `Activa ${B("Tomb of Annihilation")} y verifica que el ${B("grupo principal")} de dnd5e contiene a los personajes y su token está colocado en el Mapa de Chult.`,
      `En el panel del DJ, elige ${B("ritmo")}, ${B("medio")} (a pie o en canoa) y ${B("orientador")}. Puedes arrastrar PNJs guías directamente al panel.`,
      `Pulsa ${btn("Cargar desde los inventarios")} para pasar comida, agua, pienso, repelentes, recolectores y canoas a la reserva del grupo.`,
      `Abre ${btn("El grupo")} y revisa las necesidades detectadas automáticamente (constructos, forjados, paladines, bestias montura, etc.).`,
      `Si usas ${B("Rest Recovery")} con comida y agua activas, pulsa ${btn("Pausar su comida y agua")} en el aviso del panel para evitar doble consumo.`,
      `Configura las reglas en Ajustes → ${B("Reglas de la expedición")} (por defecto las del módulo; también disponible el preajuste ${btn("Solo reglas oficiales")}).`
    ])
    + CALLOUT("tip", "fa-solid fa-calendar-days", "Calendario (Calendaria y dnd5e)", P(`Si usas ${B("Calendaria")} o el calendario integrado de ${B("dnd5e")}, ${btn("Amanecer")} avanza automáticamente hasta la ${B("Hora de amanecer")} configurada en Ajustes (por defecto <code>06:00</code>; si desactivas <em>Ajustar el reloj a la hora de amanecer</em>, suma un día completo de <code>86 400 s</code>). Además envía <code>advanceTime: false</code> en el descanso largo grupal para evitar dobles avances si tienes activa la opción <em>Advance time on rest</em> de Calendaria. En ${btn("Corregir el día")} puedes marcar la casilla opcional para mover también la fecha del calendario activo.`))
    + CALLOUT("warn", "fa-solid fa-flask", "Compendio de pociones y manual", P(`El DJ responsable sincroniza automáticamente los compendios ${B("Manual y reglas")} y ${B("Objetos y pociones")} al entrar al mundo. Si quieres editar una página o poción, arrástrala a tu mundo.`))
  )],

  ["panel", "El panel del DJ", PAGE(
    HERO("fa-solid fa-sliders", "El panel del DJ", "Centro de mando de la expedición: clima, plan, reserva, brújula y herramientas.")
    + T(["Sección", "Qué hace"], [
      [B("Cabecera"), `Muestra el día (Maldición de la Muerte), la zona, la amenaza y las insignias de perdidos, picadora y Omu. ${B("Clic en el día")} para corregirlo; ${B("?")} abre la ayuda del momento.`],
      [B("Línea de guía"), "Justo bajo la cabecera: resume qué toca hacer ahora y qué ejecutará el botón principal."],
      [B("Clima"), "Clima secreto del día con botón de edición manual. Sincroniza el cielo con el clima de la aventura."],
      [B("Plan del día"), `Ritmo, medio, orientador (con vista previa modular de CD, cartógrafo y hexágono revisitado), roles de marcha, guías, casilla «Estamos en Omu», destino y acceso rápido a ${btn("Marcha de hoy")}.`],
      [B("Destino"), `Selector de lugar o diana sobre el mapa de Chult. Calcula hexágonos, días estimados y resalta la flecha óptima.`],
      [B("Reserva del grupo"), `Agua potable, sin hervir, comida, ungüento, incienso, recolectores y canoas con +/− (Mayús: ±5). Botones para cargar o devolver a inventarios.`],
      [B("El grupo"), "Necesidades e inmunidades leídas de cada hoja. Clic en cualquier icono para forzar un ajuste manual."],
      [B("Fases y brújula"), `6 flechas de dirección; si están perdidos, el registro revela dirección deseada vs. real. Incluye ${btn("Avanzar por la ruta")}.`],
      [B("Botón principal"), `${btn("Empezar el día")} → ${btn("Final del viaje")} → ${btn("Resolver campamento")} → ${btn("Amanecer")}. En tormenta o encuentro ofrece continuar o refugiarse.`],
      [B("Herramientas"), `${btn("Diagnóstico")}, ${btn("Resumen")}, ${btn("Deshacer último hexágono")}, ${btn("Cancelar el día")}, ${btn("Borrar historial…")} y limpieza de grupo.`]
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

  ["day", "Un día en el módulo", PAGE(
    HERO("fa-solid fa-route", "Anatomía de un día de viaje", "Desde el amanecer hasta la noche, paso a paso.")
    + T(["Momento", "Qué ocurre", "Quién actúa"], [
      [B("1. Empezar el día"), `Ventana del ungüento repelente (quién se lo pone, si queda en la reserva; si no queda, aviso al DJ), clima secreto, orientación secreta (con ventaja si vuelven a un hexágono ya visitado con cartógrafo) y hexágonos del día. Hasta dar el primer paso se puede pulsar ${btn("Quedarse hoy")}.`, "DJ"],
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
      [B("Enjambre de insectos"), "Lluvia, fuera de montaña y yermo", "Sin ungüento, paludismo al amanecer en cualquier sitio."],
      [B("Nube de esporas"), "Lluvia en selva, ruinas o pantano", "Podredumbre fúngica a todos en la cena; −2 CD a las hierbas."],
      [B("Miasma del pantano"), "Niebla en el pantano", "Fiebre de la bruma azul a todos en la cena."],
      [B("Ceniza volcánica"), "Despejado o llovizna en montaña, yermo o ruinas", "Calima (orientación y caza +2, vigías −5 de día); a ritmo rápido, CON CD 11 o cansancio; la lluvia recogida es agua sin hervir."],
      [B("Bruma de vapor"), "Llovizna con calor", "Calima."],
      [B("Incendio en la selva"), "Despejado con racha de sequía, en selva o pradera", "Calima y humo a ritmo rápido; los animales que huyen compensan la caza."],
      [B("Bochorno"), "Calor", "Salvación de calor y +1 galón de agua por persona."],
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
      [B("Nube de libélulas"), "Despejado o llovizna en río, lago o pantano", "Sin mosquitos: esa noche no hay paludismo. Pesca −2."]
    ])
    + H2("fa-solid fa-link", "Un día trae el siguiente")
    + UL([
      `Los ${B("relámpagos secos")} (50 %) y el ${B("viento hirviente")} (40 %) pueden acabar en ${B("incendio")}; el ${B("temblor")}, en ${B("ceniza volcánica")} (40 %); el ${B("diluvio")}, en ${B("corrimiento de barro")} (50 %); la ${B("ola de calor")}, en ${B("pozos secos")} (40 %); la ${B("floración")}, en el ${B("paso de los gigantes")} (30 %); el ${B("suelo que hierve")}, en ${B("temblor")} (40 %); el ${B("resplandor del volcán")}, en ${B("ceniza volcánica")} (30 %); la ${B("granizada")}, en ${B("aire recién lavado")} (50 %); el ${B("monzón")}, en ${B("brote de setas")} (40 %); y la ${B("selva anegada")}, en ${B("libélulas")} (40 %). Solo si el cielo y la zona lo permiten.`,
      `Si el tiempo cambia por la tarde y el suceso ya no cabe, se acaba: la lluvia apaga el incendio y las nubes tapan las estrellas.`,
      `${B("Contagios del clima:")} un suceso con varias enfermedades expone a una sola por cena, al azar, y nadie hace más de dos salvaciones de contagio en la misma cena. Con la ${B("Picadora de carne")} no hay piedad: acechan todas las del suceso y no hay tope de salvaciones.`,
      `El ${B("socavón")}, el ${B("corrimiento de barro")}, el ${B("incendio")}, el ${B("espejismo")}, el ${B("rocío abundante")} y, en canoa, la ${B("galerna")} también tienen botón. Perder el rumbo en la ${B("niebla espesa")} cuesta 1 hex.`
    ])
    + H2("fa-solid fa-clock-rotate-left", "Ayer, rachas y cambio de tiempo")
    + UL([
      `${B("Tras la tormenta:")} si ayer hubo tormenta o monzón, huellas frescas (−2 a cazar). ${B("Rumbo por las estrellas:")} tras una noche despejada, −2 a orientar.`,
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

  ["journey", "Temporadas, guías y campamentos", PAGE(
    HERO("fa-solid fa-mountain-sun", "La expedición entera", "Lo que dura más de un día vive en la pestaña Expedición del Panel: temporada, guía, ánimo, campamentos, marcas del mapa y crónica.", ["3 temporadas", "9 guías", "10 mejoras", "Crónica para leer"])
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
      [B("Faroul y Gondolo"), "2 po al día; 20 po por 10 días", "Noches de historias: animan al grupo cada tres días. Forrajeo −1 CD, y su triceratops Zongo carga con lo que haga falta.", "Improvisan el camino: orientación +2 CD."]
    ])
    + P(`${B("Pago:")} ${btn("Pagar por adelantado…")} y ${btn("Pagar")} abren el mismo cuadro: oro por día, días que cubre y monto. El monto se calcula solo, pero se puede escribir otro, y elegir si sale del fondo del grupo. Lo último pactado con cada guía se recuerda. También se le puede contratar por días o con un trato. Cada cinco días de deuda, el DJ recibe un aviso.`)
    + P(`${B("Lealtad")} (regla opcional de la Guía del DM; el número solo lo ve el DJ): de 0 al Carisma más alto del grupo, y empieza en la mitad.`)
    + UL([
      `${B("1 a 4, distante:")} cumple, pero no hace favores.`,
      `${B("5 a 9, trabaja con ustedes:")} hace su favor. No entra en Omu ni en la Tumba de los Nueve Dioses.`,
      `${B("10 o más, leal:")} los sigue a donde sea, su pega deja de contar, su favor es mejor y tarda un día menos en volver.`,
      `${B("0:")} se marcha en cuanto puede. El DJ recibe un aviso.`
    ])
    + P(`${B("Gestos:")} cada guía tiene dos cosas que le gustan y dos que no soporta. Al amanecer, el día que han pasado suma o quita un gesto, y tres gestos mueven 1 de lealtad. Deberle 5 días o más le molesta a cualquiera. El DJ también la mueve a mano: ayudarlo con su meta, 1d4; ir contra sus valores, −1d4; engañarlo o maltratarlo, −2d4.`)
    + P(`${B("Favor:")} algo que solo hace ese guía. El DJ lo usa desde el HUD o el Panel; un jugador lo pide desde el HUD con ${btn("Pedir favor")} y el DJ lo concede en el chat.`)
    + P(`${B("Meta y legado:")} cada guía busca algo, en tres pasos que el DJ marca en la pestaña Expedición (al llegar al lugar del mapa que toca, se lo recuerda). Cada paso suma 1d4 de lealtad. Con el tercero, la lealtad llega al tope y el grupo gana su legado para siempre, aunque el guía se vaya. Si lo despiden y vuelve, vuelve como lo dejaron.`)
    + T(["Guía", "Favor", "Con lealtad 10", "Legado"], [
      [B("Salida"), "Una senda que no está en el mapa. Hoy avanzan 1 hexágono más y, si estaban perdidos, dejan de estarlo. Cada 3 días.", "Son 2 hexágonos más.", "Caminos de serpiente. Nadie sabe ya dónde acampan: los encuentros de noche son más raros (+1) y orientación −1 CD."],
      [B("Qawasha y Kupalué"), "La despensa verde. Kupalué reparte lo suyo: 1 libra de comida por cabeza y los enfermos tienen ventaja en su próxima salvación contra la enfermedad. Cada 4 días.", "Son 2 libras por cabeza, y a quien peor esté se le quita un nivel de cansancio.", "Un nieto de Kupalué. Una maceta con un brote que señala lo comestible: forrajeo −2 CD y hierbas −1 CD."],
      [B("Shago"), "¡Detrás de mí!. Grito de arena: cada miembro del grupo gana 5 puntos de golpe temporales más su nivel. Cada 3 días.", "Cada personaje gana también inspiración.", "Paso de gladiador. Les enseñó a hacer guardia como en la arena: vigías de día +1 y de noche +2."],
      [B("Eku"), "Una mano en la frente. Quien esté más cansado del grupo se libra de un nivel de cansancio. Cada 5 días.", "Se libran todos los que estén cansados, un nivel cada uno.", "Una pluma de todos los colores. Siempre apunta hacia el agua limpia: encontrar agua −3 CD."],
      [B("Azaka Stormfang"), "Ya los olí. Cuando un encuentro los detiene, Azaka lo supo antes: el grupo elige rodearlo sin que los vean o sorprenderlo. Cada 3 días.", "Vuelve también con una presa: 2d6 libras de comida.", "Olfato de tigresa. Aprendieron a leer el viento como ella: caza −2 CD y vigías de noche +1."],
      [B("River Mist y Flask of Wine"), "Un escondite con dueño. Desentierran un alijo ajeno: ungüento para todo el grupo por un día, 1 de incienso, 1d6 galones de agua y 1d6 libras de comida. Cada 5 días.", "El alijo es el doble de grande.", "La marca de las dos colas. Saben leer las señales de los contrabandistas: los encuentros de día son más raros (+1) y caza −1 CD."],
      [B("Musharib"), "El muro de los abuelos. Levanta el campamento como un salón enano: refugio −10 CD y, esta noche, los encuentros son mucho más raros (+4). Cada 4 días.", "Esta noche no los encuentra nadie.", "Runa del clan. La graba en sus escudos y en sus mochilas: refugio −3 CD y fuego −2 CD."],
      [B("Hew Hackinstone"), "Un trago de Hew. Hasta el alba, todos tienen ventaja en las salvaciones de Constitución. No pregunten de qué está hecho. Cada 4 días.", "Suman también 1d4 a esas salvaciones.", "Ojo de minero. Ven la grieta antes de pisarla: orientación −2 CD en montañas y colinas, y refugio −2 CD."],
      [B("Faroul y Gondolo"), "¡Fíense del mapa!. Tiran 1d6 y que sea lo que Gondolo quiera: 1, andan en círculos; 2, Zongo se come la compra; 3, una historia que anima; 4, un atajo; 5, un alijo; 6, ¡un tesoro! Cada 2 días.", "Tiran dos dados y se quedan con el mejor.", "Una copia del mapa, sin manchas. Aprendieron a mirar donde nadie mira: explorar −3 CD."]
    ])
    + P(`${B("Sin guía:")} se elige como uno más en ${btn("Elegir guía")}. Nadie conoce la selva: orientación +3 CD, encontrar agua +2, forrajeo +2 y encuentros de día más fáciles (−1). No cuenta donde ya habían estado ni si el DJ ha puesto un PNJ guía en el Panel. Las cifras se cambian en las reglas.`)
    + P(`Para jugar sin nada de esto, apaga ${B("Lealtad, favores y legados de los guías")} en las reglas: quedan el don y la pega.`)
    + H2("fa-solid fa-heart", "Ánimo")
    + UL([
      `De −3 a 3. Al amanecer va, paso a paso, hacia lo que sumó el día: para seguir arriba hacen falta días buenos.`,
      `${B("Suma:")} comida fresca, golosinas, historias junto al fuego, un buen suceso, un alijo, llegar al destino, dormir en un campamento propio, el altar.`,
      `${B("Resta:")} sed, hambre, andar perdidos, un suceso terrible, dormir calados, alguien con 3 niveles de cansancio o más, una noche sin descanso. Una muerte resta 3.`,
      `${B("Efecto:")} con 2, +1d4 a la orientación y a las actividades; con 3, +1d6. Con −2, −1d4; con −3, −1d6 y vigías de noche −2.`,
      `Actividad nueva: ${B("Contar historias")} (Interpretación CD 12).`
    ])
    + H2("fa-solid fa-campground", "Campamentos con nombre")
    + P(`Al acampar, el DJ puede ponerle nombre al sitio: queda en el mapa y se puede fijar como destino. Con una obra elegida aparece la actividad ${B("Construir")} (Atletismo o Supervivencia CD 12): un trabajo si sale, dos si supera la CD por 5 o más. Las mejoras cuentan mientras el grupo duerme allí.`)
    + T(["Mejora", "Trabajos", "Qué hace"], [
      [B("Hogar de piedra"), "1", "Fuego −5 CD y, encendido, hierve toda el agua."],
      [B("Hamacas altas"), "1", "Sin paludismo al amanecer ni noches con los pies mojados."],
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
      `${B("Actividades nocturnas:")} cazar, pescar, forrajear, buscar agua, montar campamento (hervir agua), explorar alrededores, recoger hierbas, atender heridos, descansar o ${B("Bayas del bien")} (alternativa).`,
      `${B("Cansancio y etiquetas:")} cada fila muestra la CD, el motivo de desventaja y chips con bonos activos (como ${B("Poción reconstituyente")}, que quita el cansancio diurno).`,
      `${B("Turnos de guardia:")} 3 turnos nocturnos. Si hay encuentro nocturno, un 1d3 secreto decide qué turno estaba vigilando.`,
      `${B("Incienso y magia:")} encender un bloque de incienso (si hay en reserva) y lanzar conjuros de agua, comida, purificación, ${B("Pequeña choza de Leomund")} o ${B("Alarma")}.`,
      `${B("Aviso de comida fresca:")} si sobra comida cazada, pescada o forrajeada respecto a las necesidades del grupo, aparece un aviso recordando que se estropeará al cerrar el campamento.`
    ])
    + H2("fa-solid fa-plus", "Retocar tiradas antes de resolver")
    + UL([
      `${B("Actividades (campamento y marcha):")} la tarjeta de cada actividad tiene ${btn("Añadir")} para quien lleva al personaje y el DJ: un dado o un número (Guía, inspiración bárdica, una dote…). Si un fallo pasa a éxito, se tira entonces lo conseguido; un añadido no puede convertir un éxito en fallo. Vale hasta ${btn("Resolver campamento")}. Para repetir con inspiración, Inspiración Heroica pregunta al momento al tirar.`,
      `${B("Refugio y fuego:")} se tiran con Supervivencia de quien monta el campamento (los yesqueros se gastan ya) y quedan ${B("por resolver")}. Su tarjeta tiene ${btn("Añadir (refugio)")}, ${btn("Añadir (fuego)")} y, para el DJ, ${btn("Resolver")}: refugio logrado da −3 a la CD del fuego; fallo por 5 o más, +2 de cansancio al grupo; fallo por 1–4, salvación de escalofrío de quien lo montó en la tarjeta de salvaciones (si la falla, +1 a todo el grupo). Si no se resuelve, se resuelve solo al resolver el campamento.`
    ])
    + CALLOUT("tip", "fa-solid fa-table-list", "Ayuda integrada para jugadores", P(`Al pie de Marcha y Campamento hay un desplegable ${B("¿Qué hace cada actividad?")} con la habilidad, CD actual y recompensa de cada tarea.`))
  )],

  ["potions", "Pociones de expedición", PAGE(
    HERO(
      "fa-solid fa-flask",
      "Pociones de expedición (8 h / turno)",
      "Consumibles propios del módulo guardados en el compendio «Objetos y pociones». Duran toda la jornada de marcha o el turno completo de campamento.",
      ["3 tipos", "3 rarezas (Común / Poco común / Rara)", "Aparecen en alijos", "Botón directo en Marcha y Campamento"]
    )
    + T(["Poción", "Menor (Común)", "Normal (Poco común)", "Superior (Rara)"], [
      [B("Poción del explorador") + "<br><small>Marcha (8 h)</small>", `${tag("+1d4")} a orientación, forrajeo, caza, agua, alijos y hierbas.`, `${tag("+1d6")} a todas las tiradas de marcha.`, `${tag("+1d8", "rare")} y ${B("anula la desventaja")} de marcha (incluye supervivencia en campamento).`],
      [B("Poción del vigía") + "<br><small>Día o noche (8 h)</small>", `${tag("+2")} a Percepción pasiva.`, `${tag("+3")} a Percepción pasiva y anula el −5 de niebla, noche o ritmo rápido.`, `${tag("+5", "rare")} a Percepción pasiva y el grupo ${B("no puede ser sorprendido")} en su turno.`],
      [B("Poción reconstituyente") + "<br><small>Campamento</small>", `${tag("Sin cansancio")} quita la desventaja por haber trabajado de día.`, `${tag("Sin cansancio +1d4")} en la actividad de campamento.`, `${tag("Sin cansancio +1d6", "rare")} en campamento y reduce ${B("1 nivel de cansancio")}.`]
    ])
    + CALLOUT("tip", "fa-solid fa-box-open", "Cómo se obtienen y usan", UL([
      `Pueden salir al abrir un ${B("Alijo abandonado")} o en el ${B("Botín extra")} de la picadora de carne, o arrastrarse desde el compendio ${B("Expedición por Chult · Objetos y pociones")}.`,
      "Si un personaje lleva una en su inventario, aparece el botón «Beber» en la ventana de Marcha o Campamento, gasta 1 frasco y activa su chip visual. También se puede usar desde la hoja o un HUD: hace lo mismo.",
      `${B("Cuánto dura:")} su turno. Lo que se bebe en la marcha vale hasta acampar; lo que se bebe en el campamento, durante el campamento y la guardia. Al amanecer se acaban todas. Una ${B("Poción del vigía")} bebida de día no cubre la guardia de la noche.`,
      `${B("Dados de las tiradas:")} el dado de la poción (1d4, 1d6 u 1d8 según rareza) se tira y se suma aparte en cada tirada de actividad, y sale en su tarjeta.`,
      `${B("Fuera de momento")} (de noche, ya en la guardia, o sin expedición en marcha) no se puede beber y el frasco no se gasta.`,
      `${B("Alquimia de campamento (modular):")} cualquier personaje puede elegir ${B("Destilar poción menor")} en el campamento (Naturaleza o Medicina CD 12; ventaja gastando 1 hierba medicinal) para preparar una poción menor de Explorador, Vigía o Reconstituyente.`
    ]))
  )],

  ["repellent", "Ungüento e incienso repelente", PAGE(
    HERO("fa-solid fa-mosquito", "Protección contra insectos", "Dos formas de repelente de Puerto Nyanzaru. Ninguna protege de insectos gigantes ni de enjambres.")
    + T(["Tipo", "Cuándo", "Duración y efecto"], [
      [B("Ungüento repelente"), "Al amanecer (1 aplicación por persona)", "Protege todo el día. Quien no lleve hace salvación de Constitución (CD 11) contra el mal de los temblores."],
      [B("Incienso repelente"), "Al acampar (1 bloque para todo el grupo)", "Arde 8 horas. Con la regla de la casa activa, es obligatorio para obtener descanso largo y repetir salvaciones de enfermedad."]
    ])
  )],

  ["route", "Destino, ruta y lugares", PAGE(
    HERO("fa-solid fa-map-location-dot", "Navegación y ruta", "Planifica destinos, traza el rastro del viaje y descubre lugares clave.")
    + UL([
      `${B("Destino:")} elige un lugar del mapa o usa la diana para marcar cualquier hexágono. El panel calcula distancia y dirección óptima.`,
      `${btn("Avanzar por la ruta")}: mueve el token paso a paso siguiendo el camino calculado y resalta la flecha correcta en la brújula.`,
      `${B("Hexágonos visitados:")} el módulo recuerda los hexágonos por los que ya pasó el grupo; al volver con la regla de cartógrafo activa, el orientador tira con ${B("ventaja")}.`,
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
      ["Odre / Jarra / Barril", "½ galón / 1 galón / 40 galones", "Se queda vacío"],
      ["Ungüento repelente", "20 aplicaciones por frasco", "Sale del inventario"],
      ["Bloque de incienso", "1 bloque por unidad", "Sale del inventario"],
      ["Pienso (feed)", "Sus libras (10 lb si no indica peso)", "Sale del inventario"],
      ["Recolector de lluvia / Canoa", "Se cuentan para lluvia y transporte", "Se quedan"]
    ])
  )],

  ["feats", "Dotes y rasgos del campamento", PAGE(
    HERO("fa-solid fa-award", "Dotes y rasgos automáticos", `Reconocidos automáticamente en la hoja del personaje (configurable con ${B("Dotes y rasgos del campamento")}).`)
    + UL([
      `${B("Chef:")} con útiles de cocinero, prepara bocados y aprovecha mejor la comida en el campamento.`,
      `${B("Ambrosía:")} rasgo de clérigo con su herramienta para preparar raciones especiales.`,
      `${B("Mantenimiento (constructo):")} muestra su fila dedicada en el campamento para realizar el mantenimiento diario.`
    ])
    + H2("fa-solid fa-heart-pulse", "Niveles de cansancio (dnd5e)")
    + T(["Nivel", "Penalización"], [
      ["1", "CA −1."],
      ["2", "CA −2, velocidad caminando −5 pies."],
      ["3", "CA −3, velocidad −10 pies, desventaja en pruebas de Fuerza y Destreza."],
      ["4", "CA −4, velocidad −15 pies, desventaja en pruebas y salvaciones de Fuerza y Destreza."],
      ["5", "CA −5, velocidad −20 pies, desventaja en ataques (Midi-QOL) y sin reacciones."],
      ["6", "Muerte (aviso al DJ)."]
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
      `${B("Agua sin hervir:")} beberla sin hervir ni purificar expone a parásitos / sanguijuelas.`,
      `${B("Enfermedades de Chult:")} mal de los temblores, bruma loca y sanguijuelas de garganta con seguimiento automático de días y curación.`
    ])
    + H2("fa-solid fa-dice-d20", "La tarjeta de salvaciones")
    + UL([
      `${B("Una sola tarjeta:")} al salir, a cada jugador conectado se le abre el cuadro de salvación de dnd5e de su personaje (normal, ventaja o desventaja, con la CD y la ventaja o desventaja que toque ya marcada). Si no aparece o el jugador no está, su fila espera con el botón ${btn("Tirar")}: lo puede pulsar el DJ o cualquiera con permiso sobre la ficha.`,
      `${B("Tirar no aplica nada:")} la fila queda ${B("por resolver")} con su resultado. Mientras tanto, quien lleva al personaje puede ${btn("Añadir")} un dado o un número (inspiración bárdica, una habilidad, una dote) o ${btn("Repetir")} gastando inspiración (Inspiración Heroica, So Inspired o la de dnd5e): vale la nueva más lo añadido.`,
      `${B("El DJ")} tiene ${btn("Tirar las que faltan")} (de golpe, sin cuadro, para quien no esté) y ${btn("Resolver")}, que aplica todo lo tirado: cansancio, enfermedades, fases. Lo que quede tirado y sin resolver se resuelve solo al amanecer y al empezar el día; si queda algo sin tirar, avisa.`
    ])
    + H2("fa-solid fa-virus", "Enfermedades de la selva (por fases)")
    + P(`Seis enfermedades más, inspiradas en las fases de Pathfinder 2e. Se contagian con una salvación de Constitución; quien falla entra en la ${B("fase 1")}. Cada mañana, tras un descanso largo, repite la salvación: si la supera ${B("baja una fase")} (dos si la supera por 5 o más) y si la falla ${B("sube una")} (dos si falla por 5 o más). En fase 0 se cura; el tope es la fase 4 y nunca matan. Al entrar en algunas fases se gana 1 nivel de cansancio, y ese cansancio se queda mientras dure la enfermedad (el de otras causas se recupera descansando). Cada una se apaga en ${btn("Reglas de la expedición")} y su CD se cambia allí.`)
    + T(["Enfermedad", "CD", "Contagio", "Fases"], [
      [B("Paludismo"), "12", "Al amanecer, sin ungüento repelente, acampados en pantano, río, lago o costa; estirges y mosquitos.", "1 desventaja en pruebas de característica · 2 +1 cansancio · 3 no recupera PG en el descanso largo, +1 · 4 +1. Incuba 1d4+2 días sin síntomas (sólo el DJ lo sabe). Quien llega a la fase 3 puede recaer una vez, 2d6 días después de curarse."],
      [B("Disentería"), "11", "Beber agua sin hervir en pantano o río.", "1 desventaja en salvaciones de Constitución · 2 velocidad −10 pies, +1 cansancio · 3 +1 · 4 +1."],
      [B("Pie de pantano"), "10", "Segundo día seguido mojado a pie (pantano, lluvia fuerte o tormenta).", "1 velocidad −5 pies · 2 velocidad −10 pies · 3 +1 cansancio · 4 +1."],
      [B("Podredumbre fúngica"), "13", "Acampar en ruinas; encuentros con hongos (vegepigmeos, micónidos, almizcle amarillo…).", "1 desventaja en Sigilo · 2 desventaja en salvaciones de Constitución, +1 cansancio · 3 +1 · 4 +1."],
      [B("Viruela de mosca"), "11", "Encuentros con estirges e insectos gigantes.", "1 desventaja en pruebas y salvaciones de Fuerza · 3 +1 cansancio · 4 +1."],
      [B("Ceguera de la jungla"), "12", "Encuentros con cocodrilos, ranas y sapos gigantes, hombres rana o zombis.", "1 desventaja en Percepción · 2 +1 cansancio · 3 cegado, +1 · 4 cegado para siempre: ya no baja con salvaciones, sólo con magia."]
    ])
    + CALLOUT("tip", "fa-solid fa-hand-holding-medical", "En la mesa", UL([
      `En la tarjeta del DJ de un encuentro que contagia aparece ${B("Exponer: …")}: pide la salvación a todo el grupo una vez y queda marcado ${B("Salvación pedida")}. La bruma loca trae también ${B("Exponer: Fiebre de la bruma azul")}.`,
      `La tarjeta de salvaciones de la mañana dice a qué fase pasa cada enfermo (${B("Fase 2 → 1")}, ${B("Curado")}).`,
      `La fase sale en el efecto del personaje y en el HUD de la expedición. El DJ ve además un reloj de arena en quien ${B("incuba")} paludismo, con el día en que aparecerán los síntomas.`,
      `Con Midi-QOL las desventajas las pone Midi; sin él, el módulo (pruebas, habilidades, salvaciones y ataques).`,
      `${B("Sin PG en el descanso largo:")} el mal de los temblores y el paludismo desde la fase 3 deshacen los PG que daría el descanso largo, con aviso en el chat (funciona también con Rest Recovery).`
    ]))
    + CALLOUT("tip", "fa-solid fa-user-nurse", "Cuidados y curas", UL([
      `${B("Cuidar enfermos")} (actividad del campamento, sólo si alguien está enfermo): Medicina contra la CD de la enfermedad más grave del grupo. Si sale, a la mañana siguiente todos los enfermos tiran sus salvaciones de enfermedad ${B("con ventaja")}.`,
      `${B("Magia:")} al lanzar ${B("restablecimiento menor")}, ${B("imposición de manos")}, ${B("sanar")} o ${B("curar enfermedad")}, el DJ recibe una tarjeta con un botón por enfermedad de los objetivos (o del grupo, si no hay objetivos). Restablecimiento menor e imposición de manos curan una; sanar, todas las de un personaje. También quitan el paludismo que aún incuba.`,
      `Siguen valiendo ${B("Canalizar Divinidad")} de la Ambrosía y las herramientas del DJ. En ${B("Herramientas → Cuidados de los enfermos")} el DJ corrige a mano la fase, el tratamiento y el remedio de cada enfermo (cambiar la fase así no da cansancio).`,
      `${B("Remedios")} (uno por enfermedad, +1d4 a su próxima salvación): corteza amarga (paludismo), sales de rehidratación (disentería), polvos secantes (pie de pantano), inhalación de hierbas (podredumbre fúngica), ungüento de pústulas (viruela de mosca), colirio de la selva (ceguera), tónico de jengibre (mal de los temblores), gárgaras de sal y vinagre (sanguijuelas de la garganta) e infusión de loto azul (fiebre de la bruma azul).`,
      `${B("De dónde salen:")} el compendio ${B("Objetos y pociones")}, el ${B("Botiquín del explorador")} de los alijos (uno al azar) y la actividad ${B("Preparar pociones")}, que ofrece el remedio de cada enfermedad que haya en el grupo (CD 12, ventaja con 1 hierba, como una poción menor). Con la clínica de Heridas Graves (3.9 o posterior) se fabrican allí y no en el campamento.`
    ]))
    + CALLOUT("tip", "fa-solid fa-kit-medical", "Con Heridas Graves (3.9 o posterior)", UL([
      `La clínica tiene una pestaña ${B("Enfermedades")}: cada enfermo con su enfermedad, fase, CD y desde qué día. ${B("Cuidar enfermos")} ya no tira por el grupo: abre esa pestaña.`,
      `${B("Tratar")} es por paciente y por enfermedad, una vez hasta su próxima salvación: Medicina del sanador contra la CD de la enfermedad, con el kit, los Anteojos del sanitario y la inspiración.`,
      `Supera la CD: ${B("ventaja")} en su próxima salvación de esa enfermedad. Por 10 o más: además ${B("baja una fase")} en el acto (de la fase 1, se cura). Falla por 5 o más: se pierde la carga del kit.`,
      `El tratamiento vale para la ${B("salvación de la mañana siguiente")}: si esa noche no hay descanso largo (y por tanto no hay salvación), se pierde al amanecer. El remedio, en cambio, espera a la próxima salvación.`,
      `${B("Remedios")}: se fabrican en Suministros con los útiles de herborista (los nueve) y no en «Preparar pociones». Tomarlo desde la hoja da ${B("+1d4")} a la próxima salvación de esa enfermedad; si no la tiene, no se gasta.`,
      `${B("Dar un remedio a otro:")} márcalo como objetivo antes de usar el remedio, o usa ${B("Dar remedio")} en la clínica (dice cuántos lleva el sanador).`,
      `El historial del paciente en la clínica apunta contagios, cambios de fase, curas y tratamientos.`
    ]))
  )],

  ["diseases", "Enfermedades y remedios (20)", PAGE(
    HERO(
      "fa-solid fa-virus",
      "Enfermedades de Chult y remedios herbales",
      "Las veinte enfermedades del módulo —incluidas las tres clásicas de Tomb of Annihilation— utilizan un único sistema de cuatro fases con salvación de Constitución diaria, cansancio propio que dura lo que la enfermedad y remedios herbales específicos.",
      ["20 enfermedades", "20 remedios (+1d4)", "Cuatro fases", "Activación automática"]
    )
    + H2("fa-solid fa-scale-balanced", "Reglas generales del sistema por fases")
    + UL([
      `${B("Salvación diaria:")} cada mañana, al finalizar un descanso largo, el personaje afectado repite la tirada de salvación de ${B("Constitución")}. Si la supera, reduce la enfermedad en ${B("1 fase")} (${B("2 fases")} si la supera por 5 o más); si la falla, empeora en ${B("1 fase")} (${B("2 fases")} si la falla por 5 o más). Al llegar a la ${B("fase 0")}, el personaje se cura.`,
      `${B("Cansancio de la enfermedad:")} los niveles que da una enfermedad ${B("se quedan hasta que se cura")}, aunque mejore de fase: no los quitan el descanso largo, la dote Gran Fortaleza ni la poción reconstituyente. El cansancio de otras causas (calor, sed, tormentas) sí se recupera con normalidad; pero nunca con el descanso de la misma jornada en que se ganó: espera al siguiente. La magia que quita cansancio funciona con los dos.`,
      `${B("Incubación oculta:")} el ${B("paludismo")}, el ${B("dolor de huesos")}, la ${B("fiebre quebrantahuesos")}, la ${B("oncocercosis del río")} y la ${B("descamación roja")} permanecen latentes durante varios días sin síntomas visibles. Solo el DJ recibe un susurro con el día en que se manifestarán.`,
      `${B("Recaída:")} quienes alcancen la fase 3 de ${B("paludismo")} o ${B("fiebre quebrantahuesos")} y se curen pueden sufrir una única recaída días después.`,
      `${B("Fase fija:")} al llegar a la fase 4 de ${B("ceguera de la jungla")}, ${B("putrefacción de sangre")}, ${B("podredumbre verde")}, ${B("oncocercosis del río")} o ${B("descamación roja")}, las tiradas de salvación dejan de mejorar la afección; a partir de ese punto solo la magia curativa puede sanarla.`,
      `${B("Modo Picadora de carne:")} añade ${B("+2 a todas las clases de dificultad")} de enfermedad, tanto en el contagio inicial como en las salvaciones matutinas. En la cena, el clima expone a todas las enfermedades del suceso, no solo a una, y sin tope de salvaciones por persona.`
    ])
    + H2("fa-solid fa-triangle-exclamation", "Vías de contagio")
    + GRID([
      ["fa-solid fa-sun", "1. Al amanecer", P("Quien inicie la jornada sin ungüento repelente se expone al mal de los temblores y, en pantanos, ríos, lagos, costas o durante plagas de insectos, al paludismo.")],
      ["fa-solid fa-cloud-showers-heavy", "2. Terreno, agua y clima", P("Beber agua sin hervir, marchar varios días empapado, acampar en ruinas o sufrir eventos climáticos concretos genera una tarjeta de exposición al cenar con las CD y el número de afectados.")],
      ["fa-solid fa-skull", "3. Encuentros", P("Las tarjetas de encuentro incluyen el botón <em>Exponer</em> cuando la criatura o el peligro transmite una enfermedad específica.")],
      ["fa-solid fa-user-doctor", "4. Clínica (control del DJ)", P("En la pestaña <em>Aflicciones</em> de la Clínica de Heridas Graves, el DJ puede aplicar cualquiera de las veinte enfermedades eligiendo su fase inicial (1 a 4) y si debe incubar.")]
    ])
    + H2("fa-solid fa-table", "Referencia completa de enfermedades y remedios")
    + T(
      ["Enfermedad", "CD (Normal / Picadora de carne)", "Remedio (+1d4 a la salvación)", "Evolución especial", "Origen automático"],
      [
        ["Mal de los temblores", "13 / 15", "Tónico de jengibre (10 po)", "Estándar", "Amanecer sin repelente"],
        ["Sanguijuelas de la garganta", "14 / 16", "Gárgaras de sal y vinagre (5 po)", "Estándar", "Agua sin hervir, crecidas o plagas"],
        ["Fiebre de la bruma azul", "15 / 17", "Infusión de loto azul (10 po)", "Estándar", "Bruma mágica o encuentros"],
        ["Paludismo", "14 / 16", "Corteza amarga (10 po)", "Incuba 1d4+2 días; recae desde fase 3", "Amanecer sin repelente"],
        ["Disentería", "13 / 15", "Sales de rehidratación (5 po)", "Estándar", "Agua estancada sin hervir"],
        ["Pie de pantano", "12 / 14", "Polvos secantes (5 po)", "Estándar", "Segundo día consecutivo mojado a pie"],
        ["Podredumbre fúngica", "15 / 17", "Inhalación de hierbas (10 po)", "Estándar", "Ruinas, esporas o moho negro"],
        ["Viruela de mosca", "13 / 15", "Ungüento de pústulas (10 po)", "Estándar", "Tormenta de langostas"],
        ["Ceguera de la jungla", "14 / 16", "Colirio de la selva (10 po)", "Fase 4 fija (solo magia)", "Bruma ácida"],
        ["Putrefacción de sangre", "14 / 16", "Bálsamo cauterizante (15 po)", "Fase 4 fija (solo magia)", "Lluvia sulfurosa (a pie)"],
        ["Fiebre de la risa", "15 / 17", "Brebaje de valeriana (15 po)", "Estándar", "Niebla densa"],
        ["Dolor de huesos", "13 / 15", "Cataplasma de sauce (10 po)", "Incuba 1d3 días", "Plaga de hambruna"],
        ["Podredumbre verde", "14 / 16", "Pasta de ceniza y cal (15 po)", "Fase 4 fija (solo magia)", "Vaho de esporas o moho negro"],
        ["Fiebre quebrantahuesos", "13 / 15", "Infusión de hoja de papaya (10 po)", "Incuba 1d3+1 días; recae desde fase 3", "Enjambre o monzón de sanguijuelas"],
        ["Fiebre del veneno", "15 / 17", "Infusión de bezoar (20 po)", "Estándar", "Noche bochornosa"],
        ["Sarna de la jungla", "12 / 14", "Aceite de neem y alquitrán (10 po)", "Estándar", "Lluvia que hunde el terreno (a pie)"],
        ["Oncocercosis del río", "14 / 16", "Lavado de manzanilla (15 po)", "Incuba 1d4 días; fase 4 fija (solo magia)", "Marea de pantano (a pie)"],
        ["Pulmón de ceniza", "14 / 16", "Jarabe de miel y menta (15 po)", "Estándar", "Turbonada de ceniza"],
        ["Descamación roja", "16 / 18", "Tónico de sangre de dragón (25 po)", "Incuba 1d3 días; fase 4 fija (solo magia)", "Resplandor de calor extremo"],
        ["Locura del pantano", "15 / 17", "Cocimiento de salvia (15 po)", "Estándar", "Marea de pantano"]
      ]
    )
    + CALLOUT("tip", "fa-solid fa-mortar-pestle", "Integración con Heridas Graves y Armas Ampliadas", P(`Los veinte remedios están disponibles en el compendio de ${B("Expedición por Chult")}, en el módulo ${B("Herbolario y Botica")} de ${B("Armas Ampliadas")} y dentro del generador de botín y alijos de la jungla.`))
  )],

  ["gear", "Equipo de expedición (26)", PAGE(
    HERO(
      "fa-solid fa-backpack",
      "Equipo de refugio y supervivencia en la jungla",
      "Veintiséis objetos especializados que el módulo detecta de forma automática en el inventario de los personajes, con desgaste real por usos y protecciones contra clima, enfermedades y navegación.",
      ["26 objetos", "Durabilidad por usos", "Aplicación automática", "Disponible en alijos"]
    )
    + H2("fa-solid fa-screwdriver-wrench", "Durabilidad y consumo automático")
    + UL([
      `${B("Desgaste por usos:")} diez piezas vulnerables disponen de un contador de durabilidad de entre 6 y 12 usos. Al agotarse, el objeto se considera roto y deja de otorgar su beneficio hasta que se repare o sustituya.`,
      `${B("Protección contra humedad:")} el ${B("bote estanco")} resguarda al portador frente al deterioro climático diario en jornadas de lluvia fuerte o tormenta.`,
      `${B("Consumibles inteligentes:")} el bálsamo de azufre, el ungüento de alcanfor, el carbón activado y las sales de palma se descuentan automáticamente al realizar la tirada de salvación correspondiente. Nunca se gastan si el personaje supera la prueba de forma automática.`,
      `${B("Purificación sin hoguera:")} las ${B("sales purificadoras")} limpian el agua de la noche cuando no hay fuego ni magia. Cuanto más raras, más galones por unidad; se gastan primero las corrientes y solo las que hagan falta.`
    ])
    + H2("fa-solid fa-table", "Catálogo de equipo de expedición")
    + T(
      ["Objeto", "Precio", "Durabilidad / cantidad", "Efecto automático en expedición"],
      [
        ["Lona encerada de Chult", "120 po", "10 usos", "Otorga bonificador al refugio (requiere cuerda o rezón de hueso)."],
        ["Hamaca de dosel", "110 po", "12 usos", "Evita el desgaste climático al fallar el refugio."],
        ["Yesca de brea", "60 po", "3 unidades", "Consume 1 unidad al encender fuego bajo mal tiempo."],
        ["Capa encerada", "75 po", "10 usos", "Evita el desgaste climático en el portador."],
        ["Bote estanco", "150 po", "Sin desgaste", "Protege el equipo del deterioro por humedad y mal tiempo."],
        ["Aceite de brea", "45 po", "2 unidades", "Protege armas y equipo frente a la humedad en tormentas."],
        ["Arnés de tormenta", "125 po", "Sin desgaste", "Ventaja en las tiradas provocadas por tormentas."],
        ["Sombrero con velo solar", "90 po", "10 usos", "Reduce en 1 la CD de calor extremo y deshidratación."],
        ["Sales de palma", "65 po", "4 unidades", "Reduce en 1 la CD de calor extremo y deshidratación (se consume automáticamente)."],
        ["Botas de jungla", "90 po", "10 usos", "Ventaja contra pie de pantano y podredumbre verde."],
        ["Mosquitero", "85 po", "8 usos", "Ventaja contra paludismo, fiebre quebrantahuesos y mal de los temblores."],
        ["Máscara de esporas", "110 po", "6 usos", "Ventaja contra podredumbre fúngica, pulmón de ceniza y humo."],
        ["Gafas de bronce ahumado", "120 po", "Sin desgaste", "Ventaja contra ceguera de la jungla y oncocercosis del río."],
        ["Bálsamo de azufre", "75 po", "3 unidades", "Ventaja contra viruela de mosca y sarna de la jungla (se consume automáticamente)."],
        ["Ungüento de alcanfor", "70 po", "3 unidades", "Ventaja contra locura del pantano y fiebre de la bruma azul (se consume automáticamente)."],
        ["Carbón activado", "55 po", "3 unidades", "Ventaja contra disentería, fiebre del veneno y sanguijuelas (se consume automáticamente)."],
        ["Brújula de obsidiana", "250 po", "Sin desgaste", "Bonificador +2 a las pruebas de orientación (mostrado en la tarjeta de navegación)."],
        ["Vara de sondeo", "55 po", "10 usos", "Reduce en 1 el umbral de d20 para hallar alijos al explorar."],
        ["Lámpara de citronela", "80 po", "6 usos", "Ventaja para todo el grupo contra el mal de los temblores."],
        ["Sales purificadoras de agua", "65 po", "5 unidades", "Común. 5 galones por sobre."],
        ["Sales purificadoras de coral", "150 po", "5 unidades", "Poco común. 10 galones por sobre."],
        ["Sales purificadoras de nácar", "500 po", "5 unidades", "Raro. 25 galones por concha."],
        ["Sales purificadoras de Eldath", "2500 po", "3 unidades", "Muy raro. 100 galones por lágrima."],
        ["Sal purificadora de la primera lluvia", "12 000 po", "No se gasta", "Legendario. Toda el agua que lleven, cada noche."],
        ["Machete de jungla", "75 po", "12 usos", "Reduce en 1 la CD de forrajear y explorar en campamento."],
        ["Rezón de hueso", "120 po", "Sin desgaste", "Sustituye a una cuerda al montar la lona encerada de Chult."]
      ]
    )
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
      [B("Diagnóstico de la expedición"), "Comprueba escena, grupo, tablas, compendios y módulos y repara lo que falte con un clic."],
      [B("Resumen de la expedición"), "Publica la tarjeta y página de resumen acumulado de todos los días registrados."],
      [B("Deshacer el último hexágono"), "Devuelve el token del grupo al hexágono anterior sin perder las tiradas ya hechas."],
      [B("Cancelar el día de hoy"), "Revierte el día actual al estado previo al amanecer."],
      [B("Borrar el historial…"), "Limpia registro, diario o tarjetas del chat (reversible con «Restaurar»)."],
      [B("Limpiar miembros inexistentes"), "Elimina referencias rotas en el grupo principal si se borró un actor."]
    ])
    + CALLOUT("tip", "fa-solid fa-stethoscope", "Nuevas comprobaciones en Diagnóstico", UL([
      `${B("Equipo de refugio y expedición (22/22):")} verifica que todos los ítems estén en el compendio de objetos.`,
      `${B("Remedios de la selva (20/20):")} verifica los 20 remedios sincronizados (con botón Reparar).`,
      `${B("Enfermedades por fases (20/20):")} valida CDs y traducciones de fases 1–4.`,
      `${B("Eventos climáticos (44/44)")}, ${B("CDs modulares")} y ${B("Equipo activo del grupo")}.`
    ]))
  )],

  ["modules", "Con otros módulos", PAGE(
    HERO("fa-solid fa-puzzle-piece", "Compatibilidad", "Integración nativa con los módulos recomendados.")
    + T(["Módulo", "Cómo encaja"], [
      [B("Tomb of Annihilation"), "Obligatorio: aporta el mapa de Chult, zonas, hexágonos, token del grupo y contador de días."],
      [B("Heridas Graves"), "Aporta objetos médicos en alijos, hierbas medicinales (1 hierba = 1 po al reponer kits en su clínica), recuento de heridas por personaje con acceso directo en Necesidades y sincronización automática del modo Picadora de carne."],
      [B("Inspiración Heroica"), "Permite gastar inspiración o suerte al repetir tiradas de campamento y salvaciones."],
      [B("Armas Ampliadas"), "Compatible con los ganchos de apertura de alijos (<code>expedicion-chult.cacheOpened</code>), botín de encuentros y sincronización automática del modo Picadora de carne."],
      [B("Rest Recovery"), "Aviso automático para pausar su consumo de agua/comida mientras dure la expedición."],
      [B("Midi-QOL / Dice So Nice / Calendario dnd5e"), "Respeta desventajas de ficha, usa dados temáticos y avanza el calendario al amanecer."]
    ])
  )],

  ["settings", "Ajustes", PAGE(
    HERO("fa-solid fa-sliders", "Ajustes y reglas modulares", "Todo es configurable por campaña desde Ajustes del módulo → Reglas de la expedición.")
    + T(["Ajuste / Regla", "Opciones y efecto"], [
      [B("Preajuste de reglas"), "Reglas del módulo (recomendado) o «Solo reglas oficiales»."],
      [B("Modo picadora de carne"), "Sube CDs y umbral de encuentros, pero da mejor tirada y botín extra en alijos; Heridas Graves y Armas Ampliadas pueden sincronizarse automáticamente con él en modo <em>Auto</em>."],
      [B("Ayuda en marcha y modo de dado"), "Activa la ayuda en tareas diurnas y elige entre Bono total (+2→1d4…+8→1d10), Sólo competentes, Legado (1d6+comp.) o 1d6 fijo."],
      [B("Reglas modulares"), "Interruptores independientes para ayuda en marcha, cansancio al ayudar, Potenciar característica, Pociones 8h, Alquimia de campamento, Vista previa de CD y Conjuros de viaje."],
      [B("Modo del día y orientación"), "Automático o paso a paso; orientación secreta o pública por el jugador."],
      [B("Descanso largo e incienso"), "Regla de la casa «sin incienso no hay descanso largo» y política al amanecer (preguntar / siempre / nunca)."],
      [B("HUD de Chult y rastro"), "Nivel de detalle para jugadores y visibilidad del rastro dibujado en el mapa."]
    ])
  )],

  ["faq", "Problemas frecuentes", PAGE(
    HERO("fa-solid fa-circle-question", "Preguntas frecuentes", "Soluciones rápidas a las dudas más habituales en partida.")
    + T(["Si ocurre esto…", "Solución"], [
      ["Un dinosaurio u otra bestia sale con actividades o guardias", `En ${btn("El grupo")}, pulsa el icono ${B("Hace actividades")} para excluirlo.`],
      ["No sé por qué una tirada va con desventaja", "La propia fila y la tarjeta del chat detallan el motivo (tormenta, marcha, cansancio o condición de ficha)."],
      ["No aparecen las pociones de expedición en el compendio", `Ejecuta <code>await ExpedicionChult.syncItemsPack({ force: true })</code> o revisa ${btn("Diagnóstico")}.`],
      ["No sale un conjuro en Marcha o Campamento", "Comprueba que está preparado en la ficha y que tiene un espacio disponible (o es ritual)."],
      ["El día se queda bloqueado más de 30 s", "El panel ofrece soltar el bloqueo automáticamente; con dados 3D espera máximo 10 s."],
      ["Se gastan raciones dos veces", `Pulsa ${btn("Pausar su comida y agua")} en el aviso de Rest Recovery del panel.`],
      ["Quiero reiniciar tras hacer pruebas", `${btn("Herramientas")} → ${btn("Borrar el historial…")}.`]
    ])
  )],

  ["hamund", "Herbolario de Hamund", PAGE(
    HERO(
      "fa-solid fa-seedling",
      "Herbolario de Hamund (Expansión)",
      "168 hierbas mágicas en 8 biomas, forrajeo por terreno, recolección dirigida, toxicidad, tinturas y botín en alijos.",
      ["168 hierbas", "8 biomas", "Tinturas", "Alijos y botín"]
    )
    + H2("fa-solid fa-leaf", "Cómo se consiguen")
    + T(["Método", "Mecánica", "Resultado"], [
      [B("Forrajear (Marcha / Campamento)"), "Tirada habitual de Supervivencia (<code>forage</code>) con <code>hamundHerbs</code> activo.", "<code>16–20</code>: 1 hierba común del bioma; <code>21+</code>: 1 común + 1 rara."],
      [B("Herbolario de Hamund (Ventana)"), `En ${btn("Herramientas")} → ${btn("Herbolario de Hamund")} (o <code>ExpedicionChult.openHerbalism()</code>).`, "Tira forrajeo manual, compra a Harry Holderhek en su pestaña o consulta el catálogo completo A–Z."],
      [B("Recolección dirigida (Picking)"), "8 horas de tiempo libre buscando una hierba concreta del bioma actual.", "Supervivencia <code>CD 25</code>. Si falla, no hay más en la zona hasta viajar 1 día."],
      [B("Alijos y botín"), "Tablas <code>CACHE_TABLE</code> y <code>LOOT_EXTRA</code> (Picadora de carne).", "Provisiones, ungüentos, botiquines y material potente incluyen hierbas del bioma actual."]
    ])
    + H2("fa-solid fa-map", "Mapeo de biomas en Chult")
    + T(["Zona de Expedición", "Biomas de Hamund"], [
      ["Jungla costera, Jungla, Jungla profunda", "Bosque / Jungla (<code>forest</code>) y Pantano (<code>swamp</code>)"],
      ["Costa, Lago, Río", "Costa (<code>coast</code>)"],
      ["Pantano", "Pantano (<code>swamp</code>)"],
      ["Montaña, Colinas", "Montaña (<code>mountain</code>)"],
      ["Pradera", "Pradera (<code>grassland</code>)"],
      ["Páramo / Tierras baldías", "Desierto (<code>desert</code>)"],
      ["Ruinas", "Cuevas (<code>cave</code>) y Bosque (<code>forest</code>)"]
    ])
    + H2("fa-solid fa-flask", "Preparación, toxicidad y tinturas")
    + UL([
      `${B("Preparación:")} las hierbas marcadas con preparación requieren <code>1 hora</code> durante un descanso corto o largo con <em>Útiles de herborista</em> y deben usarse al terminar el descanso.`,
      `${B("Límite y toxicidad:")} solo puedes beneficiarte de 1 hierba o tintura a la vez (una nueva sustituye a la anterior). Con <code>hamundToxicity</code> activo, intentar usar otra hierba tras un descanso exige salvación de CON <code>CD 10 + 5 × hierbas usadas</code> o se desperdicia, termina la anterior y quedas <em>Envenenado</em> 1 hora.`,
      `${B("Tinturas:")} destilar una hierba (requiere competencia en <em>Suministros de alquimista</em>, <code>2 × precio</code> en po y 1 semana; mitad con <em>Maestría en tinturas</em>) permite usarla en <code>1 acción</code> sin preparación.`,
      `${B("PNJs del libro:")} ${B("Harry Holderhek")} (vendedor errante de hierbas) y ${B("Mona")} (destila cualquier tintura en <code>1 día</code> por un recargo del <code>+20 %</code> sobre el coste).`,
      `${B("Compendio:")} las 168 hierbas, las dotes <em>Maestría en tinturas</em> y <em>Generosidad de la naturaleza</em>, los conjuros <em>Cornucopia</em>, <em>Hipodérmica herbal de Hamund</em> e <em>Infusión herbal</em> y el trasfondo <em>Herbolario</em> están en el compendio de objetos.`
    ])
    + H2("fa-solid fa-book-medical", "Medicina Herbal, Medica Plantarum y Picadora")
    + UL([
      `${B("Medicina Herbal (34 preparados):")} pestaña ${B("Boticario")} con el <em>Códice de Medicina Herbal</em>, lotes ×2, cataplasmas, Antiplaga y 9 especies botánicas silvestres al forrajear (18+).`,
      `${B("Medica Plantarum (99 ingredientes y 41 pociones):")} forrajeo en 10 biomas con Naturaleza (<code>5+/11+/18+</code>, o <code>7+/13+/20+</code> en Picadora), cuaderno de fórmulas (<code>d100 &lt; 4×N</code>, <code>−10 %</code> en Picadora), deformulación con <em>Suministros de alquimista</em>, sustituciones (Kudzu, Escoba escocesa, Piedra viva) y filtros rápidos.`,
      `${B("Picadora independiente del Herbolario:")} selector en la cabecera de la ventana (<em>Automático / Activada / Desactivada</em>) que escala <code>+2</code> a las CDs de recolección, toxicidad, Medicina Herbal y Medica Plantarum.`,
      `${B("Armas y Armaduras Ampliadas (1.78.5+):")} expone los 360 objetos botánicos y alquímicos de Chult al Generador de Botín y a las Tiendas (<em>Herbolario y Boticario</em> y <em>Mercader de Chult</em>).`
    ])
  )],

  ["changelog", "Historial de actualizaciones", PAGE(
    HERO(
      "fa-solid fa-clock-rotate-left",
      "Historial de actualizaciones",
      "Resumen de las últimas versiones del módulo y sus mejoras principales.",
      ["v1.50.47", "v1.50.46", "v1.50.45", "v1.50.44", "v1.50.43", "v1.50.42", "v1.50.41", "v1.50.40", "v1.23.2", "v1.23.1", "v1.23.0", "v1.22.11", "v1.22.10", "v1.22.9", "v1.22.8", "v1.22.7", "v1.22.6", "v1.22.5", "v1.22.4", "v1.22.3", "v1.22.2", "v1.22.1", "v1.22.0", "v1.21.6", "v1.21.5", "v1.21.4", "v1.21.3", "v1.21.2", "v1.21.1", "v1.21.0", "v1.20.7", "v1.20.6", "v1.20.5", "v1.20.4", "v1.20.3", "v1.20.2", "v1.20.1", "v1.20.0", "v1.19.3", "v1.19.2", "v1.19.1", "v1.19.0"]
    )
    + T(["Versión", "Novedades principales"], [
      [tag("1.50.47", "rare"), UL([
        `${B("Clima sincronizado con Calendaria:")} nuevo ajuste ${B("Sincronizar clima con Calendaria")} (activado por defecto) que envía el clima diario (<code>clear</code>, <code>drizzle</code>, <code>rain</code>, <code>thunderstorm</code> o <code>fog</code>) a <code>CALENDARIA.api.setWeather()</code>.`,
        `${B("Corrección y pruebas:")} corregida la detección de modo <em>Picadora</em> en la tarjeta de exposición a enfermedades (<code>scripts/diseases.mjs</code>) y ampliadas las pruebas de calendario y enfermedades.`
      ])],
      [tag("1.50.46", "rare"), UL([
        `${B("Pulido general y pruebas:")} corregido el término oficial SRD <em>Cansancio febril</em> en <code>lang/es.json</code> y actualizadas las 8 baterías de pruebas que aún comprobaban cifras anteriores a <code>v1.50</code> (20 remedios, 515 objetos en compendio, +2 a las CD, fases del mal de los temblores, dengue en estirges e incendio sin calima duplicada).`
      ])],
      [tag("1.50.45", "rare"), UL([
        `${B("Escucha opcional de Calendaria:")} nuevo ajuste ${B("Sincronizar día cuando cambia Calendaria")} (apagado por defecto) que escucha <code>calendaria.dayChange</code> e ignora los cambios iniciados por ${btn("Amanecer")} o ${btn("Corregir el día")}.`,
        `${B("Diagnóstico y pruebas:")} nueva fila de aviso si <em>Advance time on rest</em> está activo en Calendaria, pruebas unitarias en <code>tests/calendar-calendaria.test.mjs</code> y <code>README.md</code> actualizado a <code>v1.50</code>.`
      ])],
      [tag("1.50.44", "rare"), UL([
        `${B("Sincronización a hora fija de amanecer:")} nuevos ajustes ${B("Ajustar el reloj a la hora de amanecer")} (activado por defecto) y ${B("Hora de amanecer")} (<code>0</code>–<code>23</code>, por defecto <code>06:00</code>). Al pulsar ${btn("Amanecer")}, el reloj de ${B("Calendaria")} o <code>dnd5e</code> avanza justo hasta esa hora sin retroceder ni saltar días.`
      ])],
      [tag("1.50.43", "rare"), UL([
        `${B("Pulido de integración con Calendaria:")} el editor ${btn("Corregir el día")} muestra ahora el nombre del calendario activo junto a la casilla opcional; ${btn("Amanecer")} y el editor protegen <code>game.time.advance(...)</code> frente a errores de ganchos externos para no desincronizar la Maldición de la Muerte; y el manual documenta la compatibilidad en <em>Antes de empezar</em>.`
      ])],
      [tag("1.50.42", "rare"), UL([
        `${B("Seguridad contra doble avance con Calendaria (v1.4.14):")} el descanso largo grupal del botón ${btn("Amanecer")} ahora envía <code>advanceTime: false</code> en cada personaje para evitar que Calendaria adelante el reloj varias veces seguidas si tienes activada su opción <em>Advance time on rest</em>.`
      ])],
      [tag("1.50.41", "rare"), UL([
        `${B("Compatibilidad directa con Calendaria:")} el botón ${btn("Amanecer")} y el editor de días avanzan el calendario automáticamente (<code>game.time.advance(86400)</code>) incluso si el calendario propio de <code>dnd5e</code> está desactivado, evitando desincronizar el contador de días de la expedición.`,
        `${B("Diagnóstico")} ahora muestra qué calendario está activo (<em>Calendaria</em>, <em>dnd5e</em> o ambos).`
      ])],
      [tag("1.50.31–1.50.40", "rare"), UL([
        `${B("Enfermedades por fases (20/20):")} las tres enfermedades clásicas del libro se integran al sistema de cuatro fases, se añaden once enfermedades nuevas de la selva, aumentan las CD en +2 y el cansancio que da cada una se queda hasta que se cura.`,
        `${B("Remedios y ecosistema:")} veinte remedios herbales sincronizados con ${B("Herbolario y Botica")} de ${B("Armas Ampliadas")}, botín y alijos; integración completa con la Clínica de ${B("Heridas Graves")} (selector de fase 1 a 4 y corrección al limpiar incubaciones).`,
        `${B("Clima vivo y tarjetas:")} cuarenta y cuatro eventos climáticos conectados a las veinte enfermedades con tarjeta automática de exposición al cenar y comprobaciones en vivo en ${B("Diagnóstico")}.`,
        `${B("Manual actualizado:")} nuevas páginas completas para las veinte enfermedades y sus remedios, así como el catálogo de veintidós objetos de expedición.`
      ])],
      [tag("1.23.2", "rare"), UL([
        `${B("Pulido 371/371:")} corregido <code>[object Object]</code> en sustitutos de 3 pociones de <em>Medica Plantarum</em> y completadas las tarjetas de los 6 extras de <em>Hamund</em>.`
      ])],
      [tag("1.23.1", "rare"), UL([
        `${B("Herramientas al nivel de Xanathar:")} componentes, sinergias, fabricación y tablas de Actividades/CD en <em>Suministros de alquimista</em> y <em>Útiles de herborista</em>.`
      ])],
      [tag("1.23.0", "rare"), UL([
        `${B("Tarjetas profesionales en los 371 objetos:")} formato visual unificado con <em>Armas y Armaduras Ampliadas</em> (insignias, rareza, bioma, cargas, CD, cajas de regla y pie de fuente).`
      ])],
      [tag("1.22.11", "rare"), UL([
        `${B("Herramientas ampliadas:")} <em>Útiles de herborista</em> y <em>Suministros de alquimista</em> ahora incluyen contenido, usos oficiales de 5e e integración completa con el módulo.`
      ])],
      [tag("1.22.10", "rare"), UL([
        `${B("Descripciones completas de Medica Plantarum:")} las 41 pociones incluyen uso, tipo de receta, herramienta y sustitutos; los 99 ingredientes incluyen cómo recolectarlos.`
      ])],
      [tag("1.22.9", "rare"), UL([
        `${B("Uso en ingredientes de Medica Plantarum:")} cada ingrediente muestra ahora en qué pociones se utiliza (o su función como reactivo elemental).`
      ])],
      [tag("1.22.8", "rare"), UL([
        `${B("Carpetas de Medica Plantarum:")} los 99 ingredientes ahora se reparten en sus 10 biomas reales; ninguna de las 22 carpetas queda vacía.`
      ])],
      [tag("1.22.7", "rare"), UL([
        `${B("Pulido Foundry v14:")} migrados los efectos de adicción en <code>hamund.mjs</code> a <code>aeChange()</code>.`
      ])],
      [tag("1.22.6", "rare"), UL([
        `${B("Corrección de arranque (<code>main.mjs</code>):")} corregida la importación de <code>MedicaPlantarum</code> y <code>loc</code> para restaurar el <em>Adventure Tracker</em>, el compendio de 371 objetos y la conexión con <em>Heridas Graves</em>.`
      ])],
      [tag("1.22.5", "rare"), UL([
        `${B("Log de compendio:")} confirmación en consola al sincronizar los 371 objetos y 22 carpetas del compendio.`
      ])],
      [tag("1.22.4", "rare"), UL([
        `${B("Puente de catálogo para Armas Ampliadas:")} expone las 360 hierbas, ingredientes, remedios y pociones de Chult al Generador de Botín y a las Tiendas.`
      ])],
      [tag("1.22.3", "rare"), UL([
        `${B("Deformulación y limpieza de iconos:")} deformulación de pociones con <em>Suministros de alquimista</em>, filtros rápidos en Medica Plantarum y sustitución de iconos <code>.webp</code> por SVG nativos.`
      ])],
      [tag("1.22.2", "rare"), UL([
        `${B("Compatibilidad v14 / dnd5e 6.1.1 / Midi-QOL / AC5e:")} migrados los Active Effects de Medica Plantarum a <code>aeChange()</code>, velocidades v14 e inventario de 13 tipos de daño.`
      ])],
      [tag("1.22.0–1.22.1", "rare"), UL([
        `${B("Medica Plantarum integrada:")} 99 ingredientes botánicos en 10 biomas, 41 fórmulas de pociones, cuaderno de aprendizaje, sustituciones y pestaña propia en el Herbolario.`
      ])],
      [tag("1.21.4–1.21.6", "rare"), UL([
        `${B("Interruptor independiente de Picadora y UI:")} selector propio del Herbolario (Automático / Activada / Desactivada), arreglo de pestañas <code>ApplicationV2</code>, ventana opaca y coste dinámico de hierbas.`
      ])],
      [tag("1.21.3", "rare"), UL([
        `${B("Picadora de carne en Herbolario:")} añade <code>+2</code> a toxicidad, recolección dirigida (CD 27) y salvaciones de adicción/envenenamiento de Medicina Herbal, sincronizado con Heridas Graves.`
      ])],
      [tag("1.21.2", "rare"), UL([
        `${B("Forrajeo silvestre de Medicina Herbal:")} las 9 especies botánicas naturales pueden encontrarse ahora al forrajear en su bioma con 18+, manteniendo los 25 preparados alquímicos en la pestaña ${B("Boticario")}.`
      ])],
      [tag("1.21.1", "rare"), UL([
        `${B("Toxicidad y adicciones de Medicina Herbal:")} las sustancias ingeridas comparten toxicidad de Hamund, adicción automática y recuperación en descanso largo para <em>Hoja de desollador</em> y <em>Lágrimas de amapola</em>, envenenamiento en <em>Estíptico</em>/<em>Brebaje hobgoblin</em> y <code>+1</code> cansancio al caducar.`
      ])],
      [tag("1.21.0", "rare"), UL([
        `${B("Medicina Herbal integrada con Hamund:")} añadidos el ${B("Códice de Medicina Herbal")}, la dote ${B("Boticario")}, ${B("Hierbas medicinales")} y los 34 objetos herbales al compendio (229 objetos) y a la nueva pestaña ${B("Boticario")} (lotes ×2, −50 % con Códice, CD de Boticario, cataplasmas, Antiplaga y 17 Active Effects).`
      ])],
      [tag("1.20.7", "rare"), UL([
        `${B("Notas de actualización y documentación:")} completadas las notas susurradas al DJ para toda la serie <code>1.20.1–1.20.7</code> y actualizada la guía del Herbolario en el README.`
      ])],
      [tag("1.20.6", "rare"), UL([
        `${B("Puente de toxicidad y API:")} añadido <code>herbStatus(actor)</code> en la API de Hamund para integración con Heridas Graves y documentado <code>ExpedicionChult.openHerbalism()</code> en la página de macros.`
      ])],
      [tag("1.20.5", "rare"), UL([
        `${B("Campamento, HUD y permisos:")} botón ${B("Herbolario de Hamund")} en Campamento, insignia verde de hierba activa en el HUD de Chult (clic directo), Mercader Harry/Mona/Dar solo para el DM y limpieza automática al caducar o borrarse el ActiveEffect.`
      ])],
      [tag("1.20.4", "rare"), UL([
        `${B("Pulido de ficha y ventana:")} toxicidad al usar hierbas desde la hoja, cargas máximas en el compendio, iconos botánicos en todas las pestañas y botón para limpiar la hierba activa.`
      ])],
      [tag("1.20.3", "rare"), UL([
        `${B("Active Effects automáticos de Hamund:")} más de 35 hierbas aplican sus efectos directos en la ficha (CA, movimiento, sentidos, resistencias, inmunidades, iniciativa y ventaja/desventaja) con compatibilidad total con Midi-QOL, AC5e y Nik's.`
      ])],
      [tag("1.20.2", "rare"), UL([
        `${B("Pulido de Herbolario y Diagnóstico:")} Diagnóstico comprueba los 192 objetos completos del compendio, apilado automático de hierbas sin cargas en el inventario y actividades de salvación ampliadas.`
      ])],
      [tag("1.20.1", "rare"), UL([
        `${B("Herbolario de Hamund al completo:")} textos íntegros traducidos en las 168 hierbas, los 6 extras y el trasfondo, iconos botánicos diferenciados, actividades de salvación/daño en dnd5e y nueva pestaña ${B("Mercader Harry")} en la ventana.`
      ])],
      [tag("1.20.0", "rare"), UL([
        `${B("Expansión Hamund's Herbalism Handbook:")} 168 hierbas en 8 biomas, forrajeo automático (16+ común, 21+ rara), ventana ${B("Herbolario de Hamund")} (recolección dirigida CD 25, uso con toxicidad opcional, tinturas y catálogo A–Z), dotes, conjuros, trasfondo y hierbas en alijos/botín.`
      ])],
      [tag("1.19.3", "rare"), UL([
        `${B("Aviso de actualizaciones:")} tarjeta susurrada al DJ en el chat al actualizar de versión con el resumen de novedades, además de este historial al día.`
      ])],
      [tag("1.19.2", "rare"), UL([
        `${B("Manual actualizado:")} documentada la sincronización del modo <em>Picadora de carne</em> con <em>Heridas Graves</em> y <em>Armas Ampliadas</em>, el uso de <em>Hierbas medicinales</em> en la Clínica y el acceso directo de heridas en <em>Necesidades</em>.`
      ])],
      [tag("1.19.1", "rare"), UL([
        `${B("Sinergia ampliada con Heridas Graves:")} desglose de heridos por personaje en el tooltip de <em>Atender heridos</em> y despliegue automático en <em>El grupo</em> con insignia roja para abrir la Clínica sobre el paciente.`
      ])],
      [tag("1.19.0", "rare"), UL([
        `${B("Reglas exportables:")} botones ${B("Exportar")} e ${B("Importar")} JSON en Reglas y edición directa de los nuevos modificadores del clima.`,
        `${B("Brújula y HUD:")} botón rápido para deshacer el último hexágono en la brújula e indicadores en el HUD para armadura en calor y pólvora mojada.`
      ])],
      [tag("1.18.0", "rare"), UL([
        `${B("Clima táctico y armadura en calor:")} armadura pesada en calor y media/pesada en calor extremo (+2 CD y salvación aunque beban), cielo despejado (−2 orientación), lluvia ligera (−2 cazar), lluvia intensa (+2 orientación), niebla (+2 cazar) y pólvora mojada con Armas Ampliadas.`,
        `${B("Flash Token Bar ampliado:")} soporte también en Orientación (modo jugador) y ajuste opcional para envío automático en salvaciones.`,
        `${B("Guardias en un clic:")} botón ${B("Auto-asignar")} en Campamento para repartir los 3 turnos de guardia equilibradamente.`
      ])],
      [tag("1.17.16", "rare"), UL([
        `${B("Pulido de Flash Token Bar:")} protección contra peticiones o registros duplicados, aviso cuando no hay tiradas pendientes y pruebas de compatibilidad.`
      ])],
      [tag("1.17.15", "rare"), UL([
        `${B("Flash Token Bar en Campamento y Marcha:")} botón ${B("Pedir con Flash")} también en Campamento y Marcha de hoy para pedir pruebas de habilidad y calcular automáticamente lo conseguido.`
      ])],
      [tag("1.17.14", "rare"), UL([
        `${B("Flash Token Bar 5e:")} botón ${B("Pedir con Flash")} en las tarjetas de salvación para enviar las tiradas a los jugadores y registrar los resultados automáticamente al completarse.`
      ])],
      [tag("1.17.13", "rare"), UL([
        `${B("Pulido general:")} desplazamiento preservado también en Reglas y Diagnóstico, y auditoría completa de scripts y claves i18n sin errores.`
      ])],
      [tag("1.17.12", "rare"), UL([
        `${B("Armas Ampliadas y encuentros:")} detección en Diagnóstico, botón de botín de ${B("Armas Ampliadas")} en encuentros con tesoro, etiqueta de categoría y amenaza en tarjetas de encuentro y subtablas sin enlaces duplicados.`
      ])],
      [tag("1.17.11", "rare"), UL([
        `${B("Campamento y Marcha ordenados y sin salto de scroll:")} preservado el desplazamiento al elegir actividades, guardias o roles, y organizada la ventana de Campamento en secciones claras con cabeceras de columna.`
      ])],
      [tag("1.17.10", "rare"), UL([
        `${B("Necesidades en Campamento:")} muestra cuánta agua, comida, pienso, ungüento e incienso necesita el grupo hoy frente a lo disponible, y corrige el aviso de agua hervida cuando se elige ${B("Montar campamento")}.`
      ])],
      [tag("1.17.9", "rare"), UL([
        `${B("HUD profesional:")} suministros en cápsulas compactas con estado de pienso y alerta de repelente incluso en <code>0</code>, barra diferenciada para las CD del DM y clic en los retratos del HUD para abrir la hoja.`
      ])],
      [tag("1.17.8", "rare"), UL([
        `${B("PNJ preparados por defecto:")} los PNJ (no bestias) ya no piden comida, agua ni ungüento repelente y son inmunes a enfermedades, cansancio y calor; el DJ puede activarles cualquier necesidad desde ${B("El grupo")} cuando quiera. Las bestias conservan comida (pienso) y agua.`,
        `${B("Buscar pienso (marcha y campamento):")} nueva actividad de Supervivencia (CD de forrajeo) que suma <code>2d6 + SAB</code> lb de pienso a la reserva del grupo.`
      ])],
      [tag("1.17.7", "rare"), UL([
        `${B("Compatibilidad Midi / AC5e / Nik's / DnD5e 6.1:")} enfermedades y efectos usan <code>type</code> de Foundry v14 y <code>movement.speeds.walk</code> de DnD5e 6, e <code>initCompat()</code> engancha <code>preRollAttackV2</code> y <code>postBuild*RollConfig</code>.`
      ])],
      [tag("1.17.6", "rare"), UL([
        `${B("Foundry v14 al día:")} los efectos de ambrosía y desgaste de constructos usan <code>type</code> nativo de v14 y <code>VERSION</code> queda sincronizada con <code>module.json</code>.`
      ])],
      [tag("1.17.5", "rare"), UL([
        `${B("Encuentros y DnD5e 6.x:")} corregido el error <code>gmOnly is not defined</code> en <code>runCheck()</code> al lanzar encuentros de viaje y actualizadas las rutas de bonificadores en orientación (<code>roll.bonus</code> / <code>rolls.ability.*</code>).`
      ])],
      [tag("1.17.4", "rare"), UL([
        `${B("Historial al día:")} este manual y el README del módulo nombran la versión actual (el README seguía pidiendo descomprimir la 1.14.1).`
      ])],
      [tag("1.17.3", "rare"), UL([
        `${B("Iconos nuevos:")} poción del Vigía (normal), Reconstituyente (menor), sales de rehidratación, polvos secantes y tónico de jengibre.`
      ])],
      [tag("1.17.2", "rare"), UL([
        `${B("Tablas oficiales y subtablas:")} el generador resuelve los <code>@embed</code> de las tablas de <em>Tomb of Annihilation</em> (detectando alijos y exploración en ríos, costa, montañas, ruinas y páramo), y la tarjeta del DM tira automáticamente en español las subtablas de <em>Exploradores</em>, <em>Exploradores muertos</em>, <em>Estatua de Ubtao</em>, <em>Plantas raras</em> y <em>Botín</em>.`,
        `${B("Alijos y Heridas Graves:")} añadidos torniquete, férula y variantes superiores en Picadora de carne (<code>TABLES_VERSION = 4</code>).`
      ])],
      [tag("1.17.1", "rare"), UL([
        `${B("Detalles:")} la tarjeta de la mañana dice de dónde sale la ventaja, el diario apunta el tratamiento perdido por no descansar y los remedios van en su propio grupo en ${B("Preparar pociones")}.`
      ])],
      [tag("1.17.0"), UL([
        `${B("Cuidados más claros:")} el tratamiento de la clínica caduca al amanecer si no hay descanso largo, y el DJ tiene ${B("Cuidados de los enfermos")} en Herramientas para corregir fase, tratamiento y remedio.`
      ])],
      [tag("1.16.0"), UL([
        `${B("Remedios para todas las enfermedades:")} también para el mal de los temblores, las sanguijuelas y la fiebre de la bruma azul. Sin Heridas Graves se preparan en el campamento con ${B("Preparar pociones")}.`
      ])],
      [tag("1.15.1"), UL([
        `${B("Remedios más a mano:")} en el compendio de objetos y en el Botiquín del explorador de los alijos; se pueden dar a otro (objetivo o ${B("Dar remedio")} en la clínica). El HUD marca en verde la enfermedad tratada o con remedio.`
      ])],
      [tag("1.15.0"), UL([
        `${B("Enfermedades en la clínica de Heridas Graves:")} pestaña Enfermedades, tratar a cada enfermo con Medicina (ventaja en su salvación; por 10 o más, baja una fase), remedios de la selva con +1d4 y el historial del paciente.`
      ])],
      [tag("1.14.1"), UL([
        `${B("Enfermedades más completas:")} actividad ${B("Cuidar enfermos")}, curas con magia desde una tarjeta del DJ, sin PG en el descanso largo cuando toca, la tarjeta de la mañana con la fase a la que pasa cada uno, el botón ${B("Exponer")} que se marca al usarlo y el paludismo en incubación visible para el DJ.`
      ])],
      [tag("1.14.0"), UL([
        `${B("Enfermedades de la selva:")} paludismo, disentería, pie de pantano, podredumbre fúngica, viruela de mosca y ceguera de la jungla, por fases (inspiradas en Pathfinder 2e), con incubación y recaída del paludismo, contagios del propio viaje y botón ${B("Exponer")} en los encuentros.`
      ])],
      [tag("1.13.1"), UL([
        `${B("Pociones desde la hoja:")} se pueden usar desde el inventario o un HUD y se beben igual que con los botones de Marcha y Campamento; si no es momento (de noche o sin expedición), avisa y no se gasta.`,
        `${B("Duración por turno:")} lo bebido en marcha dura hasta acampar y lo bebido en el campamento cubre campamento y guardia (antes duraba hasta el amanecer y una Poción del vigía de día valía también para la guardia).`,
        `${B("Poción del vigía normal y superior:")} anulan también el −5 de la noche en la guardia, como dice su descripción.`,
        `${B("Compendio de objetos:")} el paquete trae su base de datos, y el ${B("Paquete de explorador")} ya no se confunde con una poción.`
      ])],
      [tag("1.13.0"), UL([
        `${B("Generador de encuentros con filtro:")} nuevo botón en la cabecera del panel (disponible incluso antes de empezar el día) para filtrar por ${B("Batalla")}, ${B("Alijo")} o ${B("Social / Peligro")}, escoger un encuentro concreto o aleatorio, abrir alijos directos y lanzar encuentros de prueba o adicionales.`
      ])],
      [tag("1.12.1"), UL([
        `${B("Sinergia con Heridas Graves:")} la actividad ${B("Atender heridos")} muestra cuántas heridas activas tiene el grupo y abre la clínica enfocada en el primer compañero herido.`
      ])],
      [tag("1.12.0"), UL([
        `${B("Guardias vacías:")} aviso visual en Campamento si falta algún turno de guardia por cubrir.`,
        `${B("Vigilancia en Marcha:")} la cabecera muestra el umbral de encuentros actual y la Percepción pasiva del mejor vigía.`,
        `${B("Alquimia tier 2 (modular):")} quienes tengan útiles de herborista o alquimista y 2 hierbas medicinales pueden destilar pociones Normales (CD 15).`,
        `${B("README y pruebas:")} documentación externa al día y suite de pruebas automáticas en <code>tests/run-tests.mjs</code>.`
      ])],
      [tag("1.11.0"), UL([
        `${B("Manuales renovados:")} diseño editorial unificado en todo el manual integrado y en las 22 páginas del diario de reglas.`,
        `${B("Vista previa de orientación (modular):")} muestra bajo el orientador la CD estimada, el cartógrafo, tormenta y ventaja por hexágono revisitado.`,
        `${B("Alquimia de campamento (modular):")} nueva actividad ${B("Destilar poción menor")} (CD 12, ventaja con hierbas medicinales).`,
        `${B("Diagnóstico de objetos:")} comprueba y repara las 9 pociones de expedición en su compendio.`,
        `${B("Correcciones:")} arreglada la importación de necesidades en Campamento y mostrado el bono de Poción del explorador en tarjetas de orientación.`
      ])],
      [tag("1.10.0"), UL([
        `${B("Pociones de expedición (8 h / turno):")} 9 pociones en 3 tiers (Explorador, Vigía y Reconstituyente) en su propio compendio, alijos y botones rápidos.`,
        `${B("Cartógrafo mejorado:")} escala con pericia en Supervivencia y útiles de cartógrafo (−1 extra) y da ventaja en hexágonos ya visitados.`,
        `${B("Conjuros de viaje y campamento:")} Pasar sin rastro, Pequeña choza de Leomund y Alarma; aviso de comida fresca sobrante.`
      ])],
      [tag("1.9.0"), UL([
        `${B("Marcha de hoy:")} tiradas de recolección durante el viaje, botón para ausentes y resumen previo al acampar.`,
        `${B("Ayuda modular:")} rol único Ayuda con 4 modos de dado escalable (<code>1d4</code>–<code>1d10</code>), Potenciar característica y aviso sin vigías.`
      ])],
      [tag("1.8.0–1.8.2"), UL([
        `${B("Dotes de campamento:")} Chef, Ambrosía y Mantenimiento de constructos.`,
        `${B("Ecosistema:")} hook <code>expedicion-chult.cacheOpened</code> y cola segura de compendios (<code>pack-lock</code>).`
      ])]
    ])
  )],

  ["api", "Para macros", PAGE(
    HERO("fa-solid fa-terminal", "API y Hooks para macros", "Funciones públicas expuestas en el objeto global <code>ExpedicionChult</code>.")
    + CODE([
      "ExpedicionChult.open();                 // panel del DJ",
      "ExpedicionChult.openMarch();            // ventana «Marcha de hoy»",
      "ExpedicionChult.openCamp();             // ventana de campamento",
      "ExpedicionChult.openHerbalism();        // ventana de Herbolario de Hamund",
      "await ExpedicionChult.startDay();       // y endTravel(), resolveCamp(), dawn()",
      "ExpedicionChult.reserve();              // estado de la reserva del grupo",
      "await ExpedicionChult.changeReserve({ water: 5 });",
      "ExpedicionChult.needs(actor);           // perfil de necesidades e inmunidades",
      "await ExpedicionChult.setNeed(actor, \"food\", false);",
      "await ExpedicionChult.setDay(21);       // corrige el día y la Maldición",
      "await ExpedicionChult.syncManual({ force: true });     // rehace el manual",
      "await ExpedicionChult.syncItemsPack({ force: true });  // rehace el compendio de pociones",
      "await ExpedicionChult.diagnostics();    // lista de comprobaciones",
      "await ExpedicionChult.undoStep();       // deshace el último hexágono",
      "await ExpedicionChult.summary();        // tarjeta y página de resumen",
      "ExpedicionChult.diseaseKeys();          // lista de las 20 enfermedades",
      "await ExpedicionChult.applyDisease(actor, 'malaria', { stage: 1, incubate: true });",
      "await ExpedicionChult.cureDisease(actor, 'malaria');",
      "Hooks.on(\"expedicion-chult.newDay\", (day) => {});"
    ].join("\n"))
    + CALLOUT("tip", "fa-solid fa-plug", "Hooks disponibles", UL([
      "<code>expedicion-chult.state</code>: al cambiar el estado del día.",
      "<code>expedicion-chult.encounter</code>, <code>.openMarch</code>, <code>.openCamp</code>, <code>.campResolved</code>, <code>.newDay</code>, <code>.dayChanged</code>, <code>.longRest</code>, <code>.arrived</code>, <code>.cacheOpened</code>."
    ]))
  )]
]);
