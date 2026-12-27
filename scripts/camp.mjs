/**
 * Campamento: actividades al final del día, sus tiradas y lo que consiguen. Cada jugador tira lo suyo;
 * el DM guarda los resultados y tira por los ausentes.
 */
import { hasJungleMachete, hasProbePole, partyHasWaterSalts } from "./data/shelter-gear.mjs";
import { SOURCES, castProvision, sourcesOf } from "./provisions.mjs";
import { TOOLS, cookOf, cookTreats, featsOn } from "./feats.mjs";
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
import { BUILD_DC, TALES_DC } from "./data/camp-upgrades.mjs";
import { addWork, campHas, campNumber, homeTonight } from "./named-camps.mjs";
import { activityDie, canUnwind, hasFlaw, noteRoll, payPush, pushBlocked, stuckChoice, sureActivity, temperOn, travellers } from "./temper.mjs";
import { placeBonus } from "./place-bonus.mjs";
import { guideNumber } from "./guides.mjs";
import { canPreserve, dryCapacity, preserveDC } from "./preserve.mjs";
import { awardInspiration, managedMessage, naturalD20 } from "./compat.mjs";
import { grievousOf, hgCare, openHGClinic } from "./hg-bridge.mjs";
import { REMEDIES, remedyItemData, remedyOf } from "./data/remedies.mjs";
import { forageFinds, foragesBulk, giveHerb, herbsArriveUnknown, herbsOn } from "./herbs.mjs";
import { diseasesOf, nurseDC, sickMembers } from "./diseases.mjs";
import { askRollAdd } from "./saves.mjs";
import { rollShelterFire } from "./shelter-fire.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { askExtraTinderboxes, shelterDC, weatherEffects } from "./weather.mjs";
import { herbForageBonus, adjustGearWear, clearGearWear, gearWearInfo, hasTinkersTools, wornMembers } from "./weather-day.mjs";
import { cleanGrime, grimyMembers } from "./gear-grime.mjs";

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
  // Secar y ahumar lo que sobre de la cena: hace falta el equipo de secado y, para mucho, sal (preserve.mjs).
  preserve: { icon: "fa-solid fa-bacon", skill: "sur", dc: "preserve", extra: "preserveFood", dryer: true },
  // Dotes Chef o Ambrosía: una hora cocinando golosinas (sin tirada).
  cook: { icon: "fa-solid fa-utensils", skill: null, dc: null, requires: "cook", feat: true },
  tend: { icon: "fa-solid fa-kit-medical", skill: null, dc: null, hg: true },
  // Cuidar enfermos: Medicina contra la CD más alta de las enfermedades del grupo; éxito → ventaja en sus salvaciones de mañana.
  nurse: { icon: "fa-solid fa-user-nurse", skill: "med", dc: "nurse", extra: "nurseSick", sick: true },
  // Mantenimiento de equipo: sólo aparece si alguien lleva el efecto de desgaste climático.
  maintain: { icon: "fa-solid fa-screwdriver-wrench", skill: "sur", dc: "maintain", wear: true },
  // Leer un libro de Volo (Heridas Graves): avanza 1 día de estudio sin tirada; al completarse otorga su beneficio y se consume.
  // Contar historias: Interpretación; si sale, anima al grupo (morale.mjs).
  tales: { icon: "fa-solid fa-guitar", skill: "prf", dc: "tales", extra: "morale" },
  // Construir: solo en un campamento con nombre que tenga una obra empezada (named-camps.mjs).
  build: { icon: "fa-solid fa-hammer", skill: "athsur", dc: "build", extra: "namedCamps", home: true },
  read: { icon: "fa-solid fa-book-skull", skill: null, dc: null, hg: true, requires: "voloBook" },
  // Desahogarse (moral de cada uno): la noche para uno mismo. Lo que hace se cuenta al amanecer (temper.mjs).
  unwind: { icon: "fa-solid fa-spa", skill: null, dc: null, temper: true, requires: "unwind" },
  rest: { icon: "fa-solid fa-bed", skill: null, dc: null }
});

export const BREW_OPTIONS = Object.freeze(["restorative_1", "explorer_1", "watcher_1", "seeker_1", "shelterer_1", "acclimate_1"]);
export const BREW_TIER2_OPTIONS = Object.freeze(["restorative_2", "explorer_2", "watcher_2", "seeker_2", "shelterer_2", "acclimate_2"]);
export const BREW_TIER3_OPTIONS = Object.freeze(["restorative_3", "explorer_3", "watcher_3", "seeker_3", "shelterer_3", "acclimate_3"]);
export function partyWoundSummary(list = members()) {
  let total = 0, firstPatient = null;
  const details = [];
  for (const a of list) {
    const w = grievousOf(a);
    const n = w.length;
    if (n > 0) {
      total += n;
      firstPatient ??= a;
      details.push({ actor: a, count: n, names: w.map(x => x?.name).filter(Boolean) });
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
    if (a.temper && !temperOn()) return false;
    if (a.feat && !featsOn()) return false;
    if (a.sick && !sickMembers().length) return false;
    if (a.wear && !wornMembers().length && !grimyMembers().length) return false;
    if (a.dryer && !canPreserve(rules)) return false;
    if (a.home && !homeTonight()?.project) return false;
    if (key === "fish" && !WATER_ZONES.includes(zone)) return false;
    if ((key === "forage" || key === "forageFeed") && pace === "fast" && travelled) return false;
    return true;
  }).map(([key]) => key);
}

/** CD de una actividad hoy (null si no lleva tirada). */

/** Destinatario de la actividad «Mantenimiento de equipo»: el elegido, si sigue desgastado; si no, el propio actor o el primero. */
export function wearTargetOf(actor, s = getState()) {
  const worn = wornMembers();
  if (!worn.length) return null;
  const chosenId = s?.camp?.wearTarget?.[actor?.id] ?? null;
  return (chosenId && worn.find(a => a.id === chosenId))
    ?? (actor && worn.find(a => a.id === actor.id))
    ?? worn[0]
    ?? null;
}

/** Guarda a qué personaje reparará `actorId` en «Mantenimiento de equipo». */
export async function setWearTarget(actorId, targetId) {
  return asGM("campPick", { actorId, slot: "wearTarget", value: targetId || null });
}

export function activityDC(key, ctx) {
  const a = ACTIVITIES[key];
  if (a?.dc === "nurse") {
    // Con Heridas Graves no hay tirada de grupo: se trata a cada enfermo en la clínica.
    if (hgCare()) return null;
    const dc = nurseDC(ctx?.rules ?? getRules());
    return dc ? { dc, advantage: false, disadvantage: false, parts: [{ label: loc("DC.Base.nurse"), value: dc }] } : null;
  }
  if (a?.dc === "tales" || a?.dc === "build") {
    const dc = (a.dc === "tales" ? TALES_DC : BUILD_DC) + (ctx?.meatgrinder ? 2 : 0);
    return { dc, advantage: false, disadvantage: false, parts: [{ label: loc(`DC.Base.${a.dc}`), value: dc }] };
  }
  if (a?.dc === "preserve") return preserveDC({ weather: ctx?.weather ?? {}, rules: ctx?.rules ?? getRules(), meatgrinder: !!ctx?.meatgrinder });
  if (a?.dc === "maintain") {
    const mg = ctx?.meatgrinder ? 2 : 0;
    const target = wearTargetOf(ctx?.actor ?? null);
    const lvl = target ? (gearWearInfo(target)?.level ?? 1) : 1;
    const base = lvl >= 5 ? 17 : lvl >= 3 ? 14 : 12;
    const dc = base + mg;
    return { dc, advantage: false, disadvantage: false, parts: [{ label: loc("DC.Base.maintain"), value: dc }] };
  }
  if (a?.dc === "shelter") {
    const mg = !!ctx?.meatgrinder;
    const w = ctx?.weather ?? {};
    const rules = ctx?.rules ?? getRules();
    const base = shelterDC(w, { meatgrinder: mg }) ?? weatherEffects(w, rules, { meatgrinder: mg }).fireDC;
    const dc = base ? Math.max(5, base + placeBonus("shelter")) : null;
    return dc ? { dc, advantage: false, disadvantage: false, parts: [{ label: loc("DC.Base.shelter"), value: dc }] } : null;
  }
  const out = a?.dc ? computeDC(a.dc, ctx) : null;
  const garden = out && ["forage", "forageFeed"].includes(key) && !ctx?.march ? campNumber("forage") : 0;
  if (garden) {
    out.dc = Math.max(5, out.dc + garden);
    out.parts = [...(out.parts ?? []), { label: loc("Upgrade.garden.Name"), value: garden }];
  }
  if (out && (key === "forage" || key === "forageFeed" || key === "explore") && members().some(m => hasJungleMachete(m))) {
    out.dc = Math.max(5, out.dc - 1);
    out.parts = [...(out.parts ?? []), { label: loc("DC.Mod.jungleMachete"), value: -1 }];
  }
  return out;
}

/** ¿Puede hacer hoy la actividad «Bayas del bien»? (conjuro preparado y algún espacio o forma de lanzarlo) */
export const berryReady = (actor) => sourcesOf(actor).some(s => s.key === "goodberry" && s.ready && s.options.length);

/** Lo que pide cada actividad «personal» (conjuro o dote). */
/** Libros de Volo (Heridas Graves) que lleva el actor y aún pueden estudiarse. */
export function voloBooksOf(actor) {
  const fn = globalThis.HeridasGraves?.afflictions?.voloBooks;
  return typeof fn === "function" && actor ? (fn(actor) ?? []) : [];
}

/** Libro de Volo elegido para leer en este campamento (o el primero estudiable). */
export function readTargetOf(actor, s = getState()) {
  const books = voloBooksOf(actor);
  if (!books.length) return null;
  const chosenKey = s?.camp?.readTarget?.[actor?.id] ?? null;
  return (chosenKey && books.find(b => b.key === chosenKey)) ?? books[0] ?? null;
}

/** Guarda qué libro de Volo leerá `actorId` en el campamento. */
export async function setReadTarget(actorId, bookKey) {
  return asGM("campPick", { actorId, slot: "readTarget", value: bookKey || null });
}

/** Avanza 1 día de estudio en el libro de Volo elegido para `actor` y devuelve el resultado de campamento. */
async function runReadActivity(actor, s = getState()) {
  const studyFn = globalThis.HeridasGraves?.afflictions?.studyVoloBook;
  const target = readTargetOf(actor, s);
  if (typeof studyFn !== "function" || !target) throw new Error(loc("Errors.noVoloBook"));
  const res = await studyFn(actor, target.key);
  if (!res) throw new Error(loc("Errors.noVoloBook"));
  return {
    key: "read",
    success: true,
    readBook: {
      key: res.key,
      short: target.short,
      days: res.days,
      total: res.total,
      mastered: !!res.mastered,
      reward: target.reward
    }
  };
}

const REQUIRES = { goodberry: berryReady, cook: (actor) => !!cookOf(actor), voloBook: (actor) => voloBooksOf(actor).length > 0, unwind: canUnwind };
export const canDo = (actor, key) => !ACTIVITIES[key]?.requires || !!REQUIRES[ACTIVITIES[key].requires]?.(actor);

/** Las actividades de hoy que puede elegir este personaje (las de conjuro o dote, sólo si las tiene). */
export const activitiesFor = (actor, acts) => acts.filter(k => canDo(actor, k));

/** Nombre de una actividad para este personaje («Cocinar golosinas» o «Preparar ambrosía dichosa»). */
export const activityLabel = (actor, key) => key === "cook" && cookOf(actor)?.kind === "ambrosia" ? loc("Activity.cookAmbrosia") : loc(`Activity.${key}`);

const skillTotal = (actor, k) => Number(actor.system?.skills?.[k]?.total) || 0;
const skillFor = (actor, a) => {
  if (a.skill === "natsur") return skillTotal(actor, "nat") > skillTotal(actor, "sur") ? "nat" : "sur";
  if (a.skill === "athsur") return skillTotal(actor, "ath") > skillTotal(actor, "sur") ? "ath" : "sur";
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

const hasCookTools = (actor) => (actor.items ?? []).some?.(i => i.system?.type?.baseItem === "cook" || TOOLS.cook.test(i.name ?? ""));
const hasTackle = (actor) => actor.items?.some?.(i => /(aparejos? de pesca|fishing tackle)/i.test(i.name ?? ""));
export function herbItemOf(actor) {
  const name = loc("Camp.HerbItem");
  return actor?.items?.find?.(i => i.system?.identified !== false && (Number(i.system?.quantity) || 0) >= 1 && (i.name === name || /(hierbas? medicinal|medicinal herbs?)/i.test(i.name ?? ""))) ?? null;
}
export function herbQty(actor) {
  const name = loc("Camp.HerbItem");
  return (actor?.items ?? []).reduce((sum, i) => sum + ((i.system?.identified !== false && (i.name === name || /(hierbas? medicinal|medicinal herbs?)/i.test(i.name ?? ""))) ? (Number(i.system?.quantity) || 0) : 0), 0);
}
/** ¿Lleva físicamente en el inventario útiles de herborista o suministros de alquimista? */
export function ownsBrewTool(actor) {
  if (!actor) return false;
  return (actor.items ?? []).some(i => i.type === "tool" && /(herbal|herbol|herbor|alchem|alquim)/i.test(i.name ?? ""));
}
/** ¿Ya realizó una actividad en la fase de marcha hoy? (Preparar pociones exige no haber hecho marcha.) */
export const didMarchActivity = (actor, state = getState()) => !!(actor?.id && state?.camp?.march?.[actor.id]);

export function hasAlchemyTool(actor) {
  if (!actor) return false;
  if ((Number(actor.system?.tools?.herb?.value) || 0) >= 1 || (Number(actor.system?.tools?.alchemist?.value) || 0) >= 1) return true;
  return (actor.items ?? []).some(i => i.type === "tool" && /(herbal|herbol|herbor|alchem|alquim)/i.test(i.name ?? "") && (Number(i.system?.proficient) || 0) >= 1);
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
  const st = ctx.state ?? getState();
  const baseOk = ownsBrewTool(actor) && !didMarchActivity(actor, st);
  if (!baseOk) return [];
  const canTier2 = ctx.rules?.extras?.campBrewTier2 !== false && hasAlchemyTool(actor) && herbQty(actor) >= 2;
  return [...BREW_OPTIONS, ...brewRemedyOptions(), ...(canTier2 ? BREW_TIER2_OPTIONS : [])];
}

/** Motivo localizado por el que una poción está bloqueada en «Preparar poción» (o null si está disponible). */
export function brewMissingReason(actor, key, ctx = campContext()) {
  if (BREW_TIER3_OPTIONS.includes(key)) return loc("Camp.BrewReqTier3");
  const st = ctx.state ?? getState();
  const miss = [];
  if (!ownsBrewTool(actor)) miss.push(loc("Camp.BrewReqOwnTool"));
  if (didMarchActivity(actor, st)) miss.push(loc("Camp.BrewReqNoMarch"));
  if (BREW_TIER2_OPTIONS.includes(key)) {
    if (ctx.rules?.extras?.campBrewTier2 === false) return loc("Camp.BrewReqRuleOff");
    if (!hasAlchemyTool(actor)) miss.push(loc("Camp.BrewReqTool"));
    if (herbQty(actor) < 2) miss.push(loc("Camp.BrewReqHerbs", { n: herbQty(actor) }));
  }
  return miss.length ? miss.join(", ") : null;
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
 * @returns {Promise<{key: string, actorId: string, success: boolean, total: number|null, dc: number|null, food: number, water: number, raw: number, cache: boolean, boil: boolean, herbs: number}|null>} null si cierra el cuadro
 */
export async function rollActivity(actor, key, ctx = campContext()) {
  const a = ACTIVITIES[key];
  if (!a) throw new Error(`Actividad desconocida: ${key}`);
  const res = { key, actorId: actor.id, success: true, total: null, dc: null, food: 0, water: 0, raw: 0, cache: false, boil: false, herbs: 0 };
  const s = getState();
  const brewTarget = key === "brew" ? brewTargetOf(actor.id, s, actor, ctx) : null;
  const brewTier = brewTierOf(brewTarget);
  const info = activityDC(key, { ...ctx, brewTier, actor });
  if (key === "camp" && !info) return { ...res, boil: true };
  if (key === "nurse" && hgCare()) return { ...res, hg: true };
  if (!a.skill || !info) return res;
  if (a.requires === "goodberry" && !berryReady(actor)) throw new Error(loc("Errors.noBerrySpell"));
  const skill = skillFor(actor, a);
  if (sureActivity(actor, s) && !NO_ADD.has(key)) return sureOutcome(actor, key, res, ctx, { skill, info });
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
  const hasAdv = (key === "fish" && hasTackle(actor)) || (key === "preserve" && hasCookTools(actor)) || (key === "brew" && brewTier === 1 && brewUsesHerbs > 0) || enhanced;
  const advantage = hasAdv && !hasDis;
  const disadvantage = hasDis && !hasAdv;
  if (ctx.march) res.march = true;
  res.why = disadvantageReasons(actor, { storm: !!info.disadvantage, marching, tired });
  if (enhanced && hasDis) res.enhancedCancel = true;
  else if (enhanced && !hasDis) res.enhancedAdv = true;
  const flavor = loc("Camp.Flavor", { activity: loc(`Activity.${key}`), dc: info.dc }) + (res.why.length ? ` · ${loc("Why.Label", { why: res.why.join(", ") })}` : "");
  const rolls = await actor.rollSkill(
    { skill, target: info.dc, advantage: advantage || undefined, disadvantage: disadvantage || undefined },
    { configure: ctx.configure !== false },
    managedMessage({ data: { flavor } }, { noPrompt: ctx.configure === false })
  );
  // Cerró el cuadro: no ha tirado, así que ni acierta ni falla.
  if (rolls?.[0]?.total == null) return null;
  return finishActivityRoll(actor, key, res, rolls[0].total, naturalD20(rolls[0]), { ctx, s, skill, info, expPot, restPot, brewTarget, brewUsesHerbs });
}

async function finishActivityRoll(actor, key, res, baseTotal, nat, { ctx, s, skill, info, expPot, restPot, brewTarget, brewUsesHerbs }) {
  let total = baseTotal;
  if (ctx.march) {
    const helper = marchHelperFor(key, s.plan, ctx.rules);
    // «Paranoico» (moral individual) no acepta la ayuda de nadie.
    if (helper?.formula && !hasFlaw(actor, "paranoid")) {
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
  // La moral de cada uno (o el ánimo del grupo): un dado que suma o resta (no a quien intenta levantarlo).
  const mood = key === "tales" ? null : activityDie(actor);
  if (mood) {
    const mRoll = await new Roll(mood).evaluate();
    await waitDice(mRoll, { theme: "camp" });
    total += mRoll.total;
    res.mood = { formula: mood, total: mRoll.total };
  }
  res.nat = nat ?? null;
  return settleActivity(actor, key, res, total, { ctx, skill, info, brewTarget, brewUsesHerbs });
}

/** «Hijo de la selva»: sale bien sin tirar y da el doble de comida, agua y hierbas. */
async function sureOutcome(actor, key, res, ctx, { skill, info }) {
  const prep = activityPrep(actor, key, ctx);
  const out = await settleActivity(actor, key, { ...res, ...(ctx.march ? { march: true } : {}), nat: null, sure: true }, info.dc, { ...prep, skill, info });
  for (const k of ["food", "feed", "water", "raw", "herbs", "medicinalHerbs"]) if (out[k]) out[k] *= 2;
  return out;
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
    if (herbsOn(ctx.rules)) {
      // La humedad y el guía ayudan a encontrar hierbas; el calor extremo, lo contrario.
      Object.assign(res, forageFinds(actor, total + herbForageBonus(), ctx.zone));
      if (foragesBulk(actor)) res.medicinalHerbs = Math.max(1, (await yieldRoll(`1d6 + ${wis}`)));
    }
  }
  else if (key === "forageFeed") { res.feed = await yieldRoll(`2d6 + ${wis}`); }
  else if (key === "findWater") { const g = await yieldRoll(`2d6 + ${wis}`); if (rainy) res.water = g; else res.raw = g; }
  else if (key === "camp") res.boil = true;
  else if (key === "preserve") res.dry = dryCapacity(total, info.dc);
  else if (key === "build") res.work = total >= info.dc + 5 ? 2 : 1;
  else if (key === "explore") {
    const seekerEntry = activePotions(ctx.state ?? getState(), actor.id)?.seeker;
    const seeker = seekerEntry?.key ? potionSpec(seekerEntry.key) : null;
    const baseAdv = Number(actor.system?.skills?.[skill]?.value) >= 1;
    const extraFromAdv = !!(baseAdv && seeker?.bonusCacheOnAdv);
    const probeBonus = hasProbePole(actor) ? 1 : 0;
    const cacheMod = (Number(seeker?.cacheMod) || 0) + (extraFromAdv ? 1 : 0) + probeBonus + guideNumber("cache");
    res.cacheAdv = baseAdv || !!seeker?.cacheAdv;
    const d = await yieldRoll(res.cacheAdv ? "2d20kh" : "1d20");
    const baseNeed = ctx.meatgrinder ? ctx.rules.meatgrinder.exploreCache : ctx.rules.exploreCache;
    const need = Math.max(2, baseNeed - cacheMod);
    res.cache = d >= need; res.find = d; res.cacheNeed = need;
    if (cacheMod > 0) res.seekerBonus = cacheMod;
    if (extraFromAdv && res.cache) res.bonusCache = true;
  } else if (key === "herbs") res.herbs = await yieldRoll("1d4");
  else if (key === "brew") { res.brewed = brewTarget; res.usedHerbs = brewUsesHerbs; }
  return res;
}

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
  if (result.hamundHerbs?.length) for (const h of result.hamundHerbs) await giveHerb("hamund", actor, h.id);
  if (result.medicinalHerbs) await giveHerb("bulk", actor, null, result.medicinalHerbs);
  if (result.wildHerbalMed) await giveHerb("wild", actor, result.wildHerbalMed.id);
  if (result.mpIngredient) await giveHerb("mp", actor, result.mpIngredient.id);
  if (key === "brew" && result.brewed) await giveBrewedPotion(actor, result.brewed, result.usedHerbs);
}

/** Actividades a las que «Añadir» no tiene sentido (no es una tirada contra una CD de lo que se consigue). */
const NO_ADD = new Set(["goodberry", "nurse", "tend", "camp", "maintain", "shelter", "read"]);
/** ¿Se le puede añadir algo a ese resultado? */
export const canAddTo = (r) => r?.total != null && r.dc != null && !NO_ADD.has(r.key);

/**
 * Añadir a la tirada de una actividad (en el cliente de quien la lleva o del DJ) un dado o un número: Guía,
 * inspiración bárdica, una dote… Mientras el campamento no se ha resuelto. Si un fallo pasa a éxito, se tira entonces
 * lo conseguido; un añadido no puede convertir un éxito en fallo (lo conseguido ya se tiró).
 * @param {"results"|"march"} where  actividad del campamento o de la marcha
 */
export async function addToActivity(actorId, where = "results", { formula = "", reason = "", messageId = null, nat = null } = {}) {
  const s = getState();
  const phaseOk = where === "march" ? s.phase === PHASE.TRAVEL : s.phase === PHASE.CAMP;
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
  // `nat`: el d20 que cuenta desde ahora (Sangre fría lo cambia: una pifia deja de serlo).
  let result = { ...foundry.utils.deepClone(prev), ...(nat ? { nat } : {}), adds: [...(prev.adds ?? []), { formula: f, value, reason: String(reason ?? "").trim() }] };
  if (!prev.success && total >= prev.dc) {
    const ctx = { ...campContext(), ...(where === "march" ? { march: true } : {}) };
    const prep = activityPrep(actor, prev.key, ctx);
    // La CD es la de cuando se tiró (el clima o la zona pueden haber cambiado).
    result = await settleActivity(actor, prev.key, result, total, { ...prep, info: { ...(prep.info ?? {}), dc: prev.dc } });
    await deliverActivityItems(actor, prev.key, result);
  } else result.total = total;
  await asGM("campAdjust", { actorId, where, result, messageId: messageId ?? prev.messageId ?? null });
  return result;
}

/** ¿Se puede apretar los dientes con este resultado? Falló, sin pifia, y no se ha repetido ya. */
const canPush = (r) => !!r && r.total != null && !r.success && !r.pushed && r.nat !== 1 && !NO_ADD.has(r.key);

/** Apretar los dientes (moral individual): paga 2 de moral y repite la actividad. Vale la nueva. */
export async function pushActivity(actorId, where = "results", { messageId = null } = {}) {
  const s = getState(), prev = s.camp?.[where]?.[actorId], actor = game.actors.get(actorId);
  const phaseOk = where === "march" ? s.phase === PHASE.TRAVEL : s.phase === PHASE.CAMP;
  if (!phaseOk || s.camp?.resolved) throw new Error(loc("Camp.AddClosed"));
  if (!canPush(prev)) throw new Error(loc("Camp.AddNothing"));
  if (!actor || !(game.user.isGM || actor.testUserPermission?.(game.user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  const no = pushBlocked(actor);
  if (no) throw new Error(no);
  await payPush(actorId);
  const again = await rollActivity(actor, prev.key, { ...campContext(), ...(where === "march" ? { march: true } : {}), configure: false });
  if (!again) return null;
  const result = { ...again, pushed: true, adds: [] };
  await asGM("campAdjust", { actorId, where, result, messageId: messageId ?? prev.messageId ?? null });
  await deliverActivityItems(actor, prev.key, result);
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
function requireTravel() { if (getState().phase !== PHASE.TRAVEL) throw new Error(loc("Errors.notTraveling")); }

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
  requireTravel();
  const actor = game.actors.get(actorId);
  const s = getState();
  if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const key = marchKeyOf(s, actorId);
  if (!key) throw new Error(loc("Errors.noMarch"));
  if (s.camp.march?.[actorId]) throw new Error(loc("Errors.alreadyRolled"));
  const result = await rollActivity(actor, key, { ...campContext(), march: true });
  if (!result) return null;
  await asGM("campMarch", { actorId, result });
  await deliverActivityItems(actor, key, result);
  return result;
}

/** «Refugio» de un personaje: tira refugio y fuego con el plan del campamento. Null si se cierra el cuadro. */
async function runShelterActivity(actor, s = getState()) {
  const pending = s.camp?.shelterFire;
  if (pending && !pending.resolved) throw new Error(loc("Camp.ShelterFire.Pending"));
  const reserve = getReserve();
  const plan = s.camp?.shelterPlan ?? null;
  const extraTinderboxes = plan ? Math.max(0, Math.min(2, Number(plan.extraTinderboxes) || 0)) : await askExtraTinderboxes({ avail: reserve?.tinderbox });
  if (extraTinderboxes === null) return null;
  const party = members();
  const dcInfo = activityDC("shelter", campContext());
  if (dcInfo) {
    const sfRes = await rollShelterFire({
      actor,
      shelterHelperId: plan?.shelterHelperId ?? null,
      fireHelperId: plan?.fireHelperId ?? null,
      actors: party.length ? party : [actor],
      weather: s.weather ?? {},
      rules: getRules(),
      meatgrinder: isMeatgrinder(),
      extraTinderboxes,
      reserve,
      onSpendReserve: (n) => changeReserve({ tinderbox: -n })
    });
    if (sfRes?.cancelled) return null;
  }
  return { key: "shelter", success: true, shelterCard: !!dcInfo, dc: dcInfo?.dc ?? null };
}

/** Aplica el mantenimiento al objeto desgastado de `target` y devuelve lo que se añade al resultado de la actividad. */
async function applyMaintenance(actor, target, success) {
  const out = {};
  const info = gearWearInfo(target);
  if (!info) return out;
  const hasTools = hasTinkersTools(actor);
  if (info.level >= 5 && !hasTools) {
    return { success: false, maintained: { name: target.name, item: info.itemName, needsTools: true, remaining: info.level } };
  }
  if (success) {
    const cw = await clearGearWear(target, hasTools && info.level <= 2 ? 2 : 1);
    if (cw.cleared) out.maintained = { name: target.name, item: cw.itemName, remaining: cw.remaining };
    const aa = globalThis.ArmasAmpliadas;
    if (!hasTools || !aa) return out;
    const guns = (target.items?.contents ?? (Array.isArray(target.items) ? target.items : [])).filter(it => it.type === "weapon");
    const flagsOf = (it) => it.flags?.["armas-ampliadas"] ?? {};
    const jammed = typeof aa.llFixMalfunction === "function" ? guns.find(it => flagsOf(it).malfunction || flagsOf(it).llMalfunction || flagsOf(it).jammed) : null;
    if (jammed) { await aa.llFixMalfunction(jammed); out.repairedGun = jammed.name; return out; }
    const broken = typeof aa.repair === "function" ? guns.find(it => flagsOf(it).broken) : null;
    if (broken) out[await aa.repair(actor, broken) ? "repairedGun" : "repairFailedGun"] = broken.name;
  } else if (info.level >= 3 && !hasTools) {
    const worse = await adjustGearWear(target, 1);
    out.maintained = { name: target.name, item: info.itemName, worsened: true, broke: worse.broke, remaining: worse.remaining };
  }
  return out;
}

/** Mantenimiento de `actor`: lo hace su cliente si puede tocar al destinatario; si es de otro jugador, lo aplica el DJ. */
async function runMaintenance(actor, success) {
  // Bien hecho, limpia de paso el equipo de todos.
  const cleaned = success && grimyMembers().length ? await asGM("campCleanGear", { actorId: actor.id }, 60000) : null;
  return { ...(cleaned?.length ? { cleanedGear: cleaned.join(", ") } : {}), ...await repairWorn(actor, success) };
}
async function repairWorn(actor, success) {
  const target = wearTargetOf(actor);
  if (!target) return {};
  if (target.isOwner) return applyMaintenance(actor, target, success);
  return asGM("campMaintain", { actorId: actor.id, targetId: target.id, success: !!success }, 60000);
}

/** El jugador tira la actividad de su personaje y se la manda al DM. */
export async function rollMine(actorId) {
  const actor = game.actors.get(actorId);
  const s = getState();
  if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const key = s.camp.choices[actorId];
  if (!key) throw new Error(loc("Errors.noChoice"));
  if (s.camp.results[actorId]) throw new Error(loc("Errors.alreadyRolled"));
  if (key !== "shelter" && key !== "camp" && shelterDC(s.weather ?? {}, { meatgrinder: isMeatgrinder() }) && !s.camp?.shelterFire?.resolved) {
    ui.notifications?.warn?.(loc("Camp.ShelterFire.RollOtherWarn"));
  }
  if (key === "shelter") {
    const result = await runShelterActivity(actor, s);
    if (!result) return null;
    await asGM("campResult", { actorId, result });
    return result;
  }
  if (key === "read") {
    const result = await runReadActivity(actor, s);
    await asGM("campResult", { actorId, result });
    return result;
  }
  const result = await rollActivity(actor, key, campContext());
  if (!result) return null;
  if (key === "maintain") Object.assign(result, await runMaintenance(actor, result.success));
  await asGM("campResult", { actorId, result });
  await deliverActivityItems(actor, key, result);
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
  if (s.phase !== PHASE.TRAVEL) throw new Error(loc("Errors.notTraveling"));
  const march = {};
  for (const { actor, key } of marchActivities(s)) {
    if (s.camp.march?.[actor.id]) continue;
    const online = game.users.some(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"));
    if (online) continue;
    const result = await rollActivity(actor, key, { ...ctx, march: true });
    if (!result) continue;
    march[actor.id] = result;
    await deliverActivityItems(actor, key, result);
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
  if (s.phase !== PHASE.CAMP) throw new Error(loc("Errors.notCamp"));
  const out = {};
  for (const actor of members()) {
    const key = s.camp.choices[actor.id];
    if (!key || s.camp.results[actor.id]) continue;
    const online = game.users.some(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"));
    if (online) continue;
    if (key === "read") {
      out[actor.id] = await runReadActivity(actor, s);
      continue;
    }
    if (key === "shelter") {
      const pending = getState().camp?.shelterFire;
      const shelter = pending && !pending.resolved ? null : await runShelterActivity(actor, s);
      if (shelter) out[actor.id] = shelter;
      continue;
    }
    const result = await rollActivity(actor, key, ctx);
    if (!result) continue;
    if (key === "maintain") Object.assign(result, await runMaintenance(actor, result.success));
    out[actor.id] = result;
    await deliverActivityItems(actor, key, result);
  }
  if (Object.keys(out).length) await recordResults(out);
  return out;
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
  // Destinatario del mantenimiento o libro que se lee: lo guarda el DJ (los jugadores no pueden escribir el estado).
  register("campPick", async ({ actorId, slot, value }, from) => {
    requireCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (!["wearTarget", "readTarget"].includes(slot)) throw new Error(loc("Errors.notAvailable"));
    if (getState().camp.results?.[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    await updateState({ camp: { [slot]: { [actorId]: value ?? null } } });
    return true;
  });
  register("campMaintain", async ({ actorId, targetId, success }, from) => {
    requireCamp();
    const s = getState();
    const actor = game.actors.get(actorId);
    const target = wornMembers().find(a => a.id === targetId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (!target || s.camp.choices?.[actorId] !== "maintain") throw new Error(loc("Errors.notAvailable"));
    if (s.camp.results?.[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    return applyMaintenance(actor, target, !!success);
  });
  register("campCleanGear", async ({ actorId }, from) => {
    requireCamp();
    const s = getState();
    if (!owns(game.actors.get(actorId), from)) throw new Error(loc("Errors.notOwner"));
    if (s.camp.choices?.[actorId] !== "maintain" || s.camp.results?.[actorId]) throw new Error(loc("Errors.notAvailable"));
    return cleanGrime();
  });
  register("campChoice", async ({ actorId, key }, from) => {
    requireCamp();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    if (key && !participates(actor)) throw new Error(loc("Errors.notParticipating"));
    const s = getState();
    if (s.camp.results[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    if (key && !availableActivities(campContext()).includes(key)) throw new Error(loc("Errors.notAvailable"));
    // «Testarudo»: hasta que se le pase, lo mismo de ayer (si hoy se puede).
    const stuck = stuckChoice(actor);
    if (stuck && key && key !== stuck && key !== "unwind" && availableActivities(campContext()).includes(stuck) && canDo(actor, stuck)) throw new Error(loc("Temper.Err.Stuck", { name: actor.name, what: activityLabel(actor, stuck) }));
    if (key && !canDo(actor, key)) throw new Error(loc(ACTIVITIES[key].requires === "cook" ? "Errors.noCook" : ACTIVITIES[key].requires === "voloBook" ? "Errors.noVoloBook" : ACTIVITIES[key].requires === "unwind" ? "Temper.Err.Unwound" : "Errors.noBerrySpell"));
    await updateState({ camp: { choices: { [actorId]: key || null } } });
    return true;
  });
  register("campAutoWatches", async (_, from) => {
    requireCamp();
    if (!game.users.get(from)?.isGM) throw new Error(loc("Errors.gmOnly"));
    const list = members().filter(a => participates(a) && !hasFlaw(a, "absent"));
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
    if (shift != null && hasFlaw(actor, "absent")) throw new Error(loc("Temper.Err.NoWatch", { name: actor.name }));
    const s = getState();
    const watches = s.camp.watches.map(w => w.filter(id => id !== actorId));
    if (shift != null && shift >= 0 && shift < 3) watches[shift].push(actorId);
    await updateState({ camp: { watches } });
    return true;
  });
  register("campMarch", async ({ actorId, result }, from) => {
    requireTravel();
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    const s = getState();
    if (marchKeyOf(s, actorId) !== result?.key) throw new Error(loc("Errors.noMarch"));
    if (s.camp.march?.[actorId]) throw new Error(loc("Errors.alreadyRolled"));
    await recordResults({ [actorId]: result }, "march");
    return true;
  });
  register("campAdjust", async ({ actorId, where, result, messageId = null }, from) => {
    const s = getState();
    const phaseOk = where === "march" ? s.phase === PHASE.TRAVEL : s.phase === PHASE.CAMP;
    if (!phaseOk || s.camp?.resolved || !["results", "march"].includes(where)) throw new Error(loc("Camp.AddClosed"));
    const actor = game.actors.get(actorId);
    if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
    const prev = s.camp?.[where]?.[actorId];
    if (!prev || prev.key !== result?.key) throw new Error(loc("Camp.AddNothing"));
    const targetMsgId = messageId ?? prev.messageId ?? result?.messageId ?? null;
    const saved = targetMsgId ? { ...result, messageId: targetMsgId } : result;
    await updateState({ camp: { [where]: { [actorId]: saved } } });
    await postActivityCard(actorId, saved, { messageId: targetMsgId }).catch(err => console.warn(`${MODULE_ID} | tarjeta de actividad`, err));
    if ((result.work ?? 0) > (prev.work ?? 0)) await addWork(result.work - (prev.work ?? 0));
    if (result.cache && !prev.cache) Hooks.callAll(`${MODULE_ID}.campCache`, actorId, saved);
    if (result.sure) await updateState({ camp: { sure: { [actorId]: false } } });
    if (result.pushed && !prev.pushed && result.nat === 1) await noteRoll(actorId, { nat: 1, activity: true });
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
    if (action === "exp-act-push") {
      if (button) button.disabled = true;
      try { await pushActivity(button?.dataset?.actor, button?.dataset?.where, { messageId: message?.id ?? null }); }
      catch (err) { ui.notifications?.warn?.(err.message); if (button) button.disabled = false; }
      return;
    }
    if (action !== "exp-act-add") return;
    try {
      const { actor: actorId, where } = button?.dataset ?? {};
      const r = getState().camp?.[where]?.[actorId];
      const answer = r ? await askRollAdd(activityLabel(game.actors.get(actorId), r.key)) : null;
      if (answer && typeof answer === "object") await addToActivity(actorId, where, { ...answer, messageId: message?.id ?? null });
      else if (!r) throw new Error(loc("Camp.AddNothing"));
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
}

/** Lo conseguido en una actividad, en texto («9 lb de comida, 3 gal sin hervir»), o «» si nada. */
export function gainsText(r) {
  return [r.food ? loc("Camp.Food", { n: r.food }) : "", r.feed ? loc("Camp.Feed", { n: r.feed }) : "", r.water ? loc("Camp.Water", { n: r.water }) : "", r.raw ? loc("Camp.Raw", { n: r.raw }) : "",
    r.herbs ? loc("Camp.Herbs", { n: r.herbs }) : "",
    ...(herbsArriveUnknown() ? [] : [...(r.hamundHerbs ?? []), r.wildHerbalMed, r.mpIngredient].filter(Boolean).map(h => h.name)),
    r.hamundHerbs?.length && herbsArriveUnknown() ? loc(r.hamundHerbs.length === 1 ? "Camp.UnidHerbOne" : "Camp.UnidHerbMany", { n: r.hamundHerbs.length }) : "",
    r.medicinalHerbs ? loc(herbsArriveUnknown() ? "Camp.UnidMedHerbs" : "Camp.MedHerbs", { n: r.medicinalHerbs }) : "",
    r.wildHerbalMed && herbsArriveUnknown() ? loc("Camp.UnidWildHm") : "",
    r.mpIngredient && herbsArriveUnknown() ? loc("Camp.UnidMpIng") : "",
    r.dry ? loc("Preserve.Room", { n: r.dry }) : "",
    r.cache ? loc("Camp.Cache") : "", r.key === "camp" ? loc(r.boil ? "Camp.Boiled" : "Camp.NotBoiled") : "",
    r.goodberry ? loc("Berry.Got", { n: r.goodberry }) : "", r.badBerries ? loc("Berry.Bad") : "", r.brewed ? loc("Camp.Brewed", { name: brewLabel(r.brewed, { full: true }) }) : "",
    r.key === "nurse" ? loc(r.hg ? "Camp.NursedHG" : r.success ? "Camp.Nursed" : "Camp.NotNursed") : "",
    r.cleanedGear ? loc("Camp.GrimeCleaned", { names: r.cleanedGear }) : "",
    r.key === "maintain" && !(r.cleanedGear && !r.maintained) ? loc(r.maintained?.needsTools ? "Camp.MaintainNeedsTools" : r.maintained?.broke ? "Camp.MaintainBroke" : r.maintained?.worsened ? "Camp.MaintainWorsened" : r.maintained ? (r.maintained.remaining ? "Camp.MaintainedStep" : "Camp.MaintainedClean") : "Camp.NotMaintained", { name: r.maintained?.name ?? "", item: r.maintained?.item ?? "", lvl: r.maintained?.remaining ?? "" }) : "",
    r.repairedGun ? loc("Camp.MaintainRepairedGun", { gun: r.repairedGun }) : "",
    r.repairFailedGun ? loc("Camp.MaintainRepairFailedGun", { gun: r.repairFailedGun }) : "",
    r.key === "tales" ? loc(r.success ? "Camp.TalesOk" : "Camp.TalesFail") : "", r.work ? loc(r.work > 1 ? "Camp.WorkMany" : "Camp.WorkOne", { n: r.work }) : "",
    r.readBook ? loc(r.readBook.mastered ? "Camp.ReadMastered" : "Camp.ReadProgress", { book: r.readBook.short, days: r.readBook.days, total: r.readBook.total, reward: r.readBook.reward ?? "" }) : ""].filter(Boolean).join(", ");
}

/** HTML de la tarjeta de una tirada de actividad (de día o de noche). */
function activityCardHTML(actorId, r) {
  const actor = game.actors.get(actorId);
  const what = r.march ? loc(`Camp.MarchWhat.${r.key}`) : activityLabel(actor, r.key);
  const rows = [
    { label: loc("ActCard.Roll"), value: `${r.total} / ${loc("ActCard.DC", { dc: r.dc })}` },
    { label: loc("ActCard.Result"), value: r.success ? (gainsText(r) || loc("Camp.Done")) : r.badBerries ? loc("Berry.Bad") : loc("ActCard.Fail"), tone: r.success ? "good" : "bad" }
  ];
  if (r.help) rows.push({ label: loc("ActCard.Help"), value: `${r.help.name}: ${r.help.formula} = +${r.help.total}` });
  if (r.potion) rows.push({ label: loc("ActCard.Potion"), value: `${loc(`Potion.${r.potion.key}.Name`)} (${r.potion.formula}) = +${r.potion.total}` });
  if (r.sure) rows.push({ label: loc("Temper.Virtue.Label"), value: loc("Temper.Virtue.tracker.Name"), tone: "good" });
  if (r.pushed) rows.push({ label: loc("Temper.Title"), value: loc("Temper.Pushed") });
  if (r.mood) rows.push({ label: loc(temperOn() ? "Temper.Title" : "Morale.Title"), value: `${r.mood.formula} = ${r.mood.total > 0 ? "+" : ""}${r.mood.total}` });
  if (r.usedHerbs) rows.push({ label: loc("ActCard.Herbs"), value: loc(Number(r.usedHerbs) > 1 ? "ActCard.HerbsUsedN" : "ActCard.HerbsUsed", { n: Number(r.usedHerbs) || 1 }) });
  if (r.enhancedCancel) rows.push({ label: loc("ActCard.Enhance"), value: loc("ActCard.EnhanceCancel") });
  else if (r.enhancedAdv) rows.push({ label: loc("ActCard.Enhance"), value: loc("ActCard.EnhanceAdv") });
  if (r.key === "explore" && r.success) rows.push({ label: loc("ActCard.Cache"), value: loc(r.cache ? "ActCard.CacheYes" : "ActCard.CacheNo", { d: r.find ?? "—" }) + (r.cacheNeed ? ` (${r.cacheNeed}+)` : "") + (r.cacheAdv ? ` · ${loc("ActCard.CacheAdv")}` : "") + (r.bonusCache ? ` · ${loc("ActCard.CacheDouble")}` : "") });
  if (r.why?.length) rows.push({ label: loc("ActCard.Why"), value: loc("Why.Short", { why: r.why.join(", ") }) });
  if (r.adds?.length) rows.push({ label: loc("ActCard.Added"), value: r.adds.map(a => `${a.reason || a.formula} (${a.value >= 0 ? "+" : ""}${a.value})`).join(", ") });
  // «Añadir» (Guía, inspiración bárdica, una dote…) mientras no se resuelve el campamento; solo quien lleva al personaje y el DJ.
  const buttons = NO_ADD.has(r.key) ? [] : [{ action: "exp-act-add", label: loc("Save.Add"), icon: "fa-solid fa-plus",
    data: { actor: actorId, where: r.march ? "march" : "results", "owner-only": "" } }];
  if (canPush(r) && temperOn() && travellers().some(a => a.id === actorId)) buttons.push({ action: "exp-act-push", label: loc("Temper.Btn.Push"), icon: "fa-solid fa-hand-fist", tooltip: loc("Temper.Tip.Push"),
    data: { actor: actorId, where: r.march ? "march" : "results", "owner-only": "" } });
  return card({ icon: ACTIVITIES[r.key]?.icon ?? "fa-solid fa-dice-d20", kind: "activity", tone: r.success ? "good" : "bad",
    title: `${actor?.name ?? "—"} · ${what}`, rows, buttons });
}

/** Publica una tarjeta de actividad nueva o actualiza en el sitio la existente (`messageId`). */
async function postActivityCard(actorId, r, { messageId = null } = {}) {
  if (r?.total == null) return null;
  const html = activityCardHTML(actorId, r);
  const existing = messageId ? game.messages?.get?.(messageId) : null;
  if (existing?.update) {
    await existing.update({ content: html });
    return existing;
  }
  return postCard(html, { flags: { kind: "activity" } });
}

/** Lado del DM: guarda los resultados, anuncia los alijos y premia los 20 naturales. */
async function recordResults(results, where = "results") {
  await updateState({ camp: { [where]: results } });
  const msgUpdates = {};
  for (const [actorId, result] of Object.entries(results)) {
    const msg = await postActivityCard(actorId, result).catch(err => { console.warn(`${MODULE_ID} | tarjeta de actividad`, err); return null; });
    if (msg?.id) msgUpdates[actorId] = { ...result, messageId: msg.id };
  }
  if (Object.keys(msgUpdates).length) await updateState({ camp: { [where]: msgUpdates } });
  // Cocinar (Chef o Ambrosía): la tanda de la noche, en el inventario del cocinero.
  if (where === "results") for (const [actorId, result] of Object.entries(results)) {
    if (result.key === "cook") await cookTreats(game.actors.get(actorId), "night").catch(err => console.warn(`${MODULE_ID} | cocinar`, err));
  }
  const rules = getRules();
  for (const result of Object.values(results)) if (result.work) await addWork(result.work).catch(err => console.warn(`${MODULE_ID} | obra`, err));
  for (const [actorId, result] of Object.entries(results)) {
    if (result.cache) Hooks.callAll(`${MODULE_ID}.campCache`, actorId, result);
    if (result.nat === 20 && rules.extras?.campInspiration) {
      await awardInspiration(game.actors.get(actorId), { activity: loc(`Activity.${result.key}`).toLowerCase() });
    }
  }
  for (const [actorId, result] of Object.entries(results)) {
    if (result.sure) await updateState({ camp: { sure: { [actorId]: false } } });
    if (result.nat === 1) await noteRoll(actorId, { nat: 1, activity: true });
  }
}

/** Resumen de lo conseguido en el campamento. */
export function campGains(state = getState()) {
  const g = { food: 0, water: 0, raw: 0, feed: 0, herbs: 0, caches: 0 };
  for (const r of [...Object.values(state.camp.results ?? {}), ...Object.values(state.camp.march ?? {})]) {
    g.food += r.food ?? 0; g.water += r.water ?? 0; g.raw += r.raw ?? 0; g.feed += r.feed ?? 0; g.herbs += r.herbs ?? 0; if (r.cache) g.caches++;
  }
  // Lo que añaden cada noche el guía, su rama y los legados.
  if (state.phase === PHASE.CAMP) { g.food += guideNumber("supplyFood"); g.water += guideNumber("supplyWater"); }
  return g;
}

/** ¿Alguien hierve el agua esta noche? */
export const boiling = (state = getState()) => (state.camp?.shelter?.fireLit !== false && Object.values(state.camp.results ?? {}).some(r => r.key === "camp" && r.boil)) || (state.camp?.shelter?.fireLit !== false && campHas("boil")) || partyHasWaterSalts(members());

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
    choices[helperActorId] = null;
  } else {
    assist[helperActorId] = null;
  }
  await updateState({ camp: { ...(s.camp ?? {}), assist, choices } });
}
