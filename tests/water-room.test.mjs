/** 1.90.0: el agua necesita dónde ir. La limpia y la que falta hervir no comparten recipiente, y lo que no cabe se pierde en la cena. */
import assert from "node:assert/strict";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, liven, messages, partyActor, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`), ID = "expedicion-chult";
const I = await imp("inventory"), P = await imp("prices"), SU = await imp("supplies"), { getReserve, setReserve } = SU, { resolveCamp } = await imp("consume"), { replaceJourney } = await imp("journey"), { emptyCamp } = await imp("state"), { CampApp } = await imp("apps/camp-app"), { needsFor } = await imp("supplies");
game.socket = { emit() {}, on() {} }; game.actors[Symbol.iterator] = () => members[Symbol.iterator](); game.users.filter = () => [user]; game.users.get = () => user;
const byId = game.actors.get; game.actors.get = (id) => members.find(a => a.id === id) ?? byId(id);
for (const a of members) { liven(a); a.testUserPermission = () => true; a.isOwner = true; a.type = "character"; a.longRest = async () => {}; }
SU.initSupplies(); const [ana] = members;
const give = (key, n = 1) => { const { _id, ...d } = P.supplyItemData(key, n); return ana.createEmbeddedDocuments("Item", [d]); };
const fresh = async (r = {}) => { await replaceJourney({}); setDay(51); setState({ plan: {}, phase: "camp", camp: emptyCamp(), weather: { sky: "clear", temp: "humid", event: null, season: null } }); user.isGM = true; settings.set(`${ID}.reserveWeight`, "off"); partyActor.flags[ID] = {}; for (const a of members) { a.items.length = 0; a.flags[ID] = {}; } await setReserve(r); };
const barrel = { big: [{ size: 40, n: 1 }], small: 0 }, both = { big: [{ size: 40, n: 1 }], small: 5 };

// 1. Cada una en lo suyo: primero la limpia, y la otra en lo que quede libre.
assert.deepEqual(I.fitWater(20, 10, barrel), { water: 20, raw: 0, lost: { water: 0, raw: 10 } }, "un solo barril: no se mezclan");
assert.deepEqual(I.fitWater(20, 5, both), { water: 20, raw: 5, lost: { water: 0, raw: 0 } }); assert.deepEqual(I.fitWater(4, 30, both), { water: 4, raw: 30, lost: { water: 0, raw: 0 } }, "la limpia a los odres y el barril para la otra");
assert.deepEqual(I.fitWater(60, 0, both), { water: 45, raw: 0, lost: { water: 15, raw: 0 } }); assert.deepEqual(I.fitWater(0, 0, barrel).lost, { water: 0, raw: 0 }); assert.deepEqual(I.fitWater(500, 90, null), { water: 500, raw: 90, lost: { water: 0, raw: 0 } }, "sin recipientes no se lleva la cuenta");
assert.deepEqual(I.fitWater(50, 70, { big: [{ size: 40, n: 3 }], small: 0 }), { water: 50, raw: 40, lost: { water: 0, raw: 30 } }); assert.deepEqual(I.fitWater(3.2, 1.5, { big: [], small: 5 }), { water: 3.2, raw: 1.5, lost: { water: 0, raw: 0 } });

// 2. Echar agua sucia donde hay limpia: solo se estropea la de ese recipiente.
assert.deepEqual(I.pourPlan("raw", 10, { water: 0, raw: 0 }, barrel), { apart: 10, mixed: 0, spoiled: 0 }); assert.deepEqual(I.pourPlan("raw", 10, { water: 20, raw: 0 }, barrel), { apart: 0, mixed: 10, spoiled: 20 });
assert.deepEqual(I.pourPlan("raw", 10, { water: 25, raw: 0 }, both), { apart: 5, mixed: 10, spoiled: 20 }, "la de los odres se salva"); assert.deepEqual(I.pourPlan("water", 10, { water: 0, raw: 20 }, barrel), { apart: 0, mixed: 10, spoiled: 10 }, "la limpia sobre la sucia también se pierde");
assert.deepEqual(I.pourPlan("raw", 10, { water: 40, raw: 0 }, barrel), { apart: 0, mixed: 0, spoiled: 0 }, "lleno"); assert.deepEqual(I.pourPlan("raw", 90, { water: 5, raw: 5 }, null), { apart: 90, mixed: 0, spoiled: 0 });

// 3. Al llenar de verdad, con la elección hecha.
await fresh({}); await give("barrel"); await I.applyTransfer(I.scanInventories().rows); await setReserve({ water: 20 });
await SU.fillWater({ gallons: 10, kind: "raw", how: "apart" }); assert.equal(getReserve().raw, 0); assert.equal(getReserve().water, 20); await SU.fillWater({ gallons: 30, kind: "raw", how: "mix" }); assert.deepEqual([getReserve().water, getReserve().raw], [0, 40], "toda junta, a hervir"); assert.match(messages.at(-1).content, /20 gal of clean water now need boiling/);

// 4. En la cena: se bebe, y lo que no cabe se tira. La tarjeta lo dice.
await fresh({}); await give("barrel"); await I.applyTransfer(I.scanInventories().rows); await setReserve({ water: 100, raw: 12, food: 50, feed: 50 }); const out = await resolveCamp(); assert.equal(getReserve().water, 40); assert.equal(getReserve().raw, 0); assert.equal(out.waterLost.raw, 12); assert.ok(out.waterLost.water > 0 && out.waterLost.water < 60, "antes han bebido"); const card = messages.map(m => m.content ?? "").find(c => /Poured away/.test(c)); assert.ok(card); assert.match(card, /12 gal unboiled/); assert.doesNotMatch(card, /undefined|EXP\./);
// Sin recipientes, o con la regla apagada, no se pierde nada.
await fresh({ water: 100, raw: 12, food: 50, feed: 50 }); assert.ok((await resolveCamp()).waterLost.water === 0); assert.ok(getReserve().water > 60);
await fresh({}); await give("barrel"); await I.applyTransfer(I.scanInventories().rows); await setReserve({ water: 100, food: 50, feed: 50 }); settings.set(`${ID}.rules`, { extras: { waterRoom: false } }); const off = await resolveCamp(); assert.ok(getReserve().water > 60); assert.ok(off.waterOverflow > 0); settings.set(`${ID}.rules`, {});

// 5. La ventana: avisa de lo que se perdería, y al echar agua que no cabe aparte pregunta con los galones por delante.
await fresh({}); await give("barrel"); await I.applyTransfer(I.scanInventories().rows); await setReserve({ water: 20, raw: 5 }); const app = new CampApp(), html = await app._renderHTML(); assert.match(html, /5 gal have nowhere to go/); await setReserve({ water: 20 }); assert.doesNotMatch(await app._renderHTML(), /nowhere to go/);
for (const [choice, want] of [["mix", [0, 30]], ["cancel", [20, 0]]]) {
  await setReserve({ water: 20 }); const asked = []; dialogs.answer = (o) => { asked.push(o); return asked.length === 1 ? { gallons: 10, kind: "raw", containerName: "Barrel", actorId: ana.id } : choice; };
  await CampApp.DEFAULT_OPTIONS.actions.fillWater.call(app, { preventDefault() {} }, { dataset: {} }); assert.equal(asked.length, 2); assert.deepEqual(asked[1].buttons.map(b => b.action), ["mix", "cancel"]); assert.match(asked[1].content, /room to keep 0 gal apart/); assert.match(asked[1].content, /20 gal of clean water go bad/); assert.doesNotMatch(asked[1].content, /undefined|EXP\\./); assert.deepEqual([getReserve().water, getReserve().raw], want, choice);
}
console.log("WATER_ROOM_OK");
