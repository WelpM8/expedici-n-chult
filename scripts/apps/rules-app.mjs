/**
 * Ventana «Reglas de la expedición»: CD por zona, clima, agua, encuentros, salvaciones, añadidos y picadora de carne.
 * Guarda solo lo que cambia respecto al preajuste.
 */
import { MODULE_ID, ZONES, loc } from "../constants.mjs";
import { DEFAULT_RULES, OFFICIAL_PATCH } from "../data/rules.mjs";
import { getRules, getSetting, setSetting } from "../settings.mjs";
import { setToaMeatgrinder, toaMeatgrinder } from "../toa.mjs";

const { ApplicationV2 } = foundry.applications.api;
const { deepClone, mergeObject, getProperty, setProperty } = foundry.utils;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** Reglas del preajuste, sin la personalización. */
function baseRules() {
  const r = deepClone(DEFAULT_RULES);
  if (getSetting("preset") === "official") mergeObject(r, deepClone(OFFICIAL_PATCH));
  return r;
}

const num = (name, value, { min = 0, max = 100, step = 1 } = {}) =>
  `<input type="number" name="${name}" value="${esc(value)}" min="${min}" max="${max}" step="${step}">`;
const chk = (name, value) => `<input type="checkbox" name="${name}"${value ? " checked" : ""}>`;

export class RulesApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-rules",
    classes: ["expedicion", "exp-rules-app"],
    tag: "form",
    window: { title: "EXP.Rules.Title", icon: "fa-solid fa-scale-balanced", resizable: true },
    position: { width: 640, height: 720 },
    form: { handler: RulesApp.#onSubmit, closeOnSubmit: false, submitOnChange: false },
    actions: {
      journal: async function () { await RulesApp.journal(); this.render(); },
      official: async function () { await RulesApp.official(); this.render(); },
      exportRules: function () { RulesApp.exportRules(); },
      importRules: async function () { if (await RulesApp.importRules()) this.render(); }
    }
  };

  get title() { return game.i18n.localize("EXP.Rules.Title"); }

  /** Guarda el formulario (objeto plano «ruta: valor»), solo lo distinto del preajuste. */
  static async saveForm(data) {
    const base = baseRules();
    const diff = {};
    // FormDataExtended de Foundry trae todas las casillas como true/false.
    for (const [path, raw] of Object.entries(data)) {
      const b = getProperty(base, path);
      if (b === undefined) continue;
      let v = raw;
      if (typeof b === "number" || b === null) v = raw === "" || raw === null ? null : Number(raw);
      else if (typeof b === "boolean") v = raw === true || raw === "true" || raw === "on";
      else if (typeof b === "string") v = String(raw ?? b);
      if (typeof v === "number" && Number.isNaN(v)) continue;
      if (v !== b) setProperty(diff, path, v);
    }
    return setSetting("rules", diff);
  }

  static #onSubmit(event, form, formData) {
    return RulesApp.saveForm(formData.object).then(() => ui.notifications.info(loc("Rules.Saved")));
  }

  /** Vuelve a las reglas del journal. */
  static async journal() { await setSetting("preset", "journal"); return setSetting("rules", {}); }
  /** Solo reglas oficiales. */
  static async official() { await setSetting("preset", "official"); return setSetting("rules", {}); }

  /** Activa o apaga la picadora; si ToA tiene la suya, ofrece cambiarla también. */
  async toggleMeatgrinder(on) {
    await setSetting("meatgrinder", !!on);
    const toa = toaMeatgrinder();
    if (toa !== null && toa !== !!on) {
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: loc("Rules.Meatgrinder") }, rejectClose: false,
        content: `<p>${esc(loc(on ? "Rules.ToaMeatgrinderOn" : "Rules.ToaMeatgrinderOff"))}</p>`
      });
      if (ok) await setToaMeatgrinder(!!on);
    }
  }

  async _renderHTML() {
    const r = getRules();
    const out = [];
    out.push(`<p class="exp-hint">${esc(loc("Rules.Hint"))}</p>`);
    out.push(`<div class="exp-rules-top"><label class="exp-check"><input type="checkbox" data-meatgrinder${getSetting("meatgrinder") ? " checked" : ""}> <strong>${esc(loc("Rules.Meatgrinder"))}</strong></label>`
      + `<span class="exp-muted">${esc(loc(`EXP.Settings.preset.${getSetting("preset")}`.replace("EXP.", "")))}</span>`
      + `<button type="button" class="exp-btn" data-action="journal"><i class="fa-solid fa-book"></i> ${esc(loc("Rules.Journal"))}</button>`
      + `<button type="button" class="exp-btn" data-action="official"><i class="fa-solid fa-scroll"></i> ${esc(loc("Rules.Official"))}</button>`
      + `<button type="button" class="exp-btn" data-action="exportRules"><i class="fa-solid fa-file-export"></i> ${esc(loc("Rules.Export"))}</button>`
      + `<button type="button" class="exp-btn" data-action="importRules"><i class="fa-solid fa-file-import"></i> ${esc(loc("Rules.Import"))}</button></div>`);
    // Zonas
    const zoneRows = ZONES.filter(z => z !== "ocean").map(z => `<tr><th>${esc(loc(`Zone.${z}`))}</th>`
      + ["nav", "forage", "hunt", "water"].map(k => `<td>${num(`zones.${z}.${k}`, r.zones[z][k], { max: 40 })}</td>`).join("") + `</tr>`).join("");
    out.push(`<fieldset><legend>${esc(loc("Rules.Zones"))}</legend><table class="exp-rules-table"><thead><tr><th></th>`
      + ["nav", "forage", "hunt", "water"].map(k => `<th>${esc(loc(`Rules.Col.${k}`))}</th>`).join("") + `</tr></thead><tbody>${zoneRows}</tbody></table></fieldset>`);
    // Modificadores
    out.push(`<fieldset><legend>${esc(loc("Rules.Mods"))}</legend><div class="exp-rules-grid">`
      + Object.keys(r.mods).map(k => `<label>${esc(loc(`Rules.Mod.${k}`))}${num(`mods.${k}`, r.mods[k], { min: -20, max: 20 })}</label>`).join("") + `</div></fieldset>`);
    // Clima y agua
    out.push(`<fieldset><legend>${esc(loc("Rules.Weather"))}</legend><div class="exp-rules-grid">`
      + `<label>${esc(loc("Rules.Storm"))}${num("weather.storm", r.weather.storm)}</label>`
      + `<label>${esc(loc("Rules.FogMin"))}${num("weather.fog.min", r.weather.fog.min, { min: 1, max: 21 })}</label>`
      + ["humid", "hot", "scorching"].map(t => `<label>${esc(loc("Rules.Water", { temp: loc(`Weather.Temp.${t}`).toLowerCase() }))}${num(`water.${t}`, r.water[t], { max: 20, step: 0.5 })}</label>`).join("")
      + `<label>${esc(loc("Rules.Food"))}${num("food", r.food, { max: 10, step: 0.25 })}</label>`
      + `<label>${esc(loc("Rules.PerInch"))}${num("rain.perInch", r.rain.perInch, { max: 20 })}</label>`
      + `<label>${esc(loc("Rules.CatcherMax"))}${num("rain.max", r.rain.max, { max: 100 })}</label>`
      + `</div></fieldset>`);
    // Encuentros
    out.push(`<fieldset><legend>${esc(loc("Rules.Encounters"))}</legend><div class="exp-rules-grid">`
      + `<label>${esc(loc("Rules.Target"))}${num("encounters.target", r.encounters.target, { min: 1, max: 21 })}</label>`
      + `<label>${esc(loc("Rules.Omu"))}${num("encounters.omu", r.encounters.omu, { min: 1, max: 21 })}</label>`
      + `<label>${esc(loc("Rules.Repeat"))}${num("encounters.repeat", r.encounters.repeat, { min: 1, max: 21 })}</label>`
      + `<label class="exp-check">${chk("encounters.antiSaturation", r.encounters.antiSaturation)} ${esc(loc("Rules.AntiSaturation"))}</label>`
      + `<label>${esc(loc("Rules.ExploreCache"))}${num("exploreCache", r.exploreCache, { min: 1, max: 21 })}</label>`
      + `<label>${esc(loc("Rules.HunterNoise"))}${num("hunterNoise", r.hunterNoise, { max: 5 })}</label>`
      + `</div></fieldset>`);
    // Salvaciones
    out.push(`<fieldset><legend>${esc(loc("Rules.Saves"))}</legend><div class="exp-rules-grid">`
      + Object.keys(r.saves).map(k => `<label>${esc(loc(`Rules.Save.${k}`))}${num(`saves.${k}`, r.saves[k], { max: 30 })}</label>`).join("") + `</div></fieldset>`);
    // Añadidos
    out.push(`<fieldset><legend>${esc(loc("Rules.Extras"))}</legend><div class="exp-rules-extras">`
      + Object.keys(r.extras).map(k => `<label class="exp-check">${chk(`extras.${k}`, r.extras[k])} ${esc(loc(`Rules.Extra.${k}`))}</label>`).join("")
      + `<label class="exp-wide">${esc(loc("Rules.AssistMode"))}<select name="marchAssistMode">${["total", "profMod", "legacy", "fixed"].map(m => `<option value="${m}"${(r.marchAssistMode ?? "total") === m ? " selected" : ""}>${esc(loc(`Rules.AssistModes.${m}`))}</option>`).join("")}</select></label>`
      + `</div></fieldset>`);
    // Picadora
    out.push(`<fieldset><legend>${esc(loc("Rules.Meatgrinder"))}</legend><div class="exp-rules-grid">`
      + ["dc", "saves", "target", "omu", "exploreCache"].map(k => `<label>${esc(loc(`Rules.Mg.${k}`))}${num(`meatgrinder.${k}`, r.meatgrinder[k], { min: 0, max: 21 })}</label>`).join("")
      + `</div></fieldset>`);
    out.push(`<footer class="exp-actions"><button type="submit" class="exp-btn exp-primary"><i class="fa-solid fa-floppy-disk"></i> ${esc(loc("Rules.SaveButton"))}</button></footer>`);
    return `<div class="exp-rules">${out.join("")}</div>`;
  }

  _replaceHTML(result, content) { const top = content.scrollTop; content.innerHTML = result; content.scrollTop = top; requestAnimationFrame(() => { content.scrollTop = top; }); }

  _onRender() {
    this.element?.querySelector("[data-meatgrinder]")?.addEventListener("change", async (ev) => { await this.toggleMeatgrinder(ev.currentTarget.checked); this.render(); });
  }
}

RulesApp.exportRules = function () {
  const payload = {
    preset: getSetting("preset"),
    meatgrinder: getSetting("meatgrinder"),
    rules: getSetting("rules") ?? {}
  };
  foundry.utils.saveDataToFile(JSON.stringify(payload, null, 2), "application/json", "expedicion-chult-rules.json");
  ui.notifications?.info(loc("Rules.ExportOk"));
};

RulesApp.importRules = async function () {
  const content = `<p>${esc(loc("Rules.ImportHint"))}</p>`
    + `<input type="file" accept=".json,application/json" style="margin-bottom:6px">`
    + `<textarea name="json" rows="8" style="width:100%;font-family:monospace"></textarea>`;
  let raw = null;
  try {
    raw = await foundry.applications.api.DialogV2.prompt({
      window: { title: loc("Rules.ImportTitle") },
      content,
      render: (ev, dialog) => {
        const root = dialog.element ?? dialog;
        const file = root.querySelector?.('input[type="file"]');
        const area = root.querySelector?.('textarea[name="json"]');
        file?.addEventListener("change", async () => {
          const f = file.files?.[0];
          if (f && area) area.value = await f.text();
        });
      },
      ok: {
        label: loc("Rules.Import"),
        callback: (ev, btn, dialog) => dialog.element?.querySelector?.('textarea[name="json"]')?.value ?? ""
      }
    });
  } catch { return false; }
  if (!raw || !String(raw).trim()) return false;
  try {
    const data = JSON.parse(String(raw));
    if (!data || typeof data !== "object") throw new Error("bad");
    if (data.preset === "journal" || data.preset === "official") await setSetting("preset", data.preset);
    if (typeof data.meatgrinder === "boolean") await setSetting("meatgrinder", data.meatgrinder);
    if (data.rules && typeof data.rules === "object") await setSetting("rules", data.rules);
    ui.notifications?.info(loc("Rules.ImportOk"));
    return true;
  } catch {
    ui.notifications?.error(loc("Rules.ImportBad"));
    return false;
  }
};

export function openRules() {
  if (!game.user.isGM) return ui.notifications.warn(loc("Errors.gmOnly"));
  return new RulesApp().render({ force: true });
}
