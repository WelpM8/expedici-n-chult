/**
 * Herramientas al pie del panel: cancelar el día, borrar el historial, deshacer con la copia, limpiar el grupo y
 * corregir los cuidados de los enfermos.
 */
import { expDialog, xpBtn, xpSection } from "../ui.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { getState } from "../state.mjs";
import { CLEAR_PARTS, applyCare, cancelDay, careRows, cleanParty, clearAllDiseases, clearHistory, getSnapshot, missingMembers, restoreSnapshot } from "../tools.mjs";
import { diseasesOf, incubatingOf } from "../diseases.mjs";
import { members } from "../toa.mjs";
import { MAX_STAGE } from "../data/diseases.mjs";
import { PANEL_SECTIONS } from "./panel.mjs";
import { openDiagnostics } from "./diagnostics-app.mjs";
import { openHerbalism } from "./hamund-app.mjs";
import { undoStep } from "../day.mjs";
import { postSummary } from "../summary.mjs";
import { previewDice } from "../dice.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const DEFAULT_ON = new Set(["log", "diary", "cards"]);

export function toolsSection() {
  const s = getState();
  const busyDay = s.phase !== PHASE.IDLE || s.dawnStep > 0;
  const snap = getSnapshot();
  const missing = missingMembers();
  const btn = (key, icon, label, extra = "") => xpBtn({ action: "panelAction", icon, label, tip: loc(`Tip.${key}`), data: { key }, disabled: extra === " disabled" });
  const travel = s.phase === PHASE.TRAVEL && (s.hexes?.moved ?? 0) > 0;
  const parts = [
    btn("herbalism", "fa-solid fa-seedling", loc("Hamund.Title")),
    btn("diagnostics", "fa-solid fa-stethoscope", loc("Diag.Title")),
    btn("summary", "fa-solid fa-scroll", loc("Summary.Title")),
    game.dice3d ? btn("previewDice", "fa-solid fa-dice-d20", loc("Tools.PreviewDice")) : "",
    btn("undoStep", "fa-solid fa-arrow-rotate-left", loc("Tools.UndoStep"), travel ? "" : " disabled"),
    btn("cancelDay", "fa-solid fa-rotate-left", loc("Tools.CancelDay"), busyDay ? "" : " disabled"),
    btn("clearHistory", "fa-solid fa-eraser", loc("Tools.Clear")),
    snap ? btn("restoreSnapshot", "fa-solid fa-clock-rotate-left", loc("Tools.Restore", { when: new Date(snap.at).toLocaleString(game.i18n.lang) })) : "",
    missing ? btn("cleanParty", "fa-solid fa-user-xmark", loc("Tools.Clean", { n: missing })) : "",
    careRows().length ? btn("careTools", "fa-solid fa-user-nurse", loc("Tools.Care.Title")) : "",
    members().some(a => diseasesOf(a).length || incubatingOf(a).length) ? btn("clearDiseases", "fa-solid fa-virus-slash", loc("Tools.ClearDiseases")) : ""
  ].filter(Boolean).join("");
  const test = game.user?.isGM ? xpBtn({ action: "testDay", icon: "fa-solid fa-flask", label: loc("Panel.TestDay"), tip: loc("Tip.testDay") }) : "";
  return xpSection({ icon: "fa-solid fa-toolbox", title: loc("Tools.Title"), body: `<div class="xp-tool-grid">${parts}${test}</div>` });
}
toolsSection.panelTab = "tools";

async function clearDialog() {
  const rows = CLEAR_PARTS.map(k => `<label class="exp-check"><input type="checkbox" name="part" value="${k}"${DEFAULT_ON.has(k) ? " checked" : ""}> <strong>${esc(loc(`Tools.Part.${k}`))}</strong> <small class="exp-muted">${esc(loc(`Tools.PartHint.${k}`))}</small></label>`).join("");
  const picked = await expDialog("wait", {
    title: loc("Tools.Clear"), icon: "fa-solid fa-eraser", width: 520, rejectClose: false,
    lead: loc("Tools.ClearHint"), content: `<div class="exp-clear-parts">${rows}</div><p class="exp-hint">${esc(loc("Tools.SnapshotNote"))}</p>`,
    buttons: [
      { action: "clear", label: loc("Tools.ClearGo"), icon: "fa-solid fa-eraser",
        callback: (ev, button) => Object.fromEntries([...button.form.querySelectorAll("input[name=part]:checked")].map(x => [x.value, true])) },
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", default: true }
    ]
  });
  if (!picked || typeof picked !== "object") return null;
  return clearHistory(picked);
}

/** Cuidados de los enfermos: tratada, remedio y fase de cada enfermedad, para corregir a mano. */
async function careDialog() {
  const rows = careRows();
  if (!rows.length) return ui.notifications.info(loc("Tools.Care.Nobody"));
  const stageSel = (r, i) => r.staged
    ? `<select name="stage-${i}">${Array.from({ length: MAX_STAGE + 1 }, (_, n) => `<option value="${n}"${n === r.stage ? " selected" : ""}>${esc(n ? loc("Disease.Stage", { n }) : loc("Tools.Care.Cured"))}</option>`).join("")}</select>`
    : `<span class="exp-muted">—</span>`;
  const body = rows.map((r, i) => `<tr><td><strong>${esc(r.name)}</strong></td><td>${esc(r.label)}</td><td>${stageSel(r, i)}</td>`
    + `<td class="exp-center"><input type="checkbox" name="treated-${i}"${r.treated ? " checked" : ""}></td>`
    + `<td class="exp-center"><input type="checkbox" name="remedy-${i}"${r.remedy ? " checked" : ""}></td></tr>`).join("");
  const picked = await expDialog("wait", {
    title: loc("Tools.Care.Title"), icon: "fa-solid fa-user-nurse", width: 620, rejectClose: false,
    lead: loc("Tools.Care.Hint"), content: `<table class="exp-care-table"><thead><tr><th>${esc(loc("Tools.Care.Who"))}</th><th>${esc(loc("Tools.Care.Disease"))}</th><th>${esc(loc("Tools.Care.Stage"))}</th>`
      + `<th>${esc(loc("Tools.Care.Treated"))}</th><th>${esc(loc("Tools.Care.Remedy"))}</th></tr></thead><tbody>${body}</tbody></table>`,
    buttons: [
      { action: "save", label: loc("Tools.Care.Save"), icon: "fa-solid fa-check", default: true,
        callback: (ev, button) => rows.map((r, i) => {
          const f = button.form.elements;
          return { actorId: r.actorId, key: r.key, treated: !!f[`treated-${i}`]?.checked, remedy: !!f[`remedy-${i}`]?.checked,
            ...(r.staged ? { stage: Number(f[`stage-${i}`]?.value) } : {}) };
        }) },
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark" }
    ]
  });
  if (!Array.isArray(picked)) return null;
  const n = await applyCare(picked);
  ui.notifications.info(loc("Tools.Care.Done", { n }));
  return n;
}

const confirm = (title, body) => expDialog("confirm", { title, icon: "fa-solid fa-triangle-exclamation", lead: body, rejectClose: false });

export function registerToolsSection() {
  if (!PANEL_SECTIONS.includes(toolsSection)) PANEL_SECTIONS.push(toolsSection);
  Hooks.on(`${MODULE_ID}.panelAction`, async (key) => {
    try {
      if (key === "clearHistory") await clearDialog();
      else if (key === "cancelDay") { if (await confirm(loc("Tools.CancelDay"), loc("Tools.CancelHint"))) await cancelDay(); }
      else if (key === "restoreSnapshot") { if (await confirm(loc("Tools.RestoreTitle"), loc("Tools.RestoreHint"))) await restoreSnapshot(); }
      else if (key === "cleanParty") await cleanParty();
      else if (key === "careTools") await careDialog();
      else if (key === "clearDiseases") { if (await confirm(loc("Tools.ClearDiseasesTitle"), loc("Tools.ClearDiseasesHint"))) { const r = await clearAllDiseases(); ui.notifications.info(loc("Tools.ClearDiseasesDone", { cured: r.cured, incubating: r.clearedIncubating })); } }
      else if (key === "herbalism") openHerbalism();
      else if (key === "diagnostics") openDiagnostics();
      else if (key === "summary") await postSummary();
      else if (key === "previewDice") { if (!await previewDice()) ui.notifications.warn(loc("Tools.PreviewDiceOff")); }
      else if (key === "undoStep") await undoStep();
    } catch (err) { ui.notifications.error(err.message); }
  });
}
