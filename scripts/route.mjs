/**
 * Viaje con destino: el DJ elige adónde va el grupo (un lugar del mapa o un hexágono), el panel dice cuánto falta y
 * hacia dónde, y «Avanzar por la ruta» mueve al grupo solo, hexágono a hexágono, hasta que se acaban los del día,
 * sale un encuentro o llegan. La ruta evita el mar (en canoa, sólo ríos, lagos y pantanos).
 *
 * Si el grupo está perdido, la ruta se sigue recalculando desde donde está de verdad, pero el d6 secreto decide
 * adónde van en cada paso.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { exclusive, getState, log, updateState } from "./state.mjs";
import { canoeFlooded } from "./scars.mjs";
import { allCamps } from "./named-camps.mjs";
import { getDay, hexData, hexKey, neighbor, partyOffset, regionScene } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const toOffset = (key) => { const [i, j] = String(key ?? "").split("-").map(Number); return Number.isFinite(i) && Number.isFinite(j) ? { i, j } : null; };
const WATER = new Set(["river", "lake", "swamp"]);

const passable = (key, means) => {
  const t = hexData(key).terrain;
  if (t === "ocean") return false;
  return means === "canoe" ? WATER.has(t) || canoeFlooded(key) : true;
};

/**
 * Camino más corto (en hexágonos) de `fromKey` a `toKey`.
 * @returns {{path: string[], dirs: number[], blocked: boolean, length: number}}
 */
export function routeTo(fromKey, toKey, { means = "foot", max = 5000 } = {}) {
  const none = { path: [fromKey], dirs: [], blocked: true, length: 0 };
  if (!fromKey || !toKey) return none;
  if (fromKey === toKey) return { path: [fromKey], dirs: [], blocked: false, length: 0 };
  if (!passable(toKey, means === "canoe" ? "foot" : means)) return none;
  const prev = new Map([[fromKey, null]]);
  const queue = [fromKey];
  while (queue.length && prev.size < max) {
    const key = queue.shift();
    const o = toOffset(key);
    for (let d = 0; d < 6; d++) {
      const n = neighbor(o, d);
      if (!n) continue;
      const k = hexKey(n);
      if (prev.has(k)) continue;
      // En canoa, el destino puede estar en la orilla aunque no sea agua.
      if (!passable(k, means) && !(k === toKey && means === "canoe")) continue;
      prev.set(k, { from: key, dir: d });
      if (k === toKey) { queue.length = 0; break; }
      queue.push(k);
    }
  }
  if (!prev.has(toKey)) return none;
  const path = [toKey], dirs = [];
  for (let k = toKey; prev.get(k); k = prev.get(k).from) { dirs.unshift(prev.get(k).dir); path.unshift(prev.get(k).from); }
  return { path, dirs, blocked: false, length: dirs.length };
}

/** Hexágonos desde uno a varios, a pie y de una sola vez: `Map(clave → cuántos)`. Los que no tienen camino, no están. */
export function hexesFrom(fromKey, targets) {
  const want = new Set(targets), far = new Map(), seen = new Set([fromKey]);
  let edge = [fromKey];
  for (let n = 0; edge.length && far.size < want.size; n++) {
    const next = [];
    for (const key of edge) {
      if (want.has(key)) far.set(key, n);
      for (let d = 0; d < 6; d++) {
        const o = neighbor(toOffset(key), d), k = o && hexKey(o);
        if (k && !seen.has(k)) { seen.add(k); if (passable(k, "foot")) next.push(k); }
      }
    }
    edge = next;
    if (seen.size > 20000) break;
  }
  return far;
}

/** Lugares del mapa de Chult (sus notas) y los campamentos con nombre, con su hexágono. */
export function mapPlaces() {
  const scene = regionScene();
  if (!scene?.notes) return [];
  const out = allCamps().map(c => ({ id: `camp:${c.id}`, label: c.name, key: c.key, uuid: null, camp: true }));
  for (const n of scene.notes) {
    const label = n.text || n.label || n.entry?.name || n.page?.name || "";
    if (!label) continue;
    const off = scene.grid.getOffset({ x: n.x, y: n.y });
    out.push({ id: n.id, label, key: hexKey(off), uuid: n.page?.uuid ?? n.entry?.uuid ?? (n.entryId ? `JournalEntry.${n.entryId}` : null) });
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, game.i18n?.lang ?? "es"));
}

/** Lugares que hay en un hexágono. */
export const placesAt = (key) => mapPlaces().filter(p => p.key === key);

/** Fija (o quita, con `null`) el destino. */
export async function setDestination(key, label = null) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const dest = key ? { key, label: label || key } : null;
  await updateState({ plan: { destination: dest } });
  await log("route", dest ? loc("Route.LogSet", { label: dest.label, key }) : loc("Route.LogClear"));
  return dest;
}

/** Ruta de hoy hasta el destino, desde donde está el grupo. */
export function currentRoute(state = getState()) {
  const dest = state.plan?.destination;
  const here = partyOffset();
  if (!dest || !here) return null;
  const means = state.stormGo && state.plan.means === "canoe" ? "foot" : state.plan.means;
  return { dest, here: hexKey(here), ...routeTo(hexKey(here), dest.key, { means }) };
}

/** Días que faltan, más o menos (hexágonos al día según el ritmo y el medio). */
export function daysFor(length, { pace = "normal", means = "foot" } = {}) {
  const perDay = (means === "canoe" ? 2 : 1) + (pace === "fast" ? 0.5 : pace === "slow" ? -0.5 : 0);
  return Math.max(1, Math.ceil(length / Math.max(0.5, perDay)));
}

/**
 * Avanza solo por la ruta. Devuelve cuántos hexágonos ha movido. Se para al acabarse los del día, con un encuentro,
 * al llegar (tarjeta de llegada y destino cumplido) o si no hay camino.
 */
export function advanceRoute() { return exclusive(advanceRouteImpl); }

async function advanceRouteImpl() {
  const { stepCore } = await import("./day.mjs");
  let moved = 0;
  for (;;) {
    const s = getState();
    if (s.phase !== PHASE.TRAVEL || s.stopped || s.hexes.moved >= s.hexes.allowed) break;
    const r = currentRoute(s);
    if (!r) break;
    if (r.blocked) { ui.notifications?.warn(loc("Route.Blocked")); break; }
    if (r.length === 0) break;
    const res = await stepCore(r.dirs[0]);
    if (res?.blocked) break;
    moved++;
    if (!getState().plan?.destination) break; // ha llegado
  }
  return moved;
}

/** Si el grupo ha llegado a su destino: tarjeta para el DJ y destino cumplido. */
export async function checkArrival() {
  const s = getState();
  const dest = s.plan?.destination;
  const here = partyOffset();
  if (!dest || !here || hexKey(here) !== dest.key) return false;
  await postCard(card({ icon: "fa-solid fa-flag-checkered", kind: "arrival", tone: "good", title: loc("Route.ArrivedTitle"),
    body: `<p>${esc(loc("Route.Arrived", { label: dest.label }))}</p><p class="exp-hint">${esc(loc("Route.ArrivedHint"))}</p>` }), { gmOnly: true, flags: { kind: "arrival" } });
  await updateState({ plan: { destination: null } });
  await log("route", loc("Route.Arrived", { label: dest.label }));
  Hooks.callAll(`${MODULE_ID}.arrived`, dest);
  return true;
}

/** Lo que otros añaden a esa tarjeta: `(lugares) => [html]`. */
export const PLACE_NOTES = [];
/** Tarjeta del DJ al entrar en un hexágono con lugares del mapa (una vez por día y lugar). */
export async function announcePlaces(key) {
  const here = placesAt(key);
  if (!here.length) return [];
  const s = getState();
  const seen = new Set(s.placesSeen ?? []);
  const fresh = here.filter(p => !seen.has(p.id));
  if (!fresh.length) return [];
  const links = fresh.map(p => p.uuid ? `<a class="content-link" draggable="true" data-link data-uuid="${esc(p.uuid)}"><i class="fa-solid fa-map-pin"></i> ${esc(p.label)}</a>` : `<strong>${esc(p.label)}</strong>`).join(", ");
  await postCard(card({ icon: "fa-solid fa-map-location-dot", kind: "place", title: loc("Route.PlaceTitle"), subtitle: key,
    body: `<p>${links}</p>${PLACE_NOTES.flatMap(fn => fn(fresh)).join("")}<p class="exp-hint">${esc(loc("Route.PlaceHint"))}</p>` }), { gmOnly: true, flags: { kind: "place" } });
  await updateState({ placesSeen: [...seen, ...fresh.map(p => p.id)] });
  Hooks.callAll(`${MODULE_ID}.places`, fresh);
  return fresh;
}

/* -------------------------------------------- */
/*  Rastro en el mapa                           */
/* -------------------------------------------- */

/** Días que dura cada línea en el mapa; 0, hasta que se borre a mano. */
export const TRAIL_DAYS = Object.freeze([0, 3, 5, 10, 20, 30]);
const trailMode = () => { try { return game.settings.get(MODULE_ID, "trail") ?? "gm"; } catch { return "gm"; } };
export const trailDays = () => { try { return Math.max(0, Number(game.settings.get(MODULE_ID, "trailDays")) || 0); } catch { return 0; } };
const trailDrawings = (scene = regionScene()) => [...(scene?.drawings ?? [])].filter(d => d.flags?.[MODULE_ID]?.trail !== undefined);
const ageOf = (d, day) => Math.max(0, day - (Number(d.flags[MODULE_ID].trail) || 0));
/** Cuántas líneas hay dibujadas. */
export const trailCount = () => trailDrawings().length;
/** Lo que se ve una línea de `age` días cuando duran `keep`: se va apagando. */
export const trailAlpha = (age, keep = trailDays()) => keep > 0 ? Math.round((0.85 - 0.6 * Math.min(1, age / keep)) * 100) / 100 : 0.85;

let trailWork = Promise.resolve();
/** Un cambio detrás de otro: dos a la vez borrarían la misma línea dos veces. */
const inTurn = (fn) => { const run = trailWork.then(fn); trailWork = run.catch(() => {}); return run; };

/** Dibuja el camino del día en el mapa de Chult (según el ajuste «Rastro»). Si ese día ya tenía línea, la cambia. */
export const drawTrail = (path, day) => inTurn(() => drawTrailNow(path, day));
async function drawTrailNow(path, day) {
  const mode = trailMode();
  const scene = regionScene();
  if (mode === "none" || !scene || (path?.length ?? 0) < 2) return null;
  await removeTrails(d => d.flags[MODULE_ID].trail === day);
  const pts = path.map(k => scene.grid.getCenterPoint(toOffset(k)));
  const x0 = Math.min(...pts.map(p => p.x)), y0 = Math.min(...pts.map(p => p.y));
  const x1 = Math.max(...pts.map(p => p.x)), y1 = Math.max(...pts.map(p => p.y));
  const [drawing] = await scene.createEmbeddedDocuments("Drawing", [{
    x: x0, y: y0, shape: { type: "p", width: x1 - x0, height: y1 - y0, points: pts.flatMap(p => [p.x - x0, p.y - y0]) },
    strokeWidth: 8, strokeColor: "#d27a24", strokeAlpha: 0.85, fillAlpha: 0, hidden: mode === "gm", locked: true,
    author: game.user.id, flags: { [MODULE_ID]: { trail: day } }
  }]);
  return drawing ?? null;
}

async function removeTrails(which = () => true) {
  const ids = trailDrawings().filter(which).map(d => d.id);
  if (ids.length) await regionScene().deleteEmbeddedDocuments("Drawing", ids);
  return ids.length;
}

/** Borra los rastros dibujados: todos o, con `day`, solo el de ese día. */
export const clearTrails = ({ day = null } = {}) => inTurn(() => removeTrails(day === null ? undefined : d => d.flags[MODULE_ID].trail === day));

/** Al amanecer (y si cambian los ajustes): quita las líneas que ya cumplieron sus días y apaga un poco las demás. */
export const fadeTrails = (day = getDay()) => inTurn(async () => {
  const keep = trailDays(), mode = trailMode();
  const gone = keep > 0 ? await removeTrails(d => ageOf(d, day) >= keep) : 0;
  const updates = trailDrawings().map(d => ({ _id: d.id, strokeAlpha: trailAlpha(ageOf(d, day), keep), hidden: mode === "none" ? !!d.hidden : mode === "gm", was: d }))
    .filter(u => Math.abs((Number(u.was.strokeAlpha) || 0) - u.strokeAlpha) > 0.005 || !!u.was.hidden !== u.hidden).map(({ was, ...u }) => u);
  if (updates.length) await regionScene().updateEmbeddedDocuments("Drawing", updates);
  return gone;
});

/** Olvida los hexágonos ya pisados (sin ventaja al orientarse en ellos). Los de hoy se quedan. */
export async function forgetGround() {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const s = getState(), today = s.phase === PHASE.TRAVEL ? [...new Set(s.hexes?.path ?? [])] : [];
  const n = (s.visitedHexes ?? []).filter(k => !today.includes(k)).length;
  await updateState({ visitedHexes: today, ...(s.ground ? { ground: { ...s.ground, known: false } } : {}) });
  return n;
}
