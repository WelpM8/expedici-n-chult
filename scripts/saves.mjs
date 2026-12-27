/**
 * Salvaciones de la expedición (deshidratación, desnutrición, calor extremo, enfermedades, tormenta) y el cansancio.
 * El cansancio solo se aplica al fallar, y lo aplica el DM una sola vez por salvación.
 */
import { SHELTER_GEAR_BY_KEY, consumeGearUse, hasCamphorSalve, hasCharcoalTabs, hasGear, hasJungleBoots, hasJungleGoggles, hasMosquitoNet, hasPalmSalts, hasSporeMask, hasStormHarness, hasSulfurBalm, hasSunVeilHat, partyHasCitronellaLamp } from "./data/shelter-gear.mjs";
import { activePotions, potionSpec } from "./data/potions.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { asGM, emit, isAuthority, register } from "./socket.mjs";
import { AA, inspirationCount, managedMessage, naturalD20, spendInspiration } from "./compat.mjs";
import { noteRoll, payPush, pushBlocked, temperOn, tirelessToday, travellers } from "./temper.mjs";
import { mealToday } from "./meals.mjs";
import { getState, log } from "./state.mjs";
import { needsProfile } from "./needs.mjs";
import { expDialog } from "./ui.mjs";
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
/** Categoría de la armadura del cuerpo a efectos del calor. Las Transpirables de Armas Ampliadas no cuentan. */
const hotCategory = (actor) => {
  const sys = actor?.system?.attributes?.ac?.equippedArmor?.system;
  return !sys || [...(sys.properties ?? [])].includes("aaBreathable") ? null : sys.type?.value;
};
export const heavyArmor = (actor) => ["medium", "heavy"].includes(hotCategory(actor)) || !!actor?.getFlag?.(MODULE_ID, "heavyClothing");
export const isHeavyArmorOnly = (actor) => hotCategory(actor) === "heavy" || !!actor?.getFlag?.(MODULE_ID, "heavyClothing");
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

/** Algo que abriga (temblores y noche de refugio fallido): pieles o plato picante; si no, una taza de sidra, que se gasta. */
function warmth(actor, already) {
  if (already || hasGear(actor, "winterFurs") || mealToday(actor.id)?.warm) return { advantage: true, spend: [] };
  return hasGear(actor, "spicedCider") ? { advantage: true, spend: [SHELTER_GEAR_BY_KEY.spicedCider.flag] } : { advantage: false, spend: [] };
}
/** Lo que baja la CD el plato de hoy: contra el calor (`cool`) y, además, contra la sed (`thirst`). */
const mealCool = (actor) => mealToday(actor.id)?.cool ?? 0;

/** Contexto de las salvaciones de hoy. */
export const saveContext = () => ({ pace: getState().plan.pace, rules: getRules(), meatgrinder: isMeatgrinder() });

/**
 * Cómo es una salvación para un actor, o null si no la necesita.
 * @returns {{kind: string, ability: "con", dc: number, advantage: boolean, disadvantage: boolean, auto: "pass"|"fail"|null, check: boolean}|null}
 */
export function saveSpec(kind, actor, ctx = {}) {
  const spec = plainSpec(kind, actor, ctx);
  return spec && !spec.auto && sureSaveFor(actor, kind) ? { ...spec, auto: "pass" } : spec;
}
/** «Manos firmes»: la próxima salvación contra una enfermedad, superada. */
const sureSaveFor = (actor, kind) => !!actor?.getFlag?.(MODULE_ID, "sureSave") && (kind in DISEASE_KINDS || kind.endsWith("Cure"));

function plainSpec(kind, actor, { pace = "normal", rules = getRules(), meatgrinder = false } = {}) {
  if (!actor) return null;
  const S = rules.saves, mg = meatgrinder ? rules.meatgrinder.saves : 0;
  const p = needsProfile(actor);
  const antiplague = (actor.effects ?? []).some(e => !e.disabled && (e.flags?.[AA] ?? e.flags?.[MODULE_ID])?.hamundEffect === "hmAntiplague");
  if (EXHAUSTION_KINDS.includes(kind) && p.exhaustionImmune) return null;
  if (kind in DISEASE_KINDS && p.diseaseImmune) return null;
  // Enfermedades de la selva: contagio (con su interruptor) y salvación de cada mañana (`<clave>Cure`, siempre).
  const jungle = JUNGLE_DISEASES[kind] ? kind : kind.endsWith("Cure") && JUNGLE_DISEASES[kind.slice(0, -4)] ? kind.slice(0, -4) : null;
  if (jungle) {
    if (jungle === kind && JUNGLE_DISEASES[jungle].toggle && rules.extras?.[JUNGLE_DISEASES[jungle].toggle] === false) return null;
    const dc = (Number(S[jungle]) || 12) + (meatgrinder ? Number(rules.meatgrinder?.diseases ?? 2) || 0 : 0);
    const cure = jungle !== kind;
    const nursed = cure && !!actor.getFlag?.(MODULE_ID, "nursed");
    // Tratada en la clínica de Heridas Graves (ventaja) y remedio de la selva (+1d4), sólo en la salvación de cada mañana.
    const treated = cure && isTreated(actor, jungle);
    const remedy = cure && !!actor.getFlag?.(MODULE_ID, `remedy.${jungle}`);
    // Ventaja o desventaja «contra enfermedades» (rasgos y objetos): en el contagio y en la salvación de cada mañana.
    const consumedGear = [];
    const useCharc = (["dysentery", "venomFever", "typhoid"].includes(jungle) || (jungle === "leeches" && !cure)) && hasCharcoalTabs(actor);
    const useCamph = (jungle === "swampMadness" || (jungle === "mist" && !cure)) && hasCamphorSalve(actor);
    const useSulf = ["flyPox", "jungleScab"].includes(jungle) && hasSulfurBalm(actor);
    if (useCharc) consumedGear.push("charcoalTabs");
    if (useCamph) consumedGear.push("camphorSalve");
    if (useSulf) consumedGear.push("sulfurBalm");
    const gearAdv = (["bogRot", "greenRot", "snailFever"].includes(jungle) && hasJungleBoots(actor))
      || (["malaria", "dengue", "yellowFever", "chikungunya", "sandflyUlcer", "sleepingSickness"].includes(jungle) && hasMosquitoNet(actor))
      || (jungle === "shivering" && !cure && (naturalArmor(actor) || hasMosquitoNet(actor) || partyHasCitronellaLamp(members())))
      || useCharc
      || useCamph
      || (["fungal", "ashLung"].includes(jungle) && hasSporeMask(actor))
      || useSulf
      || (["blinding", "riverBlind"].includes(jungle) && hasJungleGoggles(actor));
    const had = !!p.diseaseAdvantage || nursed || treated || antiplague || gearAdv;
    const warm = jungle === "shivering" && !cure ? warmth(actor, had) : { advantage: false, spend: [] };
    consumedGear.push(...warm.spend);
    return { kind, ability: "con", dc, advantage: had || warm.advantage, disadvantage: !!p.diseaseDisadvantage, auto: null, check: false, nursed, treated, remedy, consumedGear };
  }
  const spec = { kind, ability: "con", dc: 10, advantage: false, disadvantage: false, auto: null, check: false };
  switch (kind) {
    case "dehydration":
      if (!p.water || traitHas(actor, "ci", "dehydration")) return null;
      {
        const accEntry = activePotions(getState(), actor.id)?.acclimate;
        const acc = accEntry?.key ? potionSpec(accEntry.key) : null;
        const auto = acc?.heatAuto ? "pass" : null;
        const useSalts = !auto && hasPalmSalts(actor);
        const heatGear = (hasSunVeilHat(actor) ? 1 : 0) + (useSalts ? 1 : 0) + mealCool(actor) + (mealToday(actor.id)?.thirst ?? 0);
        const consumedGear = useSalts ? ["palmSalts"] : [];
        return { ...spec, dc: Math.max(5, (pace === "fast" ? S.dehydrationFast : S.dehydration) + mg - (Number(acc?.heatBonus) || 0) - heatGear), advantage: !!(p.exhaustionAdvantage || acc?.heatAdv), disadvantage: heavyArmor(actor), auto, consumedGear };
      }
    case "malnutrition":
      if (!p.food) return null;
      return { ...spec, dc: S.malnutrition + mg, advantage: !!p.exhaustionAdvantage, auto: (Number(actor.getFlag?.(MODULE_ID, "daysUnfed")) || 0) >= 5 ? "fail" : null };
    case "heat": {
      if (!p.water) return null;
      const armor = heavyArmor(actor);
      const armorDC = armor && rules.extras?.weatherEffects !== false ? 2 : 0;
      {
        const accEntry = activePotions(getState(), actor.id)?.acclimate;
        const acc = accEntry?.key ? potionSpec(accEntry.key) : null;
        const auto = (p.heatAdapted || acc?.heatAuto) ? "pass" : null;
        const useSalts = !auto && hasPalmSalts(actor);
        const heatGear = (hasSunVeilHat(actor) ? 1 : 0) + (useSalts ? 1 : 0) + mealCool(actor);
        const consumedGear = useSalts ? ["palmSalts"] : [];
        return { ...spec, dc: Math.max(5, S.heat + mg + armorDC - (Number(acc?.heatBonus) || 0) - heatGear), advantage: !!(p.exhaustionAdvantage || acc?.heatAdv || hasGear(actor, "desertRobes")), disadvantage: armor, auto, consumedGear };
      }
    }
    case "storm": return { ...spec, dc: S.storm, advantage: hasStormHarness(actor), check: true };
    // Refugio fallido por 1–4: quien lo montó salva por todo el grupo (si falla, +1 de cansancio a todos).
    case "shelterChill": {
      const shEntry = activePotions(getState(), actor.id)?.shelterer;
      const shPot = shEntry?.key ? potionSpec(shEntry.key) : null;
      const warm = warmth(actor, !!(p.exhaustionAdvantage || shPot?.chillAdv));
      return { ...spec, dc: (Number(S.shivering) || 11) + mg, advantage: warm.advantage, auto: shPot?.chillImmune ? "pass" : null, consumedGear: warm.spend };
    }
    // Clima vivo: ceniza o humo de incendio a ritmo rápido.
    case "smoke": return { ...spec, dc: (Number(S.smoke) || 11) + mg, advantage: !!(p.exhaustionAdvantage || hasSporeMask(actor)) };
    default: return null;
  }
}

/** Suma niveles de cansancio (tope 6). Solo el DM. */
export async function addExhaustion(actor, n = 1, source = "") {
  if (!actor || !isAuthority()) return null;
  const cur = Number(actor.system?.attributes?.exhaustion) || 0;
  // «Incansable» (moral individual): hoy no gana cansancio.
  if (n > 0 && tirelessToday(actor)) return cur;
  const next = Math.min(6, Math.max(0, cur + n));
  if (next === cur) return cur;
  await actor.update({ "system.attributes.exhaustion": next });
  if (next > cur) await noteNightExhaustion(actor);
  await log("exhaustion", loc("Log.exhaustion", { name: actor.name, n: next, source: source ? loc(`Save.${source}`) : "" }));
  return next;
}

/**
 * Apunta (con el día) que este personaje ganó cansancio en la jornada: el descanso largo de esa noche no se lo quita
 * (deshidratación, desnutrición, calor, humo, tormenta, refugio fallido…). Lo que se gana antes de salir (salvaciones
 * de anoche resueltas por la mañana) no cuenta: la noche a la que pertenece ya pasó.
 */
export async function noteNightExhaustion(actor) {
  let phase = null;
  try { phase = getState().phase; } catch { phase = null; }
  if (![PHASE.TRAVEL, PHASE.CAMP, PHASE.NIGHT].includes(phase)) return false;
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
  if (x.kind === "shelterChill") return x.success ? "" : loc("Save.PlusExhaustionParty");
  return x.success ? "" : loc(EXHAUSTION_KINDS.includes(x.kind) ? "Save.PlusExhaustion" : "Save.Sick");
}

export const sumAdds = (x) => (x.adds ?? []).reduce((n, a) => n + (Number(a.value) || 0), 0);
const ownerOnly = (x, i) => `data-index="${i}" data-actor="${x.actorId}" data-kind="${x.kind}" data-owner-only`;

/** Desglose de una tirada retocada: «11 + 1d6 (4)». */
function breakdown(x) {
  if (!x.adds?.length && !x.rerolls) return "";
  const parts = [String(x.base ?? "—"), ...x.adds.map(a => `${a.value >= 0 ? "+" : "−"} ${esc(a.reason || a.formula)} (${Math.abs(a.value)})`)];
  return `<small class="exp-save-breakdown">${parts.join(" ")}${x.rerolls ? ` · <i class="fa-solid fa-star" inert></i> ${esc(loc("Save.Rerolled"))}` : ""}</small>`;
}

const canPushRow = (x) => temperOn() && x.rolled && !x.done && !x.auto && !x.success && !x.pushed && x.nat !== 1 && travellers().some(a => a.id === x.actorId);

function rowStatus(x, i, actor) {
  if (x.done) {
    const outcome = x.outcome ?? saveOutcome(x, actor);
    return `<span class="exp-result ${x.success ? "exp-good" : "exp-bad"}"><i class="fa-solid ${x.success ? "fa-check" : "fa-xmark"}"></i> ${x.total ?? "—"}${outcome ? ` · ${esc(outcome)}` : ""}</span>${breakdown(x)}`;
  }
  if (x.rolled) {
    const outcome = saveOutcome(x, actor);
    const tools = x.auto ? "" : `<span class="exp-save-tools">`
      + `<button type="button" class="exp-btn exp-mini" data-action="exp-save-add" ${ownerOnly(x, i)} data-tooltip="${esc(loc("Tip.card.exp-save-add"))}"><i class="fa-solid fa-plus"></i> ${esc(loc("Save.Add"))}</button>`
      + `<button type="button" class="exp-btn exp-mini" data-action="exp-save-reroll" ${ownerOnly(x, i)} data-tooltip="${esc(loc("Tip.card.exp-save-reroll"))}"><i class="fa-solid fa-star"></i> ${esc(loc("Save.Reroll"))}</button>`
      + (canPushRow(x) ? `<button type="button" class="exp-btn exp-mini" data-action="exp-save-push" ${ownerOnly(x, i)} data-tooltip="${esc(loc("Temper.Tip.Push"))}"><i class="fa-solid fa-hand-fist"></i> ${esc(loc("Temper.Btn.Push"))}</button>` : "") + `</span>`;
    return `<span class="exp-result ${x.success ? "exp-good" : "exp-bad"} is-pending"><i class="fa-solid ${x.success ? "fa-check" : "fa-xmark"}"></i> ${x.total ?? "—"}`
      + `${outcome ? ` · ${esc(outcome)}` : ""} <em>${esc(loc("Save.AwaitResolve"))}</em></span>${breakdown(x)}${tools}`;
  }
  return `<button type="button" class="exp-btn exp-mini" data-action="exp-save" ${ownerOnly(x, i)} data-tooltip="${esc(loc("Tip.card.exp-save"))}"><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Camp.Roll"))}</button>`;
}

/**
 * Tarjeta de salvaciones (1.43.0): cada fila sin tirar, tirada (se puede retocar) o resuelta. El DJ tira de golpe las
 * que faltan y resuelve las tiradas; los botones de cada fila solo los ve quien tiene al personaje (y el DJ).
 */
export function savesHTML(saves) {
  const rows = saves.map((x, i) => {
    const actor = game.actors.get(x.actorId);
    return `<li class="exp-save-row${x.rolled && !x.done ? " is-rolled" : ""}"><span class="exp-name">${esc(actor?.name ?? "—")}</span><span class="exp-save-kind"><strong>${esc(loc(`Save.${x.kind}`))}</strong><small>${esc(x.label)}</small></span><span class="exp-save-status">${rowStatus(x, i, actor)}</span></li>`;
  }).join("");
  const unrolled = saves.some(x => !x.rolled && !x.done);
  const toResolve = saves.some(x => x.rolled && !x.done);
  return card({ icon: "fa-solid fa-heart-pulse", kind: "saves", tone: "danger", title: loc("Save.Title"), subtitle: loc("Save.SubtitleResolve"),
    body: `<ul class="exp-saves">${rows}</ul>`,
    buttons: [
      ...(unrolled ? [{ action: "exp-save-pending", label: loc("Save.RollPending"), icon: "fa-solid fa-dice", gmOnly: true }] : []),
      ...(toResolve ? [{ action: "exp-save-resolve", label: loc("Save.Resolve"), icon: "fa-solid fa-gavel", gmOnly: true }] : [])
    ] });
}

/** Jugador conectado que lleva al personaje (el que lo tiene asignado o un dueño), o null. */
const allUsers = () => {
  const u = game.users;
  if (!u) return [];
  return typeof u[Symbol.iterator] === "function" ? [...u] : (u.contents ?? []);
};
function onlineOwner(actor) {
  const users = allUsers().filter(u => u.active && !u.isGM);
  return users.find(u => u.character?.id === actor?.id) ?? users.find(u => actor?.testUserPermission?.(u, "OWNER")) ?? null;
}

/**
 * Publica la tarjeta con las salvaciones pendientes (omite a quien no la necesita) y a cada jugador conectado le
 * abre el cuadro de dnd5e de las suyas. Lo automático (éxito o fallo asegurado) sale ya tirado.
 * @param {{actorId: string, kind: string}[]} list
 */
export async function requestSaves(list, ctx = saveContext()) {
  const saves = [];
  for (const { actorId, kind, group } of list) {
    const spec = saveSpec(kind, game.actors.get(actorId), { ...saveContext(), ...ctx });
    if (!spec) continue;
    const auto = spec.auto ? { rolled: true, auto: true, success: spec.auto === "pass" } : { rolled: false, success: null };
    saves.push({ actorId, kind, label: specLabel(spec), dc: spec.dc, done: false, total: null, base: null, adds: [], rerolls: 0, ...auto, ...(group ? { group: [...group] } : {}) });
  }
  if (!saves.length) return null;
  const msg = await postCard(savesHTML(saves), { flags: { kind: "saves", saves } });
  if (msg && game.user?.isGM) {
    const byUser = new Map();
    for (const [i, x] of saves.entries()) {
      if (x.rolled) continue;
      const user = onlineOwner(game.actors.get(x.actorId));
      if (!user) continue;
      if (!byUser.has(user.id)) byUser.set(user.id, []);
      byUser.get(user.id).push(i);
    }
    for (const [userId, indexes] of byUser) emit("promptSaves", { messageId: msg.id, indexes }, userId);
  }
  return msg;
}

/** En el cliente del jugador: le abre, una tras otra, las salvaciones suyas de la tarjeta. */
export async function onPromptSaves({ messageId, indexes = [] } = {}) {
  // El aviso puede llegar antes que la propia tarjeta: se espera un momento (hasta ~3 s).
  let message = game.messages.get(messageId);
  for (let i = 0; !message && i < 30; i++) {
    await new Promise(r => setTimeout(r, 100));
    message = game.messages.get(messageId);
  }
  const saves = message?.flags?.[MODULE_ID]?.saves ?? [];
  for (const i of indexes) {
    const x = saves[i];
    if (!x || x.rolled || x.done) continue;
    try { await rollSave(x.actorId, x.kind, { messageId, index: i }); } catch (err) { console.warn(`${MODULE_ID} | salvación`, err); }
  }
}

/** Fila de una tarjeta, comprobando que este usuario puede tocarla. */
function rowFor(messageId, index, { needRolled = true } = {}) {
  const message = game.messages.get(messageId);
  const x = message?.flags?.[MODULE_ID]?.saves?.[index];
  if (!x) throw new Error(loc("Errors.noMessage"));
  if (x.done) throw new Error(loc("Save.AlreadyResolved"));
  if (needRolled && !x.rolled) throw new Error(loc("Save.NotRolled"));
  const actor = game.actors.get(x.actorId);
  if (!actor || !(game.user.isGM || actor.testUserPermission?.(game.user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  return { message, x, actor };
}

/** Configuración de la tirada de una salvación (la misma al tirar y al repetir). */
function rollConfig(spec, mode = null) {
  const adv = mode == null ? spec.advantage : mode > 0;
  const dis = mode == null ? spec.disadvantage : mode < 0;
  const config = { ability: "con", target: spec.dc, advantage: adv || undefined, disadvantage: dis || undefined };
  // Remedio de la selva: +1d4 (dnd5e lo suma como parte extra de la tirada).
  if (spec.remedy) config.rolls = [{ parts: ["1d4"] }];
  return config;
}

async function rollWith(actor, spec, { configure, mode = null, flavor, noPrompt = false }) {
  const fn = spec.check ? "rollAbilityCheck" : "rollSavingThrow";
  const rolls = await actor[fn](rollConfig(spec, mode), { configure }, managedMessage({ data: { flavor } }, { noPrompt }));
  const roll = Array.isArray(rolls) ? rolls[0] : rolls;
  if (!roll || roll.total == null) return null; // cuadro cancelado
  const am = Number(roll.options?.advantageMode);
  return { total: Number(roll.total), mode: Number.isFinite(am) ? am : 0, nat: naturalD20(roll) };
}

/**
 * Tira una salvación de la tarjeta (en el cliente de quien la tira) y manda el resultado al DM, que la apunta SIN
 * aplicarla. `fast`: sin el cuadro de dnd5e (el DJ tirando de golpe). Una fila ya tirada no se vuelve a tirar.
 */
export async function rollSave(actorId, kind, { messageId = null, index = null, fast = false } = {}) {
  const actor = game.actors.get(actorId);
  const spec = saveSpec(kind, actor, saveContext());
  if (!spec) return null;
  if (messageId != null) {
    const x = game.messages.get(messageId)?.flags?.[MODULE_ID]?.saves?.[index];
    if (x?.rolled || x?.done) return null;
  }
  let res = { total: null, mode: 0 };
  if (!spec.auto) {
    res = await rollWith(actor, spec, { configure: !fast, flavor: loc("Save.Flavor", { kind: loc(`Save.${kind}`), dc: spec.dc }) });
    if (!res) return null;
  }
  if (!spec.auto && spec.consumedGear?.length && (actor?.isOwner || game.user?.isGM)) {
    for (const flag of spec.consumedGear) {
      try {
        const spent = await consumeGearUse(actor, flag, 1);
        if (spent.used > 0 && spent.item) {
          ui.notifications?.info?.(loc(spent.broken ? "Gear.Broken" : "Gear.Spent", { name: actor.name, item: spent.item.name, n: spent.used, left: spent.left }));
        }
      } catch (err) {
        console.warn(`${MODULE_ID} | no se pudo descontar ${flag}`, err);
      }
    }
  }
  const result = { actorId, kind, total: res.total, mode: res.mode, nat: res.nat ?? null, auto: spec.auto ?? null, messageId, index };
  if (messageId == null) {
    // Sin tarjeta (tiradas sueltas): se aplica en el momento, como siempre.
    return asGM("saveResult", { ...result, success: spec.auto ? spec.auto === "pass" : res.total >= spec.dc });
  }
  await asGM("saveRolled", result);
  return result;
}

/** Añadir a una tirada ya hecha: un dado o un número (inspiración bárdica, una dote…). Lo ve todo el mundo. */
export async function addToSave(messageId, index, { formula = "", reason = "", nat = null } = {}) {
  const { x, actor } = rowFor(messageId, index);
  const f = String(formula ?? "").trim();
  if (!f || !Roll.validate?.(f)) throw new Error(loc("Save.BadFormula"));
  const roll = await new Roll(f).evaluate();
  const value = Number(roll.total) || 0;
  await roll.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor }), flavor: loc("Save.AddFlavor", { name: actor.name, reason: reason || f, kind: loc(`Save.${x.kind}`) }) });
  return asGM("saveAdjust", { messageId, index, formula: f, value, reason: String(reason ?? "").trim(), nat });
}

/** Repetir una tirada gastando inspiración: vale la nueva (más lo que ya se le añadió). */
export async function rerollSave(messageId, index) {
  const { x, actor } = rowFor(messageId, index);
  if (x.auto) throw new Error(loc("Save.AlreadyResolved"));
  if (inspirationCount(actor) <= 0 || !await spendInspiration(actor)) throw new Error(loc("Save.NoInspiration", { name: actor.name }));
  const spec = saveSpec(x.kind, actor, saveContext());
  const res = await rollWith(actor, spec, { configure: false, mode: x.mode ?? null, noPrompt: true, flavor: loc("Save.RerollFlavor", { name: actor.name, kind: loc(`Save.${x.kind}`), dc: x.dc ?? spec.dc }) });
  if (!res) return null;
  return asGM("saveRerolled", { messageId, index, total: res.total, nat: res.nat });
}

/** Apretar los dientes (moral individual): paga 2 de moral y repite una salvación fallada (sin pifia). */
export async function pushSave(messageId, index) {
  const { x, actor } = rowFor(messageId, index);
  if (!canPushRow(x)) throw new Error(loc("Save.AlreadyResolved"));
  const no = pushBlocked(actor);
  if (no) throw new Error(no);
  await payPush(actor.id);
  const spec = saveSpec(x.kind, actor, saveContext());
  const res = await rollWith(actor, spec, { configure: false, mode: x.mode ?? null, noPrompt: true, flavor: loc("Temper.PushFlavor", { name: actor.name, kind: loc(`Save.${x.kind}`), dc: x.dc ?? spec.dc }) });
  return res ? asGM("saveRerolled", { messageId, index, total: res.total, nat: res.nat, pushed: true }) : null;
}

/** DM: tira de golpe (sin cuadro) las salvaciones de la tarjeta que nadie ha tirado. */
export async function rollPending(message) {
  const saves = message?.flags?.[MODULE_ID]?.saves ?? [];
  for (let i = 0; i < saves.length; i++) {
    const x = saves[i];
    if (x.rolled || x.done) continue;
    await rollSave(x.actorId, x.kind, { messageId: message.id, index: i, fast: true });
  }
}

/* -------------------------------------------- */
/*  Lado del DM                                 */
/* -------------------------------------------- */

/** Lo de una misma tarjeta va en fila (dos clics a la vez no pisan la tarjeta ni aplican dos veces). */
const saveQueues = new Map();
function serial(key, run) {
  const next = (saveQueues.get(key) ?? Promise.resolve()).then(run, run);
  saveQueues.set(key, next.catch(() => null));
  return next;
}

function checkOwner(actor, from) {
  const user = game.users.get(from);
  if (!actor || !(user?.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
}

/** Cambia una fila de la tarjeta (en fila) y la vuelve a pintar. `fn(x, actor)` devuelve false para no tocarla. */
function editRow({ messageId, index }, from, fn) {
  return serial(messageId, async () => {
    const message = game.messages.get(messageId);
    const saves = foundry.utils.deepClone(message?.flags?.[MODULE_ID]?.saves ?? []);
    const x = saves[index];
    if (!x || x.done) return false;
    const actor = game.actors.get(x.actorId);
    checkOwner(actor, from);
    if (fn(x, actor) === false) return false;
    const dc = Number(x.dc) || saveSpec(x.kind, actor, saveContext())?.dc || 0;
    if (!x.auto && x.base != null) { x.total = x.base + sumAdds(x); x.success = x.total >= dc; }
    await message.update({ content: savesHTML(saves), [`flags.${MODULE_ID}.saves`]: saves });
    return true;
  });
}

const onSaveRolled = (p, from) => editRow(p, from, (x) => {
  if (x.rolled) return false;
  x.rolled = true;
  if (p.auto) { x.auto = true; x.success = p.auto === "pass"; return true; }
  x.base = Number(p.total); x.mode = Number(p.mode) || 0; x.nat = p.nat ?? null;
  return true;
});
const onSaveAdjust = (p, from) => editRow(p, from, (x) => {
  if (!x.rolled || x.auto) return false;
  x.adds = [...(x.adds ?? []), { formula: p.formula, value: Number(p.value) || 0, reason: p.reason ?? "" }];
  if (p.nat) x.nat = p.nat;
  return true;
});
const onSaveRerolled = (p, from) => editRow(p, from, (x) => {
  if (!x.rolled || x.auto) return false;
  x.base = Number(p.total); x.nat = p.nat ?? null; x.rerolls = (x.rerolls ?? 0) + 1; if (p.pushed) x.pushed = true;
  return true;
});

/** Aplica lo que trae una salvación (cansancio, enfermedad, avisos y diario). */
async function applyEffects(actor, kind, success, total, row = null) {
  await log("save", loc(success ? "Log.saveOk" : "Log.saveFail", { name: actor.name, kind: loc(`Save.${kind}`), total: total ?? "—" }));
  if (!success && EXHAUSTION_KINDS.includes(kind)) await addExhaustion(actor, 1, kind);
  if (!success && kind === "shelterChill") {
    for (const id of row?.group ?? [actor.id]) { const a = game.actors.get(id); if (a) await addExhaustion(a, 1, kind); }
  }
  if (!success && DISEASE_KINDS[kind]) Hooks.callAll(`${MODULE_ID}.disease`, actor, DISEASE_KINDS[kind]);
  // «Manos firmes» (moral individual) solo vale para la siguiente salvación contra una enfermedad.
  if (sureSaveFor(actor, kind)) await actor.unsetFlag?.(MODULE_ID, "sureSave");
  Hooks.callAll(`${MODULE_ID}.saveResolved`, actor, kind, success, { total, dc: row?.dc ?? saveSpec(kind, actor, saveContext())?.dc ?? null });
  if (!row?.auto) await noteRoll(actor.id, { nat: row?.nat ?? null, success });
}

/** DM: resuelve las salvaciones tiradas de la tarjeta (una sola vez cada una). Devuelve cuántas. */
export function resolveSaves(message) {
  if (!message) return Promise.resolve(0);
  return serial(message.id, async () => {
    const saves = foundry.utils.deepClone(message.flags?.[MODULE_ID]?.saves ?? []);
    const todo = [];
    for (const x of saves) {
      if (!x.rolled || x.done) continue;
      const actor = game.actors.get(x.actorId);
      // La fase a la que pasa se calcula ya (antes de aplicarla) para que la tarjeta la diga.
      x.outcome = saveOutcome(x, actor);
      x.done = true;
      if (actor) todo.push({ actor, x });
    }
    if (!todo.length) return 0;
    await message.update({ content: savesHTML(saves), [`flags.${MODULE_ID}.saves`]: saves });
    for (const { actor, x } of todo) await applyEffects(actor, x.kind, !!x.success, x.total, x);
    return todo.length;
  });
}

/**
 * DM, al amanecer y al empezar el día: resuelve lo que quedó tirado y sin resolver en las tarjetas recientes, para que
 * no se pierda; lo que nadie tiró se queda (y se avisa).
 * @returns {Promise<{resolved: number, unrolled: number}>}
 */
export async function resolvePendingSaves() {
  let resolved = 0, unrolled = 0;
  const recent = [...(game.messages ?? [])].reverse().slice(0, 60).filter(m => Array.isArray(m.flags?.[MODULE_ID]?.saves));
  for (const m of recent) {
    const saves = m.flags[MODULE_ID].saves;
    unrolled += saves.filter(x => !x.rolled && !x.done).length;
    if (saves.some(x => x.rolled && !x.done)) resolved += await resolveSaves(m);
  }
  if (unrolled) ui.notifications?.warn?.(loc("Save.UnrolledWarn", { n: unrolled }));
  return { resolved, unrolled };
}

/** Tiradas sueltas (sin tarjeta): se aplican en el momento. */
async function onSaveResult({ actorId, kind, success, total }, from) {
  const actor = game.actors.get(actorId);
  checkOwner(actor, from);
  await applyEffects(actor, kind, !!success, total);
  return true;
}

/** Cuadro para añadir a una tirada: fórmula y motivo. `what`: lo que se tiró («Deshidratación», «Cazar»…). */
export async function askRollAdd(what) {
  const content = `<div class="exp-form"><label>${esc(loc("Save.AddFormula"))}<input type="text" name="formula" placeholder="1d6" autofocus></label>`
    + `<div class="exp-quick">${["1d4", "1d6", "1d8", "1d10", "1d12", "+1", "+2", "-1"].map(f => `<button type="button" class="exp-btn exp-mini" data-quick="${f}">${f}</button>`).join("")}</div>`
    + `<label>${esc(loc("Save.AddReason"))}<input type="text" name="reason" placeholder="${esc(loc("Save.AddReasonHint"))}"></label></div>`;
  return expDialog("wait", {
    title: loc("Save.AddTitle", { kind: what }), icon: "fa-solid fa-plus", lead: loc("Save.AddLead"), content,
    render: (_ev, dlg) => {
      const root = dlg?.element ?? dlg;
      for (const b of root?.querySelectorAll?.("[data-quick]") ?? []) b.addEventListener("click", () => { root.querySelector("input[name=formula]").value = b.dataset.quick; });
    },
    buttons: [
      { action: "add", label: loc("Save.Add"), icon: "fa-solid fa-plus", default: true,
        callback: (_ev, button) => ({ formula: button.form.elements.formula.value, reason: button.form.elements.reason.value }) },
      { action: "cancel", label: loc("Save.Cancel"), icon: "fa-solid fa-xmark" }
    ]
  });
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
  register("saveRolled", onSaveRolled);
  register("saveAdjust", onSaveAdjust);
  register("saveRerolled", onSaveRerolled);
  register("promptSaves", onPromptSaves);
  Hooks.on(`${MODULE_ID}.stormGo`, onStormGo);
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    const index = Number(button?.dataset?.index);
    try {
      if (action === "exp-save") await rollSave(button.dataset.actor, button.dataset.kind, { messageId: message.id, index });
      else if (action === "exp-save-add") {
        const x = message.flags?.[MODULE_ID]?.saves?.[index];
        const answer = x ? await askRollAdd(loc(`Save.${x.kind}`)) : null;
        if (answer && typeof answer === "object") await addToSave(message.id, index, answer);
      } else if (action === "exp-save-reroll") await rerollSave(message.id, index);
      else if (action === "exp-save-push") await pushSave(message.id, index);
      else if (action === "exp-save-pending" && game.user.isGM) await rollPending(message);
      else if (action === "exp-save-resolve" && game.user.isGM) await resolveSaves(message);
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
  Hooks.on("renderChatMessageHTML", (message, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0];
    for (const b of root?.querySelectorAll?.(".exp-card [data-owner-only]") ?? []) {
      if (!game.user.isGM && !game.actors.get(b.dataset.actor)?.isOwner) b.remove();
    }
  });
}
