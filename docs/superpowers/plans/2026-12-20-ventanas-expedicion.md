# Ventanas y HUD de Expedición — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rediseñar con acabado profesional el Panel de la Expedición, Marcha, Campamento, las demás ventanas, los 17 diálogos, las tarjetas de chat y el HUD, sin cambiar reglas ni datos.

**Architecture:** Un marco común (`scripts/ui.mjs` + `styles/expedicion-ui.css`, tokens `--xp-*`) con piezas HTML (placa, barra, botones, fichas, diálogo). Cada ventana compone su HTML con esas piezas; el Panel pasa a pestañas (índice) con barra fija. El HUD deja de colgarse del panel de la aventura y se monta como tarjeta propia movible.

**Tech Stack:** Foundry 13–14 (ApplicationV2, DialogV2), dnd5e 6, ES modules, CSS; pruebas Node con mocks (`tests/*.test.mjs`, lista en `tests/run-tests.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-20-ventanas-expedicion-design.md`

## Global Constraints

- No cambia ninguna regla, cálculo ni dato guardado (`state`, flags, ajustes de mundo).
- Se conservan todos los `data-action`, los ganchos `expedicion-chult.panelAction`, `PANEL_SECTIONS`, `refreshPanel`, `openMarch`, y las clases que leen otras partes (`.exp-card [data-action]`, `[data-gm-only]`, `.exp-hud-cared`, `.exp-btn`, `.exp-good`, `.exp-bad`).
- CSS con espacio de nombres (`.expedicion …`, `.exp-dialog`, `#expedicion-hud`, `.exp-card`); variables `--xp-*` declaradas en esos contenedores, nunca en `:root`.
- Tema oscuro y claro de Foundry 14 (`.theme-light` / `.theme-dark` en el contenedor o en `body`).
- Textos nuevos en `lang/es.json` y `lang/en.json` (paridad); vocabulario SRD; el manual no se toca.
- Escala tipográfica 12 · 13 · 14 · 16 · 20 · 26; márgenes en múltiplos de 4; cifras tabulares; títulos `"Modesto Condensed", "Signika", serif`.
- Colores oscuro: canopy `#111813`, moss `#1b2820`, ink `#efe4c8`, jade `#62c39b`, amber `#f0b45a`, coral `#ff8f7a`; claro: fondo `#f2e9d3`, tinta `#2a281f`, jade `#1d7657`.
- Sin animaciones decorativas; `prefers-reduced-motion` desactiva transiciones.
- Pruebas: `node tests/run-tests.mjs` → `TESTS_OK`; lint `npx eslint expedici-n-chult/scripts expedici-n-chult/tests` (desde `/home/claude/gh`) sin errores.

## Review Focus

1. Jugador con el grupo perdido: ni el HUD ni Marcha ni Campamento muestran la zona (hoy no la ven).
2. Una sección de `PANEL_SECTIONS` sin pestaña declarada (código de otros) sigue saliendo, en «Herramientas».
3. Ventana del Panel estrecha (< 640 px): el índice se queda en iconos y la barra no se desborda.
4. HUD guardado fuera de la pantalla (otra resolución): se recoloca dentro.
5. Jugador sin permiso: no ve las CD, ni los botones del DJ, ni el botón del Panel en el HUD.

---

### Task 1: Marco común (`ui.mjs` + CSS)

**Files:** Create `scripts/ui.mjs`, `styles/expedicion-ui.css`; Modify `module.json` (styles), Test `tests/ui-frame.test.mjs`.

**Interfaces — Produces:**
- `xpBtn({ action, icon, label, primary=false, tip="", data={}, disabled=false, cls="" }) → string` (clase `exp-btn` + `xp-btn`, `xp-primary` si principal; `data-tooltip`, `data-*` escapados).
- `xpChip({ icon, label, tone="" , tip="" }) → string` (tone: `""|"amber"|"coral"|"jade"`).
- `xpPlaque({ badge?: {label, value, action?, tip?}, title, sub: string[]|html, chips: string, tools: string }) → string`.
- `xpFoot({ left="", buttons=[] }) → string` (buttons = salidas de `xpBtn`).
- `xpSection({ icon, title, hint="", body }) → string`.
- `xpEmpty({ icon, text }) → string`.

- [ ] Prueba: `xpBtn({action:"go",icon:"fa-solid fa-x",label:"A<b>",primary:true,data:{dir:2}})` contiene `data-action="go"`, `data-dir="2"`, `xp-primary`, `exp-btn` y `A&lt;b&gt;`; `xpChip({tone:"coral"})` lleva `is-coral`; `xpPlaque` con `badge` sin `action` no pone `data-action`.
- [ ] Ejecutar: falla (no existe `scripts/ui.mjs`).
- [ ] Implementar `ui.mjs` y el CSS de tokens y piezas (placa con rejilla hexagonal y emblema, guía, índice, contenido, barra, botones, fichas, campos, tablas, filas, estados vacíos, foco), tema claro y reducción de movimiento. Añadir el CSS a `module.json`.
- [ ] Ejecutar la prueba y la batería: pasa.
- [ ] Commit.

### Task 2: Panel con índice y barra fija

**Files:** Modify `scripts/apps/panel.mjs`, `scripts/supplies.mjs`, `scripts/apps/needs-section.mjs`, `scripts/apps/tools-section.mjs`; lang; Test `tests/panel-frame.test.mjs`.

**Interfaces — Consumes:** Task 1. **Produces:** `PANEL_TABS = ["day","plan","supplies","party","tools","log"]`; una sección se asigna con la propiedad `fn.panelTab` (sin ella → `"tools"`); `ExpeditionPanel#tab` (instancia), acción `tab` con `data-tab`; `defaultTab(state) → string` (`idle` sin día empezado → `"plan"`, si no `"day"`).

- [ ] Prueba (mocks como `render-panel` de la maqueta): en `idle`, `travel`, `camp`, `night` y tormenta, la unión del HTML de **todas** las pestañas contiene los mismos `data-action` que antes (lista fijada en la prueba por fase); la barra contiene el botón principal de `phaseButton()` con `xp-primary`; `defaultTab` da `plan`/`day`; una sección sin `panelTab` aparece en la pestaña `tools`; la brújula tiene 6 botones `data-action="step"` con `data-dir` 0–5 y ninguno para este u oeste.
- [ ] Ejecutar: falla.
- [ ] Implementar: placa (día pulsable → `editDay`, zona, amenaza, hexágono, destino, tiempo y avisos como fichas, botones de generador y ayuda), guía, índice con contadores (reserva: recursos por debajo de un día; grupo: miembros con cansancio ≥ 1, enfermedad o calor), contenido de la pestaña, barra con pasos de fase y botones. Brújula hexagonal (`exp-hexrose`). Ventana 780×660, `classes` con `xp-app`. Las secciones existentes declaran `panelTab` (`reserve`→`supplies`, necesidades y descanso→`party`, herramientas→`tools`).
- [ ] Ejecutar la prueba y la batería: pasa.
- [ ] Commit.

### Task 3: Marcha y Campamento

**Files:** Modify `scripts/apps/march-app.mjs`, `scripts/apps/camp-app.mjs`, `scripts/apps/activity-guide.mjs`; Test `tests/march-camp-frame.test.mjs`.

**Interfaces — Consumes:** Task 1.

- [ ] Prueba: como DJ y como jugador, `MarchApp#_renderHTML` y `CampApp#_renderHTML` conservan sus `data-action` (lista fijada), tienen placa (`xp-plaque`) y barra (`xp-foot`) con las acciones del DJ (Tirar con Flash, Refugio y fuego, Tirar ausentes, Resolver) solo como DJ; jugador con el grupo perdido no ve el nombre de la zona.
- [ ] Ejecutar: falla.
- [ ] Implementar: placa (título, día, zona, paso/medio o tiempo), tabla de filas alineadas con cabecera de columnas, resultados como sellos (`xp-stamp is-ok|is-fail`), secciones con `xpSection`, guía de actividades como sección plegable, acciones a la barra.
- [ ] Ejecutar la prueba y la batería: pasa.
- [ ] Commit.

### Task 4: Otras ventanas

**Files:** Modify `scripts/apps/encounter-gen.mjs`, `scripts/apps/rules-app.mjs`, `scripts/apps/diagnostics-app.mjs`; Test: ampliar `tests/march-camp-frame.test.mjs` (render de las tres con placa y barra, mismas acciones).

- [ ] Prueba → falla → implementar (placa + cuerpo + barra; botones con `xpBtn`) → pasa → commit.

### Task 5: Diálogos

**Files:** Modify `scripts/ui.mjs` y los 17 usos (`weather.mjs`, `tools-section.mjs`, `tables.mjs`, `repellent.mjs`, `provisions.mjs`, `inventory.mjs`, `help.mjs`, `creatures.mjs`, `day.mjs`, `rules-app.mjs`, `camp-app.mjs`, `panel.mjs`); Test `tests/dialogs-frame.test.mjs`.

**Interfaces — Produces:** `expDialog(kind: "wait"|"confirm"|"prompt", { title, icon, lead?, content, buttons?, width?, ...rest }) → Promise` que llama a `DialogV2[kind]` con `classes: ["expedicion","exp-dialog"]`, `window: { title, icon }`, contenido `<div class="xp-dlg">` (lead + content) y `default`/`class` del botón principal.

- [ ] Prueba: con `DialogV2` simulado, `expDialog("wait", {...})` pasa `classes` con `exp-dialog`, el icono y el contenido envuelto; ningún archivo de `scripts/` (salvo `ui.mjs`) llama a `DialogV2.wait|confirm|prompt` ni a `D().wait|confirm` (búsqueda en el código).
- [ ] Ejecutar: falla.
- [ ] Implementar y convertir los 17 usos (icono propio en cada uno; el `action` de cancelar se conserva para `weather.mjs`, ver `tests/shelter-dialog.test.mjs`).
- [ ] Ejecutar la prueba, `shelter-dialog` y la batería: pasa.
- [ ] Commit.

### Task 6: Tarjetas de chat

**Files:** Modify `styles/expedicion-ui.css` (`.exp-card`), `scripts/chat.mjs` (solo clases si hace falta); Test: la existente de tarjetas sigue pasando.

- [ ] Reestilizar `.exp-card` (cabecera con icono en jade, filas con etiqueta/valor, tonos `exp-good|exp-bad|exp-warn`, botones) en claro y oscuro → batería pasa → commit.

### Task 7: HUD como tarjeta propia

**Files:** Modify `scripts/hud.mjs`, `scripts/settings.mjs` (ajuste de cliente `hudCard`: `{ left, top, collapsed }`, `config: false`); lang; Test `tests/hud-card.test.mjs`.

**Interfaces — Produces:** `hudCardHTML({ gm, mode }) → string`; `mountHudCard()` (crea o actualiza `#expedicion-hud` en `document.body` si la escena es la de Chult y `mode !== "none"`); `clampPos({left,top},{width,height},{innerWidth,innerHeight}) → {left,top}`.

- [ ] Prueba: DJ ve las CD (`data-gm-only` o bloque de CD) y el botón del Panel; jugador `full` no ve CD ni botón; jugador `basic` ve día, tiempo y grupo pero no la reserva detallada (igual que hoy); jugador con el grupo perdido no ve la zona; `mode:"none"` → sin tarjeta para jugadores; `clampPos({left:5000,top:-20},{width:320,height:200},{innerWidth:1280,innerHeight:720})` → `{left:960,top:0}`; plegado oculta el cuerpo.
- [ ] Ejecutar: falla.
- [ ] Implementar: tarjeta (cabecera arrastrable con día y fase, botón plegar y, DJ, abrir Panel; zona y tiempo; reserva con barra de días; grupo con retratos 40 px, nombre, cansancio e iconos; CD del DJ). Montaje en `canvasReady` y en los mismos refrescos de hoy; posición inicial encima del panel de la aventura; arrastre guarda `hudCard`; el gancho `renderChultRegionHUD` ya no añade el bloque, solo sigue quitando terreno y amenaza a jugadores perdidos.
- [ ] Ejecutar la prueba y la batería: pasa.
- [ ] Commit.

### Task 8: Versión 1.41.0 y entrega

**Files:** `module.json`, `scripts/constants.mjs`, `scripts/update-notes.mjs`, `CHANGELOG.md`, `CLAUDE.md`.

- [ ] Versión 1.41.0 en los 4 sitios; notas para el DJ; regla en `CLAUDE.md` (todo diálogo por `expDialog`, toda ventana con el marco de `ui.mjs`, `panelTab` en secciones nuevas).
- [ ] Capturas de cada ventana con la maqueta (Panel en cada fase, Marcha, Campamento, un diálogo, una tarjeta, HUD de DJ y de jugador) y revisión visual.
- [ ] Batería, lint, auditoría de textos; zip con prefijo `expedicion-chult/` probado desde el zip descomprimido.
