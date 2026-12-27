/**
 * Rest Recovery (1.79.0). Con ese módulo activo, `longRest()` vuelve antes de haber guardado nada y lo guarda después, con los PG y el
 * cansancio calculados por él. Aquí hay uno que hace lo mismo que el de verdad (7.0.2): ni se adelanta nadie, ni se pierde lo nuestro.
 */
import assert from "node:assert/strict";
import { members, setState, user } from "./helpers/world.mjs";
import { hooks, liven, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
Hooks.off = (k, f) => { hooks[k] = (hooks[k] ?? []).filter(x => x !== f); };
Hooks.call = (k, ...a) => { for (const f of hooks[k] ?? []) if (f(...a) === false) return false; return true; };
const EXH = "system.attributes.exhaustion", HP = "system.attributes.hp.value";
const G = await imp("rest-guard"), D = await imp("diseases"), Day = await imp("day"), S = await imp("stay"), Saves = await imp("saves"), M = await imp("temper"), { replaceJourney } = await imp("journey");
game.socket = { emit() {}, on() {} }; game.users[Symbol.iterator] = () => [user][Symbol.iterator]();
const diary = { pages: [], getFlag: (_m, k) => k === "diary", createEmbeddedDocuments: async (_t, d) => { diary.pages.push(...d); return d; } };
game.messages = Object.assign([], { get: () => null, contents: [] }); game.journal = Object.assign([], { find: (f) => [diary].find(f), getName: () => diary }); game.actors[Symbol.iterator] = () => members[Symbol.iterator]();
let cancel = null;
Hooks.on("dnd5e.preRestCompleted", (a) => (a === cancel ? false : undefined)); // Heridas Graves: quien veló al grupo no descansa
D.initDiseases(); Saves.initSaves?.(); M.initTemper(); S.initStay();

let rr = true;
// dnd5e avisa a los ganchos antes de guardar, y un gancho puede cambiar lo que se guarda.
const save = async (a, data) => { const changes = foundry.utils.expandObject ? foundry.utils.expandObject(data) : nest(data); Hooks.call("preUpdateActor", a, changes, { isRest: true }, "gm"); await a.update(flat(changes)); };
const nest = (o) => { const out = {}; for (const [k, v] of Object.entries(o)) { const p = k.split("."); let t = out; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; } return out; };
const flat = (o, pre = "") => Object.entries(o).reduce((out, [k, v]) => (v && typeof v === "object" ? { ...out, ...flat(v, `${pre}${k}.`) } : { ...out, [pre + k]: v }), {});
const exh = (a) => Number(a.system.attributes.exhaustion) || 0;
Hooks.on("dnd5e.preRestCompleted", (a, result, config) => {
  if (!rr) return true;
  (async () => {
    await new Promise(r => setTimeout(r, 25));
    if (rr === "roto") throw new Error("se cayó");
    result.updateData[HP] = a.system.attributes.hp.max; result.updateData[EXH] = Math.max(0, exh(a) - 1);
    await save(a, result.updateData);
    Hooks.callAll("dnd5e.restCompleted", a, result, config);
  })().catch(() => {});
  return false;
});
const rest = (a) => async (config) => {
  a.rested = (a.rested ?? 0) + 1;
  const result = { type: "long", longRest: true, updateItems: [], updateData: { [HP]: a.system.attributes.hp.max, ...(a.noDrop ? {} : { [EXH]: Math.max(0, exh(a) - 1) }) } };
  if (Hooks.call("dnd5e.preRestCompleted", a, result, { type: "long", ...config }) === false) return result;
  await save(a, result.updateData);
  Hooks.callAll("dnd5e.restCompleted", a, result, config);
  return result;
};
for (const a of members) { liven(a); a.uuid ??= `Actor.${a.id}`; a.testUserPermission = () => true; a.statuses = new Set(); a.system.attributes.hp = { value: 5, max: 20 }; a.longRest = rest(a); }
const [ana, bru, ciri] = members;
const reset = () => { cancel = null; for (const a of members) { a.effects.length = 0; a.items.length = 0; a.noDrop = false; a.flags["expedicion-chult"] = {}; a.system.attributes.hp = { value: 5, max: 20 }; a.system.attributes.exhaustion = 2; a.system.currency = { gp: 9, sp: 0, cp: 0, ep: 0, pp: 0 }; } };

for (const mode of [false, true]) {
  rr = mode; const say = mode ? "con Rest Recovery" : "sin Rest Recovery";
  // 1. Cuando el descanso «termina», está guardado.
  reset();
  assert.equal(await G.fullRest(ana, { dialog: false }), true); assert.deepEqual([ana.system.attributes.hp.value, exh(ana)], [20, 1], say);
  assert.equal(G.restPending(ana), false);
  // 2. Lo que no se quita durmiendo, no se quita: quien no ha comido y quien dnd5e no deja recuperarse.
  reset(); await ana.setFlag("expedicion-chult", "malnourished", true); bru.noDrop = true;
  await G.fullRest(ana, {}); await G.fullRest(bru, {}); assert.deepEqual([exh(ana), exh(bru)], [2, 2], say);
  reset(); await G.fullRest(ana, {}); assert.equal(exh(ana), 1, "y a la noche siguiente ya no se acuerda");
  // 3. A quien otro módulo le quita el descanso no se le espera.
  reset(); cancel = ciri; const t = Date.now();
  assert.equal(await G.fullRest(ciri, {}), false); assert.ok(Date.now() - t < 500, "no se queda esperando"); assert.equal(exh(ciri), 2);
}
// 4. Si el otro módulo se cae a medias, la noche sigue.
{
  rr = "roto"; reset(); const t = Date.now(); assert.equal(await G.fullRest(ana, {}, { wait: 60 }), false); assert.ok(Date.now() - t < 500);
  rr = true; reset(); assert.equal(await G.fullRest(ana, {}), true, "y el siguiente va bien"); assert.equal(exh(ana), 1);
}
// 5. Un cansancio que sube (sed de Rest Recovery) no se tapa: solo se pone suelo.
{ reset(); G.holdRest(ana, { exhaustion: 2 }); const ch = { system: { attributes: { exhaustion: 4 } } }; Hooks.call("preUpdateActor", ana, ch, { isRest: true }); assert.equal(ch.system.attributes.exhaustion, 4);
  const other = { system: { attributes: { exhaustion: 0 } } }; Hooks.call("preUpdateActor", ana, other, {}); assert.equal(other.system.attributes.exhaustion, 0, "fuera de un descanso no se mete"); Hooks.callAll("dnd5e.restCompleted", ana, {}); }
// 6. Una noche entera en la posada: los Dados de Golpe del cuarto con baño y la cena se ponen después del descanso, no antes.
{
  rr = true; reset(); await replaceJourney({}); setDay(50); setState({ plan: {} }); partyActor.system.currency = { gp: 200, sp: 0, cp: 0, ep: 0, pp: 0 };
  await S.openStay(); for (const a of members) await S.chooseRoom(a.id, { inn: a === ana ? "lizard" : "", room: a === ana ? "suite" : "" });
  await S.chooseRoom(ana.id, { board: true });
  const cls = { id: "c1", type: "class", name: "Guerrera", system: { hd: { denomination: "d10", spent: 3 } } }; ana.items.push(cls); const got = []; ana.updateEmbeddedDocuments = async (_t, ups) => { got.push([ana.system.attributes.hp.value, ups]); };
  const r = await S.passNights(1); assert.equal(r.nights, 1);
  assert.deepEqual([ana.system.attributes.hp.value, exh(ana)], [20, 1]); assert.match(r.rested.map(x => x.text).join(" "), /15/, "el informe cuenta lo que hizo Rest Recovery");
  assert.deepEqual(got, [[20, [{ _id: "c1", "system.hd.spent": 0 }]]], "con el descanso ya guardado");
}
console.log("REST_RECOVERY_OK");
