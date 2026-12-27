/**
 * La sorpresa que da Azaka: si el grupo elige sorprender lo que viene, al empezar ese combate los enemigos llevan el estado
 * «sorprendido» de dnd5e, y a cada uno se le quita al acabar su primer turno (reglas de 2014). Solo se toca el estado que
 * puso el módulo: lleva la marca `ambush`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { isAuthority } from "./socket.mjs";
import { getState, updateState } from "./state.mjs";

const HOSTILE = -1;
const ours = (actor) => [...(actor?.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.ambush);

/** Apunta que a ese encuentro lo van a sorprender. */
export async function markAmbush(index) {
  const list = getState().encounters ?? [];
  if (!list[index]) return false;
  await updateState({ encounters: list.map((e, i) => (i === index ? { ...e, ambush: true } : e)) });
  if (game.combat?.started && (Number(game.combat.round) || 0) <= 1) await surprise(game.combat);
  return true;
}

/** Si hay una emboscada esperando, sorprende a los enemigos de ese combate. Una sola vez. Devuelve sus nombres. */
export async function surprise(combat) {
  const s = getState(), index = (s.encounters ?? []).findLastIndex(e => e.hit);
  if (!game.user.isGM || s.stopped !== "encounter" || !s.encounters[index]?.ambush) return [];
  await updateState({ encounters: s.encounters.map((e, i) => (i === index ? { ...e, ambush: false } : e)) });
  const names = [];
  for (const c of combat?.combatants ?? []) {
    if (c.token?.disposition !== HOSTILE || !c.actor || c.actor.statuses?.has?.("surprised")) continue;
    const effect = await c.actor.toggleStatusEffect?.("surprised", { active: true });
    if (typeof effect?.setFlag !== "function") continue;
    await effect.setFlag(MODULE_ID, "ambush", true);
    names.push(c.name ?? c.actor.name);
  }
  if (names.length) ui.notifications?.info?.(loc("Guides.Favor.Surprised", { names: names.join(", ") }));
  return names;
}

/** Quita la sorpresa a quien acaba su turno o, al terminar el combate, a todos. */
async function recover(list) {
  if (!isAuthority()) return;
  for (const c of list) for (const e of ours(c?.actor)) await e.delete();
}

export function initAmbush() {
  const quiet = (p) => p.catch(err => console.warn(`${MODULE_ID} | sorpresa`, err));
  // Solo suena en quien pulsa «Empezar combate».
  Hooks.on("combatStart", (combat) => { quiet(surprise(combat)); });
  Hooks.on("combatTurnChange", (combat, prior) => { const c = combat.combatants?.get?.(prior?.combatantId); if (c) quiet(recover([c])); });
  Hooks.on("deleteCombat", (combat) => { quiet(recover([...(combat.combatants ?? [])])); });
}
