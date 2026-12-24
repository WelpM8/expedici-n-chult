/**
 * Clima del día: cielo (tabla del journal), temperatura, niebla matinal,
 * fenómenos raros, cambio de clima a mitad del día, pronóstico y sinergias
 * con el campamento (fuego difícil, calor y armadura, terreno difícil) y el herbolario.
 */
import { RAINY, loc } from "./constants.mjs";
import { card } from "./chat.mjs";
import { AA, active } from "./compat.mjs";
import { rollD20, secretRoll } from "./dice.mjs";
import { isPublic } from "./settings.mjs";
import { noteNightExhaustion } from "./saves.mjs";
import { dialogApi, expDialog, xpChip } from "./ui.mjs";
import { SEASONS } from "./data/seasons.mjs";
import { GRIME } from "./gear-grime.mjs";
import { EVENT_ICON, EVENT_TONE, GEAR_WEAR_EVENTS, SLOG_DC, grimeOf, TREEFALL, rollFollowUp, rollWeatherEvent, weatherMods } from "./data/weather-events.mjs";

const band = (table, n) => Object.entries(table).find(([, [lo, hi]]) => n >= lo && n <= hi)?.[0];

export { EVENT_ICON, WEATHER_EVENTS, rollWeatherEvent } from "./data/weather-events.mjs";

/** Lo que dejó ayer (la última entrada del historial): `storm` (tormenta o monzón) o `stars` (noche despejada). */
export function afterOf(history = []) {
  const y = Array.isArray(history) ? history.at(-1) : null;
  if (!y) return null;
  if (y.sky === "storm" || y.event === "monsoon") return "storm";
  if (y.event === "starryNight") return "stars";
  if (y.sky === "heavy") return "heavy";
  return null;
}

/** Posible cambio de clima a mitad del día (mañana -> tarde/noche, ~35%). */
export function rollWeatherShift({ sky = "light", temp = "humid", fog = false, rand = Math.random } = {}) {
  const r = Math.floor(rand() * 20) + 1;
  if (r < 14) return null;
  if (fog) return { slot: "afternoon", kind: "fogClears", sky, temp };
  if (sky === "clear") return { slot: "afternoon", kind: "cloudsIn", sky: "light", temp };
  if (sky === "light") return { slot: "afternoon", kind: "downpour", sky: "heavy", temp: "humid" };
  if (sky === "heavy") return { slot: "night", kind: "squall", sky: "storm", temp: "humid" };
  return { slot: "night", kind: "calms", sky: "light", temp };
}

/**
 * Pronóstico del clima de mañana mediante Supervivencia o Naturaleza (CD 13).
 * Solo lectura; no altera el clima del día actual.
 */
export function forecastWeather({ zone = "jungle", rules = null, skillTotal = 10, dc = 13, rand = Math.random } = {}) {
  const success = skillTotal >= dc;
  const skyRoll = Math.floor(rand() * 20) + 1;
  const skyTable = rules?.weather?.sky ?? { clear: [1, 3], light: [4, 12], heavy: [13, 20] };
  let sky = band(skyTable, skyRoll) ?? "light";
  if (sky === "heavy" && Math.floor(rand() * 100) + 1 <= (rules?.weather?.storm ?? 25)) sky = "storm";
  const event = rollWeatherEvent({ zone, sky, temp: "humid", rand });
  return { ok: true, success, skillTotal, dc, sky: success ? sky : null, event: success ? event : null };
}

/**
 * @returns {Promise<{sky: string, temp: string, fog: boolean, event: string|null, shift: object|null, rolls: object}>}
 */
export async function rollWeather({ zone, rules, history = [], show = true, forceSky = null, season = null }) {
  const W = rules.weather, extras = rules.extras ?? {};
  const S = SEASONS[season] ?? null;
  const rolls = {};
  const dice = { theme: "weather", public: isPublic("weather"), show };
  rolls.sky = (await rollD20(dice)).total;
  let sky = forceSky ?? band(S?.sky ?? W.sky, Math.min(20, Math.max(1, rolls.sky))) ?? "light";
  if (sky === "heavy" && !forceSky) {
    rolls.storm = (await secretRoll("1d100", dice)).total;
    if (rolls.storm <= (S?.storm ?? W.storm)) sky = "storm";
  }
  let temp = "humid";
  if (extras.temperature && (sky === "clear" || sky === "light")) {
    // Con el cielo despejado, o si ayer fue un día seco, el calor aprieta (ventaja): sin esto no había sequías.
    const dryYesterday = extras.weatherEffects !== false && isDryDay((Array.isArray(history) ? history : []).at(-1));
    rolls.temp = (await rollD20({ ...dice, advantage: sky === "clear" || dryYesterday || !!S?.hot })).total;
    temp = band(W.temp, Math.min(20, Math.max(1, rolls.temp))) ?? "humid";
  }
  let fog = false;
  if (extras.fog && sky !== "storm" && W.fog.zones.includes(zone)) {
    rolls.fog = (await rollD20(dice)).total;
    fog = rolls.fog >= W.fog.min;
  }
  // Racha contando hoy, y lo que dejó ayer (del historial).
  const tactical = extras.weatherEffects !== false;
  const st = tactical ? computeWeatherStreak([...(Array.isArray(history) ? history : []), { sky, temp }]) : {};
  const streak = st.kind ? { kind: st.kind, days: st.days } : null;
  const after = tactical ? afterOf(history) : null;
  // Lo que dejó el suceso de ayer (rayos secos → incendio…); si no, uno nuevo que no sea de los últimos días.
  const recent = (Array.isArray(history) ? history : []).slice(-3).map(h => h?.event).filter(Boolean);
  const yesterday = (Array.isArray(history) ? history : []).at(-1)?.event ?? null;
  const followUp = tactical && yesterday ? rollFollowUp(yesterday, { zone, sky, temp, fog, streak, after }) : null;
  const event = followUp ?? (tactical ? rollWeatherEvent({ zone, sky, temp, fog, streak, after, season, recent }) : null);
  const shift = tactical ? rollWeatherShift({ sky, temp, fog }) : null;
  return { sky, temp, fog, event, shift, streak, after, zone, rolls, ...(S ? { season } : {}), ...(followUp ? { from: yesterday } : {}) };
}

/** Efectos del clima en el juego. */
export function weatherEffects(w, rules, { meatgrinder = false } = {}) {
  const temp = rules.extras?.temperature ? (w.temp ?? "humid") : "humid";
  const heavy = w.sky === "heavy" || w.sky === "storm";
  const monsoon = w.event === "monsoon";
  const oppressive = w.event === "oppressiveHeat" || w.event === "heatwave";
  const m = weatherMods(w, rules);
  const seasonFire = SEASONS[w.season]?.fire ?? 0;
  return {
    waterNeed: Math.max(1, (rules.water[temp] ?? rules.water.humid) + m.extraWater),
    rangedHalf: RAINY.includes(w.sky),
    obscured: heavy || w.event === "volcanicAsh",
    flamesOut: heavy,
    stormTravel: w.sky === "storm",
    navDisadvantage: w.sky === "storm",
    riverBlocked: w.sky === "storm",
    heatSave: (temp === "scorching" || oppressive) && !!rules.extras?.heatSave,
    armorHeatPrompt: (temp === "hot" || temp === "scorching" || oppressive),
    fireDC: (w.sky === "storm" || monsoon) ? (15 + (meatgrinder ? 2 : 0) + seasonFire) : (w.sky === "heavy" ? (13 + (meatgrinder ? 2 : 0) + seasonFire) : null),
    herbMod: ((heavy || monsoon) ? -2 : (temp === "scorching" ? 2 : 0)) + m.herb,
    difficultTerrain: monsoon || w.sky === "storm",
    insectRisk: w.event === "insects",
    volcanicAsh: w.event === "volcanicAsh",
    starryNight: w.event === "starryNight",
    mods: m,
    catcher: w.sky === "clear" ? null : w.sky === "storm" ? "full" : rules.rain.inches[w.sky]
  };
}

/** Galones de lluvia que recogen los recolectores del grupo. */
export async function rainGallons(w, catchers, rules) {
  const n = Math.max(0, Number(catchers) || 0);
  if (!n || !RAINY.includes(w.sky)) return 0;
  if (w.sky === "storm") return rules.rain.max * n;
  const inches = (await secretRoll(rules.rain.inches[w.sky], { theme: "weather", public: isPublic("camp") })).total;
  return Math.min(inches * rules.rain.perInch, rules.rain.max) * n;
}

/** «Lluvia ligera · Muy caluroso · Niebla matinal · Enjambre de insectos». */
export function weatherLabel(w) {
  if (!w) return "—";
  const parts = [loc(`Weather.Sky.${w.sky}`)];
  if (w.temp && w.temp !== "humid") parts.push(loc(`Weather.Temp.${w.temp}`));
  if (w.fog) parts.push(loc("Weather.Fog"));
  if (w.event) parts.push(loc(`Weather.Event.${w.event}`));
  return parts.join(" · ");
}

const SKY_ICON = { clear: "fa-solid fa-sun", light: "fa-solid fa-cloud-sun-rain", heavy: "fa-solid fa-cloud-showers-heavy", storm: "fa-solid fa-cloud-bolt" };
const TEMP_ICON = { humid: "fa-solid fa-droplet", hot: "fa-solid fa-temperature-high", scorching: "fa-solid fa-temperature-full" };

const skyTone = (sky) => (sky === "storm" ? "coral" : sky === "heavy" ? "amber" : "");
/** Icono, texto y tono del cielo. */
export const skyLook = (sky) => ({ icon: SKY_ICON[sky] ?? "fa-solid fa-cloud", label: loc(`Weather.Sky.${sky}`), tone: skyTone(sky) });
/** Icono, texto y tono del suceso, o null. */
export const eventLook = (event) => (event ? { icon: EVENT_ICON[event] ?? "fa-solid fa-bolt", label: loc(`Weather.Event.${event}`), tone: EVENT_TONE[event] ?? "amber" } : null);

/**
 * Lo que el clima de hoy le hace al viaje, en breve: `[{ key, icon, text, tone, tip }]`. Solo lo que afecta a cómo viajan
 * (el barro, a pie; la corriente, en canoa). El agua por persona sale siempre.
 */
export function weatherImpacts(w, rules, { means = "foot" } = {}) {
  if (!w?.sky) return [];
  const e = weatherEffects(w, rules), m = e.mods, out = [];
  const add = (key, icon, tone = "", text = "", data = {}) => out.push({ key, icon: `fa-solid ${icon}`, tone, text, tip: loc(`Hud.Impact.${key}`, data) });
  const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
  const base = rules.water?.humid ?? 2;
  add("water", "fa-glass-water", e.waterNeed > base + 1 ? "coral" : e.waterNeed > base ? "amber" : e.waterNeed < base ? "jade" : "", String(e.waterNeed), { n: e.waterNeed });
  if (m.slog && means === "foot") add("mud", "fa-shoe-prints", "amber", "−1");
  if (m.canoeHex && means === "canoe") add(m.canoeHex > 0 ? "current" : "lowWater", "fa-water", m.canoeHex > 0 ? "jade" : "amber", signed(m.canoeHex), { n: Math.abs(m.canoeHex) });
  if (m.watchDay) add("watchDay", "fa-eye", m.watchDay > 0 ? "jade" : "amber", signed(m.watchDay), { n: signed(m.watchDay) });
  if (m.watchNight) add("watchNight", "fa-moon", m.watchNight > 0 ? "jade" : "amber", signed(m.watchNight), { n: signed(m.watchNight) });
  if (m.smoke) add("smoke", "fa-lungs", "coral");
  if (m.malariaAnywhere) add("mosquitoes", "fa-mosquito", "amber");
  if (m.noMosquitoes) add("noMosquitoes", "fa-mosquito-net", "jade");
  if (m.supper.some(x => x.who !== "foot" || means === "foot")) add("contagion", "fa-virus", "coral");
  if (m.rainRaw) add("rainRaw", "fa-bottle-droplet", "amber");
  if (rules.extras?.weatherEffects !== false && GEAR_WEAR_EVENTS.includes(w.event)) add("gear", "fa-screwdriver-wrench", "amber");
  else if (rules.extras?.weatherEffects !== false && grimeOf(w.event)) add(`grime.${grimeOf(w.event)}`, GRIME[grimeOf(w.event)].icon.replace("fa-solid ", ""), "amber");
  if (m.stormTomorrow) add("stormTomorrow", "fa-cloud-bolt", "amber");
  return out;
}

/** Fichas del tiempo de hoy (cielo, temperatura, niebla y evento), con su tono: coral lo peligroso, ámbar lo que complica. */
export function weatherChips(w) {
  if (!w) return "";
  const out = [];
  if (w.sky) out.push(xpChip(skyLook(w.sky)));
  if (w.temp && w.temp !== "humid") out.push(xpChip({ icon: TEMP_ICON[w.temp], label: loc(`Weather.Temp.${w.temp}`), tone: w.temp === "scorching" ? "coral" : "" }));
  if (w.fog) out.push(xpChip({ icon: "fa-solid fa-smog", label: loc("Weather.Fog") }));
  if (w.event) out.push(xpChip(eventLook(w.event)));
  return out.join("") + trendChips(w);
}

/** Fichas de lo que viene de antes: la temporada, la racha y lo que dejó ayer. */
export function trendChips(w) {
  const out = [];
  if (SEASONS[w?.season]) out.push(xpChip({ icon: SEASONS[w.season].icon, label: loc(`Season.${w.season}.Name`), tip: loc(`Season.${w.season}.Effect`) }));
  const streak = w?.streak?.kind ?? null;
  if (streak) out.push(xpChip({ icon: streak === "flooding" ? "fa-solid fa-house-flood-water" : "fa-solid fa-sun-plant-wilt", label: loc(`Weather.Streak.${streak}`, { n: w.streak.days }), tone: "amber" }));
  if (w?.after) out.push(xpChip({ icon: w.after === "stars" ? "fa-solid fa-star" : "fa-solid fa-paw", label: loc(`Weather.After.${w.after}`), tone: "jade" }));
  return out.join("");
}

/** Texto para leer en voz alta del día. */
export function weatherReadAloud(w) {
  const t = [loc(`Weather.Read.${w.sky}`)];
  if (w.temp && w.temp !== "humid") t.push(loc(`Weather.Read.${w.temp}`));
  if (w.fog) t.push(loc("Weather.Read.fog"));
  if (w.event) t.push(loc(`Weather.Read.${w.event}`));
  if (w.shift?.kind) t.push(loc(`Weather.Shift.${w.shift.kind}`));
  return t.join(" ");
}

/** Líneas de efectos para la tarjeta. */
export function effectLines(w, rules, { meatgrinder: mg = false } = {}) {
  const e = weatherEffects(w, rules), ex = rules.extras ?? {}, out = [];
  const tactical = ex.weatherEffects !== false;
  if (e.rangedHalf) out.push(loc("Weather.Effect.ranged"));
  if (e.obscured) out.push(loc("Weather.Effect.obscured"));
  if (e.stormTravel) out.push(loc("Weather.Effect.storm"));
  if (tactical && w.sky === "clear" && !(w.fog && ex.fog)) out.push(loc("Weather.Effect.clearNav"));
  if (tactical && w.sky === "light") out.push(loc("Weather.Effect.lightHunt"));
  if (tactical && w.sky === "heavy") out.push(loc("Weather.Effect.heavyNav"));
  out.push(loc("Weather.Effect.water", { n: e.waterNeed }));
  if (e.heatSave) out.push(loc("Weather.Effect.heat"));
  if (tactical && e.armorHeatPrompt) out.push(loc("Weather.Effect.armorPrompt"));
  if (tactical && ex.heatSave && w.temp === "hot") out.push(loc("Weather.Effect.hotArmor"));
  if (tactical && e.heatSave) out.push(loc("Weather.Effect.scorchingArmor"));
  if (e.fireDC) out.push(loc("Weather.Effect.fireDC", { dc: e.fireDC }));
  if (e.mods.slog) out.push(loc("Weather.Effect.difficultTerrain", { dc: SLOG_DC + (mg ? 2 : 0) }));
  if (e.herbMod < 0) out.push(loc("Weather.Effect.herbBonus", { n: Math.abs(e.herbMod) }));
  if (e.herbMod > 0) out.push(loc("Weather.Effect.herbPenalty", { n: e.herbMod }));
  if (tactical && w.event && w.event !== "mudslide") out.push(loc(`Weather.Effect.${w.event}`, { dc: TREEFALL.dc + (mg ? 2 : 0), damage: TREEFALL.damage }));
  if (tactical && grimeOf(w.event)) out.push(`${loc(`Hud.Impact.grime.${grimeOf(w.event)}`)}.`);
  if (mg && (e.mods.supper?.length ?? 0) > 1) out.push(loc("Weather.Effect.supperAll"));
  if (tactical && w.from) out.push(loc("Weather.FollowUp", { event: loc(`Weather.Event.${w.from}`) }));
  if (tactical && w.after) out.push(loc(`Weather.AfterEffect.${w.after}`));
  if (tactical && w.streak?.kind) out.push(loc(`Weather.StreakEffect.${w.streak.kind}`, { n: w.streak.days }));
  if (w.shift?.kind) out.push(loc(`Weather.Shift.${w.shift.kind}`));
  if (w.fog && ex.fog) out.push(loc(tactical ? "Weather.Effect.fogPlus" : "Weather.Effect.fog"));
  if ((w.sky === "heavy" || w.sky === "storm") && ex.aaWetPowder !== false && active(AA)) out.push(loc("Weather.Effect.aaWet"));
  return out;
}

/** Día seco: despejado, o una llovizna que el calor seca antes de que cale. */
export const isDryDay = (h) => h?.sky === "clear" || (h?.sky === "light" && (h?.temp === "hot" || h?.temp === "scorching"));

/**
 * Analiza rachas recientes de clima (historial de `{ sky, temp }`).
 * - 3+ días de lluvia intensa/tormenta -> "flooding" (suelo saturado / inundación).
 * - 3+ días secos (`isDryDay`) -> "drought" (sequía leve).
 */
export function computeWeatherStreak(history = []) {
  if (!Array.isArray(history) || history.length < 3) return { kind: null, days: 0, waterMod: 0, riverMod: 0 };
  const recent = history.slice(-5);
  let wet = 0, dry = 0;
  for (let i = recent.length - 1; i >= 0; i--) {
    const h = recent[i];
    if (h?.sky === "heavy" || h?.sky === "storm") { if (dry) break; wet++; }
    else if (isDryDay(h)) { if (wet) break; dry++; }
    else break;
  }
  if (wet >= 3) return { kind: "flooding", days: wet, waterMod: -2, riverMod: 2 };
  if (dry >= 3) return { kind: "drought", days: dry, waterMod: 2, riverMod: 0 };
  return { kind: null, days: 0, waterMod: 0, riverMod: 0 };
}

/** CD de Supervivencia para levantar un buen refugio ante lluvia intensa/tormenta/monzón. */
export function shelterDC(w, { meatgrinder = false } = {}) {
  if (!w) return null;
  const mg = (meatgrinder ? 2 : 0) + (SEASONS[w.season]?.shelter ?? 0);
  if (w.sky === "storm" || w.event === "monsoon") return 15 + mg;
  if (w.sky === "heavy") return 13 + mg;
  return null;
}


/** Busca yesqueros (Tinderbox) en el inventario del actor o grupo. */
export function findTinderbox(actor) {
  const items = actor?.items?.contents ?? (Array.isArray(actor?.items) ? actor.items : []);
  return items.find(i => /tinderbox|yesquero/i.test(i.name ?? "") && (Number(i.system?.quantity ?? 0) > 0)) ?? null;
}

export function tinderboxCount(actor) {
  const it = findTinderbox(actor);
  return it ? Math.max(0, Number(it.system?.quantity ?? 0)) : 0;
}

/** Consume hasta `n` yesqueros del actor; devuelve cuántos consumió realmente. */
export async function consumeTinderboxes(actor, n = 1) {
  const it = findTinderbox(actor);
  if (!it || !it.update || n <= 0) return 0;
  const qty = Math.max(0, Number(it.system?.quantity ?? 0));
  const used = Math.min(qty, n);
  if (used > 0) await it.update({ "system.quantity": qty - used });
  return used;
}

/**
 * Resuelve la prueba de campamento bajo mal tiempo (refugio + fuego).
 * - Escala +2 CD en Picadora de carne (meatgrinder).
 * - Refugio éxito: -3 CD al encender el fuego.
 * - Refugio fallo 1–4: salvación de CON (shivering); fallo = 1 cansancio.
 * - Refugio fallo 5+: 2 niveles de cansancio directos.
 */
/**
 * Pregunta cuántos yesqueros extra gastar en «Refugio y fuego» (0, +1 o +2; -2 CD cada uno). El primero de la reserva
 * es el base, así que solo pregunta con 2 o más. Devuelve el número elegido, o null si se cancela o se cierra la ventana.
 * DialogV2.wait devuelve el `action` del botón cuando su callback da null, por eso «Cancelar» se distingue por su acción.
 */
export async function askExtraTinderboxes({ avail = 0, DialogV2 = dialogApi() } = {}) {
  const n = Math.max(0, Number(avail) || 0);
  const maxExtra = Math.max(0, Math.min(2, n - 1));
  if (!maxExtra || !DialogV2?.wait) return 0;
  const choice = await expDialog("wait", {
    DialogV2, title: loc("Camp.ShelterFire.Title"), icon: "fa-solid fa-fire-burner", width: 580,
    content: `<p>${loc("Camp.ShelterFire.BodyReserve", { n })}</p><p>${loc("Camp.ShelterFire.BodyExtra", { max: maxExtra, s: maxExtra === 1 ? "" : "s", es: maxExtra === 1 ? "" : "es" })}</p>`,
    buttons: [
      { action: "0", label: loc("Camp.ShelterFire.BtnNormal"), default: true, callback: () => 0 },
      ...(maxExtra >= 1 ? [{ action: "1", label: loc("Camp.ShelterFire.BtnPlus1"), callback: () => 1 }] : []),
      ...(maxExtra >= 2 ? [{ action: "2", label: loc("Camp.ShelterFire.BtnPlus2"), callback: () => 2 }] : []),
      { action: "cancel", label: loc("Camp.ShelterFire.BtnCancel") }
    ],
    rejectClose: false
  });
  if (choice === null || choice === undefined || choice === "cancel") return null;
  return Math.max(0, Math.min(maxExtra, Number(choice) || 0));
}

export async function runShelterAndFireCheck({ actor = null, actors = null, helpBonus = 0, weather = null, rules = null, meatgrinder = false, useTinderbox = true, extraTinderboxes = 0, reserve = null, onSpendReserve = null, rollFn = null, postChat = true } = {}) {
  const mg = !!meatgrinder;
  const shDC = shelterDC(weather, { meatgrinder: mg });
  const baseFireDC = weatherEffects(weather ?? { sky: "light" }, rules ?? { water: { humid: 2 }, rain: { inches: { light: "1d2", heavy: "1d4+1" } }, extras: {} }, { meatgrinder: mg }).fireDC;
  if (!shDC && !baseFireDC) return { ok: true, needed: false, exhaustion: 0, fireLit: true };

  const surMod = Number(actor?.system?.skills?.sur?.total ?? actor?.system?.abilities?.wis?.mod ?? 0);
  const conMod = Number(actor?.system?.abilities?.con?.save ?? actor?.system?.abilities?.con?.mod ?? 0);
  const evalMod = async (mod, label) => {
    if (rollFn) return Number(await rollFn(mod, label));
    if (typeof globalThis.Roll === "function") {
      try {
        const r = await new globalThis.Roll(`1d20 + ${mod}`).evaluate();
        return Number(r.total);
      } catch {}
    }
    return Math.floor(Math.random() * 20) + 1 + mod;
  };

  let shelter = null;
  let fireBonus = 0;
  let exhaustion = 0;
  let shivering = null;
  if (shDC) {
    const shTotal = (await evalMod(surMod, "shelter")) + (Number(helpBonus) || 0);
    const margin = shDC - shTotal;
    const success = shTotal >= shDC;
    if (success) {
      fireBonus = -3;
    } else if (margin >= 5) {
      exhaustion = 2;
    } else {
      const shSaveDC = (rules?.saves?.shivering ?? 11) + (mg ? 2 : 0);
      const saveTotal = await evalMod(conMod, "shivering");
      const saveOk = saveTotal >= shSaveDC;
      shivering = { total: saveTotal, dc: shSaveDC, success: saveOk };
      if (!saveOk) exhaustion = 1;
    }
    shelter = { total: shTotal, dc: shDC, success, margin: Math.max(0, margin) };
  }

  let fire = null;
  let fireLit = true;
  let tinder = { available: 0, consumed: 0, dcMod: 0 };
  if (baseFireDC) {
    const wantExtra = Math.max(0, Math.min(2, Number(extraTinderboxes) || 0));
    const reserveCount = Math.max(0, Number(reserve?.tinderbox ?? 0));
    if (useTinderbox && reserveCount > 0 && typeof onSpendReserve === "function") {
      const toSpend = Math.min(reserveCount, 1 + wantExtra);
      await onSpendReserve(toSpend);
      const extraUsed = Math.max(0, toSpend - 1);
      tinder = { available: reserveCount, consumed: toSpend, dcMod: extraUsed * -2, fromReserve: true, bearerName: loc("Camp.ShelterFire.PartyReserve") };
    } else {
      const bearer = [actor, ...(Array.isArray(actors) ? actors : [])].find(a => tinderboxCount(a) > 0) ?? null;
      const avail = bearer ? tinderboxCount(bearer) : 0;
      if (useTinderbox && bearer && avail > 0) {
        const toSpend = Math.min(avail, 1 + wantExtra);
        const consumed = await consumeTinderboxes(bearer, toSpend);
        const extraUsed = Math.max(0, consumed - 1);
        tinder = { available: avail, consumed, dcMod: extraUsed * -2, fromReserve: false, bearerName: bearer.name ?? null };
      } else if (useTinderbox) {
        // Sin yesquero bajo mal tiempo: +3 a la CD por frotar maderas húmedas.
        tinder = { available: 0, consumed: 0, dcMod: 3, fromReserve: false, bearerName: null };
      }
    }
    const finalFireDC = Math.max(5, baseFireDC + fireBonus + tinder.dcMod);
    const fireTotal = await evalMod(surMod, "fire");
    fireLit = fireTotal >= finalFireDC;
    fire = { total: fireTotal, dc: finalFireDC, baseDC: baseFireDC, bonus: fireBonus, tinderMod: tinder.dcMod, success: fireLit };
  }

  const targets = Array.isArray(actors) && actors.length ? actors : (actor ? [actor] : []);
  if (exhaustion > 0) {
    for (const t of targets) {
      if (t?.update) {
        const cur = Number(t.system?.attributes?.exhaustion ?? 0);
        await t.update({ "system.attributes.exhaustion": Math.min(6, cur + exhaustion) });
        await noteNightExhaustion(t);
      }
    }
  }

  const boilDC = (rules?.saves?.boil ?? 12) + (mg ? 2 : 0);
  const res = { ok: true, needed: true, meatgrinder: mg, shelter, shivering, fire, fireLit, tinder, exhaustion, boilDC };

  if (postChat && globalThis.ChatMessage?.create) {
    const rows = [];
    if (shelter) {
      const value = shelter.success ? loc("Camp.ShelterFire.ShelterOk", shelter)
        : shelter.margin >= 5 ? loc("Camp.ShelterFire.ShelterBad", { ...shelter, m: shelter.margin })
          : `${loc("Camp.ShelterFire.ShelterFail", { ...shelter, st: shivering.total, sdc: shivering.dc })} → ${loc(shivering.success ? "Camp.ShelterFire.Resists" : "Camp.ShelterFire.PlusOne")}`;
      rows.push({ label: loc("Camp.ShelterFire.Shelter"), value, tone: shelter.success || shivering?.success ? "good" : "bad" });
    }
    if (fire) {
      rows.push({ label: loc("Camp.ShelterFire.Fire"), value: loc(fire.success ? "Camp.ShelterFire.FireOk" : "Camp.ShelterFire.FireOut", { ...fire, boil: boilDC }), tone: fire.success ? "good" : "bad" });
      if (tinder.consumed > 0) rows.push({ label: loc("Camp.ShelterFire.Tinder"), value: loc("Camp.ShelterFire.TinderUsed", { n: tinder.consumed, s: tinder.consumed === 1 ? "" : "s", dc: tinder.dcMod < 0 ? loc("Camp.ShelterFire.TinderDC", { n: tinder.dcMod }) : "" }) });
      else if (tinder.dcMod > 0) rows.push({ label: loc("Camp.ShelterFire.Tinder"), value: loc("Camp.ShelterFire.TinderNone", { n: tinder.dcMod }), tone: "bad" });
    }
    await globalThis.ChatMessage.create({
      content: card({ icon: "fa-solid fa-tent", kind: "shelter-fire", title: loc("Camp.ShelterFire.CardTitle") + (mg ? ` · ${loc("Rules.Meatgrinder")}` : ""),
        subtitle: actor?.name ?? loc("Camp.ShelterFire.Party"), rows, tone: exhaustion > 0 || (fire && !fire.success) ? "warn" : "good" }),
      speaker: { alias: loc("Title") }
    });
  }
  return res;
}

/** Checklist ultra compacto para el DJ con las decisiones activas del día. */
export function formatWeatherBrief(w, rules, { history = [] } = {}) {
  const e = weatherEffects(w, rules);
  const sh = shelterDC(w);
  const st = w?.streak?.kind ? w.streak : computeWeatherStreak(history);
  const items = [];
  if (e.armorHeatPrompt) items.push(loc("Weather.Brief.Armor"));
  if (e.fireDC) items.push(loc("Weather.Brief.Fire", { n: e.fireDC }));
  if (sh) items.push(loc("Weather.Brief.Shelter", { n: sh }));
  if (e.mods.slog) items.push(loc("Weather.Brief.Mud"));
  if (e.herbMod) items.push(loc("Weather.Brief.Herb", { n: e.herbMod > 0 ? `+${e.herbMod}` : e.herbMod }));
  if (e.insectRisk || w?.event === "bloodSwarm") items.push(loc("Weather.Brief.Insects"));
  if (w?.event === "feverSpore") items.push(loc("Weather.Brief.Spores"));
  if (e.volcanicAsh) items.push(loc("Weather.Brief.Ash"));
  if (e.mods.rainRaw) items.push(loc("Weather.Brief.RainRaw"));
  if (e.mods.canoeHex > 0) items.push(loc("Weather.Brief.Current", { n: e.mods.canoeHex }));
  if (e.mods.stormTomorrow) items.push(loc("Weather.Brief.StormTomorrow"));
  if (st.kind === "flooding") items.push(loc("Weather.Brief.Flood", { n: st.days }));
  if (st.kind === "drought") items.push(loc("Weather.Brief.Drought", { n: st.days }));
  return items.length ? items.join(" · ") : loc("Weather.Brief.None");
}
