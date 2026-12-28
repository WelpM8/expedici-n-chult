/**
 * Expedición por Chult — el día de viaje por Chult con un botón por fase.
 */
import { openMarch, refreshMarch, toggleMarch } from "./apps/march-app.mjs";
import { initMarch } from "./march.mjs";
import { initRepellent } from "./repellent.mjs";
import { initFeats } from "./feats.mjs";
import { MODULE_ID, VERSION } from "./constants.mjs";
import { getRules, getSetting, isMeatgrinder, registerSettings, saveRules, setSetting } from "./settings.mjs";
import { initSocket } from "./socket.mjs";
import { getState } from "./state.mjs";
import * as Day from "./day.mjs";
import { ExpeditionPanel, openPanel, openPanelAt, refreshPanel } from "./apps/panel.mjs";
import { currentZone } from "./zones.mjs";
import { getStay, initStay, innState, leaveInn, openStay, passNights } from "./stay.mjs";
import { initInnButtons, initStayView, openInn, refreshInn, toggleInn } from "./apps/stay-view.mjs";
import { bargain, callEvent, initCity } from "./city.mjs";
import { callRace, initRaces } from "./city-race.mjs";
import { initShops } from "./city-shops.mjs";
import { departure, initDeparture } from "./departure.mjs";
import { PricesApp, initPrices, openPrices } from "./apps/prices-app.mjs";
import { initCityView, openCity, refreshCity } from "./apps/city-view.mjs";
import { changeReserve, getReserve, initSupplies, loadFromInventories, registerSupplies } from "./supplies.mjs";
import { getDay, party } from "./toa.mjs";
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
import { initGuideCards, openGuideCard, showGuideCard } from "./guide-cards.mjs";
import { drawCard, initTarot } from "./tarot.mjs";
import { adoptHerbs, openHerbalism } from "./herbs.mjs";
import { initGuideFavors } from "./guide-favors.mjs";
import { initGuidePaths } from "./guide-paths.mjs";
import { initAmbush } from "./ambush.mjs";
import { initGiants } from "./giants.mjs";
import { initMorale } from "./morale.mjs";
import { initTemper, temperOf } from "./temper.mjs";
import { initVigil } from "./vigil.mjs";
import { initTemperView, openQuiz, openTemperSheet } from "./apps/temper-view.mjs";
import { initCombatWeather, applyCombatWeather, clearCombatWeather } from "./combat-weather.mjs";
import { initAmbience } from "./ambience.mjs";
import { initChronicle, tellChronicle } from "./chronicle.mjs";
import { drawScars } from "./scars.mjs";
import { fadeTrails } from "./route.mjs";
import { drawCamps } from "./named-camps.mjs";
import { currentSeason } from "./seasons.mjs";
import { getJourney } from "./journey.mjs";
import { registerManual, syncManual } from "./manual.mjs";
import { registerItemsPack, syncItemsPack } from "./items-pack.mjs";
import { bringGuide, registerCastPack, syncCastPack } from "./cast-pack.mjs";
import { DiagnosticsApp, openDiagnostics } from "./apps/diagnostics-app.mjs";
import { initCreatures, placeFromEncounter } from "./creatures.mjs";
import { dayStats, postSummary } from "./summary.mjs";
import { runDiagnostics } from "./diagnostics.mjs";
import { cancelDay, cleanParty, clearHistory, restoreSnapshot } from "./tools.mjs";
import { needsProfile, setNeedOverride } from "./needs.mjs";
import { handleCalendariaDayChange, setDayTo, syncDeathCurse } from "./days.mjs";
import { gearUpgrade, refreshGearDescriptions } from "./data/shelter-gear.mjs";
import { mealUpgrade } from "./data/meals.mjs";
import { potionUpgrade } from "./data/potions.mjs";
import { remedyUpgrade } from "./data/remedies.mjs";
import { initMeals } from "./meals.mjs";
import { migrateRollModes } from "./roll-modes.mjs";
import { castProvision, initProvisions, pauseRestRecovery, restoreRestRecovery, sourcesOf } from "./provisions.mjs";
import { registerDice } from "./dice.mjs";
import { notifyUpdate } from "./update-notes.mjs";
import { buildChultCatalogItem, chultCatalogEntries } from "./aa-bridge.mjs";
import { supplyCatalog } from "./prices.mjs";
import { initBurden, sharePlan, syncBurden } from "./burden.mjs";
import { registerBurdenSection } from "./apps/burden-view.mjs";
import { buildVoloItem, voloCatalog } from "./data/volo-maps.mjs";
import { runTestDay } from "./test-day.mjs";
import * as Weather from "./weather.mjs";
import { registerDC } from "./dcs.mjs";

const api = {
  version: VERSION,
  /** Otro módulo cambia una CD del viaje: `(kind, ctx) => [{ label, value }]`. La ven igual la tirada, el Panel y el HUD. */
  registerDC,
  /** Abre el panel de la expedición (DM). */
  open: openPanel,
  openAt: openPanelAt,
  /** Clima vivo: bono del clima de hoy al forrajeo de hierbas (lo usa el Herbolario de Armería). */
  herbForageBonus,
  /** Abre la ventana de campamento. */
  openCamp,
  openMarch,
  toggleMarch,
  /** Posadas de Puerto Nyanzaru: ventana, entrar, pasar noches y salir. */
  /** Puerto Nyanzaru de día: la ventana, un suceso, carreras hoy y la lista para salir. */
  openCity, cityEvent: callEvent, callRace, departure,
  openInn, toggleInn, openStay, passNights, leaveInn, getStay, innState,
  diseaseKeys: () => Object.keys(DISEASES),
  startDay: Day.startDay,
  endTravel: Day.endTravel,
  dawn: Day.dawn,
  dawnRest: Day.dawnRest,
  setDay: setDayTo,
  clearHistory,
  cancelDay,
  restoreSnapshot,
  cleanParty,
  syncManual,
  syncItemsPack,
  /** Personajes del módulo: poner al día su compendio y traer la ficha de un guía al mundo. */
  syncCastPack,
  bringGuide,
  diagnostics: runDiagnostics,
  openDiagnostics,
  undoStep: Day.undoStep,
  placeCreatures: placeFromEncounter,
  summary: postSummary,
  dayStats,
  /** Cuenta lo que ha pasado desde la última vez (tarjeta para todos y diario). */
  chronicle: tellChronicle,
  journey: getJourney,
  /** La tarjeta de un guía de la mesa: abrirla aquí o, el DJ, en la pantalla de todos. */
  openGuideCard,
  showGuideCard,
  /** La carta de hoy de Trece: la saca, si toca y no hay. */
  drawCard,
  /** La rebaja de hoy en una tienda, la del guía y la de la calle: `{ pct, label, text }` (Armería y Botica). */
  guideBargain: bargain,
  /** Moral individual: lo guardado de un personaje, su ficha y su test. */
  temper: temperOf,
  openTemper: openTemperSheet,
  openTemperQuiz: openQuiz,
  season: currentSeason,
  /** Pone o quita el clima de hoy en la escena abierta. */
  applyCombatWeather,
  clearCombatWeather,
  syncDeathCurse,
  state: getState,
  zone: currentZone,
  reserve: getReserve,
  changeReserve,
  /** Cuánto pesan las provisiones y quién las lleva; ponerlo al día en las fichas. */
  burden: sharePlan,
  syncBurden,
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
  chultCatalog: chultCatalogEntries,
  /** Agua, raciones, repelente, tiendas de campaña… para la tienda de expedición de Armería, y la ventana de precios (DJ). */
  supplyCatalog,
  /** El día de la expedición (para que las tiendas de Armería repongan). */
  today: getDay,
  openPrices,
  buildCatalogItem: buildChultCatalogItem,
  voloCatalog,
  buildVoloItem,
  /** Simula un día completo sin modificar el estado real (dry-run). */
  runTestDay,
  weather: Weather,
  apps: { ExpeditionPanel, CampApp, RulesApp }
};

Hooks.once("init", () => {
  registerSettings();
  registerSupplies();
  registerBurdenSection();
  registerNeedsSection();
  registerJourneySection();
  registerToolsSection();
  initTripMods();
  initMorale();
  initTemper();
  initVigil();
  initTemperView();
  initGuides();
  initGuideFavors();
  initGuidePaths();
  initAmbush();
  initTarot();
  initGuideCards();
  initGiants();
  initCombatWeather();
  initAmbience();
  registerManual();
  registerItemsPack();
  registerCastPack();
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
  game.settings.registerMenu(MODULE_ID, "pricesMenu", {
    name: "EXP.Prices.Title", label: "EXP.Prices.Open", hint: "EXP.Prices.MenuHint", icon: "fa-solid fa-tags", type: PricesApp, restricted: true
  });
  initInnButtons();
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
  // Lo primero: las fichas del compendio llevan ya los precios del DJ.
  initPrices();
  initSocket();
  initCamp();
  initShelterFire();
  initProvisions();
  initMeals();
  initStay();
  initStayView();
  initCity();
  initRaces();
  initShops();
  initDeparture();
  initBurden();
  initCityView();
  initSupplies();
  initSaves();
  initTables();
  initCreatures();
  initChronicle();
  // El mapa, al día con lo guardado (y otra vez si cambia cómo se ven las marcas).
  if (game.users?.activeGM?.isSelf ?? game.user.isGM) { drawScars(); drawCamps(); }
  Hooks.on(`${MODULE_ID}.trail`, () => { if (game.users?.activeGM?.isSelf) fadeTrails().catch(err => console.warn(`${MODULE_ID} | rastro`, err)).then(() => Hooks.callAll(`${MODULE_ID}.refreshPanel`)); });
  Hooks.on(`${MODULE_ID}.journeyChanged`, () => { if (game.users?.activeGM?.isSelf) drawScars(); });
  if (game.user.isGM) {
    if (game.users?.activeGM?.isSelf ?? true) adoptHerbs().catch(err => console.warn(`${MODULE_ID} | hierbas`, err));
    ensureTables().catch(err => console.error(`${MODULE_ID} | tablas`, err));
    notifyUpdate().catch(err => console.warn(`${MODULE_ID} | aviso de actualización`, err));
    if (game.users?.activeGM?.isSelf ?? true) refreshGearDescriptions([...(game.actors ?? [])], [...(game.items ?? [])], (it) => gearUpgrade(it) ?? mealUpgrade(it) ?? remedyUpgrade(it) ?? potionUpgrade(it)).catch(err => console.warn(`${MODULE_ID} | descripciones`, err));
    if (game.users?.activeGM?.isSelf ?? true) rollModesOnce().catch(err => console.warn(`${MODULE_ID} | ventajas`, err));
  }
  register("openCamp", () => openCamp());
  register("openMarch", () => openMarch());
  initMarch();
  try { replaceTrackerMacro(); } catch (err) { console.warn(`${MODULE_ID} | macro del rastreador`, err); }
});

/** Las ventanas abiertas, una sola vez aunque lleguen varios cambios seguidos (un amanecer guarda más de diez). */
const refreshWindows = foundry.utils.debounce(() => { refreshPanel(); refreshCamp(); refreshMarch(); refreshInn(); refreshCity(); }, 40);
/**
 * Pasar los efectos viejos a las claves de hoy se hace una vez por mundo. Recorre también las fichas sueltas de todas las
 * escenas, y pedir el actor de cada una obliga a Foundry a montarlo: repetirlo en cada entrada alargaba la carga del DJ.
 */
export async function rollModesOnce() {
  if (getSetting("rollModesDone")) return 0;
  const n = await migrateRollModes((e, parent) => !!(e.flags?.[MODULE_ID] || parent?.flags?.[MODULE_ID]));
  await setSetting("rollModesDone", true);
  return n;
}
Hooks.on(`${MODULE_ID}.state`, refreshWindows);
Hooks.on(`${MODULE_ID}.journeyChanged`, refreshWindows);
Hooks.on(`${MODULE_ID}.burdenDone`, refreshWindows);
Hooks.on("updateActor", (actor, diff) => { if (actor?.id && actor.id === party()?.id && diff?.flags?.[MODULE_ID]) refreshWindows(); });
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
Hooks.on("calendaria.dayChange", () => { void handleCalendariaDayChange(); });
