/**
 * Panel de la expedición (solo el DM): el día entero desde una ventana.
 */
import { emit } from "../socket.mjs";
import { MARCH_KEYS } from "../camp.mjs";
import { participates } from "../needs.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import * as Day from "../day.mjs";
import { computeDC } from "../dcs.mjs";
import { DIRECTIONS, dirLabel } from "../navigation.mjs";
import { getRules, getSetting, isMeatgrinder, setSetting } from "../settings.mjs";
import { getState, updateState, withStaleRecovery } from "../state.mjs";
import { getDay, members, party, partyToken, setTravelFlags, toaReady, travelFlags } from "../toa.mjs";
import { weatherLabel } from "../weather.mjs";
import { calendarOn, setDayTo } from "../days.mjs";
import { HELP_FOR_PHASE, maybeWelcome, openHelp } from "../help.mjs";
import { openEncounterGen } from "./encounter-gen.mjs";
import { runTestDay } from "../test-day.mjs";
import { advanceRoute, currentRoute, daysFor, mapPlaces, placesAt, setDestination } from "../route.mjs";
import { hexKey, regionScene } from "../toa.mjs";
import { currentZone } from "../zones.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const roleOptions = (actor, plan, current) => Day.roleOptionsHTML(actor, plan, current);
const PHASES = ["dawn", "travel", "camp", "night", "rest"];

/** Datos de la vista previa de orientación (CD estimada, cartógrafo y ventaja en hexágono revisitado). */
export function navPreviewInfo(s, zoneInfo, rules = getRules(), meatgrinder = isMeatgrinder()) {
  if (rules.extras?.navPreview === false || s.inPlace || !zoneInfo?.zone || zoneInfo.zone === "ocean") return null;
  const carto = Day.cartographerMod(s.plan, rules);
  const info = computeDC("nav", {
    zone: zoneInfo.zone,
    pace: s.plan.pace,
    weather: s.weather ?? {},
    cartographer: carto,
    rules,
    meatgrinder
  });
  if (!info) return null;
  const revisitAdv = !!(zoneInfo.key && (s.visitedHexes ?? []).includes(zoneInfo.key) && rules.extras?.cartographer !== false);
  return { dc: info.dc, carto, revisitAdv, disadvantage: info.disadvantage, parts: info.parts };
}

/** Secciones que otras partes del módulo añaden al panel (reserva, campamento…). */
export const PANEL_SECTIONS = [];

/** Pregunta si soltar una acción que lleva un rato sin terminar. */
export const confirmStale = (age) => foundry.applications.api.DialogV2.confirm({
  window: { title: loc("Panel.Stale.Title"), icon: "fa-solid fa-hourglass-end" },
  content: `<p>${esc(loc("Panel.Stale.Body", { s: Math.round(age / 1000) }))}</p>`, rejectClose: false
});

const run = (fn) => async function (event, target) {
  try { await withStaleRecovery(() => fn.call(this, event, target), confirmStale); }
  catch (err) { ui.notifications.error(err.message); console.error(`${MODULE_ID} |`, err); }
  finally { if (this.rendered) this.render(); }
};

export class ExpeditionPanel extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-panel",
    classes: ["expedicion", "exp-panel-app"],
    tag: "section",
    window: { title: "EXP.Title", icon: "fa-solid fa-route", resizable: true },
    position: { width: 480, height: "auto" },
    actions: {
      startDay: run(() => Day.startDay()),
      inPlace: run(() => Day.dayInPlace()),
      stayToday: run(() => Day.dayInPlace()),
      openMarch: run(() => { emit("openMarch", {}, "all"); Hooks.callAll(`${MODULE_ID}.openMarch`); }),
      continueDay: run(() => Day.continueDay()),
      shelter: run(() => Day.decideStorm("shelter")),
      go: run(() => Day.decideStorm("go")),
      step: run((ev, t) => Day.step(Number(t.dataset.dir))),
      undoStep: run(() => Day.undoStep()),
      arrive: run(() => Day.arrive()),
      endTravel: run(() => Day.endTravel()),
      rerollNav: run(() => Day.rerollNavigation()),
      toggleLost: run(() => Day.setLost(!travelFlags().lost)),
      editWeather: run(function () { this._editWeather = !this._editWeather; }),
      editDay: run(function () { this._editDay = !this._editDay; }),
      help: run((ev, t) => openHelp(t.dataset.page)),
      openEncounterGen: run(() => openEncounterGen()),
      testDay: run(() => runTestDay()),
      advanceRoute: run(() => advanceRoute()),
      clearDestination: run(() => setDestination(null)),
      pickDestination: run(function () { return pickOnMap(this); }),
      dayStep: function (ev, t) {
        const input = this.element?.querySelector("input[name='exp-day']");
        if (input) input.value = String(Math.max(0, (Number(input.value) || 0) + Number(t.dataset.delta || 0)));
      },
      applyDay: run(async function () {
        const el = this.element;
        const n = Number(el?.querySelector("input[name='exp-day']")?.value);
        const calendar = !!el?.querySelector("input[name='exp-day-cal']")?.checked;
        await setDayTo(n, { calendar });
        this._editDay = false;
      }),
      removeGuide: run((ev, t) => setSetting("guides", (getSetting("guides") ?? []).filter(id => id !== t.dataset.id))),
      panelAction: run((ev, t) => Hooks.callAll(`${MODULE_ID}.panelAction`, t.dataset.key, t, ev))
    }
  };

  get title() { return game.i18n.localize("EXP.Title"); }

  /**
   * Qué toca ahora, en palabras: una línea bajo la cabecera.
   * @returns {{icon: string, text: string, page: string}}
   */
  guide() {
    const s = getState();
    const page = HELP_FOR_PHASE[s.phase] ?? "day";
    const g = (key, icon, data, p = page) => ({ icon, text: loc(`Guide.${key}`, data), page: p });
    if (!party() || !partyToken()) return g("setup", "fa-solid fa-circle-info", {}, "setup");
    if (s.stopped === "storm") return g("storm", "fa-solid fa-cloud-bolt");
    if (s.stopped === "encounter") return g("encounter", "fa-solid fa-paw", {}, "encounters");
    if (s.phase === PHASE.IDLE) {
      if (s.dawnStep > 0) return g(getSetting("mode") === "step" ? "nextStep" : "finishDawn", "fa-solid fa-forward-step");
      const zone = currentZone();
      if (!s.inPlace && zone?.zone !== "ocean" && !game.actors.get(s.plan.navigatorId ?? "")) return g("navigator", "fa-solid fa-compass");
      return g("start", "fa-solid fa-sun");
    }
    if (s.phase === PHASE.TRAVEL) return s.hexes.moved < s.hexes.allowed
      ? g(s.hexes.allowed - s.hexes.moved === 1 ? "travelOne" : "travel", "fa-solid fa-compass", { n: s.hexes.allowed - s.hexes.moved }, s.plan.destination ? "route" : page)
      : g("endTravel", "fa-solid fa-campground");
    if (s.phase === PHASE.CAMP) return g("camp", "fa-solid fa-fire");
    if (s.phase === PHASE.NIGHT) return g("night", "fa-solid fa-moon");
    return g("start", "fa-solid fa-sun");
  }

  /** Botón principal según la fase. */
  phaseButton() {
    const s = getState();
    if (s.stopped === "storm") return { action: "storm", label: loc("Panel.Storm"), icon: "fa-solid fa-cloud-bolt" };
    if (s.stopped === "encounter") return { action: "continueDay", label: loc("Panel.Continue"), icon: "fa-solid fa-forward" };
    if (s.phase === PHASE.IDLE) return s.dawnStep > 0
      ? { action: "continueDay", label: loc(getSetting("mode") === "step" ? "Panel.NextStep" : "Panel.FinishDawn"), icon: "fa-solid fa-forward-step" }
      : { action: "startDay", label: loc("Panel.StartDay"), icon: "fa-solid fa-sun" };
    if (s.phase === PHASE.TRAVEL) return s.hexes.moved < s.hexes.allowed
      ? { action: "step", label: loc("Panel.Step"), icon: "fa-solid fa-compass" }
      : { action: "endTravel", label: loc("Panel.EndTravel"), icon: "fa-solid fa-campground" };
    if (s.phase === PHASE.CAMP) return { action: "panelAction", key: "resolveCamp", label: loc("Panel.ResolveCamp"), icon: "fa-solid fa-fire" };
    if (s.phase === PHASE.NIGHT) return { action: "panelAction", key: "dawn", label: loc("Panel.Dawn"), icon: "fa-solid fa-sun" };
    return { action: "startDay", label: loc("Panel.StartDay"), icon: "fa-solid fa-sun" };
  }

  async _renderHTML() {
    const s = getState();
    const p = party(), token = partyToken(), zone = currentZone();
    const ready = !!(p && token && zone);
    const dis = ready ? "" : " disabled";
    const lost = travelFlags().lost;
    const out = [];

    // Cabecera
    const badges = [
      isMeatgrinder() ? `<span class="exp-badge exp-danger"><i class="fa-solid fa-skull"></i> ${esc(loc("Panel.Meatgrinder"))}</span>` : "",
      lost ? `<span class="exp-badge exp-bad"><i class="fa-solid fa-question"></i> ${esc(loc("Panel.Lost"))}</span>` : "",
      s.omu ? `<span class="exp-badge">${esc(loc("Panel.Omu"))}</span>` : ""
    ].join("");
    out.push(`<header class="exp-head"><button type="button" class="exp-day" data-action="editDay" data-tooltip="${esc(loc("Days.Edit"))}"><span>${esc(loc("Panel.Day"))}</span><strong>${getDay()}</strong></button>`
      + `<div class="exp-where">${zone ? `<strong>${esc(loc(`Zone.${zone.zone}`))}</strong><span>${esc(zone.threat ? loc(`Threat.${zone.threat}`) : loc("Threat.none"))} · ${esc(zone.key)}${zone.override ? ` · ${esc(loc("Panel.Override"))}` : ""}</span>` : `<strong>—</strong>`}</div>`
      + `<div class="exp-badges">${badges}</div>`
      + `<div class="exp-head-btns"><button type="button" class="exp-icon exp-head-btn" data-action="openEncounterGen" data-tooltip="${esc(loc("Tip.encounterGen"))}"><i class="fa-solid fa-dice-d20"></i></button><button type="button" class="exp-icon exp-help" data-action="help" data-page="${esc(this.guide().page)}" data-tooltip="${esc(loc("Tip.help"))}"><i class="fa-solid fa-circle-question"></i></button></div></header>`);
    { const g = this.guide(); out.push(`<div class="exp-guide"><i class="${g.icon}"></i><span>${esc(g.text)}</span></div>`); }
    if (this._editDay) out.push(`<div class="exp-day-edit"><span>${esc(loc("Days.Edit"))}</span>`
      + `<button type="button" class="exp-icon" data-action="dayStep" data-delta="-1" data-tooltip="${esc(loc("Tip.dayMinus"))}"><i class="fa-solid fa-minus"></i></button>`
      + `<input type="number" name="exp-day" value="${getDay()}" min="0" step="1">`
      + `<button type="button" class="exp-icon" data-action="dayStep" data-delta="1" data-tooltip="${esc(loc("Tip.dayPlus"))}"><i class="fa-solid fa-plus"></i></button>`
      + (calendarOn() ? `<label class="exp-check"><input type="checkbox" name="exp-day-cal"> ${esc(loc("Days.Calendar"))}</label>` : "")
      + `<button type="button" class="exp-btn exp-mini exp-primary" data-action="applyDay" data-tooltip="${esc(loc("Tip.applyDay"))}"><i class="fa-solid fa-check"></i> ${esc(loc("Days.Apply"))}</button>`
      + `<p class="exp-hint">${esc(loc("Days.Hint"))}</p></div>`);
    if (!toaReady()) out.push(`<p class="exp-warn">${esc(loc("Panel.NoToA"))}</p>`);
    else if (!p) out.push(`<p class="exp-warn">${esc(loc("Panel.NoParty"))}</p>`);
    else if (!token) out.push(`<p class="exp-warn">${esc(loc("Panel.NoToken"))}</p>`);

    // Clima
    out.push(this.#weatherHTML(s));

    // Plan
    out.push(this.#planHTML(s, ready));

    // Secciones de otras partes (reserva…)
    for (const section of PANEL_SECTIONS) { try { out.push(await section(s, this)); } catch (err) { console.error(err); } }

    // Fases
    const current = s.phase === PHASE.IDLE ? 0 : s.phase === PHASE.TRAVEL ? 1 : s.phase === PHASE.CAMP ? 2 : 3;
    out.push(`<ol class="exp-phases">${PHASES.map((ph, i) => `<li class="${i < current ? "done" : i === current ? "now" : ""}">${esc(loc(`Phase.${ph}`))}</li>`).join("")}</ol>`);

    // Viaje
    if (s.phase === PHASE.TRAVEL) out.push(this.#travelHTML(s));

    // Acciones
    out.push(this.#actionsHTML(s, dis));

    // Registro
    const logs = (s.log ?? []).slice(-8).reverse();
    if (logs.length) out.push(`<ul class="exp-log">${logs.map(l => `<li class="exp-log-${esc(l.kind)}">${esc(l.text)}</li>`).join("")}</ul>`);

    return `<div class="exp-panel">${out.join("")}</div>`;
  }

  #weatherHTML(s) {
    const w = s.weather;
    if (!w) return `<div class="exp-weather exp-muted"><i class="fa-solid fa-cloud-sun"></i> ${esc(loc("Panel.NoWeather"))}</div>`;
    let html = `<div class="exp-weather"><i class="fa-solid ${w.sky === "storm" ? "fa-cloud-bolt" : w.sky === "clear" ? "fa-sun" : "fa-cloud-rain"}"></i> <span>${esc(weatherLabel(w))}</span>`
      + `<button type="button" class="exp-icon" data-action="editWeather" data-tooltip="${esc(loc("Panel.EditWeather"))}"><i class="fa-solid fa-pen"></i></button></div>`;
    if (this._editWeather) {
      const sel = (key, opts, val) => `<select data-weather="${key}">${opts.map(o => `<option value="${o}"${o === val ? " selected" : ""}>${esc(loc(`Weather.${key === "sky" ? "Sky" : "Temp"}.${o}`))}</option>`).join("")}</select>`;
      html += `<div class="exp-weather-edit">${sel("sky", ["clear", "light", "heavy", "storm"], w.sky)}${sel("temp", ["humid", "hot", "scorching"], w.temp)}`
        + `<label><input type="checkbox" data-weather="fog"${w.fog ? " checked" : ""}> ${esc(loc("Weather.Fog"))}</label></div>`;
    }
    return html;
  }

  #planHTML(s, ready) {
    const plan = s.plan, locked = s.phase !== PHASE.IDLE || s.dawnStep > 0;
    const d = locked || !ready ? " disabled" : "";
    const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(label)}</option>`;
    const guides = (getSetting("guides") ?? []).map(id => game.actors.get(id)).filter(Boolean);
    const navOpts = [opt("", loc("Panel.ChooseNavigator"), plan.navigatorId ?? ""),
      ...members().filter(participates).map(a => opt(a.id, a.name, plan.navigatorId)),
      ...guides.filter(g => !members().includes(g)).map(g => opt(g.id, `${g.name} (${loc("Panel.Guide")})`, plan.navigatorId))].join("");
    const roles = members().filter(a => a.id !== plan.navigatorId && participates(a)).map(a => {
      const r = Day.roleOf(a, plan);
      return `<div class="exp-role"><span>${esc(a.name)}</span><select data-role="${a.id}"${d}>${roleOptions(a, plan, r)}</select></div>`;
    }).join("");
    const guideChips = guides.map(g => `<span class="exp-chip">${esc(g.name)}<button type="button" class="exp-icon" data-action="removeGuide" data-id="${g.id}" data-tooltip="${esc(loc("Tip.removeGuide"))}"><i class="fa-solid fa-xmark"></i></button></span>`).join("");
    return `<fieldset class="exp-plan"><legend>${esc(loc("Panel.Plan"))}</legend>`
      + `<div class="exp-grid">`
      + `<label>${esc(loc("Panel.Pace"))}<select data-plan="pace"${d}>${["slow", "normal", "fast"].map(x => opt(x, loc(`Pace.${x}`), plan.pace)).join("")}</select></label>`
      + `<label>${esc(loc("Panel.Means"))}<select data-plan="means"${d}>${["foot", "canoe"].map(x => opt(x, loc(`Means.${x}`), plan.means)).join("")}</select></label>`
      + `<label class="exp-wide">${esc(loc("Panel.Navigator"))}<select data-plan="navigatorId"${d}>${navOpts}</select></label></div>`
      + this.#navPreviewHTML(s)
      + `<div class="exp-roles">${roles}</div>`
      + (plan.pace === "fast" && !s.inPlace && getRules().extras?.marchForage !== false && members().some(a => MARCH_KEYS.includes(Day.roleOf(a, plan)))
        ? `<p class="exp-warn">${esc(loc("Panel.NoMarchFast"))}</p>` : "")
      + `<div class="exp-guides" data-drop="guides">${guideChips || `<span class="exp-muted">${esc(loc("Panel.DropGuide"))}</span>`}</div>`
      + `<label class="exp-check"><input type="checkbox" data-plan-omu${s.omu ? " checked" : ""}> ${esc(loc("Panel.InOmu"))}</label>`
      + this.#destinationHTML(s)
      + `</fieldset>`;
  }

  #navPreviewHTML(s) {
    const prev = navPreviewInfo(s, currentZone());
    if (!prev) return "";
    const tags = [
      prev.carto ? loc("Panel.NavPreviewCarto", { n: prev.carto }) : "",
      prev.revisitAdv ? loc("Panel.NavPreviewRevisit") : "",
      prev.disadvantage ? loc("Panel.NavPreviewStorm") : ""
    ].filter(Boolean).join(" · ");
    const tip = prev.parts.map((p, i) => `${p.label}: ${i > 0 && p.value > 0 ? `+${p.value}` : p.value}`).join(" · ");
    return `<p class="exp-hint exp-nav-preview" data-tooltip="${esc(tip)}"><i class="fa-solid fa-compass"></i> <strong>${esc(loc("Panel.NavPreview", { dc: prev.dc }))}</strong>${tags ? ` · ${esc(tags)}` : ""}</p>`;
  }

  #destinationHTML(s) {
    const dest = s.plan.destination;
    const places = mapPlaces();
    const opts = [`<option value="">${esc(loc("Route.Choose"))}</option>`, ...places.map(p => `<option value="${esc(p.key)}" data-label="${esc(p.label)}"${dest?.key === p.key ? " selected" : ""}>${esc(p.label)} (${esc(p.key)})</option>`)].join("");
    let info = `<span class="exp-muted">${esc(loc("Route.None"))}</span>`;
    if (dest) {
      const r = currentRoute(s);
      info = !r ? esc(loc("Route.Dest", { label: dest.label }))
        : r.blocked ? `${esc(loc("Route.Dest", { label: dest.label }))} · <span class="exp-bad">${esc(loc("Route.NoPath"))}</span>`
        : `${esc(loc("Route.Dest", { label: dest.label }))} · ${esc(loc(r.length === 1 ? "Route.HexesOne" : "Route.Hexes", { n: r.length }))} · ${esc(loc(daysFor(r.length, s.plan) === 1 ? "Route.DaysOne" : "Route.Days", { n: daysFor(r.length, s.plan) }))}`
          + (r.length ? ` · ${esc(loc("Route.Next", { dir: dirLabel(r.dirs[0]) }))}` : "");
      info = `<strong>${info}</strong>`;
    }
    return `<div class="exp-destination"><label>${esc(loc("Route.Label"))}<select data-destination>${opts}</select></label>`
      + `<button type="button" class="exp-icon" data-action="pickDestination" data-tooltip="${esc(loc("Tip.pickDestination"))}"><i class="fa-solid fa-crosshairs"></i></button>`
      + (dest ? `<button type="button" class="exp-icon" data-action="clearDestination" data-tooltip="${esc(loc("Tip.clearDestination"))}"><i class="fa-solid fa-xmark"></i></button>` : "")
      + `<p class="exp-route-info">${info}</p></div>`;
  }

  #travelHTML(s) {
    const left = s.hexes.allowed - s.hexes.moved;
    const can = !s.stopped && left > 0;
    const route = currentRoute(s);
    const suggested = route && !route.blocked && route.length ? route.dirs[0] : null;
    const btn = (i) => `<button type="button" class="exp-dir exp-dir-${DIRECTIONS[i]}${i === suggested ? " exp-suggested" : ""}" data-action="step" data-dir="${i}"${can ? "" : " disabled"} data-tooltip="${esc(dirLabel(i) + (i === suggested ? ` · ${loc("Route.Suggested")}` : ""))}">${esc(loc(`DirShort.${DIRECTIONS[i]}`))}</button>`;
    const nav = s.nav
      ? `<div class="exp-nav ${s.nav.success ? "exp-good" : "exp-bad"}"><i class="fa-solid fa-compass"></i> ${esc(loc("Panel.NavResult", { total: s.nav.total ?? "—", dc: s.nav.dc ?? "—" }))} · ${esc(loc(s.nav.success ? "Card.Nav.Ok" : "Card.Nav.Lost"))}`
        + ` <button type="button" class="exp-icon" data-action="rerollNav" data-tooltip="${esc(loc("Panel.RerollNav"))}"><i class="fa-solid fa-rotate"></i></button>`
        + ` <button type="button" class="exp-icon" data-action="toggleLost" data-tooltip="${esc(loc("Panel.ToggleLost"))}"><i class="fa-solid fa-signs-post"></i></button></div>`
      : (s.inPlace ? `<div class="exp-nav exp-muted">${esc(loc("Card.End.InPlace"))}</div>` : "");
    const canUndo = !s.stopped && s.hexes.moved > 0 && (s.hexes.path?.length ?? 0) >= 2;
    const undoBtn = canUndo ? `<button type="button" class="exp-icon exp-undo-step" data-action="undoStep" data-tooltip="${esc(loc("Tools.UndoStep"))}"><i class="fa-solid fa-arrow-rotate-left"></i></button>` : "";
    return `<div class="exp-travel">${nav}<div class="exp-compass">${btn(5)}${btn(0)}${btn(1)}`
      + `<div class="exp-hexcount"><strong>${s.hexes.moved}</strong><span>/ ${s.hexes.allowed}</span><small>${esc(loc("Panel.Hexes"))}</small>${undoBtn}</div>`
      + `${btn(4)}${btn(3)}${btn(2)}</div></div>`;
  }

  #actionsHTML(s, dis) {
    const b = this.phaseButton();
    const tipKey = (action, extra) => action === "panelAction" ? (extra.match(/data-key="([^"]+)"/)?.[1] ?? action) : action === "continueDay" && getSetting("mode") === "step" ? "nextStep" : action;
    const button = (action, label, icon, extra = "", cls = "") => `<button type="button" class="exp-btn ${cls}" data-action="${action}"${extra}${dis} data-tooltip="${esc(loc(`Tip.${tipKey(action, extra)}`))}"><i class="${icon}"></i> ${esc(label)}</button>`;
    const parts = [];
    if (b.action === "storm") {
      parts.push(button("shelter", loc("Panel.Shelter"), "fa-solid fa-house-chimney-crack", "", "exp-primary"));
      parts.push(button("go", loc("Panel.PressOn"), "fa-solid fa-person-hiking"));
    } else if (b.action === "step") {
      const r = currentRoute(s);
      if (r && !r.blocked && r.length) parts.push(button("advanceRoute", loc("Route.Advance"), "fa-solid fa-route", "", "exp-primary"));
      if (!s.inPlace && !s.hexes.moved) parts.push(button("stayToday", loc("Panel.StayToday"), "fa-solid fa-tent"));
      parts.push(button("openMarch", loc("March.Open"), "fa-solid fa-person-hiking"));
      parts.push(button("arrive", loc("Panel.Arrive"), "fa-solid fa-flag-checkered"));
      parts.push(button("endTravel", loc("Panel.EndTravel"), "fa-solid fa-campground"));
    } else {
      const key = b.key ? ` data-key="${b.key}"` : "";
      parts.push(button(b.action, b.label, b.icon, key, "exp-primary"));
      if (b.action === "startDay") {
        parts.push(button("inPlace", loc("Panel.InPlace"), "fa-solid fa-tent"));
        parts.push(button("openMarch", loc("March.Open"), "fa-solid fa-person-hiking"));
      }
      // A mitad del amanecer (ya con el clima): también se pueden quedar.
      else if (s.phase === PHASE.IDLE && s.dawnStep > 0 && !s.stopped && !s.inPlace) parts.push(button("stayToday", loc("Panel.StayToday"), "fa-solid fa-tent"));
    }
    if (game.user?.isGM) {
      parts.push(button("testDay", loc("Panel.TestDay"), "fa-solid fa-flask"));
    }
    return `<div class="exp-actions">${parts.join("")}</div>`;
  }

  _replaceHTML(result, content) {
    const top = content.scrollTop;
    content.innerHTML = result;
    content.scrollTop = top;
    requestAnimationFrame(() => { content.scrollTop = top; });
  }

  _onRender(context, options) {
    const el = this.element;
    if (!el) return;
    el.querySelectorAll("[data-plan]").forEach(sel => sel.addEventListener("change", async () => {
      const key = sel.dataset.plan, value = sel.value || null;
      await updateState({ plan: { [key]: value } });
      if (key === "pace") await setTravelFlags({ travelPace: value });
      if (key === "navigatorId") await setTravelFlags({ navigator: value });
      this.render();
    }));
    el.querySelectorAll("[data-role]").forEach(sel => sel.addEventListener("change", async () => {
      try { await Day.setRole(sel.dataset.role, sel.value); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelector("[data-destination]")?.addEventListener("change", async (ev) => {
      const sel = ev.currentTarget, opt = sel.selectedOptions?.[0];
      try { await setDestination(sel.value || null, opt?.dataset?.label ?? null); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    });
    el.querySelector("[data-plan-omu]")?.addEventListener("change", async (ev) => { await updateState({ omu: ev.currentTarget.checked }); this.render(); });
    el.querySelectorAll("[data-weather]").forEach(inp => inp.addEventListener("change", async () => {
      const key = inp.dataset.weather;
      try { await Day.setWeather({ [key]: key === "fog" ? inp.checked : inp.value }); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    const drop = el.querySelector("[data-drop=guides]");
    drop?.addEventListener("dragover", (ev) => ev.preventDefault());
    drop?.addEventListener("drop", async (ev) => {
      ev.preventDefault();
      const data = foundry.applications.ux?.TextEditor?.implementation?.getDragEventData?.(ev) ?? JSON.parse(ev.dataTransfer.getData("text/plain") || "{}");
      if (data?.type !== "Actor") return;
      const actor = await fromUuid(data.uuid);
      if (!actor) return;
      const guides = new Set(getSetting("guides") ?? []); guides.add(actor.id);
      await setSetting("guides", [...guides]);
      this.render();
    });
  }
}

let cancelPickMap = null;
/** Elegir el destino con un clic en el mapa de Chult (Escape o segundo clic cancela). */
function pickOnMap(app) {
  if (cancelPickMap) { cancelPickMap(); return false; }
  const scene = regionScene();
  if (!scene || globalThis.canvas?.scene?.id !== scene.id || !canvas.stage) { ui.notifications.warn(loc("Route.OpenMap")); return null; }
  ui.notifications.info(loc("Route.ClickMap"));
  const cleanup = () => {
    canvas.stage?.off?.("pointerdown", onPick);
    globalThis.window?.removeEventListener?.("keydown", onKey);
    cancelPickMap = null;
  };
  const onKey = (ev) => { if (ev.key === "Escape") cleanup(); };
  const onPick = async (ev) => {
    cleanup();
    try {
      const p = ev.getLocalPosition?.(canvas.stage) ?? ev.data?.getLocalPosition?.(canvas.stage);
      if (!p) return;
      const key = hexKey(canvas.grid.getOffset(p));
      await setDestination(key, placesAt(key)[0]?.label ?? key);
      app?.render?.();
    } catch (err) { ui.notifications.error(err.message); }
  };
  cancelPickMap = cleanup;
  canvas.stage.once("pointerdown", onPick);
  globalThis.window?.addEventListener?.("keydown", onKey);
  return true;
}

let panel = null;
/** Abre el panel (solo el DM). */
export async function openPanel() {
  if (!game.user.isGM) return ui.notifications.warn(loc("Errors.gmOnly"));
  panel ??= new ExpeditionPanel();
  await panel.render({ force: true });
  // La bienvenida, cuando el panel ya está dibujado: así sale encima y no detrás.
  maybeWelcome().catch(err => console.warn(`${MODULE_ID} | bienvenida`, err));
  return panel;
}
/** Vuelve a dibujar el panel si está abierto. */
export function refreshPanel() { if (panel?.rendered) panel.render(); }

Hooks.on(`${MODULE_ID}.refreshPanel`, () => refreshPanel());
