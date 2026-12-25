/** 1.65.0: Trece. El mazo entero, la carta del día, el mercado negro, la promesa, la moneda y el mantenimiento de un modelo viejo. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const D = await imp("data/tarot"), Tarot = await imp("tarot"), G = await imp("guides"), B = await imp("guide-bond"), F = await imp("guide-favors"), P = await imp("guide-paths"), V = await imp("apps/guide-view"), Feats = await imp("feats"), Tables = await imp("tables"), Day = await imp("day");
const { getState, updateState } = await imp("state"), { castDocs } = await imp("data/cast"), { getJourney } = await imp("journey"), { SAY } = await imp("data/guides"), { CampApp } = await imp("apps/camp-app"), { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules");
(await imp("trip-mods")).initTripMods(); G.initGuides(); P.initGuidePaths(); Tarot.initTarot(); Feats.initFeats();
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]|\{\w+\}/); return h; }, last = () => clean(messages.at(-1).content);
for (const m of members) { liven(m); m.statuses = new Set(); m.system.attributes.hp = { value: 10, max: 60, temp: 0 }; m.system.attributes.inspiration = false; }
const bond = (o) => B.patchBond("trece", o), idle = (o = {}) => setState({ phase: "idle", stopped: null, inPlace: false, encounters: [], hexes: { allowed: 0, moved: 0 }, ...o });

// 1. El mazo: 78 cartas distintas, cada una con nombre, texto y al menos un efecto que se explica, en los dos idiomas.
{
  const all = Object.values(D.DECK).flat(); assert.equal(all.length, 78); assert.equal(new Set(all).size, 78); assert.equal(D.DECK.major.length, 22);
  for (const id of all) { const c = D.cardOf(id); assert.ok(Object.keys(c.def).length, id); const n = G.numbersOf(c.def, { today: true }); assert.ok(n.length >= Object.keys(c.def).length, id); clean([G.tarotName(id), Tarot.tarotText(id), ...n, Tarot.cardFace(id)].join()); assert.doesNotMatch(n.join(), /every night/, "vale un día"); }
  assert.equal(new Set(all.map(G.tarotName)).size, 78); assert.equal(D.cardOf("major-22"), null); assert.equal(D.cardOf("wands-11"), null); assert.equal(D.cardOf(null), null);
  for (const l of ["es", "en"]) { const L = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP; assert.equal(Object.keys(L.Tarot.Major).length, 22); for (const k of SAY) assert.ok(L.Guides.trece.Say[k], k); }
}
// 2. Se paga menos si no se pregunta; la rebaja no se queda como precio, y preguntar la quita.
{
  setDay(50); idle(); let html = ""; dialogs.answer = (o) => { html = o.content; return null; }; await G.askPayment({ key: "trece", ...G.guidePrice("trece"), quiet: 10 }); assert.match(clean(html), /name="quiet"/); await G.askPayment({ key: "salida", ...G.guidePrice("salida") }); assert.doesNotMatch(html, /name="quiet"/);
  await G.hireGuide("trece", "advance", { fee: 10, days: 30, gp: 300, quiet: true, charge: false }); assert.equal(G.currentGuide().fee, 10); assert.equal(G.currentGuide().quiet, true); assert.equal(G.guidePrice("trece").fee, 15);
  assert.match(clean(V.guideCardHTML()), /They asked/); assert.equal(await G.setQuiet(true), false); await G.setQuiet(false); assert.equal(G.currentGuide().fee, 15); assert.match(last(), /It(?:'|&#39;|&#x27;)s fifteen/); assert.equal(G.currentGuide().paidUntil, 79, "lo pagado, pagado está"); assert.match(clean(V.guideCardHTML()), /promise not to ask/); await G.setQuiet(true); assert.equal(G.currentGuide().fee, 10);
  assert.equal(G.guideNumber("watchNight"), 5); assert.equal(G.guideNumber("undead"), 2);
}
// 3. La carta del día: sale con el amanecer, una sola vez, vale ese día y se va.
const draw = async (day, ...q) => { setDay(day); dice.queue.push(...q); return Tarot.drawCard(); };
{
  assert.equal(await Tarot.drawCard(), null, "sin la rama no hay carta"); await bond({ loyalty: 6, shared: 3, path: "tarot" });
  assert.equal(Tarot.tarotLevel(), 1); assert.deepEqual(await draw(51, 7), ["wands-7"]); assert.match(last(), /Seven of Wands/); assert.match(last(), /xg-tarot is-numbers is-wands/); assert.equal(await Tarot.drawCard(), null, "una al día");
  const nav = (zone) => computeDC("nav", { zone, rules, weather: { sky: "light" } }).parts.filter(p => /Seven of Wands/.test(p.label)).map(p => p.value); assert.deepEqual(nav("jungle"), [-2]); clean(V.guideCardHTML()); assert.match(clean(V.sheetHTML()), /Seven of Wands/);
  setDay(52); assert.deepEqual(nav("jungle"), [], "ayer fue ayer"); assert.match(clean(V.guideCardHTML()), /data-key="tarotDraw"/); assert.doesNotMatch(V.sheetHTML(), /tarotDraw/, "los jugadores no la sacan");
  assert.deepEqual(await draw(52, 18), ["cups-8"]); assert.ok(members.every(m => m.system.attributes.hp.temp === 8)); partyActor.system.currency.gp = 0; await draw(53, 40); assert.equal(partyActor.system.currency.gp, 30);
  // Las figuras valen por la mejor de su palo y añaden lo suyo; la reina, a quien peor esté.
  await bond({ shared: 8 }); members[1].system.attributes.exhaustion = 2; members[2].system.attributes.exhaustion = 1; assert.deepEqual(await draw(54, 1, 7), ["cups-queen"]); assert.equal(members[1].system.attributes.exhaustion, 1); assert.equal(members[2].system.attributes.exhaustion, 1);
  // Con lealtad por debajo de 5, la rama duerme.
  await bond({ loyalty: 4 }); assert.equal(await draw(55), null); await bond({ loyalty: 6, shared: 15 });
}
// 4. Los arcanos mayores: los hexágonos, la inspiración, la Rueda y el efecto en la hoja.
{
  assert.equal(Tarot.tarotLevel(), 3); assert.deepEqual(await draw(56, 1, 8), ["major-7"]); assert.equal(G.guideNumber("hexes"), 1); assert.equal(G.guideNumber("speed"), 10); await P.syncAura(); assert.ok(members[0].effects.some(e => e.flags["expedicion-chult"]?.guideAura));
  idle({ phase: "travel", hexes: { allowed: 1, moved: 0 } }); await draw(57, 1, 13); assert.equal(getState().hexes.allowed, 0, "ya en marcha, cuenta desde ya"); assert.ok(members.every(m => m.system.attributes.exhaustion === 0), "el Colgado los descansa a todos"); idle();
  await draw(58, 1, 7, 1, 2); assert.equal(members.filter(m => m.system.attributes.inspiration).length, 2); await draw(59, 2, 20); assert.ok(members.filter(m => m.type === "character").every(m => m.system.attributes.inspiration)); await draw(60, 2, 20); assert.match(last(), /already had inspiration/);
  const three = await draw(61, 1, 11, 1, 1); assert.equal(three.length, 3); assert.equal(new Set(three).size, 3); assert.ok(three.slice(1).every(id => !id.startsWith("major"))); assert.equal((last().match(/xg-draw/g) ?? []).length, 3);
  // El hexágono de la carta entra al tirar la distancia (y nunca baja de cero).
  const src = readFileSync(new URL("../scripts/day.mjs", import.meta.url), "utf8"); assert.match(src, /Math\.max\(0, allowed \+ extra\)/);
  // El gancho del nuevo día la saca solo.
  setDay(62); Hooks.callAll("expedicion-chult.newDay", 62); await new Promise(f => setTimeout(f, 20)); assert.equal(G.cardsToday().length > 0, true);
}
// 5. El legado: una menor cada 3 días, sin él.
{
  await bond({ goal: 3, card: null }); await G.dismissGuide(); assert.equal(G.guideEvery("reading", null), 3); assert.equal(await draw(64), null); assert.equal((await draw(66, 5)).length, 1); assert.match(last(), /Thirteen(?:'|&#39;|&#x27;)s Deck/); await bond({ goal: 0 });
}
// 6. El mercado negro: la rebaja (10 más donde toca), y el frasco de cada alijo, que sin Armería se vende.
{
  setDay(70); await G.hireGuide("trece", "deal"); await bond({ loyalty: 6, path: "market", shared: 3 }); assert.deepEqual(G.guideBargain("smith"), { pct: 10, label: "Thirteen" }); assert.equal(G.guideBargain("blackMarket").pct, 20);
  await bond({ shared: 15 }); assert.equal(G.guideBargain("smith").pct, 20); assert.equal(G.guideBargain("blackMarket").pct, 30); assert.equal(G.guideNumber("stash"), 1);
  partyActor.system.currency.gp = 0; assert.equal(await Tables.sellStash({ stash: 1 }), 25); assert.equal(partyActor.system.currency.gp, 25); assert.match(last(), /False bottom/); globalThis.ArmasAmpliadas = { contraband: () => [] }; assert.equal(await Tables.sellStash({ stash: 1 }), 0); delete globalThis.ArmasAmpliadas; assert.equal(await Tables.sellStash({}), 0);
  await bond({ loyalty: 3 }); assert.equal(G.guideBargain("smith").pct, 0); await bond({ loyalty: 6 });
}
// 7. Cara o cruz: el doble con cara; leal, otra oportunidad con cruz.
{
  const hp = (v) => { for (const m of members) m.system.attributes.hp.value = v; }; idle({ phase: "camp" }); hp(10); await bond({ favorDay: null }); assert.equal(F.favorState().now, true); dice.queue.push(...members.flatMap((_, i) => [i ? 2 : 1, 12])); await F.useFavor(); assert.deepEqual(members.map(m => m.system.attributes.hp.value), [34, 22, 22, 22, 22]); assert.match(last(), /heads, regains 24/);
  hp(55); await bond({ loyalty: 10, favorDay: null }); assert.equal(F.favorState().now, false); dice.queue.push(...members.flatMap(() => [2, 1, 12])); await F.useFavor(); assert.ok(members.every(m => m.system.attributes.hp.value === 60), "sin pasar del máximo"); assert.equal(G.guideParts("water").some(p => p.value === 2), false, "leal: ya se acuerda de que beben"); await bond({ loyalty: 6 });
}
// 8. El mantenimiento de un modelo viejo: aunque no esté en el grupo, con piezas de su sueldo y las manos de cualquiera.
{
  const doc = castDocs()[3], t = liven({ id: "tr", name: doc.name, type: "npc", isOwner: true, flags: { "expedicion-chult": {} }, system: structuredClone(doc.system), getFlag(m, k) { return this.flags[m]?.[k]; } }); t.items.push(...structuredClone(doc.items)); t.system.attributes.hp.value = 187;
  const actors = game.actors; game.actors = { ...actors, get: (id) => (id === "tr" ? t : actors.get(id)), contents: [...actors.contents, t] };
  assert.deepEqual(Feats.constructs().map(a => a.id), ["tr"]); assert.equal(Feats.maintainers(t).length, members.length + 1, "vale cualquiera, y él mismo"); assert.equal(Feats.onHisWage(t), true); assert.equal(Feats.canMaintain(members[0], members[1]), false);
  const night = async (by) => { await updateState({ phase: "camp", camp: { maint: by === undefined ? {} : { tr: by } } }); for (const f of Day.DAWN_STEPS_EXTRA) await f(getState()); for (const f of Day.DAWN_AFTER_REST) await f(getState(), { rested: true }); }, gp = t.system.currency.gp;
  setDay(75); await night(undefined); assert.equal(Feats.wearOf(t), 1, "solo no llega a la espalda"); assert.match(last(), /reach (his|their) back/); const said = messages.length; await night(undefined); assert.equal(Feats.wearOf(t), 1, "y ahí se queda"); assert.equal(messages.length, said, "sin repetirlo");
  await night("a"); assert.equal(Feats.wearOf(t), 0); assert.match(last(), /from his fee/); assert.equal(t.system.currency.gp, gp, "no sale de su bolsa"); await night(""); assert.equal(Feats.wearOf(t), 1); await night(""); assert.equal(Feats.wearOf(t), 2); await night("a");
  assert.ok(B.daySigns({ camp: { maint: { tr: "a" } } }).has("mended")); assert.ok(!B.daySigns({ camp: { maint: { tr: "tr" } } }).has("mended")); assert.equal(B.gestureOf("trece", new Set(["mended"])).delta, 1);
  // Si se le debe, las piezas salen de su bolsa.
  await G.hireGuide("trece", "daily"); setDay(80); assert.equal(Feats.onHisWage(t), false); t.system.currency.gp = 12; await night("a"); assert.equal(t.system.currency.gp, 2); await night("a"); assert.equal(Feats.wearOf(t), 1); assert.match(last(), /10 gp/);
  // Lo pide él, una vez por contrato, y tiene su fila en el campamento.
  await G.hireGuide("trece", "deal"); const n = messages.length; Hooks.callAll("expedicion-chult.openCamp"); await new Promise(f => setTimeout(f, 10)); assert.equal(messages.length, n + 1); assert.match(last(), /Does anyone have an hour/); Hooks.callAll("expedicion-chult.openCamp"); await new Promise(f => setTimeout(f, 10)); assert.equal(messages.length, n + 1);
  setState({ phase: "camp", camp: { choices: {}, results: {}, march: {}, watches: [[], [], []], magic: [], meals: {}, maint: {} } }); const html = clean(await new CampApp()._renderHTML()); assert.match(html, /data-maint="tr"/); assert.match(html, /Alone he can/); game.actors = actors;
}
assert.ok(hooks && settings && user && getJourney); console.log("TAROT_OK");
