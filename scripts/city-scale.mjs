/**
 * Lo que cambia en la ciudad según el nivel del grupo y la Picadora de carne (1.85.0): CD, daño, rivales y oro. En un solo sitio para que la
 * ventana, la tarjeta y la tirada digan lo mismo. Cada tarjeta guarda el suyo (`sc`) al salir: si suben de nivel a medias, no cambia.
 */
import { GRINDER, TIERS, TIER_AT } from "./data/city.mjs";
import { isAnimal } from "./needs.mjs";
import { isMeatgrinder } from "./settings.mjs";
import { members } from "./toa.mjs";

/** El nivel medio de los personajes del grupo (los animales y quien no tiene nivel no cuentan). */
export function partyLevel() {
  const all = members().filter(a => a.type === "character" && !isAnimal(a)).map(a => Number(a.system?.details?.level) || 0).filter(n => n > 0);
  return all.length ? Math.round(all.reduce((n, x) => n + x, 0) / all.length) : 1;
}
/** `{ t, g }`: el tramo (0 a 3) y si va con la Picadora. */
export const scaleNow = () => ({ t: Math.max(0, TIER_AT.filter(n => partyLevel() >= n).length - 1), g: isMeatgrinder() });
const tierOf = (sc) => TIERS[sc?.t] ?? TIERS[0];
export const dcOf = (dc, sc = scaleNow()) => (dc ? dc + tierOf(sc).dc + (sc.g ? GRINDER.dc : 0) : dc);
/** Lo que suma un rival del Coliseo o de una posada. */
export const rivalOf = (n, sc = scaleNow()) => n + tierOf(sc).rival + (sc.g ? GRINDER.dc : 0);
export const jockeyOf = (n, sc = scaleNow()) => n + tierOf(sc).jockey;
/** Gobernar un dinosaurio cuesta lo mismo a cualquier nivel; con la Picadora, más. */
export const runnerOf = (r, sc = scaleNow()) => ({ ...r, dc: r.dc + (sc.g ? GRINDER.dc : 0) });
/** «1d6» → «2d6» en el segundo tramo, y un dado más con la Picadora. */
export const damageOf = (formula, sc = scaleNow()) => String(formula).replace(/(\d+)d(\d+)/, (_, n, faces) => `${Number(n) * tierOf(sc).damage + (sc.g ? GRINDER.dice : 0)}d${faces}`);
/** Lo que cuesta entrar en algo con premio, en cobre. */
export const stakeOf = (cp, sc = scaleNow()) => cp * tierOf(sc).gold;
/** Lo que se gana (en lo que sea): la Picadora paga mejor. Lo que se pierde, sin eso. */
export const gainOf = (n, sc = scaleNow()) => Math.round(n * tierOf(sc).gold * (sc.g ? GRINDER.gain : 1));
export const lossOf = (n, sc = scaleNow()) => n * tierOf(sc).gold;
