/**
 * Generador de encuentros con filtro (solo DM): sirve tanto para pruebas como para lanzar
 * encuentros adicionales en cualquier momento del viaje (incluso antes de empezar el día).
 */
import { encounterName } from "../encounter-names.mjs";
import { MODULE_ID, PHASE, ZONES, loc } from "../constants.mjs";
import { launchManualEncounter } from "../day.mjs";
import { tableEntries } from "../encounters.mjs";
import { getState } from "../state.mjs";
import { openCache } from "../tables.mjs";
import { xpBtn, xpChip, xpFoot, xpPlaque, xpSection } from "../ui.mjs";
import { currentZone } from "../zones.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

const FILTERS = Object.freeze([
  { id: "all", icon: "fa-solid fa-layer-group", label: "EncGen.FilterAll" },
  { id: "battle", icon: "fa-solid fa-swords", label: "EncGen.FilterBattle" },
  { id: "cache", icon: "fa-solid fa-box-open", label: "EncGen.FilterCache" },
  { id: "exploration", icon: "fa-solid fa-compass", label: "EncGen.FilterExploration" }
]);

export class EncounterGenApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-encounter-gen",
    classes: ["expedicion", "exp-encgen-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.EncGen.Title", icon: "fa-solid fa-dice-d20", resizable: true },
    position: { width: 520, height: "auto" },
    actions: {
      setFilter: function (_ev, target) {
        this._category = target.dataset.filter || "all";
        this._resultId = "";
        this.render();
      },
      launch: async function () {
        const s = getState();
        const pauseTrip = s.phase !== PHASE.IDLE && !!this._pauseTrip;
        try {
          const entry = await launchManualEncounter({
            zone: this._zone,
            threat: this._threat || null,
            slot: this._slot,
            category: this._category,
            resultId: this._resultId || null,
            pauseTrip,
            gmOnly: !!this._gmOnly
          });
          ui.notifications.info(loc("EncGen.Launched", { name: encounterName(entry?.draw?.name) }));
          Hooks.callAll(`${MODULE_ID}.refreshPanel`);
        } catch (err) {
          ui.notifications.error(err.message);
          console.error(`${MODULE_ID} |`, err);
        }
      },
      openCacheDirect: async function () {
        try {
          await openCache();
        } catch (err) {
          ui.notifications.error(err.message);
          console.error(`${MODULE_ID} |`, err);
        }
      }
    }
  };

  get title() { return game.i18n.localize("EXP.EncGen.Title"); }

  _syncDefaults() {
    if (this._initialized) return;
    const z = currentZone();
    const s = getState();
    this._zone = z?.zone && z.zone !== "ocean" ? z.zone : "jungle";
    this._threat = z?.threat ?? "";
    this._slot = s.phase === PHASE.NIGHT ? "night" : "morning";
    this._category = "all";
    this._resultId = "";
    this._pauseTrip = false;
    this._gmOnly = true;
    this._initialized = true;
  }

  async _renderHTML() {
    this._syncDefaults();
    const s = getState();
    const isIdle = s.phase === PHASE.IDLE;
    const { entries, modifier } = await tableEntries(this._zone, this._threat || null);

    const counts = {
      all: entries.length,
      battle: entries.filter(e => e.category === "battle").length,
      cache: entries.filter(e => e.category === "cache").length,
      exploration: entries.filter(e => e.category === "exploration").length
    };
    const filtered = this._category === "all"
      ? entries
      : entries.filter(e => e.category === this._category);

    const opt = (val, label, cur) => `<option value="${esc(val)}"${val === cur ? " selected" : ""}>${esc(label)}</option>`;

    const zoneOpts = ZONES.map(z => opt(z, loc(`Zone.${z}`), this._zone)).join("");
    const threatOpts = [
      opt("", loc("Threat.none"), this._threat),
      opt("lesser", loc("Threat.lesser"), this._threat),
      opt("greater", loc("Threat.greater"), this._threat)
    ].join("");
    const slotOpts = ["morning", "afternoon", "night"].map(sl => opt(sl, loc(`Enc.Slot.${sl}`), this._slot)).join("");

    const pills = FILTERS.map(f => {
      const on = f.id === this._category;
      return `<button type="button" class="xp-seg${on ? " is-on" : ""}" data-action="setFilter" data-filter="${f.id}" aria-pressed="${on}">`
        + `<i class="${f.icon}" inert></i><span>${esc(loc(f.label))}</span><span class="xp-count">${counts[f.id]}</span></button>`;
    }).join("");

    const entryOpts = [
      opt("", loc("EncGen.RandomEntry"), this._resultId),
      ...filtered.map(e => opt(e.id, `${e.range[0]}–${e.range[1]} · ${e.name}`, this._resultId))
    ].join("");

    const canLaunch = this._category === "cache" || filtered.length > 0;
    const notes = [];
    if (modifier) notes.push(`<div class="xp-note is-amber"><i class="fa-solid fa-arrow-up-right-dots" inert></i><span>${esc(loc("EncGen.ModHint", { n: modifier }))}</span></div>`);
    if (!filtered.length) notes.push(`<div class="xp-note"><i class="fa-solid fa-circle-info" inert></i><span>${esc(loc("EncGen.NoEntries"))}</span></div>`);
    const pauseRow = isIdle
      ? `<div class="xp-note"><i class="fa-solid fa-flask" inert></i><span>${esc(loc("EncGen.PauseHintIdle"))}</span></div>`
      : `<label class="xp-check"><input type="checkbox" name="pauseTrip"${this._pauseTrip ? " checked" : ""}> ${esc(loc("EncGen.PauseTrip"))}</label>`;

    const plaque = xpPlaque({ title: loc("EncGen.Title"),
      sub: [`<i class="fa-solid fa-location-dot" inert></i>${esc(loc(`Zone.${this._zone}`))}`, esc(loc(`Enc.Slot.${this._slot}`))],
      chips: this._threat ? xpChip({ icon: "fa-solid fa-skull", label: loc(`Threat.${this._threat}`), tone: this._threat === "greater" ? "coral" : "amber" }) : "" });
    const where = xpSection({ icon: "fa-solid fa-map-location-dot", title: loc("EncGen.Where"), body: `<div class="xp-fields">`
      + `<label class="xp-field">${esc(loc("EncGen.Zone"))}<select name="zone">${zoneOpts}</select></label>`
      + `<label class="xp-field">${esc(loc("EncGen.Threat"))}<select name="threat">${threatOpts}</select></label>`
      + `<label class="xp-field">${esc(loc("EncGen.Slot"))}<select name="slot">${slotOpts}</select></label></div>` });
    const what = xpSection({ icon: "fa-solid fa-dice-d20", title: loc("EncGen.What"), body:
      `<div class="xp-segs" role="group" aria-label="${esc(loc("EncGen.Filter"))}">${pills}</div>`
      + `<label class="xp-field is-wide">${esc(loc("EncGen.Entry"))}<select name="resultId"${filtered.length ? "" : " disabled"}>${entryOpts}</select></label>`
      + notes.join("") });
    const how = xpSection({ icon: "fa-solid fa-eye-slash", title: loc("EncGen.How"), body:
      `<div class="xp-checks"><label class="xp-check"><input type="checkbox" name="gmOnly"${this._gmOnly ? " checked" : ""}> ${esc(loc("EncGen.GmOnly"))}</label>${pauseRow}</div>` });
    const foot = xpFoot({ buttons: [
      xpBtn({ action: "openCacheDirect", icon: "fa-solid fa-box-open", label: loc("EncGen.OpenCache") }),
      xpBtn({ action: "launch", icon: "fa-solid fa-dice-d20", label: loc("EncGen.Launch"), primary: true, disabled: !canLaunch })
    ] });
    return `<div class="xp-frame exp-encgen">${plaque}<div class="xp-body">${where}${what}${how}</div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const top = content.scrollTop;
    content.innerHTML = result;
    content.scrollTop = top;
    requestAnimationFrame(() => { content.scrollTop = top; });
  }

  _onRender() {
    const el = this.element;
    if (!el) return;
    el.querySelector("select[name=zone]")?.addEventListener("change", (ev) => {
      this._zone = ev.currentTarget.value;
      this._resultId = "";
      this.render();
    });
    el.querySelector("select[name=threat]")?.addEventListener("change", (ev) => {
      this._threat = ev.currentTarget.value;
      this._resultId = "";
      this.render();
    });
    el.querySelector("select[name=slot]")?.addEventListener("change", (ev) => {
      this._slot = ev.currentTarget.value;
    });
    el.querySelector("select[name=resultId]")?.addEventListener("change", (ev) => {
      this._resultId = ev.currentTarget.value;
    });
    el.querySelector("input[name=gmOnly]")?.addEventListener("change", (ev) => {
      this._gmOnly = ev.currentTarget.checked;
    });
    el.querySelector("input[name=pauseTrip]")?.addEventListener("change", (ev) => {
      this._pauseTrip = ev.currentTarget.checked;
    });
  }
}

let app = null;

Hooks.on(`${MODULE_ID}.refreshPanel`, () => {
  if (app?.rendered) app.render();
});

/** Abre el generador de encuentros con filtro (solo DM). */
export async function openEncounterGen() {
  if (!game.user.isGM) return ui.notifications.warn(loc("Errors.gmOnly"));
  app ??= new EncounterGenApp();
  app._initialized = false;
  await app.render({ force: true });
  return app;
}
