/**
 * Refugio y fuego con retoques (1.43.0). Antes se tiraba un d20 simple y se aplicaba en el acto; ahora:
 *  1. Se tira (pruebas de Supervivencia de dnd5e de quien monta el campamento, con la marca para Inspiración Heroica,
 *     que puede preguntar al momento). Los yesqueros se gastan ya.
 *  2. Quien lleva al personaje (o el DJ) puede «Añadir» a cada prueba (Guía, inspiración bárdica, una dote…).
 *  3. El DJ pulsa «Resolver» (o se resuelve solo al resolver el campamento): refugio logrado → −3 a la CD del fuego;
 *     fallo por 5 o más → +2 de cansancio al grupo; fallo por 1–4 → salvación de escalofrío de quien lo montó en la
 *     tarjeta de salvaciones (si la falla, +1 al grupo). Se guarda `camp.shelter` para la turbonada de la noche.
 * Las reglas (CD, yesqueros, Picadora de carne) son las de `runShelterAndFireCheck` en `weather.mjs`.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { managedMessage } from "./compat.mjs";
import { asGM, register } from "./socket.mjs";
import { getState, log, updateState } from "./state.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { addExhaustion, askRollAdd, requestSaves } from "./saves.mjs";
import { consumeTinderboxes, shelterDC, tinderboxCount, weatherEffects } from "./weather.mjs";

const sum = (part) => (part?.adds ?? []).reduce((n, a) => n + (Number(a.value) || 0), 0);
const totalOf = (part) => (part ? (Number(part.base) || 0) + sum(part) : null);

/** Prueba de Supervivencia de dnd5e sin cuadro (la tira el DJ por quien monta el campamento). */
async function rollSurvival(actor, dc, flavor) {
  if (typeof actor?.rollSkill === "function") {
    const rolls = await actor.rollSkill({ skill: "sur", target: dc }, { configure: false }, managedMessage({ data: { flavor } }));
    const roll = Array.isArray(rolls) ? rolls[0] : rolls;
    if (roll?.total != null) return Number(roll.total);
  }
  const mod = Number(actor?.system?.skills?.sur?.total ?? actor?.system?.abilities?.wis?.mod ?? 0);
  return Number((await new Roll(`1d20 + ${mod}`).evaluate()).total);
}

/** Gasta los yesqueros (primero de la reserva del grupo) y dice cuánto cambia la CD del fuego. */
async function spendTinder({ actor, actors, extraTinderboxes, reserve, onSpendReserve, useTinderbox }) {
  if (!useTinderbox) return { available: 0, consumed: 0, dcMod: 0 };
  const wantExtra = Math.max(0, Math.min(2, Number(extraTinderboxes) || 0));
  const reserveCount = Math.max(0, Number(reserve?.tinderbox ?? 0));
  if (reserveCount > 0 && typeof onSpendReserve === "function") {
    const toSpend = Math.min(reserveCount, 1 + wantExtra);
    await onSpendReserve(toSpend);
    return { available: reserveCount, consumed: toSpend, dcMod: Math.max(0, toSpend - 1) * -2, fromReserve: true };
  }
  const bearer = [actor, ...(Array.isArray(actors) ? actors : [])].find(a => tinderboxCount(a) > 0) ?? null;
  if (bearer) {
    const avail = tinderboxCount(bearer);
    const consumed = await consumeTinderboxes(bearer, Math.min(avail, 1 + wantExtra));
    return { available: avail, consumed, dcMod: Math.max(0, consumed - 1) * -2, fromReserve: false, bearerName: bearer.name ?? null };
  }
  // Sin yesquero bajo mal tiempo: +3 a la CD por frotar maderas húmedas.
  return { available: 0, consumed: 0, dcMod: 3 };
}

/** CD final del fuego: la base, el refugio logrado (−3) y los yesqueros. */
const fireDC = (p, shelterOk) => Math.max(5, p.fire.baseDC + (shelterOk ? -3 : 0) + (p.fire.tinderMod ?? 0));

/** Tarjeta de refugio y fuego (por resolver o resuelta). */
export function shelterFireHTML(p) {
  const actor = game.actors.get(p.actorId);
  const owner = { actor: p.actorId, "owner-only": "" };
  const rows = [];
  if (p.shelter) {
    const t = totalOf(p.shelter);
    let value;
    if (!p.resolved) value = loc("Camp.ShelterFire.Rolled", { total: t, dc: p.shelter.dc });
    else if (p.shelter.success) value = loc("Camp.ShelterFire.ShelterOk", { total: t, dc: p.shelter.dc });
    else if (p.shelter.margin >= 5) value = loc("Camp.ShelterFire.ShelterBad", { total: t, dc: p.shelter.dc, m: p.shelter.margin });
    else value = loc("Camp.ShelterFire.ShelterChill", { total: t, dc: p.shelter.dc });
    rows.push({ label: loc("Camp.ShelterFire.Shelter"), value: value + addsText(p.shelter), tone: p.resolved ? (p.shelter.success ? "good" : "bad") : "" });
  }
  if (p.fire) {
    const t = totalOf(p.fire);
    const value = !p.resolved ? loc("Camp.ShelterFire.FireRolled", { total: t, dc: fireDC(p, false), dcOk: fireDC(p, true) })
      : loc(p.fire.success ? "Camp.ShelterFire.FireOk" : "Camp.ShelterFire.FireOut", { total: t, dc: p.fire.dc, boil: p.boilDC });
    rows.push({ label: loc("Camp.ShelterFire.Fire"), value: value + addsText(p.fire), tone: p.resolved ? (p.fire.success ? "good" : "bad") : "" });
    const tinder = p.tinder ?? {};
    if (tinder.consumed > 0) rows.push({ label: loc("Camp.ShelterFire.Tinder"), value: loc("Camp.ShelterFire.TinderUsed", { n: tinder.consumed, s: tinder.consumed === 1 ? "" : "s", dc: tinder.dcMod < 0 ? loc("Camp.ShelterFire.TinderDC", { n: tinder.dcMod }) : "" }) });
    else if (tinder.dcMod > 0) rows.push({ label: loc("Camp.ShelterFire.Tinder"), value: loc("Camp.ShelterFire.TinderNone", { n: tinder.dcMod }), tone: "bad" });
  }
  const buttons = p.resolved ? [] : [
    ...(p.shelter ? [{ action: "exp-sf-add", label: loc("Camp.ShelterFire.AddShelter"), icon: "fa-solid fa-plus", data: { ...owner, part: "shelter" } }] : []),
    ...(p.fire ? [{ action: "exp-sf-add", label: loc("Camp.ShelterFire.AddFire"), icon: "fa-solid fa-plus", data: { ...owner, part: "fire" } }] : []),
    { action: "exp-sf-resolve", label: loc("Save.Resolve"), icon: "fa-solid fa-gavel", gmOnly: true }
  ];
  const tone = !p.resolved ? "" : (p.exhaustion > 0 || (p.fire && !p.fire.success) ? "warn" : "good");
  return card({ icon: "fa-solid fa-tent", kind: "shelter-fire", tone, buttons, rows,
    title: loc("Camp.ShelterFire.CardTitle") + (p.mg ? ` · ${loc("Rules.Meatgrinder")}` : ""),
    subtitle: p.resolved ? (actor?.name ?? loc("Camp.ShelterFire.Party")) : `${actor?.name ?? loc("Camp.ShelterFire.Party")} · ${loc("Save.AwaitResolve")}` });
}

function addsText(part) {
  if (!part?.adds?.length) return "";
  return ` · ${part.adds.map(a => `${a.reason || a.formula} (${a.value >= 0 ? "+" : ""}${a.value})`).join(", ")}`;
}

/**
 * Tira refugio y fuego (DM) y deja la tarjeta por resolver. Devuelve lo pendiente, o `{ needed: false }` si con este
 * tiempo no hace falta.
 */
export async function rollShelterFire({ actor = null, actors = null, weather = null, rules = getRules(), meatgrinder = isMeatgrinder(),
  extraTinderboxes = 0, reserve = null, onSpendReserve = null, useTinderbox = true } = {}) {
  const mg = !!meatgrinder;
  const shDC = shelterDC(weather, { meatgrinder: mg });
  const baseFireDC = weatherEffects(weather ?? { sky: "light" }, rules, { meatgrinder: mg }).fireDC;
  if (!shDC && !baseFireDC) return { needed: false };
  const targets = (Array.isArray(actors) && actors.length ? actors : (actor ? [actor] : [])).map(a => a.id);
  const p = { actorId: actor?.id ?? null, targets, mg, resolved: false, shelter: null, fire: null, tinder: null,
    shivDC: (Number(rules?.saves?.shivering) || 11) + (mg ? 2 : 0), boilDC: (Number(rules?.saves?.boil) || 12) + (mg ? 2 : 0) };
  if (shDC) p.shelter = { base: await rollSurvival(actor, shDC, loc("Camp.ShelterFire.FlavorShelter", { dc: shDC })), adds: [], dc: shDC };
  if (baseFireDC) {
    p.tinder = await spendTinder({ actor, actors, extraTinderboxes, reserve, onSpendReserve, useTinderbox });
    p.fire = { base: 0, adds: [], baseDC: baseFireDC, tinderMod: p.tinder.dcMod };
    p.fire.base = await rollSurvival(actor, fireDC(p, false), loc("Camp.ShelterFire.FlavorFire", { dc: fireDC(p, false) }));
  }
  withTotals(p);
  const msg = await postCard(shelterFireHTML(p), { flags: { kind: "shelter-fire" } });
  p.messageId = msg?.id ?? null;
  await updateState({ camp: { shelterFire: p } });
  return p;
}

/** Pone al día los totales (tirada + lo añadido). */
function withTotals(p) {
  for (const part of [p.shelter, p.fire]) if (part) part.total = totalOf(part);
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
  if (!["shelter", "fire"].includes(part) || !p[part]) throw new Error(loc("Camp.AddNothing"));
  const actor = game.actors.get(p.actorId);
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
  if (!p || p.resolved || !p[part]) throw new Error(loc("Camp.AddClosed"));
  const user = game.users.get(from);
  if (!user?.isGM && !game.actors.get(p.actorId)?.testUserPermission?.(user, "OWNER")) throw new Error(loc("Errors.notOwner"));
  p[part].adds.push({ formula, value: Number(value) || 0, reason: reason ?? "" });
  return store(p);
}

/** Resuelve refugio y fuego (DM): aplica lo que toque. Una sola vez. */
export async function resolveShelterFire() {
  const p = foundry.utils.deepClone(getState().camp?.shelterFire ?? null);
  if (!p || p.resolved) return p;
  p.exhaustion = 0;
  let chill = false;
  if (p.shelter) {
    const t = totalOf(p.shelter);
    p.shelter.success = t >= p.shelter.dc;
    p.shelter.margin = Math.max(0, p.shelter.dc - t);
    if (!p.shelter.success) {
      if (p.shelter.margin >= 5) p.exhaustion = 2;
      else chill = true;
    }
  }
  if (p.fire) {
    p.fire.dc = fireDC(p, !!p.shelter?.success);
    p.fire.success = totalOf(p.fire) >= p.fire.dc;
  }
  p.resolved = true;
  await store(p);
  const targets = p.targets.map(id => game.actors.get(id)).filter(Boolean);
  if (p.exhaustion) for (const a of targets) await addExhaustion(a, p.exhaustion, "shelterChill");
  await updateState({ camp: { shelter: { success: !!p.shelter?.success, fireLit: p.fire ? !!p.fire.success : true } } });
  await log("camp", loc("Log.shelterFire", { shelter: p.shelter ? loc(p.shelter.success ? "Camp.ShelterFire.LogOk" : "Camp.ShelterFire.LogFail") : "—", fire: p.fire ? loc(p.fire.success ? "Camp.ShelterFire.LogLit" : "Camp.ShelterFire.LogOut") : "—" }));
  // Fallo por 1–4: la salvación de escalofrío de quien lo montó decide por todo el grupo (en la tarjeta de salvaciones).
  if (chill && p.actorId) await requestSaves([{ actorId: p.actorId, kind: "shelterChill", group: p.targets }]);
  return p;
}

/** Al resolver el campamento: lo de refugio y fuego que quedó sin resolver se resuelve ya. Devuelve si había algo. */
export async function resolvePendingShelterFire() {
  const p = getState().camp?.shelterFire;
  if (!p || p.resolved) return false;
  await resolveShelterFire();
  return true;
}

export function initShelterFire() {
  register("shelterFireAdjust", onAdjust);
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _message, button) => {
    try {
      if (action === "exp-sf-add") {
        const part = button?.dataset?.part;
        const answer = await askRollAdd(loc(`Camp.ShelterFire.${part === "shelter" ? "Shelter" : "Fire"}`));
        if (answer && typeof answer === "object") await addToShelterFire(part, answer);
      } else if (action === "exp-sf-resolve" && game.user.isGM) await resolveShelterFire();
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
}
