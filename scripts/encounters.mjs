/**
 * Encuentros aleatorios: objetivo del d20, tabla según zona y amenaza, tirada en la tabla y tarjeta del DM.
 */
import { rollDistance } from "./creatures.mjs";
import { JUNGLE_ZONES, MODULE_ID, loc } from "./constants.mjs";
import { CACHE_WORDS, DETECTION } from "./data/detection.mjs";
import { WEATHER_ENCOUNTERS, WEATHER_ENCOUNTER_CHANCE } from "./data/weather-encounters.mjs";
import { secretRoll } from "./dice.mjs";
import { card } from "./chat.mjs";
import { AA, active } from "./compat.mjs";
import { getRules, getSetting, isMeatgrinder, readRules } from "./settings.mjs";
import { exposureButtons } from "./diseases.mjs";
import { plainText, shortName } from "./encounter-names.mjs";
import { DEAD_EXPLORERS_TABLE, EXPLORER_SITUATION_TABLE, RARE_PLANTS_TABLE, STATUE_OF_UBTAO_TABLE, TREASURE_DROPS_TABLE } from "./data/subtables.mjs";

/** Resultado del d20 a partir del cual hay encuentro. `extra`: lo que suman el guía, el sitio… */
export function encounterTarget({ slot = "morning", omu = false, hadEncounter = false, rules, meatgrinder = false, noise = 0, stealth = false, extra = 0 }) {
  const E = rules.encounters, M = rules.meatgrinder;
  let t = omu ? (meatgrinder ? M.omu : E.omu) : (meatgrinder ? M.target : E.target);
  if (hadEncounter && E.antiSaturation) t = Math.max(t, E.repeat);
  if (slot === "night" && noise > 0) t -= noise;
  if (slot !== "night" && stealth) t += 2;
  return Math.max(1, t + (Number(extra) || 0));
}

const terrainOf = (zone) => JUNGLE_ZONES.includes(zone) ? "jungle" : zone;

/** Tabla de encuentros y modificador al d100. */
export function tableFor(zone, threat, rules, newTables) {
  if (!zone || zone === "ocean") return null;
  const spec = rules.zones[zone]?.table ?? "";
  if (spec.startsWith("new:") && newTables?.[spec.slice(4)]) {
    return { uuid: newTables[spec.slice(4)], modifier: threat === "greater" ? 30 : threat === "lesser" ? 15 : 0 };
  }
  const T = CONFIG.ToA ?? {};
  const uuid = (threat && T.threatLevels?.[threat]?.randomEncounterTable) || T.terrainTypes?.[terrainOf(zone)]?.randomEncounterTable;
  return uuid ? { uuid, modifier: 0 } : null;
}

/** Tablas nuevas activas (o null). */
export const activeNewTables = () => getSetting("useNewTables") ? (getSetting("tables") ?? null) : null;

const TOA_CACHE_PAGE_ID = "yQOuZPU1fJFsHsU6";
const TOA_EXPLORATION_PAGE_IDS = new Set([
  "p00iA5cyvluJ6uJo", "Lpishpigkf8xj8Yi", "qZB5LogHGOr5MCiX", "EueyssZ14vfzWoI0",
  "cctGdu5DbVzE5Vbr", "NOZzGpneqLKGC6ce", "kcNFt99uaTAlXhsn", "YvrekFuRALETGLha", "fZbc352jSgQJqkSK", "uK4SZtMPjJiX1Gch"
]);
const TOA_PAGE_NAMES = Object.freeze({
  "yQOuZPU1fJFsHsU6": "Alijo abandonado", "p00iA5cyvluJ6uJo": "Almiraj", "Lpishpigkf8xj8Yi": "Chwinga",
  "qZB5LogHGOr5MCiX": "Puesto del Enclave Esmeralda", "EueyssZ14vfzWoI0": "Aldani", "cctGdu5DbVzE5Vbr": "Cazador tabaxi",
  "NOZzGpneqLKGC6ce": "Aarakocra", "kcNFt99uaTAlXhsn": "Enanos albinos", "YvrekFuRALETGLha": "Estatua de Ubtao",
  "fZbc352jSgQJqkSK": "Bruma mágica", "R63BxIRK2nBFntWc": "Babuinos", "I1pk8CtlNcGl0EHw": "Cocodrilos",
  "ncslqEvLGnaa8NTR": "Hombres lagarto", "z2kmxxMriOSuFToQ": "Grungs", "OtoJI2FPcljr4ZwP": "Serpiente constrictora",
  "Bk0Ogx4dgFRrluA4": "Jabalíes gigantes", "h8LPP5SczqaYDrw7": "Escorpiones gigantes", "sel6djRdSZ2JWfbu": "Arañas gigantes",
  "JKvV92kE2bs7YvVV": "Trasgos batiri", "NK6864xzewpEOj94": "Velocirraptores", "6B3D5AUPVUAOJ0NW": "Necrófagos",
  "chw9vy8b5gpJLuL4": "Yuan-ti", "6kO9Ky5LEsXn1fRs": "Tigre", "sl7IlZ50V7k70Wsc": "Simios",
  "LthcZFEutG3QtnYI": "Jaculis", "4extT2huH6sVDz0e": "Serpiente venenosa gigante", "u5Mz7RuyOYdKPO6S": "Girallones",
  "SC2qvQBIWpIVFaUs": "Enredaderas asesinas", "FYgR5ic3WWcghkE6": "Montículo andante", "89ApCbtfbGW5KQLS": "Kamadans",
  "ICzRmHEG6xeUgknz": "Caníbales", "IYHnSuMsA3R1vCo3": "Eblis", "f7KoXG9EETkOFjWP": "Alosaurios",
  "yqjqgNxgPi00CQrl": "Tiranosaurio", "uK4SZtMPjJiX1Gch": "Plantas raras"
});

function extractEmbedUuid(raw) {
  const m = String(raw ?? "").match(/@(?:embed|UUID)\[([^\]\s]+)/i);
  return m ? m[1] : null;
}

/** Nombre, enlace e imagen de un resultado (v12, v13 y tablas oficiales con @embed). */
export function resultInfo(r) {
  if (!r) return null;
  const rawDesc = r.description !== undefined ? (r.description ?? "") : (r.text ?? "");
  const embedUuid = extractEmbedUuid(rawDesc);
  const srcCol = r._source?.documentCollection;
  const srcId = r._source?.documentId ?? r.documentId;
  let uuid = (r.documentUuid !== undefined && r.documentUuid !== null
    ? r.documentUuid
    : (r.uuid && r.type !== "text" ? r.uuid : (srcCol && srcId ? `${srcCol}.${srcId}` : null))) ?? embedUuid;
  let name = shortName(r.name);
  if (!name) {
    if (rawDesc.includes("dmgRanEncDeadExp")) {
      name = "Exploradores muertos";
      uuid = "Compendium.dnd-tomb-annihilation.tables.RollTable.dmgRanEncDeadExp";
    } else if (rawDesc.includes("toaAppBExplorers")) {
      name = "Exploradores";
      uuid = "Compendium.dnd-tomb-annihilation.tables.RollTable.toaAppBExplorers";
    } else if (embedUuid) {
      const resolved = globalThis.fromUuidSync?.(embedUuid)?.name;
      const pageId = embedUuid.split(".").pop();
      name = resolved || TOA_PAGE_NAMES[pageId] || "";
    }
  }
  if (!name) name = shortName(rawDesc) || "—";
  // Si el nombre salió de un texto más largo, el texto va aparte: la tarjeta lo enseña entero.
  const whole = String(r.name ?? "").trim() || rawDesc, text = plainText(whole).length > name.length + 12 ? whole : "";
  return { name, uuid, img: r.img ?? null, description: r.description ?? "", ...(text ? { text } : {}) };
}

const isCache = (name) => CACHE_WORDS.some(w => String(name).toLowerCase().includes(w));

const EXPLORATION_WORDS = Object.freeze([
  "almiraj", "chwinga", "explorador", "explorer", "scout", "enclave esmeralda", "emerald enclave",
  "aldani", "tabaxi", "aarakocra", "enano albino", "enanos albinos", "albino dwar",
  "estatua de ubtao", "statue of ubtao", "bruma mágica", "bruma magica", "mad monkey mist", "mist",
  "dead explorers", "exploradores muertos", "plantas raras", "rare plant"
]);

/** Clasifica un resultado de tabla en "cache", "exploration" o "battle". */
export function encounterCategory(entry) {
  if (!entry) return "battle";
  if (typeof entry === "string") {
    if (entry.includes(TOA_CACHE_PAGE_ID) || isCache(entry)) return "cache";
    const low = entry.toLowerCase();
    if (EXPLORATION_WORDS.some(w => low.includes(w))) return "exploration";
    return "battle";
  }
  const info = resultInfo(entry);
  const entryDesc = entry.description !== undefined ? (entry.description ?? "") : (entry.text ?? "");
  const name = info?.name || entry.name || (entry.description !== undefined ? "" : (entry.text ?? "")) || "";
  const raw = `${entryDesc} ${info?.uuid ?? ""}`;
  if (entry?.flags?.[MODULE_ID]?.cache || raw.includes(TOA_CACHE_PAGE_ID) || isCache(name)) return "cache";
  const pageId = info?.uuid?.split?.(".")?.pop?.();
  if (pageId && TOA_EXPLORATION_PAGE_IDS.has(pageId)) return "exploration";
  // De una fila sin nombre, recortada, se mira el texto entero.
  const low = (name.endsWith("…") ? plainText(entry.name || entryDesc) : String(name)).toLowerCase();
  if (EXPLORATION_WORDS.some(w => low.includes(w))) return "exploration";
  return "battle";
}

/** Lista los resultados clasificados de la tabla de encuentros de una zona/amenaza. */
export async function tableEntries(zone, threat = null) {
  const spec = tableFor(zone, threat, getRules(), activeNewTables());
  const table = spec ? await fromUuid(spec.uuid) : null;
  if (!table) return { table: null, modifier: 0, entries: [] };
  const entries = [...(table.results ?? [])].map(r => {
    const info = resultInfo(r) ?? { name: "—", uuid: null };
    const category = encounterCategory(r);
    const weight = Math.max(1, Number(r.weight) || ((r.range?.[1] ?? 1) - (r.range?.[0] ?? 1) + 1));
    return {
      id: r.id,
      name: info.name,
      uuid: info.uuid,
      range: r.range ?? [0, 0],
      weight,
      category,
      cache: category === "cache",
      info
    };
  });
  return { table, modifier: spec.modifier, entries };
}

/**
 * Comprobación de encuentro de una franja del día.
 * @returns {Promise<{slot: string, roll: number, target: number, hit: boolean, draw: object|null}>}
 */
export async function checkEncounter(slot, { zone, threat = null, omu = false, hadEncounter = false, noise = 0, stealth = false, extra = 0, event = null } = {}) {
  const rules = getRules(), meatgrinder = isMeatgrinder();
  const target = encounterTarget({ slot, omu, hadEncounter, rules, meatgrinder, noise, stealth, extra });
  const roll = (await secretRoll("1d20", { theme: "danger" })).total;
  const out = { slot, roll, target, hit: roll >= target, draw: null, zone, threat };
  if (!out.hit) return out;
  out.draw = await drawEncounter(zone, threat, { event });
  return out;
}

function pickRow(tbl, total) {
  return tbl.results.find(r => total >= r.range[0] && total <= r.range[1]) ?? tbl.results[0];
}

async function rollSimple(formula) {
  if (globalThis.Roll) {
    const r = await new Roll(formula).evaluate();
    return Number(r.total) || 1;
  }
  const m = String(formula).match(/(\d+)d(\d+)/i);
  if (!m) return 1;
  let sum = 0;
  for (let i = 0; i < Number(m[1]); i++) sum += Math.floor(Math.random() * Number(m[2])) + 1;
  return sum;
}

/** Tira automáticamente la subtabla oficial si el encuentro es Exploradores, Exploradores muertos, Estatua de Ubtao o Plantas raras. */
export async function rollSubtable(name, uuid = "") {
  const low = `${name ?? ""} ${uuid ?? ""}`.toLowerCase();
  const isDeadExp = low.includes("exploradores muertos") || low.includes("dead explorers") || low.includes("dmgranencdeadexp");
  const isExp = !isDeadExp && (low.includes("exploradores") || low.includes("explorer") || low.includes("toaappbexplorers"));
  const isStatue = low.includes("estatua de ubtao") || low.includes("statue of ubtao") || low.includes("yvrekfuraletglha");
  const isPlants = low.includes("plantas raras") || low.includes("rare plant") || low.includes("uk4sztmpjjix1gch");

  if (!isDeadExp && !isExp && !isStatue && !isPlants) return null;

  const rollTreasure = async () => {
    const tRoll = await rollSimple(TREASURE_DROPS_TABLE.formula);
    const tRow = pickRow(TREASURE_DROPS_TABLE, tRoll);
    const tQty = tRow.qty ? await rollSimple(tRow.qty) : null;
    return { roll: tRoll, text: tRow.text, qty: tQty, empty: !!tRow.empty };
  };

  if (isExp) {
    const r = await rollSimple(EXPLORER_SITUATION_TABLE.formula);
    const hit = pickRow(EXPLORER_SITUATION_TABLE, r);
    return { kind: "explorers", title: EXPLORER_SITUATION_TABLE.title, roll: r, text: hit.text };
  }
  if (isDeadExp) {
    const r = await rollSimple(DEAD_EXPLORERS_TABLE.formula);
    const hit = pickRow(DEAD_EXPLORERS_TABLE, r);
    const treasure = await rollTreasure();
    return { kind: "deadExplorers", title: DEAD_EXPLORERS_TABLE.title, roll: r, text: hit.text, treasure };
  }
  if (isStatue) {
    const r = await rollSimple(STATUE_OF_UBTAO_TABLE.formula);
    const hit = pickRow(STATUE_OF_UBTAO_TABLE, r);
    const treasure = hit.treasure ? await rollTreasure() : null;
    return { kind: "statue", title: STATUE_OF_UBTAO_TABLE.title, roll: r, text: hit.text, treasure };
  }
  const r = await rollSimple(RARE_PLANTS_TABLE.formula);
  const hit = pickRow(RARE_PLANTS_TABLE, r);
  const qty = hit.qty ? await rollSimple(hit.qty) : null;
  return { kind: "plants", title: RARE_PLANTS_TABLE.title, roll: r, text: hit.text, qty };
}

/** Página del ap. B de la aventura cuyo nombre encaja, al azar entre las que valgan. */
function appendixPage(re) {
  const pages = [...(globalThis.game?.journal?.get?.("toaAppBRandomEnc")?.pages ?? [])].filter(p => re.test(p.name ?? ""));
  const p = pages[Math.floor(Math.random() * pages.length)];
  return p ? { name: p.name, uuid: p.uuid ?? `JournalEntry.toaAppBRandomEnc.JournalEntryPage.${p.id}`, img: null, description: "" } : null;
}

/** Lo que trae el suceso de hoy (hormigas, muertos con el frío de tumba…): de la tabla de la zona o de la aventura. */
async function weatherEncounter(event, zone, results, table) {
  const re = rulesAllow("weatherEncounters") ? WEATHER_ENCOUNTERS[event] : null;
  if (!re || (await secretRoll("1d100", { theme: "danger" })).total > WEATHER_ENCOUNTER_CHANCE) return null;
  const fits = results.filter(r => re.test(resultInfo(r)?.name ?? ""));
  const info = fits.length ? resultInfo(fits[Math.floor(Math.random() * fits.length)]) : appendixPage(re);
  if (!info) return null;
  return { ...info, subtable: await rollSubtable(info.name, info.uuid), total: null, raw: null, modifier: 0, table: table?.name ?? null, tableUuid: table?.uuid ?? null,
    cache: false, category: encounterCategory(info.name), detect: detectionFor(info.name), distance: await rollDistance(zone), weather: event };
}
const rulesAllow = (k) => { try { return readRules().extras?.[k] !== false; } catch { return false; } };

/** Tira en la tabla que toque (o filtra por categoría/resultado concreto). `event`: el suceso del clima, que puede traer lo suyo. */
export async function drawEncounter(zone, threat, { category = "all", resultId = null, event = null } = {}) {
  const spec = tableFor(zone, threat, getRules(), activeNewTables());
  const table = spec ? await fromUuid(spec.uuid) : null;

  // Alijo directo si se pide filtro "cache" en una tabla sin alijos (p. ej. costera u océano).
  const allResults = [...(table?.results ?? [])];
  if (resultId && table) {
    const picked = allResults.find(r => r.id === resultId);
    if (picked) {
      const info = resultInfo(picked) ?? { name: "—", uuid: null };
      const cat = encounterCategory(picked);
      const cache = cat === "cache";
      const distance = cache ? null : await rollDistance(zone);
      const subtable = cache ? null : await rollSubtable(info.name, info.uuid);
      return {
        ...info,
        subtable,
        total: picked.range?.[0] ?? null,
        raw: picked.range?.[0] ?? null,
        modifier: 0,
        table: table.name,
        tableUuid: table.uuid,
        cache,
        category: cat,
        detect: detectionFor(info.name),
        distance
      };
    }
  }

  if (category === "cache") {
    const caches = allResults.filter(r => encounterCategory(r) === "cache");
    if (!caches.length) {
      return {
        name: loc("Enc.CacheFallbackName"),
        uuid: null,
        total: null,
        raw: null,
        modifier: 0,
        table: table?.name ?? null,
        tableUuid: table?.uuid ?? null,
        cache: true,
        category: "cache",
        detect: null,
        distance: null
      };
    }
  }

  if (!table) return { name: loc("Enc.NoTable"), uuid: null, total: null, table: null, cache: false, missing: true };

  if (category && category !== "all") {
    const matching = allResults.filter(r => encounterCategory(r) === category);
    if (matching.length) {
      const weights = matching.map(r => Math.max(1, Number(r.weight) || ((r.range?.[1] ?? 1) - (r.range?.[0] ?? 1) + 1)));
      const totalWeight = weights.reduce((a, b) => a + b, 0);
      let pickRoll = (await secretRoll(`1d${totalWeight}`, { theme: "danger" })).total;
      let picked = matching[matching.length - 1];
      for (let i = 0; i < matching.length; i++) {
        pickRoll -= weights[i];
        if (pickRoll <= 0) { picked = matching[i]; break; }
      }
      const info = resultInfo(picked) ?? { name: "—", uuid: null };
      const cat = encounterCategory(picked);
      const cache = cat === "cache";
      const distance = cache ? null : await rollDistance(zone);
      const subtable = cache ? null : await rollSubtable(info.name, info.uuid);
      return {
        ...info,
        subtable,
        total: picked.range?.[0] ?? null,
        raw: picked.range?.[0] ?? null,
        modifier: 0,
        table: table.name,
        tableUuid: table.uuid,
        cache,
        category: cat,
        detect: detectionFor(info.name),
        distance
      };
    }
  }

  const brought = event ? await weatherEncounter(event, zone, allResults, table) : null;
  if (brought) return brought;

  const max = Math.max(100, ...table.results.map(r => r.range?.[1] ?? 0));
  const raw = (await secretRoll(table.formula || "1d100", { theme: "danger" })).total;
  const total = Math.min(max, raw + spec.modifier);
  const results = table.getResultsForRoll ? table.getResultsForRoll(total) : [];
  const info = resultInfo(results[0]) ?? { name: "—", uuid: null };
  const cat = encounterCategory(results[0] ?? info);
  const cache = cat === "cache" || isCache(info.name);
  const distance = cache ? null : await rollDistance(zone);
  const subtable = cache ? null : await rollSubtable(info.name, info.uuid);
  return { ...info, subtable, total, raw, modifier: spec.modifier, table: table.name, tableUuid: table.uuid, cache, category: cat, detect: detectionFor(info.name), distance };
}

/** Datos de detección por palabras clave. */
export function detectionFor(name) {
  const n = String(name ?? "").toLowerCase();
  return DETECTION.find(d => d.keys.some(k => n.includes(k))) ?? null;
}

function formatSubtableBlock(sub) {
  if (!sub) return "";
  const qtyPrefix = sub.qty ? `<strong>${sub.qty}×</strong> ` : "";
  let html = `<div class="exp-subtable-result"><p><strong><i class="fa-solid fa-dice-d20"></i> ${esc(sub.title)} (${sub.roll}):</strong> ${qtyPrefix}${sub.text}</p>`;
  if (sub.treasure) {
    const tr = sub.treasure;
    const tQty = tr.qty ? `<strong>${tr.qty}×</strong> ` : "";
    const tBody = tr.empty && sub.kind === "statue"
      ? esc(loc("Enc.StatueBoneFallback"))
      : `${tQty}${tr.text}`;
    html += `<p class="exp-subtable-treasure"><strong><i class="fa-solid fa-gem"></i> ${esc(loc("Enc.TreasureRoll"))} (${tr.roll}):</strong> ${tBody}</p>`;
  }
  return `${html}</div>`;
}

const SUBTABLES = [
  { keys: ["exploradores muertos", "dead explorers"], tables: [["Compendium.dnd-tomb-annihilation.tables.RollTable.dmgRanEncDeadExp", "Exploradores muertos (1d20)"], ["Compendium.dnd-tomb-annihilation.tables.RollTable.dmgTreasureDrops", "Botín (1d100)"]] },
  { keys: ["exploradores", "explorer", "band of explorers"], tables: [["Compendium.dnd-tomb-annihilation.tables.RollTable.toaAppBExplorers", "Situación del grupo (1d6)"]] },
  { keys: ["estatua de ubtao", "statue of ubtao"], tables: [["Compendium.dnd-tomb-annihilation.tables.RollTable.toaStatueofUbtao", "Estatua de Ubtao (1d4)"], ["Compendium.dnd-tomb-annihilation.tables.RollTable.dmgTreasureDrops", "Botín (1d100)"]] },
  { keys: ["plantas raras", "rare plant"], tables: [["Compendium.dnd-tomb-annihilation.tables.RollTable.toaRarePlants000", "Plantas raras (1d6)"]] }
];
function subtableLinks(name) {
  const low = String(name ?? "").toLowerCase();
  const hit = SUBTABLES.find(s => s.keys.some(k => low.includes(k)));
  if (!hit) return "";
  const links = hit.tables.map(([uuid, label]) => `<a class="content-link" draggable="true" data-link data-uuid="${esc(uuid)}"><i class="fa-solid fa-table-list"></i> ${esc(label)}</a>`).join(" · ");
  return `<p class="exp-subtables"><i class="fa-solid fa-dice"></i> ${esc(loc("Enc.Subtables"))}: ${links}</p>`;
}

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const link = (d) => d.uuid
  ? `<a class="content-link" draggable="true" data-link data-uuid="${esc(d.uuid)}"><i class="fa-solid fa-dragon"></i> ${esc(d.name)}</a>`
  : `<strong>${esc(d.name)}</strong>`;

/**
 * Tarjeta del DM con el encuentro y quién lo detecta.
 * @param {{watchers?: {name: string, passive: number}[], fogMorning?: boolean, fast?: boolean}} o
 */
export function encounterCard(check, { watchers = [], fogMorning = false, fast = false, note = "", stealth = false, alarm = false, tinyHut = false, weatherWatch = null } = {}) {
  const d = check.draw ?? {};
  const det = d.detect ?? detectionFor(d.name);
  const night = check.slot === "night";
  const rows = [
    { label: loc("Enc.Check"), value: check.manual ? loc("Enc.ManualCheck") : loc("Enc.CheckValue", { roll: check.roll, target: check.target }) },
    { label: loc("Enc.Result"), value: link(d) + (d.category ? ` <span class="exp-badge">${esc(loc(`Enc.Cat.${d.category}`))}</span>` : "") + (d.total != null ? ` <span class="exp-muted">(${d.total}${d.modifier ? `, ${loc("Enc.Mod", { n: d.modifier })}` : ""})</span>` : ""), html: true },
    ...(d.distance ? [{ label: loc("Enc.Distance"), value: loc("Enc.DistanceValue", { feet: d.distance.feet, formula: d.distance.formula }) }] : [])
  ];
  let body = (d.text ? `<div class="exp-enc-text">${d.text}</div>` : "") + (note ? `<p><i class="fa-solid fa-eye"></i> ${esc(note)}</p>` : "");
  const dc = night ? det?.night?.dc ?? null : det?.dc ?? null;
  if (dc != null && watchers.length) {
    const basePenalty = (fast ? 5 : 0) + (fogMorning && check.slot === "morning" ? 5 : 0);
    // Clima vivo (`weatherWatch`: { n, label }): calima −5 de día, noche estrellada +5. La bonificación cuenta siempre;
    // la penalización, como la niebla, no a quien la anula (Poción del vigía).
    const wn = Number(weatherWatch?.n) || 0;
    const lines = watchers.map(w => {
      const p = w.passive - (w.noPenalty ? 0 : basePenalty) + (wn > 0 || !w.noPenalty ? wn : 0);
      // La Poción del vigía normal o superior anula también el −5 de la noche.
      const ok = w.noSurprise ? true : (night && det?.night?.disadvantage && !w.noPenalty ? p - 5 >= dc : p >= dc);
      return `<li class="${ok ? "exp-good" : "exp-bad"}">${esc(w.name)} (${p}) ${ok ? loc("Enc.Spots") : loc("Enc.Surprised")}</li>`;
    });
    body += `<p>${loc(night ? "Enc.WatchDC" : "Enc.PassiveDC", { dc })}</p><ul class="exp-list">${lines.join("")}</ul>`;
    if (wn) body += `<p class="exp-hint"><i class="fa-solid fa-cloud-sun" inert></i> ${esc(loc("Enc.WeatherWatch", { label: weatherWatch.label ?? "", n: wn > 0 ? `+${wn}` : wn }))}</p>`;
  } else if (!night && !watchers.length) body += `<p class="exp-bad"><i class="fa-solid fa-eye-slash"></i> ${esc(loc("Enc.NoWatchers"))}</p>`;
  else if (det?.note) body += `<p>${loc(`Enc.Note.${det.note}`)}</p>`;
  if (d.weather) body += `<p class="exp-hint"><i class="fa-solid fa-cloud-sun-rain" inert></i> ${esc(loc("Enc.ByWeather", { event: loc(`Weather.Event.${d.weather}`) }))}</p>`;
  if (!night && stealth) body += `<p class="exp-good"><i class="fa-solid fa-shoe-prints"></i> ${esc(loc("Enc.StealthNote"))}</p>`;
  if (night && alarm) body += `<p class="exp-good"><i class="fa-solid fa-bell"></i> ${esc(loc("Enc.AlarmNote"))}</p>`;
  if (night && tinyHut) body += `<p class="exp-good"><i class="fa-solid fa-igloo"></i> ${esc(loc("Enc.TinyHutNote"))}</p>`;
  if (d.cache) body += `<p class="exp-good"><i class="fa-solid fa-box-open"></i> ${loc("Enc.CacheFound")}</p>`;
  if (d.subtable) body += formatSubtableBlock(d.subtable);
  else body += subtableLinks(d.name);
  if (d.distance && night) body += `<p class="exp-hint">${esc(loc("Enc.DistanceNight"))}</p>`;
  return card({
    icon: night ? "fa-solid fa-moon" : "fa-solid fa-paw", kind: "encounter", tone: "danger",
    title: loc(`Enc.Slot.${check.slot}`), subtitle: [check.zone ? loc(`Zone.${check.zone}`) : "", check.threat ? loc(`Threat.${check.threat}`) : ""].filter(Boolean).join(" · "),
    rows, body,
    buttons: [
      ...(d.cache ? [{ action: "exp-open-cache", label: loc("Cache.Open"), icon: "fa-solid fa-box-open", gmOnly: true }] : []),
      ...(active(AA) && (d.cache || d.subtable?.kind === "deadExplorers" || d.subtable?.treasure) ? [{ action: "exp-aa-loot", label: loc("Enc.AALoot"), icon: "fa-solid fa-coins", gmOnly: true }] : []),
      ...(d.uuid && !d.cache ? [{ action: "exp-enc-place", label: loc("Enc.Place"), icon: "fa-solid fa-chess-pawn", gmOnly: true, data: { uuid: d.uuid, feet: d.distance?.feet ?? "" } }] : []),
      ...(d.cache ? [] : [{ action: "exp-combat-weather", label: loc("SceneWeather.Button"), icon: "fa-solid fa-cloud-showers-heavy", gmOnly: true }]),
      { action: "exp-enc-play", label: loc("Enc.Play"), icon: "fa-solid fa-swords", gmOnly: true },
      { action: "exp-enc-avoid", label: loc("Enc.Avoided"), icon: "fa-solid fa-person-walking-arrow-right", gmOnly: true },
      { action: "exp-enc-reroll", label: loc("Enc.Reroll"), icon: "fa-solid fa-rotate", gmOnly: true },
      ...(d.cache ? [] : exposureButtons(d.name))
    ]
  });
}
