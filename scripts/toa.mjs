/**
 * Adaptador de Tomb of Annihilation: todo lo que este módulo lee o escribe del módulo oficial pasa por aquí.
 * No se copia nada suyo: se leen `CONFIG.ToA`, sus ajustes y las flags del grupo principal.
 */
import { MODULE_ID, TOA_ID } from "./constants.mjs";

/** ¿Está la aventura activa y con su mapa de hexágonos? */
export const toaReady = () => !!game.modules.get(TOA_ID)?.active && !!CONFIG.ToA?.HEXES;

/** Grupo principal de dnd5e (el mismo que usa ToA). */
export const party = () => game.settings.get("dnd5e", "primaryParty")?.actor ?? null;

/** Todo lo que hay en el grupo principal, también el cofre. Para mirar inventarios y para el cuadro «Quién va». */
export const carriers = () => (party()?.system?.members ?? []).map(m => m.actor).filter(Boolean);
/**
 * El cofre del grupo hecho como personaje: un montón de Item Piles, o un personaje sin niveles que no lleva ningún jugador.
 * No come, no hace guardias ni se le cae un árbol encima, pero lo que guarda es del grupo. Si el DJ dice cómo viaja, viaja.
 */
export const isStorage = (actor) => !!actor && !actor.getFlag?.(MODULE_ID, "travelAs") && looksStored(actor);
/** Lo mismo, sin mirar lo que haya dicho el DJ. */
export function looksStored(actor) {
  if (actor.flags?.["item-piles"]?.data?.enabled) return true;
  return actor.type === "character" && Number(actor.system?.details?.level) === 0 && !(game.users?.contents ?? [...(game.users ?? [])]).some(u => !u.isGM && u.character?.id === actor.id);
}
/** Quienes van en la expedición: el grupo principal sin su cofre. */
export const members = () => carriers().filter(a => !isStorage(a));

/** Escena del mapa de Chult. */
export const regionScene = () => game.scenes?.get(CONFIG.ToA?.regionSceneId) ?? null;

/** Token del grupo en el mapa de Chult. */
export function partyToken() {
  const p = party(), scene = regionScene();
  if (!p || !scene) return null;
  return scene.tokens.find(t => t.actorId === p.id || t.actor === p) ?? null;
}

/** Clave de hexágono de ToA: «0052-0061». */
export const hexKey = ({ i, j }) => `${String(i).padStart(4, "0")}-${String(j).padStart(4, "0")}`;

/** Terreno y amenaza de un hexágono (océano si no hay datos). */
export function hexData(key) {
  const h = CONFIG.ToA?.HEXES?.[key];
  return { terrain: h?.terrain ?? "ocean", threat: h?.threat ?? null };
}

/** Posición del grupo en la rejilla de Chult. */
export function partyOffset() {
  const token = partyToken(), grid = regionScene()?.grid;
  if (!token || !grid) return null;
  const src = token._source ?? token;
  const center = token.getCenterPoint?.(src) ?? { x: src.x + (token.width * grid.sizeX) / 2, y: src.y + (token.height * grid.sizeY) / 2 };
  return grid.getOffset(center);
}

/** Direcciones en el orden de la brújula y del 1d6 de ToA: N, NE, SE, S, SO, NO. */
export const directions = () => {
  const d = CONST.MOVEMENT_DIRECTIONS;
  return [d.UP, d.UP_RIGHT, d.DOWN_RIGHT, d.DOWN, d.DOWN_LEFT, d.UP_LEFT];
};

/** Hexágono vecino en una dirección (0–5). */
export const neighbor = (offset, dir) => regionScene()?.grid.getShiftedOffset(offset, directions()[dir]) ?? null;

/** Mueve el token del grupo a un hexágono. */
export async function moveTokenTo(offset) {
  const token = partyToken(), grid = regionScene()?.grid;
  if (!token || !grid) return null;
  const { x, y } = grid.getTopLeftPoint(offset);
  return token.update({ x, y });
}

/* ---- ajustes de ToA ---- */
const toaGet = (key, fallback = null) => { try { return game.settings.get(TOA_ID, key); } catch { return fallback; } };
const toaSet = (key, value) => game.settings.set(TOA_ID, key, value);

/** Días desde que se activó el Almero (Maldición de la Muerte). */
export const getDay = () => Number(toaGet("day", 0)) || 0;
export const setDay = (n) => toaSet("day", Math.max(0, Math.round(n)));

/** Cielo en el ajuste de clima de ToA: clear, light, heavy o storm. */
export const getSky = () => toaGet("weather", "light") || "light";
export const setSky = (sky) => toaSet("weather", sky);

export const terrainOverride = () => toaGet("terrain", "") || null;
export const threatOverride = () => toaGet("threat", "") || null;

/** ¿Tiene ToA su «Meatgrinder Mode»? */
export const toaMeatgrinder = () => toaGet("meatgrinder", null);
export const setToaMeatgrinder = (v) => toaSet("meatgrinder", !!v);

/** Ritmo, orientador y «perdidos» en las flags del grupo (las mismas que usa el rastreador oficial). */
export function travelFlags() {
  const p = party();
  return {
    travelPace: p?.getFlag(TOA_ID, "travelPace") ?? "normal",
    navigator: p?.getFlag(TOA_ID, "navigator") ?? null,
    lost: !!p?.getFlag(TOA_ID, "lost")
  };
}
export async function setTravelFlags(patch) {
  const p = party();
  if (!p) return null;
  return p.update({ flags: { [TOA_ID]: patch } });
}
