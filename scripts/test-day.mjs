/**
 * Día de prueba (dry-run): simula todas las tiradas de un día de expedición
 * (clima, orientación, encuentros, actividades de viaje, alijo/cache real,
 * entrega/identificación de hierbas y diagnóstico de puentes)
 * sin modificar el día actual, la reserva, los PG, los efectos ni el hexágono.
 */
import { card } from "./chat.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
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

const esc = (s) => globalThis.foundry?.utils?.escapeHTML
  ? globalThis.foundry.utils.escapeHTML(String(s ?? ""))
  : String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const rollDie = (sides, rand = Math.random) => Math.floor(rand() * sides) + 1;

/** Nombre de muestra para el encuentro (la tabla real se tira en el día de verdad). */
const pickEncounterName = (d100) => { const list = loc("TestDay.Samples").split("|"); return list[Math.max(0, d100 - 1) % list.length]; };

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

/** Construye la tarjeta HTML de la simulación (solo lectura, con card()). */
export function formatTestDayCard(result) {
  const w = result.weather;
  const wParts = [loc(`Weather.Sky.${w.sky}`)];
  if (w.temp && w.temp !== "humid") wParts.push(loc(`Weather.Temp.${w.temp}`));
  if (w.fog) wParts.push(loc("Weather.Fog"));
  const small = [
    loc("TestDay.RollSky", { n: w.rolls.sky }),
    w.rolls.storm != null ? loc("TestDay.RollStorm", { n: w.rolls.storm }) : null,
    w.rolls.temp != null ? loc("TestDay.RollTemp", { n: w.rolls.temp }) : null,
    w.rolls.fog != null ? loc("TestDay.RollFog", { n: w.rolls.fog }) : null,
    w.shift ? loc("TestDay.Shift", { slot: w.shift.slot, kind: w.shift.kind }) : null,
    result.shelterDC ? loc("TestDay.ShelterDC", { n: result.shelterDC }) : null,
    result.fireDC ? loc("TestDay.FireDC", { n: result.fireDC }) : null,
    result.tinderboxReserve != null ? loc("TestDay.Tinder", { n: result.tinderboxReserve }) : null,
    result.streak?.kind ? loc(result.streak.kind === "flooding" ? "TestDay.Flood" : "TestDay.Drought", { n: result.streak.days }) : null,
    result.armorPrompt ? loc("TestDay.Armor") : null
  ].filter(Boolean).join(" · ");
  const okText = (ok) => loc(ok ? "TestDay.Success" : "TestDay.Failure");
  const rows = [];
  rows.push({ label: loc("TestDay.Weather"), html: true, value: `${esc(wParts.join(" · "))}${w.event ? ` · <strong>${esc(w.event)}</strong>` : ""}<br><small>${esc(small)}</small>` });
  const nav = result.navigation;
  rows.push({ label: loc("TestDay.Nav"), tone: nav.success ? "good" : "bad", html: true,
    value: `${esc(loc("TestDay.Survival"))} d20=${nav.roll} vs ${esc(loc("HamundUI.DC", { n: nav.dc }))} · <strong>${esc(loc(nav.success ? "TestDay.OnCourse" : "TestDay.Lost"))}</strong>${nav.disadvantage ? ` <small>(${esc(loc("TestDay.Disadv"))})</small>` : ""}` });
  for (const e of result.encounters) {
    const hit = e.triggered
      ? `<strong>${esc(loc("TestDay.Encounter"))}</strong> ${esc(e.encounterName ?? loc("TestDay.EncounterGeneric"))} (d100=${e.tableRoll}) · <small>${esc(loc("TestDay.Perception"))}</small>`
      : esc(loc("TestDay.NoEncounter"));
    rows.push({ label: loc(`Enc.Slot.${e.slot}`), tone: e.triggered ? "warn" : "", html: true, value: `d20=${e.roll} vs ${e.target}+ · ${hit}` });
  }
  for (const a of result.activities ?? []) {
    rows.push({ label: a.label, tone: a.success ? "good" : "", html: true,
      value: `${esc(a.skill)} d20=${a.roll} vs ${esc(loc("HamundUI.DC", { n: a.dc }))} · <strong>${esc(okText(a.success))}</strong>${a.detail ? `<br><small>${esc(a.detail)}</small>` : ""}` });
  }
  const c = result.cache;
  if (c) {
    const items = (c.items ?? []).join(", ");
    rows.push({ label: loc("TestDay.CacheRow"), tone: "good", html: true,
      value: `d20=${c.roll} → <strong>${esc(c.name)}</strong>${c.extra ? ` + Extra (d10=${c.extra.roll}): <strong>${esc(c.extra.name)}</strong>` : ""}`
        + (items ? `<br><small>${esc(loc("TestDay.WouldGive", { items }))}</small>` : "")
        + (c.hasHerb ? `<br><small>${esc(loc("TestDay.HerbIncluded", { herb: c.herbPreview ?? loc("TestDay.Yes") }))}</small>` : "") });
  }
  const f = result.forage, herb = f.herb;
  const herbInfo = herb
    ? `${esc(herb.name)} <small>(${esc(herb.rarity ?? "common")}${herb.toxicity && herb.toxicity !== "ninguna" ? ` · ${esc(loc("TestDay.Tox", { n: herb.toxicity }))}` : ""}${result.bridges?.herbUnidentified ? ` · ${esc(loc("TestDay.Unidentified"))}` : ""})</small>`
    : "—";
  const source = result.herbSource === "armas-ampliadas" ? "Armería y Botica Ampliadas" : loc("TestDay.Local");
  rows.push({ label: loc("TestDay.Herbal"), tone: f.success ? "good" : "", html: true,
    value: `${esc(loc("TestDay.HerbSkill"))} d20=${f.roll} vs ${esc(loc("HamundUI.DC", { n: f.dc }))} · ${esc(okText(f.success))}<br><small>${loc("TestDay.Sample", { source: esc(source), herb: herbInfo })}</small>` });
  if (result.forecast) {
    const fc = result.forecast;
    const what = fc.success ? loc("TestDay.Tomorrow", { sky: loc(`Weather.Sky.${fc.sky}`) + (fc.event ? ` (${fc.event})` : "") }) : loc("TestDay.Uncertain");
    rows.push({ label: loc("TestDay.Forecast"), html: true, value: `<small>${esc(loc("TestDay.ForecastSkill"))} d20=${fc.skillTotal} vs ${esc(loc("HamundUI.DC", { n: fc.dc }))} · ${esc(what)}</small>` });
  }
  const b = result.bridges ?? {};
  const on = (x, off = "TestDay.Off") => loc(x ? "TestDay.On" : off);
  rows.push({ label: loc("TestDay.Bridges"), html: true, value: `<small>${esc(loc("TestDay.BridgeLine", { aa: on(b.aaActive), herb: on(b.herbApi, "TestDay.LocalShort"), hg: on(b.hgActive) }))}</small>` });
  if (result.weatherBrief) rows.push({ label: loc("TestDay.Checklist"), html: true, value: `<small>${esc(result.weatherBrief)}</small>` });
  if (result.skillsSummary) rows.push({ label: loc("TestDay.Skills"), html: true, value: `<small>${esc(result.skillsSummary)}</small>` });
  return card({ icon: "fa-solid fa-flask", kind: "test-day", title: loc("TestDay.Title"),
    subtitle: loc("TestDay.Sub", { zone: loc(`Zone.${result.zone}`), biome: loc(`Hamund.Biome.${result.biome}`) }),
    rows, body: `<p class="exp-hint">${esc(loc("TestDay.DryRun"))}</p>` });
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
    { key: "hunt", label: loc("TestDay.Hunt"), skill: loc("TestDay.Survival"), roll: huntRoll, dc: forageDc, success: huntRoll >= forageDc, detail: loc(huntRoll >= forageDc ? "TestDay.HuntOk" : "TestDay.HuntFail") },
    { key: "water", label: loc("TestDay.Water"), skill: loc("TestDay.Survival"), roll: waterRoll, dc: forageDc, success: waterRoll >= forageDc, detail: loc(waterRoll >= forageDc ? "TestDay.WaterOk" : "TestDay.WaterFail") },
    { key: "cache", label: loc("TestDay.Cache"), skill: loc("TestDay.Perception"), roll: cacheSearchRoll, dc: 15, success: cacheSearchRoll >= 15, detail: loc(cacheSearchRoll >= 15 ? "TestDay.CacheOk" : "TestDay.CacheFail") }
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
  const cacheDrops = (cacheEntry?.drops ?? []).map(d => d.label || d.name || (d.kind === "reserve" ? loc("TestDay.ReserveDrop") : d.kind));
  const hasHerbDrop = (cacheEntry?.drops ?? []).some(d => d.source === "hamund");
  let extra = null;
  if (isMg) {
    const extraRoll = await evalDie("1d10", 10, rand, useRealRolls);
    const extraEntry = tableEntry(LOOT_EXTRA, extraRoll);
    extra = { roll: extraRoll, name: extraEntry?.name ?? "Extra" };
  }
  const cache = {
    roll: cacheRoll,
    name: cacheEntry?.name ?? loc("TestDay.CacheDefault"),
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
      loc("TestDay.Sk.Nav", { n: navigation.dc }),
      loc("TestDay.Sk.Forage", { n: forageDc }),
      loc("TestDay.Sk.Cache"),
      loc("TestDay.Sk.Herb"),
      encounters.some(e => e.triggered) ? loc("TestDay.Sk.Enc") : null,
      shDC ? loc("TestDay.Sk.Shelter", { n: shDC }) : null,
      fireDC ? loc("TestDay.Sk.Fire", { n: fireDC }) : null,
      weather.temp === "scorching" ? loc("TestDay.Sk.Heat") : null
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
      speaker: { alias: loc("TestDay.Speaker") },
      flags: { [MODULE_ID]: { testDay: true, dryRun: true } }
    };
    if (globalThis.CONST?.CHAT_MESSAGE_STYLES) payload.messageMode = "gm";
    await globalThis.ChatMessage.create(payload);
  }

  return result;
}
