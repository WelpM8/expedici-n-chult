/**
 * Compendio «Expedición por Chult · Manual y reglas»: el manual del módulo y el journal de reglas.
 *
 * Como en Heridas Graves, el módulo no trae bases de datos precompiladas: el compendio está declarado en
 * module.json y el DJ responsable lo rellena al entrar. Cada documento lleva una huella del contenido (versión y
 * texto); si no coincide, se rehace. Los ids son fijos, así que los enlaces al compendio no se rompen.
 */
import { MODULE_ID } from "./constants.mjs";
import { MANUAL_NAME, MANUAL_PAGES, changelogPage } from "./data/manual-pages.mjs";
import { UPDATE_NOTES } from "./update-notes.mjs";
import { isAuthority } from "./socket.mjs";
import { withUnlocked } from "./pack-lock.mjs";

export const PACK = "manual";
const HASH_PATH = `flags.${MODULE_ID}.contentHash`;
const MANUAL_ID = "expManual0000000";
const RULES_PATH = `modules/${MODULE_ID}/journal/reglas-de-viaje-chult-v3.json`;

/** Hash FNV-1a de 32 bits. */
function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
const pageId = (key) => `expMan${key}`.padEnd(16, "0").slice(0, 16);

/** Los dos documentos del compendio: el manual y el journal de reglas. */
export function manualDocs({ rules }) {
  // El historial, antes de «Para macros», sale de las notas de actualización.
  const list = [...MANUAL_PAGES];
  list.splice(-1, 0, ["changelog", "Historial de actualizaciones", changelogPage(UPDATE_NOTES)]);
  const manual = {
    _id: MANUAL_ID, name: MANUAL_NAME, img: "icons/sundries/books/book-worn-brown-grey.webp",
    pages: list.map(([key, name, html], i) => ({
      _id: pageId(key), name, type: "text", sort: (i + 1) * 100000, title: { show: true, level: 1 }, text: { format: 1, content: html }
    })),
    flags: { [MODULE_ID]: { manual: true } }, ownership: { default: 2 }
  };
  const r = foundry.utils.deepClone(rules ?? { name: "Reglas de viaje y supervivencia en Chult", pages: [] });
  delete r.folder; delete r._stats;
  const doc = { ...r, _id: r._id ?? "expRules00000000", ownership: { default: 2 }, flags: { ...(r.flags ?? {}), [MODULE_ID]: { ...(r.flags?.[MODULE_ID] ?? {}), rules: true } } };
  for (const p of doc.pages ?? []) delete p._stats;
  return [manual, doc];
}

/** Lee el journal de reglas que trae el módulo. */
export async function loadRulesJournal() {
  const res = await fetch(foundry.utils.getRoute?.(RULES_PATH) ?? `/${RULES_PATH}`);
  if (!res.ok) throw new Error(`${RULES_PATH}: ${res.status}`);
  return res.json();
}

let running = null;

/**
 * Pone al día el compendio. Devuelve «missing» (no está declarado), «current» o «updated».
 * @param {{force?: boolean, rules?: object}} [options]
 */
export async function syncManual({ force = false, rules = null } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${PACK}`);
  if (!pack) return "missing";
  if (running) return running;
  running = (async () => {
    const docs = manualDocs({ rules: rules ?? await loadRulesJournal() });
    const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
    const hash = `${version}:${hashString(JSON.stringify(docs)).toString(36)}`;
    const index = await pack.getIndex({ fields: [HASH_PATH] });
    const entries = Array.from(index.values?.() ?? index);
    const current = entries.length === docs.length && entries.every(e => foundry.utils.getProperty(e, HASH_PATH) === hash);
    if (current && !force) return "current";
    for (const d of docs) foundry.utils.setProperty(d, HASH_PATH, hash);
    // Con el compendio abierto el tiempo justo y sin pisarse con otros módulos que también se ponen al día al cargar.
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

/** Al entrar el DJ responsable, con un poco de margen para no competir con el arranque. */
export function registerManual() {
  Hooks.once("ready", () => {
    if (!game.user.isGM || !isAuthority()) return;
    setTimeout(() => syncManual().catch(err => console.error(`${MODULE_ID} | compendio del manual`, err)), 1500);
  });
}
