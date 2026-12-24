/**
 * Mejoras de un campamento con nombre. `cost`: trabajos que pide (un éxito de «Construir» es uno; superar la CD por 5 o
 * más, dos). Lo demás es lo que hace mientras el grupo duerme allí:
 * `shelter`/`fire`: esas CD; `boil`: con fuego, hierve toda el agua; `night`: lo que sube el d20 de un encuentro
 * nocturno; `watchNight`: vigías; `rain`: galones por día de lluvia que guarda en ausencia, y `rainMax` su tope;
 * `keepFood`: libras de comida fresca que no se estropean; `noMosquitoes`: esa noche no hay fiebres de mosquito ni pies
 * empapados; `comfort`: anima al grupo; `forage`: esa CD; `stash`: guarda comida y agua; `needs`: pide otra antes.
 */
export const UPGRADES = Object.freeze({
  hearth: { icon: "fa-solid fa-fire-burner", cost: 1, fire: -5, boil: true },
  hammocks: { icon: "fa-solid fa-bed", cost: 1, noMosquitoes: true },
  stash: { icon: "fa-solid fa-box-archive", cost: 1, stash: true },
  shrine: { icon: "fa-solid fa-gopuram", cost: 1, comfort: true },
  roof: { icon: "fa-solid fa-house-chimney", cost: 2, shelter: -5 },
  tower: { icon: "fa-solid fa-tower-observation", cost: 2, watchNight: 5 },
  cistern: { icon: "fa-solid fa-bucket", cost: 2, rain: 8, rainMax: 40 },
  smokehouse: { icon: "fa-solid fa-drumstick-bite", cost: 2, keepFood: 20 },
  garden: { icon: "fa-solid fa-seedling", cost: 2, forage: -3 },
  palisade: { icon: "fa-solid fa-shield-halved", cost: 3, night: 2 }
});
export const UPGRADE_KEYS = Object.freeze(Object.keys(UPGRADES));
/** CD de «Construir». */
export const BUILD_DC = 12;
/** CD de «Contar historias». */
export const TALES_DC = 12;
