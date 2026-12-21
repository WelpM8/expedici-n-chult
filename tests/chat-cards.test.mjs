// 1.41.0: tarjetas del chat con el marco nuevo (medallón del icono, botones xp-btn) y la de «Refugio y fuego»
// hecha con card() y textos traducidos (antes salía en español con la mesa en inglés y sin escapar el nombre).
import assert from "node:assert/strict";
import { members } from "./helpers/world.mjs";

const { card } = await import("../scripts/chat.mjs");
const html = card({ icon: "fa-solid fa-sun", title: "Day <1>", subtitle: "Jungle", tone: "good", kind: "dawn",
  rows: [{ label: "Weather", value: "Rain", tone: "bad" }], buttons: [{ action: "rollX", label: "Roll", icon: "fa-solid fa-dice", gmOnly: true }] });
assert.match(html, /^<div class="exp-card exp-good" data-kind="dawn">/);
assert.match(html, /<span class="exp-card-ico"><i class="fa-solid fa-sun"[^>]*><\/i><\/span>/, "medallón del icono");
assert.match(html, /<h3>Day &lt;1&gt;<\/h3>/, "título escapado");
assert.match(html, /<button type="button" class="exp-btn xp-btn" data-action="rollX" data-gm-only/, "botón con el marco y solo DJ");
assert.match(html, /<div class="exp-row exp-bad"><dt>Weather<\/dt><dd>Rain<\/dd><\/div>/);

// Refugio y fuego en inglés, con el nombre escapado.
const posted = [];
globalThis.ChatMessage = { create: async (d) => { posted.push(d); return d; } };
const { runShelterAndFireCheck } = await import("../scripts/weather.mjs");
const hero = { ...members[0], name: "Azaka <b>", system: { skills: { sur: { total: 3 } }, abilities: { con: { save: 1 } }, attributes: { exhaustion: 0 } }, items: [], update: async () => {} };
const seq = [20, 18];
await runShelterAndFireCheck({ actor: hero, weather: { sky: "heavy", temp: "hot" }, useTinderbox: false, rollFn: async () => seq.shift() ?? 10 });
assert.equal(posted.length, 1, "una tarjeta");
const c = posted[0].content;
assert.match(c, /class="exp-card[^"]*" data-kind="shelter-fire"/);
assert.match(c, /Azaka &lt;b&gt;/, "nombre escapado");
for (const es of ["Refugio", "Fuego", "Éxito", "Encendido", "Apagado", "El grupo", "Campamento"]) assert.ok(!c.includes(es), `sin «${es}» en inglés`);
assert.ok(!String(posted[0].speaker?.alias ?? "").includes("Campamento"));
assert.match(c, /Shelter/);
console.log("chat-cards OK");
