/** 1.81.0: los lugares que conoce cada guía. Datos y textos completos, la CD de orientarse, la ventana de elegir y lo que un jugador no ve. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { hexKeyOf, here, messages, scene, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const P = await imp("data/guide-places"), K = await imp("guide-places"), G = await imp("guides"), B = await imp("guide-bond"), V = await imp("apps/guide-view"), R = await imp("route"), { getState } = await imp("state");
const { GUIDES, GUIDE_KEYS } = await imp("data/guides"), { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { hudCardHTML } = await imp("hud"), { journeySection } = await imp("apps/journey-section");
(await imp("trip-mods")).initTripMods();
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; }, esc = foundry.utils.escapeHTML, last = () => messages.at(-1);
for (const a of members) { a.update = async () => a; a.setFlag = async () => a; a.createEmbeddedDocuments = async (_t, d) => d; a.deleteEmbeddedDocuments = async () => []; }
game.users.filter = () => [user]; setDay(50); setState({ plan: {} });
const L = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP]));

// 1. Cada guía con lo suyo, cada lugar con quien lo conozca, y todo escrito en los dos idiomas, sin renglones de sobra ni repetidos.
assert.deepEqual(Object.keys(P.KNOWS).sort(), [...GUIDE_KEYS].sort());
for (const g of GUIDE_KEYS) {
  const { sure, heard, quiet } = P.KNOWS[g], all = [...sure, ...heard, ...quiet];
  assert.ok(sure.length, `${g} no sabe llegar a ningún sitio`); assert.equal(new Set(all).size, all.length, g); for (const k of all) assert.ok(P.PLACES[k], k);
  for (const l of ["es", "en"]) assert.deepEqual(Object.keys(L[l].Guides[g].Places).sort(), [...all].sort(), `${l} ${g}`);
}
for (const l of ["es", "en"]) { assert.deepEqual(Object.keys(L[l].Places).sort(), [...P.PLACE_KEYS].sort()); const said = GUIDE_KEYS.flatMap(g => Object.values(L[l].Guides[g].Places)); assert.equal(new Set(said).size, said.length); }
for (const k of P.PLACE_KEYS) { assert.ok(GUIDE_KEYS.some(g => P.knowsPlace(g, k)), `nadie conoce ${k}`); for (const l of ["es", "en"]) assert.equal(P.placeOf(L[l].Places[k]), k, `${l} ${k}`); }
for (const [t, k] of [["12. Camp Righteous", "righteous"], ["M’bala", "mbala"], ["Needle’s Bones", "needles"], ["Lake Luo", "aldani"], ["Tomb of Annihilation", null], ["Port Nyanzaru", null], ["", null], [null, null]]) assert.equal(P.placeOf(t), k, String(t));
// Lo que calla cada uno no se le escapa en lo que dice delante de todos.
for (const l of ["es", "en"]) for (const g of GUIDE_KEYS) { const open = [...P.KNOWS[g].sure, ...P.KNOWS[g].heard].map(k => L[l].Guides[g].Places[k]).join(" "); for (const q of P.KNOWS[g].quiet) assert.ok(!P.PLACES[q].test(open), `${g} suelta ${q}`); }

// 2. El mapa: tres lugares, uno al otro lado del mar.
const at = { 1: [10, 24], 2: [12, 24], 3: [5, 24], 4: [10, 27] }, was = scene.grid.getOffset;
scene.grid.getOffset = (o) => { const n = scene.notes.find(x => x.x === o?.x && x.at); return n ? { i: n.at[0], j: n.at[1] } : was(o); };
scene.notes = [["1", "Firefinger"], ["2", "Omu"], ["3", "Bay of Chult"], ["4", "Fort Beluarian"]].map(([id, text], n) => ({ id, text, x: 90000 + n, y: 1, at: at[id] }));
const map = K.placesOnMap(); assert.deepEqual([map.firefinger.hexes, map.omu.hexes, map.bay.hexes, map.beluarian.hexes, map.mezro], [0, 2, null, 3, undefined]);
assert.equal(R.routeTo(hexKeyOf(here.i, here.j), map.beluarian.key).length, map.beluarian.hexes, "cuenta lo mismo que la ruta");

// 3. Orientarse: 2 menos si sabe llegar, 1 si ha oído, nada si no; lo que calla, solo cuando confía. Y solo orientarse.
const parts = (kind = "nav") => K.placeParts(kind).map(p => p.value);
const hire = async (g, loyalty) => { await G.hireGuide(g, "deal"); await B.patchBond(g, { loyalty }); }, goto = (k) => R.setDestination(map[k].key, map[k].label);
await goto("firefinger"); assert.deepEqual(parts(), [], "sin guía, nada");
await hire("azaka", 5); assert.deepEqual(parts(), [-2]); assert.deepEqual(parts("hunt"), []); await hire("shago", 5); assert.deepEqual(parts(), [-1]); await hire("beatrix", 5); assert.deepEqual(parts(), []);
await goto("omu"); await hire("eku", 9); assert.deepEqual(parts(), [], "se lo calla"); await hire("eku", 10); assert.deepEqual(parts(), [-2]);
const label = computeDC("nav", { zone: "jungle", rules, weather: { sky: "light" } }).parts.map(p => p.label).join(" "); assert.match(label, /Eku/); assert.doesNotMatch(label, /Omu|know|heard|way/i, "la CD la ven todos: solo dice su nombre");
await R.setDestination(null); assert.deepEqual(parts(), []); await R.setDestination(map.omu.key, map.omu.key); assert.deepEqual(parts(), [-2], "elegido pulsando el mapa");

// 4. Elegir: la pestaña, los botones y «¿Adónde van?», que apaga a quien no conoce el sitio y se junta con «¿Qué necesitan?».
{
  let shown = null; const DV = foundry.applications.api.DialogV2, wait = DV.wait; DV.wait = async (o) => { shown = o; return null; }; await V.chooseGuide(); DV.wait = wait;
  const h = clean(shown.content); for (const g of GUIDE_KEYS) assert.ok(h.includes(`data-xg-how="${g}"`)); assert.equal((h.match(/data-xg-tab="places"/g) ?? []).length, GUIDE_KEYS.length); assert.match(h, /Fort Beluarian \(3 hexes\)/); assert.match(h, /data-xg-go="beluarian" data-hex="0010-0027"/); assert.doesNotMatch(h, /data-xg-go="mezro"/, "lo que no está en el mapa no lleva botón");
  const el = (dataset = {}, value = "") => ({ dataset, value, hidden: true, textContent: "", on: {}, attrs: {}, cls: new Set(), addEventListener(k, f) { this.on[k] = f; }, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } });
  const keys = ["none", ...GUIDE_KEYS], items = keys.map(k => { const i = el({}, k), box = { classList: { toggle: (_c, on) => { i.out = on; } } }; i.closest = () => box; return i; }), hows = GUIDE_KEYS.map(k => el({ xgHow: k })), needs = ["route", "night"].map(n => el({ xgNeed: n })), where = el({}, "omu");
  const root = { querySelector: (q) => (q === "[data-xg-where]" ? where : null), querySelectorAll: (q) => ({ ".xg-list input": items, "[data-xg-how]": hows, "[data-xg-need]": needs })[q] ?? [] };
  shown.render(null, { element: root }); const on = () => keys.filter((_k, i) => !items[i].out);
  where.on.change(); assert.deepEqual(on().sort(), ["eku", "salida"]); assert.equal(hows[GUIDE_KEYS.indexOf("eku")].textContent, L.en.Guides.Knows.Quiet); assert.equal(hows[GUIDE_KEYS.indexOf("azaka")].hidden, true);
  where.value = "firefinger"; where.on.change(); assert.deepEqual(on().sort(), ["azaka", "river", "shago"]); needs[1].on.click(); assert.ok(on().includes("azaka") && on().every(k => ["azaka", "river", "shago"].includes(k))); needs[1].on.click(); where.value = ""; where.on.change(); assert.equal(on().length, keys.length); assert.ok(hows.every(x => x.hidden));
}

// 5. Todo esto es solo del DJ: ni en la ficha, ni en el HUD, ni en el chat sale nada para un jugador. Él lo tiene en el Panel.
for (const g of GUIDE_KEYS) {
  await hire(g, 7); const panel = clean(V.guideCardHTML()), at = messages.length; user.isGM = false; const sheet = clean(V.sheetHTML()), hud = hudCardHTML({ gm: false, mode: "full" }); user.isGM = true;
  for (const k of [...P.KNOWS[g].sure, ...P.KNOWS[g].heard, ...P.KNOWS[g].quiet]) { const t = esc(L.en.Guides[g].Places[k]); assert.ok(panel.includes(t), `${g} ${k}`); for (const h of [sheet, hud]) assert.ok(!h.includes(t), `${g}: un jugador ve ${k}`); }
  assert.ok(panel.indexOf("xg-places-now") > panel.indexOf("xg-gm"), "dentro de lo del DJ"); assert.doesNotMatch(sheet + hud, /guideGo|data-xg-go|xg-places|Where they can take you/); assert.equal(messages.length, at);
}
assert.equal(K.tellPlaces, undefined);
await hire("azaka", 5); assert.match(clean(journeySection()), /data-key="guideGo"/);
await V.goToPlace(map.beluarian.key, "beluarian"); assert.deepEqual(getState().plan.destination, { key: "0010-0027", label: "Fort Beluarian" });

// 6. Al entrar en el lugar, la tarjeta del DJ trae lo que el guía sabe de él; y una sola vez.
setState({ placesSeen: [] }); await R.announcePlaces(map.firefinger.key); const card = messages.findLast(m => /Firefinger/.test(m.content) && m.content.includes(esc(L.en.Guides.azaka.Places.firefinger))); assert.ok(card); clean(card.content); assert.ok(card.whisper.length, "la tarjeta del lugar es solo del DJ"); assert.equal((await R.announcePlaces(map.firefinger.key)).length, 0);
await G.dismissGuide(); setState({ placesSeen: [] }); await R.announcePlaces(map.firefinger.key); assert.ok(!last().content.includes(esc(L.en.Guides.azaka.Places.firefinger)));
console.log("GUIDE_PLACES_OK");
