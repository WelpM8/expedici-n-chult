/**
 * «¿Qué hace cada actividad?»: un desplegable para los jugadores en las ventanas de la marcha y del campamento, con
 * la tirada y la CD de hoy, lo que se consigue y las notas que más se preguntan (cansancio, desventaja, comida fresca).
 */
import { loc } from "../constants.mjs";
import { ACTIVITIES, activityDC, availableActivities, campContext, canDo, marchAvailable } from "../camp.mjs";
import { members } from "../toa.mjs";
import { hgCare } from "../hg-bridge.mjs";
import { needsMaintenance } from "../feats.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const SKILL = { prf: "prf", athsur: "athSur", sur: "sur", med: "med", best: "prcInv", natsur: "natSur", natmed: "natMed" };

/**
 * @param {"march"|"camp"} where
 * @param {object} [ctx]  Contexto de hoy (campContext).
 * @returns {string} HTML de un <details class="exp-actguide">.
 */
export function activityGuideHTML(where, ctx = campContext()) {
  const rules = ctx.rules, extras = rules.extras ?? {};
  const cache = ctx.meatgrinder ? rules.meatgrinder.exploreCache : rules.exploreCache;
  const roll = (key, march = false) => {
    const a = ACTIVITIES[key], dc = activityDC(key, ctx);
    if (!a?.skill || !dc) return "—";
    const parts = [loc(`Skill.${SKILL[a.skill] ?? a.skill}`), `${(globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD"} ${dc.dc}`];
    if (march) parts.push(loc(ctx.travelled ? "Guide.Dis" : "Guide.NoDis"));
    else if (dc.disadvantage) parts.push(loc("Guide.Storm"));
    return parts.join(" · ");
  };
  const what = (key) => loc(`Guide.Act.${key === "nurse" && hgCare() ? "nurseHG" : key}`, { cache, bonus: ctx.meatgrinder ? ` + ${rules.meatgrinder.huntBonus}` : "" });
  const row = (icon, name, r, w) => `<tr><th><i class="${icon}"></i> ${esc(name)}</th><td>${esc(r)}</td><td>${esc(w)}</td></tr>`;
  const rows = [], notes = [];
  if (where === "march") {
    rows.push(row("fa-solid fa-compass", loc("Role.navigate"), loc("Skill.sur"), loc("Guide.Day.navigate")));
    if (extras.navHelp !== false) {
      const mode = rules.marchAssistMode ?? "total";
      rows.push(row("fa-solid fa-handshake-angle", loc("Role.help"), "—", loc(`Guide.Day.helpModes.${mode}`)));
    }
    if (extras.cartographer !== false) rows.push(row("fa-solid fa-map", loc("Role.map"), "—", loc("Guide.Day.map", { n: Math.abs(Number(rules.mods?.cartographer) || 0) })));
    rows.push(row("fa-solid fa-eye", loc("Role.watch"), "—", loc("Guide.Day.watch")));
    const acts = marchAvailable(ctx);
    for (const k of acts) rows.push(row(ACTIVITIES[k].icon, loc(`Role.${k}`), roll(k, true), what(k)));
    rows.push(row("fa-solid fa-person-walking", loc("Role.none"), "—", loc("Guide.Day.none")));
    if (acts.length) notes.push(loc("Guide.Note.unique"), loc("Guide.Note.tired"));
    else notes.push(loc(extras.marchForage === false ? "Guide.Note.noMarch" : "Guide.Note.fast"));
  } else {
    // Las de dote (cocinar), sólo si alguien del grupo puede hacerlas.
    const acts = availableActivities(ctx).filter(k => !ACTIVITIES[k].feat || members().some(a => canDo(a, k)));
    for (const k of acts) rows.push(row(ACTIVITIES[k].icon, loc(`Activity.${k}`), roll(k), what(k)));
    notes.push(loc("Guide.Note.tired"), loc("Guide.Note.watch"));
    if (members().some(needsMaintenance)) notes.push(loc("Guide.Note.maint"));
  }
  if (extras.freshFood !== false) notes.push(loc("Guide.Note.fresh"));
  return `<details class="exp-actguide"><summary><i class="fa-solid fa-circle-question"></i> ${esc(loc("Guide.Title"))}</summary>`
    + `<table class="exp-actguide-table"><thead><tr><th>${esc(loc("Guide.Col.what"))}</th><th>${esc(loc("Guide.Col.roll"))}</th><th>${esc(loc("Guide.Col.gets"))}</th></tr></thead>`
    + `<tbody>${rows.join("")}</tbody></table>`
    + `<ul class="exp-actguide-notes">${notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul></details>`;
}
