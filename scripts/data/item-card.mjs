/**
 * Constructor de tarjetas de descripción profesionales para los objetos de Expedición por Chult
 * (mismo lenguaje visual que Armas y Armaduras Ampliadas: barra de insignias, secciones, caja de regla y pie de fuente).
 */
/** Idioma de las fichas: español si Foundry está en español; si no, inglés. */
export const spanish = () => String(globalThis.game?.i18n?.lang ?? "es").startsWith("es");
/** `{ es, en }` en el idioma de Foundry. */
export const L = (t) => (spanish() ? t.es : t.en);

const RARITY_EN = { common: "Common", uncommon: "Uncommon", rare: "Rare", veryRare: "Very rare", legendary: "Legendary", artifact: "Artifact" };
const RARITY_LABEL = {
  common: "Común",
  uncommon: "Poco común",
  rare: "Rara",
  veryRare: "Muy rara",
  legendary: "Legendaria",
  artifact: "Artefacto"
};

/**
 * Envuelve el contenido HTML de una descripción en el formato de tarjeta `.exp-item-desc`.
 * @param {object} opts
 * @param {Array<{text: string, kind?: string, icon?: string, rarity?: string}>} [opts.pills]
 * @param {string} [opts.lead]        Subtítulo/línea en cursiva (nombre científico, categoría, etc.)
 * @param {string} [opts.body]        HTML principal ya formateado
 * @param {string} [opts.rule]        Caja destacada de regla mecánica o uso en el módulo
 * @param {string} [opts.warn]        Caja de advertencia/toxicidad
 * @param {string} [opts.source]      Pie de fuente (libro/módulo)
 */
export function expCard({ pills = [], lead = "", body = "", rule = "", warn = "", source = "" } = {}) {
  const pillHtml = pills
    .filter(p => p && p.text)
    .map(p => {
      const cls = ["exp-meta-pill"];
      if (p.kind) cls.push(`exp-meta-${p.kind}`);
      if (p.rarity) cls.push(`exp-r-${p.rarity}`);
      const icon = p.icon ? `<i class="${p.icon}"></i> ` : "";
      return `<span class="${cls.join(" ")}">${icon}${p.text}</span>`;
    })
    .join("");
  return [
    `<div class="exp-item-desc">`,
    pillHtml ? `<div class="exp-item-meta">${pillHtml}</div>` : "",
    lead ? `<p class="exp-item-lead">${lead}</p>` : "",
    body,
    rule ? `<div class="exp-item-rule">${rule}</div>` : "",
    warn ? `<div class="exp-item-warn">${warn}</div>` : "",
    source ? `<p class="exp-source">${source}</p>` : "",
    `</div>`
  ].filter(Boolean).join("");
}

export function rarityPill(rarity, es = spanish()) {
  if (!rarity) return null;
  return { text: (es ? RARITY_LABEL : RARITY_EN)[rarity] ?? rarity, kind: "rarity", rarity };
}

export function expSubhead(title) {
  return `<h4 class="exp-item-subhead">${title}</h4>`;
}

export function expList(items) {
  const clean = (items ?? []).filter(Boolean);
  if (!clean.length) return "";
  return `<ul class="exp-item-list">${clean.map(x => `<li>${x}</li>`).join("")}</ul>`;
}

export function expTable(headers, rows) {
  const th = (headers ?? []).map(h => `<th>${h}</th>`).join("");
  const tr = (rows ?? []).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("");
  return `<table class="exp-item-table"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}
