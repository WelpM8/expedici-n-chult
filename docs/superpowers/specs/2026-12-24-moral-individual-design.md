# Moral individual (diseño, pendiente de probar el test y construir)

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
- 12 pasos: 4 escenas de virtud y 4 de falencia alternadas, 2 finales con los 3 rasgos más votados, lo que lo anima y lo
  que no soporta. Cada rasgo sale dos veces contra otros tres; el orden de las respuestas se baraja.
- La falencia es secreta para el jugador hasta el primer quiebre; el DJ la ve, la cambia o la asigna sin test.
- Lo que anima o hunde solo puede ser algo que el módulo ya detecta.
- Textos, virtudes y falencias: en la página «Test de temple» (fuente hasta construirlo; después, `lang/`).

## Comprobado con simulaciones (respuestas y tiradas inventadas)
- 8 escenas + final a tres: acierta uno de los dos rasgos más fuertes el 94 % (respuestas coherentes) u 82 % (dudosas).
  Doblar las escenas apenas mejora (94–95 % y 85–86 %).
- 5 personajes con +5: una virtud cada 6 días de juego y una falencia cada 12; en mala racha, falencia cada 3 o 4.
