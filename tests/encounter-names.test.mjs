/** El nombre de un encuentro es un nombre, no el texto entero de la tabla (también en los días ya guardados). */
import assert from "node:assert/strict";
import "./helpers/world.mjs";
import "./helpers/live.mjs";

const { encounterName, inSentence } = await import("../scripts/encounter-names.mjs");
const { encounterCard, resultInfo } = await import("../scripts/encounters.mjs");
const { chronicleText } = await import("../scripts/chronicle.mjs");

// La fila de cocodrilos de la aventura, tal como llega de su tabla.
const crocs = "<p>Any character with a [[/skill prc 12 passive format=long]] or higher sees and hears @UUID[Compendium.dnd-tomb-annihilation.actors.Actor.toaCrocodile00000]{1d4 + 1 crocodiles} moments before they attack; all other characters are surprised. A crocodile can capsize a canoe and throw its occupants into the water by using its action and succeeding on a [[/check str skill=ath dc=15]].</p>";
assert.equal(encounterName(crocs), "Crocodiles");
assert.equal(encounterName(`<p>x</p><a class="content-link" data-uuid="a"><i class="fa-solid fa-user"></i> 2d6 giant frogs</a>`), "Giant frogs", "enlace ya montado");
assert.equal(encounterName("<p>@UUID[Actor.zzz] waits</p>"), "Waits", "enlace sin etiqueta");
assert.equal(encounterName("Tyrannosaurus Rex"), "Tyrannosaurus Rex", "un nombre se queda igual");
assert.equal(encounterName("R&D <3"), "R&D <3", "un símbolo suelto no es HTML");
assert.equal(encounterName("1d4 + 1 zombis"), "1d4 + 1 zombis", "en una tabla propia, la cantidad es del DJ");
const long = encounterName(`<p>${"palabra ".repeat(40)}</p>`);
assert.ok(long.length <= 61 && long.endsWith("…"), long);
for (const bad of ["", null, undefined, "<p></p>"]) assert.equal(encounterName(bad), "—");
// Los nombres del módulo salen en el idioma de quien lee, aunque se guardaran en otro.
assert.equal(encounterName("Caníbales"), "Cannibals");

// En la tabla, el nombre ya sale limpio.
assert.equal(resultInfo({ name: crocs, description: crocs }).name, "Crocodiles");
assert.equal(resultInfo({ name: "", description: crocs }).name, "Crocodiles");
assert.equal(resultInfo({ name: "", description: crocs }).text, crocs, "la regla de la fila no se pierde: va en la tarjeta del DJ");
assert.equal(resultInfo({ name: "Almiraj", description: "Una liebre con un cuerno los observa." }).text, undefined);
assert.ok(encounterCard({ slot: "morning", roll: 18, target: 16, zone: "river", draw: { ...resultInfo({ name: crocs, description: "" }) } }).includes(crocs));

// Y en la crónica, también con lo que ya se guardó mal.
const day = (n, names) => ({ day: n, zone: "jungle", hexes: 1, encounters: names.length, names, people: [] });
const text = chronicleText([day(45, [crocs]), day(46, ["Ghouls", "Caníbales", "—"]), day(47, ["1d4 + 1 zombis", "Estatua de Ubtao"])]).join("\n");
assert.doesNotMatch(text, /[<>@[\]{}]|DND5E/);
assert.match(text, /crocodiles, ghouls, cannibals, 1d4 \+ 1 zombis and statue of Ubtao|crocodiles, ghouls, cannibals/i);
assert.equal(inSentence("Ghouls"), "ghouls"); assert.equal(inSentence("Artus Cimber"), "Artus Cimber"); assert.equal(inSentence("Yuan-ti"), "yuan-ti");
// La lista del módulo y la de cada idioma van a la par, y toda tabla propia está en ella.
const { readFileSync } = await import("node:fs");
const { KNOWN_ENCOUNTERS } = await import("../scripts/data/encounter-names.mjs"), { ENCOUNTER_TABLES } = await import("../scripts/data/tables.mjs");
const samples = (l) => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.TestDay.Samples.split("|");
assert.deepEqual(samples("es"), [...KNOWN_ENCOUNTERS]); assert.equal(samples("en").length, KNOWN_ENCOUNTERS.length);
for (const t of Object.values(ENCOUNTER_TABLES)) for (const r of t.results) assert.ok(KNOWN_ENCOUNTERS.includes(r.name), r.name);
console.log("ENCOUNTER_NAMES_OK");
