import assert from "node:assert/strict";

globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: class {} } },
  utils: {
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => structuredClone(x),
    escapeHTML: (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  }
};
import { readFileSync } from "node:fs";
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const LANG = { es: flat(JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url)))), en: flat(JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url)))) };
const i18n = { lang: "es", localize: (k) => LANG[i18n.lang][k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), LANG[i18n.lang][k] ?? k) };
globalThis.game = {
  i18n,
  users: [{ id: "gm1", isGM: true }],
  settings: { get: () => undefined }
};
globalThis.Hooks = { on: () => {}, once: () => {}, callAll: () => {} };
globalThis.CONST = { CHAT_MESSAGE_STYLES: { OTHER: 0 } };

let posted = null;
globalThis.ChatMessage = {
  getWhisperRecipients: () => [{ id: "gm1" }],
  create: async (payload) => { posted = payload; return payload; }
};

const { runTestDay } = await import("../scripts/test-day.mjs");

// 1. High roll: storm / encounter / rare herb preview
const res = await runTestDay({ zone: "deepJungle", postChat: true, rand: () => 0.9 });
assert.equal(res.dryRun, true);
assert.equal(res.zone, "deepJungle");
assert.equal(res.biome, "swamp");
assert.equal(res.encounters.length, 3);
assert.ok(res.encounters.some(e => e.triggered), "Expected encounter on high roll");
assert.equal(res.forage.herb, null, "sin Armería y Botica no hay hierbas");
assert.ok(res.html.includes("Día de prueba"), "Expected Spanish title");
assert.ok(res.html.includes("Dry-run"), "Expected dry-run notice");

// Verify GM-only whisper card
assert.ok(posted, "Expected ChatMessage.create to be called");
assert.deepEqual(posted.whisper, ["gm1"]);
assert.equal(posted.messageMode, "gm");
assert.equal(posted.flags["expedicion-chult"].dryRun, true);

// 2. Low roll: clear weather, no encounters, no chat post
posted = null;
const res2 = await runTestDay({ zone: "coast", biome: "coast", postChat: false, rand: () => 0.05 });
assert.equal(res2.weather.sky, "clear");
assert.equal(res2.encounters.every(e => !e.triggered), true);
assert.equal(posted, null, "Expected no chat post when postChat=false");

// 3. Delegates to Armas/Herbolario when present
globalThis.game.modules = { get: (id) => (id === "armas-ampliadas" ? { active: true } : null) };
globalThis.HerbolarioAlquimia = {
  openHerbalism() {},
  hamund: {
    rollBiomeHerb: (biome, rarity) => ({ name: "Hierba de Prueba", rarity, biome, toxicity: "baja" })
  }
};
const res3 = await runTestDay({ zone: "jungle", postChat: false, rand: () => 0.5 });
assert.equal(res3.forage.herb.name, "Hierba de Prueba");
assert.ok(res3.html.includes("Armería y Botica Ampliadas"));

// 4. 1.41.0: en inglés no queda nada en español en la tarjeta (salvo los nombres de las hierbas, que son datos).
i18n.lang = "en";
delete globalThis.HerbolarioAlquimia;
const resEn = await runTestDay({ zone: "deepJungle", postChat: true, rand: () => 0.9 });
assert.ok(resEn.html.includes("Test day") && resEn.html.includes("Dry-run"), "título en inglés");
assert.ok(!/EXP\./.test(resEn.html), "sin claves sin traducir");
const plain = resEn.html.replace(resEn.forage.herb?.name ?? "\u0000", "");
for (const es of ["Día de prueba", "Clima", "Orientación", "Supervivencia", "Éxito", "Fallo", "Sin encuentro", "Pronóstico", "Puentes", "Entregaría", "refugio CD", "Refugio CD", "Fuego CD", "Sin penalizaciones"]) assert.ok(!plain.includes(es), `«${es}» en inglés`);
assert.equal(posted.speaker.alias, "Chult Expedition · Test");
assert.match(resEn.html, /class="exp-card[^"]*" data-kind="test-day"/);

console.log("TEST_DAY_OK", {
  zone: res.zone,
  herb: res.forage.herb?.name,
  encountersTriggered: res.encounters.filter(e => e.triggered).length
});
