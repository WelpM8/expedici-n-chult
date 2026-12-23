/**
 * El clima del día en el combate: un botón (en la tarjeta del encuentro, o en un aviso al empezar la pelea) pone la
 * lluvia o la niebla en la escena y a quienes combaten lo que les hace. Al acabar el combate, todo vuelve a su sitio.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { HAZE_EVENTS, weatherMods } from "./data/weather-events.mjs";
import { card, postCard } from "./chat.mjs";
import { rollMode } from "./roll-modes.mjs";
import { getRules, getSetting } from "./settings.mjs";
import { isAuthority } from "./socket.mjs";
import { getState } from "./state.mjs";
import { regionScene } from "./toa.mjs";
import { eventLook, skyLook, weatherLabel } from "./weather.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const FOGGY = Object.freeze(["denseFog", "whisperFog", "miasma", "whiteoutHeat", "acidMist", "locustStorm", ...HAZE_EVENTS]);
const WINDY = Object.freeze(["monsoon", "squall", "scirocco", "waterspout", "ashSquall", "lightningSquall", "magneticSquall", "hailstorm"]);

/** Efecto visual de Foundry para ese clima ("" si ninguno). */
export function weatherFx(w) {
  if (!w?.sky) return "";
  if (w.sky === "storm") return "rainStorm";
  if (w.sky === "heavy") return "rain";
  if (w.fog || FOGGY.includes(w.event)) return "fog";
  if (w.sky === "light") return "rain";
  return WINDY.includes(w.event) || w.event === "tradeWind" ? "leaves" : "";
}

/**
 * Lo que ese clima hace en una pelea: `{ fx, perception, ranged, notes }`. Viento fuerte: desventaja en los ataques con
 * armas a distancia y en Percepción. Lluvia intensa, niebla o calima: desventaja en Percepción.
 */
export function combatWeather(w, rules = {}) {
  const tactical = rules.extras?.weatherEffects !== false;
  const heavy = ["heavy", "storm"].includes(w?.sky), foggy = !!w?.fog || FOGGY.includes(w?.event), windy = w?.sky === "storm" || WINDY.includes(w?.event);
  const m = weatherMods(w ?? {}, rules);
  const notes = [
    heavy || foggy || w?.event === "darkNoon" ? "obscured" : "", w?.event === "denseFog" ? "blind" : "", windy && tactical ? "wind" : "",
    heavy ? "flames" : "", m.slog ? "mud" : "", m.smoke ? "smoke" : ""
  ].filter(Boolean);
  return { fx: weatherFx(w), perception: tactical && (heavy || foggy || windy || w?.event === "darkNoon"), ranged: tactical && windy, notes };
}

const marked = (e) => !!e?.flags?.[MODULE_ID]?.combatWeather;
const effectsOf = (actor) => [...(actor?.effects ?? [])].filter(marked);

async function affect(actor, cw, label) {
  if (!actor?.createEmbeddedDocuments || (!cw.perception && !cw.ranged) || effectsOf(actor).length) return false;
  const changes = [...(cw.perception ? rollMode("skill:prc", "dis") : []), ...(cw.ranged ? rollMode("attack:rwak", "dis") : [])];
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc("SceneWeather.Effect", { weather: label }), img: "icons/svg/lightning.svg", origin: `${MODULE_ID}.weather`,
    description: `<p>${esc([cw.perception ? loc("SceneWeather.Perception") : "", cw.ranged ? loc("SceneWeather.Ranged") : ""].filter(Boolean).join(" "))}</p>`,
    ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { combatWeather: true } }
  }]);
  return true;
}

/** Pone el clima de hoy en una escena de combate (nunca en el mapa de Chult) y a sus combatientes. */
export async function applyCombatWeather({ scene = globalThis.canvas?.scene, combat = globalThis.game?.combat, weather = getState().weather } = {}) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  if (!weather?.sky) throw new Error(loc("Panel.NoWeather"));
  if (!scene || scene.id === regionScene()?.id) throw new Error(loc("SceneWeather.OpenScene"));
  const cw = combatWeather(weather, getRules()), label = weatherLabel(weather);
  const had = scene.flags?.[MODULE_ID]?.combatWeather;
  await scene.update({ weather: cw.fx, flags: { [MODULE_ID]: { combatWeather: { before: had ? had.before : scene.weather ?? "", weather } } } });
  let n = 0;
  for (const c of combat?.combatants ?? []) if (await affect(c.actor, cw, label)) n++;
  const notes = cw.notes.map(k => loc(`SceneWeather.Note.${k}`));
  await postCard(card({ icon: skyLook(weather.sky).icon, kind: "sceneWeather", title: loc("SceneWeather.Title"), subtitle: label,
    body: notes.length ? `<ul class="exp-list">${notes.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p>${esc(loc("SceneWeather.Calm"))}</p>`,
    buttons: [{ action: "exp-combat-weather-off", label: loc("SceneWeather.Remove"), icon: "fa-solid fa-cloud-sun", gmOnly: true }] }), { flags: { kind: "sceneWeather", scene: scene.id } });
  return { ...cw, affected: n };
}

/** Quita el clima de la escena y los efectos de quienes combatían. */
export async function clearCombatWeather({ scene = globalThis.canvas?.scene, combat = null } = {}) {
  const f = scene?.flags?.[MODULE_ID]?.combatWeather;
  if (!f) return false;
  await scene.update({ weather: f.before ?? "", [`flags.${MODULE_ID}.combatWeather`]: null });
  const actors = new Set([...(combat?.combatants ?? [])].map(c => c.actor).concat([...(scene.tokens ?? [])].map(t => t.actor)).filter(Boolean));
  for (const a of actors) { const ids = effectsOf(a).map(e => e.id); if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids); }
  return true;
}

/** ¿Es esta pelea un encuentro del viaje? (así no pregunta en mitad de una mazmorra). */
const fromTravel = (s) => s.stopped === "encounter" || (s.phase === PHASE.NIGHT && (s.encounters ?? []).some(e => e.slot === "night" && e.hit));

export function initCombatWeather() {
  Hooks.on(`${MODULE_ID}.cardAction`, async (action) => {
    if (!["exp-combat-weather", "exp-combat-weather-off"].includes(action) || !game.user.isGM) return;
    try { if (action === "exp-combat-weather") await applyCombatWeather(); else await clearCombatWeather({ combat: game.combat }); }
    catch (err) { ui.notifications?.warn?.(err.message); }
  });
  Hooks.on("combatStart", async (combat) => {
    const s = getState(), scene = combat?.scene ?? globalThis.canvas?.scene;
    if (!isAuthority() || !s.weather?.sky || !scene || scene.id === regionScene()?.id || scene.flags?.[MODULE_ID]?.combatWeather || !fromTravel(s)) return;
    try { if (getSetting("combatWeather") === false) return; } catch { /* sin ajuste */ }
    const cw = combatWeather(s.weather, getRules());
    if (!cw.fx && !cw.perception) return;
    const ev = eventLook(s.weather.event);
    await postCard(card({ icon: ev?.icon ?? skyLook(s.weather.sky).icon, kind: "sceneWeather", title: loc("SceneWeather.Title"), subtitle: weatherLabel(s.weather), body: `<p>${esc(loc("SceneWeather.Ask"))}</p>`,
      buttons: [{ action: "exp-combat-weather", label: loc("SceneWeather.Button"), icon: "fa-solid fa-cloud-showers-heavy", gmOnly: true }] }), { gmOnly: true, flags: { kind: "sceneWeather" } });
  });
  // Quien entra tarde en la pelea se moja igual.
  Hooks.on("createCombatant", async (c) => {
    const f = c?.parent?.scene?.flags?.[MODULE_ID]?.combatWeather;
    if (f?.weather && isAuthority()) await affect(c.actor, combatWeather(f.weather, getRules()), weatherLabel(f.weather));
  });
  Hooks.on("deleteCombat", async (combat) => {
    const scene = combat?.scene;
    if (scene && isAuthority()) await clearCombatWeather({ scene, combat }).catch(err => console.warn(`${MODULE_ID} | clima del combate`, err));
  });
}
