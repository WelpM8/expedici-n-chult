/**
 * Pestaña «Expedición» del Panel: lo que dura más de un día. Temporada, guía, ánimo del grupo, campamentos con nombre y
 * marcas del mapa, y el camino recorrido. Todo lo que se toca aquí es del DJ.
 */
import { expDialog, xpBtn, xpChip, xpEmpty, xpIconBtn, xpSection } from "../ui.mjs";
import { MODULE_ID, loc } from "../constants.mjs";
import { SCARS } from "../data/scars.mjs";
import { SEASONS } from "../data/seasons.mjs";
import { UPGRADES, UPGRADE_KEYS } from "../data/camp-upgrades.mjs";
import { advanceGoal, askGuidePay, changeLoyalty, currentGuide, dismissGuide, guideName, setQuiet, undoGoal } from "../guides.mjs";
import { showGuideCard } from "../guide-cards.mjs";
import { drawCard } from "../tarot.mjs";
import { resetFavor, useFavor } from "../guide-favors.mjs";
import { goToPlace, askPath, askReset, bringSheet, chooseGuide, guideCardHTML, openGuideSheet } from "./guide-view.mjs";
import { tellPlaces } from "../guide-places.mjs";
import { giantsOver, raiseTrail } from "../giants.mjs";
import { readJourney } from "../journey.mjs";
import { moraleDie, moraleLook, moraleOn, moraleValue, reasonsText, setMorale, temperOn } from "../morale.mjs";
import { temperRun, temperSection } from "./temper-view.mjs";
import { allCamps, askCampName, askStash, campHas, campHere, campsOn, leaveCamp, setProject, upgradesOf } from "../named-camps.mjs";
import { clearTrails, forgetGround, setDestination, trailCount, trailDays, TRAIL_DAYS } from "../route.mjs";
import { clearScars } from "../scars.mjs";
import { SEASON_MODES, currentSeason, seasonMode, setSeason } from "../seasons.mjs";
import { getSetting, readRules, setSetting } from "../settings.mjs";
import { getState, log } from "../state.mjs";
import { tellChronicle } from "../chronicle.mjs";
import { dayStats } from "../summary.mjs";
import { getDay } from "../toa.mjs";
import { PANEL_SECTIONS, refreshPanel } from "./panel.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const act = (key, icon, label, { data = {}, primary = false, tip = "" } = {}) => xpBtn({ action: "panelAction", icon, label, primary, tip, data: { key, ...data } });
const small = (key, icon, tip, data = {}) => xpIconBtn({ action: "panelAction", icon, tip, data: { key, ...data } });

function seasonHTML() {
  if (readRules().extras?.seasons === false) return "";
  const mode = seasonMode(), now = currentSeason();
  const opts = SEASON_MODES.map(m => `<option value="${m}"${m === mode ? " selected" : ""}>${esc(loc(SEASONS[m] ? `Season.${m}.Name` : `Season.${m}`))}</option>`).join("");
  return xpSection({ icon: now ? SEASONS[now].icon : "fa-solid fa-calendar-days", title: loc("Season.Title"), hint: now ? loc(`Season.${now}.Name`) : loc("Season.None"), body:
    `<label class="xp-field"><span class="xp-sr">${esc(loc("Season.Title"))}</span><select data-season>${opts}</select></label>`
    + `<p class="xp-sub">${esc(now ? loc(`Season.${now}.Effect`) : loc(mode === "auto" ? "Season.NoCalendar" : "Season.OffHint"))}</p>` });
}

function moraleHTML() {
  if (temperOn()) return temperSection();
  if (!moraleOn()) return "";
  const v = moraleValue(), look = moraleLook(v), last = readJourney().morale?.last, die = moraleDie(v);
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
  if (readRules().extras?.mapScars === false) return "";
  const day = getDay(), list = Object.entries(readJourney().hexes ?? {}).filter(([, s]) => SCARS[s?.kind] && s.until >= day);
  if (!list.length) return xpSection({ icon: "fa-solid fa-map", title: loc("Scar.Title"), body: xpEmpty({ icon: "fa-solid fa-map", text: loc("Scar.Empty") }) });
  const by = Map.groupBy ? Map.groupBy(list, ([, s]) => s.kind) : list.reduce((m, x) => m.set(x[1].kind, [...(m.get(x[1].kind) ?? []), x]), new Map());
  const rows = [...by].map(([kind, xs]) => `<div class="xp-fact"><i class="${SCARS[kind].icon}" style="color:${SCARS[kind].color}" inert></i><span><strong>${esc(loc(`Scar.${kind}.Name`))}</strong> ${esc(loc(`Scar.${kind}.Effect`))}<br><span class="xp-sub">${esc(xs.map(([k, s]) => loc("Scar.Hex", { key: k, n: s.until - day + 1 })).join(", "))}</span></span><span></span></div>`).join("");
  return xpSection({ icon: "fa-solid fa-map", title: loc("Scar.Title"), hint: loc("Scar.Count", { n: list.length }), tools: small("scarsClear", "fa-solid fa-eraser", loc("Scar.Clear")), body: `<div class="xp-facts">${rows}</div>` });
}

/** Hexágonos conocidos, si la regla del cartógrafo está encendida (sin ella no cambian nada). */
const knownCount = () => readRules().extras?.cartographer === false ? 0 : (getState().visitedHexes ?? []).length;
/** El camino dibujado en el mapa: cuánto dura y el botón de borrarlo. */
function trailHTML() {
  const n = trailCount(), known = knownCount(), keep = trailDays(), days = TRAIL_DAYS.includes(keep) ? TRAIL_DAYS : [...TRAIL_DAYS, keep];
  const opts = days.map(d => `<option value="${d}"${d === keep ? " selected" : ""}>${esc(loc(d ? "Trail.Days" : "Trail.Never", { n: d }))}</option>`).join("");
  return xpSection({ icon: "fa-solid fa-route", title: loc("Trail.Title"), hint: loc(n === 0 ? "Trail.CountNone" : n === 1 ? "Trail.CountOne" : "Trail.Count", { n }),
    tools: n || known ? act("trailClear", "fa-solid fa-eraser", loc("Trail.Clear"), { tip: loc("Trail.ClearTip") }) : "",
    body: `<label class="xp-field">${esc(loc("Trail.Fade"))}<select data-trail-days>${opts}</select></label>`
      + `<p class="xp-sub">${esc(loc(getSetting("trail") === "none" ? "Trail.Off" : keep ? "Trail.FadeHint" : "Trail.NeverHint"))}${known ? ` ${esc(loc(known === 1 ? "Trail.KnownOne" : "Trail.Known", { n: known }))}` : ""}</p>` });
}
async function askClearTrail() {
  const n = trailCount(), known = knownCount();
  const answer = await expDialog("confirm", { title: loc("Trail.Clear"), icon: "fa-solid fa-eraser", lead: loc("Trail.ClearAsk"),
    content: known ? `<label class="xp-check"><input type="checkbox" name="forget"${n ? "" : " checked"}> ${esc(loc("Trail.Forget", { n: known }))}</label><p class="xp-sub">${esc(loc("Trail.ForgetHint"))}</p>` : "",
    yes: { label: loc("Trail.ClearGo"), icon: "fa-solid fa-eraser", callback: (_ev, button) => ({ forget: !!button?.form?.elements?.forget?.checked }) } });
  if (!answer) return;
  const gone = await clearTrails();
  if (answer.forget) await forgetGround();
  await log("tools", loc(answer.forget ? "Trail.LogForget" : "Trail.Log", { n: gone }));
}

export function journeySection() {
  const tell = dayStats().length ? xpSection({ icon: "fa-solid fa-book-open-reader", title: loc("Chronicle.Title"), note: loc("Chronicle.Hint"), body: `<div class="xp-row-btns">${act("chronicle", "fa-solid fa-book-open-reader", loc("Chronicle.Tell"))}${act("chronicleAll", "fa-solid fa-book", loc("Chronicle.TellAll"))}</div>` }) : "";
  return seasonHTML() + xpSection({ icon: "fa-solid fa-person-hiking", title: loc("Guides.Title"), body: guideCardHTML() }) + moraleHTML() + campsHTML() + scarsHTML() + trailHTML() + tell;
}
journeySection.panelTab = "journey";
/** Desplegables de la pestaña (los llama el Panel al dibujarse). */
journeySection.wire = (el) => {
  const on = (sel, fn) => el.querySelectorAll(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } refreshPanel(); }));
  on("[data-season]", (x) => setSeason(x.value));
  on("[data-trail-days]", (x) => setSetting("trailDays", Number(x.value) || 0));
  on("[data-camp-project]", (x) => setProject(x.dataset.campProject, x.value));
};

export function registerJourneySection() {
  if (!PANEL_SECTIONS.includes(journeySection)) PANEL_SECTIONS.push(journeySection);
  const sure = (title, lead) => expDialog("confirm", { title, icon: "fa-solid fa-triangle-exclamation", lead });
  const camp = (el) => readJourney().camps?.[el?.dataset?.id];
  const run = {
    guideChoose: () => chooseGuide(), guidePay: () => askGuidePay(), guideLoyalty: (el) => changeLoyalty(el.dataset.move),
    guideCard: () => showGuideCard(currentGuide()?.key), guideTell: () => tellPlaces(currentGuide()?.key), guideGo: (el) => goToPlace(el.dataset.hex, el.dataset.place), guideQuiet: (el) => setQuiet(!!el.dataset.on), tarotDraw: () => drawCard(), guideFavor: () => useFavor(), guideFavorReset: () => resetFavor(), guideGoal: () => advanceGoal(), guideGoalUndo: () => undoGoal(), guidePath: () => askPath(), guideReset: () => askReset(), guideBring: () => bringSheet(), giantsAdd: () => raiseTrail(2), giantsClear: () => giantsOver(),
    guideLeave: async () => { if (await sure(loc("Guides.Leave"), loc("Guides.LeaveAsk", { name: guideName(currentGuide().key) }))) await dismissGuide(); },
    moraleSet: (el) => setMorale(el.dataset.value), ...temperRun,
    campFound: () => askCampName(), campRename: (el) => askCampName(camp(el)), campStash: (el) => askStash(camp(el)),
    campGo: (el) => setDestination(camp(el).key, camp(el).name),
    campLeave: async (el) => { if (await sure(loc("NamedCamp.Leave"), loc("NamedCamp.LeaveAsk", { name: camp(el).name }))) await leaveCamp(el.dataset.id); },
    scarsClear: async () => { if (await sure(loc("Scar.Clear"), loc("Scar.ClearAsk"))) await clearScars(); },
    trailClear: () => askClearTrail(),
    chronicle: () => tellChronicle(), chronicleAll: () => tellChronicle({ all: true })
  };
  // Los botones de la tarjeta con la que el guía cuenta sus ramas: verlas (cualquiera) y elegir (el DJ).
  Hooks.on(`${MODULE_ID}.cardAction`, (action) => { if (action === "exp-guide-sheet") openGuideSheet().catch(err => ui.notifications?.error?.(err.message)); });
  Hooks.on(`${MODULE_ID}.askPath`, () => { askPath().then(() => refreshPanel()).catch(err => ui.notifications?.error?.(err.message)); });
  Hooks.on(`${MODULE_ID}.panelAction`, async (key, el) => {
    if (!run[key] || !game.user.isGM) return;
    try { await run[key](el); } catch (err) { ui.notifications.error(err.message); }
    refreshPanel();
  });
}
