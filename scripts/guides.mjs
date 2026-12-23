/**
 * El guía de la expedición: contratarlo, pagarle, lo que aporta, lo que dice y, para el DJ, lo que calla.
 * Se guarda en `journey.guide`. Si tiene hoja en el mundo, orienta con ella; si no, con la Supervivencia de sus datos.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { GUIDES, GUIDE_KEYS } from "./data/guides.mjs";
import { EVENT_TONE } from "./data/weather-events.mjs";
import { card, postCard } from "./chat.mjs";
import { expDialog } from "./ui.mjs";
import { getJourney, updateJourney } from "./journey.mjs";
import { log } from "./state.mjs";
import { getDay, members, party } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** Id del guía como orientador cuando no tiene hoja. */
export const GUIDE_NAV = "guide";

/** Guía de hoy: sus datos, con la clave y lo pactado, o null. */
export function currentGuide(journey = getJourney()) {
  const g = journey.guide;
  return g?.id && GUIDES[g.id] ? { key: g.id, ...GUIDES[g.id], fee: g.fee ?? GUIDES[g.id].fee, since: g.since ?? null, paidUntil: g.paidUntil ?? null, deal: !!g.deal, loyalty: g.loyalty ?? loyaltyMax() / 2 } : null;
}
export const guideName = (key) => loc(`Guides.${key}.Name`);

/** Su hoja en el mundo, si la hay. */
export const guideActor = (key) => (GUIDES[key] ? (game.actors?.contents ?? []).find(a => a.type === "npc" && GUIDES[key].match.test(a.name ?? "")) ?? null : null);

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
  const def = GUIDES[key], mine = getJourney().prices?.[key];
  return def ? { fee: mine?.fee ?? def.fee, days: mine?.days ?? def.advance[0], gp: mine?.gp ?? def.advance[1] } : null;
}
const amount = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);

/**
 * Contrata a un guía. `terms`: «advance» (paga `gp` y cubre `days`), «daily» (se le debe cada día) o «deal» (trabaja por
 * otra cosa). Sin cifras, las de `guidePrice`. `charge`: descontarlo del fondo del grupo. Lo pactado se recuerda.
 */
export async function hireGuide(key, terms = "advance", { fee, days, gp, charge = true } = {}) {
  if (!GUIDES[key]) return null;
  const day = getDay(), p = guidePrice(key), rate = amount(fee ?? p.fee), up = terms === "advance";
  const span = up ? Math.max(0, Math.round(Number(days ?? p.days) || 0)) : 0, total = up ? amount(gp ?? p.gp) : 0;
  await updateJourney({
    guide: { id: key, since: day, paidUntil: span ? day + span - 1 : null, deal: terms === "deal", fee: rate, loyalty: Math.round(loyaltyMax() / 2) },
    ...(up ? { prices: { [key]: { fee: rate, days: span, gp: total } } } : {})
  });
  if (total) await chargeParty(total, key, charge);
  await log("guide", loc("Guides.Log.Hired", { name: guideName(key) }));
  Hooks.callAll(`${MODULE_ID}.deed`, "hired", { a: guideName(key) });
  await sayCard(key, "hello");
  return currentGuide();
}

export async function dismissGuide() {
  const g = currentGuide();
  if (!g) return false;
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

/* -------------------------------------------- */
/*  Lealtad (regla opcional de la Guía del DM)  */
/* -------------------------------------------- */

/** Tope: el Carisma más alto del grupo (como mucho 20). Un guía empieza con la mitad. */
export function loyaltyMax() {
  const cha = members().filter(a => a.type === "character").map(a => Number(a.system?.abilities?.cha?.value) || 10);
  return Math.min(20, Math.max(10, ...cha));
}
/** «firm» (10 o más: los sigue adonde sea), «wary» (espera fuera de lo peor) o «gone» (0: huye para salvarse). */
export const loyaltyState = (n) => (n >= 10 ? "firm" : n > 0 ? "wary" : "gone");
/** Lo que la mueve, con su dado. */
export const LOYALTY_MOVES = Object.freeze({ help: "1d4", against: "-1d4", harm: "-2d4" });

export async function changeLoyalty(move) {
  const g = currentGuide(), f = LOYALTY_MOVES[move];
  if (!g || !f) return null;
  const n = (await new Roll(f).evaluate()).total, before = Math.round(g.loyalty), loyalty = Math.min(loyaltyMax(), Math.max(0, before + n));
  await updateJourney({ guide: { loyalty } });
  const text = loc("Guides.Loyalty.Log", { name: guideName(g.key), before, now: loyalty, state: loc(`Guides.Loyalty.${loyaltyState(loyalty)}`) });
  await postCard(card({ icon: "fa-solid fa-handshake-angle", kind: "guide", tone: n > 0 ? "good" : "bad", title: guideName(g.key), subtitle: loc("Guides.OnlyGM"), body: `<p>${esc(text)}</p>` }), { gmOnly: true, flags: { kind: "guideCue" } });
  return loyalty;
}

/* -------------------------------------------- */
/*  Lo que aporta                               */
/* -------------------------------------------- */

/** Partes de CD del guía para esa tirada: `[{ label, value }]`. */
export function guideParts(kind, { zone } = {}, g = currentGuide()) {
  if (!g) return [];
  return g.dc.filter(p => p.kinds.includes(kind) && (!p.zones || p.zones.includes(zone))).map(p => ({ label: guideName(g.key), value: p.value }));
}
/** Un número suyo: watchDay, watchNight, day, night, undead, shelter, fire, herb. */
export const guideNumber = (field, g = currentGuide()) => Number(g?.[field]) || 0;

/* -------------------------------------------- */
/*  Lo que dice                                 */
/* -------------------------------------------- */

/** Momento del que habla al empezar el día: el suceso, el rastro que pisan o el cielo. */
export function remarkFor(weather, { low = false, scar = false } = {}) {
  if (low) return "low";
  const tone = EVENT_TONE[weather?.event];
  if (tone) return tone === "jade" ? "good" : "bad";
  if (scar) return "scar";
  return ["clear", "light", "heavy", "storm"].includes(weather?.sky) ? weather.sky : "clear";
}

/** Su frase para ese momento, o "" si no hay guía. */
export function guideSays(moment, g = currentGuide()) {
  return g ? loc(`Guides.${g.key}.Say.${moment}`) : "";
}
/** La frase con su nombre, para meterla en otra tarjeta. */
export const remarkHTML = (moment, g = currentGuide()) => (g ? `<p class="exp-remark"><i class="${esc(g.icon)}" inert></i> <strong>${esc(guideName(g.key))}:</strong> ${esc(guideSays(moment, g))}</p>` : "");

const sayCard = (key, moment) => postCard(card({ icon: GUIDES[key].icon, kind: "guide", title: guideName(key), subtitle: loc(`Guides.${key}.Title`),
  body: `<p>${esc(loc(`Guides.${key}.Say.${moment}`))}</p>` }), { flags: { kind: "guide" } });

/** Al empezar el día, solo para el DJ: lo que trama el guía (cada tantos días) y si hay que pagarle. */
export async function guideCue(day = getDay()) {
  const g = currentGuide();
  if (!g) return null;
  const n = day - (g.since ?? day), debt = guideDebt(g, day);
  const secret = n > 0 && g.cue?.every && n % g.cue.every === 0;
  const owes = debt > 0 && debt % 5 === 0;
  if (!secret && !owes) return null;
  const body = (secret ? `<p>${esc(loc(`Guides.${g.key}.Cue`))}</p>` : "") + (owes ? `<p class="exp-bad">${esc(loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: amount(debt * g.fee) }))}</p>` : "");
  await postCard(card({ icon: "fa-solid fa-user-secret", kind: "guide", title: guideName(g.key), subtitle: loc("Guides.OnlyGM"), body }), { gmOnly: true, flags: { kind: "guideCue" } });
  return { secret, owes };
}

/* -------------------------------------------- */
/*  Elegir guía                                 */
/* -------------------------------------------- */

/** Cuadro para elegir guía, por precio, con lo que ofrece cada uno (y, para el DJ, lo que calla). Luego, el pago. */
export async function chooseGuide() {
  const now = currentGuide()?.key ?? null;
  const row = (k) => {
    const p = guidePrice(k);
    return `<label class="exp-guide-pick"><input type="radio" name="guide" value="${k}"${k === (now ?? GUIDE_KEYS[0]) ? " checked" : ""}>`
      + `<span class="exp-guide-face"><i class="${GUIDES[k].icon}" inert></i></span><span class="exp-guide-info"><strong>${esc(guideName(k))}</strong> <em>${esc(loc(`Guides.${k}.Title`))}</em>`
      + `<span class="exp-guide-price">${esc(loc("Guides.Fee", { gp: p.fee, days: p.days, total: p.gp }))}</span>`
      + `<span class="is-perk">${esc(loc(`Guides.${k}.Perk`))}</span><span class="is-flaw">${esc(loc(`Guides.${k}.Flaw`))}</span><span>${esc(loc(`Guides.${k}.Deal`))}</span>`
      + `<details><summary>${esc(loc("Guides.OnlyGM"))}</summary>${esc(loc(`Guides.${k}.Secret`))}</details></span></label>`;
  };
  const list = [1, 2, 3, 4, 5].map(t => `<h4 class="exp-guide-tier">${esc(loc(`Guides.Tier.${t}`))}</h4>${GUIDE_KEYS.filter(k => GUIDES[k].tier === t).map(row).join("")}`).join("");
  const pick = (terms) => (ev, button) => ({ key: button.form.elements.guide.value, terms });
  const answer = await expDialog("wait", {
    title: loc("Guides.Choose"), icon: "fa-solid fa-person-hiking", width: 640, lead: loc("Guides.ChooseLead"), content: `<div class="exp-guide-list">${list}</div>`,
    buttons: [
      { action: "advance", label: loc("Guides.HireAdvance"), icon: "fa-solid fa-coins", default: true, callback: pick("advance") },
      { action: "daily", label: loc("Guides.HireDaily"), icon: "fa-solid fa-calendar-day", callback: pick("daily") },
      { action: "deal", label: loc("Guides.HireDeal"), icon: "fa-solid fa-handshake", callback: pick("deal") }
    ]
  });
  if (!answer?.key) return null;
  if (answer.terms !== "advance") return hireGuide(answer.key, answer.terms);
  const deal = await askPayment({ key: answer.key, ...guidePrice(answer.key), label: loc("Guides.HirePay"), lead: loc("Guides.PayLeadHire", { name: guideName(answer.key) }) });
  return deal ? hireGuide(answer.key, "advance", deal) : null;
}

/**
 * Cuadro de pago: tarifa por día, días que cubre y monto. Al cambiar la tarifa o los días, el monto se recalcula; se puede
 * poner otro a mano. Devuelve `{ fee, days, gp, charge }` o null.
 */
export async function askPayment({ key, fee, days, gp, label, lead }) {
  const have = Number(party()?.system?.currency?.gp) || 0;
  const field = (name, text, value, step) => `<label class="xp-field">${esc(text)}<input type="number" name="${name}" value="${value}" min="0" step="${step}"></label>`;
  const answer = await expDialog("prompt", {
    title: loc("Guides.PayTitle", { name: guideName(key) }), icon: "fa-solid fa-coins", width: 480, lead,
    content: `<div class="xp-fields exp-pay">${field("fee", loc("Guides.PayFee"), fee, "any")}${field("days", loc("Guides.PayDays"), days, 1)}${field("gp", loc("Guides.PayAmount"), gp, "any")}</div>`
      + `<label class="xp-check"><input type="checkbox" name="charge" checked> ${esc(loc("Guides.PayCharge", { gp: have }))}</label>`,
    render: (_ev, dialog) => {
      const root = dialog?.element ?? dialog, [rate, span, total] = ["fee", "days", "gp"].map(n => root?.querySelector?.(`input[name=${n}]`));
      if (!rate || !span || !total) return;
      for (const el of [rate, span]) el.addEventListener("input", () => { total.value = amount(rate.value * span.value); });
    },
    ok: { label, icon: "fa-solid fa-coins", callback: (_ev, button) => { const f = button.form.elements; return { fee: amount(f.fee.value), days: Math.round(amount(f.days.value)), gp: amount(f.gp.value), charge: f.charge.checked }; } }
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
