/**
 * Encuentros aleatorios: objetivo del d20, tabla según zona y amenaza, tirada en la tabla y tarjeta del DM.
 */
import { rollDistance } from "./creatures.mjs";
import { JUNGLE_ZONES, MODULE_ID, loc } from "./constants.mjs";
import { CACHE_WORDS, DETECTION } from "./data/detection.mjs";
import { secretRoll } from "./dice.mjs";
import { card } from "./chat.mjs";
import { getRules, getSetting, isMeatgrinder } from "./settings.mjs";
import { exposureButtons } from "./diseases.mjs";

/** Resultado del d20 a partir del cual hay encuentro. */
export function encounterTarget({ slot = "morning", omu = false, hadEncounter = false, rules, meatgrinder = false, noise = 0, stealth = false }) {
  const E = rules.encounters, M = rules.meatgrinder;
  let t = omu ? (meatgrinder ? M.omu : E.omu) : (meatgrinder ? M.target : E.target);
  if (hadEncounter && E.antiSaturation) t = Math.max(t, E.repeat);
  if (slot === "night" && noise > 0) t -= noise;
  if (slot !== "night" && stealth) t += 2;
  return Math.max(1, t);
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

/** Nombre, enlace e imagen de un resultado (v12 y v13). */
export function resultInfo(r) {
  if (!r) return null;
  const uuid = r.documentUuid ?? (r.documentCollection && r.documentId ? `${r.documentCollection}.${r.documentId}` : null);
  return { name: r.name || r.text || r.description || "—", uuid, img: r.img ?? null, description: r.description ?? "" };
}

const isCache = (name) => CACHE_WORDS.some(w => String(name).toLowerCase().includes(w));

const EXPLORATION_WORDS = Object.freeze([
  "almiraj", "chwinga", "explorador", "explorer", "scout", "enclave esmeralda", "emerald enclave",
  "aldani", "tabaxi", "aarakocra", "enano albino", "enanos albinos", "albino dwar",
  "estatua de ubtao", "statue of ubtao", "bruma mágica", "bruma magica", "mad monkey mist", "mist"
]);

/** Clasifica un resultado de tabla en "cache", "exploration" o "battle". */
export function encounterCategory(entry) {
  if (!entry) return "battle";
  const name = typeof entry === "string" ? entry : (entry.name || entry.text || "");
  if (entry?.flags?.[MODULE_ID]?.cache || isCache(name)) return "cache";
  const low = String(name).toLowerCase();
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
export async function checkEncounter(slot, { zone, threat = null, omu = false, hadEncounter = false, noise = 0, stealth = false } = {}) {
  const rules = getRules(), meatgrinder = isMeatgrinder();
  const target = encounterTarget({ slot, omu, hadEncounter, rules, meatgrinder, noise, stealth });
  const roll = (await secretRoll("1d20", { theme: "danger" })).total;
  const out = { slot, roll, target, hit: roll >= target, draw: null, zone, threat };
  if (!out.hit) return out;
  out.draw = await drawEncounter(zone, threat);
  return out;
}

/** Tira en la tabla que toque (o filtra por categoría/resultado concreto). */
export async function drawEncounter(zone, threat, { category = "all", resultId = null } = {}) {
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
      return {
        ...info,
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
      return {
        ...info,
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

  const max = Math.max(100, ...table.results.map(r => r.range?.[1] ?? 0));
  const raw = (await secretRoll(table.formula || "1d100", { theme: "danger" })).total;
  const total = Math.min(max, raw + spec.modifier);
  const results = table.getResultsForRoll ? table.getResultsForRoll(total) : [];
  const info = resultInfo(results[0]) ?? { name: "—", uuid: null };
  const cat = encounterCategory(results[0] ?? info);
  const cache = cat === "cache" || isCache(info.name);
  const distance = cache ? null : await rollDistance(zone);
  return { ...info, total, raw, modifier: spec.modifier, table: table.name, tableUuid: table.uuid, cache, category: cat, detect: detectionFor(info.name), distance };
}

/** Datos de detección por palabras clave. */
export function detectionFor(name) {
  const n = String(name ?? "").toLowerCase();
  return DETECTION.find(d => d.keys.some(k => n.includes(k))) ?? null;
}

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const link = (d) => d.uuid
  ? `<a class="content-link" draggable="true" data-link data-uuid="${esc(d.uuid)}"><i class="fa-solid fa-dragon"></i> ${esc(d.name)}</a>`
  : `<strong>${esc(d.name)}</strong>`;

/**
 * Tarjeta del DM con el encuentro y quién lo detecta.
 * @param {{watchers?: {name: string, passive: number}[], fogMorning?: boolean, fast?: boolean}} o
 */
export function encounterCard(check, { watchers = [], fogMorning = false, fast = false, note = "", stealth = false, alarm = false, tinyHut = false } = {}) {
  const d = check.draw ?? {};
  const det = d.detect ?? detectionFor(d.name);
  const night = check.slot === "night";
  const rows = [
    { label: loc("Enc.Check"), value: check.manual ? loc("Enc.ManualCheck") : loc("Enc.CheckValue", { roll: check.roll, target: check.target }) },
    { label: loc("Enc.Result"), value: link(d) + (d.total != null ? ` <span class="exp-muted">(${d.total}${d.modifier ? `, ${loc("Enc.Mod", { n: d.modifier })}` : ""})</span>` : ""), html: true },
    ...(d.distance ? [{ label: loc("Enc.Distance"), value: loc("Enc.DistanceValue", { feet: d.distance.feet, formula: d.distance.formula }) }] : [])
  ];
  let body = note ? `<p><i class="fa-solid fa-eye"></i> ${esc(note)}</p>` : "";
  const dc = night ? det?.night?.dc ?? null : det?.dc ?? null;
  if (dc != null && watchers.length) {
    const basePenalty = (fast ? 5 : 0) + (fogMorning && check.slot === "morning" ? 5 : 0);
    const lines = watchers.map(w => {
      const p = w.passive - (w.noPenalty ? 0 : basePenalty);
      // La Poción del vigía normal o superior anula también el −5 de la noche.
      const ok = w.noSurprise ? true : (night && det?.night?.disadvantage && !w.noPenalty ? p - 5 >= dc : p >= dc);
      return `<li class="${ok ? "exp-good" : "exp-bad"}">${esc(w.name)} (${p}) ${ok ? loc("Enc.Spots") : loc("Enc.Surprised")}</li>`;
    });
    body += `<p>${loc(night ? "Enc.WatchDC" : "Enc.PassiveDC", { dc })}</p><ul class="exp-list">${lines.join("")}</ul>`;
  } else if (!night && !watchers.length) body += `<p class="exp-bad"><i class="fa-solid fa-eye-slash"></i> ${esc(loc("Enc.NoWatchers"))}</p>`;
  else if (det?.note) body += `<p>${loc(`Enc.Note.${det.note}`)}</p>`;
  if (!night && stealth) body += `<p class="exp-good"><i class="fa-solid fa-shoe-prints"></i> ${esc(loc("Enc.StealthNote"))}</p>`;
  if (night && alarm) body += `<p class="exp-good"><i class="fa-solid fa-bell"></i> ${esc(loc("Enc.AlarmNote"))}</p>`;
  if (night && tinyHut) body += `<p class="exp-good"><i class="fa-solid fa-igloo"></i> ${esc(loc("Enc.TinyHutNote"))}</p>`;
  if (d.cache) body += `<p class="exp-good"><i class="fa-solid fa-box-open"></i> ${loc("Enc.CacheFound")}</p>`;
  if (d.distance && night) body += `<p class="exp-hint">${esc(loc("Enc.DistanceNight"))}</p>`;
  return card({
    icon: night ? "fa-solid fa-moon" : "fa-solid fa-paw", kind: "encounter", tone: "danger",
    title: loc(`Enc.Slot.${check.slot}`), subtitle: check.zone ? loc(`Zone.${check.zone}`) : "",
    rows, body,
    buttons: [
      ...(d.cache ? [{ action: "exp-open-cache", label: loc("Cache.Open"), icon: "fa-solid fa-box-open", gmOnly: true }] : []),
      ...(d.uuid && !d.cache ? [{ action: "exp-enc-place", label: loc("Enc.Place"), icon: "fa-solid fa-chess-pawn", gmOnly: true, data: { uuid: d.uuid, feet: d.distance?.feet ?? "" } }] : []),
      { action: "exp-enc-play", label: loc("Enc.Play"), icon: "fa-solid fa-swords", gmOnly: true },
      { action: "exp-enc-avoid", label: loc("Enc.Avoided"), icon: "fa-solid fa-person-walking-arrow-right", gmOnly: true },
      { action: "exp-enc-reroll", label: loc("Enc.Reroll"), icon: "fa-solid fa-rotate", gmOnly: true },
      ...(d.cache ? [] : exposureButtons(d.name))
    ]
  });
}
