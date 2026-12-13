/**
 * Ventana de campamento: cada jugador elige y tira lo de su personaje; el DM ve todo y resuelve.
 */
import { maintainerOf, maintainers, needsMaintenance, purseCp, setMaintainer, wearOf } from "../feats.mjs";
import { activityGuideHTML } from "./activity-guide.mjs";
import { getRules } from "../settings.mjs";
import { participates } from "../needs.mjs";
import { needsFor } from "../supplies.mjs";
import { incenseCampHTML, setIncense } from "../repellent.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { activePotions, potionSpec } from "../data/potions.mjs";
import { ACTIVITIES, activityDC, availableActivities, REMEDY_BREW, brewLabel, brewOptionsFor, brewTargetOf, brewTierOf, campContext, activitiesFor, activityLabel, campGains, disadvantageReasons, gainsText, herbQty, hgActive, marchActivities, openSickClinic, marchGains, partyWoundSummary, rollForAbsent, rollMarch, rollMine, setBrewTarget, setChoice, setWatch } from "../camp.mjs";
import { marchAssistKeyOf } from "../day.mjs";
import { hgCare } from "../hg-bridge.mjs";
import { sickMembers } from "../diseases.mjs";
import { getState } from "../state.mjs";
import { SOURCES, castProvision, castTravelSpell, potionItemsOf, sourcesOf, travelSpellSourcesOf, useExpeditionPotion } from "../provisions.mjs";
import { getDay, members, travelFlags } from "../toa.mjs";
import { weatherLabel } from "../weather.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** Opciones de «Preparar pociones»: pociones y, si los hay, remedios en su propio grupo. */
function brewSelectOptions(keys, selected) {
  const opt = (k) => `<option value="${k}"${k === selected ? " selected" : ""}>${esc(brewLabel(k))}</option>`;
  const potions = keys.filter(k => !k.startsWith(REMEDY_BREW));
  const remedies = keys.filter(k => k.startsWith(REMEDY_BREW));
  if (!remedies.length) return potions.map(opt).join("");
  return `<optgroup label="${esc(loc("Camp.BrewPotions"))}">${potions.map(opt).join("")}</optgroup>`
    + `<optgroup label="${esc(loc("Camp.BrewRemedies"))}">${remedies.map(opt).join("")}</optgroup>`;
}
const SKILL = { sur: "sur", best: "prcInv", med: "med", natmed: "natMed" };

const run = (fn) => async function (event, target) {
  try { await fn.call(this, event, target); }
  catch (err) { ui.notifications.error(err.message); }
  finally { if (this.rendered) this.render(); }
};

export class CampApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-camp",
    classes: ["expedicion", "exp-camp-app"],
    tag: "section",
    window: { title: "EXP.Camp.Title", icon: "fa-solid fa-campground", resizable: true },
    position: { width: 560, height: "auto" },
    actions: {
      roll: run((ev, t) => rollMine(t.dataset.actor)),
      rollMarch: run((ev, t) => rollMarch(t.dataset.actor)),
      rollAbsent: run(() => rollForAbsent()),
      resolve: run(() => Hooks.callAll(`${MODULE_ID}.panelAction`, "resolveCamp")),
      clinic: run((ev, t) => {
        const healer = game.actors.get(t.dataset.actor);
        if (t.dataset.tab === "afflictions") return openSickClinic(healer);
        const { firstPatient } = partyWoundSummary();
        return game.modules.get("heridas-graves")?.api?.openClinic?.(firstPatient ? { healer, patient: firstPatient, tab: "wounds" } : { healer });
      }),
      castMagic: run(function (ev, t) {
        const sel = t.closest(".exp-magic-row")?.querySelector("select[data-magic-option]");
        const [via, level] = String(sel?.value ?? "").split(":");
        return castProvision(t.dataset.actor, t.dataset.key, { via: via || null, level: level ? Number(level) : null });
      }),
      castTravelSpell: run(function (ev, t) {
        const sel = t.closest(".exp-magic-row")?.querySelector("select[data-travel-option]");
        const [via, level] = String(sel?.value ?? "").split(":");
        return castTravelSpell(t.dataset.actor, t.dataset.key, { via: via || null, level: level ? Number(level) : null });
      }),
      usePotion: run((ev, t) => useExpeditionPotion(t.dataset.actor, t.dataset.item, "camp"))
    }
  };

  get title() { return game.i18n.localize("EXP.Camp.Title"); }

  async _renderHTML() {
    const s = getState();
    const ctx = campContext();
    const gm = game.user.isGM;
    const lost = travelFlags().lost;
    const open = s.phase === PHASE.CAMP;
    const acts = availableActivities(ctx);
    const march = new Map(marchActivities(s).map(x => [x.actor.id, x.key]));
    // Cada uno ve las de hoy; «Bayas del bien», sólo quien puede lanzarlo (y la que ya eligió, aunque ya no pueda).
    const actsFor = (actor) => { const own = activitiesFor(actor, acts), key = s.camp.choices[actor.id]; return key && !own.includes(key) ? [...own, key] : own; };
    const out = [];
    out.push(`<header class="exp-camp-head"><i class="fa-solid fa-fire"></i><div><h2>${esc(loc("Camp.Heading", { day: getDay() }))}</h2>`
      + `<p>${esc(lost && !gm ? loc("Zone.unknown") : loc(`Zone.${ctx.zone}`))} · ${esc(weatherLabel(s.weather))}</p></div></header>`);
    if (!open) out.push(`<p class="exp-warn">${esc(loc(s.camp.resolved ? "Camp.Resolved" : "Camp.Closed"))}</p>`);
    else out.push(`<div class="exp-guide"><i class="fa-solid fa-circle-info"></i><span>${esc(loc(gm ? "Guide.campGM" : "Guide.campPlayer"))}</span></div>`);
    const mg = marchGains(s);
    if (mg.rolled > 0) out.push(`<p class="exp-camp-gains"><i class="fa-solid fa-person-hiking"></i> ${esc(loc("Camp.MarchSummary", { food: mg.food, water: mg.water, raw: mg.raw }))}${mg.caches ? ` · <strong>${esc(loc("Camp.CacheFound"))}</strong>` : ""}</p>`);

    const rows = members().map(actor => {
      if (!participates(actor)) return `<div class="exp-camp-row exp-camp-out"><img src="${esc(actor.img)}" alt=""><span class="exp-name">${esc(actor.name)}</span>`
        + `<span class="exp-muted" data-tooltip="${esc(loc("Camp.OutHint"))}">${esc(loc("Camp.Out"))}</span></div>` + this.#maintHTML(actor, s, open, gm);
      const key = s.camp.choices[actor.id] ?? "";
      const result = s.camp.results[actor.id];
      const canEdit = open && (gm || actor.isOwner) && !result;
      const shift = s.camp.watches.findIndex(w => w.includes(actor.id));
      const sel = canEdit
        ? `<select data-choice="${actor.id}"><option value="">${esc(loc("Camp.Choose"))}</option>${actsFor(actor).map(k => `<option value="${k}"${k === key ? " selected" : ""}>${esc(activityLabel(actor, k))}</option>`).join("")}</select>`
        : `<span class="exp-activity">${key ? `<i class="${ACTIVITIES[key].icon}"></i> ${esc(activityLabel(actor, key))}` : `<span class="exp-muted">${esc(loc("Camp.NoChoice"))}</span>`}</span>`;
      const brewTarget = key === "brew" ? brewTargetOf(actor.id, s, actor, ctx) : null;
      const brewTier = brewTierOf(brewTarget);
      const dc = key ? activityDC(key, { ...ctx, brewTier }) : null;
      const pots = ctx.rules?.extras?.expeditionPotions !== false ? activePotions(s, actor.id) : {};
      const restSpec = potionSpec(pots.restorative?.key);
      const watchSpec = potionSpec(pots.watcher?.key);
      const expSpec = potionSpec(pots.explorer?.key);
      const assistTired = ctx.rules?.extras?.marchAssistTires !== false && !!marchAssistKeyOf(s, actor.id);
      const why = dc ? disadvantageReasons(actor, { storm: !!dc.disadvantage, tired: (march.has(actor.id) || assistTired) && !restSpec?.clearTired }) : [];
      const dcLabel = dc ? `${loc(`Skill.${SKILL[ACTIVITIES[key].skill] ?? "sur"}`)} CD ${dc.dc}${why.length ? ` · ${loc("Why.Short", { why: why.join(", ") })}` : ""}` : (key ? loc("Camp.NoRoll") : "");
      const brewOpts = key === "brew" ? brewOptionsFor(actor, ctx) : [];
      const brewSel = key === "brew" && canEdit
        ? ` <select data-brew="${actor.id}">${brewSelectOptions(brewOpts, brewTarget)}</select>`
        : "";
      const brewHerbs = key === "brew"
        ? (brewTier === 2
          ? `<span class="exp-result exp-good" data-tooltip="${esc(loc("Camp.BrewTier2Hint"))}"><i class="fa-solid fa-mortar-pestle"></i> ${esc(loc("Camp.BrewTier2"))}</span>`
          : (herbQty(actor) >= 1 ? `<span class="exp-result exp-good" data-tooltip="${esc(loc("Camp.BrewHerbsHint"))}"><i class="fa-solid fa-leaf"></i> ${esc(loc("Camp.BrewHerbs"))}</span>` : ""))
        : "";
      const tendChip = key === "tend" && hgActive()
        ? (() => {
            const { total } = partyWoundSummary();
            return total > 0
              ? `<span class="exp-result exp-bad" data-tooltip="${esc(loc("Camp.WoundsHint"))}"><i class="fa-solid fa-kit-medical"></i> ${esc(loc(total === 1 ? "Camp.WoundsOne" : "Camp.WoundsMany", { n: total }))}</span>`
              : `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(loc("Camp.WoundsNone"))}</span>`;
          })()
        : "";
      const sickN = key === "nurse" && hgCare() ? sickMembers().length : 0;
      const sickChip = sickN
        ? `<span class="exp-result exp-bad" data-tooltip="${esc(loc("Camp.SickHint"))}"><i class="fa-solid fa-virus"></i> ${esc(loc(sickN === 1 ? "Camp.SickOne" : "Camp.SickMany", { n: sickN }))}</span>`
        : "";
      const potChips = [
        restSpec ? `<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${restSpec.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc(`Potion.${restSpec.key}.Short`))}</span>` : "",
        watchSpec ? `<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${watchSpec.key}.Desc`))}"><i class="fa-solid fa-eye"></i> ${esc(loc(`Potion.${watchSpec.key}.Short`))}</span>` : "",
        expSpec?.tier >= 3 ? `<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${expSpec.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc(`Potion.${expSpec.key}.Short`))}</span>` : "",
        brewHerbs,
        tendChip,
        sickChip
      ].filter(Boolean).join(" ");
      let tail = "";
      if (result) tail = this.#resultChip(result);
      else if (open && key && actor.isOwner && (!gm || !actor.hasPlayerOwner)) tail = `<button type="button" class="exp-btn" data-action="roll" data-actor="${actor.id}" data-tooltip="${esc(loc("Tip.roll"))}"><i class="fa-solid ${dc ? "fa-dice-d20" : "fa-check"}"></i> ${esc(loc(dc ? "Camp.Roll" : "Camp.Confirm"))}</button>`;
      if (key === "tend" && actor.isOwner) tail += `<button type="button" class="exp-icon" data-action="clinic" data-actor="${actor.id}" data-tooltip="${esc(loc("Camp.Clinic"))}"><i class="fa-solid fa-kit-medical"></i></button>`;
      if (key === "nurse" && hgCare() && actor.isOwner) tail += `<button type="button" class="exp-icon" data-action="clinic" data-tab="afflictions" data-actor="${actor.id}" data-tooltip="${esc(loc("Camp.Sickroom"))}"><i class="fa-solid fa-user-nurse"></i></button>`;
      const watch = canEdit || (open && (gm || actor.isOwner))
        ? `<select data-watch="${actor.id}" class="exp-watch">${["", "0", "1", "2"].map(v => `<option value="${v}"${String(shift) === v || (v === "" && shift < 0) ? " selected" : ""}>${esc(v === "" ? loc("Camp.NoWatch") : loc("Camp.Shift", { n: Number(v) + 1 }))}</option>`).join("")}</select>`
        : (shift >= 0 ? `<span class="exp-muted">${esc(loc("Camp.Shift", { n: shift + 1 }))}</span>` : "");
      return `<div class="exp-camp-row${result ? " done" : ""}"><img src="${esc(actor.img)}" alt=""><span class="exp-name">${esc(actor.name)}</span>`
        + `<div class="exp-camp-act">${sel}${brewSel}<small class="exp-muted">${esc(dcLabel)}</small>${potChips ? ` <span class="exp-camp-chips">${potChips}</span>` : ""}</div><div class="exp-camp-res">${tail}</div><div class="exp-camp-watch">${watch}</div></div>`
        + (march.has(actor.id) ? this.#marchHTML(actor, march.get(actor.id), s, ctx, open) : "")
        + this.#maintHTML(actor, s, open, gm);
    });
    out.push(`<div class="exp-camp-rows">${rows.join("")}</div>`);
    out.push(activityGuideHTML("camp", ctx));

    const shifts = s.camp.watches.map((w, i) => `${loc("Camp.Shift", { n: i + 1 })}: ${w.map(id => game.actors.get(id)?.name).filter(Boolean).join(", ") || "—"}`);
    out.push(`<p class="exp-camp-watches"><i class="fa-solid fa-eye"></i> ${esc(shifts.join(" · "))}</p>`);
    if (open) {
      const emptyShifts = s.camp.watches.map((w, i) => (w.length ? null : i + 1)).filter(Boolean);
      if (emptyShifts.length) out.push(`<p class="exp-warn"><i class="fa-solid fa-eye-slash"></i> ${esc(loc("Camp.WatchEmptyWarn", { shifts: emptyShifts.join(", ") }))}</p>`);
    }
    out.push(incenseCampHTML(s, { gm, open }));
    out.push(this.#potionsHTML(s, ctx, open, gm));
    out.push(this.#magicHTML(s, open, gm, ctx));
    const g = campGains(s);
    const mw = (s.camp.magic ?? []).reduce((n, m) => n + (Number(m.water) || 0), 0), mf = (s.camp.magic ?? []).reduce((n, m) => n + (Number(m.food) || 0), 0);
    const magicNote = mw || mf ? ` · <span class="exp-magic-note"><i class="fa-solid fa-wand-sparkles"></i> ${esc([mw ? loc("Camp.Water", { n: mw }) : "", mf ? loc("Magic.Days", { n: mf }) : ""].filter(Boolean).join(" · "))}</span>` : "";
    out.push(`<p class="exp-camp-gains"><i class="fa-solid fa-basket-shopping"></i> ${esc(loc("Camp.Gains", { food: g.food, water: g.water, raw: g.raw }))}${magicNote}${g.caches ? ` · <strong>${esc(loc("Camp.CacheFound"))}</strong>` : ""}</p>`);
    if (ctx.rules?.extras?.freshFood !== false && g.food > 0) {
      const totalFoodNeed = members().reduce((sum, a) => sum + (needsFor(a, s.weather ?? {}, ctx.rules)?.food ?? 0), 0);
      const surplus = Math.round((g.food - totalFoodNeed) * 100) / 100;
      if (surplus > 0) out.push(`<p class="exp-warn"><i class="fa-solid fa-drumstick-bite"></i> ${esc(loc("Camp.FreshWarn", { surplus, total: g.food }))}</p>`);
    }
    if (gm && open) out.push(`<div class="exp-actions"><button type="button" class="exp-btn" data-action="rollAbsent" data-tooltip="${esc(loc("Tip.rollAbsent"))}"><i class="fa-solid fa-user-slash"></i> ${esc(loc("Camp.RollAbsent"))}</button>`
      + `<button type="button" class="exp-btn exp-primary" data-action="resolve" data-tooltip="${esc(loc("Tip.resolveCamp"))}"><i class="fa-solid fa-fire"></i> ${esc(loc("Panel.ResolveCamp"))}</button></div>`);
    return `<div class="exp-camp">${out.join("")}</div>`;
  }

  #potionsHTML(s, ctx, open, gm) {
    if (ctx.rules.extras?.expeditionPotions === false) return "";
    const rows = [];
    for (const actor of members()) {
      if (!gm && !actor.isOwner) continue;
      for (const p of potionItemsOf(actor, ["watcher", "restorative"])) {
        const active = activePotions(s, actor.id)[p.spec.kind];
        const qty = Number(p.item.system?.quantity) || 1;
        let tail;
        if (active) tail = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(loc("Potion.Active"))}</span>`;
        else if (!open || !actor.isOwner) tail = `<span class="exp-muted">×${qty}</span>`;
        else tail = `<button type="button" class="exp-btn exp-mini" data-action="usePotion" data-actor="${actor.id}" data-item="${p.item.id}" data-tooltip="${esc(loc(`Potion.${p.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc("Potion.Drink"))} (×${qty})</button>`;
        rows.push(`<li class="exp-magic-row"><span class="exp-name">${esc(actor.name)}</span><span class="exp-magic-what"><strong>${esc(p.item.name)}</strong><small>${esc(loc(`Potion.${p.key}.Desc`))}</small></span><span class="exp-magic-cast">${tail}</span></li>`);
      }
    }
    if (!rows.length) return "";
    return `<fieldset class="exp-plan exp-magic"><legend><i class="fa-solid fa-flask"></i> ${esc(loc("Potion.Heading"))}</legend><ul class="exp-magic-list">${rows.join("")}</ul></fieldset>`;
  }

  #magicHTML(s, open, gm, ctx) {
    const label = (o) => o.via === "slot" ? loc("Magic.Level", { level: o.level }) : o.via === "pact" ? loc("Magic.Pact", { level: o.level })
      : o.via === "ritual" ? loc("Magic.Ritual") : o.via === "atwill" ? loc("Magic.AtWill") : loc("Magic.Innate");
    const rows = [];
    for (const actor of members()) {
      if (!gm && !actor.isOwner) continue;
      for (const src of sourcesOf(actor)) {
        const effect = loc(`Magic.Effect.${src.key}`);
        let tail;
        if (src.src.kind === "item") tail = `<span class="exp-muted">${esc(loc("Magic.Always"))}</span>`;
        else if (src.key === "goodberry" && getRules().extras?.altGoodberry !== false) tail = `<span class="exp-muted"><i class="fa-solid fa-seedling"></i> ${esc(loc("Berry.ViaActivity"))}</span>`;
        else if (src.ready === false) tail = `<span class="exp-muted exp-unprepared" data-tooltip="${esc(loc("Magic.NotPreparedHint"))}"><i class="fa-solid fa-book"></i> ${esc(loc("Magic.NotPrepared"))}</span>`;
        else if (!src.options.length) tail = `<span class="exp-muted">${esc(loc("Magic.NoSlot"))}</span>`;
        else if (!open || !actor.isOwner) tail = "";
        else tail = `<select data-magic-option>${src.options.map(o => `<option value="${o.via}:${o.level}">${esc(label(o))}${o.left != null ? ` · ${esc(loc("Magic.Left", { n: o.left }))}` : ""}</option>`).join("")}</select>`
          + `<button type="button" class="exp-btn exp-mini" data-action="castMagic" data-actor="${actor.id}" data-key="${src.key}" data-tooltip="${esc(loc("Tip.castMagic"))}"><i class="${SOURCES[src.key].icon}"></i> ${esc(loc("Magic.CastButton"))}</button>`;
        rows.push(`<li class="exp-magic-row"><span class="exp-name">${esc(actor.name)}</span><span class="exp-magic-what"><strong>${esc(src.item.name)}</strong><small>${esc(effect)}</small></span><span class="exp-magic-cast">${tail}</span></li>`);
      }
      if (ctx?.rules?.extras?.travelSpells !== false) {
        for (const src of travelSpellSourcesOf(actor, "camp")) {
          const active = s.camp?.campWard?.[src.key];
          let tail;
          if (active) tail = `<span class="exp-result exp-good"><i class="fa-solid fa-check"></i> ${esc(loc("Magic.ActiveBy", { name: active.actorName }))}</span>`;
          else if (src.ready === false) tail = `<span class="exp-muted exp-unprepared" data-tooltip="${esc(loc("Magic.NotPreparedHint"))}"><i class="fa-solid fa-book"></i> ${esc(loc("Magic.NotPrepared"))}</span>`;
          else if (!src.options.length) tail = `<span class="exp-muted">${esc(loc("Magic.NoSlot"))}</span>`;
          else if (!open || !actor.isOwner) tail = "";
          else tail = `<select data-travel-option>${src.options.map(o => `<option value="${o.via}:${o.level}">${esc(label(o))}${o.left != null ? ` · ${esc(loc("Magic.Left", { n: o.left }))}` : ""}</option>`).join("")}</select>`
            + `<button type="button" class="exp-btn exp-mini" data-action="castTravelSpell" data-actor="${actor.id}" data-key="${src.key}" data-tooltip="${esc(loc(`Magic.TravelEffect.${src.key}`))}"><i class="${src.src.icon}"></i> ${esc(loc("Magic.CastButton"))}</button>`;
          rows.push(`<li class="exp-magic-row"><span class="exp-name">${esc(actor.name)}</span><span class="exp-magic-what"><strong>${esc(src.item.name)}</strong><small>${esc(loc(`Magic.TravelEffect.${src.key}`))}</small></span><span class="exp-magic-cast">${tail}</span></li>`);
        }
      }
    }
    const done = (s.camp.magic ?? []).map(m => `<li>${esc(loc("Magic.Cast", { name: game.actors.get(m.actorId)?.name ?? "—", spell: loc(`Magic.Source.${m.key}`), level: m.level,
      what: [m.water ? loc("Camp.Water", { n: m.water }) : "", m.food ? loc("Magic.Days", { n: m.food }) : "", m.purify ? loc("Magic.Purify") : "", m.bad ? loc("Berry.Bad") : ""].filter(Boolean).join(" · ") }))}</li>`).join("");
    if (!rows.length && !done) return "";
    return `<fieldset class="exp-plan exp-magic"><legend><i class="fa-solid fa-wand-sparkles"></i> ${esc(loc("Magic.Heading"))}</legend>`
      + `<p class="exp-hint">${esc(loc("Magic.Hint"))}</p>${rows.length ? `<ul class="exp-magic-list">${rows.join("")}</ul>` : ""}`
      + (done ? `<p class="exp-magic-today"><strong>${esc(loc("Magic.Today"))}:</strong></p><ul class="exp-magic-done">${done}</ul>` : "") + `</fieldset>`;
  }

  /** Línea del forrajeo en marcha (regla añadida): tirada con desventaja o su resultado. */
  #marchHTML(actor, key, s, ctx, open) {
    const result = s.camp.march?.[actor.id];
    const dc = activityDC(key, ctx);
    const skill = ACTIVITIES[key]?.skill === "best" ? "prcInv" : (ACTIVITIES[key]?.skill ?? "sur");
    let tail = "";
    if (result) tail = this.#resultChip(result);
    else if (open && actor.isOwner && (!game.user.isGM || !actor.hasPlayerOwner))
      tail = `<button type="button" class="exp-btn exp-mini" data-action="rollMarch" data-actor="${actor.id}" data-tooltip="${esc(loc("Tip.rollMarch"))}"><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.Roll"))}</button>`;
    const how = loc(ctx.travelled ? "Camp.MarchHow.dis" : "Camp.MarchHow.free");
    return `<div class="exp-camp-march"><i class="${ACTIVITIES[key]?.icon ?? "fa-solid fa-leaf"}"></i><span>${esc(loc("Camp.March", { name: actor.name, what: loc(`Camp.MarchWhat.${key}`), how }))}${dc ? ` <small class="exp-muted">· ${esc(loc(`Skill.${skill}`))} CD ${dc.dc}</small>` : ""}</span>${tail}</div>`;
  }

  /** Línea de mantenimiento bajo el constructo (rasgo «Mantenimiento»): quién se lo hace esta noche. */
  #maintHTML(actor, s, open, gm) {
    if (!needsMaintenance(actor)) return "";
    const by = maintainerOf(s, actor), able = maintainers(actor), wear = wearOf(actor);
    const canEdit = open && (gm || actor.isOwner || able.some(a => a.isOwner));
    const who = canEdit
      ? `<select data-maint="${actor.id}"><option value="">${esc(loc("Maint.Nobody"))}</option>${able.map(a => `<option value="${a.id}"${a.id === by?.id ? " selected" : ""}>${esc(a.id === actor.id ? loc("Maint.Self") : a.name)}</option>`).join("")}</select>`
      : `<strong>${esc(by ? (by.id === actor.id ? loc("Maint.Self") : by.name) : loc("Maint.Nobody"))}</strong>`;
    const warn = [];
    if (open && !by) warn.push(loc("Maint.Warn", { n: Math.min(6, wear + 1) }));
    if (open && purseCp(actor) < 500) warn.push(loc("Maint.Poor"));
    const info = wear ? loc("Maint.Current", { n: wear }) : "";
    return `<div class="exp-camp-maint${warn.length ? " exp-warnline" : ""}"><i class="fa-solid fa-screwdriver-wrench"></i>`
      + `<span>${esc(loc("Maint.Line", { name: actor.name }))}</span>${who}`
      + `<small class="${warn.length ? "exp-bad" : "exp-muted"}">${esc([...warn, info].filter(Boolean).join(" · "))}</small></div>`;
  }

  #resultChip(r) {
    const gains = gainsText(r);
    const head = r.total == null ? "" : `${r.total} / ${r.dc} · `;
    const why = r.why?.length ? ` <small class="exp-why">(${esc(loc("Why.Short", { why: r.why.join(", ") }))})</small>` : "";
    return `<span class="exp-result ${r.success ? "exp-good" : "exp-bad"}"><i class="fa-solid ${r.success ? "fa-check" : "fa-xmark"}"></i> ${esc(head)}${esc(gains || loc(r.success ? "Camp.Done" : "Camp.Failed"))}${why}</span>`;
  }

  _replaceHTML(result, content) { content.innerHTML = result; }

  _onRender() {
    const el = this.element;
    if (!el) return;
    el.querySelectorAll("[data-choice]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setChoice(sel.dataset.choice, sel.value || null); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelectorAll("[data-brew]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setBrewTarget(sel.dataset.brew, sel.value); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelector("[data-incense]")?.addEventListener("change", async (ev) => {
      try { await setIncense(ev.currentTarget.checked); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    });
    el.querySelectorAll("[data-maint]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setMaintainer(sel.dataset.maint, sel.value || null); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelectorAll("[data-watch]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setWatch(sel.dataset.watch, sel.value === "" ? null : Number(sel.value)); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
  }
}

let app = null;
/** Abre la ventana de campamento. */
export function openCamp() {
  app ??= new CampApp();
  return app.render({ force: true });
}
export function refreshCamp() { if (app?.rendered) app.render(); }
