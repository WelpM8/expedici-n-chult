/**
 * Lo que el guía y las marcas del mapa cambian en las CD del día. `computeDC` lo pide por su cuenta (DC_SOURCES), así lo
 * ven igual la tirada, el Panel, el HUD y las ventanas de la marcha y del campamento.
 */
import { loc } from "./constants.mjs";
import { SCARS } from "./data/scars.mjs";
import { pathParts } from "./city-notes.mjs";
import { DC_SOURCES } from "./dcs.mjs";
import { guideParts } from "./guides.mjs";
import { initGuidePlaces, placeParts } from "./guide-places.mjs";
import { initVoloMaps, mapParts } from "./volo-maps.mjs";
import { scarAt } from "./scars.mjs";
import { getDay, hexKey, partyOffset } from "./toa.mjs";

/** Marca del hexágono donde está el grupo, si viene de otro día (la de hoy ya la cuenta su suceso), o null. */
export function scarHere(day = getDay()) {
  const off = partyOffset();
  const s = off ? scarAt(hexKey(off), { day }) : null;
  return s && s.from < day ? s : null;
}

export function scarParts(kind) {
  const s = scarHere(), value = SCARS[s?.kind]?.mods?.[kind];
  return value ? [{ label: loc(`Scar.${s.kind}.Name`), value }] : [];
}

export function initTripMods() {
  DC_SOURCES.push((kind) => scarParts(kind), (kind, ctx) => guideParts(kind, ctx), placeParts, (kind) => mapParts(kind), (kind) => pathParts(kind));
  initGuidePlaces();
  initVoloMaps();
}
