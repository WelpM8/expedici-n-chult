/**
 * El guía de la expedición: contratarlo, pagarle, lo que aporta, su lealtad y su meta, lo que dice y, para el DJ, lo que
 * calla. El contrato va en `journey.guide` y el vínculo, en `journey.bonds` (guide-bond.mjs). Lo que hace cuando se le pide
 * un favor está en guide-favors.mjs, y sus ventanas, en apps/guide-view.mjs. Si tiene hoja en el mundo, orienta con ella; si
 * no, con la Supervivencia de sus datos.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { COAST, GUIDES, SAY } from "./data/guides.mjs";
import { ALL, cardOf } from "./data/tarot.mjs";
import { EVENT_TONE } from "./data/weather-events.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { expDialog } from "./ui.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { isAuthority } from "./socket.mjs";
import { getSetting, readRules } from "./settings.mjs";
import { getState, knownGround, log, updateState } from "./state.mjs";
import { getDay, hexKey, party, partyOffset } from "./toa.mjs";
import { GOAL_STEPS, GESTURES, LOYAL_AT, LOYALTY_MOVES, PATH_AT, TRUST, activeRanks, bondOf, bondsOn, daySigns, gestureOf, isLoyal, legacyKeys, loyaltyMax, loyaltyStart, loyaltyState, patchBond, rankOf, resetBonds, trustMove } from "./guide-bond.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** Id del guía como orientador cuando no tiene hoja. */
export const GUIDE_NAV = "guide";

/** Guía de hoy: sus datos, con la clave, lo pactado y su vínculo, o null. */
export function currentGuide(journey = readJourney()) {
  const g = journey.guide;
  if (!g?.id || !GUIDES[g.id]) return null;
  const bond = bondOf(g.id, journey);
  return { key: g.id, ...GUIDES[g.id], fee: g.fee ?? GUIDES[g.id].fee, since: g.since ?? null, paidUntil: g.paidUntil ?? null, deal: !!g.deal, quiet: !!g.quiet, ...bond, loyal: isLoyal(bond) };
}
/** Con su punto, salvo que ya acabe en otro signo («¡Detrás de mí!»). */
export const ended = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
export const guideName = (key) => loc(`Guides.${key}.Name`);

/** Su hoja en el mundo, si la hay. */
export const guideActor = (key) => (GUIDES[key] ? (game.actors?.contents ?? []).find(a => a.type === "npc" && GUIDES[key].match.test(a.name ?? "")) ?? null : null);
/** Su cara: la de su actor si el DJ le puso una; si no, la que trae el módulo. Null si solo tiene icono. */
export function guideImg(key) {
  const own = guideActor(key)?.img, plain = !own || /mystery-man/.test(own) || own.includes(`/${MODULE_ID}/assets/guides/`);
  return (plain ? GUIDES[key]?.img : own) ?? null;
}

/** Quien orienta: la hoja elegida o, si es el guía sin hoja, uno hecho con sus datos (tira siempre el DJ). */
export function navigatorOf(id) {
  if (!id) return null;
  if (id !== GUIDE_NAV) return game.actors.get(id) ?? null;
  const g = currentGuide();
  if (!g) return null;
  return guideActor(g.key) ?? { id: GUIDE_NAV, name: guideName(g.key), stand: true, items: [], effects: [], flags: {}, system: { skills: { sur: { total: g.sur, value: 1 } } }, getFlag: () => null };
}

/** Días que se le deben (0 si está pagado o hay trato). */
export function guideDebt(g = currentGuide(), day = getDay()) {
  if (!g || g.deal) return 0;
  return Math.max(0, day - (g.paidUntil ?? (g.since ?? day) - 1));
}

/** Lo que pide: la última tarifa pactada con él o la de la lista. `{ fee, days, gp }`. */
export function guidePrice(key) {
  const def = GUIDES[key], mine = readJourney().prices?.[key];
  return def ? { fee: mine?.fee ?? def.fee, days: mine?.days ?? def.advance[0], gp: mine?.gp ?? def.advance[1] } : null;
}
const amount = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);

/**
 * Contrata a un guía. `terms`: «advance» (paga `gp` y cubre `days`), «daily» (se le debe cada día) o «deal» (trabaja por
 * otra cosa). Sin cifras, las de `guidePrice`. `charge`: descontarlo del fondo del grupo. `quiet`: prometen no preguntarle.
 * Lo pactado se recuerda (salvo la rebaja por no preguntar, que se promete cada vez).
 */
export async function hireGuide(key, terms = "advance", { fee, days, gp, charge = true, quiet = false } = {}) {
  if (!GUIDES[key]) return null;
  // Artus no trabaja por oro.
  if (GUIDES[key].noPay) terms = "deal";
  const day = getDay(), p = guidePrice(key), rate = amount(fee ?? p.fee), up = terms === "advance";
  const span = up ? Math.max(0, Math.round(Number(days ?? p.days) || 0)) : 0, total = up ? amount(gp ?? p.gp) : 0;
  await updateJourney({
    guide: { id: key, since: day, paidUntil: span ? day + span - 1 : null, deal: terms === "deal", fee: rate, loyalty: null, quiet: !!GUIDES[key].quiet && quiet },
    ...(up && !quiet ? { prices: { [key]: { fee: rate, days: span, gp: total } } } : {})
  });
  // La primera vez, a medias; si se fue sin querer saber nada, vuelve con recelo; si no, como lo dejaron.
  const bond = bondOf(key);
  await patchBond(key, { loyalty: bond.known ? bond.loyalty || 3 : loyaltyStart(), trust: bond.known ? bond.trust : 0, goal: bond.goal, shared: bond.shared });
  // Si nadie orientaba, orienta el guía.
  const s = getState();
  if (s.phase === PHASE.IDLE && !s.dawnStep && !navigatorOf(s.plan?.navigatorId)) await updateState({ plan: { navigatorId: guideActor(key)?.id ?? GUIDE_NAV } });
  if (total) await chargeParty(total, key, charge);
  await log("guide", loc("Guides.Log.Hired", { name: guideName(key) }));
  Hooks.callAll(`${MODULE_ID}.deed`, "hired", { a: guideName(key) });
  Hooks.callAll(`${MODULE_ID}.guideHired`, key);
  await voiceCard(key, "hello");
  return currentGuide();
}

export async function dismissGuide() {
  const g = currentGuide();
  if (!g) return false;
  // Si orientaba él, que el DJ elija a otro.
  if ([GUIDE_NAV, guideActor(g.key)?.id].includes(getState().plan?.navigatorId)) await updateState({ plan: { navigatorId: null } });
  await updateJourney({ guide: null });
  await log("guide", loc("Guides.Log.Left", { name: guideName(g.key) }));
  return true;
}

/** Cobra al fondo del grupo si alcanza (y se quiere); si no, lo dice para que lo paguen a mano. */
async function chargeParty(gp, key, charge = true) {
  const p = party(), have = Number(p?.system?.currency?.gp) || 0;
  const paid = charge && have >= gp;
  if (paid) await p.update({ "system.currency.gp": have - gp });
  const text = loc(paid ? "Guides.Paid" : charge ? "Guides.PayByHand" : "Guides.PaidByHand", { name: guideName(key), gp });
  await log("guide", text);
  ui.notifications?.info?.(text);
  return paid;
}

/** Le paga `gp` por `days` días más, a partir de lo último pagado. Sin cifras, lo que se le debe. Acaba un trato sin oro. */
export async function payGuide({ days, gp, fee, charge = true } = {}) {
  const g = currentGuide();
  if (!g) return 0;
  const n = Math.max(0, Math.round(Number(days ?? guideDebt(g)) || 0)), rate = amount(fee ?? g.fee), total = amount(gp ?? n * rate);
  const from = g.deal ? getDay() - 1 : g.paidUntil ?? (g.since ?? getDay()) - 1;
  if (!n && !total && rate === g.fee) return 0;
  await updateJourney({ guide: { fee: rate, deal: g.deal && !n, ...(n ? { paidUntil: from + n } : {}) } });
  if (total) await chargeParty(total, g.key, charge);
  return total;
}

/** El DJ: prometen no preguntarle por su trabajo (y cobra menos), o han preguntado (y vuelve a su tarifa). Lo ya pagado, pagado está. */
export async function setQuiet(on) {
  const g = currentGuide(), low = GUIDES[g?.key]?.quiet;
  if (!low || !game.user.isGM || g.quiet === !!on) return false;
  const fee = on ? low : GUIDES[g.key].fee, text = loc(on ? "Guides.Quiet.LogOn" : "Guides.Quiet.LogOff", { name: guideName(g.key), gp: fee });
  await updateJourney({ guide: { quiet: !!on, ...(g.deal ? {} : { fee }) } });
  await postCard(card({ icon: g.icon, kind: "guide", tone: on ? "good" : "bad", title: guideName(g.key), subtitle: loc("Guides.Quiet.Title"),
    body: `${readAloud(loc(`Guides.${g.key}.${on ? "QuietKept" : "QuietBroken"}`))}<p>${esc(text)}</p>` }), { flags: { kind: "guide" } });
  await log("guide", text);
  return true;
}

/* -------------------------------------------- */
/*  Lealtad, meta y legado                      */
/* -------------------------------------------- */

/** Fija la lealtad. Al llegar a 10 por primera vez se lo dice a todos: su pega deja de contar y su favor mejora. */
async function setLoyalty(key, value, { quiet = false, note = "" } = {}) {
  const b = bondOf(key), loyalty = Math.min(loyaltyMax(), Math.max(0, Math.round(value)));
  await patchBond(key, { loyalty });
  const name = guideName(key), text = loc("Guides.Loyalty.Log", { name, before: b.loyalty, now: loyalty, state: loc(`Guides.Loyalty.State.${loyaltyState({ ...b, loyalty })}`).toLowerCase() });
  if (loyalty !== b.loyalty) await log("guide", text);
  if (!quiet) await postCard(card({ icon: "fa-solid fa-handshake-angle", kind: "guide", tone: loyalty < b.loyalty ? "bad" : "good", title: name, subtitle: loc("Guides.OnlyGM"), body: `<p>${esc(text)}</p>${note ? `<p>${esc(note)}</p>` : ""}` }), { gmOnly: true, flags: { kind: "guideCue" } });
  if (loyalty >= LOYAL_AT && !b.opened) {
    await patchBond(key, { opened: true });
    await voiceCard(key, "loyal", { subtitle: loc("Guides.Loyalty.Opened"), icon: "fa-solid fa-handshake-angle", lines: [loc(`Guides.${key}.FlawGone`), `${loc("Guides.Label.Favor")}: ${ended(loc(`Guides.${key}.FavorName`))} ${loc(`Guides.${key}.FavorLoyal`)}`] });
  }
  return loyalty;
}

/** Suma confianza (o la quita: la rama elegida se queda, pero pierde los rangos que ya no alcance). Al llegar a 3 propone sus ramas; con la rama elegida, anuncia cada rango nuevo. */
export async function addTrust(key, n) {
  if (!bondsOn() || !n) return null;
  const b = bondOf(key), shared = Math.max(0, b.shared + n);
  await patchBond(key, { shared });
  const rank = rankOf(shared);
  if (rank < b.rank) Hooks.callAll(`${MODULE_ID}.guidePath`, key);
  if (rank <= b.rank) return shared;
  const name = guideName(key);
  if (b.path) {
    const at = `Guides.${key}.Paths.${b.path}`, news = Array.from({ length: rank - b.rank }, (_, i) => b.rank + i + 1);
    await voiceCard(key, "rank", { subtitle: loc("Guides.Paths.Up", { path: loc(`${at}.Name`), n: rank }), icon: "fa-solid fa-code-branch", lines: news.map(i => rankText(key, b.path, i)) });
    await log("guide", loc("Guides.Paths.LogUp", { name, path: loc(`${at}.Name`), n: rank }));
    Hooks.callAll(`${MODULE_ID}.guidePath`, key);
  } else if (!b.rank) await offerPaths(key);
  return shared;
}
/** «Nombre del rango: qué hace (números)». */
export const rankText = (key, path, n) => { const at = `Guides.${key}.Paths.${path}.${n}`; return `${ended(loc(`${at}.Name`))} ${loc(`${at}.Text`)} (${numbersOf(GUIDES[key].paths[path][n - 1]).join("; ")})`; };

/** El guía cuenta sus dos ramas a todos; el botón de elegir es del DJ. */
async function offerPaths(key) {
  const name = guideName(key), li = (path) => `<li><strong>${esc(loc(`Guides.${key}.Paths.${path}.Name`))}.</strong> ${esc(loc(`Guides.${key}.Paths.${path}.Lead`))}</li>`;
  await postCard(card({ icon: "fa-solid fa-code-branch", kind: "guide", tone: "good", title: loc("Guides.Paths.Ask", { name }), subtitle: loc("Guides.Paths.Title"),
    body: `${readAloud(loc(`Guides.${key}.Say.path`))}<ul>${Object.keys(GUIDES[key].paths).map(li).join("")}</ul><p>${esc(loc("Guides.Paths.AskBody"))}</p>`,
    buttons: [{ action: "exp-guide-sheet", label: loc("Guides.Paths.See"), icon: "fa-solid fa-book-open", data: { guide: key } }, { action: "exp-guide-path", label: loc("Guides.Paths.Pick"), icon: "fa-solid fa-code-branch", gmOnly: true, data: { guide: key } }] }), { flags: { kind: "guide" } });
}
/** Por qué no se puede elegir rama ahora mismo, o «». */
export function pathBlocked(key = currentGuide()?.key) {
  if (!key || !bondsOn()) return loc("Guides.None");
  const b = bondOf(key), name = guideName(key);
  if (b.path) return loc("Guides.Paths.Already", { name, path: loc(`Guides.${key}.Paths.${b.path}.Name`) });
  return b.rank ? "" : loc("Guides.Paths.NotYet", { name, n: PATH_AT[0] - b.shared });
}
/** Un jugador dice cuál quieren: sale en el chat con el botón para el DJ. */
export async function proposePath(path, key = currentGuide()?.key) {
  const no = pathBlocked(key);
  if (no) { ui.notifications?.info?.(no); return null; }
  const at = `Guides.${key}.Paths.${path}`, title = loc(`${at}.Name`);
  return postCard(card({ icon: "fa-solid fa-code-branch", kind: "guide", title, subtitle: loc("Guides.Paths.Asked", { user: game.user.character?.name ?? game.user.name, name: guideName(key) }), body: `<p>${esc(loc(`${at}.Lead`))}</p><p>${esc(rankText(key, path, 1))}</p>`,
    buttons: [{ action: "exp-guide-path", label: loc("Guides.Paths.Choose", { path: title }), icon: "fa-solid fa-check", gmOnly: true, data: { guide: key, path } }] }), { flags: { kind: "guide" } });
}
/** El grupo elige rama. Para siempre: si ya hay una, lo dice y no hace nada. */
export async function choosePath(path, key = currentGuide()?.key) {
  if (!game.user.isGM || !GUIDES[key]?.paths[path]) return false;
  const b = bondOf(key), no = pathBlocked(key);
  if (no) { ui.notifications?.warn?.(no); return false; }
  await patchBond(key, { path });
  const name = guideName(key), title = loc(`Guides.${key}.Paths.${path}.Name`);
  await voiceCard(key, "rank", { subtitle: loc("Guides.Paths.Chosen", { path: title }), icon: "fa-solid fa-code-branch", lines: Array.from({ length: b.rank }, (_, i) => rankText(key, path, i + 1)) });
  await log("guide", loc("Guides.Paths.Log", { name, path: title }));
  ui.notifications?.info?.(loc("Guides.Paths.Log", { name, path: title }));
  Hooks.callAll(`${MODULE_ID}.guidePath`, key);
  return true;
}

/** El DJ: ayudan con su meta, van contra sus valores o lo maltratan. Con su dado. */
export async function changeLoyalty(move) {
  const g = currentGuide(), f = LOYALTY_MOVES[move];
  if (!g || !f) return null;
  const trust = trustMove(move), after = Math.max(0, g.shared + trust);
  const note = after === g.shared ? "" : loc("Guides.Trust.Log", { before: g.shared, now: after }) + (rankOf(after) < g.rank ? ` ${loc(g.path ? "Guides.Trust.RankLost" : "Guides.Trust.PathLost", { n: rankOf(after) })}` : "");
  const now = await setLoyalty(g.key, g.loyalty + (await new Roll(f).evaluate()).total, { note });
  await addTrust(g.key, trust);
  return now;
}

/** El DJ: empezar de cero con el guía de ahora o con todos. Quien va con el grupo sigue contratado y pagado. */
export async function resetGuides(keys) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  await resetBonds(keys);
  const text = keys ? loc("Guides.Reset.LogOne", { name: keys.map(guideName).join(", ") }) : loc("Guides.Reset.LogAll");
  await log("guide", text);
  ui.notifications?.info?.(text);
  Hooks.callAll(`${MODULE_ID}.guidePath`, currentGuide()?.key);
}

/** Al amanecer: lo que vio en el día (`ctx`, de day.mjs) suma o quita un gesto; tres gestos mueven 1 de lealtad. */
export async function settleBond(s, ctx = {}) {
  const g = currentGuide();
  if (!g || !bondsOn() || !isAuthority()) return null;
  const { delta, why } = gestureOf(g.key, daySigns(s, { ...ctx, debt: guideDebt(g) }));
  const trust = g.trust + delta, step = Math.abs(trust) >= GESTURES ? Math.sign(trust) : 0;
  await patchBond(g.key, { trust: step ? 0 : trust, last: { delta, why } });
  if (step) await setLoyalty(g.key, g.loyalty + step, { quiet: true });
  if (delta > 0) await addTrust(g.key, TRUST.day);
  return { delta, why, step };
}

/** Un paso más de su meta: suma 1d4 de lealtad. Con el tercero, lealtad al tope y su legado para el grupo. */
export async function advanceGoal() {
  const g = currentGuide();
  if (!g || !bondsOn() || g.goal >= GOAL_STEPS) return null;
  const goal = g.goal + 1, last = goal === GOAL_STEPS, name = guideName(g.key);
  await patchBond(g.key, { goal });
  await voiceCard(g.key, last ? "legacy" : `goal${goal}`, last
    ? { subtitle: loc("Guides.Loyalty.LegacyTitle", { name }), icon: "fa-solid fa-gem", lines: [`${loc(`Guides.${g.key}.LegacyName`)}: ${loc(`Guides.${g.key}.Legacy`)}`, loc("Guides.Loyalty.LegacyKept")] }
    : { subtitle: loc(`Guides.${g.key}.Goal`) });
  await log("guide", `${name}: ${loc("Guides.Loyalty.GoalStep", { step: loc(`Guides.${g.key}.Goal${goal}`) })}`);
  if (last) Hooks.callAll(`${MODULE_ID}.deed`, "friend", { a: name });
  await setLoyalty(g.key, last ? loyaltyMax() : g.loyalty + (await new Roll(LOYALTY_MOVES.help).evaluate()).total, { quiet: true });
  await addTrust(g.key, TRUST.goal);
  return goal;
}
/** Quita el último paso apuntado (si fue sin querer), con su confianza. La lealtad ganada no cambia. */
export async function undoGoal() {
  const g = currentGuide();
  if (!g?.goal) return null;
  await patchBond(g.key, { goal: g.goal - 1, shared: Math.max(0, g.shared - TRUST.goal) });
  return g.goal - 1;
}

/** Al entrar en un lugar del mapa que cuenta para su meta, se lo recuerda al DJ. */
export async function goalPlace(places = []) {
  const g = currentGuide(), re = bondsOn() ? g?.places?.[g.goal] : null, at = re ? places.find(p => re.test(p.label ?? "")) : null;
  if (!at) return false;
  await postCard(card({ icon: "fa-solid fa-bullseye", kind: "guide", title: guideName(g.key), subtitle: loc("Guides.OnlyGM"),
    body: `<p>${esc(loc("Guides.Loyalty.GoalPlace", { place: at.label, name: guideName(g.key), step: loc(`Guides.${g.key}.Goal${g.goal + 1}`) }))}</p>`,
    buttons: [{ action: "exp-guide-goal", label: loc("Guides.Loyalty.GoalDo"), icon: "fa-solid fa-check", gmOnly: true, data: { guide: g.key, step: g.goal } }] }), { gmOnly: true, flags: { kind: "guideCue" } });
  return true;
}

/* -------------------------------------------- */
/*  Lo que aporta                               */
/* -------------------------------------------- */

/** ¿Van sin nadie que conozca la selva? Vale el guía contratado o un PNJ guía que haya puesto el DJ en el Panel. */
export function hasGuide() {
  if (currentGuide()) return true;
  try { return (getSetting("guides") ?? []).some(id => game.actors.get(id)); } catch { return false; }
}
/** Lo que pesa ir sin guía (regla `noGuide`), como si fuera otra fuente. Donde ya habían estado no cuenta. Null si no toca. */
export function noGuidePenalty({ anywhere = false } = {}) {
  const rules = readRules();
  if (rules.extras?.noGuide === false || hasGuide()) return null;
  const off = partyOffset();
  if (!anywhere && knownGround(getState(), off ? hexKey(off) : null)) return null;
  const m = rules.mods ?? {}, part = (kind, value) => (Number(value) ? [{ kinds: [kind], value: Number(value) }] : []);
  return { dc: [...part("nav", m.noGuideNav), ...part("water", m.noGuideWater), ...part("forage", m.noGuideForage)], day: -(Number(rules.noGuideEncounter) || 0) };
}
/** Lo mismo, dicho en una frase; "" si no toca. */
export function noGuideText(o) {
  const p = noGuidePenalty(o);
  if (!p) return "";
  const list = p.dc.map(x => loc("Guides.Without.DC", { what: loc(`DC.Kind.${x.kinds[0]}`), n: signed(x.value) }));
  if (p.day) list.push(loc("Guides.Without.Encounters", { n: signed(p.day) }));
  const text = list.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Las cartas de Trece que valen ese día (tarot.mjs), aunque lo despidan después. */
export const cardsToday = (day = getDay()) => { const c = bondsOn() ? readJourney().bonds?.trece?.card : null; return c?.day === day ? c.ids ?? [] : []; };
/** «Siete de Copas», «Reina de Oros», «El Sol». */
export function tarotName(id) {
  const c = cardOf(id);
  return !c ? "" : c.kind === "major" ? loc(`Tarot.Major.${c.rank}.Name`) : loc("Tarot.Name", { rank: loc(`Tarot.Rank.${c.rank}`), suit: loc(`Tarot.Suit.${c.suit}.Name`) });
}

/** Lo que cuenta hoy: su don, su pega (si aún no es leal), los rangos de su rama, la carta del día y los legados. `[{ def, label }]`. */
export function sources(g = currentGuide()) {
  const out = g ? [{ def: g, label: guideName(g.key) }] : [], alone = g ? null : noGuidePenalty();
  if (alone) out.push({ def: alone, label: loc("Guides.Without.Label") });
  if (g?.flaw && !g.loyal) out.push({ def: g.flaw, label: guideName(g.key) });
  for (const { def, n } of g ? activeRanks(g.key, g) : []) out.push({ def, label: loc(`Guides.${g.key}.Paths.${g.path}.${n}.Name`), path: true });
  for (const id of cardsToday()) out.push({ def: cardOf(id)?.def ?? {}, label: tarotName(id) });
  for (const k of legacyKeys()) out.push({ def: GUIDES[k].legacy, label: loc(`Guides.${k}.LegacyName`) });
  return out;
}

/** Partes de CD del guía y de los legados para esa tirada: `[{ label, value }]`. */
export function guideParts(kind, { zone } = {}, g = currentGuide()) {
  return sources(g).flatMap(({ def, label }) => (def.dc ?? []).filter(p => p.kinds.includes(kind) && (!p.zones || p.zones.includes(zone))).map(p => ({ label, value: p.value })));
}
/** De dónde sale un número: watchDay, night, shelter, supplyFood, dawnHP… (los campos de data/guides.mjs). */
export const guideNumberParts = (field, g = currentGuide()) => sources(g).map(({ def, label }) => ({ label, value: Number(def[field]) || 0 })).filter(p => p.value);
export const guideNumber = (field, g = currentGuide()) => guideNumberParts(field, g).reduce((n, p) => n + p.value, 0);

/** Lo que va por niveles (`tarot`): manda el más alto. */
export const guideTop = (field, g = currentGuide()) => Math.max(0, ...sources(g).map(({ def }) => Number(def[field]) || 0));
/** La rebaja en una tienda de esa especialidad: `{ pct, label }`. En el mercado negro, 10 más. Lo lee Armería y Botica. */
export function guideBargain(specialty = "") {
  const parts = guideNumberParts("bargain"), pct = parts.reduce((n, p) => n + p.value, 0);
  return pct > 0 ? { pct: pct + (specialty === "blackMarket" ? BLACK_MARKET : 0), label: guideName(currentGuide().key) } : { pct: 0, label: "" };
}
const BLACK_MARKET = 10;

/** Lo que se repite cada tantos días (`stride`, `restEvery`, `cheer`, `tidy`, `reading`): el plazo más corto, o 0. */
export function guideEvery(field, g = currentGuide()) {
  const every = sources(g).map(({ def }) => Number(def[field]) || 0).filter(n => n > 0);
  return every.length ? Math.min(...every) : 0;
}
/** ¿Toca hoy? Cuenta desde que lo contrataron. */
export const guideTurn = (field, day = getDay(), g = currentGuide()) => { const n = guideEvery(field, g), since = g?.since ?? 0; return n > 0 && day > since && (day - since) % n === 0; };

const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
const zonesText = (zones) => (!zones ? "" : ` ${loc(zones === COAST ? "Guides.Num.InCoast" : zones.includes("mountain") ? "Guides.Num.InPeaks" : "Guides.Num.InJungle")}`);
/** Esos campos dichos en claro, uno por uno: «vigías de noche +3», «caza: CD −2»… `today`: valen solo hoy (una carta). */
export function numbersOf(def, { today = false } = {}) {
  const N = (k, data) => loc(`Guides.Num.${k}`, data), out = (def.dc ?? []).flatMap(p => p.kinds.map(k => N("dc", { what: loc(`DC.Kind.${k}`), n: signed(p.value) }) + zonesText(p.zones)));
  for (const f of ["watchDay", "watchNight", "shelter", "fire", "herb", "supplyFood", "supplyWater", "cache", "coin", "hone", "init", "speed"]) if (def[f]) out.push(N(f + (today && f.startsWith("supply") ? "Today" : ""), { n: signed(def[f]) }));
  for (const f of ["day", "night", "undead", "greaterNight"]) if (def[f]) out.push(N(f + (def[f] > 0 ? "Up" : "Down"), { n: signed(def[f]) }));
  for (const f of ["keepFood", "nurse", "noMosquitoes", "stride", "restEvery", "dawnHP", "cheer"]) if (def[f]) out.push(N(f, { n: def[f] }));
  if (def.tidy) out.push(N(def.tidy === 1 ? "tidyOne" : "tidy", { n: def.tidy }));
  if (def.favorRest) out.push(N(def.favorRest === -1 ? "favorRestOne" : "favorRest", { n: -def.favorRest }));
  if (def.trail) out.push(N(def.trail > 0 ? "trailUp" : "trailDown", { n: Math.abs(def.trail) }));
  if (def.haul) out.push(N("haul", { n: def.haul }));
  if (def.bargain) out.push(N("bargain", { n: def.bargain }));
  if (def.stash) out.push(N(def.stash === 1 ? "stashOne" : "stash", { n: def.stash }));
  if (def.tarot) out.push(N(`tarot${def.tarot}`));
  if (def.reading) out.push(N("reading", { n: def.reading }));
  if (def.hexes) out.push(N(`hexes${def.hexes > 0 ? "Up" : "Down"}${Math.abs(def.hexes) === 1 ? "One" : ""}`, { n: Math.abs(def.hexes) }));
  if (def.temp) out.push(N("temp", { n: def.temp }));
  if (def.rest) out.push(N(def.rest >= ALL ? "restAll" : "restOne"));
  if (def.inspire) out.push(N(def.inspire >= ALL ? "inspireAll" : "inspire", { n: def.inspire }));
  if (def.gp) out.push(N("gp", { n: def.gp }));
  if (def.draw) out.push(N("draw", { n: def.draw }));
  for (const t of def.adv ?? []) out.push(N(`Adv.${t.replace(":", "-")}`));
  return out;
}

/* -------------------------------------------- */
/*  Lo que dice                                 */
/* -------------------------------------------- */

/** Cuántos versos hay en `Guides.lyricus.Poems`. */
export const POEMS = 12;
/** Momento del que habla al empezar el día: el suceso, el rastro que pisan o el cielo. */
export function remarkFor(weather, { low = false, scar = false } = {}) {
  if (low) return "low";
  const tone = EVENT_TONE[weather?.event];
  if (tone) return tone === "jade" ? "good" : "bad";
  if (scar) return "scar";
  return ["clear", "light", "heavy", "storm"].includes(weather?.sky) ? weather.sky : "clear";
}

/** Su frase para ese momento, o "" si no hay guía. */
export function guideSays(moment, g = currentGuide(), day = getDay()) {
  // Lo que más se repite (días claros, lluvia, acampar) tiene dos frases: una los días pares y otra los impares.
  const line = day % 2 && SAY.includes(`${moment}2`) ? `${moment}2` : moment;
  return g ? loc(`Guides.${g.key}.Say.${line}`) : "";
}
/** La frase con su nombre, para meterla en otra tarjeta. */
export const remarkHTML = (moment, g = currentGuide()) => (g ? `<p class="exp-remark"><i class="${esc(g.icon)}" inert></i> <strong>${esc(guideName(g.key))}:</strong> ${esc(guideSays(moment, g))}</p>` : "");

/** Un verso de Lyricus, al azar. Los hay malos y peores. */
export function poem() {
  const n = 1 + Math.floor(Math.random() * POEMS);
  return loc("Guides.lyricus.PoemLine", { t: loc(`Guides.lyricus.Poems.${n}`) });
}

/** Tarjeta con su voz y, debajo, lo que pasa (`lines`). */
export const voiceCard = (key, moment, { subtitle = loc(`Guides.${key}.Title`), icon = GUIDES[key].icon, lines = [] } = {}) => postCard(card({ icon, img: guideImg(key), kind: "guide", tone: lines.length ? "good" : "", title: guideName(key), subtitle,
  body: readAloud(loc(`Guides.${key}.Say.${moment}`)) + lines.map(l => `<p>${esc(l)}</p>`).join("") }), { flags: { kind: "guide" } });

/** Al empezar el día, solo para el DJ: lo que trama el guía (cada tantos días) y si hay que pagarle. */
export async function guideCue(day = getDay()) {
  const g = currentGuide();
  if (!g) return null;
  const n = day - (g.since ?? day), debt = guideDebt(g, day);
  const secret = n > 0 && g.cue?.every && n % g.cue.every === 0;
  const owes = debt > 0 && debt % 5 === 0;
  const gone = bondsOn() && g.loyalty <= 0;
  if (!secret && !owes && !gone) return null;
  const body = (gone ? `<p class="exp-bad">${esc(loc("Guides.Loyalty.GoneCue", { name: guideName(g.key) }))}</p>` : "") + (secret ? `<p>${esc(loc(`Guides.${g.key}.Cue`))}</p>` : "") + (owes ? `<p class="exp-bad">${esc(loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: amount(debt * g.fee) }))}</p>` : "");
  await postCard(card({ icon: "fa-solid fa-user-secret", kind: "guide", title: guideName(g.key), subtitle: loc("Guides.OnlyGM"), body }), { gmOnly: true, flags: { kind: "guideCue" } });
  return { secret, owes, ...(gone ? { gone } : {}) };
}

/* -------------------------------------------- */
/*  Pagar                                       */
/* -------------------------------------------- */

/**
 * Cuadro de pago: tarifa por día, días que cubre y monto. Al cambiar la tarifa o los días, el monto se recalcula; se puede
 * poner otro a mano. Con `quiet` (lo que cobra si no preguntan), una casilla para prometerlo. Devuelve
 * `{ fee, days, gp, charge, quiet }` o null.
 */
export async function askPayment({ key, fee, days, gp, label, lead, quiet = 0 }) {
  const have = Number(party()?.system?.currency?.gp) || 0;
  const field = (name, text, value, step) => `<label class="xp-field">${esc(text)}<input type="number" name="${name}" value="${value}" min="0" step="${step}"></label>`;
  const answer = await expDialog("prompt", {
    title: loc("Guides.PayTitle", { name: guideName(key) }), icon: "fa-solid fa-coins", width: 480, lead,
    content: (quiet ? `<label class="xp-check"><input type="checkbox" name="quiet"> ${esc(loc("Guides.Quiet.Promise", { gp: quiet }))}</label>` : "") + `<div class="xp-fields exp-pay">${field("fee", loc("Guides.PayFee"), fee, "any")}${field("days", loc("Guides.PayDays"), days, 1)}${field("gp", loc("Guides.PayAmount"), gp, "any")}</div>`
      + `<label class="xp-check"><input type="checkbox" name="charge" checked> ${esc(loc("Guides.PayCharge", { gp: have }))}</label>`,
    render: (_ev, dialog) => {
      const root = dialog?.element ?? dialog, [rate, span, total] = ["fee", "days", "gp"].map(n => root?.querySelector?.(`input[name=${n}]`));
      if (!rate || !span || !total) return;
      const sum = () => { total.value = amount(rate.value * span.value); }, hush = root.querySelector("input[name=quiet]");
      for (const el of [rate, span]) el.addEventListener("input", sum);
      hush?.addEventListener("change", () => { rate.value = hush.checked ? quiet : fee; sum(); });
    },
    ok: { label, icon: "fa-solid fa-coins", callback: (_ev, button) => { const f = button.form.elements; return { fee: amount(f.fee.value), days: Math.round(amount(f.days.value)), gp: amount(f.gp.value), charge: f.charge.checked, ...(f.quiet ? { quiet: f.quiet.checked } : {}) }; } }
  });
  return answer && typeof answer === "object" ? answer : null;
}

/** Pagar al guía de ahora: propone lo que se le debe o, si está al día, otros diez días. */
export async function askGuidePay() {
  const g = currentGuide();
  if (!g) return null;
  const debt = guideDebt(g), days = debt || 10;
  const answer = await askPayment({ key: g.key, fee: g.fee, days, gp: amount(days * g.fee), label: loc("Guides.Pay"),
    lead: debt ? loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: amount(debt * g.fee) }) : g.deal ? loc("Guides.Working") : loc("Guides.PaidUntil", { day: g.paidUntil ?? getDay() }) });
  return answer ? payGuide(answer) : null;
}

/** Cada alijo encontrado deja algo para el fondo, si el guía les enseñó a buscarlo. */
export async function cacheCoin() {
  const parts = guideNumberParts("coin"), gp = parts.reduce((n, p) => n + p.value, 0), fund = party();
  if (!gp || !fund?.update || !isAuthority()) return 0;
  await fund.update({ "system.currency.gp": (Number(fund.system?.currency?.gp) || 0) + gp });
  const text = loc("Guides.CacheCoin", { gp, why: parts[0].label });
  await log("guide", text);
  await postCard(card({ icon: "fa-solid fa-coins", kind: "guide", tone: "good", title: parts[0].label, body: `<p>${esc(text)}</p>` }), { flags: { kind: "guide" } });
  return gp;
}

export function initGuides() {
  Hooks.on(`${MODULE_ID}.campCache`, () => { cacheCoin().catch(err => console.warn(`${MODULE_ID} | parte del alijo`, err)); });
  Hooks.on(`${MODULE_ID}.places`, (places) => { goalPlace(places).catch(err => console.warn(`${MODULE_ID} | meta del guía`, err)); });
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _message, button) => {
    if (!game.user.isGM) return;
    const g = currentGuide();
    if (action === "exp-guide-path") {
      const { guide, path } = button?.dataset ?? {};
      if (g?.key !== guide) { ui.notifications?.warn?.(loc("Guides.Paths.OtherGuide", { name: guideName(guide) })); return; }
      if (path) await choosePath(path, guide).catch(err => ui.notifications?.error?.(err.message)); else Hooks.callAll(`${MODULE_ID}.askPath`);
    }
    if (action !== "exp-guide-goal") return;
    // Una tarjeta vieja (otro guía, o el paso ya apuntado) no hace nada.
    if (g?.key === button?.dataset?.guide && g.goal === Number(button.dataset.step)) await advanceGoal();
  });
}
