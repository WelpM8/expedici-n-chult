/**
 * Campamento: actividades al final del día, sus tiradas y lo que consiguen. Cada jugador tira lo suyo;
 * el DM guarda los resultados y tira por los ausentes.
 */
import { SOURCES, castProvision, sourcesOf } from "./provisions.mjs";
import { cookOf, cookTreats, featsOn } from "./feats.mjs";
import { card, postCard } from "./chat.mjs";
import { participates } from "./needs.mjs";
import { MODULE_ID, PHASE, RAINY, WATER_ZONES, loc } from "./constants.mjs";
import { activePotions, potionItemData, potionKeyOf, potionSpec } from "./data/potions.mjs";
import { computeDC } from "./dcs.mjs";
import { waitDice } from "./dice.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { getState, updateState } from "./state.mjs";
import { members } from "./toa.mjs";
import { marchAssistKeyOf, marchHelperFor, roleOf } from "./day.mjs";
import { currentZone } from "./zones.mjs";
import { awardInspiration, flashAPI, managedMessage, naturalD20 } from "./compat.mjs";
import { hgCare, openHGClinic } from "./hg-bridge.mjs";
import { REMEDIES, remedyItemData, remedyOf } from "./data/remedies.mjs";
import { giveHamundHerb, giveMedicinalHerbs, hamundActive, hasApothecary, giveWildHerbalMed, herbsFromForage, wildHerbalMedForage, zoneToHerbBiomes } from "./hamund.mjs";
import { giveMpIngredient, mpRollForage, zoneToMpBiomes } from "./medica-plantarum.mjs";
import { diseasesOf, nurseDC, sickMembers } from "./diseases.mjs";
import { askRollAdd } from "./saves.mjs";

/**
 * Actividades. `skill`: la habilidad (o "best" = Percepción o Investigación); `dc`: tipo de CD; `extra`: regla añadida que la activa.
 */
export const ACTIVITIES = Object.freeze({
  hunt: { icon: "fa-solid fa-crosshairs", skill: "sur", dc: "hunt", extra: "hunting" },
  fish: { icon: "fa-solid fa-fish", skill: "sur", dc: "fish", extra: "fishing" },
  forage: { icon: "fa-solid fa-leaf", skill: "sur", dc: "forage" },
  forageFeed: { icon: "fa-solid fa-wheat-awn", skill: "sur", dc: "forage" },
  findWater: { icon: "fa-solid fa-droplet", skill: "sur", dc: "water", extra: "findWater" },
  camp: { icon: "fa-solid fa-fire", skill: "sur", dc: "boil" },
  shelter: { icon: "fa-solid fa-tent", skill: "sur", dc: "shelter" },
  explore: { icon: "fa-solid fa-binoculars", skill: "best", dc: "explore", extra: "explore" },
  herbs: { icon: "fa-solid fa-mortar-pestle", skill: "med", dc: "forage", extra: "herbs", hg: true },
  brew: { icon: "fa-solid fa-flask-vial", skill: "natmed", dc: "brew", extra: "campBrew" },
  // Bayas del bien (alternativa): buscar bayas frescas y lanzar el conjuro sobre ellas. Sólo quien lo tiene listo.
  goodberry: { icon: "fa-solid fa-seedling", skill: "natsur", dc: "forage", extra: "altGoodberry", requires: "goodberry" },
  // Dotes Chef o Ambrosía: una hora cocinando golosinas (sin tirada).
  cook: { icon: "fa-solid fa-utensils", skill: null, dc: null, requires: "cook", feat: true },
  tend: { icon: "fa-solid fa-kit-medical", skill: null, dc: null, hg: true },
  // Cuidar enfermos: Medicina contra la CD más alta de las enfermedades del grupo; éxito → ventaja en sus salvaciones de mañana.
  nurse: { icon: "fa-solid fa-user-nurse", skill: "med", dc: "nurse", extra: "nurseSick", sick: true },
  rest: { icon: "fa-solid fa-bed", skill: null, dc: null }
});

export const BREW_OPTIONS = Object.freeze(["restorative_1", "explorer_1", "watcher_1"]);
export const BREW_TIER2_OPTIONS = Object.freeze(["restorative_2", "explorer_2", "watcher_2"]);
export function partyWoundSummary(list = members()) {
  const api = game.modules?.get?.("heridas-graves")?.api;
  if (!api?.getWounds) return { total: 0, firstPatient: null, details: [] };
  let total = 0, firstPatient = null;
  const details = [];
  for (const a of list) {
    const w = api.getWounds(a) ?? [];
    const n = w.length;
    if (n > 0) {
      total += n;
      firstPatient ??= a;
      details.push({ actor: a, count: n, names: w.map(x => x?.name || x?.label).filter(Boolean) });
    }
  }
  return { total, firstPatient, details };
}
export const hgActive = () => !!game.modules.get("heridas-graves")?.active;

/** Abre la pestaña Enfermedades de la clínica de HG con el primer enfermo del grupo. */
export function openSickClinic(healer) {
  const patient = sickMembers()[0] ?? null;
  return openHGClinic({ healer, ...(patient ? { patient } : {}), tab: "afflictions" });
}

/** Contexto del campamento de hoy. */
export function campContext(s = getState()) {
  return {
    zone: currentZone()?.zone ?? s.startZone ?? "jungle",
    pace: s.plan.pace, travelled: !s.inPlace, weather: s.weather ?? {},
    rules: getRules(), meatgrinder: isMeatgrinder()
  };
}

/** Actividades que se pueden elegir hoy. */
export function availableActivities({ zone, pace, travelled = true, rules }) {
  const extras = rules.extras ?? {};
  return Object.entries(ACTIVITIES).filter(([key, a]) => {
    if (a.extra && extras[a.extra] === false) return false;
    if (a.hg && !hgActive()) return false;
    if (a.feat && !featsOn()) return false;
    if (a.sick && !sickMembers().length) return false;
    if (key === "fish" && !WATER_ZONES.includes(zone)) return false;
    if ((key === "forage" || key === "forageFeed") && pace === "fast" && travelled) return false;
    return true;
  }).map(([key]) => key);
}

/** CD de una actividad hoy (null si no lleva tirada). */
export function activityDC(key, ctx) {
  const a = ACTIVITIES[key];
  if (a?.dc === "nurse") {
    // Con Heridas Graves no hay tirada de grupo: se trata a cada enfermo en la clínica.
    if (hgCare()) return null;
    const dc = nurseDC(ctx?.rules ?? getRules());
    return dc ? { dc, advantage: false, disadvantage: false, parts: [{ label: loc("DC.Base.nurse"), value: dc }] } : null;
  }
  return a?.dc ? computeDC(a.dc, ctx) : null;
}

/** ¿Puede hacer hoy la actividad «Bayas del bien»? (conjuro preparado y algún espacio o forma de lanzarlo) */
export const berryReady = (actor) => sourcesOf(actor).some(s => s.key === "goodberry" && s.ready && s.options.length);

/** Lo que pide cada actividad «personal» (conjuro o dote). */
const REQUIRES = { goodberry: berryReady, cook: (actor) => !!cookOf(actor) };
export const canDo = (actor, key) => !ACTIVITIES[key]?.requires || !!REQUIRES[ACTIVITIES[key].requires]?.(actor);

/** Las actividades de hoy que puede elegir este personaje (las de conjuro o dote, sólo si las tiene). */
export const activitiesFor = (actor, acts) => acts.filter(k => canDo(actor, k));

/** Nombre de una actividad para este personaje («Cocinar golosinas» o «Preparar ambrosía dichosa»). */
export const activityLabel = (actor, key) => key === "cook" && cookOf(actor)?.kind === "ambrosia" ? loc("Activity.cookAmbrosia") : loc(`Activity.${key}`);

const skillTotal = (actor, k) => Number(actor.system?.skills?.[k]?.total) || 0;
const skillFor = (actor, a) => {
  if (a.skill === "natsur") return skillTotal(actor, "nat") > skillTotal(actor, "sur") ? "nat" : "sur";
  if (a.skill === "natmed") return skillTotal(actor, "med") > skillTotal(actor, "nat") ? "med" : "nat";
  if (a.skill !== "best") return a.skill;
  const prc = Number(actor.system?.skills?.prc?.total) || 0, inv = Number(actor.system?.skills?.inv?.total) || 0;
  return inv > prc ? "inv" : "prc";
};

async function yieldRoll(formula) {
  const roll = await new Roll(formula).evaluate();
  await waitDice(roll, { theme: "camp" });
  return Math.max(0, roll.total);
}

/**
 * Por qué una tirada va con desventaja: la tormenta y la marcha las pone el módulo; las de la hoja (cansancio,
 * envenenado, mal de los temblores, Midi-QOL…) las pone dnd5e o el módulo que sea, y aquí sólo se dicen.
 */
export function disadvantageReasons(actor, { storm = false, marching = false, tired = false } = {}) {
  const why = [];
  if (storm) why.push(loc("Why.storm"));
  if (marching) why.push(loc("Why.march"));
  if (tired) why.push(loc("Why.tired"));
  const sheet = (typeof actor?.hasConditionEffect === "function" && actor.hasConditionEffect("abilityCheckDisadvantage"))
    || !!actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === "shivering" && !e.disabled)
    || !!foundry.utils.getProperty(actor?.flags ?? {}, "midi-qol.disadvantage.ability.check.all")
    || !!foundry.utils.getProperty(actor?.flags ?? {}, "midi-qol.disadvantage.all");
  if (sheet) why.push(loc("Why.sheet"));
  return why;
}

const hasTackle = (actor) => actor.items?.some?.(i => /(aparejos? de pesca|fishing tackle)/i.test(i.name ?? ""));
export function herbItemOf(actor) {
  const name = loc("Camp.HerbItem");
  return actor?.items?.find?.(i => (Number(i.system?.quantity) || 0) >= 1 && (i.name === name || /(hierbas? medicinal|medicinal herbs?)/i.test(i.name ?? ""))) ?? null;
}
export function herbQty(actor) {
  const name = loc("Camp.HerbItem");
  return (actor?.items ?? []).reduce((sum, i) => sum + ((i.name === name || /(hierbas? medicinal|medicinal herbs?)/i.test(i.name ?? "")) ? (Number(i.system?.quantity) || 0) : 0), 0);
}
export function hasAlchemyTool(actor) {
  if (!actor) return false;
  if ((Number(actor.system?.tools?.herb?.value) || 0) >= 1 || (Number(actor.system?.tools?.alch?.value) || 0) >= 1) return true;
  return (actor.items ?? []).some(i => i.type === "tool" && /(herbal|herbol|alchem|alquim)/i.test(i.name ?? "") && (Number(i.system?.proficient) || 0) >= 1);
}
/** Prefijo de los remedios en «Preparar pociones» (`remedy:malaria`). */
export const REMEDY_BREW = "remedy:";
const remedyKeyOf = (key) => String(key ?? "").startsWith(REMEDY_BREW) ? key.slice(REMEDY_BREW.length) : null;

/**
 * Remedios que se pueden preparar hoy: el de cada enfermedad que tiene alguien del grupo. Sólo sin la clínica de
 * Heridas Graves (3.9+), que es donde se fabrican si está.
 */
export function brewRemedyOptions(list = members()) {
  if (hgCare()) return [];
  const sick = new Set(list.flatMap(a => diseasesOf(a)));
  return Object.keys(REMEDIES).filter(k => sick.has(k)).map(k => `${REMEDY_BREW}${k}`);
}

export function brewOptionsFor(actor, ctx = campContext()) {
  const canTier2 = ctx.rules?.extras?.campBrewTier2 !== false && hasAlchemyTool(actor) && herbQty(actor) >= 2;
  return [...BREW_OPTIONS, ...brewRemedyOptions(), ...(canTier2 ? BREW_TIER2_OPTIONS : [])];
}

/** Nivel de lo que se prepara: las pociones normales (`_2`) son de nivel 2; las menores y los remedios, de nivel 1. */
export const brewTierOf = (key) => String(key ?? "").endsWith("_2") ? 2 : 1;

/** Nombre corto de lo que se prepara, para el selector y las tarjetas. */
export function brewLabel(key, { full = false } = {}) {
  const remedy = remedyKeyOf(key);
  if (remedy) return loc(`Remedy.${remedy}.Name`);
  return loc(`Potion.${key}.${full ? "Name" : "Short"}`);
}
export function brewTargetOf(actorId, state = getState(), actor = null, ctx = campContext(state)) {
  const t = state?.camp?.brewTarget?.[actorId];
  const allowed = actor ? brewOptionsFor(actor, ctx) : [...BREW_OPTIONS, ...BREW_TIER2_OPTIONS];
  return allowed.includes(t) ? t : "restorative_1";
}

/**
 * Tira una actividad para un actor (en el cliente de quien la tira, para que salgan sus avisos de inspiración y suerte).
 * @returns {Promise<{key: string, actorId: string, success: boolean, total: number|null, dc: number|null, food: number, water: number, raw: number, cache: boolean, boil: boolean, herbs: number}>}
 */
export async function rollActivity(actor, key, ctx = campContext()) {
  const a = ACTIVITIES[key];
  if (!a) throw new Error(`Actividad desconocida: ${key}`);
  const res = { key, actorId: actor.id, success: true, total: null, dc: null, food: 0, water: 0, raw: 0, cache: false, boil: false, herbs: 0 };
  const s = getState();
  const brewTarget = key === "brew" ? brewTargetOf(actor.id, s, actor, ctx) : null;
  const brewTier = brewTierOf(brewTarget);
  const info = activityDC(key, { ...ctx, brewTier });
  if (key === "camp" && !info) return { ...res, boil: true };
  if (key === "nurse" && hgCare()) return { ...res, hg: true };
  if (!a.skill || !info) return res;
  if (a.requires === "goodberry" && !berryReady(actor)) throw new Error(loc("Errors.noBerrySpell"));
  const skill = skillFor(actor, a);
  const enhanced = !!ctx.march && ctx.rules?.extras?.enhanceAbility !== false && !!s.camp?.enhance?.[actor.id];
  const pots = ctx.rules?.extras?.expeditionPotions !== false ? activePotions(s, actor.id) : {};
  const expPot = potionSpec(pots.explorer?.key);
  const restPot = potionSpec(pots.restorative?.key);
  const potNoDis = !!ctx.march && !!expPot?.noDis;
  // Actividades de día (regla añadida): con desventaja, porque van caminando; sin ella si ese día se quedan (salvo Poción del explorador superior).
  const marching = !!ctx.march && ctx.travelled !== false && !potNoDis;
  // De noche, quien recogió o ayudó a recoger de día va cansado (con desventaja), salvo si bebió una Poción reconstituyente.
  const assistTired = !ctx.march && ctx.rules?.extras?.marchAssistTires !== false && !!marchAssistKeyOf(s, actor.id);
  const tired = !ctx.march && (!!marchKeyOf(s, actor.id) || assistTired) && !restPot?.clearTired;
  const hasDis = !!info.disadvantage || marching || tired;
  const herbsAvailable = key === "brew" ? herbQty(actor) : 0;
  const brewUsesHerbs = key === "brew" ? (brewTier === 2 ? 2 : herbsAvailable >= 1 ? 1 : 0) : 0;
  const hasAdv = (key === "fish" && hasTackle(actor)) || (key === "brew" && brewTier === 1 && brewUsesHerbs > 0) || enhanced;
  const advantage = hasAdv && !hasDis;
  const disadvantage = hasDis && !hasAdv;
  if (ctx.march) res.march = true;
  res.why = disadvantageReasons(actor, { storm: !!info.disadvantage, marching, tired });
  if (enhanced && hasDis) res.enhancedCancel = true;
  else if (enhanced && !hasDis) res.enhancedAdv = true;
  const flavor = loc("Camp.Flavor", { activity: loc(`Activity.${key}`), dc: info.dc }) + (res.why.length ? ` · ${loc("Why.Label", { why: res.why.join(", ") })}` : "");
  const rolls = await actor.rollSkill(
    { skill, target: info.dc, advantage: advantage || undefined, disadvantage: disadvantage || undefined },
    { configure: true },
    managedMessage({ data: { flavor } })
  );
  return finishActivityRoll(actor, key, res, rolls?.[0]?.total ?? 0, naturalD20(rolls?.[0]), { ctx, s, skill, info, expPot, restPot, brewTarget, brewUsesHerbs });
}

async function finishActivityRoll(actor, key, res, baseTotal, nat, { ctx, s, skill, info, expPot, restPot, brewTarget, brewUsesHerbs }) {
  let total = baseTotal;
  if (ctx.march) {
    const helper = marchHelperFor(key, s.plan, ctx.rules);
    if (helper?.formula) {
      const hRoll = await new Roll(helper.formula).evaluate();
      await waitDice(hRoll, { theme: "camp" });
      total += hRoll.total;
      res.help = { name: helper.actor.name, formula: helper.formula, total: hRoll.total };
    }
  }
  const potBonus = ctx.march ? expPot : (restPot?.die ? restPot : (expPot?.tier >= 3 && ["sur", "nat", "med", "prc", "inv"].includes(skill) ? expPot : null));
  if (potBonus?.die) {
    const pRoll = await new Roll(potBonus.die).evaluate();
    await waitDice(pRoll, { theme: "camp" });
    total += pRoll.total;
    res.potion = { key: potBonus.key, formula: potBonus.die, total: pRoll.total };
  }
  res.nat = nat ?? null;
  return settleActivity(actor, key, res, total, { ctx, skill, info, brewTarget, brewUsesHerbs });
}

/**
 * Éxito o fallo de una actividad con su total y, si sale, lo conseguido (tira la comida, el agua, las hierbas…).
 * Lo usan la tirada y «Añadir» (si un añadido convierte un fallo en éxito).
 */
async function settleActivity(actor, key, res, total, { ctx, skill, info, brewTarget, brewUsesHerbs }) {
  res.total = total; res.dc = info.dc; res.success = total >= info.dc;
  if (key === "goodberry") return berryOutcome(actor, res);
  if (!res.success) return res;
  const wis = Number(actor.system?.abilities?.wis?.mod) || 0;
  const rainy = RAINY.includes(ctx.weather?.sky);
  const bonus = ctx.meatgrinder ? ctx.rules.meatgrinder.huntBonus : null;
  if (key === "hunt") res.food = await yieldRoll(`2d6 + ${wis}`) + (bonus ? await yieldRoll(bonus) : 0);
  else if (key === "fish") res.food = await yieldRoll(`1d6 + ${wis}`) + (bonus ? await yieldRoll(bonus) : 0);
  else if (key === "forage") {
    res.food = await yieldRoll(`1d6 + ${wis}`);
    res.raw = await yieldRoll(`1d6 + ${wis}`);
    if (hamundActive(ctx.rules)) {
      const biome = zoneToHerbBiomes(ctx.zone)[0] ?? "forest";
      const found = herbsFromForage(total, biome);
      if (found.length) res.hamundHerbs = found.map(h => ({ id: h.id, name: h.name }));
      if (hasApothecary(actor)) res.medicinalHerbs = Math.max(1, (await yieldRoll(`1d6 + ${wis}`)));
      const wildHm = wildHerbalMedForage(total, biome);
      if (wildHm) res.wildHerbalMed = { id: wildHm.id, name: wildHm.name };
      const mpBiome = zoneToMpBiomes(ctx.zone)[0] ?? "tropicalForest";
      const mpIng = Math.random() < 0.35 ? mpRollForage(mpBiome, total, { actor }) : null;
      if (mpIng) res.mpIngredient = { id: mpIng.id, name: mpIng.name };
    }
  }
  else if (key === "forageFeed") { res.feed = await yieldRoll(`2d6 + ${wis}`); }
  else if (key === "findWater") { const g = await yieldRoll(`2d6 + ${wis}`); if (rainy) res.water = g; else res.raw = g; }
  else if (key === "camp") res.boil = true;
  else if (key === "explore") {
    res.cacheAdv = Number(actor.system?.skills?.[skill]?.value) >= 1;
    const d = await yieldRoll(res.cacheAdv ? "2d20kh" : "1d20");
    const need = ctx.meatgrinder ? ctx.rules.meatgrinder.exploreCache : ctx.rules.exploreCache;
    res.cache = d >= need; res.find = d;
  } else if (key === "herbs") res.herbs = await yieldRoll("1d4");
  else if (key === "brew") { res.brewed = brewTarget; res.usedHerbs = brewUsesHerbs; }
  return res;
}

const FLASH_PENDING = new Map();

/** Pide las tiradas pendientes de campamento o marcha a los jugadores con Flash Token Bar 5e. */
export async function requestActivitiesWithFlash(where = "camp") {
  const api = flashAPI();
  if (!api?.requestRoll) return 0;
  const s = getState();
  const ctx = where === "march" ? { ...campContext(s), march: true } : campContext(s);
  const items = where === "march"
    ? marchActivities(s).filter(({ actor }) => !s.camp?.march?.[actor.id])
    : members().filter(a => participates(a) && s.camp?.choices?.[a.id] && !s.camp?.results?.[a.id])
        .map(actor => ({ actor, key: s.camp.choices[actor.id] }));

  let sent = 0;
  for (const { actor, key } of items) {
    const a = ACTIVITIES[key];
    if (!a?.skill || !a?.dc || (key === "nurse" && hgCare())) continue;
    const skill = skillFor(actor, a);
    const brewTarget = key === "brew" ? brewTargetOf(actor.id, s, actor, ctx) : null;
    const brewTier = brewTierOf(brewTarget);
    const brewUsesHerbs = key === "brew" && brewTier === 2 ? 2 : (key === "brew" && herbQty(actor) >= 1 ? 1 : 0);
    const info = activityDC(key, { ...ctx, brewTier });
    if (!info) continue;

    const pots = ctx.rules.extras?.expeditionPotions !== false ? activePotions(s, actor.id) : {};
    const restPot = potionSpec(pots.restorative?.key);
    const expPot = potionSpec(pots.explorer?.key);
    const marching = ctx.march ? !s.inPlace : false;
    const assistTired = !ctx.march && ctx.rules.extras?.marchAssistTires !== false && !!marchAssistKeyOf(s, actor.id);
    const tired = (!ctx.march && (!!s.camp?.march?.[actor.id] || assistTired)) && !restPot?.clearTired;
    const hasDis = !!(info.disadvantage || tired || marching);
    const enhanced = !!ctx.march && !!s.camp?.enhance?.[actor.id];
    const hasAdv = !!((key === "brew" && brewUsesHerbs) || enhanced);
    const advantage = hasAdv && !hasDis;
    const disadvantage = hasDis && !hasAdv;
    const res = { key, ...(ctx.march ? { march: true } : {}) };
    res.why = disadvantageReasons(actor, { storm: !!info.disadvantage, marching, tired });
    if (enhanced && hasDis) res.enhancedCancel = true;
    else if (enhanced && !hasDis) res.enhancedAdv = true;

    for (const [oldId, job] of FLASH_PENDING) {
      if (job.actorId === actor.id && job.where === where) FLASH_PENDING.delete(oldId);
    }
    const groupRollId = foundry.utils.randomID();
    FLASH_PENDING.set(groupRollId, {
      actorId: actor.id, key, where, res,
      prep: { ctx, s, skill, info, expPot, restPot, brewTarget, brewUsesHerbs }
    });
    await api.requestRoll({
      requestType: "skill",
      rollKey: skill,
      actorIds: [actor.id],
      dc: info.dc,
      advantage: advantage || undefined,
      disadvantage: disadvantage || undefined,
      groupRollId,
      sendAsRequest: true
    });
    sent++;
  }
  if (!sent) ui.notifications?.info?.(loc("Camp.FlashNone"));
  return sent;
}

/**
 * Bayas del bien (alternativa). Éxito: lanza el conjuro (el espacio más bajo) → 10 bayas. Fallo: no encuentra bayas
 * frescas y no gasta nada. 1 natural: lanza el conjuro sobre «bayas» malas (gasta el espacio, no alimentan); qué son
 * lo decide el DM en secreto (1d2 en su lado).
 */
async function berryOutcome(actor, res) {
  if (res.nat === 1) {
    res.success = false; res.badBerries = true;
    await castProvision(actor.id, "goodberry", { quiet: true, bad: true });
    return res;
  }
  if (!res.success) return res;
  const entry = await castProvision(actor.id, "goodberry", { quiet: true });
  res.goodberry = Number(entry?.food) || SOURCES.goodberry.food();
  return res;
}

/** Lo que la tirada de una actividad necesita saber para calcular lo conseguido (sin volver a tirar). */
function activityPrep(actor, key, ctx) {
  const s = getState();
  const brewTarget = key === "brew" ? brewTargetOf(actor.id, s, actor, ctx) : null;
  const brewTier = brewTierOf(brewTarget);
  const info = activityDC(key, { ...ctx, brewTier });
  const herbsAvailable = key === "brew" ? herbQty(actor) : 0;
  const brewUsesHerbs = key === "brew" ? (brewTier === 2 ? 2 : herbsAvailable >= 1 ? 1 : 0) : 0;
  return { ctx, s, skill: skillFor(actor, ACTIVITIES[key]), info, brewTarget, brewUsesHerbs };
}

/** Entrega lo que una actividad pone en el inventario de quien la hizo (hierbas, ingredientes, pociones). */
async function deliverActivityItems(actor, key, result) {
  if (key === "herbs" && result.herbs) await giveHerbs(actor, result.herbs);
  if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (result.medicinalHerbs) await giveMedicinalHerbs(actor, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveWildHerbalMed(actor, result.wildHerbalMed.id, 1);
  if (result.mpIngredient) await giveMpIngredient(actor, result.mpIngredient.id, 1);
  if (key === "brew" && result.brewed) await giveBrewedPotion(actor, result.brewed, result.usedHerbs);
}

/** Actividades a las que «Añadir» no tiene sentido (no es una tirada contra una CD de lo que se consigue). */
const NO_ADD = new Set(["goodberry", "nurse", "tend", "camp"]);

/**
 * Añadir a la tirada de una actividad (en el cliente de quien la lleva o del DJ) un dado o un número: Guía,
 * inspiración bárdica, una dote… Mientras el campamento no se ha resuelto. Si un fallo pasa a éxito, se tira entonces
 * lo conseguido; un añadido no puede convertir un éxito en fallo (lo conseguido ya se tiró).
 * @param {"results"|"march"} where  actividad del campamento o de la marcha
 */
export async function addToActivity(actorId, where = "results", { formula = "", reason = "" } = {}) {
  const s = getState();
  const phaseOk = where === "march" ? [PHASE.TRAVEL, PHASE.CAMP].includes(s.phase) : s.phase === PHASE.CAMP;
  if (!phaseOk || s.camp?.resolved) throw new Error(loc("Camp.AddClosed"));
  const prev = s.camp?.[where]?.[actorId];
  if (!prev || prev.total == null || prev.dc == null || NO_ADD.has(prev.key)) throw new Error(loc("Camp.AddNothing"));
  const actor = game.actors.get(actorId);
  if (!actor || !(game.user.isGM || actor.testUserPermission?.(game.user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  const f = String(formula ?? "").trim();
  if (!f || !Roll.validate?.(f)) throw new Error(loc("Save.BadFormula"));
  const roll = await new Roll(f).evaluate();
  const value = Number(roll.total) || 0;
  const total = prev.total + value;
  if (prev.success && total < prev.dc) throw new Error(loc("Camp.AddCantUndo"));
  await roll.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor }), flavor: loc("Save.AddFlavor", { name: actor.name, reason: reason || f, kind: activityLabel(actor, prev.key) }) });
  let result = { ...foundry.utils.deepClone(prev), adds: [...(prev.adds ?? []), { formula: f, value, reason: String(reason ?? "").trim() }] };
  if (!prev.success && total >= prev.dc) {
    const ctx = { ...campContext(), ...(where === "march" ? { march: true } : {}) };
    const prep = activityPrep(actor, prev.key, ctx);
    // La CD es la de cuando se tiró (el clima o la zona pueden haber cambiado).
    result = await settleActivity(actor, prev.key, result, total, { ...prep, info: { ...(prep.info ?? {}), dc: prev.dc } });
    await deliverActivityItems(actor, prev.key, result);
  } else result.total = total;
  await asGM("campAdjust", { actorId, where, result });
  return result;
}

/* -------------------------------------------- */
/*  Elecciones y resultados                     */
/* -------------------------------------------- */

const owns = (actor, userId) => {
  const user = game.users.get(userId);
  return !!actor && !!user && (user.isGM || actor.testUserPermission(user, "OWNER"));
};

function requireCamp() { if (getState().phase !== PHASE.CAMP) throw new Error(loc("Errors.notCamp")); }
function requireTravelOrCamp() { if (![PHASE.TRAVEL, PHASE.CAMP].includes(getState().phase)) throw new Error(loc("Errors.notDayOrCamp")); }

/** Elige la actividad de un personaje (su dueño o el DM). */
export async function setChoice(actorId, key) {
  return asGM("campChoice", { actorId, key });
}

export async function setBrewTarget(actorId, key) {
  return asGM("campBrewTarget", { actorId, key });
}

/** Turno de guardia de un personaje (0, 1, 2 o null). */
export async function setWatch(actorId, shift) {
  return asGM("campWatch", { actorId, shift });
}

/** Reparte equilibradamente a los miembros participantes en los 3 turnos de guardia. */
export async function autoAssignWatches() {
  return asGM("campAutoWatches", {});
}

/** Actividades de recoger que también se pueden hacer de día (regla añadida «marchForage»). */
export const MARCH_KEYS = Object.freeze(["forage", "forageFeed", "hunt", "findWater", "explore", "herbs"]);

/** Las de recoger que se pueden hacer hoy de día: no con ritmo rápido (si viajan) y sólo las que existen hoy. */
export function marchAvailable(ctx = campContext()) {
  if (ctx.rules.extras?.marchForage === false) return [];
  if (ctx.pace === "fast" && ctx.travelled) return [];
  const camp = availableActivities({ ...ctx, travelled: false });
  return MARCH_KEYS.filter(k => camp.includes(k));
}

/** Quién hace hoy una actividad de recoger de día, y cuál. */
export function marchActivities(state = getState(), rules = getRules()) {
  const ok = marchAvailable({ ...campContext(state), rules });
  return members().map(actor => ({ actor, key: roleOf(actor, state.plan) })).filter(x => ok.includes(x.key));
}

/** Quienes forrajean de día (compatibilidad con la 1.5). */
export const marchForagers = (state = getState(), rules = getRules()) => marchActivities(state, rules).filter(x => x.key === "forage").map(x => x.actor);

/** La actividad de día de un personaje, o null. */
export const marchKeyOf = (state, actorId) => marchActivities(state).find(x => x.actor.id === actorId)?.key ?? null;

/** El jugador tira la actividad de día de su personaje (con desventaja si viajaron) y se la manda al DM. */
export async function rollMarch(actorId) {
  const actor = game.actors.get(actorId);
  const s = getState();
  if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const key = marchKeyOf(s, actorId);
  if (!key) throw new Error(loc("Errors.noMarch"));
  if (s.camp.march?.[actorId]) throw new Error(loc("Errors.alreadyRolled"));
  const result = await rollActivity(actor, key, { ...campContext(), march: true });
  await asGM("campMarch", { actorId, result });
  if (key === "herbs" && result.herbs) await giveHerbs(actor, result.herbs);
  if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (result.medicinalHerbs) await giveMedicinalHerbs(actor, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveWildHerbalMed(actor, result.wildHerbalMed.id, 1);
  if (result.mpIngredient) await giveMpIngredient(actor, result.mpIngredient.id, 1);
  if (key === "brew" && result.brewed) await giveBrewedPotion(actor, result.brewed, result.usedHerbs);
  return result;
}

/** El jugador tira la actividad de su personaje y se la manda al DM. */
export async function rollMine(actorId) {
  const actor = game.actors.get(actorId);
  const s = getState();
  if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const key = s.camp.choices[actorId];
  if (!key) throw new Error(loc("Errors.noChoice"));
  if (s.camp.results[actorId]) throw new Error(loc("Errors.alreadyRolled"));
  const result = await rollActivity(actor, key, campContext());
  await asGM("campResult", { actorId, result });
  if (key === "herbs" && result.herbs) await giveHerbs(actor, result.herbs);
  if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (result.medicinalHerbs) await giveMedicinalHerbs(actor, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveWildHerbalMed(actor, result.wildHerbalMed.id, 1);
  if (result.mpIngredient) await giveMpIngredient(actor, result.mpIngredient.id, 1);
  if (key === "tend") {
    const { firstPatient } = partyWoundSummary();
    openHGClinic(firstPatient ? { healer: actor, patient: firstPatient, tab: "wounds" } : { healer: actor });
  }
  if (key === "nurse" && result.hg) openSickClinic(actor);
  return result;
}

/** El DM tira las actividades de día de quienes no tienen jugador conectado (o PNJs). */
export async function rollMarchAbsent() {
  if (!isAuthority()) throw new Error(loc("Errors.gmOnly"));
  const s = getState(), ctx = campContext();
  if (![PHASE.TRAVEL, PHASE.CAMP].includes(s.phase)) throw new Error(loc("Errors.notDayOrCamp"));
  const march = {};
  for (const { actor, key } of marchActivities(s)) {
    if (s.camp.march?.[actor.id]) continue;
    const online = game.users.some(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"));
    if (online) continue;
    march[actor.id] = await rollActivity(actor, key, { ...ctx, march: true });
    if (key === "herbs" && march[actor.id].herbs) await giveHerbs(actor, march[actor.id].herbs);
    if (march[actor.id].hamundHerbs?.length) for (const h of march[actor.id].hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (march[actor.id].medicinalHerbs) await giveMedicinalHerbs(actor, march[actor.id].medicinalHerbs);
  if (march[actor.id].wildHerbalMed) await giveWildHerbalMed(actor, march[actor.id].wildHerbalMed.id, 1);
    if (march[actor.id].mpIngredient) await giveMpIngredient(actor, march[actor.id].mpIngredient.id, 1);
  }
  if (Object.keys(march).length) await recordResults(march, "march");
  return march;
}

/** Resumen de lo ya conseguido durante la marcha de hoy. */
export function marchGains(state = getState()) {
  const g = { food: 0, water: 0, raw: 0, herbs: 0, caches: 0, rolled: 0 };
  for (const r of Object.values(state.camp?.march ?? {})) {
    g.rolled++; g.food += r.food ?? 0; g.water += r.water ?? 0; g.raw += r.raw ?? 0; g.herbs += r.herbs ?? 0; if (r.cache) g.caches++;
  }
  return g;
}

/** El DM tira por quienes eligieron actividad y no tienen jugador conectado. */
export async function rollForAbsent() {
  if (!isAuthority()) throw new Error(loc("Errors.gmOnly"));
  const s = getState(), ctx = campContext();
  const out = {};
  for (const actor of members()) {
    const key = s.camp.choices[actor.id];
    if (!key || s.camp.results[actor.id]) continue;
    const online = game.users.some(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"));
    if (online) continue;
    const result = await rollActivity(actor, key, ctx);
    out[actor.id] = result;
    if (key === "herbs" && result.herbs) await giveHerbs(actor, result.herbs);
    if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (result.medicinalHerbs) await giveMedicinalHerbs(actor, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveWildHerbalMed(actor, result.wildHerbalMed.id, 1);
  if (result.mpIngredient) await giveMpIngredient(actor, result.mpIngredient.id, 1);
  if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (result.medicinalHerbs) await giveMedicinalHerbs(actor, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveWildHerbalMed(actor, result.wildHerbalMed.id, 1);
  if (result.mpIngredient) await giveMpIngredient(actor, result.mpIngredient.id, 1);
    if (key === "brew" && result.brewed) await giveBrewedPotion(actor, result.brewed, result.usedHerbs);
  }
  if (Object.keys(out).length) await recordResults(out);
  // Y las actividades de día de quienes no están.
  const march = {};
  for (const { actor, key } of marchActivities(s)) {
    if (s.camp.march?.[actor.id]) continue;
    const online = game.users.some(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"));
    if (online) continue;
    march[actor.id] = await rollActivity(actor, key, { ...ctx, march: true });
    if (key === "herbs" && march[actor.id].herbs) await giveHerbs(actor, march[actor.id].herbs);
    if (march[actor.id].hamundHerbs?.length) for (const h of march[actor.id].hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (march[actor.id].medicinalHerbs) await giveMedicinalHerbs(actor, march[actor.id].medicinalHerbs);
  if (march[actor.id].wildHerbalMed) await giveWildHerbalMed(actor, march[actor.id].wildHerbalMed.id, 1);
    if (march[actor.id].mpIngredient) await giveMpIngredient(actor, march[actor.id].mpIngredient.id, 1);
  }
  if (Object.keys(march).length) await recordResults(march, "march");
  return { ...out, ...Object.fromEntries(Object.entries(march).map(([k, v]) => [`march:${k}`, v])) };
}

/** Entrega la poción menor destilada en el campamento (y gasta 1 hierba medicinal si se usó). */
export async function giveBrewedPotion(actor, potionKey, usedHerbs = 0) {
  if (!actor || !potionKey) return null;
  let left = usedHerbs === true ? 1 : (Number(usedHerbs) || 0);
  while (left > 0) {
    const herb = herbItemOf(actor);
    if (!herb) break;
    const q = Number(herb.system?.quantity) || 1;
    const take = Math.min(q, left);
    if (q > take) await herb.update({ "system.quantity": q - take });
    else await herb.delete();
    left -= take;
  }
  // Remedio: apila con uno igual del inventario (los crea igual que el compendio o la clínica de HG).
  const remedy = remedyKeyOf(potionKey);
  const existing = actor.items?.find?.(i => (remedy ? remedyOf(i) === remedy : potionKeyOf(i) === potionKey));
  if (existing) return existing.update({ "system.quantity": (Number(existing.system?.quantity) || 0) + 1 });
  const data = remedy ? remedyItemData(remedy, 1) : potionItemData(potionKey, 1);
  return data ? actor.createEmbeddedDocuments("Item", [data]) : null;
}

/** Hierbas medicinales (material para los útiles de herborista de Heridas Graves). */
export async function giveHerbs(actor, n) {
  const name = loc("Camp.HerbItem");
  const have = actor.items.find(i => i.name === name);
  if (have) return have.update({ "system.quantity": (Number(have.system?.quantity) || 0) + n });
  return actor.createEmbeddedDocuments("Item", [{
    name, type: "loot", img: "icons/consumables/plants/leaf-herb-green.webp",
    system: { quantity: n, weight: { value: 0.1 }, price: { value: 1, denomination: "gp" }, description: { value: `<p>${loc("Camp.HerbHint")}</p>` } }
  }]);
}

/* -------------------------------------------- */
/*  Lado del DM                                 */
/* -------------------------------------------- */

export function initCamp() {
  register("campBrewTarget", async ({ actorId, key }, from) => {
    requireCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (!brewOptionsFor(actor, campContext()).includes(key)) throw new Error(loc("Errors.notAvailable"));
    if (getState().camp.results[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    await updateState({ camp: { brewTarget: { [actorId]: key } } });
    return true;
  });
  register("campChoice", async ({ actorId, key }, from) => {
    requireCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (key && !participates(actor)) throw new Error(loc("Errors.notParticipating"));
    const s = getState();
    if (s.camp.results[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    if (key && !availableActivities(campContext()).includes(key)) throw new Error(loc("Errors.notAvailable"));
    if (key && !canDo(actor, key)) throw new Error(loc(ACTIVITIES[key].requires === "cook" ? "Errors.noCook" : "Errors.noBerrySpell"));
    await updateState({ camp: { choices: { [actorId]: key || null } } });
    return true;
  });
  register("campAutoWatches", async (_, from) => {
    requireCamp();
    if (!game.users.get(from)?.isGM) throw new Error(loc("Errors.gmOnly"));
    const list = members().filter(participates);
    const watches = [[], [], []];
    list.forEach((a, i) => watches[i % 3].push(a.id));
    await updateState({ camp: { watches } });
    return true;
  });
  register("campWatch", async ({ actorId, shift }, from) => {
    requireCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (shift != null && !participates(actor)) throw new Error(loc("Errors.notParticipating"));
    const s = getState();
    const watches = s.camp.watches.map(w => w.filter(id => id !== actorId));
    if (shift != null && shift >= 0 && shift < 3) watches[shift].push(actorId);
    await updateState({ camp: { watches } });
    return true;
  });
  register("campMarch", async ({ actorId, result }, from) => {
    requireTravelOrCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    const s = getState();
    if (marchKeyOf(s, actorId) !== result?.key) throw new Error(loc("Errors.noMarch"));
    if (s.camp.march?.[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    await recordResults({ [actorId]: result }, "march");
    return true;
  });
  register("campAdjust", async ({ actorId, where, result }, from) => {
    const s = getState();
    if (s.camp?.resolved || !["results", "march"].includes(where)) throw new Error(loc("Camp.AddClosed"));
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    const prev = s.camp?.[where]?.[actorId];
    if (!prev || prev.key !== result?.key) throw new Error(loc("Camp.AddNothing"));
    await updateState({ camp: { [where]: { [actorId]: result } } });
    await postActivityCard(actorId, result).catch(err => console.warn(`${MODULE_ID} | tarjeta de actividad`, err));
    if (result.cache && !prev.cache) Hooks.callAll(`${MODULE_ID}.campCache`, actorId, result);
    return true;
  });
  register("campResult", async ({ actorId, result }, from) => {
    requireCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (getState().camp.results[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    await recordResults({ [actorId]: result });
    return true;
  });
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action !== "exp-act-add") return;
    try {
      const { actor: actorId, where } = button?.dataset ?? {};
      const r = getState().camp?.[where]?.[actorId];
      const answer = r ? await askRollAdd(activityLabel(game.actors.get(actorId), r.key)) : null;
      if (answer && typeof answer === "object") await addToActivity(actorId, where, answer);
      else if (!r) throw new Error(loc("Camp.AddNothing"));
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
  Hooks.on("flash-rolls-5e.rollComplete", async (data) => {
    if (!game.user.isGM || !data?.groupRollId || !data?.actorId) return;
    const job = FLASH_PENDING.get(data.groupRollId);
    if (!job || job.actorId !== data.actorId) return;
    FLASH_PENDING.delete(data.groupRollId);
    const actor = game.actors.get(data.actorId);
    if (!actor) return;
    const cur = getState();
    if (job.where === "march" ? cur.camp?.march?.[actor.id] : cur.camp?.results?.[actor.id]) return;
    const total = Number(data.total) || 0;
    const nat = naturalD20(data.roll);
    const result = await finishActivityRoll(actor, job.key, job.res, total, nat, job.prep);
    await recordResults({ [actor.id]: result }, job.where === "march" ? "march" : "results");
    if (job.key === "herbs" && result.herbs) await giveHerbs(actor, result.herbs);
    if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHamundHerb(actor, h.id, 1);
  if (result.medicinalHerbs) await giveMedicinalHerbs(actor, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveWildHerbalMed(actor, result.wildHerbalMed.id, 1);
  if (result.mpIngredient) await giveMpIngredient(actor, result.mpIngredient.id, 1);
    if (job.key === "brew" && result.brewed) await giveBrewedPotion(actor, result.brewed, result.usedHerbs);
  });
}

/** Lo conseguido en una actividad, en texto («9 lb de comida, 3 gal sin hervir»), o «» si nada. */
export function gainsText(r) {
  return [r.food ? loc("Camp.Food", { n: r.food }) : "", r.feed ? loc("Camp.Feed", { n: r.feed }) : "", r.water ? loc("Camp.Water", { n: r.water }) : "", r.raw ? loc("Camp.Raw", { n: r.raw }) : "",
    r.herbs ? loc("Camp.Herbs", { n: r.herbs }) : "", r.hamundHerbs?.length ? r.hamundHerbs.map(h => h.name).join(", ") : "", r.cache ? loc("Camp.Cache") : "", r.key === "camp" ? loc(r.boil ? "Camp.Boiled" : "Camp.NotBoiled") : "",
    r.goodberry ? loc("Berry.Got", { n: r.goodberry }) : "", r.badBerries ? loc("Berry.Bad") : "", r.brewed ? loc("Camp.Brewed", { name: brewLabel(r.brewed, { full: true }) }) : "",
    r.key === "nurse" ? loc(r.hg ? "Camp.NursedHG" : r.success ? "Camp.Nursed" : "Camp.NotNursed") : ""].filter(Boolean).join(", ");
}

/** Tarjeta para todos con el resultado de una tirada de actividad (de día o de noche). */
async function postActivityCard(actorId, r) {
  if (r?.total == null) return null;
  const actor = game.actors.get(actorId);
  const what = r.march ? loc(`Camp.MarchWhat.${r.key}`) : activityLabel(actor, r.key);
  const rows = [
    { label: loc("ActCard.Roll"), value: `${r.total} / ${loc("ActCard.DC", { dc: r.dc })}` },
    { label: loc("ActCard.Result"), value: r.success ? (gainsText(r) || loc("Camp.Done")) : r.badBerries ? loc("Berry.Bad") : loc("ActCard.Fail"), tone: r.success ? "good" : "bad" }
  ];
  if (r.help) rows.push({ label: loc("ActCard.Help"), value: `${r.help.name}: ${r.help.formula} = +${r.help.total}` });
  if (r.potion) rows.push({ label: loc("ActCard.Potion"), value: `${loc(`Potion.${r.potion.key}.Name`)} (${r.potion.formula}) = +${r.potion.total}` });
  if (r.usedHerbs) rows.push({ label: loc("ActCard.Herbs"), value: loc(Number(r.usedHerbs) > 1 ? "ActCard.HerbsUsedN" : "ActCard.HerbsUsed", { n: Number(r.usedHerbs) || 1 }) });
  if (r.enhancedCancel) rows.push({ label: loc("ActCard.Enhance"), value: loc("ActCard.EnhanceCancel") });
  else if (r.enhancedAdv) rows.push({ label: loc("ActCard.Enhance"), value: loc("ActCard.EnhanceAdv") });
  if (r.key === "explore" && r.success) rows.push({ label: loc("ActCard.Cache"), value: loc(r.cache ? "ActCard.CacheYes" : "ActCard.CacheNo", { d: r.find ?? "—" }) + (r.cacheAdv ? ` · ${loc("ActCard.CacheAdv")}` : "") });
  if (r.why?.length) rows.push({ label: loc("ActCard.Why"), value: loc("Why.Short", { why: r.why.join(", ") }) });
  if (r.adds?.length) rows.push({ label: loc("ActCard.Added"), value: r.adds.map(a => `${a.reason || a.formula} (${a.value >= 0 ? "+" : ""}${a.value})`).join(", ") });
  // «Añadir» (Guía, inspiración bárdica, una dote…) mientras no se resuelve el campamento; solo quien lleva al personaje y el DJ.
  const buttons = NO_ADD.has(r.key) ? [] : [{ action: "exp-act-add", label: loc("Save.Add"), icon: "fa-solid fa-plus",
    data: { actor: actorId, where: r.march ? "march" : "results", "owner-only": "" } }];
  const html = card({ icon: ACTIVITIES[r.key]?.icon ?? "fa-solid fa-dice-d20", kind: "activity", tone: r.success ? "good" : "bad",
    title: `${actor?.name ?? "—"} · ${what}`, rows, buttons });
  return postCard(html, { flags: { kind: "activity" } });
}

/** Lado del DM: guarda los resultados, anuncia los alijos y premia los 20 naturales. */
async function recordResults(results, where = "results") {
  await updateState({ camp: { [where]: results } });
  for (const [actorId, result] of Object.entries(results)) await postActivityCard(actorId, result).catch(err => console.warn(`${MODULE_ID} | tarjeta de actividad`, err));
  // Cocinar (Chef o Ambrosía): la tanda de la noche, en el inventario del cocinero.
  if (where === "results") for (const [actorId, result] of Object.entries(results)) {
    if (result.key === "cook") await cookTreats(game.actors.get(actorId), "night").catch(err => console.warn(`${MODULE_ID} | cocinar`, err));
  }
  const rules = getRules();
  for (const [actorId, result] of Object.entries(results)) {
    if (result.cache) Hooks.callAll(`${MODULE_ID}.campCache`, actorId, result);
    if (result.nat === 20 && rules.extras?.campInspiration) {
      await awardInspiration(game.actors.get(actorId), { activity: loc(`Activity.${result.key}`).toLowerCase() });
    }
  }
}

/** Resumen de lo conseguido en el campamento. */
export function campGains(state = getState()) {
  const g = { food: 0, water: 0, raw: 0, feed: 0, herbs: 0, caches: 0 };
  for (const r of [...Object.values(state.camp.results ?? {}), ...Object.values(state.camp.march ?? {})]) {
    g.food += r.food ?? 0; g.water += r.water ?? 0; g.raw += r.raw ?? 0; g.feed += r.feed ?? 0; g.herbs += r.herbs ?? 0; if (r.cache) g.caches++;
  }
  return g;
}

/** ¿Alguien hierve el agua esta noche? */
export const boiling = (state = getState()) => Object.values(state.camp.results ?? {}).some(r => r.key === "camp" && r.boil);

/** Cazadores con éxito o no (todos hacen ruido). */
export const hunters = (state = getState()) => Object.entries(state.camp.choices ?? {}).filter(([, k]) => k === "hunt").length;

/** Dado de ayuda escalado según el modificador de la habilidad relacionada. */
export function campHelpDie(mod = 0) {
  const m = Number(mod) || 0;
  if (m >= 6) return "1d10";
  if (m >= 4) return "1d8";
  if (m >= 2) return "1d6";
  return "1d4";
}

/** Devuelve quién apoya a `targetActorId` en el campamento (pierde su propia acción nocturna). */
export function campAssistOf(state, targetActorId) {
  const assists = state?.camp?.assist ?? {};
  return Object.entries(assists).find(([, target]) => target === targetActorId)?.[0] ?? null;
}

/** Asigna o quita un ayudante en campamento; bloquea su ranura de actividad propia. */
export async function assignCampAssist(helperActorId, targetActorId = null) {
  if (!helperActorId) return;
  const s = getState();
  const assist = { ...(s.camp?.assist ?? {}) };
  const choices = { ...(s.camp?.choices ?? {}) };
  if (targetActorId && targetActorId !== helperActorId) {
    assist[helperActorId] = targetActorId;
    delete choices[helperActorId];
  } else {
    delete assist[helperActorId];
  }
  await updateState({ camp: { ...(s.camp ?? {}), assist, choices } });
}
