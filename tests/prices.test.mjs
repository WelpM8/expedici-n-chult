/** 1.86.0: los precios que cambia el DJ, el mostrador con cantidades y las provisiones como objetos. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { hooks, liven, messages, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`), ID = "expedicion-chult";
const B = await imp("data/price-book"), D = await imp("data/supplies"), P = await imp("prices"), W = await imp("apps/prices-app"), A = await imp("aa-bridge"), L = await imp("departure"), V = await imp("apps/city-view"), S = await imp("stay"), Pack = await imp("items-pack"), Shops = await imp("city-shops");
const { SHELTER_GEAR_BY_KEY: GEAR, buildShelterGearItem } = await imp("data/shelter-gear"), { applyReturn, applyTransfer, scanInventories, stowed, waterCapacity } = await imp("inventory"), { getReserve, setReserve } = await imp("supplies"), { purseCp } = await imp("feats"), { replaceJourney } = await imp("journey");
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.isOwner = true; }
game.socket = { emit() {}, on() {} }; game.actors[Symbol.iterator] = () => members[Symbol.iterator](); globalThis.canvas = { scene: { id: "c", name: "Port Nyanzaru" } };
const [ana] = members, hard = (on) => settings.set(`${ID}.meatgrinder`, on), clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]|(Prices|Supply|City)\.[A-Z]/); return h; };
S.initStay(); L.initDeparture(); W.initPrices(); await replaceJourney({}); setDay(51); setState({ plan: {} }); user.isGM = true; hard(false);
const item = (id) => A.chultCatalogEntries().find(e => e.id === id);

// 1. Textos en los dos idiomas, uno por cosa.
for (const l of ["es", "en"]) { const T = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP; for (const k of D.SUPPLY_KEYS) for (const f of ["Name", "Text", "Does"]) assert.ok(T.Supply[k]?.[f], `${l} ${k}.${f}`); assert.deepEqual(Object.keys(T.Supply).filter(k => k !== "Kind").sort(), [...D.SUPPLY_KEYS].sort()); assert.deepEqual(Object.keys(T.Prices.Measure), [...D.STOCK_KEYS]); for (const g of Object.keys(B.PRICE_GROUPS)) assert.ok(T.Prices.Group[g]); }

// 2. De fábrica, lo de siempre, y el agua en odres llenos: nunca gratis. Con la Picadora, las provisiones suben.
assert.deepEqual(D.STOCK_KEYS.map(k => P.stockPrice(k).cp), [20, 50, 5, 100, 10, 50, 100, 5000]); assert.equal(item("ec_shlt_jungleBoots").cost, 90); assert.equal(item("ec_shlt_jungleBoots").fixed, false);
hard(true); for (const k of D.STOCK_KEYS) assert.ok(P.stockPrice(k).cp > D.STOCK[k].cp, k); assert.equal(L.stockCost("water", 10), 600); hard(false); assert.equal(L.stockCost("water", 10), 400, "20 odres"); assert.equal(L.stockCost("water", 0.5), 20);
for (const k of D.SUPPLY_KEYS) assert.ok(P.supplyCp(k) > 0, k);
{ const skin = P.supplyCp("waterskin"), jug = P.supplyCp("jug"), barrel = P.supplyCp("barrel"); assert.equal(skin, 20); assert.ok(jug < skin * 2 && jug > skin); assert.ok(barrel < skin * 80 && barrel > skin * 60, "a lo grande sale algo mejor, sin chollos"); }

// 3. Un precio puesto manda en el mostrador, en la tienda y en la ficha, con Picadora o sin ella. Se borra y vuelve.
await P.setPrice("ec_sup_repellent", 250); await P.setPrice("ec_sup_water", 30);
for (const on of [false, true]) { hard(on); assert.equal(L.stockCost("repellent", 21), 500); assert.equal(L.stockCost("water", 10), 600); const s = P.supplyCatalog().find(e => e.rawId === "repellent"); assert.equal(s.cost, 2.5); assert.ok(s.fixed); } hard(false);
assert.deepEqual(P.supplyItemData("repellent").system.price, { value: 25, denomination: "sp" }); assert.equal(P.supplyCp("barrel"), 2100, "80 odres a 3 pp, menos el 15 %, sin picos"); assert.equal(P.supplyCp("waterskin"), 30); await P.setPrice("ec_sup_barrel", 500); assert.equal(P.supplyCp("barrel"), 500); await P.setPrice("ec_sup_barrel", null);
await P.setPrice("ec_shlt_jungleBoots", 4000); assert.equal(item("ec_shlt_jungleBoots").cost, 40); assert.ok(item("ec_shlt_jungleBoots").fixed); { const b = buildShelterGearItem(GEAR.jungleBoots); assert.deepEqual(b.system.price, { value: 40, denomination: "gp" }); assert.match(b.system.description.value, /40 gp/); }
await P.setPrice("ec_shlt_curingSalt", 20); { const c = buildShelterGearItem(GEAR.curingSalt).system; assert.ok(c.price.value > 0 && c.price.value * c.quantity * { gp: 100, sp: 10, cp: 1 }[c.price.denomination] <= 20, "barato, pero no gratis ni más caro que el paquete"); }
await P.setPrice("ec_sup_repellent", null); assert.equal(L.stockCost("repellent", 21), 200); await P.setPrice("ec_sup_food", 0); assert.equal(L.stockCost("food", 9), 0, "gratis también vale");

// 4. Un grupo entero: se multiplica lo que no tenga precio propio. Y se deja como venía.
await P.setGroupFactor("gear", 1.5); assert.equal(item("ec_shlt_mosquitoNet").cost, 128, "85 × 1,5, sin picos"); assert.equal(item("ec_shlt_jungleBoots").cost, 40); assert.equal(item("ec_pot_explorer_1").cost, 25); assert.equal(item("ec_shlt_mosquitoNet").fixed, false);
await P.setGroupFactor("supplies", 2); assert.equal(L.stockCost("repellent", 20), 200); assert.equal(L.stockCost("water", 10), 600);
await P.resetGroup("gear"); assert.equal(item("ec_shlt_jungleBoots").cost, 90); assert.equal(L.stockCost("water", 10), 600, "lo de otro grupo se queda"); await P.resetGroup("supplies"); assert.equal(L.stockCost("food", 1), 50); assert.deepEqual(settings.get(`${ID}.prices`), { own: {}, by: {} });

// 5. Un ajuste roto no cobra cosas raras, y un jugador no cambia nada.
B.setBook({ own: { ec_sup_food: -5, ec_sup_feed: "x", nada: 3, ec_sup_incense: null }, by: { gear: 7, nada: 2 } }); assert.equal(L.stockCost("food", 1), 50); assert.equal(L.stockCost("incense", 1), 10); assert.equal(item("ec_shlt_jungleBoots").cost, 90); P.loadPrices();
user.isGM = false; await assert.rejects(() => P.setPrice("ec_sup_food", 1)); assert.equal(W.openPrices(), null); user.isGM = true;

// 6. Lo que se compra en la tienda lo entiende la reserva: cada objeto va a su casilla, con su cantidad.
for (const lang of ["es", "en"]) {
  game.i18n.lang = lang; const want = { food: 1, repellent: 20, incense: 1, tinderbox: 1, catchers: 1, feed: 10, canoes: 1, jug: 1, waterskin: 0.5, barrel: 40 };
  for (const [k, n] of Object.entries(want)) { const d = P.supplyItemData(k, 2); clean(JSON.stringify(d)); ana.items.length = 0; ana.items.push({ id: k, ...d, getFlag: () => undefined }); const r = scanInventories().rows.filter(x => x.itemId === k); assert.equal(r.length, 1, `${lang} ${k}`); assert.equal(r[0].kind, ["jug", "waterskin", "barrel"].includes(k) ? "water" : k); assert.equal(r[0].amount, n * 2, k); }
} game.i18n.lang = "en"; ana.items.length = 0;
{ const docs = D.SUPPLY_KEYS.map(k => A.buildChultCatalogItem(`ec_sup_${k}`, 3)); assert.ok(docs.every(d => d.system.quantity === 3 && /^[A-Za-z0-9]{16}$/.test(d._id))); assert.equal(new Set(docs.map(d => d._id)).size, docs.length); assert.equal(A.buildChultCatalogItem("ec_sup_nada"), null); assert.ok(Pack.itemFolders().some(f => f.name === "Supplies")); }

// 7. La ventana del mostrador: todo a la venta con su precio, y la cantidad que se quiera.
{
  await setReserve({ water: 500, food: 500 }); ana.system.currency = { gp: 100, sp: 0, cp: 0, ep: 0, pp: 0 }; const app = new V.CityApp(); app.view.tab = "leave"; app.view.payer = ana.id;
  const html = clean(await app._renderHTML()); for (const k of D.STOCK_KEYS) assert.ok(html.includes(`data-city-qty="${k}"`), k); assert.match(html, /1 gp per vial of 20/); assert.match(html, /2 sp per half-gallon waterskin/); assert.doesNotMatch(html, /[Ff]ree/); assert.match(html, /<span>waterskin<\/span>/); assert.match(html, /<span>vials?<\/span>/); assert.match(html, /data-action="cityPrices"/);
  user.isGM = false; assert.doesNotMatch(await app._renderHTML(), /cityPrices/); user.isGM = true;
  const before = purseCp(ana); await L.buyStock({ canoes: 1, incense: 7 }, ana.id); assert.equal(purseCp(ana), before - 5070); assert.equal(getReserve().canoes, 1); assert.equal(getReserve().incense, 7);
  // Un odre es medio galón: se cobra uno, no dos. Lo comprado lo dice la tarjeta en odres, y suma sitio para el agua si el grupo lleva la cuenta.
  await setReserve({}); const purse = purseCp(ana); await L.buyStock({ water: 0.5 }, ana.id); assert.equal(purse - purseCp(ana), 20); assert.equal(getReserve().water, 0.5); await L.buyStock({ water: 10, repellent: 1 }, ana.id); assert.equal(purse - purseCp(ana), 520); assert.match(messages.at(-1).content, /20 waterskins/); assert.match(messages.at(-1).content, /1 vial</); assert.equal(getReserve().repellent, 20);
  assert.equal(waterCapacity(), 0, "sin recipientes en las fichas no se lleva la cuenta"); const barrel = { id: "b", ...P.supplyItemData("barrel"), getFlag: (_m, k) => barrel.flags[ID][k], update: async (u) => { barrel.flags[ID].emptied = u[`flags.${ID}.emptied`]; barrel.flags[ID].fullWeight = u[`flags.${ID}.fullWeight`]; barrel.system.weight.value = u["system.weight.value"]; } }; ana.items.length = 0; ana.items.push(barrel); assert.equal(waterCapacity(), 40 + 10.5);
  // Un barril pasa a la reserva entero, pesa lo suyo vacío y vuelve igual.
  const had = getReserve().water; ana.items.length = 0; ana.items.get = (id) => ana.items.find(i => i.id === id); await ana.createEmbeddedDocuments("Item", [P.supplyItemData("barrel")]); await applyTransfer(scanInventories().rows); assert.equal(ana.items.length, 0, "sale de la ficha"); assert.equal(stowed("water")[0].lb, 80); assert.equal(waterCapacity() > 40, true); assert.equal(getReserve().water, had + 40);
  await applyReturn(); { const b = ana.items.filter(i => i.name === P.supplyItemData("barrel").name); assert.equal(b.length, 1); assert.equal(b[0].system.weight.value, 400); assert.ok(!b[0].getFlag(ID, "emptied")); } assert.equal(stowed().length, 0); ana.items.length = 0;
  globalThis.ArmasAmpliadas = { merchants: () => [{ id: "o", name: "The Dry Boot", specialty: "expedition", label: "x" }], merchantPresets: () => [] }; await Shops.toggleShop("o", true); assert.match(await app._renderHTML(), /The Dry Boot/); delete globalThis.ArmasAmpliadas;
}

// 8. La ventana de precios: las cinco pestañas, con todo lo que se vende, y lo cambiado se nota.
{
  await P.setPrice("ec_sup_canoes", 9900); const app = new W.PricesApp(); let n = 0;
  for (const g of Object.keys(B.PRICE_GROUPS)) { app.group = g; const html = clean(await app._renderHTML()), rows = html.match(/data-price-row=/g).length; assert.equal(rows, W.priceRows(g).length); n += rows; }
  const sold = new Set([...P.supplyCatalog(), ...A.chultCatalogEntries()].map(e => e.id)), rows = new Set(Object.keys(B.PRICE_GROUPS).flatMap(g => W.priceRows(g).map(r => r.id))); for (const id of sold) assert.ok(rows.has(id === "ec_sup_waterskin" ? "ec_sup_water" : id), id); assert.equal(n, rows.size);
  app.group = "supplies"; assert.match(await app._renderHTML(), /is-own" data-price-row="ec_sup_canoes".*?Normally 50 gp/); hard(true); assert.match(clean(await app._renderHTML()), /Meat Grinder|Meatgrinder/i); hard(false); await P.resetGroup("supplies");
}
assert.ok(hooks[`${ID}.prices`]?.length, "todas las pantallas se enteran");
console.log("PRICES_OK");
