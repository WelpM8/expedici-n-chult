/**
 * Los lugares que conoce el guía, puestos a trabajar: lo que baja la CD de orientarse si van a uno de ellos, lo que dice al llegar (al
 * DJ, en la tarjeta del lugar), y la tarjeta para contárselo a todos. Los datos, en `data/guide-places.mjs`.
 */
import { loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { KNOWS, KNOWS_DC, knowsPlace, placeOf } from "./data/guide-places.mjs";
import { GUIDES } from "./data/guides.mjs";
import { currentGuide, guideImg, guideName } from "./guides.mjs";
import { PLACE_NOTES, hexesFrom, mapPlaces, placesAt } from "./route.mjs";
import { getState } from "./state.mjs";
import { hexKey, partyOffset } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
export const placeName = (place) => loc(`Places.${place}`);
export const placeSays = (guide, place) => loc(`Guides.${guide}.Places.${place}`);

/** Cómo cuenta hoy ese lugar para ese guía: «sure», «heard» o null. Lo que calla solo cuenta cuando ya confía. */
export function countsAs(guide, place, loyal = false) {
  const how = place ? knowsPlace(guide, place) : null;
  return how === "quiet" ? (loyal ? "sure" : null) : how;
}
/** El destino del grupo, si es un lugar que alguien puede conocer. */
export function destinationPlace(s = getState()) {
  const dest = s.plan?.destination;
  if (!dest) return null;
  return placeOf(dest.label) ?? placesAt(dest.key).map(p => placeOf(p.label)).find(Boolean) ?? null;
}
/** Parte de la CD de orientarse por ir a un lugar que el guía conoce: `[{ label, value }]`. La etiqueta no dice cuál: la ven todos. */
export function placeParts(kind, _ctx, g = currentGuide()) {
  const how = kind === "nav" && g ? countsAs(g.key, destinationPlace(), g.loyal) : null;
  return how ? [{ label: loc(`Guides.Knows.${how === "sure" ? "DCSure" : "DCHeard"}`, { name: guideName(g.key) }), value: KNOWS_DC[how] }] : [];
}

/** Dónde están en el mapa y a cuántos hexágonos: `{ lugar: { key, label, hexes } }`. Los que no salen en el mapa, no están. */
export function placesOnMap() {
  const out = {}, here = partyOffset();
  for (const p of mapPlaces()) { const k = p.camp ? null : placeOf(p.label); if (k && !out[k]) out[k] = { key: p.key, label: p.label, hexes: null }; }
  const far = here ? hexesFrom(hexKey(here), Object.values(out).map(x => x.key)) : new Map();
  for (const x of Object.values(out)) x.hexes = far.get(x.key) ?? null;
  return out;
}

/** El DJ: les cuenta a todos adónde puede llevarlos. Nunca sale lo que se calla. */
export function tellPlaces(guide) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  if (!GUIDES[guide]) return null;
  const list = (how) => (KNOWS[guide][how].length ? `<h4>${esc(loc(`Guides.Knows.${how === "sure" ? "Sure" : "Heard"}`))}</h4>${KNOWS[guide][how].map(k => `<p><strong>${esc(placeName(k))}.</strong> ${esc(placeSays(guide, k))}</p>`).join("")}` : "");
  return postCard(card({ icon: "fa-solid fa-map-location-dot", img: guideImg(guide), kind: "guide", title: guideName(guide), subtitle: loc("Guides.Knows.Title"), body: list("sure") + list("heard") }), { flags: { kind: "guide" } });
}

/** En la tarjeta del DJ al entrar en un lugar: lo que el guía sabe de él. */
function noteOf(places) {
  const g = currentGuide(), known = g ? [...new Set(places.map(p => placeOf(p.label)))].filter(k => k && knowsPlace(g.key, k)) : [];
  return known.map(k => `<p><strong>${esc(loc("Guides.Knows.Said", { name: guideName(g.key), place: placeName(k) }))}</strong> ${esc(placeSays(g.key, k))}</p>`);
}
export function initGuidePlaces() { if (!PLACE_NOTES.includes(noteOf)) PLACE_NOTES.push(noteOf); }
