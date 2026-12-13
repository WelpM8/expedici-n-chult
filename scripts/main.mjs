/**
 * Expedición por Chult — el día de viaje por Chult con un botón por fase.
 */
import { MarchApp, openMarch, refreshMarch } from "./apps/march-app.mjs";
import { initMarch } from "./march.mjs";
import { initRepellent } from "./repellent.mjs";
import { initFeats } from "./feats.mjs";
import { MODULE_ID, VERSION } from "./constants.mjs";
import { getRules, isMeatgrinder, registerSettings, saveRules } from "./settings.mjs";
import { initSocket } from "./socket.mjs";
import { getState } from "./state.mjs";
import * as Day from "./day.mjs";
import { ExpeditionPanel, openPanel, refreshPanel } from "./apps/panel.mjs";
import { currentZone } from "./zones.mjs";
import { changeReserve, getReserve, loadFromInventories, registerSupplies } from "./supplies.mjs";
import { initCamp } from "./camp.mjs";
import { CampApp, openCamp, refreshCamp } from "./apps/camp-app.mjs";
import { register } from "./socket.mjs";
import { initSaves, requestSaves, rollSave } from "./saves.mjs";
import { resolveCamp } from "./consume.mjs";
import { applyDisease, cureDisease, diseasesOf, initDiseases } from "./diseases.mjs";
import { initDiseaseCare } from "./disease-care.mjs";
import { ensureTables, initTables, openCache, rollCache } from "./tables.mjs";
import { RulesApp, openRules } from "./apps/rules-app.mjs";
import { initHud, replaceTrackerMacro } from "./hud.mjs";
import { initCompat } from "./compat.mjs";
import { registerNeedsSection } from "./apps/needs-section.mjs";
import { registerToolsSection } from "./apps/tools-section.mjs";
import { registerManual, syncManual } from "./manual.mjs";
import { registerItemsPack, syncItemsPack } from "./items-pack.mjs";
import { DiagnosticsApp, openDiagnostics } from "./apps/diagnostics-app.mjs";
import { initCreatures, placeFromEncounter } from "./creatures.mjs";
import { dayStats, postSummary } from "./summary.mjs";
import { runDiagnostics } from "./diagnostics.mjs";
import { cancelDay, cleanParty, clearHistory, restoreSnapshot } from "./tools.mjs";
import { needsProfile, setNeedOverride } from "./needs.mjs";
import { setDayTo, syncDeathCurse } from "./days.mjs";
import { castProvision, initProvisions, pauseRestRecovery, restoreRestRecovery, sourcesOf } from "./provisions.mjs";
import { registerColorsets } from "./dice.mjs";

const api = {
  version: VERSION,
  /** Abre el panel de la expedición (DM). */
  open: openPanel,
  /** Abre la ventana de campamento. */
  openCamp,
  openMarch,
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
  apps: { ExpeditionPanel, CampApp, RulesApp }
};

Hooks.once("init", () => {
  registerSettings();
  registerSupplies();
  registerNeedsSection();
  registerToolsSection();
  registerManual();
  registerItemsPack();
  initDiseases();
  initDiseaseCare();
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
  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = api;
  globalThis.ExpedicionChult = api;
});

Hooks.once("ready", () => {
  initSocket();
  initCamp();
  initProvisions();
  initSaves();
  initTables();
  initCreatures();
  if (game.user.isGM) ensureTables().catch(err => console.error(`${MODULE_ID} | tablas`, err));
  register("openCamp", () => openCamp());
  register("openMarch", () => openMarch());
  initMarch();
  try { replaceTrackerMacro(); } catch (err) { console.warn(`${MODULE_ID} | macro del rastreador`, err); }
});

Hooks.on(`${MODULE_ID}.state`, () => { refreshPanel(); refreshCamp(); refreshMarch(); });
Hooks.on(`${MODULE_ID}.openMarch`, () => openMarch());
Hooks.on(`${MODULE_ID}.openCamp`, () => openCamp());
Hooks.on(`${MODULE_ID}.openCampLocal`, () => openCamp());
Hooks.on(`${MODULE_ID}.panelAction`, async (key) => {
  try {
    if (key === "resolveCamp") await resolveCamp();
    else if (key === "dawn") await Day.dawn();
  }
  catch (err) { ui.notifications.error(err.message); }
});
Hooks.on("renderChatMessageHTML", Day.onRenderChatMessage);
Hooks.once("diceSoNiceReady", registerColorsets);
