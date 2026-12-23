# Expedición por Chult

El día de viaje por Chult con un botón por fase, sobre el mapa, los hexágonos, el token del grupo y el contador de días de *Tomb of Annihilation*. Sustituye al Rastreador de Aventuras oficial sin tocar la aventura.

- **Foundry VTT** 13–14 · **dnd5e** 5.3.3–6.1.1 (reglas de 2014)
- **Requiere** el módulo oficial *Tomb of Annihilation* (`dnd-tomb-annihilation`).
- **Recomendados**: Heridas Graves e Inspiración Heroica (con la suerte de Afortunado dentro). Compatible con Midi-QOL, DAE, AC5e, Dice So Nice, Tidy 5e y Rest Recovery.
- **Manuales y objetos**: incluye los compendios **Expedición por Chult · Manual y reglas** y **Expedición por Chult · Objetos y pociones** (9 pociones de expedición, **20 remedios** herbales de la selva y las 168 hierbas + dotes, conjuros y trasfondo de *Hamund's Herbalism Handbook*).
- **Enfermedades (v1.50+)**: sistema unificado de **20 enfermedades de la selva en 4 fases** (+2 a las CD, descanso largo bloqueado mientras haya cualquier enfermedad activa), vinculadas a 44 eventos climáticos y a la Clínica de *Heridas Graves*.
- **Calendaria (v1.50.41+)**: compatible directamente con **Calendaria** (aunque desactive el calendario de `dnd5e`). **Amanecer** avanza automáticamente hasta la **Hora de amanecer** configurable (por defecto `06:00`), envía `advanceTime: false` para evitar dobles avances con *Advance time on rest*, ofrece escucha opcional de `calendaria.dayChange` (apagada por defecto) y avisa en **Diagnóstico** si *Advance time on rest* está activo.

## Instalar

1. Descomprime el zip del módulo (`expedicion-chult-vX.Y.Z.zip`, la versión más reciente) en `Data/modules/` (tiene que quedar `Data/modules/expedicion-chult/module.json`).
2. Actívalo en el mundo. La primera vez que entra el DM se crean cinco tablas en la carpeta «Expedición por Chult».
3. Abre el compendio **Expedición por Chult · Manual y reglas** (se rellena solo cuando entra el DM): empieza por «Antes de empezar».
4. En el panel, **Herramientas → Diagnóstico de la expedición** comprueba que todo está en su sitio y arregla lo que puede con un clic.

## Cómo saber qué hacer

- Bajo la cabecera del panel, una **línea de guía** dice siempre qué toca ahora y qué hará el botón principal.
- El **?** de la cabecera abre la página del manual de ese momento.
- Todos los botones explican lo que hacen al pasar el ratón por encima.

## Abrir el panel (DM)

- En la escena **Mapa de Chult**, el botón del Rastreador de Aventuras del panel de Chult y el del calendario abren la Expedición (se puede volver al oficial en los ajustes del módulo).
- O con una macro de tipo script: `ExpedicionChult.open();`
- O con un atajo de teclado: Configurar controles → Expedición por Chult (sin tecla por defecto).

Los jugadores no abren nada: el campamento y las salvaciones les llegan solos.

## Un día

1. Elige ritmo, medio (a pie o en canoa), orientador (con **vista previa modular de CD**, cartógrafo y ventaja en hexágonos revisitados; también guías PNJ), qué hace cada uno en la marcha —cada jugador lo elige en la ventana **Marcha de hoy**, que se abre en cada amanecer: vigilar, **ayudar al orientador** (+1d6, + competencia en Supervivencia), **cartografiar** (−2 a la CD de orientación de hoy, más la competencia en Supervivencia), o **recoger** (forrajear, cazar al paso, buscar agua, alijos o hierbas; una persona por actividad, con desventaja si viajan)— y, si quieres, el **destino** (un lugar del mapa o un hexágono con la diana). Se recuerda de un día a otro.
2. **Empezar el día**: quién se pone **ungüento repelente** (1 aplicación por personaje; en el modo paso a paso, con una ventana), clima secreto (cielo, temperatura y niebla matinal), orientación secreta con la CD de la zona y hexágonos del día. Con tormenta pregunta «Refugiarse» o «Seguir».
3. Visto el clima, y hasta el primer paso, **Quedarse hoy** convierte el día en un día en el sitio. **Brújula**: cada clic mueve el token un hexágono (si están perdidos, un d6 secreto decide adónde van de verdad). Con destino, la flecha del camino va resaltada y **Avanzar por la ruta** mueve solo hasta un encuentro, la llegada o el final de los hexágonos de hoy. Encuentro de la mañana tras el primer tramo y de la tarde tras el último, con quién lo detecta y **a qué distancia**; **Colocar criaturas** las pone, ocultas, en la escena del combate. Al pasar por un lugar del mapa, el DM recibe su tarjeta.
4. **Final del viaje**: tarjeta «Final del viaje del día» para todos y se abre el **Campamento** a cada jugador.
5. **Campamento**: cada jugador elige qué hace su personaje (cazar, pescar, forrajear, buscar agua, montar campamento, explorar, hierbas, **Bayas del bien**, **cocinar golosinas** con la dote Chef o Ambrosía, atender heridos o descansar), tira desde su ventana y elige turno de guardia; quien recogió algo de día tira también eso y, **cansado**, hace su actividad de noche con desventaja. Cada tirada saca una tarjeta en el chat para todos, y las dos ventanas explican cada actividad con las CD de hoy («¿Qué hace cada actividad?»). **Dotes y rasgos**: Chef y Ambrosía dan golosinas (al alba y al cocinar de noche) y la comida del descanso corto (con Canalizar Divinidad, que cura enfermedades); un constructo con **Mantenimiento** necesita cada noche a alguien competente con herramientas y 5 po, o acumula fases de desgaste. El DM tira por los ausentes. Las bestias del grupo no hacen actividades ni guardias (se cambia en «El grupo») y comen **pienso**; sin pienso, comida normal, el doble. La comida cazada, pescada o forrajeada se come esa noche y lo que sobra se estropea.
6. **Resolver campamento**: enciende un **bloque de incienso** si el DM lo deja marcado, suma lo conseguido y la lluvia de los recolectores, hierve el agua, reparte agua y comida de la **reserva del grupo** y pide las salvaciones a quien le falte (el cansancio solo se aplica al fallar). Después se tira el encuentro nocturno, con el turno de guardia en que ocurre.
7. **Amanecer**: salvación contra el mal de los temblores para quien no lleve ungüento, salvaciones de quien ya está enfermo, descanso largo si ardió el incienso (regla de la casa; preguntar, siempre o nunca), día +1 (Maldición de la Muerte), una página nueva en el **Diario de la expedición** y las cifras del día en el **Resumen de la expedición**.

Las tarjetas del amanecer, del final de la marcha y de la cena traen un texto para leer en voz alta según la zona, que no se repite dos días seguidos. Al terminar la marcha, el camino del día queda dibujado en el mapa de Chult (por defecto, sólo para el DM).

Todo se puede corregir a mano: clima con el lápiz, «perdidos» con su insignia, volver a tirar la orientación o un encuentro, o mover el token sin brújula.

En **automático**, si el amanecer se corta (un error, una recarga, un dado 3D que no termina), el botón pasa a **Terminar el amanecer** y lo acaba entero. Si una acción lleva más de 30 s sin terminar, el panel ofrece soltarla.

## Reserva: de los inventarios y de vuelta

**Cargar desde los inventarios** enseña qué lleva cada uno y en qué se convierte; se carga lo marcado.

| En el inventario | En la reserva | El objeto |
| --- | --- | --- |
| Raciones | 1 ración = 1 día de comida (1 lb con la regla por defecto) | Sale del inventario |
| Comida de dnd5e 6.1 (nutritiva) / bebida (hidratante) | Sus libras / 8 lb = 1 galón | Sale del inventario |
| Odre o cantimplora / jarra de agua / barril de agua | ½ / 1 / 40 galones | Se queda, vacío |
| Ungüento repelente | 20 aplicaciones por frasco (o las que le queden) | Sale del inventario |
| Bloque de incienso repelente | 1 bloque cada uno | Sale del inventario |
| Recolector de lluvia, canoa | Se cuentan | Se quedan |

**Devolver a los inventarios** reparte raciones enteras entre quienes comen y llena los recipientes que se vaciaron al cargar.

## Magia y objetos de supervivencia

Crear o destruir agua (10 galones por nivel del espacio), Crear comida y agua, Bayas del bien, Purificar comida y bebida (también como ritual), jarra de agua infinita y jarra alquímica. Se lanzan desde la ventana del campamento (gasta el espacio) o desde la hoja como siempre: el módulo lo apunta y lo suma en la cena. Con la regla añadida **Bayas del bien (alternativa)**, Bayas del bien se lanza desde su actividad: primero hay que encontrar bayas frescas, y con un 1 natural salen «bayas» malas (venenosas o fruta del mono danzarín; sólo lo sabe el DM). La comida mágica se come primero y la que sobra se estropea.

## El grupo: necesidades y protecciones

El panel lee de cada hoja quién no come o no bebe (constructos y no muertos, también por raza; forjados, autognomos, renacidos, anillo de sustento), quién no enferma (amuleto de salud, Salud divina, Pureza de cuerpo), quién es inmune al cansancio y quién aguanta el calor (resistencia al fuego). Un clic en el icono lo corrige.

## Días, Maldición de la Muerte y herramientas

- **Clic en el día** del panel para corregirlo hacia atrás o hacia delante: la Maldición de la Muerte de cada personaje maldito queda en −1 punto de golpe máximo por día. Con el calendario de dnd5e, puede mover también la fecha.
- **Herramientas**: diagnóstico con arreglos de un clic, resumen de la expedición, deshacer el último hexágono, cancelar el día de hoy (el grupo vuelve a su hexágono de salida), borrar el historial por partes (registro, diario y cifras del resumen, tarjetas, rastro en el mapa, día, reserva, hambre, enfermedades), deshacer con la copia que se guarda antes, y quitar del grupo a los miembros que ya no existen.

## HUD de Chult

El panel de Chult de la aventura (encima de la lista de jugadores) gana un bloque de la expedición:

- **Todos**: la zona y la temperatura y niebla además del cielo. Si el grupo está perdido, los jugadores ven «Zona: desconocida» y desaparecen el terreno y la amenaza de la aventura.
- **Todos, con el ajuste «Completo»**: día y fase («Viaje · 1/2 hexágonos»), agua y comida con los días que dan con el clima de hoy (en rojo si no llega a un día) y el retrato de cada miembro con su cansancio, sus enfermedades y sus heridas graves (Heridas Graves).
- **Solo el DM**: las CD de hoy en esa zona y el d20 que pide un encuentro.

El ajuste **HUD de Chult para los jugadores** elige entre completo, básico (zona y clima) o nada.

## Con otros módulos

- **Dice So Nice**: dados con los colores de la expedición (azul el clima, verde la jungla, rojo los encuentros, naranja la hoguera, dorado los alijos) sin tocar los dados preferidos de nadie. Los del clima los ve rodar toda la mesa si su tarjeta es pública; la orientación, los encuentros y el d6 de perdidos, solo el DM. Ajuste **Dados temáticos**.
- **Inspiración Heroica** (con la suerte de Afortunado): las salvaciones y las actividades se tiran en el cliente de cada jugador con las tiradas de dnd5e, así que sus avisos salen al caer el dado y cuenta el dado repetido. No se ofrece repetirlas luego desde el chat (el resultado ya se aplicó). La orientación secreta la tira el DM sin mensaje ni avisos.
- **Gestas** (añadido, no oficial): un 20 natural en una actividad del campamento da 1 de inspiración (la de Inspiración Heroica o la de dnd5e). Se apaga en Reglas de la expedición.
- **Midi-QOL y Automated Conditions 5e**: el mal de los temblores da desventaja en pruebas y ataques con las flags de Midi o, sin Midi, desde la propia Expedición; AC5e suma sus ventajas y desventajas (cansancio incluido) a todas las tiradas de la expedición.
- **Heridas Graves**: hierbas y «Atender heridos» en el campamento, sus objetos en los alijos y sus heridas graves en el HUD. Con Heridas Graves 3.9 o posterior, además, las enfermedades se tratan en la clínica (pestaña *Enfermedades*), «Cuidar enfermos» la abre y los remedios de la selva se fabrican en *Suministros*.
- **Armas y Armaduras Ampliadas** (1.59.0 o posterior): al abrir un alijo (del campamento o de un encuentro), puede añadir hallazgos de su arsenal —armas con Marca o de material especial, armadura ligera, maderas y materiales de la selva, aceites, venenos y munición— en una tarjeta para el DM con «Entregar», «Abrir en el Generador» y «Descartar». Se activa y se ajusta la probabilidad en los ajustes de Armas Ampliadas.
- **Rest Recovery**: si su comida y agua está activa, gastaría raciones en el descanso largo además de la cena. El panel lo avisa y la pausa con un clic mientras dure la expedición (y la devuelve igual).

## Zonas y CD

La jungla se divide por la distancia a la costa o a un lago: **jungla costera** (1–3 hexágonos), **jungla** (4–6) y **jungla profunda** (7 o más); la amenaza de muertos vivientes mayor sube un nivel. Cada zona tiene su CD de orientación, forrajeo, caza o pesca y búsqueda de agua.

## Reglas de la expedición

Ajustes del módulo → **Reglas de la expedición** (todo modular: ayuda en marcha, Potenciar característica, pociones 8 h, alquimia tier 1/2, vista previa de orientación, conjuros de viaje y aviso de comida fresca): todas las CD por zona, modificadores, tabla de clima, agua y comida, encuentros, salvaciones, reglas añadidas una a una y el **modo picadora de carne** (+2 a las CD y a las salvaciones, más encuentros, y alijos mejores). **Solo reglas oficiales** apaga todo lo que no está en la aventura ni en los libros.

## Tablas

- **Encuentros: jungla costera, jungla y jungla profunda** (d100). Ordenadas de tranquilo a peligroso: la amenaza de no-muertos suma +15 (menor) o +30 (mayor). Cada resultado enlaza su página del apéndice B. Fuera de la jungla se usan las tablas de la aventura.
- **Alijo abandonado** (d20) con comida, agua, repelente, recolector, material de Heridas Graves, pociones y monedas.
- **Botín extra** (d8) que se añade con la picadora de carne (además se tira el alijo dos veces y se queda el mejor).

Un alijo sale de un encuentro o al explorar los alrededores con 18–20 (17–20 con picadora): el DM pulsa «Abrir el alijo», elige quién se queda los objetos y lo demás va a la reserva. Las tablas son editables. Si una versión nueva del módulo cambia las tablas, se regeneran y se pierden los cambios hechos a mano.

## Manual y reglas

El compendio **Expedición por Chult · Manual y reglas** se rellena solo cuando entra el DM y se pone al día con cada versión:

- **Expedición por Chult — Manual del módulo**: primeros pasos, el panel, un día en el módulo, el campamento, destino y ruta, encuentros, la reserva y sus conversiones, magia y objetos, necesidades, salvaciones, días y Maldición de la Muerte, textos y resumen, herramientas, otros módulos, ajustes, problemas frecuentes y macros.
- **Reglas de viaje y supervivencia en Chult** (v3): las 22 páginas del journal de la mesa con las reglas de la 1.2 (agua y comida mágicas, quién no come ni bebe, inmunidades, corregir el día). Las reglas añadidas van marcadas «(añadido, no oficial)».

Arrástralos al mundo si quieres editarlos. El JSON del journal está también en `journal/reglas-de-viaje-chult-v3.json` (clic derecho sobre tu journal → Importar datos).

## Para macros

`ExpedicionChult` (o `game.modules.get("expedicion-chult").api`):

| Función | Qué hace |
| --- | --- |
| `open()` / `openMarch()` / `openCamp()` / `openRules()` | Abre el panel, la marcha, el campamento o las reglas. |
| `startDay()` / `endTravel()` / `resolveCamp()` / `dawn()` | Las fases del día. |
| `state()` / `zone()` | Estado del día y zona actual. |
| `reserve()` / `changeReserve({ water, food, … })` / `loadFromInventories()` | Reserva del grupo. |
| `requestSaves(lista)` / `applyDisease(actor, "shivering" \| "leeches" \| "mist")` / `cureDisease(actor, tipo)` | Salvaciones y enfermedades. |
| `rollCache()` / `openCache()` | Alijos. |
| `rules()` / `saveRules(cambios)` / `isMeatgrinder()` | Reglas en uso. |
| `needs(actor)` / `setNeed(actor, clave, true \| false \| null)` | Necesidades y protecciones (null = automático). |
| `provisions(actor)` / `castProvision(actorId, clave, { level })` | Magia y objetos de agua o comida. |
| `setDay(n, { calendar })` / `syncDeathCurse(día)` | Corrige el día y la maldición. |
| `clearHistory(partes)` / `cancelDay()` / `restoreSnapshot()` / `cleanParty()` | Herramientas. |
| `pauseRestRecovery()` / `restoreRestRecovery()` / `syncManual({ force })` / `syncItemsPack({ force })` | Rest Recovery y compendios de manual y objetos. |
| `diagnostics()` / `openDiagnostics()` | Diagnóstico: `[{ id, status, label, detail, fix }]` y su ventana. |
| `undoStep()` | Deshace el último hexágono. |
| `placeCreatures(uuidDeLaPágina, { feet })` | Colocar criaturas de un encuentro en la escena abierta. |
| `summary()` / `dayStats()` | Tarjeta y página del resumen; cifras de cada día. |

Ganchos (`Hooks.on`): `expedicion-chult.state`, `.newDay`, `.dayChanged`, `.stormGo`, `.longRest`, `.campCache`, `.cacheOpened`, `.campResolved`, `.disease`, `.saveResolved`, `.cardAction`, `.panelAction`, `.arrived`.

`expedicion-chult.cacheOpened` sale en el cliente del DM al abrir un alijo (de cualquier origen), después de la tarjeta del resultado, con `{ name, text, total, rolls, extra: { total, name } | null, meatgrinder, recipientId, finderId, zone, terrain, terrainLabel, day, messageId }`.

## Novedades

- **Clima táctico, Flash Token Bar ampliado, reglas portables y HUD (v1.17.1–v1.19.0):**
  - **Reglas portables, brújula y HUD (v1.19.0):** botones *Exportar* / *Importar* JSON y casillas editables para los nuevos modificadores climáticos en *Reglas*, botón rápido para deshacer el último hexágono en la brújula y avisos en el HUD para armadura en calor y pólvora mojada.
  - **Efectos de clima ampliados:** armadura pesada en calor y armadura media/pesada en calor extremo (+2 CD y salvación obligatoria aunque beban agua), cielo despejado (`−2` orientación), lluvia ligera (`−2` cazar), lluvia intensa (`+2` orientación), niebla (`+2` cazar) y pólvora mojada automática con **Armas Ampliadas**.
  - **Flash Token Bar 5e:** botón *Pedir con Flash* en Salvaciones, Campamento, Marcha y Orientación (modo jugador), más ajuste opcional para envío automático en salvaciones.
  - **PNJ y monturas:** PNJ humanoides exentos por defecto (editable por el DM); bestias con necesidad de pienso y nueva actividad *Buscar pienso*.
  - **HUD, Campamento y Encuentros:** píldoras compactas con avisos en tiempo real, resumen *Necesidades de hoy*, preservación de desplazamiento en todas las ventanas, auto-asignación de guardias en un clic y botón de botín de *Armas Ampliadas* en alijos.
- **Generador de encuentros con filtro (v1.13.0):** botón en la cabecera del panel de viaje (activo incluso antes de empezar el día) para filtrar por *Todos*, *Batalla*, *Alijo* o *Social / Peligro*, escoger un encuentro concreto o aleatorio y lanzar tarjetas de prueba o encuentros adicionales.
- **Enfermedades de la selva (v1.14.0):** paludismo, disentería, pie de pantano, podredumbre fúngica, viruela de mosca y ceguera de la jungla, por fases que suben o bajan con cada salvación (idea de Pathfinder 2e), con incubación y recaída del paludismo; se contagian por mosquitos, agua estancada, pies mojados, ruinas y encuentros (botón *Exponer*). Cada una tiene su interruptor y su CD en *Reglas de la expedición*. Desde la 1.14.1: actividad *Cuidar enfermos* (ventaja en las salvaciones de la mañana), curas con magia desde una tarjeta del DM, sin PG en el descanso largo cuando toca y la fase a la que pasa cada uno en la tarjeta de salvaciones.
- **Enfermedades con Heridas Graves (v1.15.0):** si está Heridas Graves 3.9 o posterior, Expedición sigue llevando contagios, fases y salvaciones, y la clínica de HG hace de médico. Pestaña *Enfermedades* con cada enfermo (fase, CD, desde qué día); *Tratar* por paciente y enfermedad, una vez hasta su próxima salvación: Medicina contra la CD con kit, Anteojos del sanitario e inspiración. Supera: ventaja en su próxima salvación; por 10 o más, baja además una fase; falla por 5 o más, se pierde la carga del kit. *Cuidar enfermos* abre esa pestaña en vez de tirar por el grupo. Seis **remedios de la selva** (uno por enfermedad) se fabrican en *Suministros* con los útiles de herborista y, tomados desde la hoja, dan +1d4 a la próxima salvación de su enfermedad. Contagios, fases, curas y tratamientos quedan en el historial del paciente. Sin Heridas Graves todo sigue como antes.
- **Remedios (v1.16.0):** nueve, uno por enfermedad (las seis de la selva y las tres del libro); cada uno da +1d4 a la próxima salvación de su enfermedad. Están en el compendio *Objetos y pociones* y en el *Botiquín del explorador* de los alijos. Se fabrican en la clínica de Heridas Graves 3.9+ o, sin ella, con *Preparar pociones* en el campamento, que ofrece el de cada enfermedad que haya en el grupo (CD 12, ventaja con 1 hierba). Para dárselo a otro, márcalo como objetivo o usa *Dar remedio* en la clínica.
- **Cuidados (v1.17.0):** el tratamiento de la clínica vale para la salvación de la mañana siguiente; si esa noche no hay descanso largo, se pierde al amanecer (el remedio no). En *Herramientas → Cuidados de los enfermos* el DM corrige a mano la fase (sin cansancio; «Curada» la quita), el tratamiento y el remedio de cada enfermo.
- **Pociones desde la hoja (v1.13.1):** las pociones de expedición se pueden usar desde el inventario o un HUD y se beben igual que con los botones de Marcha y Campamento; si no es momento, no se gastan.

- **Marcha de hoy en vivo**: cabecera con el umbral de encuentros actual y la Percepción pasiva del mejor vigía; tiradas de recolección durante el viaje, rol único **Ayuda: …** con 4 modos de dado escalable (`total`, `profMod`, `legacy`, `fixed`), lanzamiento de *Potenciar característica* para anular desventaja y *Pasar sin rastro* (+2 al umbral).
- **Pociones de expedición (8 h / turno)**: 9 pociones en 3 tiers (*Explorador*, *Vigía* y *Reconstituyente*) guardadas en **Objetos y pociones**, con aparición en alijos y botones rápidos de uso.
- **Alquimia de campamento modular**: actividad *Destilar poción menor* (Naturaleza o Medicina CD 12; ventaja usando 1 hierba medicinal) y opción avanzada **tier 2** (CD 15 con competencia en útiles de herborista o alquimista y 2 hierbas).
- **Cartógrafo y orientación**: el cartógrafo aplica su reducción el mismo día (`-2 − BC`, doble con pericia en Supervivencia y `-1` adicional con útiles de cartógrafo) y otorga ventaja al volver a hexágonos ya visitados.
- **Campamento y vigías**: aviso de turnos de guardia vacíos antes de resolver, conjuros *Pequeña choza de Leomund* y *Alarma*, y aviso de comida fresca sobrante.

## Pruebas automáticas

```bash
node tests/run-tests.mjs
```

## Herbolario de Hamund (expansión integrada)

Desde **Herramientas → Herbolario de Hamund**, el botón en **Campamento**, la insignia verde del **HUD de Chult** o `ExpedicionChult.openHerbalism()`, el módulo integra:

- **168 hierbas + 6 extras + Medicina Herbal (34 objetos, Códice y Boticario):** descripciones completas por bioma (8 entornos), 2 dotes, 3 conjuros y trasfondo *Herbolario*, iconos botánicos y 17 hierbas tácticas con actividades de salvación/daño.
- **Automatización y compatibilidad:** 50 hierbas aplican automáticamente su `ActiveEffect` nativo de Foundry v14 (`type: "base"`) tanto desde la ventana como desde la hoja (`dnd5e.postUseActivity`), con flags para **Midi-QOL** (incluyendo `OverTime`), **Automated Conditions 5e (AC5e)** y **Nik's**, más ganchos `preRoll`/`postBuild` (concentración incluida) cuando Midi no está activo.
- **Pestaña Boticario, forrajeo, toxicidad, tinturas y tienda:** forrajeo automático en marcha y campamento (`16–20`: 1 común; `21+`: 1 común + 1 rara), recolección dirigida (`CD 25`), regla opcional de toxicidad (`CON CD 10 + 5 × hierbas usadas`), destilado de tinturas (propio o con **Mona** en 1 día por `+20 %`, solo DM), tienda ambulante de **Harry Holderhek** (con descuento del `20 %`, solo DM), aparición en alijos/botín y puente `ExpedicionChult.hamund.herbStatus(actor)` para *Heridas Graves*.

## Vocabulario oficial y atribución

Los textos usan el vocabulario de reglas oficial del SRD 5.1 en español y en inglés (ver [`docs/glosario-srd.md`](docs/glosario-srd.md)).

Esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 («SRD 5.1») de Wizards of the Coast LLC, disponible en https://dnd.wizards.com/resources/systems-reference-document. El SRD 5.1 tiene la licencia Creative Commons Atribución 4.0 Internacional, disponible en https://creativecommons.org/licenses/by/4.0/legalcode.es.

*This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.*
