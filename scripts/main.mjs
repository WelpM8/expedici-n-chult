/**
 * Expedición por Chult — el día de viaje por Chult con un botón por fase.
 */
import { openMarch, refreshMarch, toggleMarch } from "./apps/march-app.mjs";
import { initMarch } from "./march.mjs";
import { initRepellent } from "./repellent.mjs";
import { initFeats } from "./feats.mjs";
import { MODULE_ID, VERSION, loc } from "./constants.mjs";
import { getRules, isMeatgrinder, registerSettings, saveRules } from "./settings.mjs";
import { initSocket } from "./socket.mjs";
import { getState } from "./state.mjs";
import * as Day from "./day.mjs";
import { ExpeditionPanel, openPanel, openPanelAt, refreshPanel } from "./apps/panel.mjs";
import { currentZone } from "./zones.mjs";
import { changeReserve, getReserve, initSupplies, loadFromInventories, registerSupplies } from "./supplies.mjs";
import { party } from "./toa.mjs";
import { initCamp } from "./camp.mjs";
import { CampApp, openCamp, refreshCamp } from "./apps/camp-app.mjs";
import { register } from "./socket.mjs";
import { initSaves, requestSaves, rollSave } from "./saves.mjs";
import { resolveCamp } from "./consume.mjs";
import { herbForageBonus, initWeatherDay, readSky } from "./weather-day.mjs";
import { initShelterFire } from "./shelter-fire.mjs";
import { DISEASES, applyDisease, cureDisease, diseasesOf, initDiseases } from "./diseases.mjs";
import { initDiseaseCare } from "./disease-care.mjs";
import { ensureTables, initTables, openCache, rollCache } from "./tables.mjs";
import { RulesApp, openRules } from "./apps/rules-app.mjs";
import { initHud, replaceTrackerMacro, toggleHudHidden } from "./hud.mjs";
import { initCompat } from "./compat.mjs";
import { registerNeedsSection } from "./apps/needs-section.mjs";
import { registerToolsSection } from "./apps/tools-section.mjs";
import { registerJourneySection } from "./apps/journey-section.mjs";
import { initTripMods } from "./trip-mods.mjs";
import { initGuides } from "./guides.mjs";
import { adoptHerbs, initHerbs } from "./herb-adopt.mjs";
import { initGuideFavors } from "./guide-favors.mjs";
import { initGuidePaths } from "./guide-paths.mjs";
import { initGiants } from "./giants.mjs";
import { initMorale } from "./morale.mjs";
import { initCombatWeather, applyCombatWeather, clearCombatWeather } from "./combat-weather.mjs";
import { initAmbience } from "./ambience.mjs";
import { initChronicle, tellChronicle } from "./chronicle.mjs";
import { drawScars } from "./scars.mjs";
import { drawCamps } from "./named-camps.mjs";
import { currentSeason } from "./seasons.mjs";
import { getJourney } from "./journey.mjs";
import { registerManual, syncManual } from "./manual.mjs";
import { registerItemsPack, syncItemsPack } from "./items-pack.mjs";
import { DiagnosticsApp, openDiagnostics } from "./apps/diagnostics-app.mjs";
import { initCreatures, placeFromEncounter } from "./creatures.mjs";
import { dayStats, postSummary } from "./summary.mjs";
import { runDiagnostics } from "./diagnostics.mjs";
import { cancelDay, cleanParty, clearHistory, restoreSnapshot } from "./tools.mjs";
import { needsProfile, setNeedOverride } from "./needs.mjs";
import { handleCalendariaDayChange, setDayTo, syncDeathCurse } from "./days.mjs";
import { refreshGearDescriptions } from "./data/shelter-gear.mjs";
import { migrateRollModes } from "./roll-modes.mjs";
import { castProvision, initProvisions, pauseRestRecovery, restoreRestRecovery, sourcesOf } from "./provisions.mjs";
import { registerDice } from "./dice.mjs";
import { notifyUpdate } from "./update-notes.mjs";
import { HamundApp, openHerbalism } from "./apps/hamund-app.mjs";
import * as Hamund from "./hamund.mjs";
import * as MedicaPlantarum from "./medica-plantarum.mjs";
import { buildChultCatalogItem, chultCatalogEntries } from "./aa-bridge.mjs";
import { runTestDay } from "./test-day.mjs";
import * as Weather from "./weather.mjs";

const api = {
  version: VERSION,
  /** Abre el panel de la expedición (DM). */
  open: openPanel,
  openAt: openPanelAt,
  /** Clima vivo: bono del clima de hoy al forrajeo de hierbas (lo usa el Herbolario de Armería). */
  herbForageBonus,
  /** Abre la ventana de campamento. */
  openCamp,
  openMarch,
  toggleMarch,
  diseaseKeys: () => Object.keys(DISEASES),
  startDay: Day.startDay,
  endTravel: Day.endTravel,
  dawn: Day.dawn,
  setDay: setDayTo,
  clearHistory,
  cancelDay,
  restoreSnapshot,
  cleanParty,
  syncManual,
  syncItemsPack,
  diagnostics: runDiagnostics,
  openDiagnostics,
  undoStep: Day.undoStep,
  placeCreatures: placeFromEncounter,
  summary: postSummary,
  dayStats,
  /** Cuenta lo que ha pasado desde la última vez (tarjeta para todos y diario). */
  chronicle: tellChronicle,
  journey: getJourney,
  season: currentSeason,
  /** Pone o quita el clima de hoy en la escena abierta. */
  applyCombatWeather,
  clearCombatWeather,
  syncDeathCurse,
  state: getState,
  zone: currentZone,
  reserve: getReserve,
  changeReserve,
  loadFromInventories,
  resolveCamp,
  requestSaves,
  rollSave,
  applyDisease,
  cureDisease,
  diseasesOf,
  ensureTables,
  openCache,
  rollCache,
  rules: getRules,
  needs: needsProfile,
  provisions: sourcesOf,
  castProvision,
  pauseRestRecovery,
  restoreRestRecovery,
  setNeed: setNeedOverride,
  saveRules,
  isMeatgrinder,
  /** Abre la ventana de reglas (DM). */
  openRules,
  openHerbalism,
  medicaPlantarum: MedicaPlantarum,
  hamund: Hamund,
  chultCatalog: chultCatalogEntries,
  buildCatalogItem: buildChultCatalogItem,
  /** Simula un día completo sin modificar el estado real (dry-run). */
  runTestDay,
  weather: Weather,
  apps: { ExpeditionPanel, CampApp, RulesApp, HamundApp }
};

Hooks.once("init", () => {
  registerSettings();
  registerSupplies();
  registerNeedsSection();
  registerJourneySection();
  registerToolsSection();
  initTripMods();
  initMorale();
  initGuides();
  initHerbs();
  initGuideFavors();
  initGuidePaths();
  initGiants();
  initCombatWeather();
  initAmbience();
  registerManual();
  registerItemsPack();
  initDiseases();
  initDiseaseCare();
  initWeatherDay();
  initFeats();
  initRepellent(); // después de las enfermedades: quita los efectos cuando ya se han hecho las salvaciones
  initHud();
  initCompat();
  game.settings.registerMenu(MODULE_ID, "diagnosticsMenu", {
    name: "EXP.Diag.Title", label: "EXP.Diag.Open", hint: "EXP.Diag.MenuHint", icon: "fa-solid fa-stethoscope", type: DiagnosticsApp, restricted: true
  });
  game.settings.registerMenu(MODULE_ID, "rulesMenu", {
    name: "EXP.Rules.Title", label: "EXP.Rules.Open", hint: "EXP.Rules.MenuHint", icon: "fa-solid fa-scale-balanced", type: RulesApp, restricted: true
  });
  game.keybindings?.register?.(MODULE_ID, "openPanel", {
    name: "EXP.Keybindings.Open", editable: [], restricted: true, onDown: () => { openPanel(); return true; }
  });
  game.keybindings?.register?.(MODULE_ID, "toggleHud", {
    name: "EXP.Keybindings.ToggleHud", hint: "EXP.Keybindings.ToggleHudHint", editable: [{ key: "KeyH", modifiers: ["Alt"] }],
    restricted: false, onDown: () => { toggleHudHidden(); return true; }
  });
  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = api;
  globalThis.ExpedicionChult = api;
});

Hooks.once("ready", () => {
  initSocket();
  initCamp();
  initShelterFire();
  initProvisions();
  initSupplies();
  initSaves();
  initTables();
  initCreatures();
  initChronicle();
  // El mapa, al día con lo guardado (y otra vez si cambia cómo se ven las marcas).
  if (game.users?.activeGM?.isSelf ?? game.user.isGM) { drawScars(); drawCamps(); }
  Hooks.on(`${MODULE_ID}.journeyChanged`, () => { refreshCamp(); if (game.users?.activeGM?.isSelf) drawScars(); });
  if (game.user.isGM) {
    if (game.users?.activeGM?.isSelf ?? true) adoptHerbs().catch(err => console.warn(`${MODULE_ID} | hierbas`, err));
    ensureTables().catch(err => console.error(`${MODULE_ID} | tablas`, err));
    notifyUpdate().catch(err => console.warn(`${MODULE_ID} | aviso de actualización`, err));
    if (game.users?.activeGM?.isSelf ?? true) refreshGearDescriptions([...(game.actors ?? [])]).catch(err => console.warn(`${MODULE_ID} | descripciones`, err));
    if (game.users?.activeGM?.isSelf ?? true) migrateRollModes((e, parent) => !!(e.flags?.[MODULE_ID] || parent?.flags?.[MODULE_ID])).catch(err => console.warn(`${MODULE_ID} | ventajas`, err));
  }
  register("openCamp", () => openCamp());
  register("openMarch", () => openMarch());
  initMarch();
  try { replaceTrackerMacro(); } catch (err) { console.warn(`${MODULE_ID} | macro del rastreador`, err); }
});

Hooks.on(`${MODULE_ID}.state`, () => { refreshPanel(); refreshCamp(); refreshMarch(); });
Hooks.on("updateActor", (actor, diff) => { if (actor?.id && actor.id === party()?.id && diff?.flags?.[MODULE_ID]) { refreshPanel(); refreshCamp(); refreshMarch(); } });
Hooks.on(`${MODULE_ID}.openMarch`, () => openMarch());
Hooks.on(`${MODULE_ID}.openCamp`, () => openCamp());
Hooks.on(`${MODULE_ID}.openCampLocal`, () => openCamp());
Hooks.on(`${MODULE_ID}.panelAction`, async (key) => {
  try {
    if (key === "resolveCamp") await resolveCamp();
    else if (key === "dawn") await Day.dawn();
    else if (key === "readSky") await readSky();
  }
  catch (err) { ui.notifications.error(err.message); }
});
Hooks.on("renderChatMessageHTML", Day.onRenderChatMessage);
Hooks.once("diceSoNiceReady", (dice3d) => registerDice(dice3d));
Hooks.on("dnd5e.postUseActivity", (activity) => {
  const item = activity?.item;
  const actor = item?.actor;
  if (!actor || !actor.isOwner || (!item?.flags?.[MODULE_ID]?.hamundHerb && !item?.flags?.[MODULE_ID]?.herbalMed)) return;
  Hamund.handleSheetHerbUse(actor, item).then(res => {
    if (res?.poisoned) ui.notifications?.warn(loc("Hamund.ToxFail", { name: actor.name, herb: res.herb, total: res.saveTotal, dc: res.dc }));
  }).catch(() => {});
});

// El fin de una hierba lo ven todos los clientes: solo lo atiende quien lo borró o apagó (si no, el cansancio de después se
// ponía una vez por cada dueño conectado).
function onHerbEnd(effect, userId) {
  if (userId !== game.user?.id) return;
  const actor = effect?.parent;
  const herbId = effect?.flags?.[MODULE_ID]?.hamundEffect;
  if (!actor || !actor.isOwner || !herbId) return;
  Hamund.handleEffectEnded(actor, effect).catch(() => {});
  const stillHas = (actor.effects ?? []).some(e => e.id !== effect.id && !e.disabled && e.flags?.[MODULE_ID]?.hamundEffect);
  if (!stillHas && actor.getFlag?.(MODULE_ID, "hamundActive")?.id === herbId) {
    actor.unsetFlag?.(MODULE_ID, "hamundActive")?.catch?.(() => {});
  }
}
Hooks.on("deleteActiveEffect", (effect, _options, userId) => { if (!effect?.disabled) onHerbEnd(effect, userId); });
Hooks.on("updateActiveEffect", (effect, changed, _options, userId) => { if (changed?.disabled === true) onHerbEnd(effect, userId); });

Hooks.on("dnd5e.restCompleted", (actor, data) => { if (data?.longRest && actor?.isOwner) Hamund.resetHamundLongRest(actor); });
Hooks.on("calendaria.dayChange", () => { void handleCalendariaDayChange(); });
