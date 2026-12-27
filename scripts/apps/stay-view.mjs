/**
 * Ventana de las posadas (1.76.0; una pestaña por casa, 1.77.0): dónde duerme cada uno, la carta de cada una y, para el DJ,
 * las noches, los precios y los rumores. Los jugadores eligen el cuarto de los suyos y piden para ellos; lo demás es del
 * DJ. Se abre desde el mapa de la ciudad, los controles de escena, el Panel o el diario de la posada. La lógica, en `stay.mjs`.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { INNS, INN_KEYS, MAX_NIGHTS, PRICE_STEPS, STABLE_KEYS } from "../data/inns.mjs";
import { innBook, forgetBooks } from "../inn-journal.mjs";
import { chooseRoom, coins, fareText, forgetRumors, getStay, guestOf, guests, innName, isPortScene, leaveInn, lineCost, loreOf, nightCost, openStay, order, orderBlocked, orderNote, orderRound, passNights, preview, priceOfInn, roomCost, setInnPrice, setPayer, tellRumor } from "../stay.mjs";
import { readJourney } from "../journey.mjs";
import { isAnimal } from "../needs.mjs";
import { register } from "../socket.mjs";
import { getDay, members } from "../toa.mjs";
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
/** Las dos casas, con sus cuartos y lo que dan. */
function housesHTML() {
  return `<div class="xi-inns">${INN_KEYS.map(k => `<article class="xi-inn is-${k}"><header><i class="${INNS[k].icon}" inert></i><h4>${esc(innName(k))}</h4></header><p>${esc(T(`${k}.Look`))}</p>`
    + `<dl class="xi-beds">${Object.keys(INNS[k].rooms).map(r => `<div><dt>${esc(T(`${k}.Room.${r}.Name`))}<small>${esc(T(`RoomGives.${k === "kaya" ? "bath" : r}`))}</small></dt><dd>${esc(coins(roomCost(k, r, false)))}</dd></div>`).join("")}</dl>${inside(k)}`
    + (innBook(k).found || !game.user.isGM ? "" : `<p class="xp-sub">${esc(T("NoJournal", { inn: innName(k) }))}</p>`) + `</article>`).join("")}</div>`;
}
function roomsHTML(stay) {
  if (!stay) return housesHTML();
  const rows = members().map(actor => {
    const g = guestOf(actor, stay), can = game.user.isGM || actor.isOwner;
    return `<div class="xp-tr${g.inn ? "" : " is-out"}"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span><span class="xp-cell">${roomSelect(actor, g, can)}</span>`
      + `<label class="xp-check"><input type="checkbox" data-inn-board="${actor.id}"${g.board ? " checked" : ""}${can && g.inn ? "" : " disabled"}> ${esc(T(g.inn === "stable" ? "Feed" : "Board"))}</label><b class="xi-price">${g.inn ? esc(coins(nightCost(g))) : "—"}</b></div>`;
  }).join("");
  const pay = game.user.isGM ? `<label class="xp-inline xi-payer"><span>${esc(T("Payer.Label"))}</span><select data-inn-payer>${["fund", "each"].map(p => `<option value="${p}"${stay.payer === p ? " selected" : ""}>${esc(T(`Payer.${p}`))}</option>`).join("")}</select></label>` : "";
  return xpSection({ icon: "fa-solid fa-bed", title: T("Rooms"), tools: pay,
    body: `<div class="xp-table" style="--xp-cols: 44px minmax(100px, 1fr) minmax(200px, 1.7fr) minmax(110px, auto) 84px"><div class="xp-thead"><span></span><span>${esc(loc("Camp.ColMember"))}</span><span>${esc(T("ColRoom"))}</span><span>${esc(T("ColBoard"))}</span><span>${esc(T("ColPrice"))}</span></div>${rows}</div>` }) + housesHTML();
}

/* -------------------------------------------- */
/*  La carta                                    */
/* -------------------------------------------- */

function menuHTML(view, inn) {
  const all = mine().filter(a => !isAnimal(a)), who = all.find(a => a.id === view.who) ?? all.find(a => a.id === game.user.character?.id) ?? all[0];
  if (!who) return xpEmpty({ icon: "fa-solid fa-utensils", text: T("NoOwn") });
  const book = innBook(inn), gm = game.user.isGM, sections = [...new Set(book.menu.map(l => l.section))], only = sections.includes(view.section) ? view.section : "";
  const own = lineCost({ cp: 1000, inn, fare: { slot: "drink" } }, who) < lineCost({ cp: 1000, inn }) ? T(inn === "lizard" ? "Mug" : "Sewn") : "";
  const price = gm ? `<label class="xp-inline" data-tooltip="${esc(T("PriceTip"))}"><span>${esc(T("Price"))}</span><select data-inn-price="${inn}">${PRICE_STEPS.map(n => `<option value="${n}"${n === priceOfInn(inn) ? " selected" : ""}>${esc(T("PriceTimes", { n }))}</option>`).join("")}</select></label>` : "";
  const head = `<div class="xi-pick"><label class="xp-inline"><span>${esc(T("For"))}</span><select data-inn-who>${all.map(a => `<option value="${a.id}"${a.id === who.id ? " selected" : ""}>${esc(a.name)}</option>`).join("")}</select></label>${price}${own ? xpChip({ icon: "fa-solid fa-tag", label: own, tone: "jade" }) : ""}</div>`
    + `<div class="xi-chips" role="group">${["", ...sections].map(x => `<button type="button" data-action="innSection" data-section="${esc(x)}" aria-pressed="${x === only}">${esc(x || T("All"))}</button>`).join("")}</div>`;
  const line = (l) => {
    const no = orderBlocked(who, l), note = orderNote(who, l), f = l.fare;
    return `<li class="xi-line${note ? " is-spent" : ""}">${f?.img ? `<img src="${esc(f.img)}" alt="">` : `<span class="xi-noimg"><i class="fa-solid fa-utensils" inert></i></span>`}`
      + `<div class="xi-what"><strong>${esc(l.name)}</strong>${f ? `<p class="xi-does">${esc(fareText(f, inn, who))}</p><p class="xi-lore">${esc(loreOf(f))}</p>` : ""}</div>`
      + `<div class="xi-buy"><b class="xi-price">${esc(coins(lineCost(l, who)))}</b><span>${xpIconBtn({ action: "innOrder", icon: "fa-solid fa-plus", tip: no || note || T("Order", { what: l.name, name: who.name }), data: { line: l.id, actor: who.id }, disabled: !!no })}`
      + `${gm && !["gear", "spa"].includes(f?.slot) ? xpIconBtn({ action: "innRound", icon: "fa-solid fa-users", tip: T("RoundTip", { what: l.name }), data: { line: l.id } }) : ""}</span></div></li>`;
  };
  const better = INNS[inn].hours > 1 ? ` ${T("KayaBetter", { h: INNS[inn].hours, t: INNS[inn].temp })}` : "";
  return `<p class="xi-look">${esc(T(`${inn}.Look`))}${esc(better)}</p>${head}<p class="xp-section-note">${esc(T("MenuNote"))}${getStay() ? "" : ` ${esc(T("Eat"))}`}</p>`
    + sections.filter(x => !only || x === only).map(x => `<section class="xi-list"><h4>${esc(x)}</h4><ul>${book.menu.filter(l => l.section === x).map(line).join("")}</ul></section>`).join("");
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

const TABS = [["rooms", "fa-solid fa-bed"], ...INN_KEYS.map(k => [k, INNS[k].icon]), ["rumors", "fa-solid fa-ear-listen"]];

export class StayApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-stay",
    classes: ["expedicion", "exp-stay-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Inn.Title", icon: "fa-solid fa-bed", resizable: true },
    position: { width: 820, height: 740 },
    actions: {
      innTab: function (_ev, t) { this.view.tab = t.dataset.tab; this.view.section = ""; this.render(); },
      innSection: function (_ev, t) { this.view.section = t.dataset.section; this.render(); },
      innOpen: run(() => openStay()),
      innOrder: run((_ev, t) => order(t.dataset.actor, t.dataset.line)),
      innRound: run((_ev, t) => orderRound(t.dataset.line)),
      innTell: run((_ev, t) => tellRumor(t.dataset.inn, t.dataset.i)),
      innForget: run(async () => { if (await expDialog("confirm", { title: T("Forget"), icon: "fa-solid fa-rotate-left", lead: T("ForgetTip") })) await forgetRumors(); }),
      innPass: run(function () { return askNights(this.view.nights); }),
      innLeave: run(async () => { if (await expDialog("confirm", { title: T("Leave"), icon: "fa-solid fa-door-closed", lead: T("LeaveAsk") })) await leaveInn(); }),
      innReread: run(() => forgetBooks())
    }
  };
  view = { tab: "rooms", nights: 1, who: null, section: "" };

  get title() { return T("Title"); }

  async _renderHTML() {
    const stay = getStay(), gm = game.user.isGM;
    if (!gm && this.view.tab === "rumors") this.view.tab = "rooms";
    const tab = this.view.tab, p = stay ? preview(this.view.nights, stay) : null;
    const chips = stay ? xpChip({ icon: "fa-solid fa-moon", label: T(stay.nights === 1 ? "ChipOne" : "ChipNights", { n: stay.nights }) }) + xpChip({ icon: "fa-solid fa-coins", label: T("ChipSpent", { total: coins(stay.spent) }) }) + xpChip({ icon: "fa-solid fa-bed", label: T("ChipNight", { total: coins(p.perNight) }), tone: "jade" }) : "";
    const nav = `<nav class="xi-tabs" role="tablist">${TABS.filter(([k]) => gm || k !== "rumors").map(([k, ic]) => `<button type="button" role="tab" data-action="innTab" data-tab="${k}" aria-selected="${k === tab}"><i class="${ic}" inert></i><span>${esc(T(`Tab.${k}`))}</span></button>`).join("")}</nav>`;
    const body = INNS[tab] ? menuHTML(this.view, tab) : tab === "rumors" ? rumorsHTML() : roomsHTML(stay);
    const foot = !gm ? "" : !stay ? xpFoot({ left: `<span class="xp-sub">${esc(T("Closed"))}</span>`, buttons: [xpBtn({ action: "innOpen", icon: "fa-solid fa-door-open", label: T("CheckIn"), primary: true })] })
      : xpFoot({ left: `<label class="xp-inline xi-nights"><span>${esc(T("NightsLabel"))}</span><input type="number" min="1" max="${MAX_NIGHTS}" value="${this.view.nights}" data-inn-nights></label><span class="xp-sub">${esc(T("Until", { day: p.to, total: coins(p.total) }))}</span>`,
        buttons: [xpBtn({ action: "innLeave", icon: "fa-solid fa-door-closed", label: T("Leave") }), xpBtn({ action: "innPass", icon: "fa-solid fa-bed", label: T("Pass"), primary: true, disabled: !guests(stay).length })] });
    const guide = tab === "rooms" && (stay || !gm) ? xpGuide({ icon: "fa-solid fa-circle-info", text: T(!stay ? "ClosedPlayer" : gm ? "GuideGM" : "GuidePlayer") }) : "";
    return `<div class="xp-frame exp-stay is-${tab}">${xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: INNS[tab] ? innName(tab) : T("Title"), sub: [esc(stay ? T("Since", { day: stay.since }) : T("Port"))], chips,
      tools: gm ? xpIconBtn({ action: "innReread", icon: "fa-solid fa-book-open", tip: T("Reread") }) : "" })}${nav}${guide}<div class="xp-body">${body}</div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const at = `${this.view.tab}:${this.view.section}`, top = content.querySelector(".xp-body")?.scrollTop ?? 0, same = this._lastTab === at;
    content.innerHTML = result;
    this._lastTab = at;
    if (same) { const b = content.querySelector(".xp-body"); if (b) b.scrollTop = top; }
  }

  _onRender() {
    const el = this.element, on = (sel, fn) => el?.querySelectorAll(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } this.render(); }));
    on("[data-inn-room]", (x) => { const [inn, room = ""] = x.value.split(":"); return chooseRoom(x.dataset.innRoom, { inn, room }); });
    on("[data-inn-board]", (x) => chooseRoom(x.dataset.innBoard, { board: x.checked }));
    on("[data-inn-payer]", (x) => setPayer(x.value));
    on("[data-inn-nights]", (x) => { this.view.nights = Math.min(MAX_NIGHTS, Math.max(1, Math.round(Number(x.value) || 1))); });
    on("[data-inn-who]", (x) => { this.view.who = x.value; });
    on("[data-inn-price]", (x) => setInnPrice(x.dataset.innPrice, x.value));
  }
}

/** Enseña lo que pasará y, si el DJ quiere, pasa las noches. */
export async function askNights(n) {
  const p = preview(n), li = (icon, text) => `<li><i class="${icon}" inert></i> ${esc(text)}</li>`;
  const lines = [li("fa-solid fa-calendar-days", T("Pre.Days", { from: p.from, to: p.to })), li("fa-solid fa-coins", T("Pre.Total", { total: coins(p.total), night: coins(p.perNight) })),
    ...(p.short.length ? [li("fa-solid fa-triangle-exclamation", T("Pre.Short", { who: p.short.join(", ") }))] : []),
    ...(p.cursed.length ? [li("fa-solid fa-skull", T(n === 1 ? "Pre.CurseOne" : "Pre.Curse", { n, who: p.cursed.join(", ") }))] : []),
    ...(p.guide ? [li("fa-solid fa-person-hiking", T("Pre.Guide", p.guide))] : []),
    ...(p.sick.length ? [li("fa-solid fa-virus", T("Pre.Sick", { who: p.sick.join(", ") }))] : []),
    ...(p.hurt.length ? [li("fa-solid fa-kit-medical", T("Pre.Hurt", { who: p.hurt.join(", ") }))] : [])].join("");
  const r = await expDialog("wait", { title: T(n === 1 ? "OneNight" : "Nights", { n }), icon: "fa-solid fa-bed", lead: T("Pre.Lead"), content: `<ul class="xi-pre">${lines}</ul>${p.hurt.length ? `<label class="xp-check"><input type="checkbox" name="wounds"> ${esc(T("Pre.IgnoreHurt"))}</label>` : ""}`,
    buttons: [{ action: "ok", label: T("Pass"), icon: "fa-solid fa-bed", default: true, callback: (_ev, b) => ({ ok: true, ignoreWounds: !!b.form?.elements?.wounds?.checked }) }, { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => "cancel" }] });
  return r?.ok ? passNights(n, { ignoreWounds: r.ignoreWounds }) : null;
}

let app = null;
/** Abre la ventana. `tab`: «rooms», «lizard», «kaya» o «rumors» (solo el DJ). */
export function openInn({ tab = null } = {}) {
  app ??= new StayApp();
  if (TABS.some(([k]) => k === tab)) { app.view.tab = tab; app.view.section = ""; }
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
  Hooks.on("updateJournalEntryPage", () => { forgetBooks(); refreshInn(); });
  Hooks.on(`${MODULE_ID}.cardAction`, (action) => { if (action === "exp-inn-open") openInn(); });
  // El botón de la posada del Panel y del HUD.
  Hooks.on(`${MODULE_ID}.panelAction`, (key) => { if (key === "inn") openInn(); });
}
