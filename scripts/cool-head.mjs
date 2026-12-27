/**
 * «Sangre fría» (moral de cada uno): el d20 de una tirada ya hecha pasa a ser un 15. Las de la expedición (actividades y
 * salvaciones) se cambian solas; de las demás (ataques, pruebas…) se dice en la tarjeta cuánto suman ahora, y la mesa lo aplica.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { COOL_D20 } from "./data/temper.mjs";
import { IH, naturalD20 } from "./compat.mjs";
import { ACTIVITIES, activityLabel, addToActivity, canAddTo } from "./camp.mjs";
import { addToSave, sumAdds } from "./saves.mjs";
import { getState } from "./state.mjs";
import { useVirtue, virtueBlocked } from "./temper.mjs";

const T = (k, d) => loc(`Temper.${k}`, d);
/** Hasta cuándo se puede volver sobre una tirada del chat. */
const RECENT = 10 * 60 * 1000, LOOK = 40, SHOW = 6;
const plain = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Tiradas suyas que mejorarían con un 15: `[{ id, kind, nat, total, now, label, … }]`, primero las de la expedición. */
export function coolRolls(actorId, { now = Date.now() } = {}) {
  const s = getState(), actor = game.actors.get(actorId), out = [];
  const add = (o, name) => { if (Number.isFinite(o.nat) && o.nat < COOL_D20 && Number.isFinite(o.total)) out.push({ ...o, name, now: o.total + COOL_D20 - o.nat, label: T("Cool.Roll", { name, nat: o.nat, total: o.total, now: o.total + COOL_D20 - o.nat }) }); };
  for (const [where, phase] of [["results", PHASE.CAMP], ["march", PHASE.TRAVEL]]) {
    const r = s.camp?.[where]?.[actorId];
    if (r && s.phase === phase && !s.camp?.resolved && canAddTo(r)) add({ id: `act-${where}`, kind: "activity", where, nat: r.nat, total: r.total }, ACTIVITIES[r.key] ? activityLabel(actor, r.key) : r.key);
  }
  const recent = [...(game.messages ?? [])].slice(-LOOK).reverse();
  for (const m of recent) (m.flags?.[MODULE_ID]?.saves ?? []).forEach((x, index) => { if (x.actorId === actorId && x.rolled && !x.done && !x.auto) add({ id: `save-${m.id}-${index}`, kind: "save", messageId: m.id, index, nat: x.nat, total: Number(x.base) + sumAdds(x) }, loc(`Save.${x.kind}`)); });
  for (const m of recent) {
    // Ni las secretas ni las que ya salen arriba (las tira la expedición).
    if (m.speaker?.actor !== actorId || m.blind || m.visible === false || m.flags?.[IH]?.managed === MODULE_ID || m.flags?.[MODULE_ID] || now - (Number(m.timestamp) || 0) > RECENT) continue;
    const roll = [...(m.rolls ?? [])].find(r => naturalD20(r) != null);
    if (roll) add({ id: `msg-${m.id}`, kind: "chat", nat: naturalD20(roll), total: Number(roll.total) }, plain(m.flavor) || T("Cool.Some"));
  }
  return out.slice(0, SHOW);
}

/** Gasta la virtud y cambia esa tirada (null: otra, la que diga la mesa). */
export async function coolRoll(actorId, pick) {
  const no = virtueBlocked(actorId);
  if (no) throw new Error(no);
  const done = await useVirtue(actorId, { note: pick ? T(pick.kind === "chat" ? "Cool.Now" : "Cool.Done", { name: pick.name, nat: pick.nat, n: COOL_D20, total: pick.total, now: pick.now }) : "" });
  if (!done || !pick) return done;
  const add = { formula: String(COOL_D20 - pick.nat), reason: T("Virtue.steady.Name"), nat: COOL_D20 };
  if (pick.kind === "activity") await addToActivity(actorId, pick.where, add);
  else if (pick.kind === "save") await addToSave(pick.messageId, pick.index, add);
  return done;
}
