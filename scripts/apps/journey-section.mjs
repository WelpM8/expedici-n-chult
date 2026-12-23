/**
 * Pestaña «Expedición» del Panel: lo que dura más de un día. Temporada, guía, ánimo del grupo, campamentos con nombre y
 * marcas del mapa. Todo lo que se toca aquí es del DJ.
 */
import { expDialog, xpBtn, xpChip, xpEmpty, xpIconBtn, xpSection } from "../ui.mjs";
import { MODULE_ID, loc } from "../constants.mjs";
import { SCARS } from "../data/scars.mjs";
import { SEASONS } from "../data/seasons.mjs";
import { UPGRADES, UPGRADE_KEYS } from "../data/camp-upgrades.mjs";
import { chooseGuide, currentGuide, dismissGuide, guideActor, guideDebt, guideName, askGuidePay, changeLoyalty, loyaltyMax, loyaltyState, LOYALTY_MOVES } from "../guides.mjs";
import { getJourney } from "../journey.mjs";
import { moraleDie, moraleLook, moraleOn, moraleValue, reasonsText, setMorale } from "../morale.mjs";
import { allCamps, askCampName, askStash, campHas, campHere, campsOn, leaveCamp, setProject, upgradesOf } from "../named-camps.mjs";
import { setDestination } from "../route.mjs";
import { clearScars } from "../scars.mjs";
import { SEASON_MODES, currentSeason, seasonMode, setSeason } from "../seasons.mjs";
import { getRules } from "../settings.mjs";
import { tellChronicle } from "../chronicle.mjs";
import { dayStats } from "../summary.mjs";
import { getDay } from "../toa.mjs";
import { PANEL_SECTIONS, refreshPanel } from "./panel.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const act = (key, icon, label, { data = {}, primary = false, tip = "" } = {}) => xpBtn({ action: "panelAction", icon, label, primary, tip, data: { key, ...data } });
const small = (key, icon, tip, data = {}) => xpIconBtn({ action: "panelAction", icon, tip, data: { key, ...data } });

function seasonHTML() {
  if (getRules().extras?.seasons === false) return "";
  const mode = seasonMode(), now = currentSeason();
  const opts = SEASON_MODES.map(m => `<option value="${m}"${m === mode ? " selected" : ""}>${esc(loc(SEASONS[m] ? `Season.${m}.Name` : `Season.${m}`))}</option>`).join("");
  return xpSection({ icon: now ? SEASONS[now].icon : "fa-solid fa-calendar-days", title: loc("Season.Title"), hint: now ? loc(`Season.${now}.Name`) : loc("Season.None"), body:
    `<label class="xp-field"><span class="xp-sr">${esc(loc("Season.Title"))}</span><select data-season>${opts}</select></label>`
    + `<p class="xp-sub">${esc(now ? loc(`Season.${now}.Effect`) : loc(mode === "auto" ? "Season.NoCalendar" : "Season.OffHint"))}</p>` });
}

/** Lealtad del guía y lo que la mueve (solo el DJ). */
function loyaltyHTML(g) {
  const n = Math.round(g.loyalty);
  return `<p><strong>${esc(loc("Guides.Loyalty.Title", { n, max: loyaltyMax() }))}</strong> ${esc(loc(`Guides.Loyalty.${loyaltyState(n)}`))}</p><div class="xp-row-btns exp-loyalty">`
    + Object.entries(LOYALTY_MOVES).map(([move, die]) => act("guideLoyalty", move === "help" ? "fa-solid fa-hand-holding-heart" : move === "against" ? "fa-solid fa-thumbs-down" : "fa-solid fa-heart-crack", `${loc(`Guides.Loyalty.Move.${move}`)} (${die.replace("-", "−")})`, { data: { move } })).join("") + `</div>`;
}

export function guideCardHTML() {
  const g = currentGuide();
  if (!g) return `<div class="exp-guide-now is-empty"><p>${esc(loc("Guides.None"))}</p>${act("guideChoose", "fa-solid fa-person-hiking", loc("Guides.Choose"), { tip: loc("Tip.guideChoose") })}</div>`;
  const debt = guideDebt(g), img = guideActor(g.key)?.img;
  const pay = g.deal ? loc("Guides.Working") : debt ? loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: Math.round(debt * g.fee * 100) / 100 }) : loc("Guides.PaidUntil", { day: g.paidUntil ?? getDay() });
  return `<div class="exp-guide-now"><span class="exp-guide-face">${img ? `<img src="${esc(img)}" alt="">` : `<i class="${g.icon}" inert></i>`}</span>`
    + `<div class="exp-guide-info"><strong>${esc(guideName(g.key))}</strong> <em>${esc(loc(`Guides.${g.key}.Title`))}</em>`
    + `<span class="is-perk">${esc(loc(`Guides.${g.key}.Perk`))}</span><span class="is-flaw">${esc(loc(`Guides.${g.key}.Flaw`))}</span>`
    + `<span class="${debt ? "is-flaw" : "xp-muted"}">${esc(pay)}</span>`
    + `<details><summary><i class="fa-solid fa-user-secret" inert></i> ${esc(loc("Guides.OnlyGM"))}</summary><p>${esc(loc(`Guides.${g.key}.Secret`))}</p><p>${esc(loc(`Guides.${g.key}.Deal`))}</p>${loyaltyHTML(g)}<p class="xp-muted">${esc(loc("Guides.SharesXP"))}</p></details></div>`
    + `<div class="exp-guide-btns">${act("guidePay", "fa-solid fa-coins", loc("Guides.Pay"), { primary: !!debt, tip: loc("Tip.guidePay") })}${small("guideChoose", "fa-solid fa-arrows-rotate", loc("Guides.Change"))}${small("guideLeave", "fa-solid fa-person-walking-arrow-right", loc("Guides.Leave"))}</div></div>`;
}

function moraleHTML() {
  if (!moraleOn()) return "";
  const v = moraleValue(), look = moraleLook(v), last = getJourney().morale?.last, die = moraleDie(v);
  const steps = [-3, -2, -1, 0, 1, 2, 3].map(n => { const l = moraleLook(n); return `<button type="button" class="exp-mood${n === v ? " is-now" : ""}${l.tone ? ` is-${l.tone}` : ""}" data-action="panelAction" data-key="moraleSet" data-value="${n}" aria-pressed="${n === v}" aria-label="${esc(l.label)}" data-tooltip="${esc(l.label)}"><i class="${l.icon}" inert></i></button>`; }).join("");
  return xpSection({ icon: "fa-solid fa-heart", title: loc("Morale.Title"), hint: look.label, body: `<div class="exp-moods" role="group" aria-label="${esc(loc("Morale.Title"))}">${steps}</div>`
    + `<p class="xp-sub">${esc(die ? loc(v > 0 ? "Morale.DieUp" : "Morale.DieDown", { die: die.replace("-", "") }) : loc("Morale.NoDie"))}${last?.reasons?.length ? ` ${esc(loc("Morale.Because", { why: reasonsText(last.reasons) }))}` : ""}</p>` });
}

/** Mejoras de un campamento: las hechas y la obra en marcha. */
export function upgradesHTML(camp) {
  const done = upgradesOf(camp);
  return `<div class="xp-chips">${done.map(k => xpChip({ icon: UPGRADES[k].icon, label: loc(`Upgrade.${k}.Name`), tone: "jade", tip: loc(`Upgrade.${k}.Effect`) })).join("")}`
    + (camp.project ? xpChip({ icon: "fa-solid fa-hammer", label: loc("NamedCamp.Building", { what: loc(`Upgrade.${camp.project}.Name`), n: camp.work ?? 0, of: UPGRADES[camp.project].cost }), tone: "amber", tip: loc(`Upgrade.${camp.project}.Effect`) }) : "")
    + (!done.length && !camp.project ? `<span class="xp-sub">${esc(loc("NamedCamp.Bare"))}</span>` : "") + `</div>`;
}
export function projectSelect(camp) {
  const left = UPGRADE_KEYS.filter(k => !camp.upgrades?.[k]);
  return left.length ? `<label class="xp-field">${esc(loc("NamedCamp.Project"))}<select data-camp-project="${esc(camp.id)}"><option value="">${esc(loc("NamedCamp.NoProject"))}</option>`
    + left.map(k => `<option value="${k}"${k === camp.project ? " selected" : ""}>${esc(loc("NamedCamp.ProjectOption", { what: loc(`Upgrade.${k}.Name`), n: UPGRADES[k].cost, does: loc(`Upgrade.${k}.Effect`) }))}</option>`).join("") + `</select></label>` : "";
}

function campsHTML() {
  if (!campsOn()) return "";
  const camps = allCamps(), here = campHere(), day = getDay();
  const rows = camps.map(c => {
    const at = here?.id === c.id, id = c.id;
    const stash = campHas("stash", c) && (c.stash?.food || c.stash?.water) ? ` ${loc("NamedCamp.StashHas", { food: c.stash.food ?? 0, water: c.stash.water ?? 0 })}` : "";
    return `<article class="exp-camp-card${at ? " is-here" : ""}"><header><i class="fa-solid fa-campground" inert></i><strong>${esc(c.name)}</strong><span class="xp-sub">${esc(loc(`Zone.${c.zone}`))}, ${esc(at ? loc("NamedCamp.Here") : loc("NamedCamp.Away", { n: Math.max(0, day - (c.lastDay ?? c.day)) }))}</span>`
      + `<span class="xp-row-btns">${at ? "" : small("campGo", "fa-solid fa-route", loc("NamedCamp.Go"), { id })}${at && campHas("stash", c) ? small("campStash", "fa-solid fa-box-archive", loc("NamedCamp.Stash"), { id }) : ""}${small("campRename", "fa-solid fa-pen", loc("NamedCamp.Rename"), { id })}${small("campLeave", "fa-solid fa-xmark", loc("NamedCamp.Leave"), { id })}</span></header>`
      + upgradesHTML(c) + (stash ? `<p class="xp-sub">${esc(stash)}</p>` : "") + projectSelect(c) + `</article>`;
  }).join("");
  return xpSection({ icon: "fa-solid fa-campground", title: loc("NamedCamp.Title"), tools: here ? "" : act("campFound", "fa-solid fa-flag", loc("NamedCamp.Found"), { tip: loc("Tip.campFound") }),
    body: rows || xpEmpty({ icon: "fa-solid fa-campground", text: loc("NamedCamp.Empty") }) });
}

function scarsHTML() {
  if (getRules().extras?.mapScars === false) return "";
  const day = getDay(), list = Object.entries(getJourney().hexes ?? {}).filter(([, s]) => SCARS[s?.kind] && s.until >= day);
  if (!list.length) return xpSection({ icon: "fa-solid fa-map", title: loc("Scar.Title"), body: xpEmpty({ icon: "fa-solid fa-map", text: loc("Scar.Empty") }) });
  const by = Map.groupBy ? Map.groupBy(list, ([, s]) => s.kind) : list.reduce((m, x) => m.set(x[1].kind, [...(m.get(x[1].kind) ?? []), x]), new Map());
  const rows = [...by].map(([kind, xs]) => `<div class="xp-fact"><i class="${SCARS[kind].icon}" style="color:${SCARS[kind].color}" inert></i><span><strong>${esc(loc(`Scar.${kind}.Name`))}</strong> ${esc(loc(`Scar.${kind}.Effect`))}<br><span class="xp-sub">${esc(xs.map(([k, s]) => loc("Scar.Hex", { key: k, n: s.until - day + 1 })).join(", "))}</span></span><span></span></div>`).join("");
  return xpSection({ icon: "fa-solid fa-map", title: loc("Scar.Title"), hint: loc("Scar.Count", { n: list.length }), tools: small("scarsClear", "fa-solid fa-eraser", loc("Scar.Clear")), body: `<div class="xp-facts">${rows}</div>` });
}

export function journeySection() {
  const tell = dayStats().length ? xpSection({ icon: "fa-solid fa-book-open-reader", title: loc("Chronicle.Title"), note: loc("Chronicle.Hint"), body: `<div class="xp-row-btns">${act("chronicle", "fa-solid fa-book-open-reader", loc("Chronicle.Tell"))}${act("chronicleAll", "fa-solid fa-book", loc("Chronicle.TellAll"))}</div>` }) : "";
  return seasonHTML() + xpSection({ icon: "fa-solid fa-person-hiking", title: loc("Guides.Title"), body: guideCardHTML() }) + moraleHTML() + campsHTML() + scarsHTML() + tell;
}
journeySection.panelTab = "journey";
/** Desplegables de la pestaña (los llama el Panel al dibujarse). */
journeySection.wire = (el) => {
  const on = (sel, fn) => el.querySelectorAll(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } refreshPanel(); }));
  on("[data-season]", (x) => setSeason(x.value));
  on("[data-camp-project]", (x) => setProject(x.dataset.campProject, x.value));
};

export function registerJourneySection() {
  if (!PANEL_SECTIONS.includes(journeySection)) PANEL_SECTIONS.push(journeySection);
  const sure = (title, lead) => expDialog("confirm", { title, icon: "fa-solid fa-triangle-exclamation", lead });
  const camp = (el) => getJourney().camps?.[el?.dataset?.id];
  const run = {
    guideChoose: () => chooseGuide(), guidePay: () => askGuidePay(), guideLoyalty: (el) => changeLoyalty(el.dataset.move),
    guideLeave: async () => { if (await sure(loc("Guides.Leave"), loc("Guides.LeaveAsk", { name: guideName(currentGuide().key) }))) await dismissGuide(); },
    moraleSet: (el) => setMorale(el.dataset.value),
    campFound: () => askCampName(), campRename: (el) => askCampName(camp(el)), campStash: (el) => askStash(camp(el)),
    campGo: (el) => setDestination(camp(el).key, camp(el).name),
    campLeave: async (el) => { if (await sure(loc("NamedCamp.Leave"), loc("NamedCamp.LeaveAsk", { name: camp(el).name }))) await leaveCamp(el.dataset.id); },
    scarsClear: async () => { if (await sure(loc("Scar.Clear"), loc("Scar.ClearAsk"))) await clearScars(); },
    chronicle: () => tellChronicle(), chronicleAll: () => tellChronicle({ all: true })
  };
  Hooks.on(`${MODULE_ID}.panelAction`, async (key, el) => {
    if (!run[key] || !game.user.isGM) return;
    try { await run[key](el); } catch (err) { ui.notifications.error(err.message); }
    refreshPanel();
  });
}
