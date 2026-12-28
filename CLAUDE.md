# Expedición por Chult (`expedicion-chult`)

Guía interna para mantener el módulo en Foundry VTT v14 + `dnd5e` 6.x sin romper reglas caseras, migraciones ni la integración con *Armería y Botica Ampliadas* (`armas-ampliadas`) y *Heridas Graves* (`heridas-graves`).

## 0. Antes de empezar
- **El usuario escribe en español; responde en español.** La mesa juega *Tomb of Annihilation* (reglas de 2014) con Foundry 14 **en inglés** y `dnd5e` 6.1.x: lo que ve el usuario son los textos de `lang/en.json`.
- **Ecosistema:** este módulo, *Armería y Botica Ampliadas* (`armas-ampliadas`) y *Heridas Graves* (`heridas-graves`). Cada uno tiene su `CLAUDE.md`; el de Armería explica el flujo común (importar versiones del usuario, commits, push y zips) con más detalle.
- **Una sola fuente por texto:** no crees resúmenes ni copias de descripciones para listas o tooltips, y no vuelvas a traducir lo que ya tiene inglés: se revisa. Auditoría de los tres repos: `node armas-ampliadas/tools/i18n/audit-lang.mjs armas-ampliadas expedici-n-chult heridas-graves`. El manual (`scripts/data/manual-pages.mjs`) se queda en español por decisión del usuario: no traducirlo salvo que lo pida.
- **Vocabulario y traducciones:** términos de reglas del SRD 5.1 en [`docs/glosario-srd.md`](docs/glosario-srd.md) (igual en los tres repos); la guía de redacción es `docs/traduccion.md` del repo de Armería. `GEMINI.md` importa este archivo y el glosario: si cambias una regla, cámbiala aquí o en `docs/`, no en `GEMINI.md`.
- **Repo:** la carpeta y el repositorio se llaman `expedici-n-chult` (GitHub `WelpM8/expedici-n-chult`, **público**, rama `main`), pero el **id del módulo es `expedicion-chult`**. No hay releases ni tags. **Pregunta siempre antes de subir.**
- **Zip para el usuario:** `git archive --format=zip --prefix=expedicion-chult/ -o expedicion-chult-vX.Y.Z.zip HEAD` (el prefijo es el id, no el nombre del repo), y pasa las pruebas desde el zip descomprimido.
- **Cuando el usuario sube una versión suya:** impórtala, haz un commit solo con ella y después, aparte, tus arreglos con su propia subida de versión. Revisa el diff completo.

## 1. Arquitectura y reglas de seguridad
- **Identificador del módulo:** `expedicion-chult` (no cambiar nunca el `id`; los flags y ajustes viven bajo él).
- **Compatibilidad:** Foundry VTT 14, `dnd5e >= 6.0.0`, ES modules en `scripts/`.
- **Pruebas obligatorias antes de empaquetar:** ejecutar `node tests/run-tests.mjs`; debe terminar imprimiendo `TESTS_OK (…)`. Las pruebas sueltas de `tests/*.test.mjs` solo corren si están en la lista del bucle final de `run-tests.mjs` (búscala por `for (const f of [`): **añade ahí cada prueba nueva**.
- **Lint:** desde la carpeta que contiene los repos, `npx eslint expedici-n-chult/scripts expedici-n-chult/tests` (vigila `no-undef`).
- **Subir versión:** la misma versión en `module.json`, `scripts/constants.mjs` (`VERSION`), `scripts/update-notes.mjs` (entrada nueva arriba) y `CHANGELOG.md`. Este módulo no tiene `package.json`.
- **Actualizaciones visibles (`scripts/update-notes.mjs`):** mantenerlas breves y orientadas al DJ/jugadores (cambios de reglas, correcciones y compatibilidad).

## 1b. Lo que dura toda la expedición (desde la 1.51.0)
- **Dos estados:** `state` es el día y se reinicia al amanecer; `journey` (`scripts/journey.mjs`) guarda guía, ánimo, campamentos, marcas del mapa y momentos. Lo que deba sobrevivir a la noche va en `journey`. En `hexes` y `camps`, borrar es poner `null`.
- **CD:** algo nuevo que cambie una CD se añade a `DC_SOURCES` (`dcs.mjs`) o a `weatherMods`, nunca en una ventana: así lo ven igual la tirada, el Panel y el HUD. Refugio y fuego: `placeBonus`.
- **CD desde otro módulo:** `ExpedicionChult.registerDC(fn)`. *Transformaciones de Grim Hollow* la usa, y `detectNeeds` le pregunta el tipo de criatura con `api.creatureTypeOf`.
- **Guías:** datos en `data/guides.mjs`, textos en `EXP.Guides.<clave>` (es/en, todas las frases de `SAY`). En español hablan de «ustedes». Lo que cambia una cifra va en los campos sueltos (don), en `flaw` (deja de contar con lealtad 10) o en `legacy` (para siempre): se suma con `guideNumber`/`guideParts`, nunca a mano.
- **Vínculo:** `journey.bonds[clave]` (`guide-bond.mjs`), no `journey.guide`: sobrevive al despido. Favores en `guide-favors.mjs`; ventanas en `apps/guide-view.mjs`.
- **Lugares que conoce cada guía:** `data/guide-places.mjs` (`sure`, `heard`, `quiet`) y lo que dice en `EXP.Guides.<clave>.Places.<lugar>`, con su voz (lo de `quiet`, en tercera persona). Tiene que cuadrar con su `Secret`. **Es todo solo del DJ, a petición del usuario:** ni ficha de jugador, ni HUD, ni chat, y la etiqueta de la CD solo dice el nombre del guía (`guide-places.test.mjs`).
- **Mapas de Volo** (`data/volo-maps.mjs`): solo a sitios menores. `Errata` es solo del DJ y no puede ir en los datos del objeto (`volo-maps.test.mjs`).
- **Ramas y confianza:** `paths` en `data/guides.mjs`, textos en `EXP.Guides.<clave>.Paths.<rama>.<rango>`. Un campo nuevo se añade también a `numbersOf` (`guide-paths.test.mjs` lo exige). La rama elegida no se cambia: nada de botones para hacerlo.
- **Sorpresa de Azaka:** `ambush.mjs`; solo quita el estado que puso él (marca `ambush`).
- **Reacciones de una ficha** (`data/cast.mjs`): siempre con `useConditionText` (`ONLY`), o Midi-QOL las ofrece a cada golpe. Lo que tiene un final, con `rounds` y `until`.
- **Artus y los gigantes:** todo lo del rastro vive en `giants.mjs`; dentro de una acción del día se usa `launchEncounterNow`, no `launchManualEncounter` (que espera su turno y fallaría).
- **Nombres de encuentro:** para enseñarlos, `encounterName(draw.name)`; nunca `draw.name` a secas.
- **Al cargar un archivo no hay idiomas ni ajustes:** nada de `loc()` ni `getRules()` fuera de una función (`module-load.test.mjs`).
- **Terreno conocido:** `knownGround(s, key)`, nunca `visitedHexes.includes(...)` a secas (dormir en un sitio ya lo apunta).
- **Personajes con ficha:** `data/cast.mjs` (cifras) y `EXP.Cast.<clave>` (textos, es/en). Las cifras de un texto salen del bloque: `tests/cast.test.mjs` las recalcula. Su arte, en `assets/guides/` (retrato y token redondo de 512 px). Para un guía nuevo: `GUIDES`, `EXP.Guides`, sus lugares (`KNOWS`), su favor, el manual (cuatro tablas) y, si trae ficha, `CAST`. El compendio no lo ven los jugadores: dice lo que el guía calla.
- **Historia de Trece:** todo sale de una causa, el préstamo que firmó Candela. Nada de casualidades que lo expliquen, y cada cosa por descubrir lleva tres pistas o más (`Bio.Clues`). No traiciona al grupo: avisa antes.
- **Beatrix** dice «el saloon de mi padre» a propósito (`Bond`): es una pista, no un error. La placa abre el paso solo si toca la puerta.
- **Tarjetas de los guías:** `tools/cards` (ver su `LEEME.md`). Dicen el precio de `GUIDES` y nada de `Secret`; en español latino, con la voz de cada uno.
- **Hierbas, drogas y armas nuevas:** se añaden en Armas Ampliadas, con su guía `docs/anadir-contenido.md`; aquí salen solas.
- **Hierbas:** todas son del Herbolario de Armas Ampliadas; aquí no hay datos, ventana ni reglas de hierbas, y no se vuelven a copiar. Se buscan y se dan con `scripts/herbs.mjs` (`forageFinds`, `lootHerb`, `giveHerb`), sin `known` en todo lo que se recoge. La excepción son las «Hierbas medicinales de Chult» (`Camp.HerbItem`), material de Heridas Graves.
- **Solo para el DJ:** número de lealtad y de confianza, rastro de los gigantes, `Goal*`, `Secret`, `Cue` y el legado que aún no se ha ganado. `guide-bond.test.mjs` comprueba que no salgan en la ficha ni en el HUD de un jugador.
- **El grupo:** `members()` son los que viajan; `carriers()` incluye el cofre y es para mirar inventarios (`toa.mjs`).
- **Quién participa:** `participates(actor)` antes de enseñar o usar un papel, una actividad o una guardia (el estado guarda papeles viejos). Cómo viaja y si sale en el HUD: `company.mjs`.
- **Botones de opción invisibles** (`position: absolute; opacity: 0`): su etiqueta y su lista llevan `position: relative`, o la ventana se desplaza al enfocarlos.
- **Prueba de días enteros:** `tests/full-days.test.mjs` juega 90 días con las funciones reales; pásala tras tocar `day.mjs`, `camp.mjs` o `consume.mjs`.

## 1e. Posadas de Puerto Nyanzaru (`scripts/stay.mjs`, desde la 1.76.0)
- **La carta, los precios y los rumores salen de los diarios de la mesa** (`inn-journal.mjs`). Son de un suplemento de otro autor y este repo es público: no copies sus textos ni sus archivos aquí, tampoco en las pruebas (`tests/inns.test.mjs` usa un diario inventado).
- Qué hace cada cosa: `FARE` en `data/inns.mjs`, por su nombre; gana la primera que coincide, así que el orden importa. Su nombre y su historia (nuestra), en `Inn.Fare.<clave>`; lo que hace se escribe solo (`doesOf` en `stay.mjs`), nunca a mano. Algo nuevo lleva las dos cosas: `tests/inns.test.mjs` lo exige.
- **Un efecto por clase y día** (`slot`), y todo se pasa al amanecer (`innUntil`). Kaya es más cara a petición del usuario (`price: 2`): no lo bajes; el DJ lo cambia en la ventana.
- El mapa de la ciudad se reconoce por su nombre (`PORT_SCENE`).
- **Algo nuevo en la carta:** en `DEFS`, su apartado en `CATS`, `Name` y `Lore` en los dos idiomas y, si lo pone el módulo, su precio en `EXTRAS`. Para qué sirve (`tagsOf`) sale solo. La prueba avisa de lo que falte.
- **Alcohol:** las consecuencias son de Armería (`ArmasAmpliadas.drink`, `drinkingStatus`, `wakeUp`); aquí solo la CD, los niveles y la casa. Sangre de Amn es CD 22 fija y la más dura de todas, a petición del usuario; el Lagarto lo sirve más fuerte que Kaya. La prueba de los dos juntos está en Armería (`tests/inn-drinking.test.mjs`).
- **Tratamientos:** como mucho `SPA_MAX` al día (los `quick` no cuentan), para que nadie junte ocho bonos. `pack` junta varios; `together` anima en compañía.
- **Retos** (`contest`): su rival en `Inn.Rival.<clave>.<n>` y cómo acaba en `Inn.End.<clave>`, en los dos idiomas. El duelo de copas saca sus CD de la carta: no las escribas aparte, y la última copa es la Sangre de Amn.
- **El trato y los encargos** (`inn-regulars.mjs`): todo lo que haga ganar trato pasa por `visited` o `moveKnown`; lo que da cada uno se pregunta con `hasPerk`. Un encargo nuevo lleva `Name`, `Ask` (lo ven todos) y `Note` (solo el DJ), sin nombres del suplemento.
- **Los sucesos de la noche** (`Inn.Night`) le gustan al usuario como están.
- **Quien no come:** `needsProfile(actor)` antes de cobrarle o contarle una comida (`supperLb`).
- **Una tirada que lee el módulo** lleva `managedMessage()` (`compat.mjs`), o Inspiración Heroica ofrece repetirla donde ya no cuenta.
- **Un paso nuevo del amanecer** corre también en la ciudad. Si es solo de la selva, `paso.jungle = true`; si da algo cada mañana, mira `passing`.
- **Los pedidos van en fila** con `queued`, nunca con `exclusive`: falla si hay otra acción en marcha, y el objeto ya se habría gastado.
- Todo el dinero va en cobre y se cobra todo o nada (`charge`). La moral, solo con `innMood` y su tope.
- **Descansos y Rest Recovery** (`rest-guard.mjs`, el mismo archivo que en Transformaciones): un descanso largo se pide con `fullRest`, nunca con `actor.longRest` a secas (vuelve antes de guardar); lo que no se quita durmiendo se apunta con `holdRest`, no solo en `result.updateData`.
- Una noche pasa la fecha con `turnDay`, igual que el amanecer. Lo que escuche `newDay` y saque una tarjeta mira `passing`.
- La verdad de un rumor es solo del DJ.

## 1f. Puerto Nyanzaru de día (`scripts/city.mjs`, desde la 1.84.0)
- Cifras en `data/city.mjs`, textos en `EXP.City` (es/en, mismas claves). Lo que cambia algo pasa por `asGM` y `queued`, y cobra con `charge`/`earn` de `stay.mjs`. Se guarda en `journey.city`, cada cosa con su día.
- **Una tarjeta con tirada** lleva su `step`, `leg` o `end`: dos clics son dos tiradas y solo cuenta la primera.
- **Un suceso nuevo** (`EVENTS`): `Name`, `Read`, `Note` (solo el DJ) y, por opción, `Do`, `Win` y, si se tira, `Lose`. Lo que da se escribe solo (`outcome`).
- **La Mueca Torcida, el Nido de Devcka y el Cáliz Gris son del usuario** (`DIVES`). El repo es público: sus nombres sí, los textos de sus diarios no.
- **Nivel y Picadora:** toda CD, daño, rival u oro de la ciudad pasa por `city-scale.mjs` (`dcOf`, `damageOf`, `rivalOf`, `gainOf`, `lossOf`), nunca la cifra de los datos a pelo. Una tarjeta usa la suya (`d.sc`).
- **Carreras:** la casa nunca pierde (`city.test.mjs` suma las cuotas). Son semanales, como en su diario. El cartel no se guarda.
- **La libreta** (`city-notes.mjs`): todo rumor pasa por `pickRumor` y `addNote`. La verdad no se guarda en la nota, se busca con `truthOf`, y a la mesa solo llega por `giveVerdict`, que pulsa el DJ. La tabla de rumores de la aventura se lee de su mesa: nunca se copia aquí.
- **Precios:** ningún precio de provisiones, equipo, platos, pociones o remedios se lee a pelo: `stockPrice`/`supplyCp` (`prices.mjs`), `gearCost` o `priceGp` (`data/price-book.mjs`). Lo que escribe el DJ es lo que se cobra (`fixed`): nada le suma la Picadora. Una provisión nueva va en `SUPPLIES` con sus textos en `EXP.Supply` y un nombre que reconozca `inventory.mjs`; `prices.test.mjs` lo exige. Sale sola en La Bota Seca, la tienda de Armería.
- **Peso de las provisiones** (`burden.mjs`): la reserva es una cuenta, pero pesa. Nadie escribe a mano en el objeto `burden`: lo hace `syncBurden`. Algo nuevo en `RESERVE_KEYS` lleva su peso en `RESERVE_LB`, y algo que cargue por el grupo, en `haulers`. Lo que pasa de una ficha a la reserva no puede ganar ni perder libras (`burden.test.mjs`, `transfer.test.mjs`). La comida lleva su peso aparte (`foodLb`): si entran raciones, `setReserve(r, { foodLb })`.
- **Cargar vacía la ficha** (`inventory.mjs`), a petición del usuario: lo que no se gasta se guarda en `stowed` (bandera del grupo), siempre **antes** de borrarlo, y vuelve a su dueño. El agua de un recipiente se cambia solo con `setWater` (lleno, a medias o vacío). Se queda en la ficha solo el equipo que funciona desde ella (`count`).
- **Agua y recipientes** (`fitWater`, `pourPlan`), a petición del usuario: la que no cabe se pierde en la cena, y la limpia y la que falta hervir no comparten recipiente. Nunca se mezcla sin preguntar.
- **Que no se atasque:** lo de una ficha se escribe de una vez (`applyChanges`), nunca objeto por objeto en un bucle. Una expresión sobre el nombre de cada objeto pasa por `memo.mjs`, que solo vale si el resultado depende del texto y de nada más. `transfer.test.mjs` cuenta las escrituras.
- **Reparto a mano:** `setLb` y `setShare`, nunca las banderas a pelo.
- **Antes de salir** (`departure.mjs`) lo ve todo el grupo: nada que sea solo del DJ.
- El agua de la ciudad es de lluvia: cisternas y fuentes, no pozos. **Se compra en odres llenos y siempre cuesta**, a petición del usuario. El mostrador cuenta en lo que se vende (`Prices.Unit`), y la reserva, en galones, libras y aplicaciones (`each`).

## 1d. Moral individual (`scripts/temper.mjs`, desde la 1.61.0)
- Claves y topes en `data/temper.mjs`; textos en `EXP.Temper`. Diseño y simulaciones: `docs/superpowers/specs/2026-12-24-moral-individual-design.md`. Antes de cambiar un tope, repite la simulación o mira los quiebres de `full-days.test.mjs`.
- **Solo escribe `temper.mjs`, con `inLine`** (una escritura detrás de otra). No llames a una función que use `inLine` desde dentro de otra: se queda esperando. Lo que pulsa el DJ va por `temperGM`. En las pruebas, tras una pifia, `await temperIdle()`.
- **Dos momentos:** `settleTemper` cierra el día (antes de cambiar la fecha) y `temperMorning` hace los quiebres del día nuevo. Las actividades se leen del estado; las salvaciones, de `today.rolls`.
- **Nunca toca ataques, daño ni CA.** Para saber si una falencia cuenta, `hasFlaw(actor, clave)` (da falso con «falencias suaves»).
- **La falencia es secreta** para el jugador hasta `revealed`: `temper.test.mjs` comprueba que no salga en su test, su ficha ni su HUD.
- **El test es una conversación:** respuestas habladas, con hechos concretos y largos distintos. Nada de frases redondas ni respuestas que expliquen el rasgo (lo pidió el usuario). Cada rasgo sale tres veces, entre seis, y ninguna pareja coincide más de dos; si añades uno, rehaz el reparto (`temper.test.mjs` lo vigila).
- **Una virtud, falencia, velada o gusto nuevos** van también en el manual (`temper` y `tempertest`): `manual-facts.test.mjs` lo exige.
- Lo que anima o no se soporta tiene que ser algo que `temperFacts` detecte.
- **Velada:** después pasan 1d4 noches (`vigilRest`), a petición del usuario; sin eso nadie se quiebra. *Contar historias* espera igual.
- **Lo que una virtud deja puesto hasta el amanecer** va en `BOONS` (`temper.mjs`); *Sangre fría*, en `cool-head.mjs`. Lo que un rasgo ponga solo se dice en la columna «Lo pone el módulo» del manual.

## 1c. Dados temáticos (`scripts/dice.mjs`, `scripts/dice-models.mjs`, desde la 1.55.0)
- Toda tirada propia pasa por `secretRoll`, `rollD20` o `waitDice` con `theme` (clave de `THEMES`). `applyTheme` manda siempre `colorset` **y** `appearance.system`: solo con el color, un jugador con dados de modelo 3D no vería el tema.
- Tema nuevo: clave en `THEMES`, color completo en `COLORSETS`, entrada en `MODELS`, textos `EXP.Dice.<id>` y sus GLB en `models/<carpeta>/`. Lo vigila `tests/dice-themes.test.mjs`.
- Un dado sin modelo en el tema sale con `standard` y su color (`systemFor(theme, type)`): no hace falta un GLB por cada fórmula.
- La API de Dice So Nice se importa dentro de `registerModels`, nunca arriba: el módulo carga sin ella.
- Los GLB se generan en el repo de Forja de Dados: `node tools/generate-dice.js chult <ruta>/models [juego…]` (`tools/sets/chult.js`, `tools/dice/chult-textures.js`).

## 2. Reserva del grupo y recursos (`scripts/supplies.mjs`, `scripts/inventory.mjs`)
- `RESERVE_KEYS` contiene: `water`, `raw`, `food`, `feed`, `repellent`, `incense`, `catchers`, `canoes`, `tinderbox`.
- `tinderbox` (yesqueros) se carga desde los inventarios en `inventory.mjs` y se consume **primero de la reserva del grupo** al usar *Refugio y fuego*; solo si la reserva está en 0 se busca en inventarios personales.
- Al añadir o renombrar una clave en `RESERVE_KEYS`, actualizar también `ICONS`, `inventory.mjs` (`t` / `KIND_ICONS` / `changeReserve`), `hud.mjs` y las traducciones `EXP.Reserve.*` en `lang/es.json` y `lang/en.json`.

## 3. Clima, refugio, fuego y Picadora de carne (`scripts/weather.mjs`, `scripts/apps/camp-app.mjs`)
- **Picadora de carne (`meatgrinder`):** añade **+2 CD** a refugio, fuego, escalofríos (`shivering`) y hervir agua (`boil`), y a las enfermedades (`rules.meatgrinder.diseases`: contagio, salvación de la mañana y Cuidar enfermos). A la clínica de Heridas Graves se le pasa la CD sin él: ya suma el suyo. Una actividad con CD fija usa `hardDC`. Lo vigila `tests/meatgrinder.test.mjs`.
- **Yesqueros en fuego:** sin yesquero `+3 CD`; 1 yesquero base CD normal; hasta 2 yesqueros extra `-2 CD` cada uno (máximo `-4 CD`).
- **Éxito en refugio:** `-3 CD` para encender el fuego.
- **Fallo en refugio:** margen `1–4` dispara salvación de CON (`shivering`, fallo = `+1` agotamiento); margen `5+` aplica `+2` agotamiento directo al grupo.
- **Salvaciones de la expedición (`scripts/saves.mjs`, desde la 1.43.0):** una sola tarjeta, sin Flash. Tirar apunta (`saveRolled`), no aplica; los jugadores pueden `addToSave` / `rerollSave` y el DJ `resolveSaves` (o `resolvePendingSaves` al amanecer y al empezar el día). No vuelvas a pedir tiradas por Flash Token Bar (salvaciones, actividades ni orientación; se quitó en la 1.43.0): genera una segunda tirada, su aviso no llega cuando el DJ tira por jugadores desconectados y las tarjetas no se enteran de los retoques. El diagnóstico solo dice si Flash está activo (`FTB`).
- **Refugio y fuego en el campamento (`scripts/shelter-fire.mjs`, desde la 1.43.0):** `rollShelterFire` tira (Supervivencia de dnd5e) y deja `camp.shelterFire` por resolver; `addToShelterFire` y `resolveShelterFire` (o `resolvePendingShelterFire` al resolver el campamento). El escalofrío (margen 1–4) es la salvación `shelterChill` de la tarjeta, con `group` (si falla, +1 a todos). `runShelterAndFireCheck()` de `weather.mjs` queda para tiradas de una vez (y sus pruebas).
- **Retocar actividades:** `addToActivity(actorId, "results"|"march", { formula, reason })` en `camp.mjs` (botón «Añadir» de la tarjeta de actividad, `campAdjust` en el DM). La CD es la guardada en el resultado.
- **Selector de yesqueros extra:** `camp-app.mjs` (`shelterFire`) llama a `askExtraTinderboxes()` de `weather.mjs`, que usa `expDialog("wait", …)` cuando hay más de 1 yesquero en reserva (`0`, `+1`, `+2`). Ojo: `DialogV2.wait` (y por tanto `expDialog`) devuelve el `action` del botón si su callback devuelve `null`, así que *Cancelar* se reconoce por su acción `"cancel"` (lo vigila `tests/shelter-dialog.test.mjs`).
- Equipo de viaje: todo en `scripts/data/shelter-gear.mjs` (de ahí salen el compendio, las tiendas, los alijos, el diagnóstico y el manual). Lo que ayuda en una escena del clima va en `scripts/data/weather-help.mjs`, **y también en la ficha** (rasgo «En un aprieto»); lo comprueba `tests/expedition-gear.test.mjs`. Los nombres no pueden coincidir con los del Herbolario de Armería y Botica (allí hay una «Cuenta de agua» suelta; aquí, una «Sarta»).
- El clima tiene una sola fuente de efectos: `scripts/data/weather-events.mjs` (`EVENTS`, `weatherMods`). Un suceso nuevo se añade ahí (condición, peso, icono, tono y lo que cambia) con sus textos `Weather.Event/Read/Effect.<suceso>`; no se reparten comprobaciones de `w.event` por el código. Lo que pasa a lo largo del día (cambio de tiempo, pronóstico, tarjetas con botón) vive en `scripts/weather-day.mjs`.

## 4. Roles de marcha y ayuda única (`scripts/day.mjs`)
- `navHelper()` y `roleHint()` deben usar siempre `navHelpFormula()` (respetando `rules.marchAssistMode`, por defecto `total`: total de Supervivencia `+2→1d4`, `+4→1d6`, `+6→1d8`, `+8→1d10`). Otros modos: `profMod` (solo con competencia, según el modificador), `legacy` (`1d6 + BC`) y `fixed` (`1d6`).
- No volver al antiguo `1d6 + BC` fijo.
- Mantener la ayuda al orientador y `assist:<actividad>` como roles únicos (`UNIQUE_ROLES` / `takenBy()`).

## 5. Armería y Botica Ampliadas (`scripts/herbs.mjs`, `scripts/compat.mjs`)
- `sharedHerbalism()` da la API de su Herbolario, o null sin ese módulo: entonces no salen hierbas. Lo vigila `tests/herbs-shared.test.mjs`.
- `adoptHerbs()` pasa al Herbolario lo que Expedición repartió con su propia marca (hasta la 1.55); no se quita.
- **Claves `EXP.*`:** si una existe en los dos módulos, su texto es el mismo en los dos (el último en cargar pisa al otro). Lo comprueba `tests/chult-integration.test.mjs` **de Armería**.
- La pólvora mojada la gestiona Armería: al amanecer con lluvia, `day.mjs` llama a `wetBlackpowderParty()` (`scripts/compat.mjs`), que usa `ArmasAmpliadas.setWet()`.
- **Compatibilidad Midi-QOL / AC5e:** la ventaja y la desventaja de un efecto se escriben con `rollMode` (campos `….roll.mode` de dnd5e 6, que leen los dos) y, si dependen de una condición, con `rollWhen` (`scripts/roll-modes.mjs`, igual en Armas Ampliadas). Nunca claves `flags.midi-qol.(dis)advantage.…` ni `flags.ac5e.(dis)advantage.…`: Midi-QOL quitó `advantage.ability.save/check` y AC5E no mira la característica de la clave.

## 6. Estándar de descripciones de objetos
- Objetos simples de equipo: descripción corta (1–2 líneas claras) con datos exactos de rareza, precio, peso y fuente.
- **Un objeto de viaje o un plato nuevo** lleva su inglés en `data/gear-texts.en.mjs`, con las mismas cifras, y su carpeta en `GEAR_SHELF` (`items-pack.mjs`): `gear-english.test.mjs`.
- Objetos con mecánicas propias, tablas o efectos especiales: explicar todas sus reglas, CDs, daños y tiradas con tarjetas estilizadas (`expCard`), sin omitir penalizadores ni excepciones.
- `expCard({ pills, lead, body, rule, warn, source })` se llama **siempre con un objeto**; con argumentos sueltos deja la tarjeta vacía (pasó con los 23 objetos de *Amethyst Dragon* de `scripts/data/amethyst-dragon-expedition.mjs` hasta la 1.38.5; lo vigila `tests/ad-descriptions.test.mjs`).

## 7. Ventanas, diálogos y HUD (desde la 1.41.0)
- **Toda ventana usa el marco de `scripts/ui.mjs`**: raíz `<div class="xp-frame …">`, `xpPlaque` arriba, cuerpo en `.xp-body` y acciones en `xpFoot` (un solo botón `primary` por barra). La aplicación lleva la clase `xp-app`. Estilos en `styles/expedicion-ui.css`, con variables `--xp-*` en los contenedores del módulo (nunca en `:root`).
- **Todo diálogo pasa por `expDialog(kind, { title, icon, lead, content, buttons, width, … })`**, nunca por `DialogV2` directo (lo vigila `tests/dialogs-frame.test.mjs`). `lead` es texto (se escapa); devuelve lo mismo que `DialogV2` (`rejectClose: false` por defecto). Para probar con un `DialogV2` falso, pásalo como opción `DialogV2`.
- **Secciones nuevas del Panel** (las de `PANEL_SECTIONS`) declaran `fn.panelTab` (`day`, `plan`, `supplies`, `party`, `tools`, `log`); sin ella van a Herramientas.
- Las tarjetas del chat se hacen con `card()` de `scripts/chat.mjs` (nada de HTML de tarjeta a mano) y con textos traducidos.
- El HUD es la tarjeta `#expedicion-hud` (`hudCardHTML`, `mountHudCard` en `scripts/hud.mjs`); no se añade nada al panel de Chult de la aventura salvo quitar terreno y amenaza a los jugadores perdidos. La posición y el plegado son por usuario (ajuste de cliente `hudCard`).
- Los botones de cada fase (pie del Panel y fila de acciones del HUD) salen de `scripts/phase-actions.mjs` (`phaseActions`, `hudActions`); no se duplican en `panel.mjs` ni en `hud.mjs`. El HUD ejecuta las acciones del Panel con `runPanelAction` (solo DJ) y abre el Panel en una pestaña con `ExpedicionChult.openAt(tab)`.
- Al cambiar una ventana, comprobar que siguen todas sus acciones (`data-action`) con las pruebas `*-frame.test.mjs`.
- **Cada selector de `styles/expedicion-ui.css` empieza por `:not(.xp-off) `**: sube un punto la especificidad para que el marco gane a `expedicion.css` y a la copia vieja que trae Armería y Botica (`herbolario.css`), carguen en el orden que carguen. Tras añadir reglas, `node tools/xp-scope.mjs` las prefija; `tests/css-scope.test.mjs` lo vigila.
- Ningún texto visible fijo en el código (tampoco en tarjetas de prueba o del DJ): todo por `loc()` y `lang/*.json`.
