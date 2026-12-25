/** 1.54.0: ramas de los guías (una, para siempre), la confianza que las sube, y Artus Cimber con los gigantes detrás. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { T, members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, hooks, liven, messages, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const G = await imp("guides"), B = await imp("guide-bond"), F = await imp("guide-favors"), V = await imp("apps/guide-view"), Day = await imp("day"), P = await imp("guide-paths"), Gi = await imp("giants");
const { GUIDES, GUIDE_KEYS } = await imp("data/guides"), { getJourney } = await imp("journey"), { getState } = await imp("state"), { getReserve } = await imp("supplies"), D = await imp("diseases"), Camp = await imp("camp"), { resolveCamp } = await imp("consume");
const { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { hudCardHTML } = await imp("hud"), { DEFAULT_RULES } = await imp("data/rules");
(await imp("trip-mods")).initTripMods(); await imp("apps/journey-section");
members.forEach(liven); setDay(50);
const last = () => messages.at(-1), clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; }, bond = (k, patch) => B.patchBond(k, patch);
const dc = (kind, zone = "jungle") => computeDC(kind, { zone, rules, weather: { sky: "light" } }).dc;
const esc = foundry.utils.escapeHTML;

// 1. Todos tienen dos ramas de tres rangos, con textos en los dos idiomas, y ningún rango vacío ni sin explicar.
const FIELDS = new Set(["dc", "watchDay", "watchNight", "day", "night", "undead", "greaterNight", "shelter", "fire", "herb", "supplyFood", "supplyWater", "keepFood", "nurse", "noMosquitoes", "cache", "favorRest", "stride", "restEvery", "dawnHP", "cheer", "init", "speed", "adv", "trail", "coin", "tidy", "hone", "bargain", "stash", "tarot", "reading"]);
for (const l of ["es", "en"]) {
  const L = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Guides;
  for (const k of GUIDE_KEYS) {
    const paths = Object.entries(GUIDES[k].paths); assert.equal(paths.length, 2, k); assert.deepEqual(Object.keys(L[k].Paths), Object.keys(GUIDES[k].paths), k);
    for (const [x, ranks] of paths) { assert.equal(ranks.length, 3); assert.ok(L[k].Paths[x].Name && L[k].Paths[x].Lead); ranks.forEach((def, i) => {
      assert.ok(L[k].Paths[x][i + 1].Name && L[k].Paths[x][i + 1].Text, `${l} ${k} ${x} ${i}`);
      for (const f of Object.keys(def)) assert.ok(FIELDS.has(f), `${k} ${x}: ${f}`);
      const n = G.numbersOf(def); assert.equal(n.length, Object.keys(def).length - ("dc" in def ? 1 : 0) - ("adv" in def ? 1 : 0) + (def.dc?.flatMap(p => p.kinds).length ?? 0) + (def.adv?.length ?? 0), `${k} ${x} ${i}: cada número se explica`);
      clean(n.join()); assert.doesNotMatch(n.join(), /\{|\+\+|\+−/);
    }); }
  }
}

// 2. La confianza: solo sube, y a los 3 el guía cuenta sus ramas a todos.
await G.hireGuide("azaka", "deal"); let g = () => G.currentGuide();
assert.equal(g().shared, 0); assert.equal(g().rank, 0); assert.equal(B.canChoosePath(g()), false);
const good = { weather: {}, plan: {}, camp: { results: { a: { key: "hunt", success: true, food: 3 } } } }, bad = { weather: {}, plan: { pace: "fast" }, camp: {} };
await G.settleBond(good); await G.settleBond(bad); assert.equal(g().shared, 1, "un mal día no quita confianza");
dice.queue.push(1); await G.changeLoyalty("help"); assert.equal(g().shared, 3); assert.equal(g().rank, 1);
assert.match(last().content, /exp-guide-path/); assert.match(last().content, /data-gm-only/); assert.deepEqual(last().whisper ?? [], [], "lo ve todo el grupo"); clean(last().content);
assert.match(hudCardHTML({ gm: true }), new RegExp(T["EXP.Guides.Paths.Ready"])); assert.doesNotMatch(hudCardHTML({ gm: false }), new RegExp(T["EXP.Guides.Paths.Ready"]));

// 2b. Los jugadores ven las ramas y dicen cuál quieren; el DJ lo confirma desde el chat.
const press = async (action, data) => { for (const f of hooks["expedicion-chult.cardAction"] ?? []) await f(action, last(), { dataset: data }); };
assert.match(last().content, /exp-guide-sheet/); assert.equal((clean(V.sheetHTML()).match(/data-xg-path=/g) ?? []).length, 2, "un botón por rama");
user.name ??= "Ana"; user.isGM = false; await G.proposePath("shadow"); user.isGM = true; assert.match(last().content, /data-path="shadow"/); assert.match(last().content, /data-gm-only/); clean(last().content); assert.equal(g().path, null, "pedirla no la elige");

// 3. Se elige una y no se cambia ni al volver.
const hunt = dc("hunt"); let shown = "";
dialogs.answer = (o) => { shown += o.content ?? ""; return null; };
assert.equal(await V.askPath(), null, "si dudan, no pasa nada"); assert.equal(g().path, null); clean(shown); assert.ok(shown.includes(esc(T["EXP.Guides.azaka.Paths.shadow.3.Name"])));
dialogs.answer = (o) => o.buttons[0].callback();
assert.equal(await V.askPath(), true); assert.equal(g().path, "huntress"); assert.equal(dc("hunt"), hunt - 2);
assert.equal(await G.choosePath("shadow"), false); assert.equal(await V.askPath(), null); await G.dismissGuide(); assert.equal(dc("hunt") > hunt - 2, true, "se va, y su rama con él");
await G.hireGuide("azaka", "deal"); assert.equal(g().path, "huntress"); assert.equal(g().shared, 3); assert.equal(await G.choosePath("shadow"), false);
user.isGM = false; await bond("azaka", { path: null }).catch(() => {}); assert.equal(await G.choosePath("shadow"), false, "solo el DJ"); user.isGM = true; await bond("azaka", { path: "huntress" });

assert.doesNotMatch(V.sheetHTML(), /data-xg-path=/, "ya elegida, sin botones"); const said = messages.length; await G.proposePath("shadow"); assert.equal(messages.length, said, "ni se pide otra");
await bond("azaka", { path: null }); G.initGuides(); await press("exp-guide-path", { guide: "azaka", path: "huntress" }); assert.equal(g().path, "huntress", "el botón del chat la elige sin más ventanas");

// 4. Los rangos: a 8 y a 15, con su aviso; sin lealtad 5, la rama duerme.
await bond("azaka", { shared: 7 }); await G.addTrust("azaka", 1); assert.equal(g().rank, 2); assert.ok(last().content.includes(esc(T["EXP.Guides.azaka.Paths.huntress.2.Name"]))); assert.match(last().content, /\+5 lb/);
const n = messages.length; await G.addTrust("azaka", 1); assert.equal(messages.length, n, "entre rango y rango, en silencio");
assert.equal(G.guideNumber("supplyFood"), 5); await bond("azaka", { loyalty: 4 }); assert.equal(G.guideNumber("supplyFood"), 0); assert.ok(clean(V.guideCardHTML()).includes(T["EXP.Guides.Paths.Asleep"])); await bond("azaka", { loyalty: 6 });
await bond("azaka", { shared: 13 }); dice.queue.push(1); await G.advanceGoal(); assert.equal(g().rank, 3); assert.equal(g().shared, 16); await G.undoGoal(); assert.equal(g().shared, 13);

// 4b. Fallarle: la confianza solo baja con la Picadora de carne (2 y 4), y con ella los rangos; la rama se queda.
await bond("azaka", { shared: 9, loyalty: 8 }); settings.set("expedicion-chult.meatgrinder", false); dice.queue.push(-1); await G.changeLoyalty("against"); assert.equal(g().shared, 9); assert.doesNotMatch(clean(V.guideCardHTML()), /−4 trust/);
settings.set("expedicion-chult.meatgrinder", true); dice.queue.push(-1); await G.changeLoyalty("against"); assert.equal(g().shared, 7); assert.equal(g().rank, 1); assert.equal(g().path, "huntress"); assert.match(clean(last().content), /9 → 7/); assert.match(clean(V.guideCardHTML()), /−4 trust/);
dice.queue.push(-2); await G.changeLoyalty("harm"); assert.equal(g().shared, 3); dice.queue.push(-2); await G.changeLoyalty("harm"); assert.equal(g().shared, 0, "nunca bajo 0"); assert.equal(g().rank, 0); assert.equal(B.activeRanks("azaka", { ...g(), loyalty: 9 }).length, 0); settings.set("expedicion-chult.meatgrinder", false);

// 4c. Reiniciar: uno o todos. Sigue contratado.
await bond("azaka", { shared: 9, loyalty: 9, goal: 3, favorDay: 50 }); await bond("shago", { shared: 9, loyalty: 9, goal: 3, path: "spear" }); const hired = getJourney().guide.id; assert.ok(B.legacyKeys().includes("azaka"));
dialogs.answer = (o) => o.buttons.find(b => b.action === "reset-no").callback(); assert.equal(await V.askReset(), null); assert.equal(g().shared, 9);
dialogs.answer = (o) => { clean(o.content); return o.buttons.find(b => b.action === "reset-one").callback(); }; assert.equal(await V.askReset(), "one");
assert.deepEqual([g().shared, g().loyalty, g().goal, g().path, g().favorDay, getJourney().guide.id], [0, B.loyaltyStart(), 0, null, null, hired]); assert.deepEqual(B.legacyKeys(), ["shago"], "los demás, como estaban");
dialogs.answer = (o) => o.buttons.find(b => b.action === "reset-all").callback(); await V.askReset(); assert.deepEqual(B.legacyKeys(), []); assert.equal(B.bondOf("shago").known, false); assert.equal(getJourney().guide.id, hired);

// 5. Antes de la 1.54.0: lo vivido cuenta (la meta y lo que creció la lealtad).
settings.set("expedicion-chult.journey", { ...getJourney(), bonds: { shago: { loyalty: 8, goal: 1 } }, guide: { id: "shago", since: 40, deal: true, fee: 7 } });
assert.equal(g().shared, 6); assert.equal(B.canChoosePath(g()), true);

// 6. Lo que llevan en la hoja: iniciativa y ventajas, y desaparece con el guía, la rama o la lealtad.
const as = async (k, path, shared = 15, loyalty = 7) => { settings.set("expedicion-chult.journey", { bonds: { [k]: { loyalty, goal: 0, shared, path } }, guide: { id: k, since: 40, deal: true, fee: 1 } }); await P.syncAura(); };
const aura = (a = members[0]) => a.effects.filter(e => e.flags["expedicion-chult"]?.guideAura);
await as("shago", "spear"); assert.equal(aura().length, 1); assert.deepEqual(aura()[0].changes.map(c => [c.key, c.value]), [["system.attributes.init.roll.bonus", "2"], ["system.attributes.init.roll.mode", "1"]]);
const same = aura()[0].id; await P.syncAura(); assert.equal(aura()[0].id, same, "si no cambia, no se toca");
await as("river", "acrobat"); assert.equal(aura().length, 1); assert.ok(aura()[0].changes.some(c => c.key === "system.attributes.movement.speeds.walk" && c.value === "5"));
await as("river", "acrobat", 8); assert.equal(aura().length, 0); await as("shago", "spear"); await as("shago", "spear", 15, 3); assert.equal(aura().length, 0);
await as("shago", "spear"); await G.dismissGuide(); await P.syncAura(); assert.ok(members.every(a => !aura(a).length));

// 7. Al amanecer: puntos de golpe temporales y descanso; sin descanso largo, nada.
await as("shago", "shield"); members[0].system.attributes.hp.temp = 12; members[1].system.attributes.hp.temp = 0;
assert.deepEqual(await P.guideMorning({}, { rested: false }), []); await P.guideMorning({}, { rested: true });
assert.equal(members[0].system.attributes.hp.temp, 12, "no baja los que ya tenía"); assert.equal(members[1].system.attributes.hp.temp, 10); clean(last().content);
await as("qawasha", "garden"); members[2].system.attributes.exhaustion = 3; setDay(43); await P.guideMorning({}, { rested: true }); assert.equal(members[2].system.attributes.exhaustion, 2); setDay(44); await P.guideMorning({}, { rested: true }); assert.equal(members[2].system.attributes.exhaustion, 2, "cada tres días");

// 8. Lo demás: enfermos, mosquitos, alijos, favor, comida que aguanta y la cena.
await D.applyDisease(members[1], "malaria", { incubate: false, exhaustion: false }); await D.markNursed({ camp: {} }); assert.equal(!!members[1].getFlag("expedicion-chult", "nursed"), true); await D.cureDisease(members[1], "malaria");
await as("faroul", "kitchen"); await D.markNursed({ camp: {} }); assert.equal(G.guideNumber("keepFood"), 10); assert.equal(G.guideEvery("cheer"), 2, "anima más a menudo");
await as("river", "smugglers"); assert.equal(F.favorRest(g()), 3); assert.equal(G.guideNumber("cache"), 1); assert.equal(G.guideNumber("noMosquitoes"), 1);
await as("qawasha", "garden"); setState({ phase: "camp", camp: { choices: {}, results: {} } }); assert.equal(Camp.campGains().food, 4); setState({ phase: "travel" }); assert.equal(Camp.campGains().food, 0, "solo al acampar");
await as("salida", "trails"); assert.equal(G.guideTurn("stride", 44), true); assert.equal(G.guideTurn("stride", 45), false); assert.equal(G.guideTurn("stride", 40), false, "no el día que llega");

// 9. Artus: no cobra, y los gigantes lo siguen.
settings.set("expedicion-chult.journey", {}); setDay(60); setState({ phase: "travel", inPlace: false, stopped: null, weather: { sky: "light", event: null }, hexes: { allowed: 1, moved: 1 }, encounters: [] });
await G.hireGuide("artus", "advance", { gp: 500, days: 30 }); assert.equal(g().deal, true); assert.equal(G.guideDebt(g(), 90), 0); clean(V.guideCardHTML()); assert.ok(!V.guideCardHTML().includes('data-key="guidePay"'));
assert.equal(G.guideNumber("supplyWater"), 4); assert.equal(Gi.dailyTrail(), 2); dice.value = 20;
assert.deepEqual(await Gi.giantsDawn(60, { sky: "light" }), { trail: 2, odds: 1, roll: 20, found: false }); assert.equal(await Gi.giantsDawn(60, { sky: "light" }), null, "una vez al día");
await Gi.giantsDawn(61, { sky: "storm" }); assert.equal(Gi.giantsTrail(), 2, "la tormenta borra huellas"); await Gi.giantsDawn(62, { sky: "clear" }); messages.length = 0; await Gi.giantsDawn(63, { sky: "clear" }); assert.equal(Gi.giantsTrail(), 6); assert.ok(last().content.includes(esc(T["EXP.Giants.Omen1"])), "primer aviso, para todos");
// Usar el anillo ayuda y se nota.
dialogs.answer = () => "wall"; await F.useFavor(); assert.equal(Gi.giantsTrail(), 10); assert.equal(Day.nightOrDay("night"), 4); setDay(64); assert.equal(Day.nightOrDay("night"), 0);
await F.resetFavor(); dialogs.answer = (o) => { assert.equal(o.buttons.length, 3); return "water"; }; const water = getReserve().water; await F.useFavor(); assert.equal(getReserve().water, water + 15);
await F.resetFavor(); await bond("artus", { loyalty: 10 }); dialogs.answer = () => "bridge"; const before = Gi.giantsTrail(); await F.useFavor(); assert.equal(getState().hexes.allowed, 3); assert.equal(Gi.giantsTrail(), before + 2); assert.equal(Gi.dailyTrail(), 1, "leal: crece la mitad");
await F.resetFavor(); dialogs.answer = () => null; assert.equal(await F.useFavor(), null); assert.equal(g().favorDay, null);
setState({ phase: "camp" }); dialogs.answer = (o) => { assert.ok(!o.buttons.some(b => b.action === "bridge"), "acampados no hay puente"); return null; }; await F.useFavor();
// Los encuentran: un encuentro de verdad, según el nivel, y cómo acabó.
messages.length = 0; setState({ phase: "idle", encounters: [] }); for (const [lvl, tier] of [[3, 1], [6, 2], [11, 3]]) { for (const a of members) a.system.details = { level: lvl }; assert.equal(Gi.giantsParty(), tier); }
dice.value = 1; const hit = await Gi.giantsDawn(70, { sky: "clear" }); assert.equal(hit.found, true); const enc = getState().encounters.at(-1); assert.equal(enc.draw.name, T["EXP.Giants.Name3"]); assert.equal(enc.countsAsEncounter, true); assert.ok(messages.some(m => /yGTh874etxUckmAf/.test(m.content)), "con sus criaturas"); assert.match(last().content, /exp-giants-lost/); for (const m of messages) clean(m.content);
Gi.initGiants(); for (const f of hooks["expedicion-chult.cardAction"]) await f("exp-giants-fled", null, null); assert.equal(Gi.giantsTrail(), 8); await Gi.giantsOver(); assert.equal(Gi.giantsTrail(), 0);
assert.match(clean(V.guideCardHTML()), /Trail 0 of 20/); await G.dismissGuide(); assert.equal(await Gi.giantsDawn(71, { sky: "clear" }), null, "sin Artus nadie los busca"); assert.equal(Day.nightOrDay("night"), 0);
// Las dos ramas de Artus tiran para lados contrarios.
await as("artus", "ring"); assert.equal(Gi.dailyTrail(), 3); await as("artus", "dragonbait"); assert.equal(Gi.dailyTrail(), 1); await as("artus", "dragonbait", 15, 10); assert.equal(Gi.dailyTrail(), 0);

// 10. Lo que ve cada uno: el jugador, sus ramas y rangos, pero no la confianza ni el rastro. Y el chat, limpio.
for (const k of GUIDE_KEYS) for (const path of [null, ...Object.keys(GUIDES[k].paths)]) {
  await as(k, path, 8); const sheet = clean(V.sheetHTML()), panel = clean(V.guideCardHTML()); clean(hudCardHTML({ gm: true }));
  for (const x of Object.keys(GUIDES[k].paths)) assert.ok(sheet.includes(esc(T[`EXP.Guides.${k}.Paths.${x}.Name`])), k);
  assert.doesNotMatch(sheet, /Trust \d|Trail \d/); assert.match(panel, /Trust 8/); assert.equal((sheet.match(/is-closed/g) ?? []).length, path ? 1 : 0);
}
let html = ""; dialogs.answer = (o) => { html = o.content; return null; }; await V.chooseGuide(); clean(html); assert.ok(html.includes('data-guide="artus"')); assert.ok(html.includes(T["EXP.Guides.Help.L5"]));

// 11. Con la regla del vínculo apagada no hay ramas, ni confianza, ni efecto; el rastro sigue.
await as("shago", "spear"); const off = structuredClone(DEFAULT_RULES); off.extras.guideBond = false; settings.set("expedicion-chult.rules", off); await P.syncAura();
assert.equal(aura().length, 0); assert.equal(await G.addTrust("shago", 5), null); assert.equal(V.pathsHTML("shago"), ""); assert.ok(!V.guideCardHTML().includes("xg-path"));
assert.ok(resolveCamp);
console.log("GUIDE_PATHS_OK");
