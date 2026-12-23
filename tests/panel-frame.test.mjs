// 1.41.0: el Panel de la Expedición con índice y barra fija conserva todas las acciones de antes en cada fase (la
// lista se sacó del panel de la 1.40.0), pone el botón de la fase en la barra, abre la pestaña que toca, mete las
// secciones sin pestaña en «Herramientas» y dibuja la brújula hexagonal (sin este ni oeste).
import assert from "node:assert/strict";
import { setState, actionsOf } from "./helpers/world.mjs";

const { registerSupplies } = await import("../scripts/supplies.mjs");
const { registerToolsSection } = await import("../scripts/apps/tools-section.mjs");
const { registerNeedsSection } = await import("../scripts/apps/needs-section.mjs");
registerSupplies(); registerNeedsSection(); registerToolsSection();
const { ExpeditionPanel, PANEL_SECTIONS, PANEL_TABS, defaultTab } = await import("../scripts/apps/panel.mjs");
const { getState } = await import("../scripts/state.mjs");

const OLD = {"idle": ["editDay", "editWeather", "help", "inPlace", "openEncounterGen", "openMarch", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "startDay", "testDay"], "dawn": ["continueDay", "editDay", "editWeather", "help", "openEncounterGen", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "stayToday", "testDay"], "travel": ["arrive", "editDay", "editWeather", "endTravel", "help", "openEncounterGen", "openMarch", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "rerollNav", "step", "testDay", "toggleLost", "undoStep"], "travelDone": ["editDay", "editWeather", "endTravel", "help", "openEncounterGen", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "step", "testDay", "undoStep"], "storm": ["editDay", "editWeather", "go", "help", "openEncounterGen", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "shelter", "testDay"], "encounter": ["continueDay", "editDay", "editWeather", "help", "openEncounterGen", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "step", "testDay"], "camp": ["editDay", "editWeather", "help", "openEncounterGen", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:resolveCamp", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "testDay"], "night": ["editDay", "editWeather", "help", "openEncounterGen", "panelAction", "panelAction:cancelDay", "panelAction:clearHistory", "panelAction:dawn", "panelAction:diagnostics", "panelAction:herbalism", "panelAction:loadInventories", "panelAction:need", "panelAction:reserve", "panelAction:returnInventories", "panelAction:summary", "panelAction:undoStep", "pickDestination", "testDay"]};
const CASES = {
  idle: {}, dawn: { dawnStep: 1 }, travel: { phase: "travel", hexes: { allowed: 3, moved: 1, path: ["a", "b"] }, nav: { success: true, total: 19, dc: 15 } },
  travelDone: { phase: "travel", hexes: { allowed: 3, moved: 3, path: ["a", "b"] } }, storm: { phase: "idle", dawnStep: 1, stopped: "storm" }, encounter: { phase: "travel", stopped: "encounter", hexes: { allowed: 3, moved: 1 } },
  camp: { phase: "camp" }, night: { phase: "night" }
};
const keyed = (html) => [...actionsOf(html), ...[...html.matchAll(/data-action="panelAction"[^>]*?data-key="([^"]+)"/g)].map(m => "panelAction:" + m[1])];

assert.deepEqual(PANEL_TABS, ["day", "plan", "journey", "supplies", "party", "tools", "log"]);
const app = new ExpeditionPanel();
for (const [name, extra] of Object.entries(CASES)) {
  setState(extra);
  await app._renderHTML(); // cambia de momento del día: abre su pestaña
  const all = new Set();
  for (const tab of PANEL_TABS) {
    app.tab = tab;
    const html = await app._renderHTML();
    assert.match(html, /class="xp-plaque/, `${name}/${tab}: placa`);
    assert.match(html, /class="xp-foot"/, `${name}/${tab}: barra`);
    assert.match(html, new RegExp(`data-action="showTab" data-tab="${tab}"[^>]*aria-selected="true"`), `${name}/${tab}: pestaña marcada`);
    for (const a of keyed(html)) all.add(a);
    // El botón de la fase, en la barra y destacado (salvo la tormenta, que son dos: refugiarse y seguir).
    const foot = html.slice(html.indexOf('class="xp-foot"'));
    // En pleno viaje sin ruta lo principal es la brújula; en lo demás hay un botón destacado.
    if (name !== "travel") assert.match(foot, /xp-primary/, `${name}/${tab}: botón principal en la barra`);
  }
  for (const a of OLD[name]) assert.ok(all.has(a), `${name}: falta la acción «${a}»`);
}

// Pestaña inicial según la fase.
setState({});
assert.equal(defaultTab(getState()), "plan", "antes de empezar el día: el plan");
await app._renderHTML();
app._tab = undefined; app._tabPinned = false;
assert.match(await app._renderHTML(), /data-tab-body="plan"/, "y el panel la abre solo");
setState({ phase: "travel" });
assert.equal(defaultTab(getState()), "day");
setState({ dawnStep: 1 });
assert.equal(defaultTab(getState()), "day", "a mitad del amanecer: el día");

// Una sección de otros sin pestaña declarada va a «Herramientas».
const foreign = () => "<p class=\"exp-foreign\">ajena</p>";
PANEL_SECTIONS.push(foreign);
setState({});
app.tab = "tools";
assert.match(await app._renderHTML(), /exp-foreign/);
app.tab = "plan";
assert.doesNotMatch(await app._renderHTML(), /exp-foreign/);
PANEL_SECTIONS.splice(PANEL_SECTIONS.indexOf(foreign), 1);

// Brújula hexagonal: seis direcciones (0–5), la sugerida marcada si hay ruta.
setState(CASES.travel);
app.tab = "day";
const html = await app._renderHTML();
assert.match(html, /class="exp-hexrose"/);
const dirs = [...html.matchAll(/class="exp-hex[^"]*" data-action="step" data-dir="(\d)"/g)].map(m => Number(m[1])).sort();
assert.deepEqual(dirs, [0, 1, 2, 3, 4, 5]);

console.log("panel-frame OK");
