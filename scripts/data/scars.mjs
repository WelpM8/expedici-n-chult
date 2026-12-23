/**
 * Marcas que el clima deja en el mapa: qué suceso las hace, cuánto duran (en días), a cuántos hexágonos vecinos llegan y
 * lo que cambian mientras duran. Datos puros.
 *
 * `mods`: partes de CD por tipo (`nav`, `forage`, `hunt`, `water`, `explore`, `fish`). `slow`: entrar a pie gasta un
 * hexágono más de los de hoy. `canoe`: se puede cruzar en canoa aunque no haya río. `rainRaw`: el agua recogida no es
 * potable. `spread`: vecinos y los terrenos por los que se extiende.
 */
const GREEN = ["jungle", "grassland", "hill", "swamp"];
export const SCARS = Object.freeze({
  burned: { icon: "fa-solid fa-fire", color: "#c4482a", days: 12, spread: [2, ["jungle", "grassland"]], events: ["wildfire"], mods: { nav: -2, forage: 4, hunt: 4, explore: -2 } },
  flooded: { icon: "fa-solid fa-water", color: "#2f7fb5", days: 4, spread: [2, ["river", "swamp", "jungle", "lake"]], events: ["flashFlood", "deluge", "floodedForest", "swampTide", "leechMonsoon"], slow: true, canoe: true, mods: { water: -2, forage: 2, fish: -2 } },
  ash: { icon: "fa-solid fa-volcano", color: "#8d8a86", days: 6, spread: [3, null], events: ["volcanicAsh", "ashSquall", "emberRain"], rainRaw: true, mods: { forage: 3, water: 3, hunt: 2 } },
  felled: { icon: "fa-solid fa-hill-rockslide", color: "#8a5a2e", days: 8, spread: [1, GREEN.concat("mountain")], events: ["mudslide", "earthTremor", "treefall", "sinkholeRain"], slow: true, mods: { nav: 3, explore: -2 } },
  stripped: { icon: "fa-solid fa-locust", color: "#a99a3a", days: 10, spread: [2, GREEN], events: ["locustStorm", "famineBlight"], mods: { forage: 5, hunt: 3 } },
  bloom: { icon: "fa-solid fa-seedling", color: "#4ea65d", days: 6, spread: [1, ["jungle", "swamp"]], events: ["jungleBloom", "mushroomFlush"], mods: { forage: -4 } }
});
export const SCAR_KINDS = Object.freeze(Object.keys(SCARS));
/** Marca que deja un suceso, o null. */
export const scarOf = (event) => SCAR_KINDS.find(k => SCARS[k].events.includes(event)) ?? null;
