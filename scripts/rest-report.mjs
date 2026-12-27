/**
 * Lo que ha hecho un descanso largo (1.79.0): se mira a cada uno antes y después, y se dice en una línea. Vale igual para el
 * amanecer en la selva y para las noches en una posada, y cuenta también lo de otros módulos (la ebriedad de Armería).
 */
import { loc } from "./constants.mjs";
import { grimeOn } from "./gear-grime.mjs";

const T = (key, data) => loc(`RestReport.${key}`, data);
const num = (v) => Number(v) || 0;
const exhaustionOf = (a) => num(a.system?.attributes?.exhaustion);
const hdLeft = (a) => { const hd = a.system?.attributes?.hd; return Number.isFinite(Number(hd?.value)) && hd?.max ? num(hd.value) : -[...(a.items ?? [])].filter(i => i.type === "class").reduce((n, i) => n + num(i.system?.hd?.spent), 0); };
const slotsLeft = (a) => Object.values(a.system?.spells ?? {}).reduce((n, s) => n + num(s?.value), 0);
/** Ebriedad, resaca y adicción de alguien, si está Armería y Botica Ampliadas; o null. */
export function drinkingOf(actor) { try { return globalThis.ArmasAmpliadas?.drinkingStatus?.(actor) ?? null; } catch { return null; } }

const look = (a) => { const d = drinkingOf(a); return { hp: num(a.system?.attributes?.hp?.value), hd: hdLeft(a), slots: slotsLeft(a), exh: exhaustionOf(a), grime: grimeOn(a), drunk: d?.level ?? 0, sick: !!d?.hangover }; };
/** Cómo está cada uno ahora. */
export const restSnap = (list) => new Map(list.map(a => [a.id, look(a)]));
/** `[{ actor, text }]`: lo que ha cambiado desde `snap`, solo de quienes han cambiado. */
export function restLines(snap, list) {
  const out = [];
  for (const actor of list) {
    const a = snap.get(actor.id);
    if (!a) continue;
    const b = look(actor), said = [];
    if (b.hp > a.hp) said.push(T("HP", { n: b.hp - a.hp }));
    if (b.hd > a.hd) said.push(T(b.hd - a.hd === 1 ? "HitDie" : "HitDice", { n: b.hd - a.hd }));
    if (b.slots > a.slots) said.push(T("Slots"));
    if (b.exh !== a.exh) said.push(T("Exhaustion", { from: a.exh, to: b.exh }));
    if (a.grime && !b.grime) said.push(T("Clean"));
    if (b.sick && !a.sick) said.push(T("Hangover")); else if (a.drunk && !b.drunk) said.push(T("Sober"));
    if (said.length) out.push({ actor, text: `${said.join(", ")}.` });
  }
  return out;
}
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** La lista para una tarjeta, o "". */
export const restHTML = (lines) => (lines.length ? `<ul class="exp-rest">${lines.map(l => `<li><strong>${esc(l.actor.name)}:</strong> ${esc(l.text)}</li>`).join("")}</ul>` : "");
