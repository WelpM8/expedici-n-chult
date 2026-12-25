/**
 * Compendio «Expedición por Chult · Personajes»: las fichas de data/cast.mjs, en el idioma de quien las pone al día. La
 * ficha de un guía entra sola en el mundo al contratarlo (o con su botón), una vez: desde ahí es del DJ y no se toca.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { castDocs, castId } from "./data/cast.mjs";
import { guideActor } from "./guides.mjs";
import { syncDocsPack } from "./items-pack.mjs";
import { isAuthority } from "./socket.mjs";

export const CAST_PACK = "personajes";
export const syncCastPack = (o) => syncDocsPack(CAST_PACK, { docs: castDocs }, o);
const packOf = () => game.packs?.get?.(`${MODULE_ID}.${CAST_PACK}`) ?? null;

/** ¿Tiene ficha en el módulo y todavía no está en el mundo? */
export const canBring = (key) => !!castId(key) && !guideActor(key);

async function folder() {
  const found = game.folders?.find?.(f => f.type === "Actor" && f.getFlag?.(MODULE_ID, "cast"));
  if (found) return found;
  return globalThis.Folder?.create ? Folder.create({ name: loc("Cast.Folder"), type: "Actor", flags: { [MODULE_ID]: { cast: true } } }) : null;
}
let bringing = null;
/** Pone su ficha en el mundo, si no estaba. Devuelve el actor. */
export function bringGuide(key) {
  if (!canBring(key)) return Promise.resolve(guideActor(key));
  return (bringing ??= bringNow(key).finally(() => { bringing = null; }));
}
async function bringNow(key) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const pack = packOf(), id = castId(key);
  if (!pack) throw new Error(loc("Cast.NoPack"));
  let doc = await pack.getDocument(id);
  // Recién instalado, el compendio puede estar aún vacío.
  if (!doc) { await syncCastPack({ force: true }); doc = await pack.getDocument(id); }
  if (!doc) throw new Error(loc("Cast.NoPack"));
  const actor = await game.actors.importFromCompendium(pack, id, { folder: (await folder())?.id ?? null });
  ui.notifications?.info?.(loc("Cast.Brought", { name: actor?.name ?? "" }));
  return actor;
}

export function registerCastPack() {
  Hooks.once("ready", () => {
    if (!game.user.isGM || !isAuthority()) return;
    setTimeout(() => syncCastPack().catch(err => console.error(`${MODULE_ID} | compendio de personajes`, err)), 2500);
  });
  Hooks.on(`${MODULE_ID}.guideHired`, (key) => { if (isAuthority() && canBring(key)) bringGuide(key).catch(err => console.warn(`${MODULE_ID} | ficha del guía`, err)); });
}
