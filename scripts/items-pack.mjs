/**
 * Compendio «Expedición por Chult · Objetos y pociones»: las pociones de expedición (Explorador, Vigía y Reconstituyente)
 * y los remedios (uno por enfermedad: las seis de la selva y las tres del libro).
 *
 * Igual que el compendio del manual, el módulo lo declara en module.json y el DJ responsable lo rellena al entrar.
 * Cada documento lleva una huella del contenido (`contentHash`) y un `_id` fijo para no romper enlaces ni macros.
 */
import { MODULE_ID } from "./constants.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { isAuthority } from "./socket.mjs";
import { withUnlocked } from "./pack-lock.mjs";

export const ITEMS_PACK = "objetos";
const HASH_PATH = `flags.${MODULE_ID}.contentHash`;

const POTION_IDS = Object.freeze({
  explorer_1: "expPotExplore001",
  explorer_2: "expPotExplore002",
  explorer_3: "expPotExplore003",
  watcher_1: "expPotWatch00001",
  watcher_2: "expPotWatch00002",
  watcher_3: "expPotWatch00003",
  restorative_1: "expPotRestor0001",
  restorative_2: "expPotRestor0002",
  restorative_3: "expPotRestor0003"
});

const REMEDY_IDS = Object.freeze({
  malaria: "expRemedyMalari1",
  dysentery: "expRemedyDysent1",
  bogRot: "expRemedyBogRot1",
  fungal: "expRemedyFungal1",
  flyPox: "expRemedyFlyPox1",
  blinding: "expRemedyBlind01",
  shivering: "expRemedyShiver1",
  leeches: "expRemedyLeech01",
  mist: "expRemedyMist001"
});

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/** Los 9 documentos de pociones de expedición para el compendio. */
export function potionDocs() {
  return Object.keys(EXPEDITION_POTIONS).map(key => {
    const data = potionItemData(key, 1);
    return {
      ...data,
      _id: POTION_IDS[key],
      ownership: { default: 2 }
    };
  });
}

/** Los 6 remedios de la selva para el compendio. */
export function remedyDocs() {
  return Object.keys(REMEDIES).map(key => ({ ...remedyItemData(key, 1), _id: REMEDY_IDS[key], ownership: { default: 2 } }));
}

/** Todo lo que va en el compendio de objetos. */
export const itemDocs = () => [...potionDocs(), ...remedyDocs()];

let running = null;

/**
 * Pone al día el compendio de objetos. Devuelve «missing», «current» o «updated».
 * @param {{force?: boolean}} [options]
 */
export async function syncItemsPack({ force = false } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
  if (!pack) return "missing";
  if (running) return running;
  running = (async () => {
    const docs = itemDocs();
    const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
    const hash = `${version}:${hashString(JSON.stringify(docs)).toString(36)}`;
    const index = await pack.getIndex({ fields: [HASH_PATH] });
    const entries = Array.from(index.values?.() ?? index);
    const current = entries.length === docs.length && entries.every(e => foundry.utils.getProperty(e, HASH_PATH) === hash);
    if (current && !force) return "current";
    for (const d of docs) foundry.utils.setProperty(d, HASH_PATH, hash);
    await withUnlocked(pack, async () => {
      const cls = pack.documentClass;
      const now = await pack.getIndex({ fields: [HASH_PATH] });
      const ids = Array.from(now.values?.() ?? now).map(e => e._id);
      if (ids.length) await cls.deleteDocuments(ids, { pack: pack.collection });
      await cls.createDocuments(docs, { pack: pack.collection, keepId: true, keepEmbeddedIds: true });
    });
    return "updated";
  })();
  try { return await running; } finally { running = null; }
}

/** Al entrar el DJ responsable, sincroniza el compendio de objetos en cola segura. */
export function registerItemsPack() {
  Hooks.once("ready", () => {
    if (!game.user.isGM || !isAuthority()) return;
    setTimeout(() => syncItemsPack().catch(err => console.error(`${MODULE_ID} | compendio de objetos`, err)), 2000);
  });
}
