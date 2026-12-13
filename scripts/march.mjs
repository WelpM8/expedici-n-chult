/**
 * Elegir qué hace cada uno en la marcha desde la ventana «Marcha de hoy»: el jugador elige por sus personajes y el
 * DM lo apunta (comprueba que es suyo, que participa, que hoy se puede y que no lo hace ya otro).
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { potionSpec } from "./data/potions.mjs";
import { card, postCard } from "./chat.mjs";
import { getState, log, updateState } from "./state.mjs";
import { asGM, register } from "./socket.mjs";
import { setRole } from "./day.mjs";

/** El jugador (o el DM) elige el rol de la marcha de un personaje. */
export function chooseRole(actorId, role) {
  return asGM("marchChoice", { actorId, role });
}

export function initMarch() {
  register("marchChoice", async ({ actorId, role }, from) => {
    const actor = game.actors.get(actorId);
    const user = game.users.get(from);
    if (!actor || !user || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    await setRole(actorId, role);
    Hooks.callAll(`${MODULE_ID}.marchChoice`, actorId, role);
    return true;
  });
  register("marchEnhance", async ({ casterId, targetActorId, level }, from) => {
    const s = getState();
    if (![PHASE.IDLE, PHASE.TRAVEL].includes(s.phase)) throw new Error(loc("Errors.dayRunning"));
    const caster = game.actors.get(casterId), target = game.actors.get(targetActorId);
    const user = game.users.get(from);
    if (!caster || !target || !user || !(user.isGM || caster.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    await updateState({ camp: { enhance: { [targetActorId]: { casterId, casterName: caster.name, level: level ?? 2 } } } });
    const msg = loc("March.EnhanceCast", { caster: caster.name, target: target.name });
    await postCard(card({ icon: "fa-solid fa-wand-magic-sparkles", kind: "marchEnhance", tone: "good", title: loc("March.EnhanceTitle"), body: `<p>${foundry.utils.escapeHTML(msg)}</p>` }));
    await log("march", msg);
    return true;
  });
  register("usePotion", async ({ actorId, key, scope }, from) => {
    const s = getState();
    if (![PHASE.IDLE, PHASE.TRAVEL, PHASE.CAMP].includes(s.phase)) throw new Error(loc("Errors.notDayOrCamp"));
    const actor = game.actors.get(actorId);
    const user = game.users.get(from);
    const spec = potionSpec(key);
    if (!actor || !spec || !user || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    const prev = s.camp?.potions?.[actorId] ?? {};
    await updateState({ camp: { potions: { [actorId]: { ...prev, [spec.kind]: { key, tier: spec.tier, scope } } } } });
    const msg = loc("Potion.UsedCard", { name: actor.name, potion: loc(`Potion.${key}.Name`) });
    await postCard(card({ icon: "fa-solid fa-flask", kind: "potion", tone: "good", title: loc("Potion.UsedTitle"), body: `<p>${foundry.utils.escapeHTML(msg)}</p>` }));
    await log("potion", msg);
    return true;
  });
  register("travelSpell", async ({ actorId, key, level }, from) => {
    const s = getState();
    const actor = game.actors.get(actorId);
    const user = game.users.get(from);
    if (!actor || !user || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    if (key === "passWithoutTrace") {
      if (![PHASE.IDLE, PHASE.TRAVEL].includes(s.phase)) throw new Error(loc("Errors.dayRunning"));
      await updateState({ camp: { marchStealth: { actorId, actorName: actor.name, level: level ?? 2 } } });
    } else {
      if (s.phase !== PHASE.CAMP) throw new Error(loc("Errors.notCamp"));
      await updateState({ camp: { campWard: { [key]: { actorId, actorName: actor.name, level: level ?? 1 } } } });
    }
    const msg = loc("Magic.TravelCast", { name: actor.name, spell: loc(`Magic.TravelSource.${key}`) });
    await postCard(card({ icon: "fa-solid fa-wand-sparkles", kind: "travelSpell", tone: "good", title: loc("Magic.TravelCastTitle"), body: `<p>${foundry.utils.escapeHTML(msg)}</p>` }));
    await log("magic", msg);
    return true;
  });
}
