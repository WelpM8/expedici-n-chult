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
import { getDay, party } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** Id del guía como orientador cuando no tiene hoja. */
export const GUIDE_NAV = "guide";

/** Guía de hoy: sus datos, con la clave y lo pactado, o null. */
export function currentGuide(journey = getJourney()) {
  const g = journey.guide;
  return g?.id && GUIDES[g.id] ? { key: g.id, ...GUIDES[g.id], since: g.since ?? null, paidUntil: g.paidUntil ?? null, deal: !!g.deal } : null;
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

/** Contrata a un guía: `terms` «advance» (sus días por adelantado), «daily» o «deal» (trabaja por otra cosa). */
export async function hireGuide(key, terms = "advance") {
  if (!GUIDES[key]) return null;
  const day = getDay(), days = terms === "advance" ? GUIDES[key].advance : 0;
  await updateJourney({ guide: { id: key, since: day, paidUntil: days ? day + days - 1 : null, deal: terms === "deal" } });
  if (days) await chargeParty(days * GUIDES[key].fee, key);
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

/** Cobra al fondo del grupo si alcanza; si no, lo dice para que lo paguen a mano. */
async function chargeParty(gp, key) {
  const p = party(), have = Number(p?.system?.currency?.gp) || 0;
  const paid = have >= gp;
  if (paid) await p.update({ "system.currency.gp": have - gp });
  const text = loc(paid ? "Guides.Paid" : "Guides.PayByHand", { name: guideName(key), gp });
  await log("guide", text);
  ui.notifications?.info?.(text);
  return paid;
}

/** Paga lo que se le debe. */
export async function payGuide() {
  const g = currentGuide(), days = guideDebt(g);
  if (!days) return 0;
  await updateJourney({ guide: { paidUntil: getDay() } });
  await chargeParty(days * g.fee, g.key);
  return days * g.fee;
}

/* -------------------------------------------- */
/*  Lo que aporta                               */
/* -------------------------------------------- */

/** Partes de CD del guía para esa tirada: `[{ label, value }]`. */
export function guideParts(kind, { zone } = {}, g = currentGuide()) {
  if (!g) return [];
  return g.dc.filter(p => p.kinds.includes(kind) && (!p.zones || p.zones.includes(zone))).map(p => ({ label: guideName(g.key), value: p.value }));
}
/** Un número suyo: watchDay, watchNight, day, night, shelter, fire, herb. */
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
  const body = (secret ? `<p>${esc(loc(`Guides.${g.key}.Cue`))}</p>` : "") + (owes ? `<p class="exp-bad">${esc(loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: debt * g.fee }))}</p>` : "");
  await postCard(card({ icon: "fa-solid fa-user-secret", kind: "guide", title: guideName(g.key), subtitle: loc("Guides.OnlyGM"), body }), { gmOnly: true, flags: { kind: "guideCue" } });
  return { secret, owes };
}

/* -------------------------------------------- */
/*  Elegir guía                                 */
/* -------------------------------------------- */

/** Cuadro para elegir guía, con lo que ofrece cada uno (y, para el DJ, lo que calla). */
export async function chooseGuide() {
  const now = currentGuide()?.key ?? null;
  const rows = GUIDE_KEYS.map(k => `<label class="exp-guide-pick"><input type="radio" name="guide" value="${k}"${k === (now ?? GUIDE_KEYS[0]) ? " checked" : ""}>`
    + `<span class="exp-guide-face"><i class="${GUIDES[k].icon}" inert></i></span><span class="exp-guide-info"><strong>${esc(guideName(k))}</strong> <em>${esc(loc(`Guides.${k}.Title`))}</em>`
    + `<span class="is-perk">${esc(loc(`Guides.${k}.Perk`))}</span><span class="is-flaw">${esc(loc(`Guides.${k}.Flaw`))}</span>`
    + `<span>${esc(loc(GUIDES[k].advance ? "Guides.Fee" : "Guides.FeeDaily", { gp: GUIDES[k].fee, total: GUIDES[k].fee * GUIDES[k].advance }))} ${esc(loc(`Guides.${k}.Deal`))}</span>`
    + `<details><summary>${esc(loc("Guides.OnlyGM"))}</summary>${esc(loc(`Guides.${k}.Secret`))}</details></span></label>`).join("");
  const pick = (terms) => (ev, button) => ({ key: button.form.elements.guide.value, terms });
  const answer = await expDialog("wait", {
    title: loc("Guides.Choose"), icon: "fa-solid fa-person-hiking", width: 640, lead: loc("Guides.ChooseLead"), content: `<div class="exp-guide-list">${rows}</div>`,
    buttons: [
      { action: "advance", label: loc("Guides.HireAdvance"), icon: "fa-solid fa-coins", default: true, callback: pick("advance") },
      { action: "daily", label: loc("Guides.HireDaily"), icon: "fa-solid fa-calendar-day", callback: pick("daily") },
      { action: "deal", label: loc("Guides.HireDeal"), icon: "fa-solid fa-handshake", callback: pick("deal") }
    ]
  });
  if (!answer?.key) return null;
  return hireGuide(answer.key, answer.terms);
}

