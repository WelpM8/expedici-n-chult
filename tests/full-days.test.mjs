/**
 * Días enteros de verdad: amanecer, viaje, campamento, cena, noche y alba con las funciones del módulo, dados al azar (con
 * semilla), guías, temporadas y campamentos con nombre. Busca lo que una prueba suelta no ve: errores a mitad del día,
 * números imposibles y estados que se arrastran.
 */
import assert from "node:assert/strict";
import { T, members, settings, user } from "./helpers/world.mjs";
import { dice, here, messages, partyActor, scene, setDay } from "./helpers/live.mjs";

let seed = 1492;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
Math.random = rnd;
dice.value = (f) => {
  let total = 0;
  for (const m of f.replace(/\s+/g, "").matchAll(/([+-]?)(?:(\d*)d(\d+)(kh|kl)?|(\d+))/g)) {
    const sign = m[1] === "-" ? -1 : 1;
    if (m[5]) { total += sign * Number(m[5]); continue; }
    const r = Array.from({ length: Number(m[2]) || 1 }, () => 1 + Math.floor(rnd() * Number(m[3])));
    total += sign * (m[4] === "kh" ? Math.max(...r) : m[4] === "kl" ? Math.min(...r) : r.reduce((a, b) => a + b, 0));
  }
  return total;
};
const token = scene.tokens[0];
scene.grid.getTopLeftPoint = (o) => ({ x: o.i, y: o.j });
token.update = async ({ x, y }) => { here.i = x; here.j = y; };
const set = (o) => async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(o, k, v); return o; };
for (const a of [...members, partyActor]) {
  a.update = set(a);
  a.setFlag = async (m, k, v) => foundry.utils.setProperty(a.flags, `${m}.${k}`, v);
  a.unsetFlag = async (m, k) => foundry.utils.setProperty(a.flags, `${m}.${k}`, undefined);
  a.testUserPermission = () => true;
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => ({ id: "x", ...d }));
  a.deleteEmbeddedDocuments = async () => [];
  a.updateEmbeddedDocuments = async () => [];
  a.rollSkill = async () => [{ total: 1 + Math.floor(rnd() * 20) + 4, dice: [] }];
  a.rollSavingThrow = async () => [{ total: 1 + Math.floor(rnd() * 20) + 2, options: {}, dice: [] }];
  a.longRest = async () => {};
}
for (const a of members) { a.system.attributes.exhaustion = 0; a.system.skills.prf = { total: 3 }; }
const setting = (k, v) => settings.set(`expedicion-chult.${k}`, v);
for (const [k, v] of Object.entries({ journey: {}, season: "dry", scarsMap: "all", publicCards: {}, meatgrinder: false, stats: { days: [] }, dsnTheme: false, trail: "none", longRest: "always", incenseRest: false, useNewTables: false, tables: null, navRoll: "gm", featsAuto: false, hudCard: {}, calendariaSyncWeather: false, state: {} })) setting(k, v);
settings.set("dnd5e.calendarConfig", { enabled: false });
game.combat = null; game.users.contents = [user]; game.users.filter = (f) => [user].filter(f); game.messages = { get: () => null, contents: [], [Symbol.iterator]: () => [][Symbol.iterator]() };
game.socket = { emit() {}, on() {} };
const pages = [];
const journal = { id: "j", pages, getFlag: () => true, flags: {}, createEmbeddedDocuments: async (_t, docs) => docs.map(d => { const p = { id: `p${pages.length}`, ...d, getFlag: () => undefined, update: async () => {} }; pages.push(p); return p; }) };
game.journal = { find: () => journal, getName: () => journal, get: () => null };
globalThis.fromUuid = async () => null; globalThis.fromUuidSync = () => null;
setDay(1);

const imp = (f) => import(`../scripts/${f}.mjs`);
const Day = await imp("day"), Camp = await imp("camp"), { getState, updateState } = await imp("state"), { resolveCamp } = await imp("consume"), { getJourney } = await imp("journey");
const { setReserve, getReserve } = await imp("supplies"), G = await imp("guides"), F = await imp("guide-favors"), { GUIDES, GUIDE_KEYS } = await imp("data/guides"), C = await imp("named-camps"), { dayStats } = await imp("summary"), { chronicleText } = await imp("chronicle");
const D = await imp("diseases"), { canChoosePath } = await imp("guide-bond"), { buildShelterGearItem, SHELTER_GEAR_BY_KEY: GEAR } = await imp("data/shelter-gear");
const { UPGRADE_KEYS } = await imp("data/camp-upgrades"), { getDay } = await imp("toa"), { hudCardHTML } = await imp("hud"), { ExpeditionPanel } = await imp("apps/panel");
Camp.initCamp(); (await imp("trip-mods")).initTripMods(); (await imp("shelter-fire")).initShelterFire(); G.initGuides(); F.initGuideFavors(); (await imp("guide-paths")).initGuidePaths(); (await imp("giants")).initGiants(); D.initDiseases();
foundry.applications.api.DialogV2.wait = async (o) => ["avoid", "water", "cheer"].find(x => o.buttons?.some(b => b.action === x)) ?? null;
// El equipo de secado y la sal, que se gastan de verdad.
for (const [key, packs] of [["dryingKit", 1], ["curingSalt", 6]]) { const it = buildShelterGearItem(GEAR[key], packs); if (it.system.uses) it.system.uses.max = "99"; it.update = set(it); members[4].items.push(it); }
// 1.61.0: cada uno con su moral. Hacen la velada, usan la virtud, aprietan los dientes y a veces eligen su quiebre.
const Temper = await imp("temper"), Vigil = await imp("vigil"), TD = await imp("data/temper"); Temper.initTemper(); Vigil.initVigil();
for (const [i, a] of members.entries()) { a.statuses = new Set(); a.system.attributes.hp ??= { value: 20, max: 20 }; await Temper.editTemper(a.id, { virtue: ["tireless", "inspirer", "tracker", "steady", "daring"][i], flaw: ["hoarder", "defeatist", "stubborn", "jumpy", "absent"][i], like: TD.LIKES[i], hate: TD.HATES[i], support: members[(i + 1) % 5].id }); }
const mood = { unwound: 0, used: 0, cracks: [], kinds: {}, pushes: 0, avg: new Set(), pairs: 0, tasks: [0, 0] };
Hooks.on("expedicion-chult.temper", (what, id) => { if (what === "used") mood.used++; else { mood.cracks.push(getDay()); mood.kinds[what] = (mood.kinds[what] ?? 0) + 1; } });
const useVirtues = async () => { for (const a of members) if (Temper.temperOf(a).ready && !Temper.virtueBlocked(a.id)) await Temper.useVirtue(a.id); };
const favors = {}, useIfReady = async () => { const g = G.currentGuide(); if (!F.favorState(g)?.ready) return; await F.useFavor(); (favors[g.key] ??= []).push(getDay()); };
await updateState({ plan: { navigatorId: "guide" } });

// 1.59.0: con Heridas Graves, el aviso de heridas llega al acampar, y en el amanecer se le dice que calle.
const { dawnRest } = await imp("day"), asked = [], resting = new Set(), oldModules = game.modules;
const fakeHG = { active: true, api: { remindWounds: async (l) => { asked.push([getDay(), getState().phase, l.length]); return []; } } };
game.modules = { ...oldModules, get: (id) => (id === "heridas-graves" ? fakeHG : oldModules.get(id)) };
const oldRest = members.map(a => a.longRest); setting("longRest", "always");
for (const [i, a] of members.entries()) a.longRest = async (...x) => { resting.add(dawnRest()); return oldRest[i]?.(...x); };
const DAYS = 140, seasons = ["dry", "rains", "storms", "off"], seen = { moved: 0, scars: 0, home: 0, morale: new Set(), upgrades: 0, dried: 0, giants: 0 };
const clean = (html, where) => assert.doesNotMatch(html, /undefined|NaN|\[object|EXP\.[A-Z]/, `día ${getDay()}, ${where}`);
for (let d = 0; d < DAYS; d++) {
  const day = getDay();
  setting("season", seasons[Math.floor(d / 23) % 4]);
  if (d % 10 === 0) await G.hireGuide(GUIDE_KEYS[(d / 10) % GUIDE_KEYS.length], ["daily", "deal", "advance"][d % 3]);
  await setReserve({ water: 60, food: 20, tinderbox: 5, catchers: 2 });
  await updateState({ plan: { navigatorId: "guide", means: d % 7 === 3 ? "canoe" : "foot" } });
  if (d % 6 === 5) await Day.dayInPlace(); else await Day.startDay();
  if (getState().stopped === "storm") await Day.decideStorm(d % 2 ? "go" : "shelter");
  clean(hudCardHTML({ gm: true }), "HUD de viaje"); clean(hudCardHTML({ gm: false }), "HUD de viaje de un jugador");
  await useIfReady();
  if (d % 10 === 6) await G.advanceGoal();
  // En cuanto se puede, eligen rama; los gigantes, si llegan, pierden el rastro.
  if (canChoosePath(G.currentGuide())) assert.equal(await G.choosePath(Object.keys(GUIDES[G.currentGuide().key].paths)[d % 2]), true);
  if (getState().encounters.some(e => /giant/i.test(e.draw?.name ?? ""))) { seen.giants++; await (await imp("giants")).giantsOver(); }
  for (let k = 0; k < 6 && getState().phase === "travel"; k++) {
    const s = getState();
    if (s.stopped) { await useIfReady(); if (getState().stopped) await Day.continueDay(); continue; }
    assert.ok(s.hexes.allowed >= s.hexes.moved, `día ${day}: ${s.hexes.moved}/${s.hexes.allowed}`);
    if (s.hexes.moved < s.hexes.allowed) { const r = await Day.step(Math.floor(rnd() * 6)); if (!r.blocked) seen.moved++; }
    // Que no se salgan del mapa de prueba.
    if (here.i < 7 || here.i > 13 || here.j < 21 || here.j > 27) Object.assign(here, { i: 10, j: 24 });
  }
  for (let k = 0; k < 5 && getState().phase === "travel"; k++) { if (getState().stopped) await Day.continueDay(); else await Day.endTravel(); }
  assert.equal(getState().phase, "camp", `día ${day}`);
  if (!C.campHere() && d % 4 === 0) await C.foundCamp("");
  const home = C.homeTonight();
  if (home) { seen.home++; if (!home.project) await C.setProject(home.id, UPGRADE_KEYS.find(k => !home.upgrades[k]) ?? null); }
  const acts = Camp.availableActivities(Camp.campContext());
  const rest = (a) => d % 2 === 0 && Temper.temperOf(a).value <= -3 && Temper.canUnwind(a);
  for (const [i, a] of members.entries()) await Camp.setChoice(a.id, rest(a) ? (mood.unwound++, "unwind") : i === 0 && Camp.canDo(a, "tales") ? "tales" : i === 1 && acts.includes("build") ? "build" : i === 2 ? "camp" : i === 3 && acts.includes("preserve") ? "preserve" : "forage");
  await useIfReady();
  await useVirtues();
  for (const k of ["tales", "dinner", "dice", "plan"].slice(d % 4)) if (d % 5 < 3 && !Vigil.vigilBlocked(k)) { await Vigil.chooseVigil(k); break; }
  if (d % 3 === 0) for (const a of members) if (Temper.temperOf(a).edge) await Temper.crack(a.id);
  await Camp.rollForAbsent();
  for (const a of members) { const r = getState().camp.results[a.id]; if (r?.total != null) { mood.tasks[0]++; if (r.success) mood.tasks[1]++; } if (r?.total != null && !r.success && d % 2 && !Temper.pushBlocked(a)) { try { await Camp.pushActivity(a.id); mood.pushes++; } catch { /* no se puede repetir */ } } }
  clean(await new ExpeditionPanel()._renderHTML(), "Panel");
  seen.dried += (await resolveCamp()).dried;
  assert.equal(getState().phase, "night");
  if (getState().stopped) await Day.continueDay();
  await Day.dawn();
  assert.equal(getDay(), day + 1); assert.equal(getState().phase, "idle");
  const j = getJourney(), res = getReserve();
  { const v = (await imp("morale")).moraleValue(); assert.ok(v >= -3 && v <= 3); seen.morale.add(v); }
  for (const a of members) { const c = Temper.temperOf(a); assert.ok(c.value >= -5 && c.value <= 5, `día ${day}: moral ${c.value}`); assert.ok(!(c.broken && c.edge)); assert.equal(c.today.rolls.length, 0); }
  assert.ok(members.filter(a => Temper.temperOf(a).broken || Temper.temperOf(a).edge).length <= 1, `día ${day}: más de uno a la vez`); mood.avg.add((await imp("morale")).moraleValue());
  seen.scars = Math.max(seen.scars, Object.keys(j.hexes).length);
  for (const [k, v] of Object.entries(res)) assert.ok(Number.isFinite(v) && v >= 0, `día ${day}: ${k} = ${v}`);
  for (const s of Object.values(j.hexes)) assert.ok(s.until >= day, "marca caducada");
  for (const a of members) a.system.attributes.exhaustion = Math.min(3, a.system.attributes.exhaustion);
}
for (const [i, x] of mood.cracks.entries()) if (i) assert.ok(x - mood.cracks[i - 1] >= 2, `quiebres demasiado seguidos: ${mood.cracks}`);
for (const c of C.allCamps()) seen.upgrades += C.upgradesOf(c).length;
assert.equal(dayStats().length, DAYS);
assert.equal(asked.length, DAYS, "un aviso por día"); assert.ok(asked.every(([, phase, n]) => phase === "camp" && n === members.length)); assert.deepEqual([...resting], [true]); assert.equal(dawnRest(), false);
game.modules = oldModules;
assert.ok(seen.dried > 0 && seen.dried % 1 >= 0, "secaron comida"); // La sal solo se gasta las noches sin fuego, y puede no haber ninguna (de gastarla se ocupa preserve.test).
assert.ok(members[4].items[1].system.quantity <= 30 && members[4].items[1].system.quantity >= 0);
assert.ok(Object.entries(getJourney().bonds).filter(([, b]) => b.path).length >= 5, "casi todos enseñaron su rama");
assert.ok(seen.moved > 40 && seen.scars > 0 && seen.home > 10 && seen.upgrades > 5 && seen.morale.size >= 4, JSON.stringify({ ...seen, morale: [...seen.morale] }));
for (const m of messages) clean(m.content, "tarjeta");
// Cada guía hizo su favor, nunca dos veces antes de tiempo, y la lealtad se movió sola sin salirse.
assert.deepEqual(GUIDE_KEYS.filter(k => !favors[k] && !["eku", "azaka"].includes(k)), [], "los de Eku y Azaka dependen de que haya cansados o encuentros");
// 1.57.0: una cena de escasez de verdad. Las cuentas y las raíces entran antes de que nadie pase sed o hambre.
{
  const carry = (a, key) => { const it = { id: key, ...buildShelterGearItem(GEAR[key]) }; it.update = set(it); a.items.push(it); return it; };
  for (const a of members) await a.update({ "flags.expedicion-chult.daysUnfed": 0 });
  const beads = carry(members[0], "waterBeads"), braid = carry(members[1], "hungerBraid"); carry(members[1], "hungerBraid").id = "b2";
  const supper = async () => { await updateState({ phase: "camp", inPlace: true, weather: { sky: "clear", temp: "humid", event: null, season: null }, camp: { choices: {}, results: {}, march: {}, magic: [], meals: {}, resolved: false, consumption: null } }); await setReserve({ ...getReserve(), water: 1, raw: 0, food: 0, feed: 0 }); return resolveCamp(); };
  const c = await supper();
  assert.deepEqual(c.shortWater, [], "nadie pasa sed"); assert.deepEqual(c.shortFood, [], "ni hambre");
  assert.ok(beads.system.uses.spent > 0 && braid.system.uses.spent > 0 && c.gear.length >= 2, JSON.stringify(c.gear));
  assert.ok(messages.some(m => m.flags?.["expedicion-chult"]?.kind === "supper" && m.content.includes(T["EXP.Consume.GearRow"])), "la tarjeta lo cuenta");
  assert.ok(members.every(a => !a.flags["expedicion-chult"].daysUnfed), "quien mastica una raíz ha comido");
}
for (const [k, days] of Object.entries(favors)) for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] >= Math.max(1, GUIDES[k].favor.rest - 1), `${k}: ${days}`);
for (const [k, b] of Object.entries(getJourney().bonds)) { assert.ok(b.loyalty >= 0 && b.loyalty <= 10, k); assert.ok(Math.abs(b.trust) < 3, k); assert.equal(b.goal, 1, k); }
assert.ok(new Set(Object.values(getJourney().bonds).map(b => b.last?.delta)).size > 1, "no todos los días gustan igual");
const kinds = new Set(messages.map(m => m.flags?.["expedicion-chult"]?.kind));
for (const k of ["season", "guide", "guideCue", "namedCamp", "weather", "dawn", "encounter"]) assert.ok(kinds.has(k), `falta la tarjeta ${k}: ${[...kinds]}`);
assert.ok(messages.filter(m => m.flags?.["expedicion-chult"]?.kind === "guideCue").every(m => m.whisper.length === 1), "lo que trama, solo al DJ");
clean(chronicleText(dayStats(), getJourney().deeds).join(" "), "crónica"); assert.ok(T);
if (process.env.MOOD) console.log(JSON.stringify({ ...mood, avg: [...mood.avg], cracks: mood.cracks.length }));
console.log(`FULL_DAYS_OK (${DAYS} días, ${seen.moved} hexes, ánimos ${[...seen.morale].sort((a, b) => a - b).join(" ")}, ${C.allCamps().length} campamentos, ${seen.upgrades} mejoras, ${seen.dried} lb secas, ${seen.giants} veces los gigantes)`);
