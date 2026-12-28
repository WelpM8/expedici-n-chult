/**
 * HUD de la expedición: tarjeta propia, movible y plegable (1.41.0), que sale en el mapa de Chult encima del panel
 * de la aventura; el botón del Rastreador de Aventuras y el del calendario.
 *
 * Qué se ve:
 *  - Todos: el momento del día, la zona y el clima (con lo que le hace al viaje, si la tarjeta del clima es pública). Si el
 *    grupo está perdido, los jugadores no ven la zona ni el terreno y la amenaza que pone la aventura.
 *  - Con el ajuste «completo» (por defecto), además: día y fase, la reserva con los días que da, y el grupo con su
 *    cansancio, sus enfermedades y sus heridas graves (Heridas Graves).
 *    El guía va en su franja, con su favor: el DM lo usa y un jugador lo pide.
 *  - Solo el DM: la lealtad del guía; las CD de la zona con el plan y el clima de hoy (al pasar el ratón, de qué salen), y el d20 que pide un
 *    encuentro.
 * Plegada: el momento del día, el cielo y los avisos (`hudAlerts`).
 */
import { encounterName } from "./encounter-names.mjs";
import { cartographerMod } from "./day.mjs";
import { ACTIVITIES } from "./camp.mjs";
import { hudActions } from "./phase-actions.mjs";
import { currentRoute } from "./route.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { TREEFALL } from "./data/weather-events.mjs";
import { computeDC } from "./dcs.mjs";
import { diseaseStage, diseasesOf, incubatingOf, isTreated } from "./diseases.mjs";
import { JUNGLE_DISEASES } from "./data/diseases.mjs";
import { encounterTarget } from "./encounters.mjs";
import { getSetting, isMeatgrinder, isPublic, readRules } from "./settings.mjs";
import { getState } from "./state.mjs";
import { getReserve, supplyDays } from "./supplies.mjs";
import { isAnimal, needsProfile, participates } from "./needs.mjs";
import { cardCompany, editCompany } from "./company.mjs";
import { heavyArmor, isHeavyArmorOnly } from "./saves.mjs";
import { getDay, members, party, regionScene, travelFlags } from "./toa.mjs";
import { eventLook, shelterDC, skyLook, trendChips, weatherEffects, weatherImpacts } from "./weather.mjs";
import { forecastChip } from "./weather-day.mjs";
import { xpChip, xpIconBtn } from "./ui.mjs";
import { currentZone } from "./zones.mjs";
import { AA, HG, active, sharedHerbalism } from "./compat.mjs";
import { currentGuide, guideName, noGuideText } from "./guides.mjs";
import { bondsOn, canChoosePath, loyaltyMax } from "./guide-bond.mjs";
import { askFavor, favorState, useFavor } from "./guide-favors.mjs";
import { chooseGuide, guideFace, openGuideSheet } from "./apps/guide-view.mjs";
import { moraleDie, moraleLook, moraleOn, moraleValue, reasonsText, temperOn } from "./morale.mjs";
import { openTemperSheet, runTemper, temperMark, temperPending } from "./apps/temper-view.mjs";
import { readJourney } from "./journey.mjs";
import { campHere, upgradesOf } from "./named-camps.mjs";
import { nightOrDay } from "./day.mjs";
import { placeBonus } from "./place-bonus.mjs";
import { SCARS } from "./data/scars.mjs";
import { scarHere } from "./trip-mods.mjs";
import { openHGClinic } from "./hg-bridge.mjs";
import { coins, getStay, innName, innState, isPortScene } from "./stay.mjs";
import { jobText, knownAt } from "./inn-regulars.mjs";
import { INNS, INN_KEYS } from "./data/inns.mjs";
import { askNights, openInn } from "./apps/stay-view.mjs";
import { cityHudHTML, wireCityHud } from "./apps/city-view.mjs";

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
  // Quien no participa (un animal de carga) no tiene papel, aunque quedara uno apuntado de antes.
  if (!id || !participates(actor)) return null;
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
  const temper = temperMark(actor);
  if (temper) tips.push(temper.tip);
  const role = roleOf(actor, s);
  if (role) tips.splice(1, 0, role.label);
  const w = getState().weather ?? {}, r = readRules();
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
  const herbAct = sharedHerbalism()?.hamund?.herbStatus?.(actor)?.active;
  if (herbAct?.name) tips.push(loc("Hud.HerbActive", { herb: herbAct.name }));
  const img = actor.prototypeToken?.texture?.src || actor.img || "icons/svg/mystery-man.svg";
  const icons = [
    wounds ? `<span class="exp-hud-wounds" data-hg-actor="${actor.id}" data-tooltip="${esc(loc("Hud.WoundsOpen", { n: wounds }))}"><i class="fa-solid fa-droplet" inert></i>${wounds}</span>` : "",
    heatArmor ? `<span class="exp-hud-heat"><i class="fa-solid fa-temperature-high" inert></i></span>` : "",
    wetPowder > 0 ? `<span class="exp-hud-wet"><i class="fa-solid fa-droplet-slash" inert></i></span>` : "",
    herbAct?.name ? `<span class="exp-hud-herb" data-herb-actor="${actor.id}" title="${esc(herbAct.name)}"><i class="fa-solid fa-seedling" inert></i></span>` : "",
    ...sick.map(k => `<i class="fa-solid ${DISEASE_ICONS[k] ?? "fa-virus"} exp-hud-sick${cared.includes(k) ? " exp-hud-cared" : ""}" title="${esc(sickLabel(actor, k))}"></i>`),
    ...incub.map(x => `<i class="fa-solid fa-hourglass-half exp-hud-incubating" title="${esc(loc("Hud.Incubating", { disease: loc(`Save.${x.key}`), day: x.day }))}"></i>`)
  ].filter(Boolean).join("");
  const short = String(actor.name ?? "").split(/\s+/)[0];
  return `<button type="button" class="xh-member${exh >= 4 ? " is-danger" : exh ? " is-tired" : ""}${mine ? " is-mine" : ""}" data-actor-id="${actor.id}" data-tooltip="${esc(tips.join(" · "))}" aria-label="${esc(tips.join(" · "))}">`
    + `<span class="xh-portrait"><img src="${esc(img)}" alt="">${exh ? `<span class="xh-exh">${exh}</span>` : ""}`
    + (role ? `<span class="xh-role"><i class="${role.icon}" inert></i></span>` : "") + (temper?.mark ?? "") + `</span>`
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

/** Los cuatro momentos del día, como un hilo bajo la cabecera: los pasados, el de ahora y los que faltan. */
const DAY_STEPS = Object.freeze([[PHASE.IDLE, "dawn"], [PHASE.TRAVEL, "travel"], [PHASE.CAMP, "camp"], [PHASE.NIGHT, "night"]]);
function trackHTML(s) {
  const now = Math.max(0, DAY_STEPS.findIndex(([p]) => p === s.phase));
  return `<div class="xh-track" role="img" aria-label="${esc(loc(`Phase.${DAY_STEPS[now][1]}`))}">`
    + DAY_STEPS.map(([, name], i) => `<span class="${i < now ? "is-done" : i === now ? "is-now" : ""}" data-tooltip="${esc(loc(`Phase.${name}`))}"></span>`).join("") + `</div>`;
}

/**
 * Lo urgente, de más a menos: `[{ key, icon, label, tone }]`. El viaje parado, la reserva que no llega a mañana y quien
 * está al límite del cansancio. Un jugador ve lo mismo que en la tarjeta abierta.
 */
export function hudAlerts(s = getState(), { mode = "full" } = {}) {
  const out = [];
  const add = (key, icon, tone, data = {}) => out.push({ key, icon: `fa-solid ${icon}`, tone, label: loc(`Hud.Alert.${key}`, data) });
  if (s.stopped === "storm") add("storm", "fa-cloud-bolt", "coral");
  if (s.stopped === "encounter") add("encounter", "fa-paw", "amber");
  if (mode !== "full" || !party()) return out;
  const days = supplyDays(getReserve(), s.weather ?? {}, readRules());
  if (days.water != null && days.water < 1) add("water", "fa-droplet", "coral");
  if (days.food != null && days.food < 1) add("food", "fa-drumstick-bite", "coral");
  const spent = members().filter(a => (Number(a.system?.attributes?.exhaustion) || 0) >= 4);
  if (spent.length) add("exhausted", "fa-person-falling", "coral", { names: spent.map(a => a.name).join(", ") });
  return out;
}

const glyph = ({ icon, label, tone }) => `<span class="xh-glyph${tone ? ` is-${tone}` : ""}" role="img" data-tooltip="${esc(label)}" aria-label="${esc(label)}"><i class="${esc(icon)}" inert></i></span>`;

/** Bloque del clima: el cielo, el suceso, lo que le hace al viaje y lo que viene. */
function skyHTML(s, { gm, rules }) {
  const w = s.weather ?? {};
  if (!w.sky) return chipRow(forecastChip(s, { gm }));
  const open = gm || isPublic("weather");
  const sky = skyLook(w.sky), ev = eventLook(w.event);
  const air = [w.temp && w.temp !== "humid" ? loc(`Weather.Temp.${w.temp}`) : "", w.fog ? loc("Weather.Fog") : ""].filter(Boolean).join(", ");
  const effect = ev && open && w.event !== "mudslide" ? loc(`Weather.Effect.${w.event}`, { dc: TREEFALL.dc + (isMeatgrinder() ? 2 : 0), damage: TREEFALL.damage }) : "";
  const impacts = open ? weatherImpacts(w, rules, { means: s.plan?.means ?? "foot" }) : [];
  // El cambio que aún no ha llegado (la niebla que se irá, la tormenta de la noche).
  const sh = open && w.shift && !w.shift.applied ? w.shift : null;
  const next = sh ? xpChip({ icon: "fa-solid fa-clock", tip: loc(`Weather.Shift.${sh.kind}`),
    label: loc(`Hud.Shift.${sh.slot}`, { weather: sh.kind === "fogClears" ? loc("Hud.Shift.fogClears") : loc(`Weather.Sky.${sh.sky}`) }) }) : "";
  const chips = trendChips(w) + next + forecastChip(s, { gm });
  return `<div class="xh-sky${sky.tone ? ` is-${sky.tone}` : ""}"><span class="xh-sky-icon"><i class="${esc(sky.icon)}" inert></i></span>`
    + `<div class="xh-sky-text"><p class="xh-sky-main"><strong>${esc(sky.label)}</strong>${air ? ` <span>${esc(air)}</span>` : ""}</p>`
    + (ev ? `<p class="xh-event is-${esc(ev.tone)}"${effect ? ` data-tooltip="${esc(effect)}"` : ""}><i class="${esc(ev.icon)}" inert></i><span>${esc(ev.label)}</span></p>` : "")
    + `</div>`
    + (impacts.length || chips ? `<div class="xh-sky-row">${impacts.length ? `<ul class="xh-impacts">${impacts.map(x => `<li class="${x.tone ? `is-${x.tone}` : ""}" data-impact="${x.key}" data-tooltip="${esc(x.tip)}" aria-label="${esc(x.tip)}"><i class="${esc(x.icon)}" inert></i>${x.text ? `<b>${esc(x.text)}</b>` : ""}</li>`).join("")}</ul>` : ""}${chipRow(chips)}</div>` : "")
    + `</div>`;
}
const chipRow = (chips) => (chips ? `<div class="xh-chips xp-chips">${chips}</div>` : "");

/** Dónde están, en fichas: el campamento con nombre y la marca del clima, si los hay. */
function placeChips() {
  const camp = campHere(), scar = scarHere();
  return (camp ? xpChip({ icon: "fa-solid fa-campground", label: camp.name, tone: "jade", tip: upgradesOf(camp).map(k => loc(`Upgrade.${k}.Name`)).join(", ") || loc("NamedCamp.Bare") }) : "")
    + (scar ? xpChip({ icon: SCARS[scar.kind].icon, label: loc(`Scar.${scar.kind}.Name`), tone: scar.kind === "bloom" ? "jade" : "amber", tip: loc(`Scar.${scar.kind}.Effect`) }) : "");
}

/** El ánimo sobre el grupo: cómo están y el dado que suman o restan. */
function moodHTML() {
  if (!moraleOn()) return "";
  const v = moraleValue(), look = moraleLook(v), die = moraleDie(v), why = readJourney().morale?.last?.reasons ?? [];
  const tip = [die ? loc(v > 0 ? "Morale.DieUp" : "Morale.DieDown", { die: die.replace("-", "") }) : loc("Morale.NoDie"), why.length ? loc("Morale.Because", { why: reasonsText(why) }) : ""].filter(Boolean).join(" ");
  if (temperOn()) {
    // Con la moral de cada uno, esto es la media: un clic abre su ficha (o la sección del Panel, para el DJ).
    const todo = temperPending().map(x => `<button type="button" class="exp-btn xp-btn xh-temper-do" data-temper-run="${x.key}" data-id="${esc(x.id)}" data-tooltip="${esc(x.name)}"><i class="${x.icon}" inert></i><span>${esc(x.label)}</span></button>`).join("");
    return `<button type="button" class="xh-mood is-link${look.tone ? ` is-${look.tone}` : ""}" data-temper-run="sheet" data-tooltip="${esc(`${loc("Temper.HudTip")} ${tip}`)}"><i class="${esc(look.icon)}" inert></i><span>${esc(look.label)}</span></button>${todo}`;
  }
  return `<div class="xh-mood${look.tone ? ` is-${look.tone}` : ""}" data-tooltip="${esc(tip)}"><i class="${esc(look.icon)}" inert></i><span>${esc(look.label)}</span>${die ? `<b>${esc(die.startsWith("-") ? die.replace("-", "−") : `+${die}`)}</b>` : ""}</div>`;
}

/**
 * El guía: su cara (para el DJ, con la lealtad alrededor), su favor y el botón para usarlo o pedirlo. Un clic en su nombre
 * abre su sección del Panel (DJ) o su ficha (jugadores).
 */
function guideHTML(s, { gm }) {
  const g = currentGuide();
  if (!g) {
    // Sin guía y con la regla puesta: lo que les pesa. El DJ elige uno desde aquí.
    const cost = noGuideText();
    if (!cost) return "";
    const inner = `<span class="xg-face"><span><i class="fa-solid fa-person-walking-luggage" inert></i></span></span><span class="xh-guide-text"><strong>${esc(loc("Guides.Without.Label"))}</strong><small>${esc(cost)}</small></span>`;
    return `<div class="xh-guide is-alone" data-tooltip="${esc(loc("Guides.Without.Known"))}">${gm ? `<button type="button" class="xh-guide-who" data-guide-do="choose">${inner}</button>` : `<div class="xh-guide-who">${inner}</div>`}</div>`;
  }
  const st = favorState(g, s, { gm }), name = guideName(g.key), on = bondsOn();
  const pick = gm && canChoosePath(g);
  const what = pick ? loc("Guides.Paths.Ready") : st ? (st.ready ? loc(`Guides.${g.key}.FavorName`) : st.label) : loc(`Guides.${g.key}.Title`);
  const tip = [loc(`Guides.${g.key}.Perk`), loc(`Guides.${g.key}.${g.loyal ? "FlawGone" : "Flaw"}`), on && g.path ? `${loc(`Guides.${g.key}.Paths.${g.path}.Name`)}: ${loc("Guides.Paths.Rank", { n: g.rank }).toLowerCase()}.` : "", gm && on ? loc("Guides.Loyalty.Title", { n: g.loyalty, max: loyaltyMax() }) : ""].filter(Boolean).join(" ");
  const btn = st?.ready ? `<button type="button" class="exp-btn xp-btn${st.now ? " xp-primary" : ""}" data-guide-do="${gm ? "use" : "ask"}" data-tooltip="${esc(`${loc(`Guides.${g.key}.Favor`)}${g.loyal ? ` ${loc(`Guides.${g.key}.FavorLoyal`)}` : ""}`)}"><i class="fa-solid fa-hand-sparkles" inert></i><span>${esc(loc(gm ? "Guides.Favor.Use" : "Guides.Favor.Ask"))}</span></button>` : "";
  return `<div class="xh-guide${st?.ready ? " is-ready" : ""}${st?.now ? " is-now" : ""}"><button type="button" class="xh-guide-who" data-guide-do="sheet" data-tooltip="${esc(tip)}" aria-label="${esc(`${name}. ${what}`)}">`
    + `${guideFace(g.key, gm && on ? { n: g.loyalty, max: loyaltyMax() } : {})}<span class="xh-guide-text"><strong>${esc(name)}</strong><small>${esc(what)}</small></span></button>${btn}</div>`;
}

/** Una CD del día: su valor, en ámbar si el día la sube y en jade si la baja; al pasar el ratón, de qué sale. */
function dcCell(label, value, { parts = null, disadvantage = false } = {}) {
  const diff = parts ? parts.slice(1).reduce((n, p) => n + p.value, 0) : 0;
  const why = parts ? parts.map((p, i) => (i ? `${p.label} ${p.value > 0 ? "+" : "−"}${Math.abs(p.value)}` : `${p.label} ${p.value}`)).join(", ") + (disadvantage ? `, ${loc("Hud.Disadvantage")}` : "") : "";
  const tone = diff > 0 || disadvantage ? "is-up" : diff < 0 ? "is-down" : "";
  return `<div class="${tone}"${why ? ` data-tooltip="${esc(why)}"` : ""}><dt>${esc(label)}</dt><dd>${esc(value)}${disadvantage ? `<i class="fa-solid fa-angles-down" inert></i>` : ""}</dd></div>`;
}

/** El grupo: quienes viajan haciendo algo y, en una fila más discreta, los animales y demás acompañantes. */
function companyHTML(s, { gm }) {
  if (!members().length) return "";
  const { people, others } = cardCompany({ wounds: woundsOf });
  const chips = (list) => list.map(a => memberChip(a, { s, mine: !gm && !!a.isOwner })).join("");
  const edit = gm ? `<button type="button" class="xh-edit" data-action="editCompany" data-tooltip="${esc(loc("Company.Edit"))}" aria-label="${esc(loc("Company.Edit"))}"><i class="fa-solid fa-users-gear" inert></i></button>` : "";
  return `<div class="xh-company"><div class="xh-company-head">${moodHTML()}${edit}</div>${people.length ? `<div class="xh-party">${chips(people)}</div>` : ""}`
    + (others.length ? `<div class="xh-others"><span>${esc(loc(others.every(isAnimal) ? "Company.Animals" : "Company.Others"))}</span>${chips(others)}</div>` : "") + `</div>`;
}

/** En el mapa de Puerto Nyanzaru, la misma tarjeta enseña lo que hay en la ciudad y las dos posadas (las cifras de la selva no pintan nada allí). */
export function portCardHTML() {
  const stay = getStay(), folded = !!hudCardState().collapsed, gm = !!game.user?.isGM;
  const btn = (tab, icon, label, tip = "") => `<button type="button" class="exp-btn xp-btn" data-inn-open="${tab}"${tip ? ` data-tooltip="${esc(tip)}"` : ""}><i class="${icon}" inert></i><span>${esc(label)}</span></button>`;
  const head = `<header class="xh-head" data-tooltip="${esc(loc("Hud.DragHint"))}"><div class="xh-title"><strong>${esc(loc("Hud.Day", { day: getDay() }))}</strong><span>${esc(loc("Inn.Port"))}</span></div><div class="xh-tools">`
    + (gm ? xpIconBtn({ action: "openPanel", icon: "fa-solid fa-route", tip: loc("Hud.OpenPanel") }) : "")
    + `<button type="button" class="exp-icon xp-icon-btn" data-action="toggleHud" aria-expanded="${!folded}" aria-controls="${HUD_ID}-body" data-tooltip="${esc(loc(folded ? "Hud.Expand" : "Hud.Collapse"))}" aria-label="${esc(loc(folded ? "Hud.Expand" : "Hud.Collapse"))}"><i class="fa-solid ${folded ? "fa-chevron-down" : "fa-chevron-up"}" inert></i></button></div></header>`;
  const body = folded ? "" : `<div class="xh-body" id="${HUD_ID}-body">${stay ? `<p class="xi-hud-now">${esc(loc(stay.nights === 1 ? "Inn.HudOne" : "Inn.HudIn", { n: stay.nights, total: coins(stay.spent) }))}</p>` : ""}${INN_KEYS.map(k => [k, knownAt(k).job]).filter(([, j]) => j).map(([k, j]) => `<p class="xi-hud-now" data-tooltip="${esc(jobText(k, j, "Ask"))}"><i class="fa-solid fa-handshake" inert></i> ${esc(jobText(k, j, "Name"))}</p>`).join("")}`
    + cityHudHTML() + `<div class="xh-actions xi-hud">${INN_KEYS.map(k => btn(k, INNS[k].icon, innName(k), loc(`Inn.${k}.Look`))).join("")}${btn("rooms", "fa-solid fa-bed", loc("Inn.Tab.rooms"))}${gm && stay ? `<button type="button" class="exp-btn xp-btn xp-primary" data-inn-rest data-tooltip="${esc(loc("Inn.RestLongTip"))}"><i class="fa-solid fa-moon" inert></i><span>${esc(loc("Inn.RestLong"))}</span></button>` : ""}</div></div>`;
  return `<section id="${HUD_ID}" class="expedicion-hud is-port${folded ? " is-collapsed" : ""}" aria-label="${esc(loc("Inn.Title"))}">${head}${body}</section>`;
}

/** Tarjeta del HUD para este usuario. `mode`: "full", "basic" o "none" (el DJ siempre "full"). */
export function hudCardHTML({ gm = !!game.user?.isGM, mode = gm ? "full" : hudLevel() } = {}) {
  if (!gm && mode === "none") return "";
  if (gm) mode = "full";
  const s = getState(), rules = readRules(), zone = currentZone(), w = s.weather ?? {};
  const lost = !!travelFlags().lost;
  const tile = (o) => stockTile({ ...o, link: gm });
  const folded = !!hudCardState().collapsed;
  const tools = xpIconBtn({ action: "toggleMarch", icon: "fa-solid fa-person-hiking", tip: loc("Hud.ToggleMarch") })
    + (gm ? xpIconBtn({ action: "openPanel", icon: "fa-solid fa-route", tip: loc("Hud.OpenPanel") }) : "")
    + `<button type="button" class="exp-icon xp-icon-btn" data-action="toggleHud" aria-expanded="${!folded}" aria-controls="${HUD_ID}-body" data-tooltip="${esc(loc(folded ? "Hud.Expand" : "Hud.Collapse"))}" aria-label="${esc(loc(folded ? "Hud.Expand" : "Hud.Collapse"))}"><i class="fa-solid ${folded ? "fa-chevron-down" : "fa-chevron-up"}" inert></i></button>`;
  const alerts = hudAlerts(s, { mode });
  const guide = folded ? currentGuide() : null, handy = guide && favorState(guide, s, { gm })?.now;
  const glyphs = folded ? [...(w.sky ? [skyLook(w.sky)] : []), ...alerts, ...(handy ? [{ icon: guide.icon, tone: "jade", label: `${guideName(guide.key)}: ${loc(`Guides.${guide.key}.FavorName`)}` }] : [])] : [];
  const glance = glyphs.map(glyph).join("");
  const head = `<header class="xh-head" data-tooltip="${esc(loc("Hud.DragHint"))}">`
    + `<div class="xh-title"><strong>${esc(loc("Hud.Day", { day: getDay() }))}</strong>${glyphs.length > 2 ? "" : `<span>· ${esc(phaseWhat(s))}</span>`}${pipsHTML(s)}</div>`
    + (glance ? `<div class="xh-glance">${glance}</div>` : "")
    + `<div class="xh-tools">${tools}</div>${trackHTML(s)}</header>`;
  if (folded) return `<section id="${HUD_ID}" class="expedicion-hud is-collapsed" aria-label="${esc(loc("Title"))}">${head}</section>`;

  const body = [];
  const halt = alerts.find(x => x.key === "storm" || x.key === "encounter");
  if (halt) body.push(`<p class="xh-alert is-${halt.tone}" role="status"><i class="${halt.icon}" inert></i><span>${esc(halt.label)}</span></p>`);
  if (zone) body.push(`<div class="xh-zone" data-tooltip="${esc(loc("Hud.Zone"))}"><i class="fa-solid fa-location-dot" inert></i><strong>${esc(lost && !gm ? loc("Hud.Unknown") : loc(`Zone.${zone.zone}`))}</strong>`
    + (zone.threat && !(lost && !gm) ? xpChip({ icon: "fa-solid fa-skull", label: loc(`Threat.${zone.threat}`), tone: zone.threat === "greater" ? "coral" : "amber" }) : "")
    + (lost && gm ? xpChip({ icon: "fa-solid fa-circle-question", label: loc("Panel.Lost"), tone: "coral" }) : "") + (lost && !gm ? "" : placeChips()) + `</div>`);
  const sky = skyHTML(s, { gm, rules });
  if (sky) body.push(sky);

  if (mode === "full" && party()) {
    const res = getReserve(), days = supplyDays(res, w, rules);
    const tiles = [
      tile({ icon: "fa-solid fa-droplet", label: loc("Reserve.water"), amount: num(res.water), days: days.water,
        extra: res.raw ? `<span class="xh-raw" data-tooltip="${esc(loc("Hud.RawHint"))}">+${esc(num(res.raw))}</span>` : "" }),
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
    // En filas completas: hasta cinco en una; seis, en dos de tres.
    body.push(`<div class="xh-supplies" style="--xh-cols:${tiles.length > 5 ? 3 : tiles.length}">${tiles.join("")}</div>`);
    if (members().length) body.push(guideHTML(s, { gm }) + companyHTML(s, { gm }));
  } else { const g = guideHTML(s, { gm }); if (g) body.push(g); }

  if (gm && zone && zone.zone !== "ocean") {
    const ctx = { zone: zone.zone, pace: s.plan?.pace ?? "normal", weather: w, cartographer: cartographerMod(s.plan ?? {}, rules), rules, meatgrinder: isMeatgrinder() };
    const parts = [["nav", "Hud.NavShort"], ["forage", "Hud.Forage"], ["hunt", "Hud.Hunt"], ["water", "Hud.WaterDC"]]
      .map(([k, label]) => { const d = computeDC(k, ctx); return d?.dc != null ? dcCell(loc(label), d.dc, d) : null; }).filter(Boolean);
    const sh = shelterDC(w, { meatgrinder: ctx.meatgrinder });
    const fdc = weatherEffects(w, rules, { meatgrinder: ctx.meatgrinder }).fireDC;
    if (sh) parts.push(dcCell(loc("Hud.Shelter"), Math.max(5, sh + placeBonus("shelter"))));
    if (fdc) parts.push(dcCell(loc("Hud.Fire"), Math.max(5, fdc + placeBonus("fire"))));
    const target = encounterTarget({ slot: "morning", omu: !!s.omu, hadEncounter: (s.encounters ?? []).some(e => e.hit && e.countsAsEncounter !== false), rules, meatgrinder: ctx.meatgrinder, extra: nightOrDay("morning", zone.threat) });
    body.push(`<div class="xh-gm" data-hud="panel" data-tab="day" role="button" tabindex="0" data-tooltip="${esc(loc("Hud.GMHint"))}">`
      + `<div class="xh-gm-head"><i class="fa-solid fa-eye-slash" inert></i><span>${esc(loc("Hud.TodayDCs"))}</span>${slotsHTML(s, target)}</div>`
      + `<dl>${parts.join("")}</dl></div>`);
  } else if (gm) body.push(slotsHTML(s));
  if (gm) body.push(actionsHTML(s));
  else body.push(innLink());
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

/** Las tres comprobaciones de encuentro del día (solo el DJ), con el d20 que piden: pendiente, sin encuentro o con encuentro. */
function slotsHTML(s, target = null) {
  const list = s.encounters ?? [];
  const cells = SLOTS.map(([slot, icon]) => {
    const done = list.filter(e => e.slot === slot);
    const hit = done.find(e => e.hit);
    const state = hit ? "is-hit" : done.length ? "is-clear" : "is-pending";
    const what = hit ? (hit.draw?.name ? encounterName(hit.draw.name) : loc("Hud.EncounterShort")) : done.length ? loc("Hud.SlotClear", { roll: done.at(-1).roll ?? "—", target: done.at(-1).target ?? "—" }) : loc("Hud.SlotPending");
    const tip = `${loc(`Enc.Slot.${slot}`)}: ${what}`;
    return `<span class="xh-slot ${state}" data-slot="${slot}" data-tooltip="${esc(tip)}" aria-label="${esc(tip)}"><i class="fa-solid ${icon}" inert></i>`
      + `<i class="fa-solid ${hit ? "fa-paw" : done.length ? "fa-check" : "fa-minus"} xh-slot-mark" inert></i></span>`;
  }).join("");
  return `<div class="xh-slots"><span class="xh-slots-label">${esc(loc("Hud.Checks"))}${target ? ` <b>${esc(target)}+</b>` : ""}</span>${cells}</div>`;
}

/** Para un jugador, la posada mientras se alojan (el DJ la tiene entre los botones del momento). */
const innLink = () => (!game.user?.isGM && getStay() ? `<div class="xh-actions"><button type="button" class="exp-btn xp-btn" data-inn-open><i class="fa-solid fa-bed" inert></i><span>${esc(loc("Inn.Button"))}</span></button></div>` : "");

/** Botones del momento (como mucho dos; el principal destacado). Los ejecuta el Panel (runPanelAction). */
function actionsHTML(s) {
  let route = null;
  try { route = currentRoute(s); } catch { /* sin ruta */ }
  const list = hudActions(s, { mode: getSetting("mode"), route, inn: innState(s) });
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
/** Lo último que se pintó en la tarjeta. */
let shown = "";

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
  el.querySelector('[data-action="toggleMarch"]')?.addEventListener("click", () => globalThis.ExpedicionChult?.toggleMarch?.());
  el.querySelector('[data-action="openPanel"]')?.addEventListener("click", () => globalThis.ExpedicionChult?.open?.());
  el.querySelectorAll(".exp-hud-herb[data-herb-actor]").forEach(h => h.addEventListener("click", (ev) => {
    ev.stopPropagation();
    globalThis.ExpedicionChult?.openHerbalism?.(h.dataset.herbActor);
  }));
  // La gota abre a ese personaje en la clínica de Heridas Graves.
  el.querySelectorAll("[data-hg-actor]").forEach(h => h.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openHGClinic({ patient: game.actors?.get?.(h.dataset.hgActor), tab: "wounds" });
  }));
  el.querySelectorAll(".xh-member[data-actor-id]").forEach(m => m.addEventListener("click", (ev) => {
    const a = game.actors?.get?.(m.dataset.actorId);
    if (!a) return;
    // Mayúsculas + clic: selecciona su ficha en el mapa (si la tiene); clic: abre su hoja.
    if (ev.shiftKey) { selectActorToken(a); return; }
    if (a.testUserPermission?.(game.user, "OBSERVER")) a.sheet?.render?.({ force: true });
  }));
  el.querySelector('[data-action="editCompany"]')?.addEventListener("click", () => editCompany().catch(err => ui.notifications?.warn?.(err.message)));
  // La moral de cada uno.
  el.querySelectorAll("[data-temper-run]").forEach(b => b.addEventListener("click", async () => {
    try {
      if (b.dataset.temperRun !== "sheet") await runTemper(b.dataset.temperRun, b.dataset.id);
      else if (game.user.isGM) globalThis.ExpedicionChult?.openAt?.("journey");
      else await openTemperSheet();
    } catch (err) { ui.notifications?.warn?.(err.message); }
  }));
  el.querySelector("[data-inn-rest]")?.addEventListener("click", async () => { try { await askNights(1); } catch (err) { ui.notifications?.error?.(err.message); } });
  wireCityHud(el);
  el.querySelectorAll("[data-inn-open]").forEach(b => b.addEventListener("click", () => openInn({ tab: b.dataset.innOpen || null })));
  // El guía: usar o pedir su favor, o ver quién es.
  el.querySelectorAll("[data-guide-do]").forEach(b => b.addEventListener("click", async () => {
    if (b.disabled) return;
    b.disabled = true;
    try {
      if (b.dataset.guideDo === "use") await useFavor();
      else if (b.dataset.guideDo === "ask") await askFavor();
      else if (b.dataset.guideDo === "choose") await chooseGuide();
      else if (game.user.isGM) globalThis.ExpedicionChult?.openAt?.("journey");
      else await openGuideSheet();
    } catch (err) { ui.notifications?.warn?.(err.message); }
    finally { b.disabled = false; }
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

/** Crea, actualiza o quita la tarjeta según la escena (el mapa de Chult o el de Puerto Nyanzaru) y el ajuste de los jugadores. */
export function mountHudCard() {
  const doc = globalThis.document;
  if (!doc?.body) return null;
  const scene = globalThis.canvas?.scene;
  const onChult = !!scene && scene.id === regionScene()?.id;
  const html = !hudVisible() ? "" : onChult ? hudCardHTML() : isPortScene(scene) ? portCardHTML() : "";
  const old = doc.getElementById(HUD_ID);
  if (!html) { old?.remove(); return null; }
  // Igual que la que ya está: solo se recoloca.
  if (old && shown === html) { placeCard(old); return old; }
  shown = html;
  const tpl = doc.createElement("template");
  tpl.innerHTML = html.trim();
  const el = tpl.content.firstElementChild;
  const scrolled = old?.querySelector?.(".xh-body")?.scrollTop ?? 0;
  if (old) old.replaceWith(el); else doc.body.append(el);
  const box = scrolled ? el.querySelector(".xh-body") : null;
  if (box) box.scrollTop = scrolled;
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
  // Al quitar una marca, su clave puede llegar con «-=» delante.
  const touched = (scope, keys) => Object.keys(changes?.flags?.[scope] ?? {}).some(k => keys.includes(k.replace(/^-=/, "")));
  return changes?.system?.attributes?.exhaustion !== undefined || touched(MODULE_ID, ["travelAs", "hud", "needs"]) || touched(AA, ["hamundActive"]) || "img" in (changes ?? {}) || "name" in (changes ?? {});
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
  Hooks.on(`${MODULE_ID}.journeyChanged`, rerender);
  Hooks.on("updateActor", (actor, changes) => { if (relevantActor(actor, changes)) rerender(); });
  for (const h of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) Hooks.on(h, (effect) => { if (memberEffect(effect)) rerender(); });
}
