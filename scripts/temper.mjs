/**
 * Moral individual (1.61.0): cada personaje va de −5 a +5. Arriba del todo tiene lista su virtud, de un solo uso; abajo
 * del todo se quiebra y le puede saltar la falencia, que dura hasta el amanecer siguiente. Después, vuelta a 0.
 *
 * Se guarda en `journey.temper`: `chars[id]` (lo de cada uno) y `party` (lo que es de todos: el último quiebre, quién apretó
 * los dientes hoy, la última velada…). Solo escribe el DJ activo y en fila (`inLine`). La moral solo se mueve al amanecer
 * de un día de expedición (`settleTemper`), con lo que quedó apuntado; al momento solo pasan los quiebres, la virtud y
 * apretar los dientes. Nunca toca ataques, daño ni CA.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { DAY_CAP, DAY_DOWN, DAY_UP, DEATH, DEEP_TO, EASE_DAYS, FLAWS, FLAW_KEYS, HALF_AT, HALF_DC, HATES, HIGH, HOLD_DC, LIKES, LOW, NOTICE, PACES, PUSH_COST, QUIZ, RELIEFS, REST_DAYS, ROUTINE, STEADY_AT, STEADY_MIN, TALK_DC, TALK_SKILLS, UNWIND_DAYS, VIRTUES, VIRTUE_KEYS, VIGIL_REST_MAX } from "./data/temper.mjs";
import { card, postCard } from "./chat.mjs";
import { awardInspiration, inspirationCount, managedMessage } from "./compat.mjs";
import { secretRoll } from "./dice.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { moraleDie, temperOn, travellers } from "./morale.mjs";
import { WHEN, rollMode, rollWhen } from "./roll-modes.mjs";
import { getSetting, readRules } from "./settings.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { getState, log, updateState } from "./state.mjs";
import { getDay, members } from "./toa.mjs";

export { temperOn, travellers };
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const T = (k, d) => loc(`Temper.${k}`, d);
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

/** Falencias solo para interpretarlas: sin efectos ni límites automáticos. */
export const softFlaws = () => readRules().extras?.temperSoft === true;
const pace = () => { try { return PACES[getSetting("temperPace")] ?? 1; } catch { return 1; } };

/* -------------------------------------------- */
/*  Lo guardado                                 */
/* -------------------------------------------- */

const freshDay = () => ({ rolls: [], notes: [] });
const BLANK = Object.freeze({ value: 0, virtue: null, flaw: null, like: null, hate: null, support: null, relief: null, answers: {}, retake: false, ready: false, restUntil: 0, easeUntil: 0, unwindUntil: 0, edge: false, broken: null, revealed: false, calmed: 0, choice: null, last: null });

/** Lo de un personaje, con lo que falte por defecto. `known`: ya tiene virtud y falencia. */
export function temperOf(actorOrId, journey = readJourney()) {
  const id = typeof actorOrId === "string" ? actorOrId : actorOrId?.id;
  const c = { ...BLANK, today: freshDay(), ...(journey.temper?.chars?.[id] ?? {}) };
  return { ...c, id, answers: c.answers ?? {}, today: { ...freshDay(), ...(c.today ?? {}) }, known: !!(c.virtue && c.flaw) };
}
export const partyTemper = (journey = readJourney()) => ({ breakDay: -9, pushDay: -9, plan: null, fallen: false, lastVigil: null, vigilNext: 0, ...(journey.temper?.party ?? {}) });
const patchChars = (chars, party = null) => updateJourney({ temper: { chars, ...(party ? { party } : {}) } });
const patchChar = (id, patch, party = null) => patchChars({ [id]: patch }, party);

/** Una escritura detrás de otra: dos avisos a la vez no se pisan. No llamar a `inLine` desde dentro de otra. */
let chain = Promise.resolve();
const inLine = (fn) => { const run = chain.then(fn, fn); chain = run.catch(() => null); return run; };
/** Cuando no quede nada pendiente en la fila (los quiebres por una pifia van aparte de quien los provoca). */
export const temperIdle = () => chain;

const mine = (actor, from) => { const u = game.users.get(from); return !!actor && !!u && (u.isGM || actor.testUserPermission?.(u, "OWNER")); };
const traveller = (id) => travellers().find(a => a.id === id) ?? null;
/** El día en marcha: por la noche y hasta el amanecer sigue siendo el de hoy. */
const today = () => getDay();
/** ¿Sigue vigente un plazo de `span` días que acaba en `until`? Si el DJ hace retroceder el calendario, no se queda atascado. */
const within = (day, until, span) => day < until && until - day <= span + 1;

/* -------------------------------------------- */
/*  Lo que cambia mientras dura                 */
/* -------------------------------------------- */

/** La falencia que tiene ahora encima, o null. `rules`: solo si además tiene efectos (sin «falencias suaves»). */
export function activeFlaw(actor, { rules = true } = {}) {
  if (!actor?.id || !temperOn() || (rules && softFlaws())) return null;
  const c = temperOf(actor);
  return c.broken ? c.flaw : null;
}
export const hasFlaw = (actor, key) => activeFlaw(actor) === key;

/** Dado de la moral en las actividades: el de cada uno, o el del grupo si está apagada o no es un personaje. */
export function activityDie(actor) {
  if (!temperOn() || !traveller(actor?.id)) return moraleDie();
  const v = temperOf(actor).value;
  return v >= NOTICE ? "1d4" : v <= -NOTICE ? "-1d4" : null;
}
/** «Hijo de la selva»: su próxima actividad de hoy sale bien sin tirar. */
export const sureActivity = (actor, s = getState()) => !!(temperOn() && s.camp?.sure?.[actor?.id]);
/** «Incansable»: hoy no gana cansancio. */
export const tirelessToday = (actor) => temperOn() && Number(temperOf(actor).tireless) === today();
/** Desahogarse: una noche sí y tres no. */
/** Noches que faltan para otra velada (0: esta noche se puede). Sin moral de cada uno no hay espera. */
export function vigilRest(day = today()) {
  const next = Number(partyTemper().vigilNext) || 0;
  return temperOn() && within(day, next, VIGIL_REST_MAX) ? next - day : 0;
}
export const canUnwind = (actor) => temperOn() && !!traveller(actor?.id) && !within(today(), temperOf(actor).unwindUntil, UNWIND_DAYS);
const unwound = (s, id) => s.camp?.choices?.[id] === "unwind" && [undefined, null, "unwind"].includes(s.camp?.results?.[id]?.key);
/** Con «Testarudo», la actividad de la que no se mueve esta noche (la última que hizo), o null. */
export const stuckChoice = (actor) => (hasFlaw(actor, "stubborn") ? temperOf(actor).choice : null);

/* -------------------------------------------- */
/*  Aspecto                                     */
/* -------------------------------------------- */

export function temperLook(c) {
  if (c.broken) return { key: "broken", icon: FLAWS[c.flaw]?.icon ?? "fa-solid fa-heart-crack", tone: "coral", label: T("State.broken") };
  if (c.edge) return { key: "edge", icon: "fa-solid fa-heart-crack", tone: "coral", label: T("State.edge") };
  if (c.ready) return { key: "ready", icon: VIRTUES[c.virtue]?.icon ?? "fa-solid fa-star", tone: "jade", label: T("State.ready") };
  if (c.value >= NOTICE) return { key: "high", icon: "fa-solid fa-face-laugh-beam", tone: "jade", label: T("State.high") };
  if (c.value <= -NOTICE) return { key: "low", icon: "fa-solid fa-face-sad-tear", tone: "coral", label: T("State.low") };
  return { key: "calm", icon: c.value > 0 ? "fa-solid fa-face-smile" : c.value < 0 ? "fa-solid fa-face-frown-open" : "fa-solid fa-face-meh", tone: c.value < 0 ? "amber" : "", label: T(`State.${c.value > 0 ? "good" : c.value < 0 ? "uneasy" : "calm"}`) };
}

/* -------------------------------------------- */
/*  El día                                      */
/* -------------------------------------------- */

/** Lo que pasó hoy y puede gustarle o disgustarle a alguien. */
export function temperFacts(s, reasons, { rested = true } = {}) {
  const w = s.weather ?? {}, c = s.camp?.consumption ?? {}, has = (k) => reasons.includes(k), out = new Set(), moved = !s.inPlace && (s.hexes?.moved ?? 0) > 0;
  const yes = (k, on) => { if (on) out.add(k); };
  yes("fresh", has("fresh") || has("meals"));
  yes("tales", has("tales") || has("story") || s.camp?.vigil?.key === "tales");
  yes("cache", has("cache"));
  yes("dry", has("home") || s.camp?.shelter?.success === true || !!s.camp?.campWard?.tinyHut);
  yes("clear", w.sky === "clear");
  yes("newPlace", has("arrived") || (s.placesSeen ?? []).length > 0);
  yes("games", s.camp?.vigil?.done && ["dice", "music"].includes(s.camp.vigil.key));
  yes("storm", ["heavy", "storm"].includes(w.sky) && out.has("dry"));
  const got = [...Object.values(s.camp?.results ?? {}), ...Object.values(s.camp?.march ?? {})], fought = (s.encounters ?? []).some(e => e.hit && !e.avoided && e.countsAsEncounter !== false);
  yes("fight", fought);
  yes("herbs", got.some(r => r?.hamundHerbs?.length || r?.wildHerbalMed || r?.mpIngredient || r?.medicinalHerbs > 0 || (r?.key === "herbs" && r.success)));
  yes("still", !!s.inPlace);
  yes("swords", fought);
  yes("bugs", ["insects", "bloodSwarm", "antMarch", "locustStorm"].includes(w.event));
  yes("spent", has("spent"));
  yes("wet", has("soaked") || (["heavy", "storm"].includes(w.sky) && !out.has("dry")));
  yes("lost", has("lost"));
  yes("rations", has("thirst") || has("hunger") || !!c.halfFood?.length);
  yes("heat", ["hot", "scorching"].includes(w.temp));
  yes("rush", moved && s.plan?.pace === "fast");
  yes("wake", !rested || (s.encounters ?? []).some(e => e.slot === "night" && e.hit));
  return out;
}

/**
 * Cuánto se mueve uno en un día. `rolls`: `[{ nat, success }]`; `events`: `[{ key, n }]` de lo que destaca.
 * @returns {{value: number, reasons: {key: string, n: number}[]}}
 */
export function dayMove(value, { rolls = [], events = [], vigil = 0, unwind = false, extra = 0, still = false, floor = LOW, ceil = HIGH, speed = 1 } = {}) {
  const why = [];
  let v = value;
  const step = (n, key) => { const next = n > 0 ? (v >= ROUTINE ? v : Math.min(v + n, ROUTINE)) : v <= -ROUTINE ? v : Math.max(v + n, -ROUTINE); if (next !== v) { why.push({ key, n: next - v }); v = next; } };
  const plain = rolls.filter(r => r.nat !== 1 && r.nat !== 20), sum = plain.reduce((n, r) => n + (r.success ? (r.save ? 0 : 1) : -1), 0);
  if (sum) step(Math.sign(sum), sum > 0 ? "well" : "badly");
  if (vigil) step(vigil, "vigil");
  if (unwind) step(1, "unwind");
  // Un solo 20 y una sola pifia al día: quien tira más no se mueve más.
  const big = [...(rolls.some(r => r.nat === 20) ? [{ key: "nat20", n: 2 }] : []), ...(rolls.some(r => r.nat === 1) ? [{ key: "nat1", n: -2 }] : []), ...events];
  const raw = big.reduce((n, e) => n + e.n, 0);
  let move = clamp(Math.sign(raw) * Math.round(Math.abs(raw) * speed), -DAY_CAP, DAY_CAP);
  // Sin viajar no se pasa de lo rutinario: si no, bastaría con quedarse quietos.
  if (still && move > 0) move = Math.max(0, Math.min(move, ROUTINE - v));
  if (big.length) why.push(...big);
  v = clamp(v + move + extra, floor, ceil);
  return { value: clamp(v, LOW, HIGH), reasons: why };
}

/** ¿Puede quebrarse alguien ese día? Uno a la vez, y tras un quiebre, un día de respiro. */
const canBreakOn = (day, party, chars) => ![0, 1].includes(day - party.breakDay) && !chars.some(c => c.broken || c.edge);

/** Al amanecer: mueve la moral de todos con lo que pasó ese día. Devuelve lo que cambió, o null si está apagada. */
export function settleTemper(s, ctx = {}) { return temperOn() && isAuthority() ? inLine(() => settleImpl(s, ctx)) : Promise.resolve(null); }

async function settleImpl(s, { reasons = [], rested = true } = {}) {
  const day = today(), next = day + 1, j = readJourney(), party = partyTemper(j), list = travellers(), patch = {}, people = [], after = {};
  for (const a of members()) await clearBoons(a);
  const facts = temperFacts(s, reasons, { rested }), speed = pace(), eaten = s.camp?.consumption ?? {};
  const vigil = vigilResult(s);
  const still = !!s.inPlace || !(s.hexes?.moved > 0);
  const planned = party.plan === day && !still ? (s.nav?.success === false ? -1 : 1) : 0;
  const deaths = reasons.includes("death");
  let breaker = null, eased = false;
  const gloom = {};
  for (const a of list) if (hasFlaw(a, "defeatist") && dayRolls(s, temperOf(a, j)).some(r => !r.success)) {
    const others = list.filter(b => b.id !== a.id);
    if (others.length) { const b = others[Math.floor(Math.random() * others.length)]; gloom[b.id] = (gloom[b.id] ?? 0) - 1; }
  }
  for (const a of list) {
    const c = temperOf(a, j), before = c.value, out = unwound(s, a.id), p = { today: freshDay(), choice: out ? c.choice : s.camp?.choices?.[a.id] ?? c.choice, ...(out ? { unwindUntil: day + UNWIND_DAYS + 1 } : {}) };
    patch[a.id] = p;
    after[a.id] = { ...c, ...p };
    if (c.broken) {
      // Una noche que le hizo bien se la quita aunque le quedara un día, y la próxima vez le costará menos.
      const how = out ? "unwind" : vigil && (vigil.key === "truths" || FLAWS[c.flaw]?.soothe === vigil.key) ? "vigil" : c.broken.until <= day ? "time" : null;
      if (how) Object.assign(p, healed(c, day), how === "time" ? {} : { calmed: soothed(c) });
      people.push({ id: a.id, name: a.name, before, value: p.value ?? before, over: !!how, how, reasons: [] });
      Object.assign(after[a.id], p);
      continue;
    }
    // Llevaba el día al borde y no eligió su escena: salta ahora.
    if (c.edge) { breaker = a.id; eased = out; people.push({ id: a.id, name: a.name, before, value: before, reasons: [] }); continue; }
    const events = [
      ...DAY_UP.filter(k => reasons.includes(k)).map(key => ({ key, n: 1 })), ...DAY_DOWN.filter(k => reasons.includes(k)).map(key => ({ key, n: -1 })),
      ...(eaten.shortWater?.includes(a.id) ? [{ key: "thirst", n: -1 }] : []), ...(eaten.shortFood?.includes(a.id) ? [{ key: "hunger", n: -1 }] : []),
      ...((Number(a.system?.attributes?.exhaustion) || 0) >= 3 ? [{ key: "spent", n: -1 }] : []),
      ...(c.like && facts.has(c.like) ? [{ key: `like.${c.like}`, n: 1 }] : []), ...(c.hate && facts.has(c.hate) ? [{ key: `hate.${c.hate}`, n: -1 }] : []),
      ...c.today.notes.map(x => ({ ...x })), ...(planned ? [{ key: planned > 0 ? "planOk" : "planLost", n: planned }] : []), ...(gloom[a.id] ? [{ key: "gloom", n: gloom[a.id] }] : [])
    ];
    const r = dayMove(before, { rolls: dayRolls(s, c), events, vigil: vigil?.gain?.[a.id] ?? 0, unwind: out, extra: (deaths ? DEATH : 0) + (vigil?.key === "fallen" ? 2 : 0), still, speed,
      floor: within(day, c.easeUntil, EASE_DAYS) ? -ROUTINE : LOW, ceil: within(day, c.restUntil, REST_DAYS) ? HIGH - 1 : HIGH });
    if (deaths) r.reasons.push({ key: "death", n: DEATH });
    if (vigil?.key === "fallen") r.reasons.push({ key: "fallen", n: 2 });
    p.value = r.value; p.last = { day, before, reasons: r.reasons };
    if (r.value === HIGH && !c.ready) p.ready = true;
    Object.assign(after[a.id], p);
    people.push({ id: a.id, name: a.name, before, value: r.value, ready: !!p.ready, reasons: r.reasons });
  }
  // Los que llegaron al fondo: uno queda al borde; los demás esperan en −4.
  const cands = Object.values(after);
  for (const x of people) {
    if (x.value !== LOW || after[x.id].broken || after[x.id].edge) continue;
    if (!breaker && canBreakOn(next, party, cands)) { patch[x.id].edge = true; after[x.id].edge = true; x.edge = true; }
    else { patch[x.id].value = after[x.id].value = x.value = LOW + 1; }
  }
  await patchChars(patch, { fallen: deaths || (party.fallen && vigil?.key !== "fallen"), plan: vigil?.key === "plan" ? next : null, ...(vigil ? { lastVigil: { key: vigil.key, day }, ...(vigil.rest ? { vigilNext: day + vigil.rest } : {}) } : {}) });
  for (const x of people) if (x.over) await clearFlawEffect(game.actors.get(x.id));
  const out = { people, breaker, eased, vigil: vigil?.key ?? null };
  if (people.some(x => x.value !== x.before)) await log("morale", moveLine(people));
  return out;
}

/** Tras el amanecer (con el día nuevo ya puesto): el quiebre que toca y los avisos de quien llegó arriba o abajo. */
export async function temperMorning(result) {
  if (!result) return;
  if (result.breaker) await inLine(() => crackImpl(result.breaker, { eased: result.eased }));
  for (const x of result.people) {
    if (x.ready) await postReady(x.id);
    if (x.edge) await postEdge(x.id);
    if (["unwind", "vigil"].includes(x.how)) await postOver(x.id, x.how);
  }
}

/** «Ana 1 → 2, Bruno 0 → −2», solo quienes cambiaron. */
export const moveLine = (people = []) => people.filter(x => x.value !== x.before).map(x => T("Move", { name: x.name, before: signed(x.before), now: signed(x.value) })).join(", ");
/** Un motivo, en palabras. Los que ya tenía el ánimo del grupo usan su texto. */
export function reasonLabel({ key, n }) {
  const [what, id] = key.split(".");
  const label = id ? T(`${what === "like" ? "Like" : "Hate"}.${id}`) : ["well", "badly", "vigil", "nat20", "nat1", "support", "gloom", "push", "planOk", "planLost", "fallen", "gm", "calmed", "unwind"].includes(key) ? T(`Why.${key}`) : loc(`Morale.Reason.${key}`);
  return `${label} (${signed(n)})`;
}

const healed = (c, day, value = 0) => ({ broken: null, edge: false, value, easeUntil: day + EASE_DAYS + 1, last: null });
/** Las veces que lo han calmado, una más. */
const soothed = (c) => Math.min(STEADY_AT - STEADY_MIN, c.calmed + 1);

/**
 * Una noche en una posada, o algo que anima (un masaje, el teatro). En la ciudad la moral no se mueve sola: quien esté por
 * debajo de `cap` sube 1, una vez al día, y nunca pasa de ahí ni gana una virtud. `calm`: se pasa la falencia que lleve.
 * @returns {Promise<{id: string, name: string, before: number, value: number, over: boolean}[]>}
 */
export function innMood(ids, { cap = 0, calm = false, day = today() } = {}) {
  if (!temperOn() || !isAuthority()) return Promise.resolve([]);
  return inLine(async () => {
    const patch = {}, moved = [];
    for (const a of travellers().filter(x => ids.includes(x.id))) {
      const c = temperOf(a);
      if (c.broken) {
        if (!calm && c.broken.until > day) continue;
        patch[a.id] = { ...healed(c, day), innDay: day };
        moved.push({ id: a.id, name: a.name, before: c.value, value: 0, over: true });
        continue;
      }
      if (c.edge || c.innDay === day || c.value >= cap) continue;
      patch[a.id] = { value: c.value + 1, innDay: day };
      moved.push({ id: a.id, name: a.name, before: c.value, value: c.value + 1, over: false });
    }
    if (moved.length) await patchChars(patch);
    for (const x of moved) if (x.over) await clearFlawEffect(game.actors.get(x.id));
    return moved;
  });
}

/* -------------------------------------------- */
/*  Lo que se apunta durante el día             */
/* -------------------------------------------- */

export function noteRoll(actorId, roll) {
  if (!temperOn() || !isAuthority() || !traveller(actorId)) return Promise.resolve(null);
  const noted = roll.activity ? Promise.resolve(true) : inLine(() => patchChar(actorId, { today: { rolls: [...temperOf(actorId).today.rolls, { nat: roll.nat ?? null, success: !!roll.success, save: true }] } }));
  // Una pifia con la moral por los suelos: se quiebra ahí mismo. No se espera: sus dados tardan más que la respuesta al jugador.
  if (roll.nat === 1) inLine(async () => {
    const c = temperOf(actorId);
    if (c.value <= -NOTICE && !c.broken && !within(today(), c.easeUntil, EASE_DAYS) && canBreakOn(today(), partyTemper(), travellers().map(a => temperOf(a)).filter(x => x.id !== actorId))) await crackImpl(actorId, { fumble: true });
  }).catch(err => console.warn(`${MODULE_ID} | moral`, err));
  return noted;
}
/** Las actividades se leen del estado al amanecer (así cuentan los «Añadir» y las repeticiones); las salvaciones, de lo apuntado. */
const dayRolls = (s, c) => [...c.today.rolls, ...[s.camp?.march?.[c.id], s.camp?.results?.[c.id]].filter(r => r && r.total != null && !r.sure).map(r => ({ nat: r.nat ?? null, success: !!r.success }))];

/** Su apoyo cae a 0 PG: le pesa ese día (una vez). */
function noteSupportDown(fallenId) {
  return inLine(async () => {
    for (const a of travellers()) {
      const c = temperOf(a);
      if (c.support !== fallenId || c.today.notes.some(n => n.key === "support")) continue;
      await patchChar(a.id, { today: { notes: [...c.today.notes, { key: "support", n: -2 }] } });
    }
  });
}

/* -------------------------------------------- */
/*  Quebrarse                                   */
/* -------------------------------------------- */

const say = (k) => `<p class="xt-say">${esc(T("Quote", { t: k }))}</p>`;
const post = (actor, o, flags = {}) => postCard(card({ kind: "temper", ...o }), { speaker: ChatMessage.getSpeaker?.({ actor }) ?? null, flags: { kind: "temper", actorId: actor?.id, ...flags } });

/** La falencia que le toca (si nadie se la puso aún, una al azar que el DJ puede cambiar). */
const ownFlaw = (c) => c.flaw ?? FLAW_KEYS[Math.floor(Math.random() * FLAW_KEYS.length)];

async function putFlawEffect(actor, key) {
  await clearFlawEffect(actor);
  if (!actor?.createEmbeddedDocuments) return;
  const f = FLAWS[key], changes = softFlaws() ? [] : [...(f.roll ?? []).flatMap(t => rollMode(t, "dis")), ...(f.fear ? [rollWhen("save:all", "dis", WHEN.frightened)] : []), ...(f.rushed ? [rollWhen("grants.attack", "adv", "combat?.round === 1")] : [])];
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments("ActiveEffect", [{ name: T(`Flaw.${key}.Name`), img: f.img, description: `<p>${esc(T(`Flaw.${key}.Effect`))}</p><p>${esc(T("CalmIf"))}: ${esc(T(`Flaw.${key}.Calm`))}</p>`,
    ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { temperFlaw: key, temperSoft: softFlaws() } } }]);
}
async function clearFlawEffect(actor) {
  const ids = [...(actor?.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.temperFlaw).map(e => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

/**
 * Lo que una virtud deja puesto hasta el amanecer. «Ojo avizor»: un dado a la iniciativa. «Voz de mando»: una casilla de AC5E en la
 * ventana de cualquier tirada de d20; al usarla, AC5E borra el efecto (`usesCount=1`). Sin AC5E queda de recordatorio.
 */
const BOONS = {
  watchful: () => ({ key: "system.attributes.init.roll.bonus", type: "add", value: "+1d4", priority: null }),
  inspirer: () => ({ key: "flags.automated-conditions-5e.d20.bonus", type: "override", value: `bonus=1d6; optin; usesCount=1; name=${T("Virtue.inspirer.Name").replace(/[;=]/g, ",")}`, priority: null })
};
async function putBoon(actor, key) {
  if (!actor?.createEmbeddedDocuments) return;
  await clearBoons(actor, { key });
  const changes = [BOONS[key]()];
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  await actor.createEmbeddedDocuments("ActiveEffect", [{ name: T(`Virtue.${key}.Name`), img: VIRTUES[key].img, description: `<p>${esc(T(`Virtue.${key}.Effect`))}</p>`, ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { temperBoon: today(), temperBoonKey: key } } }]);
}
async function clearBoons(actor, { old = false, key = null } = {}) {
  const ids = [...(actor?.effects ?? [])].filter(e => { const f = e.flags?.[MODULE_ID], d = f?.temperBoon; return d != null && (!key || f.temperBoonKey === key) && (!old || d !== today() || !temperOn()); }).map(e => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

/** ¿Lleva el efecto que le toca (el de su falencia, con las reglas de ahora) y ninguno más? */
export function flawEffectOk(actor) {
  const c = temperOf(actor), on = [...(actor?.effects ?? [])].map(e => e.flags?.[MODULE_ID]).filter(f => f?.temperFlaw);
  if (!temperOn() || !c.broken) return !on.length;
  return on.length === 1 && on[0].temperFlaw === c.flaw && !!on[0].temperSoft === softFlaws();
}
/** El efecto de la falencia, solo en quien la tiene encima: tras volver a una copia, borrar o cambiar las reglas. */
export async function tidyFlawEffects() {
  for (const a of members()) await clearBoons(a, { old: true });
  for (const a of members()) if (!flawEffectOk(a)) { if (temperOn() && temperOf(a).broken) await putFlawEffect(a, temperOf(a).flaw); else await clearFlawEffect(a); }
}
/** Cuánto le queda a su falencia. */
export function untilText(c) {
  const left = (c.broken?.until ?? 0) - today();
  return left > 0 ? T("UntilN", { n: left + 1 }) : T("Until");
}

/** Lo que dice la tirada de quiebre. */
export const crackOutcome = (n, calmed = 0) => (n >= 20 ? "virtue" : n >= 19 ? "rise" : n >= Math.max(STEADY_MIN, STEADY_AT - calmed) ? "steady" : n >= HALF_AT ? "half" : n <= 1 ? "worst" : n <= DEEP_TO ? "deep" : "flaw");

async function crackImpl(actorId, { chosen = false, fumble = false, eased = false } = {}) {
  const actor = game.actors.get(actorId), c = temperOf(actorId);
  if (!actor || c.broken) return null;
  const day = today(), late = [PHASE.CAMP, PHASE.NIGHT].includes(getState().phase), roll = await secretRoll(chosen || eased ? "2d20kh" : "1d20", { theme: "danger", public: true });
  const n = roll.total, what = crackOutcome(n, c.calmed), others = travellers().filter(a => a.id !== actorId), party = { breakDay: day };
  const lead = T(chosen ? "Crack.Chosen" : eased ? "Crack.Eased" : fumble ? "Crack.Fumble" : "Crack.Alone", { name: actor.name, n });
  if (what === "virtue") {
    await patchChar(actorId, { edge: false, value: HIGH, ready: true }, party);
    await post(actor, { icon: "fa-solid fa-star", tone: "good", title: T("Crack.VirtueTitle", { name: actor.name }), body: `<p>${esc(lead)}</p><p>${esc(T("Crack.Virtue"))}</p>` });
    await postReady(actorId);
  } else if (what === "steady") {
    await patchChar(actorId, { ...healed(c, day) }, party);
    await post(actor, { icon: "fa-solid fa-hand-fist", tone: "good", title: T("Crack.SteadyTitle", { name: actor.name }), body: `<p>${esc(lead)}</p><p>${esc(T("Crack.Steady"))}</p>` });
  } else if (what === "rise") {
    // Se crece y tira del que peor va.
    const low = others.map(a => temperOf(a)).filter(o => !o.broken && !o.edge && o.value < ROUTINE).sort((a, b) => a.value - b.value)[0];
    await patchChars({ [actorId]: healed(c, day, ROUTINE), ...(low ? { [low.id]: { value: low.value + 1 } } : {}) }, party);
    await post(actor, { icon: "fa-solid fa-mountain-sun", tone: "good", title: T("Crack.RiseTitle", { name: actor.name }), body: `<p>${esc(lead)}</p><p>${esc(T("Crack.Rise"))}${low ? ` ${esc(T("Crack.RiseWith", { name: game.actors.get(low.id)?.name ?? "" }))}` : ""}</p>` });
  } else {
    const flaw = ownFlaw(c);
    await patchChar(actorId, { flaw, edge: false, revealed: true, value: Math.min(c.value, -NOTICE), broken: { since: day, until: (late ? day + 1 : day) + (what === "deep" ? 1 : 0), tried: false, talked: false, dc: what === "half" ? HALF_DC : HOLD_DC } }, party);
    if (what === "worst") await patchChars(Object.fromEntries(others.map(a => { const o = temperOf(a); return [a.id, o.broken ? {} : { value: Math.max(LOW + 1, o.value - 1) }]; })));
    await putFlawEffect(actor, flaw);
    // «Ausente» no hace guardias: suelta la que tuviera.
    if (flaw === "absent" && !softFlaws() && (getState().camp?.watches ?? []).some(w => (w ?? []).includes(actorId))) await updateState({ camp: { watches: getState().camp.watches.map(w => (w ?? []).filter(id => id !== actorId)) } });
    await postFlaw(actorId, lead, { worst: T("Crack.Worst"), deep: T("Crack.Deep"), half: T("Crack.Half", { dc: HALF_DC }) }[what] ?? "");
  }
  await log("morale", T(`Crack.Log.${what}`, { name: actor.name, n }));
  Hooks.callAll(`${MODULE_ID}.temper`, what, actorId);
  return { n, what };
}

async function postFlaw(actorId, lead = "", extra = "") {
  const actor = game.actors.get(actorId), c = temperOf(actorId), key = c.flaw, data = { actor: actorId };
  return post(actor, { icon: FLAWS[key].icon, tone: "bad", title: `${actor.name}: ${T(`Flaw.${key}.Name`)}`, subtitle: untilText(c),
    body: (lead ? `<p>${esc(lead)}</p>` : "") + say(T(`Flaw.${key}.Say`)) + `<p>${esc(softFlaws() ? T("Soft") : T(`Flaw.${key}.Effect`))}</p>${extra ? `<p>${esc(extra)}</p>` : ""}`
      + `<dl class="xt-facts">${[["Tempt", "Tempt"], ["CalmIf", "Calm"]].map(([label, k]) => `<div><dt>${esc(T(label))}</dt><dd>${esc(T(`Flaw.${key}.${k}`))}</dd></div>`).join("")}</dl>`,
    buttons: [{ action: "exp-temper-yield", label: T("Btn.Yield"), icon: "fa-solid fa-hand", data: { ...data, "owner-only": "" }, tooltip: T("Tip.Yield") }, { action: "exp-temper-hold", label: T("Btn.Hold", { dc: holdDC(c) }), icon: "fa-solid fa-hand-fist", data: { ...data, "owner-only": "" }, tooltip: T("Tip.Hold") },
      { action: "exp-temper-talk", label: T("Btn.Talk"), icon: "fa-solid fa-comment-dots", data, tooltip: T("Tip.Talk", { dc: TALK_DC }) },
      { action: "exp-temper-calm", label: T("Btn.Calm"), icon: "fa-solid fa-handshake-angle", gmOnly: true, data, tooltip: T("Tip.Calm") }] });
}
/** Lo que le cuesta aguantarse esta vez. */
export const holdDC = (c) => c.broken?.dc ?? HOLD_DC;
/** Se le pasó: por la velada, por desahogarse o porque alguien le habló. */
function postOver(actorId, how, o = {}) {
  const actor = game.actors.get(actorId), c = temperOf(actorId), name = actor?.name ?? "", need = Math.max(STEADY_MIN, STEADY_AT - c.calmed);
  return post(actor, { icon: "fa-solid fa-heart", tone: "good", title: T("End.Title", { name }), body: (how === "unwind" && c.relief ? say(T(`Relief.${c.relief}`)) : "") + `<p>${esc(T(`End.${how}`, { name, need, ...o }))}</p><p>${esc(T("End.Ease"))}</p>` });
}
async function postEdge(actorId) {
  const actor = game.actors.get(actorId);
  return post(actor, { icon: "fa-solid fa-heart-crack", tone: "bad", title: T("Edge.Title", { name: actor.name }), body: `<p>${esc(T("Edge.Body"))}</p>`,
    buttons: [{ action: "exp-temper-crack", label: T("Btn.Crack"), icon: "fa-solid fa-dice-d20", data: { actor: actorId, "owner-only": "" }, tooltip: T("Tip.Crack") }] });
}
async function postReady(actorId) {
  const actor = game.actors.get(actorId), c = temperOf(actorId), v = c.virtue;
  return post(actor, { icon: VIRTUES[v]?.icon ?? "fa-solid fa-star", tone: "good", title: v ? T("Ready.Title", { name: actor.name, virtue: T(`Virtue.${v}.Name`) }) : T("Ready.NoTest", { name: actor.name }),
    body: `<p>${esc(v ? T(`Virtue.${v}.Effect`) : T("Ready.TakeTest"))}</p>${v ? `<p>${esc(T("Ready.Keep"))}</p>` : ""}`,
    buttons: [v ? { action: "exp-temper-use", label: T("Btn.Use"), icon: "fa-solid fa-star", data: { actor: actorId, "owner-only": "" } } : { action: "exp-temper-quiz", label: T("Btn.Quiz"), icon: "fa-solid fa-comments", data: { actor: actorId, "owner-only": "" } }] });
}

/** Elige su escena (dos dados) o, si lo pide el DJ, se quiebra ya. */
export const crack = (actorId, { force = false } = {}) => asGM("temperCrack", { actorId, force }, 60000);
/** Cede a la tentación, la aguanta (salvación de Sabiduría) o lo calma un compañero. */
export const yieldFlaw = (actorId) => asGM("temperEnd", { actorId, how: "yield" });
export const calmFlaw = (actorId) => asGM("temperEnd", { actorId, how: "calm" });
export async function holdFlaw(actorId) {
  const actor = game.actors.get(actorId), c = temperOf(actorId);
  if (!c.broken) throw new Error(T("Err.NotBroken"));
  if (c.broken.tried) throw new Error(T("Err.Tried"));
  const rolls = await actor.rollSavingThrow({ ability: "wis", target: holdDC(c) }, { configure: true }, managedMessage({ data: { flavor: T("HoldFlavor", { dc: holdDC(c) }) } }));
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total);
  return Number.isFinite(total) ? asGM("temperEnd", { actorId, how: "hold", total }) : null;
}

/** Un compañero le habla. Su apoyo no necesita tirar; los demás, una prueba, y solo hay un intento por falencia. */
export async function talkFlaw(actorId, helperId, skill = "per") {
  const c = temperOf(actorId), helper = game.actors.get(helperId), name = game.actors.get(actorId)?.name ?? "";
  if (!c.broken) throw new Error(T("Err.NotBroken"));
  if (c.support === helperId) return asGM("temperTalk", { actorId, helperId });
  if (c.broken.talked) throw new Error(T("Err.Talked", { name }));
  const rolls = await helper.rollSkill({ skill: TALK_SKILLS.includes(skill) ? skill : "per", target: TALK_DC }, { configure: true }, managedMessage({ data: { flavor: T("TalkFlavor", { name, dc: TALK_DC }) } }));
  const total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total);
  return Number.isFinite(total) ? asGM("temperTalk", { actorId, helperId, total }) : null;
}
async function talkImpl({ actorId, helperId, total = 0 }) {
  const actor = game.actors.get(actorId), helper = traveller(helperId), c = temperOf(actorId), close = c.support === helperId;
  if (!c.broken) throw new Error(T("Err.NotBroken"));
  if (!helper || helperId === actorId) throw new Error(T("Err.NoHelper"));
  if (!close && c.broken.talked) throw new Error(T("Err.Talked", { name: actor.name }));
  if (!close && !(total >= TALK_DC)) {
    await patchChar(actorId, { broken: { talked: true } });
    await post(actor, { icon: FLAWS[c.flaw].icon, tone: "bad", title: T("End.TalkFail", { name: actor.name }), body: `<p>${esc(T("End.TalkFailBody", { helper: helper.name, total }))}</p>` });
    return false;
  }
  await patchChar(actorId, { ...healed(c, today()), calmed: soothed(c) });
  await clearFlawEffect(actor);
  await postOver(actorId, close ? "support" : "talk", { helper: helper.name, total });
  await log("morale", T("End.Log", { name: actor.name }));
  return true;
}

async function endImpl({ actorId, how, total = 0 }) {
  const actor = game.actors.get(actorId), c = temperOf(actorId), day = today();
  if (!c.broken) throw new Error(T("Err.NotBroken"));
  const name = actor.name;
  if (how === "hold") {
    if (c.broken.tried) throw new Error(T("Err.Tried"));
    if (total < holdDC(c)) {
      await patchChar(actorId, { broken: { until: c.broken.until + 1, tried: true } });
      await post(actor, { icon: FLAWS[c.flaw].icon, tone: "bad", title: T("End.HoldFail", { name }), body: `<p>${esc(T("End.HoldFailBody", { total }))}</p>` });
      return false;
    }
  }
  await patchChar(actorId, { ...healed(c, day), ...(how === "calm" ? { calmed: soothed(c) } : {}) });
  await clearFlawEffect(actor);
  const need = Math.max(STEADY_MIN, STEADY_AT - c.calmed - 1);
  await post(actor, { icon: "fa-solid fa-heart", tone: "good", title: T("End.Title", { name }), body: `<p>${esc(T(`End.${how}`, { name, total, need }))}</p><p>${esc(T("End.Ease"))}</p>` });
  await log("morale", T("End.Log", { name }));
  if (how === "yield" && inspirationCount(actor) <= 0) await awardInspiration(actor, { reason: T("YieldWhy"), activity: T(`Flaw.${c.flaw}.Name`).toLowerCase() });
  return true;
}

/* -------------------------------------------- */
/*  La virtud                                   */
/* -------------------------------------------- */

const hp = (a) => Number(a?.system?.attributes?.hp?.value) || 0;
const hpMax = (a) => Number(a?.system?.attributes?.hp?.effectiveMax ?? a?.system?.attributes?.hp?.max) || 0;
/** A quién puede ayudar con su virtud (vacío si no pide a nadie). */
export function virtueTargets(actorId) {
  const kind = VIRTUES[temperOf(actorId).virtue]?.target;
  if (!kind) return [];
  return members().filter(a => a.id !== actorId && (kind === "fallen" ? hp(a) <= 0 : true) && !a.statuses?.has?.("dead"));
}
/** Por qué no puede usarla ahora, o «». */
export function virtueBlocked(actorId) {
  const c = temperOf(actorId), v = VIRTUES[c.virtue];
  if (!c.virtue) return T("Ready.TakeTest");
  if (!c.ready) return T("Err.NotReady");
  if (v.down && hp(game.actors.get(actorId)) > 0) return T("Err.NotDown");
  if (v.phase && ![PHASE.TRAVEL, PHASE.CAMP].includes(getState().phase)) return T("Err.Phase");
  if (v.target && !virtueTargets(actorId).length) return T(`Err.${v.target}`);
  return "";
}
/** `note`: una línea más en su tarjeta (la tirada que cambió «Sangre fría»). */
export const useVirtue = (actorId, { targetId = null, note = "" } = {}) => asGM("temperVirtue", { actorId, targetId, note });

async function virtueImpl({ actorId, targetId = null, note = "" }) {
  const actor = game.actors.get(actorId), no = virtueBlocked(actorId), c = temperOf(actorId), key = c.virtue, day = today();
  if (no) throw new Error(no);
  const target = VIRTUES[key].target ? virtueTargets(actorId).find(a => a.id === targetId) : null;
  if (VIRTUES[key].target && !target) throw new Error(T("Err.Pick"));
  const patch = { [actorId]: { ready: false, value: Math.min(c.value, 0), restUntil: day + REST_DAYS + 1 } };
  if (key === "protector") await target.update({ "system.attributes.hp.value": 1 });
  else if (key === "caring") {
    await target.update({ "system.attributes.hp.value": Math.min(hpMax(target), hp(target) + Math.max(1, Math.floor(hpMax(target) / 2))) });
    await target.setFlag?.(MODULE_ID, "sureSave", true);
  } else if (key === "tireless") {
    const ex = Number(actor.system?.attributes?.exhaustion) || 0;
    if (ex > 0) await actor.update({ "system.attributes.exhaustion": ex - 1 });
    patch[actorId].tireless = day;
  } else if (key === "tracker") await updateState({ camp: { sure: { [actorId]: true } } });
  else if (key === "inspirer") for (const a of travellers().filter(x => x.id !== actorId)) { await putBoon(a, key); const o = temperOf(a); if (!o.broken && !o.edge) patch[a.id] = { value: Math.max(o.value, Math.min(HIGH - 1, o.value + 1)) }; }
  else if (key === "survivor") await actor.update({ "system.attributes.hp.value": 1 });
  // Arrebato: Midi-QOL cuenta la acción gastada (y avisa o no deja otra): se le devuelve.
  else if (key === "daring") { if (game.modules.get("midi-qol")?.active && actor.flags?.["midi-qol"]?.actions?.action) await actor.update({ "flags.midi-qol.actions.action": false }); }
  else if (key === "watchful") for (const a of travellers()) await putBoon(a, key);
  else if (key === "joker") for (const a of travellers()) {
    const o = temperOf(a);
    if (o.broken) { patch[a.id] = { ...(patch[a.id] ?? {}), ...healed(o, day) }; await clearFlawEffect(a); }
    else if (a.id !== actorId && !o.edge) patch[a.id] = { value: o.value < ROUTINE ? o.value + 1 : o.value };
    if (a.statuses?.has?.("frightened")) await a.toggleStatusEffect?.("frightened", { active: false });
  }
  await patchChars(patch);
  await post(actor, { icon: VIRTUES[key].icon, tone: "good", title: `${actor.name}: ${T(`Virtue.${key}.Name`)}`, subtitle: target?.name ?? "", body: say(T(`Virtue.${key}.Say`)) + `<p>${esc(T(`Virtue.${key}.Effect`))}</p>${note ? `<p><strong>${esc(note)}</strong></p>` : ""}` });
  await log("morale", T("Virtue.Log", { name: actor.name, virtue: T(`Virtue.${key}.Name`) }));
  Hooks.callAll(`${MODULE_ID}.temper`, "used", actorId);
  return true;
}

/* -------------------------------------------- */
/*  Apretar los dientes                         */
/* -------------------------------------------- */

/** Por qué no puede repetir una tirada fallada por 2 de moral, o «». Una vez al día en todo el grupo. */
export function pushBlocked(actor, day = today()) {
  if (!temperOn() || !traveller(actor?.id)) return T("Err.Off");
  const c = temperOf(actor);
  if (partyTemper().pushDay === day) return T("Err.Pushed");
  if (c.broken || c.edge || c.value - PUSH_COST < (within(day, c.easeUntil, EASE_DAYS) ? -ROUTINE : LOW + 1)) return T("Err.CantPay", { name: actor.name });
  return "";
}
/** Paga antes de repetir (así dos a la vez no lo hacen gratis). */
export const payPush = (actorId) => asGM("temperPush", { actorId });

/** Lo que deja la velada de anoche (vigil.mjs): `{ key, gain }` o null. */
function vigilResult(s) {
  const v = s.camp?.vigil;
  if (!v?.done) return null;
  const now = travellers().map(a => temperOf(a)), up = now.filter(c => !c.broken).map(c => c.value), low = Math.min(...up), even = low === Math.max(...up);
  // «Lo bueno del día» levanta a quien peor va; «Hablar claro», a los que están al límite.
  const more = (c) => v.winners?.includes(c.id) || (v.key === "praise" && !even && c.value === low) || (v.key === "truths" && c.value <= -NOTICE);
  return { key: v.key, rest: Number(v.rest) || 0, gain: Object.fromEntries(now.map(c => [c.id, more(c) ? 2 : 1])) };
}

/* -------------------------------------------- */
/*  El test y lo que toca el DJ                 */
/* -------------------------------------------- */

export const saveQuiz = (actorId, result) => asGM("temperQuiz", { actorId, result });
const pickOf = (keys, v) => (keys.includes(v) ? v : null);

async function quizImpl({ actorId, result: r }, from) {
  const actor = game.actors.get(actorId), gm = game.users.get(from)?.isGM, c = temperOf(actorId);
  if (!gm && c.known && !c.retake) throw new Error(T("Err.Done"));
  const virtue = pickOf(VIRTUE_KEYS, r?.virtue), flaw = pickOf(FLAW_KEYS, r?.flaw);
  if (!virtue || !flaw) throw new Error(T("Err.Pick"));
  // Una falencia nueva vuelve a ser secreta, salvo que la lleve encima ahora mismo.
  await patchChar(actorId, { virtue, flaw, like: pickOf(LIKES, r.like), hate: pickOf(HATES, r.hate), relief: pickOf(RELIEFS, r.relief), retake: false, support: travellers().some(a => a.id === r.support && a.id !== actorId) ? r.support : null, revealed: !!c.broken || (c.revealed && flaw === c.flaw),
    answers: Object.fromEntries(QUIZ.filter(q => q.picks?.includes(r.answers?.[q.id])).map(q => [q.id, r.answers[q.id]])) });
  if (!flawEffectOk(actor)) await tidyFlawEffects();
  // Con la falencia en secreto: solo la lee el DJ.
  await postCard(card({ icon: "fa-solid fa-comments", kind: "temper", title: T("Quiz.DoneTitle", { name: actor.name }), rows: [
    { label: T("Virtue.Label"), value: T(`Virtue.${virtue}.Name`) }, { label: T("Flaw.Label"), value: T(`Flaw.${flaw}.Name`) },
    { label: T("Like.Label"), value: r.like ? T(`Like.${r.like}`) : "—" }, { label: T("Hate.Label"), value: r.hate ? T(`Hate.${r.hate}`) : "—" }, { label: T("Relief.Label"), value: r.relief ? T(`Relief.${r.relief}`) : "—" }] }), { gmOnly: true, flags: { kind: "temper", actorId } });
  return true;
}

/** Lo que manda el DJ. Pasa por el DJ activo: con dos a la vez, también vale lo que haga el otro. */
const gmAsk = (op, p = {}) => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); return asGM("temperGM", { op, ...p }); };
/** Cambia lo que sea de uno (virtud, falencia, gustos, apoyo, valor). */
export const editTemper = (actorId, patch) => gmAsk("edit", { actorId, patch });
/** Sube o baja a uno (o a todos). A mano no hay esperas, pero nadie se quiebra solo por esto. */
export const nudgeTemper = (actorId, n) => gmAsk("nudge", { actorId, n });
/** «Moral alta»: le da la virtud ya. */
export const grantVirtue = (actorId) => gmAsk("grant", { actorId });
/** Olvida lo de uno (o todo): test, moral y lo que tuviera pendiente. */
export const resetTemper = (actorId = null) => gmAsk("reset", { actorId });
/** Deja que repitan el test quienes ya lo hicieron. Conservan lo que tienen hasta que lo guarden, y la moral no cambia. */
export const retakeTemper = (ids) => gmAsk("retake", { ids });
/** Vuelve a poner la tarjeta de su falencia, con la tentación a la vista. */
export const showFlaw = (actorId) => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); return temperOf(actorId).broken ? postFlaw(actorId) : null; };

const GM_OPS = {
  edit: ({ actorId, patch }) => patchChar(actorId, patch),
  async nudge({ actorId, n }) {
    const list = actorId ? [actorId] : travellers().map(a => a.id), rose = [];
    const chars = Object.fromEntries(list.map(id => { const c = temperOf(id), value = clamp(c.value + n, LOW, HIGH); const p = { value }; if (value === HIGH && !c.ready && n > 0) { p.ready = true; rose.push(id); } if (value === LOW && !c.broken) p.edge = true; else if (value > LOW) p.edge = false; return [id, p]; }));
    await patchChars(chars);
    for (const id of rose) await postReady(id);
    for (const id of list) if (chars[id].edge && !temperOf(id).broken && n < 0) await postEdge(id);
    return chars;
  },
  retake: ({ ids }) => patchChars(Object.fromEntries(ids.map(id => [id, { retake: true }]))),
  async grant({ actorId }) { await patchChar(actorId, { value: HIGH, ready: true, edge: false }); await postReady(actorId); return true; },
  async reset({ actorId = null }) {
    const ids = actorId ? [actorId] : Object.keys(readJourney().temper?.chars ?? {});
    for (const id of ids) await clearFlawEffect(game.actors.get(id));
    return patchChars(Object.fromEntries(ids.map(id => [id, { ...BLANK, answers: null, tireless: null, today: freshDay() }])), actorId ? null : { breakDay: -9, pushDay: -9, plan: null, fallen: false, lastVigil: null, vigilNext: 0 });
  }
};

/* -------------------------------------------- */
/*  Arranque                                    */
/* -------------------------------------------- */

export function initTemper() {
  const own = (id, from) => { const a = game.actors.get(id); if (!mine(a, from)) throw new Error(loc("Errors.notOwner")); return a; };
  register("temperQuiz", (p, from) => { own(p.actorId, from); return inLine(() => quizImpl(p, from)); });
  register("temperGM", (p, from) => { if (!game.users.get(from)?.isGM || !Object.hasOwn(GM_OPS, p.op)) throw new Error(loc("Errors.gmOnly")); return inLine(() => GM_OPS[p.op](p)); });
  register("temperCrack", (p, from) => {
    own(p.actorId, from);
    const gm = !!game.users.get(from)?.isGM;
    return inLine(() => { if (!temperOf(p.actorId).edge && !(gm && p.force)) throw new Error(T("Err.NotEdge")); return crackImpl(p.actorId, { chosen: !p.force }); });
  });
  register("temperEnd", (p, from) => { own(p.actorId, from); if (p.how === "calm" && !game.users.get(from)?.isGM) throw new Error(loc("Errors.gmOnly")); return inLine(() => endImpl(p)); });
  register("temperTalk", (p, from) => { own(p.helperId, from); return inLine(() => talkImpl(p)); });
  register("temperVirtue", (p, from) => { own(p.actorId, from); return inLine(() => virtueImpl(p)); });
  register("temperPush", (p, from) => { const a = own(p.actorId, from); return inLine(async () => { const no = pushBlocked(a); if (no) throw new Error(no); await patchChar(a.id, { value: temperOf(a).value - PUSH_COST }, { pushDay: today() }); await log("morale", T("PushLog", { name: a.name })); return true; }); });
  // Al cambiar las reglas (apagarla, falencias suaves), los efectos puestos se ponen al día.
  const RULES = ["rules", "preset"].map(k => `${MODULE_ID}.${k}`);
  for (const h of ["createSetting", "updateSetting", "deleteSetting"]) Hooks.on(h, (x) => { if (RULES.includes(x?.key) && isAuthority()) inLine(tidyFlawEffects).catch(err => console.warn(`${MODULE_ID} | moral`, err)); });
  // Su apoyo cae.
  Hooks.on("updateActor", (actor, changes) => {
    if (!isAuthority() || !temperOn() || foundry.utils.getProperty(changes ?? {}, "system.attributes.hp.value") !== 0 || !traveller(actor?.id)) return;
    noteSupportDown(actor.id).catch(err => console.warn(`${MODULE_ID} | moral`, err));
  });
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _message, button) => {
    const id = button?.dataset?.actor;
    try {
      if (action === "exp-temper-yield") await yieldFlaw(id);
      else if (action === "exp-temper-hold") await holdFlaw(id);
      else if (action === "exp-temper-calm") await calmFlaw(id);
      else if (action === "exp-temper-crack") await crack(id);
    } catch (err) { ui.notifications?.warn?.(err.message); }
  });
}
