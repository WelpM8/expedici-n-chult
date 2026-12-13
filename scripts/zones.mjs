/**
 * Zonas: el terreno de ToA y, en la jungla, la distancia a la costa.
 *   jungla a 1–3 hexágonos de costa o lago → jungla costera; 4–6 → jungla; 7 o más → jungla profunda.
 *   La amenaza mayor de no-muertos sube la jungla un nivel.
 */
import { hexData, hexKey, partyOffset, party, regionScene, terrainOverride, threatOverride } from "./toa.mjs";

const JUNGLE_LEVELS = ["coastalJungle", "jungle", "deepJungle"];
const DIRECT = new Set(["coast", "lake", "river", "grassland", "hill", "swamp", "mountain", "wasteland", "ruins", "ocean"]);
let cache = null;

/** Distancia (en hexágonos) de cada hexágono con datos a la costa o un lago. Se calcula una vez. */
export function coastDistance() {
  if (cache) return cache;
  const hexes = CONFIG.ToA?.HEXES, grid = regionScene()?.grid;
  const dist = new Map();
  if (!hexes || !grid?.getAdjacentOffsets) return dist;
  const queue = [];
  for (const [key, h] of Object.entries(hexes)) {
    if (h.terrain === "coast" || h.terrain === "lake") { dist.set(key, 0); queue.push(key); }
  }
  for (let q = 0; q < queue.length; q++) {
    const key = queue[q], [i, j] = key.split("-").map(Number), d = dist.get(key);
    for (const n of grid.getAdjacentOffsets({ i, j })) {
      const nk = hexKey(n);
      if (!(nk in hexes) || dist.has(nk)) continue;
      dist.set(nk, d + 1);
      queue.push(nk);
    }
  }
  cache = dist;
  return dist;
}

/** Olvida la distancia calculada (si cambian los hexágonos). */
export const resetZones = () => { cache = null; };

/** Zona a partir del terreno, la amenaza y la distancia a la costa. */
export function zoneFor(terrain, threat, distance) {
  if (terrain !== "jungle") return DIRECT.has(terrain) ? terrain : "ocean";
  let level = distance == null ? 1 : distance <= 3 ? 0 : distance <= 6 ? 1 : 2;
  if (threat === "greater") level = Math.min(2, level + 1);
  return JUNGLE_LEVELS[level];
}

/** Zona de un hexágono por su clave. */
export function zoneOfHex(key) {
  const { terrain, threat } = hexData(key);
  return zoneFor(terrain, threat, coastDistance().get(key));
}

/** Zona donde está el grupo, con los cambios a mano del rastreador de ToA. Null si no hay grupo o token. */
export function currentZone() {
  if (!party()) return null;
  const offset = partyOffset();
  if (!offset) return null;
  const key = hexKey(offset), data = hexData(key);
  const tOver = terrainOverride(), thOver = threatOverride();
  const terrain = tOver ?? data.terrain;
  const threat = thOver ? (thOver === "none" ? null : thOver) : data.threat;
  return { zone: zoneFor(terrain, threat, coastDistance().get(key)), terrain, threat, key, offset, override: !!(tOver || thOver) };
}
