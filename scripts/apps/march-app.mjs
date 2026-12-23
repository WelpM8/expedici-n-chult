/**
 * Ventana «Marcha de hoy»: cada jugador elige qué hace su personaje mientras caminan (como el campamento, pero de día).
 * Al empezar el día (`PHASE.TRAVEL`), quienes tengan una tarea de recolección pueden tirarla aquí mismo (y el DM por
 * ausentes/PNJs), y los lanzadores con «Potenciar característica» o «Pasar sin rastro» y las pociones de expedición
 * pueden usarse desde aquí.
 */
import { activityGuideHTML } from "./activity-guide.mjs";
import { MARCH_KEYS, campContext, gainsText, marchActivities, rollMarch, rollMarchAbsent } from "../camp.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { activePotions, potionSpec } from "../data/potions.mjs";
import { assistTargetOf, describeRole, isAssistRole, marchHelperFor, roleOf, roleOptionsHTML, watchers } from "../day.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { chooseRole } from "../march.mjs";
import { participates } from "../needs.mjs";
import { castEnhanceAbility, castTravelSpell, enhanceSourcesOf, potionItemsOf, travelSpellSourcesOf, useExpeditionPotion } from "../provisions.mjs";
import { getState } from "../state.mjs";
import { getDay, members, travelFlags } from "../toa.mjs";
import { currentZone } from "../zones.mjs";
import { xpBtn, xpChip, xpFoot, xpGuide, xpPlaque, xpSection } from "../ui.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

const run = (fn) => async function (event, target) {
  try { await fn.call(this, event, target); }
  catch (err) { ui.notifications.error(err.message); }
  finally { if (this.rendered) this.render(); }
};

export class MarchApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-march",
    classes: ["expedicion", "exp-march-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.March.Title", icon: "fa-solid fa-person-hiking", resizable: true },
    position: { width: 720, height: 620 },
    actions: {
      rollMarch: run((ev, t) => rollMarch(t.dataset.actor)),
      rollMarchAbsent: run(() => rollMarchAbsent()),
      castEnhance: run(function (ev, t) {
        const row = t.closest(".exp-magic-row");
        const slotSel = row?.querySelector("select[data-enhance-option]");
        const targetSel = row?.querySelector("select[data-enhance-target]");
        const [via, level] = String(slotSel?.value ?? "").split(":");
        const targetId = targetSel?.value;
        if (!targetId) throw new Error(loc("Errors.noActor"));
        return castEnhanceAbility(t.dataset.actor, targetId, { via: via || null, level: level ? Number(level) : null });
      }),
      castTravelSpell: run(function (ev, t) {
        const sel = t.closest(".exp-magic-row")?.querySelector("select[data-travel-option]");
        const [via, level] = String(sel?.value ?? "").split(":");
        return castTravelSpell(t.dataset.actor, t.dataset.key, { via: via || null, level: level ? Number(level) : null });
      }),
      usePotion: run((ev, t) => useExpeditionPotion(t.dataset.actor, t.dataset.item, "march"))
    }
  };

  get title() { return game.i18n.localize("EXP.March.Title"); }

  #resultChip(r) {
    const gains = gainsText(r);
    const head = r.total == null ? "" : `${r.total} / ${r.dc} · `;
    const helpTxt = r.help ? ` · +${r.help.total} (${r.help.name})` : "";
    const potTxt = r.potion ? ` · +${r.potion.total} (${loc(`Potion.${r.potion.key}.Short`)})` : "";
    return `<span class="xp-stamp ${r.success ? "is-ok" : "is-fail"}"><i class="fa-solid ${r.success ? "fa-check" : "fa-xmark"}" inert></i> ${esc(head)}${esc(gains || loc(r.success ? "Camp.Done" : "Camp.Failed"))}${esc(helpTxt)}${esc(potTxt)}</span>`;
  }

  #bonusChips(actor, role, s, ctx) {
    const chips = [];
    if (s.camp?.enhance?.[actor.id]) {
      chips.push(`<span class="exp-result exp-good" data-tooltip="${esc(loc("March.EnhanceActiveTip", { name: s.camp.enhance[actor.id].casterName }))}"><i class="fa-solid fa-wand-magic-sparkles"></i> ${esc(loc("Badge.Enhance"))}</span>`);
    }
    const helper = MARCH_KEYS.includes(role) ? marchHelperFor(role, s.plan, ctx.rules) : null;
    if (helper?.formula) {
      chips.push(`<span class="exp-result exp-good"><i class="fa-solid fa-hands-helping"></i> +${esc(helper.formula)} ${esc(helper.actor.name)}</span>`);
    }
    const pots = ctx.rules?.extras?.expeditionPotions !== false ? activePotions(s, actor.id) : {};
    const expSpec = potionSpec(pots.explorer?.key);
    if (expSpec) {
      chips.push(`<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${expSpec.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc(`Potion.${expSpec.key}.Short`))}</span>`);
    }
    const watchSpec = potionSpec(pots.watcher?.key);
    const accSpec = potionSpec(pots.acclimate?.key);
    if (accSpec) chips.push(`<span class="exp-chip exp-good" title="${esc(loc(`Potion.${accSpec.key}.Desc`))}"><i class="fa-solid fa-temperature-low" inert></i> ${esc(loc(`Potion.${accSpec.key}.Short`))}</span>`);
    if (watchSpec) {
      chips.push(`<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${watchSpec.key}.Desc`))}"><i class="fa-solid fa-eye"></i> ${esc(loc(`Potion.${watchSpec.key}.Short`))}</span>`);
    }
    return chips.join(" ");
  }

  #potionsHTML(s, ctx, gm, canUse) {
    if (ctx.rules.extras?.expeditionPotions === false) return "";
    const rows = [];
    for (const actor of members()) {
      if (!gm && !actor.isOwner) continue;
      for (const p of potionItemsOf(actor, ["explorer", "watcher", "acclimate"])) {
        const active = activePotions(s, actor.id)[p.spec.kind];
        const qty = Number(p.item.system?.quantity) || 1;
        let tail;
        if (active) tail = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(loc("Potion.Active"))}</span>`;
        else if (!canUse || !actor.isOwner) tail = `<span class="exp-muted">×${qty}</span>`;
        else tail = `<button type="button" class="exp-btn exp-mini" data-action="usePotion" data-actor="${actor.id}" data-item="${p.item.id}" data-tooltip="${esc(loc(`Potion.${p.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc("Potion.Drink"))} (×${qty})</button>`;
        rows.push(`<li class="exp-magic-row"><span class="exp-name">${esc(actor.name)}</span><span class="exp-magic-what"><strong>${esc(p.item.name)}</strong><small>${esc(loc(`Potion.${p.key}.Desc`))}</small></span><span class="exp-magic-cast">${tail}</span></li>`);
      }
    }
    if (!rows.length) return "";
    return xpSection({ icon: "fa-solid fa-flask", title: loc("Potion.Heading"), body: `<ul class="exp-magic-list">${rows.join("")}</ul>` });
  }

  #enhanceHTML(s, ctx, gm, canCast) {
    const showEnhance = ctx.rules.extras?.enhanceAbility !== false;
    const showTravel = ctx.rules.extras?.travelSpells !== false;
    if (!showEnhance && !showTravel) return "";
    const gatherers = marchActivities(s).filter(x => !s.camp?.march?.[x.actor.id] && !s.camp?.enhance?.[x.actor.id]);
    const label = (o) => o.via === "slot" ? loc("Magic.Level", { level: o.level }) : o.via === "pact" ? loc("Magic.Pact", { level: o.level })
      : o.via === "ritual" ? loc("Magic.Ritual") : o.via === "atwill" ? loc("Magic.AtWill") : loc("Magic.Innate");
    const rows = [];
    for (const actor of members()) {
      if (!gm && !actor.isOwner) continue;
      if (showEnhance) {
        for (const src of enhanceSourcesOf(actor)) {
          let tail;
          if (src.ready === false) tail = `<span class="exp-muted">${esc(loc("Magic.NotPrepared"))}</span>`;
          else if (!src.options.length) tail = `<span class="exp-muted">${esc(loc("Magic.NoSlot"))}</span>`;
          else if (!canCast || !actor.isOwner || !gatherers.length) tail = `<span class="exp-muted">${esc(gatherers.length ? "" : loc("March.EnhanceNoTargets"))}</span>`;
          else {
            const targetOpts = gatherers.map(g => `<option value="${g.actor.id}">${esc(g.actor.name)} (${esc(loc(`Role.${g.key}`))})</option>`).join("");
            const slotOpts = src.options.map(o => `<option value="${o.via}:${o.level}">${esc(label(o))}${o.left != null ? ` · ${esc(loc("Magic.Left", { n: o.left }))}` : ""}</option>`).join("");
            tail = `<select data-enhance-target>${targetOpts}</select><select data-enhance-option>${slotOpts}</select>`
              + `<button type="button" class="exp-btn exp-mini" data-action="castEnhance" data-actor="${actor.id}" data-tooltip="${esc(loc("Tip.castEnhance"))}"><i class="fa-solid fa-wand-magic-sparkles"></i> ${esc(loc("Magic.CastButton"))}</button>`;
          }
          rows.push(`<li class="exp-magic-row"><span class="exp-name">${esc(actor.name)}</span><span class="exp-magic-what"><strong>${esc(src.item.name)}</strong><small>${esc(loc("March.EnhanceEffect"))}</small></span><span class="exp-magic-cast">${tail}</span></li>`);
        }
      }
      if (showTravel) {
        for (const src of travelSpellSourcesOf(actor, "march")) {
          const active = s.camp?.marchStealth;
          let tail;
          if (active) tail = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(loc("Magic.ActiveBy", { name: active.actorName }))}</span>`;
          else if (src.ready === false) tail = `<span class="exp-muted">${esc(loc("Magic.NotPrepared"))}</span>`;
          else if (!src.options.length) tail = `<span class="exp-muted">${esc(loc("Magic.NoSlot"))}</span>`;
          else if (!canCast || !actor.isOwner) tail = "";
          else {
            const slotOpts = src.options.map(o => `<option value="${o.via}:${o.level}">${esc(label(o))}${o.left != null ? ` · ${esc(loc("Magic.Left", { n: o.left }))}` : ""}</option>`).join("");
            tail = `<select data-travel-option>${slotOpts}</select>`
              + `<button type="button" class="exp-btn exp-mini" data-action="castTravelSpell" data-actor="${actor.id}" data-key="${src.key}" data-tooltip="${esc(loc(`Magic.TravelEffect.${src.key}`))}"><i class="${src.src.icon}"></i> ${esc(loc("Magic.CastButton"))}</button>`;
          }
          rows.push(`<li class="exp-magic-row"><span class="exp-name">${esc(actor.name)}</span><span class="exp-magic-what"><strong>${esc(src.item.name)}</strong><small>${esc(loc(`Magic.TravelEffect.${src.key}`))}</small></span><span class="exp-magic-cast">${tail}</span></li>`);
        }
      }
    }
    if (!rows.length) return "";
    return xpSection({ icon: "fa-solid fa-wand-magic-sparkles", title: loc("March.EnhanceTitle"), body: `<ul class="exp-magic-list">${rows.join("")}</ul>` });
  }

  async _renderHTML() {
    const s = getState();
    const ctx = campContext(s);
    const gm = game.user.isGM;
    const lost = travelFlags().lost;
    const open = s.phase === PHASE.IDLE && !s.dawnStep;
    const rolling = s.phase === PHASE.TRAVEL;
    const zone = currentZone();
    const zoneTxt = zone ? (lost && !gm ? loc("Zone.unknown") : loc(`Zone.${zone.zone}`)) : "—";
    const mg = isMeatgrinder();
    const baseTarget = s.omu ? (mg ? ctx.rules.meatgrinder.omu : ctx.rules.encounters.omu) : (mg ? ctx.rules.meatgrinder.target : ctx.rules.encounters.target);
    const encTarget = baseTarget + (s.camp?.marchStealth ? 2 : 0);
    const chips = [];
    if (!s.inPlace && zone?.zone !== "ocean") {
      const wList = watchers(s.plan, s);
      const bestWatch = wList.length ? Math.max(...wList.map(w => w.passive)) : null;
      chips.push(xpChip({ icon: "fa-solid fa-paw", label: loc("Panel.EncounterOn", { n: encTarget }), tone: "amber" }));
      chips.push(xpChip({ icon: "fa-solid fa-eye", label: bestWatch != null ? loc("March.StatusWatch", { n: bestWatch }) : loc("March.StatusNoWatch"), tone: bestWatch != null ? "" : "coral" }));
      if (wList.some(w => w.noSurprise)) chips.push(xpChip({ icon: "fa-solid fa-shield-halved", label: loc("March.StatusNoSurprise"), tone: "jade" }));
    }
    if (s.camp?.marchStealth) chips.push(xpChip({ icon: "fa-solid fa-shoe-prints", label: loc("Magic.TravelActive.passWithoutTrace", { name: s.camp.marchStealth.actorName }), tone: "jade" }));
    const plaque = xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: loc("March.Title"),
      sub: [`<i class="fa-solid fa-location-dot" inert></i>${esc(zoneTxt)}`, `<i class="fa-solid fa-person-walking" inert></i>${esc(loc(`Pace.${s.plan.pace}`))} · ${esc(loc(`Means.${s.plan.means}`))}`], chips: chips.join("") });
    const guide = open ? xpGuide({ icon: "fa-solid fa-circle-info", text: loc(gm ? "March.GuideGM" : "March.GuidePlayer") })
      : rolling ? xpGuide({ icon: "fa-solid fa-dice-d20", text: loc(gm ? "March.GuideRollGM" : "March.GuideRollPlayer") })
      : xpGuide({ icon: "fa-solid fa-lock", text: loc("March.Locked") });

    const rows = members().map(actor => {
      const head = `<img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span>`;
      if (!participates(actor)) return `<div class="xp-tr is-out exp-march-row">${head}<span class="xp-sub">${esc(loc("Camp.Out"))}</span><span></span></div>`;
      const role = roleOf(actor, s.plan);
      const bonus = this.#bonusChips(actor, role, s, ctx);
      if (role === "navigate") return `<div class="xp-tr exp-march-row">${head}<span class="xp-cell"><strong><i class="fa-solid fa-compass" inert></i> ${esc(loc("Role.navigate"))}</strong></span><span class="xp-cell"><small class="xp-sub">${esc(loc("March.NavHint"))}</small>${bonus}</span></div>`;
      const editable = open && (gm || actor.isOwner);
      const roleText = isAssistRole(role) ? loc("Role.assist", { what: loc(`Role.${assistTargetOf(role)}`) }) : loc(`Role.${role}`);
      const what = editable
        ? `<select data-march-role="${actor.id}">${roleOptionsHTML(actor, s.plan, role, s)}</select>`
        : `<span class="exp-activity">${esc(roleText)}</span>`;
      let tail = `<small class="xp-sub">${esc(describeRole(actor, role, s))}</small>${bonus}`;
      if (rolling && MARCH_KEYS.includes(role)) {
        const res = s.camp?.march?.[actor.id];
        if (res) tail = `${this.#resultChip(res)}${bonus}`;
        else if (actor.isOwner && (!gm || !actor.hasPlayerOwner)) {
          tail = `<small class="xp-sub">${esc(describeRole(actor, role, s))}</small>${bonus}${xpBtn({ action: "rollMarch", icon: "fa-solid fa-dice-d20", label: loc("Camp.Roll"), tip: loc("Tip.rollMarch"), data: { actor: actor.id }, primary: true })}`;
        }
      }
      const done = s.camp?.march?.[actor.id];
      return `<div class="xp-tr exp-march-row${done ? " is-done" : ""}">${head}<span class="xp-cell">${what}</span><span class="xp-cell exp-march-tail">${tail}</span></div>`;
    });
    const table = `<div class="xp-table" style="--xp-cols: 44px minmax(110px, 1fr) minmax(170px, 1.3fr) minmax(170px, 1.6fr)">`
      + `<div class="xp-thead"><span></span><span>${esc(loc("Camp.ColMember"))}</span><span>${esc(loc("March.ColRole"))}</span><span>${esc(loc("Camp.ColResult"))}</span></div>${rows.join("")}</div>`;

    const body = [
      xpSection({ icon: "fa-solid fa-people-group", title: loc("March.SecParty"), note: loc("March.Footer"), body: table }),
      this.#potionsHTML(s, ctx, gm, open || s.phase === PHASE.TRAVEL),
      this.#enhanceHTML(s, ctx, gm, open || s.phase === PHASE.TRAVEL),
      activityGuideHTML("march", ctx)
    ].join("");

    const buttons = [];
    if (gm && rolling && marchActivities(s).some(x => !s.camp?.march?.[x.actor.id])) {
      buttons.push(xpBtn({ action: "rollMarchAbsent", icon: "fa-solid fa-user-slash", label: loc("Camp.RollAbsent"), tip: loc("Tip.rollMarchAbsent"), primary: true }));
    }
    return `<div class="xp-frame exp-camp exp-march">${plaque}${guide}<div class="xp-body">${body}</div>${buttons.length ? xpFoot({ buttons }) : ""}</div>`;
  }

  _replaceHTML(result, content) {
    const scroller = () => content.querySelector(".xp-body") ?? content;
    const top = scroller().scrollTop;
    content.innerHTML = result;
    scroller().scrollTop = top;
    requestAnimationFrame(() => { scroller().scrollTop = top; });
  }

  _onRender() {
    this.element?.querySelectorAll("[data-march-role]").forEach(sel => sel.addEventListener("change", async () => {
      try { await chooseRole(sel.dataset.marchRole, sel.value); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
  }
}

let app = null;
/** Abre la ventana «Marcha de hoy». */
export function openMarch() {
  app ??= new MarchApp();
  return app.render({ force: true });
}
/** Abre o cierra la ventana «Marcha de hoy». */
export function toggleMarch() {
  if (app?.rendered) return app.close();
  return openMarch();
}
export function refreshMarch() { if (app?.rendered) app.render(); }
export { MODULE_ID };
