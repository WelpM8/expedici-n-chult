/**
 * El equipo se ensucia antes de estropearse (1.58.0). Tres estados ligeros, uno a la vez por personaje:
 *  · `soaked` (empapado): −5 pies de velocidad. Se seca con un fuego encendido o un amanecer despejado.
 *  · `gritty` (arenilla y ceniza): desventaja en Sigilo, y las armas de fuego quedan sucias (Armería y Botica).
 *  · `moldy` (correas con moho): −2 a la iniciativa.
 * Los tres se quitan con «Mantenimiento de equipo», que limpia el de todo el grupo. Si vuelve a caer algo encima sin haberlo
 * limpiado, un objeto se desgasta de verdad (`wearGear`). Qué suceso trae cada uno: `GEAR_GRIME` en `data/weather-events.mjs`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { aeChange } from "./compat.mjs";
import { hasCanopyHammock, hasGear } from "./data/shelter-gear.mjs";
import { rollMode } from "./roll-modes.mjs";
import { members } from "./toa.mjs";

export const GRIME = Object.freeze({
  soaked: { icon: "fa-solid fa-droplet", img: "icons/svg/waterfall.svg", changes: () => [aeChange("system.attributes.movement.speeds.walk", "add", -5)] },
  gritty: { icon: "fa-solid fa-hill-avalanche", img: "icons/svg/mountain.svg", changes: () => rollMode("skill:ste", "dis") },
  moldy: { icon: "fa-solid fa-bacteria", img: "icons/svg/acid.svg", changes: () => [aeChange("system.attributes.init.roll.bonus", "add", -2)] }
});

const effectsOf = (actor) => [...(actor?.effects ?? [])].filter(e => GRIME[e.flags?.[MODULE_ID]?.gearGrime]);
/** El estado del equipo de un personaje («soaked», «gritty», «moldy») o null. */
export const grimeOn = (actor) => effectsOf(actor).find(e => !e.disabled)?.flags[MODULE_ID].gearGrime ?? null;
export const grimyMembers = (list = members()) => (list ?? []).filter(a => grimeOn(a));

/** ¿Lo salva lo que lleva? La lona, la capa encerada y el bote estanco, del agua y del moho; la manta ignífuga, de las brasas. */
export const shieldedFrom = (actor, kind, event = null) => kind === "gritty" ? event === "wildfire" && hasGear(actor, "fireBlanket") : hasCanopyHammock(actor);

/** Quita el estado (solo los `kinds`, si se dicen). Devuelve los nombres de a quién se le quitó. */
export async function cleanGrime(list = members(), kinds = null) {
  const names = [];
  for (const actor of list ?? []) {
    const ids = effectsOf(actor).filter(e => !kinds || kinds.includes(e.flags[MODULE_ID].gearGrime)).map(e => e.id);
    if (!ids.length) continue;
    await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
    names.push(actor.name);
  }
  return names;
}

/** Pone el estado (en vez del que tuviera). */
export async function soilGear(actor, kind, cause = "") {
  await cleanGrime([actor]);
  const changes = GRIME[kind].changes();
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc(`Weather.Grime.${kind}.Name`), img: GRIME[kind].img,
    description: `<p>${loc(`Weather.Grime.${kind}.Desc`)}</p><p>${loc("Weather.Grime.Neglect")}</p>`,
    ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { gearGrime: kind, grimeCause: cause } }
  }]);
}
