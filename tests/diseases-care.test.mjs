/**
 * Pulido de las enfermedades (1.14.1): siguiente fase en la tarjeta de salvaciones, botón «Exponer» que se marca al
 * usarlo, sin PG en el descanso largo (temblores y paludismo 3), curar con magia (tarjeta para el DM), incubación visible
 * para el DM y la actividad «Cuidar enfermos» (ventaja en las salvaciones de la mañana).
 * Uso: node tests/diseases-care.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = a ?? {}; for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);

globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { this.total = 3; return this; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONST = { ACTIVE_EFFECT_MODES: { OVERRIDE: 5, ADD: 2 } };
const posted = [];
globalThis.ChatMessage = { create: async (d) => { const m = { id: `m${posted.length + 1}`, ...d }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(m, k, v); }; m.setFlag = async (mod, k, v) => { m.flags ??= {}; m.flags[mod] ??= {}; setProperty(m.flags[mod], k, v); }; posted.push(m); return m; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 10], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.featsAuto", true]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true, targets: new Set() }, users: { activeGM: null, filter: (f) => [game.user].filter(f) },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null }, messages: { get: () => null },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;

function mkActor(id) {
  const a = { id, name: id, type: "character", flags: {}, system: { attributes: { exhaustion: 0, hp: { value: 10, max: 30 } }, skills: { med: { total: 5 } } }, effects: [], isOwner: true };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.unsetFlag = async (m, k) => { const p = k.split("."); const o = p.slice(0, -1).reduce((x, q) => x?.[q], a.flags[m] ?? {}); if (o) delete o[p.at(-1)]; };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { id: foundry.utils.randomID(), disabled: false, ...structuredClone(d) }; a.effects.push(e); return e; });
  a.updateEmbeddedDocuments = async (_t, ups) => ups.map(u => { const e = a.effects.find(x => x.id === u._id); for (const [k, v] of Object.entries(u)) if (k !== "_id") setProperty(e, k, v); return e; });
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) a.effects.splice(a.effects.findIndex(e => e.id === id), 1); };
  return a;
}
const party = ["ana", "beto", "caro"].map(mkActor);
const [ana, beto, caro] = party;
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));

const D = await imp("diseases.mjs");
const { nextStage } = await imp("data/diseases.mjs");

// 1. Siguiente fase (la tarjeta de salvaciones la enseña antes de aplicarla).
assert.equal(nextStage("dysentery", 2, { success: true, total: 12, dc: 11 }), 1);
assert.equal(nextStage("dysentery", 2, { success: true, total: 16, dc: 11 }), 0, "por 5: curado");
assert.equal(nextStage("dysentery", 3, { success: false, total: 4, dc: 11 }), 4, "tope 4");
assert.equal(nextStage("blinding", 4, { success: true, total: 30, dc: 12 }), 4, "ceguera fija");
const { saveOutcome } = await imp("saves.mjs");
await D.applyDisease(ana, "dysentery", { stage: 2 });
assert.match(saveOutcome({ kind: "dysenteryCure", success: true, total: 12, dc: 11 }, ana), /Disease\.StageChange.*"from":2.*"to":1/);
assert.match(saveOutcome({ kind: "dysenteryCure", success: true, total: 20, dc: 11 }, ana), /Disease\.Cured/);
assert.match(saveOutcome({ kind: "flyPox", success: false }, ana), /Save\.Sick/, "contagio: igual que antes");

// 2. «Exponer» se marca al usarlo.
const enc = { id: "e1", flags: {}, content: `<div class="exp-buttons"><button type="button" class="exp-btn" data-action="exp-expose" data-kind="flyPox" data-gm-only><i class="fa-solid fa-virus"></i> Exponer</button><button type="button" class="exp-btn" data-action="exp-enc-play" data-gm-only>Jugar</button></div>` };
enc.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(enc, k, v); };
enc.setFlag = async (m, k, v) => { enc.flags[m] ??= {}; setProperty(enc.flags[m], k, v); };
await D.exposeFromCard(enc, "flyPox");
assert.doesNotMatch(enc.content, /data-action="exp-expose"/, "el botón ya no está");
assert.match(enc.content, /exp-enc-play/, "los demás botones siguen");
assert.match(enc.content, /Disease\.Exposed/);

// 3. Sin PG en el descanso largo: temblores (libro) y paludismo desde la fase 3.
assert.equal(D.preventsHealing(beto), false);
await D.applyDisease(beto, "malaria", { stage: 3, incubate: false, exhaustion: false });
assert.equal(D.preventsHealing(beto), true);
D.onPreRest(beto, { longRest: true }, { type: "long" });
beto.system.attributes.hp.value = 30;                        // el descanso lo cura…
await D.onRestDone(beto, { longRest: true }, { type: "long" });
assert.equal(beto.system.attributes.hp.value, 10, "…y se deshace");
D.onPreRest(beto, {}, { type: "short" });
beto.system.attributes.hp.value = 15;
await D.onRestDone(beto, {}, { type: "short" });
assert.equal(beto.system.attributes.hp.value, 15, "el corto no se toca");
// Heridas Graves cancela el descanso largo de quien veló al grupo (preRestCompleted → false): no llega restCompleted.
// Si después se cura, su siguiente descanso largo no debe devolverle los PG de entonces.
beto.system.attributes.hp.value = 12;
D.onPreRest(beto, { longRest: true }, { type: "long" });       // enfermo: guarda 12… y HG cancela el descanso
await D.cureDisease(beto, "malaria");
assert.equal(D.preventsHealing(beto), false);
beto.system.attributes.hp.value = 20;
D.onPreRest(beto, { longRest: true }, { type: "long" });
beto.system.attributes.hp.value = 40;                          // ya sano: el descanso lo cura
await D.onRestDone(beto, { longRest: true }, { type: "long" });
assert.equal(beto.system.attributes.hp.value, 40, "un descanso cancelado no deja PG guardados para el siguiente");
await D.applyDisease(beto, "malaria", { stage: 3, incubate: false, exhaustion: false });

// 4. Curar con magia: tarjeta para el DM con un botón por enfermedad; «Sanar» las cura todas.
const lr = { item: { name: "Restablecimiento menor", system: { identifier: "lesser-restoration" } }, actor: caro };
const card = await D.onCureSpell(lr);
assert.ok(card, "tarjeta");
assert.deepEqual(card.whisper, ["gm"], "sólo el DM");
assert.match(card.content, /data-action="exp-cure"[^>]*data-actor="ana"[^>]*data-kind="dysentery"/);
assert.match(card.content, /data-actor="beto"[^>]*data-kind="malaria"/);
assert.equal(await D.onCureSpell({ item: { name: "Bola de fuego", system: { identifier: "fireball" } }, actor: caro }), null);
await D.cureFromCard(card, "ana", "dysentery");
assert.equal(D.diseaseStage(ana, "dysentery"), 0, "curada");
assert.doesNotMatch(card.content, /data-actor="ana"[^>]*data-kind="dysentery"/, "su botón desaparece");
const healCard = await D.onCureSpell({ item: { name: "Sanar", system: { identifier: "heal" } }, actor: caro });
assert.match(healCard.content, /data-kind="all"/, "Sanar: «todas»");

// 5. El DM ve quién incuba (el jugador no).
ana.flags["expedicion-chult"] = { incubating: { malaria: 14 } };
assert.deepEqual(D.incubatingOf(ana), [{ key: "malaria", day: 14 }]);

// 6. Cuidar enfermos: Medicina contra la CD más alta de las enfermedades del grupo; éxito → ventaja al amanecer.
const camp = await imp("camp.mjs");
const rules = structuredClone(DEFAULT_RULES);
assert.ok(camp.availableActivities({ zone: "jungle", pace: "normal", travelled: true, rules }).includes("nurse"), "hay enfermos: se ofrece");
assert.equal(camp.activityDC("nurse", { zone: "jungle", rules }).dc, 14, "paludismo 14 (beto) > nada más");
for (const a of party) a.effects.length = 0;
assert.ok(!camp.availableActivities({ zone: "jungle", pace: "normal", travelled: true, rules }).includes("nurse"), "nadie enfermo: no");
await D.applyDisease(beto, "fungal", { stage: 1 });
await D.markNursed({ camp: { results: { caro: { key: "nurse", success: true } } } });
assert.equal(!!beto.getFlag("expedicion-chult", "nursed"), true);
const { saveSpec } = await imp("saves.mjs");
assert.equal(saveSpec("fungalCure", beto, { rules: DEFAULT_RULES }).advantage, true, "ventaja por los cuidados");
await D.markNursed({ camp: { results: {} } });
assert.equal(!!beto.getFlag("expedicion-chult", "nursed"), false, "sólo esa mañana");
assert.equal(saveSpec("fungalCure", beto, { rules: DEFAULT_RULES }).advantage, false);

console.log("diseases-care.test.mjs: all assertions passed");
