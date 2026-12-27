/**
 * Orquestador del día: amanecer (clima, orientación, distancia), viaje con la brújula y encuentros,
 * y «Final del viaje del día». Solo lo ejecuta el DM.
 */
import { giantsDawn, iceWall } from "./giants.mjs";
import { driers } from "./preserve.mjs";
import { encounterName } from "./encounter-names.mjs";
import { ACTIVITIES, MARCH_KEYS, activityDC, campContext, marchActivities, marchAvailable } from "./camp.mjs";
import { participates } from "./needs.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { checkEncounter, drawEncounter, encounterCard } from "./encounters.mjs";
import { dirLabel, distanceToday, rollNavigation, secretSkillRoll, stepParty } from "./navigation.mjs";
import { getRules, getSetting, isMeatgrinder, isPublic, readRules } from "./settings.mjs";
import { emit } from "./socket.mjs";
import { exclusive, getState, knownGround, log, resetDay, updateState } from "./state.mjs";
import { getDay, hexKey, members, moveTokenTo, partyOffset, setDay, setSky, setTravelFlags, travelFlags } from "./toa.mjs";
import { activePotions, potionSpec } from "./data/potions.mjs";
import { decayGearOnDawn } from "./data/shelter-gear.mjs";
import { cleanGrime } from "./gear-grime.mjs";
import { restHTML, restLines, restSnap } from "./rest-report.mjs";
import { fullRest } from "./rest-guard.mjs";
import { hunters } from "./camp.mjs";
import { secretRoll } from "./dice.mjs";
import { writeDayPage } from "./diary.mjs";
import { effectLines, weatherLabel, weatherReadAloud } from "./weather.mjs";
import { applyWeatherShift, weatherCardButtons, weatherForToday } from "./weather-day.mjs";
import { sceneHelp, useHelp } from "./gear-help.mjs";
import { SLOG_DC, weatherDistance, weatherMods } from "./data/weather-events.mjs";
import { wetBlackpowderParty } from "./compat.mjs";
import { remindWounds } from "./hg-bridge.mjs";
import { currentZone } from "./zones.mjs";
import { announceSeason, currentSeason } from "./seasons.mjs";
import { SCARS } from "./data/scars.mjs";
import { fadeScars, markScars, scarAt } from "./scars.mjs";
import { scarHere } from "./trip-mods.mjs";
import { currentGuide, guideCue, guideName, guideNumber, guideNumberParts, guideTurn, navigatorOf, remarkFor, remarkHTML, settleBond } from "./guides.mjs";
import { lullTonight, wallTonight } from "./guide-favors.mjs";
import { moraleDie, moraleLabel, moraleValue, reasonsText, settleMorale } from "./morale.mjs";
import { hasFlaw, moveLine, temperMorning } from "./temper.mjs";
import { campHere, campNumber, returnToCamp, sleptAtCamp } from "./named-camps.mjs";
import { announcePlaces, checkArrival, drawTrail, fadeTrails } from "./route.mjs";
import { pickText } from "./data/texts.mjs";
import { canLongRest, startOfDaySalve } from "./repellent.mjs";
import { resolvePendingSaves } from "./saves.mjs";
import { recordDay, statsFromState, writeSummaryPage } from "./summary.mjs";

import { expDialog } from "./ui.mjs";
import { calendarOn, dawnAdvanceSeconds, settleCalendar, syncCalendariaWeather, withCalendarGuard } from "./days.mjs";
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const requireGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };
const actorById = navigatorOf;
const hexHere = () => { const off = partyOffset(); return off ? hexKey(off) : null; };

/** Rol de marcha de un miembro (por defecto vigila, salvo el orientador). «Rastrea» ya no existe: se lee como «Nada». */
export function roleOf(actor, plan) {
  if (!actor) return null;
  if (!participates(actor)) return "none";
  if (actor.id === plan.navigatorId) return "navigate";
  const role = plan.roles?.[actor.id] ?? "watch";
  return role === "track" ? "none" : role;
}

/** Roles de la marcha. Vigilar y Nada pueden tenerlos varios; los demás, una persona cada uno. */
export const ROLES = Object.freeze(["watch", "help", "map", "forage", "forageFeed", "hunt", "findWater", "explore", "herbs", "none"]);
export const UNIQUE_ROLES = Object.freeze(["help", "map", "forage", "forageFeed", "hunt", "findWater", "explore", "herbs"]);
export const isAssistRole = (r) => String(r ?? "").startsWith("assist:");
export const assistTargetOf = (r) => (isAssistRole(r) ? String(r).slice(7) : null);

/** Habilidad relevante y fórmula de ayuda escalable para una actividad de recogida. */
export function assistFormula(actor, activityKey, rules = getRules()) {
  const act = ACTIVITIES[activityKey];
  if (!actor || !act?.skill) return null;
  let skill = act.skill;
  if (skill === "best") {
    const prc = Number(actor.system?.skills?.prc?.total) || 0;
    const inv = Number(actor.system?.skills?.inv?.total) || 0;
    skill = inv > prc ? "inv" : "prc";
  }
  const sk = actor.system?.skills?.[skill] ?? {};
  const total = Number(sk.total) || 0;
  const mod = Number(actor.system?.abilities?.[sk.ability ?? (skill === "inv" ? "int" : "wis")]?.mod) || 0;
  const isProf = Number(sk.value) >= 1;
  const prof = isProf ? (Number(actor.system?.attributes?.prof) || 0) : 0;
  const mode = rules.marchAssistMode ?? "total";
  let formula = "";
  if (mode === "fixed") formula = "1d6";
  else if (mode === "legacy") formula = prof ? `1d6 + ${prof}` : "1d6";
  else if (mode === "profMod") {
    if (isProf) formula = mod >= 5 ? "1d10" : mod >= 4 ? "1d8" : mod >= 3 ? "1d6" : mod >= 2 ? "1d4" : "";
  } else {
    formula = total >= 8 ? "1d10" : total >= 6 ? "1d8" : total >= 4 ? "1d6" : total >= 2 ? "1d4" : "";
  }
  return { actor, targetKey: activityKey, skill, formula, total, mod, isProf };
}

/** Ayudante de día asignado a una actividad concreta, si existe y aporta dado. */
export function marchHelperFor(targetKey, plan, rules = getRules()) {
  if (rules.extras?.marchAssist === false) return null;
  const helper = members().find(a => roleOf(a, plan) === `assist:${targetKey}`);
  // «Huraño» (moral individual) no ayuda a nadie.
  if (!helper || hasFlaw(helper, "aloof")) return null;
  const info = assistFormula(helper, targetKey, rules);
  return info?.formula ? info : null;
}

/** Qué actividad de día está ayudando este personaje, o null. */
export const marchAssistKeyOf = (state, actorId) => {
  const actor = game.actors.get(actorId);
  if (!actor) return null;
  const r = roleOf(actor, state?.plan ?? {});
  const t = assistTargetOf(r);
  return t && marchAvailable(campContext(state)).includes(t) ? t : null;
};

/** Roles que se pueden elegir hoy (según las reglas añadidas, el ritmo y los módulos). */
export function rolesToday(state = getState(), rules = getRules()) {
  const march = marchAvailable({ ...campContext(state), rules });
  const base = ROLES.filter(r => (r === "help" ? rules.extras?.navHelp !== false : MARCH_KEYS.includes(r) ? march.includes(r) : true));
  if (rules.extras?.marchAssist === false) return base;
  const assists = march.map(k => `assist:${k}`);
  const noneIdx = base.indexOf("none");
  return noneIdx >= 0 ? [...base.slice(0, noneIdx), ...assists, ...base.slice(noneIdx)] : [...base, ...assists];
}

/** Quién tiene ya ese rol (si es de una persona), sin contar a `exceptId`. */
export function takenBy(plan, role, exceptId = null) {
  if (!UNIQUE_ROLES.includes(role) && !isAssistRole(role)) return null;
  return members().find(a => a.id !== exceptId && roleOf(a, plan) === role) ?? null;
}

/** `<option>` de los roles de un miembro: los de hoy; los de una persona que ya tiene otro, desactivados con su nombre. */
export function roleOptionsHTML(actor, plan, current, state = getState()) {
  return rolesToday(state).map(r => {
    const t = assistTargetOf(r);
    const other = takenBy(plan, r, actor.id);
    if (t) {
      const leader = takenBy(plan, t, actor.id);
      const disabled = !leader || !!other;
      const baseLabel = loc("Role.assist", { what: loc(`Role.${t}`) });
      const suffix = other ? ` (${other.name})` : (!leader ? ` (${loc("March.NoLeader")})` : "");
      return `<option value="${r}"${r === current ? " selected" : ""}${disabled ? " disabled" : ""}>${esc(baseLabel + suffix)}</option>`;
    }
    const label = loc(`Role.${r}`) + (other ? ` (${other.name})` : "");
    return `<option value="${r}"${r === current ? " selected" : ""}${other ? " disabled" : ""}>${esc(label)}</option>`;
  }).join("");
}

/** Qué supone un rol para ese personaje (tirada, CD, desventaja, bonificador…). */
export function describeRole(actor, role, state = getState()) {
  const ctx = campContext(state);
  if (MARCH_KEYS.includes(role)) {
    const dc = activityDC(role, ctx);
    const skill = ACTIVITIES[role]?.skill === "best" ? "prcInv" : (ACTIVITIES[role]?.skill ?? "sur");
    const helper = marchHelperFor(role, state.plan, ctx.rules);
    const helpTxt = helper ? ` · +${helper.formula} (${helper.actor.name})` : "";
    return dc ? `${loc(`Skill.${skill}`)} ${(globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD"} ${dc.dc} · ${loc(ctx.travelled ? "Camp.MarchHow.dis" : "Camp.MarchHow.freeShort")}${helpTxt}` : "";
  }
  if (isAssistRole(role)) {
    const t = assistTargetOf(role);
    const leader = takenBy(state.plan, t, actor.id);
    const info = assistFormula(actor, t, ctx.rules);
    if (!leader) return loc("March.AssistNoLeader");
    if (!info?.formula) return loc("March.AssistTooLow");
    return loc("March.AssistHint", { name: leader.name, formula: info.formula });
  }
  if (role === "help") {
    const info = navHelpFormula(actor, getRules());
    return loc("March.HelpHint", { formula: info.formula || "—" });
  }
  if (role === "watch") return loc("March.WatchHint", { n: Number(actor.system?.skills?.prc?.passive) || 10 });
  if (role === "map") {
    return loc("March.MapHint", { n: cartographerActorBonus(actor, getRules()) });
  }
  return "";
}

/**
 * Lo que baja hoy la CD de orientación el cartógrafo (regla añadida «cartographer»): el modificador de las reglas
 * (−2), y además su bonificador de competencia si es competente en Supervivencia. 0 si nadie cartografía.
 */
export function cartographerActorBonus(c, rules = getRules()) {
  if (!c) return 0;
  const surVal = Number(c.system?.skills?.sur?.value) || 0;
  const baseProf = Number(c.system?.attributes?.prof) || 0;
  const surProf = surVal >= 2 ? baseProf * 2 : surVal >= 1 ? baseProf : 0;
  const hasCartTool = (Number(c.system?.tools?.cart?.value) || 0) >= 1
    || (c.items ?? []).some(i => i.type === "tool" && /(cartograph|cart[oó]graf)/i.test(i.name ?? "") && (Number(i.system?.proficient) || 0) >= 1);
  return (Number(rules.mods?.cartographer) || 0) - surProf - (hasCartTool ? 1 : 0);
}

export function cartographerMod(plan, rules = getRules()) {
  if (rules.extras?.cartographer === false) return 0;
  const c = members().find(a => roleOf(a, plan) === "map");
  return c ? cartographerActorBonus(c, rules) : 0;
}

/** El DM (o el socket de la ventana de la marcha) fija el rol de un miembro. */
export async function setRole(actorId, role) {
  requireGM();
  const s = getState();
  if (s.phase !== PHASE.IDLE || s.dawnStep > 0) throw new Error(loc("Errors.dayRunning"));
  const actor = game.actors.get(actorId);
  if (!actor) throw new Error(loc("Errors.noActor"));
  if (!participates(actor)) throw new Error(loc("Errors.notParticipating"));
  if (!rolesToday(s).includes(role)) throw new Error(loc("Errors.roleUnavailable"));
  const other = takenBy(s.plan, role, actorId);
  if (other) throw new Error(loc("Errors.roleTaken", { name: other.name }));
  const assistT = assistTargetOf(role);
  if (assistT && !takenBy(s.plan, assistT, actorId)) throw new Error(loc("Errors.assistNoLeader"));
  await updateState({ plan: { roles: { [actorId]: role } } });
  return role;
}

/** Fórmula de ayuda al orientador (Supervivencia), alineada con `rules.marchAssistMode`. */
export function navHelpFormula(actor, rules = getRules()) {
  const sk = actor?.system?.skills?.sur ?? {};
  const total = Number(sk.total) || 0;
  const mod = Number(actor?.system?.abilities?.[sk.ability ?? "wis"]?.mod) || 0;
  const isProf = Number(sk.value) >= 1;
  const prof = isProf ? (Number(actor?.system?.attributes?.prof) || 0) : 0;
  const mode = rules?.marchAssistMode ?? "total";
  let formula = "";
  let score = 0;
  if (mode === "fixed") { formula = "1d6"; score = 6; }
  else if (mode === "legacy") { formula = prof ? `1d6 + ${prof}` : "1d6"; score = 6 + prof * 2; }
  else if (mode === "profMod") {
    if (isProf) {
      if (mod >= 5) { formula = "1d10"; score = 10; }
      else if (mod >= 4) { formula = "1d8"; score = 8; }
      else if (mod >= 3) { formula = "1d6"; score = 6; }
      else if (mod >= 2) { formula = "1d4"; score = 4; }
    }
  } else {
    if (total >= 8) { formula = "1d10"; score = 10; }
    else if (total >= 6) { formula = "1d8"; score = 8; }
    else if (total >= 4) { formula = "1d6"; score = 6; }
    else if (total >= 2) { formula = "1d4"; score = 4; }
  }
  return { formula, prof, total, mod, isProf, score };
}

/**
 * Quién ayuda al orientador (regla añadida «navHelp»): rol único (sólo una persona puede tomarlo).
 * Usa el mismo modo escalable (`rules.marchAssistMode`) que las ayudas de marcha y campamento.
 * @returns {{actor: Actor, prof: number, formula: string}|null}
 */
export function navHelper(plan, rules = getRules()) {
  if (rules.extras?.navHelp === false) return null;
  const helpers = members().filter(a => roleOf(a, plan) === "help" && !hasFlaw(a, "aloof"));
  if (!helpers.length) return null;
  const scored = helpers.map(a => ({ actor: a, ...navHelpFormula(a, rules) })).filter(x => x.formula);
  if (!scored.length) return null;
  const best = scored.reduce((b, x) => (x.score > b.score ? x : b));
  return { actor: best.actor, prof: best.prof, formula: best.formula };
}

/** Vigías con su Percepción pasiva. */
function watcherEntry(a, state = getState()) {
  const spec = potionSpec(activePotions(state, a.id).watcher?.key);
  const base = Number(a.system?.skills?.prc?.passive) || 10;
  return {
    id: a.id,
    name: a.name,
    passive: base + (spec?.passive ?? 0),
    noPenalty: !!spec?.noPenalty,
    noSurprise: !!spec?.noSurprise
  };
}

/** Lo que suma o quita a los vigías en ese momento: el clima, el guía, la atalaya del campamento y el ánimo. O null. */
export function weatherWatch(s, slot) {
  const w = s?.weather ?? {}, m = weatherMods(w, getRules()), night = slot === "night", field = night ? "watchNight" : "watchDay";
  const parts = [
    [m[field], w.event ? loc(`Weather.Event.${w.event}`) : w.season ? loc(`Season.${w.season}.Name`) : ""],
    ...guideNumberParts(field).map(p => [p.value, p.label]),
    [night ? campNumber("watchNight") : 0, loc("Upgrade.tower.Name")],
    [night && moraleValue() <= -3 ? -2 : 0, moraleLabel()]
  ].filter(([n]) => n);
  const n = parts.reduce((sum, [v]) => sum + v, 0);
  return n ? { n, label: parts.map(([, l]) => l).filter(Boolean).join(", ") } : null;
}

export function watchers(plan, state = getState()) {
  return members().filter(a => roleOf(a, plan) === "watch").map(a => watcherEntry(a, state));
}

/* -------------------------------------------- */
/*  Amanecer                                    */
/* -------------------------------------------- */

const DAWN_STEPS = ["weather", "navigation", "distance"];

/** Empieza el día. En modo automático encadena clima, orientación y distancia. */
export function startDay() { return exclusive(startDayImpl); }

async function startDayImpl() {
  requireGM();
  const s = getState();
  if (s.phase !== PHASE.IDLE || s.dawnStep > 0) throw new Error(loc("Errors.dayRunning"));
  // Las salvaciones del amanecer que quedaron tiradas y sin resolver se resuelven ya.
  await resolvePendingSaves();
  const zone = currentZone();
  if (!zone) throw new Error(loc("Errors.noParty"));
  if (!s.inPlace && zone.zone !== "ocean" && !actorById(s.plan.navigatorId)) throw new Error(loc("Errors.noNavigator"));
  // Ungüento repelente para el día que empieza (si el DM cierra la ventana, el día no empieza).
  if (await startOfDaySalve() === null) {
    if (s.inPlace) await updateState({ inPlace: false });
    ui.notifications?.info(loc("Repel.salve.Cancelled"));
    return getState();
  }
  for (const step of BEFORE_DAY) await step(s);
  await updateState({ startZone: zone.zone, startKey: zone.key, startGround: s.ground ?? null, dayStartedAt: getDay(), dawnStep: 0 });
  await log("dawn", loc("Log.dawn", { day: getDay(), zone: loc(`Zone.${zone.zone}`) }));
  return advance(getSetting("mode") !== "step");
}

/** Día sin viajar (tormenta, descanso, explorar un lugar). */
export function dayInPlace() { return exclusive(dayInPlaceImpl); }

async function dayInPlaceImpl() {
  requireGM();
  const s = getState();
  if (s.phase === PHASE.IDLE && s.dawnStep === 0) {
    await updateState({ inPlace: true });
    return startDayImpl();
  }
  if (s.hexes?.moved > 0) throw new Error(loc("Errors.alreadyMoved"));
  // Si ya se tiró la orientación, quedarse deshace el «perdidos» que hubiera puesto: no han salido.
  if (s.nav) await setTravelFlags({ lost: !!s.nav.wasLost });
  await updateState({ inPlace: true, stopped: null, nav: null, dawnStep: DAWN_STEPS.length, phase: PHASE.TRAVEL, hexes: { allowed: 0, moved: 0 } });
  emit("openMarch", {}, "all");
  Hooks.callAll(`${MODULE_ID}.openMarch`);
  return log("inPlace", loc("Log.inPlace"));
}

async function advance(all) {
  for (;;) {
    const s = getState();
    if (s.stopped || s.dawnStep >= DAWN_STEPS.length) return getState();
    const name = DAWN_STEPS[s.dawnStep];
    try { await runDawnStep(name); }
    catch (err) {
      console.error(`${MODULE_ID} | amanecer, paso «${name}»`, err);
      throw new Error(loc("Errors.dawnStep", { step: loc(`Panel.DawnStep.${name}`), error: err.message }));
    }
    if (!all) return getState();
  }
}

async function runDawnStep(step) {
  const s = getState();
  if (step === "weather") {
    const rules = getRules();
    // El clima pronosticado anoche (si es de hoy y de esta zona) o uno nuevo.
    await announceSeason();
    const w = await weatherForToday({ zone: s.startZone, rules, history: s.weatherHistory ?? [], season: currentSeason() });
    await fadeScars();
    await fadeTrails().catch(err => console.warn(`${MODULE_ID} | rastro`, err));
    await setSky(w.sky); await syncCalendariaWeather(w);
    await postWeatherCard(w);
    // El suceso de hoy deja huella en el mapa; el guía, al DJ, lo que trama.
    if (rules.extras?.weatherEffects !== false) await markScars(w.event, s.startKey);
    await guideCue();
    await giantsDawn(getDay(), w).catch(err => console.warn(`${MODULE_ID} | gigantes`, err));
    await log("weather", loc("Log.weather", { weather: weatherLabel(w) }));
    if ((w.sky === "heavy" || w.sky === "storm") && rules.extras?.aaWetPowder !== false) {
      const wetN = await wetBlackpowderParty(members());
      if (wetN > 0) await log("weather", loc("Log.aaWet", { n: wetN }));
    }
    const dried = w.sky === "clear" ? await cleanGrime(members(), ["soaked"]) : [];
    if (dried.length) await log("weather", loc("Weather.Grime.DriedSun", { names: dried.join(", ") }));
    const decayed = await decayGearOnDawn(members(), { sky: w.sky, event: w.event });
    if (decayed.length) {
      const txt = decayed.map(d => `${d.actorName}: ${d.itemName} (${d.broken ? loc("Log.gearBroken") : loc("Log.gearLeft", { n: d.left })})`).join(" · ");
      await log("weather", loc("Log.gearDecay", { list: txt }));
      ui.notifications?.warn?.(loc("Log.gearDecay", { list: txt }));
    }
    await updateState({ weather: w, dawnStep: 1, stopped: w.sky === "storm" && !s.inPlace ? "storm" : null });
    return;
  }
  if (step === "navigation") {
    if (s.inPlace) return updateState({ dawnStep: 2 });
    const nav = await navigate(s);
    return updateState({ nav, dawnStep: 2 });
  }
  if (step === "distance") {
    let allowed = 0, roll = null;
    if (!s.inPlace) {
      const means = s.stormGo && s.plan.means === "canoe" ? "foot" : s.plan.means;
      ({ hexes: allowed, roll } = await distanceToday({ pace: s.plan.pace, means, zone: s.startZone }));
      allowed = await weatherOnDistance(s, allowed, means);
      // Cada tantos días, el guía conoce un atajo (su rama).
      if (guideTurn("stride")) { allowed += 1; await log("guide", loc("Guides.Stride", { name: guideName(currentGuide().key) })); ui.notifications?.info?.(loc("Guides.Stride", { name: guideName(currentGuide().key) })); }
    }
    // La carta de hoy de Trece puede dar o quitar un hexágono.
    const extra = s.inPlace ? 0 : guideNumber("hexes");
    if (extra) { allowed = Math.max(0, allowed + extra); await log("guide", loc(extra > 0 ? "Tarot.HexUp" : "Tarot.HexDown", { why: guideNumberParts("hexes").map(x => x.label).join(", "), n: Math.abs(extra) })); }
    await updateState({ hexes: { allowed, moved: 0, path: [s.startKey].filter(Boolean) }, phase: PHASE.TRAVEL, dawnStep: 3 });
    emit("openMarch", {}, "all");
    Hooks.callAll(`${MODULE_ID}.openMarch`);
    return log("distance", loc("Log.distance", { n: allowed }) + (roll ? ` (1d4: ${roll})` : ""));
  }
}

/**
 * Clima vivo en la distancia del día: barro (monzón, crecida, corrimiento) a pie — Supervivencia del orientador o −1
 * hex — y crecida en canoa (+1). Saca una tarjeta con lo que pasó.
 */
async function weatherOnDistance(s, hexes, means) {
  const mods = weatherMods(s.weather ?? {}, getRules());
  // Lo que ganaron o perdieron en una escena del clima antes de salir (la manada, la niebla…).
  hexes = Math.max(0, hexes + (Number(s.weather?.hexMod) || 0));
  if (!mods.slog && !(mods.canoeHex && means === "canoe")) return hexes;
  const dc = SLOG_DC + (isMeatgrinder() ? 2 : 0);
  const navigator = actorById(s.plan.navigatorId);
  const needsRoll = means !== "canoe" && mods.slog && hexes > 0;
  const help = needsRoll && navigator ? sceneHelp("slog", navigator).adv : null;
  const total = needsRoll && navigator ? (await secretSkillRoll(navigator, "sur", { advantage: !!help })).total : null;
  const r = weatherDistance(hexes, { means, mods, total, dc });
  if (!r.slog && !r.current) return r.hexes;
  const event = s.weather.event ? loc(`Weather.Event.${s.weather.event}`) : loc(`Season.${s.weather.season}.Name`);
  const text = r.current ? loc(r.current > 0 ? "Weather.Slog.Current" : "Weather.Slog.Low", { event, n: r.hexes })
    : r.slog.ok ? loc("Weather.Slog.Ok", { event, name: navigator?.name ?? "—", total: r.slog.total, dc })
      : loc(navigator ? "Weather.Slog.Fail" : "Weather.Slog.NoNavigator", { event, name: navigator?.name ?? "—", total: r.slog.total ?? "—", dc, n: r.hexes });
  const helped = await useHelp(help);
  await postCard(card({ icon: r.current ? "fa-solid fa-water" : "fa-solid fa-shoe-prints", kind: "weather", tone: (r.slog && !r.slog.ok) || r.current < 0 ? "bad" : "good",
    title: loc("Weather.Slog.Title"), subtitle: event, body: `<p>${esc(text)}</p>${helped ? `<p>${esc(helped)}</p>` : ""}` }), { gmOnly: !isPublic("weather") });
  await log("weather", text);
  return r.hexes;
}

async function navigate(s) {
  const navigator = actorById(s.plan.navigatorId);
  if (!navigator) throw new Error(loc("Errors.noNavigator"));
  const before = travelFlags().lost;
  const curHex = hexHere();
  const revisitAdv = knownGround(s, curHex) && readRules().extras?.cartographer !== false;
  const expPot = potionSpec(activePotions(s, navigator.id).explorer?.key);
  const r = await rollNavigation({
    navigator, zone: s.startZone, pace: s.plan.pace, weather: s.weather ?? {},
    cartographer: cartographerMod(s.plan), secret: getSetting("navRoll") !== "player" || !!navigator.stand, help: navHelper(s.plan),
    explorerPotion: expPot, revisitAdv, mood: moraleDie()
  });
  const nav = { dc: r.dc, total: r.total, success: r.success, disadvantage: r.disadvantage, parts: r.parts, navigator: navigator.name, wasLost: before, help: r.help ?? null, potion: r.potion ?? null, mood: r.mood ?? null };
  await postNavCard(nav);
  await log("nav", loc(r.success ? "Log.navOk" : "Log.navLost", { dc: r.dc ?? "—", total: r.total ?? "—" }));
  return nav;
}

/** Decide qué hacer con la tormenta tropical. */
export function decideStorm(choice) { return exclusive(() => decideStormImpl(choice)); }

async function decideStormImpl(choice) {
  requireGM();
  if (getState().stopped !== "storm") throw new Error(loc("Errors.noStorm"));
  if (choice === "shelter") {
    await updateState({ stopped: null });
    await log("storm", loc("Log.shelter"));
    return dayInPlaceImpl();
  }
  await updateState({ stopped: null, stormGo: true });
  await log("storm", loc("Log.stormGo"));
  Hooks.callAll(`${MODULE_ID}.stormGo`);
  return advance(true);
}

/** Sigue tras una pausa (encuentro) o da el siguiente paso en modo paso a paso. */
export function continueDay() { return exclusive(continueDayImpl); }

async function continueDayImpl() {
  requireGM();
  const s = getState();
  if (s.stopped === "storm") throw new Error(loc("Errors.decideStorm"));
  if (s.stopped) { await updateState({ stopped: null }); return getState(); }
  // En modo automático, «Seguir» termina todo el amanecer (si algo lo cortó, no se queda paso a paso).
  if (s.phase === PHASE.IDLE && s.dawnStep > 0) return advance(getSetting("mode") !== "step");
  return getState();
}

/* -------------------------------------------- */
/*  Viaje                                       */
/* -------------------------------------------- */

const checked = (s, slot) => s.encounters.some(e => e.slot === slot && !e.manual);

/** Avanza un hexágono en la dirección elegida (0–5). */
export function step(dir) { return exclusive(() => stepCore(dir)); }

/** Lo mismo sin el bloqueo (para «Avanzar por la ruta», que ya lo tiene). */
export async function stepCore(dir) {
  requireGM();
  const s = getState();
  if (s.phase !== PHASE.TRAVEL || s.stopped) throw new Error(loc("Errors.notTraveling"));
  if (s.hexes.moved >= s.hexes.allowed) throw new Error(loc("Errors.noHexesLeft"));
  const lost = travelFlags().lost;
  const means = s.stormGo && s.plan.means === "canoe" ? "foot" : s.plan.means;
  const r = await stepParty(dir, { lost, means });
  if (r.blocked) {
    await log("blocked", loc(`Log.blocked.${r.blocked}`, { dir: dirLabel(r.actual) }));
    return r;
  }
  const moved = s.hexes.moved + 1;
  const visited = new Set(s.visitedHexes ?? []), known = visited.has(r.key); visited.add(r.key);
  // Anegado o cortado: a pie, cruzarlo se lleva otro hexágono de los de hoy.
  const scar = scarAt(r.key), slow = means !== "canoe" && scar && scar.from < getDay() && SCARS[scar.kind].slow && s.hexes.allowed > moved;
  await updateState({ hexes: { moved, allowed: s.hexes.allowed - (slow ? 1 : 0), path: [...(s.hexes.path ?? []), r.key] }, visitedHexes: [...visited], ground: { key: r.key, known } });
  const zone = loc(`Zone.${r.zone}`);
  await log("move", lost
    ? loc("Log.moveLost", { intended: dirLabel(dir), actual: dirLabel(r.actual), zone })
    : loc("Log.move", { dir: dirLabel(dir), zone }));
  if (slow) {
    const text = loc("Scar.Slow", { what: loc(`Scar.${scar.kind}.Name`) });
    await log("move", text);
    ui.notifications?.info?.(text);
  }
  await announcePlaces(r.key);
  if (moved === 1 && !checked(getState(), "morning")) await runCheck("morning");
  else if (moved === getState().hexes.allowed && !checked(getState(), "afternoon")) await runCheck("afternoon");
  await checkArrival();
  return r;
}

/** Deshace el último hexágono: el token vuelve atrás (las tiradas hechas se quedan). */
export function undoStep() { return exclusive(undoStepImpl); }

async function undoStepImpl() {
  requireGM();
  const s = getState();
  const path = s.hexes?.path ?? [];
  if (s.phase !== PHASE.TRAVEL || !(s.hexes?.moved > 0) || path.length < 2) throw new Error(loc("Errors.noUndo"));
  const prev = path[path.length - 2];
  const [i, j] = prev.split("-").map(Number);
  await moveTokenTo({ i, j });
  await updateState({ hexes: { moved: s.hexes.moved - 1, path: path.slice(0, -1) }, ground: path.length === 2 ? s.startGround ?? null : { key: prev, known: true } });
  await log("move", loc("Log.undoStep", { key: prev }));
  return prev;
}

/** Lo que el guía, los legados y el sitio cambian en el d20 de un encuentro (el DJ lo ve en la tarjeta). */
export function nightOrDay(slot, threat = null) {
  const dead = threat ? guideNumber("undead") : 0;
  if (slot !== "night") return guideNumber("day") + dead;
  return guideNumber("night") + dead + (threat === "greater" ? guideNumber("greaterNight") : 0) + campNumber("night") + wallTonight() + lullTonight() + iceWall();
}

/** Comprueba un encuentro y, si lo hay, para el día y avisa al DM. De noche, sortea el turno de guardia. */
export async function runCheck(slot, { noise = 0, gmOnly = false } = {}) {
  const s = getState();
  const zone = currentZone();
  const stealth = slot !== "night" && !!s.camp?.marchStealth;
  const alarm = slot === "night" && !!s.camp?.campWard?.alarm;
  const tinyHut = slot === "night" && !!s.camp?.campWard?.tinyHut;
  const c = await checkEncounter(slot, { zone: zone?.zone, threat: zone?.threat, omu: s.omu, hadEncounter: s.encounters.some(e => e.hit && e.countsAsEncounter !== false), noise, stealth, extra: nightOrDay(slot, zone?.threat), event: s.weather?.event ?? null });
  const entry = { slot, roll: c.roll, target: c.target, hit: c.hit, draw: c.draw, zone: zone?.zone ?? null };
  let watch = watchers(s.plan, s), shiftNote = "";
  if (slot === "night" && c.hit) {
    entry.shift = (await secretRoll("1d3", { theme: "danger" })).total - 1;
    const ids = s.camp?.watches?.[entry.shift] ?? [];
    watch = ids.map(id => game.actors.get(id)).filter(Boolean).map(a => watcherEntry(a, s));
    shiftNote = loc("Enc.Shift", { n: entry.shift + 1, names: watch.map(w => w.name).join(", ") || loc("Enc.NoWatch") });
  }
  const index = s.encounters.length;
  await updateState({ encounters: [...s.encounters, entry], stopped: c.hit ? "encounter" : s.stopped });
  await log("encounter", c.hit ? loc("Log.encounter", { slot: loc(`Enc.Slot.${slot}`), name: encounterName(c.draw?.name) }) : loc("Log.noEncounter", { slot: loc(`Enc.Slot.${slot}`), roll: c.roll, target: c.target }));
  if (c.hit) {
    const html = encounterCard({ ...c, zone: zone?.zone }, { watchers: watch, fogMorning: !!s.weather?.fog, fast: s.plan.pace === "fast" && slot !== "night", note: shiftNote, stealth, alarm, tinyHut, weatherWatch: weatherWatch(s, slot) });
    await postCard(html, { gmOnly: gmOnly || !isPublic("encounter"), flags: { kind: "encounter", index } });
    Hooks.callAll(`${MODULE_ID}.encounter`, entry, index);
  }
  return entry;
}

/** Apunta que ese encuentro lo rodearon (a algunos guías les importa). */
export async function markAvoided(index) {
  const list = getState().encounters ?? [];
  if (!list[index]) return false;
  await updateState({ encounters: list.map((e, i) => (i === index ? { ...e, avoided: true } : e)) });
  return true;
}

/** Lanza un encuentro manual o filtrado (funciona en cualquier fase, incluso antes de empezar el día). */
export function launchManualEncounter(opts = {}) { return exclusive(() => launchManualEncounterImpl(opts)); }

/** Lo mismo, desde dentro de otra acción del día (la que lanza los gigantes al amanecer). */
export const launchEncounterNow = (opts) => launchManualEncounterImpl(opts);

async function launchManualEncounterImpl({ zone = null, threat = null, slot = "morning", category = "all", resultId = null, draw: given = null, pauseTrip = false, gmOnly = true } = {}) {
  requireGM();
  const s = getState();
  const curZone = currentZone();
  const useZone = zone ?? curZone?.zone ?? "jungle";
  const useThreat = threat !== undefined ? threat : (curZone?.threat ?? null);
  const stealth = slot !== "night" && !!s.camp?.marchStealth;
  const alarm = slot === "night" && !!s.camp?.campWard?.alarm;
  const tinyHut = slot === "night" && !!s.camp?.campWard?.tinyHut;
  const draw = given ?? await drawEncounter(useZone, useThreat, { category, resultId });
  const entry = { slot, roll: null, target: null, hit: true, manual: true, countsAsEncounter: !!pauseTrip, gmOnly: !!gmOnly, category, draw, zone: useZone, threat: useThreat };
  let watch = watchers(s.plan, s), shiftNote = "";
  if (slot === "night") {
    const shift = (await secretRoll("1d3", { theme: "danger" })).total - 1;
    const ids = s.camp?.watches?.[shift] ?? [];
    if (ids.length) {
      entry.shift = shift;
      watch = ids.map(id => game.actors.get(id)).filter(Boolean).map(a => watcherEntry(a, s));
      shiftNote = loc("Enc.Shift", { n: shift + 1, names: watch.map(w => w.name).join(", ") || loc("Enc.NoWatch") });
    }
  }
  const index = s.encounters.length;
  const patch = { encounters: [...s.encounters, entry] };
  if (pauseTrip && s.phase !== PHASE.IDLE) patch.stopped = "encounter";
  await updateState(patch);
  await log("encounter", loc("Log.encounterManual", { slot: loc(`Enc.Slot.${slot}`), name: encounterName(draw?.name) }));
  const html = encounterCard(entry, {
    watchers: watch,
    fogMorning: !!s.weather?.fog,
    fast: s.plan.pace === "fast" && slot !== "night",
    note: shiftNote,
    stealth,
    alarm,
    tinyHut,
    weatherWatch: weatherWatch(s, slot)
  });
  await postCard(html, { gmOnly: !isPublic("encounter"), flags: { kind: "encounter", index } });
  Hooks.callAll(`${MODULE_ID}.encounter`, entry, index);
  return entry;
}

/** Vuelve a tirar en la tabla el encuentro `index`. */
export function rerollEncounter(index) { return exclusive(() => rerollEncounterImpl(index)); }

async function rerollEncounterImpl(index) {
  requireGM();
  const s = getState(), e = s.encounters[index];
  if (!e?.hit) return null;
  const zone = currentZone();
  const useZone = e.zone ?? zone?.zone;
  const useThreat = e.threat !== undefined ? e.threat : zone?.threat;
  const draw = await drawEncounter(useZone, useThreat, { category: e.category ?? "all" });
  const encounters = s.encounters.map((x, i) => (i === index ? { ...x, draw } : x));
  await updateState({ encounters });
  const html = encounterCard({ ...e, draw, zone: useZone }, { watchers: watchers(s.plan, s), fogMorning: !!s.weather?.fog, fast: s.plan.pace === "fast" && e.slot !== "night", stealth: e.slot !== "night" && !!s.camp?.marchStealth, alarm: e.slot === "night" && !!s.camp?.campWard?.alarm, tinyHut: e.slot === "night" && !!s.camp?.campWard?.tinyHut, weatherWatch: weatherWatch(s, e.slot) });
  await postCard(html, { gmOnly: !!e.gmOnly || !isPublic("encounter"), flags: { kind: "encounter", index } });
  return draw;
}

/** Llegan a su destino a mitad del día. */
export function arrive() { return exclusive(arriveImpl); }

async function arriveImpl() {
  requireGM();
  const s = getState();
  await updateState({ hexes: { allowed: s.hexes.moved } });
  await log("arrive", loc("Log.arrive"));
  return endTravelImpl();
}

/** «Final del viaje del día»: últimas comprobaciones, tarjeta pública y campamento. */
export function endTravel() { return exclusive(endTravelImpl); }

async function endTravelImpl() {
  requireGM();
  let s = getState();
  if (s.phase !== PHASE.TRAVEL) throw new Error(loc("Errors.notTraveling"));
  if (s.stopped) throw new Error(loc(s.stopped === "storm" ? "Errors.decideStorm" : "Errors.encounterPending"));
  for (const slot of ["morning", "afternoon"]) {
    if (checked(getState(), slot)) continue;
    const e = await runCheck(slot);
    if (e.hit) return { stopped: true };
  }
  s = getState();
  if (!s.inPlace) await drawTrail(s.hexes?.path ?? [], getDay()).catch(err => console.warn(`${MODULE_ID} | rastro`, err));
  await postEndCard(s);
  for (const step of END_DAY_STEPS) await step(getState());
  const curHex = hexHere();
  const visited = new Set(s.visitedHexes ?? []);
  // Si el DJ movió la ficha a mano, se mira aquí si ya habían estado.
  const ground = curHex && s.ground?.key !== curHex ? { key: curHex, known: curHex !== s.startKey && visited.has(curHex) } : s.ground;
  if (curHex) visited.add(curHex);
  const pendingMarch = marchActivities(s).filter(x => !s.camp?.march?.[x.actor.id]);
  if (pendingMarch.length) {
    ui.notifications?.warn(loc("March.PendingWarn", { names: pendingMarch.map(x => x.actor.name).join(", ") }));
  }
  await updateState({ phase: PHASE.CAMP, visitedHexes: [...visited], ground });
  await log("end", loc("Log.end"));
  // Clima vivo: el cambio de tiempo de la tarde llega al acampar (fuego, refugio, recolectores y caza lo usan).
  await applyWeatherShift("afternoon").catch(err => console.warn(`${MODULE_ID} | cambio de tiempo`, err));
  await returnToCamp().catch(err => console.warn(`${MODULE_ID} | volver al campamento`, err));
  await remindWounds(members());
  emit("openCamp", {}, "all");
  Hooks.callAll(`${MODULE_ID}.openCamp`);
  return getState();
}

/* -------------------------------------------- */
/*  Noche y alba                                */
/* -------------------------------------------- */

/** Encuentro nocturno (los cazadores hacen ruido). Se lanza al resolver el campamento. */
export async function runNight() {
  requireGM();
  const s = getState();
  if (s.phase !== PHASE.NIGHT || s.encounters.some(e => e.slot === "night" && !e.manual)) return null;
  const rules = getRules();
  // Cazar hace ruido, y la carne al humo se huele de lejos.
  const noise = rules.extras?.hunterNoise ? (hunters(s) + Math.min(1, driers(s))) * rules.hunterNoise : 0;
  await log("night", loc("Log.night"));
  return runCheck("night", { noise });
}

/** Pasos del alba que añaden otras partes (repelente, enfermedades…). Cada uno recibe el estado y puede ser async. */
export const DAWN_STEPS_EXTRA = [];
/** Pasos del alba tras el descanso largo (golosinas, mantenimiento…). Reciben el estado y `{ rested, byHand }` (`byHand`: el módulo no lleva el descanso, lo hacen ellos por su cuenta). */
export const DAWN_AFTER_REST = [];
/** Pasos al acabar el viaje del día, antes de acampar. */
export const END_DAY_STEPS = [];

/**
 * Pasa al día siguiente: calendario, contador y estado limpio. Lo usan el amanecer y las noches en una posada.
 * Con calendario (dnd5e o Calendaria) avanza el tiempo del mundo un día (86 400 s) y espera un momento por si el gancho
 * updateWorldTime de ToA actualiza el contador; si no, se fija aquí.
 */
export async function turnDay(day = getDay()) {
  const next = day + 1;
  if (calendarOn()) {
    try {
      await withCalendarGuard(async () => {
        await game.time.advance(dawnAdvanceSeconds());
        await settleCalendar(day);
      });
    } catch (err) {
      console.warn(`${MODULE_ID} | calendario`, err);
    }
    if (getDay() !== next) await setDay(next);
  } else {
    await setDay(next);
  }
  await resetDay({ day });
  // Quien se acostó bebido se levanta con resaca: cuenta desde ahora, no desde antes del salto de la noche.
  try { await globalThis.ArmasAmpliadas?.wakeUp?.(members()); } catch (err) { console.warn(`${MODULE_ID} | resaca`, err); }
  return next;
}
/**
 * Lo mismo que hace el amanecer de la selva alrededor del descanso, para una noche en la ciudad: se estropea lo cocinado, se
 * apaga el repelente, mantenimiento de forjados, favores que se acaban, lo que da el guía por la mañana. Los pasos que solo
 * tienen sentido en la selva llevan `jungle`. `passing`: no es la última noche de la tanda.
 */
export async function innBefore() { for (const step of DAWN_STEPS_EXTRA) if (!step.jungle) await step(getState(), { city: true }); }
export async function innAfter({ passing = false } = {}) { for (const step of DAWN_AFTER_REST) await step(getState(), { rested: true, city: true, passing }); }
/** Pasos antes de empezar un día de viaje o parado (cerrar la cuenta de la posada). */
export const BEFORE_DAY = [];

/** Amanecer: pasos extra, descanso largo, día +1, diario y vuelta a empezar. */
export function dawn() { return exclusive(dawnImpl); }

async function dawnImpl() {
  requireGM();
  const s = getState();
  if (s.phase !== PHASE.NIGHT) throw new Error(loc("Errors.notNight"));
  // Lo del campamento que quedó tirado y sin resolver se aplica antes del descanso (cansancio de la noche incluido).
  await resolvePendingSaves();
  const rest = canLongRest(s), slept = restSnap(members());
  for (const step of DAWN_STEPS_EXTRA) await step(s);
  const rested = await longRest({ allowed: rest });
  for (const step of DAWN_AFTER_REST) await step(s, { rested, byHand: rest && getSetting("longRest") === "never" });
  const day = getDay(), newDay = day + 1;
  const home = await sleptAtCamp().catch(() => null), g = currentGuide();
  const mood = await settleMorale(getState(), { rested: rest, home, cheer: guideTurn("cheer", day, g) }).catch(err => { console.warn(`${MODULE_ID} | ánimo`, err); return null; });
  // Lo que el guía vio de ellos ese día.
  await settleBond(getState(), { rested: rest, home, reasons: mood?.reasons ?? [] }).catch(err => console.warn(`${MODULE_ID} | lealtad del guía`, err));
  await writeDayPage(getState(), day);
  try { await recordDay({ ...statsFromState(getState(), day), morale: mood?.value ?? 0, camp: home?.camp?.name ?? null }); await writeSummaryPage(); } catch (err) { console.warn(`${MODULE_ID} | resumen`, err); }
  await turnDay(day);
  await log("dawn", loc("Log.newDay", { day: newDay }));
  await postDawnCard(day, newDay, { noRest: !rest && getSetting("longRest") !== "never", mood, rested: rested ? restLines(slept, members()) : [] });
  await temperMorning(mood?.temper).catch(err => console.warn(`${MODULE_ID} | moral`, err));
  // Nuevo día: cada uno elige qué hace en la marcha.
  emit("openMarch", {}, "all");
  Hooks.callAll(`${MODULE_ID}.openMarch`);
  Hooks.callAll(`${MODULE_ID}.newDay`, newDay);
  return getState();
}

let dawnResting = false;
/** ¿Está descansando el grupo al amanecer? Heridas Graves lo mira para no avisar entonces, sino al acampar. */
export const dawnRest = () => dawnResting;
/** Descanso largo de quienes duermen en una posada, sin tarjetas. Heridas Graves calla sus avisos mientras dura. */
export async function restAtInn(actors) {
  dawnResting = true;
  try {
    for (const actor of actors) {
      try { await fullRest(actor, { dialog: false, chat: false, newDay: true, advanceTime: false }); } catch (err) { console.warn(`${MODULE_ID} | descanso en la posada`, err); }
    }
  } finally { dawnResting = false; }
  Hooks.callAll(`${MODULE_ID}.longRest`);
}
/** Descanso largo de todo el grupo. @returns {Promise<boolean>} si lo hubo. */
async function longRest({ allowed = true } = {}) {
  const mode = getSetting("longRest");
  if (mode === "never") return false;
  // Regla de la casa: sin incienso encendido no hay descanso largo.
  if (!allowed) { await log("rest", loc("Dawn.NoIncenseLog")); return false; }
  if (mode === "ask") {
    const ok = await expDialog("confirm", { title: loc("Dawn.RestTitle"), icon: "fa-solid fa-bed", lead: loc("Dawn.RestAsk"), rejectClose: false });
    if (!ok) return false;
  }
  dawnResting = true;
  for (const actor of members()) {
    try { await fullRest(actor, { dialog: false, chat: true, newDay: true, advanceTime: false }); } catch (err) { console.warn(`${MODULE_ID} | descanso largo`, err); }
  }
  dawnResting = false;
  Hooks.callAll(`${MODULE_ID}.longRest`);
  return true;
}

async function postDawnCard(prevDay, newDay, { noRest = false, mood = null, rested = [] } = {}) {
  const html = card({ icon: "fa-solid fa-sun", kind: "dawn", title: loc("Dawn.Title", { day: newDay }),
    body: readAloud(pickText("dawn", currentZone()?.zone, { day: newDay }))
      + (noRest ? `<p class="exp-bad"><i class="fa-solid fa-fire-flame-curved"></i> ${esc(loc("Dawn.NoIncense"))}</p>` : "")
      + restHTML(rested)
      + (mood && (mood.value !== mood.before || mood.reasons.length) ? `<p class="${mood.value < mood.before ? "exp-bad" : mood.value > mood.before ? "exp-good" : "exp-hint"}"><i class="fa-solid fa-heart" inert></i> ${esc(loc(mood.reasons.length ? "Morale.Dawn" : "Morale.DawnCalm", { level: moraleLabel(mood.value), why: reasonsText(mood.reasons) }))}</p>` : "")
      + (moveLine(mood?.temper?.people) ? `<p class="exp-hint">${esc(loc("Temper.DawnLine", { moves: moveLine(mood.temper.people) }))}</p>` : "")
      + `<p class="exp-hint">${esc(loc("Dawn.Diary", { day: prevDay }))}</p>` });
  return postCard(html, { gmOnly: !isPublic("dawn"), flags: { kind: "dawn" } });
}

/* -------------------------------------------- */
/*  Ajustes a mano                              */
/* -------------------------------------------- */

/** Fija el clima a mano. */
export async function setWeather(patch) {
  requireGM();
  const w = { ...(getState().weather ?? { sky: "light", temp: "humid", fog: false }), ...patch, manual: true };
  await setSky(w.sky); await syncCalendariaWeather(w);
  await updateState({ weather: w });
  return log("weather", loc("Log.weatherManual", { weather: weatherLabel(w) }));
}

/** Marca o quita «perdidos» a mano. */
export async function setLost(lost) {
  requireGM();
  await setTravelFlags({ lost: !!lost });
  const s = getState();
  if (s.nav) await updateState({ nav: { success: !lost, manual: true } });
  return log("nav", loc(lost ? "Log.lostManual" : "Log.foundManual"));
}

/** Repite la orientación del día. */
export function rerollNavigation() { return exclusive(rerollNavigationImpl); }

async function rerollNavigationImpl() {
  requireGM();
  const s = getState();
  if (!s.weather) throw new Error(loc("Errors.notStarted"));
  const nav = await navigate(s);
  return updateState({ nav });
}

/* -------------------------------------------- */
/*  Tarjetas                                    */
/* -------------------------------------------- */

async function postWeatherCard(w) {
  const rules = getRules();
  const moment = remarkFor(w, { low: moraleValue() <= -2 && getDay() % 2 === 0, scar: !!scarHere() });
  const body = readAloud(weatherReadAloud(w)) + remarkHTML(moment) + `<ul class="exp-list">${effectLines(w, rules, { meatgrinder: isMeatgrinder() }).map(l => `<li>${esc(l)}</li>`).join("")}</ul>`;
  const html = card({ icon: w.sky === "storm" ? "fa-solid fa-cloud-bolt" : w.sky === "clear" ? "fa-solid fa-sun" : "fa-solid fa-cloud-rain",
    kind: "weather", title: loc("Card.Weather.Title", { day: getDay() }), subtitle: weatherLabel(w), body: (w.forecast ? `<p class="exp-hint"><i class="fa-solid fa-binoculars" inert></i> ${esc(loc("Forecast.Came"))}</p>` : "") + body,
    buttons: weatherCardButtons(w, rules) });
  return postCard(html, { gmOnly: !isPublic("weather"), flags: { kind: "weather" } });
}

async function postNavCard(nav) {
  const rows = [
    { label: loc("Card.Nav.Navigator"), value: nav.navigator },
    { label: loc("Card.Nav.DC"), value: `${nav.dc ?? "—"}${nav.parts?.length ? ` (${nav.parts.map(p => `${p.label} ${p.value >= 0 && p !== nav.parts[0] ? "+" : ""}${p.value}`).join(", ")})` : ""}` },
    ...(nav.help ? [{ label: loc("Card.Nav.Help"), value: `${nav.help.name}: ${nav.help.formula} = ${nav.help.total}` }] : []),
    ...(nav.mood ? [{ label: loc("Morale.Title"), value: `${moraleLabel()} (${nav.mood.formula}) = ${nav.mood.total > 0 ? "+" : ""}${nav.mood.total}` }] : []),
    ...(nav.potion ? [{ label: loc("Card.Nav.Potion"), value: `${loc(`Potion.${nav.potion.key}.Name`)} (${nav.potion.formula}) = +${nav.potion.total}` }] : []),
    { label: loc("Card.Nav.Result"), value: `${nav.total ?? "—"}${nav.disadvantage ? ` · ${loc("Card.Nav.Disadvantage")}` : ""}${nav.compass ? ` · ${loc("Card.Nav.Compass", { n: nav.compass })}` : ""}` },
    { label: loc("Card.Nav.State"), value: loc(nav.success ? (nav.wasLost ? "Card.Nav.Found" : "Card.Nav.Ok") : "Card.Nav.Lost"), tone: nav.success ? "good" : "bad" }
  ];
  const html = card({ icon: "fa-solid fa-compass", kind: "navigation", title: loc("Card.Nav.Title"), rows });
  return postCard(html, { gmOnly: !isPublic("navigation"), flags: { kind: "navigation" } });
}

async function postEndCard(s) {
  const lost = travelFlags().lost;
  const zone = currentZone();
  const hits = s.encounters.filter(e => e.hit && e.countsAsEncounter !== false).length;
  const rows = [
    { label: loc("Card.End.Day"), value: String(getDay()) },
    { label: loc("Card.End.Travelled"), value: s.inPlace ? loc("Card.End.InPlace") : loc("Card.End.Hexes", { n: s.hexes.moved }) },
    { label: loc("Card.End.Zone"), value: lost || !zone ? loc("Zone.unknown") : loc(`Zone.${zone.zone}`) },
    { label: loc("Card.End.Weather"), value: weatherLabel(s.weather) },
    { label: loc("Card.End.Encounters"), value: hits ? String(hits) : loc("Card.End.None") }
  ];
  const html = card({ icon: "fa-solid fa-campground", kind: "endTravel", title: loc("Card.End.Title"), rows,
    body: readAloud(pickText(lost ? "lost" : "end", currentZone()?.zone, { day: getDay() })) + remarkHTML(lost ? "lost" : campHere() ? "home" : "camp") + `<p class="exp-hint">${esc(loc("Card.End.Hint"))}</p>`,
    buttons: [{ action: "exp-open-camp", label: loc("Card.End.OpenCamp"), icon: "fa-solid fa-fire" }] });
  return postCard(html, { gmOnly: !isPublic("endTravel"), flags: { kind: "endTravel" } });
}

/* -------------------------------------------- */
/*  Botones de las tarjetas                     */
/* -------------------------------------------- */

/** Engancha los botones de nuestras tarjetas (los de DM solo los ve el DM). */
export function onRenderChatMessage(message, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || !message.flags?.[MODULE_ID]) return;
  for (const b of root.querySelectorAll(".exp-card [data-gm-only]")) if (!game.user.isGM) b.remove();
  const index = message.flags[MODULE_ID].index;
  for (const b of root.querySelectorAll(".exp-card [data-action]")) {
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const action = b.dataset.action;
      try {
        if (action === "exp-enc-avoid" || action === "exp-enc-play") {
          await log("encounter", loc(action === "exp-enc-avoid" ? "Log.avoided" : "Log.played"));
          if (action === "exp-enc-avoid") {
            await markAvoided(index);
            if (getState().stopped === "encounter") await continueDay();
          }
        } else if (action === "exp-enc-reroll") await rerollEncounter(index);
        else if (action === "exp-open-camp") Hooks.callAll(`${MODULE_ID}.openCampLocal`);
        else Hooks.callAll(`${MODULE_ID}.cardAction`, action, message, b);
      } catch (err) { ui.notifications.error(err.message); }
    });
  }
}
