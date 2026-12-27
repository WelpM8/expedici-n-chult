/**
 * Ventana de la posada (1.76.0): dónde duerme cada uno, la carta y, para el DJ, las noches y los rumores. Los jugadores
 * eligen el cuarto de los suyos y piden para ellos; lo demás es del DJ. La lógica está en `stay.mjs`.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { INNS, INN_KEYS, MAX_NIGHTS, STABLE_KEYS } from "../data/inns.mjs";
import { innBook, forgetBooks } from "../inn-journal.mjs";
import { chooseRoom, coins, fareText, forgetRumors, getStay, guestOf, guests, innName, leaveInn, nightCost, openStay, order, orderBlocked, passNights, preview, setPayer, tellRumor } from "../stay.mjs";
import { readJourney } from "../journey.mjs";
import { isAnimal } from "../needs.mjs";
import { emit, register } from "../socket.mjs";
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
  const beds = INN_KEYS.map(k => `<optgroup label="${esc(innName(k))}">${Object.keys(INNS[k].rooms).map(r => opt(`${k}:${r}`, `${T(`${k}.Room.${r}.Name`)}, ${coins(innBook(k).rooms[r][g.board ? "full" : "bed"])}`)).join("")}</optgroup>`).join("");
  const stalls = isAnimal(actor) ? `<optgroup label="${esc(T("Stables"))}">${STABLE_KEYS.map(k => opt(`stable:${k}`, `${T(`Stable.${k}`)}, ${coins(innBook(INN_KEYS[0]).stables[k].stall)}`)).join("")}</optgroup>` : "";
  return `<select data-inn-room="${actor.id}" aria-label="${esc(T("ColRoom"))}">${stalls}${beds}${opt("", T("Away"))}</select>`;
}
function roomsHTML(stay) {
  const cards = INN_KEYS.map(k => `<article class="xi-inn"><header><i class="${INNS[k].icon}" inert></i><h4>${esc(innName(k))}</h4></header><p>${esc(T(`${k}.Look`))}</p><ul>${T(`${k}.Gives`).split("\n").map(t => `<li>${esc(t)}</li>`).join("")}</ul>`
    + (innBook(k).found ? "" : `<p class="xp-sub">${esc(T("NoJournal", { inn: innName(k) }))}</p>`) + `</article>`).join("");
  const rows = members().map(actor => {
    const g = guestOf(actor, stay), can = game.user.isGM || actor.isOwner;
    return `<div class="xp-tr${g.inn ? "" : " is-out"}"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span><span class="xp-cell">${roomSelect(actor, g, can)}</span>`
      + `<label class="xp-check"><input type="checkbox" data-inn-board="${actor.id}"${g.board ? " checked" : ""}${can && g.inn ? "" : " disabled"}> ${esc(T(g.inn === "stable" ? "Feed" : "Board"))}</label><b class="xi-price">${g.inn ? esc(coins(nightCost(g))) : "—"}</b></div>`;
  }).join("");
  const pay = game.user.isGM ? `<label class="xp-inline xi-payer"><span>${esc(T("Payer.Label"))}</span><select data-inn-payer>${["fund", "each"].map(p => `<option value="${p}"${stay.payer === p ? " selected" : ""}>${esc(T(`Payer.${p}`))}</option>`).join("")}</select></label>` : "";
  return `<div class="xi-inns">${cards}</div>` + xpSection({ icon: "fa-solid fa-bed", title: T("Rooms"), tools: pay,
    body: `<div class="xp-table" style="--xp-cols: 44px minmax(100px, 1fr) minmax(200px, 1.7fr) minmax(110px, auto) 84px"><div class="xp-thead"><span></span><span>${esc(loc("Camp.ColMember"))}</span><span>${esc(T("ColRoom"))}</span><span>${esc(T("ColBoard"))}</span><span>${esc(T("ColPrice"))}</span></div>${rows}</div>` });
}

/* -------------------------------------------- */
/*  La carta                                    */
/* -------------------------------------------- */

function menuHTML(view) {
  const who = mine().find(a => a.id === view.who) ?? mine().find(a => a.type === "character") ?? mine()[0];
  if (!who) return xpEmpty({ icon: "fa-solid fa-utensils", text: T("NoOwn") });
  const inn = view.inn ?? (INNS[guestOf(who).inn] ? guestOf(who).inn : INN_KEYS[0]), book = innBook(inn);
  const pick = `<div class="xi-pick"><label class="xp-inline"><span>${esc(T("For"))}</span><select data-inn-who>${mine().filter(a => !isAnimal(a)).map(a => `<option value="${a.id}"${a.id === who.id ? " selected" : ""}>${esc(a.name)}</option>`).join("")}</select></label>`
    + `<div class="xi-switch" role="group">${INN_KEYS.map(k => `<button type="button" class="exp-btn xp-btn" data-action="innHouse" data-inn="${k}" aria-pressed="${k === inn}"><i class="${INNS[k].icon}" inert></i><span>${esc(innName(k))}</span></button>`).join("")}</div>`
    + `<label class="xp-check"><input type="checkbox" data-inn-useful${view.useful ? " checked" : ""}> ${esc(T("OnlyUseful"))}</label></div>`;
  const by = new Map();
  for (const line of book.menu) { if (view.useful && !line.fare) continue; if (!by.has(line.section)) by.set(line.section, []); by.get(line.section).push(line); }
  const list = [...by].map(([section, lines]) => `<section class="xi-list"><h4>${esc(section)}</h4>${lines.map(l => {
    const no = orderBlocked(who, l), does = fareText(l.fare);
    return `<div class="xi-line"><span class="xi-what"><strong>${esc(l.name)}</strong>${does ? `<small>${esc(does)}</small>` : ""}</span><b class="xi-price">${esc(coins(l.cp))}</b>${xpIconBtn({ action: "innOrder", icon: "fa-solid fa-plus", tip: no || T("Order", { what: l.name, name: who.name }), data: { line: l.id, actor: who.id }, disabled: !!no })}</div>`;
  }).join("")}</section>`).join("");
  return pick + `<p class="xp-section-note">${esc(T("MenuNote"))}</p><div class="xi-menu">${list}</div>`;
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

const TABS = [["rooms", "fa-solid fa-bed"], ["menu", "fa-solid fa-utensils"], ["rumors", "fa-solid fa-ear-listen"]];

export class StayApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-stay",
    classes: ["expedicion", "exp-stay-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Inn.Title", icon: "fa-solid fa-bed", resizable: true },
    position: { width: 760, height: 680 },
    actions: {
      innTab: function (_ev, t) { this.view.tab = t.dataset.tab; this.render(); },
      innHouse: function (_ev, t) { this.view.inn = t.dataset.inn; this.render(); },
      innOpen: run(() => openStay()),
      innOrder: run((_ev, t) => order(t.dataset.actor, t.dataset.line)),
      innTell: run((_ev, t) => tellRumor(t.dataset.inn, t.dataset.i)),
      innForget: run(async () => { if (await expDialog("confirm", { title: T("Forget"), icon: "fa-solid fa-rotate-left", lead: T("ForgetTip") })) await forgetRumors(); }),
      innPass: run(function () { return askNights(this.view.nights); }),
      innLeave: run(async () => { if (await expDialog("confirm", { title: T("Leave"), icon: "fa-solid fa-door-closed", lead: T("LeaveAsk") })) await leaveInn(); }),
      innReread: run(() => forgetBooks())
    }
  };
  view = { tab: "rooms", nights: 1, who: null, inn: null, useful: false };

  get title() { return T("Title"); }

  async _renderHTML() {
    const stay = getStay(), gm = game.user.isGM;
    if (!stay) return `<div class="xp-frame exp-stay">${xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: T("Title"), sub: [esc(T("Port"))] })}<div class="xp-body">${xpEmpty({ icon: "fa-solid fa-bed", text: T(gm ? "Closed" : "ClosedPlayer") })}</div>`
      + `${gm ? xpFoot({ buttons: [xpBtn({ action: "innOpen", icon: "fa-solid fa-door-open", label: T("CheckIn"), primary: true })] }) : ""}</div>`;
    if (!gm && this.view.tab === "rumors") this.view.tab = "rooms";
    const p = preview(this.view.nights, stay);
    const chips = xpChip({ icon: "fa-solid fa-moon", label: T(stay.nights === 1 ? "ChipOne" : "ChipNights", { n: stay.nights }) }) + xpChip({ icon: "fa-solid fa-coins", label: T("ChipSpent", { total: coins(stay.spent) }) }) + xpChip({ icon: "fa-solid fa-bed", label: T("ChipNight", { total: coins(p.perNight) }), tone: "jade" });
    const nav = `<nav class="xi-tabs" role="tablist">${TABS.filter(([k]) => gm || k !== "rumors").map(([k, ic]) => `<button type="button" role="tab" data-action="innTab" data-tab="${k}" aria-selected="${k === this.view.tab}"><i class="${ic}" inert></i><span>${esc(T(`Tab.${k}`))}</span></button>`).join("")}</nav>`;
    const body = this.view.tab === "menu" ? menuHTML(this.view) : this.view.tab === "rumors" ? rumorsHTML() : roomsHTML(stay);
    const foot = gm ? xpFoot({ left: `<label class="xp-inline xi-nights"><span>${esc(T("NightsLabel"))}</span><input type="number" min="1" max="${MAX_NIGHTS}" value="${this.view.nights}" data-inn-nights></label><span class="xp-sub">${esc(T("Until", { day: p.to, total: coins(p.total) }))}</span>`,
      buttons: [xpBtn({ action: "innLeave", icon: "fa-solid fa-door-closed", label: T("Leave") }), xpBtn({ action: "innPass", icon: "fa-solid fa-bed", label: T("Pass"), primary: true, disabled: !guests(stay).length })] }) : "";
    return `<div class="xp-frame exp-stay">${xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: T("Title"), sub: [esc(T("Since", { day: stay.since }))], chips,
      tools: gm ? xpIconBtn({ action: "innReread", icon: "fa-solid fa-book-open", tip: T("Reread") }) : "" })}${nav}${this.view.tab === "rooms" ? xpGuide({ icon: "fa-solid fa-circle-info", text: T(gm ? "GuideGM" : "GuidePlayer") }) : ""}<div class="xp-body">${body}</div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const top = content.querySelector(".xp-body")?.scrollTop ?? 0, same = this._lastTab === `${this.view.tab}:${this.view.inn}`;
    content.innerHTML = result;
    this._lastTab = `${this.view.tab}:${this.view.inn}`;
    if (same) { const b = content.querySelector(".xp-body"); if (b) b.scrollTop = top; }
  }

  _onRender() {
    const el = this.element, on = (sel, fn) => el?.querySelectorAll(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } this.render(); }));
    on("[data-inn-room]", (x) => { const [inn, room = ""] = x.value.split(":"); return chooseRoom(x.dataset.innRoom, { inn, room }); });
    on("[data-inn-board]", (x) => chooseRoom(x.dataset.innBoard, { board: x.checked }));
    on("[data-inn-payer]", (x) => setPayer(x.value));
    on("[data-inn-nights]", (x) => { this.view.nights = Math.min(MAX_NIGHTS, Math.max(1, Math.round(Number(x.value) || 1))); });
    on("[data-inn-who]", (x) => { this.view.who = x.value; this.view.inn = null; });
    on("[data-inn-useful]", (x) => { this.view.useful = x.checked; });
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
export function openInn() { app ??= new StayApp(); return app.render({ force: true }); }
export function refreshInn() { if (app?.rendered) app.render(); }

export function initStayView() {
  register("innShow", () => openInn());
  Hooks.on(`${MODULE_ID}.journeyChanged`, refreshInn);
  Hooks.on("updateJournalEntryPage", () => { forgetBooks(); refreshInn(); });
  Hooks.on(`${MODULE_ID}.cardAction`, (action) => { if (action === "exp-inn-open") openInn(); });
  // El botón de la posada del Panel y del HUD: si aún no se alojan, entran y se abre a todos.
  Hooks.on(`${MODULE_ID}.panelAction`, async (key) => {
    if (key !== "inn" || !game.user.isGM) return;
    try { if (!getStay()) { await openStay(); emit("innShow", {}, "all"); } await openInn(); } catch (err) { ui.notifications.error(err.message); }
  });
}
