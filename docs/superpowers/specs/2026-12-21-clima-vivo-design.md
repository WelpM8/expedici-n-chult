# Clima vivo (Expedición 1.42.0)

## Por qué
El usuario quiere que el clima de Chult tenga consecuencias según lo que salga, con sucesos que peguen con el viaje por
la selva. Hoy los fenómenos raros (insectos, ceniza, monzón, noche despejada), el cambio de tiempo a media tarde, el
modificador de hierbas y las rachas solo salen como texto en la tarjeta del clima.

Pedido explícito (respuesta del 2026-12-21): las cuatro propuestas (que lo actual funcione, cambio de tarde y rachas
reales, pronóstico guardado, sucesos nuevos según el cielo) **y** climas o sucesos nuevos que peguen con Chult.

## Objetivos
- Cada suceso del clima cambia algo concreto y automático: CD, vigías, hexes, agua, salvaciones, contagios.
- Lo que el módulo no puede resolver solo (daño a alguien) va en una tarjeta con botón del DJ.
- Todo lo táctico va tras el interruptor que ya existe, `rules.extras.weatherEffects` (apagado = como antes).
- Picadora de carne: +2 a las CD nuevas (barro, humo, árbol caído).

## Lo que no se busca
- Clima fuera de Chult o reglas de 2024.
- Tocar la tabla de cielo de la aventura (`W.sky`), la tormenta ni la temperatura: siguen igual.

## Enfoque
Todo sale del objeto del clima del día (`state.weather`): `sky`, `temp`, `fog`, `event`, `shift`, y ahora `streak`
(racha con el día de hoy) y `after` (lo que dejó ayer: `storm` o `stars`). Un módulo de datos puro
(`scripts/data/weather-events.mjs`) define los sucesos y traduce el clima a modificadores (`weatherMods(w, rules)`);
lo usan `computeDC`, las tarjetas de encuentro, la distancia del día, la cena y el amanecer. Así no hay un sitio por
efecto con su propia lógica.

Alternativas descartadas: efectos activos sobre los personajes (no sirven para CD del grupo ni hexes) y dejarlo como
texto mejor escrito (es lo que hay).

## Sucesos (30 % de los días, como ahora; se elige entre los posibles por peso)
| Suceso | Cuándo | Qué hace |
|---|---|---|
| Viento de monzón (`monsoon`) | lluvia intensa o tormenta | Barro: a pie, −1 hex salvo Supervivencia CD 13 del orientador. Fuego y refugio CD 15 (ya). |
| Crecida (`flashFlood`) nuevo | lluvia intensa/tormenta en río, lago o pantano | A pie: barro (−1 hex salvo CD 13). En canoa: +1 hex. Sanguijuelas: salvación de contagio a quien va a pie (cena). |
| Corrimiento de barro (`mudslide`) nuevo | lluvia intensa/tormenta en montaña | Barro (−1 hex salvo CD 13). |
| Árbol caído (`treefall`) nuevo | tormenta | Tarjeta: un miembro al azar, salvación de DES CD 13 o 2d10 contundente (mitad si la supera). Botón del DJ. |
| Enjambre de insectos (`insects`) | lluvia ligera o intensa, fuera de montaña | Sin ungüento: paludismo al amanecer esté donde esté (no solo donde hay mosquitos). |
| Esporas (`spores`) nuevo | lluvia en selva, ruinas o pantano | Podredumbre fúngica: salvación de contagio a todos (cena). Hierbas −2 CD. |
| Miasma (`miasma`) nuevo | niebla en pantano | Fiebre de la bruma azul: salvación de contagio a todos (cena). |
| Ceniza volcánica (`volcanicAsh`) | despejado o ligera en montaña, yermo o ruinas | Calima: orientación +2, caza +2, vigías −5 de día. A ritmo rápido, CON CD 11 o 1 cansancio. La lluvia que se recoge va a agua sin hervir. |
| Bruma de vapor (`steamHaze`) nuevo | lluvia ligera con calor | Calima (orientación +2, caza +2, vigías −5 de día). |
| Incendio (`wildfire`) nuevo | despejado y calor con racha de sequía, en selva | Calima + humo a ritmo rápido (CON CD 11) + caza −2 (los animales huyen). |
| Bochorno opresivo (`oppressiveHeat`) | calor | Salvación de calor (ya) y +1 galón de agua por persona. |
| Espejismo (`mirage`) nuevo | despejado y calor en playa, yermo, montaña o ruinas | Orientación +2 y agua +2 (charcas que no existen). |
| Noche despejada (`starryNight`) | despejado | Vigías +5 por la noche; mañana, orientación −2 (se orientaron por las estrellas). |
| Arcoíris (`rainbow`) nuevo | lluvia ligera | Buen augurio: botón del DJ que da Inspiración a todo el grupo. |
| Calma chicha (`eerieCalm`) nueva | despejado o ligera, sin calor | Mañana habrá tormenta seguro (el pronóstico ya la lleva). |

## Ayer y rachas
- **Tras la tormenta** (`after: "storm"`, ayer tormenta o monzón): huellas frescas, caza −2.
- **Estrellas** (`after: "stars"`): orientación −2.
- **Inundación** (3 días de lluvia intensa/tormenta, contando hoy): agua −2 CD, pesca +2 CD.
- **Sequía** (3 días despejados con calor, contando hoy): agua +2 CD y +1 galón por persona.

## Cambio de tiempo (ya se tiraba; ahora pasa)
Por la tarde se aplica al acampar; por la noche, al pasar a la noche. Cambia `sky`/`temp` del día (guarda la mañana en
`weather.morning`) y sale una tarjeta. El campamento usa ya el tiempo de la tarde (fuego, refugio, recolectores, caza).
- Turbonada de noche (`squall`, se vuelve tormenta): quien no tenga refugio logrado ni *choza diminuta* hace la prueba
  de tormenta (CON CD 10 o cansancio). El campamento guarda si el refugio salió (`camp.shelter`).

## Pronóstico
Al pasar a la noche se tira en secreto el clima de mañana (`state.forecast`, sobrevive al cambio de día). En la noche, el
DJ tiene «Leer el cielo»: el mejor del grupo en Supervivencia o Naturaleza, CD 13, una vez por noche. Si sale, tarjeta con
el cielo (y el suceso, si lo hay) y ficha «Mañana» en el HUD para todos; si falla, «el cielo engaña». Al amanecer el clima
es el pronosticado. El DJ ve siempre el pronóstico en su HUD (marcado si nadie lo ha leído).

## Herbolario
El modificador de hierbas (lluvia −2, calor extremo +2, esporas −2) se aplica al forrajeo de hierbas de Expedición y,
con el Herbolario de Armería, a través de la API (`ExpedicionChult.herbForageBonus()`).

## Lo que se deja al constructor
Iconos, textos exactos (en/es, una sola fuente), pesos de la tabla de sucesos, orden de las fichas en el HUD.
