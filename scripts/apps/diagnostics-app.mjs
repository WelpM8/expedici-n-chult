/**
 * Ventana «Diagnóstico de la expedición»: lo que necesita el módulo, con un botón para arreglar lo que se puede.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { fixDiagnostic, runDiagnostics } from "../diagnostics.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const ICONS = { ok: "fa-solid fa-circle-check", info: "fa-solid fa-circle-info", warn: "fa-solid fa-triangle-exclamation", error: "fa-solid fa-circle-xmark" };

export class DiagnosticsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-diagnostics",
    classes: ["expedicion", "exp-diag-app"],
    tag: "section",
    window: { title: "EXP.Diag.Title", icon: "fa-solid fa-stethoscope", resizable: true },
    position: { width: 560, height: "auto" },
    actions: {
      fix: async function (ev, t) {
        try { await fixDiagnostic(t.dataset.fix); } catch (err) { ui.notifications.error(err.message); }
        this.render();
      },
      recheck: function () { this.render(); }
    }
  };

  get title() { return game.i18n.localize("EXP.Diag.Title"); }

  async _renderHTML() {
    const list = await runDiagnostics();
    const bad = list.filter(c => c.status === "error").length, warn = list.filter(c => c.status === "warn").length;
    const one = (key, n) => loc(n === 1 ? `${key}One` : key, { n });
    const summary = bad ? one("Diag.SummaryBad", bad) : warn ? one("Diag.SummaryWarn", warn) : loc("Diag.SummaryOk");
    const rows = list.map(c => `<li class="exp-diag-row exp-diag-${c.status}"><i class="${ICONS[c.status]}"></i><div><strong>${esc(c.label)}</strong><small>${esc(c.detail)}</small></div>`
      + (c.fix ? `<button type="button" class="exp-btn exp-mini" data-action="fix" data-fix="${esc(c.fix)}" data-tooltip="${esc(loc(`Diag.Fix.${c.fix}`))}"><i class="fa-solid fa-wrench"></i> ${esc(loc("Diag.FixButton"))}</button>` : "")
      + `</li>`).join("");
    return `<div class="exp-diag"><p class="exp-diag-summary exp-diag-${bad ? "error" : warn ? "warn" : "ok"}">${esc(summary)}</p><ul class="exp-diag-list">${rows}</ul>`
      + `<div class="exp-actions"><button type="button" class="exp-btn" data-action="recheck" data-tooltip="${esc(loc("Diag.RecheckHint"))}"><i class="fa-solid fa-rotate"></i> ${esc(loc("Diag.Recheck"))}</button></div></div>`;
  }

  _replaceHTML(result, content) { const top = content.scrollTop; content.innerHTML = result; content.scrollTop = top; requestAnimationFrame(() => { content.scrollTop = top; }); }
}

let app = null;
export function openDiagnostics() {
  if (!game.user.isGM) return ui.notifications.warn(loc("Errors.gmOnly"));
  app ??= new DiagnosticsApp();
  return app.render({ force: true });
}
export { MODULE_ID };
