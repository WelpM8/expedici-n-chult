/**
 * Dotes y rasgos que cuentan en el campamento:
 *  · Chef (Tasha): golosinas (PG temporales) y comida del descanso corto (+1d8).
 *  · Ambrosía (dote de clérigo de la mesa): ambrosía dichosa y reconstituyente, con Canalizar Divinidad.
 *  · Mantenimiento (rasgo de constructo de la mesa): 1 hora y 5 po en cada descanso largo, o desgaste por fases. Un
 *    modelo viejo (`flags.expedicion-chult.maint` del rasgo: `{ gp, hands, ask }`) cuesta más y necesita otras manos.
 *
 * Se reconocen por el nombre (o el identificador) del rasgo en la hoja. Se apaga todo con el ajuste «featsAuto».
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { aeChange } from "./compat.mjs";
import { DAWN_AFTER_REST, DAWN_STEPS_EXTRA, END_DAY_STEPS } from "./day.mjs";
import { getSetting } from "./settings.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { cureDisease, diseasesOf, restFloor } from "./diseases.mjs";
import { getState, log, updateState } from "./state.mjs";
import { patchBond } from "./guide-bond.mjs";
import { currentGuide, guideActor, guideDebt } from "./guides.mjs";
import { readJourney } from "./journey.mjs";
import { participates } from "./needs.mjs";
import { members } from "./toa.mjs";
import { rollMode } from "./roll-modes.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/* -------------------------------------------- */
/*  Reconocer                                   */
/* -------------------------------------------- */

const FEATS = Object.freeze({
  chef: { ids: ["chef"], re: /^\s*(chef|cociner[oa])\s*$/i },
  ambrosia: { ids: ["ambrosia", "ambrosía"], re: /^\s*ambros[ií]a\b/i },
  maintenance: { ids: ["mantenimiento", "maintenance"], re: /^\s*(mantenimiento|maintenance)\b/i },
  greatFortitude: { ids: ["gran-fortaleza", "great-fortitude"], re: /^\s*(gran fortaleza|great fortitude)\b/i }
});

/** Herramientas: clave de dnd5e (`system.tools` y `system.type.baseItem`) y nombres en la hoja. */
export const TOOLS = Object.freeze({
  cook: /(útiles|utensilios) de cociner[oa]|cook'?s utensils/i,
  brewer: /(suministros|útiles) de cervecer[oa]|brewer'?s supplies/i,
  herb: /(kit|útiles) de herbo(rist|lari)[oa]|herbalism kit/i,
  smith: /herramientas de herrer[oa]|smith'?s tools/i,
  carpenter: /herramientas de carpinter[oa]|carpenter'?s tools/i,
  tinker: /herramientas de (hojalater[oa]|manitas)|tinker'?s tools/i
});
export const MAINT_TOOLS = Object.freeze(["smith", "carpenter", "tinker"]);

export const featsOn = () => getSetting("featsAuto") !== false;

/** ¿Tiene el rasgo `key` (chef, ambrosia, maintenance)? */
export function hasFeat(actor, key) {
  const f = FEATS[key];
  return !!actor?.items?.some?.(i => ["feat", "race"].includes(i.type)
    && (f.ids.includes(String(i.system?.identifier ?? "").toLowerCase()) || f.re.test(i.name ?? "")));
}

/** Competencia con una herramienta: 0 nada, 1 competente, 2 pericia (0.5 media competencia). */
export const toolProf = (actor, key) => Number(actor?.system?.tools?.[key]?.value) || 0;

/** ¿Lleva esa herramienta en el inventario? */
export const hasTool = (actor, key) => !!actor?.items?.some?.(i => i.type === "tool"
  && (i.system?.type?.baseItem === key || TOOLS[key].test(i.name ?? "")));

const prof = (actor) => Number(actor?.system?.attributes?.prof) || 0;
const mod = (actor, abl) => Number(actor?.system?.abilities?.[abl]?.mod) || 0;

/**
 * Quién cocina y con qué.
 * @returns {{kind: "chef"|"ambrosia", tool: string, pb: number, pbTool: number, mod: number}|null}
 *   pb: bonificador de competencia; pbTool: el de la herramienta (×2 con pericia); mod: Sab o Car, el mejor (Ambrosía).
 */
export function cookOf(actor) {
  if (!featsOn() || !actor) return null;
  if (hasFeat(actor, "ambrosia")) {
    // La de pericia primero; si no, una con la que sea competente. Tiene que llevarla encima.
    const tool = ["brewer", "cook", "herb"].filter(k => toolProf(actor, k) >= 1 && hasTool(actor, k))
      .sort((a, b) => toolProf(actor, b) - toolProf(actor, a))[0];
    if (tool) return { kind: "ambrosia", tool, pb: prof(actor), pbTool: Math.floor(prof(actor) * toolProf(actor, tool)), mod: Math.max(mod(actor, "wis"), mod(actor, "cha")) };
  }
  if (hasFeat(actor, "chef") && hasTool(actor, "cook")) return { kind: "chef", tool: "cook", pb: prof(actor), pbTool: prof(actor), mod: 0 };
  return null;
}

/** ¿Este constructo necesita mantenimiento en cada descanso largo? */
export const needsMaintenance = (actor) => featsOn() && hasFeat(actor, "maintenance");
/** ¿Tiene la dote Gran Fortaleza? (ventaja vs cansancio/venenos/enfermedades, mitad comida/agua, mejor descanso). */
export const hasGreatFortitude = (actor) => featsOn() && hasFeat(actor, "greatFortitude");

/** Lo que pide su mantenimiento: `gp`, `hands` (solo no puede acabarlo) y `ask` (cómo lo pide), del rasgo de su ficha. */
export function careOf(actor) {
  const own = actor?.items?.find?.(i => i.flags?.[MODULE_ID]?.maint)?.flags[MODULE_ID].maint ?? {};
  return { gp: Number(own.gp) || 5, hands: !!own.hands, ask: own.ask ?? "" };
}
/**
 * ¿Puede `who` hacerle el mantenimiento a `construct`? (competente con herramientas de herrero, carpintero u hojalatero,
 * suyas o del constructo). A quien le hacen falta otras manos le vale cualquiera, si él sabe dirigirlo.
 */
export function canMaintain(who, construct) {
  if (!who || !construct) return false;
  return skilled(who, construct) || (who.id !== construct.id && careOf(construct).hands && skilled(construct, construct));
}
function skilled(who, construct) {
  return MAINT_TOOLS.some(k => toolProf(who, k) >= 1 && (hasTool(who, k) || hasTool(construct, k)));
}

/* -------------------------------------------- */
/*  Dinero                                      */
/* -------------------------------------------- */

const COIN = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };

/** Lo que lleva en monedas de cobre. */
export const purseCp = (actor) => Object.entries(COIN).reduce((n, [k, v]) => n + (Number(actor?.system?.currency?.[k]) || 0) * v, 0);

/**
 * Paga `gp` piezas de oro de su bolsa: primero con oro, luego rompe platino, y lo que falte con plata, cobre y
 * electro (dando el cambio). Si no le llega, no paga nada.
 * @returns {Promise<boolean>}
 */
export async function payGold(actor, gp) {
  let need = Math.round(gp * 100);
  if (purseCp(actor) < need) return false;
  const c = Object.fromEntries(Object.keys(COIN).map(k => [k, Number(actor.system.currency?.[k]) || 0]));
  const payGp = () => { const n = Math.min(c.gp, Math.floor(need / 100)); c.gp -= n; need -= n * 100; };
  payGp();
  while (need >= 100 && c.pp > 0) { c.pp--; c.gp += 10; payGp(); }
  for (const k of ["sp", "cp", "ep", "gp", "pp"]) while (need > 0 && c[k] > 0) { c[k]--; need -= COIN[k]; }
  // Cambio (si se pagó de más): en oro, plata y cobre.
  let change = -need;
  for (const k of ["gp", "sp", "cp"]) { const n = Math.floor(change / COIN[k]); c[k] += n; change -= n * COIN[k]; }
  await actor.update({ "system.currency": c });
  return true;
}

/* -------------------------------------------- */
/*  Golosinas y ambrosía dichosa                */
/* -------------------------------------------- */

const IMG = { chef: "icons/consumables/food/cheese-wedge-swiss-yellow.webp", ambrosia: "icons/consumables/food/soup-broth-bowl-wooden-yellow.webp" };
const EIGHT_HOURS = 8 * 60 * 60;

/** PG temporales de una golosina (Chef: BC; Ambrosía: BC con la herramienta + Sab/Car). */
export const treatHP = (c) => c.kind === "ambrosia" ? c.pbTool + c.mod : c.pb;

/** Golosinas de todo el grupo (también las que ya se han repartido). */
const treatsIn = (actor) => actor.items?.filter?.(i => i.flags?.[MODULE_ID]?.treat) ?? [];

/**
 * Cocina una tanda (BC golosinas) en el inventario del cocinero.
 * @param {Actor} actor
 * @param {"night"|"dawn"} when  De noche (actividad «Cocinar», se estropean al amanecer) o al terminar el descanso
 *                               largo (se estropean al acampar).
 * @returns {Promise<Item|null>}
 */
export async function cookTreats(actor, when = "night") {
  const c = cookOf(actor);
  if (!c || c.pb < 1) return null;
  const hp = treatHP(c), n = c.pb, expires = when === "dawn" ? "camp" : "dawn";
  const amb = c.kind === "ambrosia";
  const actId = foundry.utils.randomID(), effId = foundry.utils.randomID();
  const desc = loc(amb ? "Treat.DescAmbrosia" : "Treat.DescChef", { hp, cook: actor.name });
  const effect = { _id: effId, name: loc("Treat.FearName"), img: IMG.ambrosia, transfer: false, disabled: false,
    changes: [aeChange("system.traits.ci.value", "add", "frightened")],
    duration: { seconds: EIGHT_HOURS }, description: loc("Treat.FearHint"), flags: { [MODULE_ID]: { ambrosiaFear: true } } };
  const [item] = await actor.createEmbeddedDocuments("Item", [{
    name: loc(amb ? "Treat.NameAmbrosia" : "Treat.NameChef", { name: actor.name }), type: "consumable", img: IMG[c.kind],
    system: {
      description: { value: `<p>${esc(desc)}</p><p><em>${esc(loc(`Treat.Spoils.${expires}`))}</em></p>`, chat: "" },
      quantity: n, weight: { value: 0, units: "lb" }, price: { value: 0, denomination: "gp" },
      type: { value: "food", subtype: "" }, uses: { max: "1", spent: 0, recovery: [], autoDestroy: true },
      activities: { [actId]: {
        _id: actId, type: "heal", name: "",
        activation: { type: "bonus", value: 1, condition: "", override: false },
        consumption: { targets: [{ type: "itemUses", value: "1", target: "", scaling: {} }], scaling: { allowed: false, max: "" }, spellSlot: true },
        duration: { units: "inst", concentration: false, value: "", special: "", override: false },
        range: { units: "self", special: "", override: false },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, prompt: false, override: false },
        healing: { number: null, denomination: null, bonus: "", types: ["temphp"], custom: { enabled: true, formula: String(hp) },
          scaling: { mode: "", number: null, formula: "" } },
        effects: amb ? [{ _id: effId }] : []
      } }
    },
    effects: amb ? [effect] : [],
    flags: { [MODULE_ID]: { treat: { expires, cook: actor.id, kind: c.kind } } }
  }]);
  const text = loc(when === "dawn" ? "Treat.CardDawn" : "Treat.CardNight", { name: actor.name, n, what: loc(amb ? "Treat.WhatAmbrosia" : "Treat.WhatChef", { n }) });
  await postCard(card({ icon: amb ? "fa-solid fa-wine-glass" : "fa-solid fa-utensils", kind: "cook", tone: "good", title: loc("Treat.Title"),
    body: `<p>${esc(text)}</p><p>${esc(loc(amb ? "Treat.EffectAmbrosia" : "Treat.EffectChef", { hp }))}</p><p class="exp-muted">${esc(loc(`Treat.Spoils.${expires}`))}</p>` }),
    { flags: { kind: "cook" } });
  await log("cook", text);
  return item ?? null;
}

/** Quita las golosinas que caducan ahora («dawn» o «camp»), las tenga quien las tenga. */
export async function spoilTreats(...kinds) {
  if (!isAuthority()) return 0;
  let n = 0;
  for (const actor of members()) {
    const ids = treatsIn(actor).filter(i => kinds.includes(i.flags[MODULE_ID].treat.expires)).map(i => i.id);
    if (ids.length) { await actor.deleteEmbeddedDocuments("Item", ids); n += ids.length; }
  }
  return n;
}

/** Al alba, tras el descanso largo, cada cocinero hace su tanda para el día. */
async function dawnTreats(_s, { rested = false, byHand = false, passing = false } = {}) {
  if (passing || !(rested || byHand) || !featsOn()) return;
  for (const actor of members()) if (cookOf(actor)) await cookTreats(actor, "dawn");
}

/** La inmunidad a Asustado de la ambrosía dichosa dura lo que duren sus PG temporales. */
export async function onActorUpdate(actor, changes) {
  if (!isAuthority()) return;
  const temp = foundry.utils.getProperty(changes ?? {}, "system.attributes.hp.temp");
  if (temp === undefined || (Number(temp) || 0) > 0) return;
  const ids = (actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.ambrosiaFear) ?? []).map(e => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

/* -------------------------------------------- */
/*  Comida del descanso corto                   */
/* -------------------------------------------- */

const MEAL_WINDOW = 30 * 60 * 1000; // una tarjeta por descanso: los que descansan en la misma media hora comen juntos

/** El mejor cocinero del grupo para el descanso corto (la ambrosía cura más que la comida del chef). */
function mealCook() {
  const cooks = members().map(a => ({ actor: a, c: cookOf(a) })).filter(x => x.c);
  return cooks.find(x => x.c.kind === "ambrosia") ?? cooks[0] ?? null;
}

/** Canalizar Divinidad del clérigo: el rasgo con sus usos. */
function channelDivinity(actor) {
  return actor.items?.find?.(i => (i.system?.identifier === "channel-divinity" || /^\s*(canalizar divinidad|channel divinity)\s*$/i.test(i.name ?? "")) && i.system?.uses) ?? null;
}
const usesLeft = (item) => {
  const u = item?.system?.uses ?? {};
  const max = Number(u.max);
  return u.max !== "" && Number.isFinite(max) ? max - (Number(u.spent) || 0) : Number(u.value) || 0;
};
const clericLevel = (actor) => {
  const cls = actor.classes?.cleric ?? actor.items?.find?.(i => i.type === "class" && (i.system?.identifier === "cleric" || /cl[eé]rig[oa]|cleric/i.test(i.name ?? "")));
  return Number(cls?.system?.levels) || 0;
};

/** Cura PG sin pasar del máximo. */
export async function heal(actor, n) {
  const hp = actor.system?.attributes?.hp ?? {};
  const max = Number(hp.effectiveMax ?? hp.max) || 0, value = Number(hp.value) || 0;
  const to = Math.min(max, value + n);
  if (to > value) await actor.update({ "system.attributes.hp.value": to });
  return to - value;
}

function mealHTML(cookActor, c, diners, divine) {
  const amb = c.kind === "ambrosia";
  const rows = diners.map(d => ({ label: game.actors.get(d.actorId)?.name ?? "—",
    value: d.hp ? loc("Meal.Gain", { hp: d.hp, formula: d.formula }) : loc("Meal.NoDice") }));
  if (divine) rows.push({ label: loc("Meal.Divine"), value: loc("Meal.DivineDone", { hp: divine.hp, cured: divine.cured.length ? divine.cured.join(", ") : loc("Meal.NoneCured") }), tone: "good" });
  const buttons = amb && !divine && channelDivinity(cookActor) ? [{ action: "exp-ambrosia-divine", label: loc("Meal.DivineButton"), icon: "fa-solid fa-sun", data: { cook: cookActor.id } }] : [];
  return card({ icon: amb ? "fa-solid fa-wine-glass" : "fa-solid fa-bowl-food", kind: "shortMeal", tone: "good",
    title: loc(amb ? "Meal.TitleAmbrosia" : "Meal.TitleChef"), subtitle: loc("Meal.Subtitle", { name: cookActor.name, max: 4 + c.pbTool }),
    rows, body: `<p class="exp-muted">${esc(loc(amb ? "Meal.HintAmbrosia" : "Meal.HintChef", { mod: c.mod }))}</p>`, buttons });
}

/** Lado del DM: alguien del grupo terminó un descanso corto. */
async function serveMeal({ actorId, spent }) {
  const actor = game.actors.get(actorId);
  if (!featsOn() || !actor || !members().some(a => a.id === actorId)) return null;
  const cook = mealCook();
  if (!cook) return null;
  const { actor: cookActor, c } = cook;
  const open = [...(game.messages ?? [])].filter(m => m.flags?.[MODULE_ID]?.kind === "shortMeal" && m.flags[MODULE_ID].cook === cookActor.id
    && Date.now() - (m.timestamp ?? 0) < MEAL_WINDOW).at(-1);
  const f = open?.flags?.[MODULE_ID] ?? { kind: "shortMeal", cook: cookActor.id, diners: [], divine: null };
  if (f.diners.some(d => d.actorId === actorId) || f.diners.length >= 4 + c.pbTool) return null;
  const diner = { actorId, hp: 0, formula: "" };
  if (spent) {
    diner.formula = c.kind === "ambrosia" && c.mod ? `1d8 + ${c.mod}` : "1d8";
    const roll = await new Roll(diner.formula).evaluate();
    diner.hp = Math.max(0, roll.total);
    await heal(actor, diner.hp);
  }
  if (f.divine) { await heal(actor, f.divine.hp); for (const key of diseasesOf(actor)) if (await cureDisease(actor, key)) f.divine.cured.push(actor.name); }
  const flags = { ...f, diners: [...f.diners, diner] };
  const content = mealHTML(cookActor, c, flags.diners, flags.divine);
  if (open) await open.update({ content, [`flags.${MODULE_ID}`]: flags });
  else await postCard(content, { flags });
  return diner;
}

/** Se llama en el cliente que hizo el descanso (gancho de dnd5e). */
export async function onRestCompleted(actor, result, config) {
  const type = result?.type ?? config?.type ?? (result?.longRest ? "long" : null);
  if (type !== "short" || !featsOn() || !actor?.isOwner) return null;
  const spent = (Number(result?.dhd ?? result?.deltas?.hitDice) || 0) < 0;
  return asGM("shortMeal", { actorId: actor.id, spent });
}

/** El clérigo gasta Canalizar Divinidad en la ambrosía reconstituyente (botón de la tarjeta). */
export function ambrosiaDivine(messageId) { return asGM("ambrosiaDivine", { messageId }); }

async function divineImpl({ messageId }, from) {
  const msg = game.messages?.get(messageId);
  const f = msg?.flags?.[MODULE_ID];
  if (!f || f.kind !== "shortMeal") throw new Error(loc("Meal.NoCard"));
  const cookActor = game.actors.get(f.cook);
  const user = game.users.get(from);
  if (!cookActor || !user || !(user.isGM || cookActor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  if (f.divine) throw new Error(loc("Meal.DivineAlready"));
  const c = cookOf(cookActor), item = channelDivinity(cookActor);
  if (!c || c.kind !== "ambrosia" || !item) throw new Error(loc("Meal.NoDivine"));
  if (usesLeft(item) < 1) throw new Error(loc("Meal.NoUses"));
  await item.update({ "system.uses.spent": (Number(item.system.uses.spent) || 0) + 1 });
  const divine = { hp: 2 * clericLevel(cookActor), cured: [] };
  for (const d of f.diners) {
    const a = game.actors.get(d.actorId);
    if (!a) continue;
    await heal(a, divine.hp);
    let cured = false;
    for (const key of diseasesOf(a)) cured = (await cureDisease(a, key)) || cured;
    if (cured) divine.cured.push(a.name);
  }
  const flags = { ...f, divine };
  await msg.update({ content: mealHTML(cookActor, c, f.diners, divine), [`flags.${MODULE_ID}`]: flags });
  await log("cook", loc("Meal.DivineLog", { name: cookActor.name, hp: divine.hp }));
  return divine;
}

/* -------------------------------------------- */
/*  Mantenimiento del constructo                */
/* -------------------------------------------- */

const WEAR_IMG = "icons/tools/hand/wrench-steel.webp";
const MAX_WEAR = 6;
export const wearOf = (actor) => Number(actor?.getFlag?.(MODULE_ID, "wear")) || 0;

/** El guía contratado, si es un constructo con ficha: va con el grupo aunque no esté en él. */
const guideConstruct = () => { const g = currentGuide(), a = g ? guideActor(g.key) : null; return a && needsMaintenance(a) ? a : null; };
/** Ese guía pone las piezas de lo que cobra, mientras no se le deba nada. */
export const onHisWage = (actor) => { const g = guideConstruct(); return !!g && g.id === actor?.id && !guideDebt(); };
/** Los que hay que mantener cada noche: los del grupo y el guía. */
export function constructs() {
  const list = members().filter(needsMaintenance), g = guideConstruct();
  return g && !list.some(a => a.id === g.id) ? [...list, g] : list;
}
/** Quiénes pueden hacerle el mantenimiento esta noche (él mismo incluido, si puede). */
export const maintainers = (construct) => [...new Set([...members().filter(participates), construct])].filter(a => canMaintain(a, construct));

/**
 * Quién se lo hace esta noche: lo elegido en el campamento o, si nadie eligió, él mismo si puede.
 * @returns {Actor|null}
 */
export function maintainerOf(state, construct) {
  const chosen = state?.camp?.maint?.[construct.id];
  if (chosen === "" || chosen === null) return null;
  const who = chosen ? game.actors.get(chosen) : construct;
  return who && canMaintain(who, construct) ? who : null;
}

/** Fija quién le hace el mantenimiento (el dueño del constructo o el de quien lo hace, o el DM). */
export function setMaintainer(constructId, maintainerId) { return asGM("campMaint", { constructId, maintainerId: maintainerId || "" }); }

/** Al acampar por primera vez con él, el guía que no puede solo pide ayuda en el chat. */
async function askHelp() {
  const a = guideConstruct(), g = currentGuide(), care = careOf(a);
  if (!a || !isAuthority() || !care.hands || !care.ask || readJourney().bonds?.[g.key]?.askedHelp === g.since) return null;
  await patchBond(g.key, { askedHelp: g.since });
  return postCard(card({ icon: g.icon, kind: "guide", title: a.name, subtitle: loc("Maint.Title"), body: readAloud(loc(care.ask)) + `<p>${esc(loc("Maint.HandsHow", { name: a.name }))}</p>` }), { flags: { kind: "guide" } });
}

/** Los cambios del desgaste en cada fase (cada fase sustituye a la anterior; la 6 es como la 5 y además muere). */
export function wearChanges(n) {
  const f = Math.min(n, 5), out = [aeChange("system.attributes.ac.bonus", "add", `-${f}`)];
  if (f >= 2) out.push(aeChange("system.attributes.movement.speeds.walk", "add", `-${5 * (f - 1)}`));
  if (f >= 3) for (const a of ["str", "dex"]) out.push(aeChange(`system.abilities.${a}.check.roll.mode`, "add", "-1"));
  if (f >= 4) for (const a of ["str", "dex"]) out.push(aeChange(`system.abilities.${a}.save.roll.mode`, "add", "-1"));
  if (f >= 5) out.push(...rollMode("attack:all", "dis"));
  return out;
}

/** Lo que hace cada fase, en texto. */
export const wearText = (n) => loc(`Maint.Stage.${Math.min(n, MAX_WEAR)}`);

async function setWear(actor, n) {
  const old = (actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.wear) ?? []).map(e => e.id);
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
  await actor.setFlag(MODULE_ID, "wear", n);
  if (n > 0) await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc("Maint.EffectName", { n }), img: WEAR_IMG, disabled: false, transfer: false,
    description: `<p>${esc(wearText(n))}</p>`, changes: wearChanges(n), flags: { [MODULE_ID]: { wear: n } }
  }]);
}

/** Antes del descanso del alba: quién tiene mantenimiento y cómo estaba (para devolverle DG y cansancio si no). */
const maintPlan = new Map();
async function maintBefore(s) {
  maintPlan.clear();
  if (!featsOn()) return;
  for (const actor of constructs()) {
    const by = maintainerOf(s, actor);
    maintPlan.set(actor.id, {
      by: by?.id ?? null, wage: onHisWage(actor), care: careOf(actor), money: onHisWage(actor) || purseCp(actor) >= careOf(actor).gp * 100,
      exhaustion: Number(actor.system?.attributes?.exhaustion) || 0,
      npcHd: actor.system?.attributes?.hd?.spent ?? null,
      classHd: (actor.items?.filter?.(i => i.type === "class") ?? []).map(i => [i.id, Number(i.system?.hd?.spent) || 0])
    });
  }
}

/** Tras el descanso del alba: paga y resetea, o desgaste. Sin descanso largo, nada. */
async function maintAfter(_s, { rested = false, city = false } = {}) {
  const plan = new Map(maintPlan); maintPlan.clear();
  if (!rested) return;
  for (const [id, p] of plan) {
    const actor = game.actors.get(id);
    if (!actor) continue;
    // En la ciudad siempre hay un herrero que cobra lo mismo.
    const by = p.by ? game.actors.get(p.by) : city ? { id: null, name: loc("Maint.CitySmith") } : null;
    const before = wearOf(actor);
    const paid = !!by && p.money && (p.wage || await payGold(actor, p.care.gp));
    if (paid) {
      // Solo no llega a todo: ni mejora ni empeora, y de la fase 1 no baja.
      if (p.care.hands && by.id === actor.id) {
        const n = Math.max(1, before), text = loc("Maint.Alone", { name: actor.name, n, what: wearText(n) });
        if (n !== before) {
          await setWear(actor, n);
          await postCard(card({ icon: "fa-solid fa-screwdriver-wrench", kind: "maintenance", tone: "bad", title: loc("Maint.Title"), body: `<p>${esc(text)}</p>` }), { flags: { kind: "maintenance" } });
        }
        await log("maintenance", text);
        continue;
      }
      // El guía que se apaña solo, cada noche y a su costa, no hace falta contarlo.
      if (p.wage && !before && by.id === actor.id) continue;
      await setWear(actor, 0);
      const text = loc(p.wage ? "Maint.DoneWage" : "Maint.DoneCost", { by: by.name, name: actor.name, gp: p.care.gp }) + (before ? ` ${loc("Maint.Reset")}` : "");
      await postCard(card({ icon: "fa-solid fa-screwdriver-wrench", kind: "maintenance", tone: "good", title: loc("Maint.Title"), body: `<p>${esc(text)}</p>` }), { flags: { kind: "maintenance" } });
      await log("maintenance", text);
      continue;
    }
    // Sin mantenimiento: no recupera Dados de Golpe ni cansancio en este descanso.
    const undo = {};
    if ((Number(actor.system?.attributes?.exhaustion) || 0) < p.exhaustion) undo["system.attributes.exhaustion"] = p.exhaustion;
    if (p.npcHd !== null && p.npcHd !== undefined && actor.system?.attributes?.hd?.spent !== p.npcHd) undo["system.attributes.hd.spent"] = p.npcHd;
    if (Object.keys(undo).length) await actor.update(undo);
    const items = p.classHd.filter(([iid, spent]) => (Number(actor.items.get(iid)?.system?.hd?.spent) || 0) !== spent).map(([iid, spent]) => ({ _id: iid, "system.hd.spent": spent }));
    if (items.length) await actor.updateEmbeddedDocuments("Item", items);
    const n = Math.min(MAX_WEAR, before + 1);
    await setWear(actor, n);
    const why = loc(by ? "Maint.WhyCost" : "Maint.WhyNobody", { gp: p.care.gp });
    const text = loc("Maint.Missed", { name: actor.name, why, n, what: wearText(n) });
    await log("maintenance", text);
    if (n >= MAX_WEAR) {
      await postCard(card({ icon: "fa-solid fa-skull", kind: "maintenanceDeath", tone: "bad", title: loc("Maint.DeathTitle"),
        body: `<p>${esc(loc("Maint.Death", { name: actor.name }))}</p>` }), { gmOnly: true, flags: { kind: "maintenanceDeath" } });
    } else {
      await postCard(card({ icon: "fa-solid fa-screwdriver-wrench", kind: "maintenance", tone: "bad", title: loc("Maint.Title"),
        body: `<p>${esc(text)}</p><p class="exp-muted">${esc(loc("Maint.NoRecovery"))}</p>` }), { flags: { kind: "maintenance" } });
    }
  }
}

/* -------------------------------------------- */

/** Al alba, antes del descanso: se estropean las de la noche (y las del día, si quedara alguna). */
const dawnSpoil = () => spoilTreats("dawn", "camp");
/** Al acabar el viaje: se estropean las del alba. */
const campSpoil = () => spoilTreats("camp");

/** Aplica los beneficios de Gran Fortaleza al terminar un descanso largo (all HD + −1 cansancio extra). */
export async function onGreatFortitudeRest(actor, result) {
  if (!actor || !actor.isOwner || !hasGreatFortitude(actor)) return;
  if (result?.longRest) {
    const exh = Math.max(0, Number(actor.system?.attributes?.exhaustion) || 0);
    // El cansancio que esta noche no se quita con el descanso (enfermedad, desnutrición, ganado en el campamento) sigue ahí.
    if (exh > restFloor(actor)) await actor.update({ "system.attributes.exhaustion": exh - 1 });
    // Recupera todos los Dados de Golpe gastados (en lugar de la mitad habitual).
    for (const item of actor.items ?? []) {
      if (item.type !== "class") continue;
      const spent = Number(item.system?.hd?.spent ?? 0);
      if (spent > 0) await item.update({ "system.hd.spent": 0 });
    }
  }
}

export function initFeats() {
  Hooks.on("dnd5e.restCompleted", (actor, result) => {
    onGreatFortitudeRest(actor, result).catch(err => console.warn(`${MODULE_ID} | gran fortaleza`, err));
  });
  if (!DAWN_STEPS_EXTRA.includes(dawnSpoil)) DAWN_STEPS_EXTRA.push(dawnSpoil);
  if (!DAWN_AFTER_REST.includes(dawnTreats)) DAWN_AFTER_REST.push(dawnTreats);
  if (!DAWN_STEPS_EXTRA.includes(maintBefore)) DAWN_STEPS_EXTRA.push(maintBefore);
  if (!DAWN_AFTER_REST.includes(maintAfter)) DAWN_AFTER_REST.push(maintAfter);
  Hooks.on(`${MODULE_ID}.openCamp`, () => { askHelp().catch(err => console.warn(`${MODULE_ID} | mantenimiento del guía`, err)); });
  register("campMaint", async ({ constructId, maintainerId }, from) => {
    const s = getState();
    if (s.phase !== PHASE.CAMP) throw new Error(loc("Errors.notCamp"));
    const construct = game.actors.get(constructId), who = maintainerId ? game.actors.get(maintainerId) : null, user = game.users.get(from);
    if (!construct || !user || !needsMaintenance(construct)) throw new Error(loc("Maint.NotConstruct"));
    const owns = (a) => !!a && (user.isGM || a.testUserPermission(user, "OWNER"));
    if (!owns(construct) && !owns(who)) throw new Error(loc("Errors.notOwner"));
    if (who && !canMaintain(who, construct)) throw new Error(loc("Maint.NotAble", { name: who.name }));
    await updateState({ camp: { maint: { [constructId]: who ? who.id : "" } } });
    return true;
  });
  if (!END_DAY_STEPS.includes(campSpoil)) END_DAY_STEPS.push(campSpoil);
  Hooks.on("updateActor", (actor, changes) => { onActorUpdate(actor, changes).catch(err => console.warn(`${MODULE_ID} | ambrosía`, err)); });
  Hooks.on("dnd5e.restCompleted", (actor, result, config) => { onRestCompleted(actor, result, config).catch(err => console.warn(`${MODULE_ID} | comida`, err)); });
  register("shortMeal", async (payload, from) => {
    const actor = game.actors.get(payload?.actorId), user = game.users.get(from);
    if (!actor || !user || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    return serveMeal(payload);
  });
  register("ambrosiaDivine", (payload, from) => divineImpl(payload, from));
  Hooks.on(`${MODULE_ID}.cardAction`, (action, message) => {
    if (action === "exp-ambrosia-divine") ambrosiaDivine(message.id).catch(err => ui.notifications.error(err.message));
  });
  // El botón de Canalizar Divinidad sólo lo ve el dueño del clérigo (y el DM).
  Hooks.on("renderChatMessageHTML", (message, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0];
    for (const b of root?.querySelectorAll?.('[data-action="exp-ambrosia-divine"]') ?? []) if (!game.actors.get(b.dataset.cook)?.isOwner) b.remove();
  });
}
