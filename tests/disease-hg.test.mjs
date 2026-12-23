/**
 * Puente con Heridas Graves (1.15.0): las enfermedades salen en la clínica de HG, se tratan por paciente con Medicina,
 * los remedios de la selva dan +1d4 a la salvación y el historial del paciente las apunta.
 * Uso: node tests/disease-hg.test.mjs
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


// Heridas Graves de mentira: sólo lo que usa el puente (registro de proveedores e historial).
const hgLogged = [];
let provider = null;
const hgModule = { active: true, api: { afflictions: {
  register: (p) => { provider = p; return p.id; },
  log: async (actor, text, opts) => { hgLogged.push({ actor: actor.id, text, tone: opts?.tone }); }
}, openClinic: (o) => { hgOpened.push(o); } } };
const hgOpened = [];
const withHG = (on) => { game.modules.get = (id) => (on && id === "heridas-graves" ? hgModule : null); };

const D = await imp("diseases.mjs");
const C = await imp("disease-care.mjs");
const S = await imp("saves.mjs");
const camp = await imp("camp.mjs");
C.initDiseaseCare();
const rules = structuredClone(DEFAULT_RULES);
const MOD = "expedicion-chult";

// 1. Sin Heridas Graves no hay puente: «Cuidar enfermos» sigue siendo la tirada de grupo.
withHG(false);
assert.equal(C.hgCare(), false);
assert.equal(C.registerWithHG(), false);
await D.applyDisease(ana, "dysentery");
await D.setDiseaseStage(ana, "dysentery", 2);
assert.equal(camp.activityDC("nurse", { zone: "jungle", rules }).dc, 13, "sin HG: tirada de grupo");
assert.equal(hgLogged.length, 0);

// 2. Con Heridas Graves: se registra como proveedor y lista las enfermedades con fase, CD y día.
withHG(true);
assert.equal(C.hgCare(), true);
assert.equal(C.registerWithHG(), true);
assert.equal(provider.id, MOD);
await D.applyDisease(beto, "shivering");
const [dys] = provider.list(ana);
assert.equal(dys.key, "dysentery");
assert.equal(dys.stage, 2);
assert.equal(dys.maxStage, 4);
assert.equal(dys.dc, 13);
assert.equal(dys.since, 10);
assert.equal(dys.treated, false);
assert.ok(dys.summary.includes("Disease.Stages.dysentery.2"));
const [shiv] = provider.list(beto);
assert.equal(shiv.key, "shivering");
assert.equal(shiv.maxStage, 4, "mal de los temblores tiene 4 fases");
assert.deepEqual(provider.list(caro), []);

// 3. Con HG, «Cuidar enfermos» no tira en grupo: se trata a cada enfermo en la clínica.
assert.equal(camp.activityDC("nurse", { zone: "jungle", rules }), null);
const nurseRes = await camp.rollActivity(caro, "nurse", { zone: "jungle", rules, pace: "normal", weather: {} });
assert.equal(nurseRes.hg, true);
await D.markNursed({ camp: { results: { caro: nurseRes } } });
assert.equal(!!ana.getFlag(MOD, "nursed"), false, "la actividad en modo HG no da ventaja a todos");

// 4. Tratar con éxito: ventaja en la próxima salvación de esa enfermedad (no de otras).
let out = await provider.treat(ana, "dysentery", { result: "advantage", total: 14, dc: 11, healerName: "Caro" });
assert.equal(out.result, "advantage");
assert.equal(provider.list(ana)[0].treated, true);
let spec = S.saveSpec("dysenteryCure", ana, { rules });
assert.equal(spec.advantage, true);
assert.equal(spec.treated, true);
assert.equal(S.saveSpec("dysentery", caro, { rules }).advantage, false);

// 5. Por 10 o más: baja una fase en el acto (y la ventaja sigue).
await D.applyDisease(caro, "fungal");
await D.setDiseaseStage(caro, "fungal", 3);
out = await provider.treat(caro, "fungal", { result: "improve", total: 23, dc: 13, healerName: "Ana" });
assert.equal(out.result, "improve");
assert.equal(D.diseaseStage(caro, "fungal"), 2);
assert.equal(provider.list(caro)[0].treated, true);
// En las del libro no hay fase que bajar: se queda en ventaja.
out = await provider.treat(beto, "shivering", { result: "improve", total: 30, dc: 10, healerName: "Ana" });
assert.equal(out.result, "improve");
assert.equal(S.saveSpec("shiveringCure", beto, { rules }).advantage, false);
// Fallar no deja nada.
await D.applyDisease(caro, "malaria", { incubate: false });
out = await provider.treat(caro, "malaria", { result: "botch", total: 3, dc: 12, healerName: "Ana" });
assert.equal(out.result, "botch");
assert.equal(provider.list(caro).find(a => a.key === "malaria").treated, false);
// Fase 1 tratada por 10 o más: se cura.
await D.applyDisease(ana, "blinding");
out = await provider.treat(ana, "blinding", { result: "improve", total: 25, dc: 12, healerName: "Caro" });
assert.equal(D.diseaseStage(ana, "blinding"), 0, "de fase 1 a curada");

// 6. Remedios de la selva: uno por enfermedad, con su bandera, para fabricar en HG.
const remedies = provider.remedies();
assert.equal(remedies.length, 20, "20 enfermedades");
const bark = remedies.find(r => r.data.flags[MOD].remedy === "malaria");
assert.ok(bark);
assert.equal(bark.data.type, "consumable");
assert.ok(bark.data.system.price.value > 0);
assert.ok(bark.data.system.activities[C.REMEDY_ACTIVITY_ID]);
assert.deepEqual(new Set(remedies.map(r => r.data.flags[MOD].remedy)), new Set(["ashLung","blinding","bloodRot","bogRot","boneAche","cackleFever","dengue","dysentery","flyPox","fungal","greenRot","jungleScab","leeches","malaria","mist","redSlough","riverBlind","shivering","swampMadness","venomFever"]));

// 7. Tomar un remedio: +1d4 a la próxima salvación de esa enfermedad. Sin la enfermedad, no se gasta.
const item = { id: "r1", name: "Corteza", actor: caro, flags: { [MOD]: { remedy: "malaria" } }, system: { quantity: 2 } };
item.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(item, k, v); };
item.delete = async () => { item.deleted = true; };
await C.takeRemedy(item);
assert.equal(item.system.quantity, 1);
assert.equal(!!caro.getFlag(MOD, "remedy.malaria"), true);
spec = S.saveSpec("malariaCure", caro, { rules });
assert.equal(spec.remedy, true);
const wrong = { ...item, actor: beto, system: { quantity: 1 } };
await assert.rejects(() => C.takeRemedy(wrong), /Remedy.NotSick/);
assert.equal(wrong.system.quantity, 1);
// Desde la hoja: la actividad del remedio se intercepta (no se usa la normal de dnd5e).
assert.equal(C.onPreUseRemedy({ item: { flags: {} } }), undefined);

// 8. La salvación de la mañana gasta la ventaja del tratamiento y el remedio.
await D.resolveDiseaseSave(caro, "malariaCure", true, { total: 13, dc: 12 });
assert.equal(!!caro.getFlag(MOD, "remedy.malaria"), false);
await D.resolveDiseaseSave(ana, "dysenteryCure", false, { total: 5, dc: 11 });
assert.equal(!!ana.getFlag(MOD, "treated.dysentery"), false);
assert.equal(S.saveSpec("dysenteryCure", ana, { rules }).advantage, false);

// 9. El historial de HG recibe contagios, cambios de fase y curas.
assert.ok(hgLogged.some(e => e.actor === "beto" && e.tone === "bad"), "contagio");
assert.ok(hgLogged.some(e => e.actor === "ana" && e.tone === "good"), "cura o mejora");

// 10. Objetos de Heridas Graves que cambian las salvaciones contra enfermedades (contagio y la de cada mañana):
// el Yelmo del Caballero Vampiro da ventaja y el Amuleto de la Quimera, desventaja (puestos y sintonizados).
{
  const { detectNeeds } = await imp("needs.mjs");
  const dora = mkActor("dora");
  const helm = { name: "Helm of the Vampire Knight", system: { identifier: "helm-vampire-knight", equipped: true, attunement: "required", attuned: true } };
  const amulet = { name: "Amuleto de la Quimera", system: { identifier: "amulet-of-the-chimera", equipped: true, attunement: "required", attuned: true } };
  dora.items = [helm];
  assert.equal(detectNeeds(dora).diseaseAdvantage, true, "yelmo: ventaja");
  assert.equal(S.saveSpec("dysentery", dora, { rules }).advantage, true, "yelmo: ventaja al contagio");
  assert.equal(S.saveSpec("shivering", dora, { rules }).advantage, true, "yelmo: ventaja (libro)");
  await D.applyDisease(dora, "dysentery", { exhaustion: false });
  assert.equal(S.saveSpec("dysenteryCure", dora, { rules }).advantage, true, "yelmo: ventaja en la de cada mañana");
  helm.system.attuned = false;
  assert.equal(detectNeeds(dora).diseaseAdvantage, false, "sin sintonizar no cuenta");
  dora.items = [amulet];
  assert.equal(detectNeeds(dora).diseaseDisadvantage, true, "amuleto: desventaja");
  assert.equal(S.saveSpec("dysentery", dora, { rules }).disadvantage, true, "amuleto: desventaja al contagio");
  assert.equal(S.saveSpec("dysenteryCure", dora, { rules }).disadvantage, true, "amuleto: desventaja en la de cada mañana");
  assert.equal(S.saveSpec("mistCure", dora, { rules }).disadvantage, true, "amuleto: también en las del libro");
  assert.equal(S.saveSpec("dehydration", dora, { rules }).disadvantage, false, "no en las que no son de enfermedad");
  assert.match(S.specLabel(S.saveSpec("dysentery", dora, { rules })), /Save\.Disadvantage/);
}

// 11. Clima vivo: humo de ceniza o incendio a ritmo rápido (CON, cansancio al fallar; no a los inmunes al cansancio).
{
  assert.ok(S.EXHAUSTION_KINDS.includes("smoke"));
  const sp = S.saveSpec("smoke", ana, { rules });
  assert.equal(sp.dc, 11); assert.equal(sp.ability, "con");
  assert.equal(S.saveSpec("smoke", ana, { rules, meatgrinder: true }).dc, 13);
  const eli = mkActor("eli"); eli.flags["expedicion-chult"] = { needs: { exhaustionImmune: true } };
  assert.equal(S.saveSpec("smoke", eli, { rules }), null);
  const { weatherSupperSaves } = await imp("consume.mjs");
  const fast = { plan: { pace: "fast" }, inPlace: false, weather: { sky: "light", event: "volcanicAsh" } };
  assert.deepEqual(weatherSupperSaves(fast, ["ana", "beto"], rules), [{ actorId: "ana", kind: "smoke" }, { actorId: "beto", kind: "smoke" }]);
  assert.deepEqual(weatherSupperSaves({ ...fast, plan: { pace: "normal" } }, ["ana"], rules), [], "a ritmo normal no");
  assert.deepEqual(weatherSupperSaves({ ...fast, inPlace: true }, ["ana"], rules), [], "sin marchar no");
  assert.deepEqual(weatherSupperSaves({ ...fast, weather: { sky: "light" } }, ["ana"], rules), [], "sin humo no");
}

console.log("disease-hg OK");
