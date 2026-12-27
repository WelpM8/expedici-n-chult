/** 1.76.0: las posadas de Puerto Nyanzaru. Lee el diario de la mesa (aquí, uno inventado), cobra justo, pasa noches y para cuando toca. */
import assert from "node:assert/strict";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, here, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const I = await imp("data/inns"), J = await imp("inn-journal"), S = await imp("stay"), V = await imp("apps/stay-view"), M = await imp("temper"), Day = await imp("day"), Saves = await imp("saves");
const { replaceJourney, readJourney, updateJourney } = await imp("journey"), { getState } = await imp("state"), { purseCp } = await imp("feats"), { mealToday } = await imp("meals"), { phaseActions, hudActions } = await imp("phase-actions");
const { hudCardHTML } = await imp("hud"), { initSocket } = await imp("socket"), { setDiseaseStage, diseasesOf } = await imp("diseases"), { getDay } = await imp("toa");
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.system.attributes.hp = { value: 20, max: 20 }; a.system.currency = { gp: 5, sp: 0, cp: 0, ep: 0, pp: 0 }; a.rested = 0; a.longRest = async () => { a.rested++; a.system.attributes.exhaustion = Math.max(0, a.system.attributes.exhaustion - 1); }; }
const [ana, bru, ciri, dren, mula] = members;
Saves.initSaves?.(); M.initTemper(); S.initStay(); V.initStayView();

// Un diario de mentira, con la forma de los de verdad: tablas con el precio en la segunda columna.
const table = (title, rows) => `<h2>${title}</h2><table><tbody>${rows.map(r => `<tr>${r.map(c => `<td><p>${c}</p></td>`).join("")}</tr>`).join("")}</tbody></table>`;
const journals = [
  { name: "El Lagarto Atronador", uuid: "JournalEntry.l", pages: [{ text: { content:
    table("Alojamiento", [["Tipo", "Precio"], ["Cama en dormitorio compartido (sin comidas)", "4 pp"], ["Cama en dormitorio compartido (comidas incluidas)", "9 pp"], ["Habitación (sin comidas)", "7 pp"], ["Habitación (comidas incluidas)", "1 po, 2 pp"]])
    + table("Bebidas", [["@UUID[Item.tej]{Tej de prueba}", "4 pc"], ["Agua del pozo", "Gratis"]]) + table("Cócteles", [["Marea Mansa", "8 pp"]])
    + table("Comida", [["Desayuno abundante", "5 pp"], ["Estofado de prueba", "3 pp"], ["Ración para llevar", "5 pp"]])
    + table("Rumores", [["1", "Falta un barril. <strong>(Falso: está en la bodega.)</strong>"], ["2", "Alguien canta de noche. <strong>(Verdad.)</strong>"]]) } }] },
  { name: "Casa de Reposo de Kaya", uuid: "JournalEntry.k", pages: [{ text: { content:
    table("Alojamiento", [["Habitación (sin comidas)", "1 po"], ["Habitación (comidas incluidas)", "1 po, 6 pp"]]) + table("Servicios", [["Masaje con piedras volcánicas", "7 pp"], ["Masaje de pies", "4 pp"], ["Corte de cabello", "3 pp"]]) } }] }
];
game.actors[Symbol.iterator] = () => members[Symbol.iterator](); game.journal = journals; game.messages = Object.assign([], { get: () => null, contents: [] });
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
  assert.equal(by["Tej de prueba"].cp, 4); assert.equal(by["Tej de prueba"].uuid, "Item.tej"); assert.equal(by["Agua del pozo"].cp, 0); assert.equal(by["Agua del pozo"].fare, null);
  assert.equal(by["Marea Mansa"].fare.key, "cocktail"); assert.equal(by["Desayuno abundante"].fare.key, "hearty"); assert.equal(by["Ración para llevar"].fare.key, "rations");
  game.journal = []; J.forgetBooks();
  for (const k of I.INN_KEYS) { const p = J.innBook(k); assert.ok(!p.found && p.menu.length > 5); for (const l of p.menu) { assert.ok(l.fare, l.name); clean(l.name + S.fareText(l.fare)); } }
  game.journal = journals; J.forgetBooks();
}
{
  const r = J.readInn([table("Rumores", [["1", "Hay un túnel (dicen). (Desconocido)"], ["2", "Algo pasa (o no)."]])], "kaya").rumors;
  assert.deepEqual(r, [{ text: "Hay un túnel (dicen).", truth: "Desconocido" }, { text: "Algo pasa (o no).", truth: "" }], "sin negrita también se separa");
}
// 2. Cada cosa con efecto tiene su nombre y su texto.
for (const f of [...Object.values(I.FARE), I.COCKTAIL]) { const t = S.fareText(f); assert.ok(t && !t.includes("Inn."), f.key); }

// 3. Entrar, la cuenta y las noches.
{
  await wipe();
  assert.equal(S.innState(), "", "en la selva no hay posada");
  const was = { ...here }; Object.assign(here, { i: 45, j: 63 }); assert.equal(S.innState(), "near");
  await S.openStay(); assert.equal(S.innState(), "in"); clean(last());
  for (const a of [ana, bru, ciri, dren]) assert.equal(S.guestOf(a).inn, "lizard");
  const animal = S.guestOf(mula).inn === "stable";
  await S.chooseRoom(ana.id, { inn: "kaya", room: "room" }); await S.chooseRoom(bru.id, { board: false }); await S.chooseRoom(dren.id, { inn: "" });
  await S.chooseRoom(mula.id, animal ? { board: true } : { inn: "stable", room: "herbivore" });
  await assert.rejects(() => S.chooseRoom(ana.id, { inn: "kaya", room: "suite" }));
  const night = 160 + 40 + 90 + 110; assert.equal(S.nightTotal(), night);
  ciri.system.attributes.exhaustion = 3; ana.system.attributes.exhaustion = 0; ana.items.push({ id: "cl", type: "class", system: { hd: { spent: 4 } } }); bru.items.push({ id: "cl", type: "class", system: { hd: { spent: 4 } } });
  await ana.update({ "flags.expedicion-chult.daysUnfed": 2 });
  const reserve = structuredClone(partyActor.flags["expedicion-chult"].reserve), news = []; const listen = (d, o) => news.push([d, o.passing]); Hooks.on("expedicion-chult.newDay", listen);
  const [paid, r] = await spent(() => S.passNights(3));
  assert.equal(paid, night * 3, "cobra justo"); assert.equal(r.nights, 3); assert.equal(r.stop, null); assert.equal(getDay(), 53); assert.equal(ana.rested, 3); assert.equal(dren.rested, 0, "quien no se aloja no descansa allí");
  assert.equal(ciri.system.attributes.exhaustion, 0); assert.equal(ana.flags["expedicion-chult"].daysUnfed, 0); assert.equal(ana.items[0].system.hd.spent, 0); assert.equal(bru.items[0].system.hd.spent, 4, "solo los cuartos con baño");
  assert.deepEqual(partyActor.flags["expedicion-chult"].reserve, reserve, "no toca la reserva"); assert.equal(getState().encounters?.length ?? 0, 0);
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
  const p = S.preview(4); assert.ok(p.short.includes(ana.name)); const [own] = await spent(() => S.passNights(1), ana); assert.equal(own, 160);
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
// 7. La carta: se cobra, hace lo suyo y no se repite.
{
  await wipe({ gold: 50 }); await S.openStay(); const line = (inn, name) => J.innBook(inn).menu.find(m => m.name.startsWith(name)).id;
  let [paid] = await spent(() => S.order(ana.id, line("lizard", "Desayuno"))); assert.equal(paid, 50); assert.equal(mealToday(ana.id).id, "inn-hearty"); clean(last());
  await assert.rejects(() => S.order(ana.id, line("lizard", "Desayuno")), "uno al día"); await assert.rejects(() => S.order(ana.id, "lizard:999"));
  ana.system.attributes.exhaustion = 2; await S.order(ana.id, line("kaya", "Masaje con")); assert.equal(ana.system.attributes.exhaustion, 1);
  const kept = purseCp(partyActor); await assert.rejects(() => S.order(ana.id, line("kaya", "Masaje con"))); assert.equal(purseCp(partyActor), kept, "si no se puede, no se cobra");
  setDay(52); await S.order(ana.id, line("kaya", "Masaje con")); assert.equal(ana.system.attributes.exhaustion, 0);
  for (let i = 0; i < 2; i++) await S.order(bru.id, line("lizard", "Ración")); assert.equal(bru.items.length, 1); assert.equal(bru.items[0].system.quantity, 2); assert.equal(bru.items[0].system.identifier, "rations");
  dice.queue = [2]; await S.order(bru.id, line("lizard", "Marea")); assert.equal(bru.effects.length, 1); assert.match(last(), /\/save con 13/); clean(last());
  settings.set("expedicion-chult.meatgrinder", true); await S.order(bru.id, line("lizard", "Tej")); assert.match(last(), /\/save con 12/); settings.set("expedicion-chult.meatgrinder", false);
  const drunk = []; globalThis.ArmasAmpliadas = { adjustIntoxication: async (a, n) => drunk.push([a.id, n]) }; await S.order(bru.id, line("lizard", "Tej")); assert.match(last(), /exp-inn-drunk/); await press("exp-inn-drunk", { actor: bru.id }); assert.deepEqual(drunk, [[bru.id, 1]]); delete globalThis.ArmasAmpliadas;
  await S.passNights(2); assert.equal(bru.effects.length, 0, "lo de la carta se pasa");
}
// 8. La ventana, el HUD y lo que no ve un jugador.
{
  await wipe(); const app = new V.StayApp(); clean(await app._renderHTML()); await S.openStay();
  for (const tab of ["rooms", "menu", "rumors"]) { app.view.tab = tab; const h = clean(await app._renderHTML()); for (const [, a] of h.matchAll(/data-action="([^"]+)"/g)) assert.ok(V.StayApp.DEFAULT_OPTIONS.actions[a], a); }
  await S.passNights(1); game.user = { id: "pl", isGM: false }; app.view.tab = "rumors";
  const h = clean(await app._renderHTML()); assert.doesNotMatch(h, /innPass|innTell|innPayer|Falso|Verdad\./); assert.match(hudCardHTML(getState()), /data-inn-open/); game.user = user;
  const s = getState(); assert.ok(phaseActions(s, { inn: "in" }).filter(x => x.primary).length === 1); assert.ok(hudActions(s, { inn: "near" }).some(x => x.key === "inn")); assert.ok(!phaseActions(s, {}).some(x => x.key === "inn"));
  let shown = ""; dialogs.answer = (o) => { shown = o.content ?? ""; return "cancel"; }; const day = getDay(); await V.askNights(3); assert.equal(getDay(), day, "cancelar no pasa noches"); clean(String(shown?.outerHTML ?? shown));
  setState({ phase: "travel" }); assert.equal(S.innState(), ""); await assert.rejects(() => S.passNights(1));
}
console.log("INNS_OK");
