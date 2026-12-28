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

// Las hierbas son de otro módulo. Cifras del equipo, los remedios, el clima, las pociones y los guías.
has("city", ...Object.keys(es.City.Dive).map(k => es.City.Dive[k].Name), "Savras, Sune, Gond o Tymora", "2.17.0");
has("hamund", "Armería y Botica Ampliadas", es.Camp.HerbItem);
has("tools", `(${SHELTER_GEAR_ITEMS.length} objetos)`, `(${Object.keys(REMEDIES).length} remedios)`, `(${JUNGLE_KEYS.length} enfermedades)`, `(${WEATHER_EVENTS.length} sucesos)`);
assert.ok(page.gear.name.includes(`(${SHELTER_GEAR_ITEMS.length})`) && page.diseases.name.includes(`(${JUNGLE_KEYS.length})`));
const kinds = new Set(Object.values(EXPEDITION_POTIONS).map(p => p.kind));
has("potions", `${kinds.size} tipos`, `${Object.keys(EXPEDITION_POTIONS).length} pociones`);
has("journey", `${GUIDE_KEYS.length} guías`);
for (const p of Object.values(EXPEDITION_POTIONS).filter(p => p.tier === 2)) has("potions", es.Potion[p.key].Name);
assert.ok(es.Diag.weatherEvents.label.includes(`(${WEATHER_EVENTS.length})`), "diagnóstico: cuántos sucesos");

// Cada suceso del clima: su renglón en el manual y su texto en la tarjeta dicen todo lo que hace, con las cifras que aplica.
{
  const { EVENTS, GEAR_WEAR_EVENTS, HAZE_EVENTS, SLOG_EVENTS, weatherMods } = await load("data/weather-events.mjs"), en = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8")).EXP;
  const rows = Object.fromEntries([...page.weather.html.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map(c => c[1].replace(/<[^>]+>/g, "").trim())).filter(c => c.length === 3).map(c => [c[0], c[2]]));
  const ES = { nav: /orienta|navega/i, hunt: /caza/i, forage: /forraje/i, water: /agua/i, fish: /pesca/i, explore: /explor/i, watchDay: /vig[ií]a/i, watchNight: /vig[ií]a/i, extraWater: /gal/i, canoeHex: /canoa/i, herb: /hierba/i, wear: /desgast/i, slog: /barro/i };
  const EN = { nav: /navig|\bnav\b/i, hunt: /hunt/i, forage: /forag/i, water: /water/i, fish: /fish/i, explore: /explor/i, watchDay: /watch|lookout/i, watchNight: /watch|lookout/i, extraWater: /gal/i, canoeHex: /canoe/i, herb: /herb/i, wear: /wear|worn/i, slog: /mud/i };
  const num = (t, n) => new RegExp(`(?<!\\d)${Math.abs(n)}(?!\\d)`).test(t);
  for (const k of Object.keys(EVENTS)) {
    const m = weatherMods({ event: k, sky: "light", temp: "humid", zone: "jungle" }, DEFAULT_RULES), row = rows[es.Weather.Event[k]];
    assert.ok(row, `manual, clima: falta «${es.Weather.Event[k]}»`);
    const got = { ...Object.fromEntries(["nav", "hunt", "forage", "water", "fish", "explore"].map(f => [f, m[f].reduce((n, p) => n + p.value, 0)])), ...Object.fromEntries(["watchDay", "watchNight", "extraWater", "canoeHex", "herb"].map(f => [f, m[f]])) };
    for (const [f, n] of Object.entries(got).filter(([, n]) => n)) {
      // «Calima» resume orientación y caza +2 y vigías −5 de día; está explicada en la ceniza volcánica.
      if (!(/calima/i.test(row) && HAZE_EVENTS.includes(k) && ["nav", "hunt", "watchDay"].includes(f))) assert.ok(ES[f].test(row) && num(row, n), `manual, ${k}: ${f} ${n}: ${row}`);
      for (const [text, RE] of [[es.Weather.Effect[k], ES], [en.Weather.Effect[k], EN]]) assert.ok(RE[f].test(text) && num(text, n), `tarjeta, ${k}: ${f} ${n}: ${text}`);
    }
    if (GEAR_WEAR_EVENTS.includes(k)) for (const [text, RE] of [[es.Weather.Effect[k], ES], [en.Weather.Effect[k], EN]]) assert.ok(RE.wear.test(text), `tarjeta, ${k}: desgaste`);
    if (SLOG_EVENTS.includes(k)) assert.ok(ES.slog.test(row), `manual, ${k}: barro`);
  }
}
has("api", `${JUNGLE_KEYS.length} enfermedades`);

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
// La moral: cada rasgo, velada, gusto y número del módulo está en el manual, y nada que ya no exista.
{
  const D = await load("data/temper.mjs"), M = es.Temper, rows = (key) => [...page[key].html.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map(c => c[1].replace(/<[^>]+>/g, "").trim())).filter(c => c.length);
  const names = (g, keys) => keys.map(k => M[g][k].Name ?? M[g][k]), first = (key) => rows(key).map(c => c[0]);
  has("temper", `${D.VIRTUE_KEYS.length} virtudes`, `${D.FLAW_KEYS.length} falencias`, `${D.VIGIL_KEYS.length} veladas`, `CD ${D.HOLD_DC}`, `CD ${D.HALF_DC}`, `Medicina CD ${D.TALK_DC}`, `hasta ${D.STEADY_MIN}`, `2 a ${D.DEEP_TO}`, `${D.HALF_AT} a ${D.STEADY_AT - 1}`, `${D.STEADY_AT} a 18`);
  has("tempertest", `${D.QUIZ.length} preguntas`);
  for (const n of [...names("Virtue", D.VIRTUE_KEYS), ...names("Flaw", D.FLAW_KEYS), ...names("Vigil", D.VIGIL_KEYS)]) assert.equal(first("temper").filter(x => x === n).length, 1, `manual, moral: «${n}»`);
  assert.deepEqual(first("tempertest").sort(), [...names("Like", D.LIKES), ...names("Hate", D.HATES)].sort());
  // Qué velada le va bien a cada falencia.
  const good = Object.fromEntries(rows("temper").filter(c => names("Vigil", D.VIGIL_KEYS).includes(c[0])).map(c => [c[0], c[2]]));
  for (const k of D.FLAW_KEYS) for (const v of D.VIGIL_KEYS.filter(x => x !== "truths")) assert.equal(good[M.Vigil[v].Name].includes(M.Flaw[k].Name), D.FLAWS[k].soothe === v, `${k} y ${v}`);
}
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
