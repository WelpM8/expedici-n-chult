/**
 * Las carreras de dinosaurios de Puerto Nyanzaru (1.84.0). Son semanales (`RACE_EVERY`), o cuando el DJ quiera.
 *
 * Las de cada semana salen del número del día: todos ven los mismos cuatro y nadie lo guarda. Se corre en cuatro tramos, en una sola
 * tarjeta: quien monta tira Trato con animales (seguro o forzando) y a los demás los llevan los jinetes de la casa. Se guarda en
 * `journey.city.race`: `{ day, called, bets, riders, running, done }`. Las cifras, en `data/city.mjs`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { BET_MAX, BET_MIN, FIELD, HOUSE, JOCKEY, LEGS, ODDS, PRIZES, RACE_EVERY, RIDE_CP, RIDE_EVERY, RIDE_TIME, RUNNERS, STRIDE, strideOf } from "./data/city.mjs";
import { jockeyOf, runnerOf, scaleNow } from "./city-scale.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { coins, earn, mustBeInCity, owns, queued } from "./stay.mjs";
import { innMood } from "./temper.mjs";
import { getDay } from "./toa.mjs";
import { C, cityOf, esc, evaluate, logCity, mayRoll, memberById, needGM, needTime, pay, payMode, rollFor, saveCity, spendTime } from "./city.mjs";

/* -------------------------------------------- */
/*  El cartel y lo que paga cada uno            */
/* -------------------------------------------- */

/** Números que salen siempre iguales de la misma semilla. */
function seeded(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const D20 = (rnd) => 1 + Math.floor(rnd() * 20);
const posters = new Map(), RUNS = 3000;
const aniOf = (id) => Number(game.actors.get(id)?.system?.skills?.ani?.total) || 0;
/** Los cuatro de ese día: salen del número del día. */
function fieldOf(day) {
  const rnd = seeded(day + 1), pool = Object.keys(RUNNERS), field = [];
  while (field.length < FIELD) field.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return field;
}
/**
 * El cartel, con lo que se paga por acertar cada uno: `[{ key, odds }]`. La casa corre la carrera tres mil veces antes de abrir la
 * ventanilla, y cuenta con quién monta: si uno del grupo gobierna bien al animal, ese paga menos.
 */
export function posterOf(day = getDay(), riders = raceToday(day).riders) {
  const field = fieldOf(day), mods = field.map(k => { const by = riders.find(x => x.runner === k); return by ? aniOf(by.actor) : null; }), sc = scaleNow(), house = jockeyOf(JOCKEY, sc), id = `${day}:${mods}:${sc.t}${sc.g}`;
  if (posters.has(id)) return posters.get(id);
  const rnd = seeded(day + 101), wins = field.map(() => 0);
  for (let i = 0; i < RUNS; i++) {
    let best = 0, far = -1;
    field.forEach((k, n) => {
      let at = rnd();
      // El jinete de la casa no fuerza; de uno del grupo se espera que lo haga siempre que pueda.
      for (let l = 0; l < LEGS; l++) { const push = mods[n] !== null && l % 2 === 0, base = strideOf(runnerOf(RUNNERS[k], sc), (push ? Math.max(D20(rnd), D20(rnd)) : D20(rnd)) + (mods[n] ?? house), push); at += base ? base + D20(rnd) : 0; }
      if (at > far) { far = at; best = n; }
    });
    wins[best]++;
  }
  const poster = field.map((key, n) => { const fair = HOUSE * RUNS / Math.max(1, wins[n]); return { key, odds: ODDS.filter(x => x <= fair).at(-1) ?? ODDS[0] }; });
  if (posters.size > 40) posters.clear();
  posters.set(id, poster);
  return poster;
}
export const runnerName = (key) => C(`Runner.${key}.Name`);

/** `{ day, on, called, bets, riders, running, done }` de hoy. */
export function raceToday(day = getDay()) {
  const r = cityOf().race, mine = r?.day === day ? r : {};
  return { day, called: !!mine.called, on: day % RACE_EVERY === 0 || !!mine.called, bets: mine.bets ?? [], riders: mine.riders ?? [], running: !!mine.running, done: !!mine.done };
}
export const nextRace = (day = getDay()) => day + ((RACE_EVERY - (day % RACE_EVERY)) % RACE_EVERY);
/** Se escribe entera: las listas se sustituyen y no queda nada de otro día. */
async function saveRace(patch) { const { on: _on, ...r } = raceToday(); await saveCity({ race: { ...r, ...patch } }); }
export async function callRace() { needGM(); mustBeInCity(); return queued(() => saveRace({ called: true })); }
const openRace = () => { const r = raceToday(); if (!r.on) throw new Error(C("Err.NoRace", { day: nextRace() })); if (r.done || r.running) throw new Error(C("Err.RaceShut")); return r; };

/* -------------------------------------------- */
/*  Apostar y montar                            */
/* -------------------------------------------- */

export const bet = (actorId, runner, cp) => asGM("cityBet", { actorId, runner, cp });
async function betImpl({ actorId, runner, cp }, from) {
  const actor = memberById(actorId), n = Math.round(Number(cp));
  if (!actor || !RUNNERS[runner]) throw new Error(C("Err.What"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  const r = openRace(), odds = posterOf().find(x => x.key === runner)?.odds;
  if (!odds) throw new Error(C("Err.What"));
  if (!(n >= BET_MIN && n <= BET_MAX)) throw new Error(C("Err.Bet", { min: coins(BET_MIN), max: coins(BET_MAX) }));
  if (r.bets.some(b => b.actor === actor.id)) throw new Error(C("Err.OneBet", { name: actor.name }));
  // Quien monta solo puede apostar por el suyo: nadie cobra por perder.
  if (r.riders.some(x => x.actor === actor.id && x.runner !== runner)) throw new Error(C("Err.OwnRunner", { name: actor.name }));
  await pay(actor, n);
  await saveRace({ bets: [...r.bets, { actor: actor.id, name: actor.name, runner, cp: n, odds, payer: payMode() }] });
  return true;
}
export const rideWait = (actor) => { const last = Number(actor.getFlag?.(MODULE_ID, "rodeDay") ?? -99); return Math.max(0, RIDE_EVERY - (getDay() - last)); };
export const enterRace = (actorId, runner) => asGM("cityEnter", { actorId, runner });
async function enterImpl({ actorId, runner }, from) {
  const actor = memberById(actorId);
  if (!actor || !posterOf().some(x => x.key === runner)) throw new Error(C("Err.What"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  const r = openRace();
  if (r.riders.some(x => x.runner === runner || x.actor === actor.id)) throw new Error(C("Err.Ridden"));
  if (r.bets.some(b => b.actor === actor.id)) throw new Error(C("Err.OwnRunner", { name: actor.name }));
  // Lo que se paga depende del jinete: con apuestas hechas ya no se cambia.
  if (r.bets.some(b => b.runner === runner)) throw new Error(C("Err.BetsIn"));
  if (rideWait(actor)) throw new Error(C("Err.RodeLately", { name: actor.name, n: rideWait(actor) }));
  needTime(actor, RIDE_TIME);
  await pay(actor, RIDE_CP);
  await spendTime(actor, RIDE_TIME, "ride");
  await actor.setFlag(MODULE_ID, "rodeDay", getDay());
  await saveRace({ riders: [...r.riders, { actor: actor.id, name: actor.name, runner, cp: RIDE_CP, payer: payMode() }] });
  return true;
}

/* -------------------------------------------- */
/*  La carrera                                  */
/* -------------------------------------------- */

/** El DJ da la salida: se cierran las apuestas. Si se borró la tarjeta a medias, vuelve a empezar. */
export function startRace() {
  needGM();
  mustBeInCity();
  return queued(async () => {
    const r = raceToday();
    if (!r.on) throw new Error(C("Err.NoRace", { day: nextRace() }));
    if (r.done) throw new Error(C("Err.RaceShut"));
    const d = { day: getDay(), sc: scaleNow(), leg: 0, field: posterOf().map(x => { const by = r.riders.find(y => y.runner === x.key); return { key: x.key, odds: x.odds, at: 0, rider: by?.actor ?? "", name: by?.name ?? "", pushed: false, did: "" }; }), acts: [], log: [C("Race.Go")], end: false };
    await saveRace({ running: true });
    await postCard(raceCard(d), { flags: { kind: "city", cityRace: d } });
    return true;
  });
}
const order = (d) => [...d.field].sort((a, b) => b.at - a.at);
/** La pista más larga posible, para que las barras no se muevan de escala a mitad de carrera. */
const trackOf = (d) => Math.max(LEGS * (Math.max(...d.field.map(x => RUNNERS[x.key].spd)) + 20), ...d.field.map(x => x.at));
// El avance va en clases de 5 en 5 %: los estilos en línea no siempre pasan la limpieza del chat.
function raceCard(d) {
  const place = order(d), end = trackOf(d);
  const lanes = d.field.map(x => `<li class="is-${x.did || "wait"}${d.leg && place[0] === x ? " is-first" : ""}"><span><strong>${esc(runnerName(x.key))}</strong>${x.name ? ` <small>${esc(x.name)}</small>` : ""}</span><b>${d.leg ? esc(C("Feet", { n: Math.round(x.at) })) : ""}</b><i class="xc-at-${Math.round(20 * x.at / end)}" inert></i></li>`).join("");
  const waiting = d.end ? [] : d.field.filter(x => x.rider && !d.acts.some(a => a.runner === x.key));
  const buttons = d.end ? [] : [...waiting.flatMap(x => [{ action: "exp-city-ride", label: C("Race.Steady", { name: x.name, dc: runnerOf(RUNNERS[x.key], d.sc).dc }), icon: "fa-solid fa-hand", data: { runner: x.key } },
    ...(x.pushed ? [] : [{ action: "exp-city-ride", label: C("Race.Push", { name: x.name }), icon: "fa-solid fa-bolt", data: { runner: x.key, push: 1 } }])]),
    { action: "exp-city-leg", label: C(d.leg ? "Race.Next" : "Race.First", { n: d.leg + 1 }), icon: "fa-solid fa-forward-step", gmOnly: true }];
  return card({ icon: "fa-solid fa-flag-checkered", kind: "city", tone: d.end ? "good" : "", title: C("Race.Title"), subtitle: d.end ? C("Race.Over") : d.leg ? C("Race.Leg", { n: d.leg, of: LEGS }) : C("Race.Ready"), body: `<ol class="xc-track">${lanes}</ol>${d.log.map(t => `<p>${esc(t)}</p>`).join("")}`, buttons });
}
const raceMessage = (id) => { const message = game.messages.get(id), was = message?.flags?.[MODULE_ID]?.cityRace; return was && !was.end && was.day === getDay() ? { message, was } : null; };
async function ride(message, runner, push) {
  const d = message?.flags?.[MODULE_ID]?.cityRace, x = d?.field.find(y => y.key === runner), actor = game.actors.get(x?.rider);
  if (!x || d.end || !actor || !mayRoll(actor)) return;
  const total = await rollFor(actor, { skills: ["ani"] }, runnerOf(RUNNERS[runner], d.sc).dc, push);
  if (total !== null) await asGM("cityRide", { messageId: message.id, leg: d.leg, runner, push, total });
}
async function rideImpl({ messageId, leg, runner, push, total }, from) {
  const r = raceMessage(messageId), x = r?.was.field.find(y => y.key === runner), actor = game.actors.get(x?.rider), n = Number(total);
  if (!actor || r.was.leg !== leg || !Number.isFinite(n) || r.was.acts.some(a => a.runner === runner)) return false;
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const d = { ...r.was, acts: [...r.was.acts, { runner, total: n, push: !!push && !x.pushed }] };
  // Con todos los jinetes del grupo listos, el tramo sale solo.
  return d.field.every(y => !y.rider || d.acts.some(a => a.runner === y.key)) ? runLeg(r.message, d) : save(r.message, d);
}
async function save(message, d) { await message.update({ content: raceCard(d), [`flags.${MODULE_ID}.cityRace`]: d }); return d; }
/** El DJ: que corra el tramo. Por quien no haya tirado se tira aquí, sin forzar. */
async function legImpl({ messageId, leg }, from) {
  const r = raceMessage(messageId);
  if (from && !game.users?.get?.(from)?.isGM) throw new Error(loc("Errors.gmOnly"));
  return r && r.was.leg === leg ? runLeg(r.message, r.was) : false;
}
async function runLeg(message, d) {
  const lead = d.leg ? order(d)[0].key : "", field = [], said = [];
  for (const x of d.field) {
    const act = d.acts.find(a => a.runner === x.key), who = runnerOf(RUNNERS[x.key], d.sc), mod = x.rider ? aniOf(x.rider) : jockeyOf(JOCKEY, d.sc);
    const push = !!act?.push, total = act ? act.total : await evaluate(`1d20 + ${mod}`), base = strideOf(who, total, push);
    const did = total >= who.dc ? (push ? "push" : "run") : base ? "slow" : "bolt";
    field.push({ ...x, at: Math.round((x.at + (base ? base + await evaluate(STRIDE) : 0)) * 10) / 10, pushed: push, did });
    if (["push", "bolt"].includes(did)) said.push(C(`Race.${did === "push" ? "Surge" : "Bolt"}.${1 + (d.leg % 2)}`, { name: runnerName(x.key), rider: x.name }));
  }
  const next = { ...d, leg: d.leg + 1, field, acts: [] }, first = order(next)[0], slow = field.filter(x => x.did === "slow");
  next.log = [...said, ...(slow.length ? [C("Race.Slow", { who: slow.map(x => runnerName(x.key)).join(", ") })] : []), C(first.key === lead ? "Race.Holds" : lead ? "Race.Takes" : "Race.Leads", { name: runnerName(first.key) })];
  if (next.leg >= LEGS) await finish(next);
  return save(message, next);
}
async function finish(d) {
  const place = order(d), r = raceToday(d.day), won = r.bets.filter(b => b.runner === place[0].key);
  d.end = true;
  d.log = [C(place[0].at - place[1].at < 15 ? "Race.Photo" : "Race.Won", { name: runnerName(place[0].key), second: runnerName(place[1].key) })];
  for (const [i, x] of place.entries()) {
    const by = r.riders.find(y => y.runner === x.key), actor = by && game.actors.get(by.actor);
    if (!actor) continue;
    if (PRIZES[i]) await earn(actor, PRIZES[i], { payer: by.payer });
    d.log.push(C(PRIZES[i] ? "Race.Prize" : "Race.NoPrize", { name: by.name, n: i + 1, total: coins(PRIZES[i] ?? 0) }));
    if (!i) for (const m of await innMood([actor.id], { cap: 1 })) d.log.push(loc("Inn.CheeredWho", { name: m.name, before: m.before, now: m.value }));
  }
  for (const b of won) { const actor = game.actors.get(b.actor), cp = Math.floor(b.cp * b.odds); if (actor) { await earn(actor, cp, { payer: b.payer }); d.log.push(C("Race.BetWon", { name: b.name, total: coins(cp) })); } }
  const lost = r.bets.filter(b => !won.includes(b));
  if (lost.length) d.log.push(C("Race.BetLost", { who: lost.map(b => b.name).join(", ") }));
  await saveRace({ running: false, done: true });
  await logCity(`${C("Race.Title")}. ${d.log.slice(0, 1 + r.riders.length).join(" ")}`);
}
/** Pasó el día y no se corrió: se devuelve todo. */
async function refund(day) {
  const r = cityOf().race;
  if (!r || r.done || r.day >= day || !(r.bets?.length || r.riders?.length)) return false;
  const back = [...r.bets, ...r.riders];
  await saveCity({ race: { ...r, bets: [], riders: [], running: false, done: true } });
  for (const b of back) { const actor = game.actors.get(b.actor); if (actor) await earn(actor, b.cp, { payer: b.payer }); }
  await postCard(card({ icon: "fa-solid fa-flag-checkered", kind: "city", title: C("Race.Title"), subtitle: C("Race.Off"), body: `<p>${esc(C("Race.Refund", { who: back.map(b => `${b.name} (${coins(b.cp)})`).join(", ") }))}</p>` }), { flags: { kind: "city" } });
  return true;
}

export function initRaces() {
  register("cityBet", (p, from) => queued(() => betImpl(p, from)));
  register("cityEnter", (p, from) => queued(() => enterImpl(p, from)));
  register("cityRide", (p, from) => queued(() => rideImpl(p, from)));
  register("cityLeg", (p, from) => queued(() => legImpl(p, from)));
  Hooks.on(`${MODULE_ID}.newDay`, (day) => { if (isAuthority()) queued(() => refund(day)).catch(err => console.warn(`${MODULE_ID} | carreras`, err)); });
  const say = (p) => p?.catch?.(err => ui.notifications?.error?.(err.message));
  Hooks.on(`${MODULE_ID}.cardAction`, (action, message, button) => {
    if (action === "exp-city-ride") return say(ride(message, button?.dataset?.runner, !!button?.dataset?.push));
    if (action === "exp-city-leg" && game.user.isGM) return say(asGM("cityLeg", { messageId: message.id, leg: message.flags?.[MODULE_ID]?.cityRace?.leg }));
  });
}
