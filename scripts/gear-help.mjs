/**
 * El equipo de viaje en los apuros del clima (1.57.0): quién lleva algo que ayude, gastarlo si toca y contarlo en la
 * tarjeta. Las reglas están en `data/weather-help.mjs`.
 */
import { loc } from "./constants.mjs";
import { SHELTER_GEAR_BY_KEY, consumeGearUse, gearItem } from "./data/shelter-gear.mjs";
import { GEAR_HELP } from "./data/weather-help.mjs";
import { members } from "./toa.mjs";

/**
 * Ayudas del equipo en ese apuro para quien tira: `{ adv, half, immune }`, cada una con `{ gear, give, spend, bearer, item }`
 * o null.
 */
export function sceneHelp(key, actor, party = members()) {
  const out = { adv: null, half: null, immune: null };
  const others = party.filter(a => a && a.id !== actor?.id);
  for (const h of GEAR_HELP[key] ?? []) {
    if (out[h.give] && !(out[h.give].spend && !h.spend)) continue;
    const bearer = [actor, ...(h.self ? [] : others)].find(a => a && gearItem(a, h.gear));
    if (bearer) out[h.give] = { ...h, bearer, item: gearItem(bearer, h.gear) };
  }
  return out;
}

/** Usa una ayuda: gasta su uso si lo gasta y devuelve lo que se cuenta («Ventaja: Garfio de hueso, de Ana»). DM. */
export async function useHelp(h) {
  if (!h) return "";
  const text = loc(`Weather.Help.${h.give}`, { item: h.item.name, name: h.bearer.name });
  if (!h.spend) return text;
  const r = await consumeGearUse(h.bearer, SHELTER_GEAR_BY_KEY[h.gear].flag, 1);
  return r.used ? `${text} ${loc("Weather.Help.Left", { n: r.left })}` : text;
}
