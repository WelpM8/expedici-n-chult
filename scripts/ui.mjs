/**
 * Marco común de las ventanas de Expedición (1.41.0): piezas HTML con el mismo aspecto en todas
 * (placa, secciones, botones, fichas, barra de acciones, estados vacíos) y los cuadros de diálogo.
 * Los estilos están en styles/expedicion-ui.css (variables --xp-*, nunca en :root).
 */
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const attrs = (data = {}) => Object.entries(data).filter(([, v]) => v !== undefined && v !== null && v !== false)
  .map(([k, v]) => ` data-${k}="${esc(v === true ? "" : v)}"`).join("");
const icon = (cls) => (cls ? `<i class="${esc(cls)}" inert></i>` : "");

/** Botón. `primary` lo destaca (solo uno por barra). Lleva también `exp-btn` porque otras partes del módulo lo buscan. */
export function xpBtn({ action, icon: ic = "", label = "", primary = false, tip = "", data = {}, disabled = false, cls = "" } = {}) {
  const c = ["exp-btn", "xp-btn", primary ? "xp-primary" : "", cls].filter(Boolean).join(" ");
  return `<button type="button" class="${c}"${action ? ` data-action="${esc(action)}"` : ""}${attrs(data)}${tip ? ` data-tooltip="${esc(tip)}"` : ""}${disabled ? " disabled" : ""}>${icon(ic)}${label ? `<span>${esc(label)}</span>` : ""}</button>`;
}

/** Botón solo con icono (con su texto en el aviso, que también sirve de nombre accesible). */
export function xpIconBtn({ action, icon: ic, tip = "", data = {}, disabled = false, cls = "" } = {}) {
  return `<button type="button" class="exp-icon xp-icon-btn${cls ? ` ${cls}` : ""}" data-action="${esc(action)}"${attrs(data)} data-tooltip="${esc(tip)}" aria-label="${esc(tip)}"${disabled ? " disabled" : ""}>${icon(ic)}</button>`;
}

/** Ficha de estado: tiempo, avisos, CD… `tone`: "", "jade", "amber" o "coral". */
export function xpChip({ icon: ic = "", label = "", tone = "", tip = "" } = {}) {
  return `<span class="xp-chip${tone ? ` is-${esc(tone)}` : ""}"${tip ? ` data-tooltip="${esc(tip)}"` : ""}>${icon(ic)}<span>${esc(label)}</span></span>`;
}

/**
 * Placa de la ventana: insignia (día…), título, subtítulo (lista de textos o HTML), fichas y botones de la derecha.
 * `badge.action` convierte la insignia en botón.
 */
export function xpPlaque({ badge = null, title = "", sub = "", chips = "", tools = "" } = {}) {
  const b = badge
    ? (badge.action
      ? `<button type="button" class="xp-badge" data-action="${esc(badge.action)}"${badge.tip ? ` data-tooltip="${esc(badge.tip)}"` : ""}><small>${esc(badge.label)}</small><strong>${esc(badge.value)}</strong></button>`
      : `<div class="xp-badge"><small>${esc(badge.label)}</small><strong>${esc(badge.value)}</strong></div>`)
    : "";
  const subHTML = Array.isArray(sub) ? sub.filter(Boolean).map(x => `<span>${x}</span>`).join("") : sub;
  return `<header class="xp-plaque${badge ? "" : " no-badge"}">${b}<div class="xp-plaque-main"><h2>${esc(title)}</h2>`
    + (subHTML ? `<div class="xp-plaque-sub">${subHTML}</div>` : "")
    + (chips ? `<div class="xp-chips">${chips}</div>` : "")
    + `</div>${tools ? `<div class="xp-plaque-tools">${tools}</div>` : ""}</header>`;
}

/** Línea de «qué toca ahora» bajo la placa. */
export function xpGuide({ icon: ic = "fa-solid fa-circle-info", text = "", extra = "" } = {}) {
  return `<div class="xp-guide">${icon(ic)}<span>${esc(text)}</span>${extra}</div>`;
}

/** Barra fija de abajo: a la izquierda `left` (pasos, avisos), a la derecha los botones. */
export function xpFoot({ left = "", buttons = [] } = {}) {
  return `<footer class="xp-foot"><div class="xp-foot-left">${left}</div><div class="xp-foot-btns">${buttons.filter(Boolean).join("")}</div></footer>`;
}

/** Sección con título, una nota corta a su lado (`hint`) o una explicación debajo (`note`). */
export function xpSection({ icon: ic = "", title = "", hint = "", note = "", body = "", cls = "", tools = "" } = {}) {
  return `<section class="xp-section${cls ? ` ${cls}` : ""}"><div class="xp-section-head">${icon(ic)}<h3>${esc(title)}</h3>${hint ? `<span class="xp-section-hint">${esc(hint)}</span>` : ""}${tools ? `<span class="xp-section-tools">${tools}</span>` : ""}</div>`
    + `${note ? `<p class="xp-section-note">${esc(note)}</p>` : ""}${body}</section>`;
}

/** Estado vacío: qué pasa y qué hacer. */
export function xpEmpty({ icon: ic = "fa-solid fa-circle-info", text = "" } = {}) {
  return `<div class="xp-empty">${icon(ic)}<p>${esc(text)}</p></div>`;
}

/** Pasos de las fases del día (hechos, actual, pendientes). */
export function xpSteps(labels, current) {
  return `<ol class="xp-steps">${labels.map((l, i) => `<li class="${i < current ? "is-done" : i === current ? "is-now" : ""}">${esc(l)}</li>`).join("")}</ol>`;
}

/** Sello de resultado (éxito o fallo) para las tablas de actividades. */
export function xpStamp({ ok, text, tip = "" }) {
  return `<span class="xp-stamp ${ok ? "is-ok" : "is-fail"}"${tip ? ` data-tooltip="${esc(tip)}"` : ""}>${icon(ok ? "fa-solid fa-check" : "fa-solid fa-xmark")}<span>${esc(text)}</span></span>`;
}

/** El DialogV2 de Foundry (o undefined fuera de Foundry). */
export const dialogApi = () => globalThis.foundry?.applications?.api?.DialogV2;

/**
 * Cuadro de diálogo con el marco de Expedición. `kind`: "wait", "confirm" o "prompt" (los de DialogV2).
 * `lead` es una frase de entrada (texto, se escapa) que va antes de `content` (HTML). Lo demás (buttons, render, ok,
 * yes, no, modal…) pasa tal cual, y devuelve lo mismo que DialogV2: «wait» da el `action` del botón si su callback
 * devuelve null, y cerrar la ventana da null (rejectClose: false por defecto).
 */
export async function expDialog(kind = "wait", { title = "", icon: ic = "", lead = "", content = "", width = 460, classes = [], DialogV2 = dialogApi(), ...rest } = {}) {
  if (!["wait", "confirm", "prompt"].includes(kind)) throw new Error(`expDialog: tipo desconocido «${kind}»`);
  if (!DialogV2?.[kind]) return null;
  return DialogV2[kind]({
    rejectClose: false,
    ...rest,
    window: { title, ...(ic ? { icon: ic } : {}) },
    classes: ["expedicion", "exp-dialog", ...classes],
    position: { width },
    content: `<div class="xp-dlg">${lead ? `<p class="xp-dlg-lead">${esc(lead)}</p>` : ""}${content}</div>`
  });
}
