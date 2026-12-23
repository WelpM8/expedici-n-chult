/**
 * Las ventanas del guía: elegirlo (lista a la izquierda, ficha a la derecha), su ficha para los jugadores y su sección en el
 * Panel. Solo pintan: lo que hacen está en guides.mjs, guide-bond.mjs y guide-favors.mjs.
 */
import { loc } from "../constants.mjs";
import { GUIDES, GUIDE_KEYS } from "../data/guides.mjs";
import { FAVOR_AT, GESTURES, GOAL_STEPS, LOYAL_AT, LOYALTY_MOVES, bondOf, bondsOn, isLoyal, legacyKeys, loyaltyMax, loyaltyState } from "../guide-bond.mjs";
import { favorRest, favorState } from "../guide-favors.mjs";
import { askPayment, currentGuide, dismissGuide, guideActor, guideDebt, guideName, guidePrice, hasGuide, hireGuide, noGuideText } from "../guides.mjs";
import { getDay } from "../toa.mjs";
import { expDialog, xpBtn, xpChip, xpIconBtn } from "../ui.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const G = (key, k) => loc(`Guides.${key}.${k}`);
/** Tras dos puntos, en minúscula. */
const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const label = (k) => loc(`Guides.Label.${k}`);
const act = (key, icon, text, { primary = false, data = {}, disabled = false, cls = "" } = {}) => xpBtn({ action: "panelAction", icon, label: text, primary, disabled, cls, tip: game.i18n?.has?.(`EXP.Tip.${key}`) ? loc(`Tip.${key}`) : "", data: { key, ...data } });
const small = (key, icon, tip, data = {}) => xpIconBtn({ action: "panelAction", icon, tip, data: { key, ...data } });

/**
 * Cara del guía: su retrato o su icono. Con `n` y `max` (solo el DJ), la lealtad es el aro de alrededor.
 */
export function guideFace(key, { n = null, max = 20, size = "" } = {}) {
  const img = guideActor(key)?.img, ring = n == null ? "" : ` style="--xg-fill:${Math.round(100 * n / max)}%"`;
  return `<span class="xg-face${size ? ` is-${size}` : ""}${n == null ? "" : ` has-ring is-${loyaltyState(bondOf(key))}`}"${ring}><span>${img ? `<img src="${esc(img)}" alt="">` : `<i class="${GUIDES[key].icon}" inert></i>`}</span></span>`;
}

/** Renglón de la ficha: qué es, cómo se llama y qué hace. */
const row = (kind, icon, name, html, title = "") => `<div class="xg-row is-${kind}"><i class="fa-solid ${icon}" inert></i><div><h5>${esc(name)}${title ? ` <strong>${esc(title)}</strong>` : ""}</h5>${html}</div></div>`;
const p = (text, cls = "") => `<p${cls ? ` class="${cls}"` : ""}>${esc(text)}</p>`;

/** Lo que lo hace único: don, pega, favor y gustos. `loyal`: ya confía (la pega no cuenta y el favor es mejor). */
export function traitsHTML(key, { loyal = false, gm = false, favor = true } = {}) {
  const def = GUIDES[key], on = bondsOn();
  const likes = (list, k) => `<span class="xg-likes">${esc(label(k))}: ${esc(list.map(x => loc(`Guides.Loyalty.Like.${x}`)).join(", "))}.</span>`;
  return row("gift", "fa-star", label("Perk"), p(G(key, "Perk")))
    + row(loyal ? "freed" : "flaw", loyal ? "fa-heart-circle-check" : "fa-triangle-exclamation", label("Flaw"), p(loyal ? G(key, "FlawGone") : G(key, "Flaw")))
    + (on && favor ? row("favor", "fa-hand-sparkles", label("Favor"), p(`${G(key, "Favor")} ${loc("Guides.Every", { n: def.favor.rest })}`)
      + p(`${loc(gm ? "Guides.Loyal" : "Guides.LoyalPublic")} ${low(G(key, "FavorLoyal"))}`, loyal ? "is-on" : "xp-sub"), G(key, "FavorName")) : "")
    + (on ? `<p class="xg-tastes">${likes(def.likes, "Likes")} ${likes(def.dislikes, "Dislikes")}</p>` : "");
}

const priceText = (key) => { const x = guidePrice(key); return loc("Guides.Fee", { gp: x.fee, days: x.days, total: x.gp }); };

/* -------------------------------------------- */
/*  Elegir                                      */
/* -------------------------------------------- */

/** Ficha entera para elegirlo (solo el DJ). */
function dossierHTML(key, shown) {
  const b = bondOf(key), on = bondsOn();
  return `<article class="xg-dossier" data-guide="${key}"${shown ? "" : " hidden"}><header>${guideFace(key, { size: "big" })}<div><h4>${esc(guideName(key))}</h4><p>${esc(G(key, "Title"))}</p><p class="xg-price">${esc(priceText(key))}</p></div></header>`
    + `<blockquote class="exp-read">${esc(G(key, "Say.hello"))}</blockquote>`
    + (on && b.known ? `<p class="xg-known"><i class="fa-solid fa-handshake-angle" inert></i> ${esc(loc("Guides.KnownFrom", { n: b.loyalty }))}</p>` : "")
    + traitsHTML(key, { loyal: isLoyal(b), gm: true }) + row("deal", "fa-handshake", label("Deal"), p(G(key, "Deal")))
    + `<details><summary><i class="fa-solid fa-user-secret" inert></i> ${esc(loc("Guides.OnlyGM"))}</summary>${p(G(key, "Secret"))}`
    + (on ? `<p><strong>${esc(label("Goal"))}: ${esc(G(key, "Goal"))}.</strong></p><ol>${[1, 2, 3].map(n => `<li>${esc(G(key, `Goal${n}`))}</li>`).join("")}</ol><p><strong>${esc(label("Legacy"))}: ${esc(G(key, "LegacyName"))}.</strong> ${esc(G(key, "Legacy"))}</p>` : "")
    + `</details></article>`;
}

const NONE = "none";
/** Ir sin guía: lo que pesa y lo que se quedan. */
function aloneHTML(shown) {
  const cost = noGuideText({ anywhere: true }), legacies = legaciesHTML();
  return `<article class="xg-dossier" data-guide="${NONE}"${shown ? "" : " hidden"}><header><span class="xg-face is-big"><span><i class="fa-solid fa-person-walking-luggage" inert></i></span></span><div><h4>${esc(loc("Guides.Without.Title"))}</h4><p>${esc(loc("Guides.Without.Sub"))}</p></div></header>`
    + (cost ? row("flaw", "fa-triangle-exclamation", label("Flaw"), p(`${cost}.`) + p(loc("Guides.Without.Known"), "xp-sub")) : p(loc("Guides.Without.Off")))
    + row("gift", "fa-star", label("Perk"), p(loc("Guides.Without.Perk")))
    + (legacies ? `<h5>${esc(loc("Guides.LegaciesTitle"))}</h5>${legacies}` : "") + `</article>`;
}

/** Cuadro para elegir guía, por precio. Luego, si se paga por adelantado, el pago. */
export async function chooseGuide() {
  const hired = currentGuide()?.key ?? null, now = hired ?? NONE;
  const item = (k) => `<label class="xg-item"><input type="radio" name="guide" value="${k}"${k === now ? " checked" : ""}>${guideFace(k)}<span><strong>${esc(guideName(k))}</strong><small>${esc(loc("Guides.PerDay", { gp: guidePrice(k).fee }))}</small></span></label>`;
  const list = [1, 2, 3, 4, 5].map(t => `<h4>${esc(loc(`Guides.Tier.${t}`))}</h4>${GUIDE_KEYS.filter(k => GUIDES[k].tier === t).map(item).join("")}`).join("");
  const alone = `<label class="xg-item"><input type="radio" name="guide" value="${NONE}"${now === NONE ? " checked" : ""}><span class="xg-face"><span><i class="fa-solid fa-person-walking-luggage" inert></i></span></span><span><strong>${esc(loc("Guides.Without.Title"))}</strong><small>${esc(loc("Guides.Without.Free"))}</small></span></label>`;
  const pick = (terms) => (ev, button) => ({ key: button.form.elements.guide.value, terms });
  const answer = await expDialog("wait", {
    title: loc("Guides.Choose"), icon: "fa-solid fa-person-hiking", width: 860, lead: loc("Guides.ChooseLead"), classes: ["exp-guide-dialog"],
    content: `<div class="xg-choose"><div class="xg-list" role="radiogroup" aria-label="${esc(loc("Guides.Choose"))}">${alone}${list}</div><div class="xg-detail">${aloneHTML(now === NONE)}${GUIDE_KEYS.map(k => dossierHTML(k, k === now)).join("")}</div></div>`,
    render: (_ev, dialog) => {
      const root = dialog?.element ?? dialog, box = root?.querySelector?.(".xg-detail");
      // Con «Sin guía» solo vale ese botón, y con un guía, los de contratar.
      const match = (key) => { for (const b of root?.querySelectorAll?.("button[data-action]") ?? []) if (["advance", "daily", "deal", "alone"].includes(b.dataset.action)) b.hidden = (b.dataset.action === "alone") !== (key === NONE); };
      match(now);
      for (const radio of root?.querySelectorAll?.(".xg-list input") ?? []) radio.addEventListener("change", () => {
        for (const d of box.querySelectorAll(".xg-dossier")) d.hidden = d.dataset.guide !== radio.value;
        box.scrollTop = 0;
        match(radio.value);
      });
    },
    buttons: [
      { action: "advance", label: loc("Guides.HireAdvance"), icon: "fa-solid fa-coins", default: true, callback: pick("advance") },
      { action: "daily", label: loc("Guides.HireDaily"), icon: "fa-solid fa-calendar-day", callback: pick("daily") },
      { action: "deal", label: loc("Guides.HireDeal"), icon: "fa-solid fa-handshake", callback: pick("deal") },
      { action: "alone", label: loc("Guides.Without.Go"), icon: "fa-solid fa-person-walking-luggage", callback: () => ({ key: NONE }) }
    ]
  });
  if (!answer?.key) return null;
  // Enter con «Sin guía» marcado cae en el botón por defecto: vale lo marcado.
  if (answer.key === NONE) { if (hired) await dismissGuide(); return null; }
  if (answer.terms !== "advance") return hireGuide(answer.key, answer.terms);
  const deal = await askPayment({ key: answer.key, ...guidePrice(answer.key), label: loc("Guides.HirePay"), lead: loc("Guides.PayLeadHire", { name: guideName(answer.key) }) });
  return deal ? hireGuide(answer.key, "advance", deal) : null;
}

/* -------------------------------------------- */
/*  Ficha para todos                            */
/* -------------------------------------------- */

/** Legados ya ganados, como fichas. */
export const legaciesHTML = () => { const k = legacyKeys(); return k.length ? `<div class="xp-chips">${k.map(x => xpChip({ icon: GUIDES[x].icon, label: G(x, "LegacyName"), tone: "jade", tip: `${G(x, "Legacy")} ${loc("Guides.LegacyFrom", { name: guideName(x) })}` })).join("")}</div>` : ""; };

/** Lo que cualquiera puede saber del guía: sin lealtad, meta ni secretos. */
export function sheetHTML(g = currentGuide()) {
  if (!g) return "";
  const legacies = legaciesHTML();
  return `<article class="xg-dossier"><header>${guideFace(g.key, { size: "big" })}<div><h4>${esc(guideName(g.key))}</h4><p>${esc(G(g.key, "Title"))}</p></div></header>${traitsHTML(g.key, { loyal: g.loyal })}`
    + (legacies ? `<h5>${esc(loc("Guides.LegaciesTitle"))}</h5>${legacies}` : "") + `</article>`;
}
export async function openGuideSheet() {
  const g = currentGuide();
  if (!g) return null;
  return expDialog("prompt", { title: loc("Guides.Sheet"), icon: "fa-solid fa-person-hiking", width: 520, content: sheetHTML(g), ok: { label: loc("Guides.Close"), icon: "fa-solid fa-check" } });
}

/* -------------------------------------------- */
/*  Sección del Panel                           */
/* -------------------------------------------- */

/** Barra de lealtad con las marcas de 5 y 10, los gestos y lo que la movió ayer. */
function loyaltyHTML(g) {
  const max = loyaltyMax(), state = loyaltyState(g), mark = (n) => `<span class="xg-mark" style="left:${100 * n / max}%"></span>`;
  const trust = g.trust ? loc(g.trust > 0 ? "Guides.Loyalty.Trust" : "Guides.Loyalty.TrustDown", { n: Math.abs(g.trust) }) : loc("Guides.Loyalty.TrustZero");
  const last = g.last?.delta ? ` ${loc(g.last.delta > 0 ? "Guides.Loyalty.LastUp" : "Guides.Loyalty.LastDown", { why: g.last.why.map(k => loc(`Guides.Loyalty.Like.${k}`)).join(", ") })}` : "";
  const pips = Array.from({ length: GESTURES }, (_, i) => `<span class="${i < Math.abs(g.trust) ? (g.trust > 0 ? "is-up" : "is-down") : ""}"></span>`).join("");
  const moves = { help: "fa-hand-holding-heart", against: "fa-thumbs-down", harm: "fa-heart-crack" };
  return `<div class="xg-loyalty is-${state}"><div class="xg-loyalty-head"><strong>${esc(loc(`Guides.Loyalty.State.${state}`))}</strong><span>${esc(loc("Guides.Loyalty.Title", { n: g.loyalty, max }))}</span></div>`
    + `<div class="xg-meter" role="img" aria-label="${esc(loc("Guides.Loyalty.Title", { n: g.loyalty, max }))}"><span style="width:${100 * g.loyalty / max}%"></span>${[FAVOR_AT, LOYAL_AT].filter(n => n < max).map(mark).join("")}</div>`
    + p(loc(`Guides.Loyalty.${state}`)) + `<p class="xp-sub"><span class="xg-pips" aria-hidden="true">${pips}</span> ${esc(trust + last)}</p>`
    + `<div class="xp-row-btns">${Object.entries(LOYALTY_MOVES).map(([move, die]) => act("guideLoyalty", `fa-solid ${moves[move]}`, `${loc(`Guides.Loyalty.Move.${move}`)} (${die.replace("-", "−")})`, { data: { move } })).join("")}</div></div>`;
}

/** Su favor, con el botón y cuándo vuelve a estar listo. */
function favorHTML(g) {
  const st = favorState(g);
  if (!st) return "";
  return `<div class="xg-favor${st.ready ? " is-ready" : ""}"><i class="fa-solid fa-hand-sparkles" inert></i><div><h5>${esc(label("Favor"))} <strong>${esc(G(g.key, "FavorName"))}</strong></h5>${p(`${G(g.key, "Favor")}${g.loyal ? ` ${G(g.key, "FavorLoyal")}` : ""} ${loc("Guides.Every", { n: favorRest(g) })}`)}`
    + (st.ready ? "" : `<p class="xp-sub">${esc(st.label)}.</p>`) + `</div>`
    + `<div class="xg-favor-btns">${act("guideFavor", g.icon, loc("Guides.Favor.Use"), { primary: st.ready, disabled: !st.ready })}${g.favorDay != null && st.wait ? small("guideFavorReset", "fa-solid fa-arrow-rotate-left", loc("Guides.Favor.Reset")) : ""}</div></div>`;
}

/** Los tres pasos de su meta. */
function goalHTML(g) {
  const steps = [1, 2, 3].map(n => `<li class="${n <= g.goal ? "is-done" : n === g.goal + 1 ? "is-now" : ""}"><i class="${n <= g.goal ? "fa-solid fa-circle-check" : "fa-regular fa-circle"}" inert></i><span>${esc(G(g.key, `Goal${n}`))}</span></li>`).join("");
  return `<div class="xg-goal"><h5>${esc(label("Goal"))} <strong>${esc(G(g.key, "Goal"))}</strong></h5><ol>${steps}</ol>`
    + `<p class="xp-sub">${esc(`${label("Legacy")}: ${G(g.key, "LegacyName")}. ${G(g.key, "Legacy")}`)}</p>`
    + `<div class="xp-row-btns">${g.goal < GOAL_STEPS ? act("guideGoal", "fa-solid fa-check", loc("Guides.Loyalty.GoalDo")) : `<span class="xg-goal-ok"><i class="fa-solid fa-gem" inert></i> ${esc(loc("Guides.Loyalty.GoalDone"))}</span>`}${g.goal ? small("guideGoalUndo", "fa-solid fa-arrow-rotate-left", loc("Guides.Loyalty.GoalUndo")) : ""}</div></div>`;
}

/** Lo que les pesa ir solos hoy, o por qué hoy no. */
function alonePenalty() {
  const now = noGuideText(), always = noGuideText({ anywhere: true });
  return now ? `<p class="is-owed">${esc(now)}.</p>` : always && !hasGuide() ? `<p class="xp-sub">${esc(loc("Guides.Without.Here"))}</p>` : "";
}

/** Tarjeta del guía en el Panel. `compact` (pestaña Plan): quién es, el pago y su favor. */
export function guideCardHTML({ compact = false } = {}) {
  const g = currentGuide(), legacies = compact ? "" : legaciesHTML();
  const kept = legacies ? `<div class="xg-legacies"><h5>${esc(loc("Guides.LegaciesTitle"))}</h5>${legacies}</div>` : "";
  if (!g) return `<div class="exp-guide-now is-empty"><div><p>${esc(loc("Guides.None"))}</p>${alonePenalty()}</div>${act("guideChoose", "fa-solid fa-person-hiking", loc("Guides.Choose"))}</div>${kept}`;
  const debt = guideDebt(g), on = bondsOn();
  const pay = g.deal ? loc("Guides.Working") : debt ? loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: Math.round(debt * g.fee * 100) / 100 }) : loc("Guides.PaidUntil", { day: g.paidUntil ?? getDay() });
  const head = `<header class="xg-head">${guideFace(g.key, on ? { n: g.loyalty, max: loyaltyMax(), size: "big" } : { size: "big" })}<div><h4>${esc(guideName(g.key))}</h4><p>${esc(G(g.key, "Title"))}</p><p class="${debt ? "is-owed" : "xp-sub"}">${esc(pay)}</p></div>`
    + `<div class="exp-guide-btns">${act("guidePay", "fa-solid fa-coins", loc("Guides.Pay"), { primary: !!debt })}${small("guideChoose", "fa-solid fa-arrows-rotate", loc("Guides.Change"))}${small("guideLeave", "fa-solid fa-person-walking-arrow-right", loc("Guides.Leave"))}</div></header>`;
  if (compact) return `<div class="xg-card">${head}${favorHTML(g)}</div>`;
  return `<div class="xg-card">${head}${favorHTML(g)}<div class="xg-traits">${traitsHTML(g.key, { loyal: g.loyal, gm: true, favor: false })}</div>`
    + `<div class="xg-gm"><h5 class="xg-only"><i class="fa-solid fa-user-secret" inert></i> ${esc(loc("Guides.OnlyGM"))}</h5>`
    + (on ? `<div class="xg-cols">${loyaltyHTML(g)}${goalHTML(g)}</div>` : "")
    + `<details><summary>${esc(label("Secret"))}</summary>${p(G(g.key, "Secret"))}${p(G(g.key, "Deal"))}${p(loc("Guides.SharesXP"), "xp-sub")}</details></div></div>${kept}`;
}
