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
import { calendarOn, setDayTo } from "../days.mjs";
import { HELP_FOR_PHASE, maybeWelcome, openHelp } from "../help.mjs";
import { openEncounterGen } from "./encounter-gen.mjs";
import { runTestDay } from "../test-day.mjs";
import { advanceRoute, currentRoute, daysFor, mapPlaces, placesAt, setDestination } from "../route.mjs";
import { hexKey, regionScene } from "../toa.mjs";
import { currentZone } from "../zones.mjs";
import { xpBtn, xpChip, xpEmpty, xpFoot, xpGuide, xpIconBtn, xpPlaque, xpSection, xpSteps } from "../ui.mjs";
import { weatherChips } from "../weather.mjs";
import { getReserve, supplyDays } from "../supplies.mjs";
import { diseasesOf } from "../diseases.mjs";
import { encounterTarget } from "../encounters.mjs";
import { weatherReadAloud } from "../weather.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const roleOptions = (actor, plan, current) => Day.roleOptionsHTML(actor, plan, current);
const PHASES = ["dawn", "travel", "camp", "night", "rest"];

/** Pestañas del índice del panel, en orden. */
export const PANEL_TABS = Object.freeze(["day", "plan", "supplies", "party", "tools", "log"]);
const TAB_ICONS = { day: "fa-solid fa-sun", plan: "fa-solid fa-map", supplies: "fa-solid fa-sack-xmark", party: "fa-solid fa-users", tools: "fa-solid fa-toolbox", log: "fa-solid fa-scroll" };
const LOG_ICONS = { nav: "fa-solid fa-compass", weather: "fa-solid fa-cloud-sun-rain", enc: "fa-solid fa-paw", encounter: "fa-solid fa-paw", camp: "fa-solid fa-fire", supply: "fa-solid fa-sack-xmark", supplies: "fa-solid fa-sack-xmark", disease: "fa-solid fa-virus", rest: "fa-solid fa-bed" };

/** Pestaña que toca según el momento del día: el plan antes de empezar, el día una vez en marcha. */
export function defaultTab(s) {
  return s.phase === PHASE.IDLE && !(s.dawnStep > 0) && !s.stopped ? "plan" : "day";
}
const phaseKey = (s) => `${s.phase}|${s.dawnStep > 0 ? 1 : 0}|${s.stopped ?? ""}`;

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
    classes: ["expedicion", "exp-panel-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Title", icon: "fa-solid fa-route", resizable: true },
    position: { width: 780, height: 660 },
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
      tab: function (ev, t) { this.tab = t.dataset.tab; this.render(); },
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

  /** Pestaña abierta. Elegirla a mano la fija hasta que cambie el momento del día. */
  get tab() { return this._tab; }
  set tab(v) { this._tab = v; this._tabPinned = true; }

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
    // Al cambiar de momento del día se abre la pestaña que toca (salvo que el DJ haya elegido otra en este momento).
    const key = phaseKey(s);
    if (this._phaseKey !== key) { this._phaseKey = key; this._tabPinned = false; }
    if (!this._tabPinned || !PANEL_TABS.includes(this._tab)) this._tab = defaultTab(s);
    const tab = this._tab;

    const sections = [];
    for (const section of PANEL_SECTIONS) {
      if ((section.panelTab ?? "tools") !== tab && !(tab === "tools" && !PANEL_TABS.includes(section.panelTab))) continue;
      try { sections.push(await section(s, this)); } catch (err) { console.error(err); }
    }
    const body = {
      day: () => this.#dayHTML(s, ready, zone),
      plan: () => this.#planHTML(s, ready),
      supplies: () => sections.join("") || xpEmpty({ icon: "fa-solid fa-sack-xmark", text: loc("Panel.NoParty") }),
      party: () => sections.join("") || xpEmpty({ icon: "fa-solid fa-users", text: loc("Panel.NoParty") }),
      tools: () => sections.join(""),
      log: () => this.#logHTML(s)
    }[tab]();

    const g = this.guide();
    return `<div class="xp-frame exp-panel">${this.#plaqueHTML(s, zone)}${this.#dayEditHTML()}`
      + xpGuide({ icon: g.icon, text: g.text })
      + `<div class="xp-shell">${this.#indexHTML(s, tab)}<main class="xp-main" data-tab-body="${tab}">${this.#readyNotes(p, token)}${body}</main></div>`
      + this.#footHTML(s, ready) + `</div>`;
  }

  #plaqueHTML(s, zone) {
    const lost = travelFlags().lost;
    const dest = s.plan.destination;
    const r = dest ? currentRoute(s) : null;
    const destTxt = dest ? (r && !r.blocked
      ? `${loc("Route.Dest", { label: dest.label })} · ${loc(r.length === 1 ? "Route.HexesOne" : "Route.Hexes", { n: r.length })} · ${loc(daysFor(r.length, s.plan) === 1 ? "Route.DaysOne" : "Route.Days", { n: daysFor(r.length, s.plan) })}`
      : loc("Route.Dest", { label: dest.label })) : "";
    const sub = zone ? [
      `<i class="fa-solid fa-skull" inert></i>${esc(zone.threat ? loc(`Threat.${zone.threat}`) : loc("Threat.none"))}`,
      `<i class="fa-solid fa-hexagon" inert></i>${esc(zone.key)}${zone.override ? ` · ${esc(loc("Panel.Override"))}` : ""}`,
      dest ? `<i class="fa-solid fa-flag-checkered" inert></i>${esc(destTxt)}` : ""
    ] : [];
    const chips = [
      weatherChips(s.weather),
      isMeatgrinder() ? xpChip({ icon: "fa-solid fa-skull-crossbones", label: loc("Panel.Meatgrinder"), tone: "coral" }) : "",
      lost ? xpChip({ icon: "fa-solid fa-question", label: loc("Panel.Lost"), tone: "coral" }) : "",
      s.omu ? xpChip({ icon: "fa-solid fa-dungeon", label: loc("Panel.Omu"), tone: "amber" }) : ""
    ].join("");
    const tools = xpIconBtn({ action: "openEncounterGen", icon: "fa-solid fa-dice-d20", tip: loc("Tip.encounterGen") })
      + xpIconBtn({ action: "help", icon: "fa-solid fa-circle-question", tip: loc("Tip.help"), data: { page: this.guide().page } });
    return xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay(), action: "editDay", tip: loc("Days.Edit") }, title: zone ? loc(`Zone.${zone.zone}`) : "—", sub, chips, tools });
  }

  #dayEditHTML() {
    if (!this._editDay) return "";
    return `<div class="xp-guide exp-day-edit"><i class="fa-solid fa-calendar-day" inert></i><span>${esc(loc("Days.Edit"))}</span>`
      + xpIconBtn({ action: "dayStep", icon: "fa-solid fa-minus", tip: loc("Tip.dayMinus"), data: { delta: -1 } })
      + `<input type="number" name="exp-day" value="${getDay()}" min="0" step="1">`
      + xpIconBtn({ action: "dayStep", icon: "fa-solid fa-plus", tip: loc("Tip.dayPlus"), data: { delta: 1 } })
      + (calendarOn() ? `<label class="xp-check"><input type="checkbox" name="exp-day-cal"> ${esc(loc("Days.Calendar"))}</label>` : "")
      + xpBtn({ action: "applyDay", icon: "fa-solid fa-check", label: loc("Days.Apply"), tip: loc("Tip.applyDay"), primary: true })
      + `</div>`;
  }

  #readyNotes(p, token) {
    const note = (key) => `<div class="xp-note is-coral"><i class="fa-solid fa-triangle-exclamation" inert></i><span>${esc(loc(key))}</span></div>`;
    if (!toaReady()) return note("Panel.NoToA");
    if (!p) return note("Panel.NoParty");
    if (!token) return note("Panel.NoToken");
    return "";
  }

  /** Índice con contadores: recursos que no llegan a dos días y miembros con problemas. */
  #indexHTML(s, current) {
    let supplyN = 0, supplyBad = false, partyN = 0;
    try {
      const days = supplyDays(getReserve(), s.weather ?? {}, getRules());
      for (const k of ["water", "food", "feed"]) if (days[k] != null && days[k] < 2) { supplyN++; if (days[k] < 1) supplyBad = true; }
      partyN = members().filter(a => (Number(a.system?.attributes?.exhaustion) || 0) > 0 || diseasesOf(a).length).length;
    } catch { /* sin grupo */ }
    const count = { supplies: supplyN ? `<span class="xp-count${supplyBad ? " is-bad" : ""}">${supplyN}</span>` : "", party: partyN ? `<span class="xp-count">${partyN}</span>` : "" };
    return `<nav class="xp-index" aria-label="${esc(loc("Title"))}">${PANEL_TABS.map(t => `<button type="button" class="xp-tab${t === current ? " is-active" : ""}" data-action="tab" data-tab="${t}" aria-selected="${t === current}" data-tooltip="${esc(loc(`Panel.Tab.${t}`))}">`
      + `<i class="${TAB_ICONS[t]}" inert></i><span>${esc(loc(`Panel.Tab.${t}`))}</span>${count[t] ?? "<span></span>"}</button>`).join("")}</nav>`;
  }

  /** Pestaña Día: tiempo, y lo de este momento (amanecer, tormenta, viaje, campamento, noche). */
  #dayHTML(s, ready, zone) {
    const out = [];
    // En pleno viaje, la brújula primero; el tiempo (para leer en voz alta) después.
    if (s.phase === PHASE.TRAVEL) out.push(xpSection({ icon: "fa-solid fa-compass", title: loc("Phase.travel"), hint: `${loc(`Pace.${s.plan.pace}`)} · ${loc(`Means.${s.plan.means}`)}`, body: this.#travelHTML(s) }));
    else if (s.phase === PHASE.IDLE) {
      const facts = [this.#navPreviewHTML(s), this.#destinationFact(s)].filter(Boolean).join("");
      out.push(xpSection({ icon: "fa-solid fa-sun", title: loc(s.dawnStep > 0 ? "Phase.dawn" : "Panel.Before"), body: facts ? `<div class="xp-facts">${facts}</div>` : xpEmpty({ icon: "fa-solid fa-sun", text: this.guide().text }) }));
    } else {
      out.push(xpSection({ icon: s.phase === PHASE.CAMP ? "fa-solid fa-fire" : "fa-solid fa-moon", title: loc(`Phase.${s.phase === PHASE.CAMP ? "camp" : "night"}`), body: xpEmpty({ icon: s.phase === PHASE.CAMP ? "fa-solid fa-fire" : "fa-solid fa-moon", text: this.guide().text }) }));
    }
    out.push(this.#weatherHTML(s));
    return out.join("");
  }

  #weatherHTML(s) {
    const w = s.weather;
    const edit = xpIconBtn({ action: "editWeather", icon: "fa-solid fa-pen", tip: loc("Panel.EditWeather") });
    if (!w) return xpSection({ icon: "fa-solid fa-cloud-sun", title: loc("Weather.Title"), tools: "", body: xpEmpty({ icon: "fa-solid fa-cloud-sun", text: loc("Panel.NoWeather") }) });
    let body = `<blockquote class="xp-readaloud">${esc(weatherReadAloud(w))}</blockquote>`;
    if (this._editWeather) {
      const sel = (key, opts, val) => `<label class="xp-field">${esc(loc(`Weather.${key === "sky" ? "SkyLabel" : "TempLabel"}`))}<select data-weather="${key}">${opts.map(o => `<option value="${o}"${o === val ? " selected" : ""}>${esc(loc(`Weather.${key === "sky" ? "Sky" : "Temp"}.${o}`))}</option>`).join("")}</select></label>`;
      body += `<div class="xp-fields exp-weather-edit">${sel("sky", ["clear", "light", "heavy", "storm"], w.sky)}${sel("temp", ["humid", "hot", "scorching"], w.temp)}`
        + `<label class="xp-check"><input type="checkbox" data-weather="fog"${w.fog ? " checked" : ""}> ${esc(loc("Weather.Fog"))}</label></div>`;
    }
    return xpSection({ icon: "fa-solid fa-cloud-sun-rain", title: loc("Weather.Title"), hint: loc("Panel.ReadAloud"), tools: edit, body });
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
      return `<div class="xp-tr exp-role"><img src="${esc(a.img)}" alt=""><span class="xp-who"><strong>${esc(a.name)}</strong></span><span class="xp-cell"><select data-role="${a.id}"${d}>${roleOptions(a, plan, r)}</select></span></div>`;
    }).join("");
    const guideChips = guides.map(g => `<span class="xp-chip">${esc(g.name)}${xpIconBtn({ action: "removeGuide", icon: "fa-solid fa-xmark", tip: loc("Tip.removeGuide"), data: { id: g.id } })}</span>`).join("");
    const fastWarn = plan.pace === "fast" && !s.inPlace && getRules().extras?.marchForage !== false && members().some(a => MARCH_KEYS.includes(Day.roleOf(a, plan)))
      ? `<div class="xp-note is-amber"><i class="fa-solid fa-triangle-exclamation" inert></i><span>${esc(loc("Panel.NoMarchFast"))}</span></div>` : "";
    const lockNote = locked ? `<div class="xp-note"><i class="fa-solid fa-lock" inert></i><span>${esc(loc("Panel.PlanLocked"))}</span></div>` : "";
    return lockNote + xpSection({ icon: "fa-solid fa-person-hiking", title: loc("Panel.Plan"), body:
      `<div class="xp-fields">`
      + `<label class="xp-field">${esc(loc("Panel.Pace"))}<select data-plan="pace"${d}>${["slow", "normal", "fast"].map(x => opt(x, loc(`Pace.${x}`), plan.pace)).join("")}</select></label>`
      + `<label class="xp-field">${esc(loc("Panel.Means"))}<select data-plan="means"${d}>${["foot", "canoe"].map(x => opt(x, loc(`Means.${x}`), plan.means)).join("")}</select></label>`
      + `<label class="xp-field is-wide">${esc(loc("Panel.Navigator"))}<select data-plan="navigatorId"${d}>${navOpts}</select></label></div>`
      + this.#navPreviewHTML(s) + fastWarn })
      + xpSection({ icon: "fa-solid fa-people-group", title: loc("Panel.Roles"), body: roles ? `<div class="xp-table" style="--xp-cols: 44px minmax(120px, 1fr) minmax(200px, 2fr)">${roles}</div>` : xpEmpty({ icon: "fa-solid fa-people-group", text: loc("Panel.NoParty") }) })
      + xpSection({ icon: "fa-solid fa-user-plus", title: loc("Panel.Guides"), body: `<div class="xp-dropzone exp-guides" data-drop="guides">${guideChips || `<span class="xp-sub">${esc(loc("Panel.DropGuide"))}</span>`}</div>`
        + `<label class="xp-check"><input type="checkbox" data-plan-omu${s.omu ? " checked" : ""}> ${esc(loc("Panel.InOmu"))}</label>` })
      + xpSection({ icon: "fa-solid fa-flag-checkered", title: loc("Route.Label"), body: this.#destinationHTML(s) });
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
    return `<div class="xp-fact exp-nav-preview" data-tooltip="${esc(tip)}"><i class="fa-solid fa-compass" inert></i><span><strong>${esc(loc("Panel.NavPreview", { dc: prev.dc }))}</strong>${tags ? ` · ${esc(tags)}` : ""}</span><span></span></div>`;
  }

  #destinationFact(s) {
    const dest = s.plan.destination;
    if (!dest) return "";
    const r = currentRoute(s);
    const txt = !r ? loc("Route.Dest", { label: dest.label })
      : r.blocked ? `${loc("Route.Dest", { label: dest.label })} · ${loc("Route.NoPath")}`
      : `${loc("Route.Dest", { label: dest.label })} · ${loc(r.length === 1 ? "Route.HexesOne" : "Route.Hexes", { n: r.length })}${r.length ? ` · ${loc("Route.Next", { dir: dirLabel(r.dirs[0]) })}` : ""}`;
    return `<div class="xp-fact${r?.blocked ? " is-bad" : ""}"><i class="fa-solid fa-route" inert></i><span>${esc(txt)}</span><span></span></div>`;
  }

  #destinationHTML(s) {
    const dest = s.plan.destination;
    const places = mapPlaces();
    const opts = [`<option value="">${esc(loc("Route.Choose"))}</option>`, ...places.map(p => `<option value="${esc(p.key)}" data-label="${esc(p.label)}"${dest?.key === p.key ? " selected" : ""}>${esc(p.label)} (${esc(p.key)})</option>`)].join("");
    const tools = xpIconBtn({ action: "pickDestination", icon: "fa-solid fa-crosshairs", tip: loc("Tip.pickDestination") })
      + (dest ? xpIconBtn({ action: "clearDestination", icon: "fa-solid fa-xmark", tip: loc("Tip.clearDestination") }) : "");
    return `<div class="exp-destination xp-inline"><select data-destination>${opts}</select>${tools}</div>`
      + (dest ? `<div class="xp-facts">${this.#destinationFact(s)}</div>` : `<p class="xp-sub">${esc(loc("Route.None"))}</p>`);
  }

  #travelHTML(s) {
    const left = s.hexes.allowed - s.hexes.moved;
    const can = !s.stopped && left > 0;
    const route = currentRoute(s);
    const suggested = route && !route.blocked && route.length ? route.dirs[0] : null;
    const hex = (i) => `<button type="button" class="exp-hex${i === suggested ? " is-suggested" : ""}" data-action="step" data-dir="${i}"${can ? "" : " disabled"} data-tooltip="${esc(dirLabel(i) + (i === suggested ? ` · ${loc("Route.Suggested")}` : ""))}" aria-label="${esc(dirLabel(i))}"><span>${esc(loc(`DirShort.${DIRECTIONS[i]}`))}</span></button>`;
    const canUndo = !s.stopped && s.hexes.moved > 0 && (s.hexes.path?.length ?? 0) >= 2;
    const rose = `<div class="exp-hexrose">${[0, 1, 2, 3, 4, 5].map(hex).join("")}`
      + `<div class="exp-hex-center"><strong>${s.hexes.moved}<small>/${s.hexes.allowed}</small></strong><span>${esc(loc("Panel.Hexes"))}</span></div>`
      + (canUndo ? `<span class="exp-undo">${xpIconBtn({ action: "undoStep", icon: "fa-solid fa-arrow-rotate-left", tip: loc("Tools.UndoStep"), cls: "exp-undo-step" })}</span>` : "") + `</div>`;
    const facts = [];
    if (s.nav) {
      facts.push(`<div class="xp-fact exp-nav ${s.nav.success ? "is-good" : "is-bad"}"><i class="fa-solid fa-compass" inert></i>`
        + `<span>${esc(loc("Panel.NavResult", { total: s.nav.total ?? "—", dc: s.nav.dc ?? "—" }))} · <strong class="${s.nav.success ? "is-good" : "is-bad"}">${esc(loc(s.nav.success ? "Card.Nav.Ok" : "Card.Nav.Lost"))}</strong></span>`
        + `<span class="xp-fact-tools">${xpIconBtn({ action: "rerollNav", icon: "fa-solid fa-rotate", tip: loc("Panel.RerollNav") })}${xpIconBtn({ action: "toggleLost", icon: "fa-solid fa-signs-post", tip: loc("Panel.ToggleLost") })}</span></div>`);
    } else if (s.inPlace) facts.push(`<div class="xp-fact"><i class="fa-solid fa-tent" inert></i><span>${esc(loc("Card.End.InPlace"))}</span><span></span></div>`);
    const dest = this.#destinationFact(s);
    if (dest) facts.push(dest);
    const enc = encounterTarget({ slot: "morning", omu: !!s.omu, hadEncounter: (s.encounters ?? []).some(e => e.hit && e.countsAsEncounter !== false), rules: getRules(), meatgrinder: isMeatgrinder() });
    facts.push(`<div class="xp-fact"><i class="fa-solid fa-paw" inert></i><span>${esc(loc("Panel.EncounterOn", { n: enc }))}</span><span></span></div>`);
    return `<div class="xp-travel">${rose}<div class="xp-facts">${facts.join("")}</div></div>`;
  }

  #logHTML(s) {
    const logs = (s.log ?? []).slice(-30).reverse();
    if (!logs.length) return xpEmpty({ icon: "fa-solid fa-scroll", text: loc("Panel.LogEmpty") });
    return xpSection({ icon: "fa-solid fa-scroll", title: loc("Panel.Tab.log"), body: `<ul class="xp-log exp-log">${logs.map(l => `<li class="exp-log-${esc(l.kind)}"><i class="${LOG_ICONS[l.kind] ?? "fa-solid fa-feather"}" inert></i><span>${esc(l.text)}</span></li>`).join("")}</ul>` });
  }

  /** Barra fija: las fases a la izquierda y los botones de este momento a la derecha (el principal destacado). */
  #footHTML(s, ready) {
    const current = s.phase === PHASE.IDLE ? 0 : s.phase === PHASE.TRAVEL ? 1 : s.phase === PHASE.CAMP ? 2 : 3;
    const b = this.phaseButton();
    const tipKey = (action, key) => action === "panelAction" ? key : action === "continueDay" && getSetting("mode") === "step" ? "nextStep" : action;
    const btn = (action, label, icon, { key = null, primary = false } = {}) => xpBtn({ action, label, icon, primary, disabled: !ready, tip: loc(`Tip.${tipKey(action, key)}`), data: key ? { key } : {} });
    const parts = [];
    if (b.action === "storm") {
      parts.push(btn("go", loc("Panel.PressOn"), "fa-solid fa-person-hiking"));
      parts.push(btn("shelter", loc("Panel.Shelter"), "fa-solid fa-house-chimney-crack", { primary: true }));
    } else if (b.action === "step") {
      const r = currentRoute(s);
      if (!s.inPlace && !s.hexes.moved) parts.push(btn("stayToday", loc("Panel.StayToday"), "fa-solid fa-tent"));
      parts.push(btn("openMarch", loc("March.Open"), "fa-solid fa-person-hiking"));
      parts.push(btn("arrive", loc("Panel.Arrive"), "fa-solid fa-flag-checkered"));
      parts.push(btn("endTravel", loc("Panel.EndTravel"), "fa-solid fa-campground"));
      if (r && !r.blocked && r.length) parts.push(btn("advanceRoute", loc("Route.Advance"), "fa-solid fa-route", { primary: true }));
    } else {
      if (b.action === "startDay") {
        parts.push(btn("inPlace", loc("Panel.InPlace"), "fa-solid fa-tent"));
        parts.push(btn("openMarch", loc("March.Open"), "fa-solid fa-person-hiking"));
      } else if (s.phase === PHASE.IDLE && s.dawnStep > 0 && !s.stopped && !s.inPlace) parts.push(btn("stayToday", loc("Panel.StayToday"), "fa-solid fa-tent"));
      parts.push(btn(b.action, b.label, b.icon, { key: b.key ?? null, primary: true }));
    }
    return xpFoot({ left: xpSteps(PHASES.slice(0, 4).map(ph => loc(`Phase.${ph}`)), current), buttons: parts });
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
