/** Quién lleva las provisiones (1.88.0): la sección que comparten el Panel y la lista para salir de la ciudad. La cuenta, en `burden.mjs`. */
import { MODULE_ID, loc } from "../constants.mjs";
import { BURDEN_MODES, SHARES, burdenOn, setBurdenMode, setShare, sharePlan, worseWith } from "../burden.mjs";
import { getSetting } from "../settings.mjs";
import { xpSection } from "../ui.mjs";
import { party } from "../toa.mjs";
import { PANEL_SECTIONS } from "./panel.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const B = (key, data) => loc(`Burden.${key}`, data);
const lb = (n) => Math.round(n).toLocaleString(game.i18n?.lang);
const STATE = ["ok", "warn", "bad"], ICON = ["fa-solid fa-circle-check", "fa-solid fa-circle-exclamation", "fa-solid fa-triangle-exclamation"];
const pick = (attr, list, now, name, label) => `<select ${attr} aria-label="${esc(label)}">${list.map(v => `<option value="${v}"${v === now ? " selected" : ""}>${esc(name(v))}</option>`).join("")}</select>`;

/** `missing`: libras de lo que falta por comprar, para avisar de cómo quedarían. Un jugador cambia lo suyo; el DJ, todo. */
export function burdenHTML({ missing = 0 } = {}) {
  const gm = game.user.isGM, on = burdenOn();
  if (!party() || (!on && !gm)) return "";
  const mode = gm ? `<label class="xp-inline"><span>${esc(B("Mode"))}</span>${pick("data-burden-mode", BURDEN_MODES, getSetting("reserveWeight"), v => B(`Modes.${v}`), B("Mode"))}</label>` : "";
  if (!on) return xpSection({ icon: "fa-solid fa-weight-hanging", title: B("Title"), note: B("Off"), body: mode });
  const plan = sharePlan(), worse = missing > 0 ? worseWith(missing) : [];
  const haul = plan.haul.filter(h => h.lb > 0).map(h => `<li class="xc-row is-ok"><i class="fa-solid ${h.key === "canoes" ? "fa-sailboat" : h.key === "wagon" ? "fa-cart-flatbed" : "fa-hippo"}" inert></i><div><strong>${esc(h.name)}</strong><span>${esc(B("Haul", { n: lb(h.lb), max: lb(h.cap) }))}</span></div></li>`);
  const rows = plan.people.map(x => {
    const mine = gm || x.actor.testUserPermission?.(game.user, "OWNER") || x.actor.isOwner;
    return `<li class="xc-row is-${STATE[x.tier]}"><i class="${ICON[x.tier]}" inert></i><div><strong>${esc(x.actor.name)}</strong><span>${esc(B(x.lb > 0 ? "Carries" : "CarriesNone", { n: lb(x.lb), cur: lb(x.cur + x.lb), max: lb(x.max), pct: Math.round(x.pct * 100) }))}${x.tier && !x.animal ? ` <b>${esc(B(`Tier.${x.tier}`))}</b>` : ""}</span></div>`
      + (mine ? pick(`data-burden-share="${esc(x.actor.id)}"`, SHARES, x.w, v => B(`Share.${String(v).replace(".", "")}`), B("ShareOf", { name: x.actor.name })) : "") + `</li>`;
  });
  return xpSection({ icon: "fa-solid fa-weight-hanging", title: B("Title"), hint: B("Total", { n: lb(plan.total) }), cls: "xc-burden",
    body: (missing > 0 ? `<p class="xp-sub">${esc(B("After", { n: lb(plan.total + missing) }))}${worse.length ? ` ${esc(B("Worse", { who: worse.join(", ") }))}` : ""}</p>` : "") + `<ul class="xi-list">${haul.join("")}${rows.join("")}</ul>${mode}` });
}
/** Engancha los selectores. `done` repinta la ventana. */
export function wireBurden(el, done = () => {}) {
  const on = (sel, fn) => el?.querySelectorAll?.(sel).forEach(x => x.addEventListener("change", async () => { try { await fn(x); } catch (err) { ui.notifications.error(err.message); } done(); }));
  on("[data-burden-share]", x => setShare(x.dataset.burdenShare, x.value));
  on("[data-burden-mode]", x => setBurdenMode(x.value));
}
function burdenSection() { return `<div class="exp-city">${burdenHTML()}</div>`; }
burdenSection.panelTab = "supplies";
burdenSection.wire = (el) => wireBurden(el, () => Hooks.callAll(`${MODULE_ID}.refreshPanel`));
export function registerBurdenSection() { if (!PANEL_SECTIONS.includes(burdenSection)) PANEL_SECTIONS.push(burdenSection); }
