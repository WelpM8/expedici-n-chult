/**
 * Tiradas secretas del DM (clima, orientación, encuentros), espera a Dice So Nice y sus dados temáticos.
 * Ningún resultado se enseña hasta que el dado termina de rodar.
 */
import { MODULE_ID, loc } from "./constants.mjs";

/** Colores de la expedición en Dice So Nice (uno por tipo de tirada). */
export const THEMES = Object.freeze({
  weather: "chult-clima",
  jungle: "chult-jungla",
  danger: "chult-peligro",
  camp: "chult-hoguera",
  loot: "chult-tesoro"
});

const COLORSETS = Object.freeze([
  { name: THEMES.weather, foreground: "#f4f1e8", background: "#2c6e8a", outline: "#0f2f3d", edge: "#1d4a60", material: "glass" },
  { name: THEMES.jungle, foreground: "#efe6c2", background: "#2f5a2b", outline: "#14260f", edge: "#1f3d1c", material: "wood" },
  { name: THEMES.danger, foreground: "#f6e7c1", background: "#7a1f1a", outline: "#2a0806", edge: "#4a110d", material: "plastic" },
  { name: THEMES.camp, foreground: "#2b1600", background: "#d27a24", outline: "#5a2c05", edge: "#a2541a", material: "plastic" },
  { name: THEMES.loot, foreground: "#2a1d05", background: "#c9a13b", outline: "#5c4410", edge: "#8f6e1f", material: "metal" }
]);

/** Lo más que se espera a que Dice So Nice termine de animar (con el contexto 3D perdido, a veces no termina). */
export const DICE_TIMEOUT = 10000;
/** Espera la animación, pero nunca más de `ms`. */
export async function untilDone(promise, ms = DICE_TIMEOUT) {
  let timer;
  try { return await Promise.race([Promise.resolve(promise).catch(err => console.warn(`${MODULE_ID} | Dice So Nice`, err)), new Promise(r => { timer = setTimeout(r, ms); })]); }
  finally { clearTimeout(timer); }
}

const themed = () => { try { return game.settings.get(MODULE_ID, "dsnTheme") !== false; } catch { return true; } };

/** Registra los colores en Dice So Nice. «default»: no cambia los dados preferidos de ningún jugador. */
export function registerColorsets(dice3d) {
  if (!dice3d?.addColorset) return;
  const category = loc("Dice.Category");
  for (const c of COLORSETS) {
    try {
      const r = dice3d.addColorset({ ...c, category, description: loc(`Dice.${c.name}`), texture: "none", font: "Signika" }, "default");
      r?.catch?.(err => console.warn(`${MODULE_ID} | colores de Dice So Nice`, err));
    } catch (err) { console.warn(`${MODULE_ID} | colores de Dice So Nice`, err); }
  }
}

/** Pone el color de la expedición en los dados de una tirada (si el DM no lo ha apagado). */
export function applyTheme(roll, theme) {
  if (!theme || !themed()) return roll;
  for (const die of roll?.dice ?? []) die.options = { ...(die.options ?? {}), flavor: theme, colorset: theme };
  return roll;
}

/**
 * Anima una tirada con Dice So Nice (si está) y espera a que termine.
 * @param {Roll} roll
 * @param {object} [options]
 * @param {string} [options.theme]   Clave de THEMES.
 * @param {boolean} [options.public] Que la vea toda la mesa (por defecto sí).
 */
export async function waitDice(roll, { theme = null, public: everyone = true, timeout = DICE_TIMEOUT } = {}) {
  const d3 = game.dice3d;
  if (!d3?.showForRoll || !roll) return;
  applyTheme(roll, THEMES[theme] ?? theme);
  try { await untilDone(d3.showForRoll(roll, game.user, !!everyone, null, false), timeout); }
  catch (err) { console.warn(`${MODULE_ID} | Dice So Nice`, err); }
}

/**
 * Tirada del DM sin mensaje. Por defecto, secreta: solo la ve rodar quien la tira.
 * @param {string} formula
 * @param {object} [options]
 * @param {boolean} [options.show=true]     Animarla con Dice So Nice.
 * @param {string} [options.theme]          Clave de THEMES.
 * @param {boolean} [options.public=false]  Que la vea rodar toda la mesa (el clima, si su tarjeta es pública).
 * @returns {Promise<Roll>}
 */
export async function secretRoll(formula, { show = true, theme = null, public: everyone = false, data = {}, timeout = DICE_TIMEOUT } = {}) {
  const roll = await new Roll(formula, data).evaluate();
  if (show && game.dice3d?.showForRoll) {
    applyTheme(roll, THEMES[theme] ?? theme);
    try { await untilDone(game.dice3d.showForRoll(roll, game.user, !!everyone), timeout); } catch (err) { console.warn(`${MODULE_ID} | Dice So Nice`, err); }
  }
  return roll;
}

/** Fórmula del d20 con ventaja o desventaja. */
export const rollD20Formula = ({ advantage = false, disadvantage = false } = {}) =>
  (advantage && !disadvantage ? "2d20kh" : disadvantage && !advantage ? "2d20kl" : "1d20");

/** 1d20 secreto con ventaja o desventaja. */
export function rollD20({ advantage = false, disadvantage = false, show = true, theme = null, public: everyone = false } = {}) {
  const f = advantage && !disadvantage ? "2d20kh" : disadvantage && !advantage ? "2d20kl" : "1d20";
  return secretRoll(f, { show, theme, public: everyone });
}

/** Valores sacados en los dados de una tirada (para el registro del día). */
export const faces = (roll) => (roll?.dice ?? []).flatMap(d => d.results.map(r => r.result));
