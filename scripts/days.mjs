/**
 * Editor de días: el DJ corrige el día de la expedición (el contador de la Maldición de la Muerte de ToA) hacia
 * atrás o hacia delante. La aventura actualiza su maldición al cambiar el día; aquí se asegura también, para
 * cada personaje que la tenga, que su máximo de puntos de golpe baje justo lo que toca (−1 por día).
 */
import { MODULE_ID, TOA_ID, loc } from "./constants.mjs";
import { getSetting } from "./settings.mjs";
import { card, postCard } from "./chat.mjs";
import { log } from "./state.mjs";
import { getDay, setDay } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const CURSE_ID = "toaDeathCurse000";
const CURSE_NAME = /(death curse|maldici[oó]n de (la )?muerte)/i;
const TEMPMAX = "system.attributes.hp.tempmax";

const toaSetting = (key, fallback) => { try { return game.settings.get(TOA_ID, key); } catch { return fallback; } };
const dnd5eCalendarOn = () => { try { return !!game.settings.get("dnd5e", "calendarConfig")?.enabled; } catch { return false; } };
const calendariaOn = () => !!game.modules?.get?.("calendaria")?.active;
const calendarOn = () => dnd5eCalendarOn() || calendariaOn();

let _advancingCalendar = false;

/** Ejecuta un avance propio del reloj sin disparar la escucha de `calendaria.dayChange`. */
export async function withCalendarGuard(fn) {
  _advancingCalendar = true;
  try {
    return await fn();
  } finally {
    _advancingCalendar = false;
  }
}

/** Devuelve `true` si Calendaria está activo y tiene marcada la opción `advanceTimeOnRest`. */
export function calendariaAdvanceTimeOnRest() {
  if (!calendariaOn()) return false;
  try { return !!game.settings.get("calendaria", "advanceTimeOnRest"); } catch { return false; }
}

/** Qué calendario está activo (`"Calendaria"`, `"dnd5e"`, `"dnd5e + Calendaria"` o `null`). */
export function calendarKind() {
  const d5 = dnd5eCalendarOn();
  const cal = calendariaOn();
  if (d5 && cal) return "dnd5e + Calendaria";
  if (cal) return "Calendaria";
  if (d5) return "dnd5e";
  return null;
}

/** Efecto de la Maldición de la Muerte de un actor (el de ToA, o uno con su nombre). */
export function curseOf(actor) {
  return [...(actor?.effects ?? [])].find(e => e.id === CURSE_ID || e._id === CURSE_ID || CURSE_NAME.test(e.name ?? "")) ?? null;
}

/**
 * Pone la maldición de cada personaje maldito en −`day` puntos de golpe máximos (si la aventura la tiene activada).
 * @returns {Promise<{name: string, value: number}[]>}
 */
export async function syncDeathCurse(day) {
  if (toaSetting("deathCurse", true) === false) return [];
  const out = [];
  for (const actor of game.actors ?? []) {
    const effect = curseOf(actor);
    if (!effect) continue;
    const changes = (effect.changes ?? []).map(c => {
      if (c.key !== TEMPMAX) return { ...c };
      return { ...c, value: typeof c.value === "number" ? -day : String(-day) };
    });
    if (!changes.some(c => c.key === TEMPMAX)) continue;
    await effect.update({ changes });
    out.push({ name: actor.name, value: -day });
  }
  return out;
}

/** Espera a que la aventura apunte el día que suma con su gancho del calendario (no se espera por sí solo). */
export async function settleCalendar(from, ms = 400) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (getDay() !== from) return;
    await new Promise(r => setTimeout(r, 20));
  }
}

/**
 * Cambia el día de la expedición.
 * @param {number} n
 * @param {object} [options]
 * @param {boolean} [options.calendar=false]  Con el calendario (dnd5e o Calendaria), mover también la fecha.
 * @returns {Promise<{from: number, to: number, cursed: {name: string, value: number}[]}>}
 */
export async function setDayTo(n, { calendar = false } = {}) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const to = Math.max(0, Math.round(Number(n) || 0));
  const from = getDay();
  if (to === from) return { from, to, cursed: [] };
  if (calendar && calendarOn()) {
    try {
      await withCalendarGuard(async () => {
        await game.time.advance((to - from) * 86400);
        await settleCalendar(from);
      });
    } catch (err) {
      console.warn(`${MODULE_ID} | calendario`, err);
    }
  }
  await setDay(to);
  const cursed = await syncDeathCurse(to);
  await log("day", loc("Days.Log", { from, to }));
  const list = cursed.length
    ? `<ul class="exp-list">${cursed.map(c => `<li>${esc(loc("Days.Cursed", { name: c.name, n: c.value }))}</li>`).join("")}</ul>`
    : `<p class="exp-hint">${esc(loc("Days.NoCurse"))}</p>`;
  await postCard(card({ icon: "fa-solid fa-calendar-pen", kind: "day", title: loc("Days.Title"), subtitle: `${from} → ${to}`,
    body: `<p>${esc(loc("Days.Body", { from, to }))}</p>${list}` }), { gmOnly: true, flags: { kind: "day" } });
  Hooks.callAll(`${MODULE_ID}.dayChanged`, to, from);
  return { from, to, cursed };
}


/**
 * Segundos que debe avanzar `game.time.advance(...)` en Amanecer para caer
 * en la hora configurada (`dawnHour:00`) sin retroceder ni saltar días.
 * Si `dawnSyncTime` está desactivado, devuelve un día completo del calendario.
 */
export function dawnAdvanceSeconds() {
  const days = game.time?.calendar?.days ?? {};
  const secsPerMin = Number(days.secondsPerMinute) || 60;
  const minsPerHour = Number(days.minutesPerHour) || 60;
  const hoursPerDay = Number(days.hoursPerDay) || 24;
  const secsPerHour = minsPerHour * secsPerMin;
  const secsPerDay = hoursPerDay * secsPerHour;
  let sync = true;
  let hour = 6;
  try { sync = !!getSetting("dawnSyncTime"); } catch { sync = true; }
  if (!sync) return secsPerDay;
  try {
    const h = Number(getSetting("dawnHour"));
    if (Number.isFinite(h)) hour = Math.max(0, Math.min(hoursPerDay - 1, Math.round(h)));
  } catch { hour = 6; }
  const c = game.time?.components;
  if (!c) return secsPerDay;
  const nowInDay = (Number(c.hour) || 0) * secsPerHour + (Number(c.minute) || 0) * secsPerMin + (Number(c.second) || 0);
  const targetInDay = hour * secsPerHour;
  let delta = targetInDay - nowInDay;
  if (delta <= 0) delta += secsPerDay;
  return delta;
}


/**
 * Escucha opcional del hook `calendaria.dayChange`: cuando `calendariaSyncDay` está activado,
 * suma +1 al día de la expedición si el día cambió directamente desde Calendaria.
 * Ignora cambios provocados por Amanecer o por `setDayTo(..., { calendar: true })`.
 */
export async function handleCalendariaDayChange() {
  if (!game.user?.isGM) return false;
  if (_advancingCalendar) return false;
  if (!calendariaOn()) return false;
  let enabled = false;
  try { enabled = !!getSetting("calendariaSyncDay"); } catch { enabled = false; }
  if (!enabled) return false;
  await setDayTo(getDay() + 1, { calendar: false });
  return true;
}


/** Traduce un objeto de clima de Chult (`sky`, `fog`, `event`) a un preset estándar de Calendaria. */
export function calendariaWeatherPreset(w = {}) {
  if (w?.event === "denseFog" || w?.fog) return "fog";
  switch (w?.sky) {
    case "clear": return "clear";
    case "light": return "drizzle";
    case "heavy": return "rain";
    case "storm": return "thunderstorm";
    default: return "partly-cloudy";
  }
}

/** Envía el clima diario de Chult al clima visual de Calendaria (si está activo y el ajuste encendido). */
export async function syncCalendariaWeather(w) {
  if (!calendariaOn() || !w) return false;
  let enabled = true;
  try { enabled = !!getSetting("calendariaSyncWeather"); } catch { enabled = true; }
  if (!enabled) return false;
  const api = game.modules?.get?.("calendaria")?.api ?? globalThis.CALENDARIA?.api;
  if (typeof api?.setWeather !== "function") return false;
  try {
    await api.setWeather(calendariaWeatherPreset(w));
    return true;
  } catch (err) {
    console.warn(`${MODULE_ID} | clima Calendaria`, err);
    return false;
  }
}

export { calendarOn };
