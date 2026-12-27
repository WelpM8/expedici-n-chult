# Moral individual (diseño, construido en la 1.61.0)

## Pedido del usuario (24-12-2026)
Moral por personaje al estilo Darkest Dungeon: sube y baja con las actividades y salvaciones de la expedición, peor con
pifia. Con la moral muy alta, una virtud de un solo uso; muy baja, una falencia; después, vuelta a 0. Presets, test para
asignarlos, botones de moral alta y baja para el DJ. Opción activada por defecto.

## Moral
- De −5 a +5, empieza en 0. Lo rutinario (acertar o fallar) mueve 1 al día como mucho y solo entre −2 y +2.
- Fuera de ese tope: 20 natural +2, pifia −2, hambre, sed o dormir calado −1, comer bien o llegar +1, muerte en el
  grupo −3, lo que lo anima +1 y lo que no soporta −1 (una vez al día cada uno).
- +3 y +4: +1d4 a sus actividades. −3 y −4: −1d4, y una pifia lo quiebra al momento. Nunca toca salvaciones.
- Moral del grupo = media de todos (orientación). Apagada la opción, queda la moral de grupo de siempre.

## Quiebre
- A −5 queda a punto de quebrarse. Si el jugador elige la escena, tira 2d20 y se queda el mejor; si no, 1d20 al amanecer
  o cuando el DJ pulse «Moral baja».
- 1: falencia, y −1 de moral a cada compañero. 2–15: falencia. 16–19: se sobrepone, vuelve a 0. 20: virtud lista.
- Cada vez que un compañero lo calma, el 16 baja en 1, hasta 11.
- La falencia dura hasta el amanecer siguiente. Se acaba antes si un compañero lo calma o si cede a la tentación.
- Tentación (botón del DJ, una vez por falencia): cede = pasa lo que dice, gana inspiración y se le pasa; se aguanta =
  salvación de Sabiduría CD 13, con éxito se le pasa y con fallo dura un día más.
- Nunca quita un turno ni decide por el jugador. Todo lo que obliga a recordar algo lo aplica el módulo.

## Test
- 13 pasos: 4 escenas de virtud y 4 de falencia alternadas, 2 finales con los 3 rasgos más votados, lo que lo anima y lo
  que no soporta. Cada rasgo sale dos veces contra otros tres; el orden de las respuestas se baraja.
- La falencia es secreta para el jugador hasta el primer quiebre; el DJ la ve, la cambia o la asigna sin test.
- Lo que anima o hunde solo puede ser algo que el módulo ya detecta.
- Textos, virtudes y falencias: en la página «Test de temple» (fuente hasta construirlo; después, `lang/`).

- **Tono (lo pidió el usuario: el primero sonaba «generado»):** el test es una conversación de guardia. Alguien pregunta
  cosas normales y el jugador elige lo que diría su personaje. Hablado, con hechos concretos y largos distintos. Nada de
  frases redondas, «no X, sino Y» ni respuestas que expliquen el rasgo. El resultado es lo que vio quien hizo la guardia.
- El resultado cita las respuestas de las que sale y deja cambiar entre los tres finalistas (la falencia, solo el DJ).

## Segunda ronda de investigación (24-12-2026)
- **Apretar los dientes** (Alien): una vez al día, repite una tirada fallada de la expedición por 2 de moral. Hay que
  poder pagarlos: no con −3 o menos, ni si el desahogo lo impide.
- **Ceder a la tentación por su cuenta** (Masks, Fate): también puede proponerlo el jugador, no solo el DJ.
- **Desahogo** (RimWorld): al pasar la falencia, dos días sin bajar de −2.
- **Descanso de la virtud:** tras usarla, cinco días sin pasar de +4.
- **Un quiebre al día en todo el grupo** (Darkest Dungeon 2 tuvo que quitar interrupciones). Los cambios normales van en
  una sola línea al amanecer; solo los extremos sacan tarjeta. Se avisa antes de elegir algo que anima o disgusta.
- **Velada** (Endurance): una por noche, la misma no dos seguidas, +1 a todos hasta +2. Historias, música, cena
  compartida, dados, plan de mañana, recordar a los caídos.
- **Apoyo:** un compañero elegido en el test. Lo calma con hablarle; si cae a 0 PG, −2.
- Descartado: bajón de mitad de viaje (el metaanálisis de 21 estudios no lo encuentra), tabla al azar de aflicciones y
  personaje retirado (Darker Dungeons), y puntos de relación entre todos.

## Comprobado con simulaciones (respuestas y tiradas inventadas)
- 8 escenas + final a tres: acierta uno de los dos rasgos más fuertes el 94 % (respuestas coherentes) u 82 % (dudosas).
- 5 personajes, reglas nuevas, velada 6 de cada 10 noches: virtud cada 5–6 días de juego y falencia cada 16; sin veladas,
  falencia cada 6. En mala racha, falencia cada 6 (3 sin veladas). En buena racha, virtud cada 2,5.

## Equilibrio (manda sobre lo anterior si se contradice)
- **Topes:** ±3 de moral al día (la muerte va aparte). La moral solo toca actividades de la expedición, nunca ataques,
  daño ni CA. Sustituye al dado de grupo en las actividades: no se suman. La media del grupo queda para la orientación.
- **Solo en días de expedición:** en ciudad la moral no se mueve (parados salía una virtud cada 2 días).
- **Apretar los dientes:** una vez al día en todo el grupo, no por persona.
- **Quiebres:** uno por día y el día siguiente nadie; quien espera se queda en −4. (Sin esto, Picadora llegaba a 8 días
  seguidos con quiebre.)
- **Inspiración por ceder:** una por falencia y no se acumula si ya tiene.
- **Virtudes:** «Voz de mando» no pasa a nadie de +4; «As en la manga» según el nivel (1, 2 desde el 5, 3 desde el 9);
  «Arrebato» no lanza conjuros; «Hijo de la selva» no dobla pociones; «Manos firmes» gasta la acción; «Escudo» levanta a
  1 PG después de caer, así Heridas Graves procesa la caída por su camino normal, sin tocar `preUpdateActor`.
- **Perillas del DJ:** falencias suaves (solo interpretación), ritmo (lento, normal, rápido: multiplica lo que falta para
  ±5), y apagar cada parte. «Solo reglas oficiales» lo apaga todo.
- **Seguridad:** al apagar vuelve la moral de grupo guardada; los ausentes no se mueven ni se quiebran; las falencias son
  efectos con caducidad; comprobación en `runDiagnostics`.
- **Simulado (5 personajes, +2 a +8, CD 13 o 15), éxito en actividades hoy → nuevo:** normal 67 → 70–71 %, mala racha
  65 → 67 %, Picadora 55 → 56 %, buena racha 69 → 73 %.

## Ampliación (27-12-2026, 1.72.0)
Pedido: más opciones, preguntas, defectos y resoluciones, y todo explicado en el manual. Manda sobre lo anterior si se contradice.
- **Reparto del test:** bloques de seis. Hecho a mano, tríos enteros de virtudes salían siempre juntos y nunca se distinguían; el reparto se buscó por ordenador (máximo dos coincidencias por pareja).
- **De dónde salen las falencias nuevas:** respuestas de estrés de Alien Evolved (temblores, paranoia, bloqueo), quiebres de RimWorld (aislarse, vagar de noche) y estudios de equipos en la Antártida (retraimiento, insomnio, añoranza).
- **De dónde salen las salidas nuevas:** iCOVER, el protocolo de compañeros para el estrés agudo (nombre, contacto, qué pasó, una tarea concreta) → «Hablarle». Estrategias de equipos antárticos (elogio, rato a solas, humor) → «Lo bueno del día», «Desahogarse», «Carcajada».
- **Descartado:** Desahogarse con +2 (los quiebres caían a la mitad) y Mártir (rechazar curas) como falencia.
