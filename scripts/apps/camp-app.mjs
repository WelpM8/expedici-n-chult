/**
 * Ventana de campamento: cada jugador elige y tira lo de su personaje; el DM ve todo y resuelve.
 */
import { guideNumberParts } from "../guides.mjs";
import { SALT_LB, canPreserve, driers, partySalt } from "../preserve.mjs";
import { expDialog, xpBtn, xpChip, xpFoot, xpGuide, xpIconBtn, xpPlaque, xpSection } from "../ui.mjs";
import { careOf, constructs, maintainerOf, maintainers, needsMaintenance, onHisWage, purseCp, setMaintainer, wearOf } from "../feats.mjs";
import { activityGuideHTML } from "./activity-guide.mjs";
import { herbsOn, openHerbalism } from "../herbs.mjs";
import { getRules, isMeatgrinder, readRules } from "../settings.mjs";
import { participates } from "../needs.mjs";
import { changeReserve, fillWater, getReserve, isAnimal, needsFor } from "../supplies.mjs";
import { fitWater, partyContainers, pourPlan, waterCapacity } from "../inventory.mjs";
import { incenseCampHTML, incenseRule, salveCandidates, setIncense, wantsIncense } from "../repellent.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { activePotions, potionSpec } from "../data/potions.mjs";
import { ACTIVITIES, activityDC, availableActivities, BREW_OPTIONS, BREW_TIER2_OPTIONS, BREW_TIER3_OPTIONS, REMEDY_BREW, autoAssignWatches, brewLabel, brewMissingReason, brewOptionsFor, brewTargetOf, brewTierOf, campContext, activitiesFor, activityLabel, campGains, disadvantageReasons, gainsText, herbQty, hgActive, marchActivities, openSickClinic, marchGains, partyWoundSummary, rollForAbsent, rollMine, setBrewTarget, setReadTarget, readTargetOf, voloBooksOf, setWearTarget, wearTargetOf, setChoice, setWatch } from "../camp.mjs";
import { marchAssistKeyOf } from "../day.mjs";
import { hgCare } from "../hg-bridge.mjs";
import { diseasesOf, isTreated, sickMembers } from "../diseases.mjs";
import { gearWearInfo, hasTinkersTools, wornMembers } from "../weather-day.mjs";
import { GRIME, grimeOn, grimyMembers } from "../gear-grime.mjs";
import { getState } from "../state.mjs";
import { addToShelterFire, buildPendingState, isPartRolled, liveFireDC, postShelterFireRequest, resolveShelterFire, rollShelterFirePart, setShelterPlan, sfHelpDie, shelterOutcome, totalOf } from "../shelter-fire.mjs";
import { askRollAdd } from "../saves.mjs";
import { SOURCES, askCreateWaterTarget, castProvision, castTravelSpell, potionItemsOf, sourcesOf, travelSpellSourcesOf, useExpeditionPotion } from "../provisions.mjs";
import { getDay, members, travelFlags } from "../toa.mjs";
import { shelterDC, weatherChips } from "../weather.mjs";
import { inspectShelterGear, partyGearSummary } from "../data/shelter-gear.mjs";
import { hasGreatFortitude } from "../feats.mjs";
import { askCampName, askStash, campHas, campsOn, homeTonight, setProject } from "../named-camps.mjs";
import { projectSelect, upgradesHTML } from "./journey-section.mjs";
import { pickVigil, vigilHTML } from "./temper-view.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** Opciones de «Preparar pociones»: pociones y, si los hay, remedios en su propio grupo. */
function brewSelectOptions(keys, selected, actor = null, ctx = null) {
  const opt = (k) => `<option value="${k}"${k === selected ? " selected" : ""}>${esc(brewLabel(k))}</option>`;
  const tier1 = BREW_OPTIONS.map(k => {
    if (keys.includes(k)) return opt(k);
    const reason = brewMissingReason(actor, k, ctx ?? campContext());
    return `<option value="${k}" disabled>🔒 ${esc(brewLabel(k))} (${esc(reason ?? "")})</option>`;
  });
  const remedies = keys.filter(k => k.startsWith(REMEDY_BREW));
  const tier2 = BREW_TIER2_OPTIONS.map(k => {
    if (keys.includes(k)) return opt(k);
    const reason = brewMissingReason(actor, k, ctx ?? campContext());
    return `<option value="${k}" disabled>🔒 ${esc(brewLabel(k))} (${esc(reason ?? "")})</option>`;
  });
  const tier3 = BREW_TIER3_OPTIONS.map(k => `<option value="${k}" disabled>🔒 ${esc(brewLabel(k))} (${esc(loc("Camp.BrewReqTier3"))})</option>`);
  let out = `<optgroup label="${esc(loc("Camp.BrewTier1"))}">${tier1.join("")}</optgroup>`;
  if (remedies.length) out += `<optgroup label="${esc(loc("Camp.BrewRemedies"))}">${remedies.map(opt).join("")}</optgroup>`;
  out += `<optgroup label="${esc(loc("Camp.BrewTier2"))}">${tier2.join("")}</optgroup>`;
  out += `<optgroup label="${esc(loc("Camp.BrewTier3"))}">${tier3.join("")}</optgroup>`;
  return out;
}
const SKILL = { prf: "prf", athsur: "athSur", sur: "sur", best: "prcInv", med: "med", natmed: "natMed" };

const run = (fn) => async function (event, target) {
  try { await fn.call(this, event, target); }
  catch (err) { ui.notifications.error(err.message); }
  finally { if (this.rendered) this.render(); }
};

/** Qué hacer con la comida que sobra: quién la seca, con cuánta sal, o qué les falta. */
function dryHint(ctx, s) {
  if (ctx.rules?.extras?.preserveFood === false) return "";
  if (!canPreserve(ctx.rules)) return loc("Preserve.HintNoKit");
  return loc(driers(s) ? "Preserve.HintGoing" : "Preserve.HintKit", { salt: partySalt(), n: SALT_LB });
}

export class CampApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-camp",
    classes: ["expedicion", "exp-camp-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Camp.Title", icon: "fa-solid fa-campground", resizable: true },
    position: { width: 760, height: 680 },
    actions: {
      roll: run((ev, t) => rollMine(t.dataset.actor)),
      rollAbsent: run(() => rollForAbsent()),
      autoWatches: run(() => autoAssignWatches()),
      shelterFire: run(async function () {
        const s = getState();
        const pending = s.camp?.shelterFire;
        if (pending && !pending.resolved) {
          ui.notifications?.info?.(loc("Camp.ShelterFire.Pending"));
          return pending;
        }
        const party = members();
        const sel = this.#sfSelection(s, party);
        if (!sel.shelterActor) throw new Error(loc("Errors.noParty"));
        const payload = {
          actor: sel.shelterActor,
          fireActor: sel.fireActor ?? sel.shelterActor,
          shelterHelperId: sel.shelterHelperId,
          fireHelperId: sel.fireHelperId,
          actors: party.length ? party : [sel.shelterActor],
          weather: s.weather ?? {},
          rules: getRules(),
          meatgrinder: isMeatgrinder(),
          extraTinderboxes: sel.extraTinderboxes,
          reserve: getReserve(),
          onSpendReserve: (n) => changeReserve({ tinderbox: -n })
        };
        const sent = await postShelterFireRequest(payload);
        if (sent?.messageId) ui.notifications?.info?.(loc("Camp.ShelterFire.SentToChat"));
        return sent;
      }),
      rollSfPart: run(async function (ev, t) {
        const part = t.dataset.part;
        const s = getState();
        let pending = s.camp?.shelterFire;
        if (!pending || pending.resolved) {
          const party = members();
          const sel = this.#sfSelection(s, party);
          if (!sel.shelterActor) throw new Error(loc("Errors.noParty"));
          pending = await postShelterFireRequest({
            actor: sel.shelterActor,
            fireActor: sel.fireActor ?? sel.shelterActor,
            shelterHelperId: sel.shelterHelperId,
            fireHelperId: sel.fireHelperId,
            actors: party.length ? party : [sel.shelterActor],
            weather: s.weather ?? {},
            rules: getRules(),
            meatgrinder: isMeatgrinder(),
            extraTinderboxes: sel.extraTinderboxes,
            reserve: getReserve(),
            onSpendReserve: (n) => changeReserve({ tinderbox: -n })
          });
          if (!pending || pending.needed === false) return pending;
        }
        return rollShelterFirePart(part);
      }),
      addSfPart: run(async (ev, t) => {
        const part = t.dataset.part;
        const answer = await askRollAdd(loc(`Camp.ShelterFire.${part === "shelter" ? "Shelter" : "Fire"}`));
        if (answer && typeof answer === "object") return addToShelterFire(part, answer);
        return null;
      }),
      resolveSf: run(async () => {
        if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
        return resolveShelterFire({ notify: true });
      }),
      clearSfHelper: run(async (ev, t) => {
        const part = t.dataset.part;
        const patch = part === "fire" ? { fireHelperId: null } : { shelterHelperId: null };
        return setShelterPlan(patch);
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
      vigil: run((ev, t) => pickVigil(t.dataset.vigil)),
      nameCamp: run(() => askCampName()),
      campStash: run(() => askStash(homeTonight())),
      openHerbalism: () => openHerbalism(),
      openForge: () => globalThis.ArmasAmpliadas?.openForge?.(members().find(a => a.isOwner) ?? members()[0] ?? null)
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
    const sfActive = !!shelterDC(ctx.weather, { meatgrinder: isMeatgrinder() });
    const actsFor = (actor) => {
      const base = sfActive ? acts.filter(k => k !== "shelter") : acts;
      const own = activitiesFor(actor, base), key = s.camp.choices[actor.id];
      return key && !own.includes(key) ? [...own, key] : own;
    };
    const out = [];
    const herbTool = herbsOn(ctx.rules) ? xpIconBtn({ action: "openHerbalism", icon: "fa-solid fa-seedling", tip: loc("Herbs.Title") }) : "";
    const forgeTool = typeof globalThis.ArmasAmpliadas?.openForge === "function" ? xpIconBtn({ action: "openForge", icon: "fa-solid fa-hammer", tip: loc("Camp.OpenForge") }) : "";
    const plaque = xpPlaque({ badge: { label: loc("Panel.Day"), value: getDay() }, title: loc("Camp.Title"),
      sub: [`<i class="fa-solid fa-location-dot" inert></i>${esc(lost && !gm ? loc("Zone.unknown") : loc(`Zone.${ctx.zone}`))}`],
      chips: weatherChips(s.weather), tools: `${forgeTool}${herbTool}` });
    const guide = !open ? xpGuide({ icon: "fa-solid fa-lock", text: loc(s.camp.resolved ? "Camp.Resolved" : "Camp.Closed") })
      : xpGuide({ icon: "fa-solid fa-circle-info", text: loc(gm ? "Guide.campGM" : "Guide.campPlayer") });
    const mg = marchGains(s);
    if (mg.rolled > 0) out.push(`<p class="exp-camp-gains"><i class="fa-solid fa-person-hiking"></i> ${esc(loc("Camp.MarchSummary", { food: mg.food, water: mg.water, raw: mg.raw }))}${mg.caches ? ` · <strong>${esc(loc("Camp.CacheFound"))}</strong>` : ""}</p>`);
    out.push(this.#homeHTML(open, gm));
    out.push(this.#needsSummaryHTML(s, ctx));
    out.push(this.#waterReserveHTML(s, open));
    out.push(this.#sickWarnHTML(s, open, gm));

    const rows = members().map(actor => {
      if (!participates(actor)) return `<div class="xp-tr is-out exp-camp-row exp-camp-out"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span>`
        + `<span class="xp-sub" data-tooltip="${esc(loc("Camp.OutHint"))}">${esc(loc("Camp.Out"))}</span><span></span><span></span></div>` + this.#maintHTML(actor, s, open, gm);
      const assistTag = s.camp?.assist?.[actor.id];
      if (assistTag === "__sf_shelter" || assistTag === "__sf_fire") {
        const part = assistTag === "__sf_fire" ? "fire" : "shelter";
        const sf = s.camp?.shelterFire;
        const partRolled = sf && !sf.resolved ? isPartRolled(sf[part]) : !!sf?.resolved;
        const mod = Number(actor.system?.skills?.sur?.total) || 0;
        const die = sfHelpDie(mod);
        const shift = s.camp.watches.findIndex(w => w.includes(actor.id));
        const watch = open && (gm || actor.isOwner)
          ? `<select data-watch="${actor.id}" class="exp-watch">${["", "0", "1", "2"].map(v => `<option value="${v}"${String(shift) === v || (v === "" && shift < 0) ? " selected" : ""}>${esc(v === "" ? loc("Camp.NoWatch") : loc("Camp.Shift", { n: Number(v) + 1 }))}</option>`).join("")}</select>`
          : (shift >= 0 ? `<span class="exp-muted">${esc(loc("Camp.Shift", { n: shift + 1 }))}</span>` : "");
        const canClear = open && !partRolled && (gm || actor.isOwner);
        const label = loc(part === "fire" ? "Camp.ShelterFire.HelpingFire" : "Camp.ShelterFire.HelpingShelter", { die });
        const clearBtn = canClear ? ` <button type="button" class="exp-icon exp-sf-clear-btn" data-action="clearSfHelper" data-part="${part}" data-tooltip="${esc(loc("Camp.ShelterFire.ClearHelper"))}"><i class="fa-solid fa-xmark"></i></button>` : "";
        return `<div class="xp-tr exp-camp-row is-done exp-sf-helping-row"><img src="${esc(actor.img)}" alt=""><span class="xp-who"><strong>${esc(actor.name)}</strong></span>`
          + `<div class="xp-cell exp-camp-act"><span class="exp-result exp-good"><i class="fa-solid fa-handshake-angle"></i> ${esc(label)}</span>${clearBtn}<small class="xp-sub">${esc(loc("Camp.ShelterFire.HelperCostsAct"))}</small></div>`
          + `<div class="xp-cell exp-camp-res"><span class="xp-stamp is-ok"><i class="fa-solid fa-handshake-angle" inert></i> ${esc(die)}</span></div>`
          + `<div class="xp-cell exp-camp-watch">${watch}</div></div>`
          + (march.has(actor.id) ? this.#marchHTML(actor, march.get(actor.id), s, ctx) : "")
          + this.#maintHTML(actor, s, open, gm);
      }
      const key = s.camp.choices[actor.id] ?? "";
      const result = s.camp.results[actor.id];
      const canEdit = open && (gm || actor.isOwner) && !result;
      const shift = s.camp.watches.findIndex(w => w.includes(actor.id));
      const sel = canEdit
        ? `<select data-choice="${actor.id}"><option value="">${esc(loc("Camp.Choose"))}</option>${actsFor(actor).map(k => `<option value="${k}"${k === key ? " selected" : ""}>${esc(activityLabel(actor, k))}</option>`).join("")}</select>`
        : `<span class="exp-activity">${key ? `<i class="${ACTIVITIES[key].icon}"></i> ${esc(activityLabel(actor, key))}` : `<span class="exp-muted">${esc(loc("Camp.NoChoice"))}</span>`}</span>`;
      const brewTarget = key === "brew" ? brewTargetOf(actor.id, s, actor, ctx) : null;
      const brewTier = brewTierOf(brewTarget);
      const dc = key ? activityDC(key, { ...ctx, brewTier, actor }) : null;
      const pots = ctx.rules?.extras?.expeditionPotions !== false ? activePotions(s, actor.id) : {};
      const restSpec = potionSpec(pots.restorative?.key);
      const watchSpec = potionSpec(pots.watcher?.key);
      const expSpec = potionSpec(pots.explorer?.key);
      const assistTired = ctx.rules?.extras?.marchAssistTires !== false && !!marchAssistKeyOf(s, actor.id);
      const why = dc ? disadvantageReasons(actor, { storm: !!dc.disadvantage, tired: (march.has(actor.id) || assistTired) && !restSpec?.clearTired }) : [];
      const dcLabel = dc ? `${loc(`Skill.${SKILL[ACTIVITIES[key].skill] ?? "sur"}`)} ${(globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD"} ${dc.dc}${why.length ? ` · ${loc("Why.Short", { why: why.join(", ") })}` : ""}` : (key ? loc("Camp.NoRoll") : "");
      const brewOpts = key === "brew" ? brewOptionsFor(actor, ctx) : [];
      const brewSel = key === "brew" && canEdit
        ? ` <select data-brew="${actor.id}">${brewSelectOptions(brewOpts, brewTarget, actor, ctx)}</select>`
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
      const vigilFlag = (actor.effects ?? []).find(e => e.flags?.["heridas-graves"]?.vigil)?.flags?.["heridas-graves"]?.vigil ?? null;
      const vigilChip = vigilFlag
        ? `<span class="exp-result exp-bad" data-tooltip="${esc(loc("Camp.VigilNoRestTip", { n: vigilFlag.patients ?? 1 }))}"><i class="fa-solid fa-moon"></i> ${esc(loc("Camp.VigilNoRest"))}</span>`
        : "";
      const wornList = key === "maintain" ? wornMembers() : [];
      const curWearTarget = key === "maintain" ? wearTargetOf(actor, s) : null;
      const wearSel = key === "maintain" && canEdit && wornList.length > 1
        ? ` <select data-wear-target="${actor.id}">${wornList.map(w => {
            const wi = gearWearInfo(w);
            return `<option value="${w.id}"${w.id === curWearTarget?.id ? " selected" : ""}>${esc(w.name)} (${esc(wi?.itemName ?? "—")} · ${wi?.level ?? 1}/5)</option>`;
          }).join("")}</select>`
        : "";
      const wearChip = key === "maintain" && wornList.length
        ? (() => {
            const tip = wornList.map(w => {
              const wi = gearWearInfo(w);
              return `${w.name}: ${wi?.itemName ?? "—"} (${wi?.level ?? 1}/5)`;
            }).join(" | ");
            const tools = hasTinkersTools(actor)
              ? ` <span class="exp-result exp-good" data-tooltip="${esc(loc("Camp.HasTinkersHint"))}"><i class="fa-solid fa-toolbox"></i> ${esc(loc("Camp.HasTinkers"))}</span>`
              : "";
            return `<span class="exp-result exp-bad" data-tooltip="${esc(tip)}"><i class="fa-solid fa-screwdriver-wrench"></i> ${esc(loc(wornList.length === 1 ? "Camp.WearOne" : "Camp.WearMany", { n: wornList.length }))}</span>${tools}`;
          })()
        : "";
      const grimy = key === "maintain" ? grimyMembers() : [];
      const grimeChip = grimy.length
        ? `<span class="exp-result exp-bad" data-tooltip="${esc(grimy.map(a => `${a.name}: ${loc(`Weather.Grime.${grimeOn(a)}.Name`)}`).join(" | "))}"><i class="${GRIME[grimeOn(grimy[0])].icon}"></i> ${esc(loc(grimy.length === 1 ? "Camp.GrimeOne" : "Camp.GrimeMany", { n: grimy.length }))}</span>`
        : "";
      const readBooks = key === "read" ? voloBooksOf(actor) : [];
      const curReadTarget = key === "read" ? readTargetOf(actor, s) : null;
      const readSel = key === "read" && canEdit && readBooks.length > 1
        ? ` <select data-read-target="${actor.id}">${readBooks.map(b => `<option value="${esc(b.key)}"${b.key === curReadTarget?.key ? " selected" : ""}>${esc(b.short)} (${b.days}/${b.total})</option>`).join("")}</select>`
        : "";
      const readChip = key === "read" && curReadTarget
        ? `<span class="exp-result exp-good" data-tooltip="${esc(loc("Camp.ReadHint", { reward: curReadTarget.reward ?? "" }))}"><i class="fa-solid fa-book-skull"></i> ${esc(curReadTarget.short)} (${curReadTarget.days}/${curReadTarget.total})</span>`
        : "";
      const potChips = [
        restSpec ? `<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${restSpec.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc(`Potion.${restSpec.key}.Short`))}</span>` : "",
        watchSpec ? `<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${watchSpec.key}.Desc`))}"><i class="fa-solid fa-eye"></i> ${esc(loc(`Potion.${watchSpec.key}.Short`))}</span>` : "",
        expSpec?.tier >= 3 ? `<span class="exp-result exp-good" data-tooltip="${esc(loc(`Potion.${expSpec.key}.Desc`))}"><i class="fa-solid fa-flask"></i> ${esc(loc(`Potion.${expSpec.key}.Short`))}</span>` : "",
        brewHerbs,
        tendChip,
        sickChip,
        vigilChip,
        wearChip,
        grimeChip,
        readChip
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
        + `<div class="xp-cell exp-camp-act">${sel}${brewSel}${wearSel}${readSel}<small class="xp-sub">${esc(dcLabel)}</small>${potChips ? ` <span class="exp-camp-chips">${potChips}</span>` : ""}</div><div class="xp-cell exp-camp-res">${tail}</div><div class="xp-cell exp-camp-watch">${watch}</div></div>`
        + (march.has(actor.id) ? this.#marchHTML(actor, march.get(actor.id), s, ctx) : "")
        + this.#maintHTML(actor, s, open, gm);
    });
    // El guía constructo no elige actividad, pero el mantenimiento también le toca.
    for (const a of constructs()) if (!members().some(m => m.id === a.id)) rows.push(this.#maintHTML(a, s, open, gm));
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
      + (() => {
        const counts = {};
        for (const shift of (s.camp.watches ?? [])) for (const id of shift) counts[id] = (counts[id] || 0) + 1;
        const multi = Object.entries(counts).filter(([, n]) => n >= 2).map(([id, n]) => {
          const a = game.actors.get(id);
          if (!a) return null;
          const gf = hasGreatFortitude(a);
          return loc(gf ? "Camp.WatchMultiGF" : "Camp.WatchMultiNormal", { name: a.name, n });
        }).filter(Boolean);
        return multi.length ? `<div class="xp-note is-amber"><i class="fa-solid fa-moon" inert></i><span>${esc(multi.join(" · "))}</span></div>` : "";
      })()
      + incenseCampHTML(s, { gm, open }) }));

    out.push(vigilHTML(s, { open }));
    out.push(this.#potionsHTML(s, ctx, open, gm));
    out.push(this.#magicHTML(s, open, gm, ctx));

    const g = campGains(s);
    const mw = (s.camp.magic ?? []).reduce((n, m) => n + (Number(m.water) || 0), 0), mf = (s.camp.magic ?? []).reduce((n, m) => n + (Number(m.food) || 0), 0);
    const magicNote = mw || mf ? ` · <span class="exp-magic-note"><i class="fa-solid fa-wand-sparkles"></i> ${esc([mw ? loc("Camp.Water", { n: mw }) : "", mf ? loc("Magic.Days", { n: mf }) : ""].filter(Boolean).join(" · "))}</span>` : "";
    // Lo que ponen el guía, su rama y los legados, con su nombre.
    const fromGuide = open ? [...guideNumberParts("supplyFood").map(p => `${p.label}: ${loc("Camp.Food", { n: p.value })}`), ...guideNumberParts("supplyWater").map(p => `${p.label}: ${loc("Camp.Water", { n: p.value })}`)] : [];
    const guideNote = fromGuide.length ? `<p class="xp-sub"><i class="fa-solid fa-person-hiking" inert></i> ${esc(fromGuide.join(" · "))}</p>` : "";
    let freshWarn = "";
    if (ctx.rules?.extras?.freshFood !== false && g.food > 0) {
      const totalFoodNeed = members().reduce((sum, a) => sum + (needsFor(a, s.weather ?? {}, ctx.rules)?.food ?? 0), 0);
      const surplus = Math.round((g.food - totalFoodNeed) * 100) / 100;
      if (surplus > 0) freshWarn = `<div class="xp-note is-amber"><i class="fa-solid fa-drumstick-bite" inert></i><span>${esc(`${loc("Camp.FreshWarn", { surplus, total: g.food })} ${dryHint(ctx, s)}`)}</span></div>`;
    }
    let pendingWarn = "", pendingFoot = "";
    if (gm && open) {
      const pending = members().filter(a => participates(a) && !s.camp.results[a.id] && s.camp?.assist?.[a.id] !== "__sf_shelter" && s.camp?.assist?.[a.id] !== "__sf_fire").length;
      if (pending > 0) pendingFoot = `<span class="exp-camp-pending"><i class="fa-solid fa-hourglass-half" inert></i> ${esc(loc(pending === 1 ? "Camp.PendingOne" : "Camp.PendingMany", { n: pending }))}</span>`;
    }
    const buttons = [];
    if (gm && open) {
      if (shelterDC(ctx.weather, { meatgrinder: isMeatgrinder() })) buttons.push(xpBtn({ action: "shelterFire", icon: "fa-solid fa-tent", label: loc("Camp.ShelterFire.Button"), tip: loc("Camp.ShelterFire.Tooltip", { n: getReserve().tinderbox ?? 0, mg: isMeatgrinder() ? loc("Camp.ShelterFire.MeatgrinderTag") : "" }) }));
      buttons.push(xpBtn({ action: "rollAbsent", icon: "fa-solid fa-user-slash", label: loc("Camp.RollAbsent"), tip: loc("Tip.rollAbsent") }));
      buttons.push(xpBtn({ action: "resolve", icon: "fa-solid fa-fire", label: loc("Panel.ResolveCamp"), tip: loc("Tip.resolveCamp"), primary: true }));
    }
    out.push(xpSection({ icon: "fa-solid fa-basket-shopping", title: loc("Camp.SecSummary"), cls: "exp-camp-summary", body: ""
      + `<p class="exp-camp-gains"><i class="fa-solid fa-basket-shopping"></i> ${esc(loc("Camp.Gains", { food: g.food, water: g.water, raw: g.raw }))}${g.feed ? ` · ${esc(loc("Camp.GainsFeed", { n: g.feed }))}` : ""}${magicNote}${g.caches ? ` · <strong>${esc(loc("Camp.CacheFound"))}</strong>` : ""}</p>`
      + guideNote + freshWarn + pendingWarn }));
    out.push(activityGuideHTML("camp", ctx));
    const shelterBanner = this.#shelterBannerHTML(s, ctx, open, gm);
    return `<div class="xp-frame exp-camp">${plaque}${guide}<div class="xp-body">${shelterBanner}${out.join("")}</div>${buttons.length ? xpFoot({ left: pendingFoot, buttons }) : ""}</div>`;

  }

  /** El sitio: guardarlo con un nombre o, si ya lo tiene, sus mejoras y la obra. */
  #homeHTML(open, gm) {
    if (!campsOn()) return "";
    const camp = homeTonight();
    if (!camp) return open && gm ? `<div class="xp-note exp-home-new"><i class="fa-solid fa-flag" inert></i><span>${esc(loc("NamedCamp.Offer"))}</span>${xpBtn({ action: "nameCamp", icon: "fa-solid fa-flag", label: loc("NamedCamp.Found"), tip: loc("Tip.campFound") })}</div>` : "";
    return xpSection({ icon: "fa-solid fa-campground", title: camp.name, hint: loc("NamedCamp.Nights", { n: camp.nights ?? 0 }),
      tools: gm && open && campHas("stash", camp) ? xpBtn({ action: "campStash", icon: "fa-solid fa-box-archive", label: loc("NamedCamp.Stash") }) : "",
      body: upgradesHTML(camp) + (gm && open ? projectSelect(camp) : "") + (camp.project ? `<p class="xp-sub">${esc(loc("NamedCamp.BuildHint"))}</p>` : "") });
  }

  #potionsHTML(s, ctx, open, gm) {
    if (ctx.rules.extras?.expeditionPotions === false) return "";
    const rows = [];
    for (const actor of members()) {
      if (!gm && !actor.isOwner) continue;
      for (const p of potionItemsOf(actor, ["watcher", "restorative", "seeker", "shelterer", "acclimate"])) {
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
        else if (src.key === "goodberry" && readRules().extras?.altGoodberry !== false) tail = `<span class="exp-muted"><i class="fa-solid fa-seedling"></i> ${esc(loc("Berry.ViaActivity"))}</span>`;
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

  /** Línea del forrajeo en marcha (solo lectura en el campamento: las tiradas de marcha se resuelven durante el día). */
  #marchHTML(actor, key, s, ctx) {
    const result = s.camp.march?.[actor.id];
    const dc = activityDC(key, ctx);
    const skill = ACTIVITIES[key]?.skill === "best" ? "prcInv" : (ACTIVITIES[key]?.skill ?? "sur");
    const tail = result
      ? this.#resultChip(result)
      : `<span class="exp-muted">${esc(loc("Camp.MarchSkipped"))}</span>`;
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
    const wage = onHisWage(actor), care = careOf(actor);
    if (open && care.hands && by?.id === actor.id) warn.push(loc("Maint.AloneWarn", { n: Math.max(1, wear) }));
    if (open && !wage && purseCp(actor) < care.gp * 100) warn.push(loc("Maint.PoorCost", { gp: care.gp }));
    const info = wear ? loc("Maint.Current", { n: wear }) : "";
    return `<div class="exp-camp-maint${warn.length ? " exp-warnline" : ""}"><i class="fa-solid fa-screwdriver-wrench"></i>`
      + `<span>${esc(loc(wage ? "Maint.LineWage" : "Maint.LineCost", { name: actor.name, gp: care.gp }))}</span>${who}`
      + `<small class="${warn.length ? "exp-bad" : "exp-muted"}">${esc([...warn, info].filter(Boolean).join(" · "))}</small></div>`;
  }




  #sfSelection(s, party = members()) {
    const chars = party.filter(a => a.type === "character");
    const pool = chars.length ? chars : party;
    const sorted = [...pool].sort((a, b) => (Number(b.system?.skills?.sur?.total) || 0) - (Number(a.system?.skills?.sur?.total) || 0));
    const sf = s.camp?.shelterFire && !s.camp.shelterFire.resolved ? s.camp.shelterFire : null;
    const plan = s.camp?.shelterPlan ?? {};
    const shelterId = sf?.actorId ?? plan.shelterActorId ?? pool.find(a => s.camp?.choices?.[a.id] === "shelter")?.id ?? sorted[0]?.id ?? null;
    const shelterActor = pool.find(a => a.id === shelterId) ?? sorted[0] ?? null;
    const fireId = sf?.fireActorId ?? plan.fireActorId ?? pool.find(a => a.id !== shelterActor?.id && s.camp?.choices?.[a.id] === "camp")?.id ?? sorted.find(a => a.id !== shelterActor?.id)?.id ?? shelterActor?.id ?? null;
    const fireActor = pool.find(a => a.id === fireId) ?? shelterActor ?? null;
    let shelterHelperId = sf?.shelter?.helperId ?? plan.shelterHelperId ?? null;
    let fireHelperId = sf?.fire?.helperId ?? plan.fireHelperId ?? null;
    if (shelterHelperId === shelterActor?.id || !pool.some(a => a.id === shelterHelperId)) shelterHelperId = null;
    if (fireHelperId === fireActor?.id || fireHelperId === shelterHelperId || !pool.some(a => a.id === fireHelperId)) fireHelperId = null;
    const extraTinderboxes = Math.max(0, Math.min(2, Number(plan.extraTinderboxes) || 0));
    return { pool: sorted, shelterActor, fireActor, shelterHelperId, fireHelperId, extraTinderboxes };
  }

  #shelterBannerHTML(s, ctx, open, gm) {
    const shDC = shelterDC(ctx.weather, { meatgrinder: isMeatgrinder() });
    if (!shDC) return "";
    const sf = s.camp?.shelterFire;
    const res = s.camp?.shelter;
    if (res && sf?.resolved) {
      const shBadge = res.success
        ? `<span class="exp-result exp-good"><i class="fa-solid fa-tent"></i> ${esc(loc("Camp.ShelterFire.LogOk"))}</span>`
        : `<span class="exp-result exp-bad"><i class="fa-solid fa-tent"></i> ${esc(loc("Camp.ShelterFire.LogFail"))}</span>`;
      const fireBadge = res.fireLit
        ? `<span class="exp-result exp-good"><i class="fa-solid fa-fire"></i> ${esc(loc("Camp.ShelterFire.LogLit"))}</span>`
        : `<span class="exp-result exp-bad"><i class="fa-solid fa-fire-flame-simple"></i> ${esc(loc("Camp.ShelterFire.LogOut"))}</span>`;
      const cons = (sf.consequences ?? []).filter(Boolean);
      const consLine = cons.length ? ` <span class="exp-sf-cons-inline">${esc(cons.join(" · "))}</span>` : "";
      const hasRisk = !res.success || !res.fireLit;
      const woundedN = hasRisk ? partyWoundSummary().total : 0;
      const sickN = hasRisk ? sickMembers().length : 0;
      const riskNote = (hasRisk && (woundedN > 0 || sickN > 0))
        ? `<div class="xp-note is-amber"><i class="fa-solid fa-kit-medical" inert></i><span>${esc(loc("Camp.ShelterFire.DampRiskNote", { w: woundedN, s: sickN }))}</span></div>`
        : "";
      return `<div class="xp-note"><i class="fa-solid fa-tent" inert></i><span>${shBadge} ${fireBadge}${consLine}</span></div>${riskNote}`;
    }

    const party = members();
    const sel = this.#sfSelection(s, party);
    const reserve = getReserve();
    const pending = sf && !sf.resolved ? sf : null;
    const preview = pending
      ? { p: pending, gear: inspectShelterGear(party), tinderPlan: pending.tinderPlan }
      : buildPendingState({
          actor: sel.shelterActor,
          fireActor: sel.fireActor,
          shelterHelperId: sel.shelterHelperId,
          fireHelperId: sel.fireHelperId,
          actors: party,
          weather: ctx.weather,
          rules: ctx.rules,
          meatgrinder: isMeatgrinder(),
          extraTinderboxes: sel.extraTinderboxes,
          reserve
        });
    const p = preview?.p ?? null;
    if (!p) return "";

    const dcWord = (globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD";
    const shRolled = isPartRolled(p.shelter);
    const fireRolled = isPartRolled(p.fire);
    const shOk = shelterOutcome(p);
    const shTotal = totalOf(p.shelter);
    const fireTotal = totalOf(p.fire);
    const curFireDC = liveFireDC(p);

    const opts = (selectedId) => sel.pool.map(a => {
      const b = Number(a.system?.skills?.sur?.total) || 0;
      return `<option value="${a.id}"${a.id === selectedId ? " selected" : ""}>${esc(a.name)} (${b >= 0 ? "+" : ""}${b})</option>`;
    }).join("");

    const helperOpts = (excludeId, otherHelperId, selectedId) => {
      const list = sel.pool.filter(a => a.id !== excludeId && a.id !== otherHelperId);
      const items = list.map(a => {
        const b = Number(a.system?.skills?.sur?.total) || 0;
        const die = sfHelpDie(b);
        return `<option value="${a.id}"${a.id === selectedId ? " selected" : ""}>${esc(a.name)} (${b >= 0 ? "+" : ""}${b} · +${die})</option>`;
      }).join("");
      return `<option value="">${esc(loc("Camp.ShelterFire.NoHelper"))}</option>${items}`;
    };

    const canAssignSh = open && !shRolled && (gm || sel.pool.some(a => a.isOwner));
    const canAssignFire = open && !fireRolled && (gm || sel.pool.some(a => a.isOwner));
    const canRollSh = open && !shRolled && (gm || !!sel.shelterActor?.isOwner);
    const canRollFire = open && !fireRolled && (gm || !!sel.fireActor?.isOwner);
    const canAddSh = open && pending && shRolled && (gm || !!sel.shelterActor?.isOwner);
    const canAddFire = open && pending && fireRolled && (gm || !!sel.fireActor?.isOwner);

    const shTone = !shRolled ? "" : (shOk ? "is-good" : (p.shelter.dc - shTotal >= 5 ? "is-bad" : "is-warn"));
    const shBadge = !shRolled
      ? `<span class="exp-result exp-pending-pill">${esc(dcWord)} ${p.shelter.dc}</span>`
      : `<span class="exp-result ${shOk ? "exp-good" : "exp-bad"}"><i class="fa-solid ${shOk ? "fa-check" : "fa-xmark"}"></i> ${shTotal}/${dcWord} ${p.shelter.dc}</span>`;
    const fireBadge = !fireRolled
      ? `<span class="exp-result exp-pending-pill">${esc(dcWord)} ${curFireDC}</span>`
      : `<span class="exp-result ${fireTotal >= curFireDC ? "exp-good" : "exp-bad"}"><i class="fa-solid ${fireTotal >= curFireDC ? "fa-check" : "fa-xmark"}"></i> ${fireTotal}/${dcWord} ${curFireDC}</span>`;

    const shGearHint = preview.gear?.labels?.length ? ` · ${loc("Camp.ShelterFire.GearDetected", { list: preview.gear.labels.join(", ") })}` : "";
    const fireDepHint = shOk === true
      ? loc("Camp.ShelterFire.StepShelterOk", { bonus: -3 + (Number(p.fireBonusOnHold) || 0) })
      : shOk === false
        ? loc("Camp.ShelterFire.StepShelterFail")
        : loc("Camp.ShelterFire.StepAfterShelter");

    const tp = preview.tinderPlan;
    const availTinder = Number(reserve?.tinderbox ?? 0);
    const tinderSel = canAssignFire && tp?.mode !== "pitch" && tp?.mode !== "wet"
      ? `<div class="exp-sf-field"><label>${esc(loc("Camp.ShelterFire.TinderLabel"))}${availTinder > 0 ? ` <small>(${esc(loc("Camp.ShelterFire.TinderAvail", { n: availTinder }))})</small>` : ""}</label><select data-sf-tinder class="exp-sf-tinder-sel">`
        + `<option value="0"${sel.extraTinderboxes === 0 ? " selected" : ""}>${esc(loc("Camp.ShelterFire.TinderNormal"))}</option>`
        + `<option value="1"${sel.extraTinderboxes === 1 ? " selected" : ""}>${esc(loc("Camp.ShelterFire.TinderPlus1"))}</option>`
        + `<option value="2"${sel.extraTinderboxes === 2 ? " selected" : ""}>${esc(loc("Camp.ShelterFire.TinderPlus2"))}</option>`
        + `</select></div>`
      : (tp?.mode === "pitch"
        ? `<span class="exp-result exp-good"><i class="fa-solid fa-fire-flame-curved"></i> ${esc(loc("Camp.ShelterFire.TinderPitch"))}</span>`
        : tp?.mode === "wet"
          ? `<span class="exp-result exp-bad"><i class="fa-solid fa-droplet"></i> ${esc(loc("Camp.ShelterFire.TinderNoneShort"))}</span>`
          : "");

    const shHelperActor = sel.shelterHelperId ? game.actors.get(sel.shelterHelperId) : null;
    const fireHelperActor = sel.fireHelperId ? game.actors.get(sel.fireHelperId) : null;
    const shHelperCtrl = canAssignSh
      ? `<div class="exp-sf-field"><label><i class="fa-solid fa-handshake-angle" inert></i> ${esc(loc("Camp.ShelterFire.HelperLabel"))}</label><select data-sf-helper="shelter">${helperOpts(sel.shelterActor?.id, sel.fireHelperId, sel.shelterHelperId)}</select></div>`
      : (shHelperActor ? `<span class="exp-result exp-good"><i class="fa-solid fa-handshake-angle"></i> ${esc(loc("Camp.ShelterFire.HelperChip", { name: shHelperActor.name, die: sfHelpDie(Number(shHelperActor.system?.skills?.sur?.total) || 0) }))}</span>` : "");
    const fireHelperCtrl = canAssignFire
      ? `<div class="exp-sf-field"><label><i class="fa-solid fa-handshake-angle" inert></i> ${esc(loc("Camp.ShelterFire.HelperLabel"))}</label><select data-sf-helper="fire">${helperOpts(sel.fireActor?.id, sel.shelterHelperId, sel.fireHelperId)}</select></div>`
      : (fireHelperActor ? `<span class="exp-result exp-good"><i class="fa-solid fa-handshake-angle"></i> ${esc(loc("Camp.ShelterFire.HelperChip", { name: fireHelperActor.name, die: sfHelpDie(Number(fireHelperActor.system?.skills?.sur?.total) || 0) }))}</span>` : "");

    const shActions = [
      canRollSh ? `<button type="button" class="exp-btn exp-mini is-primary" data-action="rollSfPart" data-part="shelter"><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.ShelterFire.RollShelter"))}</button>`
        : (open && !shRolled && sel.shelterActor ? `<span class="exp-sf-wait-who"><i class="fa-solid fa-hourglass-half" inert></i> ${esc(loc("Camp.ShelterFire.WaitingFor", { name: sel.shelterActor.name }))}</span>` : ""),
      canAddSh ? `<button type="button" class="exp-btn exp-mini" data-action="addSfPart" data-part="shelter"><i class="fa-solid fa-plus"></i> ${esc(loc("Camp.ShelterFire.AddShort"))}</button>` : ""
    ].filter(Boolean).join(" ");

    const fireActions = [
      canRollFire ? `<button type="button" class="exp-btn exp-mini${shRolled ? " is-primary" : ""}" data-action="rollSfPart" data-part="fire"${!shRolled ? ` data-tooltip="${esc(loc("Camp.ShelterFire.StepAfterShelter"))}"` : ""}><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.ShelterFire.RollFire"))}</button>`
        : (open && !fireRolled && sel.fireActor ? `<span class="exp-sf-wait-who"><i class="fa-solid fa-hourglass-half" inert></i> ${esc(loc("Camp.ShelterFire.WaitingFor", { name: sel.fireActor.name }))}</span>` : ""),
      canAddFire ? `<button type="button" class="exp-btn exp-mini" data-action="addSfPart" data-part="fire"><i class="fa-solid fa-plus"></i> ${esc(loc("Camp.ShelterFire.AddShort"))}</button>` : ""
    ].filter(Boolean).join(" ");

    const wLabel = ctx.weather?.label ?? (ctx.weather?.id ? loc(`Weather.${ctx.weather.id}`) : "");
    const wMods = [];
    const shMod = Number(p.shelter?.dcParts?.find?.(x => x.source === "weather")?.value ?? 0);
    const fiMod = Number(p.fire?.dcParts?.find?.(x => x.source === "weather")?.value ?? 0);
    if (shMod) wMods.push(`${shMod > 0 ? "+" : ""}${shMod} ${dcWord} ${loc("Camp.ShelterFire.StepShelter")}`);
    if (fiMod) wMods.push(`${fiMod > 0 ? "+" : ""}${fiMod} ${dcWord} ${loc("Camp.ShelterFire.StepFire")}`);
    const weatherChip = wLabel
      ? `<span class="exp-result exp-sf-weather" data-tooltip="${esc(wMods.length ? wMods.join(" · ") : loc("Camp.ShelterFire.WeatherNeutral"))}"><i class="fa-solid fa-cloud-rain" inert></i> ${esc(wLabel)}${wMods.length ? ` (${esc(wMods.join(" · "))})` : ""}</span>`
      : "";
    const doneCount = (shRolled ? 1 : 0) + (fireRolled ? 1 : 0);
    const bothRolled = doneCount === 2;
    const progressChip = `<span class="exp-result ${bothRolled ? "exp-good" : "exp-pending-pill"}">${esc(loc(bothRolled ? "Camp.ShelterFire.ProgressReady" : "Camp.ShelterFire.ProgressCount", { n: doneCount }))}</span>`;
    const tools = `${weatherChip}${progressChip}${gm && open
      ? (bothRolled
          ? xpBtn({ action: "resolveSf", icon: "fa-solid fa-check-double", label: loc("Camp.ShelterFire.ResolveBtn"), primary: true })
          : (!pending ? xpBtn({ action: "shelterFire", icon: "fa-solid fa-paper-plane", label: loc("Camp.ShelterFire.SendCardBtn") }) : ""))
      : ""}`;

    const extraGear = partyGearSummary(party);
    const extraLine = extraGear.length ? `<div class="exp-sf-extra-gear"><i class="fa-solid fa-backpack" inert></i><span>${esc(loc("Camp.GearSummary", { list: extraGear.join(" · ") }))}</span></div>` : "";
    const helpNote = (canAssignSh || canAssignFire)
      ? `<div class="exp-sf-help-note"><i class="fa-solid fa-circle-info" inert></i><span>${esc(loc("Camp.ShelterFire.HelperCostsHint"))}</span></div>`
      : "";

    const body = `<div class="exp-sf-panel">`
      + `<div class="exp-sf-step ${shTone}" data-sf-step="shelter">`
      +   `<div class="exp-sf-step-head">`
      +     `<span class="exp-sf-step-num">1</span>`
      +     `<div class="exp-sf-step-title"><strong><i class="fa-solid fa-tent" inert></i> ${esc(loc("Camp.ShelterFire.StepShelter"))}</strong><small>${esc(loc("Camp.ShelterFire.ShelterHint") + shGearHint)}</small></div>`
      +     shBadge
      +   `</div>`
      +   `<div class="exp-sf-step-controls">`
      +     (canAssignSh ? `<div class="exp-sf-field"><label>${esc(loc("Camp.ShelterFire.LeadLabel"))}</label><select data-sf-actor="shelter">${opts(sel.shelterActor?.id)}</select></div>` : `<span class="exp-sf-who-ro"><strong>${esc(sel.shelterActor?.name ?? "—")}</strong></span>`)
      +     shHelperCtrl
      +     `<div class="exp-sf-step-actions">${shActions}</div>`
      +   `</div>`
      + `</div>`
      + `<div class="exp-sf-step ${!shRolled ? "is-next" : (fireRolled ? (fireTotal >= curFireDC ? "is-good" : "is-bad") : "")}" data-sf-step="fire">`
      +   `<div class="exp-sf-step-head">`
      +     `<span class="exp-sf-step-num">2</span>`
      +     `<div class="exp-sf-step-title"><strong><i class="fa-solid fa-fire" inert></i> ${esc(loc("Camp.ShelterFire.StepFire"))}</strong><small class="${shOk === true ? "is-good" : (shOk === false ? "is-warn" : "")}">${esc(fireDepHint)}</small></div>`
      +     fireBadge
      +   `</div>`
      +   `<div class="exp-sf-step-controls">`
      +     (canAssignFire ? `<div class="exp-sf-field"><label>${esc(loc("Camp.ShelterFire.LeadLabel"))}</label><select data-sf-actor="fire">${opts(sel.fireActor?.id)}</select></div>` : `<span class="exp-sf-who-ro"><strong>${esc(sel.fireActor?.name ?? "—")}</strong></span>`)
      +     fireHelperCtrl
      +     tinderSel
      +     `<div class="exp-sf-step-actions">${fireActions}</div>`
      +   `</div>`
      + `</div>`
      + helpNote
      + extraLine
      + `</div>`;

    return xpSection({ icon: "fa-solid fa-tent", title: loc("Camp.ShelterFire.SecTitle"), cls: "exp-sf-section", tools, body });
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
    // Lo que hiervan esta noche ya cuenta como limpia.
    const spill = readRules().extras?.waterRoom === false ? null : (willPurify ? fitWater(totalStored, 0) : fitWater(r.water, r.raw)).lost, n = spill ? Math.round((spill.water + spill.raw) * 100) / 100 : 0;
    const spillText = n > 0 ? ` <span class="exp-result exp-bad"><i class="fa-solid fa-droplet-slash"></i> ${esc(loc("Camp.WaterSpill", { n }))}</span>` : "";
    const btn = open
      ? `<button type="button" class="exp-btn exp-mini" data-action="fillWater" data-tooltip="${esc(loc("Camp.FillWaterHint"))}"><i class="fa-solid fa-fill-drip"></i> ${esc(loc("Camp.FillWaterBtn"))}</button>`
      : "";
    return `<div class="exp-camp-water"><i class="fa-solid fa-droplet"></i><span>${esc(loc("Camp.WaterReserve", { water: r.water, raw: r.raw }))}${capText}${rawBadge}${spillText}</span>${btn}</div>`;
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
    if (readRules().extras?.waterRoom === false) return fillWater(answer);
    // Limpia y sin hervir, cada una en lo suyo. Si no cabe aparte, que lo decidan ellos.
    const p = pourPlan(answer.kind, answer.gallons);
    if (p.apart >= answer.gallons) return fillWater(answer);
    const how = await expDialog("wait", {
      title: loc("Camp.FillWaterTitle"), icon: "fa-solid fa-bacteria", width: 440, rejectClose: false,
      lead: [loc("Camp.PourTight", { n: p.apart }), p.mixed ? loc("Camp.PourMix", { n: p.mixed, bad: p.spoiled }) : ""].filter(Boolean).join(" "),
      buttons: [...(p.apart > 0 ? [{ action: "apart", label: loc("Camp.PourApart", { n: p.apart }), icon: "fa-solid fa-droplet", default: true }] : []), ...(p.mixed ? [{ action: "mix", label: loc("Camp.PourTogether"), icon: "fa-solid fa-bacteria" }] : []),
        { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", default: !p.apart }]
    });
    return how === "apart" || how === "mix" ? fillWater({ ...answer, how }) : null;
  }

  #resultChip(r) {
    const gains = gainsText(r);
    const head = r.total == null ? "" : `${r.total} / ${r.dc} · `;
    const why = r.why?.length ? ` <small class="exp-why">(${esc(loc("Why.Short", { why: r.why.join(", ") }))})</small>` : "";
    return `<span class="xp-stamp ${r.success ? "is-ok" : "is-fail"}"><i class="fa-solid ${r.success ? "fa-check" : "fa-xmark"}" inert></i> ${esc(head)}${esc(gains || loc(r.success ? "Camp.Done" : "Camp.Failed"))}${why}</span>`;
  }

  _replaceHTML(result, content) {
    const scroller = () => content.querySelector(".xp-body") ?? content;
    const top = scroller().scrollTop;
    content.innerHTML = result;
    scroller().scrollTop = top;
    requestAnimationFrame(() => { scroller().scrollTop = top; });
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
    el.querySelectorAll("[data-read-target]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setReadTarget(sel.dataset.readTarget, sel.value); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelectorAll("[data-wear-target]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setWearTarget(sel.dataset.wearTarget, sel.value); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelectorAll("[data-camp-project]").forEach(sel => sel.addEventListener("change", async () => {
      try { await setProject(sel.dataset.campProject, sel.value); } catch (err) { ui.notifications.error(err.message); }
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
    el.querySelectorAll("[data-sf-actor]").forEach(sel => sel.addEventListener("change", async () => {
      const patch = sel.dataset.sfActor === "fire" ? { fireActorId: sel.value || null } : { shelterActorId: sel.value || null };
      try { await setShelterPlan(patch); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelectorAll("[data-sf-helper]").forEach(sel => sel.addEventListener("change", async () => {
      const patch = sel.dataset.sfHelper === "fire" ? { fireHelperId: sel.value || null } : { shelterHelperId: sel.value || null };
      try { await setShelterPlan(patch); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    }));
    el.querySelector("[data-sf-tinder]")?.addEventListener("change", async (ev) => {
      try { await setShelterPlan({ extraTinderboxes: Number(ev.currentTarget.value) || 0 }); } catch (err) { ui.notifications.error(err.message); }
      this.render();
    });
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
