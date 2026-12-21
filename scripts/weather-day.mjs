/**
 * Clima vivo durante el día (1.42.0): el cambio de tiempo de la tarde y de la noche, la turbonada sobre el campamento y
 * el pronóstico (se tira en secreto al llegar la noche, se puede leer el cielo una vez y al amanecer se cumple).
 * Lo que es puro (`shiftedWeather`, `squallSaves`, `forecastChip`) se puede probar sin Foundry.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { TREEFALL, weatherMods } from "./data/weather-events.mjs";
import { secretSkillRoll } from "./navigation.mjs";
import { needsProfile, participates } from "./needs.mjs";
import { requestSaves, saveSpec } from "./saves.mjs";
import { getRules, isMeatgrinder, isPublic } from "./settings.mjs";
import { appendWeatherHistory, getState, log, updateState } from "./state.mjs";
import { getDay, members } from "./toa.mjs";
import { rollWeather, weatherEffects, weatherLabel } from "./weather.mjs";
import { xpChip } from "./ui.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** CD para leer el cielo (Supervivencia o Naturaleza). */
export const READ_SKY_DC = 13;

/* -------------------------------------------- */
/*  Cambio de tiempo                            */
/* -------------------------------------------- */

/** El clima tras el cambio de ese momento (`afternoon` / `night`), o null si no toca. Guarda la mañana en `morning`. */
export function shiftedWeather(w, slot) {
  const sh = w?.shift;
  if (!sh || sh.slot !== slot || sh.applied) return null;
  return {
    ...w,
    sky: sh.sky ?? w.sky,
    temp: sh.temp ?? w.temp,
    fog: false,
    morning: w.morning ?? { sky: w.sky, temp: w.temp ?? "humid", fog: !!w.fog },
    shift: { ...sh, applied: true }
  };
}

/** Turbonada de noche: prueba de tormenta para quien no tiene refugio logrado ni choza diminuta. */
export function squallSaves(s, list = members()) {
  if (s?.weather?.shift?.kind !== "squall") return [];
  if (s.camp?.shelter?.success || s.camp?.campWard?.tinyHut) return [];
  return list.filter(a => saveSpec("storm", a)).map(a => ({ actorId: a.id, kind: "storm" }));
}

/** Aplica el cambio de tiempo de ese momento (DM): estado, tarjeta, diario y, si es turbonada, la prueba de tormenta. */
export async function applyWeatherShift(slot) {
  const s = getState();
  const next = shiftedWeather(s.weather, slot);
  if (!next) return null;
  await updateState({ weather: next });
  const kind = next.shift.kind;
  const body = readAloud(loc(`Weather.Shift.${kind}`)) + `<p>${esc(loc("Weather.ShiftNow", { weather: weatherLabel(next) }))}</p>`;
  await postCard(card({ icon: slot === "night" ? "fa-solid fa-cloud-moon-rain" : "fa-solid fa-cloud-sun-rain", kind: "weather",
    title: loc(`Weather.ShiftTitle.${slot}`), subtitle: weatherLabel(next), body }), { gmOnly: !isPublic("weather"), flags: { kind: "weather" } });
  await log("weather", loc("Log.weatherShift", { weather: weatherLabel(next) }));
  const saves = squallSaves({ ...s, weather: next });
  if (saves.length) await requestSaves(saves);
  return next;
}

/* -------------------------------------------- */
/*  Pronóstico                                  */
/* -------------------------------------------- */

/** Tira en secreto el clima de mañana (una vez por noche). Con calma chicha, mañana hay tormenta. */
export async function prepareForecast({ zone = null } = {}) {
  const s = getState();
  const tomorrow = getDay() + 1;
  if (s.forecast?.day === tomorrow && s.forecast.weather) return s.forecast;
  const rules = getRules();
  const where = zone ?? s.startZone ?? "jungle";
  const history = appendWeatherHistory(s.weatherHistory, s.weather, getDay());
  const forceSky = weatherMods(s.weather ?? {}, rules).stormTomorrow ? "storm" : null;
  const weather = await rollWeather({ zone: where, rules, history, show: false, forceSky });
  const forecast = { day: tomorrow, zone: where, weather, read: null };
  await updateState({ forecast });
  return forecast;
}

/** Quien mejor lee el cielo: el mayor total de Supervivencia o Naturaleza del grupo. */
function bestReader() {
  let best = null;
  for (const a of members()) {
    if (!participates(a) || needsProfile(a).acts === false) continue;
    for (const skill of ["sur", "nat"]) {
      const t = Number(a.system?.skills?.[skill]?.total) || 0;
      if (!best || t > best.total) best = { actor: a, skill, total: t };
    }
  }
  return best;
}

/** Leer el cielo (DM, de noche): Supervivencia o Naturaleza CD 13 del mejor del grupo; una vez por noche. */
export async function readSky() {
  let s = getState();
  if (s.phase !== PHASE.NIGHT && s.phase !== PHASE.CAMP) throw new Error(loc("Forecast.NotNight"));
  if (!s.forecast?.weather) { await prepareForecast(); s = getState(); }
  if (s.forecast.read) throw new Error(loc("Forecast.AlreadyRead"));
  const reader = bestReader();
  if (!reader) throw new Error(loc("Forecast.NoReader"));
  const r = await secretSkillRoll(reader.actor, reader.skill, { theme: "weather" });
  const ok = r.total >= READ_SKY_DC;
  const read = { ok, name: reader.actor.name, skill: reader.skill, total: r.total };
  await updateState({ forecast: { read } });
  const data = { name: reader.actor.name, skill: loc(`Skill.${reader.skill}`), total: r.total, dc: READ_SKY_DC, weather: weatherLabel(s.forecast.weather) };
  await postCard(card({ icon: ok ? "fa-solid fa-cloud-sun" : "fa-solid fa-question", kind: "weather", tone: ok ? "good" : "bad",
    title: loc("Forecast.Title"), subtitle: reader.actor.name, body: `<p>${esc(loc(ok ? "Forecast.Ok" : "Forecast.Fail", data))}</p>` }),
  { gmOnly: !isPublic("weather"), flags: { kind: "forecast" } });
  await log("weather", loc(ok ? "Log.forecastOk" : "Log.forecastFail", data));
  return read;
}

/**
 * El clima de hoy al amanecer: el pronosticado (si es de hoy y de esta zona) o uno nuevo. Gasta el pronóstico.
 * @returns {Promise<object>} el clima, con `forecast: true` si venía del pronóstico
 */
export async function weatherForToday({ zone, rules = getRules(), history = [] } = {}) {
  const f = getState().forecast;
  const use = f?.weather && f.day === getDay() && f.zone === zone;
  if (f) await updateState({ forecast: null });
  if (use) return { ...f.weather, forecast: true };
  return rollWeather({ zone, rules, history });
}

/** Ficha «Mañana: …» del HUD: para todos si se leyó bien; el DJ la ve siempre (marcada si nadie la ha leído). */
export function forecastChip(s, { gm = false } = {}) {
  const f = s?.forecast;
  if (!f?.weather || f.day !== getDay() + 1) return "";
  const ok = !!f.read?.ok;
  if (!ok && !gm) return "";
  const label = loc("Forecast.Chip", { weather: loc(`Weather.Sky.${f.weather.sky}`) + (f.weather.event ? ` · ${loc(`Weather.Event.${f.weather.event}`)}` : "") });
  return xpChip({ icon: "fa-solid fa-binoculars", label: ok ? label : `${label} ${loc("Forecast.Unread")}`, tone: ok ? "jade" : "", tip: loc(ok ? "Forecast.ChipTip" : "Forecast.ChipTipGM") });
}


/* -------------------------------------------- */
/*  Sucesos con tarjeta: árbol caído y arcoíris */
/* -------------------------------------------- */

/** Botones del DJ en la tarjeta del clima del día (árbol caído, arcoíris). */
export function weatherCardButtons(w, rules = getRules()) {
  const c = weatherMods(w ?? {}, rules).card;
  if (c === "treefall") return [{ action: "exp-treefall", label: loc("Weather.Hazard.TreefallButton"), icon: "fa-solid fa-tree", gmOnly: true }];
  if (c === "rainbow") return [{ action: "exp-rainbow", label: loc("Weather.Hazard.RainbowButton"), icon: "fa-solid fa-rainbow", gmOnly: true }];
  return [];
}

/** Marca la tarjeta como resuelta (una vez) y cambia su botón por el resultado. */
async function markDone(message, action, text) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.[action]) throw new Error(loc("Weather.Hazard.Done"));
  await message?.setFlag?.(MODULE_ID, `hazardDone.${action}`, true);
  if (message?.content && message.update) {
    const done = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(text)}</span>`;
    const re = new RegExp(`<button[^>]*data-action="${action}"[^>]*>[\\s\\S]*?<\\/button>`);
    await message.update({ content: String(message.content).replace(re, done) });
  }
}

/**
 * Árbol caído (DJ): un miembro al azar hace una salvación de Destreza (con el diálogo de dnd5e cerrado) contra la CD
 * (+2 en Picadora de carne); recibe 2d10 contundente, la mitad si la supera. El daño pasa por `applyDamage` (así lo ven
 * Heridas Graves y Midi-QOL). Una vez por tarjeta.
 */
export async function resolveTreefall(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-treefall"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.system?.attributes?.hp);
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const actor = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  const dc = TREEFALL.dc + (isMeatgrinder() ? 2 : 0);
  const rolls = await actor.rollSavingThrow?.({ ability: "dex", target: dc }, { configure: false });
  const save = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const success = save >= dc;
  const rolled = (await new Roll(TREEFALL.damage).evaluate()).total;
  const damage = success ? Math.floor(rolled / 2) : rolled;
  if (damage > 0) await actor.applyDamage?.([{ value: damage, type: TREEFALL.type }]);
  const text = loc(success ? "Weather.Hazard.TreefallSaved" : "Weather.Hazard.TreefallHit", { name: actor.name, total: save, dc, n: damage });
  await markDone(message, "exp-treefall", text);
  await log("weather", text);
  return { name: actor.name, success, save, dc, rolled, damage };
}

/** Arcoíris (DJ): Inspiración a todo el grupo. Una vez por tarjeta. */
export async function grantRainbow(message) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-rainbow"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  for (const a of list) await a.update({ "system.attributes.inspiration": true });
  const text = loc("Weather.Hazard.RainbowGiven", { names: list.map(a => a.name).join(", ") });
  await markDone(message, "exp-rainbow", text);
  await log("weather", text);
  return list.map(a => a.id);
}

/**
 * Bono del clima de hoy al forrajeo de hierbas (se suma a la tirada): la humedad y las esporas lo facilitan, el calor
 * extremo lo dificulta. 0 si el día no ha empezado. Lo usa también el Herbolario de Armería por la API.
 */
export function herbForageBonus() {
  try {
    const w = getState().weather;
    return w?.sky ? -weatherEffects(w, getRules()).herbMod || 0 : 0;
  } catch { return 0; }
}

export function initWeatherDay() {
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message) => {
    if (!game.user?.isGM) return;
    try {
      if (action === "exp-treefall") await resolveTreefall(message);
      else if (action === "exp-rainbow") await grantRainbow(message);
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
}
