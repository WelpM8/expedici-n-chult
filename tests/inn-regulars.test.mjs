/** 1.82.0: el trato de cada posada, lo que da, los encargos, y dos arreglos: quien no come y las tiradas con Inspiración Heroica. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, user } from "./helpers/world.mjs";
import { dice, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const D = await imp("data/inn-regulars"), I = await imp("data/inns"), K = await imp("inn-regulars"), S = await imp("stay"), J = await imp("inn-journal"), V = await imp("apps/stay-view"), M = await imp("temper"), Saves = await imp("saves"), H = await imp("hud");
const { replaceJourney, readJourney } = await imp("journey"), { getReserve } = await imp("supplies"), { purseCp } = await imp("feats"), { getDay } = await imp("toa");
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.system.attributes.hp = { value: 20, max: 20 }; a.longRest = async () => { a.system.attributes.exhaustion = Math.max(0, a.system.attributes.exhaustion - 1); }; }
const [ana, bru] = members, esc = foundry.utils.escapeHTML, diary = { getFlag: (_m, k) => k === "diary", createEmbeddedDocuments: async (_t, d) => d };
game.socket = { emit() {}, on() {} }; game.users[Symbol.iterator] = () => [user][Symbol.iterator](); game.actors[Symbol.iterator] = () => members[Symbol.iterator](); game.journal = Object.assign([], { find: (f) => [diary].find(f), getName: () => diary }); game.messages = Object.assign([], { get: () => null, contents: [] });
game.users.filter = () => [user]; Saves.initSaves?.(); M.initTemper(); S.initStay(); V.initStayView();
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; }, last = () => messages.at(-1).content, L = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Inn]));
const id = (inn, k) => J.innBook(inn).menu.find(m => m.fare?.key === k).id, line = (inn, k) => J.innBook(inn).menu.find(m => m.fare?.key === k), fresh = async (inns = {}) => { await replaceJourney({ inns }); setDay(50); setState({ plan: {} }); dice.queue = []; dice.value = 1; partyActor.system.currency = { gp: 500, sp: 0, cp: 0, ep: 0, pp: 0 }; for (const a of members) { a.items.length = 0; a.effects.length = 0; a.system.attributes.exhaustion = 0; a.flags["expedicion-chult"] = {}; } await S.openStay(); };

// 1. Textos: tres tratos por casa, un regalo cada uno y todos los encargos, en los dos idiomas.
for (const l of ["es", "en"]) {
  assert.equal(Object.keys(L[l].Known.Level).length, D.KNOWN_AT.length + 1); assert.deepEqual(Object.keys(L[l].Known.Perk).sort(), Object.values(D.PERKS).flat().sort());
  for (const k of I.INN_KEYS) { assert.equal(Object.keys(L[l].Known[k]).length, D.KNOWN_AT.length); assert.deepEqual(Object.keys(L[l].Job[k]).sort(), Object.keys(D.JOBS[k]).sort()); for (const j of Object.values(L[l].Job[k])) for (const p of ["Name", "Ask", "Note"]) assert.ok(j[p]?.length > 5); }
}
// 2. Un punto por casa y día, pidan lo que pidan; la noche también cuenta. Al subir, una sola tarjeta.
await fresh(); await S.order(ana.id, id("lizard", "tej")); await S.order(bru.id, id("lizard", "tej")); assert.equal(K.knownAt("lizard").pts, 1); assert.equal(K.knownAt("kaya").pts, 0);
for (const a of members) await S.chooseRoom(a.id, a === ana ? { inn: "lizard", room: "room" } : { inn: "" }); await S.passNights(1); assert.equal(K.knownAt("lizard").pts, 1, "ese día ya había contado"); let n = messages.length; await S.passNights(2); assert.equal(K.knownAt("lizard").pts, 3);
assert.equal(messages.slice(n).filter(m => m.content.includes(esc(L.en.Known.lizard[1]))).length, 1); n = messages.length; await K.moveKnown("lizard", -1); await K.moveKnown("lizard", -1); assert.equal(K.hasPerk("round"), false); await K.moveKnown("lizard", 1); assert.equal(K.hasPerk("round"), true); assert.equal(messages.length, n, "recuperarlo no lo vuelve a contar");
// 3. Lo que da el Lagarto: la primera copa, un rumor más y la suite.
await fresh({ lizard: { pts: 10, told: 3, day: 50 } }); assert.equal(S.lineCost(line("lizard", "tej"), ana), 0); await S.order(ana.id, id("lizard", "tej")); assert.ok(S.lineCost(line("lizard", "tej"), ana) > 0, "la segunda se paga"); assert.equal(S.lineCost(line("lizard", "tej"), bru), 0);
for (const l of J.innBook("lizard").menu.filter(x => x.fare && (x.cp > D.ROUND_MAX || x.fare.carry || x.fare.slot !== "drink") && x.cp)) assert.ok(S.lineCost(l, bru) > 0, l.name);
assert.equal(S.roomCost("lizard", "suite", true), S.roomCost("lizard", "room", true)); await replaceJourney({}); assert.ok(S.roomCost("lizard", "suite", true) > S.roomCost("lizard", "room", true));
// 4. Lo que da Kaya: el primer tratamiento a mitad, uno más al día y comida al irse.
await fresh(); const full = S.lineCost(line("kaya", "steam"), ana); await fresh({ kaya: { pts: 10, told: 3, day: 50 } }); assert.equal(S.lineCost(line("kaya", "steam"), ana), Math.ceil(full / 2)); assert.equal(S.spaMax(), I.SPA_MAX + 1);
for (const k of ["steam", "mask", "nap", "massage"]) await S.order(ana.id, id("kaya", k)); assert.equal(S.spaToday(ana), 4); assert.equal(S.lineCost(line("kaya", "jacuzzi"), ana), 160, "ya no es el primero"); await assert.rejects(() => S.order(ana.id, id("kaya", "steam")));
for (const a of members) await S.chooseRoom(a.id, a === ana || a === bru ? { inn: "kaya", room: "room" } : { inn: "" }); const food = getReserve().food; await S.passNights(1); await S.leaveInn(); assert.equal(getReserve().food, food + 2); assert.match(clean(last()), /food for the road/);
await S.openStay(); await S.leaveInn(); assert.equal(getReserve().food, food + 2, "sin dormir, nada");
// 5. Encargos: uno a la vez, la nota solo al DJ, se cobra una vez y no se repite hasta acabarlos.
{
  await fresh(); const m0 = messages.length, job = await K.askJob("kaya"), [open, note] = messages.slice(m0); assert.equal(messages.length, m0 + 2); assert.ok(open.content.includes(esc(L.en.Job.kaya[job].Ask)) && !open.content.includes(esc(L.en.Job.kaya[job].Note)) && !open.whisper.length); assert.ok(note.content.includes(esc(L.en.Job.kaya[job].Note)) && note.whisper.length);
  assert.equal(await K.askJob("kaya"), job); const app = new V.StayApp(); let h = clean(await app._renderHTML()); assert.ok(h.includes(esc(L.en.Job.kaya[job].Note))); assert.match(h, /data-action="innJobDone"/); for (const [, a] of h.matchAll(/data-action="([^"]+)"/g)) assert.ok(V.StayApp.DEFAULT_OPTIONS.actions[a], a);
  assert.ok(clean(H.portCardHTML()).includes(esc(L.en.Job.kaya[job].Name)));
  game.user = { id: "pl", isGM: false }; h = clean(await app._renderHTML()); const port = H.portCardHTML(); game.user = user; assert.ok(h.includes(esc(L.en.Job.kaya[job].Ask))); for (const x of [h, port]) { assert.ok(!x.includes(esc(L.en.Job.kaya[job].Note)), "la nota es del DJ"); assert.doesNotMatch(x, /innJob|innKnown|Standing \d/); }
  const gp = purseCp(partyActor); assert.equal(await K.endJob("kaya", true, S.coins), true); assert.equal(purseCp(partyActor) - gp, D.JOBS.kaya[job]); assert.equal(K.knownAt("kaya").pts, 2); assert.equal(await K.endJob("kaya", true), false); assert.equal(purseCp(partyActor) - gp, D.JOBS.kaya[job]);
  const seen = [job]; for (let i = 1; i < Object.keys(D.JOBS.kaya).length; i++) { seen.push(await K.askJob("kaya")); await K.endJob("kaya", true); } assert.equal(new Set(seen).size, seen.length); await assert.rejects(() => K.askJob("kaya")); clean(await app._renderHTML());
  const l = await K.askJob("lizard"); assert.equal(await K.endJob("lizard", false), false); assert.equal(K.knownAt("lizard").job, null); assert.ok(K.jobsLeft("lizard").includes(l), "dejarlo no lo gasta"); assert.equal(readJourney().inns.kaya.done.length, 4);
}
// 6. Quien no come (un forjado, un no muerto) no cena de la reserva, no amanece con hambre y no paga comida de entrada.
{
  await fresh(); ana.flags["expedicion-chult"].noNeeds = true; ana.system.attributes.exhaustion = 2; assert.equal(S.guestOf(ana).board, false); assert.equal(S.guestOf(bru).board, true);
  for (const a of members) await S.chooseRoom(a.id, a === ana ? { inn: "lizard", room: "room" } : { inn: "" }); const was = getReserve().food; assert.deepEqual(S.preview(1).hungry, []); await S.passNights(1); assert.equal(getReserve().food, was); assert.equal(ana.system.attributes.exhaustion, 1, "descansa como los demás");
}
// 7. Las tiradas de la posada van marcadas: Inspiración Heroica no ofrece repetirlas desde el chat, donde ya no contarían.
{
  await fresh(); const marks = []; for (const a of members) { a.rollSkill = async (_c, _d, m) => { marks.push(m?.data?.flags?.["inspiracion-heroica"]?.managed); return [{ total: 20 }]; }; a.rollSavingThrow = a.rollSkill; }
  const live = () => { const m = messages.at(-1); m.id = "x"; m.update = async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(m, k, v); }; game.messages.get = () => m; return m; }, press = async (a, m) => { for (const f of hooks["expedicion-chult.cardAction"]) await f(a, m, { dataset: {} }); };
  await S.order(ana.id, id("lizard", "armWrestle")); await press("exp-inn-contest", live()); await S.order(ana.id, id("lizard", "drinkOff")); await press("exp-inn-contest", live()); await S.order(bru.id, id("lizard", "tej")); await press("exp-inn-drink", live()); assert.deepEqual(marks, Array(3).fill("expedicion-chult"));
}
assert.ok(getDay() >= 50); console.log("INN_REGULARS_OK");
