# Expedición por Chult (`expedicion-chult`)

Guía interna para mantener el módulo en Foundry VTT v14 + `dnd5e` 6.x sin romper reglas caseras, migraciones ni la integración con *Armería y Botica Ampliadas* (`armas-ampliadas`) y *Heridas Graves* (`heridas-graves`).

## 1. Arquitectura y reglas de seguridad
- **Identificador del módulo:** `expedicion-chult` (no cambiar nunca el `id`; los flags y ajustes viven bajo él).
- **Compatibilidad:** Foundry VTT 14, `dnd5e >= 6.0.0`, ES modules en `scripts/`.
- **Pruebas obligatorias antes de empaquetar:** ejecutar `node tests/run-tests.mjs`. Debe terminar en verde sin errores de importación, conteos rotos ni desajustes en `EXP.*`.
- **Actualizaciones visibles (`scripts/update-notes.mjs`):** mantenerlas breves y orientadas al DJ/jugadores (cambios de reglas, correcciones y compatibilidad).

## 2. Reserva del grupo y recursos (`scripts/supplies.mjs`, `scripts/inventory.mjs`)
- `RESERVE_KEYS` contiene: `water`, `raw`, `food`, `feed`, `repellent`, `incense`, `catchers`, `canoes`, `tinderbox`.
- `tinderbox` (yesqueros) se carga desde los inventarios en `inventory.mjs` y se consume **primero de la reserva del grupo** al usar *Refugio y fuego*; solo si la reserva está en 0 se busca en inventarios personales.
- Al añadir o renombrar una clave en `RESERVE_KEYS`, actualizar también `ICONS`, `inventory.mjs` (`t` / `KIND_ICONS` / `changeReserve`), `hud.mjs` y las traducciones `EXP.Reserve.*` en `lang/es.json` y `lang/en.json`.

## 3. Clima, refugio, fuego y Picadora de carne (`scripts/weather.mjs`, `scripts/apps/camp-app.mjs`)
- **Picadora de carne (`meatgrinder`):** añade **+2 CD** a refugio, fuego, escalofríos (`shivering`) y hervir agua (`boil`).
- **Yesqueros en fuego:** sin yesquero `+3 CD`; 1 yesquero base CD normal; hasta 2 yesqueros extra `-2 CD` cada uno (máximo `-4 CD`).
- **Éxito en refugio:** `-3 CD` para encender el fuego.
- **Fallo en refugio:** margen `1–4` dispara salvación de CON (`shivering`, fallo = `+1` agotamiento); margen `5+` aplica `+2` agotamiento directo al grupo.
- **Flash Token 5e (`FlashAPI`):** `runShelterAndFireCheck()` solicita `skill: "sur"` para refugio/fuego y `rollType: "save", ability: "con"` para escalofríos.
- **Selector de yesqueros extra:** `camp-app.mjs` (`shelterFire`) llama a `askExtraTinderboxes()` de `weather.mjs`, que usa `DialogV2.wait` cuando hay más de 1 yesquero en reserva (`0`, `+1`, `+2`). Ojo: `DialogV2.wait` devuelve el `action` del botón si su callback devuelve `null`, así que *Cancelar* se reconoce por su acción `"cancel"` (lo vigila `tests/shelter-dialog.test.mjs`).

## 4. Roles de marcha y ayuda única (`scripts/day.mjs`)
- `navHelper()` y `roleHint()` deben usar siempre `navHelpFormula()` (respetando `rules.marchAssistMode`, por defecto `total`: `+2→1d4`, `+4→1d6`, `+6→1d8`, `+8→1d10`).
- No volver al antiguo `1d6 + BC` fijo.
- Mantener la ayuda al orientador y `assist:<actividad>` como roles únicos (`UNIQUE_ROLES` / `takenBy()`).

## 5. Herbolario compartido con *Armería y Botica Ampliadas* (`scripts/compat.mjs`)
- Cuando `armas-ampliadas` está activo y el ajuste `sharedHerbalism` está encendido (por defecto `true`), todos los botones del Herbolario de Expedición deben abrir el *Herbolario y Botica* de `armas-ampliadas`.
- **Sincronización de claves `EXP.*`:** los textos compartidos del herbolario en `lang/es.json` y `lang/en.json` deben mantenerse **idénticos** entre `expedicion-chult` y `armas-ampliadas` (lo vigila `tests/shared-herbalism.test.mjs`).
- **Compatibilidad Midi-QOL / AC5e:** al definir efectos locales de hierbas (p. ej. `mordenkainensMint`), mantener juntas las flags de `dnd5e`, `ac5e` y `midi-qol`.

## 6. Estándar de descripciones de objetos
- Objetos simples de equipo: descripción corta (1–2 líneas claras) con datos exactos de rareza, precio, peso y fuente.
- Objetos con mecánicas propias, tablas o efectos especiales: explicar todas sus reglas, CDs, daños y tiradas con tarjetas estilizadas (`expCard`), sin omitir penalizadores ni excepciones.
