/**
 * Herramientas al pie del panel: cancelar el día, borrar el historial, deshacer con la copia y limpiar el grupo.
 */
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { getState } from "../state.mjs";
import { CLEAR_PARTS, cancelDay, cleanParty, clearHistory, getSnapshot, missingMembers, restoreSnapshot } from "../tools.mjs";
import { PANEL_SECTIONS } from "./panel.mjs";
import { openDiagnostics } from "./diagnostics-app.mjs";
import { undoStep } from "../day.mjs";
import { postSummary } from "../summary.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const D = () => foundry.applications.api.DialogV2;
const DEFAULT_ON = new Set(["log", "diary", "cards"]);

export function toolsSection() {
  const s = getState();
  const busyDay = s.phase !== PHASE.IDLE || s.dawnStep > 0;
  const snap = getSnapshot();
  const missing = missingMembers();
  const btn = (key, icon, label, extra = "") => `<button type="button" class="exp-btn exp-mini" data-action="panelAction" data-key="${key}" data-tooltip="${esc(loc(`Tip.${key}`))}"${extra}><i class="${icon}"></i> ${esc(label)}</button>`;
  const travel = s.phase === PHASE.TRAVEL && (s.hexes?.moved ?? 0) > 0;
  const parts = [
    btn("diagnostics", "fa-solid fa-stethoscope", loc("Diag.Title")),
    btn("summary", "fa-solid fa-scroll", loc("Summary.Title")),
    btn("undoStep", "fa-solid fa-arrow-rotate-left", loc("Tools.UndoStep"), travel ? "" : " disabled"),
    btn("cancelDay", "fa-solid fa-rotate-left", loc("Tools.CancelDay"), busyDay ? "" : " disabled"),
    btn("clearHistory", "fa-solid fa-eraser", loc("Tools.Clear")),
    snap ? btn("restoreSnapshot", "fa-solid fa-clock-rotate-left", loc("Tools.Restore", { when: new Date(snap.at).toLocaleString(game.i18n.lang) })) : "",
    missing ? btn("cleanParty", "fa-solid fa-user-xmark", loc("Tools.Clean", { n: missing })) : ""
  ].filter(Boolean).join("");
  return `<details class="exp-plan exp-tools"><summary><i class="fa-solid fa-toolbox"></i> ${esc(loc("Tools.Title"))}</summary><div class="exp-actions exp-tools-row">${parts}</div></details>`;
}

async function clearDialog() {
  const rows = CLEAR_PARTS.map(k => `<label class="exp-check"><input type="checkbox" name="part" value="${k}"${DEFAULT_ON.has(k) ? " checked" : ""}> <strong>${esc(loc(`Tools.Part.${k}`))}</strong> <small class="exp-muted">${esc(loc(`Tools.PartHint.${k}`))}</small></label>`).join("");
  const picked = await D().wait({
    window: { title: loc("Tools.Clear"), icon: "fa-solid fa-eraser" }, position: { width: 520 }, rejectClose: false,
    content: `<p>${esc(loc("Tools.ClearHint"))}</p><div class="exp-clear-parts">${rows}</div><p class="exp-hint">${esc(loc("Tools.SnapshotNote"))}</p>`,
    buttons: [
      { action: "clear", label: loc("Tools.ClearGo"), icon: "fa-solid fa-eraser",
        callback: (ev, button) => Object.fromEntries([...button.form.querySelectorAll("input[name=part]:checked")].map(x => [x.value, true])) },
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", default: true }
    ]
  });
  if (!picked || typeof picked !== "object") return null;
  return clearHistory(picked);
}

const confirm = (title, body) => D().confirm({ window: { title }, content: `<p>${esc(body)}</p>`, rejectClose: false });

export function registerToolsSection() {
  if (!PANEL_SECTIONS.includes(toolsSection)) PANEL_SECTIONS.push(toolsSection);
  Hooks.on(`${MODULE_ID}.panelAction`, async (key) => {
    try {
      if (key === "clearHistory") await clearDialog();
      else if (key === "cancelDay") { if (await confirm(loc("Tools.CancelDay"), loc("Tools.CancelHint"))) await cancelDay(); }
      else if (key === "restoreSnapshot") { if (await confirm(loc("Tools.RestoreTitle"), loc("Tools.RestoreHint"))) await restoreSnapshot(); }
      else if (key === "cleanParty") await cleanParty();
      else if (key === "diagnostics") openDiagnostics();
      else if (key === "summary") await postSummary();
      else if (key === "undoStep") await undoStep();
    } catch (err) { ui.notifications.error(err.message); }
  });
}
