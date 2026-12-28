/**
 * Compendio «Expedición por Chult · Objetos y pociones»:
 *  - Pociones, remedios, comida y equipo de viaje, cada cosa en su carpeta
 *  - Herramientas y los mapas de Volo
 * Las hierbas, Medicina Herbal y Medica Plantarum están en el compendio de Armería y Botica Ampliadas.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { L, expCard, expList, expSubhead, expTable } from "./data/item-card.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { mealDocs } from "./data/meals.mjs";
import { SHELTER_GEAR_ITEMS, buildShelterGearItem } from "./data/shelter-gear.mjs";
import { voloMapDocs } from "./data/volo-maps.mjs";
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
  { key: "potions", id: "expFldExpedit001", color: "#8a5a1e" },
  { key: "remedies", id: "expFldRemedies01", color: "#7a3b2e" },
  { key: "camp", id: "expFldExtras0001", color: "#5a4a78" },
  { key: "wear", id: "expFldWear000001", color: "#4d5a3a" },
  { key: "water", id: "expFldWater00001", color: "#2f5f7a" },
  { key: "trail", id: "expFldTrail00001", color: "#6a5a2e" },
  { key: "care", id: "expFldCare000001", color: "#30503a" },
  { key: "meals", id: "expFldMeals00001", color: "#8a4a2a" },
  { key: "tools", id: "expFldTools00001", color: "#4a4a5a" },
  { key: "voloMaps", id: "expFldVoloMaps01", color: "#5a2f7a" }
]);

/** Dónde va cada objeto del equipo de viaje. Uno nuevo tiene que estar aquí: `tests/gear-english.test.mjs`. */
export const GEAR_SHELF = Object.freeze({
  camp: ["chultTarp", "canopyHammock", "pitchTinder", "mosquitoNet", "citronellaLamp", "spicedCider", "fireBlanket", "antAsh"],
  wear: ["waxCloak", "jungleBoots", "sporeMask", "jungleGoggles", "sunVeilHat", "desertRobes", "winterFurs", "savrasAmulet"],
  water: ["waterSalts", "waterSaltsCoral", "waterSaltsNacre", "waterSaltsEldath", "waterSaltsFirstRain", "waterBeads", "hungerBraid", "dryingKit", "curingSalt"],
  trail: ["obsidianCompass", "probePole", "stormHarness", "jungleMachete", "boneGrapnel", "dryCanister", "pitchOil", "warWagon", "shellShield", "canoeFloats", "boneWhistle", "samRum"],
  care: ["charcoalTabs", "sulfurBalm", "camphorSalve", "palmSalts", "pureStomach"]
});
const shelfOf = (key) => Object.keys(GEAR_SHELF).find(k => GEAR_SHELF[k].includes(key)) ?? "camp";

const FOLDER_ID_BY_KEY = Object.freeze(Object.fromEntries(FOLDER_DEFS.map(f => [f.key, f.id])));

/** Carpetas del compendio de objetos. */
export function itemFolders() {
  return FOLDER_DEFS.map((f, i) => ({
    _id: f.id,
    name: loc(`Pack.${f.key}`),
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
    const rename = folders.filter(f => existing.has(f._id) && (existing.get(f._id).name !== f.name || existing.get(f._id).sort !== f.sort)).map(f => ({ _id: f._id, name: f.name, color: f.color, sort: f.sort }));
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

/** Las pociones de expedición para el compendio. */
export function potionDocs() {
  const folder = FOLDER_ID_BY_KEY.potions;
  return Object.keys(EXPEDITION_POTIONS).map(key => ({
    ...potionItemData(key, 1),
    _id: POTION_IDS[key],
    folder,
    ownership: { default: 2 }
  }));
}

/** Los remedios de la selva para el compendio. */
export function remedyDocs() {
  const folder = FOLDER_ID_BY_KEY.remedies;
  return Object.keys(REMEDIES).map(key => ({
    ...remedyItemData(key, 1),
    _id: REMEDY_IDS[key],
    folder,
    ownership: { default: 2 }
  }));
}

/** Herramientas oficiales de herbolario y alquimia (`type: "tool"` en dnd5e 6.1+). */
export function herbalToolsDocs() {
  const folder = FOLDER_ID_BY_KEY.tools;
  const T = (es, en) => L({ es, en });
  const source = T("Manual del Jugador / Guía de Xanathar", "Player's Handbook / Xanathar's Guide");
  return [
    {
      _id: "expToolHerbal001",
      name: T("Útiles de herborista", "Herbalism Kit"),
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
              { text: T("Herramienta · Herbolaria", "Tool · Herbalism"), kind: "type", icon: "fa-solid fa-mortar-pestle" },
              { text: T("Sabiduría", "Wisdom"), kind: "biome", icon: "fa-solid fa-brain" },
              { text: T("5 po · 3 lb", "5 gp · 3 lb"), kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: T("Herbalism Kit · Competencia esencial para identificar flora y crear remedios", "The key proficiency for identifying plants and making remedies"),
            body: [
              T("<p>La competencia con los útiles de herborista te permite identificar plantas, extraer sus propiedades curativas o tóxicas y elaborar remedios, <em>antitoxinas</em> y <em>pociones de curación</em>.</p>",
                "<p>Proficiency with an herbalism kit lets you identify plants, draw out their healing or toxic properties and make remedies, <em>antitoxin</em> and <em>potions of healing</em>.</p>"),
              T("<p><strong>Componentes.</strong> Los útiles de herborista incluyen una variedad de instrumentos como tijeras de podar, mortero con mazo, guantes de cuero, bolsitas de lino y viales de vidrio usados para recolectar, almacenar y preparar hierbas y pociones.</p>",
                "<p><strong>Components.</strong> The kit holds pruning shears, a mortar and pestle, leather gloves, linen pouches and glass vials for gathering, storing and preparing herbs and potions.</p>"),
              expSubhead(T("Sinergias con habilidades (XGE)", "Skill synergies (XGE)")),
              expList(L({
                es: [
                  "<strong>Arcano:</strong> Tu conocimiento de la naturaleza y las propiedades ocultas de las plantas te ayuda a interpretar efectos mágicos de origen vegetal o alquímico.",
                  "<strong>Investigación:</strong> Al inspeccionar un área en busca de pistas, te permite identificar restos de plantas, ungüentos o ingredientes poco comunes.",
                  "<strong>Medicina:</strong> Tu dominio de las hierbas mejora tu capacidad para tratar enfermedades y heridas mediante cataplasmas e infusiones.",
                  "<strong>Naturaleza y Supervivencia:</strong> Al viajar por entornos salvajes, facilita identificar qué plantas son comestibles, medicinales o venenosas."
                ],
                en: [
                  "<strong>Arcana:</strong> Your knowledge of plants and their hidden properties helps you make sense of magical effects of plant or alchemical origin.",
                  "<strong>Investigation:</strong> When you search an area for clues, it helps you spot traces of plants, ointments or unusual ingredients.",
                  "<strong>Medicine:</strong> Your mastery of herbs improves your ability to treat diseases and wounds with poultices and teas.",
                  "<strong>Nature and Survival:</strong> When you travel through the wild, it helps you tell which plants are edible, medicinal or poisonous."
                ]
              })),
              expSubhead(T("Actividades y CD orientativas", "Sample activities and DCs")),
              expTable(
                [T("Actividad", "Activity"), T("CD", "DC")],
                [
                  [T("Identificar plantas", "Identify plants"), "10"],
                  [T("Identificar un veneno vegetal", "Identify a plant poison"), "15"],
                  [T("Recolectar hierbas comunes (Hamund)", "Gather common herbs (Hamund)"), "15"],
                  [T("Recolectar hierbas raras o dirigidas (Hamund)", "Gather rare or specific herbs (Hamund)"), "20–25"]
                ]
              )
            ].join(""),
            rule: T("<strong>En la jungla:</strong> con estos útiles recolectas hierbas, preparas remedios contra las enfermedades de Chult durante un descanso largo y destilas tinturas. Quien tiene la dote <em>Boticario</em> también hace cataplasmas.", "<strong>In the jungle:</strong> with this kit you gather herbs, prepare remedies for the diseases of Chult during a long rest and distill tinctures. Whoever has the <em>Apothecary</em> feat also makes poultices with it."),
            source
          })
        }
      }
    },
    {
      _id: "expToolAlchem001",
      name: T("Suministros de alquimista", "Alchemist's Supplies"),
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
              { text: T("Herramienta · Artesano", "Tool · Artisan"), kind: "type", icon: "fa-solid fa-flask" },
              { text: T("Inteligencia", "Intelligence"), kind: "biome", icon: "fa-solid fa-brain" },
              { text: T("50 po · 8 lb", "50 gp · 8 lb"), kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: T("Alchemist's Supplies · Laboratorio portátil de destilación y reactivos", "A portable lab for distillation and reagents"),
            body: [
              T("<p>Los suministros de alquimista permiten producir brebajes y compuestos útiles, como <em>ácido</em> o <em>fuego de alquimista</em>.</p>",
                "<p>Alchemist's supplies let you produce useful concoctions and compounds, such as <em>acid</em> or <em>alchemist's fire</em>.</p>"),
              T("<p><strong>Componentes.</strong> Incluyen dos vasos de precipitados de vidrio, un soporte metálico para mantener un recipiente sobre una llama abierta, una varilla agitadora de vidrio, un mortero pequeño con mazo y una bolsa de ingredientes alquímicos comunes (sal, hierro en polvo y agua purificada).</p>",
                "<p><strong>Components.</strong> Two glass beakers, a metal frame to hold a vessel over an open flame, a glass stirring rod, a small mortar and pestle and a pouch of common alchemical ingredients (salt, powdered iron and purified water).</p>"),
              expSubhead(T("Sinergias con habilidades (XGE)", "Skill synergies (XGE)")),
              expList(L({
                es: [
                  "<strong>Arcano:</strong> La competencia con estos suministros te permite obtener más información en pruebas de <em>Arcano</em> relacionadas con pociones y materiales similares.",
                  "<strong>Investigación:</strong> Al inspeccionar una zona en busca de pistas, aporta información adicional sobre sustancias químicas u otros compuestos utilizados en el lugar."
                ],
                en: [
                  "<strong>Arcana:</strong> Proficiency with these supplies gives you extra insight on <em>Arcana</em> checks about potions and similar materials.",
                  "<strong>Investigation:</strong> When you search an area for clues, it gives you extra information about chemicals or other compounds used there."
                ]
              })),
              expSubhead(T("Fabricación alquímica", "Alchemical crafting")),
              T("<p>Puedes gastar dinero en materias primas (<strong>1 lb por cada 50 po</strong>). Como parte de un <strong>descanso largo</strong>, puedes usar estos suministros para fabricar una dosis de <em>ácido</em>, <em>fuego de alquimista</em>, <em>antitoxina</em>, <em>aceite</em>, <em>perfume</em> o <em>jabón</em>, restando la mitad de su valor en po de tus materias primas.</p>",
                "<p>You can spend money on raw materials (<strong>1 lb for every 50 gp</strong>). As part of a <strong>long rest</strong>, you can use these supplies to make one dose of <em>acid</em>, <em>alchemist's fire</em>, <em>antitoxin</em>, <em>oil</em>, <em>perfume</em> or <em>soap</em>, subtracting half its value in gp from your raw materials.</p>"),
              expSubhead(T("Actividades y CD orientativas", "Sample activities and DCs")),
              expTable(
                [T("Actividad", "Activity"), T("CD", "DC")],
                [
                  [T("Crear una bocanada de humo espeso", "Create a puff of thick smoke"), "10"],
                  [T("Identificar un veneno", "Identify a poison"), "10"],
                  [T("Identificar una sustancia", "Identify a substance"), "15"],
                  [T("Encender un fuego", "Start a fire"), "15"],
                  [T("Neutralizar ácido", "Neutralize acid"), "20"]
                ]
              )
            ].join(""),
            rule: T("<strong>En la jungla:</strong> con estos suministros elaboras pociones a partir de plantas silvestres (1 hora por lote), descompones una poción para recuperar sus ingredientes y destilas tinturas.", "<strong>In the jungle:</strong> with these supplies you make potions from wild plants (1 hour per batch), break a potion down to get its ingredients back and distill tinctures."),
            source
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
  ...mealDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.meals })),
  ...SHELTER_GEAR_ITEMS.map(it => ({ ...buildShelterGearItem(it), folder: FOLDER_ID_BY_KEY[shelfOf(it.key)] })),
  ...herbalToolsDocs(),
  ...voloMapDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.voloMaps }))
];

const running = new Map();

/** Pone al día el compendio de objetos y sus carpetas. Devuelve «missing», «current» o «updated». */
export const syncItemsPack = (o) => syncDocsPack(ITEMS_PACK, { docs: itemDocs, folders: itemFolders }, o);

/**
 * Pone al día un compendio del módulo con lo que devuelve `docs()` (y sus carpetas, si las tiene). Solo lo rehace si algo cambió.
 * @param {string} name
 * @param {{docs: () => object[]|Promise<object[]>, folders?: () => object[]}} from
 * @param {{force?: boolean}} [options]
 */
export async function syncDocsPack(name, { docs: make, folders: makeFolders = () => [] }, { force = false } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${name}`);
  if (!pack) return "missing";
  if (running.has(name)) return running.get(name);
  running.set(name, (async () => {
    const folders = makeFolders();
    const hasFolders = folders.length ? await ensureFolders(pack, folders) : false;
    const docs = (await make()).map(d => hasFolders ? d : (({ folder: _f, ...rest }) => rest)(d));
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
      // Carpetas nuestras que ya no se usan (las de las hierbas, desde la 1.56.0). Las que haya puesto el DJ se quedan.
      const gone = Array.from(pack.folders?.contents ?? pack.folders ?? []).filter(f => /^expFld/.test(f.id) && !folders.some(x => x._id === f.id)).map(f => f.id);
      if (gone.length) await globalThis.Folder?.implementation?.deleteDocuments?.(gone, { pack: pack.collection }).catch(err => console.warn(`${MODULE_ID} | carpetas del compendio`, err));
    });
    return "updated";
  })());
  try { return await running.get(name); } finally { running.delete(name); }
}

/** Al entrar el DJ responsable, sincroniza el compendio de objetos en cola segura. */
export function registerItemsPack() {
  Hooks.once("ready", () => {
    if (!game.user.isGM || !isAuthority()) return;
    setTimeout(() => syncItemsPack().catch(err => console.error(`${MODULE_ID} | compendio de objetos`, err)), 2000);
  });
}
