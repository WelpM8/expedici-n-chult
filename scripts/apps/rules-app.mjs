/**
 * Ventana «Reglas de la expedición»: CD por zona, clima, agua, encuentros, salvaciones, añadidos y picadora de carne.
 * Guarda solo lo que cambia respecto al preajuste.
 */
import { ZONES, loc } from "../constants.mjs";
import { JUNGLE_DISEASES, JUNGLE_KEYS } from "../data/diseases.mjs";
import { DEFAULT_RULES, OFFICIAL_PATCH } from "../data/rules.mjs";
import { getRules, getSetting, setSetting } from "../settings.mjs";
import { setToaMeatgrinder, toaMeatgrinder } from "../toa.mjs";
import { expDialog, xpBtn, xpChip, xpFoot, xpPlaque, xpSection } from "../ui.mjs";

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
    classes: ["expedicion", "exp-rules-app", "xp-app"],
    tag: "form",
    window: { title: "EXP.Rules.Title", icon: "fa-solid fa-scale-balanced", resizable: true },
    position: { width: 700, height: 740 },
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
      const ok = await expDialog("confirm", {
        title: loc("Rules.Meatgrinder"), icon: "fa-solid fa-skull", rejectClose: false,
        lead: loc(on ? "Rules.ToaMeatgrinderOn" : "Rules.ToaMeatgrinderOff")
      });
      if (ok) await setToaMeatgrinder(!!on);
    }
  }

  async _renderHTML() {
    const r = getRules();
    const mg = !!getSetting("meatgrinder");
    const grid = (inner) => `<div class="exp-rules-grid">${inner}</div>`;
    const field = (label, input) => `<label class="exp-rules-num"><span>${esc(label)}</span>${input}</label>`;
    const out = [];
    // Preajuste y picadora
    out.push(xpSection({ icon: "fa-solid fa-sliders", title: loc("Rules.Preset"), note: loc("Rules.Hint"), body:
      `<div class="exp-rules-top"><label class="xp-check"><input type="checkbox" data-meatgrinder${mg ? " checked" : ""}> <strong>${esc(loc("Rules.Meatgrinder"))}</strong></label>`
      + `<span class="xp-row-btns">`
      + xpBtn({ action: "journal", icon: "fa-solid fa-book", label: loc("Rules.Journal") })
      + xpBtn({ action: "official", icon: "fa-solid fa-scroll", label: loc("Rules.Official") })
      + `</span></div>` }));
    // Zonas
    const cols = ["nav", "forage", "hunt", "water"];
    const zoneRows = ZONES.filter(z => z !== "ocean").map(z => `<tr><th scope="row">${esc(loc(`Zone.${z}`))}</th>`
      + cols.map(k => `<td>${num(`zones.${z}.${k}`, r.zones[z][k], { max: 40 })}</td>`).join("") + `</tr>`).join("");
    out.push(xpSection({ icon: "fa-solid fa-map", title: loc("Rules.Zones"), body: `<table class="exp-rules-table"><thead><tr><th></th>`
      + cols.map(k => `<th scope="col">${esc(loc(`Rules.Col.${k}`))}</th>`).join("") + `</tr></thead><tbody>${zoneRows}</tbody></table>` }));
    // Modificadores
    out.push(xpSection({ icon: "fa-solid fa-plus-minus", title: loc("Rules.Mods"), body: grid(
      Object.keys(r.mods).map(k => field(loc(`Rules.Mod.${k}`), num(`mods.${k}`, r.mods[k], { min: -20, max: 20 }))).join("")) }));
    // Clima y agua
    out.push(xpSection({ icon: "fa-solid fa-cloud-sun-rain", title: loc("Rules.Weather"), body: grid(
      field(loc("Rules.Storm"), num("weather.storm", r.weather.storm))
      + field(loc("Rules.FogMin"), num("weather.fog.min", r.weather.fog.min, { min: 1, max: 21 }))
      + ["humid", "hot", "scorching"].map(t => field(loc("Rules.Water", { temp: loc(`Weather.Temp.${t}`).toLowerCase() }), num(`water.${t}`, r.water[t], { max: 20, step: 0.5 }))).join("")
      + field(loc("Rules.SeasonDryWater"), num("seasonDryWater", r.seasonDryWater, { max: 5, step: 0.5 }))
      + field(loc("Rules.Food"), num("food", r.food, { max: 10, step: 0.25 }))
      + field(loc("Rules.PerInch"), num("rain.perInch", r.rain.perInch, { max: 20 }))
      + field(loc("Rules.CatcherMax"), num("rain.max", r.rain.max, { max: 100 }))) }));
    // Encuentros
    out.push(xpSection({ icon: "fa-solid fa-paw", title: loc("Rules.Encounters"), body: grid(
      field(loc("Rules.Target"), num("encounters.target", r.encounters.target, { min: 1, max: 21 }))
      + field(loc("Rules.Omu"), num("encounters.omu", r.encounters.omu, { min: 1, max: 21 }))
      + field(loc("Rules.Repeat"), num("encounters.repeat", r.encounters.repeat, { min: 1, max: 21 }))
      + field(loc("Rules.ExploreCache"), num("exploreCache", r.exploreCache, { min: 1, max: 21 }))
      + field(loc("Rules.NoGuideEncounter"), num("noGuideEncounter", r.noGuideEncounter, { max: 5 }))
      + field(loc("Rules.HunterNoise"), num("hunterNoise", r.hunterNoise, { max: 5 }))
      + `<label class="xp-check">${chk("encounters.antiSaturation", r.encounters.antiSaturation)} ${esc(loc("Rules.AntiSaturation"))}</label>`) }));
    // Salvaciones
    out.push(xpSection({ icon: "fa-solid fa-shield-heart", title: loc("Rules.Saves"), body: grid(
      Object.keys(r.saves).filter(k => !JUNGLE_DISEASES[k]).map(k => field(loc(`Rules.Save.${k}`), num(`saves.${k}`, r.saves[k], { max: 30 }))).join("")) }));
    // Enfermedades: cada una con su interruptor (las tres del libro no lo tienen) y su CD.
    const sick = (k) => { const t = JUNGLE_DISEASES[k].toggle, tip = t ? ` data-tooltip="${esc(loc(`Rules.Extra.${t}`))}"` : "";
      return `<div class="exp-rules-num exp-rules-sick"${tip}><label class="xp-check">${t ? chk(`extras.${t}`, r.extras[t]) : `<i class="fa-solid fa-book" inert></i>`} <span>${esc(loc(`Save.${k}`))}</span></label>${num(`saves.${k}`, r.saves[k], { max: 30 }).replace("<input", `<input aria-label="${esc(`${loc(`Save.${k}`)}: ${loc("Card.Nav.DC")}`)}"`)}</div>`; };
    out.push(xpSection({ icon: "fa-solid fa-virus", title: loc("Rules.Diseases"), note: loc("Rules.DiseasesNote"), body: grid(JUNGLE_KEYS.map(sick).join("")) }));
    // Añadidos
    const diseaseToggles = new Set(JUNGLE_KEYS.map(k => JUNGLE_DISEASES[k].toggle));
    out.push(xpSection({ icon: "fa-solid fa-puzzle-piece", title: loc("Rules.Extras"), body: `<div class="exp-rules-extras">`
      + Object.keys(r.extras).filter(k => k in DEFAULT_RULES.extras && !diseaseToggles.has(k)).map(k => `<label class="xp-check">${chk(`extras.${k}`, r.extras[k])} ${esc(loc(`Rules.Extra.${k}`))}</label>`).join("")
      + `<label class="xp-field is-wide">${esc(loc("Rules.AssistMode"))}<select name="marchAssistMode">${["total", "profMod", "legacy", "fixed"].map(m => `<option value="${m}"${(r.marchAssistMode ?? "total") === m ? " selected" : ""}>${esc(loc(`Rules.AssistModes.${m}`))}</option>`).join("")}</select></label>`
      + `</div>` }));
    // Picadora
    out.push(xpSection({ icon: "fa-solid fa-skull", title: loc("Rules.Meatgrinder"), cls: mg ? "" : "is-dim", body: grid(
      ["dc", "saves", "diseases", "target", "omu", "exploreCache"].map(k => field(loc(`Rules.Mg.${k}`), num(`meatgrinder.${k}`, r.meatgrinder[k], { min: 0, max: 21 }))).join("")) }));

    const plaque = xpPlaque({ title: loc("Rules.Title"),
      sub: [esc(loc(`Settings.preset.${getSetting("preset") === "official" ? "official" : "journal"}`))],
      chips: mg ? xpChip({ icon: "fa-solid fa-skull", label: loc("Rules.Meatgrinder"), tone: "coral" }) : "",
      tools: xpBtn({ action: "exportRules", icon: "fa-solid fa-file-export", label: loc("Rules.Export") })
        + xpBtn({ action: "importRules", icon: "fa-solid fa-file-import", label: loc("Rules.Import") }) });
    const save = `<button type="submit" class="exp-btn xp-btn xp-primary"><i class="fa-solid fa-floppy-disk" inert></i><span>${esc(loc("Rules.SaveButton"))}</span></button>`;
    return `<div class="xp-frame exp-rules">${plaque}<div class="xp-body">${out.join("")}</div>${xpFoot({ buttons: [save] })}</div>`;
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
  const content = `<input type="file" accept=".json,application/json">`
    + `<textarea name="json" rows="8" class="xp-code" aria-label="${esc(loc("Rules.ImportTitle"))}"></textarea>`;
  let raw = null;
  try {
    raw = await expDialog("prompt", {
      title: loc("Rules.ImportTitle"), icon: "fa-solid fa-file-import", width: 520,
      lead: loc("Rules.ImportHint"), content,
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
