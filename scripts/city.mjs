/**
 * De día en Puerto Nyanzaru (1.84.0): trabajar, preguntar, pelear en el Coliseo, los templos y lo que pasa en la calle.
 *
 * Cada uno tiene unos ratos al día. Lo que se tira deja una tarjeta con su botón; la tira su dueño y la resuelve el DJ activo. El dinero
 * y la fila son los de las posadas (`queued`, `charge`, `earn`). Se guarda en `journey.city`: `{ used, asked, leads, event, sale, race }`,
 * cada cosa con su día (los favores, no). Las carreras, en `city-race.mjs`; las cifras, en `data/city.mjs`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { managedMessage } from "./compat.mjs";
import { ARENA_CP, ARENA_TIME, ASK, ASK_DC, ASK_MAX, ASK_TIME, BLESSINGS, BLESS_CP, BLESS_DAYS, BOLT_BY, BOUTS, DIVE_ACTS, DIVE_TIME, ERRANDS, ERRAND_STEPS, EVENTS, EVENT_CHANCE, EVENT_KEYS, EVENT_STEPS, FAVOR_MAX, JOBS, LEADS, LUCK, RELAX_TIME, RIVALS, SERVICES, WORK_TIME, wageOf } from "./data/city.mjs";
import { HOUR, INN_KEYS, changesOf } from "./data/inns.mjs";
import { buildShelterGearItem, pickCacheGear } from "./data/shelter-gear.mjs";
import { curseOf } from "./days.mjs";
import { cureDisease, diseasesOf, restFloor } from "./diseases.mjs";
import { heal, purseCp } from "./feats.mjs";
import { guideBargain } from "./guides.mjs";
import { innBook } from "./inn-journal.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { isAnimal, needsProfile } from "./needs.mjs";
import { drinkingOf } from "./rest-report.mjs";
import { getSetting, setSetting } from "./settings.mjs";
import { asGM, register } from "./socket.mjs";
import { getState } from "./state.mjs";
import { charge, coins, earn, getStay, healHitDie, hearRumor, innName, mustBeInCity, owns, payerOf, queued } from "./stay.mjs";
import { innMood } from "./temper.mjs";
import { getDay, members } from "./toa.mjs";

export const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
export const C = (key, data) => loc(`City.${key}`, data);
export const needGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };
export const cityOf = () => readJourney().city ?? {};
export const saveCity = (patch) => updateJourney({ city: patch });
/** Quienes pueden hacer algo en la ciudad. */
export const townsfolk = () => members().filter(a => a.type === "character" && !isAnimal(a));
export const memberById = (id) => townsfolk().find(a => a.id === id) ?? null;
const EXH = "system.attributes.exhaustion", exhOf = (a) => Number(a.system?.attributes?.exhaustion) || 0;

/* -------------------------------------------- */
/*  Lo que decide el DJ                         */
/* -------------------------------------------- */

const conf = () => { try { return getSetting("city") ?? {}; } catch { return {}; } };
export const cityConf = () => { const c = conf(); return { errands: ERRAND_STEPS.includes(Number(c.errands)) ? Number(c.errands) : ERRANDS, chance: EVENT_STEPS.includes(Number(c.chance)) ? Number(c.chance) : EVENT_CHANCE, shops: Array.isArray(c.shops) ? c.shops : [] }; };
export async function setCityConf(patch) { needGM(); await setSetting("city", { ...conf(), ...patch }); }

/* -------------------------------------------- */
/*  Los ratos del día                           */
/* -------------------------------------------- */

const usedBy = (actor, day = getDay()) => { const u = cityOf().used?.[actor.id]; return u?.day === day ? u : { day, n: 0, did: [] }; };
export const didToday = (actor, what) => usedBy(actor).did.includes(what);
export const timeLeft = (actor) => Math.max(0, cityConf().errands - usedBy(actor).n);
/** Con un solo rato al día, lo que pide dos cabe igual: es el día entero. */
export const timeOf = (n) => Math.min(n, cityConf().errands);
export async function spendTime(actor, n, what) { const u = usedBy(actor); await saveCity({ used: { [actor.id]: { day: u.day, n: u.n + timeOf(n), did: [...u.did, what] } } }); }
export function needTime(actor, n) { if (timeLeft(actor) < timeOf(n)) throw new Error(C("Err.Time", { name: actor.name })); }
/** Cobra o falla diciendo a quién no le llega. */
export async function pay(actor, cp) { const short = await charge([[actor, cp]], getStay()); if (short.length) throw new Error(loc("Inn.Stop.money", { who: short.join(", ") })); }
export const payMode = () => getStay()?.payer ?? "each";

/** Lo que se paga de menos hoy en las tiendas: el guía y lo que se hayan ganado en la calle. `text`, dicho entero. */
export function bargain(specialty = "") {
  const g = guideBargain(specialty), s = cityOf().sale, street = s?.day === getDay() ? Number(s.pct) || 0 : 0;
  return street ? { pct: g.pct + street, label: [g.label, C("Sale.Label")].filter(Boolean).join(", "), text: [g.pct ? C("Sale.Guide", { name: g.label, n: g.pct }) : "", C("Sale.Text", { n: street })].filter(Boolean).join(" ") } : g;
}

/* -------------------------------------------- */
/*  Tirar                                       */
/* -------------------------------------------- */

const modOf = (actor, k) => Number(actor.system?.skills?.[k]?.total) || 0;
export const bestSkill = (actor, skills) => [...skills].sort((a, b) => modOf(actor, b) - modOf(actor, a))[0];
export const skillsText = (list) => list.map(k => loc(`Inn.Stat.${k}`)).join(loc("Inn.Does.or"));
/** La tirada de su hoja, con su ventana; el total, o null si la cierra. */
export async function rollFor(actor, { skills, save }, dc = 0, advantage = false) {
  const more = { ...(dc ? { target: dc } : {}), ...(advantage ? { advantage: true } : {}) };
  const rolls = save ? await actor.rollSavingThrow({ ability: save, ...more }, { configure: true }, managedMessage()) : await actor.rollSkill({ skill: bestSkill(actor, skills), ...more }, { configure: true }, managedMessage());
  const total = rolls?.[0]?.total;
  return Number.isFinite(total) ? total : null;
}
export const evaluate = async (formula) => (await new Roll(String(formula)).evaluate()).total;
const oneOf = async (list) => list[Math.min(list.length, Math.max(1, await evaluate(`1d${list.length}`))) - 1];
export const mayRoll = (actor) => { if (game.user.isGM || actor?.isOwner) return true; ui.notifications?.info?.(loc("Inn.NobodyLeft")); return false; };

/* -------------------------------------------- */
/*  Salir a hacer algo                          */
/* -------------------------------------------- */

/** Lo que ocupa y cuesta cada salida. */
export const OUTINGS = Object.freeze({
  work: { time: WORK_TIME, of: JOBS, cost: () => 0 }, ask: { time: ASK_TIME, of: ASK, cost: (k) => ASK[k].cp },
  arena: { time: ARENA_TIME, of: RIVALS, cost: () => ARENA_CP }, dive: { time: DIVE_TIME, of: DIVE_ACTS, cost: (k) => DIVE_ACTS[k].cp }, relax: { time: RELAX_TIME, of: { any: 1 }, cost: () => 0 }
});
/** Por qué ese no puede ahora, o "". */
export function outingBlocked(actor, kind, key = "") {
  const o = OUTINGS[kind];
  if (timeLeft(actor) < timeOf(o.time)) return C("Err.Time", { name: actor.name });
  if (kind === "arena" && didToday(actor, "arena")) return C("Err.Arena", { name: actor.name });
  if (kind === "arena" && (Number(actor.system?.attributes?.hp?.value) || 0) <= 1) return C("Err.Hurt", { name: actor.name });
  if (kind === "dive" && didToday(actor, key)) return C("Err.Dive", { name: actor.name });
  if (kind === "dive" && (DIVE_ACTS[key]?.needs ?? 0) > favors()) return C("Err.Favor");
  if (kind === "ask" && askedToday() >= ASK_MAX) return C("Err.Asked");
  return "";
}
/** Los favores que les deben los príncipes mendigos. */
export const favors = () => Math.max(0, Number(cityOf().favor) || 0);
const askedToday = () => { const a = cityOf().asked; return a?.day === getDay() ? a.n : 0; };

export const goOut = (actorId, kind, key = "any") => asGM("cityOut", { actorId, kind, key });
async function outImpl({ actorId, kind, key }, from) {
  const actor = memberById(actorId), o = OUTINGS[kind];
  if (!actor || !o || !Object.hasOwn(o.of, key)) throw new Error(C("Err.What"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  const no = outingBlocked(actor, kind, key);
  if (no) throw new Error(no);
  await pay(actor, o.cost(key));
  await spendTime(actor, o.time, kind === "dive" ? key : kind);
  if (kind === "relax") await relax(actor);
  else {
    const d = { kind, key, actor: actor.id, payer: payMode(), step: 0, won: 0, lost: 0, log: [], end: "" };
    if (kind === "dive" && !DIVE_ACTS[key].dc) await endDive(actor, d, 0);
    await postCard(outCard(d), { flags: { kind: "city", cityOut: d } });
  }
  await maybeEvent();
  return true;
}
/** Un día sin hacer nada: anima y devuelve un Dado de Golpe. */
async function relax(actor) {
  const [m] = await innMood([actor.id], { cap: 1, calm: true }), hd = await healHitDie(actor);
  const body = `<p>${esc(C(`Relax.${await evaluate("1d4")}`, { name: actor.name }))}</p>` + [m ? loc("Inn.Cheered", { before: m.before, now: m.value }) : "", hd ? loc("Inn.GotHitDie") : ""].filter(Boolean).map(t => `<p><strong>${esc(t)}</strong></p>`).join("");
  await postCard(card({ icon: "fa-solid fa-umbrella-beach", kind: "city", tone: "good", title: C("Relax.Name"), subtitle: actor.name, body }), { flags: { kind: "city" } });
}

const ICON = { dive: "fa-solid fa-dice", work: "fa-solid fa-hammer", ask: "fa-solid fa-comments", arena: "fa-solid fa-shield-halved" };
/** Con qué se tira ese paso y contra qué. */
const testOf = (d) => (d.kind === "work" ? { skills: JOBS[d.key] } : d.kind === "ask" ? { skills: ASK[d.key].skills, dc: ASK_DC } : d.kind === "dive" ? DIVE_ACTS[d.key] : BOUTS[d.step]);
const testText = (t) => (t.save ? C("SaveCon") : skillsText(t.skills));
function outCard(d) {
  const actor = game.actors.get(d.actor), t = d.end ? null : testOf(d), at = { work: "Job", ask: "Ask", arena: "Rival", dive: "Dive" }[d.kind];
  return card({ icon: ICON[d.kind], kind: "city", tone: d.end === "lose" ? "bad" : "good", title: C(`${at}.${d.key}.Name`), subtitle: `${actor?.name ?? ""}, ${C(`Kind.${d.kind}`)}`,
    body: `<p class="xi-lore">${esc(C(`${at}.${d.key}.Lore`))}</p>${d.log.map(x => `<p>${esc(x)}</p>`).join("")}`,
    buttons: t ? [{ action: "exp-city-roll", label: t.dc ? C("RollDC", { what: testText(t), dc: t.dc }) : C("Roll", { what: testText(t) }), icon: "fa-solid fa-dice-d20" }] : [] });
}
async function rollOut(message) {
  const d = message?.flags?.[MODULE_ID]?.cityOut, actor = game.actors.get(d?.actor);
  if (!d || d.end || !actor || !mayRoll(actor)) return;
  const t = testOf(d), total = await rollFor(actor, t, t.dc);
  if (total !== null) await asGM("cityRolled", { messageId: message.id, step: d.step, total });
}
async function rolledImpl({ messageId, step, total }, from) {
  const message = game.messages.get(messageId), was = message?.flags?.[MODULE_ID]?.cityOut, actor = game.actors.get(was?.actor), n = Number(total);
  // `step`: dos clics seguidos son dos tiradas, pero solo cuenta la primera.
  if (!actor || was.end || was.step !== step || !Number.isFinite(n)) return false;
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  const d = { ...was, log: [...was.log], step: step + 1 };
  await ({ work: endWork, ask: endAsk, arena: bout, dive: endDive })[d.kind](actor, d, n);
  await message.update({ content: outCard(d), [`flags.${MODULE_ID}.cityOut`]: d });
  return d.end || true;
}
async function endWork(actor, d, total) {
  const cp = wageOf(total);
  await earn(actor, cp, { payer: d.payer });
  d.end = total >= 10 ? "win" : "lose";
  d.log.push(C(`Job.${d.key}.${d.end === "win" ? "Good" : "Bad"}`, { name: actor.name }), C("Paid", { name: actor.name, n: total, total: coins(cp) }));
}
async function endAsk(actor, d, total) {
  d.end = total >= ASK_DC ? "win" : "lose";
  if (d.end === "win") {
    const r = await learn();
    if (r) await saveCity({ asked: { day: getDay(), n: askedToday() + 1 } });
    d.log.push(...(r ? [C("Heard", { name: actor.name }), `«${r.text}»`] : [C("NothingNew")]));
    return;
  }
  d.log.push(C(`Ask.${d.key}.Bad`, { name: actor.name }));
  const risk = ASK[d.key].risk;
  if (risk && total <= ASK_DC - 5) d.log.push(...await outcome(actor, { gp: `-${risk}` }, d.payer));
}
async function endDive(actor, d, total) {
  const a = DIVE_ACTS[d.key], ok = !a.dc || total >= a.dc, worse = !ok && a.worse && a.dc - total >= BOLT_BY;
  d.end = ok ? "win" : "lose";
  if (a.needs) await saveCity({ favor: Math.max(0, favors() - a.needs) });
  d.log.push(C(`Dive.${d.key}.${ok ? "Good" : worse ? "Worse" : "Bad"}`, { name: actor.name }), ...await outcome(actor, ok ? a.win : worse ? a.worse : a.lose, d.payer));
}
/** Un asalto contra el del Coliseo. A dos ganados (o perdidos) se acaba. */
async function bout(actor, d, mine) {
  const [bonus, prize, dmg] = RIVALS[d.key], his = await evaluate(`1d20 + ${bonus}`), ok = mine >= his;
  d[ok ? "won" : "lost"]++;
  d.log.push(`${C("Bout", { n: d.step, name: actor.name, mine, his })} ${ok ? C("BoutWon") : C("BoutLost", { n: await hurt(actor, dmg) })}`);
  if (d.won < 2 && d.lost < 2) return;
  d.end = d.won === 2 ? "win" : "lose";
  d.log.push(C(`Rival.${d.key}.${d.end === "win" ? "Win" : "Lose"}`, { name: actor.name }));
  if (d.end === "win") { await earn(actor, prize, { payer: d.payer }); d.log.push(loc("Inn.PotWon", { won: coins(prize) }), ...await cheer([actor])); }
}

/* -------------------------------------------- */
/*  Lo que se gana, se pierde o se oye          */
/* -------------------------------------------- */

/** Le hace daño, sin dejarlo nunca por debajo de 1. Devuelve cuánto. */
async function hurt(actor, formula) {
  const hp = Number(actor.system?.attributes?.hp?.value) || 0, n = Math.min(Math.max(0, hp - 1), await evaluate(formula));
  if (n) await actor.update({ "system.attributes.hp.value": hp - n });
  return n;
}
const cheer = async (list, calm = false) => (await innMood(list.map(a => a.id), { cap: 1, calm })).map(m => loc("Inn.CheeredWho", { name: m.name, before: m.before, now: m.value }));
/** Envenenado unas horas, con el estado del sistema. */
const poison = (actor, hours) => actor.createEmbeddedDocuments("ActiveEffect", [{ name: C("Smoke"), img: "icons/magic/air/fog-gas-smoke-dense-green.webp", origin: actor.uuid, disabled: false, statuses: ["poisoned"], duration: { seconds: hours * HOUR }, flags: { [MODULE_ID]: { innUntil: getDay() } } }]);
/** Un rumor de las posadas que nadie haya oído o, si no quedan, una pista de la casa. Lo que hay de cierto, al DJ. */
async function learn() {
  let r = null;
  for (const k of [...INN_KEYS].sort(() => Math.random() - 0.5)) if ((r = await hearRumor(k))) break;
  if (r) r = { text: r.text, truth: r.truth, from: innName(r.inn) };
  else {
    const had = cityOf().leads ?? [], left = Array.from({ length: LEADS }, (_, i) => i + 1).filter(i => !had.includes(i));
    if (!left.length) return null;
    const i = await oneOf(left);
    await saveCity({ leads: [...had, i] });
    r = { text: C(`Lead.${i}.Text`), truth: C(`Lead.${i}.Truth`), from: C("Title") };
  }
  await postCard(card({ icon: "fa-solid fa-user-secret", kind: "city", title: loc("Inn.Rumor"), subtitle: loc("Guides.OnlyGM"), body: `<p>${esc(r.text)}</p>${r.truth ? `<p class="exp-hint">${esc(r.truth)}</p>` : ""}` }), { gmOnly: true, flags: { kind: "cityTruth" } });
  return r;
}
/** Reparte lo de una opción (ver `EVENTS`) y lo cuenta en frases. */
export async function outcome(actor, o = {}, payer = payMode()) {
  const out = [], who = payerOf(actor, { payer });
  if (o.gp) {
    const cp = Math.round(await evaluate(o.gp)) * 100;
    if (cp > 0) { await earn(actor, cp, { payer }); out.push(C("Got", { name: actor.name, total: coins(cp) })); }
    else { const gone = Math.min(purseCp(who), -cp); if (gone) await charge([[actor, gone]], { payer }); out.push(gone ? C("Robbed", { name: actor.name, total: coins(gone) }) : C("Broke")); }
  }
  if (o.fund) { const cp = await evaluate(o.fund) * 100; await earn(actor, cp, { payer: "fund" }); out.push(C("GotFund", { total: coins(cp) })); }
  if (o.hp) { const n = await hurt(actor, o.hp); if (n) out.push(C("Hurt", { name: actor.name, n })); }
  if (o.mood) out.push(...await cheer([actor], !!o.calm));
  if (o.hd && await healHitDie(actor)) out.push(loc("Inn.GotHitDie"));
  if (o.poison && !drinkingOf(actor)?.immune && !needsProfile(actor).diseaseImmune) { const n = await evaluate(o.poison); await poison(actor, n); out.push(C("Dizzy", { name: actor.name, n })); }
  if (o.favor) { const n = Math.min(FAVOR_MAX, Math.max(0, favors() + o.favor)); if (n !== favors()) { await saveCity({ favor: n }); out.push(C(o.favor > 0 ? "FavorUp" : "FavorDown", { n })); } }
  if (o.market) { await saveCity({ market: { day: getDay() } }); Hooks.callAll(`${MODULE_ID}.cityMarket`); out.push(C("Market")); }
  if (o.sale) { const now = cityOf().sale; await saveCity({ sale: { day: getDay(), pct: Math.max(o.sale, now?.day === getDay() ? now.pct : 0) } }); out.push(C("Sale.Text", { n: o.sale })); }
  if (o.gear) { const it = buildShelterGearItem(pickCacheGear("basic")); await actor.createEmbeddedDocuments("Item", [it]); out.push(C("GotItem", { name: actor.name, what: it.name })); }
  if (o.rumor) { const r = await learn(); if (r) out.push(C("Heard", { name: actor.name }), `«${r.text}»`); }
  return out;
}

/* -------------------------------------------- */
/*  Templos                                     */
/* -------------------------------------------- */

/** Objetos malditos con los que está sintonizado (los de Armería llevan su marca; los demás, por el nombre). */
const cursedItems = (actor) => [...(actor.items ?? [])].filter(i => i.system?.attuned && (i.flags?.["armas-ampliadas"]?.cursed || /maldit|cursed/i.test(i.name ?? "")));
const untold = () => INN_KEYS.flatMap(inn => (readJourney().rumors?.[inn] ?? []).map(i => ({ inn, i, ...innBook(inn).rumors[i] }))).filter(r => r.text && r.truth);
/** Por qué no tiene sentido pagarlo, o "". El DJ puede encargarlo igual (algo que el módulo no ve). */
export function serviceBlocked(actor, key) {
  const hp = actor.system?.attributes?.hp ?? {};
  if (key === "heal") return (Number(hp.value) || 0) >= (Number(hp.effectiveMax ?? hp.max) || 0) ? C("Err.Healthy", { name: actor.name }) : "";
  if (key === "disease") return diseasesOf(actor).length ? "" : C("Err.NotSick", { name: actor.name });
  if (key === "curse") return cursedItems(actor).length ? "" : C(curseOf(actor) ? "Err.DeathCurse" : "Err.NoCurse", { name: actor.name });
  if (key === "greater") return exhOf(actor) > restFloor(actor) ? "" : C("Err.NotTired", { name: actor.name });
  return untold().length ? "" : C("Err.NoRumor");
}
export const serve = (actorId, key, disease = "") => asGM("cityServe", { actorId, key, disease });
async function serveImpl({ actorId, key, disease }, from) {
  const actor = members().find(a => a.id === actorId), s = SERVICES[key], gm = !from || !!game.users?.get?.(from)?.isGM;
  if (!actor || !s) throw new Error(C("Err.What"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  const no = serviceBlocked(actor, key);
  if (no && !(gm && ["curse", "greater"].includes(key))) throw new Error(no);
  const sick = key === "disease" ? (diseasesOf(actor).includes(disease) ? disease : diseasesOf(actor)[0]) : null;
  await pay(actor, s.cp);
  const out = [];
  if (key === "heal") out.push(C("Healed", { name: actor.name, n: await heal(actor, await evaluate(s.roll)) }));
  if (sick) { await cureDisease(actor, sick); out.push(C("Cured", { name: actor.name, what: loc(`Save.${sick}`) })); }
  if (key === "curse") {
    const list = cursedItems(actor);
    if (list.length) await actor.updateEmbeddedDocuments("Item", list.map(i => ({ _id: i.id, "system.attuned": false, "system.equipped": false })));
    out.push(list.length ? C("Uncursed", { name: actor.name, what: list.map(i => i.name).join(", ") }) : C("ByHand"));
  }
  if (key === "greater") {
    const now = exhOf(actor), ok = now > restFloor(actor);
    if (ok) await actor.update({ [EXH]: now - 1 });
    out.push(ok ? loc("Inn.LessTired", { before: now, now: now - 1 }) : C("ByHand"));
  }
  if (key === "truth") {
    out.push(C("TruthAsked"));
    await postCard(card({ icon: "fa-solid fa-eye", kind: "city", title: C("Service.truth.Name"), subtitle: loc("Guides.OnlyGM"), body: `<p>${esc(C("TruthPick"))}</p>`,
      buttons: untold().map(r => ({ action: "exp-city-truth", label: r.text.length > 70 ? `${r.text.slice(0, 68)}…` : r.text, icon: "fa-solid fa-eye", data: { inn: r.inn, i: r.i } })) }), { gmOnly: true, flags: { kind: "cityTruth" } });
  }
  await postCard(card({ icon: s.img, kind: "city", tone: "good", title: C(`Service.${key}.Name`), subtitle: `${actor.name}, ${coins(s.cp)}`, body: `<p class="xi-lore">${esc(C(`Service.${key}.Lore`))}</p>${out.map(t => `<p><strong>${esc(t)}</strong></p>`).join("")}` }), { flags: { kind: "city" } });
  return true;
}
/** El DJ elige qué rumor contestan los sacerdotes, y se dice delante de todos. */
async function answer(inn, i) {
  needGM();
  const r = innBook(inn).rumors[Number(i)];
  if (r) await postCard(card({ icon: "fa-solid fa-eye", kind: "city", title: C("Service.truth.Name"), body: `<p class="exp-hint">«${esc(r.text)}»</p>${readAloud(r.truth)}` }), { flags: { kind: "city" } });
}

export const blessedBy = (actor) => [...(actor?.effects ?? [])].find(e => e.flags?.[MODULE_ID]?.blessing) ?? null;
export const blessedToday = (actor) => Number(actor?.getFlag?.(MODULE_ID, "blessDay") ?? -1) === getDay();
export const bless = (actorId, god) => asGM("cityBless", { actorId, god });
async function blessImpl({ actorId, god }, from) {
  const actor = memberById(actorId), b = BLESSINGS[god];
  if (!actor || !b) throw new Error(C("Err.What"));
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  mustBeInCity(from);
  if (blessedToday(actor)) throw new Error(C("Err.Blessed", { name: actor.name }));
  await pay(actor, BLESS_CP);
  await actor.setFlag(MODULE_ID, "blessDay", getDay());
  const heads = !b.coin || (await evaluate("1d2")) === 2, old = blessedBy(actor);
  if (heads) {
    if (old) await actor.deleteEmbeddedDocuments("ActiveEffect", [old.id]);
    const changes = b.coin ? [{ key: LUCK.key, type: "add", value: LUCK.value, priority: null }] : changesOf({ up: b.up });
    let inSystem = false;
    try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
    await actor.createEmbeddedDocuments("ActiveEffect", [{ name: C(`God.${god}.Bless`), img: "icons/magic/holy/prayer-hands-glowing-yellow.webp", origin: actor.uuid, disabled: false, duration: { seconds: BLESS_DAYS * 24 * HOUR },
      description: `<p>${esc(blessText(god))}</p>`, ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { blessing: god, innUntil: getDay() + BLESS_DAYS - 1 } } }]);
  }
  await postCard(card({ icon: b.icon, kind: "city", tone: heads ? "good" : "", title: C(`God.${god}.Bless`), subtitle: `${actor.name}, ${coins(BLESS_CP)}`, body: `<p class="xi-lore">${esc(C(`God.${god}.Lore`))}</p><p><strong>${esc(heads ? blessText(god) : C("Tails"))}</strong></p>` }), { flags: { kind: "city" } });
  return heads;
}
/** Lo que da, escrito desde sus números. */
export const blessText = (god) => { const b = BLESSINGS[god], n = BLESS_DAYS; return b.coin ? C("BlessLuck", { n }) : C("BlessUp", { what: b.up.map(([k, v]) => loc("Inn.Does.up", { n: `+${v}`, what: loc(`Inn.Stat.${k}`) })).join(", "), n }); };

/* -------------------------------------------- */
/*  Lo que pasa en la calle                     */
/* -------------------------------------------- */

const fits = (key, sky) => { const w = EVENTS[key].sky; return !w || !sky || (w === "wet") === (sky !== "clear"); };
/** Los que pueden salir hoy: los que no han salido aún y pegan con el tiempo que hace. */
export function eventsLeft() {
  const seen = cityOf().seen ?? [], ok = EVENT_KEYS.filter(k => fits(k, getState().weather?.sky)), left = ok.filter(k => !seen.includes(k));
  return left.length ? left : ok;
}
/** A la primera salida del día, por si pasa algo. */
async function maybeEvent() {
  if (cityOf().event?.day === getDay()) return;
  const roll = await evaluate("1d100"), yes = roll <= cityConf().chance;
  await saveCity({ event: { day: getDay(), key: "" } });
  if (yes) await eventImpl(await oneOf(eventsLeft()));
}
/** El DJ: que pase algo ahora. */
export function callEvent(key = "") { needGM(); mustBeInCity(); return queued(async () => eventImpl(EVENTS[key] ? key : await oneOf(eventsLeft()))); }
async function eventImpl(key) {
  const seen = cityOf().seen ?? [], d = { key, end: "", log: [] };
  await saveCity({ event: { day: getDay(), key }, seen: [...(seen.length >= EVENT_KEYS.length - 1 ? [] : seen.filter(k => k !== key)), key] });
  await postCard(eventCard(d), { flags: { kind: "city", cityEvent: d } });
  await postCard(card({ icon: "fa-solid fa-user-secret", kind: "city", title: C(`Event.${key}.Name`), subtitle: loc("Guides.OnlyGM"), body: `<p>${esc(C(`Event.${key}.Note`))}</p>` }), { gmOnly: true, flags: { kind: "cityTruth" } });
  return key;
}
export const optionText = (key, k) => { const o = EVENTS[key].do[k], say = C(`Event.${key}.Do.${k}`); return o.skills ? C("OptRoll", { what: say, skill: skillsText(o.skills), dc: o.dc }) : o.cp ? C("OptPay", { what: say, total: coins(o.cp) }) : say; };
function eventCard(d) {
  const e = EVENTS[d.key];
  return card({ icon: e.icon, kind: "city", tone: d.end === "lose" ? "bad" : d.end ? "good" : "", title: C(`Event.${d.key}.Name`), subtitle: C("Title"), body: readAloud(C(`Event.${d.key}.Read`)) + d.log.map(t => `<p>${esc(t)}</p>`).join(""),
    buttons: d.end ? [] : Object.keys(e.do).map(k => ({ action: "exp-city-event", label: optionText(d.key, k), icon: e.do[k].skills ? "fa-solid fa-dice-d20" : "fa-solid fa-hand-point-right", data: { opt: k } })) });
}
/** Con quién responde este usuario: la ficha seleccionada, su personaje o el primero de los suyos. */
export function whoActs() {
  const mine = townsfolk().filter(a => game.user.isGM || a.isOwner), id = globalThis.canvas?.tokens?.controlled?.[0]?.actor?.id;
  return mine.find(a => a.id === id) ?? mine.find(a => a.id === game.user.character?.id) ?? mine[0] ?? null;
}
async function chooseOption(message, opt) {
  const d = message?.flags?.[MODULE_ID]?.cityEvent, o = EVENTS[d?.key]?.do[opt];
  if (!o || d.end) return;
  const actor = whoActs();
  if (!actor) return void ui.notifications?.info?.(loc("Inn.NoOwn"));
  const total = o.skills ? await rollFor(actor, o, o.dc) : 0;
  if (total !== null) await asGM("cityChose", { messageId: message.id, actorId: actor.id, opt, total });
}
async function choseImpl({ messageId, actorId, opt, total }, from) {
  const message = game.messages.get(messageId), was = message?.flags?.[MODULE_ID]?.cityEvent, actor = memberById(actorId), o = EVENTS[was?.key]?.do[opt], n = Number(total);
  if (!actor || !o || was.end || !Number.isFinite(n)) return false;
  if (!owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  if (o.cp) await pay(actor, o.cp);
  const ok = !o.skills || n >= o.dc, d = { ...was, end: ok ? "win" : "lose" };
  d.log = [`${actor.name}: ${C(`Event.${d.key}.Do.${opt}`)}${o.skills ? ` (${n})` : ""}.`, C(`Event.${d.key}.${ok ? "Win" : "Lose"}.${opt}`, { name: actor.name }), ...await outcome(actor, ok ? o.win : o.lose)];
  await message.update({ content: eventCard(d), [`flags.${MODULE_ID}.cityEvent`]: d });
  return d.end;
}

export function initCity() {
  register("cityOut", (p, from) => queued(() => outImpl(p, from)));
  register("cityRolled", (p, from) => queued(() => rolledImpl(p, from)));
  register("cityServe", (p, from) => queued(() => serveImpl(p, from)));
  register("cityBless", (p, from) => queued(() => blessImpl(p, from)));
  register("cityChose", (p, from) => queued(() => choseImpl(p, from)));
  const say = (p) => p?.catch?.(err => ui.notifications?.error?.(err.message));
  Hooks.on(`${MODULE_ID}.cardAction`, (action, message, button) => {
    if (action === "exp-city-roll") return say(rollOut(message));
    if (action === "exp-city-event") return say(chooseOption(message, button?.dataset?.opt));
    if (action === "exp-city-truth") return say(answer(button?.dataset?.inn, button?.dataset?.i));
  });
}
