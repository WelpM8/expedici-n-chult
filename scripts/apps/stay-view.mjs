/**
 * Ventana de las posadas (1.76.0; una pestaña por casa, 1.77.0): dónde duerme cada uno, la carta de cada una y, para el DJ,
 * las noches, los precios y los rumores. Los jugadores eligen el cuarto de los suyos y piden para ellos; lo demás es del
 * DJ. Se abre desde el mapa de la ciudad, los controles de escena, el Panel o el diario de la posada. La lógica, en `stay.mjs`.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { GROUPS, INNS, INN_KEYS, MAX_NIGHTS, PRICE_STEPS, STABLE_KEYS, TAGS, catOf, tagsOf } from "../data/inns.mjs";
import { innBook, forgetBooks } from "../inn-journal.mjs";
import { chooseRoom, coins, fareText, forgetRumors, getStay, guestOf, guests, hadToday, innName, isPortScene, leaveInn, lineCost, loreOf, nightCost, openStay, order, orderBlocked, orderNote, orderRound, passNights, preview, priceOfInn, purseOf, roomCost, setInnPrice, setPayer, shortRest, tellRumor, spaMax, spaToday } from "../stay.mjs";
import { cityConf, timeLeft, townsfolk } from "../city.mjs";
import { drinkingOf } from "../rest-report.mjs";
import { JOBS, PERKS } from "../data/inn-regulars.mjs";
import { askJob, endJob, jobText, jobsLeft, knownAt, moveKnown } from "../inn-regulars.mjs";
import { readJourney } from "../journey.mjs";
import { isAnimal } from "../needs.mjs";
import { getSetting, setSetting } from "../settings.mjs";
import { register } from "../socket.mjs";
import { getDay, members, party } from "../toa.mjs";
import { expDialog, xpBtn, xpChip, xpEmpty, xpFoot, xpGuide, xpIconBtn, xpPlaque, xpSection } from "../ui.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (key, data) => loc(`Inn.${key}`, data);
const run = (fn) => async function (event, target) {
  try { await fn.call(this, event, target); }
  catch (err) { ui.notifications.error(err.message); }
  finally { if (this.rendered) this.render(); }
};
const mine = () => members().filter(a => game.user.isGM || a.isOwner);

/* -------------------------------------------- */
/*  Cuartos                                     */
/* -------------------------------------------- */

function roomSelect(actor, g, can) {
  const now = g.inn ? `${g.inn}:${g.room}` : "";
  if (!can) return `<span>${esc(g.inn ? (g.inn === "stable" ? T(`Stable.${g.room}`) : `${innName(g.inn)}: ${T(`${g.inn}.Room.${g.room}.Name`)}`) : T("Away"))}</span>`;
  const opt = (v, label) => `<option value="${v}"${v === now ? " selected" : ""}>${esc(label)}</option>`;
  const beds = INN_KEYS.map(k => `<optgroup label="${esc(innName(k))}">${Object.keys(INNS[k].rooms).map(r => opt(`${k}:${r}`, `${T(`${k}.Room.${r}.Name`)}, ${coins(roomCost(k, r, g.board))}`)).join("")}</optgroup>`).join("");
  const stalls = isAnimal(actor) ? `<optgroup label="${esc(T("Stables"))}">${STABLE_KEYS.map(k => opt(`stable:${k}`, `${T(`Stable.${k}`)}, ${coins(innBook(INN_KEYS[0]).stables[k].stall)}`)).join("")}</optgroup>` : "";
  return `<select data-inn-room="${actor.id}" aria-label="${esc(T("ColRoom"))}">${stalls}${beds}${opt("", T("Away"))}</select>`;
}
const inside = (k) => `<ul>${T(`${k}.Gives`).split("\n").map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
/** Lo que el DJ decide de la carta de cada casa: por cuánto se multiplica. */
const priceHTML = (inn) => `<label class="xi-set" data-tooltip="${esc(T("PriceTip"))}"><span>${esc(T("Price"))}</span><select data-inn-price="${inn}">${PRICE_STEPS.map(n => `<option value="${n}"${n === priceOfInn(inn) ? " selected" : ""}>${esc(T("PriceTimes", { n }))}</option>`).join("")}</select></label>`;
/** Cómo los tratan en esa casa y lo que ya se han ganado. El número, los botones y la nota del encargo, solo para el DJ. */
function knownHTML(inn) {
  const k = knownAt(inn), gm = game.user.isGM, btn = (action, icon, tip, data = {}) => xpIconBtn({ action, icon, tip, data: { inn, ...data } });
  // Un jugador ve lo ganado y, si falta algo, una sola línea que lo dice.
  const perks = PERKS[inn].map((x, i) => (gm || i <= k.level ? `<li class="${i < k.level ? "is-on" : ""}"><i class="fa-solid ${i < k.level ? "fa-check" : "fa-lock"}" inert></i> ${esc(i < k.level || gm ? T(`Known.Perk.${x}`) : T("Known.Locked"))}</li>` : "")).join("");
  const job = k.job ? `<div class="xi-job"><strong>${esc(jobText(inn, k.job, "Name"))}</strong><p>${esc(jobText(inn, k.job, "Ask"))}</p>${gm ? `<p class="xi-job-note"><i class="fa-solid fa-user-secret" inert></i> ${esc(jobText(inn, k.job, "Note"))}</p><div class="xp-row-btns">${xpBtn({ action: "innJobDone", icon: "fa-solid fa-check", label: T("Job.Done", { gp: coins(JOBS[inn][k.job]) }), data: { inn } })}${xpBtn({ action: "innJobDrop", icon: "fa-solid fa-xmark", label: T("Job.Drop"), tip: T("Job.DropTip"), data: { inn } })}</div>` : ""}</div>`
    : gm ? `<div class="xp-row-btns">${xpBtn({ action: "innJob", icon: "fa-solid fa-handshake", label: T("Job.Ask"), tip: T(jobsLeft(inn).length ? "Job.AskTip" : "Job.None"), disabled: !jobsLeft(inn).length, data: { inn } })}</div>` : "";
  return `<div class="xi-known"><div class="xi-known-head"><strong>${esc(T(`Known.Level.${k.level}`))}</strong>${gm ? `<span>${esc(T(k.next ? "Known.Points" : "Known.Full", { n: k.pts, next: k.next }))} ${btn("innKnown", "fa-solid fa-minus", T("Known.Bad"), { n: -1 })}${btn("innKnown", "fa-solid fa-plus", T("Known.Good"), { n: 1 })}</span>` : ""}</div><ul>${perks}</ul>${job}</div>`;
}
/** Las dos casas, con sus cuartos y lo que dan. */
function housesHTML() {
  return `<div class="xi-inns">${INN_KEYS.map(k => `<article class="xi-inn is-${k}"><header><i class="${INNS[k].icon}" inert></i><h4>${esc(innName(k))}</h4></header><p>${esc(T(`${k}.Look`))}</p>`
    + `<dl class="xi-beds">${Object.keys(INNS[k].rooms).map(r => `<div><dt>${esc(T(`${k}.Room.${r}.Name`))}<small>${esc(T(`RoomGives.${k === "kaya" ? "bath" : r}`))}</small></dt><dd>${esc(coins(roomCost(k, r, false)))}</dd></div>`).join("")}</dl>${inside(k)}${knownHTML(k)}${game.user.isGM ? priceHTML(k) : ""}`
    + (innBook(k).found || !game.user.isGM ? "" : `<p class="xp-sub">${esc(T("NoJournal", { inn: innName(k) }))}</p>`) + `</article>`).join("")}</div>${game.user.isGM ? `<label class="xp-check"><input type="checkbox" data-inn-extras${getSetting("innExtras") !== false ? " checked" : ""}> ${esc(T("Extras"))}</label>` : ""}`;
}
function roomsHTML(stay) {
  if (!stay) return housesHTML();
  const rows = members().map(actor => {
    const g = guestOf(actor, stay), can = game.user.isGM || actor.isOwner;
    return `<div class="xp-tr${g.inn ? "" : " is-out"}"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span><span class="xp-cell">${roomSelect(actor, g, can)}</span>`
      + `<label class="xp-check" data-tooltip="${esc(T("BoardTip"))}"><input type="checkbox" data-inn-board="${actor.id}"${g.board ? " checked" : ""}${can && g.inn ? "" : " disabled"}> ${esc(T(g.inn === "stable" ? "Feed" : "Board"))}</label><b class="xi-price">${g.inn ? esc(coins(nightCost(g))) : "—"}</b></div>`;
  }).join("");
  const pay = game.user.isGM ? `<label class="xp-inline xi-payer"><span>${esc(T("Payer.Label"))}</span><select data-inn-payer>${["fund", "each"].map(p => `<option value="${p}"${stay.payer === p ? " selected" : ""}>${esc(T(`Payer.${p}`))}</option>`).join("")}</select></label>` : "";
  return xpSection({ icon: "fa-solid fa-bed", title: T("Rooms"), tools: pay,
    body: `<div class="xp-table" style="--xp-cols: 44px minmax(100px, 1fr) minmax(200px, 1.7fr) minmax(110px, auto) 84px"><div class="xp-thead"><span></span><span>${esc(loc("Camp.ColMember"))}</span><span>${esc(T("ColRoom"))}</span><span>${esc(T("ColBoard"))}</span><span>${esc(T("ColPrice"))}</span></div>${rows}</div>` }) + housesHTML();
}

/* -------------------------------------------- */
/*  La carta                                    */
/* -------------------------------------------- */

const SORTS = ["menu", "cheap", "dear", "name"], SLOTS = [["dish", "fa-solid fa-utensils"], ["drink", "fa-solid fa-mug-hot"], ["smoke", "fa-solid fa-smoking"], ["game", "fa-solid fa-dice"], ["show", "fa-solid fa-masks-theater"]];
/** Para buscar sin tildes ni mayúsculas. */
export const fold = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Cómo le gusta la carta a cada usuario: orden y si enseña las historias. */
const prefs = () => { let v = {}; try { v = getSetting("innView") ?? {}; } catch { /* sin ajuste */ } return { sort: SORTS.includes(v.sort) ? v.sort : "menu", compact: !!v.compact }; };
const groupOf = (cat) => Object.keys(GROUPS).find(g => GROUPS[g].includes(cat)) ?? "other";

/** Los renglones que pasan los filtros, ya ordenados, y cuántos hay en cada grupo con los demás filtros puestos. */
export function filterMenu(menu, view, who, { sort = "menu" } = {}) {
  const purse = view.afford ? purseOf(who).cp : 0;
  const pass = menu.filter(l => (!view.tag || tagsOf(l.fare).includes(view.tag)) && (!view.afford || lineCost(l, who) <= purse)
    && (!view.now || (l.fare && !orderBlocked(who, l) && !(l.fare.carry ? null : hadToday(who, l.fare)))));
  const count = {};
  for (const l of pass) { const g = groupOf(catOf(l.fare)); count[g] = (count[g] ?? 0) + 1; }
  const list = view.group ? pass.filter(l => groupOf(catOf(l.fare)) === view.group) : pass;
  const by = { cheap: (a, b) => lineCost(a, who) - lineCost(b, who), dear: (a, b) => lineCost(b, who) - lineCost(a, who), name: (a, b) => a.name.localeCompare(b.name) }[sort];
  return { list: by ? [...list].sort(by) : list, count, total: pass.length };
}

/** Cómo va con la bebida, si está Armería: ebriedad, resaca, adicción. */
function drinkHTML(who) {
  const d = drinkingOf(who);
  if (!d) return "";
  const chip = (icon, key, data, tone) => xpChip({ icon, label: T(`Status.${key}`, data), tip: T(`Status.${key}Tip`), tone });
  return (d.level ? chip("fa-solid fa-wine-glass", "Drunk", { n: d.level }, d.level >= 3 ? "coral" : "amber") : "") + (d.hangover ? chip("fa-solid fa-face-dizzy", "Hangover", {}, "coral") : "")
    + (d.addicted ? chip("fa-solid fa-wine-bottle", d.withdrawal ? "Withdrawal" : "Addicted", {}, "coral") : d.habit ? chip("fa-solid fa-wine-bottle", "Habit", { n: d.habit }, "amber") : "");
}
/** Lo que ya ha tomado hoy de cada clase: de un vistazo se ve qué le queda por aprovechar. */
function todayHTML(who) {
  return `<div class="xi-today"><span data-tooltip="${esc(T("MenuNote"))}">${esc(T("TodayLabel"))}</span>${SLOTS.map(([slot, icon]) => {
    const had = hadToday(who, { slot }), name = T(`Slot.${slot}`), tip = had ? T("SlotUsed", { slot: name, had: had.name }) : T("SlotFree", { slot: name });
    return `<span class="xi-slot${had ? " is-used" : ""}" data-tooltip="${esc(tip)}" aria-label="${esc(tip)}"><i class="${icon}" inert></i>${esc(had?.name ?? name)}</span>`;
  }).join("")}<span class="xi-slot${spaToday(who) ? " is-used" : ""}" data-tooltip="${esc(T("SpaTip", { n: spaMax() }))}"><i class="fa-solid fa-spa" inert></i>${esc(T("SpaCount", { n: spaToday(who), of: spaMax() }))}</span></div>`;
}
function menuHTML(view, inn) {
  const all = mine().filter(a => !isAnimal(a)), who = all.find(a => a.id === view.who) ?? all.find(a => a.id === game.user.character?.id) ?? all[0];
  if (!who) return xpEmpty({ icon: "fa-solid fa-utensils", text: T("NoOwn") });
  const book = innBook(inn), gm = game.user.isGM, { sort, compact } = prefs(), { list, count, total } = filterMenu(book.menu, view, who, { sort }), purse = purseOf(who);
  const own = lineCost({ cp: 1000, inn, fare: { slot: "drink" } }, who) < lineCost({ cp: 1000, inn }) ? T(inn === "lizard" ? "Mug" : "Sewn") : "";
  const options = (keys, now, label) => keys.map(k => `<option value="${k}"${k === now ? " selected" : ""}>${esc(label(k))}</option>`).join("");
  const top = `<div class="xi-pick"><label class="xp-inline"><span>${esc(T("For"))}</span><select data-inn-who>${options(all.map(a => a.id), who.id, id => all.find(a => a.id === id).name)}</select></label>`
    + xpChip({ icon: "fa-solid fa-coins", label: purse.name ? T("PurseFund", { name: purse.name, total: coins(purse.cp) }) : T("Purse", { total: coins(purse.cp) }) }) + (own ? xpChip({ icon: "fa-solid fa-tag", label: own, tone: "jade" }) : "") + drinkHTML(who) + `${todayHTML(who)}</div>`;
  const groups = Object.keys(GROUPS).filter(g => g === view.group || book.menu.some(l => groupOf(catOf(l.fare)) === g));
  const chips = `<div class="xi-chips" role="group">${["", ...groups].map(g => `<button type="button" data-action="innGroup" data-group="${g}" aria-pressed="${g === view.group}"${g && !count[g] && g !== view.group ? " disabled" : ""}>${esc(T(`Group.${g || "all"}`))}<b>${g ? count[g] ?? 0 : total}</b></button>`).join("")}</div>`;
  const dirty = view.group || view.tag || view.now || view.afford || view.q;
  const filters = `<div class="xi-filters"><input type="search" data-inn-search value="${esc(view.q)}" placeholder="${esc(T("Search"))}" aria-label="${esc(T("Search"))}">`
    + `<select data-inn-tag aria-label="${esc(T("UseFor"))}">${options(["", ...TAGS], view.tag, k => (k ? T(`Tag.${k}`) : `${T("UseFor")}: ${T("Tag.all").toLowerCase()}`))}</select><select data-inn-sort aria-label="${esc(T("SortBy"))}">${options(SORTS, sort, k => T(`Sort.${k}`))}</select></div>`
    + `<div class="xi-checks">${[["now", "OnlyNow", view.now], ["afford", "OnlyAfford", view.afford], ["compact", "Compact", compact]].map(([k, label, on]) => `<label class="xp-check"><input type="checkbox" data-inn-check="${k}"${on ? " checked" : ""}> ${esc(T(label))}</label>`).join("")}`
    + `<span class="xi-count" data-inn-count data-of="${book.menu.length}">${esc(T("Shown", { n: list.length, of: book.menu.length }))}</span>${dirty ? `<button type="button" class="xi-clear" data-action="innClear"><i class="fa-solid fa-xmark" inert></i> ${esc(T("Clear"))}</button>` : ""}</div>`;
  const line = (l) => {
    const no = orderBlocked(who, l), note = orderNote(who, l), f = l.fare, does = f ? fareText(f, inn, who) : "";
    return `<li class="xi-line${note || no ? " is-spent" : ""}" data-find="${esc(fold(`${l.name} ${does}`))}">${f?.img ? `<img src="${esc(f.img)}" alt="" loading="lazy">` : `<span class="xi-noimg"><i class="fa-solid fa-utensils" inert></i></span>`}`
      + `<div class="xi-what"><strong>${esc(l.name)}${l.extra ? ` <i class="fa-solid fa-star xi-extra" data-tooltip="${esc(T("Extra"))}" aria-label="${esc(T("Extra"))}"></i>` : ""}</strong>${f ? `<p class="xi-does">${esc(does)}</p>${compact ? "" : `<p class="xi-lore">${esc(loreOf(f))}</p>`}` : ""}</div>`
      + `<div class="xi-buy"><b class="xi-price">${esc(coins(lineCost(l, who)))}</b><span>${xpIconBtn({ action: "innOrder", icon: "fa-solid fa-plus", tip: no || note || T("Order", { what: l.name, name: who.name }), data: { line: l.id, actor: who.id }, disabled: !!no })}`
      + `${gm && (f?.together || !["gear", "spa", "bet", "contest"].includes(f?.slot)) ? xpIconBtn({ action: "innRound", icon: "fa-solid fa-users", tip: T("RoundTip", { what: l.name }), data: { line: l.id } }) : ""}</span></div></li>`;
  };
  const block = (title, lines) => `<section class="xi-list" data-inn-block>${title ? `<h4>${esc(title)}</h4>` : ""}<ul>${lines.map(line).join("")}</ul></section>`;
  const body = sort !== "menu" ? block("", list) : Object.values(GROUPS).flat().map(cat => [cat, list.filter(l => catOf(l.fare) === cat)]).filter(([, x]) => x.length).map(([cat, x]) => block(T(`Cat.${cat}`), x)).join("");
  const better = INNS[inn].hours > 1 ? ` ${T("KayaBetter", { h: INNS[inn].hours, t: INNS[inn].temp })}` : INNS[inn].strong ? ` ${T("LizardStrong", { dc: INNS[inn].strong, up: INNS[inn].kick })}` : "";
  return `<p class="xi-look">${esc(T(`${inn}.Look`))}${esc(better)}${getStay() ? "" : ` ${esc(T("Eat"))}`}</p>${top}<div class="xi-bar">${chips}${filters}</div>`
    + `<div class="xi-lines${compact ? " is-compact" : ""}">${list.length ? body : ""}</div><div data-inn-none${list.length ? " hidden" : ""}>${xpEmpty({ icon: "fa-solid fa-filter-circle-xmark", text: T("None") })}</div>`;
}

/* -------------------------------------------- */
/*  La cuenta                                   */
/* -------------------------------------------- */

function billHTML(stay) {
  const log = stay?.log ?? [];
  if (!log.length) return xpEmpty({ icon: "fa-solid fa-receipt", text: T("BillEmpty") });
  const by = new Map(), days = [...new Set(log.map(x => x.day))].sort((a, b) => b - a);
  for (const x of log) by.set(x.who, (by.get(x.who) ?? 0) + x.cp);
  const people = [...by].sort((a, b) => b[1] - a[1]);
  const day = (d) => `<section class="xi-list"><h4>${esc(loc("Hud.Day", { day: d }))}</h4><table class="xi-bill"><thead><tr><th>${esc(T("ColWho"))}</th><th>${esc(T("ColWhat"))}</th><th>${esc(T("ColCost"))}</th></tr></thead><tbody>${log.filter(x => x.day === d).map(x => `<tr><td>${esc(x.who)}</td><td>${esc(x.what)}</td><td>${esc(coins(x.cp))}</td></tr>`).join("")}</tbody></table></section>`;
  return xpSection({ icon: "fa-solid fa-receipt", title: T("BillBy"), hint: `${T("BillTotal")}: ${coins(stay.spent)}`, note: T("BillNote"), body: `<ul class="xi-people">${people.map(([name, cp]) => `<li><span>${esc(name)}</span><b class="xi-price">${esc(coins(cp))}</b></li>`).join("")}</ul>` }) + days.map(day).join("");
}

/* -------------------------------------------- */
/*  Rumores (solo el DJ)                        */
/* -------------------------------------------- */

function rumorsHTML() {
  const heard = readJourney().rumors ?? {};
  return INN_KEYS.map(k => {
    const all = innBook(k).rumors, known = (heard[k] ?? []).filter(i => all[i]);
    const body = !all.length ? xpEmpty({ icon: "fa-solid fa-ear-listen", text: T("NoRumors") }) : !known.length ? xpEmpty({ icon: "fa-solid fa-ear-listen", text: T("NoneHeard") })
      : `<div class="xi-list">${known.map(i => `<div class="xi-line"><span class="xi-what"><span>${esc(all[i].text)}</span>${all[i].truth ? `<small>${esc(all[i].truth)}</small>` : ""}</span>${xpIconBtn({ action: "innTell", icon: "fa-solid fa-bullhorn", tip: T("Tell"), data: { inn: k, i } })}</div>`).join("")}</div>`;
    return xpSection({ icon: INNS[k].icon, title: innName(k), hint: all.length ? T("Heard", { n: known.length, of: all.length }) : "", body });
  }).join("") + `<div class="xp-row-btns">${xpBtn({ action: "innForget", icon: "fa-solid fa-rotate-left", label: T("Forget"), tip: T("ForgetTip") })}</div>`;
}

/* -------------------------------------------- */
/*  La ventana                                  */
/* -------------------------------------------- */

const TABS = [["rooms", "fa-solid fa-bed"], ...INN_KEYS.map(k => [k, INNS[k].icon]), ["bill", "fa-solid fa-receipt"], ["rumors", "fa-solid fa-ear-listen"]];

/** Los filtros de la carta, quitados. */
const CLEAR = Object.freeze({ group: "", tag: "", q: "", now: false, afford: false });

export class StayApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-stay",
    classes: ["expedicion", "exp-stay-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Inn.Title", icon: "fa-solid fa-bed", resizable: true },
    position: { width: 820, height: 740 },
    actions: {
      innTab: function (_ev, t) { Object.assign(this.view, { tab: t.dataset.tab, group: "" }); this.render(); },
      innGroup: function (_ev, t) { this.view.group = t.dataset.group; this.render(); },
      innClear: function () { Object.assign(this.view, CLEAR); this.render(); },
      innOpen: run(() => openStay()),
      innOrder: run((_ev, t) => order(t.dataset.actor, t.dataset.line)),
      innRound: run((_ev, t) => orderRound(t.dataset.line)),
      innTell: run((_ev, t) => tellRumor(t.dataset.inn, t.dataset.i)),
      innForget: run(async () => { if (await expDialog("confirm", { title: T("Forget"), icon: "fa-solid fa-rotate-left", lead: T("ForgetTip") })) await forgetRumors(); }),
      innKnown: run((_ev, t) => moveKnown(t.dataset.inn, t.dataset.n)),
      innJob: run((_ev, t) => askJob(t.dataset.inn)),
      innJobDone: run((_ev, t) => endJob(t.dataset.inn, true, coins)),
      innJobDrop: run((_ev, t) => endJob(t.dataset.inn, false)),
      innPass: run(function () { return askNights(this.view.nights); }),
      innShort: run(() => shortRest()),
      innLeave: run(async () => { if (await expDialog("confirm", { title: T("Leave"), icon: "fa-solid fa-door-closed", lead: T("LeaveAsk") })) await leaveInn(); }),
      innReread: run(() => forgetBooks()),
      innCity: async () => { (await import("./city-view.mjs")).openCity(); }
    }
  };
  view = { tab: "rooms", nights: 1, who: null, ...CLEAR };

  get title() { return T("Title"); }

  async _renderHTML() {
    const stay = getStay(), gm = game.user.isGM;
    if ((!gm && this.view.tab === "rumors") || (!stay && this.view.tab === "bill")) this.view.tab = "rooms";
    const tab = this.view.tab, p = stay ? preview(this.view.nights, stay) : null;
    const chips = stay ? xpChip({ icon: "fa-solid fa-moon", label: T(stay.nights === 1 ? "ChipOne" : "ChipNights", { n: stay.nights }) }) + xpChip({ icon: "fa-solid fa-coins", label: T("ChipSpent", { total: coins(stay.spent) }) }) + xpChip({ icon: "fa-solid fa-bed", label: T("ChipNight", { total: coins(p.perNight) }), tone: "jade" }) : "";
    const nav = `<nav class="xi-tabs" role="tablist">${TABS.filter(([k]) => (gm || k !== "rumors") && (stay || k !== "bill")).map(([k, ic]) => `<button type="button" role="tab" data-action="innTab" data-tab="${k}" aria-selected="${k === tab}"><i class="${ic}" inert></i><span>${esc(T(`Tab.${k}`))}</span></button>`).join("")}</nav>`;
    const body = INNS[tab] ? menuHTML(this.view, tab) : tab === "bill" ? billHTML(stay) : tab === "rumors" ? rumorsHTML() : roomsHTML(stay);
    const foot = !gm ? "" : !stay ? xpFoot({ left: `<span class="xp-sub">${esc(T("Closed"))}</span>`, buttons: [xpBtn({ action: "innOpen", icon: "fa-solid fa-door-open", label: T("CheckIn"), primary: true })] })
      : xpFoot({ left: `<label class="xp-inline xi-nights"><span>${esc(T("NightsLabel"))}</span><input type="number" min="1" max="${MAX_NIGHTS}" value="${this.view.nights}" data-inn-nights></label><span class="xp-sub">${esc(T("Until", { day: p.to, total: coins(p.total) }))}</span>`,
        buttons: [xpBtn({ action: "innLeave", icon: "fa-solid fa-door-closed", label: T("Leave") }), xpBtn({ action: "innShort", icon: "fa-solid fa-mug-saucer", label: T("RestShort"), tip: T("RestShortTip") }), xpBtn({ action: "innPass", icon: "fa-solid fa-bed", label: this.view.nights === 1 ? T("RestLong") : T("RestMany", { n: this.view.nights }), tip: T("RestLongTip"), primary: true, disabled: !guests(stay).length })] });
    const guide = tab === "rooms" && (stay || !gm) ? xpGuide({ icon: "fa-solid fa-circle-info", text: T(!stay ? "ClosedPlayer" : gm ? "GuideGM" : "GuidePlayer") }) : "";
    return `<div class="xp-frame exp-stay is-${tab}">${xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: INNS[tab] ? innName(tab) : T("Title"), sub: [esc(stay ? T("Since", { day: stay.since }) : T("Port"))], chips,
      tools: xpIconBtn({ action: "innCity", icon: "fa-solid fa-city", tip: loc("City.Open") }) + (gm ? xpIconBtn({ action: "innReread", icon: "fa-solid fa-book-open", tip: T("Reread") }) : "") })}${nav}${guide}<div class="xp-body">${body}</div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const at = `${this.view.tab}:${this.view.group}:${this.view.tag}`, top = content.querySelector(".xp-body")?.scrollTop ?? 0, same = this._lastTab === at;
    const typing = content.querySelector("[data-inn-search]"), caret = typing && typing === globalThis.document?.activeElement ? typing.selectionStart : null;
    content.innerHTML = result;
    if (caret !== null) { const x = content.querySelector("[data-inn-search]"); x?.focus(); x?.setSelectionRange?.(caret, caret); }
    this._lastTab = at;
    if (same) { const b = content.querySelector(".xp-body"); if (b) b.scrollTop = top; }
  }

  #search() {
    const el = this.element;
    let n = 0;
    for (const li of el.querySelectorAll("[data-find]")) { const ok = matches(li.dataset.find, this.view.q); li.hidden = !ok; if (ok) n++; }
    for (const b of el.querySelectorAll("[data-inn-block]")) b.hidden = !b.querySelector("[data-find]:not([hidden])");
    const none = el.querySelector("[data-inn-none]"), count = el.querySelector("[data-inn-count]");
    if (none) none.hidden = n > 0;
    if (count) count.textContent = T("Shown", { n, of: count.dataset.of });
  }

  _onRender() {
    const el = this.element, on = (sel, fn) => el?.querySelectorAll(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } this.render(); }));
    on("[data-inn-room]", (x) => { const [inn, room = ""] = x.value.split(":"); return chooseRoom(x.dataset.innRoom, { inn, room }); });
    on("[data-inn-board]", (x) => chooseRoom(x.dataset.innBoard, { board: x.checked }));
    on("[data-inn-payer]", (x) => setPayer(x.value));
    on("[data-inn-nights]", (x) => { this.view.nights = Math.min(MAX_NIGHTS, Math.max(1, Math.round(Number(x.value) || 1))); });
    on("[data-inn-who]", (x) => { this.view.who = x.value; });
    on("[data-inn-tag]", (x) => { this.view.tag = x.value; });
    on("[data-inn-sort]", (x) => setSetting("innView", { ...prefs(), sort: x.value }));
    on("[data-inn-check]", (x) => (x.dataset.innCheck === "compact" ? setSetting("innView", { ...prefs(), compact: x.checked }) : void (this.view[x.dataset.innCheck] = x.checked)));
    on("[data-inn-extras]", (x) => setSetting("innExtras", x.checked));
    // Buscar no vuelve a dibujar la ventana: esconde lo que no coincide mientras se escribe.
    const box = el?.querySelector("[data-inn-search]");
    box?.addEventListener("input", () => { this.view.q = box.value; this.#search(); });
    box?.addEventListener("keydown", (ev) => { if (ev.key === "Enter") ev.preventDefault(); });
    if (box && this.view.q) this.#search();
    on("[data-inn-price]", (x) => setInnPrice(x.dataset.innPrice, x.value));
  }
}

/** ¿Coincide un renglón con lo que se busca? Todas las palabras, en cualquier orden. */
export const matches = (text, q) => fold(q).split(/\s+/).filter(Boolean).every(w => text.includes(w));

/** Enseña lo que pasará y, si el DJ quiere, pasa las noches. */
export async function askNights(n) {
  const idle = townsfolk().filter(a => timeLeft(a) === cityConf().errands).map(a => a.name), p = preview(n), li = (icon, text) => `<li><i class="${icon}" inert></i> ${esc(text)}</li>`;
  const lines = [li("fa-solid fa-calendar-days", T("Pre.Days", { from: p.from, to: p.to })), li("fa-solid fa-coins", T("Pre.Total", { total: coins(p.total), night: coins(p.perNight) })),
    ...(p.short.length ? [li("fa-solid fa-triangle-exclamation", T("Pre.Short", { who: p.short.join(", ") }))] : []),
    ...(p.cursed.length ? [li("fa-solid fa-skull", T(n === 1 ? "Pre.CurseOne" : "Pre.Curse", { n, who: p.cursed.join(", ") }))] : []),
    ...(p.guide ? [li("fa-solid fa-person-hiking", T("Pre.Guide", p.guide))] : []),
    ...(idle.length ? [li("fa-solid fa-hourglass-half", T("Pre.Idle", { who: idle.join(", ") }))] : []),
    ...(p.drunk.length ? [li("fa-solid fa-face-dizzy", T("Pre.Drunk", { who: p.drunk.join(", ") }))] : []),
    ...(p.hungry.length ? [li("fa-solid fa-bowl-food", T("Pre.Hungry", { who: p.hungry.join(", ") }))] : []),
    ...(p.sick.length ? [li("fa-solid fa-virus", T("Pre.Sick", { who: p.sick.join(", ") }))] : []),
    ...(p.hurt.length ? [li("fa-solid fa-kit-medical", T("Pre.Hurt", { who: p.hurt.join(", ") }))] : [])].join("");
  const r = await expDialog("wait", { title: T(n === 1 ? "OneNight" : "Nights", { n }), icon: "fa-solid fa-bed", lead: T("Pre.Lead"), content: `<ul class="xi-pre">${lines}</ul>${p.hurt.length ? `<label class="xp-check"><input type="checkbox" name="wounds"> ${esc(T("Pre.IgnoreHurt"))}</label>` : ""}`,
    buttons: [{ action: "ok", label: n === 1 ? T("RestLong") : T("RestMany", { n }), icon: "fa-solid fa-bed", default: true, callback: (_ev, b) => ({ ok: true, ignoreWounds: !!b.form?.elements?.wounds?.checked }) }, { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => "cancel" }] });
  return r?.ok ? passNights(n, { ignoreWounds: r.ignoreWounds }) : null;
}

let app = null;
/** Abre la ventana. `tab`: «rooms», «lizard», «kaya» o «rumors» (solo el DJ). */
export function openInn({ tab = null } = {}) {
  app ??= new StayApp();
  if (TABS.some(([k]) => k === tab)) { Object.assign(app.view, { tab, group: "" }); }
  return app.render({ force: true });
}
export function toggleInn() { return app?.rendered ? app.close() : openInn(); }
export function refreshInn() { if (app?.rendered) app.render(); }

/** Botón en los controles de escena: el DJ lo tiene siempre; los jugadores, con el mapa de la ciudad o alojados. */
export function innSceneControl(controls) {
  const tools = controls?.tokens?.tools;
  if (!tools) return;
  let stay = null;
  try { stay = getStay(); } catch { /* aún sin ajustes */ }
  tools.expInn = { name: "expInn", title: "EXP.Inn.ToolTip", icon: "fa-solid fa-bed", order: Object.keys(tools).length, button: true,
    visible: !!game.user?.isGM || isPortScene() || !!stay, onChange: () => { toggleInn(); } };
}
/** Botón en la cabecera del diario de cada posada (el que está puesto en el mapa): abre la ventana en su carta. */
export function innJournalControl(sheet, controls) {
  const doc = sheet?.document ?? sheet?.entry, name = doc?.parent?.name ?? doc?.name ?? "";
  if (!["JournalEntry", "JournalEntryPage"].includes(doc?.documentName) || controls.some(c => c.action === "expInnOpen")) return;
  const key = INN_KEYS.find(k => INNS[k].journal.test(name));
  if (key) controls.unshift({ action: "expInnOpen", icon: INNS[key].icon, label: "EXP.Inn.JournalOpen", onClick: () => { openInn({ tab: key }); } });
}

/** Se apunta al arrancar: los controles de escena se arman antes de que el mundo esté listo. */
export function initInnButtons() {
  Hooks.on("getSceneControlButtons", innSceneControl);
  Hooks.on("getHeaderControlsApplicationV2", innJournalControl);
}

export function initStayView() {
  register("innShow", () => openInn());
  // A un jugador, el botón de los controles le sale y se le quita según el mapa y la estancia.
  let seen = null;
  const controls = () => { const now = isPortScene() || !!getStay(); if (now !== seen && !game.user.isGM) globalThis.ui?.controls?.render?.({ reset: true }); seen = now; };
  Hooks.on("canvasReady", controls);
  Hooks.on(`${MODULE_ID}.journeyChanged`, controls);
  for (const h of ["createItem", "updateItem", "deleteItem"]) Hooks.on(h, (item) => { if (item?.flags?.[MODULE_ID]?.innFare) refreshInn(); });
  for (const h of ["updateJournalEntryPage", "createJournalEntry", "deleteJournalEntry", `${MODULE_ID}.innBooks`]) Hooks.on(h, () => { forgetBooks(); refreshInn(); });
  // La bolsa de quien paga: al cobrar o gastar, cambia lo que se enseña.
  Hooks.on("updateActor", (a, diff) => { if (diff?.system?.currency && (a?.id === party()?.id || members().some(m => m.id === a?.id))) refreshInn(); });
  Hooks.on(`${MODULE_ID}.cardAction`, (action) => { if (action === "exp-inn-open") openInn(); });
  // El botón de la posada del Panel y del HUD.
  Hooks.on(`${MODULE_ID}.panelAction`, (key) => { if (key === "inn") openInn(); });
}
