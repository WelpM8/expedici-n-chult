/** 1.71.0: lo que el texto prometía y había que hacer a mano. La sorpresa de Azaka, los puntos de golpe del alba y las reacciones de las fichas. */
import assert from "node:assert/strict";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, hooks, liven, messages, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`), M = "expedicion-chult", tick = () => new Promise(r => setTimeout(r, 5));
const A = await imp("ambush"), G = await imp("guides"), F = await imp("guide-favors"), P = await imp("guide-paths"), Day = await imp("day"), C = await imp("data/cast"), { getState } = await imp("state");
members.forEach(liven); setDay(50); A.initAmbush(); P.initGuidePaths();
const as = (k, path = null, shared = 15) => settings.set(`${M}.journey`, { bonds: { [k]: { loyalty: 7, goal: 0, shared, path } }, guide: { id: k, since: 40, deal: true, fee: 1 } });

// 1. Sorprender: los enemigos empiezan sorprendidos, cada uno hasta el final de su turno; los aliados, no; y solo ese combate.
{
  const fighter = (id, disposition, had = false) => {
    const fx = [], actor = { name: id, effects: fx, statuses: new Set(had ? ["surprised"] : []), toggleStatusEffect: async (s, { active }) => { assert.ok(active); const e = { id: s, flags: {}, setFlag: async (m, k, v) => { (e.flags[m] ??= {})[k] = v; }, delete: async () => { fx.splice(fx.indexOf(e), 1); } }; fx.push(e); return e; } };
    if (had) fx.push({ id: "surprised", flags: {}, delete: async () => assert.fail("esa no es nuestra") });
    return { id, name: id, actor, token: { disposition } };
  };
  const [ghoul, zombie, hero, already] = [fighter("ghoul", -1), fighter("zombie", -1), fighter("hero", 1), fighter("already", -1, true)], list = [ghoul, zombie, hero, already], fight = { round: 0, started: false, combatants: Object.assign(list, { get: (id) => list.find(c => c.id === id) }) }, n = () => list.map(c => c.actor.effects.length);
  const met = { phase: "travel", stopped: "encounter", inPlace: false, encounters: [{ slot: "morning", hit: true, draw: { name: "Zombies" } }] };
  await as("azaka"); setState(met); Hooks.callAll("combatStart", fight); await tick(); assert.deepEqual(n(), [0, 0, 0, 1], "sin favor no hay sorpresa");
  dialogs.answer = () => "ambush"; await F.useFavor(); assert.equal(getState().encounters[0].ambush, true); assert.match(messages.at(-1).content, /surprised until the end of their first turn/); assert.deepEqual(n(), [0, 0, 0, 1], "aún no ha empezado");
  Hooks.callAll("combatStart", fight); await tick(); assert.deepEqual(n(), [1, 1, 0, 1]); assert.equal(getState().encounters[0].ambush, false);
  Hooks.callAll("combatTurnChange", fight, { round: 1, combatantId: "ghoul" }, {}); await tick(); assert.deepEqual(n(), [0, 1, 0, 1], "acabó su turno");
  Hooks.callAll("combatTurnChange", fight, { round: 1, combatantId: "already" }, {}); await tick(); assert.deepEqual(n(), [0, 1, 0, 1]); Hooks.callAll("deleteCombat", fight); await tick(); assert.deepEqual(n(), [0, 0, 0, 1]);
  Hooks.callAll("combatStart", fight); await tick(); assert.deepEqual(n(), [0, 0, 0, 1], "una vez");
  // Con el combate ya en marcha, en el acto. Y si lo dejaron atrás, la sorpresa no salta al siguiente.
  await as("azaka"); setState(met); game.combat = { ...fight, started: true, round: 1 }; await F.useFavor(); assert.deepEqual(n(), [1, 1, 0, 1]); Hooks.callAll("deleteCombat", fight); await tick(); game.combat = null;
  await as("azaka"); setState(met); await F.useFavor(); setState({ stopped: null }); Hooks.callAll("combatStart", fight); await tick(); assert.deepEqual(n(), [0, 0, 0, 1]);
  user.isGM = false; setState(met); assert.deepEqual(await A.surprise(fight), []); user.isGM = true; dialogs.answer = null;
}
// 2. Quien descansa desde su hoja conserva los puntos de golpe del alba; ya en marcha, no se regalan otra vez.
{
  const hp = () => members[0].system.attributes.hp.temp, rest = async (o = { longRest: true }) => { members[0].system.attributes.hp.temp = 0; members[0].isOwner = true; for (const f of hooks["dnd5e.restCompleted"]) f(members[0], o); await tick(); return hp(); };
  await as("shago", "shield"); setState({ phase: "idle" }); assert.equal(await rest(), 10); assert.equal(await rest({ longRest: false }), 0, "un descanso corto no"); setState({ phase: "travel" }); assert.equal(await rest(), 0);
  setState({ phase: "idle" }); members[0].system.attributes.hp.temp = 14; await P.keepMorningHP(members[0], { longRest: true }); assert.equal(hp(), 14, "los que ya tenía, si son más");
  await as("salida"); assert.equal(await rest(), 0); await as("trece", "tarot"); await (await imp("guide-bond")).patchBond("trece", { card: { day: 50, ids: ["major-13"] } }); assert.equal(await rest(), 13, "la carta de hoy también");
  // «Descanso largo: Nunca»: el grupo descansa a mano, y el guía hace lo suyo igual; sin incienso, no.
  await as("shago", "shield"); members[0].system.attributes.hp.temp = 0; assert.deepEqual(await P.guideMorning({}, { rested: false, byHand: false }), []); await P.guideMorning({}, { rested: false, byHand: true }); assert.equal(hp(), 10);
}
// 3. Las fichas: cada reacción sabe cuándo ofrecerse, y lo que deja un efecto se quita solo.
const sheets = C.castDocs(), all = sheets.flatMap(s => s.items), item = (k) => all.find(i => i.flags[M].cast === k), acts = (i) => Object.values(i.system.activities ?? {}), changes = (e) => (e.changes ?? e.system.changes).map(c => `${c.key}=${c.value}`);
for (const i of all) for (const a of acts(i)) { if (a.activation.type === "reaction") assert.ok(a.useConditionText, i.name); for (const e of a.effects) assert.ok(i.effects.some(x => x._id === e._id), i.name); if (a.otherActivityId) assert.equal(i.system.activities[a.otherActivityId]?.type, "save"); }
for (const [k, when] of [["beatrix.Dodge", "isHit"], ["trece.Foreseen", "isDamaged"]]) { const i = item(k); assert.match(acts(i)[0].useConditionText, new RegExp(when)); assert.deepEqual(changes(i.effects[0]), ["system.traits.dr.value=ALL"]); assert.ok(i.effects[0].flags.dae.specialDuration.includes("isDamaged")); }
assert.deepEqual(changes(item("roshan.Cover").effects[0]), ["system.attributes.ac.bonus=2"]); assert.deepEqual(changes(item("beatrix.Agility").effects[0]), ["system.attributes.movement.multiplier=2"]); assert.deepEqual(changes(item("trece.Nameless").effects[0]), ["system.traits.di.value=healing"]);
for (const k of ["beatrix.Chatter", "lyricus.Eyes", "roshan.Cover", "beatrix.Agility", "trece.Nameless"]) { const e = item(k).effects[0]; assert.ok(e.flags.dae.specialDuration.length && e.duration.rounds, k); assert.equal(e.transfer, false); }
const skin = item("lyricus.Skin"); assert.match(changes(skin.effects[0])[0], new RegExp(`turn=end, saveAbility=con, saveDC=${acts(skin)[0].save.dc.formula}`)); assert.equal(acts(item("lyricus.Dagger")).find(a => a.type === "attack").otherActivityId, "expLyricusDaggSv");
console.log("AMBUSH_OK");
