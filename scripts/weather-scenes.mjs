/**
 * Escenas del clima (1.50.74): una grieta tras el temblor, un socavón, la manada que abre camino… Un botón del DJ en la
 * tarjeta del día tira por quien toque y aplica lo que pase. Los datos están en `SCENES` (data/weather-events.mjs).
 */
import { managedMessage, giveInspiration } from "./compat.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { SCENES } from "./data/weather-events.mjs";
import { sceneHelp, useHelp } from "./gear-help.mjs";
import { rollMode } from "./roll-modes.mjs";
import { isMeatgrinder } from "./settings.mjs";
import { getState, updateState } from "./state.mjs";
import { changeReserve } from "./supplies.mjs";
import { members } from "./toa.mjs";

export const sceneAction = (key) => `exp-scene-${key}`;
export const sceneOf = (action) => (String(action ?? "").startsWith("exp-scene-") && SCENES[action.slice(10)] ? action.slice(10) : null);

/** Botón de la tarjeta del clima. */
export const sceneButton = (key) => ({ action: sceneAction(key), label: loc(`Weather.Scene.${key}.Button`), icon: SCENES[key].icon, gmOnly: true });

/** Cambia los hexes de hoy: si la distancia ya se tiró, en el acto; si no, al tirarla. Devuelve lo que cambió. */
export async function adjustTodayHexes(n) {
  const s = getState();
  if (!n || s.inPlace) return 0;
  if (s.phase === PHASE.TRAVEL) {
    const allowed = Number(s.hexes?.allowed) || 0, moved = Number(s.hexes?.moved) || 0;
    const next = Math.max(moved, allowed + n);
    if (next !== allowed) await updateState({ hexes: { allowed: next } });
    return next - allowed;
  }
  if (s.phase !== PHASE.IDLE) return 0;
  await updateState({ weather: { hexMod: (Number(s.weather?.hexMod) || 0) + n } });
  return n;
}

const scoreOf = (actor, scene) => Number(scene.skill ? actor.system?.skills?.[scene.skill]?.total : actor.system?.abilities?.[scene.save]?.save?.value ?? actor.system?.abilities?.[scene.save]?.save) || 0;

function pickActor(scene, rand) {
  const list = members().filter(a => a.type === "character" && (!scene.type || a.system?.attributes?.hp));
  if (!list.length) throw new Error(loc("Errors.noParty"));
  if (scene.who === "random") return list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  return [...list].sort((a, b) => scoreOf(b, scene) - scoreOf(a, scene))[0];
}

/** Inquietud hasta el próximo descanso largo: desventaja en Percepción y Perspicacia. */
async function unsettle(actor, key) {
  if ((actor.effects ?? []).some(e => !e.disabled && e.flags?.[MODULE_ID]?.sporeNightmare)) return;
  const changes = ["prc", "ins"].flatMap(sk => rollMode(`skill:${sk}`, "dis"));
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments?.("ActiveEffect", [{
    name: loc(`Weather.Scene.${key}.Effect`), img: "icons/svg/terror.svg", origin: `${MODULE_ID}.weather`,
    description: `<p>${loc("Weather.Scene.UnsettledDesc")}</p>`,
    ...(inSystem ? { system: { changes } } : { changes }),
    // La misma marca que las pesadillas de las esporas: se va con el descanso largo.
    flags: { [MODULE_ID]: { sporeNightmare: true } }
  }]);
}

/** Resuelve una escena (DM): tira, aplica lo que pase y devuelve el texto del resultado. */
export async function resolveScene(key, { rand = Math.random } = {}) {
  const scene = SCENES[key];
  if (!scene) return null;
  const actor = pickActor(scene, rand);
  const dc = scene.dc + (isMeatgrinder() ? 2 : 0);
  const help = sceneHelp(key, actor), adv = help.adv ? { advantage: true } : {};
  const rolls = scene.skill
    ? await actor.rollSkill?.({ skill: scene.skill, target: dc, ...adv }, { configure: false }, managedMessage())
    : await actor.rollSavingThrow?.({ ability: scene.save, target: dc, ...adv }, { configure: false }, managedMessage());
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = total >= dc;
  const what = ok ? scene.ok : scene.fail;
  const notes = [], helped = [await useHelp(help.adv)];
  if (what.damage && help.immune) helped.push(await useHelp(help.immune));
  else if (what.damage) {
    const rolled = (await new Roll(what.damage).evaluate()).total;
    let n = what.half ? Math.floor(rolled / 2) : rolled;
    if (n > 0 && help.half) { n = Math.floor(n / 2); helped.push(await useHelp(help.half)); }
    if (n > 0) await actor.applyDamage?.([{ value: n, type: scene.type }]);
    notes.push(loc("Weather.Scene.Damage", { n, type: loc(`Weather.Scene.Type.${scene.type}`) }));
  }
  if (what.hex) {
    const n = await adjustTodayHexes(what.hex);
    if (n) notes.push(loc(n > 0 ? "Weather.Scene.HexMore" : "Weather.Scene.HexLess", { n: Math.abs(n) }));
  }
  for (const [res, formula] of Object.entries(what.reserve ?? {})) {
    const less = formula.startsWith("-");
    let n = (await new Roll(formula.replace(/^-/, "")).evaluate()).total;
    if (less && n > 0 && help.half) { n = Math.floor(n / 2); helped.push(await useHelp(help.half)); }
    await changeReserve({ [res]: less ? -n : n });
    notes.push(loc(`Weather.Scene.${less ? "Lose" : "Gain"}.${res}`, { n }));
  }
  if (what.effect) { await unsettle(actor, key); notes.push(loc("Weather.Scene.Unsettled")); }
  if (what.inspire && await giveInspiration(actor)) notes.push(loc("Weather.Scene.Inspired"));
  notes.push(...helped.filter(Boolean));
  const text = loc(`Weather.Scene.${key}.${ok ? "Ok" : "Fail"}`, { name: actor.name });
  return { key, ok, total, dc, actor, text: `${text} (${total} / ${loc("Gear.DC", { n: dc })})${notes.length ? ` · ${notes.join(" · ")}` : ""}` };
}
