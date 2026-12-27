/**
 * El tarot de Trece: la carta de cada mañana. Con su rama sale una al día, de un mazo que crece con cada rango; con su
 * legado, una menor cada tantos días, vaya él o no. La carta del día se guarda en `journey.bonds.trece.card` y lo que suma
 * lo leen los demás de `sources()` (guides.mjs); aquí se saca, se cuenta y se reparte lo que da al momento.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { ALL, DECK, cardOf } from "./data/tarot.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { giveInspiration, inspirationCount } from "./compat.mjs";
import { recoverableExhaustion } from "./diseases.mjs";
import { patchBond } from "./guide-bond.mjs";
import { cardsToday, currentGuide, guideEvery, guideName, guideTop, guideTurn, numbersOf, tarotName } from "./guides.mjs";
import { isAuthority } from "./socket.mjs";
import { getState, log, updateState } from "./state.mjs";
import { getDay, members, party } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const roll = async (f) => (await new Roll(f).evaluate()).total;
const pick = async (list) => list[Math.min(list.length, Math.max(1, await roll(`1d${list.length}`))) - 1];
const names = (list) => list.map(a => a.name).join(", ");

/** Hasta dónde llega el mazo hoy: 0 (no hay), 1 (números), 2 (con figuras) o 3 (con arcanos mayores). */
export const tarotLevel = () => guideTop("tarot");
/** ¿Toca carta ese día? Con la rama, siempre; con el legado, cada tantos días. */
export const readingDue = (day = getDay()) => tarotLevel() > 0 || guideTurn("reading", day);
export const readingEvery = () => guideEvery("reading");

/** De qué montón sale: con figuras, la mitad de los días; con arcanos mayores, la mitad mayores y un cuarto figuras. */
async function pileFor(level) {
  if (level >= 3) { const d = await roll("1d4"); return d <= 2 ? "major" : d === 3 ? "figures" : "numbers"; }
  if (level === 2) return (await roll("1d2")) === 1 ? "figures" : "numbers";
  return "numbers";
}

/** La carta dibujada, para el chat y las ventanas. */
export function cardFace(id) {
  const c = cardOf(id);
  return c ? `<span class="xg-tarot is-${c.kind} is-${c.suit}" role="img" aria-label="${esc(tarotName(id))}"><b>${esc(c.mark)}</b><i class="${c.icon}" inert></i><small>${esc(tarotName(id))}</small></span>` : "";
}
/** Lo que dice Trece de ella. */
export const tarotText = (id) => { const c = cardOf(id); return !c ? "" : c.kind === "major" ? loc(`Tarot.Major.${c.rank}.Text`) : c.kind === "figures" ? loc(`Tarot.Figure.${c.rank}`) : loc(`Tarot.Suit.${c.suit}.Text`); };

/** Lo que da en el momento. Devuelve lo que ha pasado, en frases. */
async function giveNow(def) {
  const out = [], people = members().filter(a => a.type === "character" || a.type === "npc");
  if (def.temp) for (const a of people) { if (a.applyTempHP) await a.applyTempHP(def.temp); else await a.update({ "system.attributes.hp.temp": Math.max(def.temp, Number(a.system?.attributes?.hp?.temp) || 0) }); }
  if (def.rest) {
    const list = members().filter(a => recoverableExhaustion(a) > 0).sort((a, b) => recoverableExhaustion(b) - recoverableExhaustion(a)).slice(0, def.rest);
    for (const a of list) await a.update({ "system.attributes.exhaustion": Math.max(0, (Number(a.system?.attributes?.exhaustion) || 0) - 1) });
    out.push(list.length ? loc("Guides.Favor.Rested", { names: names(list) }) : loc("Tarot.NobodyTired"));
  }
  if (def.inspire) {
    const pool = members().filter(a => a.type === "character" && inspirationCount(a) <= 0), got = [];
    while (pool.length && got.length < def.inspire) { const a = def.inspire === ALL ? pool[0] : await pick(pool); pool.splice(pool.indexOf(a), 1); if (await giveInspiration(a)) got.push(a); }
    out.push(got.length ? loc("Guides.Favor.Inspired", { names: names(got) }) : loc("Tarot.AllInspired"));
  }
  if (def.gp) { const p = party(); await p?.update?.({ "system.currency.gp": (Number(p.system?.currency?.gp) || 0) + def.gp }); }
  // Si ya están en marcha (la carta se sacó a media mañana), el hexágono cuenta desde ya.
  const s = getState(), h = s.hexes ?? {};
  if (def.hexes && s.phase === PHASE.TRAVEL && !s.inPlace) await updateState({ hexes: { allowed: Math.max(h.moved ?? 0, (h.allowed ?? 0) + def.hexes) } });
  return out;
}

let drawing = null;
/** Saca la carta de hoy, si toca y aún no hay. Devuelve sus claves (La Rueda trae dos más) o null. */
export function drawCard() { return (drawing ??= drawNow().finally(() => { drawing = null; })); }
async function drawNow() {
  const day = getDay();
  if (!isAuthority() || !readingDue(day) || cardsToday(day).length) return null;
  const ids = [await pick(DECK[await pileFor(tarotLevel() || 1)])];
  // La Rueda: otras dos, siempre menores y distintas entre sí.
  for (let n = cardOf(ids[0]).def.draw ?? 0; n > 0; n--) ids.push(await pick([...DECK.numbers, ...DECK.figures].filter(id => !ids.includes(id))));
  await patchBond("trece", { card: { day, ids } });
  const who = currentGuide()?.key === "trece" ? guideName("trece") : loc("Guides.trece.LegacyName"), blocks = [];
  for (const id of ids) {
    const { def } = cardOf(id), now = await giveNow(def);
    blocks.push(`<div class="xg-draw">${cardFace(id)}<div>${readAloud(tarotText(id))}<ul>${[...numbersOf(def, { today: true }), ...now].map(t => `<li>${esc(t.charAt(0).toUpperCase() + t.slice(1))}</li>`).join("")}</ul></div></div>`);
  }
  await postCard(card({ icon: "fa-solid fa-clone", kind: "guide", tone: "good", title: loc("Tarot.Title"), subtitle: who, body: blocks.join("") + `<p class="exp-muted">${esc(loc("Tarot.Until"))}</p>` }), { flags: { kind: "guide" } });
  await log("guide", loc("Tarot.Log", { cards: ids.map(tarotName).join(", ") }));
  Hooks.callAll(`${MODULE_ID}.guidePath`, "trece");
  return ids;
}

export function initTarot() {
  Hooks.on(`${MODULE_ID}.newDay`, (_day, { passing = false } = {}) => { if (!passing) drawCard().catch(err => console.warn(`${MODULE_ID} | la carta del día`, err)); });
}
