/**
 * Salvaciones de la expedición (deshidratación, desnutrición, calor extremo, enfermedades, tormenta) y el cansancio.
 * El cansancio solo se aplica al fallar, y lo aplica el DM una sola vez por salvación.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { getRules, getSetting, isMeatgrinder } from "./settings.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { flashAPI, managedMessage } from "./compat.mjs";
import { getState, log } from "./state.mjs";
import { needsProfile } from "./needs.mjs";
import { getDay, members } from "./toa.mjs";
import { JUNGLE_DISEASES, JUNGLE_KEYS, nextStage } from "./data/diseases.mjs";

/** Salvaciones que dan cansancio al fallar. */
export const EXHAUSTION_KINDS = Object.freeze(["dehydration", "malnutrition", "heat", "storm", "smoke"]);
/** Salvaciones que contagian una enfermedad al fallar. */
export const DISEASE_KINDS = Object.freeze({ leeches: "leeches", shivering: "shivering", mist: "mist", ...Object.fromEntries(JUNGLE_KEYS.map(k => [k, k])) });

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const traitHas = (actor, trait, v) => {
  const set = actor?.system?.traits?.[trait]?.value;
  return set instanceof Set ? set.has(v) : Array.isArray(set) ? set.includes(v) : false;
};
export const heavyArmor = (actor) => ["medium", "heavy"].includes(actor?.system?.attributes?.ac?.equippedArmor?.system?.type?.value)
  || !!actor?.getFlag?.(MODULE_ID, "heavyClothing");
export const isHeavyArmorOnly = (actor) => actor?.system?.attributes?.ac?.equippedArmor?.system?.type?.value === "heavy"
  || !!actor?.getFlag?.(MODULE_ID, "heavyClothing");
const naturalArmor = (actor) => actor?.system?.attributes?.ac?.calc === "natural";

/**
 * ¿Tiene esa enfermedad tratada en la clínica? El tratamiento vale para la salvación de la mañana siguiente: el día
 * en que se trató y el siguiente. Después caduca (y al amanecer sin descanso largo se borra).
 */
export function isTreated(actor, key, day = getDay()) {
  const t = actor?.getFlag?.(MODULE_ID, `treated.${key}`);
  if (!t) return false;
  const since = Number(t.day);
  return !Number.isFinite(since) || day - since <= 1;
}

/** Contexto de las salvaciones de hoy. */
export const saveContext = () => ({ pace: getState().plan.pace, rules: getRules(), meatgrinder: isMeatgrinder() });

/**
 * Cómo es una salvación para un actor, o null si no la necesita.
 * @returns {{kind: string, ability: "con", dc: number, advantage: boolean, disadvantage: boolean, auto: "pass"|"fail"|null, check: boolean}|null}
 */
export function saveSpec(kind, actor, { pace = "normal", rules = getRules(), meatgrinder = false } = {}) {
  if (!actor) return null;
  const S = rules.saves, mg = meatgrinder ? rules.meatgrinder.saves : 0;
  const p = needsProfile(actor);
  const antiplague = (actor.effects ?? []).some(e => !e.disabled && e.flags?.[MODULE_ID]?.hamundEffect === "hmAntiplague");
  if (EXHAUSTION_KINDS.includes(kind) && p.exhaustionImmune) return null;
  if (kind in DISEASE_KINDS && p.diseaseImmune) return null;
  // Enfermedades de la selva: contagio (con su interruptor) y salvación de cada mañana (`<clave>Cure`, siempre).
  const jungle = JUNGLE_DISEASES[kind] ? kind : kind.endsWith("Cure") && JUNGLE_DISEASES[kind.slice(0, -4)] ? kind.slice(0, -4) : null;
  if (jungle) {
    if (jungle === kind && rules.extras?.[JUNGLE_DISEASES[jungle].toggle] === false) return null;
    const dc = Number(S[jungle]) || 12;
    const cure = jungle !== kind;
    const nursed = cure && !!actor.getFlag?.(MODULE_ID, "nursed");
    // Tratada en la clínica de Heridas Graves (ventaja) y remedio de la selva (+1d4), sólo en la salvación de cada mañana.
    const treated = cure && isTreated(actor, jungle);
    const remedy = cure && !!actor.getFlag?.(MODULE_ID, `remedy.${jungle}`);
    // Ventaja o desventaja «contra enfermedades» (rasgos y objetos): en el contagio y en la salvación de cada mañana.
    return { kind, ability: "con", dc, advantage: !!p.diseaseAdvantage || nursed || treated || antiplague, disadvantage: !!p.diseaseDisadvantage, auto: null, check: false, nursed, treated, remedy };
  }
  const spec = { kind, ability: "con", dc: 10, advantage: false, disadvantage: false, auto: null, check: false };
  const sick = kind in DISEASE_KINDS && (p.diseaseAdvantage || antiplague);
  const sickDis = !!p.diseaseDisadvantage;
  switch (kind) {
    case "dehydration":
      if (!p.water || traitHas(actor, "ci", "dehydration")) return null;
      return { ...spec, dc: (pace === "fast" ? S.dehydrationFast : S.dehydration) + mg, disadvantage: heavyArmor(actor) };
    case "malnutrition":
      if (!p.food) return null;
      return { ...spec, dc: S.malnutrition + mg, auto: (Number(actor.getFlag?.(MODULE_ID, "daysUnfed")) || 0) >= 5 ? "fail" : null };
    case "heat": {
      if (!p.water) return null;
      const armor = heavyArmor(actor);
      const armorDC = armor && rules.extras?.weatherEffects !== false ? 2 : 0;
      return { ...spec, dc: S.heat + mg + armorDC, disadvantage: armor, auto: p.heatAdapted ? "pass" : null };
    }
    case "storm": return { ...spec, dc: S.storm, check: true };
    // Clima vivo: ceniza o humo de incendio a ritmo rápido.
    case "smoke": return { ...spec, dc: (Number(S.smoke) || 11) + mg };
    case "leeches": return { ...spec, dc: S.leeches, advantage: sick, disadvantage: sickDis };
    case "shivering": return { ...spec, dc: S.shivering, advantage: naturalArmor(actor) || sick, disadvantage: sickDis };
    case "mist": return { ...spec, dc: S.mist, advantage: sick, disadvantage: sickDis };
    case "shiveringCure": case "leechesCure": case "mistCure": {
      const key = kind.slice(0, -4);
      const treated = isTreated(actor, key);
      const remedy = !!actor.getFlag?.(MODULE_ID, `remedy.${key}`);
      return { ...spec, dc: S[key], advantage: !!actor.getFlag?.(MODULE_ID, "nursed") || treated || antiplague || !!p.diseaseAdvantage, disadvantage: sickDis, treated, remedy };
    }
    default: return null;
  }
}

/** Suma niveles de cansancio (tope 6). Solo el DM. */
export async function addExhaustion(actor, n = 1, source = "") {
  if (!actor || !isAuthority()) return null;
  const cur = Number(actor.system?.attributes?.exhaustion) || 0;
  const next = Math.min(6, Math.max(0, cur + n));
  if (next === cur) return cur;
  await actor.update({ "system.attributes.exhaustion": next });
  if (next > cur) await noteNightExhaustion(actor);
  await log("exhaustion", loc("Log.exhaustion", { name: actor.name, n: next, source: source ? loc(`Save.${source}`) : "" }));
  return next;
}

/**
 * Apunta (con el día) que este personaje ganó cansancio en el campamento o de noche: el descanso largo de esa noche
 * no se lo quita (deshidratación, desnutrición, calor, humo, tormenta, refugio fallido, enfermedades…).
 */
export async function noteNightExhaustion(actor) {
  let phase = null;
  try { phase = getState().phase; } catch { phase = null; }
  if (phase !== PHASE.CAMP && phase !== PHASE.NIGHT) return false;
  await actor?.setFlag?.(MODULE_ID, "exhaustionNight", getDay());
  return true;
}

/* -------------------------------------------- */
/*  Tarjeta de salvaciones                      */
/* -------------------------------------------- */

/** Texto de la fila de una salvación: CD y lo que la cambia (la ventaja dice de dónde sale). */
export function specLabel(spec) {
  const what = spec.check ? loc("Save.Check", { dc: spec.dc }) : loc("Save.Save", { dc: spec.dc });
  const adv = !spec.advantage ? "" : spec.treated ? loc("Save.AdvantageTreated") : spec.nursed ? loc("Save.AdvantageNursed") : loc("Save.Advantage");
  const extra = [adv, spec.disadvantage ? loc("Save.Disadvantage") : "",
    spec.auto === "fail" ? loc("Save.AutoFail") : "", spec.auto === "pass" ? loc("Save.AutoPass") : "",
    spec.remedy ? loc("Save.Remedy") : ""].filter(Boolean).join(", ");
  return extra ? `${what} · ${extra}` : what;
}

/** Fase actual de una enfermedad de la selva, leída del efecto. */
const stageOf = (actor, key) => Number(actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.disease === key)?.flags?.[MODULE_ID]?.stage) || 0;

/**
 * Lo que pasa tras una salvación, en texto. Las de la selva dicen la fase a la que pasan («Fase 2 → 1» o «Curado»).
 * @param {{kind: string, success: boolean, total?: number, dc?: number, stageFrom?: number, stageTo?: number}} x
 */
export function saveOutcome(x, actor = game.actors?.get?.(x.actorId)) {
  const key = x.kind.endsWith("Cure") ? x.kind.slice(0, -4) : null;
  if (key && JUNGLE_DISEASES[key]) {
    const from = x.stageFrom ?? stageOf(actor, key);
    const to = x.stageTo ?? nextStage(key, from, x);
    if (!from) return loc(x.success ? "Save.Better" : "Save.StillSick");
    return to === 0 ? loc("Disease.Cured") : loc("Disease.StageChange", { from, to });
  }
  if (x.kind.endsWith("Cure")) return loc(x.success ? "Save.Better" : "Save.StillSick");
  return x.success ? "" : loc(EXHAUSTION_KINDS.includes(x.kind) ? "Save.PlusExhaustion" : "Save.Sick");
}

function savesHTML(saves) {
  const rows = saves.map((x, i) => {
    const actor = game.actors.get(x.actorId);
    const outcome = x.done ? (x.outcome ?? saveOutcome(x, actor)) : "";
    const status = x.done
      ? `<span class="exp-result ${x.success ? "exp-good" : "exp-bad"}"><i class="fa-solid ${x.success ? "fa-check" : "fa-xmark"}"></i> ${x.total ?? "—"}${outcome ? ` · ${esc(outcome)}` : ""}</span>`
      : `<button type="button" class="exp-btn exp-mini" data-action="exp-save" data-index="${i}" data-actor="${x.actorId}" data-kind="${x.kind}" data-tooltip="${esc(loc("Tip.card.exp-save"))}"><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.Roll"))}</button>`;
    return `<li class="exp-save-row"><span class="exp-name">${esc(actor?.name ?? "—")}</span><span class="exp-save-kind"><strong>${esc(loc(`Save.${x.kind}`))}</strong><small>${esc(x.label)}</small></span>${status}</li>`;
  }).join("");
  const pending = saves.some(x => !x.done);
  return card({ icon: "fa-solid fa-heart-pulse", kind: "saves", tone: "danger", title: loc("Save.Title"), subtitle: loc("Save.Subtitle"),
    body: `<ul class="exp-saves">${rows}</ul>`,
    buttons: pending ? [
      { action: "exp-save-all", label: loc("Save.RollAll"), icon: "fa-solid fa-dice", gmOnly: true },
      ...(flashAPI() ? [{ action: "exp-save-flash", label: loc("Save.RollFlash"), icon: "fa-solid fa-bolt", gmOnly: true }] : [])
    ] : [] });
}

/**
 * Publica la tarjeta con las salvaciones pendientes. Omite a quien no la necesita.
 * @param {{actorId: string, kind: string}[]} list
 */
export async function requestSaves(list, ctx = saveContext()) {
  const saves = [];
  for (const { actorId, kind } of list) {
    const spec = saveSpec(kind, game.actors.get(actorId), { ...saveContext(), ...ctx });
    if (!spec) continue;
    saves.push({ actorId, kind, label: specLabel(spec), done: false, success: null, total: null });
  }
  if (!saves.length) return null;
  const msg = await postCard(savesHTML(saves), { flags: { kind: "saves", saves } });
  if (msg && game.user?.isGM && flashAPI()?.requestRoll && getSetting("flashAuto")) {
    await requestWithFlash(msg);
  }
  return msg;
}

/** Tarjetas de salvaciones recientes (las últimas primero). */
const recentSaveCards = () => [...(game.messages ?? [])].reverse().slice(0, 30).filter(m => m.flags?.[MODULE_ID]?.flashGroups);

/** Gancho de Flash Token Bar: resultado de una tirada de grupo pedida por la tarjeta (solo lo aplica el DM). */
export async function onFlashRollComplete(data) {
  if (!game.user.isGM || !data?.groupRollId || !data?.actorId) return false;
  const msg = recentSaveCards().find(m => m.flags[MODULE_ID].flashGroups[data.groupRollId]);
  if (!msg) return false;
  const grp = msg.flags[MODULE_ID].flashGroups[data.groupRollId];
  const item = grp.items?.find(it => it.actorId === data.actorId);
  if (!item) return false;
  const total = Number(data.total);
  const success = Number.isFinite(total) ? total >= grp.dc : !!data.success;
  return onSaveResult({ actorId: data.actorId, kind: grp.kind, success, total: Number.isFinite(total) ? total : null, messageId: msg.id, index: item.index }, game.user.id);
}

/**
 * Respaldo de Flash: una salvación (o prueba) de Constitución tirada con dnd5e cuya CD coincide con una salvación
 * pendiente de una tarjeta pedida por Flash para ese personaje se toma como su resultado. Así no se pierde aunque
 * Flash no avise (el DM tira en local por jugadores desconectados). El DM lo aplica una sola vez.
 * @returns {Promise<boolean>} si era una de la tarjeta
 */
export async function captureSaveRoll(rolls, { ability, subject } = {}) {
  if (ability !== "con" || !subject?.id) return false;
  const roll = Array.isArray(rolls) ? rolls[0] : rolls;
  const total = Number(roll?.total), target = Number(roll?.options?.target);
  if (!Number.isFinite(total) || !Number.isFinite(target)) return false;
  for (const msg of recentSaveCards()) {
    const flags = msg.flags[MODULE_ID];
    for (const grp of Object.values(flags.flashGroups)) {
      if (Number(grp.dc) !== target) continue;
      const item = grp.items?.find(it => it.actorId === subject.id && !flags.saves?.[it.index]?.done);
      if (!item) continue;
      await asGM("saveResult", { actorId: subject.id, kind: grp.kind, success: total >= target, total, messageId: msg.id, index: item.index });
      return true;
    }
  }
  return false;
}

/** Tira una salvación (en el cliente del dueño) y manda el resultado al DM. */
export async function rollSave(actorId, kind, { messageId = null, index = null } = {}) {
  const actor = game.actors.get(actorId);
  const spec = saveSpec(kind, actor, saveContext());
  if (!spec) return null;
  let success, total = null;
  if (spec.auto) success = spec.auto === "pass";
  else {
    const fn = spec.check ? "rollAbilityCheck" : "rollSavingThrow";
    const config = { ability: "con", target: spec.dc, advantage: spec.advantage || undefined, disadvantage: spec.disadvantage || undefined };
    // Remedio de la selva: +1d4 (dnd5e lo suma como parte extra de la tirada).
    if (spec.remedy) config.rolls = [{ parts: ["1d4"] }];
    const rolls = await actor[fn](
      config,
      { configure: true },
      managedMessage({ data: { flavor: loc("Save.Flavor", { kind: loc(`Save.${kind}`), dc: spec.dc }) } })
    );
    const roll = Array.isArray(rolls) ? rolls[0] : rolls;
    if (!roll || roll.total == null) return null; // diálogo cancelado
    total = Number(roll.total);
    success = total >= spec.dc;
  }
  const result = { actorId, kind, success, total, dc: spec.dc, messageId, index };
  await asGM("saveResult", result);
  return result;
}

/**
 * Lado del DM: aplica el resultado una sola vez. Los de una misma tarjeta van en fila: el de Flash y el del gancho
 * de dnd5e pueden llegar a la vez y el segundo tiene que ver ya la salvación hecha.
 */
const saveQueues = new Map();
function onSaveResult(payload, from) {
  const key = payload?.messageId ?? `${payload?.actorId}|${payload?.kind}`;
  const run = () => applySaveResult(payload, from);
  const next = (saveQueues.get(key) ?? Promise.resolve()).then(run, run);
  saveQueues.set(key, next.catch(() => null));
  return next;
}

async function applySaveResult({ actorId, kind, success, total, messageId, index }, from) {
  const actor = game.actors.get(actorId);
  const user = game.users.get(from);
  if (!actor || !(user?.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  const message = messageId ? game.messages.get(messageId) : null;
  if (message) {
    const saves = foundry.utils.deepClone(message.flags?.[MODULE_ID]?.saves ?? []);
    const i = index ?? saves.findIndex(x => x.actorId === actorId && x.kind === kind && !x.done);
    if (i < 0 || saves[i]?.done) return false;
    // La fase a la que pasa se calcula ya (antes de aplicarla) para que la tarjeta la diga.
    const dc = saveSpec(kind, actor, saveContext())?.dc ?? null;
    Object.assign(saves[i], { done: true, success, total, dc });
    saves[i].outcome = saveOutcome(saves[i], actor);
    await message.update({ content: savesHTML(saves), [`flags.${MODULE_ID}.saves`]: saves });
  }
  await log("save", loc(success ? "Log.saveOk" : "Log.saveFail", { name: actor.name, kind: loc(`Save.${kind}`), total: total ?? "—" }));
  if (!success && EXHAUSTION_KINDS.includes(kind)) await addExhaustion(actor, 1, kind);
  if (!success && DISEASE_KINDS[kind]) Hooks.callAll(`${MODULE_ID}.disease`, actor, DISEASE_KINDS[kind]);
  Hooks.callAll(`${MODULE_ID}.saveResolved`, actor, kind, success, { total, dc: saveSpec(kind, actor, saveContext())?.dc ?? null });
  return true;
}

/** Pide las salvaciones pendientes de la tarjeta a través de Flash Token Bar 5e. */
async function requestWithFlash(message) {
  const api = flashAPI();
  if (!api?.requestRoll) return rollAll(message);
  const saves = foundry.utils.deepClone(message.flags?.[MODULE_ID]?.saves ?? []);
  const ctx = saveContext();
  const groups = new Map();
  const flashGroups = { ...(message.flags?.[MODULE_ID]?.flashGroups ?? {}) };

  for (const [i, x] of saves.entries()) {
    if (x.done) continue;
    const actor = game.actors.get(x.actorId);
    const spec = saveSpec(x.kind, actor, ctx);
    if (!spec) continue;
    if (spec.auto) {
      await onSaveResult({ actorId: x.actorId, kind: x.kind, success: spec.auto === "pass", total: null, messageId: message.id, index: i }, game.user.id);
      continue;
    }
    const gKey = `${x.kind}|${spec.dc}|${spec.advantage ? 1 : 0}|${spec.disadvantage ? 1 : 0}|${spec.remedy ? 1 : 0}|${spec.check ? 1 : 0}`;
    if (!groups.has(gKey)) groups.set(gKey, { kind: x.kind, spec, items: [] });
    groups.get(gKey).items.push({ actorId: x.actorId, index: i });
  }
  if (!groups.size) return;

  for (const g of groups.values()) {
    const groupRollId = foundry.utils.randomID();
    flashGroups[groupRollId] = { kind: g.kind, dc: g.spec.dc, items: g.items };
    await api.requestRoll({
      requestType: g.spec.check ? "ability" : "savingthrow",
      rollKey: "con",
      actorIds: g.items.map(it => it.actorId),
      dc: g.spec.dc,
      advantage: g.spec.advantage || undefined,
      disadvantage: g.spec.disadvantage || undefined,
      situationalBonus: g.spec.remedy ? "1d4" : undefined,
      skipRollDialog: false,
      groupRollId,
      sendAsRequest: true
    });
  }
  await message.update({ [`flags.${MODULE_ID}.flashGroups`]: flashGroups });
}

/** Tirar todas las pendientes de una tarjeta (DM). */
async function rollAll(message) {
  if (flashAPI()?.requestRoll) return requestWithFlash(message);
  const saves = message.flags?.[MODULE_ID]?.saves ?? [];
  for (const [i, x] of saves.entries()) if (!x.done) await rollSave(x.actorId, x.kind, { messageId: message.id, index: i });
}

/** Tormenta: quien sigue a pie gana 1 nivel y hace la prueba de Constitución CD 10. */
export async function onStormGo() {
  if (!isAuthority()) return;
  const list = [];
  for (const actor of members()) {
    if (!saveSpec("storm", actor)) continue;
    await addExhaustion(actor, 1, "storm");
    list.push({ actorId: actor.id, kind: "storm" });
  }
  return requestSaves(list);
}

export function initSaves() {
  register("saveResult", onSaveResult);
  Hooks.on(`${MODULE_ID}.stormGo`, onStormGo);
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action === "exp-save") await rollSave(button.dataset.actor, button.dataset.kind, { messageId: message.id, index: Number(button.dataset.index) });
    else if (action === "exp-save-all" && game.user.isGM) await rollAll(message);
    else if (action === "exp-save-flash" && game.user.isGM) await requestWithFlash(message);
  });
  Hooks.on("flash-rolls-5e.rollComplete", (data) => { onFlashRollComplete(data).catch(err => console.warn(`${MODULE_ID} | Flash`, err)); });
  // Respaldo: la tirada de dnd5e (en el cliente que tira, también el DM por un jugador desconectado).
  for (const hook of ["dnd5e.rollSavingThrow", "dnd5e.rollAbilityCheck"]) {
    Hooks.on(hook, (rolls, data) => { captureSaveRoll(rolls, data).catch(err => console.warn(`${MODULE_ID} | salvación`, err)); });
  }
  Hooks.on("renderChatMessageHTML", (message, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0];
    for (const b of root?.querySelectorAll?.('.exp-card [data-action="exp-save"]') ?? []) {
      if (!game.actors.get(b.dataset.actor)?.isOwner) b.remove();
    }
  });
}
