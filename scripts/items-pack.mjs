/**
 * Compendio «Expedición por Chult · Objetos y pociones»:
 * Organizado en carpetas por zona/bioma y categoría:
 *  - Pociones y remedios de expedición
 *  - Medicina Herbal (34 preparados)
 *  - Herramientas, dotes, conjuros y extras
 *  - Hamund's Herbalism (247 hierbas agrupadas en 9 biomas (incluye Barovia))
 *  - Medica Plantarum (41 pociones y 99 ingredientes agrupados en 10 biomas)
 */
import { MODULE_ID } from "./constants.mjs";
import { expCard, expList, expSubhead, expTable } from "./data/item-card.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { HAMUND_HERBS, herbItemData } from "./data/hamund-herbs.mjs";
import { hamundExtraDocs } from "./data/hamund-extras.mjs";
import { HERBAL_MEDICINE_ITEMS, hmItemData, hmCoreExtraDocs } from "./data/herbal-medicine.mjs";
import { MP_INGREDIENTS, MP_RECIPES, mpIngredientItemData, mpPotionItemData } from "./data/medica-plantarum.mjs";
import { AD_EXP_ITEMS, ad_expItemData } from "./data/amethyst-dragon-expedition.mjs";
import { shelterGearDocs } from "./data/shelter-gear.mjs";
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
  restorative_3: "expPotRestor0003",
  seeker_1: "expPotSeeker0001",
  seeker_2: "expPotSeeker0002",
  seeker_3: "expPotSeeker0003",
  shelterer_1: "expPotShltr00001",
  shelterer_2: "expPotShltr00002",
  shelterer_3: "expPotShltr00003",
  acclimate_1: "expPotAcclm00001",
  acclimate_2: "expPotAcclm00002",
  acclimate_3: "expPotAcclm00003"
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
  mist: "expRemedyMist001",
  bloodRot: "expRemedyBloodR1",
  cackleFever: "expRemedyCackle1",
  boneAche: "expRemedyBoneAc1",
  greenRot: "expRemedyGreenR1",
  dengue: "expRemedyDengue1",
  venomFever: "expRemedyVenomF1",
  jungleScab: "expRemedyJScab01",
  riverBlind: "expRemedyRiverB1",
  ashLung: "expRemedyAshLun1",
  redSlough: "expRemedyRedSlo1",
  swampMadness: "expRemedySwampM1",
  yellowFever: "expRemedyYellowF",
  chikungunya: "expRemedyChikung",
  sandflyUlcer: "expRemedySandfly",
  sleepingSickness: "expRemedySleepin",
  snailFever: "expRemedySnailFe",
  typhoid: "expRemedyTyphoid",
  rabies: "expRemedyRabies0",
  tombPallor: "expRemedyTombPal",
  mazeDream: "expRemedyMazeDre",
  serpentMolt: "expRemedySerMolt",
  orchidFever: "expRemedyOrchidF",
  tyrantBlood: "expRemedyTyrantB"
});

const FOLDER_DEFS = Object.freeze([
  { key: "expedition", id: "expFldExpedit001", name: "Pociones y Remedios de Chult", color: "#8a5a1e" },
  { key: "herbalMed", id: "expFldHerbalMed1", name: "Medicina Herbal", color: "#2d6a4f" },
  { key: "extras", id: "expFldExtras0001", name: "Herramientas, Dotes y Conjuros", color: "#5a4a78" },
  { key: "hamund:forest", id: "expFldHamForest1", name: "Hamund · Bosque y Jungla", color: "#1b4332" },
  { key: "hamund:swamp", id: "expFldHamSwamp01", name: "Hamund · Pantano", color: "#3a5a40" },
  { key: "hamund:coast", id: "expFldHamCoast01", name: "Hamund · Costa, Ríos y Lagos", color: "#1d5c7a" },
  { key: "hamund:mountain", id: "expFldHamMount01", name: "Hamund · Montaña y Colinas", color: "#5c5552" },
  { key: "hamund:grassland", id: "expFldHamGrass01", name: "Hamund · Praderas", color: "#588157" },
  { key: "hamund:desert", id: "expFldHamDesert1", name: "Hamund · Desierto y Páramos", color: "#9c6644" },
  { key: "hamund:cave", id: "expFldHamCave001", name: "Hamund · Cuevas y Suboscura", color: "#3d3452" },
  { key: "hamund:arctic", id: "expFldHamArctic1", name: "Hamund · Ártico", color: "#4a7c9b" },
  { key: "mpPotions", id: "expFldMpPotions1", name: "Medica Plantarum · Pociones", color: "#7f4f24" },
  { key: "mp:tropicalForest", id: "expFldMpTropFor1", name: "MP · Bosque tropical (Chult)", color: "#1b4332" },
  { key: "mp:temperateForest", id: "expFldMpTempFor1", name: "MP · Bosque templado", color: "#2d6a4f" },
  { key: "mp:marine", id: "expFldMpBorFor01", name: "MP · Marino", color: "#1d5c7a" },
  { key: "mp:grassland", id: "expFldMpGrass001", name: "MP · Praderas", color: "#588157" },
  { key: "mp:freshwater", id: "expFldMpSwamp001", name: "MP · Agua dulce / Pantanos", color: "#3a5a40" },
  { key: "mp:desert", id: "expFldMpDesert01", name: "MP · Desierto", color: "#9c6644" },
  { key: "mp:tundra", id: "expFldMpTundra01", name: "MP · Tundra", color: "#4a7c9b" },
  { key: "mp:urban", id: "expFldMpCaverns1", name: "MP · Urbano / Cultivo", color: "#5a4a78" },
  { key: "mp:alpine", id: "expFldMpMount001", name: "MP · Alpino / Montañas", color: "#5c5552" },
  { key: "mp:coastal", id: "expFldMpCoastal1", name: "MP · Costero", color: "#2a6f97" }
]);

const FOLDER_ID_BY_KEY = Object.freeze(Object.fromEntries(FOLDER_DEFS.map(f => [f.key, f.id])));

/** Carpetas del compendio de objetos organizadas por zona/bioma y categoría. */
export function itemFolders() {
  return FOLDER_DEFS.map((f, i) => ({
    _id: f.id,
    name: f.name,
    type: "Item",
    color: f.color,
    sorting: "a",
    sort: (i + 1) * 1000
  }));
}

async function ensureFolders(pack, folders) {
  const FolderCls = globalThis.Folder?.implementation;
  if (!pack.folders || typeof FolderCls?.createDocuments !== "function") return false;
  try {
    const existing = new Map((pack.folders.contents ?? [...pack.folders]).map(f => [f.id, f]));
    const create = folders.filter(f => !existing.has(f._id));
    const rename = folders.filter(f => existing.has(f._id) && existing.get(f._id).name !== f.name).map(f => ({ _id: f._id, name: f.name }));
    if (create.length || rename.length) {
      await withUnlocked(pack, async () => {
        if (create.length) await FolderCls.createDocuments(create, { pack: pack.collection, keepId: true });
        if (rename.length) await FolderCls.updateDocuments(rename, { pack: pack.collection });
      });
    }
    return true;
  } catch (err) {
    console.warn(`${MODULE_ID} | carpetas del compendio`, err);
    return false;
  }
}

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/** Los 9 documentos de pociones de expedición para el compendio. */
export function potionDocs() {
  const folder = FOLDER_ID_BY_KEY.expedition;
  return Object.keys(EXPEDITION_POTIONS).map(key => ({
    ...potionItemData(key, 1),
    _id: POTION_IDS[key],
    folder,
    ownership: { default: 2 }
  }));
}

/** Los 9 remedios de la selva para el compendio. */
export function remedyDocs() {
  const folder = FOLDER_ID_BY_KEY.expedition;
  return Object.keys(REMEDIES).map(key => ({
    ...remedyItemData(key, 1),
    _id: REMEDY_IDS[key],
    folder,
    ownership: { default: 2 }
  }));
}

/** Las 247 hierbas de Hamund y expansiones organizadas por bioma. */
export function hamundHerbDocs() {
  return HAMUND_HERBS.map((h, idx) => ({
    ...herbItemData(h.id, 1),
    _id: `expHamHrb${String(idx + 1).padStart(7, "0")}`,
    folder: FOLDER_ID_BY_KEY[`hamund:${h.env}`] ?? FOLDER_ID_BY_KEY["hamund:forest"],
    ownership: { default: 2 }
  }));
}

/** Los 34 preparados de Medicina Herbal. */
export function herbalMedicineDocs() {
  const folder = FOLDER_ID_BY_KEY.herbalMed;
  return HERBAL_MEDICINE_ITEMS.map((x, idx) => ({
    ...hmItemData(x.id, 1),
    _id: `expHmItem${String(idx + 1).padStart(7, "0")}`,
    folder,
    ownership: { default: 2 }
  }));
}

/** Los 99 ingredientes de Medica Plantarum organizados por su bioma principal. */
export function mpIngredientDocs() {
  return MP_INGREDIENTS.map((ing, idx) => {
    const firstBiome = Array.isArray(ing.biomes) ? ing.biomes[0] : Object.keys(ing.biomes ?? {})[0];
    return {
      ...mpIngredientItemData(ing.id, 1),
      _id: `expMpIng0${String(idx + 1).padStart(7, "0")}`,
      folder: FOLDER_ID_BY_KEY[`mp:${firstBiome}`] ?? FOLDER_ID_BY_KEY["mp:tropicalForest"],
      ownership: { default: 2 }
    };
  });
}

/** Las 41 pociones y elixires de Medica Plantarum. */
export function mpPotionDocs() {
  const folder = FOLDER_ID_BY_KEY.mpPotions;
  return MP_RECIPES.map((rec, idx) => ({
    ...mpPotionItemData(rec.id, 1),
    _id: `expMpPot0${String(idx + 1).padStart(7, "0")}`,
    folder,
    ownership: { default: 2 }
  }));
}

/** Herramientas oficiales de herbolario y alquimia (`type: "tool"` en dnd5e 6.1+). */
export function herbalToolsDocs() {
  const folder = FOLDER_ID_BY_KEY.extras;
  return [
    {
      _id: "expToolHerbal001",
      name: "Útiles de herborista",
      flags: { [MODULE_ID]: { herbalTool: "herbalism" } },
      type: "tool",
      img: "icons/svg/oak.svg",
      folder,
      ownership: { default: 2 },
      system: {
        type: { value: "herb", baseItem: "herbalismkit" },
        quantity: 1,
        weight: { value: 3, units: "lb" },
        price: { value: 5, denomination: "gp" },
        ability: "wis",
        description: {
          value: expCard({
            pills: [
              { text: "Herramienta · Herbolaria", kind: "type", icon: "fa-solid fa-mortar-pestle" },
              { text: "Sabiduría", kind: "biome", icon: "fa-solid fa-brain" },
              { text: "5 po · 3 lb", kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: "Herbalism Kit · Competencia esencial para identificar flora y crear remedios",
            body: [
              "<p>La competencia con los útiles de herborista te permite identificar plantas, extraer sus propiedades curativas o tóxicas y elaborar remedios, <em>antitoxinas</em> y <em>pociones de curación</em>.</p>",
              "<p><strong>Componentes.</strong> Los útiles de herborista incluyen una variedad de instrumentos como tijeras de podar, mortero con mazo, guantes de cuero, bolsitas de lino y viales de vidrio usados para recolectar, almacenar y preparar hierbas y pociones.</p>",
              expSubhead("Sinergias con habilidades (XGE)"),
              expList([
                "<strong>Arcano:</strong> Tu conocimiento de la naturaleza y las propiedades ocultas de las plantas te ayuda a interpretar efectos mágicos de origen vegetal o alquímico.",
                "<strong>Investigación:</strong> Al inspeccionar un área en busca de pistas, te permite identificar restos de plantas, ungüentos o ingredientes poco comunes.",
                "<strong>Medicina:</strong> Tu dominio de las hierbas mejora tu capacidad para tratar enfermedades y heridas mediante cataplasmas e infusiones.",
                "<strong>Naturaleza y Supervivencia:</strong> Al viajar por entornos salvajes, facilita identificar qué plantas son comestibles, medicinales o venenosas."
              ]),
              expSubhead("Actividades y CD orientativas"),
              expTable(
                ["Actividad", "CD"],
                [
                  ["Identificar plantas", "10"],
                  ["Identificar un veneno vegetal", "15"],
                  ["Recolectar hierbas comunes (Hamund)", "15"],
                  ["Recolectar hierbas raras o dirigidas (Hamund)", "20–25"]
                ]
              )
            ].join(""),
            rule: "<strong>En la jungla:</strong> con estos útiles recolectas hierbas, preparas remedios contra las enfermedades de Chult durante un descanso largo y destilas tinturas. Quien tiene la dote <em>Boticario</em> también hace cataplasmas.",
            source: "Manual del Jugador / Guía de Xanathar"
          })
        }
      }
    },
    {
      _id: "expToolAlchem001",
      name: "Suministros de alquimista",
      flags: { [MODULE_ID]: { herbalTool: "alchemist" } },
      type: "tool",
      img: "icons/svg/regen.svg",
      folder,
      ownership: { default: 2 },
      system: {
        type: { value: "art", baseItem: "alchemist" },
        quantity: 1,
        weight: { value: 8, units: "lb" },
        price: { value: 50, denomination: "gp" },
        ability: "int",
        description: {
          value: expCard({
            pills: [
              { text: "Herramienta · Artesano", kind: "type", icon: "fa-solid fa-flask" },
              { text: "Inteligencia", kind: "biome", icon: "fa-solid fa-brain" },
              { text: "50 po · 8 lb", kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: "Alchemist's Supplies · Laboratorio portátil de destilación y reactivos",
            body: [
              "<p>Los suministros de alquimista permiten producir brebajes y compuestos útiles, como <em>ácido</em> o <em>fuego de alquimista</em>.</p>",
              "<p><strong>Componentes.</strong> Incluyen dos vasos de precipitados de vidrio, un soporte metálico para mantener un recipiente sobre una llama abierta, una varilla agitadora de vidrio, un mortero pequeño con mazo y una bolsa de ingredientes alquímicos comunes (sal, hierro en polvo y agua purificada).</p>",
              expSubhead("Sinergias con habilidades (XGE)"),
              expList([
                "<strong>Arcano:</strong> La competencia con estos suministros te permite obtener más información en pruebas de <em>Arcano</em> relacionadas con pociones y materiales similares.",
                "<strong>Investigación:</strong> Al inspeccionar una zona en busca de pistas, aporta información adicional sobre sustancias químicas u otros compuestos utilizados en el lugar."
              ]),
              expSubhead("Fabricación alquímica"),
              "<p>Puedes gastar dinero en materias primas (<strong>1 lb por cada 50 po</strong>). Como parte de un <strong>descanso largo</strong>, puedes usar estos suministros para fabricar una dosis de <em>ácido</em>, <em>fuego de alquimista</em>, <em>antitoxina</em>, <em>aceite</em>, <em>perfume</em> o <em>jabón</em>, restando la mitad de su valor en po de tus materias primas.</p>",
              expSubhead("Actividades y CD orientativas"),
              expTable(
                ["Actividad", "CD"],
                [
                  ["Crear una bocanada de humo espeso", "10"],
                  ["Identificar un veneno", "10"],
                  ["Identificar una sustancia", "15"],
                  ["Encender un fuego", "15"],
                  ["Neutralizar ácido", "20"]
                ]
              )
            ].join(""),
            rule: "<strong>En la jungla:</strong> con estos suministros elaboras pociones a partir de plantas silvestres (1 hora por lote), descompones una poción para recuperar sus ingredientes y destilas tinturas.",
            source: "Manual del Jugador / Guía de Xanathar"
          })
        }
      }
    }
  ];
}

/** Todo lo que va en el compendio de objetos, cada uno en su carpeta. */
export const itemDocs = () => [
  ...potionDocs(),
  ...remedyDocs(),
  ...hamundHerbDocs(),
  ...hamundExtraDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.extras })),
  ...hmCoreExtraDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.extras })),
  ...AD_EXP_ITEMS.map(d => ({ ...ad_expItemData(d, MODULE_ID), folder: FOLDER_ID_BY_KEY.extras })),
  ...shelterGearDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.extras })),
  ...herbalToolsDocs(),
  ...herbalMedicineDocs(),
  ...mpIngredientDocs(),
  ...mpPotionDocs()
];

let running = null;

/**
 * Pone al día el compendio de objetos y sus carpetas. Devuelve «missing», «current» o «updated».
 * @param {{force?: boolean}} [options]
 */
export async function syncItemsPack({ force = false } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
  if (!pack) return "missing";
  if (running) return running;
  running = (async () => {
    const folders = itemFolders();
    const hasFolders = await ensureFolders(pack, folders);
    const docs = itemDocs().map(d => hasFolders ? d : (({ folder: _f, ...rest }) => rest)(d));
    const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
    const hash = `${version}:${hashString(JSON.stringify({ folders, docs })).toString(36)}`;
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
