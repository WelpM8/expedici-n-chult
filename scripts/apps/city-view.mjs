/**
 * Ventana de Puerto Nyanzaru (1.84.0): lo que se puede hacer hoy, los templos, los bajos fondos, las carreras, las tiendas y la lista para salir. Los
 * jugadores actúan por los suyos; el DJ, por todos, y decide abajo cuántas salidas caben en un día. La lógica, en `city.mjs`,
 * `city-race.mjs`, `city-shops.mjs` y `departure.mjs`. Se abre desde la tarjeta del mapa, el Panel o la ventana de las posadas.
 */
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { ARENA_CP, ASK, ASK_DC, ASK_MAX, BLESSINGS, BLESS_CP, DIVES, FAVOR_MAX, ERRAND_STEPS, EVENTS, EVENT_KEYS, EVENT_STEPS, JOBS, PRIZES, RIDE_CP, RIDE_EVERY, RIVALS, RUNNERS, SERVICES, STOCK, TRIP_DAYS, WAGES, WATER_DAYS } from "../data/city.mjs";
import { C, OUTINGS, bless, blessText, blessedBy, blessedToday, callEvent, cityConf, cityOf, esc, favors, goOut, outingBlocked, serve, serviceBlocked, setCityConf, skillsText, timeLeft, timeOf, townsfolk, whoActs } from "../city.mjs";
import { bet, callRace, enterRace, nextRace, posterOf, raceToday, rideWait, runnerName, startRace } from "../city-race.mjs";
import { addShop, allShops, openShops, shopIcon, shopPresets, shopsState, toggleShop, visitShop } from "../city-shops.mjs";
import { buyStock, departure, purseText, stockCost, totalCost, tripDays } from "../departure.mjs";
import { diseasesOf } from "../diseases.mjs";
import { openHGClinic } from "../hg-bridge.mjs";
import { currentRoute } from "../route.mjs";
import { getState } from "../state.mjs";
import { coins, getStay, inCity, purseOf } from "../stay.mjs";
import { getDay, members } from "../toa.mjs";
import { expDialog, xpBtn, xpChip, xpEmpty, xpFoot, xpGuide, xpIconBtn, xpPlaque, xpSection } from "../ui.mjs";
import { openInn } from "./stay-view.mjs";

const { ApplicationV2 } = foundry.applications.api;
const run = (fn) => async function (event, target) {
  try { await fn.call(this, event, target); }
  catch (err) { ui.notifications.error(err.message); }
  finally { if (this.rendered) this.render(); }
};
const TABS = [["today", "fa-solid fa-sun"], ["temples", "fa-solid fa-place-of-worship"], ["dives", "fa-solid fa-dice"], ["races", "fa-solid fa-flag-checkered"], ["shops", "fa-solid fa-store"], ["leave", "fa-solid fa-list-check"]];
const options = (list, now, label) => list.map(k => `<option value="${esc(k)}"${String(k) === String(now) ? " selected" : ""}>${esc(label(k))}</option>`).join("");
const mine = () => townsfolk().filter(a => game.user.isGM || a.isOwner);
/** ¿Se puede hacer algo ahora? "" o el aviso. */
const shut = () => (getState().phase !== PHASE.IDLE ? C("View.Busy") : !inCity() && !game.user.isGM ? C("View.Away") : "");
/** Un renglón: icono, nombre, lo que hace, la historia y su botón. */
const line = ({ icon, name, does = "", lore = "", price = "", buttons = "", spent = false, extra = "" }) => `<li class="xi-line${spent ? " is-spent" : ""}"><span class="xi-noimg"><i class="${icon}" inert></i></span><div class="xi-what"><strong>${esc(name)}</strong>${does ? `<p class="xi-does">${esc(does)}</p>` : ""}${lore ? `<p class="xi-lore">${esc(lore)}</p>` : ""}${extra}</div><div class="xi-buy">${price ? `<b class="xi-price">${esc(price)}</b>` : ""}${buttons ? `<span>${buttons}</span>` : ""}</div></li>`;
const block = (title, lines, note = "") => `<section class="xi-list"><h4>${esc(title)}</h4>${note ? `<p class="xp-sub">${esc(note)}</p>` : ""}<ul>${lines.join("")}</ul></section>`;

/** Para quién se elige, con su bolsa y lo que le queda de día. */
function whoHTML(who, { time = true } = {}) {
  const purse = purseOf(who), left = timeLeft(who), of = cityConf().errands, b = blessedBy(who);
  return `<div class="xi-pick"><label class="xp-inline"><span>${esc(C("View.For"))}</span><select data-city-who>${options(mine().map(a => a.id), who.id, id => mine().find(a => a.id === id).name)}</select></label>`
    + xpChip({ icon: "fa-solid fa-coins", label: purse.name ? loc("Inn.PurseFund", { name: purse.name, total: coins(purse.cp) }) : loc("Inn.Purse", { total: coins(purse.cp) }) })
    + (time ? xpChip({ icon: "fa-solid fa-hourglass-half", label: left ? C("View.Left", { n: left, of }) : C("View.LeftNone"), tip: C("View.LeftTip"), tone: left ? "jade" : "" }) : "")
    + (b ? xpChip({ icon: "fa-solid fa-hands-praying", label: C("View.Blessed", { what: b.name }), tone: "jade" }) : "") + `</div>`;
}

/* ---------- hoy ---------- */

const OUT_ICON = { work: "fa-solid fa-hammer", ask: "fa-solid fa-comments", arena: "fa-solid fa-shield-halved", relax: "fa-solid fa-umbrella-beach" };
const AT = { work: "Job", ask: "Ask", arena: "Rival" };
function todayHTML(who) {
  const no = shut(), tip = { work: { least: coins(WAGES[0][1]), most: coins(WAGES.at(-1)[1]) }, ask: { dc: ASK_DC, max: ASK_MAX }, arena: { cost: coins(ARENA_CP) }, relax: {} };
  const kinds = Object.keys(OUTINGS).filter(k => k !== "dive").map(kind => {
    const o = OUTINGS[kind], blocked = no || outingBlocked(who, kind), go = (key, name) => xpIconBtn({ action: "cityGo", icon: "fa-solid fa-person-walking", tip: blocked || `${who.name}: ${name}`, data: { kind, key, actor: who.id }, disabled: !!blocked });
    const rows = kind === "relax" ? [line({ icon: OUT_ICON.relax, name: C("Relax.Name"), does: C("KindTip.relax"), lore: C("Relax.Lore"), buttons: go("any", C("Relax.Name")), spent: !!blocked })]
      : Object.keys(o.of).map(k => { const name = C(`${AT[kind]}.${k}.Name`), cp = o.cost(k);
        const does = kind === "work" ? skillsText(JOBS[k]) : kind === "ask" ? skillsText(ASK[k].skills) : loc("Inn.PotWon", { won: coins(RIVALS[k][1]) });
        return line({ icon: OUT_ICON[kind], name, does, lore: C(`${AT[kind]}.${k}.Lore`), price: cp ? coins(cp) : "", buttons: go(k, name), spent: !!blocked }); });
    return block(C(`Kind.${kind}`), rows, `${kind === "relax" ? "" : `${C(`KindTip.${kind}`, tip[kind])} `}${C("View.Takes", { n: timeOf(o.time), of: cityConf().errands })}.`);
  });
  const ev = cityOf().event, now = ev?.day === getDay() && ev.key ? xpGuide({ icon: EVENTS[ev.key]?.icon ?? "fa-solid fa-bolt", text: C("Hud.Event", { what: C(`Event.${ev.key}.Name`) }) }) : "";
  return now + whoHTML(who) + `<div class="xi-lines is-compact">${kinds.join("")}</div>${game.user.isGM ? settingsHTML() : ""}`;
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
      const key = `${k}.${a}`, blocked = no || outingBlocked(who, "dive", key), name = C(`Dive.${key}.Name`), test = x.save ? C("SaveCon") : x.skills ? skillsText(x.skills) : "";
      return line({ icon: d.icon, name, does: test ? C("View.Test", { what: test, dc: x.dc }) : C("View.Favor", { n: x.needs }), lore: C(`Dive.${key}.Lore`), price: x.cp ? coins(x.cp) : "", spent: !!blocked,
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
    const by = r.riders.find(x => x.runner === key), bets = r.bets.filter(b => b.runner === key), dc = RUNNERS[key].dc, name = runnerName(key);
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

const MARK = { ok: "fa-solid fa-circle-check", warn: "fa-solid fa-circle-exclamation", bad: "fa-solid fa-triangle-exclamation" };
/** Quién puede pagar en el mostrador: el DJ y quien tenga la cuenta del fondo, del fondo; un jugador, de los suyos. */
const payers = () => [...(game.user.isGM || getStay()?.payer === "fund" ? ["fund"] : []), ...mine().map(a => a.id)];
const payerName = (p) => (p === "fund" ? C("Stock.Fund") : members().find(a => a.id === p)?.name ?? "");
function leaveHTML(view) {
  const d = departure(view.days ?? tripDays()), no = shut(), list = payers(), payer = list.includes(view.payer) ? view.payer : list[0], total = totalCost(d.short), route = currentRoute(), label = game.user.isGM && route && !route.blocked && view.days == null ? route.dest.label : "";
  const fix = (r) => (r.short ? xpBtn({ action: "cityStock", icon: r.key === "water" ? "fa-solid fa-droplet" : "fa-solid fa-basket-shopping", label: STOCK[r.key][0] ? C("Stock.BuyTip", { n: r.short, total: coins(stockCost(r.key, r.short)) }) : C("Stock.Free", { n: r.short }), data: { key: r.key, n: r.short }, disabled: !!no || !payer })
    : r.tab ? xpBtn({ action: "cityFix", icon: "fa-solid fa-arrow-right", label: C(`Leave.Go.${r.tab}`), data: { to: r.tab } }) : "");
  const row = (r) => `<li class="xc-row is-${r.state}"><i class="${MARK[r.state]}" inert></i><div><strong>${esc(r.group === "stock" ? loc(`Reserve.${r.key}`) : C(`Leave.Row.${r.key}`))}</strong><span>${esc(r.text)}</span></div>${fix(r)}</li>`;
  const groups = ["stock", "crew", "body"].map(g => { const rows = d.rows.filter(r => r.group === g); return rows.length ? `<section class="xi-list"><h4>${esc(C(`Leave.Group.${g}`))}</h4>${g === "stock" && d.rows.some(r => r.key === "catchers" && r.state === "ok") && d.days > WATER_DAYS ? `<p class="xp-sub">${esc(C("Leave.CatchNote", { n: WATER_DAYS }))}</p>` : ""}<ul>${rows.map(row).join("")}</ul></section>` : ""; }).join("");
  const left = d.bad + d.warn;
  return `<div class="xi-pick"><label class="xp-inline"><span>${esc(C("Leave.Days"))}</span><input type="number" min="${TRIP_DAYS.min}" max="${TRIP_DAYS.max}" value="${d.days}" data-city-days></label>${xpChip({ icon: left ? "fa-solid fa-list-check" : "fa-solid fa-circle-check", label: left ? C("Leave.Count", { n: left }) : C("Leave.Ready"), tone: d.bad ? "coral" : left ? "amber" : "jade" })}${label ? `<span class="xp-sub">${esc(C("Leave.Route", { place: label }))}</span>` : ""}</div>`
    + (payer ? `<div class="xi-pick xc-counter"><label class="xp-inline"><span>${esc(C("Stock.Payer"))}</span><select data-city-payer>${options(list, payer, payerName)}</select></label>${xpChip({ icon: "fa-solid fa-coins", label: purseText(payer) })}${Object.keys(d.short).length ? xpBtn({ action: "cityStockAll", icon: "fa-solid fa-basket-shopping", label: C("Stock.BuyAll", { total: coins(total) }), primary: true, disabled: !!no }) : `<span class="xp-sub">${esc(C("Stock.Nothing"))}</span>`}</div>` : "")
    + groups;
}

/* ---------- la ventana ---------- */

export class CityApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-city", classes: ["expedicion", "exp-stay-app", "xp-app"], tag: "section",
    window: { title: "EXP.City.Title", icon: "fa-solid fa-city", resizable: true }, position: { width: 820, height: 740 },
    actions: {
      cityTab: function (_ev, t) { this.view.tab = t.dataset.tab; this.render(); },
      cityGo: run((_ev, t) => goOut(t.dataset.actor, t.dataset.kind, t.dataset.key)),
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
      cityStock: run(function (_ev, t) { return buyStock({ [t.dataset.key]: Number(t.dataset.n) }, this.#payer()); }),
      cityStockAll: run(function () { return buyStock(departure(this.view.days ?? tripDays()).short, this.#payer()); }),
      cityFix: function (_ev, t) { const to = t.dataset.to; if (to === "clinic") openHGClinic(); else if (to === "inn") openInn({ tab: "rooms" }); else { this.view.tab = to; this.render(); } },
      cityInn: () => { openInn(); }
    }
  };
  view = { tab: "today", who: null, stake: 5, days: null, payer: null };
  #payer() { const list = payers(); return list.includes(this.view.payer) ? this.view.payer : list[0]; }

  get title() { return C("Title"); }

  async _renderHTML() {
    const tab = this.view.tab, gm = game.user.isGM, all = mine(), who = all.find(a => a.id === this.view.who) ?? whoActs(), r = raceToday(), no = shut();
    const nav = `<nav class="xi-tabs" role="tablist">${TABS.map(([k, ic]) => `<button type="button" role="tab" data-action="cityTab" data-tab="${k}" aria-selected="${k === tab}"><i class="${ic}" inert></i><span>${esc(C(`Tab.${k}`))}</span></button>`).join("")}</nav>`;
    const body = tab === "shops" ? shopsHTML() : tab === "leave" ? leaveHTML(this.view) : !who ? xpEmpty({ icon: "fa-solid fa-user-slash", text: loc("Inn.NoOwn") }) : tab === "temples" ? templesHTML(who) : tab === "dives" ? divesHTML(who) : tab === "races" ? racesHTML(who, this.view) : todayHTML(who);
    const foot = tab === "races" && gm && r.on && !r.done ? xpFoot({ left: r.running ? `<span class="xp-sub">${esc(C("Race.AgainTip"))}</span>` : "", buttons: [xpBtn({ action: "cityStart", icon: "fa-solid fa-flag-checkered", label: C(r.running ? "Race.Again" : "Race.Start"), tip: C(r.running ? "Race.AgainTip" : "Race.StartTip"), primary: !r.running, disabled: !!no })] }) : "";
    const chips = r.on && !r.done ? xpChip({ icon: "fa-solid fa-flag-checkered", label: C("Hud.Race"), tone: "amber" }) : "";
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
    on("[data-city-who]", (x) => { this.view.who = x.value; });
    on("[data-city-stake]", (x) => { this.view.stake = Math.min(500, Math.max(0.1, Number(x.value) || 5)); });
    on("[data-city-days]", (x) => { this.view.days = Math.min(TRIP_DAYS.max, Math.max(TRIP_DAYS.min, Math.round(Number(x.value) || TRIP_DAYS.usual))); });
    on("[data-city-payer]", (x) => { this.view.payer = x.value; });
    on("[data-city-errands]", (x) => setCityConf({ errands: Number(x.value) }));
    on("[data-city-chance]", (x) => setCityConf({ chance: Number(x.value) }));
    on("[data-city-shop]", (x) => toggleShop(x.dataset.cityShop, x.checked));
  }
}

let app = null;
/** Abre la ventana. `tab`: «today», «temples», «dives», «races», «shops» o «leave». */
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
  Hooks.on("updateActor", (_a, diff) => { if (diff?.system?.currency || diff?.system?.attributes || diff?.flags?.[MODULE_ID]) refreshCity(); });
  Hooks.on(`${MODULE_ID}.panelAction`, (key) => { if (key === "city") openCity(); });
}
