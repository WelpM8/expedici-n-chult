# Ventanas y HUD de Expedición por Chult — rediseño profesional

## Intención

El usuario quiere que las ventanas de Expedición —sobre todo la del viaje— y su HUD queden «muy bien, súper profesionales». Hoy funcionan, pero el **Panel de la Expedición** es una columna larga (480 px) donde el botón de la fase queda al final, el **HUD** es texto en líneas colgado del panel de Chult de la aventura, y cada ventana tiene su propio acabado. En partida, el DJ tiene que bajar y buscar; los jugadores ven poco y en pequeño.

Objetivo: de un vistazo, saber **qué día es, dónde está el grupo, qué tiempo hace, qué queda en la reserva, cómo está cada personaje y qué toca hacer**, y hacerlo con un botón siempre a mano. Mismo nivel de cuidado que las ventanas de taller de Armería (2.5.0), con identidad propia de expedición.

## Objetivos

- **Panel** con estructura de taller: placa arriba, índice a la izquierda, contenido, barra fija abajo con el botón de la fase.
- **Marcha, Campamento** y las demás ventanas (generador de encuentros, reglas, pruebas, guía de actividades) en el mismo marco.
- **HUD propio**: tarjeta compacta, plegable y movible, con día, zona, tiempo, reserva con días restantes y el grupo con retratos legibles.
- Identidad visual de **cuaderno de explorador**, distinta de la de Armería pero de la misma familia.
- Funciona igual en el tema claro y el oscuro de Foundry 14.

## Fuera de alcance

- No cambia ninguna regla, cálculo ni dato guardado (`state`, flags, ajustes).
- El Herbolario (`hamund-app`) no se toca: con Armería activa se usa el de Armería.

## Lo que sería un fracaso aunque funcione

- Que pierda información o acciones que hoy existen, o que se rompa el flujo de un día (amanecer → viaje → campamento → noche).
- Que los jugadores vean lo que hoy no ven (zona estando perdidos, CD, incubaciones).
- Aspecto genérico de «aplicación web» o una copia del taller de Armería con otro color.
- Que el HUD tape el lienzo, la barra de BG3 o la lista de jugadores sin poder moverlo ni plegarlo.

## Restricciones

- Foundry 13–14, dnd5e ≥ 6. Funciona **sin** Armería ni Heridas Graves.
- Se conservan todos los `data-action` y los ganchos (`expedicion-chult.panelAction`, `PANEL_SECTIONS`, `refreshPanel`, `openMarch`…): las secciones que añaden otras partes del módulo (reserva, necesidades, herramientas) siguen entrando.
- CSS con espacio de nombres propio (`.expedicion …`, variables `--xp-*`); nada en `:root` global (para no chocar con Armería ni el sistema).
- Textos nuevos en `lang/es.json` y `lang/en.json` con paridad; vocabulario del glosario SRD. El manual no se toca.
- Pruebas: `node tests/run-tests.mjs` termina en `TESTS_OK`; lint limpio.

## Enfoques considerados

1. **Mismas ventanas, aspecto nuevo.** Bajo riesgo, pero el panel seguiría siendo una columna larga con el botón al final.
2. **Estructura de taller (elegido por el usuario).** Placa, índice, contenido y barra fija; marco común para todas; HUD propio. Más trabajo, pero arregla lo que más se nota en partida.
3. **Una sola ventana «diario de viaje»** que absorba marcha y campamento. Descartado: la marcha la usan también los jugadores y mezclarla con lo del DJ complica lo que ve cada uno.

## Diseño

### Identidad: cuaderno de explorador

- **Oscuro:** fondo verde selva casi negro (`--xp-canopy #111813`), placa y barra en musgo (`--xp-moss #1b2820`), filetes en verde hoja apagado (`--xp-vine`), texto marfil pergamino (`--xp-ink #efe4c8`), acento **jade** para lo activo (`--xp-jade #62c39b`), **ámbar** para avisos (`--xp-amber #f0b45a`) y **coral** para peligro (`--xp-coral #ff8f7a`).
- **Claro:** pergamino (`#f2e9d3`) con tinta (`#2a281f`) y jade profundo (`#1d7657`).
- **Tipografía:** títulos en *Modesto Condensed* (la de dnd5e), cuerpo en *Signika*, cifras tabulares.
- **Detalle propio:** en la placa, un fondo tenue de **rejilla hexagonal** (el mapa de Chult) y la rosa de los vientos como emblema; las secciones se separan con filetes finos, no con cajas por todas partes.

### Panel de la Expedición (DJ)

```
┌─ Placa ──────────────────────────────────────────────────────────────────────┐
│ [DÍA 14]  Selva profunda · No muertos · 1024    ☁ Monzón · Muy caluroso · Niebla │
│                                    [Perdidos] [Picadora]          (⚄) (?)    │
├─ Guía: «Viaje: quedan 2 hexágonos. Pulsa una flecha de la brújula…» ─────────┤
│ ☀ Día      ● │  (contenido de la sección elegida)                            │
│ 🧭 Plan       │                                                               │
│ 🎒 Reserva  2 │  Día: fases, clima (editable), brújula y resultado de la      │
│ 👥 Grupo   ! │  orientación en el viaje, decisión de tormenta, etc.           │
│ 🧰 Herram.    │                                                               │
│ 📜 Registro   │                                                               │
├──────────────────────────────────────────────────────────────────────────────┤
│ Amanecer ▸ VIAJE ▸ Campamento ▸ Noche ▸ Alba      [Marcha] [Llegar] [ACAMPAR] │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Ventana más ancha (~760 × 640, redimensionable). En estrecho, el índice se queda en iconos.
- **Placa:** día (pulsar abre el cambio de día, como hoy), zona, amenaza y hexágono, tiempo con iconos, avisos y los botones de generador de encuentros y ayuda.
- **Guía:** la línea de «qué toca ahora» de hoy, siempre visible bajo la placa.
- **Índice:** Día, Plan, Reserva, Grupo, Herramientas y Registro, con contadores (reserva baja, personajes con problemas). Al cambiar de fase se abre solo la sección que toca: Plan antes de empezar, Día durante el viaje y la noche. El DJ puede moverse libremente; se recuerda la última.
- **Secciones:** el contenido de hoy reorganizado. Plan (paso, medio, orientador con la CD estimada, roles en tabla, guías, Omu, destino). Reserva (contadores con días restantes y ±). Grupo (necesidades y protecciones, hoy plegado al final). Herramientas y Registro.
- **Barra fija:** las fases como pasos y, a la derecha, los botones de la fase con el principal destacado (los mismos que hoy según la fase).

### Marcha y Campamento

Mismo marco sin índice: placa (título, día, zona, paso y medio), cuerpo con una fila por personaje (retrato, actividad, resultado o botón de tirada) y la barra fija con las acciones (Tirar con Flash, Resolver campamento…). Los jugadores ven su versión de hoy, con el mismo aspecto.

### Otras ventanas

Generador de encuentros, Reglas, Pruebas y Guía de actividades: placa + cuerpo + barra con sus botones. Los diálogos pequeños (cambiar día, cuidados, borrar) usan las mismas clases de botones y campos.

### HUD

```
┌ ☀ Día 14 · Viaje 1/3            ▾ ┐
│ ⌖ Selva profunda   ☁ Monzón · 🌡 Muy caluroso · 🌫 │
│ 💧 9 · <1 día   🍖 5 · 1 día   🧴 1   🔥 1       │
│ (A) (B)² (C)⁴ (D) (M)                         │
│  Azaka Brannoc Ciri Dren Mula                 │
│ 👁 Nav 22 · Forraje 15 · Caza 17 · Encuentro 16+ (solo DJ) │
└───────────────────────────────────────────────┘
```

- Tarjeta propia (ya no dentro del panel de la aventura), **movible y plegable**; cada usuario guarda su posición y si está plegada. Aparece cuando la escena es el mapa de Chult, como el panel de la aventura. **Posición inicial:** a la izquierda, justo encima del panel de la aventura (que está sobre la lista de jugadores), sin taparlo. Del panel de la aventura ya no se añade nada, salvo seguir quitando el terreno y la amenaza a los jugadores cuando están perdidos (como hoy).
- Retratos de 40 px con nombre corto, cansancio en una pastilla y, debajo, iconos legibles de enfermedad, heridas, calor con armadura, pólvora mojada y hierba activa. Pulsar abre la ficha (como hoy).
- La reserva, con días restantes en ámbar o coral cuando falta.
- La fila de CD y encuentro, solo para el DJ.
- Para los jugadores, lo mismo que hoy según el ajuste «HUD de jugadores» (completo, básico o nada), y nada de la zona si están perdidos.
- Para el DJ, un botón en la tarjeta que abre el Panel.

### Ampliación aprobada (20-12, tras ver la maqueta): «mejóralo más, más profesional; también los diálogos y las actividades del día y del campamento»

- **Cuadros de diálogo (17):** todos pasan por una función común (`expDialog`) que les pone el marco de Expedición: cabecera con icono, cuerpo con texto de entrada, campos y tablas con el mismo estilo, y botones abajo a la derecha con el principal en jade. Incluye yesqueros extra, llenar agua, quién encuentra el alijo, cargar y devolver inventarios, repelente, crear agua, criaturas, cuidados, borrar, bienvenida, descanso al amanecer, regla de la Picadora de carne e importar reglas.
- **Actividades del día (Marcha) y del campamento:** tabla limpia con columnas alineadas (personaje · actividad · CD y motivos · resultado · guardia), resultados como sellos de éxito o fallo, y la guía de actividades en una sección propia.
- **Tarjetas de chat (`card()`):** mismo lenguaje visual (cabecera con icono, filas, botones), sin cambiar su contenido.
- **Detalles que dan el acabado profesional:**
  - Escala tipográfica fija (12 · 13 · 14 · 16 · 20 · 26), cifras tabulares, márgenes en múltiplos de 4.
  - **Brújula hexagonal:** las seis direcciones como hexágonos alrededor del hexágono central con los hexágonos del día (en Chult no hay este ni oeste). Es el elemento distintivo.
  - Estados vacíos con texto que dice qué hacer, foco de teclado visible y nada de animaciones decorativas (respeta «reducir movimiento»).

## Lo que decide quien lo construya

- Los iconos concretos y el nombre de las clases internas.
- Cómo se reparte el CSS (un archivo de marco común más el de cada ventana, o un solo archivo).
- El ancho exacto a partir del cual el índice pasa a iconos.
- Pruebas: una que dibuje el panel en cada fase y compruebe que están todos los `data-action` de hoy, y otra del HUD (jugador perdido sin zona, DJ con CD).
