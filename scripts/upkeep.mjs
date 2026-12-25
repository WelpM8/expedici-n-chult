/**
 * Poner a punto el equipo del grupo sin tirar: la suciedad del clima (gear-grime.mjs), el desgaste (weather-day.mjs) y, con
 * Armería y Botica, las armas de fuego (`tendFirearms`, desde la 2.11.7; antes, solo se secan). Lo usa Beatrix.
 */
import { AA } from "./compat.mjs";
import { loc } from "./constants.mjs";
import { cleanGrime } from "./gear-grime.mjs";
import { members } from "./toa.mjs";
import { clearGearWear, gearWearInfo } from "./weather-day.mjs";

const T = (k, names) => loc(`Guides.Favor.${k}`, { names: names.join(", ") });
/** Seca y repara las armas de fuego de uno. Devuelve los nombres de las que lo necesitaban. */
async function tendGuns(actor) {
  const aa = game.modules?.get?.(AA)?.active ? globalThis.ArmasAmpliadas : null;
  if (typeof aa?.tendFirearms === "function") return aa.tendFirearms(actor);
  const wet = [...(actor.items ?? [])].filter(i => i.type === "weapon" && i.flags?.[AA]?.wet);
  if (typeof aa?.setWet !== "function") return [];
  for (const i of wet) await aa.setWet(i, false);
  return wet.map(i => i.name);
}
/** Repasa a todos. `worst`: el desgaste, solo a quien más tenga. Devuelve lo hecho, en frases (vacío si no había nada). */
export async function upkeep({ worst = false } = {}) {
  const list = members(), clean = await cleanGrime(list), guns = [], fixed = [];
  const worn = list.filter(a => gearWearInfo(a)).sort((a, b) => gearWearInfo(b).level - gearWearInfo(a).level);
  for (const a of worst ? worn.slice(0, 1) : worn) { const r = await clearGearWear(a, 1); if (r.cleared) fixed.push(`${a.name} (${r.itemName})`); }
  for (const a of list) guns.push(...await tendGuns(a));
  return [...(clean.length ? [T("Cleaned", clean)] : []), ...(fixed.length ? [T("Worn", fixed)] : []), ...(guns.length ? [T("Guns", guns)] : [])];
}
/** ¿Hay algo que arreglar? */
export const needsUpkeep = (list = members()) => list.some(a => gearWearInfo(a) || [...(a.effects ?? [])].some(e => e.flags?.["expedicion-chult"]?.gearGrime));
