/**
 * Día de prueba (dry-run): simula todas las tiradas de un día de expedición
 * (clima, orientación, encuentros, actividades de viaje, alijo/cache real,
 * entrega/identificación de hierbas y diagnóstico de puentes)
 * sin modificar el día actual, la reserva, los PG, los efectos ni el hexágono.
 */
import { MODULE_ID } from "./constants.mjs";
import { DEFAULT_RULES } from "./data/rules.mjs";
import { CACHE_TABLE, LOOT_EXTRA } from "./data/tables.mjs";
import { encounterTarget } from "./encounters.mjs";
import { rollBiomeHerb } from "./hamund.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { computeWeatherStreak, forecastWeather, formatWeatherBrief, rollWeatherEvent, rollWeatherShift, shelterDC, weatherEffects } from "./weather.mjs";
import { getState } from "./state.mjs";
import { currentZone } from "./zones.mjs";

const ZONE_TO_BIOME = Object.freeze({
  coastalJungle: "forest",
  jungle: "forest",
  deepJungle: "swamp",
  coast: "coast",
  lake: "coast",
  river: "coast",
  grassland: "grassland",
  hill: "mountain",
  mountain: "mountain",
  swamp: "swamp",
  wasteland: "desert",
  ruins: "cave",
  ocean: "coast"
});

const SKY_LABELS = Object.freeze({
  clear: "Despejado",
  light: "Lluvia ligera",
  heavy: "Lluvia intensa",
  storm: "Tormenta tropical"
});

const TEMP_LABELS = Object.freeze({
  humid: "Húmedo",
  hot: "Caluroso",
  scorching: "Abrasador"
});

const SLOT_LABELS = Object.freeze({
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche"
});

const ZONE_LABELS = Object.freeze({
  coastalJungle: "Jungla costera",
  jungle: "Jungla",
  deepJungle: "Jungla profunda",
  coast: "Costa",
  lake: "Lago",
  river: "Río",
  grassland: "Pradera",
  hill: "Colinas",
  mountain: "Montaña",
  swamp: "Pantano",
  wasteland: "Yermo",
  ruins: "Ruinas",
  ocean: "Océano"
});

const BIOME_LABELS = Object.freeze({
  forest: "Bosque / Jungla",
  swamp: "Pantano",
  coast: "Costa",
  grassland: "Pradera",
  mountain: "Montaña",
  desert: "Desierto / Yermo",
  cave: "Cueva / Ruinas",
  arctic: "Ártico",
  barovia: "Barovia"
});

const esc = (s) => globalThis.foundry?.utils?.escapeHTML
  ? globalThis.foundry.utils.escapeHTML(String(s ?? ""))
  : String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const rollDie = (sides, rand = Math.random) => Math.floor(rand() * sides) + 1;

const SAMPLE_ENCOUNTERS = Object.freeze([
  "Alijo abandonado", "Almiraj", "Chwinga", "Puesto del Enclave Esmeralda",
  "Aldani", "Cazador tabaxi", "Aarakocra", "Enanos albinos", "Estatua de Ubtao",
  "Bruma mágica", "Babuinos", "Cocodrilos", "Hombres lagarto", "Grungs",
  "Serpiente constrictora", "Jabalíes gigantes", "Escorpiones gigantes", "Arañas gigantes",
  "Trasgos batiri", "Velocirraptores", "Necrófagos", "Yuan-ti", "Tigre", "Simios",
  "Jaculis", "Serpiente venenosa gigante", "Girallones", "Enredaderas asesinas",
  "Montículo andante", "Kamadans", "Caníbales", "Eblis", "Alosaurios", "Tiranosaurio",
  "Exploradores muertos", "Plantas raras"
]);

const pickEncounterName = (d100) => SAMPLE_ENCOUNTERS[Math.max(0, d100 - 1) % SAMPLE_ENCOUNTERS.length];

async function evalDie(formula, sides, rand, useRealRolls) {
  if (useRealRolls && typeof globalThis.Roll === "function") {
    try {
      const r = await new globalThis.Roll(formula).evaluate();
      return Number(r.total) || (Math.floor(rand() * sides) + 1);
    } catch {}
  }
  return Math.floor(rand() * sides) + 1;
}

const band = (table, n) => Object.entries(table).find(([, [lo, hi]]) => n >= lo && n <= hi)?.[0];
const tableEntry = (table, n) => table.results.find(r => n >= r.range[0] && n <= r.range[1]) ?? table.results[0];

function safeRules() {
  try { return getRules?.() ?? DEFAULT_RULES; } catch { return DEFAULT_RULES; }
}

function safeState() {
  try { return getState?.() ?? {}; } catch { return {}; }
}

function safeZone() {
  try { return currentZone?.()?.zone ?? null; } catch { return null; }
}

function safeMeatgrinder() {
  try { return !!isMeatgrinder?.(); } catch { return false; }
}

function detectBridges() {
  const mods = globalThis.game?.modules;
  const aaActive = !!mods?.get?.("armas-ampliadas")?.active;
  const hgActive = !!mods?.get?.("heridas-graves")?.active;
  const herbApi = !!(globalThis.HerbolarioAlquimia?.hamund?.rollBiomeHerb);
  let herbUnidentified = null;
  try {
    if (aaActive && globalThis.game?.settings?.get) {
      herbUnidentified = globalThis.game.settings.get("armas-ampliadas", "requireHerbIdentification") !== false;
    }
  } catch {}
  return { aaActive, hgActive, herbApi, herbUnidentified };
}

/** Simula el clima del día (sin lanzar dados físicos ni tocar el estado). */
function simulateWeather(zone, rules, rand) {
  const W = rules.weather ?? DEFAULT_RULES.weather;
  const extras = rules.extras ?? {};
  const rolls = { sky: rollDie(20, rand) };
  let sky = band(W.sky, rolls.sky) ?? "light";
  if (sky === "heavy") {
    rolls.storm = rollDie(100, rand);
    if (rolls.storm <= (W.storm ?? 25)) sky = "storm";
  }
  let temp = "humid";
  if (extras.temperature !== false && (sky === "clear" || sky === "light")) {
    const a = rollDie(20, rand);
    const b = sky === "clear" ? rollDie(20, rand) : a;
    rolls.temp = sky === "clear" ? Math.max(a, b) : a;
    temp = band(W.temp, rolls.temp) ?? "humid";
  }
  let fog = false;
  if (extras.fog !== false && sky !== "storm" && (W.fog?.zones ?? []).includes(zone)) {
    rolls.fog = rollDie(20, rand);
    fog = rolls.fog >= (W.fog?.min ?? 17);
  }
  const event = extras.weatherEffects !== false ? rollWeatherEvent({ zone, sky, temp, rand }) : null;
  const shift = extras.weatherEffects !== false ? rollWeatherShift({ sky, temp, fog, rand }) : null;
  return { sky, temp, fog, event, shift, rolls };
}

/** Construye la tarjeta HTML de la simulación (solo lectura, estilo .exp-card). */
export function formatTestDayCard(result) {
  const w = result.weather;
  const wParts = [SKY_LABELS[w.sky] ?? w.sky];
  if (w.temp && w.temp !== "humid") wParts.push(TEMP_LABELS[w.temp] ?? w.temp);
  if (w.fog) wParts.push("Niebla matinal");
  const weatherRolls = [
    `cielo d20=${w.rolls.sky}`,
    w.rolls.storm != null ? `tormenta d100=${w.rolls.storm}` : null,
    w.rolls.temp != null ? `temp d20=${w.rolls.temp}` : null,
    w.rolls.fog != null ? `niebla d20=${w.rolls.fog}` : null
  ].filter(Boolean).join(" · ");

  const navTone = result.navigation.success ? "good" : "bad";
  const navText = result.navigation.success ? "En rumbo" : "Perdidos";
  const encLines = result.encounters.map(e => {
    const slot = SLOT_LABELS[e.slot] ?? e.slot;
    const hit = e.triggered
      ? `<strong>¡Encuentro!</strong> ${esc(e.encounterName ?? "Encuentro")} (d100=${e.tableRoll}) · <small>Percepción</small>`
      : "Sin encuentro";
    return `<div class="exp-row${e.triggered ? " exp-warn" : ""}"><dt>${esc(slot)}</dt><dd>d20=${e.roll} vs ${e.target}+ · ${hit}</dd></div>`;
  }).join("");

  const actLines = (result.activities ?? []).map(a =>
    `<div class="exp-row exp-${a.success ? "good" : "muted"}"><dt>${esc(a.label)}</dt><dd>${esc(a.skill)} d20=${a.roll} vs CD ${a.dc} · <strong>${a.success ? "Éxito" : "Fallo"}</strong>${a.detail ? `<br><small>${esc(a.detail)}</small>` : ""}</dd></div>`
  ).join("");

  const c = result.cache;
  const cacheItems = (c?.items ?? []).map(it => esc(it)).join(", ");
  const cacheHtml = c
    ? `<div class="exp-row exp-good"><dt>Alijo (test)</dt><dd>d20=${c.roll} → <strong>${esc(c.name)}</strong>${c.extra ? ` + Extra (d10=${c.extra.roll}): <strong>${esc(c.extra.name)}</strong>` : ""}${cacheItems ? `<br><small>Entregaría: ${cacheItems}</small>` : ""}${c.hasHerb ? `<br><small>Incluye hierba de Hamund: ${esc(c.herbPreview ?? "sí")}</small>` : ""}</dd></div>`
    : "";

  const f = result.forage;
  const herb = f.herb;
  const idNote = result.bridges?.herbUnidentified ? " · llega sin identificar" : "";
  const herbInfo = herb
    ? `${esc(herb.name)} <small>(${esc(herb.rarity ?? "common")}${herb.toxicity && herb.toxicity !== "ninguna" ? ` · tox. ${esc(herb.toxicity)}` : ""}${idNote})</small>`
    : "—";

  const zoneLabel = ZONE_LABELS[result.zone] ?? result.zone;
  const biomeLabel = BIOME_LABELS[result.biome] ?? result.biome;
  const sourceLabel = result.herbSource === "armas-ampliadas" ? "Armería y Botica Ampliadas" : "Chult (local)";
  const b = result.bridges ?? {};
  const bridgeLine = `AA: ${b.aaActive ? "OK" : "no"} · Herbolario: ${b.herbApi ? "OK" : "local"} · HG: ${b.hgActive ? "OK" : "no"}`;

  return `<div class="exp-card exp-test-day" data-kind="test-day">`
    + `<header class="exp-card-head"><i class="fa-solid fa-flask"></i><div>`
    + `<h3>Día de prueba</h3>`
    + `<p>Simulación (${esc(zoneLabel)} · ${esc(biomeLabel)}) — sin cambios reales</p>`
    + `</div></header>`
    + `<dl class="exp-rows">`
    + `<div class="exp-row"><dt>Clima</dt><dd>${esc(wParts.join(" · "))}${w.event ? ` · <strong>${esc(w.event)}</strong>` : ""}<br><small>${esc(weatherRolls)}${w.shift ? ` · cambio ${esc(w.shift.slot)}: ${esc(w.shift.kind)}` : ""}${result.shelterDC ? ` · refugio CD ${result.shelterDC}` : ""}${result.fireDC ? ` · fuego CD ${result.fireDC}` : ""}${result.tinderboxReserve != null ? ` · yesqueros en reserva: ${result.tinderboxReserve}` : ""}${result.streak?.kind ? ` · racha ${result.streak.kind === "flooding" ? "inundación" : "sequía"} (${result.streak.days}d)` : ""}${result.armorPrompt ? " · preguntar si se quitan armadura" : ""}</small></dd></div>`
    + `<div class="exp-row exp-${navTone}"><dt>Orientación</dt><dd>Supervivencia d20=${result.navigation.roll} vs CD ${result.navigation.dc} · <strong>${navText}</strong>${result.navigation.disadvantage ? " <small>(desventaja)</small>" : ""}</dd></div>`
    + encLines
    + actLines
    + cacheHtml
    + `<div class="exp-row exp-${f.success ? "good" : "muted"}"><dt>Herbolario</dt><dd>Naturaleza/Sup. d20=${f.roll} vs CD ${f.dc} · ${f.success ? "Éxito" : "Fallo"}<br><small>Muestra (${esc(sourceLabel)}): ${herbInfo}</small></dd></div>`
    + (result.forecast ? `<div class="exp-row"><dt>Pronóstico</dt><dd><small>Sup/Nat d20=${result.forecast.skillTotal} vs CD ${result.forecast.dc} · ${result.forecast.success ? `Mañana: ${esc(SKY_LABELS[result.forecast.sky] ?? result.forecast.sky)}${result.forecast.event ? ` (${esc(result.forecast.event)})` : ""}` : "Incierto"}</small></dd></div>` : "")
    + `<div class="exp-row"><dt>Puentes</dt><dd><small>${esc(bridgeLine)}</small></dd></div>`
    + (result.weatherBrief ? `<div class="exp-row"><dt>Checklist DJ</dt><dd><small>${esc(result.weatherBrief)}</small></dd></div>` : "")
    + (result.skillsSummary ? `<div class="exp-row"><dt>Pruebas del día</dt><dd><small>${esc(result.skillsSummary)}</small></dd></div>` : "")
    + `</dl>`
    + `<div class="exp-body"><small>Dry-run: no modifica el día actual, la reserva de agua/comida, los PG ni la posición del grupo.</small></div>`
    + `</div>`;
}

/**
 * Ejecuta un día de prueba completamente en seco (dry-run).
 */
export async function runTestDay({ biome, zone, pace, omu, meatgrinder, postChat = true, useRealRolls = true, rand = Math.random } = {}) {
  const rules = safeRules();
  const state = safeState();
  const activeZone = zone ?? safeZone() ?? "jungle";
  const activeBiome = biome ?? ZONE_TO_BIOME[activeZone] ?? "forest";
  const activePace = pace ?? state?.plan?.pace ?? "normal";
  const isOmu = omu ?? !!state?.omu;
  const isMg = meatgrinder ?? safeMeatgrinder();
  const bridges = detectBridges();

  const weather = simulateWeather(activeZone, rules, rand);

  // Orientación
  const mods = rules.mods ?? DEFAULT_RULES.mods;
  const baseNavDc = rules.zones?.[activeZone]?.nav ?? 15;
  const navDc = baseNavDc
    + (activePace === "slow" ? (mods.slow ?? -5) : activePace === "fast" ? (mods.fast ?? 5) : 0)
    + (weather.sky === "clear" ? (mods.clearNav ?? -2) : weather.sky === "heavy" ? (mods.heavyNav ?? 2) : 0)
    + (weather.fog ? (mods.fog ?? 2) : 0);
  const navA = await evalDie("1d20", 20, rand, useRealRolls);
  const navB = weather.sky === "storm" ? await evalDie("1d20", 20, rand, useRealRolls) : navA;
  const navRoll = weather.sky === "storm" ? Math.min(navA, navB) : navA;
  const navigation = { roll: navRoll, dc: Math.max(1, navDc), disadvantage: weather.sky === "storm", success: navRoll >= Math.max(1, navDc) };

  // Encuentros (mañana / tarde / noche)
  let hadEncounter = false;
  const encounters = [];
  for (const slot of ["morning", "afternoon", "night"]) {
    const target = encounterTarget({ slot, omu: isOmu, hadEncounter, rules, meatgrinder: isMg });
    const roll = await evalDie("1d20", 20, rand, useRealRolls);
    const triggered = roll >= target;
    if (triggered) hadEncounter = true;
    const tableRoll = triggered ? await evalDie("1d100", 100, rand, useRealRolls) : null;
    encounters.push({
      slot, roll, target, triggered, tableRoll,
      encounterName: triggered ? pickEncounterName(tableRoll) : null
    });
  }

  // Actividades de viaje simuladas
  const baseForageDc = rules.zones?.[activeZone]?.forage ?? 12;
  const forageDc = Math.max(1, baseForageDc + (weather.temp === "scorching" ? (mods.scorchingForage ?? 2) : 0));
  const huntRoll = await evalDie("1d20", 20, rand, useRealRolls);
  const waterRoll = await evalDie("1d20", 20, rand, useRealRolls);
  const cacheSearchRoll = await evalDie("1d20", 20, rand, useRealRolls);
  const activities = [
    { key: "hunt", label: "Caza", skill: "Supervivencia", roll: huntRoll, dc: forageDc, success: huntRoll >= forageDc, detail: huntRoll >= forageDc ? "Aporta raciones de carne fresca" : "Sin presa" },
    { key: "water", label: "Buscar agua", skill: "Supervivencia", roll: waterRoll, dc: forageDc, success: waterRoll >= forageDc, detail: waterRoll >= forageDc ? "Encuentra fuente (hervir antes de beber)" : "Sin agua hallada" },
    { key: "cache", label: "Explorar alijos", skill: "Percepción", roll: cacheSearchRoll, dc: 15, success: cacheSearchRoll >= 15, detail: cacheSearchRoll >= 15 ? "Detecta rastro de alijo abandonado" : "Sin alijos a la vista" }
  ];

  // Herbolario / Forrajeo de hierbas (afectado por el clima)
  const wEff = weatherEffects(weather, rules, { meatgrinder: isMg });
  const herbMod = wEff.herbMod;
  const herbDc = Math.max(10, 16 + herbMod);
  const herbRoll = await evalDie("1d20", 20, rand, useRealRolls);
  const herbSuccess = herbRoll >= herbDc;
  const forecastRoll = await evalDie("1d20", 20, rand, useRealRolls);
  const forecast = forecastWeather({ zone: activeZone, rules, skillTotal: forecastRoll, dc: 13, rand });
  const fireDC = wEff.fireDC;
  const armorPrompt = wEff.armorHeatPrompt;
  const shDC = shelterDC(weather, { meatgrinder: isMg });
  let tinderboxReserve = null;
  try {
    const p = globalThis.game?.settings?.get?.("dnd5e", "primaryParty")?.actor;
    const pa = typeof p === "string" ? globalThis.game?.actors?.get?.(p) : (p?.getFlag ? p : null);
    if (pa) tinderboxReserve = Math.max(0, Number(pa.getFlag?.(MODULE_ID, "reserve")?.tinderbox ?? 0));
  } catch {}
  const weatherBrief = formatWeatherBrief(weather, rules, { history: state?.weatherHistory ?? [] });
  const streak = computeWeatherStreak(state?.weatherHistory ?? []);
  const rarity = herbRoll >= 21 ? "rare" : herbRoll >= 18 ? "uncommon" : "common";
  const externalRoll = globalThis.HerbolarioAlquimia?.hamund?.rollBiomeHerb;
  let herb = null;
  let herbSource = "local";
  try {
    if (typeof externalRoll === "function") {
      herb = externalRoll(activeBiome, rarity, rand);
      herbSource = "armas-ampliadas";
    } else {
      herb = rollBiomeHerb(activeBiome, rarity, rand);
    }
  } catch {
    try { herb = rollBiomeHerb(activeBiome, rarity, rand); } catch { herb = null; }
  }

  // Simulacro de Alijo / Cache real de CACHE_TABLE (+ LOOT_EXTRA si picadora de carne)
  const cacheRoll = await evalDie("1d20", 20, rand, useRealRolls);
  const cacheEntry = tableEntry(CACHE_TABLE, cacheRoll);
  const cacheDrops = (cacheEntry?.drops ?? []).map(d => d.label || d.name || (d.kind === "reserve" ? "Reserva de campaña" : d.kind));
  const hasHerbDrop = (cacheEntry?.drops ?? []).some(d => d.source === "hamund");
  let extra = null;
  if (isMg) {
    const extraRoll = await evalDie("1d10", 10, rand, useRealRolls);
    const extraEntry = tableEntry(LOOT_EXTRA, extraRoll);
    extra = { roll: extraRoll, name: extraEntry?.name ?? "Extra" };
  }
  const cache = {
    roll: cacheRoll,
    name: cacheEntry?.name ?? "Alijo",
    items: cacheDrops,
    hasHerb: hasHerbDrop,
    herbPreview: hasHerbDrop ? (herb?.name ?? null) : null,
    extra
  };

  const result = {
    dryRun: true,
    zone: activeZone,
    biome: activeBiome,
    pace: activePace,
    weather,
    navigation,
    encounters,
    activities,
    cache,
    forage: { roll: herbRoll, dc: herbDc, mod: herbMod, success: herbSuccess, rarity, herb },
    fireDC,
    shelterDC: shDC,
    tinderboxReserve,
    weatherBrief,
    streak,
    armorPrompt,
    forecast,
    herbSource,
    bridges,
    skillsSummary: [
      `Orientación: Supervivencia CD ${navigation.dc}`,
      `Caza/Agua: Supervivencia CD ${forageDc}`,
      `Alijos: Percepción CD 15`,
      `Hierbas: Naturaleza/Sup. CD 16 (21 rara)`,
      encounters.some(e => e.triggered) ? "Encuentro: Percepción (sorpresa)" : null,
      shDC ? `Refugio: Supervivencia CD ${shDC}` : null,
      fireDC ? `Fuego: Supervivencia CD ${fireDC}` : null,
      weather.temp === "scorching" ? "Calor abrasador: Salvación de CON CD 10" : null
    ].filter(Boolean).join(" · ")
  };

  const html = formatTestDayCard(result);
  result.html = html;

  if (postChat && globalThis.ChatMessage?.create) {
    const recipients = globalThis.ChatMessage.getWhisperRecipients?.("GM")?.map(u => u.id)
      ?? (globalThis.game?.users?.filter?.(u => u.isGM)?.map(u => u.id) ?? []);
    const payload = {
      content: html,
      whisper: recipients,
      speaker: { alias: "Expedición por Chult · Prueba" },
      flags: { [MODULE_ID]: { testDay: true, dryRun: true } }
    };
    if (globalThis.CONST?.CHAT_MESSAGE_STYLES) payload.messageMode = "gm";
    await globalThis.ChatMessage.create(payload);
  }

  return result;
}
