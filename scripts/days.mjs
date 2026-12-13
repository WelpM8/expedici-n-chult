/**
 * Editor de días: el DJ corrige el día de la expedición (el contador de la Maldición de la Muerte de ToA) hacia
 * atrás o hacia delante. La aventura actualiza su maldición al cambiar el día; aquí se asegura también, para
 * cada personaje que la tenga, que su máximo de puntos de golpe baje justo lo que toca (−1 por día).
 */
import { MODULE_ID, TOA_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { log } from "./state.mjs";
import { getDay, setDay } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const CURSE_ID = "toaDeathCurse000";
const CURSE_NAME = /(death curse|maldici[oó]n de (la )?muerte)/i;
const TEMPMAX = "system.attributes.hp.tempmax";

const toaSetting = (key, fallback) => { try { return game.settings.get(TOA_ID, key); } catch { return fallback; } };
const calendarOn = () => { try { return !!game.settings.get("dnd5e", "calendarConfig")?.enabled; } catch { return false; } };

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
async function settleCalendar(from, ms = 400) {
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
 * @param {boolean} [options.calendar=false]  Con el calendario de dnd5e, mover también la fecha.
 * @returns {Promise<{from: number, to: number, cursed: {name: string, value: number}[]}>}
 */
export async function setDayTo(n, { calendar = false } = {}) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const to = Math.max(0, Math.round(Number(n) || 0));
  const from = getDay();
  if (to === from) return { from, to, cursed: [] };
  if (calendar && calendarOn()) {
    await game.time.advance((to - from) * 86400);
    await settleCalendar(from);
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

export { calendarOn };
