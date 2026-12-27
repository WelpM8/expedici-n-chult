/** 1.61.0: moral individual. El test, cómo se mueve, el quiebre, la virtud, apretar los dientes, la velada y lo secreto. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { T, members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const D = await imp("data/temper"), M = await imp("temper"), V = await imp("apps/temper-view"), Morale = await imp("morale"), Camp = await imp("camp"), Saves = await imp("saves"), W = await imp("vigil");
const { replaceJourney } = await imp("journey"), { getState, updateState } = await imp("state"), { needsFor, setReserve, getReserve } = await imp("supplies"), { DEFAULT_RULES } = await imp("data/rules");
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.system.attributes.hp = { value: 20, max: 20 }; a.system.skills.prf = { total: 3 }; }
const [ana, bru, ciri, , eva] = members;
settings.set("expedicion-chult.temperPace", "normal"); settings.set("expedicion-chult.publicCards", {});
Camp.initCamp(); Saves.initSaves(); M.initTemper(); W.initVigil(); V.initTemperView();
// Un jugador de verdad: pide por el canal y el DJ contesta.
const { initSocket } = await imp("socket"), player = { id: "pl", isGM: false, active: true };
let hear = null; game.socket = { on: (_c, f) => { hear = f; }, emit: (_c, m) => setTimeout(async () => { if (m.reply) { game.user = player; return hear(m); } game.user = user; try { await hear(m); } finally { game.user = player; } }, 0) };
initSocket(); game.users.get = (id) => (id === "pl" ? player : user);
const asPlayer = async (fn) => { game.user = player; try { return await fn(); } finally { game.user = user; } };
const last = () => messages.at(-1)?.content ?? "", clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; };
const set = (a, p) => M.editTemper(a.id, p), t = (a) => M.temperOf(a), press = async (action, data) => { for (const f of hooks["expedicion-chult.cardAction"] ?? []) await f(action, { id: "m" }, { dataset: data }); };
const wipe = async () => { await replaceJourney({}); for (const a of members) { a.effects.length = 0; a.system.attributes.exhaustion = 0; a.system.attributes.hp.value = 20; } };
const rules = (x = {}) => { const r = structuredClone(DEFAULT_RULES); Object.assign(r.extras, x); settings.set("expedicion-chult.rules", r); };
rules(); setDay(50);

// 1. El test: cada rasgo tres veces, entre seis; textos en los dos idiomas; y nada que no exista.
{
  const seen = {};
  for (const q of D.QUIZ.filter(x => x.picks)) { assert.equal(q.picks.length, 6); assert.equal(new Set(q.picks).size, 6); for (const k of q.picks) seen[k] = (seen[k] ?? 0) + 1; }
  assert.deepEqual(Object.keys(seen).sort(), [...D.VIRTUE_KEYS, ...D.FLAW_KEYS].sort()); assert.ok(Object.values(seen).every(n => n === 3)); assert.deepEqual([D.VIRTUE_KEYS.length, D.FLAW_KEYS.length, D.QUIZ.length], [12, 14, 19]);
  const pairs = {}; for (const q of D.QUIZ.filter(x => x.picks)) for (const a of q.picks) for (const b of q.picks) if (a < b) pairs[a + b] = (pairs[a + b] ?? 0) + 1; assert.ok(Math.max(...Object.values(pairs)) <= 2, "dos rasgos no se miden más de dos veces");
  for (const l of ["es", "en"]) {
    const x = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Temper;
    for (const q of D.QUIZ) { assert.ok(x.Quiz[q.id].Q, `${l} ${q.id}`); assert.equal(!!x.Quiz[q.id].Beat, !!q.beat, `${l} ${q.id} gesto`); if (q.picks) assert.deepEqual(Object.keys(x.Quiz[q.id].A).sort(), [...q.picks].sort(), `${l} ${q.id}: ni falta ni sobra una respuesta`); for (const k of q.picks ?? (q.final ? (q.kind === "virtue" ? D.VIRTUE_KEYS : D.FLAW_KEYS) : [])) assert.ok(x.Quiz[q.id].A[k], `${l} ${q.id}.${k}`); }
    for (const k of D.VIRTUE_KEYS) for (const f of ["Name", "Effect", "Say", "Seen"]) assert.ok(x.Virtue[k][f]);
    for (const k of D.FLAW_KEYS) for (const f of ["Name", "Effect", "Tempt", "Calm", "Say", "Seen"]) assert.ok(x.Flaw[k][f]);
    for (const [g, keys] of [["Like", D.LIKES], ["Hate", D.HATES], ["Relief", D.RELIEFS]]) { assert.deepEqual(Object.keys(x[g]).filter(k => k !== "Label").sort(), [...keys].sort()); }
    for (const k of D.TALK_SKILLS) assert.ok(x.Talk[k]);
    for (const k of D.VIGIL_KEYS) for (const f of ["Name", "Hint", "Told"]) assert.ok(x.Vigil[k][f]);
  }
  const a = { job: "protector", beast: "protector", proud: "caring", fever: "caring" };
  assert.deepEqual(D.finalists(a, "virtue").slice(0, 2).sort(), ["caring", "protector"]); assert.equal(D.finalists(a, "virtue").length, 4);
}
// 2. Contestarlo en la ventana: atrás, cambiar de finalista, y el jugador no ve su falencia.
{
  const Q = new V.TemperQuiz({ actorId: "a" }); Q.close = async () => {};
  assert.match(clean(await Q._renderHTML()), /Azaka is on watch/);
  Q.answer("protector"); Q.back(); assert.equal(Q.step, 0);
  for (const [i, q] of D.QUIZ.entries()) { const opts = V.quizOptions(q, Q.answers, { seed: Q.seed, actorId: "a" }); clean(Q.html()); assert.ok(opts.length >= 3, q.id); assert.equal(Q.step, i); Q.answer(opts[0][0]); }
  const mine = Q.html({ gm: false }), dm = Q.html({ gm: true }), flaw = T[`EXP.Temper.Flaw.${Q.answers.tell}.Name`], clue = T[`EXP.Temper.Flaw.${Q.answers.tell}.Seen`].slice(0, 20);
  assert.ok(dm.includes(flaw) && dm.includes(clue)); assert.ok(!mine.includes(`> ${flaw}<`) && !mine.includes(clue), "la falencia, en secreto"); clean(mine); clean(dm);
  const first = Q.answers.call; Q.swap("virtue"); assert.notEqual(Q.answers.call, first); for (let n = 0; n < 3; n++) Q.swap("virtue"); assert.equal(Q.answers.call, first, "entre sus cuatro");
  await Q.save(); assert.equal(t(ana).known, true); assert.equal(t(ana).virtue, first); assert.ok(messages.at(-1).whisper !== undefined);
  assert.ok(!V.sheetHTML("a", { gm: false }).includes(`> ${flaw}<`)); assert.ok(clean(V.sheetHTML("a", { gm: true })).includes(flaw)); assert.match(clean(V.temperSection()), new RegExp(flaw));
  await asPlayer(() => assert.rejects(M.saveQuiz("a", { virtue: "steady", flaw: "absent" }), /already done/)); await asPlayer(() => M.saveQuiz("b", { virtue: "steady", flaw: "absent", support: "a" })); assert.equal(t(bru).support, "a");
}
// 3. Cómo se mueve un día.
{
  const go = (v, o) => D && M.dayMove(v, o).value, ok = { nat: 12, success: true }, bad = { nat: 5, success: false };
  assert.equal(go(0, { rolls: [ok, ok, ok] }), 1, "lo de cada día, de uno en uno"); assert.equal(go(2, { rolls: [ok] }), 2); assert.equal(go(-2, { rolls: [bad, bad] }), -2); assert.equal(go(4, { rolls: [ok] }), 4, "no baja a quien ya está arriba");
  assert.equal(go(4, { rolls: [bad] }), 3); assert.equal(go(0, { rolls: [{ nat: 10, success: true, save: true }] }), 0, "superar una salvación no anima");
  assert.equal(go(0, { rolls: [{ nat: 1 }, { nat: 1 }] }), -2, "una pifia al día"); assert.equal(go(2, { rolls: [{ nat: 20 }] }), 4);
  assert.equal(go(0, { events: Array(6).fill({ key: "x", n: 1 }) }), 3, "tope del día"); assert.equal(go(0, { events: [{ key: "x", n: -1 }], extra: -3 }), -4, "la muerte va aparte");
  assert.equal(go(1, { events: Array(4).fill({ key: "x", n: 1 }), still: true }), 2, "sin viajar no pasa de +2"); assert.equal(go(4, { events: [{ key: "x", n: 1 }], still: true }), 4);
  assert.equal(go(1, { vigil: 2 }), 2); assert.equal(go(0, { events: [{ key: "x", n: 2 }], speed: .5 }), 1); assert.equal(go(0, { events: [{ key: "x", n: 2 }], speed: 1.5 }), 3);
  assert.equal(go(-1, { events: Array(3).fill({ key: "x", n: -1 }), floor: -2 }), -2); assert.equal(go(3, { events: Array(3).fill({ key: "x", n: 1 }), ceil: 4 }), 4);
  assert.deepEqual([1, 2, 4, 5, 11, 12, 15, 16, 18, 19, 20].map(n => M.crackOutcome(n)), ["worst", "deep", "deep", "flaw", "flaw", "half", "half", "steady", "steady", "rise", "virtue"]);
  assert.equal(go(-4, { unwind: true }), -3); assert.equal(go(-1, { unwind: true, vigil: 1 }), 1); assert.equal(go(2, { unwind: true }), 2); assert.equal(go(4, { unwind: true }), 4); assert.equal(M.crackOutcome(11, 9), "steady"); assert.equal(M.crackOutcome(10, 9), "flaw");
}
// 4. El amanecer: cada uno lo suyo; del fondo se cae de uno en uno; la media es el ánimo del grupo.
const day = (o = {}) => { setState({ inPlace: false, hexes: { allowed: 1, moved: 1, path: [] }, weather: { sky: "light", temp: "humid", event: null }, plan: { pace: "normal" }, encounters: [], camp: { resolved: true, results: {}, march: {}, choices: {}, vigil: null, consumption: {}, watches: [[], [], []], ...o.camp }, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== "camp")) }); return getState(); };
let today = 60;
const dawn = async (s, reasons = []) => { const r = await M.settleTemper(s, { reasons, rested: true }); setDay(++today); await M.temperMorning(r); return r; };
{
  await wipe(); setDay(today);
  await set(ana, { virtue: "protector", flaw: "absent", like: "clear", hate: "rush" }); await set(bru, { virtue: "steady", flaw: "hoarder", support: ciri.id });
  let r = await dawn(day({ weather: { sky: "clear", temp: "humid", event: null }, camp: { results: { a: { key: "hunt", total: 15, nat: 12, success: true }, c: { key: "hunt", total: 6, nat: 5, success: false } } } }));
  assert.deepEqual([ana, bru, ciri].map(a => t(a).value), [2, 0, -1]); assert.match(M.moveLine(r.people), /Azaka 0 → \+2, Ciri 0 → −1/); assert.match(M.reasonLabel(t(ana).last.reasons[1]), /Clear mornings/);
  assert.equal(Morale.moraleValue(), 0); for (const a of members) await set(a, { value: 5 }); assert.equal(Morale.moraleValue(), 3); assert.equal(Morale.moraleDie(), "1d6", "la media, para la orientación");
  for (const a of members) await set(a, { value: -4 });
  await set(eva, { value: 1 });
  r = await dawn(day(), ["lost"]);
  assert.deepEqual(members.map(a => t(a).value).sort(), [-4, -4, -4, -5, 0].sort()); assert.equal(members.filter(a => t(a).edge).length, 1, "uno al borde; los demás esperan"); assert.match(last(), /exp-temper-crack/);
  // No elige: al amanecer siguiente se quiebra solo, con un dado.
  dice.queue.push(9); r = await dawn(day()); const who = members.find(a => t(a).broken);
  assert.ok(who && t(who).revealed && t(who).flaw); assert.equal(r.breaker, who.id); assert.equal(who.effects.filter(e => e.flags["expedicion-chult"].temperFlaw).length, 1); clean(last()); assert.match(last(), /exp-temper-yield/);
  // Todo ese día sigue encima; nadie más se quiebra; al amanecer se le pasa y queda desahogado.
  for (const a of members) if (a !== who) await set(a, { value: -4 });
  r = await dawn(day(), ["lost"]); assert.equal(t(who).broken, null); assert.equal(t(who).value, 0); assert.equal(who.effects.length, 0);
  assert.equal(members.filter(a => t(a).edge).length, 0, "al día siguiente de un quiebre, nadie"); assert.ok(members.every(a => t(a).value >= -4));
  for (const a of members) if (a !== who) await set(a, { value: -4 });
  await dawn(day(), ["lost"]); assert.equal(members.filter(a => t(a).edge).length, 1, "pasado el respiro, el siguiente");
  for (const a of members) await set(a, { edge: false }); assert.equal(t(who).value, -1); await dawn(day(), ["lost", "hardship", "noRest"]); assert.equal(t(who).value, -2, "dos días sin bajar de −2");
}
// 5. Falencias: qué cambia cada una mientras dura.
const breakNow = async (a, flaw, n = 9) => { await wipe(); await set(a, { virtue: "steady", flaw, value: -5, edge: true }); dice.queue.push(n); await M.crack(a.id); };
{
  await breakNow(ana, "hoarder"); const normal = needsFor(bru, {}); assert.equal(needsFor(ana, {}).food, normal.food * 2); assert.equal(needsFor(ana, {}).water, normal.water * 2);
  day({ camp: { resolved: false, watches: [["a"], [], []] } }); await updateState({ phase: "camp" });
  await breakNow(ana, "absent"); assert.deepEqual(getState().camp.watches, [[], [], []]); await assert.rejects(Camp.setWatch("a", 1)); await Camp.autoAssignWatches(); assert.ok(!getState().camp.watches.flat().includes("a"));
  assert.ok(JSON.stringify(ana.effects[0].changes ?? ana.effects[0].system.changes).includes("system.skills.prc.roll.mode"));
  await breakNow(ana, "stubborn"); await set(ana, { choice: "hunt" }); await assert.rejects(Camp.setChoice("a", "forage"), /won't budge/); await Camp.setChoice("a", "hunt"); assert.equal(getState().camp.choices.a, "hunt");
  await breakNow(ana, "paranoid"); assert.ok(M.hasFlaw(ana, "paranoid")); rules({ temperSoft: true }); assert.ok(!M.hasFlaw(ana, "paranoid"), "suaves: sin efectos"); assert.equal(M.activeFlaw(ana, { rules: false }), "paranoid"); rules();
  // La peor: arrastra a los demás, pero a nadie hasta el fondo.
  await wipe(); await set(ana, { flaw: "jumpy", virtue: "steady", value: -5, edge: true }); await set(bru, { value: -4 }); dice.queue.push(1); await M.crack("a"); assert.equal(t(bru).value, -4); assert.equal(t(ciri).value, -1);
  const day0 = t(ana).broken.until; assert.equal(day0, today + 1, "de noche o en el campamento, hasta después del día siguiente");
  // Ceder, aguantarse y calmarlo.
  await breakNow(ana, "jumpy"); await M.yieldFlaw("a"); assert.equal(t(ana).broken, null); assert.equal(ana.system.attributes.inspiration, true); assert.equal(ana.effects.length, 0);
  await breakNow(ana, "jumpy"); ana.rollSavingThrow = async () => [{ total: 5 }]; const until = t(ana).broken.until; await M.holdFlaw("a"); assert.equal(t(ana).broken.until, until + 1); await assert.rejects(M.holdFlaw("a")); assert.ok(!V.temperActions(t(ana)).some(x => x[0] === "hold"));
  await M.calmFlaw("a"); assert.equal(t(ana).calmed, 1); await set(ana, { edge: true, value: -5 }); dice.queue.push(15); await M.crack("a"); assert.equal(t(ana).broken, null, "calmado una vez: con 15 se sobrepone"); assert.equal(t(ana).value, 0);
  await asPlayer(() => assert.rejects(M.crack("a", { force: true }), /about to break/)); await breakNow(bru, "absent"); await asPlayer(() => assert.rejects(M.calmFlaw("b"))); await wipe(); await set(ana, { virtue: "steady", flaw: "jumpy" }); dice.queue.push(20); await M.crack("a", { force: true }); assert.equal(t(ana).ready, true, "con 20, su virtud");
}
// 6. Pifia con la moral por los suelos: ahí mismo. Con desahogo, no.
{
  await wipe(); await set(ana, { flaw: "irritable", virtue: "steady", value: -3 }); dice.queue.push(7); await M.noteRoll("a", { nat: 1 }); await M.temperIdle(); assert.ok(t(ana).broken);
  await set(bru, { value: -4, flaw: "jumpy" }); await M.noteRoll("b", { nat: 1 }); await M.temperIdle(); assert.equal(t(bru).broken, null, "no el mismo día");
  await wipe(); await set(ana, { value: -3, easeUntil: today + 2 }); await M.noteRoll("a", { nat: 1 }); await M.temperIdle(); assert.equal(t(ana).broken, null);
  await wipe(); await set(bru, { support: "c" }); for (const f of hooks.updateActor ?? []) f(ciri, { system: { attributes: { hp: { value: 0 } } } }); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(t(bru).today.notes, [{ key: "support", n: -2 }]);
}
// 7. La virtud: una vez, vuelta a 0 y cinco días sin otra. Se conserva aunque baje la moral.
{
  await wipe(); await set(ana, { virtue: "protector", flaw: "absent", value: 4, like: "clear" });
  await dawn(day({ weather: { sky: "clear", temp: "humid", event: null } })); assert.ok(t(ana).ready); assert.match(clean(last()), /exp-temper-use/);
  await dawn(day(), ["lost", "hardship", "noRest"]); assert.equal(t(ana).value, 2); assert.ok(t(ana).ready, "no la pierde");
  await assert.rejects(M.useVirtue("a", { targetId: "b" })); bru.system.attributes.hp.value = 0; dialogs.answer = (o) => { clean(o.content); return o.buttons[0].callback(null, { form: { elements: { target: { value: "b" } } } }); };
  await press("exp-temper-use", { actor: "a" }); assert.equal(bru.system.attributes.hp.value, 1); assert.equal(t(ana).value, 0); assert.ok(!t(ana).ready); await assert.rejects(M.useVirtue("a"));
  await set(ana, { value: 4 }); await dawn(day({ weather: { sky: "clear", temp: "humid", event: null } }), ["omen"]); assert.equal(t(ana).value, 4, "cinco días sin pasar de +4");
  const use = async (a, virtue, targetId) => { await set(a, { virtue, flaw: "jumpy", ready: true, value: 5 }); return M.useVirtue(a.id, { targetId }); };
  await wipe(); await set(bru, { value: 4 }); await use(ana, "inspirer"); assert.equal(t(bru).value, 4); assert.equal(t(ciri).value, 1);
  bru.system.attributes.hp.value = 4; await use(ana, "caring", "b"); assert.equal(bru.system.attributes.hp.value, 14); assert.equal(Saves.saveSpec("leeches", bru).auto, "pass"); assert.notEqual(Saves.saveSpec("heat", bru)?.auto, "pass", "solo contra enfermedades");
  ana.system.attributes.exhaustion = 2; await use(ana, "tireless"); assert.equal(ana.system.attributes.exhaustion, 1); await Saves.addExhaustion(ana, 1, "heat"); assert.equal(ana.system.attributes.exhaustion, 1);
  day(); await updateState({ phase: "night" }); await assert.rejects(use(ana, "tracker"), /traveling or at camp/);
  await updateState({ phase: "camp", camp: { resolved: false } }); await use(ana, "tracker"); dice.queue.push(4, 3); const r = await Camp.rollActivity(ana, "hunt"); assert.ok(r.success && r.sure); assert.equal(r.food % 2, 0); assert.ok(r.food > 0);
}
// 8. Apretar los dientes: una vez al día entre todos, y solo si se puede pagar.
{
  await wipe(); setState({ phase: "camp", camp: { resolved: false, choices: { a: "hunt" }, results: { a: { key: "hunt", actorId: "a", total: 5, dc: 15, nat: 4, success: false } }, march: {}, watches: [[], [], []] } });
  ana.rollSkill = async () => [{ total: 25, dice: [{ faces: 20, total: 18 }] }]; await Camp.pushActivity("a"); const r = getState().camp.results.a; assert.ok(r.success && r.pushed && r.food > 0); assert.equal(t(ana).value, -2);
  await assert.rejects(Camp.pushActivity("a")); assert.match(M.pushBlocked(bru), /already gritted/); setDay(++today); assert.equal(M.pushBlocked(bru), ""); assert.equal(M.pushBlocked(ana), ""); await set(ana, { value: -3 }); assert.match(M.pushBlocked(ana), /doesn't have the morale/);
  await set(ana, { value: -1, easeUntil: today + 2 }); assert.ok(M.pushBlocked(ana), "con el desahogo no sale gratis");
  assert.equal(M.activityDie(ana), null); await set(ana, { value: 3 }); assert.equal(M.activityDie(ana), "1d4"); await set(ana, { value: -4 }); assert.equal(M.activityDie(ana), "-1d4");
}
// 9. La velada.
{
  await wipe(); setState({ phase: "camp", camp: { resolved: false, choices: {}, results: {}, watches: [[], [], []], vigil: null } }); await setReserve({ ...getReserve(), food: 5 });
  await assert.rejects(W.chooseVigil("tales")); await assert.rejects(W.chooseVigil("fallen")); await assert.rejects(W.chooseVigil("music")); assert.match(clean(V.vigilHTML(getState(), { open: true })), /No one carries an instrument/);
  await W.chooseVigil("dinner"); dice.queue.push(1); await W.runVigil(); assert.equal(getReserve().food, 0); assert.match(clean(last()), /another one tomorrow/); assert.match(clean(last()), /second helpings/);
  let r = await dawn(getState()); assert.ok(members.every(a => t(a).value === 1)); assert.equal(r.vigil, "dinner"); await updateState({ phase: "camp", camp: { resolved: false, vigil: null } }); await assert.rejects(W.chooseVigil("dinner"));
  await W.chooseVigil("dice"); dice.queue.push(3, 19, 4, 5, 6, 1); await W.runVigil(); r = await dawn(getState()); assert.equal(t(bru).value, 2, "hasta +2"); assert.equal(t(ana).value, 2);
  await updateState({ camp: { resolved: false, vigil: null } }); await W.chooseVigil("plan"); dice.queue.push(1); await W.runVigil(); await dawn(getState()); await dawn(day({ nav: { success: true } })); assert.equal(t(ana).value, 3);
  await dawn(day(), ["death"]); assert.equal(t(ana).value, 0); assert.ok(M.partyTemper().fallen); await updateState({ phase: "camp", camp: { resolved: false } }); await W.chooseVigil("fallen"); await W.runVigil(); await dawn(getState()); assert.ok(t(ana).value >= 2); assert.ok(!M.partyTemper().fallen);
  // 1.74.0: tras una velada, 1d4 noches hasta la siguiente; Contar historias espera igual.
  assert.equal(M.vigilRest(), 0); const camp = () => updateState({ phase: "camp", camp: { resolved: false, vigil: null, choices: {}, results: {} } });
  await camp(); await W.chooseVigil("praise"); dice.queue.push(3); await W.runVigil(); assert.match(clean(last()), /next evening by the fire: 3/); await dawn(getState());
  for (const left of [2, 1]) { assert.equal(M.vigilRest(), left); await camp(); assert.equal(Camp.canDo(ana, "tales"), false); await assert.rejects(Camp.setChoice(ana.id, "tales"), /have to wait|has to wait/); await assert.rejects(W.chooseVigil("dice")); assert.match(clean(V.vigilHTML(getState(), { open: true })), new RegExp(`next one: ${left}`)); await dawn(getState()); }
  assert.equal(M.vigilRest(), 0); assert.equal(Camp.canDo(ana, "tales"), true); await camp(); await W.chooseVigil("dice"); await W.chooseVigil(null);
  // Una historia que no sale no gasta la espera; sin la moral de cada uno no hay espera.
  await updateState({ camp: { vigil: { key: "tales" }, results: { [ana.id]: { key: "tales", success: false } } } }); await W.runVigil(); await dawn(getState()); assert.equal(M.vigilRest(), 0);
}
// 9b. Las salidas nuevas (1.72.0): hablarle, desahogarse, la velada que le va bien, las resoluciones y las virtudes nuevas.
{
  // Hablarle: una prueba, un intento; su apoyo no tira.
  const roll = (a, n) => { a.rollSkill = async () => [{ total: n }]; };
  day({ camp: { resolved: false } }); await updateState({ phase: "camp" });
  await breakNow(ana, "sleepless"); const keys = JSON.stringify(ana.effects[0].changes ?? ana.effects[0].system.changes); for (const k of ["concentration", "ath", "acr"]) assert.ok(keys.includes(k), k);
  await set(ana, { support: "c" }); roll(bru, 5); assert.match(last(), /exp-temper-talk/); assert.equal(await M.talkFlaw("a", "b", "ins"), false); assert.ok(t(ana).broken.talked); clean(last()); await assert.rejects(M.talkFlaw("a", "b"), /already talked/);
  await assert.rejects((async () => (await imp("socket")).asGM("temperTalk", { actorId: "a", helperId: "a", total: 30 }))());
  assert.equal(await M.talkFlaw("a", "c"), true, "su apoyo, sin tirar"); assert.equal(t(ana).broken, null); assert.equal(t(ana).calmed, 1); assert.equal(ana.effects.length, 0); clean(last());
  await breakNow(ana, "aloof"); roll(bru, 13); dialogs.answer = (o) => { clean(o.content); return o.buttons[0].callback(null, { form: { elements: { helper: { value: "b" }, skill: { value: "per" } } } }); }; await press("exp-temper-talk", { actor: "a" }); assert.equal(t(ana).broken, null);
  // Resoluciones.
  await breakNow(ana, "shaky", 3); assert.equal(t(ana).broken.until, today + 2, "se encierra: un día más"); assert.match(clean(last()), /one more day/);
  await breakNow(ana, "shaky", 13); assert.equal(t(ana).broken.dc, 10); assert.match(clean(last()), /DC 10/); assert.ok(V.temperActions(t(ana)).some(x => /10/.test(x[2]))); ana.rollSavingThrow = async () => [{ total: 10 }]; assert.equal(await M.holdFlaw("a"), true);
  await wipe(); await set(ana, { flaw: "shaky", virtue: "steady", value: -5, edge: true }); await set(bru, { value: -4 }); await set(ciri, { value: 1 }); dice.queue.push(19); await M.crack("a"); assert.equal(t(ana).value, 2); assert.equal(t(bru).value, -3); assert.equal(t(ciri).value, 1); clean(last());
  // Desahogarse: cada cuatro noches, y Testarudo también puede.
  await wipe(); await set(ana, { value: -4, relief: "wash", flaw: "stubborn", virtue: "steady", choice: "hunt" }); assert.ok(Camp.availableActivities(Camp.campContext()).includes("unwind")); await Camp.setChoice("a", "unwind");
  const night = () => day({ camp: { choices: { a: "unwind" } } }); await dawn(night()); assert.equal(t(ana).value, -3); assert.equal(t(ana).choice, "hunt"); assert.ok(!M.canUnwind(ana)); await updateState({ phase: "camp", camp: { resolved: false } }); await assert.rejects(Camp.setChoice("a", "unwind"), /three nights/);
  setDay(today += 3); assert.ok(M.canUnwind(ana)); await breakNow(ana, "homesick", 3); await set(ana, { relief: "wash" }); await dawn(night()); assert.equal(t(ana).broken, null, "aunque le quedaran días"); assert.equal(t(ana).calmed, 1); assert.match(clean(last()), /crocodiles/);
  await wipe(); await set(ana, { value: -5, edge: true, flaw: "absent", virtue: "steady" }); dice.queue.push(16); const e = await dawn(night()); assert.ok(e.eased); assert.match(clean(messages.at(-1).content), /pulls through/); assert.equal(t(ana).value, 0);
  // La velada que le va bien, y «Hablar claro» para cualquiera.
  await breakNow(ana, "homesick", 3); await dawn(day({ camp: { vigil: { key: "music", done: true } } })); assert.equal(t(ana).broken, null); setDay(++today);
  await breakNow(ana, "irritable", 3); await dawn(day({ camp: { vigil: { key: "music", done: true } } })); assert.ok(t(ana).broken); await set(bru, { value: -3 }); await dawn(day({ camp: { vigil: { key: "truths", done: true } } })); assert.equal(t(ana).broken, null); assert.equal(t(bru).value, -1);
  await wipe(); await set(ana, { value: -2 }); await dawn(day({ camp: { vigil: { key: "praise", done: true } } })); assert.equal(t(ana).value, 0); assert.equal(t(bru).value, 1); await wipe(); await dawn(day({ camp: { vigil: { key: "praise", done: true } } })); assert.equal(t(ana).value, 1, "si todos van igual, nadie sube de más");
  await wipe(); await updateState({ phase: "camp", camp: { resolved: false, vigil: null } }); await assert.rejects(W.chooseVigil("truths"), /−3 or lower/); await set(ana, { value: -3 }); await W.chooseVigil("truths");
  // Huraño no ayuda en la marcha.
  const { navHelper } = await imp("day"), plan = { navigator: "b", roles: { a: "help" } }; ana.system.skills.sur = { total: 6, value: 1, mod: 4 }; await wipe(); const helps = navHelper(plan); await breakNow(ana, "aloof"); assert.equal(helps?.actor.id, "a"); assert.equal(navHelper(plan), null);
  // Virtudes nuevas.
  const use = async (a, virtue) => { await set(a, { virtue, flaw: "jumpy", ready: true, value: 5 }); return M.useVirtue(a.id, {}); };
  await wipe(); await assert.rejects(use(ana, "survivor"), /0 HP/); ana.system.attributes.hp.value = 0; await use(ana, "survivor"); assert.equal(ana.system.attributes.hp.value, 1);
  await wipe(); await use(ana, "watchful"); assert.ok(members.every(a => a.effects.filter(x => x.flags["expedicion-chult"].temperBoon).length === 1)); assert.ok(members.every(M.flawEffectOk)); await M.tidyFlawEffects(); assert.equal(bru.effects.length, 1); await dawn(day()); assert.ok(members.every(a => !a.effects.length), "hasta el amanecer");
  await breakNow(bru, "jumpy"); bru.statuses.add("frightened"); bru.toggleStatusEffect = async () => bru.statuses.delete("frightened"); await set(ciri, { value: 4 }); await use(ana, "joker"); assert.equal(t(bru).broken, null); assert.ok(!bru.statuses.has("frightened")); assert.equal(bru.effects.length, 0); assert.equal(t(ciri).value, 4); assert.equal(t(eva).value, 1); assert.equal(t(ana).value, 0);
  await use(ana, "scholar"); assert.ok(!t(ana).ready);
  // 1.73.0: Voz de mando deja la casilla de 1d6 (y no borra la de Ojo avizor); Temerario, la ventaja de la primera ronda; Arrebato devuelve la acción de Midi.
  const boons = (a) => a.effects.map(e => e.flags["expedicion-chult"].temperBoonKey).filter(Boolean).sort(), fxKeys = (a) => JSON.stringify(a.effects.map(e => e.changes ?? e.system.changes));
  await wipe(); await use(ana, "watchful"); await use(ana, "inspirer"); assert.deepEqual(boons(ana), ["watchful"], "quien la da no la recibe"); assert.deepEqual(boons(bru), ["inspirer", "watchful"]); assert.match(fxKeys(bru), /automated-conditions-5e\.d20\.bonus.*bonus=1d6; optin; usesCount=1; name=Voice of command/);
  await use(ciri, "inspirer"); assert.deepEqual(boons(bru), ["inspirer", "watchful"], "una sola a la vez"); await dawn(day()); assert.ok(members.every(a => !a.effects.length));
  await breakNow(ana, "reckless"); assert.match(fxKeys(ana), /automated-conditions-5e\.grants\.attack\.advantage.*combat\?\.round === 1/);
  const mods = game.modules.get; ana.flags["midi-qol"] = { actions: { action: true } }; await wipe(); await use(ana, "daring"); assert.equal(ana.flags["midi-qol"].actions.action, true, "sin Midi no se toca"); game.modules.get = (id) => (id === "midi-qol" ? { active: true } : mods(id)); await use(ana, "daring"); assert.equal(ana.flags["midi-qol"].actions.action, false); game.modules.get = mods; delete ana.flags["midi-qol"];
  // Sangre fría: la tirada que se elige pasa a 15. Las de la expedición, solas.
  const Cool = await imp("cool-head"), pick = (id) => { dialogs.answer = (o) => { clean(o.content); return o.buttons[0].callback(null, { form: { elements: { target: { value: id } } } }); }; }, d20 = (n, total) => [{ total, dice: [{ faces: 20, total: n }] }], ready = () => set(ana, { virtue: "steady", flaw: "jumpy", ready: true, value: 5 }), msgs = game.messages;
  await wipe(); setState({ phase: "camp", camp: { resolved: false, choices: { a: "hunt" }, results: { a: { key: "hunt", actorId: "a", total: 3, dc: 13, nat: 1, success: false } }, march: {}, watches: [[], [], []] } }); await ready();
  game.messages = [{ id: "z", timestamp: 0, speaker: { actor: "a" }, rolls: d20(3, 8) }, { id: "v", timestamp: Date.now(), speaker: { actor: "a" }, rolls: d20(18, 25) }, { id: "s", timestamp: Date.now(), speaker: { actor: "a" }, blind: true, rolls: d20(2, 5) }, { id: "o", timestamp: Date.now(), speaker: { actor: "b" }, rolls: d20(2, 5) }, { id: "m", timestamp: Date.now(), speaker: { actor: "a" }, flavor: "<b>Longsword</b> - Attack", rolls: d20(4, 11) },
    { id: "c", flags: { "expedicion-chult": { saves: [{ actorId: "a", kind: "heat", rolled: true, base: 6, nat: 5, dc: 15, adds: [{ value: 1 }] }, { actorId: "a", kind: "heat", rolled: true, done: true, base: 6, nat: 5 }] } } }];
  const opts = Cool.coolRolls("a"); assert.deepEqual(opts.map(o => [o.id, o.total, o.now]), [["act-results", 3, 17], ["save-c-0", 7, 17], ["msg-m", 11, 22]], "ni viejas, ni secretas, ni ajenas, ni las que ya son mejores"); assert.match(opts[2].label, /^Longsword - Attack: rolled 4, total 11\. Becomes 22$/);
  pick("act-results"); dice.queue.push(14); await V.askVirtue("a"); const hunt = getState().camp.results.a; assert.ok(hunt.success && hunt.total === 17 && hunt.nat === 15 && hunt.food > 0, JSON.stringify(hunt)); assert.ok(!t(ana).ready); assert.match(clean(messages.map(m => m.content).join()), /the 1 becomes a 15/);
  await ready(); pick("msg-m"); await V.askVirtue("a"); assert.match(clean(last()), /Total: 22, was 11/); await ready(); pick("other"); await V.askVirtue("a"); assert.ok(!t(ana).ready); await assert.rejects(Cool.coolRoll("a", null)); game.messages = msgs;
  // Gustos nuevos: solo lo que se ve pasar.
  const facts = (o, why = []) => [...M.temperFacts(day(o), why, {})]; assert.ok(["games", "storm", "herbs"].every(k => facts({ weather: { sky: "storm", temp: "humid" }, camp: { vigil: { key: "dice", done: true }, shelter: { success: true }, results: { a: { key: "forage", hamundHerbs: [{ id: "x" }] } } } }).includes(k)));
  assert.ok(["fight", "swords"].every(k => facts({ encounters: [{ hit: true }] }).includes(k))); assert.ok(!facts({ encounters: [{ hit: true, avoided: true }] }).includes("fight")); assert.ok(["still", "bugs", "spent"].every(k => facts({ inPlace: true, weather: { sky: "light", event: "insects" } }, ["spent"]).includes(k)));
  // Repetir el test: el jugador puede si el DJ lo manda, conserva la moral y no pierde nada mientras tanto.
  await wipe(); await set(ana, { virtue: "steady", flaw: "absent", value: 2 }); await asPlayer(() => assert.rejects(M.saveQuiz("a", { virtue: "joker", flaw: "shaky" }))); await M.retakeTemper(["a"]); assert.equal(t(ana).virtue, "steady"); assert.ok(V.temperActions(t(ana)).some(x => x[0] === "quiz")); await asPlayer(() => M.saveQuiz("a", { virtue: "joker", flaw: "shaky", relief: "sing" })); assert.deepEqual([t(ana).virtue, t(ana).relief, t(ana).value, t(ana).retake], ["joker", "sing", 2, false]); await asPlayer(() => assert.rejects(M.saveQuiz("a", { virtue: "steady", flaw: "absent" })));
  assert.match(clean(V.temperSection()), /temperRetake/); await wipe();
}
// 10. El DJ y el resto: subir, bajar, dar la virtud, cambiar, reiniciar; y apagada, como siempre.
{
  await wipe(); await M.nudgeTemper(null, 1); assert.ok(members.every(a => t(a).value === 1)); await M.nudgeTemper("a", -1); assert.equal(t(ana).value, 0); await set(ana, { virtue: "steady", flaw: "jumpy" }); await M.grantVirtue("a"); assert.ok(t(ana).ready);
  for (const a of V.temperActions(t(ana), { gm: true })) assert.ok(a[2]); clean(V.temperSection()); clean(V.sheetHTML("a"));
  const { hudCardHTML } = await imp("hud"); const hud = clean(hudCardHTML()); assert.match(hud, /xh-temper is-jade is-calling/); user.isGM = false; const own = hudCardHTML(); user.isGM = true; assert.match(own, /data-temper-run="use"/); assert.match(own, /data-temper-run="quiz"/);
  assert.ok(!own.includes(T["EXP.Temper.Flaw.jumpy.Name"]));
  await breakNow(ana, "jumpy"); await M.resetTemper(); assert.equal(ana.effects.length, 0); assert.equal(t(ana).known, false); assert.equal(t(ana).broken, null);
  await set(ana, { value: 5 }); rules({ temper: false }); assert.equal(Morale.moraleValue(), 0); assert.equal(M.activityDie(ana), null); assert.equal(await M.settleTemper(day()), null); assert.equal(V.vigilHTML(getState(), { open: true }), ""); assert.deepEqual(V.temperPending({ gm: false }), []); assert.equal(M.pushBlocked(ana) !== "", true);
  rules(); assert.equal(t(ana).value, 5, "apagarla no borra nada");
}
// 11. Repaso: casos raros. Apagar la regla se lleva el efecto; el segundo DJ también manda; el día puede ir hacia atrás.
{
  const flag = (a) => a.effects.filter(e => e.flags["expedicion-chult"]?.temperFlaw), changed = async () => { for (const f of hooks.updateSetting ?? []) f({ key: "expedicion-chult.rules" }); await M.temperIdle(); }, roll = (e) => JSON.stringify(e.changes ?? e.system.changes);
  day({ camp: { resolved: false } }); await updateState({ phase: "travel" }); await breakNow(ana, "jumpy"); assert.equal(flag(ana).length, 1); assert.match(roll(flag(ana)[0]), /init/);
  rules({ temperSoft: true }); await changed(); assert.equal(roll(flag(ana)[0]), "[]", "suaves: sin desventajas"); rules({ temper: false }); await changed(); assert.equal(flag(ana).length, 0, "apagada: sin efecto"); rules(); await changed(); assert.match(roll(flag(ana)[0]), /init/, "encendida: vuelve");
  // Cuánto le dura, bien dicho.
  assert.match(V.stateText(t(ana)), /Until next dawn/); await updateState({ phase: "night" }); await breakNow(ana, "jumpy"); assert.match(last(), /Passes in 2 dawns/); assert.match(V.stateText(t(ana)), /Passes in 2 dawns/); await updateState({ phase: "travel" });
  // Repetir el test: con la falencia encima cambia el efecto; sin ella, la nueva vuelve a ser secreta; y solo guarda respuestas que existen.
  await breakNow(ana, "jumpy"); await M.saveQuiz("a", { virtue: "daring", flaw: "irritable", answers: { job: "protector", left: "<b>", nope: "x" } }); assert.equal(flag(ana)[0].flags["expedicion-chult"].temperFlaw, "irritable"); assert.ok(t(ana).revealed); assert.deepEqual(t(ana).answers, { job: "protector" });
  await M.calmFlaw("a"); await M.saveQuiz("a", { virtue: "daring", flaw: "irritable" }); assert.ok(t(ana).revealed, "la misma ya la conoce"); await M.saveQuiz("a", { virtue: "daring", flaw: "absent" }); assert.ok(!t(ana).revealed, "la nueva, en secreto");
  // Un DJ que no es el activo.
  const gm2 = { id: "g2", isGM: true, active: true }, byId = game.users.get; game.users.get = (id) => (id === "g2" ? gm2 : byId(id)); const as2 = async (fn) => { const emit = game.socket.emit; game.socket.emit = (_c, m) => setTimeout(async () => { if (m.reply) { game.user = gm2; return hear(m); } game.user = user; try { await hear(m); } finally { game.user = gm2; } }, 0); game.user = gm2; try { return await fn(); } finally { game.user = user; game.socket.emit = emit; } };
  await wipe(); await as2(() => M.nudgeTemper("a", 2)); assert.equal(t(ana).value, 2); await as2(() => M.editTemper("a", { like: "fresh" })); assert.equal(t(ana).like, "fresh"); await as2(() => M.resetTemper()); assert.equal(t(ana).value, 0); game.users.get = byId;
  await asPlayer(() => assert.throws(() => M.nudgeTemper("a", 1))); await asPlayer(() => assert.rejects((async () => (await imp("socket")).asGM("temperGM", { op: "nudge", actorId: "a", n: 5 }))())); assert.equal(t(ana).value, 0);
  // Volver atrás en el calendario no deja nada atascado.
  await wipe(); await set(ana, { flaw: "jumpy", virtue: "steady", value: -5, edge: true }); dice.queue.push(9); await M.crack("a"); await M.calmFlaw("a"); setDay(3); await set(ana, { value: -2, restUntil: 900, easeUntil: 900 }); await M.settleTemper(day(), { reasons: ["lost", "hardship", "noRest"], rested: true }); assert.equal(t(ana).value, -5); assert.ok(t(ana).edge); setDay(today);
  // Sin avanzar no hay plan cumplido ni se pasa de +2; los muertos no cuentan.
  await wipe(); await set(ana, { value: 1, like: "clear" }); await (await imp("journey")).updateJourney({ temper: { party: { plan: today } } }); await M.settleTemper(day({ hexes: { allowed: 1, moved: 0, path: [] }, weather: { sky: "clear", temp: "humid", event: null } }), { reasons: ["omen", "guide"], rested: true }); assert.equal(t(ana).value, 2); assert.ok(!t(ana).last.reasons.some(r => r.key === "planOk"));
  ciri.statuses.add("dead"); assert.ok(!M.travellers().includes(ciri)); ciri.statuses.delete("dead");
  // «Hijo de la selva» se gasta también si se usa al apretar los dientes.
  await wipe(); setState({ phase: "camp", camp: { resolved: false, choices: { a: "hunt" }, sure: { a: true }, results: { a: { key: "hunt", actorId: "a", total: 5, dc: 15, nat: 4, success: false } }, march: {}, watches: [[], [], []] } }); await Camp.pushActivity("a"); assert.ok(getState().camp.results.a.sure); assert.ok(!getState().camp.sure.a);
  // Cerrar el cuadro de la tirada no cuenta como fallo.
  await wipe(); setState({ phase: "camp", camp: { resolved: false, choices: { a: "hunt" }, results: {}, march: {}, watches: [[], [], []] } }); ana.isOwner = true; ana.rollSkill = async () => []; assert.equal(await Camp.rollMine("a"), null); assert.ok(!getState().camp.results.a);
  await assert.rejects((await imp("navigation")).rollNavigation({ navigator: ana, zone: "jungle", secret: false }), /closed without rolling/);
  // El test va a quien lleva al personaje, no a otro que también pueda abrirlo.
  const sent = [], everyone = { id: "p1", active: true, isGM: false, character: null }, owner = { id: "p2", active: true, isGM: false, character: { id: "a" } }, users = game.users.contents, emit = game.socket.emit; game.users.contents = [everyone, owner]; game.socket.emit = (_c, m) => sent.push(m.to); assert.deepEqual(V.sendQuiz(["a"]), []); assert.deepEqual(sent, ["p2"]); game.users.contents = users; game.socket.emit = emit;
  assert.notEqual(V.quizWindow("a"), V.quizWindow("b"), "dos tests a la vez, dos ventanas");
}
assert.ok(partyActor);
console.log("TEMPER_OK");
