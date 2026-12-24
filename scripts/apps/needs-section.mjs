/**
 * Sección del panel «El grupo»: qué necesita cada miembro (comida, agua) y qué le protege (enfermedades,
 * cansancio, calor), con lo detectado en su hoja. Un clic cambia lo detectado; otro lo devuelve a automático.
 */
import { xpBtn, xpSection } from "../ui.mjs";
import { editCompany, standDown } from "../company.mjs";
import { MODULE_ID, loc } from "../constants.mjs";
import { NEED_KEYS, needsProfile, setNeedOverride } from "../needs.mjs";
import { members } from "../toa.mjs";
import { PANEL_SECTIONS } from "./panel.mjs";
import { pauseRestRecovery, restRecoveryClash, restoreRestRecovery } from "../provisions.mjs";
import { getSetting } from "../settings.mjs";
import { openHGClinic } from "../hg-bridge.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const ICONS = { food: "fa-drumstick-bite", water: "fa-droplet", diseaseImmune: "fa-shield-virus", exhaustionImmune: "fa-bed", heatAdapted: "fa-temperature-high", acts: "fa-person-hiking" };

function chip(actor, key, p) {
  const value = !!p[key];
  const why = (p.sources?.[key] ?? []).filter(Boolean);
  const state = loc(`Needs.${key}.${value ? "yes" : "no"}`);
  const tip = [state, p.overridden[key] ? loc("Needs.Manual") : why.length ? loc("Needs.Detected", { what: why.join(", ") }) : loc("Needs.Auto"), loc("Needs.Click")].join(" · ");
  return `<button type="button" class="exp-need ${value ? "on" : "off"}${p.overridden[key] ? " manual" : ""}" data-action="panelAction" data-key="need"`
    + ` data-need-actor="${actor.id}" data-need="${key}" data-tooltip="${esc(tip)}" aria-label="${esc(state)}"><i class="fa-solid ${ICONS[key]}"></i></button>`;
}

export function needsSection() {
  const list = members();
  if (!list.length) return "";
  const hgApi = game.modules?.get?.("heridas-graves")?.active ? game.modules.get("heridas-graves").api : null;
  const rows = list.map(a => {
    const p = needsProfile(a);
    const note = !p.food && !p.water ? `<small>${esc(loc("Needs.NoNeeds"))}</small>` : "";
    const wounds = hgApi?.getWounds?.(a) ?? [];
    let woundBtn = "";
    if (wounds.length) {
      const wList = wounds.map(w => w?.name || w?.label).filter(Boolean).join(", ");
      const tip = loc("Needs.WoundsTip", { n: wounds.length, list: wList || "—" });
      woundBtn = `<button type="button" class="exp-need exp-wound-badge" data-action="panelAction" data-key="hgClinic" data-need-actor="${a.id}" data-tooltip="${esc(tip)}" aria-label="${esc(tip)}"><i class="fa-solid fa-kit-medical"></i> ${wounds.length}</button>`;
    }
    const exh = Number(a.system?.attributes?.exhaustion) || 0;
    return `<div class="xp-tr exp-needs-row"><img src="${esc(a.img)}" alt=""><span class="xp-who"><strong>${esc(a.name)}</strong>${note || (exh ? `<small>${esc(loc("Hud.Exhaustion", { n: exh }))}</small>` : "")}</span><span class="xp-cell exp-needs-chips">${woundBtn}${NEED_KEYS.map(k => chip(a, k, p)).join("")}</span></div>`;
  }).join("");
  return xpSection({ icon: "fa-solid fa-users", title: loc("Needs.Title"), note: loc("Needs.Hint"),
    tools: xpBtn({ action: "panelAction", icon: "fa-solid fa-users-gear", label: loc("Company.Button"), tip: loc("Company.Edit"), data: { key: "company" } }),
    body: `<div class="xp-table exp-needs" style="--xp-cols: 44px minmax(120px, 1fr) minmax(200px, 2fr)">${rows}</div>` });
}
needsSection.panelTab = "party";

/** Aviso de Rest Recovery (si gasta comida y agua) o nota de que está en pausa. */
restRecoverySection.panelTab = "party";
export function restRecoverySection() {
  if (restRecoveryClash()) return `<div class="exp-warn exp-rr"><i class="fa-solid fa-triangle-exclamation"></i><div><strong>${esc(loc("Magic.RR.Title"))}</strong>`
    + `<p>${esc(loc("Magic.RR.Body"))}</p><button type="button" class="exp-btn exp-mini" data-action="panelAction" data-key="rrPause" data-tooltip="${esc(loc("Tip.rrPause"))}"><i class="fa-solid fa-pause"></i> ${esc(loc("Magic.RR.Pause"))}</button></div></div>`;
  if (getSetting("rrBackup")) return `<p class="exp-hint exp-rr"><i class="fa-solid fa-circle-pause"></i> ${esc(loc("Magic.RR.PausedNote"))} `
    + `<button type="button" class="exp-link" data-action="panelAction" data-key="rrRestore" data-tooltip="${esc(loc("Tip.rrRestore"))}">${esc(loc("Magic.RR.Restore"))}</button></p>`;
  return "";
}

export function registerNeedsSection() {
  if (!PANEL_SECTIONS.includes(restRecoverySection)) PANEL_SECTIONS.push(restRecoverySection);
  if (!PANEL_SECTIONS.includes(needsSection)) PANEL_SECTIONS.push(needsSection);
  Hooks.on(`${MODULE_ID}.panelAction`, async (key) => {
    if (key === "rrPause") await pauseRestRecovery();
    else if (key === "rrRestore") await restoreRestRecovery();
  });
  Hooks.on(`${MODULE_ID}.panelAction`, async (key, target) => {
    if (key === "hgClinic") {
      const actor = game.actors.get(target.dataset.needActor);
      if (actor) openHGClinic({ patient: actor, tab: "wounds" });
      return;
    }
    if (key === "company") return void await editCompany();
    if (key !== "need") return;
    const actor = game.actors.get(target.dataset.needActor);
    const need = target.dataset.need;
    if (!actor || !NEED_KEYS.includes(need)) return;
    const p = needsProfile(actor);
    await setNeedOverride(actor, need, p.overridden[need] ? null : !p[need]);
    if (need === "acts" && !needsProfile(actor).acts) await standDown(actor);
  });
}
