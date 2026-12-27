/**
 * Las ventanas del guía: elegirlo (lista a la izquierda, ficha a la derecha), su ficha para los jugadores y su sección en el
 * Panel. Solo pintan: lo que hacen está en guides.mjs, guide-bond.mjs y guide-favors.mjs.
 */
import { loc } from "../constants.mjs";
import { GUIDES, GUIDE_KEYS, NEED_KEYS, TIERS, guideHelps } from "../data/guides.mjs";
import { bringGuide, canBring } from "../cast-pack.mjs";
import { FAVOR_AT, GESTURES, GOAL_STEPS, LOYAL_AT, LOYALTY_MOVES, PATH_AT, bondOf, bondsOn, canChoosePath, isLoyal, legacyKeys, loyaltyMax, loyaltyState, trustMove } from "../guide-bond.mjs";
import { favorRest, favorState } from "../guide-favors.mjs";
import { dailyTrail, giantsOdds, giantsTrail, TRAIL_MAX } from "../giants.mjs";
import { askPayment, choosePath, currentGuide, dismissGuide, guideDebt, guideImg, guideName, guidePrice, hasGuide, hireGuide, noGuideText, numbersOf, pathBlocked, proposePath, resetGuides, tarotName, cardsToday } from "../guides.mjs";
import { cardOfGuide, openGuideCard, showGuideCard } from "../guide-cards.mjs";
import { KNOWS, KNOWS_DC, PLACE_KEYS, knowsPlace } from "../data/guide-places.mjs";
import { destinationPlace, placeName, placeSays, placesOnMap, tellPlaces } from "../guide-places.mjs";
import { setDestination } from "../route.mjs";
import { cardFace, readingDue, tarotLevel } from "../tarot.mjs";
import { cardOf } from "../data/tarot.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { getDay } from "../toa.mjs";
import { expDialog, xpBtn, xpChip, xpIconBtn } from "../ui.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const G = (key, k) => loc(`Guides.${key}.${k}`);
/** Tras dos puntos, en minúscula. */
const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const label = (k) => loc(`Guides.Label.${k}`);
const act = (key, icon, text, { primary = false, data = {}, disabled = false, cls = "", tip = "" } = {}) => xpBtn({ action: "panelAction", icon, label: text, primary, disabled, cls, tip: tip || (game.i18n?.has?.(`EXP.Tip.${key}`) ? loc(`Tip.${key}`) : ""), data: { key, ...data } });
const small = (key, icon, tip, data = {}) => xpIconBtn({ action: "panelAction", icon, tip, data: { key, ...data } });

/**
 * Cara del guía: su retrato o su icono. Con `n` y `max` (solo el DJ), la lealtad es el aro de alrededor.
 */
export function guideFace(key, { n = null, max = 20, size = "" } = {}) {
  const img = guideImg(key), ring = n == null ? "" : ` style="--xg-fill:${Math.round(100 * n / max)}%"`;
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

/* -------------------------------------------- */
/*  Los lugares que conoce                      */
/* -------------------------------------------- */

const HOW = { sure: ["Sure", "fa-location-dot"], heard: ["Heard", "fa-ear-listen"], quiet: ["Quiet", "fa-comment-slash"] };
const hexesText = (n) => (n === null || n === undefined ? "" : n === 0 ? loc("Guides.Knows.Here") : loc(n === 1 ? "Guides.Knows.HexesOne" : "Guides.Knows.Hexes", { n }));
/** Pone ese lugar como destino del grupo. */
export async function goToPlace(hex, place) {
  const name = placesOnMap()[place]?.label ?? placeName(place);
  await setDestination(hex, name);
  ui.notifications?.info?.(loc("Guides.Knows.Gone", { place: name }));
}
/**
 * Una lista de lugares con lo que dice de cada uno. `map`: dónde están y a cuántos hexágonos, con su botón para ir (solo el DJ).
 * `panel`: los botones van por las acciones del Panel; si no, los enchufa `wirePlaces`.
 */
function placeList(key, how, { map = null, panel = false } = {}) {
  const list = KNOWS[key][how], to = map ? destinationPlace() : null, [title, icon] = HOW[how];
  if (!list.length) return "";
  const go = (k) => { const at = map?.[k], data = { hex: at?.key, place: k }, tip = loc("Guides.Knows.Go", { place: at?.label ?? "" }); return !at || k === to ? "" : panel ? small("guideGo", "fa-solid fa-route", tip, data) : `<button type="button" class="exp-icon xp-icon-btn" data-xg-go="${k}" data-hex="${at.key}" data-tooltip="${esc(tip)}" aria-label="${esc(tip)}"><i class="fa-solid fa-route" inert></i></button>`; };
  return `<section class="xg-places is-${how}"><h5><i class="fa-solid ${icon}" inert></i> ${esc(loc(`Guides.Knows.${title}`))}</h5><ul>${list.map(k => `<li${k === to ? ` class="is-dest"` : ""}><div><strong>${esc(placeName(k))}</strong>${map?.[k] ? `<small>${esc(hexesText(map[k].hexes))}</small>` : ""}<p>${esc(placeSays(key, k))}</p></div>${go(k)}</li>`).join("")}</ul></section>`;
}
/** Lo que cualquiera puede saber: adónde los lleva y de qué ha oído hablar. */
export const placesHTML = (key, opts) => placeList(key, "sure", opts) + placeList(key, "heard", opts) + p(loc("Guides.Knows.Rule", { sure: -KNOWS_DC.sure, heard: -KNOWS_DC.heard }), "xp-sub");
/** Lo que se calla (solo el DJ), y si ya lo contaría. */
const quietHTML = (key, loyal, opts) => (KNOWS[key].quiet.length ? placeList(key, "quiet", opts) + (bondsOn() ? p(loc(loyal ? "Guides.Knows.QuietAwake" : "Guides.Knows.QuietAsleep"), "xp-sub") : "") : "");
/** Da vida a «poner como destino» y a «contarlo en el chat» de un cuadro. */
function wirePlaces(root) {
  const safely = (fn) => async (ev) => { const b = ev.currentTarget; b.disabled = true; try { await fn(b); } catch (err) { ui.notifications?.error?.(err.message); } b.disabled = false; };
  for (const b of root?.querySelectorAll?.("[data-xg-go]") ?? []) b.addEventListener("click", safely(() => goToPlace(b.dataset.hex, b.dataset.xgGo)));
  for (const b of root?.querySelectorAll?.("[data-xg-tell]") ?? []) b.addEventListener("click", safely(() => tellPlaces(b.dataset.xgTell)));
}

/* -------------------------------------------- */
/*  Ramas                                       */
/* -------------------------------------------- */

/** Una rama con sus tres rangos: qué enseña cada uno y, debajo, lo que hace en números. `rank`: los que ya cuentan. */
function pathHTML(key, path, { rank = 0, chosen = false, closed = false, asleep = false, ask = false } = {}) {
  const at = `Paths.${path}`;
  const ranks = GUIDES[key].paths[path].map((def, i) => {
    const n = i + 1, on = chosen && n <= rank;
    // Lo que cuesta (el rastro de los gigantes) va en ámbar.
    const cost = def.trail > 0 ? numbersOf({ trail: def.trail })[0] : null;
    return `<li class="${on ? "is-on" : chosen && n === rank + 1 ? "is-next" : ""}"><span class="xg-rank" aria-hidden="true">${on ? `<i class="fa-solid fa-check" inert></i>` : n}</span><div><strong>${esc(G(key, `${at}.${n}.Name`))}</strong>${on ? "" : ` <small>${esc(loc("Guides.Paths.At", { n: PATH_AT[i] }))}</small>`}`
      + `<p>${esc(G(key, `${at}.${n}.Text`))}</p><p class="xg-nums">${numbersOf(def).map(t => `<span${t === cost ? ` class="is-cost"` : ""}>${esc(t)}</span>`).join("")}</p></div></li>`;
  }).join("");
  return `<section class="xg-path${chosen ? " is-chosen" : ""}${closed ? " is-closed" : ""}"><h5>${chosen ? "" : `<i class="fa-solid ${closed ? "fa-lock" : "fa-code-branch"}" inert></i> `}<strong>${esc(G(key, `${at}.Name`))}</strong>${closed ? ` ${esc(loc("Guides.Paths.Other"))}` : ""}</h5>${p(G(key, `${at}.Lead`))}`
    + (asleep ? `<p class="is-owed">${esc(loc("Guides.Paths.Asleep"))}</p>` : "") + (closed ? "" : `<ol>${ranks}</ol>`)
    + (ask ? `<button type="button" class="exp-btn xp-btn" data-xg-path="${path}"><i class="fa-solid fa-hand" inert></i> <span>${esc(loc(game.user.isGM ? "Guides.Paths.Choose" : "Guides.Paths.Want", { path: G(key, `${at}.Name`) }))}</span></button>` : "") + `</section>`;
}

/** Las dos ramas (con `ask`, cada una con su botón): para elegir o, con una elegida, la suya con lo que ya cuenta y la otra cerrada. */
export function pathsHTML(key, b = bondOf(key), { ask = false } = {}) {
  if (!bondsOn()) return "";
  const all = Object.keys(GUIDES[key].paths), list = b.path ? [b.path, ...all.filter(x => x !== b.path)] : all;
  return `<div class="xg-paths"><h5>${esc(loc("Guides.Paths.Title"))}. ${esc(loc(b.path ? "Guides.Paths.Chosen" : "Guides.Paths.Lead", { path: b.path ? G(key, `Paths.${b.path}.Name`) : "" }))}</h5>`
    + `<div class="xg-paths-grid${b.path ? " has-choice" : ""}">${list.map(x => pathHTML(key, x, { rank: b.rank, chosen: x === b.path, closed: !!b.path && x !== b.path, asleep: x === b.path && b.loyalty < FAVOR_AT, ask: ask && canChoosePath(b) })).join("")}</div></div>`;
}

/** El DJ elige la rama que decidió el grupo: ve las dos y pulsa una. Si no toca, dice por qué. */
export async function askPath() {
  const g = currentGuide(), no = pathBlocked(g?.key);
  if (no) { ui.notifications?.info?.(no); return null; }
  const path = await expDialog("wait", { title: loc("Guides.Paths.PickTitle", { name: guideName(g.key) }), icon: "fa-solid fa-code-branch", width: 760, lead: loc("Guides.Paths.PickLead"), classes: ["exp-guide-dialog"],
    content: `<div class="xg-card">${pathsHTML(g.key, g)}</div>`,
    buttons: Object.keys(GUIDES[g.key].paths).map(x => ({ action: `path-${x}`, label: loc("Guides.Paths.Choose", { path: G(g.key, `Paths.${x}.Name`) }), icon: "fa-solid fa-code-branch", callback: () => x })) });
  return path && GUIDES[g.key].paths[path] ? choosePath(path, g.key) : null;
}

/** El DJ: poner en el mundo la ficha del guía de ahora. */
export async function bringSheet() { const a = await bringGuide(currentGuide()?.key); a?.sheet?.render?.({ force: true }); return a; }

/** El DJ: empezar de cero con el guía de ahora o con todos. */
export async function askReset() {
  const g = currentGuide(), li = ["Loyalty", "Path", "Goal", "Keeps"].map(k => `<li>${esc(loc(`Guides.Reset.${k}`))}</li>`).join("");
  const what = await expDialog("wait", { title: loc("Guides.Reset.Title"), icon: "fa-solid fa-rotate-left", lead: loc("Guides.Reset.Lead"), content: `<ul>${li}</ul>`,
    buttons: [...(g ? [{ action: "reset-one", label: loc("Guides.Reset.One", { name: guideName(g.key) }), icon: "fa-solid fa-user", default: true, callback: () => "one" }] : []),
      { action: "reset-all", label: loc("Guides.Reset.All"), icon: "fa-solid fa-users", callback: () => "all" }, { action: "reset-no", label: loc("Guides.Reset.No"), icon: "fa-solid fa-xmark", callback: () => "no" }] });
  if (what !== "one" && what !== "all") return null;
  await resetGuides(what === "one" ? [g.key] : undefined);
  return what;
}

/** Cómo se leen los números de las fichas. */
const helpHTML = () => `<details class="xg-help"><summary><i class="fa-solid fa-circle-question" inert></i> ${esc(loc("Guides.Help.Title"))}</summary><ul>${[1, 2, 3, ...(bondsOn() ? [4, 6, 5] : [])].map(n => `<li>${esc(loc(`Guides.Help.L${n}`))}${n === 5 ? ` ${esc(loc(isMeatgrinder() ? "Guides.Trust.Meat" : "Guides.Trust.Safe"))}` : ""}</li>`).join("")}</ul></details>`;

const priceText = (key) => { if (GUIDES[key].noPay) return loc("Guides.NoFee"); const x = guidePrice(key); return loc("Guides.Fee", { gp: x.fee, days: x.days, total: x.gp }); };

/* -------------------------------------------- */
/*  Elegir                                      */
/* -------------------------------------------- */

const part = (id, html) => `<div class="xg-part" role="tabpanel" data-part="${id}"${id === "sheet" ? "" : " hidden"}>${html}</div>`;
/** Pestañas de la ficha. Se quedan donde estaban al pasar de un guía a otro. */
const tabsHTML = () => `<div class="xg-tabs" role="tablist">${["sheet", "places", ...(bondsOn() ? ["paths"] : []), "gm"].map(t => `<button type="button" role="tab" data-xg-tab="${t}" aria-selected="${t === "sheet"}">${esc(loc(`Guides.Tab.${t}`))}</button>`).join("")}</div>`;

/** Su tarjeta: el DJ la enseña a todos; en la ficha de los jugadores, cada uno la abre en su pantalla. */
const cardBtn = (key, what) => (cardOfGuide(key) ? `<button type="button" class="exp-btn xp-btn xg-card-btn" data-xg-card="${key}" data-tooltip="${esc(loc(`Cards.${what}Tip`))}"><i class="fa-solid fa-scroll" inert></i> <span>${esc(loc(`Cards.${what}`))}</span></button>` : "");
/** Da vida a los botones de tarjeta de un cuadro. */
const wireCards = (root, open) => { for (const b of root?.querySelectorAll?.("[data-xg-card]") ?? []) b.addEventListener("click", () => open(b.dataset.xgCard)); };

/** Ficha entera para elegirlo (solo el DJ). */
function dossierHTML(key, shown, map) {
  const b = bondOf(key), on = bondsOn();
  return `<article class="xg-dossier" data-guide="${key}"${shown ? "" : " hidden"}><header>${guideFace(key, { size: "big" })}<div><h4>${esc(guideName(key))}</h4><p>${esc(G(key, "Title"))}</p><p class="xg-price">${esc(priceText(key))}</p></div>${cardBtn(key, "Show")}</header>`
    + tabsHTML() + part("sheet", `<blockquote class="exp-read">${esc(G(key, "Say.hello"))}</blockquote>`
    + (on && b.known ? `<p class="xg-known"><i class="fa-solid fa-handshake-angle" inert></i> ${esc(loc("Guides.KnownFrom", { n: b.loyalty }))}</p>` : "")
      + traitsHTML(key, { loyal: isLoyal(b), gm: true }) + row("deal", "fa-handshake", label("Deal"), p(G(key, "Deal"))) + helpHTML())
    + part("places", `<div class="xg-places-head"><h5>${esc(loc("Guides.Knows.Title"))}</h5><button type="button" class="exp-btn xp-btn" data-xg-tell="${key}" data-tooltip="${esc(loc("Guides.Knows.TellTip"))}"><i class="fa-solid fa-bullhorn" inert></i> <span>${esc(loc("Guides.Knows.Tell"))}</span></button></div>${placesHTML(key, { map })}`)
    + (on ? part("paths", pathsHTML(key, b) + helpHTML()) : "")
    + part("gm", row("secret", "fa-user-secret", label("Secret"), p(G(key, "Secret"))) + quietHTML(key, isLoyal(b), { map })
      + (on ? `<p><strong>${esc(label("Goal"))}: ${esc(G(key, "Goal"))}.</strong></p><ol>${[1, 2, 3].map(n => `<li>${esc(G(key, `Goal${n}`))}</li>`).join("")}</ol><p><strong>${esc(label("Legacy"))}: ${esc(G(key, "LegacyName"))}.</strong> ${esc(G(key, "Legacy"))}</p>` : "")) + `</article>`;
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
  const hired = currentGuide()?.key ?? null, now = hired ?? NONE, map = placesOnMap();
  const item = (k) => `<label class="xg-item"><input type="radio" name="guide" value="${k}"${k === now ? " checked" : ""}>${guideFace(k, bondsOn() && bondOf(k).known ? { n: bondOf(k).loyalty, max: loyaltyMax() } : {})}<span><strong>${esc(guideName(k))}</strong><small>${esc(GUIDES[k].noPay ? loc("Guides.NoFeeShort") : loc("Guides.PerDay", { gp: guidePrice(k).fee }))}</small><small class="xg-how" data-xg-how="${k}" hidden></small></span></label>`;
  const list = TIERS.map(t => `<h4>${esc(loc(`Guides.Tier.${t}`))}</h4>${GUIDE_KEYS.filter(k => GUIDES[k].tier === t).map(item).join("")}`).join("");
  const alone = `<label class="xg-item"><input type="radio" name="guide" value="${NONE}"${now === NONE ? " checked" : ""}><span class="xg-face"><span><i class="fa-solid fa-person-walking-luggage" inert></i></span></span><span><strong>${esc(loc("Guides.Without.Title"))}</strong><small>${esc(loc("Guides.Without.Free"))}</small></span></label>`;
  const where = [...PLACE_KEYS].sort((a, b) => placeName(a).localeCompare(placeName(b), game.i18n?.lang)).map(k => `<option value="${k}">${esc(placeName(k))}${map[k] ? ` (${esc(hexesText(map[k].hexes))})` : ""}</option>`).join("");
  const pick = (terms) => (ev, button) => ({ key: button.form.elements.guide.value, terms });
  const answer = await expDialog("wait", {
    title: loc("Guides.Choose"), icon: "fa-solid fa-person-hiking", width: 860, lead: loc("Guides.ChooseLead"), classes: ["exp-guide-dialog"],
    content: `<div class="xg-needs"><span>${esc(loc("Guides.Need.Label"))}</span>${NEED_KEYS.map(n => `<button type="button" data-xg-need="${n}" aria-pressed="false">${esc(loc(`Guides.Need.${n}`))}</button>`).join("")}<label class="xg-where"><span>${esc(loc("Guides.Knows.Where"))}</span><select data-xg-where><option value="">${esc(loc("Guides.Knows.Any"))}</option>${where}</select></label></div><div class="xg-choose"><div class="xg-list" role="radiogroup" aria-label="${esc(loc("Guides.Choose"))}">${alone}${list}</div><div class="xg-detail">${aloneHTML(now === NONE)}${GUIDE_KEYS.map(k => dossierHTML(k, k === now, map)).join("")}</div></div>`,
    render: (_ev, dialog) => {
      const root = dialog?.element ?? dialog, box = root?.querySelector?.(".xg-detail");
      // Con «Sin guía» solo vale ese botón; con un guía, los de contratar, y con Artus, solo el trato.
      const match = (key) => { for (const b of root?.querySelectorAll?.("button[data-action]") ?? []) if (["advance", "daily", "deal", "alone"].includes(b.dataset.action)) b.hidden = (b.dataset.action === "alone") !== (key === NONE) || (!!GUIDES[key]?.noPay && b.dataset.action !== "deal"); };
      match(now);
      wireCards(root, showGuideCard);
      wirePlaces(root);
      for (const radio of root?.querySelectorAll?.(".xg-list input") ?? []) radio.addEventListener("change", () => {
        for (const d of box.querySelectorAll(".xg-dossier")) d.hidden = d.dataset.guide !== radio.value;
        box.scrollTop = 0;
        match(radio.value);
      });
      for (const b of box?.querySelectorAll?.("[data-xg-tab]") ?? []) b.addEventListener("click", () => {
        for (const x of box.querySelectorAll("[data-xg-tab]")) x.setAttribute("aria-selected", String(x.dataset.xgTab === b.dataset.xgTab));
        for (const x of box.querySelectorAll(".xg-part")) x.hidden = x.dataset.part !== b.dataset.xgTab;
        box.scrollTop = 0;
      });
      // «¿Qué necesitan?» y «¿Adónde van?»: apagan a quien no ayuda en eso o no conoce el sitio. De quien lo conoce dicen cómo.
      let need = "", place = "";
      const sift = () => {
        for (const x of root.querySelectorAll("[data-xg-need]")) x.setAttribute("aria-pressed", String(x.dataset.xgNeed === need));
        for (const r of root.querySelectorAll(".xg-list input")) r.closest(".xg-item").classList.toggle("is-out", (!!need && (r.value === NONE || !guideHelps(r.value, need))) || (!!place && !knowsPlace(r.value, place)));
        for (const x of root.querySelectorAll("[data-xg-how]")) { const how = place ? knowsPlace(x.dataset.xgHow, place) : null; x.hidden = !how; x.textContent = how ? loc(`Guides.Knows.${HOW[how][0]}`) : ""; }
      };
      const go = root?.querySelector?.("[data-xg-where]");
      go?.addEventListener("change", () => { place = go.value; sift(); if (place) root.querySelector(".xg-list .xg-item:not(.is-out)")?.scrollIntoView?.({ block: "nearest" }); });
      for (const b of root?.querySelectorAll?.("[data-xg-need]") ?? []) b.addEventListener("click", () => {
        need = need === b.dataset.xgNeed ? "" : b.dataset.xgNeed;
        sift();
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
  if (answer.terms !== "advance" || GUIDES[answer.key].noPay) return hireGuide(answer.key, answer.terms);
  const deal = await askPayment({ key: answer.key, ...guidePrice(answer.key), label: loc("Guides.HirePay"), lead: loc("Guides.PayLeadHire", { name: guideName(answer.key) }), quiet: GUIDES[answer.key].quiet });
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
  return `<article class="xg-dossier"><header>${guideFace(g.key, { size: "big" })}<div><h4>${esc(guideName(g.key))}</h4><p>${esc(G(g.key, "Title"))}</p></div>${cardBtn(g.key, "See")}</header>${tarotHTML()}${traitsHTML(g.key, { loyal: g.loyal })}<h5>${esc(loc("Guides.Knows.Title"))}</h5>${placesHTML(g.key)}${pathsHTML(g.key, g, { ask: true })}${helpHTML()}`
    + (legacies ? `<h5>${esc(loc("Guides.LegaciesTitle"))}</h5>${legacies}` : "") + `</article>`;
}
export async function openGuideSheet() {
  const g = currentGuide();
  if (!g) return null;
  // Cuando toca elegir rama, un jugador dice aquí cuál quieren y el DJ lo confirma en el chat.
  const render = (_ev, dialog) => {
    const root = dialog?.element ?? dialog;
    wireCards(root, openGuideCard);
    for (const b of root?.querySelectorAll?.("[data-xg-path]") ?? []) b.addEventListener("click", async () => {
      b.disabled = true;
      try { await (game.user.isGM ? choosePath : proposePath)(b.dataset.xgPath, g.key); dialog?.close?.(); }
      catch (err) { ui.notifications?.warn?.(err.message); b.disabled = false; }
    });
  };
  return expDialog("prompt", { title: loc("Guides.Sheet"), icon: "fa-solid fa-person-hiking", width: 720, content: sheetHTML(g), render, ok: { label: loc("Guides.Close"), icon: "fa-solid fa-check" } });
}

/* -------------------------------------------- */
/*  Sección del Panel                           */
/* -------------------------------------------- */

const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
/** «, −2 de confianza», si ese botón la mueve. */
const trustText = (move) => (trustMove(move) ? `, ${loc("Guides.Trust.Btn", { n: signed(trustMove(move)) })}` : "");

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
    + `<div class="xp-row-btns">${Object.entries(LOYALTY_MOVES).map(([move, die]) => act("guideLoyalty", `fa-solid ${moves[move]}`, loc("Guides.Loyalty.MoveBtn", { what: loc(`Guides.Loyalty.Move.${move}`), die: die.startsWith("-") ? die.replace("-", "−") : `+${die}`, trust: trustText(move) }), { data: { move }, tip: `${loc(`Guides.Loyalty.MoveTip.${move}`)} ${loc(trustMove(move) ? "Guides.Trust.Moves" : "Guides.Trust.Stays", { n: signed(trustMove(move)) })}` })).join("")}</div></div>`;
}

/** La confianza: lo vivido juntos, con las marcas de los rangos de su rama. */
function trustHTML(g) {
  const max = PATH_AT.at(-1), next = PATH_AT.find(n => g.shared < n), mark = (n) => `<span class="xg-mark" style="left:${100 * n / max}%"></span>`;
  const what = !next ? loc("Guides.Trust.Full") : loc(g.rank ? "Guides.Trust.Next" : "Guides.Trust.ToChoose", { n: next - g.shared, rank: g.rank + 1 });
  return `<div class="xg-loyalty xg-trust"><div class="xg-loyalty-head"><strong>${esc(loc("Guides.Trust.Title", { n: g.shared }))}</strong><span>${esc(what)}</span></div>`
    + `<div class="xg-meter" role="img" aria-label="${esc(`${loc("Guides.Trust.Title", { n: g.shared })}. ${what}`)}"><span style="width:${Math.min(100, 100 * g.shared / max)}%"></span>${PATH_AT.slice(0, -1).map(mark).join("")}</div>${p(`${loc("Guides.Trust.Hint")} ${loc(isMeatgrinder() ? "Guides.Trust.Meat" : "Guides.Trust.Safe")}`, "xp-sub")}`
    + (canChoosePath(g) ? `<div class="xp-row-btns">${act("guidePath", "fa-solid fa-code-branch", loc("Guides.Paths.Pick"), { primary: true })}</div>` : "") + `</div>`;
}

/** El rastro de los gigantes de escarcha (solo con Artus, solo el DJ). */
function giantsHTML() {
  const trail = giantsTrail(), odds = giantsOdds(trail), data = { odds, day: dailyTrail() };
  return `<div class="xg-loyalty xg-giants${odds > 0 ? " is-near" : ""}"><div class="xg-loyalty-head"><strong><i class="fa-solid fa-snowflake" inert></i> ${esc(loc("Giants.Title"))}</strong><span>${esc(loc("Giants.Label", { n: trail }))}</span></div>`
    + `<div class="xg-meter" role="img" aria-label="${esc(loc("Giants.Label", { n: trail }))}"><span style="width:${100 * trail / TRAIL_MAX}%"></span></div>${p(loc(odds > 0 ? "Giants.Hint" : "Giants.HintSafe", data), "xp-sub")}`
    + `<div class="xp-row-btns">${act("giantsAdd", "fa-solid fa-plus", loc("Giants.Add"))}${trail ? act("giantsClear", "fa-solid fa-eraser", loc("Giants.Clear")) : ""}</div></div>`;
}

/** Su favor, con el botón y cuándo vuelve a estar listo. */
function favorHTML(g) {
  const st = favorState(g);
  if (!st) return "";
  return `<div class="xg-favor${st.ready ? " is-ready" : ""}"><i class="fa-solid fa-hand-sparkles" inert></i><div><h5>${esc(label("Favor"))} <strong>${esc(G(g.key, "FavorName"))}</strong></h5>${p(`${G(g.key, "Favor")}${g.loyal ? ` ${G(g.key, "FavorLoyal")}` : ""} ${loc("Guides.Every", { n: favorRest(g) })}`)}`
    + (st.ready ? "" : `<p class="xp-sub">${esc(st.label)}.</p>`) + `</div>`
    + `<div class="xg-favor-btns">${act("guideFavor", g.icon, loc("Guides.Favor.Use"), { primary: st.ready, disabled: !st.ready })}${g.favorDay != null && st.wait ? small("guideFavorReset", "fa-solid fa-arrow-rotate-left", loc("Guides.Favor.Reset")) : ""}</div></div>`;
}

/** La carta de hoy (la rama o el legado de Trece). `gm`: con el botón para sacarla si aún no hay. */
function tarotHTML({ gm = false } = {}) {
  const ids = cardsToday();
  if (!ids.length) return gm && readingDue() ? `<div class="xg-today is-empty">${p(loc(tarotLevel() ? "Tarot.None" : "Tarot.NoneLegacy"), "xp-sub")}<div class="xp-row-btns">${act("tarotDraw", "fa-solid fa-clone", loc("Tarot.Draw"))}</div></div>` : "";
  return `<section class="xg-today"><h5>${esc(loc("Tarot.Title"))}</h5>${ids.map(id => `<div class="xg-draw">${cardFace(id)}<div><strong>${esc(tarotName(id))}</strong><p class="xg-nums">${numbersOf(cardOf(id).def, { today: true }).map(t => `<span>${esc(t)}</span>`).join("")}</p></div></div>`).join("")}</section>`;
}
/** Lo que prometieron no preguntarle (solo quien cobra menos por eso). */
const quietBtn = (g) => (GUIDES[g.key].quiet && !g.deal ? act("guideQuiet", g.quiet ? "fa-solid fa-comment-dots" : "fa-solid fa-comment-slash", loc(g.quiet ? "Guides.Quiet.Break" : "Guides.Quiet.Make"), { data: { on: g.quiet ? "" : "1" }, tip: loc(g.quiet ? "Guides.Quiet.BreakTip" : "Guides.Quiet.MakeTip", { gp: g.quiet ? GUIDES[g.key].fee : GUIDES[g.key].quiet }) }) : "");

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
  const g = currentGuide(), map = g && !compact ? placesOnMap() : null, legacies = compact ? "" : legaciesHTML();
  const kept = legacies ? `<div class="xg-legacies"><h5>${esc(loc("Guides.LegaciesTitle"))}</h5>${legacies}</div>` : "";
  if (!g) return `<div class="exp-guide-now is-empty"><div><p>${esc(loc("Guides.None"))}</p>${alonePenalty()}</div><div class="exp-guide-btns">${act("guideChoose", "fa-solid fa-person-hiking", loc("Guides.Choose"))}${!compact && GUIDE_KEYS.some(k => bondOf(k).known) ? act("guideReset", "fa-solid fa-rotate-left", loc("Guides.Reset.Title")) : ""}</div></div>${kept}`;
  const debt = guideDebt(g), on = bondsOn();
  const pay = g.deal ? loc("Guides.Working") : debt ? loc("Guides.Owes", { name: guideName(g.key), days: debt, gp: Math.round(debt * g.fee * 100) / 100 }) : loc("Guides.PaidUntil", { day: g.paidUntil ?? getDay() });
  const head = `<header class="xg-head">${guideFace(g.key, on ? { n: g.loyalty, max: loyaltyMax(), size: "big" } : { size: "big" })}<div><h4>${esc(guideName(g.key))}</h4><p>${esc(G(g.key, "Title"))}</p><p class="${debt ? "is-owed" : "xp-sub"}">${esc(pay)}</p></div>`
    + `<div class="exp-guide-btns">${g.noPay ? "" : act("guidePay", "fa-solid fa-coins", loc("Guides.Pay"), { primary: !!debt })}${small("guideChoose", "fa-solid fa-arrows-rotate", loc("Guides.Change"))}${small("guideLeave", "fa-solid fa-person-walking-arrow-right", loc("Guides.Leave"))}</div></header>`;
  if (compact) return `<div class="xg-card">${head}${favorHTML(g)}</div>`;
  return `<div class="xg-card">${head}${favorHTML(g)}${tarotHTML({ gm: true })}<div class="xg-traits">${traitsHTML(g.key, { loyal: g.loyal, gm: true, favor: false })}</div><details class="xg-places-now"><summary>${esc(loc("Guides.Knows.Title"))}</summary>${placesHTML(g.key, { map, panel: true })}</details>${pathsHTML(g.key, g)}${helpHTML()}`
    + `<div class="xg-gm"><div class="xg-gm-head"><h5 class="xg-only"><i class="fa-solid fa-user-secret" inert></i> ${esc(loc("Guides.OnlyGM"))}</h5>${cardOfGuide(g.key) ? act("guideCard", "fa-solid fa-scroll", loc("Cards.Show"), { tip: loc("Cards.ShowTip") }) : ""}${act("guideTell", "fa-solid fa-bullhorn", loc("Guides.Knows.Tell"), { tip: loc("Guides.Knows.TellTip") })}${quietBtn(g)}${canBring(g.key) ? act("guideBring", "fa-solid fa-address-card", loc("Cast.Bring")) : ""}${on ? act("guideReset", "fa-solid fa-rotate-left", loc("Guides.Reset.Title")) : ""}</div>`
    + (on ? `<div class="xg-cols">${loyaltyHTML(g)}${trustHTML(g)}${goalHTML(g)}${g.key === "artus" ? giantsHTML() : ""}</div>` : "")
    + `<details><summary>${esc(label("Secret"))}</summary>${p(G(g.key, "Secret"))}${p(G(g.key, "Deal"))}${quietHTML(g.key, g.loyal, { map, panel: true })}${p(loc("Guides.SharesXP"), "xp-sub")}</details></div></div>${kept}`;
}
