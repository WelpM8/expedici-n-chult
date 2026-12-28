/**
 * Clima vivo durante el día (1.42.0): el cambio de tiempo de la tarde y de la noche, la turbonada sobre el campamento y
 * el pronóstico (se tira en secreto al llegar la noche, se puede leer el cielo una vez y al amanecer se cumple).
 * Lo que es puro (`shiftedWeather`, `squallSaves`, `forecastChip`) se puede probar sin Foundry.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { managedMessage } from "./compat.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { BEE_HIVE, DRY_CAVE, DRY_WELL, LIGHTNING_STRIKE, LOCUST_PLAGUE, LOST_IN_FOG, SECURE_CAMP, SPORE_NIGHTMARE, SCENES, TREEFALL, WHIRLPOOL, WINDFALL_FRUIT, GEAR_WEAR_EVENTS, grimeOf, eventEnds, weatherHazardKeys, weatherMods } from "./data/weather-events.mjs";
import { hasCanopyHammock, hasGear, spendPitchOil } from "./data/shelter-gear.mjs";
import { GRIME, grimeOn, shieldedFrom, soilGear } from "./gear-grime.mjs";
import { sceneHelp, useHelp } from "./gear-help.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { secretSkillRoll } from "./navigation.mjs";
import { needsProfile, participates } from "./needs.mjs";
import { askRollAdd, requestSaves, saveSpec } from "./saves.mjs";
import { getRules, isMeatgrinder, isPublic } from "./settings.mjs";
import { appendWeatherHistory, getState, log, updateState } from "./state.mjs";
import { getDay, members } from "./toa.mjs";
import { adjustTodayHexes, resolveScene, sceneButton, sceneOf } from "./weather-scenes.mjs";
import { rollWeather, weatherEffects, weatherLabel } from "./weather.mjs";
import { expDialog, xpChip } from "./ui.mjs";
import { rollMode } from "./roll-modes.mjs";
import { currentSeason } from "./seasons.mjs";
import { guideNumber } from "./guides.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** CD para leer el cielo (Supervivencia o Naturaleza). */
export const READ_SKY_DC = 13;

/* -------------------------------------------- */
/*  Cambio de tiempo                            */
/* -------------------------------------------- */

/** El clima tras el cambio de ese momento (`afternoon` / `night`), o null si no toca. Guarda la mañana en `morning`. */
export function shiftedWeather(w, slot) {
  const sh = w?.shift;
  if (!sh || sh.slot !== slot || sh.applied) return null;
  const sky = sh.sky ?? w.sky, temp = sh.temp ?? w.temp;
  // La lluvia apaga el incendio, las nubes tapan las estrellas: lo que ya no cabe con el cielo nuevo se acaba.
  const over = !!w.event && eventEnds(w.event, { ...w, sky, temp, fog: false });
  return {
    ...w,
    sky, temp,
    fog: false,
    ...(over ? { event: null, endedEvent: w.event } : {}),
    morning: w.morning ?? { sky: w.sky, temp: w.temp ?? "humid", fog: !!w.fog },
    shift: { ...sh, applied: true }
  };
}

/** Turbonada de noche: prueba de tormenta para quien no tiene refugio logrado ni choza diminuta. */
export function squallSaves(s, list = members()) {
  if (s?.weather?.shift?.kind !== "squall") return [];
  if (s.camp?.shelter?.success || s.camp?.campWard?.tinyHut) return [];
  return list.filter(a => saveSpec("storm", a)).map(a => ({ actorId: a.id, kind: "storm" }));
}

/** Aplica el cambio de tiempo de ese momento (DM): estado, tarjeta, diario y, si es turbonada, la prueba de tormenta. */
export async function applyWeatherShift(slot) {
  const s = getState();
  const next = shiftedWeather(s.weather, slot);
  if (!next) return null;
  await updateState({ weather: next });
  const kind = next.shift.kind;
  const body = readAloud(loc(`Weather.Shift.${kind}`)) + `<p>${esc(loc("Weather.ShiftNow", { weather: weatherLabel(next) }))}</p>`
    + (next.endedEvent && s.weather?.event === next.endedEvent ? `<p>${esc(loc("Weather.EventEnds", { event: loc(`Weather.Event.${next.endedEvent}`) }))}</p>` : "");
  await postCard(card({ icon: slot === "night" ? "fa-solid fa-cloud-moon-rain" : "fa-solid fa-cloud-sun-rain", kind: "weather",
    title: loc(`Weather.ShiftTitle.${slot}`), subtitle: weatherLabel(next), body }), { gmOnly: !isPublic("weather"), flags: { kind: "weather" } });
  await log("weather", loc("Log.weatherShift", { weather: weatherLabel(next) }));
  const saves = squallSaves({ ...s, weather: next });
  if (saves.length) await requestSaves(saves);
  return next;
}

/* -------------------------------------------- */
/*  Pronóstico                                  */
/* -------------------------------------------- */

/** Tira en secreto el clima de mañana (una vez por noche). Con calma chicha, mañana hay tormenta. */
export async function prepareForecast({ zone = null } = {}) {
  const s = getState();
  const tomorrow = getDay() + 1;
  if (s.forecast?.day === tomorrow && s.forecast.weather) return s.forecast;
  const rules = getRules();
  const where = zone ?? s.startZone ?? "jungle";
  const history = appendWeatherHistory(s.weatherHistory, s.weather, getDay());
  const forceSky = weatherMods(s.weather ?? {}, rules).stormTomorrow ? "storm" : null;
  const weather = await rollWeather({ zone: where, rules, history, show: false, forceSky, season: currentSeason() });
  const forecast = { day: tomorrow, zone: where, weather, read: null };
  await updateState({ forecast });
  return forecast;
}

/** Quien mejor lee el cielo: el mayor total de Supervivencia o Naturaleza del grupo. */
function bestReader() {
  let best = null;
  for (const a of members()) {
    if (!participates(a) || needsProfile(a).acts === false) continue;
    for (const skill of ["sur", "nat"]) {
      const t = Number(a.system?.skills?.[skill]?.total) || 0;
      if (!best || t > best.total) best = { actor: a, skill, total: t };
    }
  }
  return best;
}

/** Leer el cielo (DM, de noche): Supervivencia o Naturaleza CD 13 del mejor del grupo; una vez por noche. */
export async function readSky() {
  let s = getState();
  if (s.phase !== PHASE.NIGHT && s.phase !== PHASE.CAMP) throw new Error(loc("Forecast.NotNight"));
  if (!s.forecast?.weather) { await prepareForecast(); s = getState(); }
  if (s.forecast.read) throw new Error(loc("Forecast.AlreadyRead"));
  const reader = bestReader();
  if (!reader) throw new Error(loc("Forecast.NoReader"));
  const r = await secretSkillRoll(reader.actor, reader.skill, { theme: "weather" });
  const ok = r.total >= READ_SKY_DC;
  const read = { ok, name: reader.actor.name, skill: reader.skill, total: r.total };
  await updateState({ forecast: { read } });
  const data = { name: reader.actor.name, skill: loc(`Skill.${reader.skill}`), total: r.total, dc: READ_SKY_DC, weather: weatherLabel(s.forecast.weather) };
  await postCard(card({ icon: ok ? "fa-solid fa-cloud-sun" : "fa-solid fa-question", kind: "weather", tone: ok ? "good" : "bad",
    title: loc("Forecast.Title"), subtitle: reader.actor.name, body: `<p>${esc(loc(ok ? "Forecast.Ok" : "Forecast.Fail", data))}</p>` }),
  { gmOnly: !isPublic("weather"), flags: { kind: "forecast" } });
  await log("weather", loc(ok ? "Log.forecastOk" : "Log.forecastFail", data));
  return read;
}

/**
 * El clima de hoy al amanecer: el pronosticado (si es de hoy y de esta zona) o uno nuevo. Gasta el pronóstico.
 * @returns {Promise<object>} el clima, con `forecast: true` si venía del pronóstico
 */
export async function weatherForToday({ zone, rules = getRules(), history = [], season = currentSeason() } = {}) {
  const f = getState().forecast;
  const use = f?.weather && f.day === getDay() && f.zone === zone;
  if (f) await updateState({ forecast: null });
  if (use) return { ...f.weather, forecast: true };
  return rollWeather({ zone, rules, history, season });
}

/** Ficha «Mañana: …» del HUD: para todos si se leyó bien; el DJ la ve siempre (marcada si nadie la ha leído). */
export function forecastChip(s, { gm = false } = {}) {
  const f = s?.forecast;
  if (!f?.weather || f.day !== getDay() + 1) return "";
  const ok = !!f.read?.ok;
  if (!ok && !gm) return "";
  const label = loc("Forecast.Chip", { weather: loc(`Weather.Sky.${f.weather.sky}`) + (f.weather.event ? ` · ${loc(`Weather.Event.${f.weather.event}`)}` : "") });
  return xpChip({ icon: "fa-solid fa-binoculars", label: ok ? label : `${label} ${loc("Forecast.Unread")}`, tone: ok ? "jade" : "", tip: loc(ok ? "Forecast.ChipTip" : "Forecast.ChipTipGM") });
}


/* -------------------------------------------- */
/*  Sucesos con tarjeta: árbol caído y arcoíris */
/* -------------------------------------------- */

/** Botones del DJ en la tarjeta del clima del día (árbol caído, arcoíris). */
export function weatherCardButtons(w, rules = getRules(), { means = null } = {}) {
  const m = means ?? getState().plan?.means ?? "foot";
  const keys = weatherHazardKeys(w ?? {}, rules, { means: m });
  const map = {
    treefall: { action: "exp-treefall", label: loc("Weather.Hazard.TreefallButton"), icon: "fa-solid fa-tree", gmOnly: true },
    rainbow: { action: "exp-rainbow", label: loc("Weather.Hazard.RainbowButton"), icon: "fa-solid fa-rainbow", gmOnly: true },
    dryCave: { action: "exp-dry-cave", label: loc("Weather.Hazard.DryCaveButton"), icon: "fa-solid fa-dungeon", gmOnly: true },
    whirlpool: { action: "exp-whirlpool", label: loc("Weather.Hazard.WhirlpoolButton"), icon: "fa-solid fa-water", gmOnly: true },
    beeHive: { action: "exp-bee-hive", label: loc("Weather.Hazard.BeeHiveButton"), icon: "fa-solid fa-mosquito", gmOnly: true },
    gearWear: { action: "exp-gear-wear", label: loc("Weather.Hazard.GearWearButton"), icon: "fa-solid fa-screwdriver-wrench", gmOnly: true },
    gearGrime: grimeOf(w?.event) ? { action: "exp-gear-wear", label: loc(`Weather.Grime.${grimeOf(w.event)}.Button`), icon: GRIME[grimeOf(w.event)].icon, gmOnly: true } : null,
    windfallFruit: { action: "exp-windfall-fruit", label: loc("Weather.Hazard.WindfallButton"), icon: "fa-solid fa-apple-whole", gmOnly: true },
    lightningStrike: { action: "exp-lightning-strike", label: loc("Weather.Hazard.LightningButton"), icon: "fa-solid fa-bolt-lightning", gmOnly: true },
    lostInFog: { action: "exp-lost-in-fog", label: loc("Weather.Hazard.FogLostButton"), icon: "fa-solid fa-smog", gmOnly: true },
    secureCamp: { action: "exp-secure-camp", label: loc("Weather.Hazard.SecureCampButton"), icon: "fa-solid fa-campground", gmOnly: false },
    sporeNightmare: { action: "exp-spore-nightmare", label: loc("Weather.Hazard.SporeNightmareButton"), icon: "fa-solid fa-lungs-virus", gmOnly: true },
    locustPlague: { action: "exp-locust-plague", label: loc("Weather.Hazard.LocustPlagueButton"), icon: "fa-solid fa-locust", gmOnly: false },
    dryWell: { action: "exp-dry-well", label: loc("Weather.Hazard.DryWellButton"), icon: "fa-solid fa-droplet-slash", gmOnly: false }
  };
  return keys.map(k => (SCENES[k] ? sceneButton(k) : map[k])).filter(Boolean);
}

/** Marca la tarjeta como resuelta (una vez) y cambia su botón por el resultado. */
async function markDone(message, action, text) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.[action]) throw new Error(loc("Weather.Hazard.Done"));
  await message?.setFlag?.(MODULE_ID, `hazardDone.${action}`, true);
  if (message?.content && message.update) {
    const done = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(text)}</span>`;
    const re = new RegExp(`<button[^>]*data-action="${action}"[^>]*>[\\s\\S]*?<\\/button>`);
    await message.update({ content: String(message.content).replace(re, done) });
  }
}

/** Daño de un apuro con la ayuda del equipo: la mitad si algo lo para. */
async function helpedDamage(help, damage) {
  if (!help.half || damage <= 0) return { damage, note: "" };
  return { damage: Math.floor(damage / 2), note: await useHelp(help.half) };
}
const withNotes = (text, ...notes) => [text, ...notes.filter(Boolean)].join(" · ");
const advOf = (help) => (help.adv ? { advantage: true } : {});

/**
 * Árbol caído (DJ): un miembro al azar hace una salvación de Destreza (con el diálogo de dnd5e cerrado) contra la CD
 * (+2 en Picadora de carne); recibe 2d10 contundente, la mitad si la supera. El daño pasa por `applyDamage` (así lo ven
 * Heridas Graves y Midi-QOL). Una vez por tarjeta.
 */
export async function resolveTreefall(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-treefall"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.system?.attributes?.hp);
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const actor = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  const dc = TREEFALL.dc + (isMeatgrinder() ? 2 : 0), help = sceneHelp("treefall", actor);
  const rolls = await actor.rollSavingThrow?.({ ability: "dex", target: dc }, { configure: false }, managedMessage());
  const save = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const success = save >= dc;
  const rolled = (await new Roll(TREEFALL.damage).evaluate()).total;
  const { damage, note } = await helpedDamage(help, success ? Math.floor(rolled / 2) : rolled);
  if (damage > 0) await actor.applyDamage?.([{ value: damage, type: TREEFALL.type }]);
  const text = withNotes(loc(success ? "Weather.Hazard.TreefallSaved" : "Weather.Hazard.TreefallHit", { name: actor.name, total: save, dc, n: damage }), note);
  await markDone(message, "exp-treefall", text);
  await log("weather", text);
  return { name: actor.name, success, save, dc, rolled, damage };
}

/** Arcoíris (DJ): Inspiración a todo el grupo. Una vez por tarjeta. */
export async function grantRainbow(message) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-rainbow"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  for (const a of list) await a.update({ "system.attributes.inspiration": true });
  const text = loc("Weather.Hazard.RainbowGiven", { names: list.map(a => a.name).join(", ") });
  await markDone(message, "exp-rainbow", text);
  await log("weather", text);
  return list.map(a => a.id);
}

/**
 * Bono del clima de hoy al forrajeo de hierbas (se suma a la tirada): la humedad y las esporas lo facilitan, el calor
 * extremo lo dificulta. 0 si el día no ha empezado. Lo usa también el Herbolario de Armería por la API.
 */
export function herbForageBonus() {
  try {
    const w = getState().weather;
    return (w?.sky ? -weatherEffects(w, getRules()).herbMod || 0 : 0) - guideNumber("herb");
  } catch { return 0; }
}

/** Cueva o ruina seca (DJ): prueba de Supervivencia para bajar −3 CD a refugio y fuego esta noche. */
export async function resolveDryCave(message) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-dry-cave"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const navId = getState().plan?.navigatorId;
  const actor = list.find(a => a.id === navId) ?? [...list].sort((a, b) => (Number(b.system?.skills?.sur?.total) || 0) - (Number(a.system?.skills?.sur?.total) || 0))[0];
  const dc = DRY_CAVE.dc + (isMeatgrinder() ? 2 : 0);
  const rolls = await actor.rollSkill?.({ skill: "sur", target: dc }, { configure: false }, managedMessage());
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = total >= dc;
  if (ok) await updateState({ camp: { dryCave: true } });
  const text = loc(ok ? "Weather.Hazard.DryCaveOk" : "Weather.Hazard.DryCaveFail", { name: actor.name, total, dc });
  await markDone(message, "exp-dry-cave", text);
  await log("weather", text);
  return { name: actor.name, ok, total, dc };
}

/** Remolino en el río (DJ, solo en canoa con crecida): Atletismo o Destreza, o perder 1d4 de raciones o agua. */
export async function resolveWhirlpool(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-whirlpool"]) throw new Error(loc("Weather.Hazard.Done"));
  if (getState().plan?.means !== "canoe") throw new Error(loc("Weather.Hazard.WhirlpoolCanoeOnly"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const actor = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  const dc = WHIRLPOOL.dc + (isMeatgrinder() ? 2 : 0);
  const ath = Number(actor.system?.skills?.ath?.total) || 0;
  const dex = Number(actor.system?.abilities?.dex?.mod) || 0, help = sceneHelp("whirlpool", actor);
  const rolls = ath >= dex
    ? await actor.rollSkill?.({ skill: "ath", target: dc, ...advOf(help) }, { configure: false }, managedMessage())
    : await actor.rollAbilityCheck?.({ ability: "dex", target: dc, ...advOf(help) }, { configure: false }, managedMessage());
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = total >= dc;
  let lostText = "", saved = "";
  const drink = await useHelp(help.adv);
  if (!ok) {
    let n = (await new Roll(WHIRLPOOL.loss).evaluate()).total;
    if (help.half) { n = Math.floor(n / 2); saved = await useHelp(help.half); }
    const isFood = rand() < 0.5;
    await changeReserve(isFood ? { food: -n } : { water: -n });
    lostText = loc(isFood ? "Weather.Hazard.WhirlpoolFood" : "Weather.Hazard.WhirlpoolWater", { n });
  }
  const text = withNotes(loc(ok ? "Weather.Hazard.WhirlpoolOk" : "Weather.Hazard.WhirlpoolFail", { name: actor.name, total, dc, lost: lostText }), drink, saved);
  await markDone(message, "exp-whirlpool", text);
  await log("weather", text);
  return { name: actor.name, ok, total, dc };
}

/** Colmena alterada (DJ): salvación de Constitución o 2d6 de veneno (mitad si supera), pasa por applyDamage. */
export async function resolveBeeHive(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-bee-hive"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.system?.attributes?.hp);
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const actor = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  const dc = BEE_HIVE.dc + (isMeatgrinder() ? 2 : 0), help = sceneHelp("beeHive", actor);
  const rolls = await actor.rollSavingThrow?.({ ability: "con", target: dc, ...advOf(help) }, { configure: false }, managedMessage());
  const save = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = save >= dc;
  const rolled = (await new Roll(BEE_HIVE.damage).evaluate()).total;
  const { damage, note } = await helpedDamage(help, ok ? Math.floor(rolled / 2) : rolled);
  if (damage > 0) await actor.applyDamage?.([{ value: damage, type: BEE_HIVE.type }]);
  const text = withNotes(loc(ok ? "Weather.Hazard.BeeHiveSaved" : "Weather.Hazard.BeeHiveHit", { name: actor.name, total: save, dc, n: damage }), await useHelp(help.adv), note);
  await markDone(message, "exp-bee-hive", text);
  await log("weather", text);
  return { name: actor.name, ok, save, dc, damage };
}


/** Clave del array de cambios de ActiveEffect según la versión de Foundry (v14: changes / v13: system.changes). */
function aeChangesKey() {
  try { return CONFIG.ActiveEffect.documentClass.schema.fields.changes ? "changes" : "system.changes"; }
  catch { return "changes"; }
}

/** Probabilidad (%) de que una poción desgastada falle según su nivel (1–5). */
export const POTION_FAIL_CHANCE = Object.freeze([0, 15, 30, 50, 70, 90]);
const TIER_KEYS = ["Worn", "Damaged", "Heavy", "Critical", "Broken"];
const tierKeyFor = (level) => TIER_KEYS[Math.min(5, Math.max(1, Number(level) || 1)) - 1];

/** ¿El personaje lleva herramientas de chapucero / Tinker's Tools? */
export function hasTinkersTools(actor) {
  const items = actor?.items?.contents ?? (Array.isArray(actor?.items) ? actor.items : []);
  return items.some(it => {
    const name = String(it?.name ?? "");
    const base = String(it?.system?.type?.baseItem ?? "");
    return /tinker|chapucero|hojalatero/i.test(name) || base === "tinker";
  });
}

/**
 * Cambios del ActiveEffect según el tipo de objeto y el nivel de desgaste (1–5). Los de un arma no van aquí: penalizarían a
 * todas las del personaje. Se restan al tirar con ella (`wornPenalty`). La armadura solo pesa mientras se lleva puesta.
 */
export function gearWearChanges(itemType, level, { worn = true } = {}) {
  const lvl = Math.min(5, Math.max(1, Number(level) || 1));
  if (itemType === "equipment" && worn) {
    return [{ key: "system.attributes.ac.bonus", type: "add", value: String(-lvl) }];
  }
  return [];
}

const itemOf = (actor, id) => (id ? actor?.items?.get?.(id) ?? (Array.isArray(actor?.items) ? actor.items.find(i => i.id === id) : null) ?? null : null);
/** ¿Lleva puesta la pieza desgastada? (Sin saber cuál es, cuenta como puesta.) */
const isWorn = (actor, id) => { const it = itemOf(actor, id); return !it || it.system?.equipped !== false; };

/** Lo que resta el desgaste al ataque y al daño con esa arma (0 si no es la desgastada). */
export function wornPenalty(item, actor = item?.actor) {
  if (item?.type !== "weapon") return 0;
  const info = gearWearInfo(actor);
  return info?.itemType === "weapon" && info.itemId === item.id ? info.level : 0;
}

/** Texto corto del efecto mecánico según el tipo de objeto y el nivel (1–5). */
function gearWearPenaltyText(itemType, level) {
  const lvl = Math.min(5, Math.max(1, Number(level) || 1));
  if (itemType === "weapon") return loc("Weather.Hazard.GearWearWeaponPen", { n: lvl });
  if (itemType === "equipment") return loc("Weather.Hazard.GearWearArmorPen", { n: lvl });
  if (itemType === "consumable") return loc("Weather.Hazard.GearWearPotionPen", { pct: POTION_FAIL_CHANCE[lvl] });
  return loc("Weather.Hazard.GearWearGeneric");
}

/**
 * Elige un objeto vulnerable del personaje ignorando comida, agua, raciones, contenedores y moneda.
 * Incluye armas, armaduras/equipo y pociones; prioriza armas y armaduras equipadas.
 */
/**
 * Comprueba si un objeto tiene un recubrimiento hidrofugo/protector de Armas Ampliadas activo:
 * aceite impermeabilizante (Locked & Loaded, 24 h), musgo de aleta / trampa de merrow (Hamund, permanente)
 * o aceite de pescador (Monster Hunter's Weapon Oils, 1 h o 10 min condensado).
 */
export function isWeatherProtectedByAA(item) {
  const aa = item?.flags?.["armas-ampliadas"];
  if (!aa) return false;
  const now = globalThis.game?.time?.worldTime;
  if (Array.isArray(aa.llOils)) {
    const wp = aa.llOils.find(o => o?.baseKey === "waterproofing");
    if (wp && (wp.appliedWorldTime == null || now == null || (now - wp.appliedWorldTime) < 86400)) return true;
  }
  const herb = aa.herbCoating?.herb;
  if (herb === "finMoss" || herb === "merrowTrap") return true;
  const oil = aa.coatedOil;
  if (oil?.baseKey === "fisher") {
    const dur = oil.prep === "condensed" ? 600 : 3600;
    if (oil.appliedWorldTime == null || now == null || (now - oil.appliedWorldTime) < dur) return true;
  }
  return false;
}

export function pickVulnerableGear(actor, { rand = Math.random } = {}) {
  const items = actor?.items?.contents ?? (Array.isArray(actor?.items) ? actor.items : []);
  const eligible = items.filter(it => {
    if (!it?.type) return false;
    if (isWeatherProtectedByAA(it)) return false;
    if (it.type === "weapon") return true;
    if (it.type === "equipment") return true;
    if (it.type === "consumable") return it.system?.type?.value === "potion";
    return false;
  });
  if (!eligible.length) return null;
  const equipped = eligible.filter(it => !!it.system?.equipped && (it.type === "weapon" || it.type === "equipment"));
  const pool = equipped.length ? equipped : eligible;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

/** Devuelve todos los personajes del grupo con un efecto activo de desgaste climático. */
export function wornMembers(list = members()) {
  return (list ?? []).filter(a => (a?.effects ?? []).some(e => !e.disabled && e.flags?.[MODULE_ID]?.weatherWear));
}

/** Datos del efecto de desgaste activo de un personaje, o null. */
export function gearWearInfo(actor) {
  const eff = (actor?.effects ?? []).find(e => !e.disabled && e.flags?.[MODULE_ID]?.weatherWear);
  if (!eff) return null;
  const raw = eff.flags[MODULE_ID].weatherWear;
  const level = Math.min(5, Math.max(1, typeof raw === "object" && raw !== null ? (Number(raw.level) || 1) : 1));
  const itemName = (typeof raw === "object" && raw !== null && raw.itemName) ? raw.itemName : loc("Weather.Hazard.GearWearGeneric");
  const itemType = (typeof raw === "object" && raw !== null && raw.itemType) ? raw.itemType : null;
  const itemId = (typeof raw === "object" && raw !== null && raw.itemId) ? raw.itemId : null;
  const cause = (typeof raw === "object" && raw !== null && raw.cause) ? raw.cause : "flooding";
  return { eff, level, itemName, itemType, itemId, cause };
}

/** Ajusta el nivel de desgaste (+delta para empeorar, -delta para reparar) actualizando sus penalizadores reales. */
export async function adjustGearWear(actor, delta) {
  const info = gearWearInfo(actor);
  if (!info) return { changed: false, remaining: 0, itemName: null, broke: false };
  const next = info.level + (Number(delta) || 0);
  if (next <= 0) {
    await info.eff.delete();
    return { changed: true, remaining: 0, itemName: info.itemName, broke: false };
  }
  const clamped = Math.min(5, next);
  const causeText = info.cause === "flooding" ? loc("Weather.Streak.flooding", { n: 3 }) : loc(`Weather.Event.${info.cause}`);
  const changesKey = aeChangesKey();
  const patch = {
    name: loc(`Weather.Hazard.GearWearTier.${tierKeyFor(clamped)}`, { item: info.itemName }),
    description: loc("Weather.Hazard.GearWearDesc", {
      cause: causeText, item: info.itemName, level: clamped, pen: gearWearPenaltyText(info.itemType, clamped)
    }),
    [`flags.${MODULE_ID}.weatherWear`]: {
      level: clamped, itemId: info.itemId, itemName: info.itemName, itemType: info.itemType, cause: info.cause
    }
  };
  const ch = gearWearChanges(info.itemType, clamped, { worn: isWorn(actor, info.itemId) });
  if (changesKey === "changes") patch.changes = ch;
  else patch["system.changes"] = ch;
  await info.eff.update(patch);
  return { changed: clamped !== info.level, remaining: clamped, itemName: info.itemName, broke: clamped >= 5 && info.level < 5 };
}

/** Reduce o elimina el efecto de desgaste climático del personaje (al realizar mantenimiento). */
export async function clearGearWear(actor, levels = 1) {
  const r = await adjustGearWear(actor, -Math.max(1, Number(levels) || 1));
  return { cleared: r.changed, remaining: r.remaining, itemName: r.itemName };
}

/** Desgasta un punto el objeto que ya lo estuviera, o uno nuevo: `[resultado, texto]` («applied», «escalated» o «protected»). */
async function wearGear(actor, causeKey, { cause, rand = Math.random } = {}) {
  const oiled = async (type) => type !== "consumable" && await spendPitchOil(actor);
  const byOil = ["protected", `${actor.name} (${loc("Weather.Hazard.ProtectedByOil")})`];
  const existing = gearWearInfo(actor);
  if (existing) {
    const owned = itemOf(actor, existing.itemId);
    if (!existing.itemId || owned) {
      if (owned && isWeatherProtectedByAA(owned)) return ["protected", `${actor.name} (${existing.itemName})`];
      if (await oiled(existing.itemType)) return byOil;
      const r = await adjustGearWear(actor, 1);
      return ["escalated", `${actor.name} (${existing.itemName} · ${r.remaining}/5)`];
    }
    await existing.eff.delete();
  }
  const gear = pickVulnerableGear(actor, { rand });
  if (!gear) {
    const safe = [...(actor.items?.contents ?? actor.items ?? [])].find(it => isWeatherProtectedByAA(it));
    if (safe) return ["protected", `${actor.name} (${safe.name})`];
  }
  if (["weapon", "equipment"].includes(gear?.type) && await oiled(gear.type)) return byOil;
  const itemName = gear?.name ?? loc("Weather.Hazard.GearWearGeneric"), itemType = gear?.type ?? null;
  const ch = gearWearChanges(itemType, 1, { worn: isWorn(actor, gear?.id) });
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc("Weather.Hazard.GearWearTier.Worn", { item: itemName }),
    img: "icons/svg/degen.svg",
    origin: `${MODULE_ID}.weatherWear`,
    description: loc("Weather.Hazard.GearWearDesc", { cause, item: itemName, level: 1, pen: gearWearPenaltyText(itemType, 1) }),
    flags: { [MODULE_ID]: { weatherWear: { level: 1, itemId: gear?.id ?? null, itemName, itemType, cause: causeKey } } },
    ...(aeChangesKey() === "changes" ? { changes: ch } : { system: { changes: ch } })
  }]);
  return ["applied", `${actor.name} (${itemName})`];
}

/**
 * El clima y el equipo (DJ): los sucesos duros lo desgastan (arma: −1 por nivel al ataque y al daño con ella; armadura: −1 a la
 * CA; poción: % de fallo; niveles 1–5) y los demás lo ensucian (`gear-grime.mjs`). Lo que ya estaba sucio, se desgasta.
 */
export async function applyGearWear(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-gear-wear"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const w = getState().weather ?? {};
  const hard = GEAR_WEAR_EVENTS.includes(w.event), flooding = !hard && (w.streak?.kind ?? w.streak) === "flooding";
  const grime = hard || flooding ? null : grimeOf(w.event);
  const causeKey = hard || grime ? w.event : "flooding";
  const cause = causeKey === "flooding" ? loc("Weather.Streak.flooding", { n: w.streak?.days ?? 3 }) : loc(`Weather.Event.${causeKey}`);
  const out = { soiled: [], applied: [], escalated: [], protected: [] };

  for (const actor of list) {
    if (typeof actor.createEmbeddedDocuments !== "function") continue;
    const shielded = grime ? shieldedFrom(actor, grime, w.event) : hasCanopyHammock(actor) || (causeKey === "emberRain" && hasGear(actor, "fireBlanket"));
    if (shielded) { out.protected.push(`${actor.name} (${loc("Weather.Hazard.ProtectedByGear")})`); continue; }
    if (!grime || grimeOn(actor)) {
      const [key, text] = await wearGear(actor, causeKey, { cause, rand });
      out[key].push(text);
    }
    if (!grime) continue;
    await soilGear(actor, grime, causeKey);
    out.soiled.push(actor.name);
  }
  // La arenilla se mete en los cerrojos: con Armería y Botica, las armas de fuego quedan sucias.
  const aa = game.modules?.get?.("armas-ampliadas")?.active ? globalThis.ArmasAmpliadas : null;
  const guns = grime === "gritty" && typeof aa?.foulFirearms === "function" ? (await Promise.all(list.filter(a => grimeOn(a) === "gritty").map(a => aa.foulFirearms(a)))).flat() : [];

  const parts = [];
  if (out.soiled.length) parts.push(loc(`Weather.Grime.${grime}.Applied`, { names: out.soiled.join(", ") }));
  if (guns.length) parts.push(loc("Weather.Grime.Guns", { names: guns.join(", ") }));
  if (out.applied.length) parts.push(loc("Weather.Hazard.GearWearApplied", { names: out.applied.join(", ") }));
  if (out.escalated.length) parts.push(loc("Weather.Hazard.GearWearEscalated", { names: out.escalated.join(", ") }));
  if (out.protected.length) parts.push(loc("Weather.Hazard.GearWearProtected", { names: out.protected.join(", ") }));
  if (!parts.length) parts.push(loc("Weather.Hazard.GearWearAlready"));
  if (out.escalated.some(s => /· [45]\/5\)/.test(s))) parts.push(loc("Weather.Hazard.GearWearCrit"));
  const text = parts.join(" ");
  await markDone(message, "exp-gear-wear", text);
  await log("weather", text);
  return out;
}


/** Fruta caída tras tormenta o floración (DJ): Supervivencia CD 11 (+2 Picadora) para sumar +1d4 días de raciones. */
export async function resolveWindfallFruit(message) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-windfall-fruit"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const actor = [...list].sort((a, b) => (Number(b.system?.skills?.sur?.total) || 0) - (Number(a.system?.skills?.sur?.total) || 0))[0];
  const dc = WINDFALL_FRUIT.dc + (isMeatgrinder() ? 2 : 0);
  const rolls = await actor.rollSkill?.({ skill: "sur", target: dc }, { configure: false }, managedMessage());
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = total >= dc;
  let n = 0;
  if (ok) {
    n = (await new Roll(WINDFALL_FRUIT.bonus).evaluate()).total;
    await changeReserve({ food: n });
  }
  const text = loc(ok ? "Weather.Hazard.WindfallOk" : "Weather.Hazard.WindfallFail", { name: actor.name, total, dc, n });
  await markDone(message, "exp-windfall-fruit", text);
  await log("weather", text);
  return { name: actor.name, ok, total, dc, food: n };
}


/** Rayo en chubasco eléctrico (DJ): prioriza a quien lleve armadura de metal; salvación de DES o 2d8 relámpago. */
export async function resolveLightningStrike(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-lightning-strike"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.system?.attributes?.hp);
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const metal = list.filter(a => (a.items ?? []).some(i => i.type === "equipment" && i.system?.equipped && ["heavy", "medium"].includes(i.system?.type?.value)));
  const pool = metal.length ? metal : list;
  const actor = pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
  const dc = LIGHTNING_STRIKE.dc + (isMeatgrinder() ? 2 : 0), help = sceneHelp("lightningStrike", actor);
  const rolls = await actor.rollSavingThrow?.({ ability: "dex", target: dc }, { configure: false }, managedMessage());
  const save = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = save >= dc;
  const rolled = (await new Roll(LIGHTNING_STRIKE.damage).evaluate()).total;
  const { damage, note } = await helpedDamage(help, ok ? Math.floor(rolled / 2) : rolled);
  if (damage > 0) await actor.applyDamage?.([{ value: damage, type: LIGHTNING_STRIKE.type }]);
  const text = withNotes(loc(ok ? "Weather.Hazard.LightningSaved" : "Weather.Hazard.LightningHit", { name: actor.name, total: save, dc, n: damage }), note);
  await markDone(message, "exp-lightning-strike", text);
  await log("weather", text);
  return { name: actor.name, ok, save, dc, damage };
}

/** Pérdida de pista en niebla espesa (DJ): Supervivencia o Percepción CD 14 (+2 Picadora). */
export async function resolveLostInFog(message) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-lost-in-fog"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const score = (a) => Math.max(Number(a.system?.skills?.sur?.total) || 0, Number(a.system?.skills?.prc?.total) || 0);
  const actor = [...list].sort((a, b) => score(b) - score(a))[0];
  const skill = (Number(actor.system?.skills?.sur?.total) || 0) >= (Number(actor.system?.skills?.prc?.total) || 0) ? "sur" : "prc";
  const dc = LOST_IN_FOG.dc + (isMeatgrinder() ? 2 : 0), help = sceneHelp("lostInFog", actor);
  const rolls = await actor.rollSkill?.({ skill, target: dc, ...advOf(help) }, { configure: false }, managedMessage());
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = total >= dc;
  // Desviarse cuesta camino: 1 hex menos hoy.
  const lost = ok ? 0 : -(await adjustTodayHexes(-1));
  const text = withNotes(loc(ok ? "Weather.Hazard.FogLostOk" : "Weather.Hazard.FogLostFail", { name: actor.name, total, dc }) + (lost > 0 ? ` ${loc("Weather.Scene.HexLess", { n: lost })}` : ""), await useHelp(help.adv));
  await markDone(message, "exp-lost-in-fog", text);
  await log("weather", text);
  return { name: actor.name, ok, total, dc };
}

/** Asegurar campamento ante viento hirviente (DJ): Supervivencia o Atletismo CD 13 (+2 Picadora) o evaporar 1d4 de agua. */
export async function resolveSecureCamp(message) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-secure-camp"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const score = (a) => Math.max(Number(a.system?.skills?.sur?.total) || 0, Number(a.system?.skills?.ath?.total) || 0);
  const actor = [...list].sort((a, b) => score(b) - score(a))[0];
  const skill = (Number(actor.system?.skills?.sur?.total) || 0) >= (Number(actor.system?.skills?.ath?.total) || 0) ? "sur" : "ath";
  const dc = SECURE_CAMP.dc + (isMeatgrinder() ? 2 : 0);
  const rolls = await actor.rollSkill?.({ skill, target: dc }, { configure: false }, managedMessage());
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = total >= dc;
  let lost = 0;
  if (!ok) {
    lost = (await new Roll(SECURE_CAMP.loss).evaluate()).total;
    await changeReserve({ water: -lost });
  }
  const text = loc(ok ? "Weather.Hazard.SecureCampOk" : "Weather.Hazard.SecureCampFail", { name: actor.name, total, dc, n: lost });
  await markDone(message, "exp-secure-camp", text);
  await log("weather", text);
  return { name: actor.name, ok, total, dc, lost };
}

/** Pesadillas por esporas febriles (DJ): salvación de Sabiduría CD 13 (+2 Picadora). */
export async function resolveSporeNightmare(message, { rand = Math.random } = {}) {
  if (message?.flags?.[MODULE_ID]?.hazardDone?.["exp-spore-nightmare"]) throw new Error(loc("Weather.Hazard.Done"));
  const list = members().filter(a => a.type === "character");
  if (!list.length) throw new Error(loc("Errors.noParty"));
  const actor = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  const dc = SPORE_NIGHTMARE.dc + (isMeatgrinder() ? 2 : 0), help = sceneHelp("sporeNightmare", actor);
  const rolls = await actor.rollSavingThrow?.({ ability: "wis", target: dc, ...advOf(help) }, { configure: false }, managedMessage());
  const save = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const ok = save >= dc;
  if (!ok && typeof actor.createEmbeddedDocuments === "function") {
    const hasSpore = (actor.effects ?? []).some(e => !e.disabled && e.flags?.[MODULE_ID]?.sporeNightmare);
    if (!hasSpore) {
      const changesKey = aeChangesKey();
      const ch = rollMode("skill:prc", "dis");
      const effData = {
        name: loc("Weather.Hazard.SporeNightmareEffect"),
        img: "icons/svg/daze.svg",
        origin: `${MODULE_ID}.sporeNightmare`,
        description: loc("Weather.Hazard.SporeNightmareDesc"),
        flags: { [MODULE_ID]: { sporeNightmare: true } }
      };
      if (changesKey === "changes") effData.changes = ch;
      else effData.system = { changes: ch };
      await actor.createEmbeddedDocuments("ActiveEffect", [effData]);
    }
  }
  const text = withNotes(loc(ok ? "Weather.Hazard.SporeNightmareOk" : "Weather.Hazard.SporeNightmareFail", { name: actor.name, total: save, dc }), await useHelp(help.adv));
  await markDone(message, "exp-spore-nightmare", text);
  await log("weather", text);
  return { name: actor.name, ok, save, dc };
}

export function initWeatherDay() {
  register("supplyHazardCreate", async (payload, from) => {
    const user = game.users.get(from);
    if (!user?.isGM && !game.actors.get(payload?.actorId)?.testUserPermission?.(user, "OWNER")) throw new Error(loc("Errors.notOwner"));
    return createSupplyHazardCard(payload);
  });
  register("supplyHazardAdjust", async ({ messageId, formula, value, reason }, from) => {
    const msg = game.messages.get(messageId);
    const p = foundry.utils.deepClone(msg?.flags?.[MODULE_ID]?.supplyHazard);
    if (!p || p.done) return false;
    p.adds = Array.isArray(p.adds) ? p.adds : [];
    p.adds.push({ formula: String(formula ?? ""), value: Number(value) || 0, reason: String(reason ?? "") });
    await msg.setFlag(MODULE_ID, "supplyHazard", p);
    await msg.update({ content: supplyHazardHTML(p) });
    return true;
  });

  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message) => {
    try {
      if (action === "exp-locust-plague") { await startSupplyHazard("locustPlague", message); return; }
      if (action === "exp-dry-well") { await startSupplyHazard("dryWell", message); return; }
      if (action === "exp-secure-camp") { await startSupplyHazard("secureCamp", message); return; }
      if (action === "exp-supply-hazard-add") { await addSupplyHazardBonus(message); return; }
      if (action === "exp-supply-hazard-resolve") {
        if (!game.user?.isGM) throw new Error(loc("Errors.gmOnly"));
        await finalizeSupplyHazard(message);
        return;
      }
      if (!game.user?.isGM) return;
      const scene = sceneOf(action);
      if (scene) {
        if (message?.flags?.[MODULE_ID]?.hazardDone?.[action]) throw new Error(loc("Weather.Hazard.Done"));
        const r = await resolveScene(scene);
        await markDone(message, action, r.text);
        await log("weather", r.text);
        return;
      }
      if (action === "exp-treefall") await resolveTreefall(message);
      else if (action === "exp-rainbow") await grantRainbow(message);
      else if (action === "exp-dry-cave") await resolveDryCave(message);
      else if (action === "exp-whirlpool") await resolveWhirlpool(message);
      else if (action === "exp-bee-hive") await resolveBeeHive(message);
      else if (action === "exp-gear-wear") await applyGearWear(message);
      else if (action === "exp-windfall-fruit") await resolveWindfallFruit(message);
      else if (action === "exp-lightning-strike") await resolveLightningStrike(message);
      else if (action === "exp-lost-in-fog") await resolveLostInFog(message);
      else if (action === "exp-spore-nightmare") await resolveSporeNightmare(message);
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });

  // Pociones desgastadas por el clima: tira 1d100 al usarlas (15/30/50/70/90 % de fallo).
  Hooks.on("dnd5e.preUseActivity", (activity) => {
    const item = activity?.item;
    const actor = item?.actor;
    if (!item || !actor || item.type !== "consumable" || item.system?.type?.value !== "potion") return;
    const info = gearWearInfo(actor);
    if (!info || info.itemType !== "consumable") return;
    if (info.itemId && item.id !== info.itemId && item.name !== info.itemName) return;
    const chance = POTION_FAIL_CHANCE[info.level] ?? 0;
    if (chance <= 0) return;
    const roll = Math.floor(Math.random() * 100) + 1;
    const spoiled = roll <= chance;
    postCard(card({
      icon: "fa-solid fa-flask",
      kind: "weather",
      tone: spoiled ? "bad" : "good",
      title: loc("Weather.Hazard.PotionCheckTitle"),
      subtitle: `${actor.name} · ${item.name} (${info.level}/5)`,
      body: `<p>${esc(loc(spoiled ? "Weather.Hazard.PotionSpoiled" : "Weather.Hazard.PotionWorked", { roll, chance, item: item.name, name: actor.name }))}</p>`
    }), { flags: { kind: "weather" } }).catch(() => {});
    if (!spoiled) return;
    // Estropeada: se gasta una y no hace efecto (se corta el uso de la actividad).
    const left = (Number(item.system?.quantity) || 1) - 1;
    Promise.resolve(left > 0 ? item.update({ "system.quantity": left }) : item.delete())
      .catch(err => console.warn(`${MODULE_ID} | poción estropeada`, err));
    return false;
  });

  // El arma desgastada: −1 por nivel al ataque y al daño, solo con ella.
  Hooks.on("dnd5e.postBuildAttackRollConfig", (process, config) => {
    const item = process?.subject?.item, n = wornPenalty(item, process?.subject?.actor ?? item?.actor);
    if (n && Array.isArray(config?.parts)) config.parts.push(String(-n));
  });
  Hooks.on("dnd5e.preRollDamage", (config) => {
    const item = config?.subject?.item, n = wornPenalty(item, config?.subject?.actor ?? item?.actor), first = config?.rolls?.[0];
    if (n && Array.isArray(first?.parts)) first.parts.push(String(-n));
  });
  // Ponerse o quitarse la armadura desgastada cambia lo que resta. Las armas de versiones anteriores dejan de restar a todas.
  const syncWear = (actor) => {
    const info = gearWearInfo(actor);
    if (!info) return null;
    const next = gearWearChanges(info.itemType, info.level, { worn: isWorn(actor, info.itemId) }), now = [...(info.eff.changes ?? info.eff.system?.changes ?? [])];
    if (now.length === next.length) return null;
    return info.eff.update({ [aeChangesKey()]: next });
  };
  Hooks.on("updateItem", (item, changes) => {
    if (!isAuthority() || changes?.system?.equipped === undefined || gearWearInfo(item?.actor)?.itemId !== item?.id) return;
    syncWear(item.actor)?.catch?.(err => console.warn(`${MODULE_ID} | desgaste`, err));
  });
  Hooks.once("ready", async () => {
    if (!isAuthority()) return;
    for (const a of game.actors ?? []) await Promise.resolve(syncWear(a)).catch(err => console.warn(`${MODULE_ID} | desgaste`, err));
  });

  // Si se borra o consume el objeto afectado por desgaste, limpia automáticamente su efecto.
  Hooks.on("deleteItem", (item) => {
    if (!game.user?.isGM) return;
    const actor = item?.parent;
    if (!actor || actor.documentName !== "Actor") return;
    const info = gearWearInfo(actor);
    if (info && info.itemId && info.itemId === item.id) {
      info.eff.delete().catch(() => {});
    }
  });

  // Al completar un descanso largo, limpia el efecto de pesadillas por esporas febriles.
  Hooks.on("dnd5e.restCompleted", (actor, result) => {
    if (!actor?.isOwner || result?.longRest === false) return; // solo avisa en el cliente que descansa
    const spores = (actor.effects ?? []).filter(e => e.flags?.[MODULE_ID]?.sporeNightmare);
    if (spores.length && typeof actor.deleteEmbeddedDocuments === "function") {
      actor.deleteEmbeddedDocuments("ActiveEffect", spores.map(e => e.id)).catch(() => {});
    }
  });
}

function supplyHazardMeta(kind) {
  const rules = getRules();
  const mg = isMeatgrinder() ? (Number(rules.meatgrinder?.saves) || 2) : 0;
  if (kind === "secureCamp") {
    return {
      kind: "secureCamp",
      action: "exp-secure-camp",
      icon: "fa-solid fa-campground",
      title: loc("Weather.Hazard.SecureCampButton"),
      resource: "water",
      unit: "gal",
      lossFormula: SECURE_CAMP.loss,
      dc: (Number(rules.saves?.secureCamp) || SECURE_CAMP.dc) + mg
    };
  }
  if (kind === "dryWell") {
    return {
      kind: "dryWell",
      action: "exp-dry-well",
      icon: "fa-solid fa-droplet-slash",
      title: loc("Weather.Event.dryWell"),
      resource: "water",
      unit: "gal",
      lossFormula: DRY_WELL.loss,
      dc: (Number(rules.saves?.dryWell) || DRY_WELL.dc) + mg
    };
  }
  return {
    kind: "locustPlague",
    action: "exp-locust-plague",
    icon: "fa-solid fa-locust",
    title: loc("Weather.Event.locustStorm"),
    resource: "food",
    unit: "lb",
    lossFormula: LOCUST_PLAGUE.loss,
    dc: (Number(rules.saves?.locustPlague) || LOCUST_PLAGUE.dc) + mg
  };
}

function supplyHazardTotal(p) {
  return (Number(p?.base) || 0) + (p?.adds ?? []).reduce((s, a) => s + (Number(a.value) || 0), 0);
}

export function supplyHazardHTML(p) {
  const meta = supplyHazardMeta(p.kind);
  const total = supplyHazardTotal(p);
  const ok = total >= p.dc;
  const addsText = (p.adds ?? []).length
    ? p.adds.map(a => `${esc(a.reason || a.formula)} (${a.value >= 0 ? "+" : ""}${a.value})`).join(" · ")
    : "";
  const status = p.done
    ? `<p><strong>${esc(p.resultText ?? "")}</strong></p>`
    : `<p>${esc(loc("Weather.Hazard.PendingRoll", { name: p.actorName, total, dc: p.dc, outcome: loc(ok ? "Weather.Hazard.HalfLoss" : "Weather.Hazard.FullLoss") }))}</p>`
      + (p.helpNote ? `<p style="font-size:12px;opacity:.85;"><i class="fa-solid fa-backpack" inert></i> ${esc(p.helpNote)}</p>` : "")
      + (addsText ? `<p style="font-size:12px;opacity:.85;"><i class="fa-solid fa-plus" inert></i> ${addsText}</p>` : "");
  const buttons = p.done ? [] : [
    { action: "exp-supply-hazard-add", label: loc("Weather.Hazard.AddHelpButton"), icon: "fa-solid fa-handshake-angle", gmOnly: false },
    { action: "exp-supply-hazard-resolve", label: loc("Weather.Hazard.ResolveButton"), icon: "fa-solid fa-gavel", gmOnly: true }
  ];
  return card({
    icon: meta.icon,
    kind: "weather",
    tone: p.done ? (ok ? "amber" : "coral") : "amber",
    title: meta.title,
    body: status,
    buttons
  });
}

async function createSupplyHazardCard(payload) {
  const msg = await postCard(supplyHazardHTML(payload), { flags: { supplyHazard: payload } });
  return msg?.id ?? null;
}

/** Abre selector de jugador, tira Supervivencia visible y deja tarjeta pendiente para sumar ayuda antes de resolver. */
export async function startSupplyHazard(kind, originMessage) {
  const meta = supplyHazardMeta(kind);
  if (originMessage?.flags?.[MODULE_ID]?.hazardDone?.[meta.action]) throw new Error(loc("Weather.Hazard.Done"));
  const alreadyOpen = originMessage?.id && (game.messages?.contents ?? game.messages ?? []).find(m => {
    const sh = m?.flags?.[MODULE_ID]?.supplyHazard;
    return sh && !sh.done && sh.originMessageId === originMessage.id && sh.action === meta.action;
  });
  if (alreadyOpen) {
    ui.notifications?.info?.(loc("Weather.Hazard.AlreadyPending"));
    return null;
  }
  const candidates = members().filter(a => a.type === "character" && (game.user?.isGM || a.isOwner));
  if (!candidates.length) throw new Error(loc("Errors.noParty"));
  const sorted = [...candidates].sort((a, b) => (Number(b.system?.skills?.sur?.total) || 0) - (Number(a.system?.skills?.sur?.total) || 0));
  const options = sorted.map(a => {
    const bonus = Number(a.system?.skills?.sur?.total) || 0;
    return `<option value="${a.id}">${esc(a.name)} (${bonus >= 0 ? "+" : ""}${bonus})</option>`;
  }).join("");
  const actorId = await expDialog("prompt", {
    title: meta.title,
    icon: meta.icon,
    lead: loc("Weather.Hazard.PickWho", { dc: meta.dc, loss: meta.lossFormula, unit: meta.unit }),
    content: `<div class="form-group"><label>${esc(loc("Weather.Hazard.CharacterLabel"))}</label><select name="actorId">${options}</select></div>`,
    ok: { label: loc("Weather.Hazard.RollButton"), icon: "fa-solid fa-dice-d20", callback: (_e, btn) => btn.form?.elements?.actorId?.value ?? null }
  });
  if (!actorId) return null;
  const actor = game.actors.get(actorId);
  if (!actor) return null;
  const help = sceneHelp(kind, actor).adv;
  const rolls = await actor.rollSkill?.({ skill: "sur", target: meta.dc, ...(help ? { advantage: true } : {}) }, { configure: true }, managedMessage());
  if (!rolls || (Array.isArray(rolls) && !rolls.length)) return null;
  const base = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total) || 0;
  const payload = {
    kind: meta.kind,
    action: meta.action,
    originMessageId: originMessage?.id ?? null,
    actorId: actor.id,
    actorName: actor.name,
    base,
    adds: [],
    // Lo que se gasta (el saquito de ceniza) lo descuenta el DM al resolver.
    helpNote: help ? loc("Weather.Help.adv", { item: help.item.name, name: help.bearer.name }) : "",
    dc: meta.dc,
    lossFormula: meta.lossFormula,
    resource: meta.resource,
    unit: meta.unit,
    done: false
  };
  if (game.user?.isGM) return createSupplyHazardCard(payload);
  return asGM("supplyHazardCreate", payload);
}

/** Cualquier jugador o DJ puede sumar un dado o bono fijo (Ayudar, Inspiración bárdica, Guía…) a la tirada pendiente. */
export async function addSupplyHazardBonus(message) {
  const p = message?.flags?.[MODULE_ID]?.supplyHazard;
  if (!p || p.done) throw new Error(loc("Weather.Hazard.Done"));
  const picked = await askRollAdd(supplyHazardMeta(p.kind).title);
  if (!picked?.formula) return null;
  if (!Roll.validate?.(String(picked.formula).trim())) throw new Error(loc("Save.BadFormula"));
  const roll = await new Roll(String(picked.formula).trim()).evaluate();
  const value = Number(roll.total) || 0;
  await roll.toMessage?.({ flavor: `${supplyHazardMeta(p.kind).title} · ${picked.reason || picked.formula}` });
  if (game.user?.isGM) {
    const next = foundry.utils.deepClone(p);
    next.adds = [...(next.adds ?? []), { formula: picked.formula, value, reason: picked.reason || picked.formula }];
    await message.setFlag(MODULE_ID, "supplyHazard", next);
    await message.update({ content: supplyHazardHTML(next) });
    return true;
  }
  return asGM("supplyHazardAdjust", { messageId: message.id, formula: picked.formula, value, reason: picked.reason || picked.formula });
}

/** DJ: resuelve la tarjeta pendiente tirando 4d8+10 (la mitad si total final >= CD) y descuenta de la reserva. */
export async function finalizeSupplyHazard(message) {
  if (!game.user?.isGM) throw new Error(loc("Errors.gmOnly"));
  const p = foundry.utils.deepClone(message?.flags?.[MODULE_ID]?.supplyHazard);
  if (!p || p.done) throw new Error(loc("Weather.Hazard.Done"));
  const meta = supplyHazardMeta(p.kind);
  const total = supplyHazardTotal(p);
  const ok = total >= p.dc;
  const lossRoll = await new Roll(p.lossFormula).evaluate();
  const rolled = lossRoll.total;
  const help = sceneHelp(p.kind, game.actors?.get?.(p.actorId));
  let lost = ok ? Math.floor(rolled / 2) : rolled;
  const notes = [p.helpNote ? await useHelp(help.adv) || p.helpNote : ""];
  if (help.half && lost > 0) { lost = Math.floor(lost / 2); notes.push(await useHelp(help.half)); }
  const beforeReserve = getReserve();
  const before = meta.resource === "water" ? (Number(beforeReserve?.water) || 0) : (Number(beforeReserve?.food) || 0);
  const deficit = Math.max(0, lost - before);
  const afterReserve = lost > 0 ? await changeReserve(meta.resource === "water" ? { water: -lost } : { food: -lost }) : beforeReserve;
  const left = meta.resource === "water" ? (afterReserve?.water ?? 0) : (afterReserve?.food ?? 0);
  const text = withNotes(meta.kind === "dryWell"
    ? loc(ok ? "Weather.Hazard.DryWellSaved" : "Weather.Hazard.DryWellHit", { name: p.actorName, total, dc: p.dc, n: lost, raw: rolled })
    : meta.kind === "secureCamp"
      ? loc(ok ? "Weather.Hazard.SecureCampOk" : "Weather.Hazard.SecureCampFail", { name: p.actorName, total, dc: p.dc, n: lost })
      : loc(ok ? "Weather.Hazard.LocustPlagueSaved" : "Weather.Hazard.LocustPlagueHit", { name: p.actorName, total, dc: p.dc, n: lost, raw: rolled }), ...notes);
  const deficitMsg = deficit > 0 ? ` · ⚠ ${loc("Weather.Hazard.Deficit", { n: deficit, unit: meta.unit })}` : "";
  p.done = true;
  p.resultText = `${text} (${loc("Weather.Hazard.ReserveLeft", { n: left, unit: meta.unit })}${deficitMsg})`;
  await message.setFlag(MODULE_ID, "supplyHazard", p);
  await message.update({ content: supplyHazardHTML(p) });
  if (p.originMessageId) {
    const origin = game.messages.get(p.originMessageId);
    if (origin && !origin.flags?.[MODULE_ID]?.hazardDone?.[meta.action]) {
      await markDone(origin, meta.action, text);
    }
  }
  await log("weather", text);
  return { name: p.actorName, ok, total, dc: p.dc, rolled, lost };
}

export const resolveLocustPlague = (message) => startSupplyHazard("locustPlague", message);
export const resolveDryWell = (message) => startSupplyHazard("dryWell", message);
