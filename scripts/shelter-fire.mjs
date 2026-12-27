/**
 * Refugio y fuego (v1.50.48):
 *  1. Permite enviar una tarjeta al chat para que CADA jugador dueño tire su propia prueba
 *     (Refugio y Fuego por separado, botones `owner-only`, con respaldo del DJ para ausentes).
 *  2. Recalcula en vivo la CD del fuego en cuanto se tira el Refugio (−3 CD si aguanta, más bono de lona).
 *  3. Mantiene `rollShelterFire(...)` para tirar ambas de golpe (DJ o actividad individual).
 *  4. Detecta equipo de refugio (lona impermeable, hamaca con dosel, yesca resinosa impermeable).
 *  5. Persiste estado pendiente y gasto de yesqueros por socket (`asGM`), con validación de permisos.
 *  6. Al resolver:
 *     - Fallo 1–4 → salvación de escalofrío (CON) por el grupo (+1 cansancio si falla), equipo empapado y
 *       posible +1 desgaste en 1 miembro expuesto.
 *     - Fallo 5+ → +2 cansancio directo al grupo, equipo empapado, +1 desgaste en hasta 2 miembros expuestos
 *       y armas de pólvora expuestas mojadas (si Armas Ampliadas está activo).
 *     - Fuego fallado → `camp.shelter.fireLit = false` (impide hervir agua en `boiling()`).
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { managedMessage } from "./compat.mjs";
import { placeBonus, placeLabels } from "./place-bonus.mjs";
import { asGM, register } from "./socket.mjs";
import { getState, log, updateState } from "./state.mjs";
import { hasFlaw } from "./temper.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { addExhaustion, askRollAdd, requestSaves } from "./saves.mjs";
import { consumeTinderboxes, shelterDC, tinderboxCount, weatherEffects } from "./weather.mjs";
import { adjustGearWear, gearWearInfo, isWeatherProtectedByAA } from "./weather-day.mjs";
import { cleanGrime } from "./gear-grime.mjs";
import { consumePitchTinder, hasCanopyHammock, inspectShelterGear, spendPitchOil } from "./data/shelter-gear.mjs";
import { activePotions, potionSpec } from "./data/potions.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** Quien ayuda, salvo que hoy esté «Huraño» (moral de cada uno). */
const canHelp = (id) => (id && !hasFlaw(game.actors.get(id), "aloof") ? id : null);
/** Dado de ayuda escalado según el modificador de Supervivencia del ayudante (misma escala que campHelpDie). */
export function sfHelpDie(mod = 0) {
  const m = Number(mod) || 0;
  if (m >= 6) return "1d10";
  if (m >= 4) return "1d8";
  if (m >= 2) return "1d6";
  return "1d4";
}

/** Tira el dado de ayuda de un ayudante asignado a Refugio o Fuego. */
async function rollSfHelpDie(helperActor, part) {
  if (!helperActor) return null;
  const mod = Number(helperActor.system?.skills?.sur?.total ?? helperActor.system?.abilities?.wis?.mod ?? 0);
  const formula = sfHelpDie(mod);
  const roll = await new Roll(formula).evaluate();
  const value = Number(roll.total) || 0;
  await roll.toMessage?.({
    speaker: ChatMessage.getSpeaker?.({ actor: helperActor }),
    flavor: loc("Camp.ShelterFire.HelpFlavor", {
      name: helperActor.name,
      part: loc(`Camp.ShelterFire.${part === "shelter" ? "Shelter" : "Fire"}`),
      formula
    })
  });
  return { formula, value, reason: loc("Camp.ShelterFire.HelpReason", { name: helperActor.name }) };
}

const sum = (part) => (part?.adds ?? []).reduce((n, a) => n + (Number(a.value) || 0), 0);
export const isPartRolled = (part) => !!(part && part.base !== null && part.base !== undefined);
export const totalOf = (part) => (isPartRolled(part) ? (Number(part.base) || 0) + sum(part) : null);

/** Prueba de Supervivencia de dnd5e con cuadro de tirada (permite ventaja/desventaja y bonos). */
async function rollSurvival(actor, dc, flavor) {
  if (typeof actor?.rollSkill === "function") {
    const rolls = await actor.rollSkill({ skill: "sur", target: dc }, { configure: true }, managedMessage({ data: { flavor } }));
    if (rolls === null || rolls === undefined || (Array.isArray(rolls) && !rolls.length)) return null;
    const roll = Array.isArray(rolls) ? rolls[0] : rolls;
    if (roll?.total != null) return Number(roll.total);
    return null;
  }
  const mod = Number(actor?.system?.skills?.sur?.total ?? actor?.system?.abilities?.wis?.mod ?? 0);
  return Number((await new Roll(`1d20 + ${mod}`).evaluate()).total);
}

/** Calcula qué yesquero se usará y el modificador exacto de CD (misma lógica para vista previa y gasto). */
export function planTinder({ actor, actors, extraTinderboxes, reserve, useTinderbox, gear }) {
  if (!useTinderbox) return { mode: "none", available: 0, consumed: 0, dcMod: 0, fromReserve: false, pitch: false };
  if (gear?.pitchTinderItem && gear?.pitchTinderOwner) {
    return { mode: "pitch", available: Number(gear.pitchTinderItem.system?.quantity ?? 1), consumed: 1, dcMod: -3, fromReserve: false, pitch: true, bearerId: gear.pitchTinderOwner.id ?? null, bearerName: gear.pitchTinderOwner.name ?? null };
  }
  const wantExtra = Math.max(0, Math.min(2, Number(extraTinderboxes) || 0));
  const reserveCount = Math.max(0, Number(reserve?.tinderbox ?? 0));
  if (reserveCount > 0) {
    const toSpend = Math.min(reserveCount, 1 + wantExtra);
    return { mode: "reserve", available: reserveCount, consumed: toSpend, dcMod: Math.max(0, toSpend - 1) * -2, fromReserve: true, pitch: false };
  }
  const bearer = [actor, ...(Array.isArray(actors) ? actors : [])].find(a => tinderboxCount(a) > 0) ?? null;
  if (bearer) {
    const avail = tinderboxCount(bearer);
    const toSpend = Math.min(avail, 1 + wantExtra);
    return { mode: "actor", available: avail, consumed: toSpend, dcMod: Math.max(0, toSpend - 1) * -2, fromReserve: false, pitch: false, bearerId: bearer.id ?? null, bearerName: bearer.name ?? null };
  }
  // Sin yesquero ni yesca resinosa bajo mal tiempo: +3 CD por frotar maderas húmedas.
  return { mode: "wet", available: 0, consumed: 0, dcMod: 3, fromReserve: false, pitch: false };
}

/** Gasta efectivamente los yesqueros (la reserva del grupo pasa por socket GM si lo tira un jugador). */
async function spendTinder(plan, { onSpendReserve = null, gear = null } = {}) {
  const bearer = plan.bearerId ? game.actors?.get?.(plan.bearerId) : null;
  if (plan.mode === "pitch") {
    const target = gear?.pitchTinderOwner ?? bearer;
    if (target) {
      const used = await consumePitchTinder(target, 1);
      return { available: plan.available, consumed: used, dcMod: used > 0 ? -3 : 3, fromReserve: false, pitch: true, bearerName: target.name ?? null };
    }
  }
  if (plan.mode === "reserve" && plan.consumed > 0) {
    if (game.user.isGM && typeof onSpendReserve === "function") await onSpendReserve(plan.consumed);
    else await asGM("shelterFireSpendTinder", { count: plan.consumed });
    return { available: plan.available, consumed: plan.consumed, dcMod: plan.dcMod, fromReserve: true, pitch: false };
  }
  if (plan.mode === "actor" && (plan.bearer || bearer)) {
    const target = plan.bearer ?? bearer;
    const used = await consumeTinderboxes(target, plan.consumed);
    return { available: plan.available, consumed: used, dcMod: Math.max(0, used - 1) * -2, fromReserve: false, pitch: false, bearerName: target.name ?? null };
  }
  return { available: plan.available, consumed: 0, dcMod: plan.dcMod, fromReserve: false, pitch: false };
}

/** CD final del fuego: base, refugio logrado (−3 + bono de lona si aguanta) y yesqueros. */
const fireDC = (p, shelterOk) => Math.max(5, p.fire.baseDC + (shelterOk ? -3 + (Number(p.fireBonusOnHold) || 0) : 0) + (p.fire.tinderMod ?? 0));

/** ¿El refugio ya se tiró y aguanta? (`null` si aún no se ha tirado). */
export function shelterOutcome(p) {
  if (!p?.shelter) return true;
  if (!isPartRolled(p.shelter)) return null;
  const t = totalOf(p.shelter);
  return t >= p.shelter.dc;
}

/** Calcula la CD actual del fuego (si el refugio ya se tiró y pasó, ya refleja la reducción). */
export function liveFireDC(p) {
  const shOk = shelterOutcome(p);
  return fireDC(p, shOk === true);
}

function helperPendingBadge(part, rolled) {
  if (rolled || !part?.helperId) return "";
  const helper = game.actors.get(part.helperId);
  if (!helper) return "";
  const mod = Number(helper.system?.skills?.sur?.total ?? helper.system?.abilities?.wis?.mod ?? 0);
  const die = sfHelpDie(mod);
  return `<div class="exp-sf-bonus-list"><span class="exp-sf-bonus-pill"><i class="fa-solid fa-handshake-angle"></i> ${esc(loc("Camp.ShelterFire.HelperChip", { name: helper.name, die }))}</span></div>`;
}

function addsBadges(part) {
  if (!part?.adds?.length) return "";
  return `<div class="exp-sf-bonus-list">${part.adds.map(a =>
    `<span class="exp-sf-bonus-pill">${esc(a.reason || a.formula)} <strong>${a.value >= 0 ? "+" : ""}${a.value}</strong></span>`
  ).join("")}</div>`;
}

/** Tarjeta de refugio y fuego (pendiente de tiradas, por resolver o resuelta). */
export function shelterFireHTML(p) {
  const actor = p.actorId ? game.actors.get(p.actorId) : null;
  const fireActor = p.fireActorId ? game.actors.get(p.fireActorId) : actor;
  const shOk = shelterOutcome(p);
  const shRolled = isPartRolled(p.shelter);
  const fireRolled = isPartRolled(p.fire);
  const dcWord = (globalThis.game?.i18n?.lang ?? "es").startsWith("en") ? "DC" : "CD";

  const blocks = [];

  if (p.shelter) {
    const t = totalOf(p.shelter);
    let badge = "";
    let score = "";
    let tone = "is-pending";
    if (!shRolled) {
      badge = `<span class="exp-sf-badge is-pending"><i class="fa-solid fa-clock"></i> ${esc(loc("Camp.ShelterFire.StatusPending"))}</span>`;
      score = `<span class="exp-sf-dc">${dcWord} ${p.shelter.dc}</span>`;
    } else if (!p.resolved) {
      const ok = t >= p.shelter.dc;
      const m = Math.max(0, p.shelter.dc - t);
      tone = ok ? "is-good" : (m >= 5 ? "is-bad" : "is-warn");
      badge = `<span class="exp-sf-badge ${tone}"><i class="fa-solid ${ok ? "fa-check" : "fa-xmark"}"></i> ${esc(loc(ok ? "Camp.ShelterFire.StatusOk" : (m >= 5 ? "Camp.ShelterFire.StatusBad" : "Camp.ShelterFire.StatusFail")))}</span>`;
      score = `<span class="exp-sf-score"><strong>${t}</strong> <small>/ ${dcWord} ${p.shelter.dc}</small></span>`;
    } else {
      const ok = !!p.shelter.success;
      const m = Number(p.shelter.margin) || 0;
      tone = ok ? "is-good" : "is-bad";
      const note = ok
        ? loc("Camp.ShelterFire.ShelterOkShort")
        : (m >= 5 ? loc("Camp.ShelterFire.ShelterBadShort", { m }) : loc("Camp.ShelterFire.ShelterChillShort"));
      badge = `<span class="exp-sf-badge ${tone}"><i class="fa-solid ${ok ? "fa-check" : "fa-xmark"}"></i> ${esc(note)}</span>`;
      score = `<span class="exp-sf-score"><strong>${t}</strong> <small>/ ${dcWord} ${p.shelter.dc}</small></span>`;
    }
    const actions = !p.resolved ? (
      !shRolled
        ? `<button type="button" class="exp-btn exp-sf-act-btn is-roll" data-action="exp-sf-roll" data-part="shelter" data-actor="${esc(p.actorId ?? "")}" data-owner-only><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.ShelterFire.RollShelter"))}</button>`
        : `<button type="button" class="exp-btn exp-sf-act-btn" data-action="exp-sf-add" data-part="shelter" data-actor="${esc(p.actorId ?? "")}" data-owner-only><i class="fa-solid fa-plus"></i> ${esc(loc("Camp.ShelterFire.AddShort"))}</button>`
    ) : "";
    blocks.push(
      `<section class="exp-sf-block ${tone}">`
      + `<div class="exp-sf-block-head"><span class="exp-sf-role"><i class="fa-solid fa-tent"></i> ${esc(loc("Camp.ShelterFire.Shelter"))}</span>${badge}</div>`
      + `<div class="exp-sf-block-body"><div class="exp-sf-who"><strong>${esc(actor?.name ?? loc("Camp.ShelterFire.Party"))}</strong>${score}</div>${actions}</div>`
      + `${helperPendingBadge(p.shelter, shRolled)}${addsBadges(p.shelter)}`
      + `</section>`
    );
  }

  if (p.fire) {
    const t = totalOf(p.fire);
    const curDC = p.resolved ? p.fire.dc : liveFireDC(p);
    const reducedDC = fireDC(p, true);
    const dcHint = !p.resolved && shOk === null && reducedDC < curDC
      ? ` <span class="exp-sf-dchint">(${dcWord} ${reducedDC} ${esc(loc("Camp.ShelterFire.IfHoldsShort"))})</span>`
      : (!p.resolved && shOk === true && reducedDC < fireDC(p, false)
        ? ` <span class="exp-sf-dchint is-good">(${esc(loc("Camp.ShelterFire.ShelterBonusApplied"))})</span>`
        : "");
    let badge = "";
    let score = "";
    let tone = "is-pending";
    if (!fireRolled) {
      badge = `<span class="exp-sf-badge is-pending"><i class="fa-solid fa-clock"></i> ${esc(loc("Camp.ShelterFire.StatusPending"))}</span>`;
      score = `<span class="exp-sf-dc">${dcWord} ${curDC}${dcHint}</span>`;
    } else if (!p.resolved) {
      const ok = t >= curDC;
      tone = ok ? "is-good" : "is-warn";
      badge = `<span class="exp-sf-badge ${tone}"><i class="fa-solid ${ok ? "fa-fire" : "fa-fire-flame-simple"}"></i> ${esc(loc(ok ? "Camp.ShelterFire.StatusLit" : "Camp.ShelterFire.StatusOut"))}</span>`;
      score = `<span class="exp-sf-score"><strong>${t}</strong> <small>/ ${dcWord} ${curDC}${dcHint}</small></span>`;
    } else {
      const ok = !!p.fire.success;
      tone = ok ? "is-good" : "is-bad";
      badge = `<span class="exp-sf-badge ${tone}"><i class="fa-solid ${ok ? "fa-fire" : "fa-fire-flame-simple"}"></i> ${esc(loc(ok ? "Camp.ShelterFire.FireOkShort" : "Camp.ShelterFire.FireOutShort", { boil: p.boilDC }))}</span>`;
      score = `<span class="exp-sf-score"><strong>${t}</strong> <small>/ ${dcWord} ${p.fire.dc}</small></span>`;
    }
    const actions = !p.resolved ? (
      !fireRolled
        ? `<button type="button" class="exp-btn exp-sf-act-btn is-roll" data-action="exp-sf-roll" data-part="fire" data-actor="${esc(fireActor?.id ?? p.actorId ?? "")}" data-owner-only><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.ShelterFire.RollFire"))}</button>`
        : `<button type="button" class="exp-btn exp-sf-act-btn" data-action="exp-sf-add" data-part="fire" data-actor="${esc(fireActor?.id ?? p.actorId ?? "")}" data-owner-only><i class="fa-solid fa-plus"></i> ${esc(loc("Camp.ShelterFire.AddShort"))}</button>`
    ) : "";
    blocks.push(
      `<section class="exp-sf-block ${tone}">`
      + `<div class="exp-sf-block-head"><span class="exp-sf-role"><i class="fa-solid fa-fire"></i> ${esc(loc("Camp.ShelterFire.Fire"))}</span>${badge}</div>`
      + `<div class="exp-sf-block-body"><div class="exp-sf-who"><strong>${esc(fireActor?.name ?? loc("Camp.ShelterFire.Party"))}</strong>${score}</div>${actions}</div>`
      + `${helperPendingBadge(p.fire, fireRolled)}${addsBadges(p.fire)}`
      + `</section>`
    );
  }

  const meta = [];
  if (p.gearLabels?.length) {
    meta.push(`<span class="exp-sf-chip is-good"><i class="fa-solid fa-toolbox"></i> ${esc(p.gearLabels.join(", "))}</span>`);
  }
  const tinder = p.tinder ?? p.tinderPlan ?? {};
  if (p.fire) {
    if (tinder.pitch && tinder.consumed > 0) {
      meta.push(`<span class="exp-sf-chip is-good"><i class="fa-solid fa-droplet-slash"></i> ${esc(loc(p.tinder ? "Camp.ShelterFire.PitchUsed" : "Camp.ShelterFire.PitchPlanned", { dc: tinder.dcMod }))}</span>`);
    } else if (tinder.consumed > 0) {
      const dcTxt = tinder.dcMod < 0 ? loc("Camp.ShelterFire.TinderDC", { n: tinder.dcMod }) : "";
      meta.push(`<span class="exp-sf-chip"><i class="fa-solid fa-fire-burner"></i> ${esc(loc(p.tinder ? "Camp.ShelterFire.TinderUsed" : "Camp.ShelterFire.TinderPlanned", { n: tinder.consumed, s: tinder.consumed === 1 ? "" : "s", dc: dcTxt }))}</span>`);
    } else if (tinder.dcMod > 0) {
      meta.push(`<span class="exp-sf-chip is-bad"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(loc("Camp.ShelterFire.TinderNone", { n: tinder.dcMod }))}</span>`);
    }
  }

  const consHTML = p.resolved && p.consequences?.length
    ? `<div class="exp-sf-cons"><i class="fa-solid fa-triangle-exclamation"></i> <span>${esc(p.consequences.join(" · "))}</span></div>`
    : "";

  const metaHTML = meta.length ? `<div class="exp-sf-meta">${meta.join("")}</div>` : "";
  const allRolled = (!p.shelter || shRolled) && (!p.fire || fireRolled);
  const buttons = p.resolved ? [] : [
    { action: "exp-sf-resolve", label: loc(allRolled ? "Save.Resolve" : "Camp.ShelterFire.ResolveWait"), icon: "fa-solid fa-gavel", gmOnly: true }
  ];

  const tone = !p.resolved ? "" : (p.exhaustion > 0 || (p.shelter && !p.shelter.success) || (p.fire && !p.fire.success) ? "warn" : "good");
  const subtitle = p.resolved
    ? loc("Camp.ShelterFire.SubtitleDone")
    : (allRolled ? loc("Save.AwaitResolve") : loc("Camp.ShelterFire.SubtitleWaiting"));

  return card({
    icon: "fa-solid fa-tent",
    kind: "shelter-fire",
    tone,
    buttons,
    title: loc("Camp.ShelterFire.CardTitle") + (p.mg ? ` · ${loc("Rules.Meatgrinder")}` : ""),
    subtitle,
    body: `<div class="exp-sf-grid">${blocks.join("")}</div>${metaHTML}${consHTML}`
  });
}

export function buildPendingState({ actor = null, fireActor = null, shelterHelperId = null, fireHelperId = null, actors = null, weather = null, rules = getRules(), meatgrinder = isMeatgrinder(), extraTinderboxes = 0, reserve = null, useTinderbox = true } = {}) {
  const mg = !!meatgrinder;
  const caveBonus = getState().camp?.dryCave ? -3 : 0;
  const partyList = Array.isArray(actors) && actors.length ? actors : (actor ? [actor] : []);
  const gear = inspectShelterGear(partyList);
  const rawShDC = shelterDC(weather, { meatgrinder: mg });
  const potShEntry = actor ? activePotions(getState(), actor.id)?.shelterer : null;
  const potSh = potShEntry?.key ? potionSpec(potShEntry.key) : null;
  const potShMod = Number(potSh?.shelterDCMod) || 0;
  if (potShMod) gear.labels.push(loc("Camp.ShelterFire.PotionShelter", { mod: potShMod }));
  gear.labels.push(...placeLabels());
  const shDC = rawShDC ? Math.max(5, rawShDC + caveBonus + gear.shelterBonus + potShMod + placeBonus("shelter")) : null;
  const rawFireDC = weatherEffects(weather ?? { sky: "light" }, rules, { meatgrinder: mg }).fireDC;
  const baseFireDC = rawFireDC ? Math.max(5, rawFireDC + caveBonus + placeBonus("fire")) : null;
  if (!shDC && !baseFireDC) return null;
  const fireRoller = fireActor ?? actor;
  const tinderPlan = baseFireDC ? planTinder({ actor: fireRoller, actors: partyList, extraTinderboxes, reserve, useTinderbox, gear }) : null;
  const targets = partyList.map(a => a.id);
  return {
    gear,
    tinderPlan,
    p: {
      actorId: actor?.id ?? null,
      fireActorId: fireRoller?.id ?? null,
      targets,
      mg,
      resolved: false,
      shelter: shDC ? { base: null, adds: [], dc: shDC, helperId: canHelp(shelterHelperId) } : null,
      fire: baseFireDC ? { base: null, adds: [], baseDC: baseFireDC, tinderMod: tinderPlan.dcMod, helperId: canHelp(fireHelperId) } : null,
      tinder: null,
      tinderPlan: tinderPlan ? { ...tinderPlan, bearer: undefined } : null,
      gearLabels: gear.labels,
      fireBonusOnHold: gear.fireBonusOnHold,
      shivDC: (Number(rules?.saves?.shivering) || 11) + (mg ? 2 : 0),
      boilDC: (Number(rules?.saves?.boil) || 12) + (mg ? 2 : 0),
      consequences: []
    }
  };
}

/**
 * Envía una tarjeta pendiente al chat para que cada jugador dueño tire su propia prueba
 * (Refugio y Fuego por separado). El DJ también puede tirar por los ausentes desde la misma tarjeta.
 */
export async function postShelterFireRequest(opts = {}) {
  const built = buildPendingState(opts);
  if (!built) return { needed: false };
  const { p } = built;
  const msg = await postCard(shelterFireHTML(p), { flags: { kind: "shelter-fire" } });
  p.messageId = msg?.id ?? null;
  await asGM("shelterFireSave", { p });
  return p;
}

/** Permite que el dueño del actor (o el DJ) tire una sola parte (`shelter` o `fire`) desde la tarjeta. */
export async function rollShelterFirePart(part) {
  const p = foundry.utils.deepClone(getState().camp?.shelterFire ?? null);
  if (!p || p.resolved || getState().phase !== PHASE.CAMP) throw new Error(loc("Camp.AddClosed"));
  if (!["shelter", "fire"].includes(part) || !p[part]) throw new Error(loc("Camp.AddNothing"));
  if (isPartRolled(p[part])) return p;
  const ownerId = part === "fire" && p.fireActorId ? p.fireActorId : p.actorId;
  const actor = game.actors.get(ownerId);
  if (!game.user.isGM && !actor?.testUserPermission?.(game.user, "OWNER")) throw new Error(loc("Errors.notOwner"));

  if (part === "shelter") {
    const shDC = p.shelter.dc;
    const shBase = await rollSurvival(actor, shDC, loc("Camp.ShelterFire.FlavorShelter", { dc: shDC }));
    if (shBase === null) return null;
    const helper = p.shelter?.helperId ? game.actors.get(p.shelter.helperId) : null;
    const helpAdd = helper ? await rollSfHelpDie(helper, "shelter") : null;
    return asGM("shelterFireRecordPart", { part: "shelter", base: shBase, tinder: null, helpAdd });
  }

  const curDC = liveFireDC(p);
  const fireBase = await rollSurvival(actor, curDC, loc("Camp.ShelterFire.FlavorFire", { dc: curDC }));
  if (fireBase === null) return null;
  let tinder = p.tinder ?? null;
  if (!tinder && p.tinderPlan) {
    const partyList = (p.targets ?? []).map(id => game.actors.get(id)).filter(Boolean);
    const gear = inspectShelterGear(partyList);
    tinder = await spendTinder(p.tinderPlan, { gear });
  }
  const helper = p.fire?.helperId ? game.actors.get(p.fire.helperId) : null;
  const helpAdd = helper ? await rollSfHelpDie(helper, "fire") : null;
  return asGM("shelterFireRecordPart", { part: "fire", base: fireBase, tinder, helpAdd });
}

async function onRecordPart({ part, base, tinder, helpAdd }, from) {
  const p = foundry.utils.deepClone(getState().camp?.shelterFire ?? null);
  if (!p || p.resolved || !p[part]) throw new Error(loc("Camp.AddClosed"));
  const user = game.users.get(from);
  const ownerId = part === "fire" && p.fireActorId ? p.fireActorId : p.actorId;
  if (!user?.isGM && !game.actors.get(ownerId)?.testUserPermission?.(user, "OWNER")) {
    throw new Error(loc("Errors.notOwner"));
  }
  p[part].base = Number(base);
  if (helpAdd && Number.isFinite(Number(helpAdd.value))) {
    p[part].adds = [...(p[part].adds ?? []), { formula: helpAdd.formula, value: Number(helpAdd.value) || 0, reason: helpAdd.reason ?? "" }];
  }
  if (part === "fire" && tinder) {
    p.tinder = tinder;
    p.fire.tinderMod = tinder.dcMod;
  }
  return store(p);
}

/**
 * Tira refugio y fuego de golpe y deja la tarjeta por resolver. Devuelve lo pendiente, `{ cancelled: true }` si se cerró el cuadro,
 * o `{ needed: false }` si con este tiempo no hace falta.
 */
export async function rollShelterFire({ actor = null, fireActor = null, shelterHelperId = null, fireHelperId = null, actors = null, weather = null, rules = getRules(), meatgrinder = isMeatgrinder(),
  extraTinderboxes = 0, reserve = null, onSpendReserve = null, useTinderbox = true } = {}) {
  const built = buildPendingState({ actor, fireActor, shelterHelperId, fireHelperId, actors, weather, rules, meatgrinder, extraTinderboxes, reserve, useTinderbox });
  if (!built) return { needed: false };
  const { p, gear, tinderPlan } = built;
  const fireRoller = fireActor ?? actor;
  // Quien ayuda suma su dado, igual que tirando cada parte desde la tarjeta.
  const help = async (part) => { const add = await rollSfHelpDie(p[part].helperId ? game.actors.get(p[part].helperId) : null, part); if (add) p[part].adds.push(add); };
  if (p.shelter) {
    const shBase = await rollSurvival(actor, p.shelter.dc, loc("Camp.ShelterFire.FlavorShelter", { dc: p.shelter.dc }));
    if (shBase === null) return { cancelled: true };
    p.shelter.base = shBase;
    await help("shelter");
  }
  if (p.fire) {
    const curDC = liveFireDC(p);
    const fireBase = await rollSurvival(fireRoller, curDC, loc("Camp.ShelterFire.FlavorFire", { dc: curDC }));
    if (fireBase === null) return { cancelled: true };
    p.tinder = await spendTinder(tinderPlan, { onSpendReserve, gear });
    p.fire.base = fireBase;
    p.fire.tinderMod = p.tinder.dcMod;
    await help("fire");
  }
  withTotals(p);
  const msg = await postCard(shelterFireHTML(p), { flags: { kind: "shelter-fire" } });
  p.messageId = msg?.id ?? null;
  await asGM("shelterFireSave", { p });
  return p;
}

/** Pone al día los totales (tirada + lo añadido). */
function withTotals(p) {
  for (const part of [p.shelter, p.fire]) if (isPartRolled(part)) part.total = totalOf(part);
  return p;
}

/** Vuelve a pintar la tarjeta y guarda lo pendiente (DM). */
async function store(p) {
  withTotals(p);
  await updateState({ camp: { shelterFire: p } });
  const msg = p.messageId ? game.messages.get(p.messageId) : null;
  if (msg) await msg.update({ content: shelterFireHTML(p) });
  return p;
}

/** Añadir a la prueba de refugio o de fuego (quien monta el campamento o el DJ). */
export async function addToShelterFire(part, { formula = "", reason = "" } = {}) {
  const p = getState().camp?.shelterFire;
  if (!p || p.resolved || getState().phase !== PHASE.CAMP) throw new Error(loc("Camp.AddClosed"));
  if (!["shelter", "fire"].includes(part) || !isPartRolled(p[part])) throw new Error(loc("Camp.AddNothing"));
  const actor = game.actors.get(part === "fire" && p.fireActorId ? p.fireActorId : p.actorId);
  if (!game.user.isGM && !actor?.testUserPermission?.(game.user, "OWNER")) throw new Error(loc("Errors.notOwner"));
  const f = String(formula ?? "").trim();
  if (!f || !Roll.validate?.(f)) throw new Error(loc("Save.BadFormula"));
  const roll = await new Roll(f).evaluate();
  const value = Number(roll.total) || 0;
  await roll.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor }), flavor: loc("Save.AddFlavor", { name: actor?.name ?? "—", reason: reason || f, kind: loc(`Camp.ShelterFire.${part === "shelter" ? "Shelter" : "Fire"}`) }) });
  return asGM("shelterFireAdjust", { part, formula: f, value, reason: String(reason ?? "").trim() });
}

async function onAdjust({ part, formula, value, reason }, from) {
  const p = foundry.utils.deepClone(getState().camp?.shelterFire ?? null);
  if (!p || p.resolved || !isPartRolled(p[part])) throw new Error(loc("Camp.AddClosed"));
  const user = game.users.get(from);
  const ownerId = part === "fire" && p.fireActorId ? p.fireActorId : p.actorId;
  if (!user?.isGM && !game.actors.get(ownerId)?.testUserPermission?.(user, "OWNER")) throw new Error(loc("Errors.notOwner"));
  p[part].adds.push({ formula, value: Number(value) || 0, reason: reason ?? "" });
  return store(p);
}

/** Aplica consecuencias extra de humedad cuando falla el refugio (desgaste y armas de pólvora mojadas). */
async function applyShelterSoakEffects(targets, margin) {
  const notes = [];
  const exposed = targets.filter(a => a.type === "character" && !hasCanopyHammock(a));
  const maxWear = margin >= 5 ? 2 : 1;
  let worn = 0;

  for (const a of exposed) {
    if (worn >= maxWear) break;
    const info = gearWearInfo(a);
    if (!info) continue;
    const ownedItem = info.itemId ? a.items?.get?.(info.itemId) : null;
    if (ownedItem && isWeatherProtectedByAA(ownedItem)) continue;
    if (info.itemType !== "consumable" && await spendPitchOil(a)) { notes.push(loc("Camp.ShelterFire.OilNote", { name: a.name })); continue; }
    const res = await adjustGearWear(a, 1);
    if (res?.changed) {
      worn++;
      notes.push(loc("Camp.ShelterFire.WearNote", { name: a.name, item: res.itemName, lvl: res.remaining }));
    }
  }

  // En fallo grave (5+), si Armas Ampliadas está activo, moja las armas de pólvora no impermeabilizadas.
  const aa = globalThis.ArmasAmpliadas;
  if (margin >= 5 && typeof aa?.setWet === "function") {
    const wetNames = [];
    for (const a of exposed) {
      const isFirearm = (it) => it.type === "weapon" && (it.system?.type?.value === "firearm" || it.flags?.["armas-ampliadas"]?.llFirearm || /pistol|musket|rifle|pistola|mosquete|arcabuz/i.test(it.name ?? ""));
      const guns = (a.items?.contents ?? []).filter(it => isFirearm(it) && !isWeatherProtectedByAA(it));
      if (guns.length && await spendPitchOil(a)) { notes.push(loc("Camp.ShelterFire.OilNote", { name: a.name })); continue; }
      for (const it of guns) {
        const changed = await aa.setWet(it, true);
        if (changed !== false) wetNames.push(`${a.name}: ${it.name}`);
      }
    }
    if (wetNames.length > 0) notes.push(`${loc("Camp.ShelterFire.WetGuns", { n: wetNames.length })} (${wetNames.join(", ")})`);
  }

  return notes;
}

/** Seca las armas de pólvora mojadas cuando el grupo logra encender el fuego (integración con Armas Ampliadas). */
async function dryFirearmsWithFire(targets) {
  const aa = globalThis.ArmasAmpliadas;
  if (typeof aa?.setWet !== "function") return [];
  const driedNames = [];
  for (const a of targets) {
    const items = a.items?.contents ?? (Array.isArray(a.items) ? a.items : []);
    for (const it of items) {
      if (it.type !== "weapon") continue;
      if (!it.flags?.["armas-ampliadas"]?.wet) continue;
      const changed = await aa.setWet(it, false);
      if (changed !== false) driedNames.push(`${a.name}: ${it.name}`);
    }
  }
  return driedNames.length ? [`${loc("Camp.ShelterFire.DriedGuns", { n: driedNames.length })} (${driedNames.join(", ")})`] : [];
}

/** Resuelve refugio y fuego (DM): aplica lo que toque. Una sola vez. */
export async function resolveShelterFire({ notify = false } = {}) {
  const p = foundry.utils.deepClone(getState().camp?.shelterFire ?? null);
  if (!p) {
    if (notify) ui.notifications?.warn?.(loc("Camp.ShelterFire.ResolveMissing"));
    return null;
  }
  if (p.resolved) {
    if (notify) ui.notifications?.info?.(loc("Camp.ShelterFire.AlreadyResolved"));
    return p;
  }
  const missing = [];
  if (p.shelter && !isPartRolled(p.shelter)) missing.push(loc("Camp.ShelterFire.Shelter"));
  if (p.fire && !isPartRolled(p.fire)) missing.push(loc("Camp.ShelterFire.Fire"));
  if (missing.length) {
    if (notify) ui.notifications?.warn?.(loc("Camp.ShelterFire.StillMissing", { what: missing.join(" · ") }));
    return null;
  }
  p.exhaustion = 0;
  p.consequences = [];
  let chill = false;
  if (p.shelter) {
    const t = totalOf(p.shelter);
    p.shelter.success = t >= p.shelter.dc;
    p.shelter.margin = Math.max(0, p.shelter.dc - t);
    if (!p.shelter.success) {
      p.consequences.push(loc("Camp.ShelterFire.SoakedNote"));
      if (p.shelter.margin >= 5) {
        p.exhaustion = 2;
        p.consequences.push(loc("Camp.ShelterFire.ExhTwo"));
      } else {
        chill = true;
      }
    }
  }
  if (p.fire) {
    p.fire.dc = fireDC(p, !!p.shelter?.success);
    p.fire.success = totalOf(p.fire) >= p.fire.dc;
    if (!p.fire.success) p.consequences.push(loc("Camp.ShelterFire.NoBoilNote"));
  }
  const targets = p.targets.map(id => game.actors.get(id)).filter(Boolean);
  if (p.shelter && !p.shelter.success) {
    const soakNotes = await applyShelterSoakEffects(targets, p.shelter.margin);
    p.consequences.push(...soakNotes);
  }
  if (p.fire?.success) {
    const dryNotes = await dryFirearmsWithFire(targets);
    p.consequences.push(...dryNotes);
    const dried = await cleanGrime(targets, ["soaked"]);
    if (dried.length) p.consequences.push(loc("Weather.Grime.Dried", { names: dried.join(", ") }));
    p.consequences.push(loc("Camp.ShelterFire.CookBonus"));
  } else if (p.shelter && !p.shelter.success) {
    const hg = globalThis.HeridasGraves;
    if (hg?.getWounds) {
      const wounded = targets.filter(a => (hg.getWounds(a)?.grievous?.length ?? 0) > 0).map(a => a.name);
      if (wounded.length) p.consequences.push(loc("Camp.ShelterFire.WoundRisk", { names: wounded.join(", ") }));
    }
  }
  p.resolved = true;
  await store(p);
  if (p.exhaustion) for (const a of targets) await addExhaustion(a, p.exhaustion, "shelterChill");
  await updateState({
    camp: {
      shelter: {
        success: !!p.shelter?.success,
        fireLit: p.fire ? !!p.fire.success : true,
        soaked: !!(p.shelter && !p.shelter.success)
      }
    }
  });
  await log("camp", loc("Log.shelterFire", { shelter: p.shelter ? loc(p.shelter.success ? "Camp.ShelterFire.LogOk" : "Camp.ShelterFire.LogFail") : "—", fire: p.fire ? loc(p.fire.success ? "Camp.ShelterFire.LogLit" : "Camp.ShelterFire.LogOut") : "—" }));
  // Fallo por 1–4: la salvación de escalofrío de quien lo montó decide por todo el grupo (en la tarjeta de salvaciones).
  if (chill && p.actorId) await requestSaves([{ actorId: p.actorId, kind: "shelterChill", group: p.targets }]);
  return p;
}

/** Al resolver el campamento: lo de refugio y fuego que quedó sin resolver se resuelve ya. Devuelve si había algo. */
export async function resolvePendingShelterFire() {
  const p = getState().camp?.shelterFire;
  if (!p || p.resolved) return false;
  if ((p.shelter && !isPartRolled(p.shelter)) || (p.fire && !isPartRolled(p.fire))) return false;
  await resolveShelterFire();
  return true;
}

async function onSave({ p }, from) {
  if (!p || typeof p !== "object") return null;
  const user = game.users.get(from);
  const ownerId = p.actorId ?? p.fireActorId;
  if (!user?.isGM && ownerId && !game.actors.get(ownerId)?.testUserPermission?.(user, "OWNER")) {
    throw new Error(loc("Errors.notOwner"));
  }
  return updateState({ camp: { shelterFire: withTotals(foundry.utils.deepClone(p)) } });
}

async function onSpendTinder({ count }, from) {
  const n = Math.max(0, Math.min(3, Number(count) || 0));
  if (!n) return null;
  const { changeReserve } = await import("./supplies.mjs");
  const user = game.users.get(from);
  if (!user) return null;
  return changeReserve({ tinderbox: -n });
}

/** Guarda la selección en línea (Refugio / Fuego / yesqueros extra) sin abrir ventanas emergentes. */
export async function setShelterPlan(patch = {}) {
  return asGM("shelterPlanSet", patch);
}

async function onShelterPlanSet(patch = {}, from) {
  const user = game.users.get(from);
  const s = getState();
  const prevPlan = foundry.utils.deepClone(s.camp?.shelterPlan ?? {});
  const nextPlan = { ...prevPlan };
  for (const k of ["shelterActorId", "fireActorId", "shelterHelperId", "fireHelperId"]) {
    if (patch[k] !== undefined) nextPlan[k] = patch[k] || null;
  }
  if (patch.extraTinderboxes !== undefined) {
    nextPlan.extraTinderboxes = Math.max(0, Math.min(2, Number(patch.extraTinderboxes) || 0));
  }
  // Evitar que alguien se ayude a sí mismo en el mismo paso
  if (nextPlan.shelterHelperId && nextPlan.shelterHelperId === nextPlan.shelterActorId) nextPlan.shelterHelperId = null;
  if (nextPlan.fireHelperId && nextPlan.fireHelperId === nextPlan.fireActorId) nextPlan.fireHelperId = null;
  // Evitar que el mismo ayudante esté asignado a la vez a Refugio y a Fuego
  if (patch.shelterHelperId && nextPlan.shelterHelperId === nextPlan.fireHelperId) nextPlan.fireHelperId = null;
  if (patch.fireHelperId && nextPlan.fireHelperId === nextPlan.shelterHelperId) nextPlan.shelterHelperId = null;

  // Verificar permiso: DJ o dueño de los actores afectados
  if (!user?.isGM) {
    const checkIds = [
      patch.shelterActorId, patch.fireActorId, patch.shelterHelperId, patch.fireHelperId,
      prevPlan.shelterActorId, prevPlan.fireActorId, prevPlan.shelterHelperId, prevPlan.fireHelperId
    ].filter(Boolean);
    const allowed = !checkIds.length || checkIds.some(id => game.actors.get(id)?.testUserPermission?.(user, "OWNER"));
    if (!allowed) throw new Error(loc("Errors.notOwner"));
  }

  // Sincronizar camp.assist y liberar la ranura de actividad nocturna del ayudante. El estado se guarda fusionando:
  // lo que se quita va a null (borrar la clave la dejaría como estaba).
  const assist = foundry.utils.deepClone(s.camp?.assist ?? {});
  const choices = foundry.utils.deepClone(s.camp?.choices ?? {});
  for (const [id, tag] of Object.entries(assist)) {
    if (tag === "__sf_shelter" || tag === "__sf_fire") assist[id] = null;
  }
  if (nextPlan.shelterHelperId) {
    assist[nextPlan.shelterHelperId] = "__sf_shelter";
    if (!s.camp?.results?.[nextPlan.shelterHelperId]) choices[nextPlan.shelterHelperId] = null;
  }
  if (nextPlan.fireHelperId) {
    assist[nextPlan.fireHelperId] = "__sf_fire";
    if (!s.camp?.results?.[nextPlan.fireHelperId]) choices[nextPlan.fireHelperId] = null;
  }

  await updateState({ camp: { shelterPlan: nextPlan, assist, choices } });

  // Si ya hay tarjeta pendiente sin resolver, actualiza los actores/ayudantes/yesqueros aún no tirados.
  const p = foundry.utils.deepClone(s.camp?.shelterFire ?? null);
  if (p && !p.resolved) {
    let changed = false;
    if (p.shelter && !isPartRolled(p.shelter)) {
      if (patch.shelterActorId !== undefined) { p.actorId = nextPlan.shelterActorId; changed = true; }
      if (patch.shelterHelperId !== undefined || patch.fireHelperId !== undefined || patch.shelterActorId !== undefined) {
        p.shelter.helperId = nextPlan.shelterHelperId ?? null;
        changed = true;
      }
    }
    if (p.fire && !isPartRolled(p.fire)) {
      if (patch.fireActorId !== undefined) { p.fireActorId = nextPlan.fireActorId; changed = true; }
      if (patch.fireHelperId !== undefined || patch.shelterHelperId !== undefined || patch.fireActorId !== undefined) {
        p.fire.helperId = nextPlan.fireHelperId ?? null;
        changed = true;
      }
    }
    if ((patch.extraTinderboxes !== undefined || patch.fireActorId !== undefined) && p.fire && !isPartRolled(p.fire) && !p.tinder) {
      const partyList = (p.targets ?? []).map(id => game.actors.get(id)).filter(Boolean);
      const gear = inspectShelterGear(partyList);
      const fireRoller = game.actors.get(p.fireActorId) ?? game.actors.get(p.actorId) ?? partyList[0] ?? null;
      const { getReserve } = await import("./supplies.mjs");
      const tinderPlan = planTinder({
        actor: fireRoller,
        actors: partyList,
        extraTinderboxes: nextPlan.extraTinderboxes ?? 0,
        reserve: getReserve(),
        useTinderbox: true,
        gear
      });
      p.tinderPlan = { ...tinderPlan, bearer: undefined };
      p.fire.tinderMod = tinderPlan.dcMod;
      changed = true;
    }
    if (changed) await store(p);
  }
  return nextPlan;
}

export function initShelterFire() {
  register("shelterFireSave", onSave);
  register("shelterFireRecordPart", onRecordPart);
  register("shelterFireSpendTinder", onSpendTinder);
  register("shelterFireAdjust", onAdjust);
  register("shelterPlanSet", onShelterPlanSet);
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _message, button) => {
    try {
      if (action === "exp-sf-roll") {
        const part = button?.dataset?.part;
        await rollShelterFirePart(part);
      } else if (action === "exp-sf-add") {
        const part = button?.dataset?.part;
        const answer = await askRollAdd(loc(`Camp.ShelterFire.${part === "shelter" ? "Shelter" : "Fire"}`));
        if (answer && typeof answer === "object") await addToShelterFire(part, answer);
      } else if (action === "exp-sf-resolve") {
        if (!game.user.isGM) {
          ui.notifications?.warn?.(loc("Errors.gmOnly"));
          return;
        }
        await resolveShelterFire({ notify: true });
      }
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
}
