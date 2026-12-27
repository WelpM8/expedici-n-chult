/**
 * La velada (moral individual): junto al fuego. Todos suben 1 de moral, hasta +2. Después pasan 1d4 noches hasta la siguiente,
 * y la misma no sirve dos noches seguidas. Se elige en el campamento (`camp.vigil`), se cumple al resolverlo y cuenta al amanecer (temper.mjs).
 */
import { PHASE, loc } from "./constants.mjs";
import { NOTICE, VIGILS, VIGIL_KEYS, VIGIL_REST } from "./data/temper.mjs";
import { card, postCard } from "./chat.mjs";
import { waitDice } from "./dice.mjs";
import { asGM, register } from "./socket.mjs";
import { getState, updateState } from "./state.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { partyTemper, temperOf, temperOn, travellers, vigilRest } from "./temper.mjs";
import { getDay } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (k, d) => loc(`Temper.${k}`, d);

const INSTRUMENT = /\b(lute|flute|drum|lyre|horn|viol|pan flute|shawm|bagpipes|dulcimer|instrument|la[uú]d|flauta|tambor|lira|cuerno|gaita|dulc[eé]mele|chirim[ií]a|viola|instrumento)/i;
const plays = (a) => [...(a.items ?? [])].some(i => i.type === "tool" && (i.system?.type?.value === "music" || INSTRUMENT.test(i.name ?? "")));
/** Por qué no pueden elegir esa velada, o «». */
export function vigilBlocked(key, s = getState()) {
  const party = partyTemper(), day = getDay();
  if (!VIGILS[key]) return T("Err.Off");
  if (key !== "fallen" && vigilRest(day)) return T("Vigil.Resting", { n: vigilRest(day) });
  if (party.lastVigil?.key === key && party.lastVigil.day === day - 1) return T("Vigil.Same");
  const list = travellers();
  if (key === "tales" && !list.some(a => s.camp?.choices?.[a.id] === "tales")) return T("Vigil.NeedTales");
  if (key === "music" && !list.some(plays)) return T("Vigil.NeedMusic");
  if (key === "dinner" && (Number(getReserve().food) || 0) < list.length) return T("Vigil.NeedFood", { n: list.length });
  if (key === "truths" && !list.some(a => temperOf(a).broken || temperOf(a).value <= -NOTICE)) return T("Vigil.NeedLow");
  if (key === "fallen" && !party.fallen) return T("Vigil.NeedFallen");
  return "";
}
export const chooseVigil = (key) => asGM("temperVigil", { key });

/** Al resolver el campamento: se paga la cena, se tiran los dados y se cuenta. */
export async function runVigil() {
  const s = getState(), key = s.camp?.vigil?.key ?? (Object.values(s.camp?.results ?? {}).some(r => r.key === "tales" && r.success) && !vigilBlocked("tales", s) ? "tales" : null);
  if (!temperOn() || !key) return null;
  const list = travellers(), vigil = { key, done: true };
  let extra = "";
  if (key === "tales" && !Object.values(s.camp?.results ?? {}).some(r => r.key === "tales" && r.success)) { vigil.done = false; extra = T("Vigil.TalesFail"); }
  if (key === "dinner") {
    if ((Number(getReserve().food) || 0) < list.length) { vigil.done = false; extra = T("Vigil.NoFood"); } else await changeReserve({ food: -list.length });
  }
  if (key === "dice") {
    const rolls = [];
    for (const a of list) { const r = await new Roll("1d20").evaluate(); await waitDice(r, { theme: "camp" }); rolls.push({ id: a.id, name: a.name, n: r.total }); }
    const best = Math.max(...rolls.map(r => r.n));
    vigil.winners = rolls.filter(r => r.n === best).map(r => r.id);
    extra = T("Vigil.DiceWon", { names: rolls.filter(r => r.n === best).map(r => r.name).join(", "), rolls: rolls.map(r => `${r.name} ${r.n}`).join(", ") });
  }
  // La próxima, dentro de 1d4 noches: junto al fuego no siempre hay algo que contar.
  if (vigil.done && key !== "fallen") { const r = await new Roll(VIGIL_REST).evaluate(); vigil.rest = r.total; extra = [extra, r.total > 1 ? T("Vigil.Next", { n: r.total }) : T("Vigil.NextSoon")].filter(Boolean).join(" "); }
  await updateState({ camp: { vigil } });
  await postCard(card({ icon: VIGILS[key].icon, kind: "temper", tone: vigil.done ? "good" : "", title: T(`Vigil.${key}.Name`), body: `<p>${esc(vigil.done ? T(`Vigil.${key}.Told`) : extra)}</p>${vigil.done && extra ? `<p>${esc(extra)}</p>` : ""}` }), { flags: { kind: "temper" } });
  return vigil;
}

export function initVigil() {
  register("temperVigil", async ({ key }) => {
    const s = getState();
    if (s.phase !== PHASE.CAMP || s.camp?.resolved) throw new Error(loc("Errors.notCamp"));
    if (key && vigilBlocked(key, s)) throw new Error(vigilBlocked(key, s));
    await updateState({ camp: { vigil: VIGIL_KEYS.includes(key) ? { key } : null } });
    return true;
  });
}
