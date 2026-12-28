## 1.90.0
- **Regla añadida `waterRoom`** (a petición del usuario): en la cena se pierde el agua que no cabe (`fitWater` en `inventory.mjs`). Cada recipiente lleva una sola clase; se guarda primero la limpia. Sin recipientes no se lleva la cuenta. El preajuste oficial la apaga.
- **Llenar un recipiente** (`pourPlan`, `fillWater({ how })`): si no cabe aparte, pregunta. «mix» estropea solo la limpia de ese recipiente.
- **Avisos:** en la línea del agua del campamento (`Camp.WaterSpill`) y en la tarjeta de la cena (`Consume.WaterLost`).
- Prueba nueva `water-room`.

## 1.89.2
- **Escrituras en bloque:** `transferImpl` y `returnImpl` juntan lo de cada ficha en un borrado, un cambio y una creación (40 objetos: de 62 escrituras a 8). Si el borrado de una ficha falla, se repite de uno en uno. Devolver descuenta de la reserva que haya al acabar.
- **`memo.mjs`:** lo que se saca del nombre de un objeto (`findShelterGearDef`, `containerOf`, reglas de `needs.mjs`, `matchesName`) se calcula una vez por nombre.
- **Menos redibujados:** `syncBurden` avisa con `burdenDone` (solo las ventanas abiertas) y no con `journeyChanged`; la ventana de la ciudad y la de la posada solo escuchan al grupo.

## 1.89.1
- **Recipientes a medias** (`holds`, `waterState`, `setWater`): devolver menos agua de la que cabe ya no los llena. De un montón salen los llenos, uno a medias y los vacíos. Sustituye a `setEmptied`.
- **`held` sustituye a `countsMoved`:** cuántos recolectores y canoas de los que cuenta la reserva siguen en una ficha. Desmarcarlos al cargar ya no los descuenta.
- **Cargar y devolver van en fila** (`inLine`), y la reserva se lee al final: no pisan una compra hecha entre medias. Devolver se recalcula al aceptar.
- Un recipiente que no se deja borrar ya no queda además en `stowed`. Los recolectores perdidos no vuelven.
- **`syncBurden({ loose })`** al crear, borrar o cambiar un objeto de alguien del grupo, o su Fuerza o tamaño. Si a nadie le cambia una libra, no escribe.
- **Escondite** (`stash.foodLb`) y **compras** (`alsoInSnapshot`): conservan peso y copia.
- Cuadros por persona (`Transfer.Sum`, con pienso, incienso y yesqueros), tarjeta al devolver y lo guardado en la sección Reserva.
- `transfer.test.mjs` juega mil pasos al azar y comprueba que no se crea ni se pierde nada.

## 1.89.0
- **Cargar vacía las fichas** (`applyTransfer`): recipientes, recolectores y canoas (`action: "stow"`) se guardan enteros en la bandera `stowed` del grupo antes de borrarlos. Solo se queda, vacío, un recipiente con otras cosas dentro. Los que quedaron vacíos de versiones anteriores también se pueden cargar (`vessel`).
- **Recolectores y canoas** se suman a la reserva. Hasta ahora se contaban sin moverlos: `countsMoved` y `looseCount` evitan contarlos dos veces la primera vez.
- **Devolver** (`planReturn`, `applyReturn(plan, { goods })`, `returnDialog`): comida y agua, o todo. Cada cosa guardada vuelve a su dueño, o al primero del grupo si ya no está; un montón a medio llenar sale en dos.
- **Peso de la comida** (`foodLb`, junto a la reserva): 2 libras por ración, lo suyo si es carne fresca, y baja en proporción al comer. `setReserve(r, { foodLb })` dice lo que pesa lo que entra. El mostrador vende la comida por raciones (`eachOf`).
- **Peso de los recipientes** en `reserveLb` (`vesselsLb`). Al comprar agua se rellenan antes los odres vacíos (`keepSkins`).
- **Reparto a mano** (`loadLb`, `setLb`, `evenOut`): las libras justas van antes que el guía, la carreta y los animales. `sharePlan().over` es lo que nadie quiso.
- **Copia de seguridad:** guarda `foodLb`, y lo cargado o devuelto después se apunta también en ella (`alsoInSnapshot`).
- Un objeto que no se deje borrar ya no deja sin apuntar los demás.
- Prueba nueva `transfer`.

## 1.88.0
- **Peso de la reserva** (`burden.mjs`, `RESERVE_LB` y `CARGO` en `data/supplies.mjs`): un objeto por personaje (`flags.burden`) con su parte. Orden: guía (`haul`), canoas o carreta, animales y, el resto, por nivel (todos a la misma parte de lo que aguantan, contando su equipo). `loadShare` en el actor: 0, 0,5, 1 o 2. Solo escribe el DJ activo, en fila y si cambia algo.
- **Ajuste** `reserveWeight`: `auto` (si hay carga de Heridas Graves o de dnd5e), `on` u `off`.
- **Ventana** (`apps/burden-view.mjs`): la misma sección en el Panel y en «Antes de salir», con el peso que tendrían al comprar lo que falta. Aviso `heavy` en la lista.
- **Mostrador:** `buyStock(items, payer, to)`; `to` es `reserve` o el personaje que se lleva los objetos.
- **Recipientes:** al vaciarlos en la reserva dejan de pesar su agua, también los que no son del módulo (`fullWeight` guarda lo de antes). Sustituye al `dry` de la 1.87.0.
- **Faroul y Gondolo:** `haul: 600`. Su don ya decía que Zongo carga con lo que haga falta.
- Prueba nueva `burden`.

## 1.87.0
- **Agua en odres:** `STOCK.water` se mide en odres de medio galón (`each: 0.5`) y siempre cuesta. La jarra y el barril (`share`) siguen al precio del agua, salvo que el DJ les ponga uno. `ec_sup_waterskin` es una medida de agua.
- **Mostrador por medidas** (`Prices.Unit`, `unitsText`): la cantidad, la tarjeta y el botón hablan de odres, frascos o sacos. `buyStock` sigue recibiendo unidades de la reserva.
- **Odres comprados:** cuentan en `waterCapacity` (`boughtSkins`), solo si el grupo ya lleva recipientes en las fichas.
- **Peso de los recipientes** (`dry`, `setEmptied`): vacíos pesan menos; al devolver el agua, lo de antes.
- API: `today()`, el día de la expedición, para que las tiendas de Armería repongan.

## 1.86.0
- **Precios del DJ:** ajuste `prices` (`{ own, by }`), la cuenta en `data/price-book.mjs` (sin leer ajustes: los datos la usan al cargar), `prices.mjs` y la ventana `apps/prices-app.mjs`. Un precio propio manda en el mostrador, en las tiendas y en la ficha; `by` multiplica un grupo.
- **Mostrador** (`departure.mjs`, `city-view.mjs`): las ocho provisiones a la venta, con cantidad. `STOCK` pasa de `data/city.mjs` a `data/supplies.mjs`, con precio de Picadora (`hard`).
- **Provisiones como objetos** (`SUPPLIES`): dieciséis, en el compendio y para la tienda. `inventory.mjs` las reconoce al cargar la reserva. Los recipientes se venden llenos y su precio incluye el agua.
- **API:** `supplyCatalog()` y `openPrices(grupo?)`. `chultCatalog()` trae los precios de hoy, `fixed` (precio cerrado: la tienda no le suma la Picadora) y `shelf` (la estantería). `buildCatalogItem` monta también `ec_sup_*`.
- `GEAR_SHELF` pasa a `data/shelter-gear.mjs`.
- Prueba nueva `prices`.

## 1.85.0
- **Nivel y Picadora** (`city-scale.mjs`, `TIERS` y `GRINDER` en `data/city.mjs`): CD, rivales, jinetes, daño y oro de la ciudad según el nivel medio. Cada tarjeta guarda su escala (`sc`). Los retos de las posadas usan la misma para CD y rivales.
- **Notas de la tabla «Chult Rumors»** (`City.Toa.<id>`): la original no dice qué es cierto. El texto del rumor no está en el módulo, solo nuestra nota, y no se puede leer en la mesa tal cual (`readable`).
- **Preguntar** (`ASK` en `data/city.mjs`): cinco sitios, cada uno con lo suyo (`gives`: `rumor`, `place`, `sky`, `check`). Con la CD +5, dos rumores o el lugar entero.
- **Libreta** (`city-notes.mjs`, `journey.city.notes`): texto, día, sitio y quién. La verdad no se guarda ahí: se busca por `src` y solo la ve el DJ hasta que da un veredicto (`giveVerdict`).
- **Tabla de la aventura:** `loadToaRumors` lee «Rumors of Chult» del compendio de la mesa, o una tabla del mundo con ese nombre. No se copia nada al módulo.
- **Archivos:** `pathParts` en `DC_SOURCES` (−1 o −2 al orientarse hacia ese lugar). No se suma con un mapa de Volo al mismo sitio.
- **Tiempo de mañana:** usa el pronóstico de siempre (`prepareForecast`), con la zona de salida.
- `goAndRoll`: elegir y tirar en un paso. `skillsFor`: habilidades con el bonificador del personaje. `CITY_PAGE`: lo del día, en la página del diario.
- «Campamento Justicia» también se reconoce como lugar.

## 1.84.0
- **De día en Puerto Nyanzaru** (`data/city.mjs`, `city.mjs`, `apps/city-view.mjs`; textos en `EXP.City`). Ratos por personaje y día (`errands`, 2 de fábrica): trabajar, preguntar, Gran Coliseo, día libre y bajos fondos. Todo por `queued`, con el dinero de las posadas (`charge`, `earn`). Se guarda en `journey.city`.
- **Templos:** conjuros por encargo a los precios de las guías de juego organizado de 2014, y bendiciones (`innUntil`, tres días). La maldición de muerte no se quita, a propósito.
- **Bajos fondos** (`DIVES`): tres locales de la mesa. Solo se usan sus nombres; los textos son nuestros. Favores y mercado negro del día (`journey.city.favor`, `.market`).
- **Carreras** (`city-race.mjs`): semanales. El cartel sale del número del día y las cuotas, de simular la carrera con quien monte. Montar va antes que apostar por ese animal. Si no se corren, se devuelve el dinero en `newDay`.
- **Catorce sucesos de día** (`EVENTS`), uno al día como mucho. No tocan los de la noche.
- **Tiendas** (`city-shops.mjs`): usa `merchants`, `openMerchant`, `merchantPresets` y `addMerchant` de Armería 2.17.0. Sin ella, o con una anterior, se dice y no falla.
- **Antes de salir** (`departure.mjs`): se calcula de la reserva, las fichas y el guía; no guarda nada.
- `api.guideBargain` suma ahora la rebaja de la calle y trae `text`. API nueva: `openCity`, `cityEvent`, `callRace`, `departure`.
- Prueba nueva: `city`.

## 1.83.0
- **Mapas de Volo** (`data/volo-maps.mjs`, `volo-maps.mjs`): diez lugares menores de `guide-places.mjs`. `mapParts` en `DC_SOURCES` (−2 al orientarse si el destino es ese lugar y alguien del grupo lo lleva; suma con el guía). «Estudiar» manda al DJ (`voloMapStudied`) una tarjeta con dirección, distancia, la errata y el botón `exp-volo-map`. La errata sale también en `PLACE_NOTES`. Nunca viaja en los datos del objeto.
- **API:** `voloCatalog()` y `buildVoloItem(id)` para la tienda de Volo de Armería. Los mapas no están en `chultCatalog()` a propósito: así no salen en otras tiendas ni en el botín al azar.
- **Compendio «Objetos y pociones»:** de 2 carpetas a 10, con nombre en el idioma de Foundry (`EXP.Pack`) y su sitio en `GEAR_SHELF`. Los ids de los objetos no cambian.
- **Inglés del equipo de viaje (42), los platos (15) y las herramientas (2):** `data/gear-texts.en.mjs`. También las etiquetas de rareza, pociones y remedios. `gearUpgrade` y `mealUpgrade` pasan a inglés lo ya repartido si su texto es el de fábrica.
- Pruebas nuevas: `volo-maps`, `gear-english`.

## 1.82.0
- **Lugares de los guías, solo para el DJ** (a petición del usuario): fuera `tellPlaces`, su botón y la sección de la ficha de los jugadores. En el Panel van dentro de «Solo para el DJ». La etiqueta de la CD es el nombre del guía, como la de su don.
- **El trato de cada posada** (`inn-regulars.mjs`, `data/inn-regulars.mjs`): 1 punto por casa y día en que piden algo o duermen allí, 2 por encargo, y ±1 a mano del DJ. Con 2, 5 y 10 sube el trato, y cada uno da una cosa (`PERKS`, con `hasPerk`). Se guarda en `journey.inns`.
- **Encargos** (`askJob`, `endJob`): cuatro por casa, a suertes, uno a la vez y sin repetir. `Ask` va a todos y `Note` solo al DJ. La paga va al fondo del grupo.
- **Quien no come** (`needsProfile`): la cena de la posada no lo cuenta (`supperLb`), y de entrada no se le apunta la comida. A quien le basta la mitad, media libra. Antes un forjado o un no muerto amanecía con el cansancio puesto y gastaba la reserva.
- **`managedMessage`** en las tiradas de las posadas y en las de `weather-day.mjs` y `weather-scenes.mjs`: Inspiración Heroica no ofrece repetirlas desde el chat, donde el módulo ya no las lee.

## 1.81.0
- **Los lugares que conoce cada guía** (`data/guide-places.mjs`): 25 lugares del mapa, reconocidos por su nombre en inglés o en español, y para cada guía `sure` (sabe llegar), `heard` (ha oído) y `quiet` (se lo calla). Textos en `EXP.Places` y `EXP.Guides.<guía>.Places`.
- **Orientarse** (`placeParts` en `guide-places.mjs`, por `DC_SOURCES`): −2 CD si el destino es de los que sabe, −1 si ha oído hablar. Lo que calla cuenta como sabido con lealtad 10. La etiqueta de la CD no dice el lugar.
- **Al elegir guía:** pestaña de lugares con la distancia desde el grupo (`hexesFrom` en `route.mjs`, un solo recorrido), botón para ponerlo como destino y para contarlo en el chat, y el filtro «¿Adónde van?», que se suma al de «¿Qué necesitan?». También en la pestaña Expedición y en la ficha de los jugadores (sin lo que calla).
- **Al entrar en un lugar**, la tarjeta del DJ añade lo que dice el guía (`PLACE_NOTES`).

## 1.80.0
- **Spa y patio** (`data/inns.mjs`): `jacuzzi`, `mudBath`, `deepMassage`, `footMassage`, `headMassage` y `spaDay` en Kaya; `pool`, `dockMassage` y `barber` en el Lagarto. Apartados nuevos: `baths`, `massages` y `contests`.
- **`together`**: con otro del grupo en lo mismo ese día, `innMood` a los dos. **`pack`**: un renglón que son varios tratamientos; se paga una vez y cada parte cuenta por su lado.
- **`SPA_MAX`** (3): tratamientos al día por personaje, sin contar los `quick`. Si no cabe, no se cobra.
- **Retos** (`contest`, `startContest` y `contestImpl` en `stay.mjs`): contra un rival a suertes, contra una CD o por rondas (`drinks`, con la CD y los niveles de cada bebida de la carta). Tira el dueño del personaje con la ventana de dnd5e y resuelve el DJ; `round` evita que un segundo clic cuente. El bote vuelve a quien pagó (`payer`). A quien el alcohol no le hace nada no le aceptan el duelo de copas.
- `swallow`: lo que hace una copa, en un solo sitio (la carta y el duelo).

## 1.79.0
- **Descansos en las posadas:** botones de descanso largo (una o varias noches) y corto (`shortRest`, cada cliente abre el de los suyos).
- **Pasos del amanecer en la ciudad** (`innBefore` e `innAfter` en `day.mjs`): `DAWN_STEPS_EXTRA` y `DAWN_AFTER_REST` corren también en una noche de posada, con `{ city, passing }`; los que son solo de la selva llevan `jungle`. Antes no se hacían: un favor de guía o el desgaste de un forjado se quedaban a medias.
- **Qué recuperó cada uno** (`rest-report.mjs`), en la tarjeta de la posada y en la del amanecer. Página del diario por tanda (`writeCityPage`).
- **Cena:** sin comida pagada, de la carta del día o de la reserva; sin nada, el descanso no quita cansancio (regla de 2014).
- **Alcohol con Armería 2.15:** `ArmasAmpliadas.drink`, resaca (`wakeUp` tras pasar la fecha, en `turnDay`), costumbre y adicción. `drinkBase`, `proofOf` y `upOf`: el Lagarto suma 2 a la CD y 1 al efecto (`strong`, `kick`); desde CD 17, 2 niveles. Con una Armería anterior, solo sube la ebriedad.
- **Sangre de Amn** (`amnBlood`): CD 22 fija, 3 niveles. Decisión de la mesa.
- **Rest Recovery** (`rest-guard.mjs`): con ese módulo activo, `longRest()` vuelve antes de guardar, y él pisa el cansancio que dejábamos en `dnd5e.preRestCompleted`. `fullRest` espera a que el descanso esté guardado (posada y amanecer) y `holdRest` corrige el cansancio al guardarlo, también en el descanso pedido desde la ficha. Antes, con él, dormir quitaba el cansancio de las enfermedades y el de no comer. `tests/rest-recovery.test.mjs` lo prueba con uno que hace lo mismo que la 7.0.2.
- **Prueba en Foundry** (`inn-test.mjs`, desde el diagnóstico): compara la ficha antes y después de cada efecto.

## 1.78.0
- **Carta ordenada y filtros** (`apps/stay-view.mjs`, `filterMenu`): apartados propios (`GROUPS` y `catOf` en `data/inns.mjs`; la sección del diario ya no manda), `tagsOf` saca de los números para qué sirve cada cosa, buscador sin tildes que no redibuja, orden, y casillas. Preferencias por usuario en el ajuste de cliente `innView`. Los precios de la carta pasan a la pestaña de cuartos.
- **28 cosas nuevas** (`EXTRAS`), con historia es/en. Mecánicas nuevas: `sober`, `clean`, `hitDie`, `bet` y `adv: "poison"`. Ajuste `innExtras` para quitarlas. Si el diario ya trae una, no se repite.
- **La cuenta** (`stay.log`, las últimas 120 líneas) y lo que lleva tomado hoy cada personaje.
- **Corregido:** los pedidos van en fila (`queued`) y no fallan con «hay otra acción en marcha»; usar una botella en ese momento la gastaba sin efecto. Los ganchos de uso solo miran nuestra actividad (`USE_ID`). Los renglones tienen una clave por su nombre, no por su posición: cambiar el diario con la ventana abierta ya no puede cobrar otra cosa.

## 1.77.0
- **Posadas, botones:** `portCardHTML` (`hud.mjs`) en las escenas con «Nyanzaru» en el nombre, `innSceneControl` en los controles de escena e `innJournalControl` en la cabecera del diario de cada posada. `innState` vale también con el mapa de la ciudad abierto.
- **Carta completa** (`data/inns.mjs`): 79 cosas con efecto (`up`, `adv`, `flip`, `temp`…) y su historia propia (`Inn.Fare.<clave>.Lore`, es y en). Las frases de lo que hacen se arman con los números (`doesOf`): no hay otra copia. Un efecto por clase y día (`camp.treats`); los cócteles que el módulo no conoce siguen a suertes.
- **Precios:** multiplicador por posada (ajuste `innPrices`; Kaya, 2 de fábrica, decisión de la mesa). El cuarto no cambia. En la mesa de Kaya los efectos de 1 hora duran 4 y los puntos temporales suben 2.
- **Para llevar** (`inn-items.mjs`): botellas y barriles con medidas, tabaco y juegos con actividad. No cuentan como provisiones en la reserva. La jarra y el parche dan descuento.
- Se pide sin alojarse, ronda para todos, y la salvación de la bebida la apunta el DJ una vez por cabeza.
- `meals.mjs`: `treatToday` y `reliefToday` (calor, sed y temblores juntan lo que se comió, se bebió y se hizo).

## 1.76.0
- **Posadas de Puerto Nyanzaru** (`stay.mjs`, `inn-journal.mjs`, `data/inns.mjs`, `apps/stay-view.mjs`): estancia aparte del día de expedición, en `journey.stay`. Cuartos, cuenta en cobre, noches de 1 a 10 con vista previa y paradas, carta con efectos, rumores para el DJ.
- La carta, los precios y los rumores se leen de los diarios del mundo; el módulo solo lleva una carta corta propia. Los textos de esos diarios no se copian al repositorio.
- `day.mjs`: `turnDay` (sale de `dawn`, sin cambiarlo), `restAtInn` y `BEFORE_DAY`. `diseases.mjs`: `cityDiseases`. `temper.mjs`: `innMood`, con tope y una vez al día.
- El gancho `expedicion-chult.newDay` lleva un segundo dato en las noches de posada: `{ city, passing }`. Nuevo gancho `expedicion-chult.innNights`.
- API: `openInn`, `openStay`, `passNights`, `leaveInn`, `getStay`, `innState`. Prueba: `tests/inns.test.mjs`.

## 1.75.3
- **Roshan** (`EXP.Cast.roshan.Bio`, `Guides.roshan.Say.legacy`, es y en): once montones, no diecinueve (ocho familias ya habían cobrado). La caja de piedras era la de engañar ladrones, y contaba con que Aremag no la abriera hasta el fondo. Aremag no cuenta como pago la caja buena. Por qué Nela sigue callada, pista nueva en Ahoyhoy y la pistola ya no flota.

## 1.75.2
- **Beatrix** (`EXP.Cast.beatrix.Bio`, `Item.Badge`, es y en): solo leyó la primera línea del pagaré; Harrow hizo firmar varias copias y dejó una a la vista; Silas tenía preparado el zurrón con la placa y la carta; la puerta se abre al tocarla con la placa (por eso ella no pudo volver); los Pike esperaban junto al sótano y dieron el nombre de Harrow en Fuerte Beluarian (`Goal1`). La placa va siempre en el cinturón.
- `Bond` sigue diciendo «el saloon de su padre» a propósito: es una pista, y ahora lo dice `Bio.Clues`.

## 1.75.1
- **Lyricus** (`EXP.Cast.lyricus.Bio`, `Guides.lyricus.Secret`, es y en): la expedición de Odalys fue hace cinco años, no veinte. El campamento son huesos descalzos y mochilas medio podridas; la octava mochila se explica (Crewe la dejó para que lo esperaran). El libro sale el primer año y Lyricus tarda más de uno en llegar a la ciudad. Crewe cambia su versión por pánico. En Dungrunglung solo hay un dorado, Groak, como en la aventura.
- `cast.test.mjs` vigila esas fechas.

## 1.75.0
- **Trece, trasfondo nuevo** (`EXP.Cast.trece.Bio`, `Item.Deck/Contract/Drawing`, `Guides.trece.Secret`, es y en): una sola cadena de causas que sale del préstamo de Candela. Fuera el contrato reutilizado, los cuarenta años de cartas a «A.» y el desván. Cuatro cosas por descubrir, con tres pistas o más cada una, y un plazo (cuatro meses). Sin cambios en cifras, rasgos, lealtad ni misiones.
- La ficha que ya esté en Actores no se toca: hay que borrarla y volver a traerla.
- `cast.test.mjs` vigila que no vuelva lo viejo y que cada conclusión tenga sus pistas.

## 1.74.1
- **Cofre del grupo:** `isStorage` (`toa.mjs`) reconoce el personaje sin niveles y sin jugador, y los montones de Item Piles. `members()` ya no lo incluye; `carriers()` sí, y es la que usan los inventarios, la sal, el equipo de secado y el cuadro «Quién va». `travelAs` manda sobre la detección.

## 1.74.0
- **Velada con espera (balanceo intencional):** `runVigil` tira `VIGIL_REST` (1d4) y `settleTemper` guarda `party.vigilNext`; `vigilRest()` dice cuánto falta. Bloquea las veladas (menos `fallen`) y la actividad `tales` (`requires: "tales"`). Simulado en 4 campañas de 140 días con velada siempre que se puede: sin espera, 0 quiebres (2,8 con Picadora); con espera, 12 (18 con Picadora, moral media −0,75).
- **Corregido, ayudantes de refugio y fuego:** `rollShelterFire` no aceptaba `shelterHelperId` ni `fireHelperId`, que la actividad *Refugio* sí le mandaba; el ayudante perdía su noche y no sumaba nada.
- **Corregido, enfermedades con Picadora de carne:** el manual y la tabla de CD decían +2, y `saveSpec` no lo aplicaba. `rules.meatgrinder.diseases` (2), en `saveSpec`, `exposureDC` y `nurseDC`. `afflictionsFor` pasa a Heridas Graves la CD sin él, porque la clínica suma el suyo.
- `hardDC` (`camp.mjs`): las CD fijas llevan la Picadora como parte aparte.
- **Test de la moral:** `beast`, `quiet` y `regret` ya no suponen algo que pasó en la mesa; respuestas confusas reescritas, en los dos idiomas.
- Prueba nueva `meatgrinder`.

## 1.73.0
- **Voz de mando** (`inspirer`): `BOONS` y `putBoon` ponen a cada compañero un efecto con `flags.automated-conditions-5e.d20.bonus` (`bonus=1d6; optin; usesCount=1`). `clearBoons` lo quita al día siguiente; la marca es `temperBoonKey`.
- **Sangre fría** (`steady`): `scripts/cool-head.mjs`. `coolRolls` reúne las tiradas que se pueden cambiar (actividades, marcha, salvaciones sin resolver y d20 del chat de los últimos 10 minutos con menos de 15) y `coolRoll` cambia el dado con `addToActivity`/`addToSave` (`nat`), o calcula el total nuevo para la tarjeta.
- **Arrebato** (`daring`): pone a `false` `flags.midi-qol.actions.action`.
- **Temerario** (`reckless`): `rollWhen("grants.attack", "adv", …)` con `combat?.round === 1`.

## 1.72.1
- **Entrada del DJ:** `migrateRollModes` corría en cada `ready` y pedía `token.actor` a todas las fichas sueltas de todas las escenas, lo que obliga a Foundry a montar esos actores. `rollModesOnce` lo hace una vez por mundo (`rollModesDone`).
- **Ventanas:** Panel, campamento y marcha se refrescan juntas con un `debounce` de 40 ms. Un día guarda unos 44 cambios de estado y el amanecer, más de diez seguidos.

## 1.72.0
- **Test de la moral** (`QUIZ`): 13 escenas de seis respuestas (cada rasgo sale tres veces y ninguna pareja coincide más de dos), final entre cuatro (`FINALISTS`) y pregunta de desahogo (`RELIEFS`). `LIKES` y `HATES`, diez cada uno. Con respuestas simuladas acierta uno de los dos rasgos más fuertes el 93–94 % (74–75 % si se contesta con dudas), casi igual que antes con ocho rasgos.
- **Virtudes nuevas:** Ojo avizor (1d4 a la iniciativa del grupo hasta el amanecer), Carcajada, Buena memoria, Hueso duro. **Falencias nuevas:** Insomne, Huraño (no ayuda en la marcha, la orientación ni el refugio), Fanfarrón, Tembloroso, Nostálgico, Supersticioso.
- **Resoluciones** (`crackOutcome`): 1 arrastra, 2–4 un día más, 5–11 falencia, 12–15 aguantarse CD 10, 16–18 se sobrepone, 19 sube a +2 y levanta a otro, 20 virtud. La probabilidad de falencia no cambia.
- **Salidas nuevas:** `talkFlaw` (Persuasión, Perspicacia o Medicina CD 13, una vez por falencia; el apoyo, sin tirar), actividad `unwind` (Desahogarse, cada cuatro noches) y veladas que calman (`FLAWS[k].soothe`). Veladas `praise` y `truths`.
- **Equilibrio**, simulado en 8 campañas de 140 días con las funciones reales: quiebres 115 → 88 si se desahogan a menudo; éxito en actividades 61,5 → 63,6 %. Desahogarse da 1 y no 2: con 2 los quiebres caían a la mitad.
- `retakeTemper`: repetir el test sin perder lo que se tiene. Manual: páginas `temper` y `tempertest`, comprobadas contra los datos.

## 1.71.1
- Ajuste de cliente `myWeather` y `refreshMyWeather` (`ambience.mjs`): `canvas.weather.renderable`, solo con el clima que pone el módulo. No toca la escena.
- `mountHudCard` no rehace la tarjeta si su contenido es el mismo.

## 1.71.0
- `ambush.mjs`: «Ya los olí» de Azaka, al elegir sorprender, apunta `ambush` en el encuentro; `combatStart` pone `surprised` a los hostiles y `combatTurnChange` se lo quita a cada uno al acabar su turno (o `deleteCombat`). Solo el que puso el módulo.
- `keepMorningHP`: un descanso largo desde la hoja, antes de empezar el día, repone los puntos de golpe temporales del guía y de la carta de Trece. `DAWN_AFTER_REST` recibe `byHand` (descanso largo «Nunca» y noche con descanso): `guideMorning` y las golosinas del cocinero lo cuentan.
- `data/cast.mjs`: efectos en `Dodge`, `Foreseen`, `Cover`, `Agility` y `Nameless`; velocidad 0 en `Shell`; `OverTime` en `Skin`; `otherActivityId` en la daga de Lyricus; duración y `specialDuration` donde el texto pone un final; `useConditionText` en todas las reacciones (sin él, Midi-QOL las ofrece siempre que aciertan).
- `tests/ambush.test.mjs`.

## 1.70.0
- Caras (`assets/guides/<clave>-face.webp`, campo `img` de `GUIDES`) para los nueve guías de la aventura; salen de su tarjeta con `tools/cards/faces.py`.
- `guideImg(key)`: una sola regla para la cara (la del actor, salvo la de Foundry por defecto; si no, la del módulo). La usan `guideFace` y `voiceCard`.
- `card({ img })`: retrato en vez de icono en la cabecera de una tarjeta del chat.

## 1.69.0
- Tarjetas (`assets/cards`) de los nueve guías de la aventura (todos menos `artus`): `salida`, `azaka`, `river`, `musharib`, `hew`, `faroul`, `qawasha`, `eku` y `shago`, con `card: true` en `GUIDES`. Dicen lo mismo que las de la aventura y en el mismo tono, con redacción propia, los precios de la mesa y nada de `Secret`.
- `tools/cards`: el generador (papel, brochazo, recorte del retrato y letra). No lleva las imágenes de origen ni las fuentes.

## 1.68.0
- API `registerDC(fn)`: otro módulo añade una fuente a `DC_SOURCES` (`dcs.mjs`). La usa *Transformaciones de Grim Hollow* 1.16 para el olfato al cazar.
- `detectNeeds` pregunta a ese módulo el tipo de criatura (`api.creatureTypeOf`): un no muerto o un elemental por transformación no come, no bebe ni enferma, aunque la hoja diga otra cosa. Manda siempre lo que el DJ corrija en «El grupo».
- `tests/transformed.test.mjs`.

## 1.67.0
- `route.mjs`: `fadeTrails` (al amanecer y al cambiar los ajustes), `clearTrails({ day })`, `forgetGround`, `trailCount`; ajuste `trailDays` (0, 3, 5, 10, 20, 30; por defecto 10). Los cambios del mapa van en fila.
- `drawTrail` sustituye la línea del mismo día; `cancelDay` la quita y `restoreSnapshot` la devuelve. Cambiar «Rastro del viaje en el mapa» vale también para lo ya dibujado.
- Pestaña Expedición: sección «Camino recorrido». `tests/trail.test.mjs`.

## 1.66.6
- `ashSquall`: vigías de día −10 (decisión de la mesa), en `weatherMods`, la tarjeta (es y en) y el manual.

## 1.66.5
- `weatherMods`: `ashSquall` ya no suma la calima genérica (`HAZE_EVENTS`) a sus propias cifras. Baja su dureza a la que anuncian la tarjeta y el manual.
- Textos de `Weather.Effect`: desgaste en `sulfurRain`, `acidMist`, `sinkholeRain` y `hailstorm`; hierbas en `blackMold`; barro en `sinkholeRain`.
- Manual: 29 sucesos nuevos en la tabla del clima, reglas añadidas completas, API y avisos nuevos. `manual-facts` compara cada suceso con `weatherMods`, en el manual y en la tarjeta (es y en).

## 1.66.4
- Motivo de ánimo `story` (favor de Faroul, resultado 3): cuenta en `DAY_UP` y como historia para a quien le gustan. Antes apuntaba `tales`, que la moral individual no suma.
- `syncAura` también sin guía, por la carta del día de Trece.
- `tests/guide-effects.test.mjs`: mide los 84 rangos, 13 pegas y 14 legados, y que cada uno cambie solo lo que dice.

## 1.66.3
- `assets/cards/*.webp`: vuelve el diseño de 1.66.0 con textos nuevos y más cortos que en 1.66.2. Las tres cartas de Trece van boca arriba (0, XIII y XVIII).
- Lugares en español en `es.json` y en el manual: Fuerte Beluarian, Campamento Venganza, Fondeadero Jahaka, Dedo de Fuego.

## 1.66.2
- `assets/cards/*.webp` rehechas: textos más largos (saberes, lugares, encargo propio, precio y el otro trato de `Deal`), retratos recortados y papel claro.

## 1.66.1
- `readJourney()` y `readRules()`: lo mismo que `getJourney()` y `getRules()`, montado una vez por cambio y sin copiar (`shared()` en `settings.mjs`). Son solo para leer; quien vaya a cambiar algo pide la copia de siempre. Con 400 momentos en la crónica y 300 marcas, un dibujo del HUD pasa de 75 a 2 ms en Node.
- Pruebas nuevas: `shared-settings` (se olvida al cambiar, nadie lo estropea desde fuera) y `ustedes` (ningún texto con «vosotros»).

## 1.66.0
- **Tarjetas de los guías de la mesa** (`assets/cards/<clave>.webp`, `guide-cards.mjs`, campo `card` en `GUIDES`). «Enseñar su tarjeta» la abre con `ImagePopout` en la pantalla de todos por el canal del módulo (`guideCard`, solo si lo manda un DJ); «Ver su tarjeta», en la propia. `ExpedicionChult.showGuideCard(clave)` y `openGuideCard(clave)`. Los textos de las imágenes están en español.

## 1.65.1
- Historias nuevas de los cuatro guías de la mesa, en la biografía de su ficha (apartados `Past`, `Truth`, `Clues`, `Ends` y `Others` en `EXP.Cast.<clave>.Bio`) y resumidas en `Secret`. Cuadran con sus metas, sus objetos y los demás guías.
- `data/cast.mjs`: `prose()` reparte los textos largos en párrafos y listas. Los tokens de quien tiene visión verdadera la usan.
- Las fichas que ya estén en el mundo no se tocan.

## 1.65.0
- **Trece**, guía de la mesa: `GUIDES.trece`, `EXP.Guides.trece`, ficha en `data/cast.mjs` (desafío 11). Sus 28 conjuros se copian del compendio `dnd5e.spells` al rehacer el de personajes (`SPELLS`, `cast-pack.mjs`); si falta alguno, la ficha sale sin él.
- **Tarot** (`data/tarot.mjs`, `tarot.mjs`): la carta del día se guarda en `bonds.trece.card` y suma como una fuente más de `sources()`. Se saca con `newDay`; lo inmediato (puntos temporales, cansancio, inspiración, oro) se reparte entonces y los hexágonos, al tirar la distancia. Campos nuevos: `tarot`, `reading`, `hexes`, `temp`, `rest`, `inspire`, `gp`, `draw`. `ExpedicionChult.drawCard()`.
- **Mercado negro:** `bargain` (`ExpedicionChult.guideBargain(especialidad)`, 10 más en `blackMarket`) y `stash` (va en `cacheOpened`; sin Armería y Botica 2.11.8, 25 po al fondo).
- **Promesa** (`quiet`, `setQuiet`): lo que cobra si no le preguntan. La rebaja no se guarda como último precio pactado.
- **Mantenimiento:** `constructs()` incluye al guía aunque no esté en el grupo; `flags.expedicion-chult.maint` en el rasgo (`{ gp, hands, ask }`) para modelos que cuestan más y necesitan otras manos. El guía pone las piezas de lo que cobra. Señal nueva para la lealtad: `mended`.

## 1.64.0
- **Lyricus Notadorada**, guía de la mesa: `GUIDES.lyricus`, `EXP.Guides.lyricus` (con doce versos en `Poems`), ficha en `data/cast.mjs` (desafío 2).
- Su favor pregunta qué canción: inspiración (solo a quien no tenga), nana (`lullTonight`, +3 esa noche, guardada en `bonds.lyricus.lull`) o marcha (1 hexágono). Los días que anima al grupo suelta un verso al amanecer (`poem()`).
- `data/cast.mjs`: tamaño, inmunidades y salvaciones sin mitad de daño.

## 1.63.0
- **Beatrix Flint**, guía de la mesa: `GUIDES.beatrix`, `EXP.Guides.beatrix`, ficha en `data/cast.mjs` (desafío 3). Ilustración firmada por Terrible Animal, puesta por el usuario.
- Campos nuevos de guía: `tidy` (repaso del equipo cada tantos días; el del legado sigue sin guía) y `hone` (daño con armas, en el efecto del grupo).
- `scripts/upkeep.mjs`: suciedad, desgaste y armas de fuego sin tirada (`ArmasAmpliadas.tendFirearms`, 2.11.7; con versiones anteriores solo las seca). El favor deja un efecto `honed` hasta el amanecer de pasado mañana.
- «Cancelar el día» quita también lo que el favor de hoy dejó puesto (el trago de Hew y el repaso de Beatrix).
- Roshan: su barco es *La Santa Sofía* y su secreto vale con Lucky Jack en el grupo.
- `data/cast.mjs`: `sheet` y `save` comunes a todas las fichas.

## 1.62.0
- **Roshan Blackwater**, undécimo guía, de la mesa: datos en `data/guides.mjs`, textos en `EXP.Guides.roshan`, favor en `guide-favors.mjs` (oro, un alijo por `campCache` y el desvío).
- **Compendio de personajes** (`packs/personajes`, `scripts/cast-pack.mjs`): fichas de `data/cast.mjs` con los textos de `EXP.Cast`, en el idioma del DJ. Entran en el mundo al contratar al guía (gancho `guideHired`) o con «Traer su ficha». `ExpedicionChult.bringGuide(clave)` y `syncCastPack()`. Fila propia en el diagnóstico.
- `syncDocsPack` (de `items-pack.mjs`) pone al día cualquier compendio del módulo.
- Campos nuevos de guía: `img` (retrato propio), `coin` (po al fondo por alijo) y la zona `COAST`. Grupo 0 en la lista y filtro «Botín».

## 1.61.1
Repaso de la moral individual y de las tiradas con cuadro.
- **Cerrar el cuadro no es fallar:** `rollActivity` devuelve null y no se apunta nada (antes guardaba un 0 y gastaba la actividad); `rollNavigation` avisa (`Errors.navClosed`) en vez de dejarlos perdidos.
- `noteRoll` no espera al quiebre por pifia: sus dados tardaban más que la respuesta al jugador y le salía un aviso de que el DJ no contestaba. `temperIdle()` para esperar a la fila.
- Los efectos de falencia se ponen al día al cambiar `rules` o `preset` (`flawEffectOk`, `tidyFlawEffects`): al apagar la regla se quedaba la desventaja puesta.
- Lo del DJ (cambiar, subir, bajar, dar la virtud, reiniciar) pasa por `temperGM`: con dos DJ, el que no era el activo pulsaba sin que pasara nada.
- Repetir el test con una falencia encima cambia también el efecto. Una falencia nueva vuelve a ser secreta. Solo se guardan respuestas que existen.
- Los plazos (`within`, `canBreakOn`) no se atascan si el DJ hace retroceder el calendario.
- **Equilibrio:** un día sin mover ni un hexágono cuenta como día quieto (tope de +2, sin efecto del plan). `travellers` deja fuera a los muertos.
- «Hijo de la selva» se gasta también al apretar los dientes.
- El test va primero a quien tiene al personaje asignado, con una ventana por personaje y el foco en la pregunta nueva.
- Aspecto: respuestas más grandes, final del test y ficha con menos huecos, escala que no se corta en estrecho, botones del HUD en su línea, pie del test en una fila.

## 1.61.0
- **Moral individual** (`scripts/temper.mjs`, datos en `scripts/data/temper.mjs`, ventanas en `scripts/apps/temper-view.mjs`, velada en `scripts/vigil.mjs`). Regla añadida `extras.temper`, puesta por defecto; `extras.temperSoft` y el ajuste `temperPace`. Se guarda en `journey.temper`.
- Se mueve al amanecer (`settleTemper`, dentro de `settleMorale`); los quiebres del día nuevo y los avisos, en `temperMorning`. El ánimo del grupo es la media (`moraleValue`) y su valor guardado no se toca.
- **Cambios de equilibrio a propósito:** en las actividades, el dado es el de cada uno (±1d4 desde 3) en vez del del grupo (hasta ±1d6). Topes: ±3 al día, lo rutinario entre −2 y +2, un quiebre por día y uno de respiro, cinco días entre virtudes. Simulado: la media de aciertos sube de 1 a 4 puntos.
- Actividades: `pushActivity`, `sure` («Hijo de la selva»), `ctx.configure`. Salvaciones: guardan el dado natural, `pushSave`, `sureSave` («Manos firmes»).
- Diagnóstico: test hecho y efectos de falencia sueltos. `tidyFlawEffects` tras deshacer el día o borrar.
- Pruebas: `temper.test.mjs`, y `full-days` juega 100 días con ella.

## 1.60.0
- **Arreglo:** los cuadros de diálogo (`.exp-dialog`) no se desplazaban: con `overflow: hidden`, el foco en el botón los dejaba bajados. Ahora baja `.dialog-content` y el pie queda fijo.
- **Ramas:** `askPath` elige con un clic (sin la segunda ventana) y `pathBlocked` dice por qué no se puede. `proposePath`: un jugador pide una desde la ficha del guía o la tarjeta del chat, y el DJ la confirma. Botón «Ver las dos ramas» para todos.
- **`resetBonds` / «Reiniciar guías…»:** uno o todos; el contrato y los pagos no cambian.
- **Cambio de equilibrio a propósito:** con la Picadora de carne, `against` quita 2 de confianza y `harm`, 4 (`trustMove`). La rama elegida se queda aunque pierda rangos. El aviso del DJ lo dice.

## 1.59.0
- Al acampar, `remindWounds` (Heridas Graves 3.22.0) avisa de los heridos por tratar. `api.dawnRest()` dice si el grupo está en el descanso del amanecer.
- Botones de lealtad: «(+1d4 de lealtad)», con su explicación al pasar el ratón (`Guides.Loyalty.MoveTip`), y una línea más en «Cómo se leen los números».
- Manual: tabla de los tres botones, con cuándo usarlos y un caso completo.

## 1.58.1
- `migrateRollModes`: la puesta al día de los efectos al cargar va de uno en uno: si uno acaba de borrarse, los demás no se quedan sin arreglar.

## 1.58.0
- **`gear-grime.mjs` (nuevo):** estados ligeros del equipo, uno a la vez por personaje: `soaked`, `gritty` y `moldy`. `GEAR_GRIME` dice qué suceso trae cada uno (16). El botón es el mismo del desgaste, `exp-gear-wear`; una segunda vez sin limpiar llama a `wearGear`.
- Se quitan con «Mantenimiento de equipo» (todo el grupo, por el DJ: `campCleanGear`); lo empapado, además, al encender el fuego o con un amanecer despejado. La actividad sale también si solo hay equipo sucio.
- Protegen la hamaca con dosel, la capa encerada y el bote estanco (agua y moho) y la manta ignífuga (incendio). Con Armería y Botica 2.11.5, la arenilla sube 1 el número de fallo de las armas de fuego equipadas (`foulFirearms`).
- **Arreglo:** el desgaste de un arma penalizaba todos los ataques del personaje. Ahora se resta al tirar, solo con ella (`wornPenalty`). El de una armadura deja de contar si se la quita. Los efectos de mundos anteriores se corrigen al cargar.
- **Cambio de equilibrio a propósito:** `hailstorm` y `floodedForest` también desgastan.
- Textos del desgaste sin nombres de módulos ni de funciones; «herramientas de hojalatero», como en el SRD.

## 1.57.1
- **Pociones:** texto nuevo en los dos idiomas (`Potion.<clave>.Look` y `.Desc`, `Potion.DrinkRule`), comprobado contra sus datos. `potionUpgrade` pone al día las repartidas.
- **Remedios:** `Remedy.Rule` sin nombrar otros módulos; la insignia de rareza coincide con la rareza del objeto (`remedyRarity`); `remedyUpgrade`.
- **Arreglo:** `remedyOf` y `potionKeyOf` aceptan también la marca de Armería y Botica (`flags.armas-ampliadas`): lo comprado en sus tiendas no hacía nada.
- **Arreglo:** el catálogo que lee Armería y Botica llevaba las claves internas como nombre.
- Tres fichas de equipo ya no tratan de «vosotros».

## 1.57.0
- **`data/meals.mjs` y `meals.mjs`** (sustituyen a `amethyst-dragon-expedition.mjs`): 15 platos con actividad «Comer», propiedad `nutritious` o `hydrating` y efecto. Uno por persona y día (`camp.meals`). Los que llenan quitan la comida de esa cena; los fríos bajan la CD de calor y deshidratación; motivo de ánimo `meals` con al menos medio grupo.
- **`shelter-gear.mjs`: 42 objetos.** Entran 8 de Amethyst Dragon (túnicas, pieles, carreta y los cinco que se repetían en Armería y Botica, rehechos) y 6 nuevos.
- **`data/weather-help.mjs` y `gear-help.mjs`**: qué equipo ayuda en cada escena o apuro (`adv`, `half`, `immune`), a quién y si se gasta. Lo usan `resolveScene`, los botones de `weather-day.mjs`, las langostas, la evaporación y el barro del día.
- **Cena:** `emergencyGear` (cuentas de agua, azote del hambre) antes del reparto, y `safeDrinkers` (estómago puro). Fila «De la mochila» en la tarjeta.
- **Alijos:** fuente `gear` con `pickCacheGear` (`basic`, `good`); siete resultados la traen. `TABLES_VERSION` 6.
- **Cambios de equilibrio a propósito:** túnicas de 5 a 110 po, pieles de 10 a 90, bola de nieve flotante de 1,5 a 6 y bollo de escarcha de 0,5 a 2, porque ahora tienen efecto.
- **Arreglos:** precio y peso por unidad en los objetos que vienen en paquete (la tienda daba un sobre al precio de cinco); los objetos con usos apilados cuentan los de todos y pasan al siguiente al acabarse uno; los consumibles con usos no se desgastan con la lluvia; las bebidas cargadas en la reserva cuentan como agua; el ungüento de alcanfor se reconoce por su nombre en inglés; 16 iconos que no constaban en Foundry.
- **Al abrir el mundo** se ponen al día los objetos repartidos: conservan cantidad y usos, y al texto solo se le añade lo nuevo.
- El catálogo del manual sale de los datos.

## 1.56.0
- **Fuera el herbolario propio:** `hamund.mjs`, `medica-plantarum.mjs`, `apps/hamund-app.mjs`, sus seis archivos de datos, sus estilos, sus textos y los ajustes `sharedHerbalism` y `hamundMeatgrinder`. Todo eso vive en Armería y Botica Ampliadas, con más hierbas. Sin ese módulo no salen hierbas al forrajear ni en los alijos.
- **`herbs.mjs`** (nuevo): `forageFinds`, `lootHerb`, `giveHerb`, `openHerbalism` y `adoptHerbs`. Los ingredientes y los remedios silvestres también se sortean ya en Armería y Botica.
- **`adoptHerbs`** pasa además tinturas, pociones, dotes, conjuros, efectos, adicciones, el cuaderno de fórmulas y los objetos sueltos del mundo; y a todos los actores, no solo a los personajes.
- **Compendio de objetos:** sin las hierbas ni sus carpetas (se borran solo las nuestras). Quedan pociones, remedios, equipo y herramientas.
- **Arreglos:** el bono de hierbas del clima y del guía (`herbForageBonus`) se suma al forrajeo del campamento; la *Antiplaga* se reconoce con la marca de Armería y Botica; las reglas guardadas con claves antiguas no sacan casillas sin nombre.
- Se quedan las «Hierbas medicinales de Chult» de la actividad «Recolectar hierbas».

## 1.55.4
- **Forrajeo y alijos:** `rollBiomeHerb` usa la del Herbolario compartido, que incluye la flora de *Amethyst Dragon*; `giveHamundHerb` ya no descarta las que no están en su propia lista.
- Los nombres de lo encontrado, en el idioma de Foundry.

## 1.55.3
- **HUD:** la hierba activa sale de `herbStatus` del Herbolario compartido; se redibuja al cambiar `flags.armas-ampliadas.hamundActive` y al quitarse la marca (`-=`).
- **Herbolario propio:** `onHerbEnd` solo en el cliente que borró o apagó el efecto; `resetHamundLongRest` borra la hierba activa sin efecto; *Recolección madura* solo por dote, rasgo o trasfondo; `autoDestroy` también con cargas.
- **Esporas febriles:** `dnd5e.restCompleted` solo avisa en el cliente que descansa.

## 1.55.2
- **Calor y armadura:** `heavyArmor` e `isHeavyArmorOnly` no cuentan las armaduras con `aaBreathable` (Transpirable, de Armas Ampliadas): ni salvación al final del día por llevarla puesta, ni +2 a la CD, ni desventaja. La ropa pesada y la falta de agua siguen contando.

## 1.55.1
- **Dados:** `systemFor(theme, type)` mira dado a dado: el que no tiene modelo (el `1d2` de la lluvia ligera, los `1dN` de las tablas propias) pide `standard` con el color del tema, en vez de un juego que no lo trae.
- **`previewDice`** y su botón en Herramientas (solo con Dice So Nice): un d20 y un d6 de cada tema, sin sincronizar.
- **Color de respaldo de la hoguera:** textura `fire`, que está en la documentación de Dice So Nice; `lava` no.

## 1.55.0
- **Dados temáticos en 3D** (`dice-models.mjs`, `models/`): un `DiceSystem` por tema con d4–d20 y d100, y d3 en peligro (`1d3` de `day.mjs`). El brillo se anima con `material.mixer`; con el modo fotosensible de Foundry queda fijo.
- **Arreglo:** `applyTheme` solo ponía `colorset`, y Dice So Nice conserva entonces el juego del jugador: con uno de modelos GLB, el tema no se veía. Ahora manda también `appearance.system` (`systemFor`), y `standard` si los modelos no se registraron.
- **Arreglo:** `applyTheme` pisaba el `flavor` de cada dado con la clave del tema. Ya no lo toca.
- **Colores de respaldo** con textura, borde y material propios.
- **Prueba nueva** `dice-themes`.

## 1.54.3
- **Ajustes:** `getSetting` los recuerda y los olvida al cambiar cualquiera (`forgetSettings`), en copia si son objetos.
- **Arranque:** `initGuidePaths` corría en `init`, sin usuario ni actores: el primer `syncAura` espera a `ready`. `isAuthority` aguanta que aún no haya usuario.
- **Prueba nueva** `settings-memory`.

## 1.54.2
- **Heridas Graves:** `partyWoundSummary` y la sección del grupo trataban `getWounds` como una lista y da `{ grievous, permanent }`: siempre salían cero. `grievousOf` (`hg-bridge.mjs`) es la única forma de leerlas. La prueba imitaba la API mal; ahora usa la de verdad.
- **HUD:** la gota abre la clínica (`data-hg-actor`).

## 1.54.1
- **Ventana de elegir guía:** los botones de opción invisibles contaban fuera de su lista y estiraban la ventana; al recibir el foco, la desplazaban. `position: relative` en `.xg-item`, `.xg-list` y `.xg-detail`; altura según la pantalla.
- **Elegir guía:** `guideHelps(key, need)` y los filtros `NEED_KEYS`; ficha en pestañas (`data-xg-tab`), que se conservan al pasar de un guía a otro.
- **Quién va** (`company.mjs`): `travelAs` y `hud` en cada actor, `cardCompany`, `standDown` (quien deja de participar suelta orientación, papel, actividad y guardia) y el cuadro `editCompany`. `isAnimal` pasa a `needs.mjs`.
- **HUD:** `roleOf` respeta `participates`; fila `.xh-others`; el guía contratado solo sale en el grupo si le pasa algo.
- **Prueba nueva** `company`.

## 1.54.0
- **Ramas** (`paths` en `data/guides.mjs`): dos por guía, tres rangos (`PATH_AT` 3, 8, 15) que se suman. `journey.bonds[k].shared` (confianza, nunca baja) y `.path` (no se cambia). `activeRanks` entra como una fuente más en `sources()`; hace falta lealtad 5.
- **Campos nuevos** de guía, rama o legado: `supplyFood`, `supplyWater`, `keepFood`, `nurse`, `noMosquitoes`, `cache`, `favorRest`, `stride`, `restEvery`, `dawnHP`, `init`, `speed`, `adv`, `trail`. `numbersOf(def)` los dice en claro; `guideTurn` para lo que toca cada tantos días.
- **Efecto del grupo** (`guide-paths.mjs`): iniciativa, velocidad y ventajas en un efecto por miembro, que se pone y se quita solo.
- **Artus Cimber y Dragonbait** (`noPay`) y **los gigantes de escarcha** (`giants.mjs`, `journey.giants`): rastro de 0 a 20, avisos, encuentro propio (`launchEncounterNow` con `draw`) y muro de hielo.
- **Enfermedades** (12): `immune`, efecto `thirst` (`diseaseThirst`), `MOSQUITO_FEVERS`, `exposureToOne`. `exposuresFor` compara palabras enteras y plurales. Con más de dos posibles, `exp-expose-pick`. «Limpiar enfermedades» borra también recaídas e inmunidades.
- **Secar comida** (`preserve.mjs`): actividad `preserve`, regla `extras.preserveFood`, CD `saves.preserve`, objetos `dryingKit` y `curingSalt`. La sal se gasta al resolver la cena, solo la que hace falta.
- **Nombres de encuentro** (`encounter-names.mjs`): `shortName` y `encounterName`; el texto de la fila va aparte (`draw.text`) en la tarjeta del DJ.
- **Pruebas nuevas**: `module-load` (el módulo se carga como en Foundry, sin idiomas aún), `encounter-names`, `new-diseases`, `preserve`, `guide-paths`; `full-days` juega 100 días con todo ello.

## 1.53.1
- **Manual** (`data/manual-pages.mjs`): página `hud`, tabla de actividades en `camp`, 6 tipos de poción, hierbas sin identificar, ajustes y reglas completos, diagnóstico y herramientas. Fuera la tabla vieja de enfermedades de `saves` (tenía otras CD).
- **Historial del manual**: `changelogPage` lo genera de `UPDATE_NOTES` (las 40 últimas versiones).
- **Journal de reglas**: las CD de enfermedad de la aventura se quedan, con las del módulo al lado; panel, HUD y otros módulos al día.
- **README** reescrito donde se había quedado atrás.
- **Prueba nueva** `manual-facts`: las cifras, las CD, los ajustes y las actividades del manual se comparan con los datos.
- Diagnóstico: el rótulo del clima decía 44 sucesos; son 72.

## 1.53.0
- **Sin guía** (`extras.noGuide`, `mods.noGuide*`, `noGuideEncounter`): `noGuidePenalty` entra como una fuente más en `guideParts`/`guideNumber`. No cuenta en terreno conocido ni con un PNJ en el ajuste `guides`. Opción en el cuadro de elegir guía, el Panel y el HUD.
- **Hierbas:** `giveShared` (`compat.mjs`) entrega con las funciones del Herbolario de Armas Ampliadas cuando está activo, para que lleven su marca. `herb-adopt.mjs` pasa las de antes al arrancar. `herbsArriveUnknown` decide si las tarjetas dicen el nombre. Sin identificar no cuentan para cocer, cataplasmas ni usarse.
- **Arreglo:** `knownGround` (estado `ground`) sustituye a mirar `visitedHexes`, que desde la 1.51.0 daba ventaja de orientación todos los días.
- **Arreglos:** `cancelDay` devuelve el favor de hoy; diagnóstico con el guía sin hoja; contratar o despedir pone o quita al orientador.
- **Textos:** quitadas las formas de «vosotros» que quedaban.

## 1.52.0
- **Favores** (`guide-favors.mjs`): uno por guía, con su momento (`favor.when`) y su descanso (`favor.rest`; un día menos con lealtad 10, uno más en la picadora de carne). El DJ los usa (HUD, Panel) o los concede desde la tarjeta que pide un jugador (`exp-guide-favor`).
- **Vínculo** (`guide-bond.mjs`, `journey.bonds`): lealtad, gestos del día (`daySigns`, `gestureOf`), pasos de la meta y legado, por guía y sin perderse al despedirlo. Con lealtad 10 no cuenta `flaw`.
- **Legados**: los campos `legacy` de cada meta cumplida cuentan siempre en las CD, vigías, encuentros, refugio, fuego y hierbas, con su nombre en el desglose.
- **Datos de los guías**: `flaw`, `favor`, `legacy`, `likes`, `dislikes`, `places`; `secretNight` pasa a `flaw.greaterNight`.
- **Ventanas** (`apps/guide-view.mjs`): elegir con lista y ficha, sección del Panel, ficha para jugadores. HUD: franja del guía, ánimo sobre el grupo, fichas de lugar junto a la zona y temporada junto a los efectos del clima.
- **Voces**: 8 frases más por guía; las de días claros, lluvia y acampar alternan entre dos.
- Regla `extras.guideBond` para apagarlo. Los encuentros evitados se apuntan (`avoided`).

## 1.51.1
- **Guías:** tarifa y adelanto propios (`fee`, `advance: [días, po]`), en cinco grupos (`tier`). `askPayment` pide oro por día, días y monto, al contratar y al pagar; lo pactado queda en `journey.prices`.
- **Lealtad** (`journey.guide.loyalty`): `changeLoyalty` con 1d4, −1d4 o −2d4, tope el Carisma más alto del grupo.
- **`undead`:** Qawasha (−2) y Shago (−1) bajan el d20 de encuentro donde hay amenaza de muertos vivientes. Shago pasa a Supervivencia +7.
- **Arreglo:** el `herb` del guía no se usaba; ahora entra en `herbForageBonus`.

## 1.51.0
- **`scripts/journey.mjs`:** ajuste nuevo `journey` para lo que no se reinicia al amanecer (guía, ánimo, campamentos, marcas, momentos). Entra en la copia de seguridad y se puede borrar aparte.
- **Temporadas** (`data/seasons.mjs`, `seasons.mjs`): el clima guarda `season` y `weatherMods` suma lo suyo. Regla `seasonDryWater` (1 galón).
- **Marcas del mapa** (`data/scars.mjs`, `scars.mjs`): dibujos en la escena de Chult, CD, hexágonos lentos y paso en canoa por lo anegado.
- **`DC_SOURCES`** (`dcs.mjs`): el guía y las marcas entran en `computeDC`, así la tirada, el Panel, el HUD y las ventanas enseñan lo mismo. `ctx.bare` las deja fuera.
- **Encuentros del clima** (`data/weather-encounters.mjs`): 40 % con un suceso que pega; tabla de la zona o apéndice B.
- **Guías** (`data/guides.mjs`, `guides.mjs`): 9, con ventajas, pagos, frases y avisos para el DJ. `navigatorOf("guide")` orienta sin hoja.
- **Ánimo** (`morale.mjs`), **campamentos con nombre** (`data/camp-upgrades.mjs`, `named-camps.mjs`, `place-bonus.mjs`) y actividades `tales` y `build`.
- **Clima en combate** (`combat-weather.mjs`), **ambiente** (`ambience.mjs`, `sounds/`, hechos con `tools/sounds/make-ambience.py`) y **crónica** (`chronicle.mjs`).
- **Arreglos:** `hexKey(partyToken())` daba siempre una clave vacía: la ventaja en un hexágono revisitado no llegaba a la tirada. Cancelar el día borraba los hexágonos conocidos y el historial del clima.
- **Pruebas:** `journey.test.mjs` y `full-days.test.mjs` (90 días seguidos con las funciones reales), sobre `helpers/live.mjs`.

## 1.50.77
- **Clima, 16 sucesos nuevos (72)** y 14 escenas (23) en `data/weather-events.mjs`. `SCENES` admite `inspire` (inspiración a quien tira) y nombre propio de la inquietud (`Weather.Scene.<clave>.Effect`). `noMosquitoes` anula el paludismo de esa noche.
- **Sequía:** pedía tres días despejados y calurosos y salía uno de cada mil. `isDryDay` cuenta los despejados y la llovizna con calor; tras un día seco, la temperatura se tira con ventaja. Ahora ronda el 7 % de los días, como la inundación. Los sucesos de una racha (`streak: true`) pesan el triple.
- **Condiciones más amplias:** relámpagos secos y ola de calor también con llovizna; pozo seco, además, con sequía; incendio sin exigir calor.
- **HUD (`scripts/hud.mjs`):** hilo del día, bloque del cielo con `weatherImpacts`, cambio de tiempo pendiente, `hudAlerts` (también plegado), CD en casillas con su desglose y la reserva en filas completas. Se limita a la altura de la ventana y conserva el desplazamiento al redibujarse.
- **Arreglo:** la inquietud de `weather-scenes.mjs` seguía usando claves de Midi-QOL y AC5E que ya no existen; usa `rollMode`.
- **Pruebas:** `hud-card`, `weather-events` y `weather-scenes` ampliadas.

## 1.50.76
- **Ventaja y desventaja en efectos (`scripts/roll-modes.mjs`, igual que en Armas Ampliadas):** enfermedades, hierbas, pociones, desgaste de constructos y pesadilla de esporas usan los campos `….roll.mode` de dnd5e 6. Midi-QOL eliminó `disadvantage.ability.save/check.X`, y con Midi-QOL activo el módulo dejaba esas tiradas en sus manos: no se aplicaban.
- **Migración** de los efectos ya repartidos al entrar el DJ.

## 1.50.75
- **Picadora de carne:** en la cena, el clima expone a todas las enfermedades del suceso y sin tope de salvaciones por persona; la tarjeta del tiempo lo avisa. Apagada, siguen los límites de la 1.50.74.
- **Sales purificadoras por rareza:** 4 objetos nuevos (coral, nácar, Eldath y primera lluvia) además de las comunes. `gallons`, `rarity` y `endless` en `data/shelter-gear.mjs`; `purifyWithSalts` gasta primero lo que no se consume y luego de menor a mayor. El catálogo de Armas Ampliadas recibe la rareza de cada una.
- **Manual:** las sales salían con otro nombre («potabilizadoras»).

## 1.50.74
- **Cansancio de la jornada:** el ganado de viaje, en el campamento o de noche no se quita con el descanso largo de esa noche. Tampoco con uno pedido a mano por la mañana, cuando el día ya ha cambiado (antes se escapaba por ahí). El de viaje (tormenta) antes sí se iba.
- **Clima, 12 sucesos nuevos (56 en total)** y 9 escenas con botón (`scripts/weather-scenes.mjs`, datos en `SCENES`): daño, comida, agua, inquietud o ±1 hex hoy.
- **Encadenados (`FOLLOW_UPS`)**, sin repetir los de los últimos tres días y con respiro tras un día duro. Si el cambio de la tarde hace imposible el suceso, se acaba.
- **Contagios de la cena:** una enfermedad por suceso y dos salvaciones por persona como máximo.
- **Arreglos del clima:** la *bruma cáustica* no podía salir nunca (pedía niebla donde no la hay); perder el rumbo en la *niebla espesa* no tenía consecuencia (ahora, −1 hex); el desgaste de cinco sucesos se achacaba a una inundación.
- **Objetos de viaje:** los 22 reescritos (solo en español); se quita «En Expedición por Chult» también de útiles, pociones y remedios.
- **Aceite de brea:** no tenía ningún efecto; ahora gasta 1 aplicación y salva arma, armadura o pólvora. **Sales purificadoras:** 5 galones por sobre. **Capa encerada y bote estanco:** sin cambios.
- **Pruebas:** `tests/weather-scenes.test.mjs`; `weather-events` comprueba que todo suceso pueda salir y tenga sus textos.

## 1.50.73
- **Cansancio de las enfermedades (`scripts/diseases.mjs`):** cada enfermedad apunta en su efecto los niveles que dio y esos se quedan mientras dure, aunque mejore de fase. Vale para el descanso largo de la expedición y para el pedido desde la hoja (`dnd5e.preRestCompleted`), para *Gran Fortaleza* y para la poción reconstituyente. Lo demás se recupera con normalidad: antes, estar enfermo bloqueaba todo el cansancio.
- **Magia o DJ:** si quitan esos niveles, dejan de contar como de la enfermedad.
- **Quien ya estaba enfermo:** cuentan los niveles de las fases por las que pasó.
- **Tarjeta «Agotados por la enfermedad»** al amanecer (una para todo el grupo) y aviso en cada enfermedad de la clínica.
- **Copia de seguridad:** al restaurarla, las enfermedades vuelven con su peor fase, su día y su cansancio.
- **Ayudantes de refugio y fuego:** quitar o cambiar a un ayudante no lo liberaba (el estado se guarda fusionando y la clave borrada seguía).
- **Interno:** quitado el camino antiguo de enfermedades sin fases; pruebas en `tests/disease-exhaustion.test.mjs`.

## 1.50.72
- **Elecciones del campamento:** el destinatario de *Mantenimiento de equipo* y el libro de Volo se guardan por el DJ (`campPick`); antes un jugador los elegía y no se guardaba nada.
- **Mantenimiento del equipo de otro personaje:** lo aplica el DJ (`campMaintain`) si quien repara no puede tocar esa hoja.
- **Tirar por ausentes:** *Refugio* deja la tarjeta de refugio y fuego, y *Mantenimiento* repara de verdad.
- **Plaga de langostas y pozo seco:** faltaba importar `expDialog` y los botones daban error.
- **Poción estropeada por el clima:** se gasta una y se corta su uso; antes avisaba y funcionaba igual.
- **Gran Fortaleza:** respeta el cansancio que esa noche no se puede quitar.
- **Aviso de contagio:** la CD es la de la salvación (con Picadora mostraba +2 de más).
- **Preparar pociones:** se reconoce la competencia con suministros de alquimista (la clave de dnd5e es `alchemist`).
- **Refugio:** la capa encerada y el bote estanco ya no cuentan como hamaca (−1 CD); siguen protegiendo a quien los lleva.
- **Textos:** el equipo de refugio, los usos gastados, la brújula de obsidiana y las plantas sin identificar salen en el idioma de la mesa.
- **Interno:** quitado un gancho de ataque duplicado; pruebas nuevas en `tests/revision-15072.test.mjs` y la suite general al día.

## 1.50.71
- **Pulido en *Leer libro de Volo* (`scripts/camp.mjs`):** extraído `runReadActivity(actor, s)` para que *Tirar por ausentes* (`rollForAbsent`) también avance el libro de Volo en lugar de caer en `rollActivity`.

## 1.50.70
- **Nueva actividad de campamento *Leer libro de Volo* (`read`):** aparece automáticamente cuando *Heridas Graves* (`3.19.32+`) está activo y el personaje lleva un libro estudiable de Volo. Permite elegir libro si lleva varios, muestra chip de progreso (`días/total`) y al confirmar avanza 1 día de estudio sin tirada (y consume el libro al completarlo).

## 1.50.69
- **Sinergia con la dote *Herborista (Volo)* (`scripts/hamund.mjs`):** `identifyHamundHerb()` aplica automáticamente `−1 CD` (mínimo CD 5) si el actor lleva el rasgo `flags.heridas-graves.voloFeat === "volosHerbalistFeat"`.

## 1.50.68
- **Icono 404 en *Pulmón de ceniza*:** sustituido `icons/svg/smoke.svg` por `icons/svg/poison.svg`.
- **Carpetas en compendio bloqueado:** `ensureFolders()` ahora usa `withUnlocked(pack, ...)` solo cuando necesita crear o renombrar carpetas, eliminando el error `You may not create documents in the locked compendium`.
- **Incubación real en enfermedades:** añadida `incubation: "1d3"` a *Pulmón de ceniza* y fallback `"1d3"` en `applyDisease()` cuando el DJ marca `incubate: true`.

## 1.50.67
- **Vigilia médica sincronizada con Heridas Graves:** si un sanador lleva el efecto de vigilia (`flags.heridas-graves.vigil`) tras atender a todo el grupo (`treatParty`), su fila en `CampApp` muestra el distintivo *Vigilia médica (sin descanso)* con el número de pacientes en el tooltip.

## 1.50.66
- **Chip de clima en vivo, cocina con fuego y riesgo de infección:** la cabecera de *1. Refugio / 2. Fuego* muestra el clima actual y su modificador exacto de CD; encender el fuego añade aviso de agua hervida y cocina segura; y si fallan tanto el refugio como el fuego habiendo personajes con heridas graves (`HeridasGraves.getWounds`), se registra el riesgo de infección por noche húmeda.

## 1.50.65
- **Reparación de armas rotas en Campamento y sincronización `mpSeen`:** *Mantenimiento* con herramientas de chapucero intenta reparar armas de fuego rotas (`broken`) con `ArmasAmpliadas.repair` (CD 10 + fallo, +2 MG, o aceite de armero) e informa el resultado en `gainsText()`; *Medica Plantarum* une la lista `mpSeen` con Armas y Armaduras Ampliadas al forrajear; eliminado `console.log` sobrante en `scripts/items-pack.mjs`.

## 1.50.64
- **Integración cerrada con Armas Ampliadas y Heridas Graves:** *2. Fuego* seca armas de pólvora mojadas (`ArmasAmpliadas.setWet(it, false)`); *Mantenimiento* repara atascos (`llFixMalfunction`); atajo a *La Forja* en cabecera del Campamento; y aviso de noche húmeda con heridos o enfermos.

## 1.50.63
- **Rareza escalada en los 20 remedios de enfermedades:** `remedyItemData()` asigna rareza según coste/gravedad (`5 po → common`, `10–15 po → uncommon`, `20–25 po → rare`).

## 1.50.61–1.50.62
- **Todas las hierbas del forrajeo sin identificar:** las 4 vías de forrajeo entregan ítems con `identified: false`, `gainsText()` los anuncia sin revelar su nombre y el Herbolario muestra botones de *Identificar* y *Revelar*.

## 1.50.57–1.50.60
- **Refugio y fuego en línea (sin popup) + dado de ayuda escalado:** pasos *1. Refugio* y *2. Fuego* dentro de `CampApp`, selectores inline, yesqueros, CD recalculada en vivo y dado de ayuda `1d4`–`1d10` sincronizado con la tabla *Grupo*.

## 1.50.53
- **Corrección crítica en `identifyHamundHerb`:** añadido `postCard` al import de `./chat.mjs` en `scripts/hamund.mjs` (evita `ReferenceError: postCard is not defined` al pulsar **Identificar** o **Revelar** en el Herbolario).

## 1.50.52
- **Identificación de hierbas de Hamund en 1 clic:** el Herbolario ahora oculta el nombre y efecto de las hierbas con `system.identified === false` a los jugadores (mostrando «Hierba desconocida») y añade los botones **Identificar** (tirada de Naturaleza o Medicina, CD 12 común / CD 15 rara, marcando `identified: true` al superar) y **Revelar** (solo DJ).

## 1.50.51
- **Iconos de remedios sin 404:** sustituidos los 4 iconos `.webp` ausentes en `scripts/data/remedies.mjs` (*Bálsamo cauterizante*, *Beberaje de valeriana*, *Jarabe de miel y menta* y *Tónico de sangre de dragón*) por iconos `icons/svg/*.svg` nativos de Foundry.

## 1.50.50
- **Pulido integral y suite al 33/33:**
  - Migrados los 2 últimos diálogos directos `DialogV2` (`scripts/apps/camp-app.mjs` y `scripts/weather-day.mjs`) al wrapper estilizado `expDialog`.
  - Renombradas las clases CSS `.exp-sf-bonus-list` / `.exp-sf-bonus-pill` en `scripts/shelter-fire.mjs` y `styles/expedicion-ui.css` para no colisionar con el nombre de acción `exp-sf-add`.
  - Eliminada la cita literal al término antiguo no-SRD en `scripts/data/manual-pages.mjs`.
  - Actualizadas las 5 aserciones desfasadas en `tests/` (`brew-remedies`, `disease-hg`, `diseases`, `hamund`, `weather-events`). Suite completa en **33/33**.

## 1.50.49
- **Forrajeo — hierbas sin identificar:** Las hierbas de Hamund obtenidas al forrajear ahora se entregan **sin identificar** (`identified: false`, nombre visible «Hierba desconocida») y no se apilan sobre hierbas ya identificadas. La tarjeta pública del chat muestra «N hierba(s) sin identificar» en lugar de revelar el nombre real.
- **Compatibilidad Foundry v14:** Eliminado el acceso al getter deprecado `TableResult#documentCollection` en `scripts/encounters.mjs`.

## 1.50.48
- **Refugio y fuego (tiradas por jugador):** Al pulsar «Refugio y fuego» en el campamento, el DJ puede **Enviar a jugadores** una tarjeta al chat donde cada dueño tira su propia prueba (**Tirar refugio** / **Tirar fuego**, botones `owner-only`, con respaldo del DJ para ausentes), o seguir usando **Tirar ahora (DJ)**.
- **CD del fuego en vivo:** En cuanto se tira Refugio y aguanta, la tarjeta baja inmediatamente la CD del fuego (−3 CD + bono de lona si aplica) antes de tirar o resolver Fuego.
- **Rediseño visual:** Tarjeta de chat de Refugio y fuego estructurada por bloques con pills de estado, puntuación grande vs CD, chips de equipo/yesqueros y banner de campamento con indicadores de estado. Barra de tarea de marcha más limpia y compacta.

## 1.50.47
- **Sincronización de clima hacia Calendaria (`scripts/days.mjs`, `scripts/day.mjs`, `scripts/settings.mjs`)**: nuevo ajuste **Sincronizar clima con Calendaria** (activo por defecto) que envía `clear`, `drizzle`, `rain`, `thunderstorm` o `fog` a `CALENDARIA.api.setWeather()`.
- **Corrección en tarjeta de exposición (`scripts/diseases.mjs`)**: lee `meatgrinder` correctamente en vez de comparar `mode === "meatgrinder"`.
- **Pruebas**: añadidas pruebas de `calendariaWeatherPreset()` / `syncCalendariaWeather()` y actualizadas aserciones antiguas en `disease-care-polish`, `disease-hg` y `hamund`.

## 1.50.46
- **Pulido SRD (`lang/es.json`)**: sustituido *Agotamiento febril* por el término oficial **Cansancio febril** en la fase 3 del paludismo (validado por `tests/srd-tools.test.mjs`).
- **Batería de pruebas al día (`tests/`)**: actualizadas las 8 pruebas desfasadas respecto a las reglas `v1.50` (`brew-remedies`, `care-tools`, `disease-care-polish`, `hamund`, `disease-hg`, `diseases-care`, `diseases`, `weather-events`).

## 1.50.45
- **Escucha opcional de `calendaria.dayChange` (`scripts/days.mjs`, `scripts/main.mjs`, `scripts/settings.mjs`)**: nuevo ajuste **Sincronizar día cuando cambia Calendaria** (apagado por defecto) protegido con `withCalendarGuard()` para evitar dobles incrementos al pulsar **Amanecer** o **Corregir el día**.
- **Aviso en Diagnóstico (`scripts/diagnostics.mjs`)**: muestra si *Advance time on rest* está activo en Calendaria (y qué implica para descansos largos manuales).
- **Pruebas y documentación (`tests/calendar-calendaria.test.mjs`, `README.md`)**: nueva batería unitaria de calendario/amanecer y `README.md` actualizado con la línea `v1.50`.

## 1.50.44
- **Sincronización a hora fija de amanecer (`scripts/days.mjs`, `scripts/day.mjs`, `scripts/settings.mjs`)**: nuevos ajustes **Ajustar el reloj a la hora de amanecer** (activo por defecto) y **Hora de amanecer** (`0`–`23`, por defecto `06:00`). Al pulsar **Amanecer**, el calendario activo (**Calendaria** o `dnd5e`) avanza exactamente hasta esa hora usando `dawnAdvanceSeconds()`, respetando las duraciones personalizadas del calendario.

## 1.50.43
- **Pulido de integración con Calendaria (`scripts/apps/panel.mjs`, `scripts/days.mjs`, `scripts/day.mjs`, `scripts/data/manual-pages.mjs`)**: el editor **Corregir el día** indica ahora qué calendario está activo junto a su casilla opcional; **Amanecer** y `setDayTo()` protegen `game.time.advance(...)` con `try/catch` para evitar desincronizar el contador de días ante errores de ganchos externos; y el manual documenta la integración en **Antes de empezar** y mejora el formato de las entradas `1.50.41`–`1.50.43`.

## 1.50.42
- **Prevención de doble avance con Calendaria v1.4.14 (`scripts/day.mjs`)**: el descanso largo grupal de **Amanecer** pasa `advanceTime: false` en cada personaje para evitar que los ganchos `dnd5e.preLongRest` / `dnd5e.longRest` de Calendaria adelanten el reloj varias veces si está activa su opción *Advance time on rest*.

## 1.50.41
- **Compatibilidad directa con Calendaria (`scripts/days.mjs`, `scripts/day.mjs`, `scripts/diagnostics.mjs`)**: detecta **Calendaria** aunque desactive `dnd5e.calendarConfig.enabled` en `ready`, avanza el día con `game.time.advance(86400)` en **Amanecer** y en **Corregir el día**, y muestra el calendario activo en **Diagnóstico**.

## 1.50.31–1.50.40
- Sistema unificado de 20 enfermedades por 4 fases (+2 a las CD, descanso largo bloqueado mientras haya una enfermedad activa), 20 remedios herbales sincronizados con **Armas Ampliadas**, integración con la Clínica de **Heridas Graves**, 44 eventos climáticos vinculados con tarjeta de exposición, comprobaciones en vivo en **Diagnóstico** y actualización completa del manual.

## 1.50.5
- **Borrar historial ahora también borra enfermedades en incubación**: `clearHistory({ diseases: true })` ahora elimina `flags.expedicion-chult.incubating` en todo el grupo (y `snapshot()`/`restoreSnapshot()` las guardan y restauran).
- **Botón dedicado «Limpiar enfermedades» en Herramientas**: aparece automáticamente cuando hay alguna enfermedad activa o en incubación en el grupo, pide confirmación y limpia ambas con copia de seguridad previa (`clearAllDiseases()`).

## 1.50.4
- **Sinergia de desgaste climático con recubrimientos de Armas Ampliadas**: `applyGearWear()` y `pickVulnerableGear()` ahora detectan objetos protegidos por recubrimientos hidrófugos activos (`waterproofing` de *Locked & Loaded*, *Musgo de aleta* / *Trampa de merrow* de *Hamund* o *Aceite de pescador* de *Monster Hunter's Weapon Oils*) para evitar que sufran o escalen el desgaste climático.

## 1.50.3
- **Enfermedades en incubación visibles solo para el DJ en la clínica de Heridas Graves**: `afflictionsFor()` ahora incluye las enfermedades en incubación (`flags.expedicion-chult.incubating`) cuando `game.user.isGM` es verdadero, con días restantes y día de aparición; los jugadores nunca las ven.
- **Compatibilidad dnd5e 6.1.2 (desgaste de armas)**: `gearWearChanges()` usa `system.rolls.attack.{mwak,rwak}.bonus` en lugar de `system.bonuses.{mwak,rwak}.attack` para eliminar el aviso de depreciación en consola.

## 1.50.2 — Aviso prioritario y guía clara de «Refugio y fuego» y «Mantenimiento»

- **Banner de prioridad en Campamento (`scripts/apps/camp-app.mjs`):** con mal tiempo (lluvia intensa, tormenta o monzón), aparece arriba del todo un aviso explicando las consecuencias exactas de *Refugio y fuego* (con botón directo para lanzarlo, aviso si está pendiente en el chat o chapitas de estado una vez resuelto).
- **Guía de actividades (`lang/es.json`, `lang/en.json`):** añadidas las descripciones faltantes `EXP.Guide.Act.shelter` y `EXP.Guide.Act.maintain` en el desplegable *¿Qué hace cada actividad?*.
- **Tarjeta de fuego apagado más clara:** `Camp.ShelterFire.FireOut` ahora indica explícitamente que no se puede hervir agua y recuerda la noche fría sin hoguera.

## 1.50.1 — Conexión real entre la fila «Refugio y fuego» y su botón

- **Actividad `shelter` conectada (`scripts/camp.mjs`):** `activityDC("shelter")` ahora devuelve la CD real de `shelterDC()` / `weatherEffects().fireDC` (en vez de `null` / *No roll*), y al pulsar *Tirar* en la fila del personaje se lanza directamente `rollShelterFire()` con ese personaje, preguntando por yesqueros extra y creando la tarjeta interactiva.
- **Botón inferior sincronizado (`scripts/apps/camp-app.mjs`):** el botón *Refugio y fuego* de la barra inferior ahora elige primero al miembro que seleccionó esa actividad en Campamento (en lugar del primer personaje de la lista de Actores) y usa `members()` como grupo.
- **Detalle corregido en `maintain` (`scripts/camp.mjs`):** el resultado `result.maintained` ahora se calcula *antes* de enviar `campResult` para que la tarjeta del chat muestre siempre el estado de la reparación.

## 1.50.0 — Panel de desgaste y selector de aliado en Campamento

- **Chapitas de desgaste y *Tinker's Tools* (`scripts/apps/camp-app.mjs`):** al elegir *Mantenimiento de equipo*, la fila muestra cuántos personajes tienen equipo desgastado (con tooltip detallando personaje, objeto y nivel `1/5`–`5/5`) y un distintivo verde si el actor lleva herramientas de chapucero.
- **Selector de aliado objetivo (`data-wear-target`, `scripts/camp.mjs`):** cuando hay 2+ personajes desgastados, puedes elegir a qué aliado reparar directamente desde la ventana de Campamento (`setWearTarget` / `wearTargetOf`).
- **Resumen del DJ ampliado (`scripts/weather.mjs`):** `formatWeatherBrief()` ahora también incluye `bloodSwarm` (insectos) y `feverSpore` (esporas febriles).
- **Aviso crítico con *Armería y Botica Ampliadas* (`scripts/weather-day.mjs`):** al escalar equipo a `4–5/5`, recuerda usar la reparación/forja de `ArmasAmpliadas.repair` cuando el módulo está activo.

## 1.49.1 — Autolimpieza de desgaste y esporas, y CD exacta en Mantenimiento

- **CD de `maintain` coherente (`scripts/camp.mjs`):** `activityPrep()` ahora pasa `actor` a `activityDC()` para que la CD de *Mantenimiento de equipo* corresponda primero al desgaste del propio personaje que tira (igual que al resolver la actividad).
- **Autolimpieza de objetos borrados/consumidos (`scripts/weather-day.mjs`):** nuevo hook `deleteItem` que elimina el efecto `weatherWear` si el arma, armadura o poción afectada se borra o consume; y `applyGearWear()` reemplaza efectos huérfanos cuyo `itemId` ya no exista.
- **Limpieza automática de `sporeNightmare` (`scripts/weather-day.mjs`):** `dnd5e.restCompleted` retira la desventaja en Percepción al completar un descanso largo.

## 1.49.0 — Desgaste climático de 5 niveles con penalizadores reales y Tinker's Tools

- **5 niveles de desgaste (`1/5`–`5/5` en `scripts/weather-day.mjs`):** *Desgastado*, *Dañado*, *Muy dañado*, *Al límite* y *Roto / Arruinado*.
- **Penalizadores mecánicos reales apilables (`gearWearChanges()`):**
  - **Armas (`weapon`):** `−1` por nivel a ataque y daño (`mwak`/`rwak`).
  - **Armaduras/Equipo (`equipment`):** `−1` por nivel a la CA (`system.attributes.ac.bonus`).
  - **Pociones (`consumable` / `potion`):** probabilidad de fallo `1d100` al usarlas (`15% / 30% / 50% / 70% / 90%`) vía hook `dnd5e.preUseActivity`.
- **Herramientas de chapucero (`hasTinkersTools()`) en `maintain` (`scripts/camp.mjs`):**
  - Niveles `1–2` (CD 12): con herramientas repara **2 niveles** de golpe.
  - Niveles `3–4` (CD 14): sin herramientas, **fallar empeora `+1` nivel** (riesgo de romper el objeto).
  - Nivel `5/5` (CD 17): **requiere herramientas** para intentar repararlo en campamento.

## 1.48.0 — Desgaste real por objeto, Mantenimiento y efecto de esporas

- **Desgaste climático dirigido (`scripts/weather-day.mjs`):** `applyGearWear()` ahora elige un **arma, armadura/equipo o poción real** del personaje (ignorando comida, agua, raciones y contenedores, y priorizando armas/armaduras equipadas). Escala automáticamente en 3 niveles: `1/3 Desgaste` → `2/3 Dañado` → `3/3 Arruinado`.
- **Nueva actividad de campamento `maintain` (`scripts/camp.mjs`):** *Mantenimiento de equipo* (Supervivencia CD 12, +2 en *Picadora de carne*). Sólo aparece cuando algún miembro del grupo tiene un efecto activo de desgaste climático y reduce/elimina el efecto al tener éxito (`clearGearWear()`).
- **Esporas febriles automatizadas (`sporeNightmare`):** al fallar la salvación de Sabiduría ahora crea un `ActiveEffect` real compatible con **AC5e y Midi-QOL** que aplica desventaja en pruebas de Percepción (`flags.ac5e.disadvantage.skill.prc`, `flags.midi-qol.disadvantage.skill.prc`).

## 1.47.0 — Clima salvaje de Chult (10 sucesos extremos y 4 mini-escenas)

- **10 nuevos sucesos agresivos (24 → 34 en `scripts/data/weather-events.mjs`):** `heatwave` (*Ola de calor asesina*), `denseFog` (*Niebla espesa de la jungla*), `lightningSquall` (*Chubasco eléctrico tropical*), `emberRain` (*Lluvia de ceniza caliente*), `scirocco` (*Viento hirviente*), `bloodSwarm` (*Nube de hematófagos*), `deluge` (*Diluvio de fango*), `feverSpore` (*Vaho de esporas febriles*), `sinkholeRain` (*Socavón en la senda*) y `deadCalmHeat` (*Calma asfixiante*).
- **4 nuevas mini-escenas interactivas del DJ (`scripts/weather-day.mjs`):**
  - `lightningStrike`: prioriza a un personaje con armadura media/pesada; salvación de Destreza CD 14 (+2 Picadora) o `2d8` relámpago (`applyDamage`).
  - `lostInFog`: Supervivencia o Percepción CD 14 (+2 Picadora) para mantener el rumbo en la niebla espesa.
  - `secureCamp`: Supervivencia o Atletismo CD 13 (+2 Picadora) o se evaporan `1d4` galones de agua de la reserva.
  - `sporeNightmare`: salvación de Sabiduría CD 13 (+2 Picadora) contra visiones en la guardia.
- **Límite de agua ampliado:** `extraWater` ahora permite hasta `+3` galones diarios en combinaciones extremas (`heatwave` + `drought`).
- **Calor extremo conectado:** `heatwave` activa `heatSave` y aviso de armadura igual que `oppressiveHeat`.

## 1.46.0 — Pulido de clima vivo, textos faltantes y compatibilidad v14/dnd5e 6.1.2

- **Textos en voz alta faltantes corregidos (`lang/es.json`, `lang/en.json`):** añadidos los 6 textos `EXP.Weather.Read.*` que faltaban (`jungleBloom`, `tradeWind`, `squall`, `bioluminescence`, `dryLightning`, `sulfurRain`), evitando que las tarjetas de clima mostraran la clave sin traducir.
- **3 nuevos sucesos climáticos (21 → 24):** `coolBreeze` (*Brisa fresca del dosel*), `acidMist` (*Bruma cáustica*) y `heavyDew` (*Rocío abundante*), con sus efectos en `weatherMods()`, `computeDC()` y avisos de lectura.
- **Nueva micro-escena interactiva (`windfallFruit`):** tras una tormenta (`after === "storm"`) o durante `jungleBloom`, el DJ dispone del botón *Recolectar fruta caída* (Supervivencia CD 11, +2 en *Picadora de carne*) para sumar `+1d4` días de raciones a la reserva del grupo.
- **Desgaste de equipo y resumen del DJ pulidos:** `applyGearWear()` ahora también se activa con `acidMist`, muestra el número de días de `flooding` correctamente y usa `changes` / `system.changes` según el esquema de Foundry v14; `formatWeatherBrief()` ahora incluye `RainRaw`, `Current` y `StormTomorrow`.
- **Compatibilidad (`module.json`):** actualizado `verified` de `dnd5e` a `6.1.2` y añadido `armas-ampliadas` como recomendación opcional (integración verificada con `armas-ampliadas` v2.7.13 y `heridas-graves` v3.19.1).

## 1.45.0 — Mini-escenas interactivas del clima y desgaste de equipo

- **Tres mini-escenas con botón del DJ (`weather-events.mjs`, `weather-day.mjs`, `shelter-fire.mjs`):**
  - *Cueva o ruina seca* (`dryCave`, montaña/ruinas con lluvia intensa/tormenta): Supervivencia CD 12 (+2 en Picadora de carne) → `camp.dryCave = true` baja −3 CD a refugio y fuego esta noche.
  - *Remolino en el río* (`whirlpool`, **solo en canoa** con `flashFlood`): Atletismo/Destreza CD 13 (+2 en Picadora) o pierde `1d4` lb de raciones o galones de agua potable de la reserva.
  - *Colmena alterada* (`beeHive`, jungla con `insects`): salvación de CON CD 12 (+2 en Picadora) o `2d6` de daño de veneno (mitad si supera), pasando por `applyDamage`.
- **Efecto de desgaste en equipo (`applyGearWear`):** bajo `sulfurRain` o racha `flooding`, el DJ puede aplicar un `ActiveEffect` (*Equipo: requiere mantenimiento*, `flags.expedicion-chult.weatherWear`) a los personajes sin él; si *Armería y Botica* está activo, añade un recordatorio para revisar su mantenimiento.
- **Textos ES/EN:** añadidas las 18 claves `EXP.Weather.Hazard.*`.

## 1.44.1 — Tarjetas de actividad actualizadas en el sitio

- **Sin tarjetas duplicadas al usar «Añadir» (`camp.mjs`):** `postActivityCard` guarda el `messageId` de la tarjeta original en el estado y `campAdjust` ahora actualiza esa misma tarjeta en el chat (`existing.update(...)`) en vez de crear una segunda tarjeta debajo. Así el fallo rojo pasa directamente a éxito verde en el mismo mensaje, igual que en salvaciones y *Refugio y fuego*.

## 1.44.0 — Clima vivo ampliado (21 sucesos) y equilibrio de CDs

- **Seis sucesos nuevos (`weather-events.mjs`, ES/EN):** *Floración de la selva* (`jungleBloom`: `forage −2`, `herb −2`), *Brisa costera* (`tradeWind`: `−1 gal`, `watchDay +2`, `canoeHex +1`), *Galerna* (`squall`: `fish +3`, `nav +2`, `watchDay −5`), *Noche bioluminiscente* (`bioluminescence`: `watchNight +3`, `explore −2`), *Relámpagos secos* (`dryLightning`: `watchNight +2`, `explore +2`) y *Lluvia sulfurosa* (`sulfurRain`: lluvia sin hervir, `forage +2`).
- **Nuevo efecto «tras ayer» (`weather.mjs`, `weather-events.mjs`):** `after: "heavy"` tras un día de lluvia intensa (`fish +2` por ríos turbios, `hunt −2` por huellas frescas en el barro).
- **Equilibrio de CDs (`weather-events.mjs`, `dcs.mjs`, `weather.mjs`):**
  - En `wildfire`, `haze` ya no suma `hunt +2` para no anular `flee: -2` (queda caza `−2` neto y orientación `+2`).
  - `weatherMods` y `computeDC` ahora también cubren `forage` y `explore`.
  - Piso mínimo `CD 5` en `computeDC()` y tope `[-1, +2]` en `extraWater` (`waterNeed` mínimo `1 gal`).

## 1.43.1 — Separación estricta de tiradas de marcha y campamento

- **Marcha solo en `PHASE.TRAVEL` (`march-app.mjs`, `camp.mjs`):** `rolling` en `MarchApp`, `rollMarch`, `rollMarchAbsent`, `campMarch`, `addToActivity(..., "march")` y `campAdjust(..., "march")` ahora exigen `PHASE.TRAVEL` y no permiten tirar ni modificar actividades de marcha durante `PHASE.CAMP`.
- **Campamento solo para campamento (`camp-app.mjs`, `camp.mjs`):** `#marchHTML` en `CampApp` queda en modo solo lectura (muestra el resultado tirado durante la marcha o *Sin tirar en la marcha* sin botón `rollMarch`), se elimina la acción `rollMarch` de `CampApp` y `rollForAbsent()` ya no tira actividades de marcha al pulsar *Tirar ausentes* en el campamento.
- **Apertura inmediata al iniciar el viaje (`day.mjs`):** al entrar en `PHASE.TRAVEL` (`runDawnStep("distance")` y `dayInPlaceImpl`), el módulo emite `openMarch` a todos los clientes para que la ventana *Marcha de hoy* aparezca con los botones *Tirar* ya activos (antes solo se abría en `PHASE.IDLE` al amanecer).
- **Aviso al acampar (`day.mjs`):** `endTravelImpl` avisa al DJ si quedaron actividades de marcha sin tirar antes de pasar a `PHASE.CAMP`.
- **Corrección de botín duplicado (`camp.mjs`):** `rollForAbsent()` tenía duplicado el bloque de entrega de hierbas/ingredientes (Hamund, hierbas medicinales, remedio silvestre e ingrediente MP), entregando el doble a ausentes/PNJs. Ahora `rollMarch`, `rollMine`, `rollMarchAbsent` y `rollForAbsent` reutilizan `deliverActivityItems()`, y `rollForAbsent()` valida `PHASE.CAMP`.
- **Salvaciones (`saves.mjs`, `lang`):** añadida la clave faltante `EXP.Errors.noMessage` (usada en `rowFor()`), y el gancho `saveResolved` ahora prioriza la CD guardada en la tarjeta (`row.dc`) por si el clima o la armadura cambiaron después de pedirla.
- **Textos ES/EN:** añadidas `EXP.Camp.MarchSkipped`, `EXP.March.PendingWarn` y `EXP.Errors.noMessage`.

## 1.43.0 — Salvaciones en una sola tarjeta, con retoques y «Resolver»

- **`saves.mjs`:** la tarjeta (`savesHTML`, ahora exportada) tiene filas sin tirar, tiradas (`rolled`, por resolver: `base`, `adds`, `rerolls`, `mode`, `dc`) y resueltas (`done`). `requestSaves` manda a cada jugador conectado dueño (`promptSaves`, por socket) el cuadro de dnd5e de sus filas; lo automático sale ya tirado. `rollSave` apunta sin aplicar (`saveRolled`); `addToSave` (dado o número con motivo, lo ve el chat, `saveAdjust`), `rerollSave` (gasta inspiración, misma ventaja o desventaja, sin cuadro, `saveRerolled`), `rollPending` (DM, de golpe y sin cuadro), `resolveSaves` (DM, aplica una vez: cansancio, enfermedad, `saveResolved`) y `resolvePendingSaves` (al amanecer y al empezar el día; avisa de lo que nadie tiró). Todo lo de una tarjeta va en fila por mensaje. Sin tarjeta, `rollSave` aplica en el momento (`saveResult`).
- **Fuera Flash de las salvaciones:** se quitan `requestWithFlash`, `flashGroups`, `onFlashRollComplete`, `captureSaveRoll`, el botón *Pedir con Flash* de la tarjeta y el ajuste `flashAuto`. También se quitan `requestActivitiesWithFlash` / `FLASH_PENDING` y los botones `flashCamp` / `flashMarch` (Campamento y Marcha), la rama de Flash de `rollNavigation` (a la vista: `rollSkill` de dnd5e) y `useFlash` de `runShelterAndFireCheck`. El diagnóstico (`Diag.ftbIdle`) ya no dice que Flash lleve las salvaciones.
- **`compat.mjs`:** `inspirationCount`, `spendInspiration`, `inspirationUser` (Inspiración Heroica, So Inspired o dnd5e, como Heridas Graves). `managedMessage(message, { noPrompt })`: la repetición de la tarjeta lleva `noPrompt` para que Inspiración Heroica no vuelva a preguntar; en la tirada normal su pregunta al momento sigue (adopta el dado nuevo antes de que Expedición lea el total).
- **Campamento (`camp.mjs`):** `addToActivity` (+ `campAdjust` en el DM): «Añadir» en la tarjeta de actividad mientras el campamento no se ha resuelto; `settleActivity` separado de `finishActivityRoll` para tirar lo conseguido si un fallo pasa a éxito (con la CD guardada); `deliverActivityItems`; un añadido no puede convertir un éxito en fallo.
- **`scripts/shelter-fire.mjs` (nuevo):** `rollShelterFire` (Supervivencia de dnd5e con la marca de Inspiración Heroica; yesqueros como antes), `addToShelterFire`, `resolveShelterFire`, `resolvePendingShelterFire` (al resolver el campamento) y `shelterFireHTML`. Salvación nueva `shelterChill` (CD de escalofríos, `group`: si falla, +1 a todos). `askRollAdd(what)` en `saves.mjs` es el cuadro común de «Añadir».
- Los botones de cada fila llevan `data-owner-only` (solo los ve quien tiene al personaje y el DJ). Textos `Save.*` y `Tip.card.exp-save-*` nuevos; `Save.SubtitleResolve`. Manual: *La tarjeta de salvaciones*. Pruebas nuevas `save-flow` y `camp-adjust`; `night-exhaustion` adaptada.

## 1.42.1 — Salvaciones del campamento, cansancio de la noche y ungüento

- **Salvaciones con Flash (`saves.mjs`):** respaldo con los ganchos de dnd5e `dnd5e.rollSavingThrow` / `dnd5e.rollAbilityCheck` (`captureSaveRoll`): una tirada de Constitución cuya CD coincide con una salvación pendiente de una tarjeta pedida por Flash para ese personaje se manda al DM como su resultado. El gancho de Flash pasa a `onFlashRollComplete()`. `onSaveResult` resuelve en fila por tarjeta (`applySaveResult`), así el segundo aviso de la misma tirada ve la salvación ya hecha y no suma otro cansancio.
- **Cansancio de la noche:** `noteNightExhaustion(actor)` apunta `flags.expedicion-chult.exhaustionNight = día` al ganar cansancio en el campamento o de noche (`addExhaustion` y refugio fallido de `runShelterAndFireCheck`); `exhaustionLocked(actor, día)` (`diseases.mjs`) lo suma a lo que ya no se quitaba (sanguijuelas, selva desde la fase 3, desnutrición) y el descanso largo del amanecer lo respeta.
- **Ungüento (`repellent.mjs`):** `startOfDaySalve` pregunta siempre que hay ungüento en la reserva (antes solo en el modo paso a paso); sin ungüento, aviso `Repel.salve.NoneLeft`.
- Prueba nueva `night-exhaustion`. Manual: día (ungüento y cansancio de la noche).

## 1.42.0 — Clima vivo y compatibilidad con Heridas Graves

- **`scripts/data/weather-events.mjs` (nuevo, datos puros):** `EVENTS` (15 sucesos con `when(w)`, peso, icono y tono), `rollWeatherEvent({ zone, sky, temp, fog, streak, rand })` (d20 ≥ 15 y por peso entre los posibles), `weatherMods(w, rules)` (partes de CD `nav`/`hunt`/`water`/`fish`, `watchDay`/`watchNight`, `slog`, `canoeHex`, `smoke`, `rainRaw`, `extraWater`, `supper`, `malariaAnywhere`, `herb`, `card`, `stormTomorrow`; nada con `extras.weatherEffects` apagado) y `weatherDistance()`. Única fuente de lo que hace el clima.
- **`weather.mjs`:** `rollWeather({ zone, rules, history, show, forceSky })` añade `streak` (racha contando hoy) y `after` (`afterOf(history)`: `storm` / `stars`); `weatherEffects` suma `extraWater` al agua y las esporas a `herbMod`, y lleva `mods`; fichas de suceso (icono y tono de la tabla), racha y «tras ayer»; `effectLines` explica cada suceso (`Weather.Effect.<suceso>`, `AfterEffect.*`, `StreakEffect.*`).
- **CD (`dcs.mjs`):** `computeDC` suma las partes de `weatherMods` (calima, espejismo, estrellas, huellas frescas, animales huyendo, inundación, sequía; etiquetas `DC.Mod.*`).
- **Día:** vigías con `weatherWatch` en `encounterCard` (calima −5 de día, noche despejada +5); barro y crecida en la distancia (`weatherOnDistance`, Supervivencia secreta del orientador, tarjeta `Weather.Slog.*`); salvación nueva `smoke` (CON 11, cansancio; `rules.saves.smoke`) con `weatherSupperSaves()`; la lluvia de ceniza va a agua sin hervir; contagios del clima en `supperExposures` y paludismo en cualquier sitio con insectos (`dawnMalaria(…, { anywhere })`).
- **`scripts/weather-day.mjs` (nuevo):** `shiftedWeather` / `applyWeatherShift` (al acampar y al pasar a la noche; `weather.morning`), `squallSaves` (prueba de tormenta sin refugio logrado —`camp.shelter`, lo guarda *Refugio y fuego*— ni choza diminuta), `prepareForecast` (al anochecer, en secreto; con calma chicha, tormenta), `readSky` (Supervivencia o Naturaleza CD 13, una vez; acción `readSky` en Panel y HUD), `weatherForToday` (el amanecer usa el pronóstico de esa zona), `forecastChip`, `weatherCardButtons` + `resolveTreefall` (DES 13 o 2d10, `applyDamage`) y `grantRainbow` (Inspiración), `herbForageBonus` (también en la API para Armería).
- **Estado:** `weatherHistory` (`appendWeatherHistory`, 10 días, con el suceso) y `forecast` sobreviven a `resetDay({ day })`; antes el historial no se escribía nunca y las rachas no existían.
- **Heridas Graves:** `onPreRest` borra los PG guardados de un descanso que no terminó (HG lo cancela a quien veló); `needs.mjs` reconoce el *Yelmo del Caballero Vampiro* (ventaja) y el *Amuleto de la Quimera* (`diseaseDisadvantage`), y la ventaja o desventaja contra enfermedades vale en el contagio y en la salvación de cada mañana.
- HUD: la racha pasa de la fila de CD del DJ a ficha para todos. Manual: página *El clima vivo*. Pruebas nuevas `weather-events`, `weather-day`, `weather-history`; ampliadas `diseases`, `diseases-care`, `disease-hg`, `potions`, `hud-card`.

## 1.41.3 — HUD con mando

- **`scripts/phase-actions.mjs` (nuevo):** única fuente de los botones de cada fase. `phasePrimary(s, { mode })`, `phaseActions(s, { mode, route })` (el pie del Panel) y `hudActions(s, { mode, route })` (como mucho dos: tormenta → seguir + refugio; viaje → siguiente hex de la ruta o «Siguiente hex» que abre el Panel en *Día*, + terminar el viaje; si no, la principal). `tipKey()` para sus avisos. `panel.mjs` (`phaseButton`, `#footHTML`) delega en él.
- **`panel.mjs`:** `runPanelAction(action, data)` ejecuta una acción del Panel desde fuera (solo DJ) y lo refresca; `openPanelAt(tab)` (API `ExpedicionChult.openAt`).
- **HUD (`hud.mjs`):** fila `.xh-actions` (DJ); puntos de hexes `.xh-pips` en viaje; comprobaciones de encuentro `.xh-slot` mañana/tarde/noche (`is-pending` / `is-clear` / `is-hit`); insignia de papel `.xh-role` por miembro (`roleOf()`: orientador, papeles del plan, ayuda, actividad del campamento, turno de guardia) e `is-mine` en el personaje del jugador; casillas de provisiones y fila de CD del DJ como accesos (`data-hud="panel"`, teclado con Intro/Espacio); mayúsculas + clic en un retrato → `selectActorToken()` (o aviso `Hud.NoToken`).
- **Combate:** ajuste de cliente `hudCombatFold` (por defecto activado); `combatFold()` pliega al `combatStart` de la escena actual y despliega al `deleteCombat` solo si lo plegó él (`autoFolded`).
- **Atajo `toggleHud`** (Alt+H, también jugadores): `toggleHudHidden()` guarda `hidden`, avisa (`Hud.HiddenNote`) y vuelve a montar; con el HUD oculto, el recuadro de la región de la aventura vuelve a verse.
- Textos `EXP.Hud.ChooseHex`, `Checks`, `SlotPending`, `SlotClear`, `NoToken`, `HiddenNote`, `EXP.Tip.chooseHex`, `EXP.Keybindings.ToggleHud(Hint)`, `EXP.Settings.hudCombatFold.*`. Prueba `hud-card` ampliada.

## 1.41.2 — Desplegables y recuadro de la región

- Selects con `color-scheme` del tema (`--xp-scheme`) y opciones con los colores del marco: en Foundry la lista se abría gris claro con letra marfil.
- Ajuste de cliente `hideToaRegion` (por defecto activado): `hideRegionInfo()` oculta en el panel de Chult de la aventura todo lo que no está en el camino hasta el botón del Rastreador de Aventuras (clase `exp-toa-hidden`); si no lo encuentra, `.region-contents`. Solo si el usuario ve el HUD de la expedición.
- HUD: ficha de amenaza junto a la zona (nada para jugadores perdidos).

## 1.41.1 — Pestañas del Panel y HUD

- Panel: la acción de las pestañas se llamaba `tab`, que ApplicationV2 se reserva (va antes que las nuestras y pide un grupo: «You must pass both the tab and tab group identifier»). Ahora `showTab`. Prueba `reserved-actions` (ningún `data-action` ni acción llamada `tab`, `close` o `toggleControls`).
- Desplegables dentro de las tablas (`.xp-cell > select`, actividad del Campamento) a todo el ancho de la celda; en Foundry se quedaban estrechos y cortaban el texto.
- HUD: zona como titular, reserva con barra (días sobre tres; ungüento sobre cinco; yesqueros sobre tres) y texto debajo, retratos de 50 px con la insignia de cansancio, CD del DJ como fichas, botón del Panel con el icono de ruta.

## 1.41.0 — Ventanas y HUD rediseñados

- Marco común `scripts/ui.mjs` (`xpPlaque`, `xpGuide`, `xpSection`, `xpFoot`, `xpBtn`, `xpChip`, `xpStamp`…) y `styles/expedicion-ui.css` (variables `--xp-*`, tema claro y oscuro, foco visible, movimiento reducido).
- Panel por pestañas (`PANEL_TABS`, `defaultTab`); las secciones de otros archivos declaran `panelTab` (sin ella van a Herramientas). Rosa de hexágonos y CD/encuentro en la pestaña Día.
- Marcha, Campamento, Generador de encuentros, Reglas, Diagnóstico y Herbolario con el marco; mismas acciones que en la 1.40.0 (pruebas `panel-frame`, `march-camp-frame`, `tool-windows-frame`, `hamund-frame`).
- `expDialog(kind, opts)`: todos los diálogos pasan por ahí (prueba `dialogs-frame` impide `DialogV2` directo). Se quitan los `<form>` anidados de los diálogos de agua.
- Tarjetas del chat con medallón y tonos; *Refugio y fuego* se hace con `card()` y claves `EXP.Camp.ShelterFire.*` (antes salía en español fijo y sin escapar el nombre) (prueba `chat-cards`).
- HUD como tarjeta propia `#expedicion-hud` (`hudCardHTML`, `mountHudCard`, `clampPos`, ajuste de cliente `hudCard`); el gancho `renderChultRegionHUD` solo quita terreno y amenaza a los jugadores perdidos (prueba `hud-card`).
- Herbolario: textos que estaban en español en el código (po, usos, CD, adicción, envenenado) pasan a `EXP.HamundUI.*`.
- *Día de prueba*, la lista de comprobaciones del tiempo (`formatWeatherBrief`) y la tarjeta de tablas de hierbas: traducidos (`EXP.TestDay.*`, `EXP.Weather.Brief.*`), hechos con `card()`.
- Con Armería y Botica activa, su copia vieja de las hojas de Expedición pisaba el marco (texto oscuro sobre fondo oscuro en las tarjetas del chat, filas del grupo y del plan descolocadas, letra más pequeña). Todos los selectores de `expedicion-ui.css` llevan `:not(.xp-off)` (`tools/xp-scope.mjs`, prueba `css-scope`).
- HUD: medir el panel de Chult ya no vuelve a dibujarlo (con un jugador perdido y sin posición guardada se quedaba redibujando cada décima de segundo). Probado en navegador: arrastrar, guardar, plegar, sujetar dentro de la pantalla y quitarlo fuera del mapa de Chult.
- Diario del Panel sin tope de 150 px y con filas separadas.

## 1.40.0 — Vocabulario oficial del SRD 5.1

- Glosario `docs/glosario-srd.md` y atribución CC-BY-4.0 en el README.
- Español oficial en los textos visibles (*útiles de herborista/sanador*, *suministros de alquimista*, *cansancio*). Las claves `EXP.*` siguen idénticas a las de Armería.
- `TOOLS.herb` reconoce «Útiles de herborista» y `TOOLS.tinker` «Herramientas de manitas» (antes no).
- Prueba `srd-tools.test.mjs` (detección + guardia del glosario).

## 1.39.3 — Revisión de la 1.39.2

- *Refugio y fuego*: `DialogV2.wait` devuelve el `action` del botón cuando su callback devuelve `null`, así que *Cancelar* llegaba como `"cancel"` → 0 extras y la prueba se hacía igual. La pregunta pasa a `askExtraTinderboxes()` (`scripts/weather.mjs`), que devuelve `null` al cancelar o cerrar; `camp-app.mjs` la usa.
- Prueba `shelter-dialog.test.mjs` (con un `DialogV2` falso que imita al real).

## 1.39.2

- **Traducción ES/EN en *Refugio y fuego*:** botón, tooltip y diálogo `DialogV2` de yesqueros extra migrados a claves `EXP.Camp.ShelterFire.*` en `lang/es.json` y `lang/en.json`.

## 1.39.1

- **Selector de yesqueros extra en Campamento:** al pulsar *Refugio y fuego* con yesqueros adicionales en la reserva del grupo, se abre un diálogo `DialogV2` para gastar `0`, `+1` (`-2 CD`) o `+2` (`-4 CD`) yesqueros extra.
- **Flash Token 5e en Escalofríos:** `runShelterAndFireCheck()` ahora también solicita la salvación de Constitución (`rollType: "save", ability: "con"`) mediante Flash Token 5e cuando falla el refugio por 1–4 puntos.

## 1.39.0 — Un solo Herbolario con Armería y Botica

- `compat.mjs` `sharedHerbalism()`: con `armas-ampliadas` activo y `globalThis.HerbolarioAlquimia.openHerbalism` disponible, y el ajuste del mundo `sharedHerbalism` (nuevo, por defecto activado), `openHerbalism()` de `apps/hamund-app.mjs` abre el Herbolario y Botica de Armería y Botica (con el actor del HUD); así funcionan igual Herramientas, campamento y HUD. Sin Armería, o con el ajuste apagado, el propio. Prueba `tests/shared-herbalism.test.mjs`.
- `lang`: `EXP.Hamund.EmptyCatalog` y `EXP.Hamund.Biome.barovia` iguales a los de Armería y Botica (que también define `EXP.*`): con los dos activos, el último en cargar pisaba al otro.

## 1.38.5 — Repaso: descripciones vacías y pulido

- **Descripciones vacías** (`data/amethyst-dragon-expedition.mjs`): `ad_expItemData` llamaba a `expCard` con argumentos sueltos (espera un objeto) y las 23 piezas de Amethyst Dragon salían con la tarjeta vacía. Ahora con rareza, nombre en inglés, texto y fuente. Prueba `tests/ad-descriptions.test.mjs`.
- **Pruebas**: `run-tests.mjs` importa `process` (lint) y ejecuta también `boot-main`, `test-day` y `ad-descriptions`, que existían pero no se lanzaban.
- **Lint limpio**: fuera importaciones y variables sin usar (`hamund-app`, `rules-app`, `camp`, `diagnostics`, `main`, `supplies`, `medica-plantarum`, `hamund-herbs`).
- **CHANGELOG** con las entradas 1.24–1.38.4 (sacadas de las novedades del juego).

## 1.38.4
- **Redacción precisa de ayuda única:** aclarado en la guía de actividades (ES/EN) y en `day.mjs` que **sólo una persona puede tomar el rol de ayudar al orientador** (ya estaba bloqueado como rol único en `UNIQUE_ROLES` y `takenBy()`, igual que cada `assist:&lt;actividad&gt;`).

## 1.38.3
- **Ayuda al orientador unificada con el dado escalable:** `navHelper()` y `roleHint()` en `day.mjs` ahora usan `rules.marchAssistMode` (por defecto `total`: `+2→1d4`, `+4→1d6`, `+6→1d8`, `+8→1d10` según Supervivencia) en lugar del antiguo `1d6 + BC` fijo. La guía *¿Qué hace cada actividad?* refleja dinámicamente el modo activo en las reglas.

## 1.38.2
- **Compatibilidad Midi-QOL en el herbolario local:** añadida la clave `flags.midi-qol.advantage.concentration` en *Menta de Mordenkainen* (`mordenkainensMint`) junto con las de `dnd5e` y `ac5e`, dejando el respaldo local y la suite de pruebas completamente en verde.

## 1.38.1
- **Pulido general y corrección crítica:** importación faltante de `changeReserve` en `camp-app.mjs` (evita error al gastar yesqueros desde la reserva), indicador de **yesqueros** y **eventos/rachas climáticas** en el HUD junto con CDs de Refugio/Fuego para el DJ, *Día de prueba* alineado con `weatherEffects()` y Picadora de carne, clave `EXP.Hamund.EmptyCatalog` restaurada y pruebas obsoletas actualizadas (473 documentos en `objetos`).

## 1.38.0
- **Yesqueros (`tinderbox`) añadidos a la Reserva del grupo:** ahora forman parte de `RESERVE_KEYS` en `supplies.mjs` y de *Cargar desde los inventarios* en `inventory.mjs`. Al pulsar *Refugio y fuego*, consume primero de la reserva del grupo (y si no quedan, del inventario personal).

## 1.37.0
- **Uso real de Yesqueros (`Tinderbox`) en el campamento:** bajo lluvia intensa, tormenta o monzón, *Refugio y fuego* busca yesqueros en el grupo. Sin yesquero la CD del fuego sube **+3**; con **1** yesquero se usa la CD normal; quemar hasta **2** extra baja **-2 CD** cada uno (hasta **-4**) y se descuentan automáticamente del inventario.

## 1.36.0
- **Actividad `shelter`, ayuda escalada en campamento y Flash Token 5e:** registrado *Refugio y fuego* dentro de `ACTIVITIES` (ocupa la acción nocturna del jugador y es compatible con *Flash Token 5e*). Añadidos `campHelpDie()` (dado escalado `1d4`–`1d10` según modificador), `assignCampAssist()` (el ayudante cede su acción de campamento), reparto de agotamiento a todo el grupo en `runShelterAndFireCheck()` y soporte opcional de `useFlash`.

## 1.35.0
- **Botón «Refugio y fuego» en el Campamento (escalado con Picadora de carne):** bajo lluvia intensa, tormenta o monzón aparece el botón directo en el HUD de campamento. Éxito en refugio da **-3 CD** al fuego; fallo de 1–4 pide salvación de CON (*escalofríos*, +1 agotamiento si falla); **fallo por 5 o más** aplica **+2 niveles de agotamiento** directos. En Picadora de carne todas las CDs suben **+2**.

## 1.34.0
- **Rachas climáticas, refugio y checklist DJ:** añadidos `computeWeatherStreak()` (inundación tras 3+ días de lluvia, sequía tras 3+ días calurosos despejados), `shelterDC()` (Supervivencia CD 13/15 para levantar refugio y bajar -3 la CD del fuego), `formatWeatherBrief()` en el *Día de prueba* y exposición completa en `ExpedicionChult.weather`.

## 1.33.0
- **Clima enriquecido y dinámico:** nuevos fenómenos raros (*monzón*, *enjambre de insectos*, *ceniza volcánica*, *bochorno opresivo* y *noche estrellada*), cambios de clima a mitad del día (mañana → tarde/noche) y función de pronóstico de mañana (`forecastWeather`, Supervivencia/Naturaleza CD 13).
- **Tiradas y decisiones prácticas del clima:** aviso de **fuego de campamento difícil de encender** (CD 13 lluvia intensa, CD 15 tormenta/monzón), pregunta explícita para **quitarse armadura media/pesada** en calor/bochorno, sinergia con el **Herbolario** (-2 CD tras lluvia, +2 CD en calor abrasador) y regla clara de **barro/terreno difícil**.

## 1.32.0
- **Día de prueba ampliado (actividades, alijos, hierbas y puentes):** ahora `runTestDay()` también simula las actividades de viaje (Caza, Buscar agua, Explorar alijos), tira un alijo real de `CACHE_TABLE` (+ `LOOT_EXTRA` en Picadora de carne), comprueba la entrega de hierbas y si llegan sin identificar desde *Armas Ampliadas*, y muestra el estado de los puentes (`AA`, `Herbolario`, `HG`).

## 1.31.0
- **Día de prueba mejorado (dados reales, skills y encuentros):** ahora `runTestDay()` usa dados reales de Foundry (`Roll`) cuando está disponible, muestra exactamente qué pruebas/salvaciones pide el día (Supervivencia, Percepción, CON por calor) y resuelve un nombre real de encuentro de Chult al dispararse.

## 1.30.0
- **Nuevo «Día de prueba» (dry-run, solo DM):** botón en las acciones del panel y método `ExpedicionChult.runTestDay()` para simular clima, orientación, encuentros en las tres franjas y forrajeo (con vista previa de hierba de *Armería y Botica Ampliadas* o respaldo local) sin modificar el día, la reserva, los PG ni el hexágono.

## 1.29.0
- **Rediseño visual del HUD:** nueva paleta de selva profunda y latón envejecido en `styles/expedicion.css`, números tabulares y mejor contraste en cabecera, fases, brújula, acciones y registro.

## 1.28.0
- **Delegación limpia al herbolario unificado:** actualizado el manifiesto y pruebas (247 hierbas de Hamund) para delegar catálogo y panel a *Armería y Botica Ampliadas* cuando está activo.

## 1.25.0
- **Guía de actividades y forrajeo corregidos:** añadida la clave faltante `EXP.Guide.Act.forageFeed` en español e inglés (ya no aparece el texto crudo en la tabla de Marcha).
- **Explicación completa de *Forrajear* y *Recolectar hierbas*:** la guía ahora detalla que *Forrajear* también obtiene hierbas de bioma (16–20: 1 común; 21+: 1 común + 1 rara), hierbas de *Medicina Herbal*, 35 % de ingrediente de *Medica Plantarum* y `1d6 + Sab` lb medicinales con Boticario/Códice; *Recolectar hierbas* aclara que es específicamente para el kit de *Heridas Graves*.
- **Localización `CD/DC` en inglés:** `activity-guide.mjs`, `day.mjs` y `camp-app.mjs` ahora muestran `DC` en inglés y `CD` en español.

## 1.24.4
- **Hotfix crítico en el Herbolario (`hamund-app.mjs`):** restaurada la importación faltante de `herbStatus` desde `hamund.mjs`, que causaba `ReferenceError: herbStatus is not defined` al abrir la pestaña de hierbas del actor.

## 1.24.3
- **Manual actualizado (página «En Foundry: Expedición por Chult»):** añadida la sección *Herbolario ampliado (v1.24+ · 247 hierbas y 9 biomas)* con Barovia (91 plantas), tablas aleatorias automáticas, actividades nativas v14, protección multiusuario y puente con *Armas Ampliadas* y *Heridas Graves*.

## 1.24.2
- **Pulidora de localización y comentarios:** actualizada la etiqueta inglesa de ajustes (`168 → 247 biome herbs`) y los comentarios internos de `items-pack.mjs` para reflejar las 247 hierbas y los 9 biomas (incluido Barovia).

## 1.24.1
- **Pulidora de multiusuario y textos:** añadida comprobación `actor.isOwner` en los ganchos `dnd5e.postUseActivity`, `deleteActiveEffect` y `dnd5e.restCompleted` para evitar tiradas o avisos duplicados entre DJ y jugadores, y actualizada la etiqueta de ajustes de `168 → 247 hierbas`.

## 1.24.0
- **Sincronización completa con *Herbolario y Alquimia* (168 → 247 hierbas, 9 biomas):** incorporadas las expansiones *Plants and Fungi of the Realms* (+30), *The Barovian Plant Companion* (+24) y *A Botanical Guide to Barovia* (+25), sumando el bioma **Barovia** (91 plantas: 42 comunes y 49 raras) al HUD de herbolario.
- **Automatización, iconos v14 y tablas aleatorias:** añadidos `CHECK_HERBS` (*Musgo del bufón* y *Orquídea fantasma*), actividades secundarias (*Polvo yesca azul* y *Klob*), `HEAL_HERBS`, efectos activos v14 actualizados, iconos SVG oficiales del núcleo, reparto uniforme en tablas ampliadas de `rollBiomeHerb()` y `rollHerbRandomEffect()` (*Polen marchito* 1d6, *Apuesta del sastre* 1d8, *Nenúfar tonto* 1d6 y *Seta círculo feérico* 1d4).

## 1.23.4
- **Flash Token Bar y cancelación segura en salvaciones:** `rollSave()` ahora devuelve `null` si se cancela el diálogo (sin aplicar cansancio/enfermedad falso), `requestWithFlash()` fuerza `skipRollDialog: false` y el botón *Tirar todas* prioriza automáticamente *Flash Token Bar* cuando está activo.

## 1.23.3
- **Diálogos nativos en todas las tiradas:** cambiados los 7 puntos con `{ configure: false }` (`hamund-app.mjs`, `hamund.mjs`, `saves.mjs`, `camp.mjs` y `navigation.mjs`) a `{ configure: true }` para elegir ventaja, desventaja y bonificadores.

## 1.23.2
- **Pulido integral de descripciones (`371/371`):** corregido `[object Object]` en `r.substitutes` de 3 pociones de *Medica Plantarum* (`mpClimbing`, `mpAnimalFriendship`, `mpInvisibility`), migrados los 6 extras de `hamund-extras.mjs` al formato `.exp-item-desc` con iconos SVG nativos.

## 1.23.1
- **Fichas de herramientas al estándar de Xanathar (`items-pack.mjs`, `item-card.mjs`, `expedicion.css`):** añadido `expTable()` y `.exp-item-table`; ampliados *Suministros de alquimista* y *Útiles de herbolario* con componentes exactos, sinergias de habilidades, fabricación en descanso largo y tabla completa de Actividades y CD.

## 1.23.0
- **Descripciones con diseño profesional unificado (`item-card.mjs` + `expedicion.css`):** rediseñadas las 371 descripciones del compendio con el mismo lenguaje visual que *Armas y Armaduras Ampliadas* (insignias de tipo/rareza/bioma/usos/CD, encabezados, listas, cajas de regla y advertencia, y pie de libro fuente).

## 1.22.11
- **Descripciones completas de herramientas (`items-pack.mjs`):** ampliados *Útiles de herbolario* y *Suministros de alquimista* con contenido, usos oficiales de 5e e integración con *Hamund*, *Medicina Herbal* y *Medica Plantarum*.

## 1.22.10
- **Descripciones completas en *Medica Plantarum*:** ampliadas las 41 pociones (uso, CD de salvación, tipo de receta, *Suministros de alquimista* y sustitutos) y los 99 ingredientes (guía de recolección por bioma con *Naturaleza*).

## 1.22.9
- **Descripciones de uso en *Medica Plantarum*:** los 99 ingredientes muestran ahora las pociones en las que se utilizan (`Se usa en: ...`) o su rol como reactivo/sustituto elemental.

## 1.22.8
- **Carpetas de *Medica Plantarum* en el compendio `objetos`:** corregida la lectura de `ing.biomes` (objeto en lugar de array) y alineadas las 4 claves/etiquetas de carpeta (`alpine`, `freshwater`, `marine`, `urban`) para que las 22 carpetas contengan sus objetos reales.

## 1.22.7
- **Compatibilidad Foundry v14 (`hamund.mjs`):** migrados los efectos de adicción (`hmFlayleaf`, `hmPoppyTears`) a `aeChange()` (`type` nativo v14 en lugar de `mode` numérico).

## 1.22.6
- **Corrección crítica de arranque (`scripts/main.mjs`):** corregido el `ReferenceError: medicaPlantarum is not defined` (y la importación de `loc` para avisos de toxicidad), que impedía ejecutar `init`/`ready`, registrar el API `ExpedicionChult`, sustituir el *Adventure Tracker*, sincronizar las 371 entradas del compendio `objetos` y mostrar *Toxicidad y Herbolario* en *Heridas Graves*.

## 1.22.5
- Añadido registro de confirmación en consola al sincronizar el compendio de objetos (`371` documentos en `22` carpetas).

## 1.22.4
- Puente de catálogo para Armas y Armaduras Ampliadas (`chultCatalog` y `buildCatalogItem`): expone las 360 hierbas, ingredientes, remedios y pociones de Chult para el Generador de Botín y las Tiendas/Mercaderes.
- Compendio `objetos` ampliado a 371 documentos organizados en 22 carpetas por bioma y categoría (incluyendo *Medica Plantarum* y herramientas `type: "tool"`) y manual actualizado.

## 1.22.3

- **Iconos sin 404 en `hamund-herbs.mjs`:** sustituidos los `.webp` ausentes en Foundry v14 por iconos SVG base (`oak.svg`, `ice-aura.svg`, `sun.svg`, `acid.svg`).
- **Deformulación y filtro rápido en *Medica Plantarum*:** añadidos `mpDeformulate()` / `hasAlchemistSupplies()` y selector de filtro (*Todas / En mi cuaderno / Estándar*) en `HamundApp`.

## 1.22.2

- **Compatibilidad total (Foundry v14 + dnd5e 6.1.1 + Midi-QOL + AC5e + Nik's + Inspiración Heroica):**
  - Migrados los `ActiveEffect`s de *Medica Plantarum* a `aeChange()` (`type` nativo v14) y rutas `system.attributes.movement.speeds.*`.
  - Añadidas ventajas de Midi-QOL / Automated Conditions 5e (*Estudio académico*, *Trepar*, *Rastreador*), resistencia a los 13 tipos de daño en *Invulnerabilidad*, expiración automática 1d6 en *Gato de la suerte* y `managedMessage()` en el forrajeo por Naturaleza.

## 1.22.1

- **Actividades y efectos automáticos en `Medica Plantarum`:** las 41 pociones ahora incluyen `system.activities` (curación, salvaciones con escalado de *Picadora de carne*, utilidad) y `effects` (`ActiveEffect`s de Foundry v14), además de descripciones completas con biomas, afinidad elemental, tiempo de copia y fórmula.

## 1.22.0

- **Integración de *Medica Plantarum (v1.0)* en el Herbolario y Campamento:**
  - **10 biomas botánicos y ~95 ingredientes reales** (`scripts/data/medica-plantarum.mjs`) con rarezas, afinidades de daño elemental y regla opcional *«Ya lo he visto»*.
  - **40 fórmulas de pociones** (34 básicas + 6 homebrew: *Resurrección*, *Comunión*, *Gato de la suerte*, *Quitar maldición*, *Luminiscente*, *Rastreador* y *Descanso pleno*) con soporte de sustituciones (*Kudzu*, *Retama negra*, *Piedra viva*) y etiquetas elementales.
  - **Cuaderno de Herbolario y Forrajeo por Naturaleza:** comienza con las 5 recetas estándar, permite descifrar recetas complejas (`d100 < 4×N`, `-10%` en *Picadora de carne*) y escala los umbrales de forrajeo `+2` (`7–12 / 13–19 / 20+`) con `hamundMeatgrinder`.

## 1.21.6

- **Pulido de `HamundApp`:** corregida la llamada `isHamundMeatgrinder()` en `_doPick()`, CD dinámica (`15` / `17`) en el aviso de veneno y visualización del coste en `lb` al activar el pago con *Hierbas medicinales*.

## 1.21.5

- **Interruptor propio de *Picadora de carne* para Herbolario (`hamundMeatgrinder`):** selector independiente (`auto` / `on` / `off`) en Ajustes del módulo y accesible directamente desde la cabecera de la ventana del Herbolario.
- **Corrección de pestañas en `HamundApp`:** cambiado `data-action="tab"` a `data-action="switchTab"` para evitar el error `You must pass both the tab and tab group identifier` en Foundry v14.
- **Iconos y contraste de ventana:** sustituidos los iconos por insignias FontAwesome en `HamundApp` e iconos SVG base en `herbal-medicine.mjs` (cero 404), fondo oscuro opaco en `.exp-hamund-app` y título dinámico `CD 25` / `CD 27` en recolección dirigida.

## 1.21.4

- **CD exacta de veneno en `herbStatus(actor)`:** registra `hamundPoisonBaseDC` al fallar salvaciones contra *Troll Styptic*, *Hobgoblin Draught* o toxicidad herbal, exponiendo `poisonBaseDC` y `poisonDC` (con escalado de *Picadora de carne* `+2`) para el *Botiquín de antídotos* en *Heridas Graves*.

## 1.21.3
- **Picadora de carne en Herbolario y Medicina Herbal (`scripts/hamund.mjs`, `scripts/apps/hamund-app.mjs`):**
  - El modo `meatgrinder` suma `+2` a `toxicityDC()`, a la recolección dirigida (CD 27) y a las salvaciones de adicción/envenenamiento de *Herbal Medicine*, e informa `meatgrinder: true/false` en `herbStatus(actor)`.

## 1.21.2
- **Forrajeo lógico de especies silvestres (`scripts/data/herbal-medicine.mjs`, `scripts/hamund.mjs`, `scripts/apps/hamund-app.mjs`, `scripts/camp.mjs`):**
  - Las **9 plantas/hongos silvestres** de *Herbal Medicine* (*Ajo*, *Salvia nocturna*, *Té de meditación*, *Corteza de sanguijuela*, *Hoja de desollador*, *Raíz melosa*, *Liquen de camuflaje*, *Té nocturno* y *Mordedura invernal*) pueden hallarse al forrajear en su bioma con `18+` (35 % de probabilidad), tanto en el Herbolario como en *Marcha de hoy* y *Campamento*.
  - Los **25 preparados alquímicos/boticarios** restantes se mantienen exclusivamente como fabricaciones en la pestaña **Boticario**.

## 1.21.1
- **Toxicidad y efectos secundarios de Medicina Herbal (`scripts/hamund.mjs`, `scripts/data/herbal-medicine.mjs`, `scripts/data/hamund-effects.mjs`, `scripts/main.mjs`):**
  - Las 12 sustancias ingeridas/fumadas de *Herbal Medicine* comparten el contador de toxicidad diaria de Hamund (`CD 10 + 5 × dosis`) cuando la regla está activa.
  - Automatización completa de adicción (*Hoja de desollador* CON CD 11, *Lágrimas de amapola* CON CD 17) con recuperación en descanso largo, envenenamiento (*Estíptico de trol* y *Brebaje hobgoblin* CON CD 15) y `+1` agotamiento automático al caducar (*Allnight*, *Hoja de desollador*, *Lágrimas de amapola*).
  - `herbStatus(actor)` expone también `addictions` para el HUD y *Heridas Graves*.

## 1.21.0
- **Integración de *Herbal Medicine* (`scripts/data/herbal-medicine.mjs`, `scripts/hamund.mjs`, `scripts/apps/hamund-app.mjs`, `scripts/data/hamund-effects.mjs`, `scripts/items-pack.mjs`, `scripts/saves.mjs`):**
  - Añadidos el **Códice de Medicina Herbal**, la dote **Boticario**, **Hierbas medicinales (5 po/lb)** y los **34 objetos herbales consumibles** en español con actividades dnd5e (229 documentos en el compendio).
  - Nueva pestaña **Boticario** en el *Herbolario de Hamund*: fabricación con oro o hierbas medicinales, **lotes dobles (×2)** con *Boticario*, **−50 %** con el *Códice* (≤ 50 po), **CD de Boticario (`8 + BC + INT`)** aplicada automáticamente y creación de **cataplasmas** (1 lb).
  - **17 Active Effects automáticos** compatibles con Foundry v14, Midi-QOL (`OverTime` de *Estíptico de trol*), AC5e y Nik's, además de ventaja en salvaciones de enfermedad con *Antiplaga* y recolección de `1d6 + SAB` lb de hierbas medicinales al forrajear con *Boticario*.

## 1.20.7
- **Notas de actualización (`scripts/update-notes.mjs`):** completadas las notas susurradas al DJ para `1.20.1`–`1.20.7` con comprobación automática en `tests/hamund.test.mjs` y documentación actualizada en `README.md`.

## 1.20.6
- **API de toxicidad:** añadido `ExpedicionChult.hamund.herbStatus(actor)` para el puente con *Heridas Graves* y documentado `ExpedicionChult.openHerbalism()` en la página de macros.

## 1.20.5
- **Campamento y HUD de Chult:** botón de acceso directo a *Herbolario de Hamund* en Campamento e insignia verde de hierba activa en el retrato del HUD con clic directo.
- **Permisos y sincronización:** *Mercader Harry*, *Mona* y *Dar (+)* restringidos al DM; los jugadores gestionan sus propios personajes y al caducar/eliminarse un `ActiveEffect` se limpia `hamundActive`.

## 1.20.4
- **Toxicidad desde la hoja:** usar una hierba directamente desde la ficha (`dnd5e.postUseActivity`) también evalúa toxicidad y actualiza el contador.
- **Compendio y UI:** cargas máximas correctas al arrastrar hierbas desde el compendio, iconos en todas las pestañas y botón rápido para limpiar la hierba activa.

## 1.20.3
- **Active Effects automáticos de Hamund:** más de 35 hierbas con efectos directos sobre la ficha crean automáticamente su `ActiveEffect` (Foundry v14 `type: "base"`) al usarse desde el Herbolario o desde la hoja.
- **Compatibilidad Midi-QOL, AC5e y Nik's:** flags `midi-qol` (incluyendo `OverTime` de *Arbusto adormecedor*), flags `dnd5e` y ganchos `preRoll`/`postBuild` (incluyendo concentración).

## 1.20.2
- **Diagnóstico completo:** la comprobación del compendio de objetos verifica ahora los 192 documentos (pociones, remedios y Hamund).
- **Apilado automático:** las hierbas sin cargas aleatorias se apilan en el inventario en lugar de duplicar filas.
- **Actividades dnd5e:** añadidas salvaciones y daño a las hierbas tácticas restantes.

## 1.20.1
- **Textos completos de Hamund:** descripciones íntegras en español para las 168 hierbas, las 2 dotes, los 3 conjuros y el trasfondo *Herbolario* (con tablas de rasgos).
- **Iconos y actividades dnd5e:** iconos botánicos diferenciados y actividades con salvación/daño donde corresponde.
- **Mercader Harry:** nueva pestaña para comprar a Harry Holderhek (con descuento opcional del 20 % al mencionar a Hamund) y lectura completa desplegable en la ventana.

## 1.20.0

- **Expansión *Hamund's Herbalism Handbook* (`scripts/data/hamund-herbs.mjs`, `scripts/data/hamund-extras.mjs`, `scripts/hamund.mjs`, `scripts/apps/hamund-app.mjs`)**:
  - Añadidas las **168 hierbas** de los 8 biomas (6 comunes `1d6` y 15 raras `2d8` por bioma), mapeadas automáticamente a las zonas de Chult.
  - **Forrajeo y recolección**: al forrajear en Marcha o Campamento (`16–20` → 1 común; `21+` → 1 común + 1 rara) se entregan las hierbas automáticamente; nueva ventana **Herbolario de Hamund** con búsqueda dirigida (*Picking*, CD 25), uso con regla opcional de **Toxicidad** (`CD 10 + 5 × hierbas`), destilación de **Tinturas** (normal o 1 día con Mona) y catálogo A–Z.
  - **Alijos y botín (`scripts/data/tables.mjs`, `scripts/tables.mjs`, `TABLES_VERSION = 5`)**: añadida la obtención aleatoria de hierbas de Hamund por bioma en varios rangos de `CACHE_TABLE` y `LOOT_EXTRA`.
  - **Compendio (`scripts/items-pack.mjs`)**: añadidas las 168 hierbas, 2 dotes (*Maestría en tinturas*, *Generosidad de la naturaleza*), 3 conjuros (*Cornucopia*, *Hipodérmica herbal de Hamund*, *Infusión herbal*) y el trasfondo *Herbolario*.

## 1.19.3

- **Aviso de actualizaciones (`scripts/update-notes.mjs`, `scripts/data/manual-pages.mjs`)**:
  - Añadido aviso susurrado al DJ en el chat al actualizar de versión (`UPDATE_NOTES` / `notifyUpdate`) y actualizado el *Historial de actualizaciones* del Manual hasta la `v1.19.3`.

## 1.19.2

- **Actualización del Manual (`scripts/data/manual-pages.mjs`)**: documentada la sincronización del modo *Picadora de carne* con *Heridas Graves* y *Armas Ampliadas*, el uso de *Hierbas medicinales* en la Clínica y el acceso directo de heridas en *Necesidades*.

# Cambios

## 1.19.1

- **Sinergia ampliada con Heridas Graves (`camp.mjs`, `camp-app.mjs`, `needs-section.mjs`, `styles/expedicion.css`)**:
  - El indicador de *Atender heridos* en el Campamento muestra ahora en el tooltip el desglose exacto por personaje (*«Nombre (n)»*).
  - La sección *El grupo* del panel principal se despliega automáticamente si hay heridas graves activas y añade junto a cada miembro afectado una insignia roja con el conteo y la lista de heridas que abre la Clínica directamente sobre ese paciente.

## 1.19.0

- **Reglas editables y portables (`rules-app.mjs`, `lang/*.json`)**:
  - Añadidas las etiquetas de los nuevos modificadores climáticos (`clearNav`, `heavyNav`, `lightHunt`, `fogHunt`) en *Reglas de la expedición*.
  - Botones **Exportar** e **Importar** en JSON para guardar o trasladar reglas personalizadas entre mundos.
- **Deshacer paso en la brújula (`panel.mjs`)**:
  - Botón rápido de deshacer último hexágono directamente en el contador de la brújula durante el viaje.
- **Avisos climáticos en el HUD (`hud.mjs`, `styles/expedicion.css`)**:
  - Indicadores visuales sobre los retratos del grupo cuando un personaje sufre penalización por armadura en calor o tiene armas de pólvora mojadas de *Armas Ampliadas*.

## 1.18.0

- **Más efectos tácticos de clima y armadura en calor (`weather.mjs`, `dcs.mjs`, `saves.mjs`, `consume.mjs`, `rules.mjs`)**:
  - En **calor extremo**, quienes lleven armadura media o pesada sufren **+2 a la CD** de la salvación de calor y deben hacer la salvación al final del día aunque hayan bebido agua.
  - En **calor** normal, quienes lleven **armadura pesada** hacen también salvación de calor al final del día.
  - **Cielo despejado** (sin niebla): `−2` a la CD de orientación; **lluvia ligera**: `−2` a la CD de cazar; **lluvia intensa**: `+2` a la CD de orientación; **niebla matinal**: `+2` a la CD de cazar.
  - Todos estos efectos se controlan con la nueva regla `weatherEffects` (apagada automáticamente en «Solo reglas oficiales»).
- **Sinergia de lluvia con Armas Ampliadas (`compat.mjs`, `day.mjs`, `weather.mjs`)**:
  - En días de **lluvia intensa** o **tormenta**, el módulo moja automáticamente las armas de pólvora (`aaBlackpowder`) no impermeabilizadas del grupo mediante `ArmasAmpliadas.setWet()` (controlado por `extras.aaWetPowder`).
- **Flash Token Bar 5e ampliado (`navigation.mjs`, `settings.mjs`, `saves.mjs`)**:
  - Soporte para **Orientación** cuando `navRoll` está en modo jugador: usa `FlashAPI.requestRoll` para Supervivencia si *Flash Token Bar 5e* está activo.
  - Nuevo ajuste **Flash Token Bar automático en salvaciones** (`flashAuto`) para enviar las peticiones automáticamente al crearse la tarjeta.
- **Comodidad en Campamento (`camp.mjs`, `camp-app.mjs`)**:
  - Botón **Auto-asignar** en la sección de noche para repartir equilibradamente los 3 turnos de guardia en un clic.
  - El bloque *Necesidades de hoy* se oculta automáticamente si todo el grupo tiene necesidad `0` y no se usa incienso.
- **Documentación y pruebas (`README.md`, `manual-pages.mjs`, `tests/run-tests.mjs`)**:
  - Actualizada la sección *Novedades* del `README.md` y el manual interno; añadidas pruebas unitarias para los nuevos efectos de clima, pólvora mojada y `flash-rolls-5e.rollComplete`.

## 1.17.16

- **Pulido de Flash Token Bar y verificación (`camp.mjs`, `tests/run-tests.mjs`)**:
  - Evita peticiones duplicadas en `FLASH_PENDING` por personaje, impide registrar dos veces una misma actividad si ya se tiró manualmente y avisa si no hay tiradas pendientes que pedir.
  - Añadidas comprobaciones de `AA`, `FTB` y `flashAPI()` en la suite de pruebas.

## 1.17.15

- **Flash Token Bar 5e también en Campamento y Marcha (`camp.mjs`, `camp-app.mjs`, `march-app.mjs`)**:
  - Añadido el botón **Pedir con Flash** tanto en **Campamento** como en **Marcha de hoy** cuando `flash-rolls-5e` está activo.
  - Envía cada prueba de habilidad pendiente con su CD, ventaja/desventaja y al completarse calcula automáticamente la comida, pienso, agua, hierbas, pociones o alijos conseguidos, publicando la tarjeta de actividad.

## 1.17.14

- **Compatibilidad con Flash Token Bar 5e (`compat.mjs`, `saves.mjs`, `diagnostics.mjs`)**:
  - Cuando `flash-rolls-5e` está activo, las tarjetas de salvaciones pendientes muestran el botón **Pedir con Flash** para enviar las tiradas de Constitución (salvación o prueba, con CD, ventaja/desventaja y `+1d4` de remedio) directamente a los jugadores mediante Flash Token Bar.
  - Al completarse cada tirada en Flash Token Bar (`flash-rolls-5e.rollComplete`), la tarjeta de salvaciones de Expedición se actualiza sola y aplica cansancio o enfermedades automáticamente.
  - Añadida comprobación de `flash-rolls-5e` en **Diagnóstico**.

## 1.17.13

- **Pulido general y verificación completa (`rules-app.mjs`, `diagnostics-app.mjs`)**:
  - Preservado el desplazamiento (`scrollTop`) también en las ventanas de **Reglas** y **Diagnóstico**.
  - Auditoría completa de los `69` archivos `.mjs` (sintaxis, APIs nativas de Foundry v14 / dnd5e 6.1 y `1365` claves i18n sin faltantes).

## 1.17.12

- **Integración con Armas y Armaduras Ampliadas (`compat.mjs`, `diagnostics.mjs`, `encounters.mjs`, `day.mjs`)**:
  - Diagnóstico detecta `armas-ampliadas` y su integración con los alijos de Chult.
  - Las tarjetas de encuentro con tesoro (`Alijo`, `Exploradores muertos`, `Estatua de Ubtao` con botín) muestran el botón rápido **Botín (Armas Ampliadas)** para abrir el generador de botín directamente.
- **Encuentros más claros (`encounters.mjs`, `encounter-gen.mjs`)**:
  - La tarjeta de encuentro muestra la categoría (`Batalla`, `Alijo`, `Exploración`) y el nivel de amenaza en el subtítulo, y oculta enlaces redundantes cuando la subtabla ya se tiró automáticamente.
  - El generador de encuentros preserva el desplazamiento (`scrollTop`) e indica el modificador al `d100` según la amenaza.

## 1.17.11

- **Ventanas de Campamento y Marcha sin salto de scroll (`camp-app.mjs`, `march-app.mjs`, `panel.mjs`)**:
  - Preservada la posición de desplazamiento (`scrollTop`) al re-renderizar en `_replaceHTML`, evitando que la ventana suba arriba del todo cada vez que un jugador elige una actividad, guardia o rol de marcha.
- **Organización visual del Campamento y la Marcha (`camp-app.mjs`, `march-app.mjs`, `styles/expedicion.css`)**:
  - Agrupado el Campamento en bloques claros con títulos y cabeceras de columnas (**Actividades y guardias**, **Vigilancia e incienso** y **Balance y cierre**) y añadida cabecera de columnas en **Marcha de hoy**.

## 1.17.10

- **Resumen de necesidades del día en Campamento (`camp-app.mjs`, `styles/expedicion.css`)**:
  - Nueva barra superior **Necesidades de hoy** que muestra cuánta agua, comida y pienso (si hay animales) necesita el grupo hoy frente a lo disponible (reserva + ganado en marcha/campamento + magia), además del stock de ungüento repelente (y cuántos lo necesitan al día) e incienso.
  - Corregido el detector de agua a hervir en Campamento (`camp` en lugar de `boil`) para que muestre correctamente el aviso verde cuando alguien elige *Montar campamento (hervir agua)*.

## 1.17.9

- **HUD de expedición pulido (`hud.mjs`, `styles/expedicion.css`)**:
  - Suministros presentados en cápsulas compactas con números tabulares y estados visuales claros (normal, bajo, agotado).
  - Corregido el aviso de repelente para mostrarse también cuando tanto el ungüento como el incienso llegan a `0`, y añadido el indicador de pienso (`feed`) siempre que el grupo tenga animales.
  - Clic en cualquier retrato del HUD para abrir directamente su hoja de personaje (si tienes permiso), barra diferenciada para las CD secretas del DM y nota en tooltip para PNJ preparados.

## 1.17.8

- **PNJ exentos por defecto (`needs.mjs`, `hud.mjs`)**:
  - Los PNJ (no bestias) vienen preparados por defecto: no consumen comida, agua ni ungüento repelente, y son inmunes a enfermedades, cansancio y calor. Si el DJ quiere activarles cualquier necesidad o vulnerabilidad, puede hacerlo en cualquier momento desde los iconos de **El grupo: necesidades y protecciones**.
  - Las bestias PNJ mantienen su necesidad de agua y comida (pienso), pero no participan en actividades ni gastan ungüento repelente ni sufren enfermedades, cansancio o calor humanos.
  - Corregido el contador de días de repelente en el HUD para excluir miembros con `diseaseImmune`.
- **Nueva actividad «Buscar pienso» en marcha y campamento (`camp.mjs`, `day.mjs`, `consume.mjs`, `camp-app.mjs`)**:
  - Disponible tanto como rol único de la **marcha del día** (con soporte para ayudante) como actividad de **campamento**: tirada de Supervivencia contra la CD de forrajeo de la zona que suma `2d6 + mod. SAB` libras de `feed` (pienso) directo a la reserva del grupo.

## 1.17.7

- **Compatibilidad total con Foundry v14, DnD5e 6.1, Midi-QOL, AC5e y Nik's DnD5e Tweaks (`compat.mjs`, `diseases.mjs`, `data/diseases.mjs`, `feats.mjs`)**:
  - `aeChange()` centraliza la creación de cambios de `ActiveEffect` con `type` nativo en Foundry v14+ (eliminando advertencias de `#mode` también en enfermedades y el mal de los temblores).
  - `stageChanges()` usa `system.attributes.movement.speeds.walk` (ruta de DnD5e 6.x) en lugar de `movement.walk`.
  - `initCompat()` añade `dnd5e.preRollAttackV2` y los hooks `dnd5e.postBuild*RollConfig` para que la desventaja por enfermedad se conserve en los diálogos de **AC5e** y **Nik's DnD5e Tweaks** cuando no hay Midi-QOL.

## 1.17.6

- **Efectos activos nativos de Foundry v14 (`feats.mjs`)**: `cookTreats()` (ambrosía inmune a asustado) y `wearChanges()` (desgaste de constructos) usan ahora `type` en lugar de `mode` numérico en Foundry v14+, eliminando advertencias de obsolescencia.
- **Sincronización de versión (`constants.mjs`)**: `VERSION` alineada con `module.json` (`1.17.6`) y verificada automáticamente en `tests/run-tests.mjs` junto con las comprobaciones de `runCheck`, `secretSkillRoll` y `wearChanges`.

## 1.17.5

- **Error `gmOnly is not defined` en encuentros del día (`day.mjs`)**: `runCheck(slot, { noise = 0, gmOnly = false })` declara ahora `gmOnly` en sus parámetros, evitando el error al publicar tarjetas de encuentro durante la jornada de viaje.
- **Compatibilidad nativa con DnD5e 6.x (`navigation.mjs`)**: `secretSkillRoll()` lee `skills.sur.roll.bonus`, `rolls.ability.check.bonus` y `rolls.ability.skill.bonus` en lugar de las rutas obsoletas `bonuses.check` y `bonuses.abilities.*`, eliminando las advertencias de obsolescencia al tirar orientación.

## 1.17.4

- **Alertas en HUD y campamento**:
  - Aviso temprano en el HUD cuando el repelente/incienso o el pienso para bestias baja de 2 días.
  - Recordatorio en la ventana de **Campamento** si hay algún miembro enfermo sin tratamiento ni remedio aplicado antes de resolver la noche (con acceso directo a *Enfermería*).
- **Barriles y agua limpia/sucia en campamento e inventario**:
  - Al lanzar **Crear o destruir agua** (desde campamento o desde la hoja), si hay barriles o recipientes en el grupo permite elegir entre servir el agua ahora o guardarla en un barril/recipiente.
  - Devolución parcial de agua a barriles en *Devolver a los inventarios*, aviso de desbordamiento respecto a la capacidad en la tarjeta de la cena y aviso de miembros pendientes antes de resolver campamento.
  - Reconocimiento de barriles genéricos (`Barril`, `Barrel`, `Tonel`, `Cask` o `identifier: "barrel"`) de 40 galones (excluyendo barriles de pólvora, aceite, cerveza o vino).
  - En *Cargar desde los inventarios*, cada recipiente de agua permite elegir si trae **Agua limpia** o **Agua sucia** (sin hervir).
  - En la ventana de **Campamento**, se muestra la reserva actual de agua potable y sin hervir junto con la capacidad total de recipientes del grupo, un aviso automático cuando *Purificar comida y bebida* o hervir la limpiará al resolver, y el botón **«Llenar barril»** para que jugadores o DM añadan agua limpia o sucia a la reserva.
- **README**: el paso de instalación ya no nombra un zip viejo (`expedicion-chult-v1.14.1.zip`); dice el zip de la versión más reciente.
- **Manual → Historial de actualizaciones**: añadidas la 1.17.3 (iconos nuevos) y esta 1.17.4.

## 1.17.3

- **Iconos**: nuevos iconos para la poción del Vigía (normal), la Reconstituyente (menor), las sales de rehidratación, los polvos secantes y el tónico de jengibre.

## 1.17.2

- **Generador de encuentros y tablas oficiales de ToA**: resuelto el formato `@embed[JournalEntry.toaAppBRandomEnc.JournalEntryPage....]` con `name` vacío que usan las tablas oficiales de *Tomb of Annihilation* (*Rivers*, *Beach*, *Mountains*, *Ruins*, *Wasteland* y *Jungle*). Ahora el Generador muestra el nombre real en lugar del `@embed` crudo y clasifica correctamente los **Alijos** (`yQOuZPU1fJFsHsU6`) y encuentros de exploración.
- **Subtablas oficiales en tablas, tarjetas y manual**: añadidas **Exploradores muertos** y **Plantas raras** a las tablas propias de jungla (`1–100`), enlaces directos a las subtablas oficiales (`toaAppBExplorers`, `dmgRanEncDeadExp`, `toaStatueofUbtao`, `toaRarePlants000`, `dmgTreasureDrops`) en las tarjetas de encuentro, y sección *Subtablas de encuentros* incrustada en el manual.
- **Tirada automática de subtablas en español (`scripts/data/subtables.mjs`)**: al salir *Exploradores*, *Exploradores muertos*, *Estatua de Ubtao* o *Plantas raras* (tanto en tablas del módulo como en las oficiales), la tarjeta del DM tira automáticamente la subtabla correspondiente en español (incluyendo *Botín / Treasure Drops* y cantidades) sin salir del chat.
- **Alijos y reconstrucción de tablas (`TABLES_VERSION = 4`)**: añadidos *Torniquete* y *Férula* al alijo de kit de sanador, y las variantes *Superiores* de *Heridas Graves* al botín extra de Picadora de carne; los mundos existentes regeneran automáticamente sus tablas al actualizar.
- **Compatibilidad Foundry v14**: eliminados los avisos de deprecación de `TableResult#documentCollection` y `TableResult#text` al listar tablas en el Generador de encuentros.

## 1.17.1

- **Tarjeta de salvaciones**: la ventaja dice de dónde sale: «con ventaja (tratada en la clínica)» o «con ventaja (cuidados de anoche)».
- **Tratamiento perdido**: si al amanecer se pierde un tratamiento que aún valía porque no hubo descanso largo, el diario dice quién lo pierde y de qué enfermedad.
- **Preparar pociones**: con remedios disponibles, el selector los separa en su grupo, *Remedios para el grupo*, debajo de las pociones.
- Comprobado en la documentación de dnd5e que el +1d4 del remedio entra en la salvación como parte extra de la tirada, igual que el bonificador del kit en Heridas Graves.

## 1.17.0

- **El tratamiento de la clínica caduca**: vale para la salvación de la mañana siguiente (el día en que se trata y el siguiente). Al amanecer sin descanso largo, como no hay salvación, se pierde; con descanso se queda para esa salvación, que lo gasta. Un tratamiento de hace más de un día ya no da ventaja aunque siga la bandera. El remedio no caduca: espera a la próxima salvación. Heridas Graves vuelve a ofrecer «Tratar» cuando caduca.
- **Herramientas → Cuidados de los enfermos** (DM, sólo si alguien está enfermo): una tabla con cada enfermedad del grupo para corregir a mano la fase (sin dar agotamiento; «Curada» la quita), si está tratada y si lleva remedio. Queda en el diario.
- **Pruebas**: `tests/care-tools.test.mjs`.

## 1.16.0

- **Remedios para las enfermedades del libro**: tónico de jengibre (mal de los temblores), gárgaras de sal y vinagre (sanguijuelas de la garganta) e infusión de loto azul (fiebre de la bruma azul). Igual que los de la selva: +1d4 a la próxima salvación de esa enfermedad, se pueden dar a otro y la salvación los gasta. Ya son nueve: están en el compendio (18 objetos), en el *Botiquín del explorador* y en *Suministros* de Heridas Graves.
- **Preparar remedios sin Heridas Graves**: si no está la clínica de Heridas Graves (3.9+), la actividad *Preparar pociones* ofrece además el remedio de cada enfermedad que tenga alguien del grupo. Cuenta como una poción menor: CD 12, ventaja con 1 hierba medicinal (que se gasta), y el remedio va al inventario apilado con los que ya haya. Con Heridas Graves no salen aquí: se fabrican en su clínica. Si el enfermo se cura antes de tirar, la elección vuelve a la poción por defecto.
- Guía de actividades, manual y README al día. **Pruebas**: `tests/brew-remedies.test.mjs`.

## 1.15.1

- **Remedios sin Heridas Graves**: los seis remedios de la selva están en el compendio *Objetos y pociones* (con `_id` fijo) y el resultado 15 de los alijos, *Botiquín del explorador*, trae uno al azar, anunciado por su nombre. Las tablas del mundo se rehacen solas (versión 3). El diagnóstico avisa si el compendio aún es el de antes, con sólo las pociones.
- **Dar un remedio a otro**: al usarlo desde la hoja con un único objetivo del grupo marcado, se lo da a él (la tarjeta dice quién se lo da a quién). Con Heridas Graves 3.9.1, botón **Dar remedio (n)** en la pestaña *Enfermedades*. La bandera la pone el DM, así que el paciente puede ser de otro jugador; el objeto sólo se gasta si se aplica.
- **HUD**: la enfermedad tratada en la clínica o con remedio tomado sale en verde, y el tooltip dice «tratada: ventaja» o «remedio: +1d4».
- **Diagnóstico**: la fila de Heridas Graves dice si las enfermedades van a su clínica o si hace falta actualizarlo a la 3.9.
- **Pruebas**: `tests/disease-care-polish.test.mjs`; el diagnóstico de `run-tests.mjs` espera 15 objetos.

## 1.15.0

- **Enfermedades en la clínica de Heridas Graves** (`scripts/disease-care.mjs`, `scripts/hg-bridge.mjs` nuevos): con Heridas Graves 3.9 o posterior, Expedición se registra como proveedor de afecciones. Sigue llevando el contagio, las fases, las CD y las salvaciones; la clínica hace de médico. Ningún módulo depende del otro: sin HG (o con una versión anterior) todo funciona como en la 1.14.
  - **Pestaña Enfermedades**: cada enfermo con su enfermedad, fase, CD y desde qué día.
  - **Tratar** por paciente y enfermedad, una vez hasta su próxima salvación: Medicina del sanador contra la CD, con el kit, los Anteojos del sanitario y la inspiración. Supera: ventaja en la próxima salvación de esa enfermedad (`treated.<enfermedad>`). Por 10 o más: además baja una fase en el acto (de la 1, se cura; las fases fijas y las enfermedades del libro se quedan en ventaja). Falla por 5 o más: se pierde la carga del kit.
  - **Cuidar enfermos** con HG: no hay tirada de grupo; abre la pestaña Enfermedades con el primer enfermo. La fila del campamento muestra cuántos enfermos hay y un botón para abrir la clínica.
  - **Historial del paciente** en HG: contagios, aparición del paludismo, recaídas, cambios de fase y curas.
- **Remedios de la selva** (`scripts/data/remedies.mjs`): corteza amarga (paludismo), sales de rehidratación (disentería), polvos secantes (pie de pantano), inhalación de hierbas (podredumbre fúngica), ungüento de pústulas (viruela de mosca) y colirio de la selva (ceguera). Se fabrican en *Suministros* de HG con el kit de herbolario. «Usar» desde la hoja da **+1d4** a la próxima salvación de esa enfermedad (`remedy.<enfermedad>`); sin la enfermedad, o con uno ya tomado, avisa y no se gasta.
- La tarjeta de salvaciones de la mañana dice «+1d4 del remedio» y la ventaja del tratamiento. La salvación gasta tratamiento y remedio; curarse también.
- Manual (Enfermedades e Historial), README y guía de actividades al día. **Pruebas**: `tests/disease-hg.test.mjs`.

## 1.14.1

- **Cuidar enfermos** (actividad del campamento, `nurseSick`): sólo aparece si alguien del grupo está enfermo. Medicina contra la CD de la enfermedad más grave del grupo; si sale, a la mañana siguiente todos los enfermos tiran sus salvaciones de enfermedad con ventaja (también las del libro). Texto en la guía de actividades y en la tarjeta del resultado.
- **Curar con magia** (`onCureSpell`): al lanzar restablecimiento menor, imposición de manos, sanar o curar enfermedad (por identificador o nombre, en español o inglés), el DM recibe una tarjeta con un botón por enfermedad de los objetivos —o del grupo si no hay objetivos—. Restablecimiento menor e imposición de manos curan una (la tarjeta se cierra al usarla); sanar, todas las de un personaje. También quitan el paludismo que aún incuba.
- **Sin PG en el descanso largo**: el mal de los temblores (regla del libro, que hasta ahora había que aplicar a mano) y el paludismo desde la fase 3 deshacen los PG que daría el descanso largo, con aviso en el chat. Se mira antes y después del descanso, así que funciona también con Rest Recovery.
- **Tarjeta de salvaciones**: en las de la selva dice a qué fase pasa cada uno (*Fase 2 → 1*, *Curado*) en vez de «mejora / sigue enfermo».
- **Botón «Exponer»**: al usarlo se sustituye por *Salvación pedida: …*.
- **HUD del DM**: reloj de arena en quien incuba paludismo, con el día en que aparecerán los síntomas (el jugador no lo ve).
- Manual (cuidados y curas) y README al día. **Pruebas**: `tests/diseases-care.test.mjs`.

## 1.14.0

- **Enfermedades de la selva** (`scripts/data/diseases.mjs` nuevo, `scripts/diseases.mjs`): seis más, inspiradas en Pathfinder 2e y adaptadas a 5e con textos propios — **paludismo** (CD 12), **disentería** (11), **pie de pantano** (10), **podredumbre fúngica** (13), **viruela de mosca** (11) y **ceguera de la jungla** (12).
  - **Por fases**: quien falla el contagio entra en la fase 1; cada mañana con descanso largo repite la salvación (supera: −1 fase, −2 si por 5 o más; falla: +1, +2 si por 5 o más). Fase 0: curado. Tope 4, sin muerte. Al entrar en algunas fases, +1 de agotamiento; desde la fase 3 el descanso no lo quita.
  - **Paludismo**: incuba 1d4+2 días sin síntomas (aviso sólo al DM) y quien llega a la fase 3 recae una vez 2d6 días después de curarse. **Ceguera**: en la fase 4 ya no baja con salvaciones.
  - **Contagios del viaje**: paludismo al amanecer sin ungüento en pantano, río, lago o costa; disentería por agua sin hervir en pantano o río; pie de pantano el segundo día seguido mojado a pie; podredumbre fúngica al acampar en ruinas; y en la tarjeta del DM de los encuentros que contagian (estirges, insectos gigantes, hongos, cocodrilos y ranas gigantes, zombis… y la bruma loca), el botón **Exponer: …** pide la salvación a todo el grupo, una vez por encuentro.
  - **Efectos**: las desventajas van como flags de Midi-QOL; sin Midi las pone el módulo (`scripts/compat.mjs`, ahora para todas las enfermedades: pruebas, habilidades, salvaciones y ataques). Velocidad con cambios del efecto y cegado como estado.
  - **Reglas de la expedición**: un interruptor por enfermedad (el preajuste oficial las apaga) y su CD editable.
  - HUD con icono y fase, herramientas del DM que guardan la fase, manual (tabla nueva en *Salvaciones y enfermedades*) y README.
- **Pruebas**: `tests/diseases.test.mjs` (fases, incubación, recaída, ceguera fija, contagios, interruptores, botón de encuentro, desventajas sin Midi).

## 1.13.1

- **Las pociones de expedición se beben también desde la hoja** (`scripts/data/potions.mjs`, `scripts/provisions.mjs`): traen una actividad «Usar» y, al usarla desde la hoja o un HUD, el módulo la bebe igual que los botones de Marcha y Campamento (efecto de 8 h, tarjeta y diario). Antes no tenían actividad y desde la hoja no hacían nada. Las que ya estén en los inventarios siguen funcionando con los botones; las nuevas (alijos, botín extra, alquimia, compendio) ya traen la actividad.
- **Una poción ya no se pierde si no es momento**: se gastaba antes de comprobar la fase y, de noche o sin expedición, desaparecía sin efecto. Ahora primero se aplica y, sólo si sale bien, se gasta.
- **Las pociones duran su turno, como dice el manual** («toda la jornada de marcha o el turno completo de campamento»): lo bebido en la marcha vale hasta acampar y lo bebido en el campamento, durante el campamento y la guardia (`activePotions`, en `scripts/data/potions.mjs`, lo usan las tiradas de actividad, la orientación, los vigías y las ventanas). Antes todas duraban hasta el amanecer, así que una Poción del vigía bebida de día cubría también la guardia de la noche, y la superior del explorador bebida en marcha seguía dando +1d8 en el campamento.
- **Poción del vigía (normal y superior) de noche**: anula también el −5 de la noche en la guardia, como dice su descripción; antes sólo anulaba el de niebla y ritmo rápido.
- **El «Paquete de explorador» no cuenta como poción**: el reconocimiento por nombre sólo vale para consumibles de tipo poción (o con la marca del módulo), así que ni el paquete ni un «Mapa del explorador» aparecen entre las pociones.
- **Compendio «Objetos y pociones»**: el paquete trae ya su base de datos (vacía; el DM responsable la llena al entrar). En la 1.13.0 estaba declarado sin su carpeta. El compendio del manual ya no lleva el archivo `LOCK` que deja Foundry abierto.
- **Documentación**: CHANGELOG con la 1.13.0 y el título en su sitio; README (zip de instalación y una línea cortada en *Novedades*); historial del manual.
- **Pruebas**: vuelven `tests/cache-hook.test.mjs` (aviso de alijos para Armas Ampliadas, ahora con el botín extra 1d10 y sus pociones) y `tests/pack-lock.test.mjs` (compendios sin pisarse con otros módulos), y se añade `tests/potions.test.mjs`. `node tests/run-tests.mjs` las ejecuta todas.

## 1.13.0

- **Generador de encuentros con filtro** (`scripts/apps/encounter-gen.mjs`): nuevo botón en la cabecera del panel de viaje (disponible incluso antes de empezar el día) para filtrar por *Todos*, *Batalla*, *Alijo* o *Social / Peligro*, escoger un encuentro concreto o aleatorio, abrir alijos directos y lanzar encuentros de prueba o adicionales.

## 1.12.1
- **Integración ampliada con Heridas Graves (`scripts/camp.mjs`, `scripts/apps/camp-app.mjs`)**: al elegir *Atender heridos*, el campamento muestra cuántas heridas activas tiene el grupo y, al confirmar o abrir el botiquín, enfoca directamente la clínica en el primer compañero herido.

## 1.12.0
- **Aviso de guardias vacías en Campamento**: si queda algún turno de guardia sin vigías antes de resolver la noche, la ventana muestra una advertencia clara.
- **Estado de vigilancia y sigilo en Marcha de hoy**: nueva barra en la cabecera con el umbral de encuentros actual (16/18 o +2 con *Pasar sin rastro*) y la Percepción pasiva efectiva del mejor vigía.
- **Alquimia avanzada modular (`campBrewTier2`, activada por defecto)**: quienes tengan competencia con *Útiles de herbolario* o *Suministros de alquimista* y al menos 2 hierbas medicinales pueden destilar pociones de **tier 2 (Normal)** a CD 15.
- **Documentación y pruebas**: `README.md` actualizado a v1.12.0, página de historial en el manual interno puesta al día y nueva suite de pruebas automáticas en `tests/run-tests.mjs`.

## 1.11.0
- **Manuales y diario de reglas renovados**: actualización visual unificada (`.exp-man-hero`, `.exp-man-table`, `.exp-man-callout`) en las 22 páginas de `journal/reglas-de-viaje-chult-v3.json` y en el compendio `expedicion-chult.manual`, incluyendo página de *Historial de actualizaciones* dentro del propio manual.
- **Vista previa de orientación modular (`navPreview`, activada por defecto)**: el panel del DM muestra bajo el orientador la CD estimada, la reducción del cartógrafo, el aviso de tormenta y la ventaja por hexágono revisitado (desactivable en *Reglas de la expedición* y apagada en el preajuste oficial).
- **Alquimia de campamento modular (`campBrew`, activada por defecto)**: nueva actividad *Destilar poción menor* (Naturaleza o Medicina CD 12, con ventaja usando 1 hierba medicinal) para preparar una poción menor de Explorador, Vigía o Reconstituyente.
- **Diagnóstico del compendio de objetos (`objetos`)**: la ventana de diagnóstico comprueba que `expedicion-chult.objetos` contenga las 9 pociones de expedición y permite repararlo con un clic (`syncItemsPack`).
- **Correcciones y pulido**: corregida la importación de `needsFor` en la ventana del campamento, añadido el bono de *Poción del explorador* al resultado y tarjeta de orientación, y añadidos estilos CSS específicos para la vista previa, chips de campamento y selector de alquimia.

## 1.10.0
- **Pociones de expedición (8 h / turno)**: nuevas pociones del **Explorador**, **Vigía** y **Reconstituyente** en 3 tiers (Común, Poco común y Rara), con aparición en alijos y botín extra y botones rápidos en Marcha y Campamento.
- **Cartógrafo mejorado**: escala con pericia en Supervivencia y competencia con útiles de cartógrafo (`-1` extra), y otorga ventaja en orientación al volver a hexágonos ya visitados.
- **Conjuros de viaje y campamento**: botones rápidos para **Pasar sin rastro** en Marcha (`+2` al umbral de encuentros) y **Pequeña choza de Leomund** / **Alarma** en Campamento.
- **Pulido visual**: etiquetas de bonos activos en cada fila antes de tirar y aviso de comida fresca sobrante antes de cerrar el campamento.

## 1.9.0

- **Tiradas durante la marcha (`scripts/apps/march-app.mjs`, `scripts/camp.mjs`, `scripts/apps/panel.mjs`)**: al empezar el día (`PHASE.TRAVEL`), la ventana *Marcha de hoy* (accesible también desde el panel de viaje) muestra el botón **Tirar** y el resultado directamente en el momento, además del botón **Tirar por los ausentes** para el DM. *Campamento* muestra un resumen previo de lo ya conseguido durante el día y conserva la línea de marcha sólo como respaldo si alguien olvidó tirar.
- **Ayuda modular en actividades de día (`scripts/day.mjs`, `scripts/data/rules.mjs`, `scripts/apps/rules-app.mjs`)**: nuevo rol único **Ayuda: …** para apoyar a quien forrajea, caza, busca agua, alijos o hierbas, con selector modular de dado escalable en *Reglas de la expedición* (`total`: `+2→1d4…+8→1d10`; `profMod`: sólo competentes por modificador; `legacy`: `1d6` o `1d6 + BC`; `fixed`: `1d6`), sin vigilar y con cansancio nocturno configurable.
- **Potenciar característica y vigías (`scripts/provisions.mjs`, `scripts/march.mjs`, `scripts/encounters.mjs`)**: quienes tengan *Potenciar característica* (*Enhance Ability*) preparado pueden lanzarlo desde *Marcha de hoy* (gastando un espacio de nivel 2+) para anular la desventaja de marcha de un compañero; y las tarjetas de encuentro de día avisan si nadie eligió *Vigila*.

## 1.8.2

- **El manual se pone al día sin pisarse con otros módulos** (`scripts/pack-lock.mjs` nuevo): al cargar, varios módulos abren y cierran sus compendios a la vez reescribiendo el mismo ajuste del mundo, y uno podía volver a bloquear el compendio de otro a mitad del trabajo. Ahora esas escrituras van en una cola común y, si otro módulo lo bloquea igualmente, se abre otra vez y se reintenta.
- Prueba: `node tests/pack-lock.test.mjs`.

## 1.8.1

- **Aviso al abrir un alijo** (`expedicion-chult.cacheOpened`): al terminar «Abrir alijo» —del campamento o del encuentro «Alijo abandonado»— y después de la tarjeta del resultado, el cliente del DM avisa a otros módulos con la tirada, la picadora, quién se quedó el alijo, la zona, el terreno y el día. Las tablas y el reparto no cambian.
- **Armas y Armaduras Ampliadas** (1.59.0 o posterior) lo usa para añadir hallazgos de su arsenal a los alijos. README y manual al día.
- Primera prueba automática del módulo: `node tests/cache-hook.test.mjs`.

## 1.8.0

- **Dotes y rasgos del campamento** (se reconocen en la hoja por su nombre; ajuste para apagarlo):
  - **Chef** y **Ambrosía**: actividad de noche «Cocinar golosinas» / «Preparar ambrosía dichosa» (una hora, sin tirada) y otra tanda sola al terminar el descanso largo. Las golosinas van al inventario como consumibles (acción adicional, PG temporales; la ambrosía da además inmunidad a Asustado, que se va con los PG) y se estropean solas: las de la noche al amanecer, las del alba al acampar.
  - **Comida del descanso corto**: al descansar corto desde la hoja, tarjeta con los comensales: +1d8 PG (Ambrosía: +1d8 + Sab/Car) a quien gastó Dados de Golpe, hasta 4 + BC. La Ambrosía tiene el botón **Canalizar Divinidad**: +2 × nivel de clérigo a cada comensal y cura sus enfermedades del módulo.
  - **Mantenimiento** del constructo: línea propia en el campamento (no ocupa la actividad) con quién lo hace (competente con herramientas de herrero, carpintero u hojalatero). Al amanecer, con descanso largo, paga 5 po de su bolsa; sin mantenimiento no recupera Dados de Golpe ni agotamiento y sube una fase de **desgaste** con su efecto (CA, velocidad, desventajas). En la fase 6, aviso sólo al DM.
- Guía de actividades y manual (página nueva «Dotes y rasgos del campamento»).

## 1.7.0

- **Cansancio de noche**: quien recoge algo de día (forrajear, cazar, agua, alijos, hierbas) hace su actividad del campamento **con desventaja**. Orientar, ayudar, cartografiar, vigilar o nada no cansan. Ya **se puede repetir** de noche la actividad del día (cansado).
- **Cartógrafo de hoy**: «Cartografía» baja la CD de orientación **del mismo día** en 2, y además en su bonificador de competencia si es competente en Supervivencia (antes ayudaba al día siguiente). La tarjeta de orientación lo dice.
- **Tarjetas de actividad**: cada tirada de actividad, de día y de noche, saca una tarjeta en el chat para todos con la tirada contra la CD, lo conseguido (o el alijo) y el motivo de la desventaja.
- **Bayas del bien (alternativa)**, actividad del campamento para quien tenga el conjuro preparado y un espacio: Naturaleza o Supervivencia contra la CD de forrajear para encontrar bayas frescas. Éxito: lanza el conjuro (su espacio más bajo) y salen 10 bayas. Fallo: no gasta nada. **1 natural**: lanza el conjuro sobre «bayas» malas que no alimentan, y el DM recibe en secreto qué son (1d2): venenosas (CON CD 11 o envenenado 1 hora) o fruta del mono danzarín (CON CD 14 o baila 1 minuto). Es regla añadida: se apaga en Reglas de la expedición.
- **Explorar los alrededores**: con competencia en la habilidad con la que buscó, el 1d20 del alijo va con ventaja.
- **¿Qué hace cada actividad?**: desplegable en las ventanas de la marcha y del campamento con la tirada, la CD de hoy, lo que se consigue y las notas (cansancio, una persona por actividad, comida fresca), para los jugadores.
- Manual al día.

## 1.6.0

- **Ventana «Marcha de hoy»**: como la del campamento, pero de día. Se abre a todos en cada amanecer (y con el botón del panel); cada jugador elige qué hace su personaje mientras caminan, el DM por los PNJ y los ausentes. «Empezar el día» cierra las elecciones; quien no elija, vigila.
- **Actividades de la marcha nuevas**: Caza al paso, Busca agua, Busca alijos y Recoge hierbas (Heridas Graves), además de forrajear. Vigilar y Nada pueden hacerlo varios; lo demás, **una persona cada una** (sale ocupado para los demás con su nombre). Las de recoger se tiran al acampar, **con desventaja si viajaron y sin ella si se quedaron**, y no se pueden repetir esa noche. Con ritmo rápido no hay.
- **Quién participa** («Hace actividades» en «El grupo»): por defecto las bestias del grupo (monturas, dinosaurios) no tienen roles, actividades ni guardias; un clic lo cambia para cualquiera.
- **Pienso** en la reserva: los animales comen pienso según su tamaño; si falta, comen comida normal, el doble. Al cargar desde los inventarios se reconoce «pienso», «forraje», «feed» y «fodder».
- **Motivo de la desventaja**: las tiradas del campamento y sus resultados dicen por qué van con desventaja (tormenta, en marcha o la hoja: cansancio u otra condición).

## 1.5.0

- **Plan del día con sentido.** Los roles de la marcha son Vigila, **Ayuda al orientador**, **Forrajea**, Cartografía y Nada («Rastrea», que no hacía nada, desaparece).
  - **Ayuda al orientador**: suma 1d6 a la orientación, más su bonificador de competencia si es competente en Supervivencia. Si ayudan varios, sólo cuenta el que más suma. La tarjeta de orientación lo dice.
  - **Forrajeo en marcha**: quien tenga «Forrajea» tira además en el campamento Supervivencia **con desventaja** (no a ritmo rápido ni el día en el sitio) y gana lo mismo que forrajear; luego puede hacer otra actividad, pero no volver a forrajear. El DM la tira por los ausentes.
- **Quedarse hoy**: visto el clima, y hasta dar el primer paso, el panel ofrece quedarse; el día pasa a ser un día en el sitio y, si la orientación ya había fallado, no cuenta.
- **Comida fresca**: lo cazado, pescado o forrajeado se come esa noche (antes que la reserva) y lo que sobra se estropea; el agua sí se guarda. La cena lo dice.
- **Magia del campamento**: los conjuros de agua y comida que el personaje conoce pero no tiene preparados salen con el aviso «No preparado: prepáralo en la hoja», y se reconocen más nombres de Crear o destruir agua.
- Las tres reglas nuevas son reglas añadidas: se apagan en Reglas de la expedición (el preajuste oficial las apaga).

## 1.4.0

- **Ungüento e incienso repelente**, por separado (regla de la casa):
  - La reserva tiene **Ungüento** (aplicaciones) e **Incienso** (bloques). Al cargar desde los inventarios, un frasco de ungüento son **20 aplicaciones** (o las que le queden si el objeto lleva usos) y cada bloque de incienso, 1. Los alijos de repelente dan frascos de 20.
  - **Al empezar el día**, la ventana «Ungüento repelente» pregunta quién se lo pone (en automático se lo ponen los que alcance). Gasta 1 aplicación por personaje y pone el efecto «Ungüento repelente».
  - **Al acampar**, el DM marca «Encender un bloque de incienso esta noche». Un bloque cubre todo el campamento y pone el efecto «Incienso repelente»; la cena lo dice.
  - **Al amanecer**, tira contra el mal de los temblores quien no lleve el ungüento. **Sin incienso no hay descanso largo** (ni las salvaciones de curación que van con él); la tarjeta del alba lo avisa. Se puede apagar en los ajustes.
  - Los efectos no salen en el token y se quitan solos al amanecer.
- Manual (página nueva «Ungüento e incienso repelente») y reglas de viaje al día.

## 1.3.1

- El panel, el campamento y el diagnóstico ya no pasan del alto de la pantalla: si no cabe todo, sale la barra para subir y bajar.
- La bienvenida de la primera vez sale encima del panel, no detrás.

## 1.3.0

- **Más claro de usar.** Una línea de guía bajo la cabecera del panel dice siempre qué toca ahora; el **?** abre la página del manual de ese momento; todos los botones (también los de las tarjetas del chat y el campamento) explican lo que hacen al pasar el ratón. La primera vez, una bienvenida para el DM.
- **Diagnóstico de la expedición** (Herramientas y ajustes del módulo): comprueba la aventura, el mapa, el grupo principal y su token, los miembros, el orientador, la reserva de hoy, las tablas, el compendio, Rest Recovery y si hay una acción atascada, y arregla con un clic lo que se puede (poner el token en Puerto Nyanzaru, marcar el grupo principal, crear tablas, rellenar el compendio, pausar Rest Recovery, soltar la acción).
- **Destino y ruta**: elige un lugar del mapa o un hexágono; el panel dice cuántos hexágonos y días faltan y resalta la flecha del camino (por tierra, sin cruzar el mar; en canoa, por el agua). **Avanzar por la ruta** mueve solo y se para con un encuentro, al llegar o al acabarse los hexágonos. Tarjeta de llegada.
- **Lugares del mapa**: al entrar en un hexágono con una nota del mapa, el DM recibe su tarjeta con el enlace.
- **Rastro** del camino de cada día dibujado en el mapa de Chult (sólo el DM, todos o nadie).
- **Deshacer el último hexágono.**
- **Encuentros**: distancia según el terreno (tabla de la DMG) en la tarjeta, y **Colocar criaturas**: lee los actores que enlaza la página del apéndice B, tira cuántas, y las pone ocultas alrededor del centro de la escena del combate (usa el actor del mundo o lo importa una vez a «Expedición: criaturas»).
- **Textos para leer** nuevos al amanecer, al final de la marcha, perdidos y en la cena, según la zona (jungla, jungla profunda, ríos y lagos, costa, pantano, montaña, terreno abierto, ruinas); el mismo todo el día y nunca dos días seguidos. En español y en inglés.
- **Resumen de la expedición**: cifras de cada día (hexágonos, encuentros, comida, agua, lluvia, magia, cansancio, enfermedades, alijos, días perdidos), tarjeta para el DM y una página en el diario que se pone al día cada amanecer.
- Crear o destruir agua lanzado para **destruir** ya no suma agua.
- La orientación secreta tiene en cuenta también las ventajas y desventajas de Midi-QOL en la hoja.

## 1.2.0

- **El día automático ya no se queda parado.** Si el amanecer se corta (un error, una recarga, un dado 3D que no termina), el botón pasa a «Terminar el amanecer» y lo acaba entero; antes iba de paso en paso. La orientación secreta la tira el DM sin pasar por la tirada de dnd5e: nada en el chat y ningún aviso de otros módulos que la detenga (con la Supervivencia del orientador, sus bonos con dados y sus desventajas). Las animaciones de dados tienen un máximo de 10 s, la tirada del jugador de 90 s, y una acción atascada se puede soltar desde el panel.
- **Editor de días**: clic en el día del panel para retroceder o avanzar; la Maldición de la Muerte de cada personaje queda en −1 por día. Con calendario, puede mover también la fecha.
- **El grupo: necesidades y protecciones**, leídas de cada hoja: constructos y no muertos (también por raza), forjados, autognomos, renacidos, anillo de sustento, amuleto de salud, Salud divina, Pureza de cuerpo, inmunidad al cansancio y resistencia al fuego. Comer y beber van por separado. El DM lo corrige con un clic.
- **Magia y objetos de supervivencia**: Crear o destruir agua (10 gal por nivel), Crear comida y agua, Bayas del bien, Purificar comida y bebida, jarra de agua infinita y jarra alquímica; desde la ventana del campamento o desde la hoja. La comida mágica se come primero y lo que sobra se estropea.
- **Rest Recovery**: aviso y pausa de su comida y agua mientras dura la expedición (se devuelve igual).
- **Inventarios**: «Cargar desde los inventarios» enseña cada objeto con su conversión y se carga lo marcado (raciones = días, comida y bebida de dnd5e 6.1 por peso, odres, jarras y barriles de agua). Nuevo «Devolver a los inventarios».
- **Herramientas**: cancelar el día de hoy, borrar el historial por partes, deshacer con una copia de seguridad y quitar del grupo a los miembros que ya no existen.
- **Compendio «Manual y reglas»** con el manual del módulo y el journal de reglas v3.
- Foundry 14: modos de mensaje nuevos sin avisos de obsoleto.

## 1.1.1

- Sin iconos junto al token: se quita el botón de la expedición del HUD del token del grupo (el panel se abre desde el panel de Chult, el calendario, la macro o el atajo).
- La macro «Open Adventure Tracker» de la aventura también abre la Expedición cuando está activado «Sustituir el Rastreador de Aventuras».

## 1.1.0

- HUD de Chult: zona, clima completo, día y fase, reserva con los días que da, y el grupo con su cansancio, enfermedades y heridas graves. Las CD de la zona y el objetivo de encuentro, solo para el DM. Ajuste para lo que ven los jugadores.
- Perdidos: los jugadores ya no ven el terreno ni la amenaza del hexágono real en el panel de la aventura.
- Dice So Nice: dados temáticos por tipo de tirada y los del clima a la vista de toda la mesa cuando su tarjeta es pública.
- Inspiración Heroica: las tiradas de la expedición ya no ofrecen «repetir desde el chat» (el resultado ya estaba aplicado y se gastaba la inspiración para nada).
- Gestas: un 20 natural en el campamento da inspiración (regla añadida que se apaga).
- Mal de los temblores: desventaja real también sin Midi-QOL (y con Automated Conditions 5e).
- Corregido: explorar por un personaje ausente que encontraba un alijo no lo anunciaba al DM.
- Journal de reglas: secciones «El HUD de Chult» y «Con otros módulos».

## 1.0.0

Primera versión completa.

- Panel del DM con un botón por fase: Empezar el día → brújula → Final del viaje → Resolver campamento → Amanecer, con corrección manual de todo.
- Clima con temperatura (húmedo, muy caluroso, calor abrasador) y niebla matinal; tarjeta con el texto para leer y sus efectos.
- Zonas con su CD: jungla costera, jungla y jungla profunda según la distancia a la costa, y el resto de terrenos de la aventura.
- Orientación secreta, grupo perdido con el d6 secreto, canoas, ritmo rápido y lento, cartógrafo.
- Encuentros de mañana, tarde y noche con quién los detecta, el turno de guardia, ruido de los cazadores y anti-saturación; tablas nuevas de jungla costera, jungla y jungla profunda.
- Ventana de campamento para los jugadores: cazar, pescar, forrajear, buscar agua, montar campamento, explorar, hierbas y atender heridos (con Heridas Graves).
- Reserva de agua y comida del grupo, recolectores de lluvia, hervir el agua, reparto y salvaciones que aplican el cansancio solo al fallar.
- Mal de los temblores, sanguijuelas de la garganta y fiebre de la bruma azul como efectos en la ficha (con Midi-QOL, desventajas reales).
- Alijos con objetos de Heridas Graves, de la aventura y del SRD.
- Modo picadora de carne.
- Diario de la expedición automático.
- Ventana «Reglas de la expedición» con el preajuste «Solo reglas oficiales».
- Journal de reglas v2 (22 páginas).
- Corregido: el encuentro nocturno se tira dentro de «Resolver campamento» (antes salía de un gancho y podía llegar después de la tarjeta de la cena o perderse si el DM recargaba).
