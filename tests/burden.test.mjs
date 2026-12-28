/** 1.88.0: las provisiones pesan y alguien las lleva. El reparto, la parte de cada uno en su ficha, quién carga antes y comprar en objetos. */
import assert from "node:assert/strict";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`), ID = "expedicion-chult";
const B = await imp("burden"), D = await imp("data/supplies"), L = await imp("departure"), V = await imp("apps/city-view"), BV = await imp("apps/burden-view"), S = await imp("stay"), P = await imp("prices"), { setReserve, getReserve, changeReserve } = await imp("supplies"), { scanInventories, applyTransfer, applyReturn } = await imp("inventory"), { replaceJourney, updateJourney } = await imp("journey"), { SHELTER_GEAR_BY_KEY, buildShelterGearItem } = await imp("data/shelter-gear"), { getDay } = await imp("toa"), { purseCp } = await imp("feats");
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.2, `${m ?? ""} ${a} ≠ ${b}`), clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]|(Burden|City)\.[A-Z]/); return h; };
game.socket = { emit() {}, on() {} }; game.actors[Symbol.iterator] = () => members[Symbol.iterator](); globalThis.canvas = { scene: { id: "c", name: "Port Nyanzaru" } }; game.users.filter = () => [user];
const mods = new Map(), realMods = game.modules.get.bind(game.modules); game.modules.get = (id) => mods.get(id) ?? realMods(id);
/** Como dnd5e: lo que pesa todo lo de la ficha, y lo que aguanta con su Fuerza. */
const lbs = (a) => a.items.reduce((n, i) => n + (Number(i.system?.weight?.value) || 0) * (i.system?.quantity ?? 1), 0);
const body = (a, str, own, size = "med") => { a.items.length = 0; a.items.push({ id: `${a.id}-own`, name: "Armour", type: "loot", flags: {}, getFlag: () => undefined, system: { weight: { value: own, units: "lb" }, quantity: 1 } }); a.system.abilities = { str: { value: str } }; a.system.traits = { ...(a.system.traits ?? {}), size }; const mult = { med: 15, lg: 30, huge: 60 }[size]; Object.defineProperty(a.system.attributes, "encumbrance", { configurable: true, get: () => ({ value: lbs(a), max: str * mult }) }); };
for (const a of members) { liven(a); a.testUserPermission = () => true; a.isOwner = true; a.statuses = new Set(); a.system.currency = { gp: 200, sp: 0, cp: 0, ep: 0, pp: 0 }; a.type = "character"; }
const share = (a) => a.items.filter(B.isShare), shareLb = (a) => share(a).reduce((n, i) => n + i.system.weight.value, 0), sum = () => members.reduce((n, a) => n + shareLb(a), 0);
const fresh = async (reserve = {}) => { await replaceJourney({}); setDay(51); setState({ plan: {} }); user.isGM = true; settings.set(`${ID}.reserveWeight`, "on"); for (const a of members) { a.flags[ID] = {}; body(a, 10, 30); } await setReserve({}); await setReserve(reserve); };
S.initStay(); L.initDeparture(); B.initBurden();

// 1. Lo que pesa la reserva: el agua, 8 libras el galón; las canoas, nada.
await fresh({ water: 10, raw: 5, food: 20, feed: 10, repellent: 40, incense: 4, tinderbox: 2, catchers: 2, canoes: 3 }); near(B.reserveLb(), 120 + 20 + 10 + 1 + 2 + 2 + 10);
assert.deepEqual(Object.keys(D.RESERVE_LB).sort(), Object.keys(getReserve()).filter(k => !["canoes", "food"].includes(k)).sort(), "todo lo de la reserva pesa algo, menos las canoas; la comida lleva su cuenta");
members[0].items.push({ id: "rc", name: "Rain Catcher", type: "loot", flags: {}, getFlag: () => undefined, system: { weight: { value: 5 }, quantity: 2 } }); near(B.reserveLb(), 155, "los recolectores de una ficha ya pesan allí");

// 2. El reparto iguala lo cargados que van, no las libras; y no se pierde ni un pico.
await fresh({ water: 25 }); const [ana, bru] = members; body(ana, 18, 40); body(bru, 8, 40);
{ const p = B.sharePlan(), f = p.people.map(x => x.pct); near(p.people.reduce((n, x) => n + x.lb, 0), 200); const got = p.people.filter(x => x.lb > 0).map(x => x.pct); assert.ok(Math.max(...got) - Math.min(...got) < 0.01, `iguales: ${f}`); assert.ok(p.people[0].lb > p.people[1].lb * 2, "la fuerte lleva más"); }
body(bru, 8, 119); assert.equal(B.sharePlan().people[1].lb, 0, "a quien ya va hasta arriba no se le echa más");

// 3. En la ficha: un objeto por cabeza, el mismo siempre, que pesa lo suyo y no cuenta dos veces.
await fresh({ water: 25, food: 10 }); assert.equal(await B.syncBurden(), members.length); near(sum(), 210); const id = share(ana)[0].id; assert.equal(await B.syncBurden(), 0, "sin cambios no escribe"); clean(JSON.stringify(share(ana)[0].system)); assert.equal(share(ana)[0].system.price.value, 0, "no se vende");
await changeReserve({ water: -10 }); await B.syncBurden(); near(sum(), 130, "al beber pesa menos"); assert.equal(share(ana)[0].id, id); assert.equal(share(ana).length, 1); assert.equal(scanInventories().rows.length, 0, "no se puede volver a cargar a la reserva");
await setReserve({}); await B.syncBurden(); assert.equal(sum(), 0); assert.ok(members.every(a => !share(a).length), "sin reserva, sin objeto");

// 4. Se enciende, se apaga y, en automático, mira si la mesa juega con peso.
await setReserve({ water: 10 }); await B.syncBurden(); await B.setBurdenMode("off"); await B.syncBurden(); assert.equal(sum(), 0); await B.setBurdenMode("auto"); assert.equal(B.burdenOn(), false); settings.set("dnd5e.encumbrance", "normal"); assert.equal(B.burdenOn(), true); settings.set("dnd5e.encumbrance", "none"); assert.equal(B.burdenOn(), false);
mods.set("heridas-graves", { active: true, api: {} }); settings.set("heridas-graves.autoEncumbrance", true); settings.set("heridas-graves.encumbranceMode", "stroud"); assert.equal(B.burdenOn(), true); assert.deepEqual(B.loadSteps(), [0.5, 0.75]); settings.set("heridas-graves.encumbranceMode", "variant5e"); assert.deepEqual(B.loadSteps(), [1 / 3, 2 / 3]); settings.set("heridas-graves.encumbranceMode", "stroud"); settings.set("heridas-graves.autoEncumbrance", false); assert.equal(B.burdenOn(), false); settings.set("heridas-graves.autoEncumbrance", true);

// 5. Más, menos o nada, y solo lo tuyo.
await fresh({ water: 25 }); await B.setShare(ana.id, 0); near(shareLb(ana), 0); near(sum(), 200, "lo lleva el resto"); await B.setShare(ana.id, 2); assert.ok(shareLb(ana) > shareLb(bru)); await assert.rejects(() => B.setShare(ana.id, 9)); for (const a of members) await B.setShare(a.id, 0); near(sum(), 200, "si nadie quiere, entre todos");

// 6. Antes que las personas: el guía con su bicho, las canoas por el río, la carreta a pie y los animales.
await fresh({ water: 50, canoes: 1 }); setState({ plan: { means: "canoe" } }); { const p = B.sharePlan(); assert.deepEqual(p.haul.map(h => [h.key, h.lb]), [["canoes", 300]]); near(p.people.reduce((n, x) => n + x.lb, 0), 100); }
setState({ plan: { means: "foot" } }); assert.equal(B.sharePlan().haul.length, 0, "a pie, la canoa no lleva nada"); bru.items.push({ id: "w", getFlag: () => undefined, ...buildShelterGearItem(SHELTER_GEAR_BY_KEY.warWagon) }); assert.deepEqual(B.sharePlan().haul.map(h => [h.key, h.lb]), [["wagon", 320]]);
await fresh({ water: 50 }); await updateJourney({ guide: { id: "faroul", since: 50, paidUntil: 90 } }); { const p = B.sharePlan(); assert.equal(p.haul[0]?.key, "guide"); near(p.haul[0].lb, 400); assert.ok(p.people.every(x => x.lb === 0), "Zongo lleva lo que haga falta"); }
await fresh({ water: 50 }); ana.flags[ID].travelAs = "animal"; body(ana, 20, 0, "lg"); { const p = B.sharePlan(), x = p.people.find(q => q.actor === ana); assert.ok(x.animal); near(x.lb, 400, "el animal, hasta lo que aguanta"); } ana.flags[ID] = {};

// 7. Quien deja el grupo suelta su parte.
await fresh({ water: 25 }); await B.syncBurden(); const all = partyActor.system.members; partyActor.system.members = all.slice(1); await B.syncBurden({ everyone: true }); assert.equal(share(all[0].actor).length, 0); near(sum(), 200); partyActor.system.members = all;

// 8. Comprar para una ficha: objetos, amontonados, sin tocar la reserva. Un jugador, solo para lo suyo.
await fresh({}); ana.system.currency.gp = 200; const before = purseCp(ana);
await L.buyStock({ water: 5, food: 3, repellent: 20 }, ana.id, bru.id); assert.equal(before - purseCp(ana), 200 + 150 + 100); assert.deepEqual(getReserve(), Object.fromEntries(Object.keys(getReserve()).map(k => [k, 0]))); const has = (k) => bru.items.filter(i => i.flags?.[ID]?.supply === k);
assert.equal(has("waterskin")[0].system.quantity, 10); assert.equal(has("food")[0].system.quantity, 3); assert.equal(has("repellent")[0].system.quantity, 1); clean(messages.at(-1).content); assert.match(messages.at(-1).content, new RegExp(`${bru.name} takes it`)); await L.buyStock({ water: 1 }, ana.id, bru.id); assert.equal(has("waterskin").length, 1); assert.equal(has("waterskin")[0].system.quantity, 12);
await assert.rejects(() => L.buyStock({ water: 1 }, ana.id, "nadie")); near(L.stockLb({ water: 5, food: 3 }), 56, "lo mismo que pesan en la ficha");
// Esos odres, a la reserva: 6 galones, y lo que pesaban en la ficha pasa a pesar en el reparto.
{ const w0 = lbs(bru); await applyTransfer(scanInventories().rows.filter(r => r.kind === "water")); assert.equal(getReserve().water, 6); assert.equal(has("waterskin").length, 0, "salen de la ficha"); near(w0 - lbs(bru), 60); near(B.reserveLb(), 60, "ni una libra de más ni de menos"); await applyReturn(); assert.equal(has("waterskin")[0].system.quantity, 12); assert.equal(has("waterskin")[0].system.weight.value, 5); assert.equal(getReserve().water, 0); near(lbs(bru), w0); }

// 9. En las ventanas: quién lleva qué, quién va cargado y cómo quedarían. Un jugador toca lo suyo.
await fresh({ water: 40, food: 10 }); await B.syncBurden(); { const html = clean(BV.burdenHTML({ missing: 300 })); for (const a of members) assert.ok(html.includes(a.name)); assert.match(html, /330 lb in all/); assert.match(html, /it would be 630 lb/); assert.match(html, /worse off/); assert.match(html, /data-burden-mode/);
  const app = new V.CityApp(); app.view.tab = "leave"; app.view.payer = ana.id; const win = clean(await app._renderHTML()); assert.match(win, /data-city-to/); assert.match(win, /data-burden-share/); assert.match(win, /2 sp per half-gallon waterskin, 5 lb\./, "cada cosa dice lo que pesa");
  assert.ok(B.sharePlan().people.some(x => x.tier)); assert.ok(L.departure(3).rows.some(r => r.key === "heavy" && r.text.includes(ana.name)));
  user.isGM = false; const own = members.map(a => a.testUserPermission); members.slice(1).forEach(a => { a.testUserPermission = () => false; a.isOwner = false; }); const mine = BV.burdenHTML(); assert.equal(mine.match(/data-burden-share=/g).length, 1); assert.doesNotMatch(mine, /data-burden-mode/); members.forEach((a, i) => { a.testUserPermission = own[i]; a.isOwner = true; }); user.isGM = true;
  await B.setBurdenMode("off"); assert.match(BV.burdenHTML(), /data-burden-mode/); user.isGM = false; assert.equal(BV.burdenHTML(), "", "apagado, el jugador no ve nada"); user.isGM = true; assert.ok(!L.departure(3).rows.some(r => r.key === "heavy")); }
assert.ok(hooks[`${ID}.burden`]?.length && hooks[`${ID}.state`]?.length); assert.ok(getDay());
console.log("BURDEN_OK");
