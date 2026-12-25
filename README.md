# Expedición por Chult

El día de viaje por Chult con un botón por fase, sobre el mapa, los hexágonos, el token del grupo y el contador de días de *Tomb of Annihilation*. Sustituye al Rastreador de Aventuras oficial sin tocar la aventura.

- **Foundry VTT** 13–14 · **dnd5e** 5.3.3–6.1.2 (reglas de 2014)
- **Requiere** el módulo oficial *Tomb of Annihilation* (`dnd-tomb-annihilation`).
- **Recomendados**: Heridas Graves, Armería y Botica Ampliadas e Inspiración Heroica. Compatible con Midi-QOL, DAE, AC5e, Dice So Nice, Tidy 5e, Calendaria y Rest Recovery.

Qué trae, en corto:

- **El día en cuatro fases**, con clima, orientación, encuentros, campamento, cena, salvaciones y diario.
- **La expedición entera**: temporadas, catorce guías con su lealtad, su favor, dos ramas a elegir y su legado, ánimo, campamentos con nombre y mejoras, marcas del clima en el mapa y crónica.
- **Clima vivo**: 72 sucesos que cambian el viaje, el campamento, los encuentros y el combate.
- **32 enfermedades** por fases y sus 32 remedios: malaria, dengue, fiebre amarilla, chikungunya, rabia… y las que solo existen en Chult.
- **Compendios** «Manual y reglas» y «Objetos y pociones»: 18 pociones de expedición, 42 objetos de equipo de viaje, 15 platos y los remedios. Las hierbas están en el compendio de Armería y Botica Ampliadas.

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
- Desde el HUD, con el botón de la ruta.
- O con un atajo de teclado: Configurar controles → Expedición por Chult (sin tecla por defecto).

Los jugadores no abren nada: el campamento y las salvaciones les llegan solos.

## Un día

1. Elige ritmo, medio (a pie o en canoa), orientador (con su CD estimada; puede ser el guía o un PNJ), qué hace cada uno en la marcha —cada jugador lo elige en la ventana **Marcha de hoy**, que se abre en cada amanecer: vigilar, **ayudar al orientador** (un dado según su Supervivencia, de 1d4 a 1d10), **cartografiar** (−2 a la CD de orientación de hoy, más la competencia en Supervivencia), o **recoger** (forrajear, cazar al paso, buscar agua, alijos o hierbas; una persona por actividad, con desventaja si viajan)— y, si quieres, el **destino** (un lugar del mapa o un hexágono con la diana). Se recuerda de un día a otro.
2. **Empezar el día**: quién se pone **ungüento repelente** (1 aplicación por personaje; en el modo paso a paso, con una ventana), clima secreto (cielo, temperatura y niebla matinal), orientación secreta con la CD de la zona y hexágonos del día. Al volver otro día a un hexágono donde ya habían estado, la orientación va con ventaja. Con tormenta pregunta «Refugiarse» o «Seguir».
3. Visto el clima, y hasta el primer paso, **Quedarse hoy** convierte el día en un día en el sitio. **Brújula**: cada clic mueve el token un hexágono (si están perdidos, un d6 secreto decide adónde van de verdad). Con destino, la flecha del camino va resaltada y **Avanzar por la ruta** mueve solo hasta un encuentro, la llegada o el final de los hexágonos de hoy. Encuentro de la mañana tras el primer tramo y de la tarde tras el último, con quién lo detecta y **a qué distancia**; **Colocar criaturas** las pone, ocultas, en la escena del combate. Al pasar por un lugar del mapa, el DM recibe su tarjeta.
4. **Final del viaje**: tarjeta «Final del viaje del día» para todos y se abre el **Campamento** a cada jugador.
5. **Campamento**: cada jugador elige qué hace su personaje (cazar, pescar, forrajear, buscar agua, montar campamento, explorar, hierbas, **Bayas del bien**, **cocinar golosinas** con la dote Chef o Ambrosía, destilar pociones, contar historias, construir, cuidar enfermos, atender heridos o descansar), tira desde su ventana y elige turno de guardia; quien recogió algo de día tira también eso y, **cansado**, hace su actividad de noche con desventaja. Cada tirada saca una tarjeta en el chat para todos, y las dos ventanas explican cada actividad con las CD de hoy («¿Qué hace cada actividad?»). **Dotes y rasgos**: Chef y Ambrosía dan golosinas (al alba y al cocinar de noche) y la comida del descanso corto (con Canalizar Divinidad, que cura enfermedades); un constructo con **Mantenimiento** necesita cada noche a alguien competente con herramientas y 5 po, o acumula fases de desgaste. El DM tira por los ausentes. Las bestias del grupo no hacen actividades ni guardias (se cambia en «El grupo») y comen **pienso**; sin pienso, comida normal, el doble. La comida cazada, pescada o forrajeada se come esa noche y lo que sobra se estropea.
6. **Resolver campamento**: enciende un **bloque de incienso** si el DM lo deja marcado, suma lo conseguido y la lluvia de los recolectores, hierve el agua, reparte agua y comida de la **reserva del grupo** y pide las salvaciones a quien le falte. Tirar no aplica nada: se puede añadir un dado o repetir con inspiración hasta que el DM pulsa **Resolver**, y el cansancio solo se gana al fallar. Después se tira el encuentro nocturno, con el turno de guardia en que ocurre.
7. **Amanecer**: salvación contra el mal de los temblores para quien no lleve ungüento, salvaciones de quien ya está enfermo, descanso largo si ardió el incienso (regla de la casa; preguntar, siempre o nunca; el cansancio ganado esa jornada no se quita con él), día +1 (Maldición de la Muerte), una página nueva en el **Diario de la expedición** y las cifras del día en el **Resumen de la expedición**.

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

## La expedición entera

La pestaña **Expedición** del panel guarda lo que dura más de un día (añadido, no oficial; cada parte se apaga en las reglas):

- **Temporadas**: seca, de lluvias y de tormentas, según el calendario o fijas. Conviven con el clima del día y cambian cuánta agua hace falta.
- **Guías**: los nueve de la aventura y Artus Cimber con Dragonbait, con precio editable, un don, una pega, un favor que nadie más hace, lealtad, gustos y una meta en tres pasos que deja un legado al grupo. Con la **confianza** que ganan juntos se elige una de sus dos **ramas**, para siempre, que sube hasta el rango 3. A Artus lo siguen los **gigantes de escarcha**. **Sin guía** también cuenta: orientación +3 CD, encontrar agua +2, forrajeo +2 y más encuentros de día.
- **Moral de cada uno** de −5 a +5: un test, una virtud de un solo uso arriba, una falencia abajo, veladas junto al fuego y «Apretar los dientes». La media es el **ánimo del grupo**, con un dado para la orientación. Se apaga en las reglas.
- **Campamentos con nombre** y diez mejoras que se construyen; volver a ellos trae sorpresas.
- **Marcas en el mapa** que dejan los sucesos del clima, y **crónica** para leer en voz alta.

## HUD de Chult

Una tarjeta sobre el mapa de Chult. Se arrastra, se pliega y se oculta con **Alt + H**.

- **Todos**: la zona, el clima de hoy y lo que le hace al viaje, y el guía con su favor (un jugador lo pide y el DM lo concede). Si están perdidos, los jugadores ven «desconocida».
- **Todos, con el ajuste «Completo»**: día y fase, avisos, la reserva con los días que da, el ánimo y el retrato de cada uno con lo que hace, su cansancio, sus enfermedades y sus heridas.
- **Solo el DM**: las CD de hoy con el motivo de cada cambio, los encuentros del día y los botones de lo que toca hacer.

## Con otros módulos

- **Dice So Nice**: un juego de dados 3D por tipo de tirada (tormenta para el clima, espesura para la orientación, escamas para los encuentros, brasas para la hoguera y oro para los alijos) sin tocar los dados preferidos de nadie. Los del clima los ve rodar toda la mesa si su tarjeta es pública; la orientación, los encuentros y el d6 de perdidos, solo el DM. Ajuste **Dados temáticos**.
- **Inspiración Heroica** (con la suerte de Afortunado): las salvaciones y las actividades se tiran en el cliente de cada jugador con las tiradas de dnd5e, así que sus avisos salen al caer el dado y cuenta el dado repetido. La orientación secreta la tira el DM sin mensaje ni avisos.
- **Gestas** (añadido, no oficial): un 20 natural en una actividad del campamento da 1 de inspiración (la de Inspiración Heroica o la de dnd5e). Se apaga en Reglas de la expedición.
- **Midi-QOL, DAE y Automated Conditions 5e**: las ventajas y desventajas usan los campos de dnd5e 6, que leen los tres. Las que dependen de una condición (luz tenue, contra veneno…) necesitan AC5e.
- **Calendaria** (o el calendario de dnd5e): **Amanecer** lleva el reloj a la hora elegida (06:00 por defecto) sin avanzar el día dos veces, la temporada sale de la fecha y el clima del día se puede enviar a Calendaria.
- **Heridas Graves**: hierbas y «Atender heridos» en el campamento, sus objetos en los alijos y sus heridas graves en el HUD. Con Heridas Graves 3.9 o posterior, además, las enfermedades se tratan en la clínica (pestaña *Enfermedades*), «Cuidar enfermos» la abre y los remedios de la selva se fabrican en *Suministros*.
- **Armería y Botica Ampliadas**: pone todas las hierbas. Lo que se forrajea y las de los alijos llegan a su Herbolario **sin identificar** y se identifican desde su HUD, en un descanso. Sin este módulo no salen hierbas. Además añade hallazgos de su arsenal a los alijos, y la lluvia intensa moja su pólvora.
- **Rest Recovery**: si su comida y agua está activa, gastaría raciones en el descanso largo además de la cena. El panel lo avisa y la pausa con un clic mientras dure la expedición (y la devuelve igual).

## Zonas y CD

La jungla se divide por la distancia a la costa o a un lago: **jungla costera** (1–3 hexágonos), **jungla** (4–6) y **jungla profunda** (7 o más); la amenaza de muertos vivientes mayor sube un nivel. Cada zona tiene su CD de orientación, forrajeo, caza o pesca y búsqueda de agua.

## Reglas de la expedición

Ajustes del módulo → **Reglas de la expedición** (todo con su interruptor, y con **Exportar** e **Importar**): todas las CD por zona, modificadores, tabla de clima, agua y comida, encuentros, salvaciones, reglas añadidas una a una y el **modo picadora de carne** (+2 a las CD y a las salvaciones, más encuentros, y alijos mejores). **Solo reglas oficiales** apaga todo lo que no está en la aventura ni en los libros.

## Tablas

- **Encuentros: jungla costera, jungla y jungla profunda** (d100). Ordenadas de tranquilo a peligroso: la amenaza de no-muertos suma +15 (menor) o +30 (mayor). Cada resultado enlaza su página del apéndice B. Fuera de la jungla se usan las tablas de la aventura.
- **Alijo abandonado** (d20) con comida, agua, repelente, recolector, material de Heridas Graves, pociones y monedas.
- **Botín extra** (d8) que se añade con la picadora de carne (además se tira el alijo dos veces y se queda el mejor).

Un alijo sale de un encuentro o al explorar los alrededores con 18–20 (17–20 con picadora): el DM pulsa «Abrir el alijo», elige quién se queda los objetos y lo demás va a la reserva. Las tablas son editables. Si una versión nueva del módulo cambia las tablas, se regeneran y se pierden los cambios hechos a mano.

## Manual y reglas

El compendio **Expedición por Chult · Manual y reglas** se rellena solo cuando entra el DM y se pone al día con cada versión:

- **Expedición por Chult — Manual del módulo**: primeros pasos, el panel, el HUD, un día en el módulo, el clima, temporadas y guías, el campamento, pociones, ruta, encuentros, reserva, magia, necesidades, salvaciones, enfermedades, equipo, herramientas, otros módulos, ajustes, problemas frecuentes, Herbolario, historial de versiones y macros.
- **Reglas de viaje y supervivencia en Chult** (v3): las 22 páginas del journal de la mesa. Las reglas añadidas van marcadas «(añadido, no oficial)».

Arrástralos al mundo si quieres editarlos. El JSON del journal está también en `journal/reglas-de-viaje-chult-v3.json` (clic derecho sobre tu journal → Importar datos).

## Para macros

`ExpedicionChult` (o `game.modules.get("expedicion-chult").api`):

| Función | Qué hace |
| --- | --- |
| `open()` / `openAt("journey")` / `openMarch()` / `openCamp()` / `openRules()` / `openHerbalism()` | Abre el panel (o una de sus pestañas), la marcha, el campamento, las reglas o el Herbolario. |
| `startDay()` / `endTravel()` / `resolveCamp()` / `dawn()` | Las fases del día. |
| `state()` / `zone()` | Estado del día y zona actual. |
| `reserve()` / `changeReserve({ water, food, … })` / `loadFromInventories()` | Reserva del grupo. |
| `requestSaves(lista)` / `diseaseKeys()` / `applyDisease(actor, clave, { stage, incubate })` / `cureDisease(actor, clave)` | Salvaciones y enfermedades. |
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
| `summary()` / `dayStats()` / `chronicle()` | Tarjeta y página del resumen; cifras de cada día; crónica. |
| `journey()` / `season()` | Guía, ánimo, campamentos y marcas; temporada de hoy. |
| `temper(actor)` / `openTemper(id)` / `openTemperQuiz(id)` | Moral de un personaje, su ficha y su test. |
| `applyCombatWeather()` / `clearCombatWeather()` | Pone o quita el clima de hoy en la escena abierta. |
| `runTestDay()` | Simula un día sin tocar la partida. |

Ganchos (`Hooks.on`): `expedicion-chult.state`, `.newDay`, `.dayChanged`, `.stormGo`, `.longRest`, `.campCache`, `.cacheOpened`, `.campResolved`, `.disease`, `.saveResolved`, `.cardAction`, `.panelAction`, `.arrived`, `.places`, `.deed`, `.journeyChanged`.

`expedicion-chult.cacheOpened` sale en el cliente del DM al abrir un alijo (de cualquier origen), después de la tarjeta del resultado, con `{ name, text, total, rolls, extra: { total, name } | null, meatgrinder, recipientId, finderId, zone, terrain, terrainLabel, day, messageId }`.

## Novedades

Qué cambió en cada versión: [`CHANGELOG.md`](CHANGELOG.md), y en la página «Historial de actualizaciones» del manual.

## Pruebas automáticas

```bash
node tests/run-tests.mjs
```

## Hierbas

Son del Herbolario de **Armería y Botica Ampliadas** (Hamund, Amethyst Dragon, Medicina Herbal y Medica Plantarum). Expedición las busca y se las pide:

- **Forrajeo** en marcha y campamento: 16 o más, 1 común; 21 o más, además 1 rara. El clima y algunos guías ayudan o estorban. También salen en algunos alijos.
- Llegan sin identificar, y hasta saber qué son no se pueden usar.
- El Herbolario se abre desde **Herramientas**, el **Campamento** o `ExpedicionChult.openHerbalism()`.
- La actividad «Recolectar hierbas» da «Hierbas medicinales de Chult», que son de este módulo y sirven de material en Heridas Graves.

## Vocabulario oficial y atribución

Los textos usan el vocabulario de reglas oficial del SRD 5.1 en español y en inglés (ver [`docs/glosario-srd.md`](docs/glosario-srd.md)).

Esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 («SRD 5.1») de Wizards of the Coast LLC, disponible en https://dnd.wizards.com/resources/systems-reference-document. El SRD 5.1 tiene la licencia Creative Commons Atribución 4.0 Internacional, disponible en https://creativecommons.org/licenses/by/4.0/legalcode.es.

*This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.*
