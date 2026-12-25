/**
 * Qué temporada es: la que fije el DJ o, en automático, la del calendario (dnd5e o Calendaria). Sin calendario y en
 * automático no hay temporada: el año es siempre igual, como en los libros.
 */
import { loc } from "./constants.mjs";
import { SEASONS, SEASON_KEYS, seasonOfYear } from "./data/seasons.mjs";
import { calendarOn } from "./days.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { getSetting, isPublic, readRules, setSetting } from "./settings.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { log } from "./state.mjs";

export const SEASON_MODES = Object.freeze(["auto", ...SEASON_KEYS, "off"]);

/** Parte del año que ha pasado (0 a 1) según el calendario, o null. */
export function yearFraction() {
  if (!calendarOn()) return null;
  const c = game.time?.components, perYear = Number(game.time?.calendar?.days?.daysPerYear) || 365;
  if (Number.isFinite(c?.day)) return (c.day % perYear) / perYear;
  const now = globalThis.CALENDARIA?.api?.getCurrentDateTime?.();
  if (!Number.isFinite(now?.month)) return null;
  return Math.min(0.999, ((now.month - 1) % 12) / 12 + Math.max(0, (Number(now.day) || 1) - 1) / 365);
}

export const seasonMode = () => { try { const m = getSetting("season"); return SEASON_MODES.includes(m) ? m : "off"; } catch { return "off"; } };

/** Temporada de hoy: "dry", "rains", "storms" o null. */
export function currentSeason() {
  let on = true;
  try { on = readRules().extras?.seasons !== false; } catch { on = false; }
  if (!on) return null;
  const mode = seasonMode();
  if (SEASONS[mode]) return mode;
  if (mode !== "auto") return null;
  const f = yearFraction();
  return f === null ? null : seasonOfYear(f);
}

export async function setSeason(mode) {
  if (!SEASON_MODES.includes(mode)) return null;
  return setSetting("season", mode);
}

/** Si ha cambiado la temporada desde la última vez, lo cuenta (una tarjeta). Devuelve la temporada. */
export async function announceSeason() {
  const now = currentSeason(), before = readJourney().season ?? null;
  if (now === before) return now;
  await updateJourney({ season: now });
  if (!now) return null;
  await postCard(card({ icon: SEASONS[now].icon, kind: "season", title: loc(`Season.${now}.Name`), subtitle: loc("Season.Begins"),
    body: readAloud(loc(`Season.${now}.Read`)) + `<p>${foundry.utils.escapeHTML(loc(`Season.${now}.Effect`))}</p>` }), { gmOnly: !isPublic("weather"), flags: { kind: "season" } });
  await log("weather", loc("Season.Log", { season: loc(`Season.${now}.Name`) }));
  return now;
}
