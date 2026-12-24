/** 1.52.0: lo que hace único a cada guía. Lealtad, gestos, favores, metas, legados y sus ventanas. */
import assert from "node:assert/strict";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dice, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const G = await imp("guides"), B = await imp("guide-bond"), F = await imp("guide-favors"), V = await imp("apps/guide-view"), Day = await imp("day");
const { GUIDES, GUIDE_KEYS } = await imp("data/guides"), { getJourney } = await imp("journey"), { getState } = await imp("state"), { getReserve } = await imp("supplies");
const { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { placeBonus, placeLabels } = await imp("place-bonus"), { hudCardHTML } = await imp("hud");
(await imp("trip-mods")).initTripMods();
const last = () => messages.at(-1), setting = (k, v) => settings.set(`expedicion-chult.${k}`, v);
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; };
for (const a of members) {
  const fx = a.effects = [];
  a.update = async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(a, k, v); };
  a.setFlag = async (m, k, v) => foundry.utils.setProperty(a.flags, `${m}.${k}`, v);
  a.createEmbeddedDocuments = async (_t, docs) => { for (const d of docs) fx.push({ id: `e${fx.length}`, ...d }); return docs; };
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) fx.splice(fx.findIndex(e => e.id === id), 1); };
  a.system.attributes.exhaustion = 0;
}
setDay(50);
const bond = (k, patch) => B.patchBond(k, patch);
const dc = (kind, zone = "jungle") => { const [all, bare] = [false, true].map(b => computeDC(kind, { zone, rules, weather: { sky: "light" }, bare: b }).parts.reduce((n, p) => n + p.value, 0)); return all - bare; };

// 1. Todos tienen lo suyo, y no hay dos iguales.
for (const k of GUIDE_KEYS) {
  const d = GUIDES[k];
  assert.equal(typeof F.FAVORS[k], "function", k); assert.ok(d.favor.rest >= 2 && d.likes.length === 2 && d.dislikes.length === 2 && Object.keys(d.legacy).length, k);
}
assert.equal(new Set(GUIDE_KEYS.map(k => JSON.stringify(GUIDES[k].legacy))).size, GUIDE_KEYS.length);
assert.equal(new Set(GUIDE_KEYS.map(k => [...GUIDES[k].likes, "/", ...GUIDES[k].dislikes].join())).size, GUIDE_KEYS.length);

// 2. Lealtad: empieza en la mitad, no se sale, y al llegar a 10 la pega deja de contar.
await G.hireGuide("eku", "deal");
assert.equal(B.loyaltyMax(), 10); assert.equal(G.currentGuide().loyalty, 5);
assert.equal(dc("water"), -4); assert.equal(dc("hunt"), 2, "su pega");
dice.queue.push(3); assert.equal(await G.changeLoyalty("help"), 8); assert.equal(last().whisper.length, 0 + game.users.filter(u => u.isGM).length);
const before = messages.length;
dice.queue.push(4); assert.equal(await G.changeLoyalty("help"), 10);
assert.equal(dc("hunt"), 0, "leal: sin pega"); assert.equal(messages.length, before + 3, "aviso al DJ, tarjeta para todos y sus dos ramas"); assert.ok(messages.at(-2).content.includes("kings")); assert.ok(last().content.includes("exp-guide-path"));
dice.queue.push(-2); await G.changeLoyalty("harm"); assert.equal(dc("hunt"), 2, "y vuelve si la pierde");
dice.queue.push(4); await G.changeLoyalty("help"); assert.ok(!last().content.includes("kings"), "eso solo lo dice una vez");
dice.queue.push(-50); assert.equal(await G.changeLoyalty("harm"), 0); assert.equal(B.loyaltyState(G.currentGuide()), "gone");
assert.deepEqual(await G.guideCue(), { secret: false, owes: false, gone: true });
await G.dismissGuide(); await G.hireGuide("eku", "deal"); assert.equal(G.currentGuide().loyalty, 3, "vuelve con recelo");

// 3. Gestos: tres buenos días, 1 de lealtad; la deuda le molesta a cualquiera.
const good = { weather: {}, plan: {}, camp: { results: { a: { key: "nurse", success: true } } } }, bad = { weather: {}, plan: {}, camp: { march: { a: { key: "hunt", success: true, food: 3 } } } };
assert.deepEqual(await G.settleBond(good), { delta: 1, why: ["cared"], step: 0 }); await G.settleBond(good);
assert.equal((await G.settleBond(good)).step, 1); assert.equal(G.currentGuide().loyalty, 4); assert.equal(G.currentGuide().trust, 0);
assert.deepEqual((await G.settleBond(bad)).why, ["hunted"]); assert.equal(G.currentGuide().trust, -1);
assert.equal((await G.settleBond({ weather: {}, plan: {}, camp: {} })).delta, 0);
assert.ok(B.daySigns({ encounters: [{ hit: true, avoided: true }], plan: { pace: "fast" } }).has("dodged")); assert.ok(!B.daySigns({ encounters: [{ hit: true, avoided: true }], plan: {} }).has("fought"));
assert.ok(B.daySigns({ encounters: [{ hit: true }], plan: { pace: "slow" } }, { debt: 5 }).has("owed")); assert.ok(B.daySigns({ inPlace: true, plan: { pace: "fast" } }).has("idle"));
assert.equal(B.gestureOf("musharib", new Set(["owed", "home"])).delta, 0);

// 4. El favor: hace falta confianza, su momento y haber descansado.
setting("state", {}); setState({ phase: "travel", weather: { sky: "light" }, hexes: { allowed: 1, moved: 1 } });
assert.equal(F.favorState().ready, false); await assert.rejects(F.useFavor(), /Eku/);
await bond("eku", { loyalty: 7 });
await assert.rejects(F.useFavor(), /exhausted/, "sin cansados no se gasta"); assert.equal(G.currentGuide().favorDay, null);
members[1].system.attributes.exhaustion = 2; members[2].system.attributes.exhaustion = 4; assert.equal(F.favorState().now, true);
await F.useFavor(); assert.deepEqual(members.slice(1, 3).map(a => a.system.attributes.exhaustion), [2, 3], "la más cansada");
assert.equal(F.favorState().ready, false); assert.equal(F.favorState().wait, 5); setDay(54); assert.equal(F.favorState().wait, 1); setDay(55); assert.equal(F.favorState().ready, true);
await bond("eku", { loyalty: 10 }); await F.useFavor(); assert.deepEqual(members.slice(1, 3).map(a => a.system.attributes.exhaustion), [1, 2], "leal: todos");
setDay(59); assert.equal(F.favorState().ready, true, "leal: un día menos"); setting("meatgrinder", true); assert.equal(F.favorState().wait, 1); setting("meatgrinder", false);

const as = async (k, loyalty, state) => { setState({ phase: "travel", stopped: null, inPlace: false, weather: { sky: "light", event: null }, hexes: { allowed: 2, moved: 1 }, encounters: [], ...state }); await G.hireGuide(k, "deal"); await bond(k, { loyalty, favorDay: null }); };
// Salida: hexágonos, y los encuentra.
await (await imp("toa")).setTravelFlags({ lost: true }); await as("salida", 5); await F.useFavor(); assert.equal(getState().hexes.allowed, 3); assert.equal((await imp("toa")).travelFlags().lost, false);
await as("salida", 10); await F.useFavor(); assert.equal(getState().hexes.allowed, 4);
await as("salida", 5, { inPlace: true }); assert.equal(F.favorState().ready, false); await as("salida", 5, { phase: "camp" }); assert.equal(F.favorState().ready, false);
// Qawasha: comida y ventaja para los enfermos.
let food = getReserve().food; await as("qawasha", 5); await F.useFavor(); assert.equal(getReserve().food, food + 5); await as("qawasha", 10); await F.useFavor(); assert.equal(getReserve().food, food + 15); assert.equal(members[2].system.attributes.exhaustion, 1);
// Shago: puntos de golpe temporales según el nivel.
members[0].system.details = { level: 6 }; await as("shago", 5); await F.useFavor(); assert.equal(members[0].system.attributes.hp.temp, 11);
await as("shago", 10); await F.useFavor(); assert.equal(members[0].system.attributes.inspiration, true);
// Azaka: solo con un encuentro delante; rodearlo lo quita de en medio y sorprenderlo, no.
const DV = foundry.applications.api.DialogV2, wait = DV.wait;
await as("azaka", 5); assert.equal(F.favorState().ready, false);
const met = { stopped: "encounter", encounters: [{ slot: "morning", hit: true, draw: { name: "Zombies" } }] };
await as("azaka", 5, met); assert.equal(F.favorState().now, true); DV.wait = async () => null; assert.equal(await F.useFavor(), null); assert.equal(G.currentGuide().favorDay, null, "cerrar no lo gasta");
DV.wait = async () => "ambush"; await F.useFavor(); assert.equal(getState().stopped, "encounter");
await as("azaka", 10, met); food = getReserve().food; DV.wait = async () => "avoid"; dice.queue.push(7); await F.useFavor(); assert.equal(getState().stopped, null); assert.equal(getState().encounters[0].avoided, true); assert.equal(getReserve().food, food + 7);
DV.wait = wait;
// River Mist y Flask of Wine: el alijo.
const had = getReserve(); await as("river", 5); dice.queue.push(4, 3); await F.useFavor(); let now = getReserve(); assert.deepEqual([now.water - had.water, now.food - had.food, now.repellent - had.repellent, now.incense - had.incense], [4, 3, 5, 1]);
// Musharib: esta noche, y solo esta.
const night = () => Day.nightOrDay("night", null); await as("musharib", 5, { phase: "camp" }); const n0 = night(), s0 = placeBonus("shelter"); await F.useFavor(); assert.equal(night() - n0, 4); assert.equal(placeBonus("shelter") - s0, -10); assert.ok(placeLabels().some(l => l.includes("−10")));
await bond("musharib", { loyalty: 10 }); assert.equal(night() - n0, 20); setDay(60); assert.equal(night(), n0); setDay(59);
// Hew: ventaja en Constitución para todos, hasta el alba.
await as("hew", 10); await F.useFavor(); assert.ok(members.every(a => a.effects.length === 1)); assert.ok(members[0].effects[0].changes.some(c => c.key === "system.abilities.con.save.roll.mode" && c.value === "1")); assert.ok(members[0].effects[0].changes.some(c => c.value === "1d4"));
await F.clearGrog(); assert.ok(members.every(a => !a.effects.length));
// Faroul y Gondolo: los seis resultados.
for (const [roll, check] of [[1, () => getState().hexes.allowed === 1], [2, (r) => getReserve().food === Math.max(0, r.food - 2)], [3, () => getJourney().morale.pending.includes("tales")], [4, () => getState().hexes.allowed === 3], [5, (r) => getReserve().food === r.food + 2 && getReserve().water === r.water + 2], [6, (_r, gp) => partyActor.system.currency.gp === gp + 10]]) {
  await as("faroul", 5); const r = getReserve(), gp = partyActor.system.currency.gp; dice.queue.push(roll, 2, 2); await F.useFavor(); dice.queue.length = 0; assert.ok(check(r, gp), `mapa ${roll}`);
}
await as("faroul", 5, { hexes: { allowed: 1, moved: 1 } }); food = getReserve().food; dice.queue.push(1, 1); await F.useFavor(); assert.equal(getState().hexes.allowed, 1, "nunca por debajo de lo andado"); assert.equal(getReserve().food, food - 1);
await as("faroul", 10); dice.queue.push(1, 4); await F.useFavor(); assert.equal(getState().hexes.allowed, 3, "leal: el mejor de dos");
await F.resetFavor(); assert.equal(F.favorState().ready, true);
for (const m of messages) clean(m.content);

// 5. Meta y legado: se quedan aunque el guía se vaya.
await as("azaka", 5); assert.equal(await G.goalPlace([{ label: "Mbala" }]), false); assert.equal(await G.goalPlace([{ label: "Firefinger" }]), true); assert.ok(last().content.includes("exp-guide-goal"));
dice.queue.push(2); assert.equal(await G.advanceGoal(), 1); assert.equal(G.currentGuide().loyalty, 7); assert.equal(await G.undoGoal(), 0); await G.advanceGoal(); await G.advanceGoal();
const hunt = dc("hunt"); assert.equal(await G.advanceGoal(), 3); assert.equal(await G.advanceGoal(), null); assert.equal(G.currentGuide().loyalty, 10); assert.equal(B.loyaltyState(G.currentGuide()), "friend"); assert.equal(dc("hunt"), hunt - 2);
await G.dismissGuide(); assert.equal(dc("hunt"), -2, "el legado se queda"); assert.deepEqual(B.legacyKeys(), ["azaka"]); assert.equal(Day.weatherWatch({ weather: {} }, "night").n, 1); assert.ok(clean(V.guideCardHTML()).includes("tigress"));
await G.hireGuide("azaka", "deal"); assert.equal(G.currentGuide().loyalty, 10, "vuelve como se fue");

// 6. Ventanas: el jugador no ve la lealtad, ni la meta, ni los secretos, ni un legado que aún no es suyo.
const EN = (await import("node:fs")).readFileSync(new URL("../lang/en.json", import.meta.url), "utf8"), L = JSON.parse(EN).EXP.Guides, esc = foundry.utils.escapeHTML;
let html = ""; DV.wait = async (o) => { html = o.content; return null; };
for (const k of GUIDE_KEYS) {
  await as(k, 7); setting("journey", { ...getJourney(), bonds: { [k]: { loyalty: 7, goal: 0 } } });
  const sheet = clean(V.sheetHTML()), hud = clean(hudCardHTML({ gm: false })), panel = clean(V.guideCardHTML());
  for (const secret of [L[k].Secret, L[k].Goal, L[k].Goal1, L[k].LegacyName]) { assert.ok(!sheet.includes(esc(secret)) && !hud.includes(esc(secret)), `${k}: ${secret}`); assert.ok(panel.includes(esc(secret)), `${k}: falta en el Panel`); }
  assert.ok(!/Loyalty \d/.test(hud + sheet)); assert.ok(!hud.includes("--xg-fill")); assert.match(hudCardHTML({ gm: true }), /--xg-fill:70%/); assert.ok(sheet.includes(esc(L[k].FavorName)));
}
await V.chooseGuide(); clean(html); for (const k of GUIDE_KEYS) assert.ok(html.includes(`data-guide="${k}"`)); assert.equal((html.match(/data-guide="\w+" hidden/g) ?? []).length, GUIDE_KEYS.length, "todos menos el de ahora, contando «Sin guía»");
DV.wait = wait;
// Un jugador lo pide; el botón es para el DJ.
user.isGM = false; await F.askFavor(); assert.match(last().content, /data-gm-only/); await assert.rejects(F.useFavor()); user.isGM = true;

// 7. Con la regla apagada, el guía es el de siempre: ni favores, ni gestos, ni legados.
await as("eku", 10); const off = structuredClone(rules); off.extras.guideBond = false; setting("rules", off);
assert.equal(F.favorState(), null); assert.equal(await F.useFavor(), null); assert.equal(await G.settleBond(good), null); assert.equal(dc("hunt"), 2); assert.deepEqual(B.legacyKeys(), []); assert.ok(!clean(V.guideCardHTML()).includes("xg-loyalty")); assert.ok(!clean(hudCardHTML({ gm: true })).includes('data-guide-do="use"'));
console.log("GUIDE_BOND_OK");
