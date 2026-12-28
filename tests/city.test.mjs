/** 1.84.0: de día en Puerto Nyanzaru. Los ratos, el dinero, los templos, los sucesos, las carreras, la lista para salir y las tiendas. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, here, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const D = await imp("data/city"), S = await imp("stay"), C = await imp("city"), R = await imp("city-race"), L = await imp("departure"), Shops = await imp("city-shops"), V = await imp("apps/city-view"), J = await imp("inn-journal"), Hud = await imp("hud");
const { replaceJourney, readJourney, updateJourney } = await imp("journey"), { purseCp } = await imp("feats"), { setDiseaseStage, diseasesOf } = await imp("diseases"), { getDay } = await imp("toa"), { setReserve, getReserve } = await imp("supplies"), { STATS } = await imp("data/inns"), { SHELTER_GEAR_BY_KEY } = await imp("data/shelter-gear");
const [ana, bru, ciri] = members, ID = "expedicion-chult";
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.isOwner = true; a.rollSkill = async (c) => { asked.push(c); return [{ total: next.shift() ?? 10 }]; }; a.rollSavingThrow = async (c) => { asked.push(c); return [{ total: next.shift() ?? 10 }]; }; }
const next = [], asked = [], shown = [];
game.socket = { emit() {}, on() {} }; game.users.filter = () => [{ id: "gm" }]; ui.notifications.error = (m) => shown.push(m); ui.notifications.info = (m) => shown.push(m);
game.actors[Symbol.iterator] = () => members[Symbol.iterator]();
const store = new Map(); game.messages = { get: (id) => store.get(id), contents: [] };
// Los mensajes de prueba guardan como Foundry: lo que llega se mezcla, y las listas se sustituyen.
const real = ChatMessage.create; let serial = 0;
ChatMessage.create = async (d) => { const m = await real(d) ?? {}, id = `m${++serial}`; const doc = { id, content: d.content, flags: structuredClone(d.flags ?? {}), whisper: d.whisper, update: async (u) => { for (const [k, v] of Object.entries(u)) { const p = k.split("."); let o = doc; while (p.length > 1) o = o[p.shift()] ??= {}; o[p[0]] = structuredClone(v); } } }; store.set(id, doc); return Object.assign(m, { id }); };
S.initStay(); C.initCity(); R.initRaces(); Shops.initShops(); L.initDeparture(); V.initCityView();
const tick = () => new Promise(r => setTimeout(r, 0)), clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]|City\.[A-Z]/); return h; };
const press = async (m, action, data = {}) => { for (const f of hooks[`${ID}.cardAction`] ?? []) await f(action, m, { dataset: data }); for (let i = 0; i < 6; i++) await tick(); };
const last = (flag) => [...store.values()].filter(m => !flag || m.flags[ID]?.[flag]).at(-1), all = () => [...store.values()];
const wipe = async ({ gold = 50, day = 51, chance = 0 } = {}) => {
  await replaceJourney({}); setDay(day); setState({ plan: {} }); settings.set(`${ID}.city`, { chance }); settings.set(`${ID}.saves`, null);
  partyActor.system.currency = { gp: 100, sp: 0, cp: 0, ep: 0, pp: 0 };
  for (const a of members) { a.effects.length = 0; a.items.length = 0; a.flags[ID] = {}; a.system.currency = { gp: gold, sp: 0, cp: 0, ep: 0, pp: 0 }; a.system.attributes.hp = { value: 20, max: 20 }; a.system.attributes.exhaustion = 0; }
  game.journal = []; J.forgetBooks(); store.clear(); messages.length = 0; next.length = 0; asked.length = 0; shown.length = 0; user.isGM = true;
};
globalThis.canvas = { scene: { id: "city", name: "Port Nyanzaru" } };

// 1. Los textos: cada cosa de los datos tiene los suyos, en los dos idiomas y con los mismos huecos; y nada de más.
{
  const [es, en] = ["es", "en"].map(l => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP.City), holes = (t) => [...new Set(t.match(/\{\w+\}/g) ?? [])].sort().join();
  const walk = (a, b, p) => { assert.equal(typeof a, typeof b, p); if (typeof a === "string") { assert.ok(a.trim() && b.trim(), p); assert.equal(holes(a), holes(b), p); } else { assert.deepEqual(Object.keys(a), Object.keys(b), p); for (const k of Object.keys(a)) walk(a[k], b[k], `${p}.${k}`); } };
  walk(es, en, "City");
  for (const x of [es, en]) {
    for (const [at, data] of [["Job", D.JOBS], ["Ask", D.ASK], ["Rival", D.RIVALS], ["Service", D.SERVICES], ["God", D.BLESSINGS], ["Event", D.EVENTS], ["Runner", D.RUNNERS]]) assert.deepEqual(Object.keys(x[at]).sort(), Object.keys(data).sort(), at);
    assert.equal(Object.keys(x.Lead).length, D.LEADS);
    for (const [k, e] of Object.entries(D.EVENTS)) {
      const t = x.Event[k], opts = Object.keys(e.do), rolled = opts.filter(o => e.do[o].skills);
      assert.deepEqual(Object.keys(t.Do), opts, k); assert.deepEqual(Object.keys(t.Win), opts, k); assert.deepEqual(Object.keys(t.Lose ?? {}), rolled, `${k}: solo falla lo que se tira`);
      assert.ok(t.Read.length > 80 && t.Note.length > 40, k); assert.ok(opts.some(o => !e.do[o].skills || e.do[o].dc <= 13), k);
    }
    // La verdad y las notas no se cuelan en lo que se lee en voz alta.
    for (const l of Object.values(x.Lead)) assert.match(l.Truth, /^(Falso|Cierto|Ha pasado|False|True|Half|It's happened)/);
  }
  for (const e of Object.values(D.EVENTS)) for (const o of Object.values(e.do)) for (const s of o.skills ?? []) assert.ok(STATS.includes(s), s);
  for (const s of [...Object.values(D.JOBS).flat(), ...Object.values(D.ASK).flatMap(a => a.skills), ...Object.values(D.BLESSINGS).flatMap(b => (b.up ?? []).map(u => u[0]))]) assert.ok(STATS.includes(s), s);
}
// 2. Los ratos: dos al día; trabajar gasta los dos, preguntar uno. Al día siguiente, otra vez.
{
  await wipe();
  assert.equal(C.timeLeft(ana), 2); await C.goOut(ana.id, "ask", "docks"); assert.equal(C.timeLeft(ana), 1); assert.equal(purseCp(ana), 4950);
  await assert.rejects(() => C.goOut(ana.id, "work", "docks"), /no day left/); assert.equal(C.timeLeft(bru), 2);
  await C.goOut(bru.id, "work", "docks"); const m = last("cityOut"); clean(m.content);
  next.push(17); await press(m, "exp-city-roll"); assert.equal(purseCp(bru), 5200); assert.match(m.content, /17.*2 gp/); assert.doesNotMatch(m.content, /exp-city-roll/);
  next.push(30); await press(m, "exp-city-roll"); assert.equal(purseCp(bru), 5200, "una sola vez");
  setDay(52); assert.equal(C.timeLeft(bru), 2);
  await C.setCityConf({ errands: 1 }); await C.goOut(ciri.id, "work", "guard"); assert.equal(C.timeLeft(ciri), 0, "con uno al día, el trabajo cabe igual");
  assert.deepEqual([0, 9, 10, 15, 20, 25, 40].map(D.wageOf), [20, 20, 100, 200, 400, 700, 700]);
  await assert.rejects(() => C.goOut("nadie", "work", "docks")); await assert.rejects(() => C.goOut(bru.id, "work", "constructor")); await assert.rejects(() => C.goOut(bru.id, "toString", "x"));
  setState({ phase: "travel", plan: {} }); await assert.rejects(() => C.goOut(bru.id, "work", "docks"), "con el día en marcha, no");
}
// 3. Preguntar: sin diarios salen las pistas de la casa, sin repetir; la verdad solo la recibe el DJ; tres al día entre todos.
{
  await wipe({ gold: 500 }); await C.setCityConf({ errands: 6 });
  for (let i = 0; i < 3; i++) { await C.goOut(ana.id, "ask", "souk"); next.push(15); await press(last("cityOut"), "exp-city-roll"); }
  const cards = all().filter(m => m.flags[ID].cityOut), truths = all().filter(m => m.flags[ID].kind === "cityTruth"); assert.equal(truths.length, 3); assert.equal(new Set(readJourney().city.leads).size, 3);
  const x = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url))).EXP.City.Lead;
  for (const m of truths) assert.ok(m.whisper.length); for (const m of cards) { clean(m.content); assert.ok(!m.whisper.length); for (const l of Object.values(x)) assert.ok(!m.content.includes(l.Truth)); }
  await assert.rejects(() => C.goOut(bru.id, "ask", "souk"), /same stories/);
  // En la Ciudad Vieja, si va muy mal, roban; y nunca más de lo que hay.
  await wipe({ gold: 0 }); ana.system.currency.sp = 5; await C.goOut(ana.id, "ask", "oldCity"); next.push(3); await press(last("cityOut"), "exp-city-roll"); assert.equal(purseCp(ana), 0); clean(last("cityOut").content);
}
// 4. El Coliseo: dos asaltos ganados pagan; los perdidos duelen y nunca matan; una vez al día.
{
  await wipe(); await C.goOut(ana.id, "arena", "novice"); const m = last("cityOut");
  next.push(99); await press(m, "exp-city-roll"); assert.match(m.content, /exp-city-roll/); next.push(99); await press(m, "exp-city-roll"); assert.equal(m.flags[ID].cityOut.end, "win"); assert.equal(purseCp(ana), 5000 - 500 + 1500); clean(m.content);
  await assert.rejects(() => C.goOut(ana.id, "arena", "novice"), /already fought/);
  bru.system.attributes.hp.value = 2; await C.goOut(bru.id, "arena", "champion"); const b = last("cityOut"); next.push(-9, -9); await press(b, "exp-city-roll"); await press(b, "exp-city-roll"); assert.equal(b.flags[ID].cityOut.end, "lose"); assert.equal(bru.system.attributes.hp.value, 1); clean(b.content);
  await assert.rejects(() => C.goOut(bru.id, "arena", "novice"));
}
// 5. Los templos: curan lo que hay, cobran solo si sirve de algo, y las bendiciones son de una en una y caducan.
{
  await wipe({ gold: 1000 });
  await assert.rejects(() => C.serve(ana.id, "heal"), /scratch/); await assert.rejects(() => C.serve(ana.id, "disease"), /no disease/); assert.equal(purseCp(ana), 100000);
  ana.system.attributes.hp.value = 5; await C.serve(ana.id, "heal"); assert.ok(ana.system.attributes.hp.value > 5); assert.equal(purseCp(ana), 99000);
  await setDiseaseStage(ana, "malaria", 1); const had = diseasesOf(ana); assert.ok(had.length); await C.serve(ana.id, "disease", had[0]); assert.deepEqual(diseasesOf(ana), []); assert.equal(purseCp(ana), 95000); clean(last().content);
  ana.system.attributes.exhaustion = 3; await C.serve(ana.id, "greater"); assert.equal(ana.system.attributes.exhaustion, 2);
  ana.items.push({ id: "ring", _id: "ring", name: "Cursed ring", system: { attuned: true, equipped: true }, flags: {} }); await C.serve(ana.id, "curse"); assert.equal(ana.items[0].system.attuned, false);
  await assert.rejects(() => C.serve(ana.id, "truth"), /heard something/);
  await C.bless(ana.id, "savras"); assert.equal(ana.effects.length, 1); await assert.rejects(() => C.bless(ana.id, "gond"), /already asked/);
  assert.equal(ana.effects[0].flags[ID].innUntil, getDay() + D.BLESS_DAYS - 1); setDay(52); await C.bless(ana.id, "gond"); assert.equal(ana.effects.length, 1, "la nueva quita la vieja"); assert.equal(ana.effects[0].flags[ID].blessing, "gond");
  await S.clearTreats(54); assert.equal(ana.effects.length, 1); await S.clearTreats(55); assert.equal(ana.effects.length, 0);
}
// 6. Los sucesos: todos, con todas sus opciones, bien y mal. Uno solo responde; la nota, para el DJ.
{
  for (const key of D.EVENT_KEYS) for (const [opt, o] of Object.entries(D.EVENTS[key].do)) for (const good of o.skills ? [true, false] : [true]) {
    await wipe(); await C.callEvent(key); const m = last("cityEvent"), note = last(); assert.ok(note.whisper.length && !m.whisper.length); clean(m.content + note.content);
    const x = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url))).EXP.City.Event[key]; assert.ok(!m.content.includes(x.Note.slice(0, 30)));
    const was = purseCp(ana); next.push(good ? 30 : 1); await press(m, "exp-city-event", { opt }); clean(m.content); assert.equal(m.flags[ID].cityEvent.end, good ? "win" : "lose", `${key} ${opt}`); assert.doesNotMatch(m.content, /data-action/);
    const res = good ? o.win : o.lose; if (/^-/.test(res?.gp ?? "")) assert.ok(purseCp(ana) < was); else if (res?.gp) assert.ok(purseCp(ana) > was); if (res?.gear) { assert.equal(ana.items.length, 1); assert.ok(SHELTER_GEAR_BY_KEY[ana.items[0].flags[ID].shelterGear]); } if (res?.sale) assert.equal(C.bargain("volo").pct, res.sale); if (o.cp) assert.equal(was - purseCp(ana), o.cp);
    next.push(30); const gold = purseCp(ana); await press(m, "exp-city-event", { opt: Object.keys(D.EVENTS[key].do)[0] }); assert.equal(purseCp(ana), gold, "ya está resuelto");
    assert.deepEqual(shown, []);
  }
  // No se repiten hasta que han salido todos, y pegan con el tiempo.
  await wipe(); const out = []; for (let i = 0; i < D.EVENT_KEYS.length - 1; i++) { await C.callEvent(); out.push(readJourney().city.event.key); } assert.equal(new Set(out).size, out.length);
  await wipe(); setState({ plan: {}, weather: { sky: "clear" } }); assert.ok(!C.eventsLeft().includes("flood")); setState({ plan: {}, weather: { sky: "storm" } }); assert.ok(C.eventsLeft().includes("flood") && !C.eventsLeft().includes("heat"));
  // Al salir a hacer algo: uno al día como mucho.
  await wipe({ chance: 100 }); await C.goOut(ana.id, "relax"); await C.goOut(bru.id, "relax"); assert.equal(all().filter(m => m.flags[ID].cityEvent).length, 1); await wipe(); await C.goOut(ana.id, "relax"); assert.equal(all().filter(m => m.flags[ID].cityEvent).length, 0);
  // Sin dinero para la opción de pago, no se resuelve y se dice.
  await wipe({ gold: 0 }); await C.callEvent("crate"); await press(last("cityEvent"), "exp-city-event", { opt: "buy" }); assert.equal(last("cityEvent").flags[ID].cityEvent.end, ""); assert.equal(shown.length, 1);
}
// 7. Las carreras: semanales, los cuatro del día son fijos, la casa no pierde, se apuesta y se corre una vez.
{
  await wipe({ day: 49 }); assert.ok(R.raceToday().on); assert.equal(R.nextRace(50), 56); assert.deepEqual(R.posterOf(49), R.posterOf(49));
  const book = (p) => p.reduce((n, x) => n + 1 / x.odds, 0);
  for (let d = 0; d < 60; d++) { const p = R.posterOf(d); assert.equal(new Set(p.map(x => x.key)).size, D.FIELD); assert.ok(book(p) > 1, `día ${d}: apostando a todos no se gana (${book(p)})`); }
  const [a, b] = R.posterOf(49).map(x => x.key), plain = R.posterOf(49).find(x => x.key === b).odds;
  await assert.rejects(() => R.bet(ana.id, a, 5)); await assert.rejects(() => R.bet(ana.id, a, 999999));
  // Quien monta bien baja lo que paga su animal, y con apuestas ya hechas nadie cambia de jinete.
  bru.system.skills = { ...(bru.system.skills ?? {}), ani: { total: 12 } }; await R.enterRace(bru.id, b); assert.ok(R.posterOf().find(x => x.key === b).odds <= plain); assert.ok(book(R.posterOf()) > 1);
  assert.equal(C.timeLeft(bru), 0); assert.equal(purseCp(bru), 2000); await assert.rejects(() => R.enterRace(ciri.id, b), /rider/); await assert.rejects(() => R.bet(bru.id, a, 100), /can't bet on one/);
  await R.bet(ana.id, a, 500); const odds = R.raceToday().bets[0].odds; await assert.rejects(() => R.bet(ana.id, b, 500), /already bet/); assert.equal(purseCp(ana), 4500); await assert.rejects(() => R.enterRace(ciri.id, a), /already bets/);
  await R.startRace(); const m = last("cityRace"); clean(m.content); await assert.rejects(() => R.bet(ciri.id, a, 100), /closed/);
  for (let i = 0; i < D.LEGS; i++) {
    assert.equal(m.flags[ID].cityRace.leg, i); if (i === 1) assert.ok(!m.content.includes("data-push"), "no se fuerza dos veces seguidas");
    next.push(40); await press(m, "exp-city-ride", { runner: b, ...(i % 2 ? {} : { push: "1" }) }); assert.equal(m.flags[ID].cityRace.leg, i + 1, "con todos los jinetes listos sale solo"); clean(m.content);
  }
  assert.ok(asked.some(c => c.advantage) && asked.every(c => c.skill === "ani")); assert.ok(m.flags[ID].cityRace.end && R.raceToday().done); assert.doesNotMatch(m.content, /data-action/);
  const place = [...m.flags[ID].cityRace.field].sort((x, y) => y.at - x.at).map(x => x.key); assert.equal(purseCp(bru), 2000 + D.PRIZES[place.indexOf(b)]);
  assert.equal(purseCp(ana), place[0] === a ? 4500 + Math.floor(500 * odds) : 4500); await assert.rejects(() => R.startRace()); setDay(52); await R.callRace(); await assert.rejects(() => R.enterRace(bru.id, R.posterOf(52)[0].key), /wait/);
  // Sin nadie montado, los tramos los da el DJ. Y si pasa el día sin correrla, se devuelve.
  await R.startRace(); for (let i = 0; i < D.LEGS; i++) await press(last("cityRace"), "exp-city-leg"); assert.ok(last("cityRace").flags[ID].cityRace.end);
  await wipe({ day: 49 }); await R.enterRace(bru.id, a); await R.bet(ana.id, a, 700); setDay(50); for (const f of hooks[`${ID}.newDay`]) f(50); for (let i = 0; i < 8; i++) await tick(); assert.equal(purseCp(ana), 5000); assert.equal(purseCp(bru), 5000); assert.match(last().content, /money goes back/);
  assert.ok(!R.raceToday().on); await assert.rejects(() => R.bet(ana.id, a, 100), /day 56/); await R.callRace(); assert.ok(R.raceToday().on && !R.raceToday().bets.length);
  assert.equal(D.strideOf({ spd: 40, dc: 10 }, 10), 40); assert.equal(D.strideOf({ spd: 40, dc: 10 }, 10, true), 60); assert.equal(D.strideOf({ spd: 40, dc: 10 }, 5), 20); assert.equal(D.strideOf({ spd: 40, dc: 10 }, 5, true), 0); assert.equal(D.strideOf({ spd: 40, dc: 10 }, 6, true), 20);
}
// 7b. Los bajos fondos: todo, bien, mal y muy mal; una vez al día; los favores se ganan y se gastan; el mercado negro es de hoy.
{
  const x = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url))).EXP.City.Dive;
  assert.deepEqual(Object.keys(x), Object.keys(D.DIVES));
  for (const [key, a] of Object.entries(D.DIVE_ACTS)) {
    const [k, n] = key.split("."); assert.equal(!!x[k][n].Worse, !!a.worse, key); assert.equal(!!x[k][n].Bad, !!a.dc, key);
    for (const total of a.dc ? [30, a.dc - 1, a.dc - 9] : [0]) {
      await wipe(); if (a.needs) await updateJourney({ city: { favor: 1 } });
      await C.goOut(ana.id, "dive", key); const m = last("cityOut") ?? last(); if (a.dc) { next.push(total); await press(m, "exp-city-roll"); }
      const d = m.flags[ID].cityOut; assert.equal(d.end, total >= (a.dc ?? 0) ? "win" : "lose", key); clean(m.content); assert.doesNotMatch(m.content, /data-action/); assert.ok(ana.system.attributes.hp.value >= 1); assert.deepEqual(shown, []);
      if (total === a.dc - 9 && a.worse) assert.ok(m.content.includes(x[k][n].Worse.split("{name}")[0].slice(0, 12)), key);
      if (a.lose?.poison && total < a.dc) assert.ok(ana.effects.some(e => e.statuses?.includes("poisoned")));
      await assert.rejects(() => C.goOut(ana.id, "dive", key), a.needs ? /already been|owe you/ : /already been/);
    }
  }
  await wipe(); await assert.rejects(() => C.goOut(ana.id, "dive", "chalice.ask"), /owe you/); await C.goOut(ana.id, "dive", "chalice.stew"); next.push(20); await press(last("cityOut"), "exp-city-roll"); assert.equal(C.favors(), 1); setDay(52); assert.equal(C.favors(), 1, "un favor no caduca");
  assert.ok(!Shops.marketToday()); await C.goOut(ana.id, "dive", "chalice.ask"); assert.equal(C.favors(), 0); assert.ok(Shops.marketToday()); setDay(53); assert.ok(!Shops.marketToday());
}
// 8. La lista para salir: cuenta lo que falta, lo vende el mostrador y entonces deja de faltar.
{
  await wipe({ gold: 500 }); await setReserve({}); let d = L.departure(5); assert.equal(d.rows.find(r => r.key === "water").state, "bad"); assert.ok(d.short.food > 0 && d.short.repellent > 0 && !("canoes" in d.short));
  setState({ plan: { means: "canoe" } }); assert.ok(L.departure(5).short.canoes >= 1); setState({ plan: {} });
  const before = purseCp(ana), total = L.totalCost(d.short); assert.ok(total > 0); await L.buyStock(d.short, ana.id); assert.equal(purseCp(ana), before - total); clean(last().content);
  d = L.departure(5); assert.deepEqual(d.short, {}, "con lo comprado basta"); assert.ok(getReserve().repellent % 20 === 0); await assert.rejects(() => L.buyStock({}, ana.id)); await assert.rejects(() => L.buyStock({ water: -4, nada: 3 }, ana.id));
  // Sin recolectores hace falta agua para todos los días; con ellos, para tres.
  await setReserve({}); const dry = L.wanted(10).water; await setReserve({ catchers: 5 }); assert.ok(L.wanted(10).water < dry);
  assert.equal(L.stockCost("repellent", 21), 200); await updateJourney({ city: { sale: { day: getDay(), pct: 10 } } }); assert.equal(L.stockCost("repellent", 21), 180); setDay(53); assert.equal(L.stockCost("repellent", 21), 200, "la rebaja es de hoy");
  ana.system.attributes.exhaustion = 2; await setDiseaseStage(bru, "malaria", 1); d = L.departure(5); assert.equal(d.rows.find(r => r.key === "sick").state, "bad"); assert.match(d.rows.find(r => r.key === "tired").text, /\(2\)/);
}
// 9. Las tiendas: sin Armería se dice; con ella, solo entran en las que el DJ ha abierto.
{
  await wipe(); delete globalThis.ArmasAmpliadas; assert.equal(Shops.shopsState(), ""); globalThis.ArmasAmpliadas = {}; assert.equal(Shops.shopsState(), "old"); assert.deepEqual(Shops.openShops(), []);
  const list = [{ id: "a", name: "Volo", specialty: "volo", label: "Volo" }, { id: "b", name: "Secret Market", specialty: "blackMarket", label: "Black market" }], opened = [];
  globalThis.ArmasAmpliadas = { merchants: () => list, merchantPresets: () => [{ key: "voloShop", name: "V", specialty: "volo" }, { key: "herbalistShop", name: "H", specialty: "herbalist" }], openMerchant: (id) => opened.push(id), addMerchant: async () => { list.push({ id: "c", name: "H", specialty: "herbalist", label: "Herbalist" }); return "c"; } };
  await Shops.toggleShop("a", true); assert.deepEqual(Shops.openShops().map(m => m.id), ["a"]); assert.deepEqual(Shops.shopPresets().map(p => p.key), ["herbalistShop"]); await Shops.addShop("herbalistShop"); assert.deepEqual(Shops.openShops().map(m => m.id), ["a", "c"]);
  user.isGM = false; assert.throws(() => Shops.visitShop("b"), /closed/); Shops.visitShop("a"); assert.deepEqual(opened, ["a"]);
  user.isGM = true; await updateJourney({ city: { market: { day: getDay() } } }); user.isGM = false; Shops.visitShop("b"); assert.deepEqual(opened, ["a", "b"], "con el contacto hecho, hoy sí"); user.isGM = true; await updateJourney({ city: { market: { day: 1 } } }); user.isGM = false;
  const app = new V.CityApp(); app.view.tab = "shops"; assert.doesNotMatch(await app._renderHTML(), /Secret Market/); user.isGM = true; assert.match(await app._renderHTML(), /Secret Market/);
}
// 10. La ventana y la tarjeta, para el DJ y para un jugador, con y sin sitio donde estar.
{
  await wipe({ day: 49 }); await Shops.toggleShop("a", true); await C.callEvent("volo"); await R.bet(ana.id, R.posterOf()[0].key, 100); const app = new V.CityApp();
  for (const gm of [true, false]) for (const tab of ["today", "temples", "dives", "races", "shops", "leave"]) { user.isGM = gm; app.view.tab = tab; const h = clean(await app._renderHTML()); assert.match(h, /xp-frame/); if (!gm) assert.doesNotMatch(h, /data-city-(errands|chance|event|shop)\b|cityStart|cityCall|cityAddShop/, tab); }
  for (const gm of [true, false]) { user.isGM = gm; const h = clean(Hud.portCardHTML()); assert.match(h, /data-city-open="today"/); assert.match(h, /data-city-open="leave"/); assert.match(h, /data-city-visit="a"/); }
  // Un jugador fuera de la ciudad mira, pero no puede hacer nada.
  canvas.scene.name = "Cripta"; user.isGM = false; app.view.tab = "today"; assert.doesNotMatch(await app._renderHTML(), /data-action="cityGo"(?![^>]*disabled)/); await assert.rejects(() => L.buyStock({ water: 1 }, "fund")); user.isGM = true;
}
console.log("CITY_OK");
