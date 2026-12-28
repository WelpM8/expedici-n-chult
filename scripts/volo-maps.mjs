/**
 * Lo que hacen los mapas de Volo: bajan la CD de orientarse si el grupo lleva el del sitio al que va, y al estudiarlos el DJ recibe dónde
 * está, a cuántos hexágonos, lo que Volo dibujó mal y un botón para ponerlo de destino. Al jugador no se le dice nada: lo cuenta el DJ.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { MAP_DC, mapName, mapOf } from "./data/volo-maps.mjs";
import { placeOf } from "./data/guide-places.mjs";
import { destinationPlace, placeName, placesOnMap } from "./guide-places.mjs";
import { dirLabel } from "./navigation.mjs";
import { PLACE_NOTES, setDestination } from "./route.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { carriers, partyOffset, regionScene, travelFlags } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (key, data) => loc(`VoloMap.${key}`, data);

/** Los lugares de los que el grupo lleva mapa (también en el cofre). */
export const mapsCarried = () => new Set(carriers().flatMap(a => [...(a.items ?? [])]).filter(i => (Number(i.system?.quantity) || 0) > 0).map(mapOf).filter(Boolean));

/** Parte de la CD de orientarse: `[{ label, value }]`. Dos mapas iguales no suman dos veces; con lo que sepa el guía, sí. */
export function mapParts(kind) {
  const place = kind === "nav" ? destinationPlace() : null;
  return place && mapsCarried().has(place) ? [{ label: T("DC"), value: MAP_DC }] : [];
}

/** Hacia dónde queda un hexágono desde el grupo: una de las seis direcciones de la brújula, o "" si están encima. */
export function headingTo(key) {
  const here = partyOffset(), grid = regionScene()?.grid, [i, j] = String(key).split("-").map(Number);
  if (!here || !grid?.getCenterPoint || (here.i === i && here.j === j)) return "";
  const a = grid.getCenterPoint(here), b = grid.getCenterPoint({ i, j }), deg = (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI;
  return dirLabel(((Math.round(deg / 60) % 6) + 6) % 6);
}

/** DJ: alguien estudia un mapa. Tarjeta solo suya: dónde está, si andan perdidos, lo que Volo dibujó mal y el botón de destino. */
export async function studied({ actorId, place }, from = null) {
  const actor = game.actors?.get?.(actorId), user = game.users?.get?.(from);
  if (!isAuthority() || !actor || !place) return false;
  if (from && !(user?.isGM || actor.testUserPermission?.(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  const at = placesOnMap()[place], heading = at ? headingTo(at.key) : "";
  const where = !at ? T("NotOnMap", { place: placeName(place) }) : at.hexes === 0 ? T("Here") : at.hexes === null ? T("NoWay", { dir: heading }) : T(at.hexes === 1 ? "WhereOne" : "Where", { n: at.hexes, dir: heading });
  await postCard(card({ icon: "fa-solid fa-map", kind: "place", title: mapName(place), subtitle: T("StudiedBy", { name: actor.name }),
    body: `<p>${esc(where)}</p>${travelFlags().lost && partyOffset() ? `<p>${esc(T("Lost"))}</p>` : ""}<p><strong>${esc(T("ErrataTitle"))}</strong> ${esc(T(`${place}.Errata`))}</p><p class="exp-hint">${esc(T("Tell"))}</p>`,
    buttons: at ? [{ action: "exp-volo-map", label: T("Go", { place: placeName(place) }), icon: "fa-solid fa-flag-checkered", data: { hex: at.key, place }, gmOnly: true }] : [] }), { gmOnly: true, flags: { kind: "place" } });
  return true;
}

/** En la tarjeta del DJ al entrar en un lugar del que llevan mapa: lo que Volo dibujó mal. */
function noteOf(places) {
  const held = mapsCarried();
  return [...new Set(places.map(p => placeOf(p.label)))].filter(k => k && held.has(k)).map(k => `<p><strong>${esc(T("ErrataTitle"))}</strong> ${esc(T(`${k}.Errata`))}</p>`);
}

export function initVoloMaps() {
  if (!PLACE_NOTES.includes(noteOf)) PLACE_NOTES.push(noteOf);
  register("voloMapStudied", studied);
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const item = activity?.item, actor = item?.actor, place = mapOf(item);
    if (place && actor?.isOwner) asGM("voloMapStudied", { actorId: actor.id, place }).catch(err => console.warn(`${MODULE_ID} | mapa de Volo`, err));
  });
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _message, button) => {
    if (action !== "exp-volo-map" || !game.user.isGM) return;
    const { hex, place } = button.dataset, name = placesOnMap()[place]?.label ?? placeName(place);
    try { await setDestination(hex, name); ui.notifications?.info?.(loc("Guides.Knows.Gone", { place: name })); }
    catch (err) { ui.notifications?.error?.(err.message); }
  });
}
