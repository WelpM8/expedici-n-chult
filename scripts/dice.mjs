/**
 * Tiradas secretas del DM (clima, orientación, encuentros), espera a Dice So Nice y sus dados temáticos.
 * Ningún resultado se enseña hasta que el dado termina de rodar.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { registerModels, systemFor } from "./dice-models.mjs";

/** Temas de la expedición en Dice So Nice (uno por tipo de tirada): modelo en `dice-models.mjs` y color de respaldo aquí. */
export const THEMES = Object.freeze({
  weather: "chult-clima",
  jungle: "chult-jungla",
  danger: "chult-peligro",
  camp: "chult-hoguera",
  loot: "chult-tesoro"
});

// También se usan con los modelos: el material decide cómo suena y rebota el dado.
const COLORSETS = Object.freeze([
  { name: THEMES.weather, foreground: "#f4f8fb", background: "#3f6f96", outline: "#0b1a2b", edge: "#16304a", texture: "cloudy", material: "glass" },
  { name: THEMES.jungle, foreground: "#f6ebc6", background: "#3d7a35", outline: "#14260f", edge: "#3a2412", texture: "wood", material: "wood" },
  { name: THEMES.danger, foreground: "#f7e6bf", background: "#8f1f1a", outline: "#1c0504", edge: "#c9a877", texture: "lizard", material: "plastic" },
  { name: THEMES.camp, foreground: "#ffc25a", background: "#c9581a", outline: "#1a0a04", edge: "#1a1210", texture: "fire", material: "stone" },
  { name: THEMES.loot, foreground: "#241505", background: "#dcae45", outline: "#f7dc92", edge: "#8f6e1f", texture: "metal", material: "metal" }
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
      const r = dice3d.addColorset({ ...c, category, description: loc(`Dice.${c.name}`), font: "Signika" }, "default");
      r?.catch?.(err => console.warn(`${MODULE_ID} | colores de Dice So Nice`, err));
    } catch (err) { console.warn(`${MODULE_ID} | colores de Dice So Nice`, err); }
  }
}

/** Al arrancar Dice So Nice: primero los colores y luego los modelos; si estos fallan, quedan los colores. */
export async function registerDice(dice3d, options) {
  registerColorsets(dice3d);
  try { await registerModels(dice3d, options); }
  catch (err) { console.warn(`${MODULE_ID} | modelos de Dice So Nice`, err); }
}

/** El juego (`system`) va siempre: sin él se usaría el del jugador, y si es de modelos 3D taparía el tema. */
const dress = (die, theme) => {
  die.options = { ...(die.options ?? {}), colorset: theme, appearance: { ...(die.options?.appearance ?? {}), colorset: theme, system: systemFor(theme, `d${die.faces}`) } };
};

/** Viste los dados de una tirada con un tema (si el DM no lo ha apagado). */
export function applyTheme(roll, theme) {
  if (!theme || !themed()) return roll;
  for (const die of roll?.dice ?? []) dress(die, theme);
  return roll;
}

/** Los cinco juegos de una vez (un d20 y un d6 de cada uno), solo en esta pantalla y aunque el ajuste esté apagado. */
export async function previewDice({ timeout = DICE_TIMEOUT } = {}) {
  if (!game.dice3d?.showForRoll) return false;
  const themes = Object.values(THEMES);
  const roll = await new Roll(themes.map(() => "1d20 + 1d6").join(" + ")).evaluate();
  roll.dice.forEach((die, i) => dress(die, themes[Math.floor(i / 2)]));
  return (await untilDone(game.dice3d.showForRoll(roll, game.user, false), timeout)) !== false;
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
