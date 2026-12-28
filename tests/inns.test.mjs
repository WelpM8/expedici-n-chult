/** 1.76.0 y 1.77.0: las posadas de Puerto Nyanzaru. Lee el diario de la mesa (aquí, uno inventado), cobra justo, pasa noches y para cuando toca. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, here, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const I = await imp("data/inns"), J = await imp("inn-journal"), S = await imp("stay"), V = await imp("apps/stay-view"), M = await imp("temper"), Day = await imp("day"), Saves = await imp("saves");
const { replaceJourney, readJourney, updateJourney } = await imp("journey"), { getState } = await imp("state"), { purseCp } = await imp("feats"), { mealToday } = await imp("meals"), { phaseActions, hudActions } = await imp("phase-actions");
const { USE_ID } = await imp("inn-items"); const { hudCardHTML } = await imp("hud"), { initSocket } = await imp("socket"), { setDiseaseStage, diseasesOf } = await imp("diseases"), { getDay } = await imp("toa");
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.system.attributes.hp = { value: 20, max: 20 }; a.system.currency = { gp: 5, sp: 0, cp: 0, ep: 0, pp: 0 }; a.rested = 0; a.longRest = async () => { a.rested++; a.system.attributes.exhaustion = Math.max(0, a.system.attributes.exhaustion - 1); }; }
const [ana, bru, ciri, dren, mula] = members;
game.socket = { emit() {}, on() {} }; game.users[Symbol.iterator] = () => [user][Symbol.iterator](); ui.notifications.error = (m) => { throw new Error(m); }; Saves.initSaves?.(); M.initTemper(); S.initStay(); V.initStayView();

// Un diario de mentira, con la forma de los de verdad: tablas con el precio en la segunda columna.
const table = (title, rows) => `<h2>${title}</h2><table><tbody>${rows.map(r => `<tr>${r.map(c => `<td><p>${c}</p></td>`).join("")}</tr>`).join("")}</tbody></table>`;
const journals = [
  { name: "El Lagarto Atronador", uuid: "JournalEntry.l", pages: [{ text: { content:
    table("Alojamiento", [["Tipo", "Precio"], ["Cama en dormitorio compartido (sin comidas)", "4 pp"], ["Cama en dormitorio compartido (comidas incluidas)", "9 pp"], ["Habitación (sin comidas)", "7 pp"], ["Habitación (comidas incluidas)", "1 po, 2 pp"]])
    + table("Bebidas", [["@UUID[Item.tej]{Tej de prueba}", "4 pc"], ["Whisky de prueba, botella", "4 po"], ["Cosa sin nombre", "1 pp"], ["Agua del pozo", "Gratis"]]) + table("Cócteles", [["Marea Mansa", "8 pp"], ["Algo de Immilmar", "2 po"]])
    + table("Comida", [["Desayuno abundante", "5 pp"], ["Estofado de prueba", "3 pp"], ["Ración para llevar", "5 pp"], ["Puro de prueba", "1 pp"], ["Pipa de madera", "1 pp"], ["Juego de dados", "1 pp"], ["Jarra del Lagarto", "3 pp"]])
    + table("Rumores", [["1", "Falta un barril. <strong>(Falso: está en la bodega.)</strong>"], ["2", "Alguien canta de noche. <strong>(Verdad.)</strong>"]]) } }] },
  { name: "Casa de Reposo de Kaya", uuid: "JournalEntry.k", pages: [{ text: { content:
    table("Alojamiento", [["Habitación (sin comidas)", "1 po"], ["Habitación (comidas incluidas)", "1 po, 6 pp"]]) + table("Servicios", [["Masaje con piedras volcánicas", "7 pp"], ["Masaje de pies", "4 pp"], ["Corte de cabello", "3 pp"], ["Té de la tarde", "5 pp"], ["Parche", "5 pp"]]) } }] }
];
game.actors[Symbol.iterator] = () => members[Symbol.iterator](); const diary = { pages: [], getFlag: (_m, k) => k === "diary", createEmbeddedDocuments: async (_t, d) => { diary.pages.push(...d); return d; } }; journals.find = (f) => [...journals, diary].find(x => (x === diary ? f(x) : false)); journals.getName = () => diary;
game.journal = journals; game.messages = Object.assign([], { get: () => null, contents: [] });
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; }, last = () => messages.at(-1)?.content ?? "";
const press = async (action, data = {}) => { for (const f of hooks["expedicion-chult.cardAction"] ?? []) await f(action, { id: "m" }, { dataset: data }); };
const wipe = async ({ gold = 200, day = 50 } = {}) => {
  await replaceJourney({}); setDay(day); setState({ plan: {} }); settings.set("expedicion-chult.saves", null); partyActor.system.currency = { gp: gold, sp: 0, cp: 0, ep: 0, pp: 0 };
  for (const a of members) { a.effects.length = 0; a.items.length = 0; a.system.attributes.exhaustion = 0; a.rested = 0; a.flags["expedicion-chult"] = {}; a.system.currency = { gp: 5, sp: 0, cp: 0, ep: 0, pp: 0 }; }
  J.forgetBooks(); messages.length = 0;
};
const spent = (fn, who = partyActor) => { const b = purseCp(who); return Promise.resolve(fn()).then(r => [b - purseCp(who), r]); };

// 1. El diario: precios, cuartos, carta, efectos y rumores con su verdad aparte.
{
  await wipe();
  const b = J.innBook("lizard");
  assert.ok(b.found); assert.deepEqual(b.rooms.dorm, { bed: 40, full: 90 }); assert.deepEqual(b.rooms.room, { bed: 70, full: 120 }); assert.deepEqual(b.rooms.suite, { bed: 90, full: 140 }, "lo que el diario no dice, de la lista");
  assert.deepEqual(b.rumors[0], { text: "Falta un barril.", truth: "Falso: está en la bodega." });
  const by = Object.fromEntries(b.menu.map(m => [m.name, m]));
  assert.equal(by["Tej de prueba"].cp, 4); assert.equal(by["Tej de prueba"].uuid, "Item.tej"); assert.equal(by["Agua del pozo"].cp, 0); assert.equal(by["Agua del pozo"].fare.key, "water"); assert.equal(by["Cosa sin nombre"].fare, null);
  assert.equal(by["Marea Mansa"].fare.key, "cocktail"); assert.equal(by["Algo de Immilmar"].fare.key, "mule"); assert.deepEqual([by["Whisky de prueba, botella"].fare.pour, by["Whisky de prueba, botella"].fare.carry.uses], ["whiskey", 6]); assert.equal(by["Desayuno abundante"].fare.key, "hearty"); assert.equal(by["Ración para llevar"].fare.key, "rations");
  game.journal = []; J.forgetBooks();
  for (const k of I.INN_KEYS) { const p = J.innBook(k); assert.ok(!p.found && p.menu.length > 5); for (const l of p.menu) { assert.ok(l.fare, l.name); clean(l.name + S.fareText(l.fare)); } }
  game.journal = journals; J.forgetBooks();
}
{
  const r = J.readInn([table("Rumores", [["1", "Hay un túnel (dicen). (Desconocido)"], ["2", "Algo pasa (o no)."]])], "kaya").rumors;
  assert.deepEqual(r, [{ text: "Hay un túnel (dicen).", truth: "Desconocido" }, { text: "Algo pasa (o no).", truth: "" }], "sin negrita también se separa");
}
// 2. Todo lo de la carta hace algo y tiene su historia, en los dos idiomas; y nada de más en los textos.
{
  const all = [...Object.values(I.FARE), I.COCKTAIL];
  for (const l of ["es", "en"]) {
    const x = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Inn;
    assert.deepEqual(Object.keys(x.Fare).sort(), all.map(f => f.key).sort()); for (const f of all) assert.ok(x.Fare[f.key].Name && x.Fare[f.key].Lore.length > 40, `${l} ${f.key}`);
    assert.equal(new Set(all.map(f => x.Fare[f.key].Lore)).size, all.length); assert.deepEqual(Object.keys(x.Stat).sort(), [...I.STATS].sort());
    for (const k of I.INN_KEYS) assert.equal(Object.keys(x.Night[k]).length, I.NIGHT_TALES);
  }
  for (const f of all) { for (const k of [null, ...I.INN_KEYS]) { const t = clean(S.fareText(f, k)); assert.ok(t.length > 5 && !t.includes("Inn."), f.key); } for (const [stat] of [...(f.up ?? []), ...(f.flip ?? []).flat()]) assert.ok(I.STATS.includes(stat), `${f.key} ${stat}`); }
  assert.match(S.fareText(I.FARE.coffee, "lizard"), /\+1 to Perception for 1 hour/); assert.match(S.fareText(I.FARE.coffee, "kaya"), /for 4 hours/); assert.match(S.fareText(I.FARE.hearty, "kaya"), /1d4 \+ 2/); assert.match(S.fareText(I.FARE.mule, "kaya"), /\+2 to Athletics, −2 to Acrobatics/);
}

// 3. Entrar, la cuenta y las noches.
{
  await wipe();
  assert.equal(S.innState(), "", "en la selva no hay posada");
  // El mapa de la ciudad vale tanto como estar en su hexágono.
  globalThis.canvas = { scene: { id: "city", name: "Puerto Nyanzaru" } }; assert.equal(S.innState(), "near"); assert.ok(S.isPortScene()); canvas.scene.name = "Cripta"; assert.equal(S.innState(), "");
  const was = { ...here }; Object.assign(here, { i: 45, j: 63 }); assert.equal(S.innState(), "near");
  await S.openStay(); assert.equal(S.innState(), "in"); clean(last());
  for (const a of [ana, bru, ciri, dren]) assert.equal(S.guestOf(a).inn, "lizard");
  const animal = S.guestOf(mula).inn === "stable";
  await S.chooseRoom(ana.id, { inn: "kaya", room: "room" }); await S.chooseRoom(bru.id, { board: false }); await S.chooseRoom(dren.id, { inn: "" });
  await S.chooseRoom(mula.id, animal ? { board: true } : { inn: "stable", room: "herbivore" });
  await assert.rejects(() => S.chooseRoom(ana.id, { inn: "kaya", room: "suite" }));
  const night = 220 + 40 + 90 + 110; assert.equal(S.nightTotal(), night, "la comida de Kaya, al doble; el cuarto, no");
  await S.setInnPrice("kaya", 1); assert.equal(S.nightTotal(), night - 60); await S.setInnPrice("kaya", 7); assert.equal(S.priceOfInn("kaya"), 1); await S.setInnPrice("kaya", 2);
  ciri.system.attributes.exhaustion = 3; ana.system.attributes.exhaustion = 0; ana.items.push({ id: "cl", type: "class", system: { hd: { spent: 4 } } }); bru.items.push({ id: "cl", type: "class", system: { hd: { spent: 4 } } });
  await ana.update({ "flags.expedicion-chult.daysUnfed": 2 });
  const reserve = structuredClone(partyActor.flags["expedicion-chult"].reserve), news = []; const listen = (d, o) => news.push([d, o.passing]); Hooks.on("expedicion-chult.newDay", listen);
  const [paid, r] = await spent(() => S.passNights(3));
  assert.equal(paid, night * 3, "cobra justo"); assert.equal(r.nights, 3); assert.equal(r.stop, null); assert.equal(getDay(), 53); assert.equal(ana.rested, 3); assert.equal(dren.rested, 0, "quien no se aloja no descansa allí");
  assert.equal(ciri.system.attributes.exhaustion, 0); assert.equal(ana.flags["expedicion-chult"].daysUnfed, 0); assert.equal(ana.items[0].system.hd.spent, 0); assert.equal(bru.items[0].system.hd.spent, 4, "solo los cuartos con baño");
  assert.deepEqual(partyActor.flags["expedicion-chult"].reserve, { ...reserve, food: reserve.food - 3, foodLb: (reserve.food - 3) * 2 }, "de la reserva, solo lo que cena quien no paga la comida"); await partyActor.setFlag("expedicion-chult", "reserve", reserve);
  assert.equal(r.rested.find(x => x.actor === ciri).text, "exhaustion 3 → 0."); assert.match(diary.pages.at(-1).name, /50–52/); clean(diary.pages.at(-1).text.content); assert.equal(getState().encounters?.length ?? 0, 0);
  assert.deepEqual(news.map(x => x[1]), [true, true, false], "solo la última noche avisa del día nuevo"); assert.deepEqual([S.getStay().nights, S.getStay().spent], [3, night * 3]);
  // Rumores: los dos que hay, sin repetir; la verdad, solo en susurro.
  assert.equal(readJourney().rumors.lizard.length, 2);
  const told = messages.filter(m => m.flags["expedicion-chult"].kind === "innRumor"); assert.equal(told.length, 2); assert.ok(told.every(m => /Falso|Verdad/.test(m.content)));
  await press("exp-inn-tell", { inn: "lizard", i: 0 }); assert.match(last(), /Falta un barril/); assert.doesNotMatch(last(), /Falso/);
  for (const m of messages) clean(m.content);
  // Cierra sola al empezar el día.
  for (const step of Day.BEFORE_DAY) await step(); assert.equal(S.getStay(), null); clean(last());
  Object.assign(here, was);
}
// 4. Sin dinero no se cobra a medias, y se dice quién no llega.
{
  await wipe({ gold: 6 }); await S.openStay(); const night = S.nightTotal(), can = Math.floor(600 / night);
  const [paid, r] = await spent(() => S.passNights(10)); assert.equal(r.nights, can); assert.equal(r.stop, "money"); assert.equal(paid, can * night); assert.equal(getDay(), 50 + can); assert.ok(messages.some(m => /The money ran out: Party/.test(m.content))); await assert.rejects(() => S.passNights(1), /Party/);
  await wipe(); await S.openStay(); await S.setPayer("each"); await S.chooseRoom(ana.id, { inn: "kaya", room: "room" });
  const p = S.preview(4); assert.ok(p.short.includes(ana.name)); const [own] = await spent(() => S.passNights(1), ana); assert.equal(own, 220);
}
// 5. Heridas graves: para cada mañana, salvo que digan que no. El guía, al acabarse lo pagado.
{
  await wipe(); await S.openStay(); await ana.createEmbeddedDocuments("ActiveEffect", [{ name: "x", flags: { "heridas-graves": { wound: { type: "grievous" } } } }]);
  let r = await S.passNights(4); assert.equal(r.nights, 1); assert.equal(r.stop, "wounds"); assert.ok(messages.some(m => /exp-inn-clinic/.test(m.content)));
  r = await S.passNights(4, { ignoreWounds: true }); assert.equal(r.nights, 4);
  assert.equal((await S.passNights(1)).stop, null, "si era la última noche, no se para");
  await wipe(); await updateJourney({ guide: { id: "azaka", since: 48, paidUntil: 51 } }); await S.openStay();
  r = await S.passNights(6); assert.equal(r.stop, "guide"); assert.equal(getDay(), 52);
}
// 5b. Un enfermo: la tarjeta de su salvación, y se paran esa mañana. Su cansancio no se cura durmiendo ni con el masaje.
{
  await wipe(); await S.openStay(); await setDiseaseStage(ana, "shivering", 1); assert.ok(diseasesOf(ana).length);
  const r = await S.passNights(5); assert.deepEqual([r.nights, r.stop, getDay()], [1, "sick", 51]); assert.ok(messages.some(m => m.flags["expedicion-chult"].saves?.some(x => x.actorId === ana.id)));
}
// 6. La moral: sube hasta el tope de cada sitio, una vez al día, y no regala virtudes.
{
  await wipe(); settings.set("expedicion-chult.temperPace", "normal");
  for (const a of [ana, bru, ciri]) await M.editTemper(a.id, { virtue: "brave", flaw: "fearful", value: -2 });
  await S.openStay(); await S.chooseRoom(ana.id, { inn: "kaya", room: "room" }); await S.chooseRoom(ciri.id, { inn: "" });
  const at = () => [ana, bru, ciri].map(a => M.temperOf(a).value), before = at();
  assert.ok(M.temperOn()); { assert.deepEqual(before, [-2, -2, -2]); await S.passNights(8); assert.deepEqual(at(), [0, 1, -2]); }
}
// 7. La carta: se cobra, hace lo suyo una vez al día por clase, y repetir no suma.
{
  await wipe({ gold: 500 }); await S.openStay(); const line = (inn, name) => J.innBook(inn).menu.find(m => m.name.startsWith(name)).id, fx = (a) => a.effects.map(e => [e.changes.map(c => `${c.key.split(".").slice(1, 3).join(".")}${c.value}`).join(), e.duration.seconds / 3600]);
  let [paid] = await spent(() => S.order(ana.id, line("lizard", "Desayuno"))); assert.equal(paid, 50); assert.equal(mealToday(ana.id).id, "inn-hearty"); assert.match(clean(last()), /xi-lore/); assert.equal(S.getStay().spent, 50);
  await S.order(ana.id, line("kaya", "Té de la tarde")); assert.equal(ana.effects.length, 0, "un plato al día"); assert.match(last(), /nothing more/); await assert.rejects(() => S.order(ana.id, "lizard:999"));
  await S.order(dren.id, line("lizard", "Estofado")); assert.equal(mealToday(dren.id).id, "inn-meal"); await S.order(dren.id, line("kaya", "Té de la tarde")); assert.deepEqual(fx(dren), [["attributes.concentration1,skills.his1", 4]], "el pan o el plato del día no gastan el efecto");
  // Kaya, al doble; con su parche, un 10 % menos. En el Lagarto, con su jarra, la bebida a mitad.
  const cost = (inn, name, a = null) => S.lineCost(J.innBook(inn).menu.find(m => m.name.startsWith(name)), a);
  assert.deepEqual([cost("kaya", "Corte"), cost("lizard", "Tej"), cost("lizard", "Agua")], [60, 4, 0]);
  await S.order(ana.id, line("kaya", "Parche")); await S.order(ana.id, line("lizard", "Jarra del")); assert.deepEqual([cost("kaya", "Corte", ana), cost("kaya", "Corte", bru), cost("lizard", "Tej", ana), cost("lizard", "Desayuno", ana)], [54, 60, 2, 50]);
  // Tratamientos: cada uno, una vez al día. El de piedras, cada dos, y no toca el cansancio de una enfermedad.
  ana.system.attributes.exhaustion = 2; await S.order(ana.id, line("kaya", "Masaje con")); assert.equal(ana.system.attributes.exhaustion, 1);
  const kept = purseCp(partyActor); await assert.rejects(() => S.order(ana.id, line("kaya", "Masaje con"))); assert.equal(purseCp(partyActor), kept, "si no se puede, no se cobra");
  await S.order(ana.id, line("kaya", "Corte")); await assert.rejects(() => S.order(ana.id, line("kaya", "Corte"))); assert.deepEqual(fx(ana), [["skills.per1", 24]]);
  setDay(52); await S.order(ana.id, line("kaya", "Masaje con")); assert.equal(ana.system.attributes.exhaustion, 0); setDay(50);
  for (let i = 0; i < 2; i++) await S.order(bru.id, line("lizard", "Ración")); assert.equal(bru.items.length, 1); assert.equal(bru.items[0].system.quantity, 2); assert.equal(bru.items[0].system.identifier, "rations");
  // Copas: la salvación la apunta el DJ, una por cabeza. La Picadora sube la CD.
  dice.queue = [2]; await S.order(bru.id, line("lizard", "Marea")); assert.equal(bru.effects.length, 1); assert.match(clean(last()), /exp-inn-drink/); assert.match(last(), /DC 15/, "en el Lagarto, 2 más");
  settings.set("expedicion-chult.meatgrinder", true); await S.order(bru.id, line("lizard", "Tej")); assert.match(last(), /DC 14/); settings.set("expedicion-chult.meatgrinder", false);
  const drunk = []; globalThis.ArmasAmpliadas = { adjustIntoxication: async (a, n) => drunk.push([a.id, n]) };
  await S.orderRound(line("lizard", "Tej")); const m = { id: "m9", content: "", flags: messages.at(-1).flags, update: async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(m, k, v); } }; game.messages.get = (id) => (id === "m9" ? m : null);
  assert.ok(!m.flags["expedicion-chult"].innDrink.actors.includes(mula.id) || mula.type === "character"); const heads = m.flags["expedicion-chult"].innDrink.actors.length; assert.ok(heads >= 4);
  for (const a of members) a.rollSavingThrow = async () => [{ total: a === bru ? 3 : 15 }];
  for (let i = 0; i < 2; i++) for (const f of hooks["expedicion-chult.cardAction"]) await f("exp-inn-drink", m, { dataset: {} });
  assert.deepEqual(drunk, [[bru.id, 1]], "una vez, y solo quien falla"); assert.equal((m.content.match(/xi-drank/g) ?? []).length, heads); clean(m.content); assert.equal(Object.keys(m.flags["expedicion-chult"].innDrink.done).length, heads); delete globalThis.ArmasAmpliadas; game.messages.get = () => null;
  await S.passNights(2); assert.ok([ana, bru, dren].every(a => a.effects.length === 0), "todo se pasa al amanecer");
}
// 7a. El alcohol, con Armería: la CD y los niveles de cada casa; la Sangre de Amn, 22 siempre; resaca, costumbre y adicción.
{
  const F = I.FARE, dc = (k, h) => S.drinkDC(F[k], h);
  assert.deepEqual([dc("tej", "lizard"), dc("tej", "kaya"), dc("akpeteshie", "lizard"), dc("akpeteshie", "kaya")], [12, 10, 17, 15]); assert.deepEqual([I.proofOf(F.tej, "lizard"), I.proofOf(F.akpeteshie, "lizard"), I.proofOf(F.akpeteshie, "kaya"), I.proofOf(F.amnBlood)], [1, 2, 1, 3]);
  const hardest = Math.max(...Object.values(F).filter(f => f.drink && f !== F.amnBlood).map(f => I.drinkBase(f, "lizard") + 2)); assert.ok(hardest < 22, "ninguna otra llega, ni con la Picadora");
  for (const mg of [true, false]) { settings.set("expedicion-chult.meatgrinder", mg); for (const h of [null, "lizard", "kaya"]) assert.equal(dc("amnBlood", h), 22); }
  assert.equal(I.fareOf("Sangre de Amn, Whiskey, 1 medida").key, "amnBlood"); assert.equal(I.fareOf("Sangre de Amn, Vino de calidad, botella").pour, "amnBlood"); assert.match(S.fareText(F.amnBlood, "lizard"), /DC 22.*3 levels/); assert.match(S.fareText(F.tej, "lizard"), /\+2 to Performance/); assert.match(S.fareText(F.tej, "kaya"), /\+1 to Performance/);
  await wipe({ gold: 500 }); await S.openStay(); const id = (k) => J.innBook("lizard").menu.find(l => (l.fare?.pour ?? l.fare?.key) === k).id, calls = [], st = { level: 0, hangover: false, addicted: false, habit: 0, immune: false, resist: true };
  globalThis.ArmasAmpliadas = { drinkingStatus: () => st, drink: async (a, o) => { calls.push(o); return { level: 3, calmed: false }; }, cureHangover: async () => { const had = st.hangover; st.hangover = false; return had; }, adjustIntoxication: async (_a, n) => { st.level += n; }, wakeUp: async (list) => { calls.push(["wake", list.length]); } };
  await S.order(bru.id, id("whiskey")); const bottle = bru.items.at(-1); bottle.actor = bru; for (const f of hooks["dnd5e.postUseActivity"]) f({ id: USE_ID, item: bottle }); await new Promise(r => setTimeout(r, 20)); assert.match(last(), /DC 16/, "la botella del Lagarto sigue siendo del Lagarto");
  const m = { id: "m7", content: "", flags: messages.at(-1).flags, update: async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(m, k, v); } }; game.messages.get = () => m; let cfg = null; bru.rollSavingThrow = async (c) => { cfg = c; return [{ total: 4 }]; };
  for (const f of hooks["expedicion-chult.cardAction"]) await f("exp-inn-drink", m, { dataset: {} }); assert.deepEqual(calls.shift(), { dc: 16, level: 1, total: 4 }); assert.equal(cfg.advantage, true); assert.match(m.content, /3\/10/); game.messages.get = () => null;
  st.hangover = true; await S.order(ana.id, id("hangover")); assert.equal(st.hangover, false); assert.match(clean(last()), /hangover passes/);
  st.level = 4; const app = new V.StayApp(); app.view.tab = "lizard"; assert.match(clean(await app._renderHTML()), /Intoxication 4\/10/); assert.equal(S.preview(1).drunk.length, S.guests().length); calls.length = 0; await S.passNights(2); assert.deepEqual(calls, [["wake", 5], ["wake", 5]], "la resaca empieza al amanecer"); delete globalThis.ArmasAmpliadas;
}
// 7a2. Descansar: sin cenar no se quita el cansancio; lo de la selva que también vale en la ciudad; y el descanso corto.
{
  await wipe(); await partyActor.setFlag("expedicion-chult", "reserve", { food: 0, water: 0 }); await S.openStay(); await S.chooseRoom(bru.id, { board: false }); await S.chooseRoom(ciri.id, { board: false }); for (const a of [ana, bru, ciri]) a.system.attributes.exhaustion = 2;
  assert.deepEqual(S.preview(1).hungry, [bru.name, ciri.name]); await S.order(ciri.id, J.innBook("lizard").menu.find(l => l.fare?.key === "meal").id);
  const seen = [], before = (_s, o) => seen.push(["antes", o.city]), jungle = () => seen.push(["selva"]), after = (_s, o) => seen.push(["después", o.rested, o.passing]); jungle.jungle = true; Day.DAWN_STEPS_EXTRA.push(before, jungle); Day.DAWN_AFTER_REST.push(after);
  let r = await S.passNights(1); assert.deepEqual([ana, bru, ciri].map(a => a.system.attributes.exhaustion), [1, 2, 1]); assert.deepEqual(r.unfed, [bru.name]); assert.deepEqual(seen, [["antes", true], ["después", true, false]]);
  seen.length = 0; await S.passNights(2); assert.deepEqual(seen.filter(x => x[0] === "después").map(x => x[2]), [true, false]); Day.DAWN_STEPS_EXTRA.splice(-2); Day.DAWN_AFTER_REST.pop();
  const short = []; for (const a of members) a.shortRest = async (o) => { short.push([a.id, o.dialog]); }; await S.shortRest(); assert.ok(short.length >= 4 && short.every(x => x[1])); assert.equal(getDay(), 53, "un descanso corto no pasa el día");
}
// 7a3. La prueba dentro de Foundry: con una ficha que suma los efectos, todo va; si algo no llega a la ficha, lo dice por su nombre.
{
  const T = await imp("inn-test"); let deaf = null, gone = 0;
  globalThis.Actor = { create: async (d) => { const fx = [], sum = (k) => fx.flatMap(e => e.changes).filter(c => c.key === k && c.key !== deaf).reduce((n, c) => n + Number(c.value), 0);
    return { ...d, system: { get skills() { return Object.fromEntries(I.STATS.map(k => [k, { total: 2 + sum(`system.skills.${k}.roll.bonus`) }])); }, attributes: { get init() { return { total: sum("system.attributes.init.roll.bonus") }; }, get concentration() { return { save: sum("system.attributes.concentration.roll.bonus") }; }, get movement() { return { speeds: { walk: 30 + sum("system.attributes.movement.bonus") } }; } }, abilities: { get con() { return { save: { value: sum("system.abilities.con.save.roll.bonus") } }; }, get wis() { return { save: { value: sum("system.abilities.wis.save.roll.bonus") } }; } } },
      createEmbeddedDocuments: async (_t, l) => l.map(e => { const x = { id: "x", ...e }; fx.push(x); return x; }), deleteEmbeddedDocuments: async () => { fx.length = 0; }, longRest: async function () { Hooks.callAll("dnd5e.restCompleted", this, {}); }, id: "prueba", delete: async () => { gone++; } }; } };
  let r = await T.innSelfTest(); assert.deepEqual(r.bad, []); assert.ok(r.ok > 50, String(r.ok)); deaf = "system.skills.prc.roll.bonus"; r = await T.innSelfTest(); assert.ok(r.bad.some(x => x === "Coffee (Perception)"), r.bad.join()); assert.equal(gone, 2, "el personaje temporal se borra siempre"); assert.equal(T.lastInnTest(), r); delete globalThis.Actor;
}
// 7b. Lo que se llevan: la botella con sus medidas, el tabaco con pipa, los dados; y nada de eso cuenta como provisiones.
{
  await wipe({ gold: 500 }); await S.openStay(); const line = (name) => J.innBook("lizard").menu.find(m => m.name.startsWith(name)).id;
  for (const n of ["Whisky", "Puro", "Pipa", "Juego de dados", "Ración"]) await S.order(ana.id, line(n));
  const item = (k) => ana.items.find(i => i.flags["expedicion-chult"].innFare === k); for (const i of ana.items) { i.actor = ana; clean(i.system.description.value); assert.ok(i.img); }
  assert.equal(item("whiskey").system.uses.max, "6"); assert.equal(item("cigar").system.uses.max, "1"); assert.equal(item("dice").type, "tool"); assert.equal(Object.keys(item("dice").system.activities).length, 1); assert.equal(item("woodPipe").type, "loot");
  const { scanInventories } = await imp("inventory"); assert.deepEqual(scanInventories().rows.filter(r => r.actorId === ana.id).map(r => r.kind), ["food"]);
  await S.leaveInn(); setState({ phase: "camp", plan: {} });
  const pre = (i) => (hooks["dnd5e.preUseActivity"] ?? []).some(f => f({ id: USE_ID, item: i }) === false), use = async (i) => { for (const f of hooks["dnd5e.postUseActivity"] ?? []) f({ id: USE_ID, item: i }); await new Promise(r => setTimeout(r, 20)); };
  // La tirada propia de unos dados del compendio no es cosa nuestra.
  for (const f of hooks["dnd5e.postUseActivity"] ?? []) f({ id: "otraActividad001", item: item("dice") }); await new Promise(r => setTimeout(r, 20)); assert.equal(ana.effects.length, 0);
  assert.ok(!pre(item("cigar"))); await use(item("cigar")); assert.deepEqual(ana.effects.map(e => e.duration.seconds), [7200], "con pipa, el doble"); assert.ok(pre(item("cigar")), "no se gasta otro en balde"); assert.ok(!pre(item("whiskey")), "otra copa sí");
  await use(item("whiskey")); assert.match(clean(last()), /exp-inn-drink/); await use(item("dice")); assert.equal(ana.effects.length, 3);
  await wipe(); await assert.rejects(async () => { game.user = { id: "pl", isGM: false }; game.users.get = () => game.user; try { await S.order(ana.id, line("Tej")); } finally { game.user = user; game.users.get = () => user; } }, "un jugador no pide desde la selva");
}
// 7c. Dos que piden a la vez, y uno que pide mientras pasa la noche: nadie se queda sin lo suyo y la cuenta cuadra.
{
  await wipe({ gold: 500 }); await S.openStay(); const id = (n) => J.innBook("lizard").menu.find(m => m.name.startsWith(n)).id, night = S.nightTotal();
  const [paid] = await spent(() => Promise.all([S.order(ana.id, id("Desayuno")), S.order(bru.id, id("Desayuno")), S.passNights(1), S.order(ciri.id, id("Desayuno"))]));
  assert.equal(paid, 150 + night); assert.equal(S.getStay().spent, paid); assert.equal(S.getStay().log.reduce((n, x) => n + x.cp, 0), paid); assert.equal(S.getStay().log.length, 3 + S.guests().length);
  assert.ok(mealToday(ciri.id), "quien pidió después de la noche ya desayuna en el día nuevo"); assert.equal(mealToday(ana.id), null);
}
// 7d. Lo que añade el módulo: la resaca, la ropa, el Dado de Golpe y las lagartijas; y el DJ puede quitarlo.
{
  await wipe({ gold: 500 }); await S.openStay(); const id = (inn, k) => J.innBook(inn).menu.find(m => m.fare?.key === k)?.id;
  for (const k of I.INN_KEYS) for (const [f] of I.EXTRAS[k]) { assert.ok(id(k, f), f); assert.equal(I.fareOf(JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url))).EXP.Inn.Fare[f].Name)?.key, f, `«${f}» se reconoce si lo trae un diario`); }
  const drunk = []; globalThis.ArmasAmpliadas = { adjustIntoxication: async (a, n) => drunk.push(n) }; await S.order(ana.id, id("lizard", "hangover")); assert.deepEqual(drunk, [-1]); delete globalThis.ArmasAmpliadas;
  const { soilGear, grimeOn } = await imp("gear-grime"); await soilGear(ana, "moldy"); await S.order(ana.id, id("lizard", "laundry")); assert.equal(grimeOn(ana), null);
  ana.items.push({ id: "c1", type: "class", system: { hd: { spent: 2, denomination: "d8" } } }, { id: "c2", type: "class", system: { hd: { spent: 1, denomination: "d10" } } }); await S.order(ana.id, id("kaya", "nap")); assert.deepEqual([ana.items.find(i => i.id === "c1").system.hd.spent, ana.items.find(i => i.id === "c2").system.hd.spent], [2, 0]);
  dice.queue = [6]; let [cost] = await spent(() => S.order(ana.id, id("lizard", "race"))); assert.equal(cost, -400); dice.queue = [5]; [cost] = await spent(() => S.order(ana.id, id("lizard", "race"))); assert.equal(cost, 100, "se puede repetir, y se pierde"); clean(last());
  settings.set("expedicion-chult.innExtras", false); J.forgetBooks(); assert.equal(id("lizard", "race"), undefined); settings.set("expedicion-chult.innExtras", true); J.forgetBooks();
}
// 7d2. El spa y el patio: en compañía anima, tres tratamientos al día, y el día de spa es la suma de sus partes.
{
  await wipe({ gold: 900 }); await S.openStay(); const id = (inn, k) => J.innBook(inn).menu.find(m => m.fare?.key === k).id, mood = (a) => M.temperOf(a).value, treats = (a) => Object.keys(getState().camp.treats?.[a.id] ?? {}).sort();
  await S.order(ana.id, id("kaya", "jacuzzi")); assert.equal(mood(ana), 0, "solo no anima"); assert.equal(ana.system.attributes.hp.temp, 10, "los puntos temporales");
  await S.order(bru.id, id("kaya", "jacuzzi")); assert.deepEqual([mood(ana), mood(bru), mood(ciri)], [1, 1, 0]); assert.match(clean(last()), /Not alone: /); assert.equal(S.spaToday(ana), 1);
  await S.order(ana.id, id("kaya", "footMassage")); await S.order(ana.id, id("kaya", "headMassage")); assert.equal(S.spaToday(ana), I.SPA_MAX);
  const had = purseCp(partyActor); await assert.rejects(() => S.order(ana.id, id("kaya", "mudBath")), /3 treatments/); assert.equal(purseCp(partyActor), had, "si no hay tiempo, no se cobra"); await S.order(ana.id, id("lizard", "barber")); await S.order(ana.id, id("lizard", "laundry"));
  await assert.rejects(() => S.order(bru.id, id("kaya", "spaDay")), /part of that/); await S.order(dren.id, id("kaya", "steam")); await assert.rejects(() => S.order(dren.id, id("kaya", "spaDay")), /no time/);
  const [cost] = await spent(() => S.order(ciri.id, id("kaya", "spaDay"))), parts = ["jacuzzi", "massage", "mask"]; assert.equal(cost, 280); assert.deepEqual(treats(ciri), [...parts].sort()); assert.equal(S.spaToday(ciri), 3); assert.equal(mood(ciri), 1); clean(last());
  assert.ok(cost < parts.reduce((n, k) => n + 2 * (I.EXTRAS.kaya.find(([f]) => f === k) ?? I.PLAIN_MENU.kaya.find(([f]) => f === k))[1], 0), "sale más barato que por separado");
  setDay(51); assert.equal(S.spaToday(ana), 0); assert.ok(await S.orderRound(id("lizard", "pool")) >= 3); assert.match(clean(last()), /Not alone/);
}
// 7d3. Los retos: contra un rival, contra el público y copa a copa. Se paga una vez, se cobra una vez y un clic de más no cuenta.
{
  await wipe({ gold: 100 }); await S.openStay(); const id = (inn, k) => J.innBook(inn).menu.find(m => m.fare?.key === k).id, live = () => { const m = messages.at(-1); m.id = "reto"; m.update = async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(m, k, v); }; game.messages.get = () => m; return m; };
  const hit = async (m) => { for (const f of hooks["expedicion-chult.cardAction"]) await f("exp-inn-contest", m, { dataset: {} }); }, end = (m) => m.flags["expedicion-chult"].innContest.end;
  let total = 18, asked = null; for (const a of members) { a.rollSkill = async (c) => { asked = c; return [{ total }]; }; a.rollSavingThrow = async (c) => { asked = c; return [{ total }]; }; }
  const play = async (inn, k, rolls, mine) => { total = mine; const before = purseCp(partyActor); dice.queue = [...rolls]; await S.order(ana.id, id(inn, k)); const m = live(); await hit(m); await hit(m); clean(m.content); assert.equal(dice.queue.length, 0, `${k}: ni un dado de más`); return [end(m), purseCp(partyActor) - before, m]; };
  assert.deepEqual((await play("lizard", "armWrestle", [3, 10], 18)).slice(0, 2), ["win", 200]); assert.equal(asked.skill, "ath"); await assert.rejects(() => S.order(ana.id, id("lizard", "armWrestle")), /already/);
  assert.deepEqual((await play("lizard", "knives", [1, 18], 18)).slice(0, 2), ["tie", 0]); assert.deepEqual((await play("lizard", "tale", [], 12)).slice(0, 2), ["lose", 0]);
  const [e, won, m] = await play("kaya", "stage", [30], 16); assert.deepEqual([e, won], ["win", 300]); assert.doesNotMatch(m.content, /exp-inn-contest/, "acabado, sin botón"); assert.equal(M.temperOf(ana).value, 1);
  await assert.rejects(() => S.orderRound(id("lizard", "armWrestle"))); 
  // Copa a copa: cada una es una salvación, y la última es la Sangre de Amn.
  const sips = []; globalThis.ArmasAmpliadas = { drinkingStatus: () => ({ level: 0 }), drink: async (_a, o) => { sips.push([o.dc, o.level]); return { level: 3 }; } };
  setDay(51); const before = purseCp(partyActor); dice.queue = [2]; await S.order(ana.id, id("lizard", "drinkOff")); const d = live(); total = 25;
  for (const his of [20, 20, 20, 21]) { dice.queue = [his]; await S.leaveInn(); await hit(d); } assert.deepEqual(sips, [[12, 1], [16, 1], [17, 2], [22, 3]]); assert.equal(asked.target, 22); assert.equal(end(d), "win"); assert.equal(purseCp(partyActor) - before, 200, "el bote vuelve al fondo, que fue quien pagó"); clean(d.content);
  globalThis.ArmasAmpliadas.drinkingStatus = () => ({ level: 0, immune: true }); await S.openStay(); await assert.rejects(() => S.order(bru.id, id("lizard", "drinkOff")), /does nothing/); delete globalThis.ArmasAmpliadas; game.messages.get = () => null;
  for (const l of ["es", "en"]) { const x = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Inn; for (const f of Object.values(I.FARE).filter(f => f.contest)) { assert.deepEqual(Object.keys(x.End[f.key]).sort(), f.contest.rivals ? ["lose", "tie", "win"] : ["lose", "win"]); assert.equal(Object.keys(x.Rival[f.key] ?? {}).length, f.contest.rivals?.length ?? 0); } }
}
// 7e. La carta: cada cosa en su apartado y con para qué sirve; filtros que cuadran; y un renglón sigue siendo el mismo aunque se mueva.
{
  const cats = Object.values(I.GROUPS).flat(), L = (l) => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.Inn;
  for (const f of [...Object.values(I.FARE), I.COCKTAIL]) { assert.ok(cats.includes(I.catOf(f)) && I.catOf(f) !== "other", `${f.key} sin apartado`); assert.ok(I.tagsOf(f).length || f.slot === "gear" || f.bet || f.contest, `${f.key} sin utilidad`); for (const t of I.tagsOf(f)) assert.ok(I.TAGS.includes(t)); }
  for (const l of ["es", "en"]) { const x = L(l); assert.deepEqual(Object.keys(x.Group).sort(), ["all", ...Object.keys(I.GROUPS)].sort()); assert.deepEqual(Object.keys(x.Cat).sort(), [...cats].sort()); assert.deepEqual(Object.keys(x.Tag).sort(), ["all", ...I.TAGS].sort()); }
  await wipe({ gold: 1 }); await S.openStay(); const menu = J.innBook("lizard").menu, no = { group: "", tag: "", q: "", now: false, afford: false };
  assert.equal(new Set(menu.map(m => m.id)).size, menu.length); const all = V.filterMenu(menu, no, ana); assert.equal(all.list.length, menu.length); assert.equal(Object.values(all.count).reduce((a, b) => a + b, 0), menu.length);
  for (const g of Object.keys(I.GROUPS)) assert.equal(V.filterMenu(menu, { ...no, group: g }, ana).list.length, all.count[g] ?? 0);
  assert.ok(V.filterMenu(menu, { ...no, tag: "heat" }, ana).list.every(l => I.tagsOf(l.fare).includes("heat"))); assert.ok(V.filterMenu(menu, { ...no, afford: true }, ana).list.every(l => S.lineCost(l, ana) <= 100));
  const cheap = V.filterMenu(menu, no, ana, { sort: "cheap" }).list.map(l => S.lineCost(l, ana)); assert.deepEqual(cheap, [...cheap].sort((a, b) => a - b));
  await S.order(ana.id, menu.find(m => m.fare?.key === "tej").id); const now = V.filterMenu(menu, { ...no, now: true }, ana).list; assert.ok(!now.some(l => l.fare.slot === "drink")); assert.ok(now.some(l => l.fare.pour), "una botella para llevar sigue sirviendo");
  assert.ok(V.matches(V.fold("Té de la Tarde, +1 a Historia"), "HISTORIA te")); assert.ok(!V.matches("pan", "vino"));
  const one = J.readInn([table("Comida", [["Sopa rara", "1 pp"], ["Otra sopa", "2 pp"]])], "kaya").menu, two = J.readInn([table("Comida", [["Otra sopa", "2 pp"], ["Sopa rara", "1 pp"]])], "kaya").menu; assert.equal(one[0].id, two[1].id);
}
// 8. La ventana, el HUD y lo que no ve un jugador.
{
  await wipe(); const app = new V.StayApp(); clean(await app._renderHTML()); await S.openStay();
  for (const tab of ["rooms", "lizard", "kaya", "bill", "rumors"]) { app.view.tab = tab; const h = clean(await app._renderHTML()); for (const [, a] of h.matchAll(/data-action="([^"]+)"/g)) assert.ok(V.StayApp.DEFAULT_OPTIONS.actions[a], a); }
  await S.passNights(1); game.user = { id: "pl", isGM: false }; app.view.tab = "rumors";
  const h = clean(await app._renderHTML()); assert.doesNotMatch(h, /innPass|innTell|innPayer|Falso|Verdad\./); app.view.tab = "kaya"; assert.doesNotMatch(await app._renderHTML(), /innRound|innPrice|innExtras/); app.view.tab = "bill"; assert.match(clean(await app._renderHTML()), /xi-bill/); app.view.tab = "kaya"; app.view.tag = "rest"; app.view.group = "soft"; assert.match(clean(await app._renderHTML()), /innClear/); assert.match(hudCardHTML(getState()), /data-inn-open/); game.user = user;
  const s = getState(); assert.ok(phaseActions(s, { inn: "in" }).filter(x => x.primary).length === 1); assert.ok(hudActions(s, { inn: "near" }).some(x => x.key === "inn")); assert.ok(!phaseActions(s, {}).some(x => x.key === "inn"));
  // Buscar esconde renglones y apartados vacíos sin volver a dibujar.
  {
    const li = (t) => ({ dataset: { find: V.fold(t) }, hidden: false }), a = [li("Café"), li("Té negro")], b = [li("Pan")], sec = (x) => ({ hidden: false, querySelector: () => x.find(l => !l.hidden) ?? null }), blocks = [sec(a), sec(b)], none = { hidden: true }, count = { dataset: { of: "3" }, textContent: "" }, on = {};
    const box = { value: "", addEventListener: (k, f) => { on[k] = f; } }; app.view.q = "";
    app.element = { querySelectorAll: (q) => (q === "[data-find]" ? [...a, ...b] : q === "[data-inn-block]" ? blocks : []), querySelector: (q) => ({ "[data-inn-search]": box, "[data-inn-none]": none, "[data-inn-count]": count })[q] ?? null };
    app._onRender(); box.value = "TE"; on.input(); assert.deepEqual([...a, ...b].map(l => l.hidden), [true, false, true]); assert.deepEqual(blocks.map(x => x.hidden), [false, true]); assert.equal(count.textContent, "1 of 3"); assert.ok(none.hidden);
    box.value = "zzz"; on.input(); assert.equal(none.hidden, false); app.view.q = ""; delete app.element;
  }
  // Los tres botones: la tarjeta en el mapa de la ciudad, los controles de escena y el diario de la posada.
  const { portCardHTML } = await imp("hud"), port = clean(portCardHTML()); for (const k of ["lizard", "kaya", "rooms"]) assert.match(port, new RegExp(`data-inn-open="${k}"`)); assert.match(port, /data-inn-rest/);
  const c = { tokens: { tools: { select: {} } } }; V.innSceneControl(c); assert.ok(c.tokens.tools.expInn.visible && c.tokens.tools.expInn.button); V.innSceneControl({});
  const list = []; V.innJournalControl({ document: { documentName: "JournalEntry", name: "Casa de Reposo de Kaya" } }, list); V.innJournalControl({ document: { documentName: "JournalEntry", name: "Otra cosa" } }, list); V.innJournalControl({}, list); assert.equal(list.length, 1);
  let shown = ""; dialogs.answer = (o) => { shown = o.content ?? ""; return "cancel"; }; const day = getDay(); await V.askNights(3); assert.equal(getDay(), day, "cancelar no pasa noches"); clean(String(shown?.outerHTML ?? shown));
  setState({ phase: "travel" }); assert.equal(S.innState(), ""); await assert.rejects(() => S.passNights(1));
}
console.log("INNS_OK");
