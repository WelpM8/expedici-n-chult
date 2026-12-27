/**
 * La estancia en las posadas de Puerto Nyanzaru (1.76.0): quién duerme dónde, la cuenta, las noches y lo que se pide.
 *
 * Va fuera del día de expedición: solo con el día en reposo. Cada noche cobra, da el descanso largo, hace tirar a los
 * enfermos y pasa la fecha con `turnDay`, igual que un amanecer. Ni reserva, ni encuentros, ni refugio, ni guardias.
 * Se guarda en `journey.stay`: `{ since, nights, spent, payer, guests: { id: { inn, room, board } } }`, en cobre.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { COCKTAIL, INNS, INN_KEYS, MAX_NIGHTS, MAX_RUMORS, PORT_KEY, STABLE_KEYS, STONES_EVERY } from "./data/inns.mjs";
import { BEFORE_DAY, restAtInn, turnDay } from "./day.mjs";
import { curseOf, syncDeathCurse } from "./days.mjs";
import { cityDiseases, diseasesOf, restFloor } from "./diseases.mjs";
import { payGold, purseCp } from "./feats.mjs";
import { cleanGrime } from "./gear-grime.mjs";
import { currentGuide, guideDebt, guideName } from "./guides.mjs";
import { innBook } from "./inn-journal.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { feel, mealToday } from "./meals.mjs";
import { isAnimal } from "./needs.mjs";
import { resolvePendingSaves } from "./saves.mjs";
import { isMeatgrinder } from "./settings.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { exclusive, getState, updateState } from "./state.mjs";
import { getDay, hexKey, members, party, partyOffset } from "./toa.mjs";
import { innMood } from "./temper.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (key, data) => loc(`Inn.${key}`, data);
export const innName = (inn) => T(`${inn}.Name`);
export const roomName = (g) => (g.inn === "stable" ? T(`Stable.${g.room}`) : T(`${g.inn}.Room.${g.room}.Name`));

/** Un precio en cobre, en las monedas que toquen: «1 gp 6 sp». */
export function coins(cp) {
  const n = Math.max(0, Math.round(cp)), parts = [["gp", Math.floor(n / 100)], ["sp", Math.floor((n % 100) / 10)], ["cp", n % 10]].filter(([, v]) => v);
  return parts.length ? parts.map(([k, v]) => T(`Coin.${k}`, { n: v })).join(" ") : T("Free");
}

/* -------------------------------------------- */
/*  Dónde están y quién se aloja                */
/* -------------------------------------------- */

export const getStay = () => readJourney().stay ?? null;
/** ¿Está el grupo en el hexágono de Puerto Nyanzaru? */
export function inPort() { const o = partyOffset(); return !!o && hexKey(o) === PORT_KEY; }
/** "in" si están alojados, "near" si podrían (en Puerto Nyanzaru y sin un día en marcha) o "". Para los botones. */
export function innState(s = getState()) {
  if (s.phase !== PHASE.IDLE || s.dawnStep > 0) return "";
  try { return getStay() ? "in" : inPort() ? "near" : ""; } catch { return ""; }
}
const firstRoom = (inn) => Object.keys(INNS[inn].rooms)[0];
/** Dónde duerme uno: lo elegido, o la cama del Lagarto (los animales, a la cuadra). `inn: ""` es que no se aloja. */
export function guestOf(actor, stay = getStay()) {
  const g = stay?.guests?.[actor.id];
  if (g && (g.inn === "" || g.inn === "stable" ? true : INNS[g.inn]?.rooms[g.room])) return { board: true, ...g };
  return isAnimal(actor) ? { inn: "stable", room: STABLE_KEYS[0], board: true } : { inn: INN_KEYS[0], room: firstRoom(INN_KEYS[0]), board: true };
}
export const guests = (stay = getStay()) => members().map(a => ({ actor: a, ...guestOf(a, stay) })).filter(g => g.inn);

/** Lo que cuesta una noche de uno, en cobre. */
export function nightCost(g) {
  if (g.inn === "stable") { const s = innBook(INN_KEYS[0]).stables[g.room]; return s.stall + (g.board ? s.feed : 0); }
  const r = innBook(g.inn).rooms[g.room];
  return g.board ? r.full : r.bed;
}
export const nightTotal = (stay = getStay()) => guests(stay).reduce((n, g) => n + nightCost(g), 0);
/** Quién paga: el fondo del grupo o cada uno lo suyo (los animales y quien no lleva bolsa, siempre el fondo). */
const payerOf = (actor, stay) => (stay?.payer === "each" && actor.type === "character" ? actor : party());
/** Reparte una lista de `[actor, cobre]` entre quienes pagan. */
function bills(list, stay) {
  const by = new Map();
  for (const [actor, cp] of list) { const p = payerOf(actor, stay); if (p && cp) by.set(p, (by.get(p) ?? 0) + cp); }
  return by;
}
/** Cobra todo o nada. Devuelve los nombres de quienes no llegan (vacío: cobrado). */
async function charge(list, stay) {
  const by = bills(list, stay), short = [...by].filter(([p, cp]) => purseCp(p) < cp).map(([p]) => p.name);
  if (short.length) return short;
  for (const [p, cp] of by) await payGold(p, cp / 100);
  return [];
}

/* -------------------------------------------- */
/*  Entrar, elegir y salir                      */
/* -------------------------------------------- */

const needGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };

export async function openStay() {
  needGM();
  if (getState().phase !== PHASE.IDLE || getState().dawnStep > 0) throw new Error(T("Err.Day"));
  if (getStay()) return getStay();
  await updateJourney({ stay: { since: getDay(), nights: 0, spent: 0, payer: "fund", guests: {} } });
  await postCard(card({ icon: "fa-solid fa-door-open", kind: "inn", tone: "good", title: T("Welcome"), subtitle: T("Port"), body: `<p>${esc(T("WelcomeBody"))}</p>`,
    buttons: [{ action: "exp-inn-open", label: T("Open"), icon: "fa-solid fa-bed" }] }), { flags: { kind: "inn" } });
  return getStay();
}
/** Cierra la cuenta. */
export async function leaveInn() {
  const stay = getStay();
  if (!stay || !isAuthority()) return null;
  await updateJourney({ stay: null });
  await postCard(card({ icon: "fa-solid fa-door-closed", kind: "inn", title: T("Bye"), subtitle: T("Port"),
    body: `<p>${esc(T(stay.nights === 1 ? "ByeOne" : "ByeBody", { n: stay.nights, total: coins(stay.spent) }))}</p>` }), { flags: { kind: "inn" } });
  return stay;
}
export async function setPayer(payer) { needGM(); if (getStay()) await updateJourney({ stay: { payer: payer === "each" ? "each" : "fund" } }); }

const owns = (actor, from) => { const u = game.users?.get?.(from); return !from || u?.isGM || !!actor?.testUserPermission?.(u, "OWNER"); };
/** Cambia el cuarto o la comida de uno (el DJ, o su jugador). */
export const chooseRoom = (actorId, patch) => asGM("innRoom", { actorId, ...patch });
async function roomImpl({ actorId, inn, room, board }, from) {
  const stay = getStay(), actor = members().find(a => a.id === actorId);
  if (!stay || !actor) throw new Error(T("Err.Closed"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const g = { ...guestOf(actor, stay) };
  if (inn !== undefined) {
    if (inn !== "" && !(inn === "stable" ? STABLE_KEYS.includes(room) : INNS[inn]?.rooms[room])) throw new Error(T("Err.Room"));
    g.inn = inn; g.room = room ?? "";
  }
  if (board !== undefined) g.board = !!board;
  await updateJourney({ stay: { guests: { [actorId]: { inn: g.inn, room: g.room, board: g.board } } } });
  return true;
}

/* -------------------------------------------- */
/*  Pasar noches                                */
/* -------------------------------------------- */

const wounded = (actor) => [...(actor.effects ?? [])].some(e => e.flags?.["heridas-graves"]?.wound?.type === "grievous");

/** Lo que pasará si se quedan `n` noches: para enseñarlo antes de confirmar. */
export function preview(n, stay = getStay()) {
  const day = getDay(), perNight = nightTotal(stay), list = guests(stay), by = bills(list.map(g => [g.actor, nightCost(g) * n]), stay), g = currentGuide();
  return { n, from: day, to: day + n, perNight, total: perNight * n, short: [...by].filter(([p, cp]) => purseCp(p) < cp).map(([p]) => p.name),
    cursed: members().filter(a => curseOf(a)).map(a => a.name), guide: g && guideDebt(g, day + n) > 0 ? { name: guideName(g.key), days: guideDebt(g, day + n) } : null,
    sick: list.filter(x => diseasesOf(x.actor).length).map(x => x.actor.name), hurt: list.filter(x => wounded(x.actor)).map(x => x.actor.name) };
}

/** Todos los Dados de Golpe, en los cuartos que los devuelven. */
async function restoreHitDice(actor) {
  const ups = [...(actor.items ?? [])].filter(i => i.type === "class" && Number(i.system?.hd?.spent) > 0).map(i => ({ _id: i.id, "system.hd.spent": 0 }));
  if (ups.length) await actor.updateEmbeddedDocuments("Item", ups);
  return ups.length > 0;
}
/** Quita los efectos de la carta que ya no tocan (sin calendario, el reloj del mundo no los caduca). */
async function clearTreats(day = getDay()) {
  for (const a of members()) {
    const ids = [...(a.effects ?? [])].filter(e => { const d = e.flags?.[MODULE_ID]?.innUntil; return d != null && d < day; }).map(e => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

/** Pasa hasta `n` noches; se para antes si algo pide al DJ. @returns {Promise<{nights: number, stop: string|null, …}>} */
export function passNights(n, { ignoreWounds = false } = {}) { return exclusive(() => passImpl(Math.min(MAX_NIGHTS, Math.max(1, Math.round(Number(n) || 1))), { ignoreWounds })); }
async function passImpl(n, { ignoreWounds }) {
  needGM();
  const s = getState();
  if (!getStay()) throw new Error(T("Err.Closed"));
  if (s.phase !== PHASE.IDLE || s.dawnStep > 0) throw new Error(T("Err.Day"));
  if (!guests().length) throw new Error(T("Err.Nobody"));
  await resolvePendingSaves();
  const from = getDay(), moods = new Map(), rumors = [], tired = new Map(guests().map(g => [g.actor.id, Number(g.actor.system?.attributes?.exhaustion) || 0]));
  let nights = 0, spent = 0, stop = null, who = [];
  const paidBefore = guideDebt() === 0;
  while (nights < n && !stop) {
    const stay = getStay(), list = guests(stay), day = getDay();
    const short = await charge(list.map(g => [g.actor, nightCost(g)]), stay);
    if (short.length && !nights) throw new Error(T("Stop.money", { who: short.join(", ") }));
    if (short.length) { stop = "money"; who = short; break; }
    spent += nightTotal(stay);
    // Quien paga la comida come; quien no, se busca la vida en el bazar: en la ciudad nadie pasa hambre.
    for (const { actor } of list) if (actor.getFlag?.(MODULE_ID, "daysUnfed") || actor.getFlag?.(MODULE_ID, "malnourished")) await actor.update({ [`flags.${MODULE_ID}.daysUnfed`]: 0, [`flags.${MODULE_ID}.malnourished`]: false });
    const sick = await cityDiseases(list.map(g => g.actor));
    await restAtInn(list.map(g => g.actor));
    // Los cuartos con baño devuelven todos los Dados de Golpe y lavan el equipo.
    const best = list.filter(g => INNS[g.inn]?.rooms[g.room]?.hd).map(g => g.actor);
    for (const actor of best) await restoreHitDice(actor);
    await cleanGrime(best);
    for (const key of INN_KEYS) {
      const ids = list.filter(g => g.inn === key).map(g => g.actor.id);
      if (!ids.length) continue;
      for (const m of await innMood(ids, { cap: INNS[key].mood, calm: !!INNS[key].quiet, day })) moods.set(m.id, { name: m.name, before: moods.get(m.id)?.before ?? m.before, value: m.value });
      if (rumors.length < MAX_RUMORS) { const r = await hearRumor(key); if (r) rumors.push(r); }
    }
    nights++;
    await updateJourney({ stay: { nights: (stay.nights ?? 0) + 1, spent: (stay.spent ?? 0) + nightTotal(stay) } });
    const newDay = await turnDay(day);
    await clearTreats(newDay);
    if (sick) { stop = "sick"; who = list.filter(g => diseasesOf(g.actor).length).map(g => g.actor.name); }
    // Por las heridas y el guía solo se para si quedaban noches.
    else if (nights < n && !ignoreWounds && list.some(g => wounded(g.actor))) { stop = "wounds"; who = list.filter(g => wounded(g.actor)).map(g => g.actor.name); }
    else if (nights < n && paidBefore && guideDebt() > 0) { stop = "guide"; who = [guideName(currentGuide().key)]; }
    Hooks.callAll(`${MODULE_ID}.newDay`, newDay, { city: true, passing: nights < n && !stop });
  }
  const to = getDay();
  if (nights) await syncDeathCurse(to).catch(err => console.warn(`${MODULE_ID} | maldición`, err));
  const rested = [...tired].map(([id, before]) => { const a = game.actors.get(id), now = Number(a?.system?.attributes?.exhaustion) || 0; return before > now ? T("Rested", { name: a.name, before, now }) : null; }).filter(Boolean);
  const result = { nights, asked: n, from, to, spent, stop, who, moods: [...moods.values()], rumors, rested };
  await postCard(nightsCard(result), { flags: { kind: "inn" } });
  if (rumors.length) await postRumors(rumors);
  Hooks.callAll(`${MODULE_ID}.innNights`, result);
  return result;
}
function nightsCard(r) {
  const rows = [{ label: T("Row.Day"), value: `${r.from} → ${r.to}` }, { label: T("Row.Paid"), value: coins(r.spent) },
    ...(r.moods.length ? [{ label: T("Row.Mood"), value: r.moods.map(m => `${m.name} ${m.before} → ${m.value}`).join(", ") }] : []),
    ...(r.rested.length ? [{ label: T("Row.Rest"), value: r.rested.join(", ") }] : [])];
  return card({ icon: "fa-solid fa-bed", kind: "inn", tone: r.stop ? "bad" : "good", title: T(r.nights === 1 ? "OneNight" : "Nights", { n: r.nights }), subtitle: T("Port"), rows,
    body: r.stop ? `<p>${esc(T(`Stop.${r.stop}`, { who: r.who.join(", ") }))}</p>` : "", buttons: r.stop === "wounds" ? [{ action: "exp-inn-clinic", label: T("Clinic"), icon: "fa-solid fa-staff-snake" }] : [] });
}

/* -------------------------------------------- */
/*  Rumores                                     */
/* -------------------------------------------- */

/** Un rumor de esa posada que no hayan oído, o null. */
async function hearRumor(key) {
  const all = innBook(key).rumors, heard = readJourney().rumors?.[key] ?? [], left = all.map((_, i) => i).filter(i => !heard.includes(i));
  if (!left.length) return null;
  const roll = await new Roll(`1d${left.length}`).evaluate(), i = left[Math.min(left.length, Math.max(1, roll.total)) - 1];
  await updateJourney({ rumors: { [key]: [...heard, i] } });
  return { inn: key, i, ...all[i] };
}
/** Al DJ, con lo que hay de cierto. Cada uno con su botón para contarlo en la mesa. */
async function postRumors(list) {
  for (const r of list) await postCard(card({ icon: "fa-solid fa-ear-listen", kind: "inn", title: T("Rumor"), subtitle: innName(r.inn), body: `<p>${esc(r.text)}</p>${r.truth ? `<p class="exp-hint">${esc(r.truth)}</p>` : ""}`,
    buttons: [{ action: "exp-inn-tell", label: T("Tell"), icon: "fa-solid fa-bullhorn", data: { inn: r.inn, i: r.i } }] }), { gmOnly: true, flags: { kind: "innRumor" } });
}
/** Lo cuenta a todos, sin decir si es verdad. */
export async function tellRumor(inn, i) {
  needGM();
  const r = innBook(inn).rumors[Number(i)];
  if (r) await postCard(card({ icon: "fa-solid fa-ear-listen", kind: "inn", title: T("Rumor"), subtitle: innName(inn), body: `<blockquote class="exp-read">${esc(r.text)}</blockquote>` }), { flags: { kind: "inn" } });
}
export const forgetRumors = async () => { needGM(); await updateJourney({ rumors: Object.fromEntries(INN_KEYS.map(k => [k, []])) }); };

/* -------------------------------------------- */
/*  La carta                                    */
/* -------------------------------------------- */

const lineOf = (id) => innBook(String(id).split(":")[0]).menu.find(r => r.id === id) ?? null;
/** Por qué ese no puede pedir eso ahora, o "". */
export function orderBlocked(actor, line) {
  const f = line.fare, had = f?.special ? mealToday(actor.id) : null;
  if (had) return loc("Meal.Already", { name: actor.name, meal: had.name });
  if (f?.stones && getDay() - Number(actor.getFlag?.(MODULE_ID, "hotStones") ?? -99) < STONES_EVERY) return T("Err.Stones", { name: actor.name });
  return "";
}
/** Lo que hace un renglón de la carta, en una frase; "" si solo es para contarlo. */
export function fareText(fare) {
  if (!fare) return "";
  if (fare.drink) return T(fare.key === "cocktail" ? "Fare.cocktail.Does" : "DrinkDoes", { dc: drinkDC(fare) });
  return T(`Fare.${fare.key}.Does`);
}
export const drinkDC = (fare) => fare.drink + (isMeatgrinder() ? 2 : 0);

/** Pide algo para uno. Lo paga quien pague la cuenta. */
export const order = (actorId, lineId) => asGM("innOrder", { actorId, lineId });
async function orderImpl({ actorId, lineId }, from) {
  const stay = getStay(), actor = members().find(a => a.id === actorId), line = lineOf(lineId);
  if (!stay) throw new Error(T("Err.Closed"));
  if (!actor || !line) throw new Error(T("Err.Line"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const no = orderBlocked(actor, line);
  if (no) throw new Error(no);
  const short = await charge([[actor, line.cp]], stay);
  if (short.length) throw new Error(T("Stop.money", { who: short.join(", ") }));
  await updateJourney({ stay: { spent: (stay.spent ?? 0) + line.cp } });
  await serve(actor, line);
  return true;
}
async function effectFor(actor, name, img, secs, changes, text) {
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments("ActiveEffect", [{ name, img, origin: actor.uuid, disabled: false, duration: { seconds: secs }, description: `<p>${esc(text)}</p>`,
    ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { innUntil: getDay() + (secs > 43200 ? 1 : 0) } } }]);
}
async function serve(actor, line) {
  const f = line.fare, does = [], buttons = [];
  if (f?.carry) { await giveItem(actor, line, f); does.push(T("Packed", { name: actor.name })); }
  if (f?.special) await updateState({ camp: { meals: { [actor.id]: { id: f.id, day: getDay() } } } });
  if (f?.temp) { const n = await feel(actor, null, { temp: f.temp }); does.push(loc("Meal.Temp", { n })); }
  if (f && !f.carry && !f.temp) { const t = fareText(f); if (t) does.push(t); }
  if (f?.fx) await effectFor(actor, line.name, "icons/consumables/food/bowl-stew-brown.webp", f.fx.secs, f.fx.changes(), fareText(f));
  if (f?.mood) { const [m] = await innMood([actor.id], { cap: 1 }); if (m) does.push(T("Cheered", { name: actor.name })); }
  if (f?.stones) {
    const now = Number(actor.system?.attributes?.exhaustion) || 0;
    await actor.setFlag(MODULE_ID, "hotStones", getDay());
    if (now > restFloor(actor)) { await actor.update({ "system.attributes.exhaustion": now - 1 }); does.push(T("Rested", { name: actor.name, before: now, now: now - 1 })); }
    else does.push(T("NotTired"));
  }
  if (f?.key === "cocktail") {
    const i = Math.min(COCKTAIL.surprise.length, Math.max(1, (await new Roll(`1d${COCKTAIL.surprise.length}`).evaluate()).total)) - 1, text = T(`Surprise.${i}`);
    await effectFor(actor, line.name, "icons/consumables/drinks/alcohol-spirits-bottle-blue.webp", 3600, COCKTAIL.surprise[i](), text);
    does.push(text);
  }
  if (f?.drink) {
    does.push(`[[/save con ${drinkDC(f)}]]`);
    if (typeof globalThis.ArmasAmpliadas?.adjustIntoxication === "function") buttons.push({ action: "exp-inn-drunk", label: T("Drunk"), icon: "fa-solid fa-wine-glass", data: { actor: actor.id } });
  }
  await postCard(card({ icon: f?.drink ? "fa-solid fa-wine-glass" : f?.carry ? "fa-solid fa-bag-shopping" : "fa-solid fa-utensils", kind: "inn", tone: "good", title: line.name, subtitle: `${actor.name}, ${coins(line.cp)}`,
    body: does.map(t => `<p>${t.startsWith("[[") ? t : esc(t)}</p>`).join(""), buttons }), { flags: { kind: "inn" } });
}
/** Lo que se llevan en la mochila: el objeto enlazado en el diario o uno sencillo con ese nombre. */
async function giveItem(actor, line, f) {
  let data = null;
  if (line.uuid) try { const doc = await fromUuid(line.uuid); if (doc?.documentName === "Item") { data = doc.toObject(); delete data._id; } } catch { data = null; }
  const price = line.cp % 100 === 0 ? { value: line.cp / 100, denomination: "gp" } : line.cp % 10 === 0 ? { value: line.cp / 10, denomination: "sp" } : { value: line.cp, denomination: "cp" };
  const base = { name: f.carry === "rations" ? T("Fare.rations.Name") : line.name, system: { quantity: 1, weight: { value: f.weight ?? 0, units: "lb" }, price, description: { value: `<p>${esc(T("From", { inn: innName(line.inn) }))}</p>` } } };
  data ??= f.carry === "rations" ? { ...base, type: "consumable", img: "icons/consumables/grains/bread-loaf-boule-rustic-brown.webp", system: { ...base.system, identifier: "rations", type: { value: "food" }, properties: ["nutritious"] } }
    : f.carry === "food" ? { ...base, type: "consumable", img: "icons/consumables/nuts/nut-shelled-peanut-brown.webp", system: { ...base.system, type: { value: "food" }, properties: ["nutritious"] } }
    : ["dice", "card"].includes(f.carry) ? { ...base, type: "tool", img: f.carry === "dice" ? "icons/sundries/gaming/dice-runed-brown.webp" : "icons/sundries/gaming/playing-cards.webp", system: { ...base.system, type: { value: "game", baseItem: f.carry } } }
    : { ...base, type: "loot", img: f.carry === "drink" ? "icons/consumables/drinks/alcohol-jug-spirits-brown.webp" : "icons/commodities/materials/bowl-powder-grey.webp" };
  data.flags = { ...(data.flags ?? {}), [MODULE_ID]: { inn: line.inn } };
  // Lo mismo de antes se amontona.
  const same = [...(actor.items ?? [])].find(i => i.name === data.name && i.type === data.type && i.flags?.[MODULE_ID]?.inn);
  if (same) return same.update({ "system.quantity": (Number(same.system?.quantity) || 0) + 1 });
  return actor.createEmbeddedDocuments("Item", [data]);
}

export function initStay() {
  register("innRoom", roomImpl);
  register("innOrder", (p, from) => exclusive(() => orderImpl(p, from)));
  if (!BEFORE_DAY.includes(leaveInn)) BEFORE_DAY.push(leaveInn);
  Hooks.on(`${MODULE_ID}.newDay`, () => { if (isAuthority()) clearTreats().catch(err => console.warn(`${MODULE_ID} | posada`, err)); });
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _m, button) => {
    try {
      if (action === "exp-inn-tell" && game.user.isGM) await tellRumor(button.dataset.inn, button.dataset.i);
      else if (action === "exp-inn-clinic") game.modules.get("heridas-graves")?.api?.openClinic?.();
      else if (action === "exp-inn-drunk") {
        const actor = game.actors.get(button.dataset.actor);
        if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
        await globalThis.ArmasAmpliadas?.adjustIntoxication?.(actor, 1);
      }
    } catch (err) { ui.notifications?.error?.(err.message); }
  });
}
