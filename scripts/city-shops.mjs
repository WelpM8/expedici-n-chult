/**
 * Las tiendas de Puerto Nyanzaru (1.84.0): qué mercaderes de *Armería y Botica Ampliadas* están abiertos en la ciudad. El DJ los marca (o
 * los crea de una plantilla) y todos los ven en la tarjeta del mapa y en la ventana. Aquí no hay precios ni género: son de Armería.
 */
import { MODULE_ID } from "./constants.mjs";
import { C, cityConf, cityOf, needGM, setCityConf } from "./city.mjs";
import { isAuthority } from "./socket.mjs";
import { getDay } from "./toa.mjs";

const AA = () => globalThis.ArmasAmpliadas;
/** "" sin Armería, "old" con una versión que aún no sabe abrir tiendas desde fuera, "ok". */
export const shopsState = () => (!AA() ? "" : typeof AA().merchants === "function" ? "ok" : "old");
const ICONS = { expedition: "fa-solid fa-campground", smith: "fa-solid fa-hammer", arcanist: "fa-solid fa-hat-wizard", alchemist: "fa-solid fa-flask", jeweler: "fa-solid fa-gem", tavern: "fa-solid fa-beer-mug-empty", gunsmith: "fa-solid fa-gun", weaponsDealer: "fa-solid fa-khanda", monsterHunter: "fa-solid fa-paw", blackMarket: "fa-solid fa-mask", herbalist: "fa-solid fa-leaf", chultTrader: "fa-solid fa-umbrella", volo: "fa-solid fa-feather-pointed" };
export const shopIcon = (specialty) => ICONS[specialty] ?? "fa-solid fa-store";
/** ¿Les venden hoy en el mercado negro? Hay que habérselo ganado en los bajos fondos. */
export const marketToday = () => cityOf().market?.day === getDay();
/** Los mercaderes del DJ, con `open` si están en la ciudad: `[{ id, name, specialty, label, open }]`. */
export function allShops() {
  if (shopsState() !== "ok") return [];
  const open = cityConf().shops;
  try { return AA().merchants().map(m => ({ ...m, open: open.includes(m.id) || (m.specialty === "blackMarket" && marketToday()) })); } catch (err) { console.warn("expedicion-chult | tiendas", err); return []; }
}
export const openShops = () => allShops().filter(m => m.open);
export async function toggleShop(id, on) { needGM(); const now = cityConf().shops.filter(x => x !== id); await setCityConf({ shops: on ? [...now, id] : now }); }
/** Las plantillas de una especialidad que aún no tiene nadie en la ciudad. */
export function shopPresets() { const have = new Set(allShops().map(m => m.specialty)); try { return shopsState() === "ok" ? AA().merchantPresets().filter(p => !have.has(p.specialty)) : []; } catch { return []; } }
export async function addShop(preset) { needGM(); const id = await AA()?.addMerchant?.(preset); if (!id) throw new Error(C("Err.What")); await toggleShop(id, true); return id; }
/** Abre la tienda en esta pantalla. */
export function visitShop(id, actor = null) {
  if (!game.user.isGM && !openShops().some(m => m.id === id)) throw new Error(C("Err.ShopShut"));
  return AA()?.openMerchant?.(id, actor) ?? null;
}

/** Al ganarse el mercado negro, si el DJ no tiene a nadie que lo lleve, se crea el de la plantilla. */
export function initShops() {
  Hooks.on(`${MODULE_ID}.cityMarket`, () => {
    if (!isAuthority() || shopsState() !== "ok" || allShops().some(m => m.specialty === "blackMarket")) return;
    Promise.resolve(AA().addMerchant("blackMarketShop")).then(() => Hooks.callAll(`${MODULE_ID}.journeyChanged`)).catch(err => console.warn("expedicion-chult | mercado negro", err));
  });
}
