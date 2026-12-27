/**
 * Tarjetas del chat de la expedición.
 */
import { MODULE_ID } from "./constants.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/**
 * @param {{icon?: string, img?: string (un retrato en vez del icono), title: string, subtitle?: string, rows?: {label: string, value: string, html?: boolean, tone?: string}[],
 *          body?: string, buttons?: {action: string, label: string, icon?: string, data?: object, gmOnly?: boolean}[], tone?: string, kind?: string}} o
 */
export function card({ icon = "fa-solid fa-route", img = null, title, subtitle = "", rows = [], body = "", buttons = [], tone = "", kind = "" } = {}) {
  const rowHTML = rows.length ? `<dl class="exp-rows">${rows.map(r =>
    `<div class="exp-row${r.tone ? ` exp-${r.tone}` : ""}"><dt>${esc(r.label)}</dt><dd>${r.html ? r.value : esc(r.value)}</dd></div>`).join("")}</dl>` : "";
  const btnHTML = buttons.length ? `<div class="exp-buttons">${buttons.map(b => {
    const data = Object.entries(b.data ?? {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
    const tip = b.tooltip ?? (game.i18n?.has?.(`EXP.Tip.card.${b.action}`) ? game.i18n.localize(`EXP.Tip.card.${b.action}`) : "");
    return `<button type="button" class="exp-btn xp-btn" data-action="${esc(b.action)}"${data}${b.gmOnly ? " data-gm-only" : ""}${tip ? ` data-tooltip="${esc(tip)}"` : ""}>${b.icon ? `<i class="${esc(b.icon)}"></i> ` : ""}${esc(b.label)}</button>`;
  }).join("")}</div>` : "";
  return `<div class="exp-card${tone ? ` exp-${tone}` : ""}"${kind ? ` data-kind="${esc(kind)}"` : ""}>`
    + `<header class="exp-card-head"><span class="exp-card-ico${img ? " has-face" : ""}">${img ? `<img src="${esc(img)}" alt="">` : `<i class="${esc(icon)}" inert></i>`}</span><div><h3>${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div></header>`
    + rowHTML + (body ? `<div class="exp-body">${body}</div>` : "") + btnHTML + `</div>`;
}

/** Texto para leer en voz alta. */
export const readAloud = (text) => text ? `<blockquote class="exp-read">${esc(text)}</blockquote>` : "";

/** Publica una tarjeta. `gmOnly` la susurra a los DM. */
export function postCard(content, { gmOnly = false, speaker = null, flags = {} } = {}) {
  const whisper = gmOnly ? game.users.filter(u => u.isGM).map(u => u.id) : [];
  return ChatMessage.create({ content, whisper, speaker: speaker ?? { alias: game.i18n.localize("EXP.Title") }, flags: { [MODULE_ID]: flags } });
}
