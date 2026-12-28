/** 1.83.0: el compendio por carpetas, y el equipo y los platos también en inglés, con las mismas cifras que en español. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "./helpers/world.mjs";
import { liven } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`);
const G = await imp("data/shelter-gear"), M = await imp("data/meals"), E = await imp("data/gear-texts.en"), P = await imp("items-pack");
const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), nums = (h) => (plain(h).match(/\d+(?:d\d+)?/g) ?? []).join(" ");
const SPANISH = /[áéíóúñ¿¡«»]|\b(?:el|la|los|las|una?|del|con|para|que|usos?|po|hay|tiene[ns]?|ventaja|durante)\b/i;
const lang = game.i18n.lang, as = (l, f) => { game.i18n.lang = l; try { return f(); } finally { game.i18n.lang = lang; } };

// 1. Todo tiene su inglés, y con las mismas cifras, rasgo por rasgo.
assert.deepEqual(Object.keys(E.GEAR_EN).sort(), G.SHELTER_GEAR_ITEMS.map(i => i.key).sort()); assert.deepEqual(Object.keys(E.MEAL_EN).sort(), M.MEALS.map(m => m.id).sort());
for (const it of G.SHELTER_GEAR_ITEMS) {
  const en = E.GEAR_EN[it.key]; assert.equal(en.traits.length, it.traits.length, it.key); assert.ok(en.look && en.origin);
  it.traits.forEach(([, es], i) => { assert.equal(nums(en.traits[i][1]), nums(es), `${it.key}: ${en.traits[i][0]}`); assert.equal(/ventaja/.test(es.replace(/desventaja/g, "")), /(?<!dis)advantage/.test(en.traits[i][1]), `${it.key}: ventaja`); assert.equal(/<b>mitad/.test(es), /<b>(?:half|halved)/.test(en.traits[i][1]), `${it.key}: mitad`); });
}
for (const m of M.MEALS) assert.equal(nums(E.MEAL_EN[m.id].does), nums(m.does), m.id);

// 2. La ficha sale entera en un idioma.
for (const d of as("en", () => P.itemDocs())) { const t = plain(d.system.description.value).replace(/Volothamp Geddarm/g, ""); assert.doesNotMatch(d.name, /[áéíóúñ]/, d.name); assert.doesNotMatch(t, SPANISH, `${d.name}: ${t.match(SPANISH)?.[0]} en «${t.slice(0, 200)}»`); }
as("es", () => { const tarp = G.buildShelterGearItem(G.SHELTER_GEAR_BY_KEY.chultTarp); assert.equal(tarp.name, "Lona impermeable de Chult"); assert.match(tarp.system.description.value, /120 po.*Desgaste/s); });

// 3. Carpetas: cada cosa en una que existe, ninguna vacía y con nombre en los dos idiomas.
const L = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP]));
const folders = P.itemFolders(), docs = P.itemDocs(), ids = new Set(folders.map(f => f._id));
assert.equal(ids.size, folders.length); for (const f of folders) { assert.match(f._id, /^expFld[A-Za-z0-9]{10}$/); assert.doesNotMatch(f.name, /EXP\./); assert.ok(docs.some(d => d.folder === f._id), f.name); }
assert.ok(docs.every(d => ids.has(d.folder))); assert.equal(new Set(docs.map(d => d._id)).size, docs.length); for (const l of ["es", "en"]) assert.equal(Object.keys(L[l].Pack).length, folders.length);
assert.deepEqual(Object.values(P.GEAR_SHELF).flat().sort(), G.SHELTER_GEAR_ITEMS.map(i => i.key).sort(), "cada objeto, en una estantería y solo en una");

// 4. Lo repartido en español con Foundry en inglés pasa a inglés, una vez; lo que el DJ haya tocado, no.
const ana = liven({ id: "ana", flags: {}, system: { attributes: {} } }), es = (f) => { const { _id, ...d } = as("es", f); return d; };
const [tarp, mine, stew] = await ana.createEmbeddedDocuments("Item", [es(() => G.buildShelterGearItem(G.SHELTER_GEAR_BY_KEY.chultTarp)), es(() => G.buildShelterGearItem(G.SHELTER_GEAR_BY_KEY.waxCloak)), es(() => M.mealItemData(M.MEAL_BY_ID["ad-food-bork"]))]);
mine.name = "La capa de mi abuela"; mine.system.description.value += "<p>Nota del DJ.</p>";
const up = (it) => G.gearUpgrade(it) ?? M.mealUpgrade(it);
await G.refreshGearDescriptions([ana], [], up);
assert.equal(tarp.name, "Chult Waterproof Tarp"); assert.match(tarp.system.description.value, /Grand Souk/); assert.equal(mine.name, "La capa de mi abuela"); assert.match(mine.system.description.value, /Nota del DJ/); assert.match(stew.system.description.value, /no more food/);
assert.equal(await G.refreshGearDescriptions([ana], [], up), 0, "la segunda vez no toca nada");
console.log("GEAR_ENGLISH_OK");
