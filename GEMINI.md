# GEMINI.md — Expedición por Chult (`expedicion-chult`)

Este proyecto se trabaja también con Claude. Para que los dos asistentes no se contradigan, **las reglas son las mismas y viven en un solo sitio**: este archivo solo importa las guías comunes y añade lo propio de Gemini. Si algo cambia, se cambia en `CLAUDE.md` o en `docs/`, nunca aquí.

## Traducciones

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
