/**
 * HUD de la expedición: tarjeta propia, movible y plegable (1.41.0), que sale en el mapa de Chult encima del panel
 * de la aventura; el botón del Rastreador de Aventuras y el del calendario.
 *
 * Qué se ve:
 *  - Todos: zona y clima completo (temperatura y niebla). Si el grupo está perdido, los jugadores no ven la zona
 *    ni el terreno y la amenaza que pone la aventura.
 *  - Con el ajuste «completo» (por defecto), además: día y fase, la reserva con los días que da, y el grupo con su
 *    cansancio, sus enfermedades y sus heridas graves (Heridas Graves).
 *  - Solo el DM: las CD de la zona con el plan y el clima de hoy, y el d20 que pide un encuentro.
 */
import { cartographerMod } from "./day.mjs";
import { ACTIVITIES } from "./camp.mjs";
import { hudActions } from "./phase-actions.mjs";
import { currentRoute } from "./route.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { computeDC } from "./dcs.mjs";
import { diseaseStage, diseasesOf, incubatingOf, isTreated } from "./diseases.mjs";
import { JUNGLE_DISEASES } from "./data/diseases.mjs";
import { encounterTarget } from "./encounters.mjs";
import { getRules, getSetting, isMeatgrinder } from "./settings.mjs";
import { getState } from "./state.mjs";
import { getReserve, supplyDays } from "./supplies.mjs";
import { needsProfile } from "./needs.mjs";
import { heavyArmor, isHeavyArmorOnly } from "./saves.mjs";
import { getDay, members, party, regionScene, travelFlags } from "./toa.mjs";
import { computeWeatherStreak, shelterDC, weatherChips, weatherEffects } from "./weather.mjs";
import { xpChip, xpIconBtn } from "./ui.mjs";
import { currentZone } from "./zones.mjs";
import { AA, HG, active } from "./compat.mjs";
import { hamundActive } from "./hamund.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const num = (n) => (Math.round(n * 10) / 10).toLocaleString(game.i18n.lang || "es");
const DISEASE_ICONS = Object.freeze({ shivering: "fa-snowflake", leeches: "fa-worm", mist: "fa-smog", ...Object.fromEntries(Object.entries(JUNGLE_DISEASES).map(([k, d]) => [k, d.icon])) });
const sickLabel = (actor, k) => JUNGLE_DISEASES[k] ? `${loc(`Save.${k}`)} (${loc("Disease.Stage", { n: diseaseStage(actor, k) })})` : loc(`Save.${k}`);

/** Qué parte del HUD ve este usuario: "full", "basic" o "none". */
export function hudLevel() {
  if (game.user.isGM) return "full";
  try { return getSetting("hudPlayers") ?? "full"; } catch { return "full"; }
}

/** Heridas graves (y permanentes) de un personaje con Heridas Graves, o 0. */
function woundsOf(actor) {
  if (!active(HG)) return 0;
  try {
    const w = game.modules.get(HG).api?.getWounds?.(actor);
    return (w?.grievous?.length ?? 0) + (w?.permanent?.length ?? 0);
  } catch { return 0; }
}

export { memberChip as memberChipHTML };

/** Iconos de los papeles del viaje (plan.roles); «assist:x» es ayudar a otro. */
const ROLE_ICONS = Object.freeze({ navigate: "fa-compass", watch: "fa-eye", help: "fa-handshake-angle", map: "fa-map", forage: "fa-leaf", forageFeed: "fa-wheat-awn",
  hunt: "fa-crosshairs", findWater: "fa-droplet", explore: "fa-binoculars", herbs: "fa-mortar-pestle", assist: "fa-handshake-angle" });

/** Qué hace hoy un miembro: en el viaje, su papel; en el campamento, su actividad; de noche, su guardia. */
export function roleOf(actor, s = getState()) {
  const id = actor?.id;
  if (!id) return null;
  if (s.phase === PHASE.CAMP || s.phase === PHASE.NIGHT) {
    const shift = (s.camp?.watches ?? []).findIndex(w => (w ?? []).includes(id));
    if (s.phase === PHASE.NIGHT && shift >= 0) return { icon: "fa-solid fa-eye", label: loc("Camp.Shift", { n: shift + 1 }) };
    const key = s.camp?.choices?.[id];
    if (key && ACTIVITIES[key]) return { icon: ACTIVITIES[key].icon, label: loc(`Activity.${key}`) };
    if (shift >= 0) return { icon: "fa-solid fa-eye", label: loc("Camp.Shift", { n: shift + 1 }) };
    return null;
  }
  if (s.plan?.navigatorId === id) return { icon: `fa-solid ${ROLE_ICONS.navigate}`, label: loc("Role.navigate") };
  const role = s.plan?.roles?.[id];
  if (!role || role === "none") return null;
  const [base, what] = String(role).split(":");
  if (base === "assist") return { icon: `fa-solid ${ROLE_ICONS.assist}`, label: loc("Role.assist", { what: loc(`Role.${what}`) }) };
  return ROLE_ICONS[base] ? { icon: `fa-solid ${ROLE_ICONS[base]}`, label: loc(`Role.${base}`) } : null;
}

function memberChip(actor, { s = getState(), mine = false } = {}) {
  const exh = Number(actor.system?.attributes?.exhaustion) || 0;
  const wounds = woundsOf(actor);
  const sick = diseasesOf(actor);
  const tips = [actor.name];
  const prof = needsProfile(actor);
  if (actor.type === "npc" && !prof.food && !prof.water && prof.diseaseImmune) tips.push(loc("Needs.NpcPrepared"));
  if (exh) tips.push(loc("Hud.Exhaustion", { n: exh }));
  // Tratada en la clínica (ventaja) o con remedio (+1d4) para su próxima salvación.
  const cared = [];
  for (const k of sick) {
    const extra = [isTreated(actor, k) ? loc("Hud.Treated") : "", actor.getFlag?.(MODULE_ID, `remedy.${k}`) ? loc("Hud.Remedy") : ""].filter(Boolean);
    if (extra.length) cared.push(k);
    tips.push(extra.length ? `${sickLabel(actor, k)} (${extra.join(", ")})` : sickLabel(actor, k));
  }
  // Sólo el DM ve lo que incuba (el jugador aún no tiene síntomas).
  const incub = game.user?.isGM ? incubatingOf(actor) : [];
  for (const x of incub) tips.push(loc("Hud.Incubating", { disease: loc(`Save.${x.key}`), day: x.day }));
  if (wounds) tips.push(loc("Hud.Wounds", { n: wounds }));
  const role = roleOf(actor, s);
  if (role) tips.splice(1, 0, role.label);
  const w = getState().weather ?? {}, r = getRules();
  const heatArmor = r.extras?.weatherEffects !== false && r.extras?.heatSave !== false && !prof.heatAdapted
    && ((w.temp === "scorching" && heavyArmor(actor)) || (w.temp === "hot" && isHeavyArmorOnly(actor)));
  if (heatArmor) tips.push(loc("Hud.HeatArmor"));
  let wetPowder = 0;
  if (active(AA)) {
    for (const it of actor.items ?? []) {
      const props = it.system?.properties;
      const isPowder = props instanceof Set ? props.has("aaBlackpowder") : Array.isArray(props) && props.includes("aaBlackpowder");
      if (isPowder && it.getFlag?.(AA, "wet")) wetPowder++;
    }
  }
  if (wetPowder > 0) tips.push(loc("Hud.WetPowder", { n: wetPowder }));
  const herbAct = hamundActive(r) ? actor.getFlag?.(MODULE_ID, "hamundActive") : null;
  if (herbAct?.name) tips.push(loc("Hud.HerbActive", { herb: herbAct.name }));
  const img = actor.prototypeToken?.texture?.src || actor.img || "icons/svg/mystery-man.svg";
  const icons = [
    wounds ? `<span class="exp-hud-wounds"><i class="fa-solid fa-droplet" inert></i>${wounds}</span>` : "",
    heatArmor ? `<span class="exp-hud-heat"><i class="fa-solid fa-temperature-high" inert></i></span>` : "",
    wetPowder > 0 ? `<span class="exp-hud-wet"><i class="fa-solid fa-droplet-slash" inert></i></span>` : "",
    herbAct?.name ? `<span class="exp-hud-herb" data-herb-actor="${actor.id}" title="${esc(herbAct.name)}"><i class="fa-solid fa-seedling" inert></i></span>` : "",
    ...sick.map(k => `<i class="fa-solid ${DISEASE_ICONS[k] ?? "fa-virus"} exp-hud-sick${cared.includes(k) ? " exp-hud-cared" : ""}" title="${esc(sickLabel(actor, k))}"></i>`),
    ...incub.map(x => `<i class="fa-solid fa-hourglass-half exp-hud-incubating" title="${esc(loc("Hud.Incubating", { disease: loc(`Save.${x.key}`), day: x.day }))}"></i>`)
  ].filter(Boolean).join("");
  const short = String(actor.name ?? "").split(/\s+/)[0];
  return `<button type="button" class="xh-member${exh >= 4 ? " is-danger" : exh ? " is-tired" : ""}${mine ? " is-mine" : ""}" data-actor-id="${actor.id}" data-tooltip="${esc(tips.join(" · "))}" aria-label="${esc(tips.join(" · "))}">`
    + `<span class="xh-portrait"><img src="${esc(img)}" alt="">${exh ? `<span class="xh-exh">${exh}</span>` : ""}`
    + (role ? `<span class="xh-role"><i class="${role.icon}" inert></i></span>` : "") + `</span>`
    + `<span class="xh-name">${esc(short)}</span>`
    + (icons ? `<span class="xh-icons">${icons}</span>` : "")
    + `</button>`;
}

export const HUD_ID = "expedicion-hud";

/** Posición y plegado de la tarjeta para este usuario ({ left, top, collapsed }). */
export function hudCardState() {
  try { return getSetting("hudCard") ?? {}; } catch { return {}; }
}

/** Mantiene la tarjeta dentro de la pantalla. */
export function clampPos({ left = 0, top = 0 } = {}, { width = 0, height = 0 } = {}, { innerWidth = 1280, innerHeight = 720 } = {}) {
  const clamp = (v, max) => Math.round(Math.min(Math.max(0, Number(v) || 0), Math.max(0, max)));
  return { left: clamp(left, innerWidth - width), top: clamp(top, innerHeight - height) };
}

/** Lo que dice la cabecera: la fase del día. */
function phaseWhat(s) {
  if (s.phase === PHASE.TRAVEL) return s.inPlace ? loc("Hud.InPlace") : pipsHTML(s) ? loc("Phase.travel") : loc("Hud.Travel", { moved: s.hexes?.moved ?? 0, allowed: s.hexes?.allowed ?? 0 });
  if (s.phase === PHASE.CAMP) return loc("Phase.camp");
  if (s.phase === PHASE.NIGHT) return loc("Phase.night");
  return s.dawnStep > 0 ? loc("Phase.dawn") : loc("Hud.Ready");
}

/** Casilla de la reserva: cantidad y días que da, en ámbar con un día y en coral con menos. */
function stockTile({ icon, label, amount, days = null, extra = "", tip = "", tone = "", fill = null, sub = "", link = false }) {
  const t = tone || (days != null && days < 1 ? "coral" : days === 1 ? "amber" : "");
  const long = days == null ? "" : loc(days < 1 ? "Hud.LessShort" : days === 1 ? "Hud.Day1" : "Hud.Days", { n: days });
  // La barra: días que quedan sobre tres (o lo que diga `fill`, de 0 a 1).
  const has = (Number(String(amount).replace(",", ".")) || 0) > 0;
  const pct = Math.max(has ? 8 : 0, Math.round(100 * Math.max(0, Math.min(1, fill ?? (days == null ? 1 : days / 3)))));
  const name = [label, long, tip].filter(Boolean).join(" · ");
  const go = link ? ` data-hud="panel" data-tab="supplies" role="button" tabindex="0"` : "";
  return `<div class="xh-stock${t ? ` is-${t}` : ""}${link ? " is-link" : ""}"${go} data-tooltip="${esc(name)}" aria-label="${esc(`${amount} ${name}`)}">`
    + `<span class="xh-stock-top"><i class="${icon}" inert></i><strong>${esc(amount)}</strong>${extra}</span>`
    + `<span class="xh-bar"><span style="width:${pct}%"></span></span>`
    + `<span class="xh-stock-days">${esc(long || sub || label)}</span></div>`;
}

/** Tarjeta del HUD para este usuario. `mode`: "full", "basic" o "none" (el DJ siempre "full"). */
export function hudCardHTML({ gm = !!game.user?.isGM, mode = gm ? "full" : hudLevel() } = {}) {
  if (!gm && mode === "none") return "";
  if (gm) mode = "full";
  const s = getState(), rules = getRules(), zone = currentZone(), w = s.weather ?? {};
  const lost = !!travelFlags().lost;
  const tile = (o) => stockTile({ ...o, link: gm });
  const folded = !!hudCardState().collapsed;
  const tools = (gm ? xpIconBtn({ action: "openPanel", icon: "fa-solid fa-route", tip: loc("Hud.OpenPanel") }) : "")
    + `<button type="button" class="exp-icon xp-icon-btn" data-action="toggleHud" aria-expanded="${!folded}" aria-controls="${HUD_ID}-body" data-tooltip="${esc(loc(folded ? "Hud.Expand" : "Hud.Collapse"))}" aria-label="${esc(loc(folded ? "Hud.Expand" : "Hud.Collapse"))}"><i class="fa-solid ${folded ? "fa-chevron-down" : "fa-chevron-up"}" inert></i></button>`;
  const head = `<header class="xh-head" data-tooltip="${esc(loc("Hud.DragHint"))}">`
    + `<div class="xh-title"><strong>${esc(loc("Hud.Day", { day: getDay() }))}</strong><span>· ${esc(phaseWhat(s))}</span>${pipsHTML(s)}</div>`
    + `<div class="xh-tools">${tools}</div></header>`;
  if (folded) return `<section id="${HUD_ID}" class="expedicion-hud is-collapsed" aria-label="${esc(loc("Title"))}">${head}</section>`;

  const body = [];
  if (zone) body.push(`<div class="xh-zone" data-tooltip="${esc(loc("Hud.Zone"))}"><i class="fa-solid fa-location-dot" inert></i><strong>${esc(lost && !gm ? loc("Hud.Unknown") : loc(`Zone.${zone.zone}`))}</strong>`
    + (zone.threat && !(lost && !gm) ? xpChip({ icon: "fa-solid fa-skull", label: loc(`Threat.${zone.threat}`), tone: zone.threat === "greater" ? "coral" : "amber" }) : "")
    + (lost && gm ? xpChip({ icon: "fa-solid fa-circle-question", label: loc("Panel.Lost"), tone: "coral" }) : "") + `</div>`);
  const wchips = weatherChips(w);
  if (wchips) body.push(`<div class="xh-chips xp-chips">${wchips}</div>`);

  if (mode === "full" && party()) {
    const res = getReserve(), days = supplyDays(res, w, rules);
    const tiles = [
      tile({ icon: "fa-solid fa-droplet", label: loc("Reserve.water"), amount: num(res.water), days: days.water,
        extra: res.raw ? ` <span class="xh-raw" data-tooltip="${esc(loc("Hud.RawHint"))}">+${esc(num(res.raw))}</span>` : "" }),
      tile({ icon: "fa-solid fa-drumstick-bite", label: loc("Reserve.food"), amount: num(res.food), days: days.food })
    ];
    if (days.feed !== null) tiles.push(tile({ icon: "fa-solid fa-wheat-awn", label: loc("Reserve.feed"), amount: num(res.feed), days: days.feed }));
    if (days.repellent !== null) {
      const repLow = days.repellent < 2 && (res.incense ?? 0) < 2;
      const tone = repLow ? (days.repellent < 1 && !res.incense ? "coral" : "amber") : "";
      tiles.push(tile({ icon: "fa-solid fa-spray-can", label: loc("Reserve.repellent"), amount: num(res.repellent), sub: loc("Hud.SalveShort"), fill: (Number(res.repellent) || 0) / 5,
        tip: repLow ? loc("Hud.RepLow", { rep: res.repellent, inc: res.incense ?? 0 }) : "", tone }));
      if (res.incense > 0) tiles.push(tile({ icon: "fa-solid fa-fire-flame-curved", label: loc("Reserve.incense"), amount: num(res.incense), sub: loc("Hud.IncenseShort"), fill: (Number(res.incense) || 0) / 5, tone }));
    }
    const tinderN = Number(res.tinderbox ?? 0);
    const fireNeeded = !!weatherEffects(w, rules, { meatgrinder: isMeatgrinder() }).fireDC;
    if (tinderN > 0 || fireNeeded) tiles.push(tile({ icon: "fa-solid fa-fire-burner", label: loc("Reserve.tinderbox"), amount: num(tinderN), sub: loc("Hud.TinderShort"), fill: tinderN / 3,
      tip: loc("Reserve.Hint.tinderbox"), tone: fireNeeded && tinderN <= 0 ? "coral" : tinderN <= 1 ? "amber" : "" }));
    body.push(`<div class="xh-supplies">${tiles.join("")}</div>`);
    const list = members();
    if (list.length) body.push(`<div class="xh-party">${list.map(a => memberChip(a, { s, mine: !gm && !!a.isOwner })).join("")}</div>`);
  }

  if (gm && zone && zone.zone !== "ocean") {
    const ctx = { zone: zone.zone, pace: s.plan?.pace ?? "normal", weather: w, cartographer: cartographerMod(s.plan ?? {}, rules), rules, meatgrinder: isMeatgrinder() };
    const parts = [["nav", "Hud.NavShort"], ["forage", "Hud.Forage"], ["hunt", "Hud.Hunt"], ["water", "Hud.WaterDC"]]
      .map(([k, label]) => { const d = computeDC(k, ctx); return d?.dc != null ? [loc(label), d.dc] : null; }).filter(Boolean);
    const sh = shelterDC(w, { meatgrinder: ctx.meatgrinder });
    const fdc = weatherEffects(w, rules, { meatgrinder: ctx.meatgrinder }).fireDC;
    if (sh) parts.push([loc("Hud.Shelter"), sh]);
    if (fdc) parts.push([loc("Hud.Fire"), fdc]);
    const streak = computeWeatherStreak(s.weatherHistory ?? []);
    const target = encounterTarget({ slot: "morning", omu: !!s.omu, hadEncounter: (s.encounters ?? []).some(e => e.hit && e.countsAsEncounter !== false), rules, meatgrinder: ctx.meatgrinder });
    const extra = streak.kind === "flooding" ? loc("Hud.StreakFlooding", { n: streak.days }) : streak.kind === "drought" ? loc("Hud.StreakDrought", { n: streak.days }) : "";
    body.push(`<div class="xh-gm" data-hud="panel" data-tab="day" role="button" tabindex="0" data-tooltip="${esc(loc("Hud.GMHint"))}"><i class="fa-solid fa-eye-slash" inert></i>`
      + `<dl>${parts.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join("")}<div class="is-enc"><dt>${esc(loc("Hud.EncounterShort"))}</dt><dd>${esc(target)}+</dd></div>`
      + (extra ? `<div class="is-streak"><dt>${esc(extra)}</dt></div>` : "") + `</dl></div>`);
  }
  if (gm) {
    body.push(slotsHTML(s));
    body.push(actionsHTML(s));
  }
  return `<section id="${HUD_ID}" class="expedicion-hud" aria-label="${esc(loc("Title"))}">${head}<div class="xh-body" id="${HUD_ID}-body">${body.join("")}</div></section>`;
}

/** Puntos de los hexes del día (solo en viaje): hechos, el siguiente y los que faltan. */
function pipsHTML(s) {
  if (s.phase !== PHASE.TRAVEL || s.inPlace) return "";
  const allowed = Math.max(0, Number(s.hexes?.allowed) || 0), moved = Math.max(0, Number(s.hexes?.moved) || 0);
  if (!allowed || allowed > 8) return "";
  const pips = Array.from({ length: allowed }, (_, i) => `<span class="xh-pip${i < moved ? " is-done" : ""}"></span>`).join("");
  return `<span class="xh-pips" role="img" aria-label="${esc(loc("Hud.Travel", { moved, allowed }))}" data-tooltip="${esc(loc("Hud.Travel", { moved, allowed }))}">${pips}</span>`;
}

const SLOTS = Object.freeze([["morning", "fa-sun"], ["afternoon", "fa-cloud-sun"], ["night", "fa-moon"]]);

/** Las tres comprobaciones de encuentro del día (solo el DJ): pendiente, sin encuentro o con encuentro. */
function slotsHTML(s) {
  const list = s.encounters ?? [];
  const cells = SLOTS.map(([slot, icon]) => {
    const done = list.filter(e => e.slot === slot);
    const hit = done.find(e => e.hit);
    const state = hit ? "is-hit" : done.length ? "is-clear" : "is-pending";
    const what = hit ? (hit.draw?.name ?? loc("Hud.EncounterShort")) : done.length ? loc("Hud.SlotClear", { roll: done.at(-1).roll ?? "—", target: done.at(-1).target ?? "—" }) : loc("Hud.SlotPending");
    const tip = `${loc(`Enc.Slot.${slot}`)}: ${what}`;
    return `<span class="xh-slot ${state}" data-slot="${slot}" data-tooltip="${esc(tip)}" aria-label="${esc(tip)}"><i class="fa-solid ${icon}" inert></i>`
      + `<i class="fa-solid ${hit ? "fa-paw" : done.length ? "fa-check" : "fa-minus"} xh-slot-mark" inert></i></span>`;
  }).join("");
  return `<div class="xh-slots"><span class="xh-slots-label">${esc(loc("Hud.Checks"))}</span>${cells}</div>`;
}

/** Botones del momento (como mucho dos; el principal destacado). Los ejecuta el Panel (runPanelAction). */
function actionsHTML(s) {
  let route = null;
  try { route = currentRoute(s); } catch { /* sin ruta */ }
  const list = hudActions(s, { mode: getSetting("mode"), route });
  if (!list.length) return "";
  const btn = (a) => {
    const data = a.panelTab ? `data-hud="panel" data-tab="${esc(a.panelTab)}"` : `data-hud="run" data-run="${esc(a.action)}"${a.key ? ` data-key="${esc(a.key)}"` : ""}`;
    return `<button type="button" class="exp-btn xp-btn${a.primary ? " xp-primary" : ""}" ${data} data-tooltip="${esc(loc(`Tip.${a.tip}`))}">`
      + `<i class="${esc(a.icon)}" inert></i><span>${esc(a.label)}</span></button>`;
  };
  return `<div class="xh-actions">${list.map(btn).join("")}</div>`;
}

/* -------------------------------------------- */
/*  Montaje en la pantalla                      */
/* -------------------------------------------- */

let regionRect = null;

/** Dónde va la tarjeta la primera vez: encima del panel de la aventura (o de la lista de jugadores). */
function defaultPos(el) {
  const doc = globalThis.document;
  const ref = regionRect ?? doc?.getElementById?.("players")?.getBoundingClientRect?.() ?? null;
  const h = el.offsetHeight || 200;
  return ref ? { left: ref.left, top: ref.top - h - 8 } : { left: 16, top: 120 };
}

function placeCard(el) {
  const win = globalThis.window ?? { innerWidth: 1280, innerHeight: 720 };
  const saved = hudCardState();
  const pos = Number.isFinite(saved.left) && Number.isFinite(saved.top) ? saved : defaultPos(el);
  const p = clampPos(pos, { width: el.offsetWidth, height: el.offsetHeight }, win);
  el.style.left = `${p.left}px`;
  el.style.top = `${p.top}px`;
}

const saveCard = (patch) => { try { return game.settings.set(MODULE_ID, "hudCard", { ...hudCardState(), ...patch }); } catch { return null; } };

/** Si la tarjeta se ve (el atajo la oculta y la vuelve a enseñar). */
export const hudVisible = () => !hudCardState().hidden;

/** Atajo de teclado: oculta o vuelve a enseñar la tarjeta. */
export async function toggleHudHidden() {
  const hidden = !hudCardState().hidden;
  await saveCard({ hidden });
  if (hidden) globalThis.ui?.notifications?.info?.(loc("Hud.HiddenNote"));
  try { mountHudCard(); } catch { /* fuera de Foundry */ }
  try { globalThis.canvas?.manager?.hud?.render?.(); } catch { /* sin escena de Chult */ }
  return !hidden;
}

/**
 * Combate: al empezar se pliega (si estaba abierta y el ajuste lo pide) y al acabar vuelve a abrirse solo si la plegó
 * el combate (si la plegaste tú, se queda plegada).
 */
export async function combatFold(on) {
  let enabled = true;
  try { enabled = getSetting("hudCombatFold") !== false; } catch { /* sin ajuste */ }
  const st = hudCardState();
  if (on && enabled && !st.collapsed) await saveCard({ collapsed: true, autoFolded: true });
  else if (!on && st.autoFolded) await saveCard({ collapsed: false, autoFolded: false });
  try { mountHudCard(); } catch { /* fuera de Foundry */ }
}

function wireCard(el) {
  el.querySelector('[data-action="toggleHud"]')?.addEventListener("click", async () => {
    await saveCard({ collapsed: !hudCardState().collapsed, autoFolded: false });
    mountHudCard();
  });
  el.querySelector('[data-action="openPanel"]')?.addEventListener("click", () => globalThis.ExpedicionChult?.open?.());
  el.querySelectorAll(".exp-hud-herb[data-herb-actor]").forEach(h => h.addEventListener("click", (ev) => {
    ev.stopPropagation();
    globalThis.ExpedicionChult?.openHerbalism?.(h.dataset.herbActor);
  }));
  el.querySelectorAll(".xh-member[data-actor-id]").forEach(m => m.addEventListener("click", (ev) => {
    const a = game.actors?.get?.(m.dataset.actorId);
    if (!a) return;
    // Mayúsculas + clic: selecciona su ficha en el mapa (si la tiene); clic: abre su hoja.
    if (ev.shiftKey) { selectActorToken(a); return; }
    if (a.testUserPermission?.(game.user, "OBSERVER")) a.sheet?.render?.(true);
  }));
  // Accesos del DJ: botones del momento (los ejecuta el Panel) y casillas que abren el Panel en su pestaña.
  const go = async (t) => {
    if (!game.user?.isGM || t.dataset.busy) return;
    if (t.dataset.hud === "panel") return globalThis.ExpedicionChult?.openAt?.(t.dataset.tab);
    t.dataset.busy = "1";
    t.setAttribute?.("aria-busy", "true");
    try {
      const { runPanelAction } = await import("./apps/panel.mjs");
      await runPanelAction(t.dataset.run, { ...t.dataset });
    } finally { delete t.dataset.busy; t.removeAttribute?.("aria-busy"); rerender(); }
  };
  el.addEventListener("click", (ev) => { const t = ev.target.closest?.("[data-hud]"); if (t && el.contains(t)) { ev.preventDefault(); go(t); } });
  el.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const t = ev.target.closest?.("[data-hud][role='button']");
    if (t) { ev.preventDefault(); go(t); }
  });
  // Arrastrar por la cabecera; se guarda al soltar.
  const head = el.querySelector(".xh-head");
  head?.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || ev.target.closest("button")) return;
    const start = { x: ev.clientX, y: ev.clientY, left: el.offsetLeft, top: el.offsetTop };
    head.setPointerCapture?.(ev.pointerId);
    el.classList.add("is-dragging");
    const move = (e) => {
      const p = clampPos({ left: start.left + e.clientX - start.x, top: start.top + e.clientY - start.y }, { width: el.offsetWidth, height: el.offsetHeight }, globalThis.window);
      el.style.left = `${p.left}px`;
      el.style.top = `${p.top}px`;
    };
    const up = () => {
      head.removeEventListener("pointermove", move);
      el.classList.remove("is-dragging");
      saveCard({ left: el.offsetLeft, top: el.offsetTop });
    };
    head.addEventListener("pointermove", move);
    head.addEventListener("pointerup", up, { once: true });
    head.addEventListener("pointercancel", up, { once: true });
  });
}

/** Selecciona la ficha del personaje en la escena (si la tiene) y centra la vista en ella. */
export function selectActorToken(actor) {
  const tok = actor?.getActiveTokens?.(true)?.[0] ?? actor?.getActiveTokens?.()?.[0];
  if (!tok) { globalThis.ui?.notifications?.info?.(loc("Hud.NoToken", { name: actor?.name ?? "" })); return false; }
  tok.control?.({ releaseOthers: true });
  globalThis.canvas?.animatePan?.({ x: tok.center?.x ?? tok.x, y: tok.center?.y ?? tok.y });
  return true;
}

/** Crea, actualiza o quita la tarjeta según la escena (solo en el mapa de Chult) y el ajuste de los jugadores. */
export function mountHudCard() {
  const doc = globalThis.document;
  if (!doc?.body) return null;
  const scene = globalThis.canvas?.scene;
  const onChult = !!scene && scene.id === regionScene()?.id;
  const html = onChult && hudVisible() ? hudCardHTML() : "";
  const old = doc.getElementById(HUD_ID);
  if (!html) { old?.remove(); return null; }
  const tpl = doc.createElement("template");
  tpl.innerHTML = html.trim();
  const el = tpl.content.firstElementChild;
  if (old) old.replaceWith(el); else doc.body.append(el);
  wireCard(el);
  placeCard(el);
  return el;
}

/**
 * Oculta el recuadro de información del panel de Chult (terreno, amenaza y tiempo de la aventura), dejando el botón del
 * Rastreador de Aventuras: se esconde todo lo que no está en el camino hasta ese botón. Sin botón, el recuadro entero.
 */
export function hideRegionInfo(root) {
  const btn = root?.querySelector?.('[data-action="openTracker"]');
  if (!btn) {
    const box = root?.querySelector?.(".region-contents");
    box?.classList?.add("exp-toa-hidden");
    return Boolean(box);
  }
  let node = btn;
  while (node && node !== root && node.parentElement) {
    for (const sib of node.parentElement.children ?? []) if (sib !== node) sib.classList?.add("exp-toa-hidden");
    node = node.parentElement;
  }
  return true;
}

/** Panel de Chult de la aventura: recuerda dónde está (para colocar la tarjeta encima) y, a los jugadores
 *  perdidos, les quita el terreno y la amenaza del hexágono donde están de verdad. */
export function onRenderRegionHUD(app, html) {
  const root = globalThis.HTMLElement && html instanceof HTMLElement ? html : html?.[0] ?? html;
  if (!root?.querySelector) return;
  root.querySelectorAll?.(".exp-hud-block, .exp-hud")?.forEach?.(e => e.remove());
  if (travelFlags().lost && !game.user.isGM) root.querySelectorAll?.(".terrain-type, .threat-level")?.forEach?.(e => e.remove());
  // Con la tarjeta de la expedición a la vista, el recuadro de la aventura sobra (repite zona, amenaza y tiempo).
  let hide = false;
  try { hide = !!getSetting("hideToaRegion") && hudLevel() !== "none" && hudVisible(); } catch { /* sin ajuste */ }
  if (hide) hideRegionInfo(root);
  try {
    const r = (app?.element ?? root).getBoundingClientRect?.();
    if (r && r.width) { regionRect = { left: r.left, top: r.top }; if (!Number.isFinite(hudCardState().left)) mountCardSoon(); }
  } catch { /* sin medidas */ }
  if (getSetting("replaceTracker")) {
    const btn = root.querySelector?.('[data-action="openTracker"]');
    if (btn && !btn.dataset.expHooked) {
      btn.dataset.expHooked = "1";
      btn.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); globalThis.ExpedicionChult?.open?.(); }, { capture: true });
      btn.dataset.tooltip = loc("Title");
    }
  }
}

/** Botón del calendario de dnd5e: abre la expedición en lugar del rastreador (o se añade aparte). */
export function onCalendarButtons(calendar, buttons) {
  const open = () => globalThis.ExpedicionChult?.open?.();
  const toa = buttons.find(b => b.action === "openTracker");
  if (toa && getSetting("replaceTracker")) { toa.onClick = open; toa.tooltip = loc("Title"); return; }
  buttons.push({ action: "openExpedition", icon: "fa-solid fa-compass", position: "start", tooltip: loc("Title"), visible: game.user.isGM, onClick: open });
}

/**
 * La macro de la aventura «Open Adventure Tracker» (`game.modules.get("dnd-tomb-annihilation").macros.ch2.openAdventureTracker()`)
 * abre la Expedición mientras esté activado «Sustituir el Rastreador de Aventuras». Las macros de la aventura son un
 * espacio de nombres que no se puede cambiar por dentro, así que se pone una copia con esa función cambiada.
 */
export function replaceTrackerMacro() {
  const toa = game.modules.get("dnd-tomb-annihilation");
  const ch2 = toa?.macros?.ch2;
  const original = ch2?.openAdventureTracker;
  if (typeof original !== "function" || original.expedicion) return false;
  const open = async (...args) => (getSetting("replaceTracker") ? globalThis.ExpedicionChult?.open?.() : original(...args));
  open.expedicion = true;
  toa.macros = { ...toa.macros, ch2: { ...ch2, openAdventureTracker: open } };
  return true;
}

/* -------------------------------------------- */
/*  Refresco                                    */
/* -------------------------------------------- */

/** Solo la tarjeta (sin volver a dibujar el panel de Chult, que es quien llama a esto). */
const mountCardSoon = foundry.utils.debounce(() => { try { mountHudCard(); } catch (err) { console.warn(`${MODULE_ID} | HUD`, err); } }, 50);

const rerender = foundry.utils.debounce(() => {
  try { mountHudCard(); } catch (err) { console.warn(`${MODULE_ID} | HUD`, err); }
  try { if (travelFlags().lost && !game.user.isGM) globalThis.canvas?.manager?.hud?.render?.(); } catch { /* sin escena de Chult */ }
}, 100);

/** ¿Este cambio de actor afecta al HUD? (la reserva del grupo, o el cansancio de un miembro). */
function relevantActor(actor, changes) {
  if (!actor) return false;
  const p = party();
  if (p && actor.id === p.id) return !!changes?.flags?.[MODULE_ID] || "system" in (changes ?? {});
  if (!members().some(m => m.id === actor.id)) return false;
  return changes?.system?.attributes?.exhaustion !== undefined || changes?.flags?.[MODULE_ID]?.hamundActive !== undefined || "img" in (changes ?? {}) || "name" in (changes ?? {});
}

const memberEffect = (effect) => !!effect?.parent && members().some(m => m.id === effect.parent.id);

export function initHud() {
  Hooks.on("renderChultRegionHUD", onRenderRegionHUD);
  Hooks.on("canvasReady", () => rerender());
  // Combate en esta escena: plegar al empezar, volver al acabar.
  const here = (combat) => !combat?.scene || combat.scene.id === globalThis.canvas?.scene?.id;
  Hooks.on("combatStart", (combat) => { if (here(combat)) combatFold(true); });
  Hooks.on("deleteCombat", (combat) => { if (here(combat)) combatFold(false); });
  Hooks.once("ready", () => rerender());
  globalThis.window?.addEventListener?.("resize", () => rerender());
  Hooks.on("dnd5e.prepareCalendarButtons", onCalendarButtons);
  Hooks.on(`${MODULE_ID}.state`, rerender);
  Hooks.on("updateActor", (actor, changes) => { if (relevantActor(actor, changes)) rerender(); });
  for (const h of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) Hooks.on(h, (effect) => { if (memberEffect(effect)) rerender(); });
}
