/** 1.83.0: los mapas de Volo. Fichas, tienda, la CD de orientarse, la tarjeta del DJ y lo que un jugador no ve. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, user } from "./helpers/world.mjs";
import { here, hooks, liven, messages, partyActor, scene, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`);
const D = await imp("data/volo-maps"), V = await imp("volo-maps"), P = await imp("data/guide-places"), R = await imp("route"), { getState } = await imp("state"), { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules");
const { chultCatalogEntries, buildChultCatalogItem } = await imp("aa-bridge"); (await imp("trip-mods")).initTripMods();
const L = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP])), esc = foundry.utils.escapeHTML;
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]|\{\w+\}/); return h; };
for (const a of members) liven(a);
game.users.filter = () => [user]; setDay(50); setState({ plan: {} });

// 1. Diez lugares, carísimos, y ninguno de los que cargan con la aventura.
assert.equal(D.VOLO_MAPS.length, 10); const KEY = ["omu", "orolunga", "mezro", "hisari", "kirSabal", "nangalore", "heart", "wyrmheart", "hrakhamar", "dungrunglung", "needles", "mbala"];
for (const { place, cost, _id } of D.VOLO_MAPS) { assert.ok(P.PLACES[place] && !KEY.includes(place), place); assert.ok(cost >= 600, place); assert.match(_id, /^[A-Za-z0-9]{16}$/); }
// Nada de lo que se ve nombra un sitio importante, y lo que Volo dibujó mal no está en la ficha.
for (const l of ["es", "en"]) for (const { place } of D.VOLO_MAPS) { const t = L[l].VoloMap[place]; assert.deepEqual(Object.keys(t).sort(), ["Errata", "Look", "Says"]); for (const k of KEY) assert.ok(!P.PLACES[k].test(`${t.Look} ${t.Says}`), `${l} ${place} nombra ${k}`); assert.doesNotMatch(Object.values(t).join(" "), /vosotros|os \w+áis|m[oó]dulo|module/i); }
for (const d of D.voloMapDocs()) { const p = D.mapOf(d), h = clean(d.system.description.value); assert.ok(h.includes(L.en.VoloMap[p].Look) && !h.includes(L.en.VoloMap[p].Errata) && !JSON.stringify(d).includes(L.en.VoloMap[p].Errata), p); assert.match(h, /reduced by <b>2<\/b>/); assert.ok(d.system.activities[D.STUDY_ID]); }

// 2. La tienda de Volo los pide aparte: no salen en el catálogo del que beben las demás tiendas y el botín.
const list = D.voloCatalog(); assert.equal(list.length, 10); for (const e of list) { const b = D.buildVoloItem(e.id); assert.equal(b.name, e.en); assert.equal(b.system.price.value, e.cost); assert.equal(e.cat, "maps"); }
assert.ok(!chultCatalogEntries().some(e => /ec_map_/.test(e.id))); assert.equal(buildChultCatalogItem("ec_map_vorn"), null); assert.equal(D.buildVoloItem("ec_map_omu"), null); assert.equal(D.buildVoloItem("hg_x"), null); assert.equal(D.buildVoloItem(null), null);

// 3. Con el mapa y de camino: 2 menos. Otro destino, otra tirada o sin el mapa: nada. Dos iguales no suman, y en el cofre vale.
const at = { 1: [8, 24], 2: [12, 24] }, was = scene.grid.getOffset; scene.grid.getOffset = (o) => { const n = scene.notes.find(x => x.x === o?.x && x.at); return n ? { i: n.at[0], j: n.at[1] } : was(o); };
scene.notes = [["1", "Vorn"], ["2", "Yellyark"]].map(([id, text], n) => ({ id, text, x: 90000 + n, y: 1, at: at[id] }));
const vorn = () => { const { _id, ...d } = D.mapItemData("vorn"); return d; }, value = (k = "nav") => V.mapParts(k).map(p => p.value), [ana, beto] = members;
await R.setDestination("0008-0024", "Vorn"); assert.deepEqual(value(), []); const [map] = await ana.createEmbeddedDocuments("Item", [vorn()]); assert.deepEqual(value(), [-2]); await beto.createEmbeddedDocuments("Item", [vorn()]); assert.deepEqual(value(), [-2]); assert.deepEqual(value("hunt"), []);
const dc = () => computeDC("nav", { zone: "jungle", rules, weather: { sky: "light" } }); assert.ok(dc().parts.some(p => p.label === L.en.VoloMap.DC && p.value === -2));
await R.setDestination("0012-0024", "Yellyark"); assert.deepEqual(value(), []); await R.setDestination(null); assert.deepEqual(value(), []);

// 4. Estudiarlo: tarjeta solo del DJ, con dónde queda, la errata y el botón; al jugador, nada.
const seen = messages.length; game.actors.get = (id) => members.find(a => a.id === id); ana.isOwner = true; ana.testUserPermission = () => true;
const button = async () => { hooks["dnd5e.postUseActivity"].forEach(f => f({ item: map })); await new Promise(r => setTimeout(r, 5)); return messages.at(-1); };
let card = await button(); assert.equal(messages.length, seen + 1); assert.ok(card.whisper.length, "susurrada al DJ"); clean(card.content);
assert.ok(card.content.includes(esc(L.en.VoloMap.vorn.Errata))); assert.match(card.content, /2 hexes away/); assert.match(card.content, /data-action="exp-volo-map"/); assert.doesNotMatch(card.content, new RegExp(esc(L.en.VoloMap.Lost).slice(0, 25)));
partyActor.flags["dnd-tomb-annihilation"] = { ...(partyActor.flags["dnd-tomb-annihilation"] ?? {}), lost: true }; card = await button(); assert.ok(card.content.includes(esc(L.en.VoloMap.Lost))); partyActor.flags["dnd-tomb-annihilation"].lost = false;
for (const f of hooks["expedicion-chult.cardAction"]) await f("exp-volo-map", {}, { dataset: { hex: "0008-0024", place: "vorn" } }); assert.deepEqual(getState().plan.destination, { key: "0008-0024", label: "Vorn" });
scene.notes = [scene.notes[1]]; card = await button(); assert.match(card.content, /no note for Vorn/); assert.doesNotMatch(card.content, /exp-volo-map/);
await assert.rejects(async () => { ana.testUserPermission = () => false; const isGM = user.isGM; game.users.get = () => ({ isGM: false }); try { await V.studied({ actorId: ana.id, place: "vorn" }, "otro"); } finally { user.isGM = isGM; } });

// 5. Hacia dónde: las seis direcciones, y nada si están encima.
scene.grid.getCenterPoint = ({ i, j }) => ({ x: j * 100, y: i * 115 + (j % 2) * 58 });
assert.equal(V.headingTo(`00${here.i}-00${here.j}`), ""); assert.equal(V.headingTo("0005-0024"), L.en.Dir.N); assert.equal(V.headingTo("0015-0024"), L.en.Dir.S); assert.equal(V.headingTo("0008-0028"), L.en.Dir.NE); assert.equal(V.headingTo("0012-0020"), L.en.Dir.SW); assert.equal(V.headingTo("0012-0028"), L.en.Dir.SE); assert.equal(V.headingTo("0008-0020"), L.en.Dir.NW);

// 6. Al llegar, la tarjeta del lugar trae la errata si llevan el mapa, y solo si lo llevan.
scene.notes = [{ id: "1", text: "Vorn", x: 90000, y: 1, at: [8, 24] }]; setState({ placesSeen: [] }); await R.announcePlaces("0008-0024"); assert.ok(messages.at(-1).content.includes(esc(L.en.VoloMap.vorn.Errata))); assert.ok(messages.at(-1).whisper.length);
ana.items.length = 0; beto.items.length = 0; setState({ placesSeen: [] }); await R.announcePlaces("0008-0024"); assert.ok(!messages.at(-1).content.includes(esc(L.en.VoloMap.vorn.Errata)));
console.log("VOLO_MAPS_OK");
