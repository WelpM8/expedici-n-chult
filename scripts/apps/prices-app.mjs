/**
 * La ventana de precios (1.86.0), solo para el DJ: lo del mostrador, el equipo de viaje, los platos, las pociones y los remedios. Cada cambio
 * se guarda al momento y vale para el mostrador, las tiendas de *Armería y Botica Ampliadas* y la ficha del objeto. La cuenta, en `prices.mjs`.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { baseCatalog } from "../aa-bridge.mjs";
import { GROUP_STEPS, PRICE_GROUPS, coinOf, groupFactor, groupOf, listCp, ownCp } from "../data/price-book.mjs";
import { loadPrices, resetGroup, setGroupFactor, setPrice, supplyRows } from "../prices.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { coins } from "../stay.mjs";
import { expDialog, xpBtn, xpChip, xpEmpty, xpFoot, xpGuide, xpIconBtn, xpPlaque } from "../ui.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const P = (key, data) => loc(`Prices.${key}`, data);
const ICONS = { supplies: "fa-solid fa-droplet", gear: "fa-solid fa-campground", meals: "fa-solid fa-utensils", potions: "fa-solid fa-flask", remedies: "fa-solid fa-mortar-pestle" };
/** Cómo se escribe en la casilla: desde 1 po, en oro aunque lleve decimales. */
const shown = (cp) => (cp >= 100 ? { value: cp / 100, denomination: "gp" } : coinOf(cp));
const IN_CP = { gp: 100, sp: 10, cp: 1 };

/** Los renglones de un grupo: `{ id, name, note, img, base }`, con `base` en cobre y lo del grupo ya aplicado. */
export function priceRows(group) {
  if (group === "supplies") return supplyRows();
  const es = String(game.i18n?.lang ?? "es").startsWith("es");
  return baseCatalog().filter(e => groupOf(e.id) === group).map(e => ({ id: e.id, name: es ? e.es : e.en, note: "", img: e.img, base: listCp(e.id, Math.round(e.cost * 100)) })).sort((a, b) => a.name.localeCompare(b.name));
}

export class PricesApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-prices", classes: ["expedicion", "exp-prices-app", "xp-app"], tag: "section",
    window: { title: "EXP.Prices.Title", icon: "fa-solid fa-tags", resizable: true }, position: { width: 640, height: 720 },
    actions: {
      priceTab: function (_ev, t) { this.group = t.dataset.group; this.query = ""; this.render(); },
      priceReset: function (_ev, t) { return this.#do(() => setPrice(t.dataset.id, null)); },
      priceResetAll: async function () {
        const name = P(`Group.${this.group}`);
        if (await expDialog("confirm", { title: P("ResetAll"), icon: "fa-solid fa-rotate-left", lead: P("ResetAsk", { what: name }) })) await this.#do(() => resetGroup(this.group));
      }
    }
  };
  group = "supplies";
  query = "";
  get title() { return P("Title"); }
  async #do(fn) { try { await fn(); } catch (err) { ui.notifications.error(err.message); } await this.render(); }

  async _renderHTML() {
    const g = this.group, rows = priceRows(g), f = groupFactor(g), hard = isMeatgrinder();
    const nav = `<nav class="xi-tabs" role="tablist">${Object.keys(PRICE_GROUPS).map(k => `<button type="button" role="tab" data-action="priceTab" data-group="${k}" aria-selected="${k === g}"><i class="${ICONS[k]}" inert></i><span>${esc(P(`Group.${k}`))}</span></button>`).join("")}</nav>`;
    const row = (r) => {
      const own = ownCp(r.id), { value, denomination } = shown(own ?? r.base);
      return `<li class="xq-row${own === null ? "" : " is-own"}" data-price-row="${esc(r.id)}" data-name="${esc(r.name.toLowerCase())}"><img src="${esc(r.img)}" alt=""><div><strong>${esc(r.name)}</strong><span>${esc(r.note)}${own === null ? "" : `${r.note ? ". " : ""}${esc(P("Was", { price: coins(r.base) }))}`}</span></div>`
        + `<label class="xq-price"><input type="number" min="0" step="any" value="${value}" data-price-n aria-label="${esc(P("Of", { what: r.name }))}"><select data-price-coin aria-label="${esc(P("Coin"))}">${Object.keys(IN_CP).map(d => `<option value="${d}"${d === denomination ? " selected" : ""}>${esc(P(`Coins.${d}`))}</option>`).join("")}</select></label>`
        + xpIconBtn({ action: "priceReset", icon: "fa-solid fa-rotate-left", tip: P("Reset"), data: { id: r.id }, disabled: own === null }) + `</li>`;
    };
    const all = `<div class="xi-pick xq-all"><label class="xp-inline"><span>${esc(P("Factor"))}</span><select data-price-factor>${GROUP_STEPS.map(n => `<option value="${n}"${n === f ? " selected" : ""}>×${n}</option>`).join("")}</select></label>`
      + (rows.length > 20 ? `<label class="xp-inline"><span>${esc(P("Search"))}</span><input type="search" value="${esc(this.query)}" data-price-search></label>` : "") + `</div>`;
    const list = rows.length ? `<ul class="xq-list">${rows.map(row).join("")}</ul>` : xpEmpty({ icon: "fa-solid fa-tags", text: P("None") });
    return `<div class="xp-frame exp-stay exp-prices">${xpPlaque({ title: P("Title"), sub: [esc(P("Sub"))], chips: hard ? xpChip({ icon: "fa-solid fa-skull", label: loc("Rules.Meatgrinder"), tone: "coral", tip: P(g === "supplies" ? "HardStock" : "HardGear") }) : "" })}${nav}`
      + `${xpGuide({ icon: "fa-solid fa-circle-info", text: P(`Hint.${g === "supplies" ? "supplies" : "rest"}`) })}<div class="xp-body">${all}${list}</div>`
      + `${xpFoot({ buttons: [xpBtn({ action: "priceResetAll", icon: "fa-solid fa-rotate-left", label: P("ResetAll"), disabled: f === 1 && !rows.some(r => ownCp(r.id) !== null) })] })}</div>`;
  }

  _replaceHTML(result, content) {
    const top = content.querySelector(".xp-body")?.scrollTop ?? 0, same = this._last === this.group;
    content.innerHTML = result; this._last = this.group;
    const b = content.querySelector(".xp-body"); if (same && b) b.scrollTop = top;
  }

  /** Guarda lo escrito en un renglón. No repinta la ventana: quien va de casilla en casilla con el tabulador perdería el sitio. */
  async #save(li) {
    const field = li.querySelector("[data-price-n]"), id = li.dataset.priceRow, base = priceRows(this.group).find(r => r.id === id)?.base, n = Number(field.value);
    if (field.value === "" || !Number.isFinite(n) || n < 0) return this.render();
    const cp = Math.round(n * IN_CP[li.querySelector("[data-price-coin]").value]);
    try { await setPrice(id, cp === base ? null : cp); } catch (err) { ui.notifications.error(err.message); return this.render(); }
    const own = ownCp(id) !== null, note = li.querySelector("div > span"), row = priceRows(this.group).find(r => r.id === id);
    li.classList.toggle("is-own", own); li.querySelector("button").disabled = !own;
    note.textContent = [row.note, own ? P("Was", { price: coins(row.base) }) : ""].filter(Boolean).join(". ");
    const all = this.element.querySelector("[data-action=priceResetAll]"); if (all && own) all.disabled = false;
  }

  _onRender() {
    const el = this.element, find = () => el.querySelectorAll("[data-price-row]").forEach(li => { li.hidden = !li.dataset.name.includes(this.query.trim().toLowerCase()); });
    el.querySelectorAll("[data-price-n], [data-price-coin]").forEach(x => x.addEventListener("change", () => this.#save(x.closest("[data-price-row]"))));
    el.querySelector("[data-price-factor]")?.addEventListener("change", (ev) => this.#do(() => setGroupFactor(this.group, ev.target.value)));
    el.querySelector("[data-price-search]")?.addEventListener("input", (ev) => { this.query = ev.target.value; find(); });
    if (this.query) find();
  }
}

let app = null;
/** Abre la ventana (solo el DJ). `group`: «supplies», «gear», «meals», «potions» o «remedies». */
export function openPrices(group = null) {
  if (!game.user.isGM) { ui.notifications.warn(loc("Errors.gmOnly")); return null; }
  app ??= new PricesApp();
  if (PRICE_GROUPS[group]) app.group = group;
  return app.render({ force: true });
}
/** Lee lo guardado al arrancar y lo vuelve a leer cuando cambia, en todas las pantallas. */
export function initPrices() {
  loadPrices();
  Hooks.on(`${MODULE_ID}.prices`, () => { loadPrices(); Hooks.callAll(`${MODULE_ID}.journeyChanged`); });
  Hooks.on(`${MODULE_ID}.panelAction`, (key) => { if (key === "prices") openPrices(); });
}
