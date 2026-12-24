/**
 * Dados propios de la expedición para Dice So Nice: un juego de modelos por tipo de tirada.
 * Los modelos están en `models/<carpeta>/<dado>.glb`; su material «Cuerpo» es el que brilla.
 */
import { MODULE_ID, loc } from "./constants.mjs";

const DIE_TYPES = Object.freeze(["d4", "d6", "d8", "d10", "d12", "d20", "d100"]);

const beat = (t, at, width) => Math.exp(-(((t - at) / width) ** 2));
/** Resplandor de la tormenta y, cada pocos segundos, un relámpago doble. */
const lightning = (t) => {
  const s = t % 4.3;
  return 0.75 + 0.1 * Math.sin(t * 1.7) + 1.1 * beat(s, 1.1, 0.06) + 0.8 * beat(s, 1.32, 0.1);
};
const fireflies = (t) => 0.95 + 0.4 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.1 + 1);
const breath = (t) => 0.9 + 0.4 * Math.sin(t * 1.9);
const embers = (t) => 1 + 0.18 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 5.3 + 1.3) + 0.08 * Math.sin(t * 11.9);
const sparkle = (t) => 1 + 0.35 * Math.sin(t * 1.6) + 0.2 * Math.sin(t * 4.7);

const MODELS = Object.freeze({
  "chult-clima": { folder: "clima", glow: lightning },
  "chult-jungla": { folder: "jungla", glow: fireflies },
  "chult-peligro": { folder: "peligro", glow: breath, extra: ["d3"] },
  "chult-hoguera": { folder: "hoguera", glow: embers },
  "chult-tesoro": { folder: "tesoro", glow: sparkle }
});

/** Tema → dados con modelo registrado. */
const registered = new Map();
/**
 * Juego de un dado (`type`: "d20"). Si el tema no tiene ese dado (el 1d2 de la lluvia ligera) o sus modelos no se
 * registraron, el estándar, que al menos sale con el color del tema.
 */
export const systemFor = (theme, type) => (registered.get(theme)?.has(type) ? theme : "standard");

const steadyLight = () => { try { return !!game.settings.get("core", "photosensitiveMode"); } catch { return false; } };

/** Dice So Nice llama a `material.mixer.update(delta)` en cada fotograma. */
function animate(material, glow) {
  let time = Math.random() * 10; // que varios dados no parpadeen a la vez
  material.mixer = { update(delta) { time += delta; material.emissiveIntensity = glow(time); } };
}

/** `loadApi` se pide aquí y no arriba: sin Dice So Nice instalado, el módulo debe cargar igual. */
export async function registerModels(dice3d, { loadApi = (route) => import(route) } = {}) {
  if (!dice3d?.addSystem || !dice3d.addDicePreset) return;
  const { DiceSystem } = await loadApi(foundry.utils.getRoute("modules/dice-so-nice/api.js"));
  for (const [id, { folder, glow, extra = [] }] of Object.entries(MODELS)) {
    const system = new DiceSystem(id, loc(`Dice.${id}`), "default", loc("Dice.Category"));
    system.registerProcessMaterialCallback((_type, material) => {
      if (material.name === "Cuerpo" && !steadyLight()) animate(material, glow);
    });
    dice3d.addSystem(system);
    registered.set(id, new Set());
    for (const type of [...DIE_TYPES, ...extra]) {
      dice3d.addDicePreset({ type, system: id, modelFile: `modules/${MODULE_ID}/models/${folder}/${type}.glb` });
      registered.get(id).add(type);
    }
  }
}
