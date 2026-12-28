/**
 * Ventana de Puerto Nyanzaru (1.84.0): lo que se puede hacer hoy, lo que han oído, los templos, los bajos fondos, las carreras, las tiendas y la lista para salir. Los
 * jugadores actúan por los suyos; el DJ, por todos, y decide abajo cuántas salidas caben en un día. La lógica, en `city.mjs`,
 * `city-race.mjs`, `city-shops.mjs` y `departure.mjs`. Se abre desde la tarjeta del mapa, el Panel o la ventana de las posadas.
 */
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { ASK, ASK_DC, ASK_MAX, ASK_MORE, BLESSINGS, BLESS_CP, DIVES, FAVOR_MAX, ERRAND_STEPS, EVENTS, EVENT_KEYS, EVENT_STEPS, JOBS, PRIZES, RIDE_CP, RIDE_EVERY, RIVALS, RUNNERS, SERVICES, TRIP_DAYS, WAGES, WATER_DAYS } from "../data/city.mjs";
import { C, OUTINGS, bless, blessText, blessedBy, blessedToday, callEvent, cityConf, cityOf, bestMod, cityLog, esc, favors, giveVerdict, goAndRoll, rivalNow, outingBlocked, serve, serviceBlocked, setCityConf, skillsFor, timeLeft, timeOf, townsfolk, whoActs } from "../city.mjs";
import { VERDICTS, addNote, askablePlaces, dropNote, noteById, notes, openNotes, placesIn, truthOf } from "../city-notes.mjs";
import { placeName } from "../guide-places.mjs";
import { dcOf, partyLevel, runnerOf, scaleNow } from "../city-scale.mjs";
import { bet, callRace, enterRace, nextRace, posterOf, raceToday, rideWait, runnerName, startRace } from "../city-race.mjs";
import { addShop, allShops, openShops, shopIcon, shopPresets, shopsState, toggleShop, visitShop } from "../city-shops.mjs";
import { BUY_MAX, buyStock, departure, purseText, stockCost, stockLb, totalCost, tripDays } from "../departure.mjs";
import { STOCK_KEYS, unitLb } from "../data/supplies.mjs";
import { eachOf, stockPrice } from "../prices.mjs";
import { getReserve } from "../supplies.mjs";
import { openPrices } from "./prices-app.mjs";
import { burdenHTML, wireBurden } from "./burden-view.mjs";
import { diseasesOf } from "../diseases.mjs";
import { openHGClinic } from "../hg-bridge.mjs";
import { currentRoute } from "../route.mjs";
import { getState } from "../state.mjs";
import { coins, getStay, inCity, purseOf } from "../stay.mjs";
import { getDay, members, party } from "../toa.mjs";
import { expDialog, xpBtn, xpChip, xpEmpty, xpFoot, xpGuide, xpIconBtn, xpPlaque, xpSection } from "../ui.mjs";
import { openInn } from "./stay-view.mjs";

const { ApplicationV2 } = foundry.applications.api;
const run = (fn) => async function (event, target) {
  try { await fn.call(this, event, target); }
  catch (err) { ui.notifications.error(err.message); }
  finally { if (this.rendered) this.render(); }
};
const TABS = [["today", "fa-solid fa-sun"], ["notes", "fa-solid fa-book-bookmark"], ["temples", "fa-solid fa-place-of-worship"], ["dives", "fa-solid fa-dice"], ["races", "fa-solid fa-flag-checkered"], ["shops", "fa-solid fa-store"], ["leave", "fa-solid fa-list-check"]];
const options = (list, now, label) => list.map(k => `<option value="${esc(k)}"${String(k) === String(now) ? " selected" : ""}>${esc(label(k))}</option>`).join("");
const mine = () => townsfolk().filter(a => game.user.isGM || a.isOwner);
/** ¿Se puede hacer algo ahora? "" o el aviso. */
const shut = () => (getState().phase !== PHASE.IDLE ? C("View.Busy") : !inCity() && !game.user.isGM ? C("View.Away") : "");
/** Un renglón: icono, nombre, lo que hace, la historia y su botón. */
const line = ({ icon, name, does = "", lore = "", price = "", buttons = "", spent = false, extra = "" }) => `<li class="xi-line${spent ? " is-spent" : ""}"><span class="xi-noimg"><i class="${icon}" inert></i></span><div class="xi-what"><strong>${esc(name)}</strong>${does ? `<p class="xi-does">${esc(does)}</p>` : ""}${lore ? `<p class="xi-lore">${esc(lore)}</p>` : ""}${extra}</div><div class="xi-buy">${price ? `<b class="xi-price">${esc(price)}</b>` : ""}${buttons ? `<span>${buttons}</span>` : ""}</div></li>`;
const block = (title, lines, note = "") => `<section class="xi-list"><h4>${esc(title)}</h4>${note ? `<p class="xp-sub">${esc(note)}</p>` : ""}<ul>${lines.join("")}</ul></section>`;

/** Para quién se elige: una ficha por personaje, con las salidas que le quedan, y la bolsa del elegido. */
function whoHTML(who, { time = true } = {}) {
  const purse = purseOf(who), left = timeLeft(who), of = cityConf().errands, b = blessedBy(who), all = mine();
  const people = all.length > 1 ? `<div class="xi-chips xc-who" role="group" aria-label="${esc(C("View.For"))}">${all.map(a => `<button type="button" data-action="cityWho" data-actor="${a.id}" aria-pressed="${a.id === who.id}" data-tooltip="${esc(C("Hud.Left", { name: a.name, n: timeLeft(a) }))}"><img src="${esc(a.img)}" alt="">${esc(a.name)}<b>${timeLeft(a)}</b></button>`).join("")}</div>` : "";
  return `${people}<div class="xi-pick">${xpChip({ icon: "fa-solid fa-coins", label: purse.name ? loc("Inn.PurseFund", { name: purse.name, total: coins(purse.cp) }) : loc("Inn.Purse", { total: coins(purse.cp) }) })}`
    + (time ? xpChip({ icon: "fa-solid fa-hourglass-half", label: left ? C("View.Left", { n: left, of }) : C("View.LeftNone"), tip: C("View.LeftTip"), tone: left ? "jade" : "" }) : "")
    + (b ? xpChip({ icon: "fa-solid fa-hands-praying", label: C("View.Blessed", { what: b.name }), tone: "jade" }) : "") + `</div>`;
}

/* ---------- hoy ---------- */

const OUT_ICON = { work: "fa-solid fa-hammer", ask: "fa-solid fa-comments", arena: "fa-solid fa-shield-halved", relax: "fa-solid fa-umbrella-beach" };
/** Los oficios que se enseñan de entrada: los que mejor se le dan. El resto, plegados. */
const BEST_JOBS = 3;
const signed = (n) => `${n < 0 ? "−" : "+"}${Math.abs(n)}`;
function goBtn(who, kind, key, name, no, about = "") {
  const blocked = no || outingBlocked(who, kind, key, about);
  return { blocked, html: xpIconBtn({ action: "cityGo", icon: "fa-solid fa-person-walking", tip: blocked || `${who.name}: ${name}`, data: { kind, key, actor: who.id, about }, disabled: !!blocked }) };
}
/** Preguntar: qué se saca en cada sitio y, si hace falta, por qué lugar se pregunta. */
function askLine(who, k, no, view) {
  const a = ASK[k], name = C(`Ask.${k}.Name`), does = `${C(`Gives.${a.gives}`)} ${skillsFor(who, a.skills)}.`, base = { icon: a.icon, name, does, lore: C(`Ask.${k}.Lore`), price: coins(a.cp) };
  if (a.gives === "check") { const n = openNotes().length; return line({ ...base, spent: !n, buttons: xpIconBtn({ action: "cityTab", icon: "fa-solid fa-book-bookmark", tip: C(n ? "Notes.PickOne" : "Err.NoRumor"), data: { tab: "notes" }, disabled: !n }) }); }
  const places = a.gives === "place" ? askablePlaces() : [], about = places.includes(view.place) ? view.place : places[0] ?? "", { blocked, html } = goBtn(who, "ask", k, name, no, about);
  const pick = places.length ? `<label class="xp-inline xc-about"><span>${esc(C("AboutLabel"))}</span><select data-city-place>${options(places, about, placeName)}</select></label>` : "";
  return line({ ...base, extra: pick, buttons: html, spent: !!blocked });
}
function todayHTML(who, view) {
  const no = shut(), tip = { work: { least: coins(WAGES[0][1]), most: coins(WAGES.at(-1)[1]) }, ask: { dc: dcOf(ASK_DC), more: dcOf(ASK_DC) + ASK_MORE, max: ASK_MAX }, arena: { cost: coins(OUTINGS.arena.cost()) } };
  const note = (kind) => `${C(`KindTip.${kind}`, tip[kind])} ${C("View.Takes", { n: timeOf(OUTINGS[kind].time), of: cityConf().errands })}.`;
  const job = (k) => { const name = C(`Job.${k}.Name`), { blocked, html } = goBtn(who, "work", k, name, no); return line({ icon: OUT_ICON.work, name, does: skillsFor(who, JOBS[k]), lore: C(`Job.${k}.Lore`), buttons: html, spent: !!blocked }); };
  const jobs = Object.keys(JOBS).sort((a, b) => bestMod(who, JOBS[b]) - bestMod(who, JOBS[a]));
  const rest = goBtn(who, "relax", "any", C("Relax.Name"), no);
  const arena = Object.keys(RIVALS).map(k => { const { bonus, prize, dmg } = rivalNow(k), name = C(`Rival.${k}.Name`), { blocked, html } = goBtn(who, "arena", k, name, no); return line({ icon: OUT_ICON.arena, name, does: C("ArenaOf", { bonus: signed(bonus), dmg, prize: coins(prize) }), lore: C(`Rival.${k}.Lore`), price: coins(OUTINGS.arena.cost()), buttons: html, spent: !!blocked }); });
  const kinds = [block(C("Kind.ask"), Object.keys(ASK).map(k => askLine(who, k, no, view)), note("ask")),
    block(C("Kind.work"), jobs.slice(0, BEST_JOBS).map(job), note("work")).replace("</section>", `<details class="xc-more"${view.jobs ? " open" : ""}><summary data-action="cityJobs">${esc(C("View.MoreJobs", { n: jobs.length - BEST_JOBS }))}</summary><ul>${jobs.slice(BEST_JOBS).map(job).join("")}</ul></details></section>`),
    block(C("Kind.arena"), arena, note("arena")), block(C("Kind.relax"), [line({ icon: OUT_ICON.relax, name: C("Relax.Name"), does: C("KindTip.relax"), lore: C("Relax.Lore"), buttons: rest.html, spent: !!rest.blocked })], `${C("View.Takes", { n: timeOf(OUTINGS.relax.time), of: cityConf().errands })}.`)];
  const ev = cityOf().event, now = ev?.day === getDay() && ev.key ? xpGuide({ icon: EVENTS[ev.key]?.icon ?? "fa-solid fa-bolt", text: C("Hud.Event", { what: C(`Event.${ev.key}.Name`) }) }) : "", log = cityLog();
  return now + whoHTML(who) + `<div class="xi-lines is-compact">${kinds.join("")}</div>`
    + (log.length ? xpSection({ icon: "fa-solid fa-feather", title: C("View.LogTitle"), hint: C("View.LogHint"), body: `<ul class="xc-log">${log.map(x => `<li>${esc(x.text)}</li>`).join("")}</ul>` }) : "") + (game.user.isGM ? settingsHTML() : "");
}

/* ---------- lo que han oído ---------- */

const VERDICT_ICON = { true: "fa-solid fa-check", half: "fa-solid fa-circle-half-stroke", false: "fa-solid fa-xmark", unknown: "fa-solid fa-question" };
/** La libreta: lo más nuevo arriba. El DJ ve además lo que hay de cierto y responde desde aquí. */
function notesHTML(who) {
  const gm = game.user.isGM, no = shut(), all = [...notes()].reverse(), price = coins(SERVICES.truth.cp);
  const row = (n) => {
    const truth = gm && !n.verdict ? truthOf(n) : "", old = goBtn(who, "ask", "oldCity", C("Ask.oldCity.Name"), no, n.id), places = placesIn(n.text);
    const ask = n.verdict ? "" : xpBtn({ action: "cityServe", icon: "fa-solid fa-eye", label: C("Notes.Savras", { price }), tip: C("Notes.SavrasTip"), data: { key: "truth", actor: who.id, disease: n.id }, disabled: !!no })
      + xpBtn({ action: "cityGo", icon: "fa-solid fa-mask", label: C("Notes.Old"), tip: old.blocked || C("Notes.OldTip", { skill: skillsFor(who, ASK.oldCity.skills), dc: dcOf(ASK_DC) }), data: { kind: "ask", key: "oldCity", actor: who.id, about: n.id }, disabled: !!old.blocked });
    const judge = gm ? `<span class="xc-judge">${VERDICTS.map(v => xpIconBtn({ action: "cityVerdict", icon: VERDICT_ICON[v], tip: C("Notes.Judge", { what: C(`Verdict.${v}.Button`) }), data: { note: n.id, v }, cls: n.verdict === v ? "is-on" : "" })).join("")}${xpIconBtn({ action: "cityDropNote", icon: "fa-solid fa-trash", tip: C("Notes.Drop"), data: { note: n.id } })}</span>` : "";
    return `<li class="xc-note${n.verdict ? ` is-${n.verdict}` : ""}"><p>${esc(n.text)}</p><small>${esc([loc("Hud.Day", { day: n.day }), n.where, n.who].filter(Boolean).join(", "))}</small>`
      + (n.verdict ? `<p class="xc-verdict"><i class="${VERDICT_ICON[n.verdict]}" inert></i> <strong>${esc(C(`Verdict.${n.verdict}.Button`))}.</strong> ${esc(n.said)}</p>` : "")
      + (gm && !n.verdict ? `<p class="xc-secret" data-tooltip="${esc(loc("Guides.OnlyGM"))}"><i class="fa-solid fa-user-secret" inert></i> <strong>${esc(loc("Guides.OnlyGM"))}:</strong> ${esc(truth || C("NoTruth"))}</p>` : "")
      + (places.length ? `<div class="xc-places">${places.map(p => xpChip({ icon: "fa-solid fa-location-dot", label: placeName(p), tip: C("Notes.PlaceTip") })).join("")}</div>` : "") + `<div class="xp-row-btns">${ask}${judge}</div></li>`;
  };
  return whoHTML(who) + `<p class="xp-sub">${esc(C("Notes.Hint"))}</p>${gm ? `<div class="xp-row-btns">${xpBtn({ action: "cityAddNote", icon: "fa-solid fa-plus", label: C("Notes.Add"), tip: C("Notes.AddTip") })}</div>` : ""}`
    + (all.length ? `<ul class="xc-notes">${all.map(row).join("")}</ul>` : xpEmpty({ icon: "fa-solid fa-book-bookmark", text: C("Notes.Empty") }));
}
/** Lo del DJ: sacar un suceso, cuántas salidas caben en un día y cada cuánto pasa algo. */
function settingsHTML() {
  const c = cityConf();
  return xpSection({ icon: "fa-solid fa-user-secret", title: C("View.Settings"), body: `<div class="xi-checks"><label class="xp-inline"><span>${esc(C("View.Errands"))}</span><select data-city-errands>${options(ERRAND_STEPS, c.errands, String)}</select></label>`
    + `<label class="xp-inline"><span>${esc(C("View.Chance"))}</span><select data-city-chance>${options(EVENT_STEPS, c.chance, n => `${n} %`)}</select></label></div>`
    + `<div class="xi-checks xc-event"><label class="xp-inline"><span>${esc(C("View.Event"))}</span><select data-city-event>${options(["", ...EVENT_KEYS], "", k => (k ? C(`Event.${k}.Name`) : C("View.EventAny")))}</select></label>${xpBtn({ action: "cityEvent", icon: "fa-solid fa-bolt", label: C("View.Go"), tip: C("View.EventTip"), disabled: !!shut() })}</div>` });
}

/* ---------- los bajos fondos ---------- */

function divesHTML(who) {
  const no = shut(), n = favors();
  const houses = Object.entries(DIVES).map(([k, d]) => {
    const rows = Object.entries(d.acts).map(([a, x]) => {
      const key = `${k}.${a}`, blocked = no || outingBlocked(who, "dive", key), name = C(`Dive.${key}.Name`), test = x.save ? C("SaveCon") : x.skills ? skillsFor(who, x.skills) : "";
      return line({ icon: d.icon, name, does: test ? C("View.Test", { what: test, dc: dcOf(x.dc) }) : C("View.Favor", { n: x.needs }), lore: C(`Dive.${key}.Lore`), price: x.cp ? coins(OUTINGS.dive.cost(key)) : "", spent: !!blocked,
        buttons: xpIconBtn({ action: "cityGo", icon: "fa-solid fa-person-walking", tip: blocked || `${who.name}: ${name}`, data: { kind: "dive", key, actor: who.id }, disabled: !!blocked }) });
    });
    return block(C(`Dive.${k}.Name`), rows, C(`Dive.${k}.Look`));
  });
  return whoHTML(who) + `<p class="xp-sub">${esc(C("View.DiveNote"))}</p><div class="xi-lines is-compact">${houses.join("")}</div><p class="xp-sub">${esc(C("View.Favors", { n, max: FAVOR_MAX }))}</p>`;
}

/* ---------- templos ---------- */

function templesHTML(who) {
  const no = shut(), gm = game.user.isGM, sick = diseasesOf(who), done = blessedToday(who);
  const spells = Object.entries(SERVICES).map(([key, s]) => {
    if (key === "truth") { const n = openNotes().length; return line({ icon: s.img, name: C(`Service.${key}.Name`), does: C(`Service.${key}.Does`), lore: C(`Service.${key}.Lore`), price: coins(s.cp), spent: !n, buttons: xpIconBtn({ action: "cityTab", icon: "fa-solid fa-book-bookmark", tip: C(n ? "Notes.PickOne" : "Err.NoRumor"), data: { tab: "notes" }, disabled: !n }) }); }
    const why = serviceBlocked(who, key), hand = gm && ["curse", "greater"].includes(key), off = no || (why && !hand);
    const btn = (disease, tip) => xpIconBtn({ action: "cityServe", icon: "fa-solid fa-hands-praying", tip: no || (why && !hand ? why : tip), data: { key, actor: who.id, disease }, disabled: !!off });
    return line({ icon: s.img, name: C(`Service.${key}.Name`), does: C(`Service.${key}.Does`), lore: C(`Service.${key}.Lore`), price: coins(s.cp), spent: !!why,
      buttons: key === "disease" && sick.length ? sick.map(d => btn(d, C("View.Which", { what: loc(`Save.${d}`) }))).join("") : btn("", `${who.name}: ${C(`Service.${key}.Name`)}`) });
  });
  const gods = Object.keys(BLESSINGS).map(k => line({ icon: BLESSINGS[k].icon, name: C(`God.${k}.Name`), does: BLESSINGS[k].coin ? C("BlessCoin", { what: blessText(k) }) : blessText(k), lore: C(`God.${k}.Lore`), price: coins(BLESS_CP), spent: done,
    buttons: xpIconBtn({ action: "cityBless", icon: "fa-solid fa-hands-praying", tip: no || (done ? C("Err.Blessed", { name: who.name }) : `${C("View.Pray")}: ${C(`God.${k}.Bless`)}`), data: { god: k, actor: who.id }, disabled: !!(no || done) }) }));
  return whoHTML(who, { time: false }) + `<div class="xi-lines">${block(C("View.Spells"), spells, C("View.DeathNote"))}${block(C("View.Bless"), gods, C("BlessNote"))}</div>`;
}

/* ---------- carreras ---------- */

function racesHTML(who, view) {
  const r = raceToday(), gm = game.user.isGM, no = shut();
  const rules = `<p class="xp-sub">${esc(C("Race.Rules", { first: coins(PRIZES[0]), second: coins(PRIZES[1]), every: RIDE_EVERY }))}</p>`;
  if (!r.on) return xpEmpty({ icon: "fa-solid fa-flag-checkered", text: C("Race.NextOn", { day: nextRace() }) }) + (gm ? `<div class="xp-row-btns">${xpBtn({ action: "cityCall", icon: "fa-solid fa-bullhorn", label: C("Race.Call"), disabled: !!no })}</div>` : "") + rules;
  const open = !r.done && !r.running && !no, myBet = r.bets.some(b => b.actor === who.id), riding = r.riders.find(x => x.actor === who.id), betOn = r.bets.find(b => b.actor === who.id), wait = rideWait(who);
  const rows = posterOf().map(({ key, odds }) => {
    const by = r.riders.find(x => x.runner === key), bets = r.bets.filter(b => b.runner === key), dc = runnerOf(RUNNERS[key]).dc, name = runnerName(key);
    const noBet = !open || myBet || (riding && riding.runner !== key), noRide = !open || by || riding || wait || betOn || bets.length || outingBlocked(who, "relax");
    const why = bets.length && !by ? C("Err.BetsIn") : wait ? C("Err.RodeLately", { name: who.name, n: wait }) : outingBlocked(who, "relax") || C("Race.RideTip", { name: who.name, what: name, dc });
    return line({ icon: "fa-solid fa-dragon", name, does: C("Race.Pays", { n: odds }) + (by ? `. ${C("Race.Rider", { name: by.name })}` : ""), lore: C(`Runner.${key}.Look`),
      extra: bets.length ? `<small>${esc(bets.map(b => C("Race.BetBy", { name: b.name, total: coins(b.cp) })).join(", "))}</small>` : "",
      buttons: xpBtn({ action: "cityBet", icon: "fa-solid fa-coins", label: C("Race.Bet"), tip: C("Race.BetTip", { name: who.name, what: name }), data: { runner: key, actor: who.id }, disabled: !!noBet })
        + xpBtn({ action: "cityRide", icon: "fa-solid fa-horse", label: C("Race.Ride", { total: coins(RIDE_CP) }), tip: why, data: { runner: key, actor: who.id }, disabled: !!noRide }) });
  });
  const say = r.done ? C("Race.Done") : r.running ? C("Race.Running") : C("Race.Today");
  return xpGuide({ icon: "fa-solid fa-flag-checkered", text: say }) + whoHTML(who) + `<label class="xp-inline xc-stake"><span>${esc(C("Race.Stake"))}</span><input type="number" min="0.1" max="500" step="0.1" value="${view.stake}" data-city-stake></label>`
    + `<ul class="xi-list xc-runners">${rows.join("")}</ul>${rules}`;
}

/* ---------- tiendas ---------- */

function shopsHTML() {
  const st = shopsState(), gm = game.user.isGM;
  if (st !== "ok") return xpEmpty({ icon: "fa-solid fa-store-slash", text: C(st ? "Shops.Old" : "Shops.Missing") });
  const all = allShops(), open = all.filter(m => m.open), presets = gm ? shopPresets() : [];
  const list = open.length ? `<ul class="xi-list">${open.map(m => line({ icon: shopIcon(m.specialty), name: m.name, does: m.label, buttons: xpBtn({ action: "cityShop", icon: "fa-solid fa-door-open", label: C("Shops.Visit"), data: { id: m.id } }) })).join("")}</ul>` : xpEmpty({ icon: "fa-solid fa-store-slash", text: C(gm ? "Shops.NoneGM" : "Shops.None") });
  if (!gm) return list;
  return list + (all.length ? xpSection({ icon: "fa-solid fa-user-secret", title: C("Shops.Manage"), hint: C("Shops.ManageHint"), body: `<div class="xi-checks">${all.map(m => `<label class="xp-check"><input type="checkbox" data-city-shop="${esc(m.id)}"${m.open ? " checked" : ""}> ${esc(m.name)}</label>`).join("")}</div>` }) : "")
    + (presets.length ? xpSection({ icon: "fa-solid fa-plus", title: C("Shops.New"), hint: C("Shops.NewHint"), body: `<div class="xp-row-btns">${presets.map(p => xpBtn({ action: "cityAddShop", icon: shopIcon(p.specialty), label: p.name, data: { preset: p.key } })).join("")}</div>` }) : "")
    + `<div class="xp-row-btns">${xpBtn({ action: "cityMerchants", icon: "fa-solid fa-pen", label: C("Shops.Edit") })}</div>`;
}

/* ---------- antes de salir ---------- */

const MARK = { none: "fa-solid fa-minus", ok: "fa-solid fa-circle-check", warn: "fa-solid fa-circle-exclamation", bad: "fa-solid fa-triangle-exclamation" };
/** Quién puede pagar en el mostrador: el DJ y quien tenga la cuenta del fondo, del fondo; un jugador, de los suyos. */
const payers = () => [...(game.user.isGM || getStay()?.payer === "fund" ? ["fund"] : []), ...mine().map(a => a.id)];
/** Adónde va lo comprado: a la reserva o, en objetos, a la ficha de uno. */
const takers = () => ["reserve", ...mine().map(a => a.id)];
const takerOf = (view) => (takers().includes(view.to) ? view.to : "reserve");
const toName = (t) => (t === "reserve" ? loc("Reserve.Title") : members().find(a => a.id === t)?.name ?? "");
const payerName = (p) => (p === "fund" ? C("Stock.Fund") : members().find(a => a.id === p)?.name ?? "");
/** «5 sp per pound, 1 lb», con la rebaja de hoy si la hay. */
const priceText = (key) => {
  const { cp, each } = stockPrice(key), lb = unitLb(key);
  return `${cp ? loc("Prices.Per", { price: coins(stockCost(key, each)), measure: loc(`Prices.Measure.${key}`, { n: each }) }) : loc("Prices.Free")}${lb ? `, ${loc("Burden.Lb", { n: lb })}` : ""}.`;
};
const buyLabel = (key, units) => { const cp = stockCost(key, units * eachOf(key)); return cp ? C("Stock.Buy", { total: coins(cp) }) : C("Stock.Fill"); };
const unitName = (key, n) => loc(`Prices.Unit.${key}.${n === 1 ? "one" : "many"}`);
const mostUnits = (key) => Math.min(BUY_MAX, Math.floor(BUY_MAX / eachOf(key)));
/** Cuánto y comprar, en lo que se vende: odres, frascos, sacos… Viene puesto lo que falta; si no falta nada, uno. */
function buyHTML(r, view, off) {
  const n = view.qty[r.key] ?? Math.max(1, Math.ceil(r.short / eachOf(r.key)));
  return `<div class="xc-buy"><label><input type="number" min="1" max="${mostUnits(r.key)}" step="1" value="${n}" data-city-qty="${r.key}" aria-label="${esc(C("Stock.HowMany", { what: loc(`Reserve.${r.key}`) }))}"${off ? " disabled" : ""}><span>${esc(unitName(r.key, n))}</span></label>`
    + `${xpBtn({ action: "cityStock", icon: "fa-solid fa-basket-shopping", label: buyLabel(r.key, n), data: { key: r.key }, disabled: off })}</div>`;
}
function leaveHTML(view) {
  const d = departure(view.days ?? tripDays()), no = shut(), list = payers(), payer = list.includes(view.payer) ? view.payer : list[0], total = totalCost(d.short), route = currentRoute(), label = game.user.isGM && route && !route.blocked && view.days == null ? route.dest.label : "";
  const buyable = d.rows.filter(r => r.group === "stock"), have = getReserve(), gm = game.user.isGM;
  // Lo que no hace falta para este viaje también se vende: va debajo, sin contar como pendiente.
  const spare = STOCK_KEYS.filter(k => !buyable.some(r => r.key === k)).map(key => ({ group: "stock", key, state: "none", text: C("Leave.Carry", { have: Math.round(have[key] * 10) / 10 }), short: 0 }));
  const fix = (r) => (r.group === "stock" ? buyHTML(r, view, !!no || !payer) : r.tab ? xpBtn({ action: "cityFix", icon: "fa-solid fa-arrow-right", label: C(`Leave.Go.${r.tab}`), data: { to: r.tab } }) : "");
  const row = (r) => `<li class="xc-row is-${r.state}"><i class="${MARK[r.state]}" inert></i><div><strong>${esc(r.group === "stock" ? loc(`Reserve.${r.key}`) : C(`Leave.Row.${r.key}`))}</strong><span>${esc(r.text)}${r.group === "stock" ? ` ${esc(priceText(r.key))}` : ""}</span></div>${fix(r)}</li>`;
  const groups = ["stock", "crew", "body"].map(g => {
    const rows = g === "stock" ? [...buyable, ...spare] : d.rows.filter(r => r.group === g), stock = g === "stock";
    if (!rows.length) return "";
    const edit = stock && gm ? xpBtn({ action: "cityPrices", icon: "fa-solid fa-tags", label: C("Stock.Prices"), tip: C("Stock.PricesTip") }) : "", shop = stock ? openShops().find(m => m.specialty === "expedition") : null;
    const visit = shop ? xpBtn({ action: "cityShop", icon: shopIcon("expedition"), label: shop.name, tip: C("Stock.ShopTip"), data: { id: shop.id } }) : "";
    return `<section class="xi-list"><h4>${esc(C(`Leave.Group.${g}`))}</h4>${edit || visit ? `<div class="xp-row-btns">${visit}${edit}</div>` : ""}${stock && d.rows.some(r => r.key === "catchers" && r.state === "ok") && d.days > WATER_DAYS ? `<p class="xp-sub">${esc(C("Leave.CatchNote", { n: WATER_DAYS }))}</p>` : ""}<ul>${rows.map(row).join("")}</ul></section>${stock ? burdenHTML({ missing: stockLb(d.short) }) : ""}`;
  }).join("");
  const left = d.bad + d.warn;
  return `<div class="xi-pick"><label class="xp-inline"><span>${esc(C("Leave.Days"))}</span><input type="number" min="${TRIP_DAYS.min}" max="${TRIP_DAYS.max}" value="${d.days}" data-city-days></label>${xpChip({ icon: left ? "fa-solid fa-list-check" : "fa-solid fa-circle-check", label: left ? C("Leave.Count", { n: left }) : C("Leave.Ready"), tone: d.bad ? "coral" : left ? "amber" : "jade" })}${label ? `<span class="xp-sub">${esc(C("Leave.Route", { place: label }))}</span>` : ""}</div>`
    + (payer ? `<div class="xi-pick xc-counter"><label class="xp-inline"><span>${esc(C("Stock.Payer"))}</span><select data-city-payer>${options(list, payer, payerName)}</select></label><label class="xp-inline"><span>${esc(C("Stock.To"))}</span><select data-city-to>${options(takers(), takerOf(view), toName)}</select></label>${xpChip({ icon: "fa-solid fa-coins", label: purseText(payer) })}${Object.keys(d.short).length ? xpBtn({ action: "cityStockAll", icon: "fa-solid fa-basket-shopping", label: C("Stock.BuyAll", { total: coins(total) }), primary: true, disabled: !!no }) : `<span class="xp-sub">${esc(C("Stock.Nothing"))}</span>`}</div>` : "")
    + (takerOf(view) === "reserve" ? "" : `<p class="xp-sub">${esc(C("Stock.ToNote", { name: toName(takerOf(view)) }))}</p>`) + groups;
}

/* ---------- la ventana ---------- */

export class CityApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-city", classes: ["expedicion", "exp-stay-app", "xp-app"], tag: "section",
    window: { title: "EXP.City.Title", icon: "fa-solid fa-city", resizable: true }, position: { width: 820, height: 740 },
    actions: {
      cityTab: function (_ev, t) { this.view.tab = t.dataset.tab; this.render(); },
      cityGo: run((_ev, t) => goAndRoll(t.dataset.actor, t.dataset.kind, t.dataset.key, t.dataset.about ?? "")),
      cityWho: function (_ev, t) { this.view.who = t.dataset.actor; this.render(); },
      cityJobs: function (ev) { ev.preventDefault(); this.view.jobs = !this.view.jobs; this.render(); },
      cityVerdict: run((_ev, t) => giveVerdict(t.dataset.note, t.dataset.v)),
      cityDropNote: run(async (_ev, t) => { if (game.user.isGM && await expDialog("confirm", { title: C("Notes.Drop"), icon: "fa-solid fa-trash", lead: noteById(t.dataset.note)?.text ?? "" })) await dropNote(t.dataset.note); }),
      cityAddNote: run(async () => {
        const r = await expDialog("wait", { title: C("Notes.Add"), icon: "fa-solid fa-plus", lead: C("Notes.AddTip"), content: `<label class="xp-field"><span>${esc(C("Notes.Text"))}</span><textarea name="text" rows="3"></textarea></label><label class="xp-field"><span>${esc(C("Notes.Where"))}</span><input type="text" name="where"></label>`,
          buttons: [{ action: "ok", label: C("Notes.Add"), icon: "fa-solid fa-plus", default: true, callback: (_e, b) => ({ text: b.form.elements.text.value, where: b.form.elements.where.value }) }, { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => "cancel" }] });
        if (r?.text && game.user.isGM) await addNote(r);
      }),
      cityServe: run(async (_ev, t) => {
        const { actor, key, disease } = t.dataset, who = members().find(a => a.id === actor);
        // El DJ puede encargar uno que el módulo no sabe para qué sirve: se avisa antes de cobrarlo.
        if (who && serviceBlocked(who, key) && !(await expDialog("confirm", { title: C(`Service.${key}.Name`), icon: SERVICES[key].img, lead: C("View.Confirm", { name: who.name }) }))) return;
        await serve(actor, key, disease);
      }),
      cityBless: run((_ev, t) => bless(t.dataset.actor, t.dataset.god)),
      cityBet: run(function (_ev, t) { return bet(t.dataset.actor, t.dataset.runner, Math.round((Number(this.view.stake) || 0) * 100)); }),
      cityRide: run((_ev, t) => enterRace(t.dataset.actor, t.dataset.runner)),
      cityCall: run(() => callRace()),
      cityStart: run(() => startRace()),
      cityEvent: run(function () { return callEvent(this.element.querySelector("[data-city-event]")?.value ?? ""); }),
      cityShop: run((_ev, t) => visitShop(t.dataset.id, whoActs())),
      cityAddShop: run((_ev, t) => addShop(t.dataset.preset)),
      cityMerchants: run(() => globalThis.ArmasAmpliadas?.openMerchants?.()),
      cityStock: run(async function (_ev, t) { const key = t.dataset.key, n = Number(this.element.querySelector(`[data-city-qty="${key}"]`)?.value); await buyStock({ [key]: Math.ceil(n) * eachOf(key) }, this.#payer(), takerOf(this.view)); delete this.view.qty[key]; }),
      cityPrices: () => { openPrices("supplies"); },
      cityStockAll: run(async function () { await buyStock(departure(this.view.days ?? tripDays()).short, this.#payer(), takerOf(this.view)); this.view.qty = {}; }),
      cityFix: function (_ev, t) { const to = t.dataset.to; if (to === "clinic") openHGClinic(); else if (to === "inn") openInn({ tab: "rooms" }); else { this.view.tab = to; this.render(); } },
      cityInn: () => { openInn(); }
    }
  };
  view = { tab: "today", who: null, place: "", jobs: false, stake: 5, days: null, payer: null, to: "reserve", qty: {} };
  #payer() { const list = payers(); return list.includes(this.view.payer) ? this.view.payer : list[0]; }

  get title() { return C("Title"); }

  async _renderHTML() {
    const tab = this.view.tab, gm = game.user.isGM, all = mine(), who = all.find(a => a.id === this.view.who) ?? whoActs(), r = raceToday(), no = shut();
    const nav = `<nav class="xi-tabs" role="tablist">${TABS.map(([k, ic]) => `<button type="button" role="tab" data-action="cityTab" data-tab="${k}" aria-selected="${k === tab}"><i class="${ic}" inert></i><span>${esc(C(`Tab.${k}`))}</span></button>`).join("")}</nav>`;
    const body = tab === "shops" ? shopsHTML() : tab === "leave" ? leaveHTML(this.view) : !who ? xpEmpty({ icon: "fa-solid fa-user-slash", text: loc("Inn.NoOwn") }) : tab === "temples" ? templesHTML(who) : tab === "dives" ? divesHTML(who) : tab === "races" ? racesHTML(who, this.view) : tab === "notes" ? notesHTML(who) : todayHTML(who, this.view);
    const foot = tab === "races" && gm && r.on && !r.done ? xpFoot({ left: r.running ? `<span class="xp-sub">${esc(C("Race.AgainTip"))}</span>` : "", buttons: [xpBtn({ action: "cityStart", icon: "fa-solid fa-flag-checkered", label: C(r.running ? "Race.Again" : "Race.Start"), tip: C(r.running ? "Race.AgainTip" : "Race.StartTip"), primary: !r.running, disabled: !!no })] }) : "";
    const sc = scaleNow(), chips = xpChip({ icon: sc.g ? "fa-solid fa-skull" : "fa-solid fa-signal", label: C(sc.g ? "Scale.Grinder" : "Scale.Level", { n: partyLevel() }), tip: C(sc.g ? "Scale.GrinderTip" : "Scale.Tip"), tone: sc.g ? "coral" : "" }) + (r.on && !r.done ? xpChip({ icon: "fa-solid fa-flag-checkered", label: C("Hud.Race"), tone: "amber" }) : "");
    return `<div class="xp-frame exp-stay exp-city is-${tab}">${xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: C("Title"), sub: [esc(C("Open"))], chips, tools: xpIconBtn({ action: "cityInn", icon: "fa-solid fa-bed", tip: C("View.Inns") }) })}${nav}${no ? xpGuide({ icon: "fa-solid fa-circle-info", text: no }) : ""}<div class="xp-body">${body}</div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const top = content.querySelector(".xp-body")?.scrollTop ?? 0, same = this._lastTab === this.view.tab;
    content.innerHTML = result;
    this._lastTab = this.view.tab;
    if (same) { const b = content.querySelector(".xp-body"); if (b) b.scrollTop = top; }
  }

  _onRender() {
    const on = (sel, fn) => this.element?.querySelectorAll(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } this.render(); }));
    on("[data-city-place]", (x) => { this.view.place = x.value; });
    on("[data-city-stake]", (x) => { this.view.stake = Math.min(500, Math.max(0.1, Number(x.value) || 5)); });
    on("[data-city-days]", (x) => { this.view.qty = {}; this.view.days = Math.min(TRIP_DAYS.max, Math.max(TRIP_DAYS.min, Math.round(Number(x.value) || TRIP_DAYS.usual))); });
    // La cantidad no repinta: solo cambia lo que dice su botón. Si repintara al salir de la casilla, se perdería el clic en «Comprar».
    this.element?.querySelectorAll("[data-city-qty]").forEach(x => x.addEventListener("input", () => {
      const key = x.dataset.cityQty, n = Math.min(mostUnits(key), Math.max(1, Math.ceil(Number(x.value) || 1))), box = x.closest(".xc-buy"), label = box.querySelector("button span");
      this.view.qty[key] = n; if (label) label.textContent = buyLabel(key, n); box.querySelector("label span").textContent = unitName(key, n);
    }));
    on("[data-city-payer]", (x) => { this.view.payer = x.value; });
    on("[data-city-to]", (x) => { this.view.to = x.value; });
    wireBurden(this.element, () => this.render());
    on("[data-city-errands]", (x) => setCityConf({ errands: Number(x.value) }));
    on("[data-city-chance]", (x) => setCityConf({ chance: Number(x.value) }));
    on("[data-city-shop]", (x) => toggleShop(x.dataset.cityShop, x.checked));
  }
}

let app = null;
/** Abre la ventana. `tab`: «today», «notes», «temples», «dives», «races», «shops» o «leave». */
export function openCity({ tab = null } = {}) {
  app ??= new CityApp();
  if (TABS.some(([k]) => k === tab)) app.view.tab = tab;
  return app.render({ force: true });
}
export function refreshCity() { if (app?.rendered) app.render(); }

/** Lo de la ciudad en la tarjeta del mapa: qué hay hoy y los botones. */
export function cityHudHTML() {
  const btn = (tab, icon, label, tip = "", cls = "") => `<button type="button" class="exp-btn xp-btn${cls}" data-city-open="${tab}"${tip ? ` data-tooltip="${esc(tip)}"` : ""}><i class="${icon}" inert></i><span>${esc(label)}</span></button>`;
  const r = raceToday(), ev = cityOf().event, me = game.user.isGM ? null : whoActs(), now = (icon, text) => `<p class="xi-hud-now"><i class="${icon}" inert></i> ${esc(text)}</p>`, d = departure();
  const lines = (r.on && !r.done ? now("fa-solid fa-flag-checkered", C("Hud.Race")) : "") + (ev?.day === getDay() && ev.key ? now(EVENTS[ev.key]?.icon ?? "fa-solid fa-bolt", C("Hud.Event", { what: C(`Event.${ev.key}.Name`) })) : "")
    + (me ? now("fa-solid fa-hourglass-half", C("Hud.Left", { name: me.name, n: timeLeft(me) })) : "");
  const shops = openShops();
  return `${lines}<div class="xh-actions xc-hud">${btn("today", "fa-solid fa-city", C("Open"), C("OpenTip"))}${btn("leave", "fa-solid fa-list-check", C("Hud.Leave"), d.bad + d.warn ? C("Leave.Count", { n: d.bad + d.warn }) : C("Leave.Ready"), d.bad ? " is-bad" : "")}</div>`
    + (shops.length ? `<div class="xc-shops">${shops.map(m => `<button type="button" class="exp-btn xp-btn" data-city-visit="${esc(m.id)}" data-tooltip="${esc(m.label)}"><i class="${shopIcon(m.specialty)}" inert></i><span>${esc(m.name)}</span></button>`).join("")}</div>` : "");
}
/** Los botones de esa parte de la tarjeta. */
export function wireCityHud(el) {
  el.querySelectorAll("[data-city-open]").forEach(b => b.addEventListener("click", () => openCity({ tab: b.dataset.cityOpen })));
  el.querySelectorAll("[data-city-visit]").forEach(b => b.addEventListener("click", () => { try { visitShop(b.dataset.cityVisit, whoActs()); } catch (err) { ui.notifications?.error?.(err.message); } }));
}
export function initCityView() {
  // Solo si es de los suyos: con la ventana abierta, los golpes a un monstruo no tienen por qué redibujarla.
  const soon = foundry.utils.debounce(refreshCity, 150), ours = (a) => a?.id === party()?.id || members().some(m => m.id === a?.id);
  Hooks.on("updateActor", (a, diff) => { if (app?.rendered && (diff?.system?.currency || diff?.system?.attributes || diff?.flags?.[MODULE_ID]) && ours(a)) soon(); });
  Hooks.on(`${MODULE_ID}.panelAction`, (key) => { if (key === "city") openCity(); });
}
