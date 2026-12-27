/**
 * Lo que se ve de la moral individual: el test (una conversación de guardia), la ficha de cada personaje, la sección del DJ
 * en la pestaña Expedición y la velada del campamento. Las reglas están en temper.mjs.
 *
 * La falencia es secreta para los jugadores hasta el primer quiebre: aquí solo se enseña con `gm` o con `revealed`.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { FLAWS, FLAW_KEYS, HATES, HIGH, LIKES, LOW, NOTICE, QUIZ, RELIEFS, TALK_DC, TALK_SKILLS, VIGILS, VIGIL_KEYS, VIRTUES, VIRTUE_KEYS, finalists, reasonsFor } from "../data/temper.mjs";
import { emit, register } from "../socket.mjs";
import { getState } from "../state.mjs";
import { calmFlaw, crack, editTemper, grantVirtue, holdDC, holdFlaw, nudgeTemper, partyTemper, reasonLabel, resetTemper, retakeTemper, saveQuiz, showFlaw, signed, softFlaws, talkFlaw, temperLook, temperOf, temperOn, travellers, untilText, useVirtue, virtueBlocked, virtueTargets, yieldFlaw, vigilRest } from "../temper.mjs";
import { coolRoll, coolRolls } from "../cool-head.mjs";
import { chooseVigil, vigilBlocked } from "../vigil.mjs";
import { expDialog, xpBtn, xpEmpty, xpFoot, xpIconBtn, xpSection } from "../ui.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (k, d) => loc(`Temper.${k}`, d);
const img = (a) => esc(a?.prototypeToken?.texture?.src || a?.img || "icons/svg/mystery-man.svg");
const warn = (err) => ui.notifications?.warn?.(err.message);

/** La escala de −5 a +5 con la casilla de ahora. */
export function scaleHTML(value) {
  const cells = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i).map(n => `<i class="${n === value ? "is-now" : n <= -NOTICE ? "is-low" : n >= NOTICE ? "is-high" : ""}"></i>`).join("");
  return `<span class="xt-scale" role="img" aria-label="${esc(T("ValueLabel", { n: signed(value) }))}">${cells}</span>`;
}

/* -------------------------------------------- */
/*  El dibujo: la guardia, de la noche al alba  */
/* -------------------------------------------- */

const SKY = ["#141d2b", "#141d2b", "#17212f", "#1a2533", "#1c2937", "#1f2d3b", "#243441", "#2b3d49", "#375059", "#4c6467", "#8a7a6e", "#bd8c69", "#dd9f6b", "#f0b67c"];
/** `step`: en qué punto de la noche van (0–13). */
export function watchScene(step) {
  const n = Math.min(Math.max(0, step), SKY.length - 1), night = n < 10;
  const stars = n < 8 ? `<g fill="#f3ead2" opacity="${(0.8 - n * 0.06).toFixed(2)}">${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 263) % 1200}" cy="${(i * 47) % 150}" r="${i % 5 ? 1.3 : 2.2}"/>`).join("")}</g>` : "";
  const orb = night ? `<circle cx="${820 - n * 30}" cy="${80 + n * 13}" r="40" fill="#e6ebe6"/>` : `<circle cx="820" cy="${[230, 200, 165, 125][n - 10]}" r="42" fill="#ffe9bd"/>`;
  return `<svg class="xt-scene" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1200" height="320" fill="${SKY[n]}"/>${stars}${orb}`
    + `<path d="M0 210Q120 120 250 190T520 160T800 200T1040 140T1200 190V320H0Z" fill="#36665a"/><path d="M0 240Q90 180 200 226T430 206T640 240T900 196T1200 236V320H0Z" fill="#28584a"/>`
    + `<path d="M430 320Q520 268 640 262T760 236Q700 262 690 282T760 320Z" fill="#8fd0c6" opacity=".55"/><path d="M0 292Q300 258 620 292T1200 282V320H0Z" fill="#122a20"/>`
    + `<g fill="#0a1611"><path d="M60 320Q80 180 52 0H96Q100 180 118 320Z"/><path d="M1090 320Q1100 170 1076 0H1126Q1132 170 1150 320Z"/><path d="M76 90Q-20 60 -40 150Q20 90 76 96ZM80 80Q180 20 250 110Q160 70 84 96ZM82 70Q130 -30 230 6Q140 10 86 80Z"/><path d="M1100 90Q1000 40 930 130Q1020 80 1100 100ZM1106 84Q1200 40 1230 130Q1170 80 1106 98ZM1100 70Q1060 -20 960 14Q1050 16 1100 82Z"/></g>`
    + `<ellipse cx="380" cy="292" rx="120" ry="20" fill="#ff8a66" opacity=".22"/><path d="M356 294Q346 262 372 236Q374 254 388 246Q412 268 402 294Z" fill="#ff8a66"/><path d="M368 294Q364 274 380 258Q394 276 390 294Z" fill="#ffe0a8"/><path d="M340 298L418 288M340 288L418 298" stroke="#3b2417" stroke-width="8" stroke-linecap="round"/>`
    + `<g fill="#0a1611"><path d="M296 298Q294 262 312 256Q330 262 330 298Z"/><circle cx="312" cy="246" r="11"/><path d="M442 298Q440 264 458 258Q478 264 476 298Z"/><circle cx="458" cy="248" r="11"/><path d="M556 300Q560 282 600 282Q664 280 672 300Z"/><circle cx="548" cy="291" r="9"/></g></svg>`;
}

/* -------------------------------------------- */
/*  El test                                     */
/* -------------------------------------------- */

/** Un número estable entre 0 y 1 (para barajar igual cada vez que se dibuja). */
const chance = (seed, n) => { const x = Math.sin(seed + n * 97.3) * 1e4; return x - Math.floor(x); };
/** Lo que se llevaba contestado, por personaje, por si se cierra a medias. */
const drafts = new Map();

/** Las respuestas de una pregunta, barajadas: `[[valor, texto]]`. */
export function quizOptions(q, answers, { seed = 1, actorId = null } = {}) {
  const mix = (list) => list.map((x, i) => [chance(seed, QUIZ.indexOf(q) * 10 + i), x]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  if (q.kind === "like") return mix(LIKES).map(k => [k, T(`Like.${k}`)]);
  if (q.kind === "hate") return mix(HATES).map(k => [k, T(`Hate.${k}`)]);
  if (q.kind === "relief") return mix(RELIEFS).map(k => [k, T(`Relief.${k}`)]);
  if (q.kind === "support") return travellers().filter(a => a.id !== actorId).map(a => [a.id, a.name]);
  const keys = q.final ? finalists(answers, q.kind, (k) => chance(seed, 500 + (q.kind === "virtue" ? VIRTUE_KEYS : FLAW_KEYS).indexOf(k))) : q.picks;
  return mix([...keys]).map(k => [k, T(`Quiz.${q.id}.A.${k}`)]);
}
/** Lo que sale del test. */
export const quizResult = (a) => ({ virtue: a.call, flaw: a.tell, like: a.likes ?? null, hate: a.hates ?? null, relief: a.relief ?? null, support: a.who ?? null, answers: Object.fromEntries(QUIZ.filter(q => q.picks).map(q => [q.id, a[q.id]])) });

/** De qué respuestas sale un rasgo. */
export function whyHTML(answers, kind, key) {
  const ids = reasonsFor(answers ?? {}, kind, key);
  return ids.length ? `<p class="xp-sub">${esc(T("Quiz.Because", { said: ids.map(id => T("Quote", { t: T(`Quiz.${id}.A.${key}`) })).join(` ${T("Quiz.And")} `) }))}</p>` : "";
}

const factRow = (label, value) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
/** La virtud y la falencia, con su efecto. `gm` enseña la falencia aunque sea secreta. */
function traitsHTML(c, { gm = false, extra = {} } = {}) {
  const v = c.virtue, f = c.flaw, seen = gm || c.revealed;
  return `<div class="xt-traits"><section class="is-virtue"><h4><i class="${VIRTUES[v]?.icon ?? "fa-solid fa-star"}" inert></i> ${esc(v ? T(`Virtue.${v}.Name`) : T("Virtue.Label"))}</h4>`
    + (v ? `<p>${esc(T(`Virtue.${v}.Effect`))}</p>${whyHTML(c.answers, "virtue", v)}` : `<p class="xp-sub">${esc(T("Quiz.Missing"))}</p>`) + (extra.virtue ?? "") + `</section>`
    + `<section class="is-flaw"><h4><i class="${seen && f ? FLAWS[f].icon : "fa-solid fa-user-secret"}" inert></i> ${esc(seen && f ? T(`Flaw.${f}.Name`) : T("Flaw.Label"))}</h4>`
    + (seen && f ? `<p>${esc(T(`Flaw.${f}.Effect`))}</p><dl class="xt-facts">${factRow(T("Tempt"), T(`Flaw.${f}.Tempt`))}${factRow(T("CalmIf"), T(`Flaw.${f}.Calm`))}</dl>${gm ? whyHTML(c.answers, "flaw", f) : ""}` : `<p class="xp-sub">${esc(T(f ? "Flaw.Hidden" : "Quiz.Missing"))}</p>`)
    + (extra.flaw ?? "") + `</section></div>`;
}
const tastesHTML = (c) => `<dl class="xt-facts xt-tastes">${factRow(T("Like.Label"), c.like ? T(`Like.${c.like}`) : "—")}${factRow(T("Hate.Label"), c.hate ? T(`Hate.${c.hate}`) : "—")}${factRow(T("Relief.Label"), c.relief ? T(`Relief.${c.relief}`) : "—")}${factRow(T("Support.Label"), game.actors.get(c.support)?.name ?? "—")}</dl>`;

/** Una ventana por personaje: quien lleva dos los contesta los dos. */
export const quizWindow = (actorId) => `expedicion-temper-quiz-${actorId}`;

export class TemperQuiz extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    classes: ["expedicion", "exp-temper-app", "xp-app"], tag: "section",
    window: { title: "EXP.Temper.Quiz.Title", icon: "fa-solid fa-comments", resizable: true }, position: { width: 640, height: 720 },
    actions: {
      temperAnswer(_ev, t) { this.answer(t.dataset.value); },
      temperBack() { this.back(); },
      temperSwap(_ev, t) { this.swap(t.dataset.kind); },
      temperSave() { return this.save(); }
    }
  };
  constructor(options = {}) {
    super({ ...options, id: quizWindow(options.actorId) });
    this.actorId = options.actorId ?? null;
    const d = drafts.get(this.actorId);
    this.answers = { ...(d?.answers ?? {}) };
    this.seed = d?.seed ?? 1 + Math.floor(Math.random() * 1e5);
  }
  get step() { const i = QUIZ.findIndex(q => !(q.id in this.answers)); return i < 0 ? QUIZ.length : i; }
  #keep() { drafts.set(this.actorId, { answers: { ...this.answers }, seed: this.seed }); if (this.rendered) this.render(); }
  answer(value) { const q = QUIZ[this.step]; if (q) { this.answers[q.id] = value || null; this.#keep(); } }
  back() { const i = this.step - 1; if (i >= 0) { delete this.answers[QUIZ[i].id]; this.#keep(); } }
  /** «No va con mi personaje»: el siguiente de sus cuatro finalistas. */
  swap(kind) {
    const id = kind === "virtue" ? "call" : "tell", list = finalists(this.answers, kind, (k) => chance(this.seed, 500 + (kind === "virtue" ? VIRTUE_KEYS : FLAW_KEYS).indexOf(k)));
    this.answers[id] = list[(list.indexOf(this.answers[id]) + 1) % list.length];
    this.#keep();
  }
  async save() {
    try { await saveQuiz(this.actorId, quizResult(this.answers)); drafts.delete(this.actorId); ui.notifications?.info?.(T("Quiz.Saved", { name: game.actors.get(this.actorId)?.name ?? "" })); await this.close?.(); }
    catch (err) { warn(err); }
  }
  async _renderHTML() { return this.html(); }
  html({ gm = !!game.user?.isGM } = {}) {
    const i = this.step, name = game.actors.get(this.actorId)?.name ?? "";
    const bar = `<div class="xt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${QUIZ.length}" aria-valuenow="${i}">${QUIZ.map((_, n) => `<i class="${n < i ? "is-on" : ""}"></i>`).join("")}</div>`;
    const back = i ? xpBtn({ action: "temperBack", icon: "fa-solid fa-arrow-left", label: T(i < QUIZ.length ? "Quiz.Back" : "Quiz.Redo") }) : "";
    let body, foot;
    if (i < QUIZ.length) {
      const q = QUIZ[i], hint = i === 0 ? T("Quiz.Intro", { name }) : q.beat ? T(`Quiz.${q.id}.Beat`) : "", opts = quizOptions(q, this.answers, { seed: this.seed, actorId: this.actorId });
      body = `${hint ? `<p class="xt-beat">${esc(hint)}</p>` : ""}<h2 class="xt-q" tabindex="-1">${esc(T(`Quiz.${q.id}.Q`))}</h2><div class="xt-opts${opts.length > 6 ? " is-two" : ""}">`
        + (opts.length ? opts : [["", T("Quiz.Nobody")]]).map(([k, text]) => `<button type="button" class="exp-btn xt-opt" data-action="temperAnswer" data-value="${esc(k)}">${esc(text)}</button>`).join("") + `</div>`;
      foot = xpFoot({ left: back });
    } else {
      const r = quizResult(this.answers), c = { ...temperOf(this.actorId), ...r, revealed: false };
      const swap = (kind, label) => xpBtn({ action: "temperSwap", icon: "fa-solid fa-rotate", label, data: { kind } });
      body = `<header class="xt-end"><h2 class="xt-q" tabindex="-1">${esc(T("Quiz.EndTitle"))}</h2><p class="xp-sub">${esc(T("Quiz.EndLead"))}</p><blockquote class="xt-read">${esc(T(`Virtue.${r.virtue}.Seen`))}${gm ? ` ${esc(T(`Flaw.${r.flaw}.Seen`))}` : ""}</blockquote></header>`
        + traitsHTML(c, { gm, extra: { virtue: swap("virtue", T("Quiz.Other")), flaw: gm ? swap("flaw", T("Quiz.Other")) : "" } }) + tastesHTML(c);
      foot = xpFoot({ left: back, buttons: [xpBtn({ action: "temperSave", icon: "fa-solid fa-check", label: T("Quiz.Save"), primary: true })] });
    }
    return `<div class="xp-frame exp-temper">${watchScene(Math.round(i / QUIZ.length * 13))}<div class="xp-body">${bar}${body}</div>${foot}</div>`;
  }
  _replaceHTML(result, content, options = {}) {
    content.innerHTML = result;
    // Con el teclado se sigue desde la pregunta nueva, no desde el principio de la página.
    if (!options.isFirstRender) content.querySelector(".xt-q")?.focus?.({ preventScroll: true });
  }
}

/** Abre el test de un personaje (su dueño o el DJ). */
export function openQuiz(actorId) {
  const actor = game.actors.get(actorId);
  if (!actor?.isOwner) return null;
  if (!game.user.isGM && temperOf(actorId).known && !temperOf(actorId).retake) { ui.notifications?.info?.(T("Err.Done")); return null; }
  const open = foundry.applications.instances?.get?.(quizWindow(actorId));
  if (open?.rendered) { open.bringToFront?.(); return open; }
  return new TemperQuiz({ actorId }).render({ force: true });
}
/** El DJ manda el test a quien lleva a cada personaje. Devuelve los que no tienen jugador conectado. */
export function sendQuiz(ids) {
  const away = [];
  for (const id of ids) {
    // Primero quien lo tiene como su personaje; si no, quien lo pueda abrir.
    const actor = game.actors.get(id), here = [...(game.users?.contents ?? game.users ?? [])].filter(u => u.active && !u.isGM), user = here.find(u => u.character?.id === id) ?? here.find(u => !u.character && actor?.testUserPermission?.(u, "OWNER")) ?? here.find(u => actor?.testUserPermission?.(u, "OWNER"));
    if (user) emit("temperAsk", { actorId: id }, user.id); else away.push(actor?.name ?? id);
  }
  const sent = ids.length - away.length;
  if (sent) ui.notifications?.info?.(T("Quiz.Sent", { n: sent }));
  if (away.length) ui.notifications?.warn?.(T("Quiz.Away", { names: away.join(", ") }));
  return away;
}

/* -------------------------------------------- */
/*  La ficha de un personaje                    */
/* -------------------------------------------- */

/** Usa la virtud; si ayuda a alguien, pregunta a quién. */
export async function askVirtue(actorId) {
  const no = virtueBlocked(actorId);
  if (no) { ui.notifications?.info?.(no); return null; }
  const c = temperOf(actorId), list = virtueTargets(actorId), name = T(`Virtue.${c.virtue}.Name`);
  // «Sangre fría»: qué tirada cambia. Siempre se puede decir «otra» y cambiarla en la mesa.
  const rolls = VIRTUES[c.virtue].picksRoll ? coolRolls(actorId) : [];
  const to = VIRTUES[c.virtue].picksRoll ? `<label class="xp-field">${esc(T("Cool.Which"))}<select name="target">${rolls.map(r => `<option value="${esc(r.id)}">${esc(r.label)}</option>`).join("")}<option value="other">${esc(T("Cool.Other"))}</option></select></label>`
    : VIRTUES[c.virtue].target ? `<label class="xp-field">${esc(T("Use.Who"))}<select name="target">${list.map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")}</select></label>` : "";
  const targetId = await expDialog("wait", { title: name, icon: VIRTUES[c.virtue].icon, lead: T(`Virtue.${c.virtue}.Effect`), content: `${to}<p>${esc(T("Use.Reset"))}</p>`,
    buttons: [{ action: "use", label: T("Btn.Use"), icon: "fa-solid fa-star", default: true, callback: (_ev, button) => button?.form?.elements?.target?.value ?? "use" }, { action: "no", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => "no" }] });
  if (!targetId || targetId === "no") return null;
  if (VIRTUES[c.virtue].picksRoll) return coolRoll(actorId, rolls.find(r => r.id === targetId) ?? null);
  return useVirtue(actorId, { targetId: to ? targetId : null });
}

/** Lo que dice su estado de ahora. */
export function stateText(c, { gm = false } = {}) {
  if (c.broken) return `${T(`Flaw.${c.flaw}.Name`)}: ${softFlaws() ? T("Soft") : T(`Flaw.${c.flaw}.Effect`)} ${untilText(c)}.`;
  if (c.edge) return T("Edge.Body");
  if (c.ready) return c.virtue ? T("Ready.Title", { name: "", virtue: T(`Virtue.${c.virtue}.Name`) }).replace(/^[\s:]+/, "") : T("Ready.TakeTest");
  if (c.value >= NOTICE) return T("Note.high");
  if (c.value <= -NOTICE) return T("Note.low");
  return gm && !c.known ? T("Quiz.Missing") : T("Note.calm");
}

/** Los botones que tocan ahora en su ficha: `[clave, icono, texto]`. */
export function temperActions(c, { gm = false } = {}) {
  const out = [];
  if (c.broken) out.push(["yield", "fa-solid fa-hand", T("Btn.Yield")], ...(c.broken.tried ? [] : [["hold", "fa-solid fa-hand-fist", T("Btn.Hold", { dc: holdDC(c) })]]), ...(gm ? [["calm", "fa-solid fa-handshake-angle", T("Btn.Calm")]] : []));
  else if (c.edge) out.push(["crack", "fa-solid fa-dice-d20", T("Btn.Crack")]);
  if (c.ready && c.virtue) out.push(["use", "fa-solid fa-star", T("Btn.Use")]);
  if (!c.known || c.retake) out.push(["quiz", "fa-solid fa-comments", T("Btn.Quiz")]);
  return out;
}
/** Un compañero le habla a quien se quebró: quién y con qué prueba. */
export async function askTalk(actorId) {
  const c = temperOf(actorId), name = game.actors.get(actorId)?.name ?? "", list = travellers().filter(a => a.isOwner && a.id !== actorId);
  if (!c.broken) { ui.notifications?.info?.(T("Err.NotBroken")); return null; }
  if (!list.length) { ui.notifications?.info?.(T("Err.NoHelper")); return null; }
  const pick = (key, label, opts) => `<label class="xp-field">${esc(label)}<select name="${key}">${opts.map(([v, text]) => `<option value="${esc(v)}">${esc(text)}</option>`).join("")}</select></label>`;
  const r = await expDialog("wait", { title: T("Btn.TalkTo", { name }), icon: "fa-solid fa-comment-dots", lead: T("Talk.Lead"),
    content: `<div class="exp-form xt-form">${pick("helper", T("Talk.Who"), list.map(a => [a.id, a.name]))}${pick("skill", T("Talk.How", { dc: TALK_DC }), TALK_SKILLS.map(k => [k, T(`Talk.${k}`)]))}</div>`,
    buttons: [{ action: "talk", label: T("Btn.Talk"), icon: "fa-solid fa-comment-dots", default: true, callback: (_ev, b) => ({ helper: b.form.elements.helper.value, skill: b.form.elements.skill.value }) }, { action: "no", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => "no" }] });
  return r && typeof r === "object" ? talkFlaw(actorId, r.helper, r.skill) : null;
}
const DO = { talk: askTalk, yield: yieldFlaw, hold: holdFlaw, calm: calmFlaw, crack, use: askVirtue, quiz: openQuiz };

export function sheetHTML(actorId, { gm = !!game.user?.isGM } = {}) {
  const a = game.actors.get(actorId), c = temperOf(actorId), look = temperLook(c), last = c.last;
  const acts = temperActions(c, { gm }).map(([key, icon, label], i) => `<button type="button" class="exp-btn xp-btn${i ? "" : " xp-primary"}" data-temper-do="${key}"><i class="${icon}" inert></i> <span>${esc(label)}</span></button>`).join("");
  return `<div class="xt-sheet"><header class="xt-head"><img src="${img(a)}" alt=""><div><h3>${esc(a?.name)}</h3><p class="is-${look.tone}"><i class="${look.icon}" inert></i> ${esc(look.label)} · ${esc(signed(c.value))}</p>${scaleHTML(c.value)}</div></header>`
    + `<p>${esc(stateText(c, { gm }))}</p>` + (last?.reasons?.length ? `<p class="xp-sub">${esc(T("LastDay", { why: last.reasons.map(reasonLabel).join(", ") }))}</p>` : "")
    + (acts ? `<div class="xt-acts">${acts}</div>` : "") + traitsHTML(c, { gm }) + tastesHTML(c)
    + `<details class="xt-how"><summary>${esc(T("How.Title"))}</summary><ul>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<li>${esc(T(`How.L${n}`))}</li>`).join("")}</ul></details></div>`;
}
/** Abre la ficha de moral de un personaje. */
export function openTemperSheet(actorId) {
  const mineAll = travellers().filter(a => a.isOwner), id = actorId ?? mineAll[0]?.id;
  if (!id) return null;
  const render = (_ev, dialog) => {
    const root = dialog?.element ?? dialog;
    for (const b of root?.querySelectorAll?.("[data-temper-do]") ?? []) b.addEventListener("click", async () => {
      b.disabled = true;
      try { await DO[b.dataset.temperDo](id); dialog?.close?.(); } catch (err) { warn(err); b.disabled = false; }
    });
  };
  return expDialog("prompt", { title: T("Sheet"), icon: "fa-solid fa-heart", width: 620, content: sheetHTML(id), render, ok: { label: loc("Guides.Close"), icon: "fa-solid fa-check" } });
}

/* -------------------------------------------- */
/*  La sección del DJ                           */
/* -------------------------------------------- */

const act = (key, icon, label, data = {}, o = {}) => xpBtn({ action: "panelAction", icon, label, data: { key, ...data }, ...o });
const small = (key, icon, tip, data = {}, o = {}) => xpIconBtn({ action: "panelAction", icon, tip, data: { key, ...data }, ...o });

function rowHTML(a) {
  const c = temperOf(a), look = temperLook(c), id = a.id;
  const traits = c.known ? `<span class="xt-pair"><b class="is-jade"><i class="${VIRTUES[c.virtue].icon}" inert></i> ${esc(T(`Virtue.${c.virtue}.Name`))}</b><b class="is-coral"><i class="${FLAWS[c.flaw].icon}" inert></i> ${esc(T(`Flaw.${c.flaw}.Name`))}${c.revealed ? "" : ` <i class="fa-solid fa-user-secret" inert data-tooltip="${esc(T("Flaw.StillSecret"))}"></i>`}</b></span>` : `<span class="xp-sub">${esc(T("Quiz.Missing"))}</span>`;
  const last = c.last?.reasons?.length ? `<p class="xp-sub">${esc(T("LastDay", { why: c.last.reasons.map(reasonLabel).join(", ") }))}</p>` : "";
  const now = c.broken ? [act("temperShow", "fa-solid fa-hand", T("Btn.TemptGM"), { id }, { tip: T("Tip.TemptGM") }), act("temperCalm", "fa-solid fa-handshake-angle", T("Btn.Calm"), { id }, { tip: T("Tip.Calm") })]
    : [act("temperHigh", "fa-solid fa-star", T("Btn.High"), { id }, { disabled: c.ready, tip: T("Tip.High") }), act("temperLow", "fa-solid fa-heart-crack", T("Btn.Low"), { id }, { tip: T("Tip.Low") })];
  return `<article class="xt-row${look.tone ? ` is-${look.tone}` : ""}"><img src="${img(a)}" alt=""><div class="xt-who"><strong>${esc(a.name)}</strong><small><i class="${look.icon}" inert></i> ${esc(look.label)}</small></div>`
    + `<div class="xt-val">${small("temperDown", "fa-solid fa-minus", T("Tip.Down"), { id })}<b>${esc(signed(c.value))}</b>${small("temperUp", "fa-solid fa-plus", T("Tip.Up"), { id })}</div>${scaleHTML(c.value)}`
    + `<div class="xt-more">${traits}${last}<div class="xp-row-btns">${now.join("")}${c.known ? "" : act("temperQuiz", "fa-solid fa-comments", T("Btn.SendQuiz"), { id }, { tip: T("Tip.SendQuiz") })}${c.known ? small("temperRetake", "fa-solid fa-comments", T("Tip.Retake"), { id }) : ""}${small("temperEdit", "fa-solid fa-pen", T("Btn.Edit"), { id })}</div></div></article>`;
}

export function temperSection() {
  const list = travellers(), missing = list.filter(a => !temperOf(a).known), p = partyTemper();
  const tools = missing.length > 1 ? act("temperQuizAll", "fa-solid fa-comments", T("Btn.SendAll", { n: missing.length }), {}, { tip: T("Tip.SendQuiz") }) : "";
  const body = !list.length ? xpEmpty({ icon: "fa-solid fa-heart", text: T("Empty") })
    : `<div class="xt-list">${list.map(rowHTML).join("")}</div><div class="xp-row-btns xt-all">${act("temperUp", "fa-solid fa-plus", T("Btn.AllUp"))}${act("temperDown", "fa-solid fa-minus", T("Btn.AllDown"))}${list.some(a => temperOf(a).known) ? act("temperRetake", "fa-solid fa-comments", T("Btn.Retake"), {}, { tip: T("Tip.Retake") }) : ""}${act("temperReset", "fa-solid fa-rotate-left", T("Btn.Reset"))}</div>`
      + (p.plan ? `<p class="xp-sub">${esc(T("PlanGoing"))}</p>` : "");
  return xpSection({ icon: "fa-solid fa-heart", title: T("Title"), tools, note: T("Note.section"), body });
}

/** Cuadro del DJ: virtud, falencia, gustos y apoyo de uno. */
export async function askEdit(actorId) {
  const c = temperOf(actorId), a = game.actors.get(actorId);
  const sel = (name, label, list, now) => `<label class="xp-field">${esc(label)}<select name="${name}"><option value="">—</option>${list.map(([v, text]) => `<option value="${esc(v)}"${v === now ? " selected" : ""}>${esc(text)}</option>`).join("")}</select></label>`;
  const content = `<div class="exp-form xt-form">${sel("virtue", T("Virtue.Label"), VIRTUE_KEYS.map(k => [k, T(`Virtue.${k}.Name`)]), c.virtue)}${sel("flaw", T("Flaw.Label"), FLAW_KEYS.map(k => [k, T(`Flaw.${k}.Name`)]), c.flaw)}`
    + `${sel("like", T("Like.Label"), LIKES.map(k => [k, T(`Like.${k}`)]), c.like)}${sel("hate", T("Hate.Label"), HATES.map(k => [k, T(`Hate.${k}`)]), c.hate)}${sel("relief", T("Relief.Label"), RELIEFS.map(k => [k, T(`Relief.${k}`)]), c.relief)}${sel("support", T("Support.Label"), travellers().filter(x => x.id !== actorId).map(x => [x.id, x.name]), c.support)}`
    + `<label class="xp-check"><input type="checkbox" name="revealed"${c.revealed ? " checked" : ""}> ${esc(T("Edit.Revealed"))}</label></div>`;
  const r = await expDialog("wait", { title: T("Edit.Title", { name: a?.name ?? "" }), icon: "fa-solid fa-pen", width: 520, lead: T("Edit.Lead"), content, buttons: [
    { action: "save", label: loc("Company.Save"), icon: "fa-solid fa-floppy-disk", default: true, callback: (_ev, b) => { const e = b.form.elements; return { ...Object.fromEntries(["virtue", "flaw", "like", "hate", "relief", "support"].map(k => [k, e[k].value || null])), revealed: !!e.revealed.checked }; } },
    { action: "quiz", label: T("Btn.OpenQuiz"), icon: "fa-solid fa-comments", callback: () => "quiz" }, { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => "cancel" }] });
  if (r === "quiz") return openQuiz(actorId);
  return r && typeof r === "object" ? editTemper(actorId, c.broken ? { ...r, flaw: c.flaw } : r) : null;
}
async function askReset() {
  if (await expDialog("confirm", { title: T("Btn.Reset"), icon: "fa-solid fa-rotate-left", lead: T("ResetAsk") })) await resetTemper();
}
/** «Moral baja»: se quiebra ya, con una tirada. */
async function askLow(id) {
  if (await expDialog("confirm", { title: T("Btn.Low"), icon: "fa-solid fa-heart-crack", lead: T("LowAsk", { name: game.actors.get(id)?.name ?? "" }) })) await crack(id, { force: true });
}
/** Acciones del Panel (las ejecuta journey-section). */
export const temperRun = {
  temperUp: (el) => nudgeTemper(el.dataset.id ?? null, 1), temperDown: (el) => nudgeTemper(el.dataset.id ?? null, -1),
  temperHigh: (el) => grantVirtue(el.dataset.id), temperLow: (el) => askLow(el.dataset.id), temperShow: (el) => showFlaw(el.dataset.id), temperCalm: (el) => calmFlaw(el.dataset.id),
  temperQuiz: (el) => { if (sendQuiz([el.dataset.id]).length) openQuiz(el.dataset.id); }, temperQuizAll: () => sendQuiz(travellers().filter(a => !temperOf(a).known).map(a => a.id)),
  temperRetake: async (el) => { const ids = el.dataset.id ? [el.dataset.id] : travellers().filter(a => temperOf(a).known).map(a => a.id); await retakeTemper(ids); if (sendQuiz(ids).length && ids.length === 1) openQuiz(ids[0]); },
  temperEdit: (el) => askEdit(el.dataset.id), temperReset: () => askReset()
};

/* -------------------------------------------- */
/*  La velada                                   */
/* -------------------------------------------- */

export function vigilHTML(s = getState(), { open = false } = {}) {
  if (!temperOn() || !travellers().length) return "";
  const now = s.camp?.vigil?.key ?? null;
  if (!open && !now) return "";
  const btns = VIGIL_KEYS.map(k => {
    const no = open ? vigilBlocked(k, s) : "", on = k === now;
    return `<button type="button" class="exp-btn xt-vigil${on ? " is-now" : ""}" data-action="vigil" data-vigil="${on ? "" : k}" aria-pressed="${on}"${!open || (no && !on) ? " disabled" : ""}><i class="${VIGILS[k].icon}" inert></i><span><strong>${esc(T(`Vigil.${k}.Name`))}</strong><small>${esc(no && !on ? no : T(`Vigil.${k}.Hint`))}</small></span></button>`;
  }).join("");
  return xpSection({ icon: "fa-solid fa-fire", title: T("Vigil.Title"), note: open && vigilRest() ? T("Vigil.Resting", { n: vigilRest() }) : T("Vigil.Note"), body: `<div class="xt-vigils">${btns}</div>` });
}
export const pickVigil = (key) => chooseVigil(key || null);

/* -------------------------------------------- */
/*  En la tarjeta del HUD                       */
/* -------------------------------------------- */

/** La señal de moral sobre el retrato: solo cuando hay algo que mirar. */
export function temperMark(actor) {
  if (!temperOn() || !travellers().some(a => a.id === actor.id)) return null;
  const c = temperOf(actor), look = temperLook(c);
  return { tip: T("ValueTip", { n: signed(c.value), state: look.label.toLowerCase() }), mark: ["calm"].includes(look.key) ? "" : `<span class="xh-temper is-${look.tone}${look.key === "ready" || look.key === "edge" ? " is-calling" : ""}"><i class="${look.icon}" inert></i></span>` };
}
/** Lo que un jugador tiene pendiente con los suyos: `[{ id, key, icon, label, name }]`. */
export function temperPending({ gm = !!game.user?.isGM } = {}) {
  if (!temperOn() || gm) return [];
  // Lo de los suyos, y hablarle a un compañero que se quebró.
  const down = travellers().filter(a => { const c = temperOf(a); return !a.isOwner && c.broken && !c.broken.talked && travellers().some(b => b.isOwner); }).map(a => ({ id: a.id, name: a.name, key: "talk", icon: "fa-solid fa-comment-dots", label: T("Btn.TalkTo", { name: a.name }) }));
  return down.concat(travellers().filter(a => a.isOwner).flatMap(a => { const [first] = temperActions(temperOf(a)); return first ? [{ id: a.id, name: a.name, key: first[0], icon: first[1], label: first[2] }] : []; }));
}
export const runTemper = (key, id) => DO[key]?.(id);

export function initTemperView() {
  register("temperAsk", ({ actorId }) => openQuiz(actorId));
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _m, button) => {
    const id = button?.dataset?.actor;
    try { if (action === "exp-temper-use") await askVirtue(id); else if (action === "exp-temper-quiz") openQuiz(id); else if (action === "exp-temper-talk") await askTalk(id); } catch (err) { warn(err); }
  });
}
