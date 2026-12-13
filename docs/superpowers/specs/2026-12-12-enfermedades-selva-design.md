# Enfermedades de la selva (Expedición por Chult 1.14.0)

## Intención
El usuario quiere más enfermedades de jungla («como la malaria») tomando inspiración de Pathfinder 2e. Aprobó la
propuesta: seis nuevas, con causas que ya existen en el viaje, por fases con el agotamiento de 5e como moneda, sin
muerte automática, interruptor por enfermedad y las tres del libro intactas. Peso: molestan y pueden tumbar a alguien,
pero no lo sacan de la partida.

## De Pathfinder 2e (ideas, textos propios)
Fases (cada salvación mueve), incubación (malaria) y recaídas (malaria). Nada de texto de Paizo.

## Reglas comunes
- Contagio: salvación de Constitución contra la CD de la enfermedad (editable en Reglas de la expedición). Falla →
  fase 1 (malaria: incuba 1d4+2 días y luego fase 1).
- Al amanecer con descanso largo, cada enfermo repite: supera → baja 1 fase (por 5 o más, 2); falla → sube 1 (por 5 o
  más, 2). Fase 0 → curado. Tope fase 4. Sin descanso largo no hay salvación (como las del libro).
- Al entrar en ciertas fases se gana 1 nivel de agotamiento (tabla). Desde la fase 3 el descanso no quita agotamiento.
- Inmunes y ventaja a enfermedades: igual que hoy (perfil de necesidades). Curan las mismas vías que ya curan
  enfermedades (Canalizar Divinidad de la Ambrosía, herramientas del DM).

| Clave | Nombre | CD | Contagio | Fases (efecto acumulado) | Agotamiento al entrar |
|---|---|---|---|---|---|
| malaria | Paludismo | 12 | Al amanecer, sin ungüento repelente, acampando en pantano, río, lago o costa; encuentros con mosquitos/estirges | 1 desventaja en pruebas de característica · 3 no recupera PG en descanso largo | 2, 3, 4 |
| dysentery | Disentería | 11 | Beber agua sin hervir en pantano o río | 1 desventaja en salvaciones de Constitución · 2 velocidad −10 | 2, 3, 4 |
| bogRot | Pie de pantano | 10 | Segundo día seguido mojado a pie (pantano, lluvia fuerte o tormenta) | 1 velocidad −5 · 2 velocidad −10 | 3, 4 |
| fungal | Podredumbre fúngica | 13 | Acampar en ruinas; encuentros con hongos (vegepigmeos, miconidos, almizcle amarillo…) | 1 desventaja en Sigilo · 2 desventaja en salvaciones de Constitución | 2, 3, 4 |
| flyPox | Viruela de mosca | 11 | Encuentros con insectos gigantes o estirges | 1 desventaja en pruebas y salvaciones de Fuerza | 3, 4 |
| blinding | Ceguera de la jungla | 12 | Encuentros con criaturas de agua sucia (cocodrilos, ranas y sapos gigantes, hombres rana, zombis) | 1 desventaja en Percepción · 3 cegado · 4 no baja con salvaciones (solo magia) | 2, 3 |

- Paludismo: quien llegó a fase 3 y se cura recae una vez (fase 1) 2d6 días después.
- Encuentros: la tarjeta del DM de un encuentro cuyo nombre encaja muestra «Exponer: <enfermedad>», que pide la
  salvación a todo el grupo (también para la fiebre de la bruma azul con la bruma loca).

## No objetivos
Muerte por enfermedad; tétanos (lo lleva Heridas Graves); tocar las tres del libro.

## Enfoques
1. Datos por enfermedad + motor de fases común en `diseases.mjs` (elegido: una tabla manda, añadir otra es una fila).
2. Código a medida por enfermedad, como las del libro: más simple al principio, repetido seis veces.

## Lo que decide el constructor
Iconos, textos, palabras clave de encuentros, forma de las pruebas.
