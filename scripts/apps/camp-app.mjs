/**
 * Ventana de campamento: cada jugador elige y tira lo de su personaje; el DM ve todo y resuelve.
 */
import { expDialog, xpBtn, xpChip, xpFoot, xpGuide, xpIconBtn, xpPlaque, xpSection } from "../ui.mjs";
import { maintainerOf, maintainers, needsMaintenance, purseCp, setMaintainer, wearOf } from "../feats.mjs";
import { activityGuideHTML } from "./activity-guide.mjs";
import { openHerbalism } from "./hamund-app.mjs";
import { hamundActive } from "../hamund.mjs";
import { getRules, isMeatgrinder } from "../settings.mjs";
import { participates } from "../needs.mjs";
import { changeReserve, fillWater, getReserve, isAnimal, needsFor } from "../supplies.mjs";
import { partyContainers, waterCapacity } from "../inventory.mjs";
import { incenseCampHTML, incenseRule, salveCandidates, setIncense, wantsIncense } from "../repellent.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { flashAPI } from "../compat.mjs";
import { activePotions, potionSpec } from "../data/potions.mjs";
import { ACTIVITIES, activityDC, availableActivities, REMEDY_BREW, autoAssignWatches, brewLabel, brewOptionsFor, brewTargetOf, brewTierOf, campContext, activitiesFor, activityLabel, campGains, disadvantageReasons, gainsText, herbQty, hgActive, marchActivities, openSickClinic, marchGains, partyWoundSummary, requestActivitiesWithFlash, rollForAbsent, rollMarch, rollMine, setBrewTarget, setChoice, setWatch } from "../camp.mjs";
import { marchAssistKeyOf } from "../day.mjs";
import { hgCare } from "../hg-bridge.mjs";
import { diseasesOf, isTreated, sickMembers } from "../diseases.mjs";
import { getState } from "../state.mjs";
import { rollShelterFire } from "../shelter-fire.mjs";
import { SOURCES, askCreateWaterTarget, castProvision, castTravelSpell, potionItemsOf, sourcesOf, travelSpellSourcesOf, useExpeditionPotion } from "../provisions.mjs";
import { getDay, members, travelFlags } from "../toa.mjs";
import { askExtraTinderboxes, shelterDC, weatherChips } from "../weather.mjs";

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
    classes: ["expedicion", "exp-camp-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Camp.Title", icon: "fa-solid fa-campground", resizable: true },
    position: { width: 760, height: 680 },
    actions: {
      roll: run((ev, t) => rollMine(t.dataset.actor)),
      rollMarch: run((ev, t) => rollMarch(t.dataset.actor)),
      rollAbsent: run(() => rollForAbsent()),
      flashCamp: run(() => requestActivitiesWithFlash("camp")),
      autoWatches: run(() => autoAssignWatches()),
      shelterFire: run(async () => {
        const w = game.settings.get(MODULE_ID, "state")?.weather ?? {};
        const actor = canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? game.actors?.find?.(a => a.type === "character") ?? null;
        const party = (game.actors?.contents ?? []).filter(a => a.type === "character");
        const reserve = getReserve();
        const extraTinderboxes = await askExtraTinderboxes({ avail: reserve?.tinderbox });
        if (extraTinderboxes === null) return null;
        // Se tira y queda por resolver: se puede añadir (Guía, inspiración bárdica…) y el DJ lo resuelve en su tarjeta
        // (o se resuelve solo al resolver el campamento). Al resolver se guarda el refugio para la turbonada de la noche.
        const pending = getState().camp?.shelterFire;
        if (pending && !pending.resolved) throw new Error(loc("Camp.ShelterFire.Pending"));
        return rollShelterFire({ actor, actors: party.length ? party : (actor ? [actor] : []), weather: w, rules: getRules(), meatgrinder: isMeatgrinder(), extraTinderboxes, reserve, onSpendReserve: (n) => changeReserve({ tinderbox: -n }) });
      }),
      resolve: run(() => Hooks.callAll(`${MODULE_ID}.panelAction`, "resolveCamp")),
      clinic: run((ev, t) => {
        const healer = game.actors.get(t.dataset.actor);
        if (t.dataset.tab === "afflictions") return openSickClinic(healer);
        const { firstPatient } = partyWoundSummary();
        return game.modules.get("heridas-graves")?.api?.openClinic?.(firstPatient ? { healer, patient: firstPatient, tab: "wounds" } : { healer });
      }),
      castMagic: run(async function (ev, t) {
        const sel = t.closest(".exp-magic-row")?.querySelector("select[data-magic-option]");
        const [via, level] = String(sel?.value ?? "").split(":");
        const lvl = level ? Number(level) : null;
        let storedInContainer = null;
        if (t.dataset.key === "createWater") {
          const choice = await askCreateWaterTarget(t.dataset.actor, SOURCES.createWater.water(lvl || 1));
          if (choice === false) return null;
          storedInContainer = choice?.containerName ?? null;
        }
        return castProvision(t.dataset.actor, t.dataset.key, { via: via || null, level: lvl, storedInContainer });
      }),
      castTravelSpell: run(function (ev, t) {
        const sel = t.closest(".exp-magic-row")?.querySelector("select[data-travel-option]");
        const [via, level] = String(sel?.value ?? "").split(":");
        return castTravelSpell(t.dataset.actor, t.dataset.key, { via: via || null, level: level ? Number(level) : null });
      }),
      usePotion: run((ev, t) => useExpeditionPotion(t.dataset.actor, t.dataset.item, "camp")),
      fillWater: run(function () { return this.#openFillWaterDialog(); }),
      openHerbalism: () => openHerbalism()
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
    const herbTool = hamundActive(ctx.rules) ? xpIconBtn({ action: "openHerbalism", icon: "fa-solid fa-seedling", tip: loc("Hamund.Title") }) : "";
    const plaque = xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: loc("Camp.Title"),
      sub: [`<i class="fa-solid fa-location-dot" inert></i>${esc(lost && !gm ? loc("Zone.unknown") : loc(`Zone.${ctx.zone}`))}`],
      chips: weatherChips(s.weather), tools: herbTool });
    const guide = !open ? xpGuide({ icon: "fa-solid fa-lock", text: loc(s.camp.resolved ? "Camp.Resolved" : "Camp.Closed") })
      : xpGuide({ icon: "fa-solid fa-circle-info", text: loc(gm ? "Guide.campGM" : "Guide.campPlayer") });
    const mg = marchGains(s);
    if (mg.rolled > 0) out.push(`<p class="exp-camp-gains"><i class="fa-solid fa-person-hiking"></i> ${esc(loc("Camp.MarchSummary", { food: mg.food, water: mg.water, raw: mg.raw }))}${mg.caches ? ` · <strong>${esc(loc("Camp.CacheFound"))}</strong>` : ""}</p>`);
    out.push(this.#needsSummaryHTML(s, ctx));
    out.push(this.#waterReserveHTML(s, open));
    out.push(this.#sickWarnHTML(s, open, gm));

    const rows = members().map(actor => {
      if (!participates(actor)) return `<div class="xp-tr is-out exp-camp-row exp-camp-out"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span>`
        + `<span class="xp-sub" data-tooltip="${esc(loc("Camp.OutHint"))}">${esc(loc("Camp.Out"))}</span><span></span><span></span></div>` + this.#maintHTML(actor, s, open, gm);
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
      const dcLabel = dc ? `${loc(`Skill.${SKILL[ACTIVITIES[key].skill] ?? "sur"}`)} ${(globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD"} ${dc.dc}${why.length ? ` · ${loc("Why.Short", { why: why.join(", ") })}` : ""}` : (key ? loc("Camp.NoRoll") : "");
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
            const { total, details } = partyWoundSummary();
            const who = details.map(d => `${d.actor.name} (${d.count})`).join(", ");
            const tip = who ? `${who} — ${loc("Camp.WoundsHint")}` : loc("Camp.WoundsHint");
            return total > 0
              ? `<span class="exp-result exp-bad" data-tooltip="${esc(tip)}"><i class="fa-solid fa-kit-medical"></i> ${esc(loc(total === 1 ? "Camp.WoundsOne" : "Camp.WoundsMany", { n: total }))}</span>`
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
      return `<div class="xp-tr exp-camp-row${result ? " is-done done" : ""}"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span>`
        + `<div class="xp-cell exp-camp-act">${sel}${brewSel}<small class="xp-sub">${esc(dcLabel)}</small>${potChips ? ` <span class="exp-camp-chips">${potChips}</span>` : ""}</div><div class="xp-cell exp-camp-res">${tail}</div><div class="xp-cell exp-camp-watch">${watch}</div></div>`
        + (march.has(actor.id) ? this.#marchHTML(actor, march.get(actor.id), s, ctx, open) : "")
        + this.#maintHTML(actor, s, open, gm);
    });
    out.push(xpSection({ icon: "fa-solid fa-users", title: loc("Camp.SecParty"), body:
      `<div class="xp-table exp-camp-rows" style="--xp-cols: 44px minmax(100px, .9fr) minmax(190px, 1.7fr) minmax(130px, 1.1fr) 120px">`
      + `<div class="xp-thead"><span></span><span>${esc(loc("Camp.ColMember"))}</span><span>${esc(loc("Camp.ColActivity"))}</span><span>${esc(loc("Camp.ColResult"))}</span><span>${esc(loc("Camp.ColWatch"))}</span></div>`
      + `${rows.join("")}</div>` }));

    const shifts = s.camp.watches.map((w, i) => `${loc("Camp.Shift", { n: i + 1 })}: ${w.map(id => game.actors.get(id)?.name).filter(Boolean).join(", ") || "—"}`);
    const emptyShifts = open ? s.camp.watches.map((w, i) => (w.length ? null : i + 1)).filter(Boolean) : [];
    const autoWatchBtn = gm && open ? xpBtn({ action: "autoWatches", icon: "fa-solid fa-wand-magic-sparkles", label: loc("Camp.AutoWatches"), tip: loc("Tip.autoWatches") }) : "";
    out.push(xpSection({ icon: "fa-solid fa-moon", title: loc("Camp.SecNight"), tools: autoWatchBtn, body:
      `<div class="xp-chips exp-camp-watches">${shifts.map((t, i) => xpChip({ icon: "fa-solid fa-eye", label: t, tone: s.camp.watches[i]?.length ? "" : "coral" })).join("")}</div>`
      + (emptyShifts.length ? `<div class="xp-note is-coral"><i class="fa-solid fa-eye-slash" inert></i><span>${esc(loc("Camp.WatchEmptyWarn", { shifts: emptyShifts.join(", ") }))}</span></div>` : "")
      + incenseCampHTML(s, { gm, open }) }));

    out.push(this.#potionsHTML(s, ctx, open, gm));
    out.push(this.#magicHTML(s, open, gm, ctx));

    const g = campGains(s);
    const mw = (s.camp.magic ?? []).reduce((n, m) => n + (Number(m.water) || 0), 0), mf = (s.camp.magic ?? []).reduce((n, m) => n + (Number(m.food) || 0), 0);
    const magicNote = mw || mf ? ` · <span class="exp-magic-note"><i class="fa-solid fa-wand-sparkles"></i> ${esc([mw ? loc("Camp.Water", { n: mw }) : "", mf ? loc("Magic.Days", { n: mf }) : ""].filter(Boolean).join(" · "))}</span>` : "";
    let freshWarn = "";
    if (ctx.rules?.extras?.freshFood !== false && g.food > 0) {
      const totalFoodNeed = members().reduce((sum, a) => sum + (needsFor(a, s.weather ?? {}, ctx.rules)?.food ?? 0), 0);
      const surplus = Math.round((g.food - totalFoodNeed) * 100) / 100;
      if (surplus > 0) freshWarn = `<div class="xp-note is-amber"><i class="fa-solid fa-drumstick-bite" inert></i><span>${esc(loc("Camp.FreshWarn", { surplus, total: g.food }))}</span></div>`;
    }
    let pendingWarn = "", pendingFoot = "";
    if (gm && open) {
      const pending = members().filter(a => participates(a) && !s.camp.results[a.id]).length;
      if (pending > 0) pendingFoot = `<span class="exp-camp-pending"><i class="fa-solid fa-hourglass-half" inert></i> ${esc(loc(pending === 1 ? "Camp.PendingOne" : "Camp.PendingMany", { n: pending }))}</span>`;
    }
    const buttons = [];
    if (gm && open) {
      if (flashAPI()) buttons.push(xpBtn({ action: "flashCamp", icon: "fa-solid fa-bolt", label: loc("Save.RollFlash"), tip: loc("Tip.flashCamp") }));
      if (shelterDC(ctx.weather, { meatgrinder: isMeatgrinder() })) buttons.push(xpBtn({ action: "shelterFire", icon: "fa-solid fa-tent", label: loc("Camp.ShelterFire.Button"), tip: loc("Camp.ShelterFire.Tooltip", { n: getReserve().tinderbox ?? 0, mg: isMeatgrinder() ? loc("Camp.ShelterFire.MeatgrinderTag") : "" }) }));
      buttons.push(xpBtn({ action: "rollAbsent", icon: "fa-solid fa-user-slash", label: loc("Camp.RollAbsent"), tip: loc("Tip.rollAbsent") }));
      buttons.push(xpBtn({ action: "resolve", icon: "fa-solid fa-fire", label: loc("Panel.ResolveCamp"), tip: loc("Tip.resolveCamp"), primary: true }));
    }
    out.push(xpSection({ icon: "fa-solid fa-basket-shopping", title: loc("Camp.SecSummary"), cls: "exp-camp-summary", body: ""
      + `<p class="exp-camp-gains"><i class="fa-solid fa-basket-shopping"></i> ${esc(loc("Camp.Gains", { food: g.food, water: g.water, raw: g.raw }))}${g.feed ? ` · ${esc(loc("Camp.GainsFeed", { n: g.feed }))}` : ""}${magicNote}${g.caches ? ` · <strong>${esc(loc("Camp.CacheFound"))}</strong>` : ""}</p>`
      + freshWarn + pendingWarn }));
    out.push(activityGuideHTML("camp", ctx));
    return `<div class="xp-frame exp-camp">${plaque}${guide}<div class="xp-body">${out.join("")}</div>${buttons.length ? xpFoot({ left: pendingFoot, buttons }) : ""}</div>`;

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
    return xpSection({ icon: "fa-solid fa-flask", title: loc("Potion.Heading"), body: `<ul class="exp-magic-list">${rows.join("")}</ul>` });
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
      what: [m.water ? loc("Camp.Water", { n: m.water }) : "", m.storedInContainer ? loc("Magic.InContainer", { item: m.storedInContainer }) : "", m.food ? loc("Magic.Days", { n: m.food }) : "", m.purify ? loc("Magic.Purify") : "", m.bad ? loc("Berry.Bad") : ""].filter(Boolean).join(" · ") }))}</li>`).join("");
    if (!rows.length && !done) return "";
    return xpSection({ icon: "fa-solid fa-wand-sparkles", title: loc("Magic.Heading"), note: loc("Magic.Hint"), body: (rows.length ? `<ul class="exp-magic-list">${rows.join("")}</ul>` : "")
      + (done ? `<p class="exp-magic-today"><strong>${esc(loc("Magic.Today"))}:</strong></p><ul class="exp-magic-done">${done}</ul>` : "") });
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
    return `<div class="exp-camp-march"><i class="${ACTIVITIES[key]?.icon ?? "fa-solid fa-leaf"}"></i><span>${esc(loc("Camp.March", { name: actor.name, what: loc(`Camp.MarchWhat.${key}`), how }))}${dc ? ` <small class="exp-muted">· ${esc(loc(`Skill.${skill}`))} ${(globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD"} ${dc.dc}</small>` : ""}</span>${tail}</div>`;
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



  #sickWarnHTML(s, open, gm) {
    if (!open) return "";
    if (!hgCare() && Object.values(s.camp.results ?? {}).some(r => r?.key === "nurse" && r?.success)) return "";
    const unattended = sickMembers().filter(a => diseasesOf(a).some(k => !isTreated(a, k) && !a.getFlag?.(MODULE_ID, `remedy.${k}`)));
    if (!unattended.length) return "";
    const healer = members().find(a => s.camp.choices[a.id] === "nurse" && (gm || a.isOwner)) ?? members().find(a => gm || a.isOwner);
    const btn = hgCare() && healer
      ? `<button type="button" class="exp-btn exp-mini" data-action="clinic" data-tab="afflictions" data-actor="${healer.id}" data-tooltip="${esc(loc("Camp.Sickroom"))}"><i class="fa-solid fa-user-nurse"></i> ${esc(loc("Camp.Sickroom"))}</button>`
      : "";
    return `<div class="exp-warn exp-camp-sick-warn"><i class="fa-solid fa-virus"></i><span>${esc(loc(unattended.length === 1 ? "Camp.SickUnattendedOne" : "Camp.SickUnattendedMany", { names: unattended.map(a => a.name).join(", ") }))}</span>${btn}</div>`;
  }

  #needsSummaryHTML(s, ctx) {
    const r = getReserve();
    const g = campGains(s);
    const list = members();
    const weather = s.weather ?? {};
    const rules = ctx.rules ?? getRules();
    const round = (n) => Math.round(n * 10) / 10;

    let needWater = 0, needFood = 0, needFeed = 0;
    for (const a of list) {
      const n = needsFor(a, weather, rules);
      if (!n) continue;
      needWater += n.water;
      if (isAnimal(a)) needFeed += n.food;
      else needFood += n.food;
    }
    needWater = round(needWater); needFood = round(needFood); needFeed = round(needFeed);

    const magicWater = (s.camp.magic ?? []).reduce((sum, m) => sum + (Number(m.water) || 0), 0);
    const magicFood = (s.camp.magic ?? []).reduce((sum, m) => sum + (Number(m.food) || 0), 0);
    const decanter = (s.camp.magic ?? []).some(m => m.key === "decanter");
    const willPurify = (s.camp.magic ?? []).some(m => m.purify) || Object.values(s.camp.choices ?? {}).includes("camp");

    const haveWater = round(r.water + g.water + magicWater);
    const haveRaw = round(r.raw + g.raw);
    const haveFood = round(r.food + g.food + magicFood);
    const haveFeed = round((r.feed ?? 0) + (g.feed ?? 0));

    const waterTone = decanter || haveWater >= needWater ? "exp-good" : (willPurify && haveWater + haveRaw >= needWater ? "exp-warn-pill" : "exp-bad");
    const foodTone = haveFood >= needFood ? "exp-good" : "exp-bad";
    const feedTone = haveFeed >= needFeed ? "exp-good" : "exp-bad";

    const chips = [
      `<span class="exp-need-pill ${waterTone}" data-tooltip="${esc(loc("Camp.NeedWaterHint"))}"><i class="fa-solid fa-droplet"></i> ${esc(loc("Camp.NeedWater", { need: needWater, have: decanter ? "∞" : haveWater }))}</span>`,
      `<span class="exp-need-pill ${foodTone}" data-tooltip="${esc(loc("Camp.NeedFoodHint"))}"><i class="fa-solid fa-drumstick-bite"></i> ${esc(loc("Camp.NeedFood", { need: needFood, have: haveFood }))}</span>`
    ];
    if (needFeed > 0) {
      chips.push(`<span class="exp-need-pill ${feedTone}" data-tooltip="${esc(loc("Camp.NeedFeedHint"))}"><i class="fa-solid fa-wheat-awn"></i> ${esc(loc("Camp.NeedFeed", { need: needFeed, have: haveFeed }))}</span>`);
    }
    const salveNeed = salveCandidates().length;
    if (salveNeed > 0) {
      const repTone = r.repellent >= salveNeed ? "exp-good" : (r.repellent > 0 ? "exp-warn-pill" : "exp-bad");
      chips.push(`<span class="exp-need-pill ${repTone}" data-tooltip="${esc(loc("Camp.NeedRepelHint"))}"><i class="fa-solid fa-spray-can"></i> ${esc(loc("Camp.NeedRepel", { need: salveNeed, have: r.repellent }))}</span>`);
    }
    const incRule = incenseRule();
    if (needWater === 0 && needFood === 0 && needFeed === 0 && salveNeed === 0 && !incRule) return "";
    const incLit = wantsIncense(s) && r.incense >= 1;
    const incTone = incLit ? "exp-good" : (incRule ? "exp-bad" : "exp-warn-pill");
    if (incRule || r.incense > 0) {
      chips.push(`<span class="exp-need-pill ${incTone}" data-tooltip="${esc(loc("Camp.NeedIncenseHint"))}"><i class="fa-solid fa-fire-flame-curved"></i> ${esc(loc("Camp.NeedIncense", { have: r.incense }))}</span>`);
    }

    return `<div class="exp-camp-needs"><span class="exp-camp-needs-lbl"><i class="fa-solid fa-clipboard-list"></i> ${esc(loc("Camp.NeedsTitle"))}</span><div class="exp-camp-needs-pills">${chips.join("")}</div></div>`;
  }

  #waterReserveHTML(s, open) {
    const r = getReserve();
    const cap = waterCapacity();
    const totalStored = Math.round((r.water + r.raw) * 100) / 100;
    const willPurify = (s.camp.magic ?? []).some(m => m.purify) || Object.values(s.camp.choices ?? {}).includes("camp");
    const rawBadge = r.raw > 0
      ? (willPurify
        ? ` <span class="exp-result exp-good"><i class="fa-solid fa-wand-sparkles"></i> ${esc(loc("Camp.WaterWillPurify"))}</span>`
        : ` <span class="exp-result exp-bad"><i class="fa-solid fa-bacteria"></i> ${esc(loc("Camp.WaterNeedsPurify"))}</span>`)
      : "";
    const capText = cap > 0
      ? ` · <span class="${totalStored > cap ? "exp-bad" : "exp-muted"}">${esc(loc("Camp.WaterCap", { used: totalStored, cap }))}</span>`
      : "";
    const btn = open
      ? `<button type="button" class="exp-btn exp-mini" data-action="fillWater" data-tooltip="${esc(loc("Camp.FillWaterHint"))}"><i class="fa-solid fa-fill-drip"></i> ${esc(loc("Camp.FillWaterBtn"))}</button>`
      : "";
    return `<div class="exp-camp-water"><i class="fa-solid fa-droplet"></i><span>${esc(loc("Camp.WaterReserve", { water: r.water, raw: r.raw }))}${capText}${rawBadge}</span>${btn}</div>`;
  }

  async #openFillWaterDialog() {
    const containers = partyContainers().filter(c => game.user.isGM || game.actors.get(c.actorId)?.isOwner);
    const defaultGal = containers[0]?.gallons ?? 40;
    const sourceOpts = [
      ...containers.map((c, i) => `<option value="${i}" data-gallons="${c.gallons}">${esc(`${c.itemName} (${c.actorName}) — ${c.gallons} gal`)}</option>`),
      `<option value="custom">${esc(loc("Camp.FillWaterCustom"))}</option>`
    ].join("");
    const content = `<div class="exp-fill-form">`
      + `<div class="form-group"><label>${esc(loc("Camp.FillWaterSource"))}</label><select name="source">${sourceOpts}</select></div>`
      + `<div class="form-group"><label>${esc(loc("Camp.FillWaterGallons"))}</label><input type="number" name="gallons" min="0.5" step="0.5" value="${defaultGal}"></div>`
      + `<div class="form-group"><label>${esc(loc("Camp.FillWaterKind"))}</label><select name="kind">`
      + `<option value="raw" selected>${esc(loc("Camp.FillWaterOptDirty"))}</option>`
      + `<option value="water">${esc(loc("Camp.FillWaterOptClean"))}</option>`
      + `</select></div></div>`;
    const answer = await expDialog("wait", {
      title: loc("Camp.FillWaterTitle"), icon: "fa-solid fa-fill-drip",
      width: 440,
      lead: loc("Camp.FillWaterDesc"), content,
      rejectClose: false,
      render: (ev, dialog) => {
        const el = dialog.element;
        const srcSel = el?.querySelector("select[name=source]");
        const galInp = el?.querySelector("input[name=gallons]");
        srcSel?.addEventListener("change", () => {
          const opt = srcSel.selectedOptions?.[0];
          const g = Number(opt?.dataset?.gallons);
          if (g > 0 && galInp) galInp.value = String(g);
        });
      },
      buttons: [
        {
          action: "fill", label: loc("Camp.FillWaterSubmit"), icon: "fa-solid fa-check", default: true,
          callback: (ev, button) => {
            const form = button.form;
            const src = form.querySelector("select[name=source]")?.value ?? "custom";
            const gallons = Number(form.querySelector("input[name=gallons]")?.value) || 0;
            const kind = form.querySelector("select[name=kind]")?.value || "raw";
            const c = src !== "custom" ? containers[Number(src)] : null;
            return { gallons, kind, containerName: c?.itemName ?? null, actorId: c?.actorId ?? null };
          }
        },
        { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark" }
      ]
    });
    if (!answer || typeof answer !== "object" || !(answer.gallons > 0)) return null;
    return fillWater(answer);
  }

  #resultChip(r) {
    const gains = gainsText(r);
    const head = r.total == null ? "" : `${r.total} / ${r.dc} · `;
    const why = r.why?.length ? ` <small class="exp-why">(${esc(loc("Why.Short", { why: r.why.join(", ") }))})</small>` : "";
    return `<span class="xp-stamp ${r.success ? "is-ok" : "is-fail"}"><i class="fa-solid ${r.success ? "fa-check" : "fa-xmark"}" inert></i> ${esc(head)}${esc(gains || loc(r.success ? "Camp.Done" : "Camp.Failed"))}${why}</span>`;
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
