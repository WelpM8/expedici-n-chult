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
import { diseaseStage, diseasesOf, incubatingOf, isTreated } from "./diseases.mjs";
import { JUNGLE_DISEASES } from "./data/diseases.mjs";
import { encounterTarget } from "./encounters.mjs";
import { getRules, getSetting, isMeatgrinder } from "./settings.mjs";
import { getState } from "./state.mjs";
import { getReserve, isAnimal, needsFor } from "./supplies.mjs";
import { needsProfile } from "./needs.mjs";
import { heavyArmor, isHeavyArmorOnly } from "./saves.mjs";
import { getDay, members, party, travelFlags } from "./toa.mjs";
import { computeWeatherStreak, shelterDC, weatherEffects } from "./weather.mjs";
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

/** Días que da la reserva para todo el grupo con el clima de hoy. */
function supplyDays(reserve, weather, rules) {
  let water = 0, food = 0, feed = 0, rep = 0;
  for (const a of members()) {
    const n = needsFor(a, weather, rules);
    if (n) {
      water += n.water;
      if (isAnimal(a)) feed += n.food;
      else food += n.food;
    }
    if (!needsProfile(a).diseaseImmune) rep += 1;
  }
  return {
    water: water > 0 ? Math.floor(reserve.water / water) : null,
    food: food > 0 ? Math.floor(reserve.food / food) : null,
    feed: feed > 0 ? Math.floor((reserve.feed ?? 0) / feed) : null,
    repellent: rep > 0 ? Math.floor((reserve.repellent ?? 0) / rep) : null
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
  return `<div class="exp-hud-member${exh >= 4 ? " exp-hud-danger" : ""}" data-actor-id="${actor.id}" data-tooltip="${esc(tips.join(" · "))}">`
    + `<img src="${esc(img)}" alt="${esc(actor.name)}">`
    + (exh ? `<span class="exp-hud-exh">${exh}</span>` : "")
    + (wounds ? `<span class="exp-hud-wounds"><i class="fa-solid fa-droplet"></i>${wounds}</span>` : "")
    + (heatArmor ? `<span class="exp-hud-heat"><i class="fa-solid fa-temperature-high"></i></span>` : "")
    + (wetPowder > 0 ? `<span class="exp-hud-wet"><i class="fa-solid fa-droplet-slash"></i></span>` : "")
    + (herbAct?.name ? `<span class="exp-hud-herb" data-herb-actor="${actor.id}" title="${esc(herbAct.name)}"><i class="fa-solid fa-seedling"></i></span>` : "")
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
  if (zone) out.push(`<div class="exp-hud exp-hud-zone"><i class="fa-solid fa-location-dot"></i> <span>${esc(loc("Hud.Zone"))}: <strong>${esc(hideZone ? loc("Hud.Unknown") : loc(`Zone.${zone.zone}`))}</strong></span>`
    + (lost && game.user.isGM ? ` <span class="exp-hud-badge">${esc(loc("Panel.Lost"))}</span>` : "") + `</div>`);
  const w = s.weather;
  if (w?.temp) out.push(`<div class="exp-hud exp-hud-temp"><i class="fa-solid fa-temperature-half"></i> <span>${esc(loc("Hud.Temp"))}: ${esc(loc(`Weather.Temp.${w.temp}`))}${w.fog ? ` · <span class="exp-hud-fog"><i class="fa-solid fa-smog"></i> ${esc(loc("Weather.Fog"))}</span>` : ""}${w.event ? ` · <span class="exp-hud-event"><i class="fa-solid fa-cloud-bolt"></i> ${esc(loc(`Weather.Event.${w.event}`))}</span>` : ""}</span></div>`);
  if (level === "full") {
    out.push(`<div class="exp-hud exp-hud-phase"><i class="fa-regular fa-clock"></i> ${esc(phaseLine(s))}</div>`);
    if (party()) {
      const res = getReserve(), days = supplyDays(res, w ?? {}, rules);
      const dayTxt = (d) => (d == null ? "" : ` · ${loc(d < 1 ? "Hud.Less" : d === 1 ? "Hud.Day1" : "Hud.Days", { n: d })}`);
      const low = (d) => (d != null && d < 1 ? " exp-hud-out" : d === 1 ? " exp-hud-low" : "");
      const repLow = days.repellent !== null && days.repellent < 2 && (res.incense ?? 0) < 2;
      const repHtml = repLow
        ? `<span class="exp-hud-pill ${days.repellent < 1 && !res.incense ? "exp-hud-out" : "exp-hud-low"}"><i class="fa-solid fa-spray-can"></i> ${esc(loc("Hud.RepLow", { rep: res.repellent, inc: res.incense }))}</span>`
        : "";
      const feedHtml = days.feed !== null
        ? `<span class="exp-hud-pill exp-hud-feed${low(days.feed)}"><i class="fa-solid fa-wheat-awn"></i> ${esc(loc(days.feed < 1 ? "Hud.FeedOut" : days.feed < 2 ? "Hud.FeedLow" : "Hud.Feed", { n: num(res.feed), d: days.feed }))}</span>`
        : "";
      const tinderN = Number(res.tinderbox ?? 0);
      const fireNeeded = !!weatherEffects(w ?? {}, rules, { meatgrinder: isMeatgrinder() }).fireDC;
      const tinderCls = fireNeeded && tinderN <= 0 ? " exp-hud-out" : (tinderN <= 1 ? " exp-hud-low" : "");
      const tinderHtml = (tinderN > 0 || fireNeeded)
        ? `<span class="exp-hud-pill exp-hud-tinder${tinderCls}" data-tooltip="${esc(loc("Reserve.Hint.tinderbox"))}"><i class="fa-solid fa-fire-burner"></i> ${esc(loc("Hud.Tinderbox", { n: num(tinderN) }))}</span>`
        : "";
      out.push(`<div class="exp-hud exp-hud-supplies">`
        + `<span class="exp-hud-pill exp-hud-water${low(days.water)}"><i class="fa-solid fa-droplet"></i> ${esc(loc("Hud.Water", { n: num(res.water) }))}${res.raw ? ` <span class="exp-hud-raw" data-tooltip="${esc(loc("Hud.RawHint"))}">(+${esc(num(res.raw))})</span>` : ""}${esc(dayTxt(days.water))}</span>`
        + `<span class="exp-hud-pill exp-hud-food${low(days.food)}"><i class="fa-solid fa-drumstick-bite"></i> ${esc(loc("Hud.Food", { n: num(res.food) }))}${esc(dayTxt(days.food))}</span>`
        + feedHtml + repHtml + tinderHtml
        + `</div>`);
      const list = members();
      if (list.length) out.push(`<div class="exp-hud exp-hud-party">${list.map(memberChip).join("")}</div>`);
    }
  }
  if (game.user.isGM && zone && zone.zone !== "ocean") {
    const ctx = { zone: zone.zone, pace: s.plan?.pace ?? "normal", weather: w ?? {}, cartographer: cartographerMod(s.plan ?? {}, rules), rules, meatgrinder: isMeatgrinder() };
    const parts = [["nav", "Hud.Nav"], ["forage", "Hud.Forage"], ["hunt", "Hud.Hunt"], ["water", "Hud.WaterDC"]]
      .map(([k, label]) => { const d = computeDC(k, ctx); return d?.dc != null ? `${loc(label)} ${d.dc}` : null; }).filter(Boolean);
    const sh = shelterDC(w ?? {}, { meatgrinder: ctx.meatgrinder });
    const fdc = weatherEffects(w ?? {}, rules, { meatgrinder: ctx.meatgrinder }).fireDC;
    if (sh) parts.push(`${loc("Hud.Shelter")} ${sh}`);
    if (fdc) parts.push(`${loc("Hud.Fire")} ${fdc}`);
    const streak = computeWeatherStreak(s.weatherHistory ?? []);
    const streakTxt = streak.kind === "flooding" ? ` · ${loc("Hud.StreakFlooding", { n: streak.days })}` : streak.kind === "drought" ? ` · ${loc("Hud.StreakDrought", { n: streak.days })}` : "";
    const target = encounterTarget({ slot: "morning", omu: !!s.omu, hadEncounter: (s.encounters ?? []).some(e => e.hit && e.countsAsEncounter !== false), rules, meatgrinder: ctx.meatgrinder });
    out.push(`<div class="exp-hud exp-hud-gm" data-tooltip="${esc(loc("Hud.GMHint"))}"><i class="fa-solid fa-eye-slash"></i> ${esc(parts.join(" · "))}`
      + ` · ${esc(loc("Hud.Encounter", { n: target }))}${esc(streakTxt)}</div>`);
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
  if (block) {
    box.insertAdjacentHTML("beforeend", block);
    box.querySelectorAll?.(".exp-hud-herb[data-herb-actor]")?.forEach?.(el => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        globalThis.ExpedicionChult?.openHerbalism?.(el.dataset.herbActor);
      });
    });
    box.querySelectorAll?.(".exp-hud-member[data-actor-id]")?.forEach?.(el => {
      el.addEventListener("click", () => {
        const a = game.actors?.get?.(el.dataset.actorId);
        if (a?.testUserPermission?.(game.user, "OBSERVER")) a.sheet?.render?.(true);
      });
    });
  }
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
  return changes?.system?.attributes?.exhaustion !== undefined || changes?.flags?.[MODULE_ID]?.hamundActive !== undefined || "img" in (changes ?? {}) || "name" in (changes ?? {});
}

const memberEffect = (effect) => !!effect?.parent && members().some(m => m.id === effect.parent.id);

export function initHud() {
  Hooks.on("renderChultRegionHUD", onRenderRegionHUD);
  Hooks.on("dnd5e.prepareCalendarButtons", onCalendarButtons);
  Hooks.on(`${MODULE_ID}.state`, rerender);
  Hooks.on("updateActor", (actor, changes) => { if (relevantActor(actor, changes)) rerender(); });
  for (const h of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) Hooks.on(h, (effect) => { if (memberEffect(effect)) rerender(); });
}
