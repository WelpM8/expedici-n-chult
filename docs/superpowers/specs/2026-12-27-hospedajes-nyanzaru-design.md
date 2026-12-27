# Hospedajes de Puerto Nyanzaru (construido en la 1.76.0)

## Lo que cambió al construirlo
- El usuario dio sus diarios de las dos posadas. Mandan ellos: la carta, los precios y los rumores se leen del mundo, y las tablas
  de «Cuartos» y «Carta» de abajo quedan solo como historia. No se copian textos al repo, que es público.
- Fuera: hamacas, suite del jardín, efectos de salida, encargos y caja fuerte. El nivel extra de cansancio lo quita el masaje de
  piedras calientes, una vez cada dos días. No se abre sola: hay un botón.

## Pedido del usuario (27-12-2026)
Que Expedición se encargue de El Lagarto Atronador y la Casa de Reposo de Kaya: cuartos, objetos que venden, efectos,
contar los días que llevan ahí. «Investiga y prepara antes de seguir.»

## Lo que dice el libro
- Dos posadas junto al Bazar Rojo. Lagarto: clientela ruidosa, cama 5 pp. Kaya: tranquila, cama 1 po. En las dos paran guías.
- Tej: 4 pc la jarra, 2 pp el galón. Baños públicos de Sune: gratis con donativo; masaje, 2d10 pp.
- Nada sobre dueños, cuartos ni carta: todo lo demás es nuestro. No copiar los suplementos de DMs Guild ni blogs.
- SRD: posada pobre 1 pp, modesta 5 pp, cómoda 8 pp, rica 2 po, aristocrática 4 po; comidas 3, 5 y 8 pp; cuadra 5 pp.

## Cómo está hoy
- Un día en la ciudad solo se puede jugar como un día parado en la selva: gasta la reserva, tira encuentros y clima, pide
  incienso para descansar. La otra vía, el editor de días, mueve el contador sin descanso, enfermedades ni guía.
- El fondo solo paga po enteros (`chargeParty`). Hacen falta pp y pc con cambio, sin depender de Armería.
- La moral no se mueve en ciudad por decisión de equilibrio (spec de moral). Aquí se respeta.
- La espera cuesta días, no oro: la Maldición de la Muerte baja 1 PG máximo por día a quien la tiene.

## Aproximaciones
1. **Fase «ciudad» dentro del día de siempre:** toca todo lo que mira `phase` (Panel, HUD, marcha, campamento, pociones).
2. **Solo una tienda y un contador:** barato, pero no resuelve el descanso, las enfermedades ni la cuenta.
3. **Estancia aparte (elegida):** `scripts/stay.mjs`, solo con el día en reposo (`IDLE`). Guarda en `journey.stay` y comparte con
   `dawnImpl` una función nueva, `turnDay()` (calendario, contador, `resetDay`, `newDay`), que se saca de ahí sin cambiarla.

## Estancia
- `journey.stay = { since, nights, log, tab, guests: { [actorId]: { inn, room, board } } }`. Cada uno elige posada y cuarto.
- Se abre sola al llegar al hexágono de Puerto Nyanzaru; el DJ puede abrirla a mano en cualquier sitio.
- **Pasar noches (1 a 10).** Antes de confirmar, vista previa: día de salida, total, PG máximos que quita la Maldición, lo que
  se le deberá al guía, encargos que estarán listos.
- **Cada noche, en orden:** cobrar cuarto, comida y cuadra → descanso largo sin tarjetas → `DAWN_AFTER_REST` (mantenimiento,
  equipo) → enfermedades → `turnDay()`. No hay encuentros de selva, reserva, incienso, refugio ni guardias.
- **Se para sola** y dice por qué: salvación de enfermedad, herida grave sin tratar (Heridas Graves), no alcanza el dinero,
  se acaba lo pagado al guía, encargo listo. Una sola tarjeta de resumen por tanda.
- **Cuenta:** la paga el fondo del grupo o cada uno. Si no alcanza, queda apuntada; nunca deja a nadie en negativo sin avisar.
- Al salir al hexágono siguiente o pulsar «Dejar la posada», se cierra la cuenta y cuentan los efectos de salida.

## Cuartos
| Posada | Cuarto | Precio | Comida/día | Hace |
|---|---|---|---|---|
| Lagarto | Hamaca en el patio | 1 pp | 3 pp | Noche segura |
| Lagarto | Cama en dormitorio (libro) | 5 pp | 3 pp | Noche segura y un rumor |
| Lagarto | Cuarto propio | 8 pp | 3 pp | Igual, y sus cosas bajo llave |
| Kaya | Cama (libro) | 1 po | 5 pp | Cada segunda noche seguida quita 1 nivel más de cansancio |
| Kaya | Habitación con baño | 2 po | 5 pp | Además, todos los Dados de Golpe y equipo limpio |
| Kaya | Suite del jardín | 4 po | 5 pp | Además, cuenta como «Cuidar enfermos» logrado |

- **Moral:** no sube cada noche. El Lagarto lleva a quien esté por debajo hasta +1, y Kaya hasta 0, de 1 en 1. En Kaya, una
  falencia se pasa la primera mañana. Nunca da virtudes ni quiebres.
- **Rumores (Lagarto):** uno por noche, tres por estancia, de una tabla propia. Uno puede marcar un alijo en el mapa.
- **Efecto de salida** (dos noches o más, uno por persona, no se repite hasta pasar tres días fuera):
  Lagarto, «Se corrió la voz»: la primera prueba de Carisma con un guía o mercader, con ventaja.
  Kaya, «Bien dormidos»: ventaja en la primera salvación contra cansancio de los tres días siguientes.

## Carta
Mismas reglas que los platos de viaje (`data/meals.mjs`): un plato especial por persona y día, y precios de su escala.
| Casa | Qué | Precio | Hace |
|---|---|---|---|
| Lagarto | Costillar para la mesa | 2 po | Llena; cuenta por dos para el ánimo |
| Lagarto | Huevos del Atronador (desayuno) | 1 po | +1 a iniciativa hasta acabar la marcha |
| Lagarto | Tej | 4 pc jarra, 2 pp galón | Intoxicación de Armería (CD 10) |
| Lagarto | Último Rugido (licor) | 8 pp | 1 h de ventaja contra asustado; intoxicación CD 15 |
| Lagarto, para llevar | Cecina de triceratops | 5 pp | Un día de comida, 1 lb, no se estropea |
| Lagarto, para llevar | Barrilito de tej | 2 pp | Se gasta en «Contar historias»: CD −2 |
| Kaya | Sopa de pescado y jengibre | 3 po | Ventaja contra el mal de los temblores hasta el amanecer |
| Kaya | Desayuno de la galería | 2 po | CD −1 contra calor y deshidratación ese día |
| Kaya | Infusión amarga | 3 po | +2 a la salvación de enfermedad de la mañana siguiente |
| Kaya, para llevar | Cesta de camino | 2 po | Tres días de comida para uno |
| Kaya, para llevar | Té frío en calabaza | 2 pp | CD −1 contra la deshidratación ese día |
| Kaya, para llevar | Muda seca | 1 po | Una noche calado no le baja la moral |
Servicios en las dos: cuadra 5 pp por animal, lavar el equipo 5 pp, caja fuerte. Masaje 2d10 pp (Kaya).
- El tej y el Último Rugido van en Armería (reglas de alcohol); aquí se piden, y sin ese módulo son bebidas sin efecto.

## Comprobado con números
- Cansancio 1, 2, 3, 4, 5: normal 1, 2, 3, 4, 5 noches; Kaya 1, 2, 2, 3, 4. Ahorra un día como mucho.
- Cinco personas, cinco noches, con comida: Lagarto cama 20 po, Kaya cama 37,5, habitación 62,5, suite 112,5.

## Fuera de esta fase
Carreras, templos, príncipes mercaderes, trabajos de la ciudad y otras posadas. La tabla de posadas admite añadirlas.

## Entregas
1. Estancia, cuartos, cuenta, paso de noches, Panel y HUD. 2. Carta, objetos y efectos (y el tej en Armería).
3. Rumores, guías en la barra, efectos de salida, manual y paso en las pruebas dentro de Foundry.

## Pruebas
Cuenta en pc exacta; `turnDay` igual que el amanecer de hoy (`full-days`); diez noches con enfermo, herido y sin dinero; la
moral no pasa de los topes; Kaya no toca el cansancio que mantiene una enfermedad (`restFloor`); nada de reserva ni encuentros.
