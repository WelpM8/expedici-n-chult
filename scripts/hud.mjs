/**
 * HUD de la expedición dentro del panel de Chult de ToA (encima de la lista de jugadores), su botón del
 * Rastreador de Aventuras y el del calendario.
 *
 * Qué se ve:
 *  - Todos: zona y clima completo (temperatura y niebla). Si el grupo está perdido, los jugadores no ven la zona
 *    ni el terreno y la amenaza que pone la aventura.
 *  - Con el ajuste «completo» (por defecto), además: día y fase, la reserva con los días que da, y el grupo con su
 *    cansancio, sus enfermedades y sus heridas graves (Heridas Graves).
 *  - Solo el DM: las CD de la zona con el plan y el clima de hoy, y el d20 que pide un encuentro.
 */
import { cartographerMod } from "./day.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { computeDC } from "./dcs.mjs";
import { diseaseStage, diseasesOf, incubatingOf } from "./diseases.mjs";
import { JUNGLE_DISEASES } from "./data/diseases.mjs";
import { encounterTarget } from "./encounters.mjs";
import { getRules, getSetting, isMeatgrinder } from "./settings.mjs";
import { getState } from "./state.mjs";
import { getReserve, needsFor } from "./supplies.mjs";
import { getDay, members, party, travelFlags } from "./toa.mjs";
import { currentZone } from "./zones.mjs";
import { HG, active } from "./compat.mjs";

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

/** Días que da la reserva para todo el grupo con el clima de hoy. */
function supplyDays(reserve, weather, rules) {
  let water = 0, food = 0;
  for (const a of members()) { const n = needsFor(a, weather, rules); if (n) { water += n.water; food += n.food; } }
  return {
    water: water > 0 ? Math.floor(reserve.water / water) : null,
    food: food > 0 ? Math.floor(reserve.food / food) : null
  };
}

function phaseLine(s) {
  const day = loc("Hud.Day", { day: getDay() });
  let what;
  if (s.phase === PHASE.TRAVEL) what = s.inPlace ? loc("Hud.InPlace") : loc("Hud.Travel", { moved: s.hexes?.moved ?? 0, allowed: s.hexes?.allowed ?? 0 });
  else if (s.phase === PHASE.CAMP) what = loc("Phase.camp");
  else if (s.phase === PHASE.NIGHT) what = loc("Phase.night");
  else what = s.dawnStep > 0 ? loc("Phase.dawn") : loc("Hud.Ready");
  return `${day} · ${what}`;
}

export { memberChip as memberChipHTML };

function memberChip(actor) {
  const exh = Number(actor.system?.attributes?.exhaustion) || 0;
  const wounds = woundsOf(actor);
  const sick = diseasesOf(actor);
  const tips = [actor.name];
  if (exh) tips.push(loc("Hud.Exhaustion", { n: exh }));
  // Tratada en la clínica (ventaja) o con remedio (+1d4) para su próxima salvación.
  const cared = [];
  for (const k of sick) {
    const extra = [actor.getFlag?.(MODULE_ID, `treated.${k}`) ? loc("Hud.Treated") : "", actor.getFlag?.(MODULE_ID, `remedy.${k}`) ? loc("Hud.Remedy") : ""].filter(Boolean);
    if (extra.length) cared.push(k);
    tips.push(extra.length ? `${sickLabel(actor, k)} (${extra.join(", ")})` : sickLabel(actor, k));
  }
  // Sólo el DM ve lo que incuba (el jugador aún no tiene síntomas).
  const incub = game.user?.isGM ? incubatingOf(actor) : [];
  for (const x of incub) tips.push(loc("Hud.Incubating", { disease: loc(`Save.${x.key}`), day: x.day }));
  if (wounds) tips.push(loc("Hud.Wounds", { n: wounds }));
  const img = actor.prototypeToken?.texture?.src || actor.img || "icons/svg/mystery-man.svg";
  return `<div class="exp-hud-member${exh >= 4 ? " exp-hud-danger" : ""}" data-actor-id="${actor.id}" data-tooltip="${esc(tips.join(" · "))}">`
    + `<img src="${esc(img)}" alt="${esc(actor.name)}">`
    + (exh ? `<span class="exp-hud-exh">${exh}</span>` : "")
    + (wounds ? `<span class="exp-hud-wounds"><i class="fa-solid fa-droplet"></i>${wounds}</span>` : "")
    + (sick.length || incub.length ? `<span class="exp-hud-sick">${sick.map(k => `<i class="fa-solid ${DISEASE_ICONS[k] ?? "fa-virus"}${cared.includes(k) ? " exp-hud-cared" : ""}" title="${esc(sickLabel(actor, k))}"></i>`).join("")}${incub.map(x => `<i class="fa-solid fa-hourglass-half exp-hud-incubating" title="${esc(loc("Hud.Incubating", { disease: loc(`Save.${x.key}`), day: x.day }))}"></i>`).join("")}</span>` : "")
    + `</div>`;
}

/** HTML del bloque de la expedición para este usuario. */
export function hudBlock() {
  const level = hudLevel();
  if (level === "none") return "";
  const s = getState(), rules = getRules(), zone = currentZone();
  const lost = !!travelFlags().lost;
  const hideZone = lost && !game.user.isGM;
  const out = [];
  if (zone) out.push(`<div class="exp-hud exp-hud-zone">${esc(loc("Hud.Zone"))}: ${esc(hideZone ? loc("Hud.Unknown") : loc(`Zone.${zone.zone}`))}`
    + (lost && game.user.isGM ? ` <span class="exp-hud-badge">${esc(loc("Panel.Lost"))}</span>` : "") + `</div>`);
  const w = s.weather;
  if (w?.temp) out.push(`<div class="exp-hud exp-hud-temp">${esc(loc("Hud.Temp"))}: ${esc(loc(`Weather.Temp.${w.temp}`))}${w.fog ? ` · ${esc(loc("Weather.Fog"))}` : ""}</div>`);
  if (level === "full") {
    out.push(`<div class="exp-hud exp-hud-phase">${esc(phaseLine(s))}</div>`);
    if (party()) {
      const res = getReserve(), days = supplyDays(res, w ?? {}, rules);
      const dayTxt = (d) => (d == null ? "" : ` · ${loc(d < 1 ? "Hud.Less" : d === 1 ? "Hud.Day1" : "Hud.Days", { n: d })}`);
      const low = (d) => (d != null && d < 1 ? " exp-hud-out" : d === 1 ? " exp-hud-low" : "");
      out.push(`<div class="exp-hud exp-hud-supplies">`
        + `<span class="exp-hud-water${low(days.water)}"><i class="fa-solid fa-droplet"></i> ${esc(loc("Hud.Water", { n: num(res.water) }))}${esc(dayTxt(days.water))}</span>`
        + (res.raw ? `<span class="exp-hud-raw" data-tooltip="${esc(loc("Hud.RawHint"))}">+${esc(num(res.raw))}</span>` : "")
        + `<span class="exp-hud-food${low(days.food)}"><i class="fa-solid fa-drumstick-bite"></i> ${esc(loc("Hud.Food", { n: num(res.food) }))}${esc(dayTxt(days.food))}</span>`
        + `</div>`);
      const list = members();
      if (list.length) out.push(`<div class="exp-hud exp-hud-party">${list.map(memberChip).join("")}</div>`);
    }
  }
  if (game.user.isGM && zone && zone.zone !== "ocean") {
    const ctx = { zone: zone.zone, pace: s.plan?.pace ?? "normal", weather: w ?? {}, cartographer: cartographerMod(s.plan ?? {}, rules), rules, meatgrinder: isMeatgrinder() };
    const parts = [["nav", "Hud.Nav"], ["forage", "Hud.Forage"], ["hunt", "Hud.Hunt"], ["water", "Hud.WaterDC"]]
      .map(([k, label]) => { const d = computeDC(k, ctx); return d?.dc != null ? `${loc(label)} ${d.dc}` : null; }).filter(Boolean);
    const target = encounterTarget({ slot: "morning", omu: !!s.omu, hadEncounter: (s.encounters ?? []).some(e => e.hit && e.countsAsEncounter !== false), rules, meatgrinder: ctx.meatgrinder });
    out.push(`<div class="exp-hud exp-hud-gm" data-tooltip="${esc(loc("Hud.GMHint"))}"><i class="fa-solid fa-eye-slash"></i> ${esc(parts.join(" · "))}`
      + ` · ${esc(loc("Hud.Encounter", { n: target }))}</div>`);
  }
  return out.length ? `<div class="exp-hud-block">${out.join("")}</div>` : "";
}

/** Añade el bloque de la expedición al panel de Chult. */
export function onRenderRegionHUD(app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0] ?? html;
  if (!root?.querySelector) return;
  const box = root.querySelector(".region-contents") ?? root;
  box.querySelectorAll?.(".exp-hud-block, .exp-hud")?.forEach?.(e => e.remove());
  // Perdidos: los jugadores no deben ver el terreno ni la amenaza del hexágono donde están de verdad.
  if (travelFlags().lost && !game.user.isGM) root.querySelectorAll?.(".terrain-type, .threat-level")?.forEach?.(e => e.remove());
  const block = hudBlock();
  if (block) box.insertAdjacentHTML("beforeend", block);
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

const rerender = foundry.utils.debounce(() => { try { globalThis.canvas?.manager?.hud?.render?.(); } catch { /* sin escena de Chult */ } }, 100);

/** ¿Este cambio de actor afecta al HUD? (la reserva del grupo, o el cansancio de un miembro). */
function relevantActor(actor, changes) {
  if (!actor) return false;
  const p = party();
  if (p && actor.id === p.id) return !!changes?.flags?.[MODULE_ID] || "system" in (changes ?? {});
  if (!members().some(m => m.id === actor.id)) return false;
  return changes?.system?.attributes?.exhaustion !== undefined || "img" in (changes ?? {}) || "name" in (changes ?? {});
}

const memberEffect = (effect) => !!effect?.parent && members().some(m => m.id === effect.parent.id);

export function initHud() {
  Hooks.on("renderChultRegionHUD", onRenderRegionHUD);
  Hooks.on("dnd5e.prepareCalendarButtons", onCalendarButtons);
  Hooks.on(`${MODULE_ID}.state`, rerender);
  Hooks.on("updateActor", (actor, changes) => { if (relevantActor(actor, changes)) rerender(); });
  for (const h of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) Hooks.on(h, (effect) => { if (memberEffect(effect)) rerender(); });
}
