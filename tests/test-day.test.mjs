import assert from "node:assert/strict";

globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: class {} } },
  utils: {
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => structuredClone(x),
    escapeHTML: (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  }
};
globalThis.game = {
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
assert.ok(res.forage.herb, "Expected herb preview");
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
globalThis.HerbolarioAlquimia = {
  hamund: {
    rollBiomeHerb: (biome, rarity) => ({ name: "Hierba de Prueba", rarity, biome, toxicity: "baja" })
  }
};
const res3 = await runTestDay({ zone: "jungle", postChat: false, rand: () => 0.5 });
assert.equal(res3.herbSource, "armas-ampliadas");
assert.equal(res3.forage.herb.name, "Hierba de Prueba");
assert.ok(res3.html.includes("Armería y Botica Ampliadas"));

console.log("TEST_DAY_OK", {
  zone: res.zone,
  herb: res.forage.herb?.name,
  encountersTriggered: res.encounters.filter(e => e.triggered).length,
  externalSource: res3.herbSource
});
