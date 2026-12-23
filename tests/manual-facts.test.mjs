/** El manual dice lo mismo que los datos: cifras, CD de las enfermedades, temporadas, y un historial que no se queda atrás. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (f) => import(pathToFileURL(path.join(ROOT, "scripts", f)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8")).EXP;
globalThis.foundry ??= {};
globalThis.foundry.utils = { deepClone: structuredClone, ...(globalThis.foundry.utils ?? {}) };

const { MANUAL_PAGES, changelogPage } = await load("data/manual-pages.mjs");
const { DEFAULT_RULES } = await load("data/rules.mjs");
const { HAMUND_HERBS, HERB_BIOMES } = await load("data/hamund-herbs.mjs");
const { HERBAL_MEDICINE_ITEMS } = await load("data/herbal-medicine.mjs");
const { MP_INGREDIENTS, MP_RECIPES } = await load("data/medica-plantarum.mjs");
const { SHELTER_GEAR_ITEMS } = await load("data/shelter-gear.mjs");
const { WEATHER_EVENTS } = await load("data/weather-events.mjs");
const { JUNGLE_KEYS } = await load("data/diseases.mjs");
const { REMEDIES } = await load("data/remedies.mjs");
const { EXPEDITION_POTIONS } = await load("data/potions.mjs");
const { GUIDE_KEYS } = await load("data/guides.mjs");
const { UPDATE_NOTES } = await load("update-notes.mjs");
const { VERSION } = await load("constants.mjs");
const { manualDocs } = await load("manual.mjs");

const page = Object.fromEntries(MANUAL_PAGES.map(([k, name, html]) => [k, { name, html, text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") }]));
const all = Object.values(page).map(p => p.text).join("\n");
const has = (key, ...parts) => { for (const t of parts) assert.ok(page[key].text.includes(t), `manual «${key}»: falta «${t}»`); };

// Cifras del Herbolario, el equipo, los remedios, el clima, las pociones y los guías.
has("hamund", `${HAMUND_HERBS.length} hierbas`, `${HERB_BIOMES.length} biomas`, `Medicina Herbal (${HERBAL_MEDICINE_ITEMS.length} preparados)`, `${MP_INGREDIENTS.length} ingredientes y ${MP_RECIPES.length} pociones`);
has("tools", `(${SHELTER_GEAR_ITEMS.length} objetos)`, `(${Object.keys(REMEDIES).length} remedios)`, `(${JUNGLE_KEYS.length} enfermedades)`, `(${WEATHER_EVENTS.length} sucesos)`);
assert.ok(page.gear.name.includes(`(${SHELTER_GEAR_ITEMS.length})`) && page.diseases.name.includes(`(${JUNGLE_KEYS.length})`));
const kinds = new Set(Object.values(EXPEDITION_POTIONS).map(p => p.kind));
has("potions", `${kinds.size} tipos`, `${Object.keys(EXPEDITION_POTIONS).length} pociones`);
has("journey", `${GUIDE_KEYS.length} guías`);
for (const p of Object.values(EXPEDITION_POTIONS).filter(p => p.tier === 2)) has("potions", es.Potion[p.key].Name);
assert.ok(es.Diag.weatherEvents.label.includes(`(${WEATHER_EVENTS.length})`), "diagnóstico: cuántos sucesos");

// Las CD de las enfermedades, las de las reglas (y +2 con la picadora de carne); una sola tabla.
for (const k of JUNGLE_KEYS) {
  const dc = DEFAULT_RULES.saves[k];
  has("diseases", `${es.Save[k]} ${dc} / ${dc + 2}`);
}
assert.ok(!page.saves.html.includes("<table"), "las enfermedades se detallan en su página, no dos veces");
has("repellent", `CD ${DEFAULT_RULES.saves.shivering}`);

// Reglas que cambiaron y no pueden volver a decirse como antes.
for (const bad of [/168 hierbas/, /360 objetos/, /44 (eventos|sucesos)/, /ya visitado/i, /revisitado/i, /[¡¿][^.!?]*[!?]\.\s/, /\b(vosotros|podéis|tenéis|vuestr[oa]s?)\b/, /agotamiento/i, /undefined|\[object/])
  assert.ok(!bad.test(all), `manual: queda ${bad}: ${all.match(bad)?.[0]}`);
has("feats", "Desgaste", "5 po");
has("settings", ...Object.values(es.Settings).filter(x => x?.Name).map(x => x.Name));
has("hud", "Alt + H", "Pedir favor");
for (const k of Object.keys(es.Activity)) has("camp", es.Activity[k].replace(/ \(.*/, ""));

// El historial sale de las notas de actualización.
const notes = changelogPage(UPDATE_NOTES);
assert.ok(notes.includes(VERSION) && notes.includes(Object.keys(UPDATE_NOTES)[1]), "la versión de hoy está en el historial");
const doc = manualDocs({ rules: { name: "x", pages: [] } })[0];
const ids = doc.pages.map(p => p._id);
assert.equal(new Set(ids).size, ids.length, "ids de página únicos");
assert.ok(ids.every(id => /^[A-Za-z0-9]{16}$/.test(id)));
assert.ok(doc.pages.find(p => p._id.startsWith("expManchangelog")).text.content.includes(UPDATE_NOTES[VERSION][0]));
assert.equal(doc.pages.at(-1).name, "Para macros");

// El journal de reglas: vocabulario y cifras del módulo.
const rules = fs.readFileSync(path.join(ROOT, "journal/reglas-de-viaje-chult-v3.json"), "utf8");
for (const bad of [/agotamiento/i, /revisitado/i, /ya visitados/i, /v1\.\d+/, /450 objetos/]) assert.ok(!bad.test(rules), `journal: queda ${bad}`);
console.log("manual-facts OK");
