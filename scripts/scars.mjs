/**
 * El clima deja huella: hexágonos quemados, anegados, con ceniza, cortados, pelados por la langosta o en flor. Se guardan
 * en `journey.hexes`, se dibujan en el mapa de Chult y, mientras duran, cambian las CD y el paso por ellos.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { SCARS, scarOf } from "./data/scars.mjs";
import { getSetting, readRules } from "./settings.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { getDay, hexData, hexKey, neighbor, regionScene } from "./toa.mjs";
import { log } from "./state.mjs";

const toOffset = (key) => { const [i, j] = String(key ?? "").split("-").map(Number); return Number.isFinite(i) && Number.isFinite(j) ? { i, j } : null; };
const on = () => { try { return readRules().extras?.mapScars !== false; } catch { return false; } };

/** Marca vigente de un hexágono: `{ kind, from, until, left }` o null. */
export function scarAt(key, { journey = readJourney(), day = getDay() } = {}) {
  if (!key || !on()) return null;
  const s = journey.hexes?.[key];
  return s && SCARS[s.kind] && s.until >= day ? { ...s, left: s.until - day + 1 } : null;
}

/** ¿Se puede cruzar en canoa por estar anegado? */
export const canoeFlooded = (key) => !!SCARS[scarAt(key)?.kind]?.canoe;

/** Marca el hexágono del suceso y algunos vecinos por los que se extiende. Devuelve las claves marcadas. */
export async function markScars(event, key, { rand = Math.random } = {}) {
  const kind = scarOf(event), day = getDay();
  if (!kind || !key || !on() || hexData(key).terrain === "ocean") return [];
  const { days, spread: [n, terrains] } = SCARS[kind];
  const o = toOffset(key);
  const near = [];
  for (let d = 0; o && d < 6; d++) {
    const to = neighbor(o, d);
    if (!to) continue;
    const k = hexKey(to), { terrain } = hexData(k);
    if (terrain !== "ocean" && (!terrains || terrains.includes(terrain))) near.push(k);
  }
  for (let i = near.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [near[i], near[j]] = [near[j], near[i]]; }
  const keys = [key, ...near.filter(k => k !== key).slice(0, n)];
  const hexes = Object.fromEntries(keys.map(k => [k, { kind, from: day, until: day + days - 1 }]));
  await updateJourney({ hexes });
  await log("weather", loc("Scar.Log", { what: loc(`Scar.${kind}.Name`), n: keys.length }));
  await drawScars();
  return keys;
}

/** Quita las marcas que ya pasaron (al amanecer) y pone al día el mapa. */
export async function fadeScars(day = getDay()) {
  const gone = Object.entries(readJourney().hexes ?? {}).filter(([, s]) => !(s?.until >= day)).map(([k]) => k);
  if (gone.length) await updateJourney({ hexes: Object.fromEntries(gone.map(k => [k, null])) });
  await drawScars();
  return gone;
}

/** Quita una marca (o todas) a mano. */
export async function clearScars(key = null) {
  const keys = key ? [key] : Object.keys(readJourney().hexes ?? {});
  await updateJourney({ hexes: Object.fromEntries(keys.map(k => [k, null])) });
  await drawScars();
  return keys.length;
}

/* -------------------------------------------- */
/*  En el mapa                                  */
/* -------------------------------------------- */

/** Dibujo de un hexágono marcado. */
function drawingFor(scene, key, s, hidden) {
  const pts = scene.grid.getVertices?.(toOffset(key));
  if (!pts?.length) return null;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const x = Math.min(...xs), y = Math.min(...ys), { color } = SCARS[s.kind];
  return {
    x, y, shape: { type: "p", width: Math.max(...xs) - x, height: Math.max(...ys) - y, points: [...pts, pts[0]].flatMap(p => [p.x - x, p.y - y]) },
    fillType: 1, fillColor: color, fillAlpha: 0.28, strokeWidth: 3, strokeColor: color, strokeAlpha: 0.7, hidden, locked: true,
    author: game.user.id, flags: { [MODULE_ID]: { scar: key, kind: s.kind } }
  };
}

let drawing = Promise.resolve();
/** Pone los dibujos del mapa al día: solo toca los que cambian. */
export const drawScars = () => (drawing = drawing.then(drawScarsNow).catch(err => console.warn(`${MODULE_ID} | marcas del mapa`, err)));

async function drawScarsNow() {
  const scene = regionScene();
  if (!scene?.drawings || !scene.createEmbeddedDocuments) return 0;
  let mode = "all";
  try { mode = getSetting("scarsMap") ?? "all"; } catch { mode = "all"; }
  const day = getDay(), hidden = mode === "gm";
  const want = mode === "none" || !on() ? {} : Object.fromEntries(Object.entries(readJourney().hexes ?? {}).filter(([, s]) => SCARS[s?.kind] && s.until >= day));
  const drop = [], have = new Set();
  for (const d of scene.drawings) {
    const f = d.flags?.[MODULE_ID];
    if (f?.scar === undefined) continue;
    if (want[f.scar]?.kind === f.kind && !!d.hidden === hidden && !have.has(f.scar)) have.add(f.scar);
    else drop.push(d.id);
  }
  if (drop.length) await scene.deleteEmbeddedDocuments("Drawing", drop);
  const docs = Object.entries(want).filter(([k]) => !have.has(k)).map(([k, s]) => drawingFor(scene, k, s, hidden)).filter(Boolean);
  if (docs.length) await scene.createEmbeddedDocuments("Drawing", docs);
  return docs.length;
}
