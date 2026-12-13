# Enfermedades de la selva — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Seis enfermedades de jungla con fases, incubación y recaída, contagiadas por causas del viaje.
**Architecture:** Tabla `JUNGLE_DISEASES` en `scripts/data/diseases.mjs`; motor de fases en `scripts/diseases.mjs`; contagios en el amanecer (`diseases.mjs`), la cena (`consume.mjs`) y la tarjeta de encuentro (`encounters.mjs`).
**Spec:** `docs/superpowers/specs/2026-12-12-enfermedades-selva-design.md`

## Global Constraints
- Claves: malaria, dysentery, bogRot, fungal, flyPox, blinding; salvación de cura `<clave>Cure`; CD en `rules.saves.<clave>`; interruptor `rules.extras.disease<Clave>` (el preajuste oficial los apaga solo).
- Efecto en el actor: `flags.expedicion-chult = { disease, stage, maxStage, since }`; paludismo en incubación: flag de actor `incubating.malaria = díaDeInicio`; recaída: `relapse.malaria = día`.
- Sin Midi: la desventaja la ponen los ganchos de `compat.mjs`; con Midi, sus flags.
- es/en con paridad; versión 1.14.0.

## Review Focus
1. Enfermo sin descanso largo: no tira. 2. Inmune a enfermedades: ni contagio ni salvación. 3. Ceguera en fase 4 no baja con salvaciones. 4. Recaída una sola vez. 5. Interruptor apagado: ni contagio ni botón de encuentro.

### Task 1: Motor de fases
Files: `scripts/data/diseases.mjs` (nuevo), `scripts/diseases.mjs`, `scripts/saves.mjs`, `scripts/compat.mjs`, `scripts/data/rules.mjs`, `lang/*.json`; Test: `tests/diseases.test.mjs`.
- [ ] Test: contagio → fase 1 (paludismo: incuba); cura con margen ±5 mueve 2; fase 0 cura; tope 4; agotamiento al entrar en fases de la tabla; ceguera 4 fija; recaída una vez; cambios de efecto por fase (midi flags, velocidad, cegado).
- [ ] Implementar; `node tests/run-tests.mjs` verde; commit.

### Task 2: Contagios
Files: `scripts/diseases.mjs` (amanecer), `scripts/consume.mjs` (cena), `scripts/encounters.mjs` + `scripts/day.mjs` (botón «Exponer»).
- [ ] Test: paludismo sólo sin repelente y en terreno de mosquitos; disentería con agua cruda en pantano/río; pie de pantano al 2.º día mojado; hongos en ruinas; botón de encuentro por palabras clave y con interruptor.
- [ ] Implementar; tests verdes; commit.

### Task 3: Interfaz, manual y entrega
HUD (iconos), herramientas (fase en la instantánea), manual (página de enfermedades), README, CHANGELOG, versión 1.14.0, zip y pruebas desde el zip.
