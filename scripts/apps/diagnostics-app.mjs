/**
 * Ventana «Diagnóstico de la expedición»: lo que necesita el módulo, con un botón para arreglar lo que se puede.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { fixDiagnostic, runDiagnostics } from "../diagnostics.mjs";
import { xpBtn, xpChip, xpFoot, xpPlaque } from "../ui.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const ICONS = { ok: "fa-solid fa-circle-check", info: "fa-solid fa-circle-info", warn: "fa-solid fa-triangle-exclamation", error: "fa-solid fa-circle-xmark" };

export class DiagnosticsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-diagnostics",
    classes: ["expedicion", "exp-diag-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Diag.Title", icon: "fa-solid fa-stethoscope", resizable: true },
    position: { width: 600, height: "auto" },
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
    const ok = list.filter(c => c.status === "ok").length;
    const tone = bad ? "coral" : warn ? "amber" : "jade";
    const rows = list.map(c => `<li class="exp-diag-row is-${c.status}"><i class="${ICONS[c.status]}" inert></i><div><strong>${esc(c.label)}</strong><small>${esc(c.detail)}</small></div>`
      + (c.fix ? xpBtn({ action: "fix", icon: "fa-solid fa-wrench", label: loc("Diag.FixButton"), tip: loc(`Diag.Fix.${c.fix}`), data: { fix: c.fix } }) : "")
      + `</li>`).join("");
    const chips = [
      bad ? xpChip({ icon: ICONS.error, label: String(bad), tone: "coral" }) : "",
      warn ? xpChip({ icon: ICONS.warn, label: String(warn), tone: "amber" }) : "",
      xpChip({ icon: ICONS.ok, label: String(ok), tone: "jade" })
    ].join("");
    const plaque = xpPlaque({ title: loc("Diag.Title"), chips });
    const guide = `<div class="xp-guide is-${tone}"><i class="${ICONS[bad ? "error" : warn ? "warn" : "ok"]}" inert></i><span>${esc(summary)}</span></div>`;
    const foot = xpFoot({ buttons: [xpBtn({ action: "recheck", icon: "fa-solid fa-rotate", label: loc("Diag.Recheck"), tip: loc("Diag.RecheckHint"), primary: true })] });
    return `<div class="xp-frame exp-diag">${plaque}${guide}<div class="xp-body"><ul class="exp-diag-list">${rows}</ul></div>${foot}</div>`;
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
