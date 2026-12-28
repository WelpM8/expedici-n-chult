/** 1.89.0: lo que se carga sale de las fichas, pesa lo mismo en la reserva y se puede devolver; y el peso se reparte a mano. */
import assert from "node:assert/strict";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`), ID = "expedicion-chult";
const I = await imp("inventory"), B = await imp("burden"), P = await imp("prices"), BV = await imp("apps/burden-view"), S = await imp("stay"), T = await imp("tools"), { foodLb, getReserve, setReserve, changeReserve } = await imp("supplies"), { replaceJourney } = await imp("journey");
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.2, `${m ?? ""} ${a} ≠ ${b}`), clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]|(Burden|Transfer|Reserve)\.[A-Z]/); return h; };
game.socket = { emit() {}, on() {} }; game.actors[Symbol.iterator] = () => members[Symbol.iterator](); game.users.filter = () => [user];
const byId = game.actors.get; game.actors.get = (id) => members.find(a => a.id === id) ?? byId(id);
for (const a of members) { liven(a); a.testUserPermission = () => true; a.isOwner = true; a.type = "character"; }
S.initStay(); B.initBurden();
const [ana, bru, ciri] = members, lbs = (a) => a.items.reduce((n, i) => n + (Number(i.system?.weight?.value) || 0) * (i.system?.quantity ?? 1), 0), all = () => members.reduce((n, a) => n + lbs(a), 0);
const give = (a, key, n, extra = {}) => { const { _id, ...d } = P.supplyItemData(key, n); return a.createEmbeddedDocuments("Item", [{ ...d, ...extra }]); };
const fresh = async () => { await replaceJourney({}); setDay(51); setState({ plan: {} }); user.isGM = true; settings.set(`${ID}.reserveWeight`, "on"); partyActor.flags[ID] = {}; for (const a of members) { a.items.length = 0; a.flags[ID] = {}; a.system.abilities = { str: { value: 10 } }; } await setReserve({}); };
const of = (a, key) => a.items.filter(i => i.flags?.[ID]?.supply === key), qty = (a, key) => of(a, key).reduce((n, i) => n + i.system.quantity, 0);

// 1. Todo sale de las fichas, y no se gana ni se pierde una libra: ni al cargar ni al devolver.
await fresh(); await give(ana, "food", 6); await give(ana, "waterskin", 4); await give(ana, "catchers", 1); await give(bru, "barrel", 1); await give(bru, "jug", 2); await give(bru, "feed", 1); await give(ciri, "repellent", 2); await give(ciri, "incense", 3); await give(ciri, "tinderbox", 1);
const w0 = all(); await I.applyTransfer(I.scanInventories().rows); assert.ok(members.every(a => !a.items.length), "las fichas, vacías"); assert.deepEqual(getReserve(), { water: 44, raw: 0, food: 6, feed: 10, repellent: 40, incense: 3, catchers: 1, canoes: 0, tinderbox: 1 });
near(B.reserveLb(), w0); await B.syncBurden(); near(all(), w0, "pasa al otro objeto"); assert.ok(members.some(a => a.items.some(B.isShare))); assert.equal(I.scanInventories().rows.length, 0); assert.equal(I.waterCapacity() >= 44, true, "los recipientes siguen contando");
await I.applyReturn(I.planReturn(), { goods: true }); await B.syncBurden(); near(all(), w0); assert.equal(qty(ana, "waterskin"), 4); assert.equal(qty(bru, "barrel"), 1); assert.equal(qty(bru, "jug"), 2); assert.equal(qty(ana, "catchers"), 1); assert.equal(I.stowed().length, 0); assert.ok(Object.values(getReserve()).every(n => n === 0), JSON.stringify(getReserve()));
assert.equal(members.reduce((n, a) => n + qty(a, "tinderbox"), 0), 1); assert.equal(members.reduce((n, a) => n + qty(a, "incense"), 0), 3); assert.equal(members.reduce((n, a) => n + qty(a, "repellent"), 0), 2);

// 2. Solo comida y agua: los recolectores se quedan, y con agua para la mitad, la mitad de los odres vuelve vacía.
await fresh(); await give(ana, "waterskin", 6); await give(ana, "catchers", 2); await I.applyTransfer(I.scanInventories().rows); await changeReserve({ water: -1.5 }); await I.applyReturn(); assert.equal(getReserve().catchers, 2); assert.equal(I.stowed().length, 1);
{ const [full, empty] = [of(ana, "waterskin").filter(i => !i.getFlag(ID, "emptied")), of(ana, "waterskin").filter(i => i.getFlag(ID, "emptied"))]; assert.equal(full[0].system.quantity, 3); assert.equal(empty[0].system.quantity, 3); assert.equal(empty[0].system.weight.value, 1); assert.equal(getReserve().water, 0);
  // Y vacíos también se pueden cargar, y vuelven llenos si hay con qué.
  const rows = I.scanInventories().rows; assert.deepEqual(rows.map(r => r.kind).sort(), ["vessel", "water"]); await I.applyTransfer(rows); assert.equal(ana.items.length, 0); assert.equal(getReserve().water, 1.5); near(B.reserveLb(), 12 + 6 + 10); await changeReserve({ water: 1.5 }); await I.applyReturn(); assert.equal(qty(ana, "waterskin"), 6); assert.ok(of(ana, "waterskin").every(i => i.system.weight.value === 5 && !i.getFlag(ID, "emptied"))); }

// 3. Quien ya no está: lo suyo va al primero. Y un barril con cosas dentro no se lleva: se queda, vacío.
await fresh(); await give(ciri, "waterskin", 2); await I.applyTransfer(I.scanInventories().rows); const was = partyActor.system.members; partyActor.system.members = was.filter(m => m.actor !== ciri); await I.applyReturn(); assert.equal(qty(ana, "waterskin"), 2); partyActor.system.members = was;
await fresh(); const [box] = await give(ana, "barrel", 1); await ana.createEmbeddedDocuments("Item", [{ name: "Letter", type: "loot", system: { container: box.id, quantity: 1, weight: { value: 0 } }, flags: {} }]); await I.applyTransfer(I.scanInventories().rows); assert.ok(box.getFlag(ID, "emptied")); assert.equal(ana.items.length, 2); assert.equal(I.stowed().length, 0); await I.applyReturn(); assert.equal(box.system.weight.value, 400);

// 4. De antes de la 1.89.0: los recolectores y canoas se contaban sin moverlos. No se cuentan dos veces, y lo suelto sí se suma.
await fresh(); await give(ana, "catchers", 2); await give(ana, "canoes", 1); await setReserve({ catchers: 3, canoes: 1 }); await I.applyTransfer(I.scanInventories().rows); assert.equal(getReserve().catchers, 3); assert.equal(getReserve().canoes, 1); await give(ana, "catchers", 1); await I.applyTransfer(I.scanInventories().rows); assert.equal(getReserve().catchers, 4, "desde ahora se suman");

// 5. Si un objeto no se deja borrar, lo demás queda apuntado.
await fresh(); await give(ana, "food", 2); await give(bru, "food", 5); { const del = ana.deleteEmbeddedDocuments, warn = console.warn; console.warn = () => {}; ana.deleteEmbeddedDocuments = async () => { throw new Error("no"); }; await I.applyTransfer(I.scanInventories().rows); assert.equal(getReserve().food, 5); assert.equal(foodLb(), 10); assert.equal(qty(ana, "food"), 2); ana.deleteEmbeddedDocuments = del; console.warn = warn; }

// 6. La comida pesa lo suyo: raciones a 2 libras, carne fresca a 1, y al comer baja en proporción. La copia de seguridad lo guarda.
await fresh(); await setReserve({ food: 10 }, { foodLb: 20 }); await changeReserve({ food: 10 }); assert.equal(foodLb(), 30); await changeReserve({ food: -10 }); assert.equal(foodLb(), 15); await T.snapshot("x"); await setReserve({}); assert.equal(foodLb(), 0); assert.equal(settings.get(`${ID}.snapshot`).foodLb, 15);
await fresh(); await setReserve({ food: 4 }, { foodLb: 8 }); await T.snapshot("x"); settings.get(`${ID}.snapshot`).hex = null; { const up = partyActor.update; partyActor.update = async (u) => { const { flags, ...rest } = u; if (flags) foundry.utils.mergeObject(partyActor.flags, flags); return up(rest); }; } await give(ana, "food", 3); await give(ana, "catchers", 1); await I.applyTransfer(I.scanInventories().rows); await changeReserve({ food: -2 }); await T.restoreSnapshot(); assert.equal(getReserve().food, 7, "lo cargado no se pierde al volver a la copia"); assert.equal(foodLb(), 14); assert.equal(getReserve().catchers, 1);
settings.set(`${ID}.snapshot`, null); partyActor.flags[ID].reserve = { food: 7 }; assert.equal(foodLb(), 14, "lo guardado antes, por raciones");

// 7. A mano: las libras justas, lo demás se acomoda.
await fresh(); await setReserve({ water: 25 }); const got = (a) => B.sharePlan().people.find(x => x.actor === a).lb, sum = () => B.sharePlan().people.reduce((n, x) => n + x.lb, 0);
await B.setLb(ana.id, 80); assert.equal(got(ana), 80); near(sum(), 200); near(got(bru), 120 / (members.length - 1)); await B.setLb(bru.id, "0"); assert.equal(got(bru), 0); near(sum(), 200); await B.syncBurden(); near(all(), 200, "en las fichas, igual");
await setReserve({ water: 5 }); near(got(ana), 40, "si queda menos, lleva menos"); near(sum(), 40);
await setReserve({ water: 25 }); for (const a of members) await B.setLb(a.id, 10); { const p = B.sharePlan(); near(p.over, 200 - 10 * members.length); near(sum(), 200, "lo que nadie quiso va igual"); } assert.match(clean(BV.burdenHTML()), /Nobody took/); assert.equal(B.customShares(), true);
for (const a of members) await B.setShare(a.id, 0); await B.setLb(ana.id, 50); near(got(ana), 200, "si los demás no llevan nada, el resto es de quien ya carga"); assert.equal(got(bru), 0);
await B.setShare(ana.id, 1); assert.equal(B.fixedOf(ana), null); await B.evenOut(); assert.equal(B.customShares(), false); near(got(ana), got(bru)); for (const bad of [-1, NaN, 1e6]) await assert.rejects(() => B.setLb(ana.id, bad));

// 8. En la ventana: la casilla sale con «Peso exacto», y el botón de repartir parejo solo si hace falta y solo al DJ.
assert.doesNotMatch(BV.burdenHTML(), /data-burden-even|data-burden-lb/); await B.setLb(ana.id, 33); { const h = clean(BV.burdenHTML()); assert.match(h, /data-burden-lb="[^"]+"[^>]*value="33"/); assert.match(h, /data-burden-even/); user.isGM = false; members.forEach(a => { a.testUserPermission = () => false; a.isOwner = false; }); const p = BV.burdenHTML(); assert.doesNotMatch(p, /data-burden-even|data-burden-lb|data-burden-share/); assert.match(p, /Carries a set 33 lb/); user.isGM = true; members.forEach(a => { a.testUserPermission = () => true; a.isOwner = true; }); }

// 9. Los dos cuadros, en los dos idiomas: qué se va, qué se queda, y las dos maneras de devolver.
for (const lang of ["en", "es"]) {
  game.i18n.lang = lang; await fresh(); await give(ana, "food", 2); await give(ana, "waterskin", 2); await give(ana, "catchers", 1); await give(ana, "tent", 1); let seen = "";
  dialogs.answer = (o) => { seen = JSON.stringify([o.content, o.buttons?.map(b => b.label)]); return [0, 1, 2].map(idx => ({ idx, waterKind: "water" })); }; await I.transferDialog(); clean(seen); assert.equal(ana.items.filter(i => !B.isShare(i)).length, 1, "la tienda se queda"); assert.ok(seen.includes(ana.items.find(i => !B.isShare(i)).name)); clean(messages.at(-1).content);
  dialogs.answer = (o) => { seen = JSON.stringify([o.content, o.buttons?.map(b => b.label)]); assert.deepEqual(o.buttons.map(b => b.action), ["basic", "all", "cancel"]); return "all"; }; await I.returnDialog(); clean(seen); assert.equal(qty(ana, "catchers"), 1); assert.equal(getReserve().catchers, 0);
} game.i18n.lang = "en";

// 10. Lo que se desmarca se queda en la ficha y sigue contando; al cargarlo después, no se cuenta dos veces.
await fresh(); await give(bru, "catchers", 2); await give(ana, "food", 1); partyActor.flags[ID].reserve = { catchers: 3 }; await I.applyTransfer(I.scanInventories().rows.filter(r => r.kind === "food")); assert.equal(getReserve().catchers, 3, "siguen valiendo para la lluvia"); assert.equal(I.looseCount("catchers"), 1); near(B.reserveLb(), 2 + 5, "los de la ficha ya pesan allí");
await give(ciri, "catchers", 1); await I.applyTransfer(I.scanInventories().rows.filter(r => r.actorId === ciri.id)); near(getReserve().catchers + I.looseCount("catchers"), 5); await I.applyTransfer(I.scanInventories().rows); assert.equal(getReserve().catchers, 4); assert.equal(I.looseCount("catchers"), 4);

// 11. Un odre que no se deja borrar sigue en la ficha, y no queda además guardado. Y dos cargas a la vez no se pisan, ni lo que se compre entre medias.
await fresh(); await give(ana, "waterskin", 2); { const del = ana.deleteEmbeddedDocuments, warn = console.warn; console.warn = () => {}; ana.deleteEmbeddedDocuments = async () => { throw new Error("no"); }; await I.applyTransfer(I.scanInventories().rows); assert.equal(I.stowed().length, 0); assert.equal(getReserve().water, 0); ana.deleteEmbeddedDocuments = del; console.warn = warn; }
await fresh(); await give(ana, "food", 3); await give(bru, "food", 4); { const rows = I.scanInventories().rows, a = I.applyTransfer(rows), b = I.applyTransfer(rows); await changeReserve({ food: 5 }); await Promise.all([a, b]); assert.equal(getReserve().food, 12); assert.equal(foodLb(), 19); }

// 12. Lo perdido no vuelve: 3 recolectores cargados, uno roto, y al devolver todo vuelven 2 y no queda nada guardado.
await fresh(); await give(ana, "catchers", 3); await I.applyTransfer(I.scanInventories().rows); await changeReserve({ catchers: -1 }); await I.applyReturn(null, { goods: true }); assert.equal(qty(ana, "catchers"), 2); assert.equal(I.stowed().length, 0);
await fresh(); await give(ana, "catchers", 1); await I.applyTransfer(I.scanInventories().rows); await setReserve({}); await I.applyReturn(null, { goods: true }); assert.equal(qty(ana, "catchers"), 0); assert.equal(I.stowed().length, 0);

// 13. El reparto sigue a las fichas: si alguien recoge un cofre cambia, y por una flecha no se escribe nada.
await fresh(); await setReserve({ water: 25 }); await B.syncBurden(); { const load = await ana.createEmbeddedDocuments("Item", [{ name: "Chest", type: "loot", flags: {}, system: { quantity: 1, weight: { value: 60 } } }]); assert.ok(await B.syncBurden({ loose: true }) > 0); load[0].system.weight.value = 60.5; assert.equal(await B.syncBurden({ loose: true }), 0); for (const h of ["createItem", "deleteItem", "updateItem"]) assert.ok(hooks[h]?.length, h); }

// 14. En el Panel se ve qué va con la reserva, y sin regla de peso el cuadro no promete un objeto que no va a salir.
await fresh(); await give(ana, "waterskin", 4); await I.applyTransfer(I.scanInventories().rows); { const { PANEL_SECTIONS } = await imp("apps/panel"), { registerSupplies } = await imp("supplies"); registerSupplies?.(); const html = PANEL_SECTIONS.map(f => { try { return f({}) ?? ""; } catch { return ""; } }).join(""); assert.match(html, new RegExp(`Travelling with the reserve: Waterskin ×4 \\(${ana.name}\\)`)); }
settings.set(`${ID}.reserveWeight`, "off"); await give(ana, "food", 1); { let lead = ""; dialogs.answer = (o) => { lead = o.content; return null; }; await I.transferDialog(); assert.doesNotMatch(lead, /Your Share/); assert.match(lead, /In total: Food 1 lb\./); }

// 15. Al azar: cargar, devolver y gastar mil veces no crea ni pierde agua, comida, objetos ni libras.
{ let seed = 7; const ri = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor(seed / 0x7fffffff * n) % n; }, KEYS = ["food", "waterskin", "catchers", "canoes", "barrel", "jug", "feed", "repellent", "incense", "tinderbox"];
  const inSheet = (k) => I.scanInventories().rows.filter(r => r.kind === k).reduce((n, r) => n + r.amount, 0), canoes = () => { const own = I.stowed("canoes"); return own.reduce((n, x) => n + x.lb, 0) + Math.max(0, I.looseCount("canoes") - own.reduce((n, x) => n + x.qty, 0)) * 100; };
  const tally = () => ({ lb: members.reduce((n, a) => n + a.items.filter(i => !B.isShare(i)).reduce((m, i) => m + i.system.weight.value * i.system.quantity, 0), 0) + B.reserveLb() + canoes(), ...Object.fromEntries(["water", "food", "feed", "repellent", "incense", "tinderbox"].map(k => [k, getReserve()[k] + inSheet(k)])), catchers: I.looseCount("catchers") + inSheet("catchers"), canoes: I.looseCount("canoes") + inSheet("canoes") });
  for (let g = 0; g < 40; g++) { await fresh(); settings.set(`${ID}.reserveWeight`, "off"); for (let k = 0; k < 25; k++) {
    const act = ri(6); if (act === 0) { await give(members[ri(5)], KEYS[ri(10)], 1 + ri(4)); continue; }
    if (act === 1) { await changeReserve({ food: -ri(4), water: -ri(4) / 2, repellent: -ri(5), catchers: -ri(2) }); continue; }
    const was = tally(); if (act <= 3) await I.applyTransfer(I.scanInventories().rows.filter(() => ri(10) < 7)); else await I.applyReturn(null, { goods: ri(2) === 1 });
    const now = tally(); for (const key of Object.keys(was)) assert.ok(Math.abs(was[key] - now[key]) < (key === "lb" ? 1 : 0.05), `${key}: ${was[key]} → ${now[key]} (partida ${g}, paso ${k})`); assert.ok(Object.values(getReserve()).every(n => n >= 0));
  } } }

// 16. Sin atascos: cargar y devolver escriben una vez por ficha, no una por objeto; y lo que se recuerda de un nombre es lo mismo que saldría sin recordarlo.
{ settings.set(`${ID}.reserveWeight`, "off"); await fresh(); settings.set(`${ID}.reserveWeight`, "off"); for (const a of members) for (const k of ["food", "waterskin", "catchers", "jug", "incense", "tinderbox", "repellent"]) await give(a, k, 2);
  const real = [], count = { n: 0 }; for (const a of members) for (const k of ["createEmbeddedDocuments", "updateEmbeddedDocuments", "deleteEmbeddedDocuments"]) { const f = a[k]; real.push([a, k, f]); a[k] = (...x) => { count.n++; return f(...x); }; }
  await I.applyTransfer(I.scanInventories().rows); assert.equal(count.n, members.length, "un borrado por ficha"); count.n = 0; await I.applyReturn(null, { goods: true }); assert.ok(count.n <= members.length * 2, `devolver: ${count.n}`); for (const [a, k, f] of real) a[k] = f;
  const { nameMatches } = await imp("memo"), G = await imp("data/shelter-gear"); for (const n of ["Waterproof Tarp", "waterproof tarp ", "Sword", "", "Lona impermeable"]) for (let i = 0; i < 2; i++) assert.equal(nameMatches(/lona impermeable|waterproof tarp/i, n), /lona impermeable|waterproof tarp/i.test(n));
  const thing = { name: "Canopy Hammock", flags: {}, system: {} }; assert.ok(G.findShelterGearDef(thing)); thing.name = "Sword"; assert.equal(G.findShelterGearDef(thing), null, "al cambiar de nombre, cambia"); }
console.log("TRANSFER_OK");
