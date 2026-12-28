/**
 * La estancia en las posadas de Puerto Nyanzaru (1.76.0): quién duerme dónde, la cuenta, las noches y lo que se pide.
 *
 * Va fuera del día de expedición: solo con el día en reposo. Cada noche cobra, da el descanso largo, hace tirar a los
 * enfermos y pasa la fecha con `turnDay`, igual que un amanecer. Ni reserva, ni encuentros, ni refugio, ni guardias.
 * La carta se puede pedir también sin alojarse, con el grupo en la ciudad. Lo que cada cosa hace, en `data/inns.mjs`.
 * Se guarda en `journey.stay`: `{ since, nights, spent, payer, guests: { id: { inn, room, board } }, log }`, en cobre.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { managedMessage } from "./compat.mjs";
import { HOUR, INNS, INN_KEYS, MAX_NIGHTS, MAX_RUMORS, NIGHT_TALES, PORT_KEY, PORT_SCENE, PRICE_STEPS, SPA_MAX, STABLE_KEYS, STONES_EVERY, changesOf, drinkBase, fareByKey, proofOf, upOf } from "./data/inns.mjs";
import { USE_ID, giveInnItem } from "./inn-items.mjs";
import { BEFORE_DAY, innAfter, innBefore, restAtInn, turnDay } from "./day.mjs";
import { writeCityPage } from "./diary.mjs";
import { drinkingOf, restHTML, restLines, restSnap } from "./rest-report.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { curseOf, syncDeathCurse } from "./days.mjs";
import { cityDiseases, diseasesOf, restFloor } from "./diseases.mjs";
import { payGold, purseCp } from "./feats.mjs";
import { cleanGrime } from "./gear-grime.mjs";
import { currentGuide, guideDebt, guideName } from "./guides.mjs";
import { innBook } from "./inn-journal.mjs";
import { hasPerk, visited } from "./inn-regulars.mjs";
import { ROUND_MAX } from "./data/inn-regulars.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { feel, mealToday, treatToday } from "./meals.mjs";
import { isAnimal, needsProfile } from "./needs.mjs";
import { resolvePendingSaves } from "./saves.mjs";
import { getSetting, isMeatgrinder, readRules, setSetting } from "./settings.mjs";
import { asGM, emit, isAuthority, register } from "./socket.mjs";
import { exclusive, getState, updateState } from "./state.mjs";
import { getDay, hexKey, members, party, partyOffset } from "./toa.mjs";
import { innMood } from "./temper.mjs";
import { dcOf, rivalOf } from "./city-scale.mjs";

/** Uno detrás de otro: dos jugadores que piden a la vez no se estorban, y nadie pide a mitad de una noche. */
let last = Promise.resolve();
export const queued = (fn) => { const run = last.then(fn, fn); last = run.catch(() => null); return run; };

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
/** ¿Es esa escena el mapa de la ciudad? Se reconoce por su nombre. */
export const isPortScene = (scene = globalThis.canvas?.scene) => !!scene && [scene.name, scene.navName].some(n => PORT_SCENE.test(n ?? ""));
/** ¿Pueden pedir en las posadas? Alojados, en el hexágono de la ciudad o con su mapa abierto (el que ve el DJ o el activo). */
export function inCity() {
  try { return !!getStay() || inPort() || isPortScene() || isPortScene(globalThis.game?.scenes?.active); } catch { return false; }
}
/** "in" si están alojados, "near" si podrían (en Puerto Nyanzaru y sin un día en marcha) o "". Para los botones. */
export function innState(s = getState()) {
  if (s.phase !== PHASE.IDLE || s.dawnStep > 0) return "";
  try { return getStay() ? "in" : inCity() ? "near" : ""; } catch { return ""; }
}
const firstRoom = (inn) => Object.keys(INNS[inn].rooms)[0];
/** A quien no come no se le apunta la comida de entrada. */
const eatsAtAll = (actor) => needsProfile(actor).food !== false;
/** Dónde duerme uno: lo elegido, o la cama del Lagarto (los animales, a la cuadra). `inn: ""` es que no se aloja. */
export function guestOf(actor, stay = getStay()) {
  const g = stay?.guests?.[actor.id];
  if (g && (g.inn === "" || g.inn === "stable" ? true : INNS[g.inn]?.rooms[g.room])) return { board: eatsAtAll(actor), ...g };
  return isAnimal(actor) ? { inn: "stable", room: STABLE_KEYS[0], board: true } : { inn: INN_KEYS[0], room: firstRoom(INN_KEYS[0]), board: eatsAtAll(actor) };
}
export const guests = (stay = getStay()) => members().map(a => ({ actor: a, ...guestOf(a, stay) })).filter(g => g.inn);

/** Por cuánto se multiplica la carta de una posada. El cuarto se cobra a lo del diario; su comida, como la carta. */
export const priceOfInn = (inn) => { const n = Number(getSetting("innPrices")?.[inn]); return PRICE_STEPS.includes(n) ? n : INNS[inn].price; };
export async function setInnPrice(inn, n) { needGM(); if (INNS[inn] && PRICE_STEPS.includes(Number(n))) await setSetting("innPrices", { ...(getSetting("innPrices") ?? {}), [inn]: Number(n) }); }
export function roomCost(inn, room, board) {
  const all = innBook(inn).rooms, r = room === "suite" && hasPerk("suite") && all.room.bed < all.suite.bed ? all.room : all[room];
  return r.bed + (board ? Math.ceil(Math.max(0, r.full - r.bed) * priceOfInn(inn)) : 0);
}
/** Lo que cuesta una noche de uno, en cobre. */
export function nightCost(g) {
  if (g.inn === "stable") { const s = innBook(INN_KEYS[0]).stables[g.room]; return s.stall + (g.board ? s.feed : 0); }
  return roomCost(g.inn, g.room, g.board);
}
/** Apunta en la cuenta. Guarda lo último: es para mirarlo, no para sumar. */
const LOG_MAX = 120;
async function toBill(entries, total) {
  const stay = getStay();
  if (stay) await updateJourney({ stay: { spent: (stay.spent ?? 0) + total, log: [...(stay.log ?? []), ...entries].slice(-LOG_MAX) } });
}
const carries = (actor, key) => [...(actor?.items ?? [])].some(i => i.flags?.[MODULE_ID]?.innFare === key);
/** Lo que paga uno por un renglón: con la jarra del Lagarto, la bebida servida allí va a mitad; con el parche de Kaya, un 10 % menos en su casa. */
export function lineCost(line, actor = null) {
  const full = Math.ceil(line.cp * priceOfInn(line.inn)), f = line.fare;
  if (!full || !actor) return full;
  // El trato de la casa: en el Lagarto, la primera copa del día no se cobra; en Kaya, el primer tratamiento, a mitad.
  if (line.inn === "lizard" && f?.slot === "drink" && !f.carry && line.cp <= ROUND_MAX && hasPerk("round") && !hadToday(actor, f)) return 0;
  if (line.inn === "kaya" && f?.slot === "spa" && !f.quick && !f.pack && hasPerk("care") && !spaToday(actor)) return Math.ceil(full * (carries(actor, "patch") ? 0.45 : 0.5));
  if (line.inn === "lizard" && f?.slot === "drink" && carries(actor, "tankard")) return Math.ceil(full / 2);
  if (line.inn === "kaya" && carries(actor, "patch")) return Math.ceil(full * 0.9);
  return full;
}
export const nightTotal = (stay = getStay()) => guests(stay).reduce((n, g) => n + nightCost(g), 0);
/** Quién paga: el fondo del grupo o cada uno lo suyo (los animales y quien no lleva bolsa, siempre el fondo). Sin alojarse, cada uno. */
export const payerOf = (actor, stay) => ((stay?.payer ?? "each") === "each" && actor.type === "character" ? actor : party());
/** Reparte una lista de `[actor, cobre]` entre quienes pagan. */
function bills(list, stay) {
  const by = new Map();
  for (const [actor, cp] of list) { const p = payerOf(actor, stay); if (p && cp) by.set(p, (by.get(p) ?? 0) + cp); }
  return by;
}
/** Lo que otras partes añaden a la página del diario de esos días: `(desde, hasta) => html`. */
export const CITY_PAGE = [];
/** Cobra todo o nada. Devuelve los nombres de quienes no llegan (vacío: cobrado). */
export async function charge(list, stay) {
  const by = bills(list, stay), short = [...by].filter(([p, cp]) => purseCp(p) < cp).map(([p]) => p.name);
  if (short.length) return short;
  for (const [p, cp] of by) await payGold(p, cp / 100);
  return [];
}
/** Lo que cobra alguien (una apuesta ganada): va a quien pagó. */
export async function earn(actor, cp, stay) {
  const p = payerOf(actor, stay);
  if (!p || !cp) return;
  const c = p.system?.currency ?? {}, more = { gp: Math.floor(cp / 100), sp: Math.floor((cp % 100) / 10), cp: cp % 10 };
  await p.update({ "system.currency": { ...c, ...Object.fromEntries(Object.entries(more).map(([k, n]) => [k, (Number(c[k]) || 0) + n])) } });
}
/** De dónde sale lo de uno, para enseñarlo: `{ name, cp }`. */
export function purseOf(actor, stay = getStay()) { const p = payerOf(actor, stay); return { name: p === actor ? "" : p?.name ?? "", cp: purseCp(p) }; }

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
  emit("innShow", {}, "all");
  return getStay();
}
/** Cierra la cuenta. */
export async function leaveInn() {
  const stay = getStay();
  if (!stay || !isAuthority()) return null;
  // Kaya les prepara comida para el camino, a quienes dormían en su casa y comen.
  const packed = stay.nights && hasPerk("packed") ? guests(stay).filter(g => g.inn === "kaya" && !isAnimal(g.actor)).reduce((n, g) => n + supperLb(g.actor), 0) : 0;
  await updateJourney({ stay: null });
  if (packed) await changeReserve({ food: packed });
  await postCard(card({ icon: "fa-solid fa-door-closed", kind: "inn", title: T("Bye"), subtitle: T("Port"),
    body: `<p>${esc(T(stay.nights === 1 ? "ByeOne" : "ByeBody", { n: stay.nights, total: coins(stay.spent) }))}</p>${packed ? `<p>${esc(T("Known.Packed", { n: packed }))}</p>` : ""}` }), { flags: { kind: "inn" } });
  return stay;
}
export async function setPayer(payer) { needGM(); if (getStay()) await updateJourney({ stay: { payer: payer === "each" ? "each" : "fund" } }); }

export const owns = (actor, from) => { const u = game.users?.get?.(from); return !from || u?.isGM || !!actor?.testUserPermission?.(u, "OWNER"); };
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

/** Libras que cena uno: nada si no come (forjados, no muertos), la mitad si le basta con la mitad. */
const supperLb = (actor) => { const p = needsProfile(actor); return p.food === false ? 0 : isAnimal(actor) ? FEED_LB : (Number(readRules().food) || 1) * (p.halfNeeds ? 0.5 : 1); };
const wounded = (actor) => [...(actor.effects ?? [])].some(e => e.flags?.["heridas-graves"]?.wound?.type === "grievous");

/** Nivel de ebriedad con el que se amanece con resaca (el `heavy` de Armería). */
const HANGOVER_AT = 3;
const FEED_LB = 10;
/** Quienes no pagan la comida, no han comido algo que llene y no tienen qué cenar en la reserva. No toca nada: lo dice. */
function hungryAt(list, day = getDay()) {
  const r = getReserve(), out = [];
  for (const g of list) {
    if (g.board || mealToday(g.actor.id, getState(), day)?.fills) continue;
    const key = isAnimal(g.actor) ? "feed" : "food", need = supperLb(g.actor);
    if (!need) continue;
    if (r[key] >= need) r[key] -= need; else out.push(g.actor);
  }
  return out;
}
/** Quien no paga la comida cena de la carta de hoy o de la reserva. Devuelve a quienes se acuestan sin cenar. */
async function supper(list) {
  const hungry = hungryAt(list), eats = list.filter(g => !g.board && !mealToday(g.actor.id)?.fills && !hungry.includes(g.actor)), sum = (animal) => eats.filter(g => isAnimal(g.actor) === animal).reduce((n, g) => n + supperLb(g.actor), 0);
  const feed = sum(true), food = sum(false);
  if (feed || food) await changeReserve({ feed: -feed, food: -food });
  return hungry;
}

/** Lo que pasará si se quedan `n` noches: para enseñarlo antes de confirmar. */
export function preview(n, stay = getStay()) {
  const day = getDay(), perNight = nightTotal(stay), list = guests(stay), by = bills(list.map(g => [g.actor, nightCost(g) * n]), stay), g = currentGuide();
  return { n, from: day, to: day + n, perNight, total: perNight * n, short: [...by].filter(([p, cp]) => purseCp(p) < cp).map(([p]) => p.name),
    cursed: members().filter(a => curseOf(a)).map(a => a.name), guide: g && guideDebt(g, day + n) > 0 ? { name: guideName(g.key), days: guideDebt(g, day + n) } : null,
    drunk: list.filter(x => (drinkingOf(x.actor)?.level ?? 0) >= HANGOVER_AT).map(x => x.actor.name), hungry: hungryAt(list, day).map(a => a.name),
    sick: list.filter(x => diseasesOf(x.actor).length).map(x => x.actor.name), hurt: list.filter(x => wounded(x.actor)).map(x => x.actor.name) };
}

/** Un descanso corto: a cada jugador se le abre el suyo, para que gaste los Dados de Golpe que quiera; el DJ, por quien no esté. */
export function shortRest() { needGM(); emit("innShort", {}, "all"); return shortHere(); }
async function shortHere() {
  const away = (a) => ![...(game.users ?? [])].some(u => u.active && !u.isGM && a.testUserPermission?.(u, "OWNER")), stay = getStay();
  const list = (stay ? guests(stay).map(g => g.actor) : members()).filter(a => !isAnimal(a) && (game.user.isGM ? away(a) : a.isOwner));
  for (const a of list) try { await a.shortRest?.({ dialog: true, advanceTime: false }); } catch { /* lo cerró */ }
  return list.length;
}

/** Todos los Dados de Golpe, en los cuartos que los devuelven. */
async function restoreHitDice(actor) {
  const ups = [...(actor.items ?? [])].filter(i => i.type === "class" && Number(i.system?.hd?.spent) > 0).map(i => ({ _id: i.id, "system.hd.spent": 0 }));
  if (ups.length) await actor.updateEmbeddedDocuments("Item", ups);
  return ups.length > 0;
}
/** Un Dado de Golpe gastado, de vuelta: el más grande que tenga. */
export async function healHitDie(actor) {
  const size = (i) => Number(String(i.system?.hd?.denomination ?? "").replace("d", "")) || 0;
  const [cls] = [...(actor.items ?? [])].filter(i => i.type === "class" && Number(i.system?.hd?.spent) > 0).sort((a, b) => size(b) - size(a));
  if (cls) await actor.updateEmbeddedDocuments("Item", [{ _id: cls.id, "system.hd.spent": Number(cls.system.hd.spent) - 1 }]);
  return !!cls;
}
/** Quita los efectos de la carta que ya no tocan (sin calendario, el reloj del mundo no los caduca). */
export async function clearTreats(day = getDay()) {
  for (const a of members()) {
    const ids = [...(a.effects ?? [])].filter(e => { const d = e.flags?.[MODULE_ID]?.innUntil; return d != null && d < day; }).map(e => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

/** Pasa hasta `n` noches; se para antes si algo pide al DJ. @returns {Promise<{nights: number, stop: string|null, …}>} */
export function passNights(n, { ignoreWounds = false } = {}) { return exclusive(() => queued(() => passImpl(Math.min(MAX_NIGHTS, Math.max(1, Math.round(Number(n) || 1))), { ignoreWounds }))); }
async function passImpl(n, { ignoreWounds }) {
  needGM();
  const s = getState();
  if (!getStay()) throw new Error(T("Err.Closed"));
  if (s.phase !== PHASE.IDLE || s.dawnStep > 0) throw new Error(T("Err.Day"));
  if (!guests().length) throw new Error(T("Err.Nobody"));
  await resolvePendingSaves();
  const from = getDay(), moods = new Map(), rumors = [], unfed = new Set(), slept = guests().map(g => g.actor), before = restSnap(slept);
  let nights = 0, spent = 0, stop = null, who = [];
  const paidBefore = guideDebt() === 0;
  while (nights < n && !stop) {
    const stay = getStay(), list = guests(stay), day = getDay();
    const short = await charge(list.map(g => [g.actor, nightCost(g)]), stay);
    if (short.length && !nights) throw new Error(T("Stop.money", { who: short.join(", ") }));
    if (short.length) { stop = "money"; who = short; break; }
    spent += nightTotal(stay);
    // Quien paga la comida, come; quien no, de la carta o de la reserva. Sin cenar, el descanso no quita cansancio (regla de 2014).
    const hungry = await supper(list), hadExh = new Map(hungry.map(a => [a, Number(a.system?.attributes?.exhaustion) || 0]));
    for (const a of hungry) unfed.add(a.name);
    for (const { actor } of list) if (!hungry.includes(actor) && (actor.getFlag?.(MODULE_ID, "daysUnfed") || actor.getFlag?.(MODULE_ID, "malnourished"))) await actor.update({ [`flags.${MODULE_ID}.daysUnfed`]: 0, [`flags.${MODULE_ID}.malnourished`]: false });
    await innBefore();
    const sick = await cityDiseases(list.map(g => g.actor));
    await restAtInn(list.map(g => g.actor));
    for (const [a, was] of hadExh) if ((Number(a.system?.attributes?.exhaustion) || 0) < was) await a.update({ "system.attributes.exhaustion": was });
    // Los cuartos con baño devuelven todos los Dados de Golpe y lavan el equipo.
    const best = list.filter(g => INNS[g.inn]?.rooms[g.room]?.hd).map(g => g.actor);
    for (const actor of best) await restoreHitDice(actor);
    await cleanGrime(best);
    await innAfter({ passing: nights + 1 < n });
    for (const key of INN_KEYS) {
      const ids = list.filter(g => g.inn === key).map(g => g.actor.id);
      if (!ids.length) continue;
      for (const m of await innMood(ids, { cap: INNS[key].mood, calm: !!INNS[key].quiet, day })) moods.set(m.id, { name: m.name, before: moods.get(m.id)?.before ?? m.before, value: m.value });
      // En la mesa del rincón se oye uno más.
      for (let i = 0; i < (key === "lizard" && hasPerk("rumor") ? 2 : 1); i++) if (rumors.length < MAX_RUMORS) { const r = await hearRumor(key); if (r) rumors.push(r); }
      await visited(key, day);
    }
    nights++;
    const bed = list.map(g => ({ day, inn: g.inn, who: g.actor.name, what: roomName(g), cp: nightCost(g) }));
    await updateJourney({ stay: { nights: (stay.nights ?? 0) + 1 } });
    await toBill(bed, bed.reduce((sum, x) => sum + x.cp, 0));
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
  const rested = restLines(before, slept);
  const houses = INN_KEYS.filter(k => guests().some(g => g.inn === k)), tales = [];
  for (const k of houses) tales.push([k, (await new Roll(`1d${NIGHT_TALES}`).evaluate()).total]);
  const result = { nights, asked: n, from, to, spent, stop, who, moods: [...moods.values()], rumors, rested, tales, unfed: [...unfed] };
  await postCard(nightsCard(result), { flags: { kind: "inn" } });
  await writeCityPage(from, to, `<p>${esc(T(nights === 1 ? "OneNight" : "Nights", { n: nights }))}. ${esc(T("Row.Paid"))}: ${esc(coins(spent))}.</p>${taleHTML(result)}${restHTML(rested)}${CITY_PAGE.map(f => f(from, to)).join("")}`).catch(err => console.warn(`${MODULE_ID} | diario`, err));
  if (rumors.length) await postRumors(rumors);
  Hooks.callAll(`${MODULE_ID}.innNights`, result);
  return result;
}
const taleHTML = (r) => r.tales.map(([k, i]) => `<blockquote class="exp-read">${esc(T(`Night.${k}.${Math.min(NIGHT_TALES, Math.max(1, i))}`))}</blockquote>`).join("");
function nightsCard(r) {
  const rows = [{ label: T("Row.Day"), value: `${r.from} → ${r.to}` }, { label: T("Row.Paid"), value: coins(r.spent) },
    ...(r.moods.length ? [{ label: T("Row.Mood"), value: r.moods.map(m => `${m.name} ${m.before} → ${m.value}`).join(", ") }] : []),
    ...(r.unfed.length ? [{ label: T("Row.Unfed"), value: r.unfed.join(", "), tone: "bad" }] : [])];
  return card({ icon: "fa-solid fa-bed", kind: "inn", tone: r.stop ? "bad" : "good", title: T(r.nights === 1 ? "OneNight" : "Nights", { n: r.nights }), subtitle: T("Port"), rows,
    body: taleHTML(r) + restHTML(r.rested) + (r.stop ? `<p>${esc(T(`Stop.${r.stop}`, { who: r.who.join(", ") }))}</p>` : ""), buttons: r.stop === "wounds" ? [{ action: "exp-inn-clinic", label: T("Clinic"), icon: "fa-solid fa-staff-snake" }] : [] });
}

/* -------------------------------------------- */
/*  Rumores                                     */
/* -------------------------------------------- */

/** Un rumor de esa posada que no hayan oído, o null. */
export async function hearRumor(key) {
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
  // Va a la libreta del grupo.
  if (r) Hooks.callAll(`${MODULE_ID}.rumorTold`, { text: r.text, where: innName(inn), src: `inn:${inn}:${Number(i)}` });
}
export const forgetRumors = async () => { needGM(); await updateJourney({ rumors: Object.fromEntries(INN_KEYS.map(k => [k, []])) }); };

/* -------------------------------------------- */
/*  La carta                                    */
/* -------------------------------------------- */

const lineOf = (id) => innBook(String(id).split(":")[0]).menu.find(r => r.id === id) ?? null;
/** La clase en la que cuenta: los tratamientos, cada uno la suya. */
const slotOf = (f) => (["spa", "contest"].includes(f?.slot) ? f.key : f?.slot);
/** Tratamientos que caben en un día: uno más si Kaya ya los conoce bien. */
export const spaMax = () => SPA_MAX + (hasPerk("spa") ? 1 : 0);
/** Cuántos tratamientos lleva hoy, de los que ocupan un rato. */
export const spaToday = (actor) => Object.keys(getState().camp?.treats?.[actor.id] ?? {}).filter(k => { const f = fareByKey(k); return f?.slot === "spa" && !f.quick && treatToday(actor.id, k); }).length;
/** De cada clase, solo la primera del día hace efecto. Lo que ya tomó de esa clase, o null. */
export function hadToday(actor, f) {
  if (!f || f.plain || ["goods", "gear", "bet"].includes(f.slot)) return null;
  const had = f.slot === "dish" ? mealToday(actor.id) : treatToday(actor.id, slotOf(f));
  return had?.plain ? null : had;
}
/** Por qué ese no puede pedir eso ahora, o "". Repetir un plato o una copa sí se puede: solo que ya no hace nada. */
export function orderBlocked(actor, line) {
  const f = line.fare, parts = (f?.pack ?? []).map(fareByKey);
  if (parts.some(p => hadToday(actor, p))) return T("Err.PackHad", { name: actor.name });
  if (f?.contest?.drinks && drinkingOf(actor)?.immune) return T("Err.Immune", { name: actor.name });
  if (f?.stones && getDay() - Number(actor.getFlag?.(MODULE_ID, "hotStones") ?? -99) < STONES_EVERY) return T("Err.Stones", { name: actor.name });
  if (["spa", "show", "contest"].includes(f?.slot) && hadToday(actor, f)) return T("Err.Again", { name: actor.name });
  if (f?.slot === "spa" && !f.quick && spaToday(actor) + (parts.length || 1) > spaMax()) return T(parts.length ? "Err.SpaPack" : "Err.SpaFull", { name: actor.name, n: parts.length || spaMax() });
  return "";
}
/** Lo que se avisa antes de pedir algo que hoy ya no le hará efecto, o "". */
export function orderNote(actor, line) {
  const f = line.fare, had = f && !f.carry ? hadToday(actor, f) : null;
  return had ? T("NoMore", { name: actor.name, had: had.name }) : "";
}
/** CD de una bebida: la de la carta, más lo fuerte que la sirva esa casa y la Picadora. La Sangre de Amn, 22 siempre. */
export const drinkDC = (fare, house = null) => drinkBase(fare, house) + (!fare.fixed && isMeatgrinder() ? 2 : 0);
/** Horas que dura en la mesa de esa posada (`inn` null: usado por el camino), y con pipa, el doble de tabaco. */
const hoursOf = (f, inn, actor = null) => (f.day ? 0 : (inn ? INNS[inn].hours : 1) * (f.slot === "smoke" && f.carry && carries(actor, "woodPipe") ? 2 : 1));
const tempOf = (f, inn) => `${f.temp}${inn && INNS[inn].temp ? ` + ${INNS[inn].temp}` : ""}`;
const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
/** Las frases de lo que hace, una por cosa. Salen de los números de `data/inns.mjs`: no hay otra copia. */
export function doesOf(f, inn = null, actor = null, house = inn) {
  if (!f) return [];
  if (f.pour) return [T("Does.jar", { n: f.carry.uses }), ...doesOf(fareByKey(f.pour), null, actor, house)];
  if (f.pack) return [T("Does.pack", { what: f.pack.map(k => T(`Fare.${k}.Name`)).join(", ") }), ...f.pack.flatMap(k => doesOf(fareByKey(k), inn, actor, house))];
  if (f.contest) return contestText(f, house);
  const h = hoursOf(f, f.carry ? null : inn, actor), time = h ? T(h === 1 ? "Does.hour" : "Does.hours", { n: h }) : T("Does.day"), out = [];
  const ups = (list) => list.map(([stat, n]) => T(stat === "speed" ? "Does.speed" : "Does.up", { n: signed(n), what: T(`Stat.${stat}`) })).join(", ");
  if (f.carry?.kind === "rations") out.push(T("Does.rations"));
  if (f.carry?.kind === "food") out.push(T("Does.food"));
  if (f.slot === "gear") out.push(T(`Does.${f.key}`));
  if (f.carry?.uses > 1 && !f.pour) out.push(T("Does.uses", { n: f.carry.uses }));
  if (f.fills) out.push(T("Does.fills"));
  if (f.temp) out.push(T("Does.temp", { n: tempOf(f, inn) }));
  if (f.up) out.push(T("Does.for", { what: ups(upOf(f, house)), time }));
  if (f.flip) out.push(T("Does.flip", { what: f.flip.map(ups).join(T("Does.or")), time }));
  if (f.adv) out.push(T(`Does.${f.adv}`, { time }));
  if (f.thirst) out.push(T("Does.thirst", { n: f.thirst }));
  if (f.cool) out.push(T("Does.cool", { n: f.cool }));
  if (f.warm) out.push(T("Does.warm"));
  if (f.mood) out.push(T("Does.mood"));
  if (f.together) out.push(T("Does.together"));
  if (f.cure) out.push(T("Does.cure"));
  if (f.sober) out.push(T("Does.sober", { n: f.sober }));
  if (f.clean) out.push(T("Does.clean"));
  if (f.hitDie) out.push(T("Does.hitDie", { n: f.hitDie }));
  if (f.bet) out.push(T("Does.bet", { n: f.bet }));
  if (f.stones) out.push(T("Does.stones", { n: STONES_EVERY }));
  if (f.drink) out.push(T(proofOf(f, house) > 1 ? "Does.drinkHard" : "Does.drink", { dc: drinkDC(f, house), n: proofOf(f, house) }));
  return out;
}
export const fareText = (f, inn = null, actor = null, house = inn) => doesOf(f, inn, actor, house).join(" ");
export const loreOf = (f) => (f ? T(`Fare.${f.pour ?? f.key}.Lore`) : "");

/** Pide algo para uno. Lo paga quien pague la cuenta (sin alojarse, cada uno lo suyo). */
export const order = (actorId, lineId) => asGM("innOrder", { actorId, lineId });
export const mustBeInCity = (from) => { if (!inCity() && !(game.users?.get?.(from)?.isGM ?? game.user.isGM)) throw new Error(T("Err.City")); if (getState().phase !== PHASE.IDLE) throw new Error(T("Err.Day")); };
async function orderImpl({ actorId, lineId }, from) {
  const actor = members().find(a => a.id === actorId), line = lineOf(lineId);
  if (!actor || !line) throw new Error(T("Err.Line"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  const no = orderBlocked(actor, line);
  if (no) throw new Error(no);
  await serveAll([actor], line);
  return true;
}
/** DJ: lo mismo para todos los personajes. Quien no pueda (un masaje repetido) se queda fuera. */
export function orderRound(lineId) {
  needGM();
  return queued(async () => {
    if (getState().phase !== PHASE.IDLE) throw new Error(T("Err.Day"));
    const line = lineOf(lineId), stay = getStay(), here = stay ? guests(stay).map(g => g.actor) : members();
    if (!line || line.fare?.contest) throw new Error(T("Err.Line"));
    const list = here.filter(a => a.type === "character" && !isAnimal(a) && !orderBlocked(a, line));
    if (!list.length) throw new Error(T("Err.Nobody"));
    await serveAll(list, line);
    return list.length;
  });
}
async function serveAll(list, line) {
  const stay = getStay(), bill = list.map(a => [a, lineCost(line, a)]), total = bill.reduce((n, [, cp]) => n + cp, 0), f = line.fare;
  const short = await charge(bill, stay);
  if (short.length) throw new Error(T("Stop.money", { who: short.join(", ") }));
  await toBill(bill.map(([a, cp]) => ({ day: getDay(), inn: line.inn, who: a.name, what: line.name, cp })), total);
  await visited(line.inn);
  if (f?.contest) return startContest(list[0], line, bill[0][1]);
  const notes = [];
  for (const actor of list) {
    if (f?.carry) { await giveInnItem(actor, line, f); notes.push([actor, [T("Packed")]]); }
    else notes.push([actor, f ? await enjoy(actor, f, { inn: line.inn, name: line.name, paid: lineCost(line, actor) }) : []]);
  }
  await postCard(fareCard({ name: line.name, fare: f, inn: line.inn, notes, sub: `${list.length > 1 ? T("Round") : list[0].name}, ${coins(total)}` }), { flags: fareFlags(f?.carry ? null : f, list, line.inn) });
}
const fareFlags = (f, list, house) => ({ kind: "inn", ...(f?.drink ? { innDrink: { dc: drinkDC(f, house), level: proofOf(f, house), actors: list.map(a => a.id), done: {} } } : {}) });
function fareCard({ name, fare: f, inn, house = inn, notes, sub }) {
  const said = notes.filter(([, x]) => x.length), one = notes.length === 1;
  return card({ icon: f?.img ? null : "fa-solid fa-utensils", img: f?.img ?? null, kind: "inn", tone: "good", title: name, subtitle: sub,
    body: (f ? `<p class="xi-lore">${esc(loreOf(f))}</p><p>${esc(fareText(f, inn, one ? notes[0][0] : null, house))}</p>` : "")
      + (said.length ? (one ? said[0][1].map(t => `<p><strong>${esc(t)}</strong></p>`).join("") : `<ul>${said.map(([a, x]) => `<li><strong>${esc(a.name)}:</strong> ${esc(x.join(" "))}</li>`).join("")}</ul>`) : ""),
    buttons: f?.drink && !f.carry ? [{ action: "exp-inn-drink", label: T("RollDrink", { dc: drinkDC(f, house) }), icon: "fa-solid fa-dice-d20" }] : [] });
}
/**
 * Alguien se come, se bebe o se hace eso (solo el DJ activo): apunta la clase, pone el efecto y devuelve lo que ha pasado.
 * `inn`: en la mesa de esa posada; sin ella, sacado de la mochila.
 */
async function enjoy(actor, f, { inn = null, house = inn, name = f.key, paid = 0 } = {}) {
  const had = hadToday(actor, f), out = [];
  if (f.pack) { for (const k of f.pack) out.push(...await enjoy(actor, fareByKey(k), { inn, house, name: T(`Fare.${k}.Name`) })); return out; }
  if (f.bet) {
    const n = (await new Roll("1d6").evaluate()).total, won = n >= 6 ? paid * f.bet : 0;
    if (won) await earn(actor, won, getStay());
    return [T(won ? "BetWon" : "BetLost", { n, won: coins(won) })];
  }
  if (had) return [T("NoMoreHere", { had: had.name })];
  if (f.slot === "dish") { if (!f.plain || !mealToday(actor.id)) await updateState({ camp: { meals: { [actor.id]: { id: f.id, day: getDay() } } } }); }
  else await updateState({ camp: { treats: { [actor.id]: { [slotOf(f)]: { id: f.id, day: getDay() } } } } });
  if (f.temp) { const n = await feel(actor, null, { temp: tempOf(f, inn) }); out.push(T("GotTemp", { n })); }
  let up = upOf(f, house);
  if (f.flip) {
    const i = Math.min(f.flip.length, Math.max(1, (await new Roll(`1d${f.flip.length}`).evaluate()).total)) - 1;
    up = f.flip[i];
    out.push(T("Flipped", { what: up.map(([stat, n]) => T(stat === "speed" ? "Does.speed" : "Does.up", { n: signed(n), what: T(`Stat.${stat}`) })).join(", ") }));
  }
  const changes = changesOf({ up, adv: f.adv });
  if (changes.length) await effectFor(actor, name, f, (hoursOf(f, inn, actor) || 24) * HOUR, changes, inn, house);
  if (f.mood) { const [m] = await innMood([actor.id], { cap: 1 }); if (m) out.push(T("Cheered", { before: m.before, now: m.value })); }
  if (f.together) {
    const others = members().filter(a => a.id !== actor.id && a.type === "character" && hadToday(a, f));
    if (others.length) out.push(T("Shared", { who: others.map(a => a.name).join(", ") }), ...(await innMood([actor, ...others].map(a => a.id), { cap: 1 })).map(m => T("CheeredWho", { name: m.name, before: m.before, now: m.value })));
  }
  if (f.cure && typeof globalThis.ArmasAmpliadas?.cureHangover === "function" && await globalThis.ArmasAmpliadas.cureHangover(actor)) out.push(T("CuredHangover"));
  if (f.sober && (drinkingOf(actor)?.level ?? 1) > 0 && typeof globalThis.ArmasAmpliadas?.adjustIntoxication === "function") { await globalThis.ArmasAmpliadas.adjustIntoxication(actor, -f.sober); out.push(T("Sobered")); }
  if (f.clean) out.push(T((await cleanGrime([actor])).length ? "Cleaned" : "WasClean"));
  if (f.hitDie) out.push(T((await healHitDie(actor)) ? "GotHitDie" : "NoHitDie"));
  if (f.stones) {
    const now = Number(actor.system?.attributes?.exhaustion) || 0;
    await actor.setFlag(MODULE_ID, "hotStones", getDay());
    if (now > restFloor(actor)) { await actor.update({ "system.attributes.exhaustion": now - 1 }); out.push(T("LessTired", { before: now, now: now - 1 })); }
    else out.push(T("NotTired"));
  }
  return out;
}
async function effectFor(actor, name, f, secs, changes, inn, house) {
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments("ActiveEffect", [{ name, img: f.img, origin: actor.uuid, disabled: false, duration: { seconds: secs }, description: `<p>${esc(fareText(f, inn, actor, house))}</p>`,
    ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { innUntil: getDay() } } }]);
}

/* -------------------------------------------- */
/*  Lo que se llevaron en la mochila            */
/* -------------------------------------------- */

/** Lo que es un objeto comprado en las posadas, si hace algo al usarlo; o null. */
export const fareOfItem = (item) => { const f = fareByKey(item?.flags?.[MODULE_ID]?.innFare); return f && !["goods", "gear"].includes(f.slot) ? f : null; };
async function useImpl({ actorId, key, name, inn }, from) {
  const actor = game.actors.get(actorId), f = fareByKey(key), house = INNS[inn] ? inn : null;
  if (!actor || !f) return false;
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const notes = [[actor, await enjoy(actor, f, { name, house })]];
  await postCard(fareCard({ name, fare: { ...f, carry: null }, inn: null, house, notes, sub: actor.name }), { flags: fareFlags(f, [actor], house) });
  return true;
}

/* -------------------------------------------- */
/*  La salvación de quien bebe                  */
/* -------------------------------------------- */

/** Tira por los suyos (el DJ, por quien no tenga a su jugador conectado) y el DJ lo apunta. */
async function rollDrink(message) {
  const d = message?.flags?.[MODULE_ID]?.innDrink;
  if (!d) return;
  const left = d.actors.filter(id => d.done?.[id] === undefined).map(id => game.actors.get(id)).filter(Boolean);
  const away = (a) => ![...(game.users ?? [])].some(u => u.active && !u.isGM && a.testUserPermission?.(u, "OWNER"));
  const list = game.user.isGM ? (left.some(away) ? left.filter(away) : left) : left.filter(a => a.isOwner);
  if (!list.length) return void ui.notifications?.info?.(T("NobodyLeft"));
  for (const actor of list) {
    // Al inmune al veneno no le hace nada; quien lo resiste tira con ventaja, como con las bebidas de Armería.
    const st = drinkingOf(actor);
    const rolls = st?.immune ? [{ total: 99 }] : await actor.rollSavingThrow({ ability: "con", target: d.dc, ...(st?.resist ? { advantage: true } : {}) }, { configure: false }, managedMessage()), total = rolls?.[0]?.total;
    if (Number.isFinite(total)) await asGM("innDrank", { messageId: message.id, actorId: actor.id, total });
  }
}
/** Lo que le hace una copa, según la salvación. Con Armería: ebriedad, costumbre y adicción. Con una versión anterior, solo la ebriedad. */
async function swallow(actor, dc, level, total) {
  const ok = total >= dc, AA = globalThis.ArmasAmpliadas;
  let r = null;
  if (typeof AA?.drink === "function") r = await AA.drink(actor, { dc, level, total });
  else if (!ok) r = await AA?.adjustIntoxication?.(actor, level);
  return { ok, r, said: ok ? T("DrinkOk", { name: actor.name }) : Number.isFinite(r?.level) ? T("DrinkBad", { name: actor.name, level: r.level }) : T("DrinkBadPlain", { name: actor.name }) };
}
async function drankImpl({ messageId, actorId, total }, from) {
  const message = game.messages.get(messageId), actor = game.actors.get(actorId), d = message?.flags?.[MODULE_ID]?.innDrink;
  if (!d || !actor || !d.actors.includes(actorId) || d.done?.[actorId] !== undefined) return false;
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const { ok, r, said } = await swallow(actor, d.dc, Number(d.level) || 1, Number(total));
  await message.update({ content: `${message.content}<p class="xi-drank${ok ? "" : " is-bad"}">${esc(said)}${r?.calmed ? ` ${esc(T("DrinkCalm"))}` : ""}</p>`, [`flags.${MODULE_ID}.innDrink.done.${actorId}`]: ok });
  return ok;
}

/* -------------------------------------------- */
/*  Retos: contra un rival o contra el público  */
/* -------------------------------------------- */

const skillsText = (list) => list.map(k => T(`Stat.${k}`)).join(T("Does.or"));
const roundsOf = (f, house) => f.contest.drinks.map(k => { const d = fareByKey(k); return { key: k, dc: drinkDC(d, house), level: proofOf(d, house) }; });
function contestText(f, house) {
  const c = f.contest, pays = (c.rivals ?? []).map(r => r[1]), most = Math.max(...pays), least = Math.min(...pays), once = T("Does.once");
  if (c.drinks) return [T("Does.drinkOff", { dcs: roundsOf(f, house).map(r => r.dc).join(", ") }), T("Does.pot", { least, most }), once];
  if (c.rivals) return [T("Does.duel", { skill: skillsText(c.skills) }), T("Does.pot", { least, most }), once];
  return [T("Does.crowd", { skill: skillsText(c.skills), dc: dcOf(c.dc), pay: c.pay }), once];
}
/** Sale el rival y se deja la tarjeta con su botón. La apuesta ya está pagada. */
async function startContest(actor, line, stake) {
  const f = line.fare, c = f.contest;
  await updateState({ camp: { treats: { [actor.id]: { [slotOf(f)]: { id: f.id, day: getDay() } } } } });
  const rival = c.rivals ? Math.min(c.rivals.length, Math.max(1, (await new Roll(`1d${c.rivals.length}`).evaluate()).total)) : 0;
  // `payer`: lo que se gane vuelve a quien pagó, aunque para entonces ya hayan dejado la posada.
  const d = { payer: getStay()?.payer ?? "each", actor: actor.id, key: f.key, inn: line.inn, name: line.name, stake, rival, round: 0, log: [], end: "" };
  await postCard(contestCard(d), { flags: { kind: "inn", innContest: d } });
}
function contestCard(d) {
  const f = fareByKey(d.key), c = f.contest, actor = game.actors.get(d.actor), next = c.drinks ? roundsOf(f, d.inn)[d.round] : null;
  const label = d.end ? "" : next ? T("ContestDrink", { what: T(`Fare.${next.key}.Name`), dc: next.dc }) : c.dc ? T("ContestCrowd", { skill: skillsText(c.skills), dc: dcOf(c.dc) }) : T("ContestRoll", { skill: skillsText(c.skills) });
  return card({ img: f.img, kind: "inn", tone: d.end === "lose" ? "bad" : "good", title: d.name, subtitle: `${actor?.name ?? ""}${d.stake ? `, ${coins(d.stake)}` : ""}`,
    body: `<p class="xi-lore">${esc(loreOf(f))}</p>${d.rival ? `<p>${esc(T(`Rival.${d.key}.${d.rival}`))}</p>` : ""}${d.log.map(t => `<p>${esc(t)}</p>`).join("")}`,
    buttons: d.end ? [] : [{ action: "exp-inn-contest", label, icon: "fa-solid fa-dice-d20" }] });
}
/** Tira el dueño del personaje, con su ventana de dnd5e, y el DJ lo resuelve. */
async function rollContest(message) {
  const d = message?.flags?.[MODULE_ID]?.innContest, actor = game.actors.get(d?.actor), c = fareByKey(d?.key)?.contest;
  if (!c || d.end || !actor) return;
  if (!game.user.isGM && !actor.isOwner) return void ui.notifications?.info?.(T("NobodyLeft"));
  let rolls;
  if (c.drinks) { const { dc } = roundsOf(fareByKey(d.key), d.inn)[d.round]; rolls = await actor.rollSavingThrow({ ability: "con", target: dc, ...(drinkingOf(actor)?.resist ? { advantage: true } : {}) }, { configure: true }, managedMessage()); }
  else {
    const mod = (k) => Number(actor.system?.skills?.[k]?.total) || 0, skill = [...c.skills].sort((a, b) => mod(b) - mod(a))[0];
    rolls = await actor.rollSkill({ skill, ...(c.dc ? { target: dcOf(c.dc) } : {}) }, { configure: true }, managedMessage());
  }
  const total = rolls?.[0]?.total;
  if (Number.isFinite(total)) await asGM("innContest", { messageId: message.id, round: d.round, total });
}
async function contestImpl({ messageId, round, total }, from) {
  const message = game.messages.get(messageId), was = message?.flags?.[MODULE_ID]?.innContest, actor = game.actors.get(was?.actor), f = fareByKey(was?.key);
  // `round`: dos clics seguidos son dos tiradas, pero solo cuenta la primera.
  if (!actor || !f?.contest || was.end || was.round !== round || !Number.isFinite(Number(total))) return false;
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const c = f.contest, d = { ...was, log: [...was.log], round: round + 1 }, [bonus, pays] = c.rivals?.[was.rival - 1] ?? [0, 0];
  const his = c.rivals ? (await new Roll(`1d20 + ${rivalOf(bonus)}`).evaluate()).total : 0;
  if (c.drinks) {
    const all = roundsOf(f, was.inn), { key, dc, level } = all[round], { ok, said } = await swallow(actor, dc, level, Number(total)), held = his >= dc;
    d.log.push(`${T(`Fare.${key}.Name`)} (${dc}): ${said} ${T(held ? "RivalHolds" : "RivalDrops", { n: his })}`);
    if (ok !== held) d.end = ok ? "win" : "lose"; else if (!ok || round + 1 >= all.length) d.end = "tie";
  } else if (c.rivals) { d.log.push(T("ContestTotals", { name: actor.name, mine: total, his })); d.end = total > his ? "win" : total < his ? "lose" : "tie"; }
  else { d.log.push(T("ContestTotal", { name: actor.name, mine: total })); d.end = total >= dcOf(c.dc) ? "win" : "lose"; }
  if (d.end) {
    const won = d.end === "tie" ? d.stake : d.end !== "win" ? 0 : c.pay ? (await new Roll(c.pay).evaluate()).total * 10 : d.stake * pays;
    if (won) await earn(actor, won, { payer: d.payer });
    d.log.push(T(`End.${d.key}.${d.end}`, { name: actor.name }), ...(won ? [T(d.end === "tie" ? "PotBack" : "PotWon", { won: coins(won) })] : []));
    if (d.end === "win" && c.mood) { const [m] = await innMood([actor.id], { cap: 1 }); if (m) d.log.push(T("Cheered", { before: m.before, now: m.value })); }
  }
  await message.update({ content: contestCard(d), [`flags.${MODULE_ID}.innContest`]: d });
  return d.end || true;
}

export function initStay() {
  register("innContest", (p, from) => queued(() => contestImpl(p, from)));
  register("innRoom", roomImpl);
  register("innOrder", (p, from) => queued(() => orderImpl(p, from)));
  register("innUse", (p, from) => queued(() => useImpl(p, from)));
  register("innShort", () => { shortHere(); });
  register("innDrank", (p, from) => queued(() => drankImpl(p, from)));
  // Lo de la mochila: el tabaco, las cartas o los dados no se gastan si hoy ya no harían nada. Una copa, sí: es su problema.
  // Solo con nuestra actividad: los dados y las cartas del compendio traen además su propia tirada.
  Hooks.on("dnd5e.preUseActivity", (activity) => {
    if (activity?.id !== USE_ID) return;
    const item = activity?.item, actor = item?.actor, f = fareOfItem(item), had = f && actor && !f.drink ? hadToday(actor, f) : null;
    if (!had) return;
    ui.notifications?.warn?.(T("NoMore", { name: actor.name, had: had.name }));
    return false;
  });
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    if (activity?.id !== USE_ID) return;
    const item = activity?.item, actor = item?.actor, f = fareOfItem(item);
    if (!f || !actor?.isOwner) return;
    asGM("innUse", { actorId: actor.id, key: f.key, name: item.name, inn: item.flags[MODULE_ID].inn }).catch(err => ui.notifications?.error?.(err.message));
  });
  if (!BEFORE_DAY.includes(leaveInn)) BEFORE_DAY.push(leaveInn);
  Hooks.on(`${MODULE_ID}.newDay`, () => { if (isAuthority()) clearTreats().catch(err => console.warn(`${MODULE_ID} | posada`, err)); });
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    try {
      if (action === "exp-inn-tell" && game.user.isGM) await tellRumor(button.dataset.inn, button.dataset.i);
      else if (action === "exp-inn-clinic") game.modules.get("heridas-graves")?.api?.openClinic?.();
      else if (action === "exp-inn-drink") await rollDrink(message);
      else if (action === "exp-inn-contest") await rollContest(message);
    } catch (err) { ui.notifications?.error?.(err.message); }
  });
}
