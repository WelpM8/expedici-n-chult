/**
 * 1.51.0: lo que dura toda la expedición. Temporadas, marcas en el mapa, encuentros que trae el clima, guías, ánimo,
 * campamentos con nombre, clima en combate, ambiente y crónica.
 */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { T, members, setState, settings, user } from "./helpers/world.mjs";

import { hexKeyOf as key, dice, messages, partyActor, scene, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const [S, Data, Seasons, Weather] = await Promise.all([imp("seasons"), imp("data/weather-events"), imp("data/seasons"), imp("weather")]);
const { DEFAULT_RULES: rules } = await imp("data/rules");
const { getJourney, updateJourney } = await imp("journey");
// Ir sin guía tiene su propia prueba (herbs-shared.test.mjs): aquí, apagado.
const noAlone = (r = rules) => { const x = structuredClone(r); x.extras.noGuide = false; return x; };
settings.set("expedicion-chult.rules", noAlone());
const { computeDC, DC_SOURCES } = await imp("dcs");
const last = () => messages.at(-1)?.content ?? "";

// 1. Temporadas -----------------------------------------------------------
{
  const at = (d) => Seasons.seasonOfYear(d / 365);
  assert.deepEqual([0, 60, 89, 91, 150, 211, 214, 300, 306, 364].map(at), ["dry", "dry", "dry", "rains", "rains", "rains", "storms", "storms", "dry", "dry"]);
  assert.equal(S.currentSeason(), null, "automático sin calendario: el año, siempre igual");
  settings.set("dnd5e.calendarConfig", { enabled: true });
  game.time = { components: { day: 130 }, calendar: { days: { daysPerYear: 365 } } };
  assert.equal(S.currentSeason(), "rains", "con calendario, la suya");
  settings.set("expedicion-chult.season", "dry");
  assert.equal(S.currentSeason(), "dry", "la que fija el DJ manda");
  settings.set("expedicion-chult.season", "off");
  assert.equal(S.currentSeason(), null);
  settings.set("expedicion-chult.season", "dry");
  // Seca: más agua, más lejos, y la caza en los abrevaderos.
  const need = (w) => Weather.weatherEffects(w, rules).waterNeed, w = { sky: "clear", temp: "hot", zone: "jungle" };
  assert.equal(need({ ...w, season: "dry" }), need(w) + 1);
  assert.equal(Weather.weatherEffects({ ...w, season: "dry" }, { ...rules, seasonDryWater: 3 }).waterNeed, need(w) + 3, "lo que diga la regla");
  const dc = (kind, season, zone = "jungle", sky = "light") => computeDC(kind, { zone, rules, weather: { sky, temp: "humid", zone, season } }).dc;
  assert.equal(dc("water", "dry"), dc("water") + 3);
  assert.equal(dc("hunt", "dry", "river"), dc("hunt", undefined, "river") - 3);
  assert.equal(dc("hunt", "dry"), dc("hunt"), "lejos del agua, igual");
  assert.equal(dc("water", "rains"), dc("water") - 3);
  assert.equal(dc("nav", "rains"), dc("nav") + 2);
  // Lluvias: barro con lluvia de verdad; tormentas: refugio y fuego más duros.
  assert.equal(Data.weatherMods({ sky: "heavy", zone: "jungle", season: "rains" }, rules).slog, true);
  assert.equal(Data.weatherMods({ sky: "light", zone: "jungle", season: "rains" }, rules).slog, false);
  assert.equal(Weather.shelterDC({ sky: "heavy", season: "storms" }), Weather.shelterDC({ sky: "heavy" }) + 2);
  assert.equal(Weather.weatherEffects({ sky: "heavy", season: "rains" }, rules).fireDC, 15);
  // En canoa, el río bajo quita un hex pero nunca deja sin avanzar.
  const dry = Data.weatherMods({ sky: "clear", zone: "river", season: "dry" }, rules);
  assert.equal(Data.weatherDistance(2, { means: "canoe", mods: dry }).hexes, 1);
  assert.equal(Data.weatherDistance(1, { means: "canoe", mods: dry }).hexes, 1);
  // El cielo sale de sus bandas y el clima recuerda la temporada.
  dice.value = 8;
  assert.equal((await Weather.rollWeather({ zone: "jungle", rules, show: false, season: "dry" })).sky, "clear", "un 8 en la seca es sol");
  assert.equal((await Weather.rollWeather({ zone: "jungle", rules, show: false })).sky, "light", "y el resto del año, llovizna");
  assert.equal((await Weather.rollWeather({ zone: "jungle", rules, show: false, season: "dry" })).season, "dry");
  for (const s of Seasons.SEASON_KEYS) for (const e of Seasons.SEASONS[s].events) assert.ok(Data.EVENTS[e], `${s}: ${e}`);
  assert.equal(await S.announceSeason(), "dry"); const n = messages.length;
  await S.announceSeason(); assert.equal(messages.length, n, "se anuncia una vez");
}

// 2. Marcas en el mapa ----------------------------------------------------
const Scars = await imp("scars"), Trip = await imp("trip-mods"), Nav = await imp("navigation"), Route = await imp("route");
Trip.initTripMods();
{
  const K = key(10, 24);
  assert.deepEqual(await Scars.markScars("rainbow", K), [], "un arcoíris no deja marca");
  const burned = await Scars.markScars("wildfire", K, { rand: () => 0.4 });
  await Scars.drawScars();
  assert.equal(burned.length, 3); assert.equal(burned[0], K);
  assert.equal(scene.drawings.length, 3); assert.ok(scene.drawings.every(d => !d.hidden && d.shape.points.length === 14));
  const forage = () => computeDC("forage", { zone: "jungle", rules, weather: { sky: "light" } });
  const base = computeDC("forage", { zone: "jungle", rules, weather: { sky: "light" }, bare: true }).dc;
  assert.equal(forage().dc, base, "el día del incendio ya lo cuenta el suceso");
  setDay(41);
  assert.equal(forage().dc, base + 4); assert.ok(forage().parts.some(p => p.label === T["EXP.Scar.burned.Name"]));
  // Anegado: la canoa cruza la selva; a pie se paga otro hexágono.
  const F = key(11, 24);
  assert.equal(Route.routeTo(K, F, { means: "canoe" }).blocked, false, "a la orilla se llega");
  assert.equal(Route.routeTo(K, key(12, 24), { means: "canoe" }).blocked, true);
  await updateJourney({ hexes: { [F]: { kind: "flooded", from: 40, until: 43 } } });
  assert.equal(Route.routeTo(K, key(12, 24), { means: "canoe" }).blocked, false);
  settings.set("expedicion-chult.scarsMap", "gm"); await Scars.drawScars();
  assert.ok(scene.drawings.length === 4 && scene.drawings.every(d => d.hidden), "solo el DJ");
  settings.set("expedicion-chult.scarsMap", "none"); await Scars.drawScars(); assert.equal(scene.drawings.length, 0);
  settings.set("expedicion-chult.scarsMap", "all"); await Scars.drawScars();
  setDay(44); await Scars.fadeScars();
  assert.equal(Scars.scarAt(F), null); assert.ok(!(F in getJourney().hexes), "lo pasado se olvida"); assert.equal(scene.drawings.length, 3);
  await Scars.clearScars(); assert.equal(scene.drawings.length, 0); assert.deepEqual(getJourney().hexes, {});
  assert.ok(Nav.stepParty);
}

// 3. Encuentros que trae el clima ------------------------------------------
{
  const Enc = await imp("encounters"), { WEATHER_ENCOUNTERS } = await imp("data/weather-encounters");
  for (const e of Object.keys(WEATHER_ENCOUNTERS)) assert.ok(Data.EVENTS[e], e);
  const { ENCOUNTER_TABLES } = await imp("data/tables");
  const rows = ENCOUNTER_TABLES.deep.results.map((r, i) => ({ id: `r${i}`, name: r.name, range: r.range, description: "", type: "text", documentUuid: null }));
  const table = { name: "Honda", uuid: "T", formula: "1d100", results: rows, getResultsForRoll: (n) => rows.filter(r => n >= r.range[0] && n <= r.range[1]) };
  settings.set("expedicion-chult.useNewTables", true); settings.set("expedicion-chult.tables", { deep: "T" });
  globalThis.fromUuid = async () => table; globalThis.fromUuidSync = () => null; game.journal = { get: () => null };
  dice.queue.push(40); let d = await Enc.drawEncounter("deepJungle", null, { event: "graveChill" });
  assert.match(d.name, /Zombi|Necr|zombi/); assert.equal(d.weather, "graveChill"); assert.match(Enc.encounterCard({ slot: "morning", draw: d, roll: 18, target: 16, zone: "deepJungle" }), /Grave chill/);
  dice.queue.push(41, 2); d = await Enc.drawEncounter("deepJungle", null, { event: "graveChill" });
  assert.equal(d.name, "Chwinga", "pasado el 40 %, la tabla de siempre"); assert.equal(d.weather, undefined);
  // Lo que no está en la tabla se busca en la aventura; si tampoco, la tabla.
  game.journal.get = (id) => (id === "toaAppBRandomEnc" ? { pages: [{ id: "px", name: "Swarms of Insects" }] } : null);
  dice.queue.push(1); d = await Enc.drawEncounter("deepJungle", null, { event: "antMarch" }); assert.equal(d.name, "Swarms of Insects");
  game.journal.get = () => null;
  dice.queue.push(1, 2); assert.equal((await Enc.drawEncounter("deepJungle", null, { event: "antMarch" })).name, "Chwinga");
  assert.equal(Enc.encounterTarget({ slot: "night", rules, extra: 2 }), 18);
}

// 4. Guías -----------------------------------------------------------------
const G = await imp("guides"), { GUIDE_KEYS, SAY } = await imp("data/guides");
{
  for (const l of ["es", "en"]) {
    const t = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Guides;
    for (const k of GUIDE_KEYS) { for (const x of ["Name", "Title", "Perk", "Flaw", "Deal", "Secret", "Cue"]) assert.ok(t[k][x], `${l} ${k}.${x}`); for (const m of SAY) assert.ok(t[k].Say[m], `${l} ${k}: ${m}`); }
  }
  setDay(50);
  assert.equal(G.currentGuide(), null); assert.equal(G.remarkHTML("clear"), "", "sin guía nadie habla");
  await G.hireGuide("salida", "advance");
  assert.equal(partyActor.system.currency.gp, 200, "300 po no caben en el fondo: se avisa y se paga a mano"); assert.equal(getJourney().guide.paidUntil, 79);
  // Con otras cifras: se cobra el monto, se cubren los días y se recuerda lo pactado.
  await G.hireGuide("azaka", "advance", { fee: 5, days: 20, gp: 90 });
  assert.equal(partyActor.system.currency.gp, 110); assert.equal(getJourney().guide.paidUntil, 69); assert.deepEqual(G.guidePrice("azaka"), { fee: 5, days: 20, gp: 90 });
  assert.deepEqual(G.guidePrice("faroul"), { fee: 2, days: 10, gp: 20 }, "sin pactar, los de la lista");
  await G.payGuide({ days: 10, gp: 45 }); assert.equal(getJourney().guide.paidUntil, 79, "pagar antes alarga lo pagado"); assert.equal(partyActor.system.currency.gp, 65);
  await G.payGuide({ days: 5, gp: 25, charge: false }); assert.equal(partyActor.system.currency.gp, 65, "a mano no toca el fondo"); assert.equal(getJourney().guide.paidUntil, 84);
  // El cuadro recalcula el monto al cambiar la tarifa o los días, y se puede cancelar.
  const DV = foundry.applications.api.DialogV2, prompt = DV.prompt;
  const input = (value) => ({ value, on: [], addEventListener(_t, f) { this.on.push(f); }, set(v) { this.value = v; for (const f of this.on) f(); } });
  let html = "";
  DV.prompt = async (o) => {
    html = o.content;
    const el = Object.fromEntries(["fee", "days", "gp"].map(n => [n, input(new RegExp(`name="${n}" value="([^"]*)"`).exec(o.content)[1])]));
    o.render(null, { element: { querySelector: (q) => el[/name=(\w+)/.exec(q)[1]] } });
    el.days.set("12"); assert.equal(el.gp.value, 60); el.gp.value = "50";
    return o.ok.callback(null, { form: { elements: { ...el, charge: { checked: true } } } });
  };
  assert.equal(await G.askGuidePay(), 50); assert.ok(html.includes('value="10"'), "al día, propone diez días"); assert.equal(getJourney().guide.paidUntil, 96); assert.equal(partyActor.system.currency.gp, 15);
  DV.prompt = async () => null; assert.equal(await G.askGuidePay(), null); assert.equal(getJourney().guide.paidUntil, 96);
  DV.prompt = prompt;
  // Un trato sin oro acaba cuando se le paga, y solo se cobra desde hoy.
  await G.hireGuide("musharib", "deal"); setDay(60); await G.payGuide({ days: 2, charge: false });
  assert.equal(getJourney().guide.deal, false); assert.equal(getJourney().guide.paidUntil, 61); setDay(50);
  partyActor.system.currency.gp = 50; await G.hireGuide("salida", "deal");
  const nav = (zone) => computeDC("nav", { zone, rules, weather: { sky: "light" } }).dc - computeDC("nav", { zone, rules, weather: { sky: "light" }, bare: true }).dc;
  assert.equal(nav("jungle"), -4); assert.equal(nav("coast"), 0);
  assert.equal(G.guideDebt(), 0);
  await G.hireGuide("river", "daily"); setDay(53);
  assert.equal(G.guideDebt(), 4, "del 50 al 53"); await G.payGuide();
  assert.equal(partyActor.system.currency.gp, 30); assert.equal(G.guideDebt(), 0);
  await G.hireGuide("hew", "deal"); setDay(57); assert.equal(G.guideDebt(), 0, "con trato no cobra");
  // El DJ, y nadie más, ve lo que trama.
  assert.deepEqual(await G.guideCue(), { secret: true, owes: false }); assert.ok(last().includes("Wyrmheart")); assert.ok(messages.at(-1).whisper !== undefined);
  setDay(58); assert.equal(await G.guideCue(), null);
  // Orienta sin hoja con sus datos, y con la suya si está en el mundo.
  const npc = { id: "hewSheet", type: "npc", name: "Hew Hackinstone", system: {} };
  assert.equal(G.navigatorOf("guide").system.skills.sur.total, 4); assert.equal(G.navigatorOf("guide").stand, true);
  const actors = game.actors.contents; game.actors.contents = [...actors, npc];
  assert.equal(G.navigatorOf("guide"), npc); game.actors.contents = actors;
  assert.equal(G.navigatorOf("a"), members[0]); assert.equal(G.navigatorOf(null), null);
  assert.equal(G.remarkFor({ sky: "clear", event: "wildfire" }), "bad"); assert.equal(G.remarkFor({ sky: "clear", event: "rainbow" }), "good");
  assert.equal(G.remarkFor({ sky: "storm" }), "storm"); assert.equal(G.remarkFor({ sky: "storm" }, { low: true }), "low");
}

// 5. Ánimo -----------------------------------------------------------------
const M = await imp("morale");
{
  // El ánimo del grupo de siempre (la moral de cada uno, apagada; la suya, en temper.test.mjs).
  settings.set("expedicion-chult.rules", (() => { const r = noAlone(); r.extras.temper = false; return r; })());
  members[1].system.attributes.exhaustion = 0; members[2].system.attributes.exhaustion = 0;
  assert.equal(M.moraleShift(0, []), 0); assert.equal(M.moraleShift(3, []), -1); assert.equal(M.moraleShift(-2, []), 1, "sin nada que contar, vuelve a la calma");
  assert.equal(M.moraleShift(0, ["cook", "thirst"]), 0); assert.equal(M.moraleShift(0, ["death"]), -2); assert.equal(M.moraleShift(0, ["cook", "fresh", "omen"]), 2);
  assert.equal(M.moraleShift(2, ["fresh"]), -1, "un día normal no mantiene la euforia"); assert.equal(M.moraleShift(1, ["fresh"]), 0); assert.equal(M.moraleShift(3, ["cook", "fresh", "omen", "tales"]), 0);
  assert.deepEqual([-3, -2, -1, 0, 1, 2, 3].map(M.moraleDie), ["-1d6", "-1d4", null, null, null, "1d4", "1d6"]);
  const good = { weather: { event: "rainbow" }, camp: { results: { a: { key: "tales", success: true }, b: { key: "hunt", food: 5 } } } };
  let r = await M.settleMorale(good); assert.deepEqual(r.reasons.sort(), ["fresh", "omen", "tales"]); assert.equal(r.value, 2);
  await M.noteMorale("death"); await M.noteMorale("death");
  r = await M.settleMorale({ weather: {}, camp: { consumption: { shortWater: ["a"] } }, nav: { success: false } }); assert.equal(r.value, 0); assert.deepEqual(getJourney().morale.pending, []);
  const { DEFAULT_RULES } = await imp("data/rules");
  settings.set("expedicion-chult.rules", { ...structuredClone(DEFAULT_RULES), extras: { morale: false } });
  assert.equal(await M.settleMorale(good), null); assert.equal(M.moraleValue(), 0);
  settings.set("expedicion-chult.rules", noAlone());
}

// 6. Campamentos con nombre --------------------------------------------------
const C = await imp("named-camps"), Camp = await imp("camp"), { UPGRADES, UPGRADE_KEYS } = await imp("data/camp-upgrades");
{
  setState({ phase: "camp" }); setDay(60);
  const camp = await C.foundCamp("Las Tres Ceibas"); await C.drawCamps();
  assert.equal(scene.drawings.length, 1); assert.match(scene.drawings[0].text, /Tres Ceibas/);
  await assert.rejects(C.foundCamp("Otro"), /already has a camp/);
  assert.ok(Route.mapPlaces().some(p => p.label === "Las Tres Ceibas" && p.key === key(10, 24)), "se puede fijar como destino");
  const acts = () => Camp.availableActivities(Camp.campContext());
  assert.ok(acts().includes("tales")); assert.ok(!acts().includes("build"), "sin obra no se construye");
  await C.setProject(camp.id, "roof"); assert.ok(acts().includes("build"));
  assert.equal(await C.addWork(1), null); assert.equal(await C.addWork(2), "roof"); assert.equal(C.homeTonight().work, 1, "el trabajo de más queda para la siguiente");
  assert.equal(C.homeTonight().project, null);
  const { placeBonus } = await imp("place-bonus"); await G.dismissGuide();
  assert.equal(placeBonus("shelter"), -5);
  const shelter = Camp.activityDC("shelter", { ...Camp.campContext(), weather: { sky: "heavy" } }); assert.equal(shelter.dc, 8);
  for (const k of ["hearth", "tower", "palisade", "garden", "stash", "cistern", "hammocks", "smokehouse"]) await updateJourney({ camps: { [camp.id]: { upgrades: { [k]: true } } } });
  assert.equal(C.campNumber("night"), 2); assert.equal(C.campNumber("watchNight"), 5); assert.equal(C.campNumber("keepFood"), 20); assert.ok(C.campHas("noMosquitoes") && C.campHas("boil"));
  assert.equal(Camp.activityDC("forage", Camp.campContext()).dc - Camp.activityDC("forage", { ...Camp.campContext(), march: true }).dc, -3, "el huerto, solo acampados");
  setState({ phase: "travel" }); assert.equal(C.campNumber("night"), 0, "de viaje no cuenta"); setState({ phase: "camp" });
  // El escondite no crea ni pierde nada.
  const { getReserve } = await imp("supplies"), food = getReserve().food;
  assert.deepEqual(await C.moveStash(camp.id, { food: 999, water: 2 }), { food, water: 2 }); assert.equal(getReserve().food, 0);
  await C.moveStash(camp.id, { food: -999 }); assert.equal(getReserve().food, food);
  { const { foodLb, setReserve } = await imp("supplies"), was = getReserve(); await setReserve({ ...was, food: 0 }); await setReserve({ ...was, food: 10 }, { foodLb: 20 }); await C.moveStash(camp.id, { food: 4 }); assert.equal(foodLb(), 12); assert.equal(C.campHere().stash.foodLb, 8); await C.moveStash(camp.id, { food: -4 }); assert.equal(foodLb(), 20, "las raciones no adelgazan en el escondite"); await setReserve(was); }
  // Volver tras una ausencia: lluvia en el aljibe, y una sola vez.
  setDay(66); const water = getReserve().water;
  let back = await C.returnToCamp({ roll: 12 }); assert.equal(back.kind, "intact"); assert.equal(getReserve().water, water + 32, "4 días de lluvia × 8");
  assert.equal(await C.returnToCamp({ roll: 12 }), null);
  setDay(70); assert.equal((await C.returnToCamp({ roll: 1 })).kind, "occupied"); assert.equal(C.campHere().stash.water, 2);
  setDay(74); assert.equal((await C.returnToCamp({ roll: 4 })).kind, "looted"); assert.equal(C.campHere().stash.water, 1);
  setDay(80); await updateJourney({ hexes: { [key(10, 24)]: { kind: "burned", from: 78, until: 90 } } });
  const n = C.upgradesOf(C.campHere()).length; back = await C.returnToCamp({ roll: 12 }); assert.equal(back.kind, "scar"); assert.equal(C.upgradesOf(C.campHere()).length, n - 1);
  await updateJourney({ hexes: { [key(10, 24)]: null } });
  await updateJourney({ camps: { [camp.id]: { upgrades: { shrine: true } } } });
  const slept = await C.sleptAtCamp(); assert.equal(slept.comfort, true); assert.equal(C.campHere().nights, 1);
  assert.ok(M.dayReasons({ camp: {} }, { home: slept }).includes("comfort"));
  await C.renameCamp(camp.id, "Fuerte Mosquito"); assert.match(scene.drawings.find(d => d.text).text, /Mosquito/); assert.equal(scene.drawings.filter(d => d.text).length, 1);
  for (const k of UPGRADE_KEYS) assert.ok(UPGRADES[k].cost >= 1 && T[`EXP.Upgrade.${k}.Name`] && T[`EXP.Upgrade.${k}.Effect`], k);
}

// 7. Panel y campamento ------------------------------------------------------
{
  const { journeySection } = await imp("apps/journey-section");
  await G.hireGuide("azaka", "daily"); setDay(85); await updateJourney({ hexes: { [key(9, 24)]: { kind: "ash", from: 80, until: 90 } } });
  const off = noAlone(); off.extras.temper = false; settings.set("expedicion-chult.rules", off);
  assert.match(journeySection(), /exp-mood is-now/, "sin la moral de cada uno, el ánimo del grupo"); settings.set("expedicion-chult.rules", noAlone());
  const html = journeySection();
  for (const x of [/data-season/, /Azaka Stormfang/, /xt-row/, /data-key="temperQuizAll"/, /Fuerte Mosquito/, /Blanket of ash/, /data-key="guidePay"/]) assert.match(html, x);
  assert.doesNotMatch(html, /EXP\.|undefined|NaN/);
  const { hudCardHTML } = await imp("hud");
  user.isGM = true; assert.match(hudCardHTML({ gm: true }), /Azaka Stormfang/); assert.match(hudCardHTML({ gm: true }), /Fuerte Mosquito/);
  user.isGM = false; const player = hudCardHTML({ gm: false, mode: "full" }); user.isGM = true;
  assert.ok(!player.includes("weretiger") && !player.includes("Firefinger"), "el secreto no sale para los jugadores");
}

// 8. Clima en combate y ambiente ----------------------------------------------
{
  const CW = await imp("combat-weather"), A = await imp("ambience");
  assert.deepEqual(CW.combatWeather({ sky: "storm" }, rules), { fx: "rainStorm", perception: true, ranged: true, notes: ["obscured", "wind", "flames"] });
  assert.deepEqual(CW.combatWeather({ sky: "clear" }, rules), { fx: "", perception: false, ranged: false, notes: [] });
  assert.equal(CW.combatWeather({ sky: "light", fog: true }, rules).fx, "fog");
  const mk = (id) => { const a = { id, effects: [], createEmbeddedDocuments: async (_t, docs) => { for (const d of docs) a.effects.push({ id: `${id}${a.effects.length}`, ...d }); }, deleteEmbeddedDocuments: async (_t, ids) => { a.effects = a.effects.filter(e => !ids.includes(e.id)); } }; return a; };
  const x = mk("x"), y = mk("y"), combat = { combatants: [{ actor: x }, { actor: y }] };
  const field = { id: "claro", weather: "leaves", flags: {}, tokens: [], update: async (u) => { for (const [k, v] of Object.entries(u)) if (k.includes(".")) foundry.utils.setProperty(field, k, v); else if (k === "flags") foundry.utils.mergeObject(field.flags, v); else field[k] = v; } };
  await assert.rejects(CW.applyCombatWeather({ scene, combat, weather: { sky: "storm" } }), /combat scene/, "nunca en el mapa de Chult");
  const r = await CW.applyCombatWeather({ scene: field, combat, weather: { sky: "storm" } });
  assert.equal(field.weather, "rainStorm"); assert.equal(r.affected, 2);
  assert.deepEqual(x.effects[0].changes.map(c => [c.key, c.value]), [["system.skills.prc.roll.mode", "-1"], ["system.rolls.attack.rwak.mode", "-1"]]);
  assert.equal((await CW.applyCombatWeather({ scene: field, combat, weather: { sky: "heavy" } })).affected, 0, "no se repite el efecto");
  await CW.clearCombatWeather({ scene: field, combat }); assert.equal(field.weather, "leaves", "vuelve lo que había"); assert.equal(x.effects.length + y.effects.length, 0);
  assert.equal(await CW.clearCombatWeather({ scene: field, combat }), false);
  const sounds = [["storm", "travel"], ["heavy", "travel"], ["light", "travel"], ["clear", "travel"], ["clear", "night"]].map(([sky, phase]) => A.soundFor({ phase, weather: { sky } }));
  assert.deepEqual(sounds, ["storm", "rain", "drizzle", "jungle", "night"]);
  for (const s of [...sounds, A.soundFor({ phase: "travel", weather: { sky: "clear", event: "desertDust" } })]) assert.ok(existsSync(new URL(`../sounds/${s}.ogg`, import.meta.url)), s);
  // En el mapa: pone lo suyo, lo cambia, y no toca lo que puso otro.
  Object.assign(scene, { weather: "", flags: {}, update: async (u) => { scene.weather = u.weather; foundry.utils.mergeObject(scene.flags, u.flags); } });
  setState({ weather: { sky: "storm", event: null, fog: false } }); await A.refreshMapWeather(); assert.equal(scene.weather, "rainStorm");
  setState({ weather: { sky: "clear", event: null, fog: false } }); await A.refreshMapWeather(); assert.equal(scene.weather, "");
  scene.weather = "snow"; setState({ weather: { sky: "storm" } }); await A.refreshMapWeather(); assert.equal(scene.weather, "snow");
}

// 9. Crónica ------------------------------------------------------------------
{
  const Ch = await imp("chronicle");
  const days = [
    { day: 1, hexes: 2, encounters: 2, names: ["Girallons", "Yuan-ti"], exhaustion: 3, diseases: 1, event: "wildfire", hungry: true, lost: true, morale: -1, people: [{ name: "Ana", food: 9 }, { name: "Beto", care: 1 }] },
    { day: 2, hexes: 1, encounters: 0, names: [], exhaustion: 0, diseases: 0, event: "rainbow", caches: 1, morale: 2, people: [{ name: "Ana", food: 4, water: 6 }, { name: "Ciri", tales: 1 }] }
  ];
  const text = Ch.chronicleText(days, [{ day: 1, kind: "saved", a: "Beto", b: "Ana" }, { day: 9, kind: "death", a: "Nadie" }]).join("\n");
  for (const x of [/day 1 to day 2/, /3 hexes/, /girallons and yuan-ti/, /No one will forget day 1: 2 encounters/, /On day 2, though/, /Ana: 13 pounds/, /Beto tended/, /Ciri's voice/, /Beto brought Ana back/, /they laughed/]) assert.match(text, x);
  assert.doesNotMatch(text, /Nadie|\{|EXP\.|undefined/);
  assert.deepEqual(Ch.chronicleText([]), []);
  assert.ok(Ch.chronicleText([{ day: 5, hexes: 0 }]).length >= 2, "un día sin nada también se cuenta");
  const lateKeys = Object.keys(T).filter(k => k.startsWith("EXP.Chronicle.")); assert.ok(lateKeys.length > 30);
}
DC_SOURCES.length = 0;
console.log("JOURNEY_OK");
