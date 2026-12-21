# GEMINI.md — Expedición por Chult (`expedicion-chult`)

Este proyecto se trabaja también con Claude. Para que los dos asistentes no se contradigan, **las reglas son las mismas y viven en un solo sitio**: este archivo solo importa las guías comunes y añade lo propio de Gemini. Si algo cambia, se cambia en `CLAUDE.md` o en `docs/`, nunca aquí.

## Traducciones

- **No vuelvas a traducir lo que ya tiene inglés** ni crees resúmenes o copias de descripciones: cada texto existe una vez por idioma (regla «Una sola fuente por texto» de `docs/traduccion.md` en *armas-ampliadas*). Lo que ya está se **revisa**.
- Empieza por la auditoría, desde la carpeta de los repos: `node armas-ampliadas/tools/i18n/audit-lang.mjs armas-ampliadas expedici-n-chult heridas-graves`. Hoy sale limpia en los tres.
- **Manual:** `scripts/data/manual-pages.mjs` se queda **en español a propósito**, por decisión del usuario; no lo traduzcas salvo que lo pida.
- Textos visibles en `lang/es.json` y `lang/en.json`, con **paridad exacta de claves**. El vocabulario de reglas es el del glosario importado abajo (SRD 5.1 en inglés y su traducción oficial en español); la prueba `tests/srd-tools.test.mjs` falla si vuelve una forma de la columna «No usar».
- Las claves `EXP.*` compartidas con *Armería y Botica Ampliadas* deben quedar **idénticas** en los dos módulos.
- La guía completa de redacción (mismas cifras, fórmulas fijas del inglés como *DC 15 Constitution saving throw*, nombres propios, nada copiado de los libros) está en `docs/traduccion.md` del repo *armas-ampliadas*: síguela igual aquí.
- Si un término no está en el glosario, no lo inventes: búscalo en el SRD 5.1 oficial y añádelo a `docs/glosario-srd.md` en los tres repos.

## Reglas de trabajo

- Responde al usuario **en español**.
- Termina con las pruebas: `node tests/run-tests.mjs` (acaba en `TESTS_OK`), y lint desde la carpeta que contiene los repos.
- Sube la versión y anota el cambio como dice `CLAUDE.md`. **No hagas push ni merge** sin que el usuario lo pida.

## Guías comunes (importadas)

@./CLAUDE.md

@./docs/glosario-srd.md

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
