/**
 * Mapas de Volo (1.83.0): diez lugares pequeños de Chult, dibujados por él y vendidos carísimos en su tienda (Armería y Botica Ampliadas).
 * Solo sitios de paso: nada de los que sostienen la aventura (Omu, Orolunga, Mezro, Hisari, Kir Sabal, Nangalore, Wyrmheart…).
 * `place` es la clave de `guide-places.mjs`; los textos, en `EXP.VoloMap.<lugar>`: `Look` y `Says` los ve quien tiene el mapa; `Errata`,
 * lo que Volo dibujó mal, solo el DJ. Lo que hacen, en `scripts/volo-maps.mjs`.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { expCard, rarityPill } from "./item-card.mjs";

/** Lo que baja la CD de orientarse yendo a su lugar. Lo dice la ficha. */
export const MAP_DC = -2;
/** Id fijo de la actividad «Estudiar» (16 caracteres). */
export const STUDY_ID = "expVoloMapStudy1";
const IMG = "icons/sundries/documents/document-torn-diagram-tan.webp";

const m = (place, _id, cost, rarity) => Object.freeze({ place, _id, cost, rarity });
export const VOLO_MAPS = Object.freeze([
  m("tiryki", "expVoloMapTiryk1", 600, "uncommon"), m("righteous", "expVoloMapRight1", 750, "uncommon"), m("jahaka", "expVoloMapJahak1", 900, "uncommon"),
  m("firefinger", "expVoloMapFiref1", 1200, "uncommon"), m("yellyark", "expVoloMapYelly1", 1500, "uncommon"), m("aldani", "expVoloMapAldan1", 1800, "rare"),
  m("dread", "expVoloMapDread1", 2000, "rare"), m("ash", "expVoloMapAsh001", 2200, "rare"), m("vorn", "expVoloMapVorn01", 2500, "rare"), m("starGoddess", "expVoloMapStarG1", 3000, "rare")
]);
export const VOLO_MAP_BY_PLACE = Object.freeze(Object.fromEntries(VOLO_MAPS.map(x => [x.place, x])));

const placeText = (place) => loc(`Places.${place}`);
export const mapName = (place) => loc("VoloMap.Name", { place: placeText(place) });
/** El lugar del mapa que es ese objeto, o null. */
export const mapOf = (item) => { const p = item?.flags?.[MODULE_ID]?.voloMap; return VOLO_MAP_BY_PLACE[p] ? p : null; };

export function mapItemData(place) {
  const def = VOLO_MAP_BY_PLACE[place];
  if (!def) return null;
  const T = (key, data) => loc(`VoloMap.${key}`, data), trait = (key, data) => `<p><strong>${T(`Trait.${key}`)}.</strong> ${T(`Rule.${key}`, data)}</p>`;
  return {
    _id: def._id, name: mapName(place), type: "equipment", img: IMG, ownership: { default: 2 },
    flags: { [MODULE_ID]: { voloMap: place } },
    system: {
      type: { value: "trinket", baseItem: "" }, rarity: def.rarity, identified: true, quantity: 1, weight: { value: 0.1, units: "lb" }, price: { value: def.cost, denomination: "gp" },
      description: { value: expCard({
        pills: [rarityPill(def.rarity), { text: T("Kind"), kind: "type", icon: "fa-solid fa-map" }, { text: T("Price", { n: def.cost }), kind: "craft", icon: "fa-solid fa-coins" }],
        body: `<p>${T(`${place}.Look`)}</p><blockquote><p><em>${T(`${place}.Says`)}</em></p><p>— Volothamp Geddarm</p></blockquote>`
          + trait("Study") + trait("Course", { n: -MAP_DC }) + trait("Guarantee"),
        source: T("Source")
      }) },
      activities: { [STUDY_ID]: {
        _id: STUDY_ID, type: "utility", name: T("Study"), sort: 0, activation: { type: "minute", value: 1, condition: "", override: false },
        consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true }, duration: { units: "inst", concentration: false, override: false }, range: { units: "self", override: false },
        target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false }, roll: { formula: "", name: "", prompt: false, visible: false }
      } }
    }
  };
}
export const voloMapDocs = () => VOLO_MAPS.map(x => mapItemData(x.place));

/** Para la tienda de Volo: `{ id, cat, en, es, img, rarity, cost }` y los datos de cada uno. Aparte de `chultCatalog`: así no salen en otras tiendas ni en el botín. */
export const voloCatalog = () => VOLO_MAPS.map(x => ({ id: `ec_map_${x.place}`, cat: "maps", en: mapName(x.place), es: mapName(x.place), img: IMG, rarity: x.rarity, cost: x.cost }));
export const buildVoloItem = (id) => (String(id ?? "").startsWith("ec_map_") ? mapItemData(id.slice(7)) : null);
