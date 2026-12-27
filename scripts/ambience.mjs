/**
 * Ambiente: el sonido del cielo de hoy en el mapa de Chult (y en la escena del combate con el clima puesto), y la lluvia
 * o la niebla sobre el propio mapa. El sonido es de cada jugador: se apaga o se baja en los ajustes, y va por el canal
 * «Ambiente» de Foundry. Los sonidos son del módulo (hechos a medida, `sounds/`).
 */
import { MODULE_ID, PHASE } from "./constants.mjs";
import { getSetting } from "./settings.mjs";
import { isAuthority } from "./socket.mjs";
import { getState } from "./state.mjs";
import { regionScene } from "./toa.mjs";
import { weatherFx } from "./combat-weather.mjs";

/** Sonido que toca: "storm", "rain", "drizzle", "wind", "night", "jungle" o null. */
export function soundFor(s) {
  const w = s?.weather;
  if (!w?.sky) return null;
  if (w.sky === "storm") return "storm";
  if (w.sky === "heavy") return "rain";
  if (w.sky === "light") return "drizzle";
  if (["scirocco", "desertDust", "saltWind", "tradeWind"].includes(w.event)) return "wind";
  return [PHASE.CAMP, PHASE.NIGHT].includes(s.phase) ? "night" : "jungle";
}

const read = (key, fallback) => { try { return getSetting(key) ?? fallback; } catch { return fallback; } };
let playing = null, wanted = null;

/** Qué debe oír este usuario ahora mismo. */
function currentSound() {
  if (!read("ambience", true)) return null;
  const scene = globalThis.canvas?.scene;
  const applied = scene?.flags?.[MODULE_ID]?.combatWeather;
  if (applied?.weather) return soundFor({ weather: applied.weather, phase: getState().phase });
  return scene && scene.id === regionScene()?.id ? soundFor(getState()) : null;
}

async function stop() {
  const old = playing;
  playing = null;
  try { await old?.sound?.fade?.(0, { duration: 1500 }); } catch { /* ya parado */ }
  try { old?.sound?.stop?.(); } catch { /* ya parado */ }
}

/** Cambia de sonido con un fundido si hace falta. */
export async function refreshAmbience({ force = false } = {}) {
  const key = currentSound();
  if (key === wanted && !force) return key;
  wanted = key;
  await stop();
  // Mientras se apagaba el anterior puede haber cambiado otra vez.
  if (!key || wanted !== key || playing) return key;
  const audio = globalThis.foundry?.audio?.AudioHelper;
  if (!audio?.play) return key;
  try {
    const volume = Math.min(1, Math.max(0, Number(read("ambienceVolume", 0.35)) || 0));
    const sound = await audio.play({ src: `modules/${MODULE_ID}/sounds/${key}.ogg`, volume, loop: true, channel: "environment" }, false);
    if (wanted !== key) { try { sound?.stop?.(); } catch { /* ya parado */ } return key; }
    playing = { key, sound };
  } catch (err) { console.warn(`${MODULE_ID} | ambiente`, err); }
  return key;
}

/**
 * «Lluvia y niebla en mi pantalla»: quien la apague no ve el clima que pone el módulo (en el mapa o en un combate). Solo deja de
 * dibujarse en su equipo; el de los demás, y el que haya puesto el DJ a mano, sigue igual.
 */
export function refreshMyWeather() {
  const layer = globalThis.canvas?.weather, scene = globalThis.canvas?.scene;
  if (!layer || !scene) return null;
  const f = scene.flags?.[MODULE_ID] ?? {}, ours = !!f.combatWeather || (!!f.mapWeather && f.mapWeather === scene.weather);
  layer.renderable = !ours || read("myWeather", true);
  return layer.renderable;
}

/** Lluvia o niebla en el mapa de Chult. No toca un efecto que haya puesto otro. */
export async function refreshMapWeather() {
  const scene = regionScene();
  if (!scene?.update || !isAuthority()) return null;
  const mine = scene.flags?.[MODULE_ID]?.mapWeather ?? "", now = scene.weather ?? "";
  if (now !== "" && now !== mine) return null;
  const fx = read("mapWeather", true) ? weatherFx(getState().weather) : "";
  if (fx === now) return fx;
  await scene.update({ weather: fx, flags: { [MODULE_ID]: { mapWeather: fx } } });
  return fx;
}

export function initAmbience() {
  const both = foundry.utils.debounce(() => { refreshAmbience(); refreshMapWeather().catch(err => console.warn(`${MODULE_ID} | clima en el mapa`, err)); }, 250);
  Hooks.on("canvasReady", both);
  Hooks.on("canvasReady", refreshMyWeather);
  Hooks.on(`${MODULE_ID}.myWeather`, refreshMyWeather);
  Hooks.on(`${MODULE_ID}.ambience`, () => refreshAmbience({ force: true }));
  Hooks.on(`${MODULE_ID}.state`, both);
  Hooks.on("updateScene", (scene, changes) => { if ("weather" in (changes ?? {})) refreshMyWeather(); if (changes?.flags?.[MODULE_ID] && "combatWeather" in changes.flags[MODULE_ID]) refreshAmbience(); });
}
