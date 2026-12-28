/** 1.84.0: de día en Puerto Nyanzaru. Los ratos, el dinero, los templos, los sucesos, las carreras, la lista para salir y las tiendas. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, here, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const D = await imp("data/city"), S = await imp("stay"), C = await imp("city"), R = await imp("city-race"), L = await imp("departure"), Shops = await imp("city-shops"), V = await imp("apps/city-view"), N = await imp("city-notes"), X = await imp("city-scale"), J = await imp("inn-journal"), Hud = await imp("hud");
const { replaceJourney, readJourney, updateJourney } = await imp("journey"), { purseCp } = await imp("feats"), { getState } = await imp("state"), { setDiseaseStage, diseasesOf } = await imp("diseases"), { getDay } = await imp("toa"), { setReserve, getReserve } = await imp("supplies"), { STATS } = await imp("data/inns"), { SHELTER_GEAR_BY_KEY } = await imp("data/shelter-gear");
const [ana, bru, ciri] = members, ID = "expedicion-chult";
for (const a of members) { liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.isOwner = true; a.rollSkill = async (c) => { asked.push(c); return [{ total: next.shift() ?? 10 }]; }; a.rollSavingThrow = async (c) => { asked.push(c); return [{ total: next.shift() ?? 10 }]; }; }
const next = [], asked = [], shown = [];
game.socket = { emit() {}, on() {} }; game.users.filter = () => [{ id: "gm" }]; game.users[Symbol.iterator] = () => [user][Symbol.iterator](); ui.notifications.error = (m) => shown.push(m); ui.notifications.info = (m) => shown.push(m);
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
// 3. Preguntar: cada sitio da lo suyo, va a la libreta y la verdad solo la recibe el DJ.
{
  const x = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url))).EXP.City, ask = async (who, key, total, about = "") => { await C.goOut(who.id, "ask", key, about); next.push(total); const m = last("cityOut"); await press(m, "exp-city-roll"); return m; };
  await wipe({ gold: 500 }); await C.setCityConf({ errands: 6 });
  // Rumores: tres al día entre todos, sin repetir, y con 17 o más, dos de una vez.
  let m = await ask(ana, "souk", 13); assert.equal(N.notes().length, 1); m = await ask(ana, "docks", 17); assert.equal(N.notes().length, 3); await ask(ana, "souk", 12); assert.equal(N.notes().length, 4);
  assert.equal(new Set(N.notes().map(n => n.text)).size, 4); assert.ok(N.notes().every(n => n.who === ana.name && n.where && n.day === 51 && !n.verdict));
  const truths = all().filter(q => q.flags[ID].kind === "cityTruth"), said = all().filter(q => !q.whisper.length); assert.equal(truths.length, 4); assert.ok(truths.every(q => q.whisper.length));
  for (const q of said) { clean(q.content); for (const l of Object.values(x.Lead)) assert.ok(!q.content.includes(l.Truth)); }
  await assert.rejects(() => C.goOut(bru.id, "ask", "souk"), /same stories/);
  // Comprobarlo: en la Ciudad Vieja, si sale; el DJ elige, y entonces lo leen todos y queda apuntado.
  const id = N.notes()[1].id; m = await ask(bru, "oldCity", 15, id); const card = last(); assert.ok(card.whisper.length); assert.match(card.content, /exp-city-verdict/); assert.ok(m.content.includes(N.noteById(id).text)); assert.equal(N.noteById(id).verdict, "");
  await press(card, "exp-city-verdict", { note: id, v: "written" }); assert.ok(["true", "false", "half"].includes(N.noteById(id).verdict)); assert.ok(N.noteById(id).said); assert.ok(!last().whisper.length); await assert.rejects(() => C.goOut(bru.id, "ask", "oldCity", id));
  user.isGM = false; await assert.rejects(() => C.giveVerdict(N.notes()[0].id, "true")); user.isGM = true;
  // Lo borrado no vuelve a salir.
  const gone = N.notes()[0].src; await N.dropNote(N.notes()[0].id); setDay(52); for (let i = 0; i < 3; i++) await ask(ana, "souk", 12); assert.ok(!N.notes().some(n => n.src === gone));
  // El tiempo de mañana: el que hará, y una sola vez.
  m = await ask(ciri, "umbrellas", 12); assert.match(m.content, /Tomorrow: /); const f = getState().forecast; assert.ok(f.read.ok && f.day === 53); await assert.rejects(() => C.goOut(ana.id, "ask", "umbrellas"), /tomorrow's weather/);
  // Los archivos: hace falta un lugar; baja la CD de orientarse solo yendo allí, y con 17 o más, el doble.
  await wipe({ gold: 500 }); await C.setCityConf({ errands: 6 }); await assert.rejects(() => C.goOut(ana.id, "ask", "archive"), /need a place/);
  await N.addNote({ text: "Something nests at Kir Sabal, near Mbala.", where: "Table" }); assert.deepEqual(N.askablePlaces().sort(), ["kirSabal", "mbala"]);
  await ask(ana, "archive", 13, "kirSabal"); assert.equal(N.knownPath("kirSabal"), 1); assert.deepEqual(N.pathParts("nav"), []); setState({ plan: { destination: { key: "0001-0001", label: "Kir Sabal" } } }); assert.deepEqual(N.pathParts("nav").map(q => q.value), [-1]); assert.deepEqual(N.pathParts("hunt"), []);
  await ask(ana, "archive", 18, "kirSabal"); assert.deepEqual(N.pathParts("nav").map(q => q.value), [-2]); assert.ok(!N.askablePlaces().includes("kirSabal")); await assert.rejects(() => C.goOut(ana.id, "ask", "archive", "kirSabal"), /already read/); setState({ plan: {} });
  // Con la tabla de la aventura en la mesa, los muelles sacan de ahí primero; sin repetirse y con su verdad aparte.
  await wipe({ gold: 500 }); game.tables = [{ name: "Rumors of Chult", results: [{ id: "r1", description: "<p>A tower burns by day. <strong>(False: it is a kiln.)</strong></p>" }, { id: "r2", text: "The river hums before a storm at night." }] }]; await N.loadToaRumors(); await C.setCityConf({ errands: 6 });
  await ask(ana, "docks", 20); assert.deepEqual(N.notes().map(n => n.src).sort(), ["toa:r1", "toa:r2"]); assert.equal(N.truthOf(N.notes().find(n => n.src === "toa:r1")), "False: it is a kiln."); assert.ok(!N.notes().some(n => n.text.includes("kiln"))); assert.equal(N.verdictOf("False: x"), "false"); 
  // La tabla original no dice qué es cierto: lo pone el módulo, por su id, y solo para el DJ.
  await wipe({ gold: 500 }); game.tables = [{ name: "Chult Rumors", results: [{ id: D.TOA_TRUTHS[0], description: "Some birds hold somebody up a cliff." }] }]; await N.loadToaRumors(); await ask(ana, "docks", 12); assert.match(N.truthOf(N.notes()[0]), /^Partly true/); assert.ok(!N.readable(N.notes()[0])); assert.equal(await C.giveVerdict(N.notes()[0].id, "written"), false); assert.equal(await C.giveVerdict(N.notes()[0].id, "half"), "half"); assert.doesNotMatch(last().content, /Mwaxanar/); assert.ok(!all().some(q => !q.whisper.length && /Mwaxanar/.test(q.content))); for (const id of D.TOA_TRUTHS) assert.ok(["true", "half", "false"].includes(N.verdictOf(x.Toa[id])), id); assert.deepEqual(Object.keys(x.Toa).sort(), [...D.TOA_TRUTHS].sort()); game.tables = []; await N.loadToaRumors();
  // Lo que cuenta el DJ de una posada también se apunta, una vez.
  await wipe(); for (let i = 0; i < 2; i++) for (const h of hooks[`${ID}.rumorTold`]) h({ text: "A barrel is missing.", where: "Inn", src: "inn:lizard:0" }); for (let i = 0; i < 6; i++) await tick(); assert.equal(N.notes().length, 1);
  // En la Ciudad Vieja, si va muy mal, roban; y nunca más de lo que hay.
  await wipe({ gold: 0 }); ana.system.currency.sp = 5; await N.addNote({ text: "Anything at all, really." }); m = await ask(ana, "oldCity", 3); assert.equal(purseCp(ana), 0); clean(m.content);
  // Desde la ventana, a quien le toca tirar se le abre la tirada; si la cierra, la tarjeta espera.
  await wipe(); next.push(16); assert.ok(await C.goAndRoll(ana.id, "work", "docks")); assert.equal(last("cityOut").flags[ID].cityOut.end, "win"); assert.match(C.cityLog()[0].text, /^Dockhand\. /); bru.rollSkill = async () => null; await C.goAndRoll(bru.id, "ask", "souk"); assert.equal(last("cityOut").flags[ID].cityOut.end, ""); bru.rollSkill = ana.rollSkill;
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
  await assert.rejects(() => C.serve(ana.id, "truth"), /no rumor left/); await N.addNote({ text: "They say the well is deep." }); await N.addNote({ text: "They say the well is dry." }); await C.serve(ana.id, "truth", N.notes()[0].id); const vc = all().filter(q => /exp-city-verdict/.test(q.content)); assert.equal(vc.length, 1); assert.ok(vc[0].whisper.length && vc[0].content.includes("deep") && !vc[0].content.includes('data-v="written"')); await press(vc[0], "exp-city-verdict", { note: N.notes()[0].id, v: "half" }); assert.equal(N.notes()[0].verdict, "half");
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
// 6b. Nivel y Picadora: CD, rivales, daño y oro cambian juntos, y lo dicen igual la ventana, la tarjeta y la tirada.
{
  const lvl = (n) => { for (const a of members) (a.system.details ??= {}).level = n; }, grind = (on) => settings.set(`${ID}.meatgrinder`, on);
  await wipe({ gold: 500 }); lvl(4); assert.deepEqual(X.scaleNow(), { t: 0, g: false }); lvl(5); assert.equal(X.scaleNow().t, 1); lvl(11); assert.equal(X.scaleNow().t, 2); lvl(20); assert.equal(X.scaleNow().t, 3);
  lvl(5); assert.equal(X.damageOf("1d6"), "2d6"); assert.equal(X.dcOf(12), 13); assert.equal(X.dcOf(undefined), undefined); grind(true); assert.equal(X.damageOf("1d6"), "3d6"); assert.equal(X.damageOf("2d6"), "5d6"); assert.equal(X.dcOf(12), 15); assert.equal(X.gainOf(100), 300); assert.equal(X.lossOf(-100), -200);
  assert.deepEqual(C.rivalNow("novice"), { bonus: 3 + 2 + 2, prize: 4500, dmg: "3d6" });
  const app = new V.CityApp(); app.view.who = ana.id; const h = clean(await app._renderHTML()); assert.match(h, /DC 15; with 20/); assert.match(h, /\+7 on each bout\. Losing one costs 3d6 damage\. Prize: 45 gp/); assert.match(h, /Meat Grinder/); app.view.tab = "dives"; assert.match(await app._renderHTML(), /DC 17/);
  // La tarjeta se queda con lo suyo aunque suban de nivel antes de tirar.
  await C.goOut(ana.id, "ask", "souk"); const m = last("cityOut"); assert.match(m.content, /DC 15/); lvl(17); grind(false); next.push(14); await press(m, "exp-city-roll"); assert.equal(m.flags[ID].cityOut.end, "lose");
  lvl(5); await C.callEvent("alarm"); const e = last("cityEvent"); assert.match(e.content, /DC 15/); next.push(15); await press(e, "exp-city-event", { opt: "gate" }); assert.equal(e.flags[ID].cityEvent.end, "win");
  // La casa sigue sin perder en ningún tramo.
  for (const n of [1, 5, 11, 17]) for (const g of [false, true]) { lvl(n); grind(g); for (const d of [7, 49, 70]) assert.ok(R.posterOf(d).reduce((q, x) => q + 1 / x.odds, 0) > 1); }
  grind(false); lvl(undefined);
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
  await wipe({ day: 49 }); await Shops.toggleShop("a", true); await C.callEvent("volo"); await N.addNote({ text: "They say Kir Sabal has wings.", where: "Table", src: "lead:3" }); await R.bet(ana.id, R.posterOf()[0].key, 100); const app = new V.CityApp();
  for (const gm of [true, false]) for (const tab of ["today", "notes", "temples", "dives", "races", "shops", "leave"]) { user.isGM = gm; app.view.tab = tab; const h = clean(await app._renderHTML()); assert.match(h, /xp-frame/); if (!gm) assert.doesNotMatch(h, /data-city-(errands|chance|event|shop)\b|cityVerdict|cityDropNote|cityAddNote|cityStart|cityCall|cityAddShop/, tab); }
  for (const gm of [true, false]) { user.isGM = gm; const h = clean(Hud.portCardHTML()); assert.match(h, /data-city-open="today"/); assert.match(h, /data-city-open="leave"/); assert.match(h, /data-city-visit="a"/); }
  // Un jugador fuera de la ciudad mira, pero no puede hacer nada.
  canvas.scene.name = "Cripta"; user.isGM = false; app.view.tab = "today"; assert.doesNotMatch(await app._renderHTML(), /data-action="cityGo"(?![^>]*disabled)/); await assert.rejects(() => L.buyStock({ water: 1 }, "fund")); user.isGM = true;
}
console.log("CITY_OK");
