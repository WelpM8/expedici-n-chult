#!/usr/bin/env node
/**
 * Pone `:not(.xp-off) ` delante de cada selector de styles/expedicion-ui.css (si no lo lleva ya).
 * Sube un punto la especificidad de todo el marco a la vez, así gana siempre a las hojas viejas
 * (expedicion.css y la copia que trae Armería y Botica), carguen en el orden que carguen, y entre sus
 * propias reglas el orden no cambia. Uso: node tools/xp-scope.mjs [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

export const PREFIX = ":not(.xp-off) ";

/** Divide por comas de primer nivel (fuera de paréntesis). */
function splitTop(sel) {
  const out = []; let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** Devuelve [css transformado, selectores sin prefijo]. */
export function scopeCss(css) {
  let out = "", i = 0, missing = [];
  const stack = [];
  while (i < css.length) {
    if (css.startsWith("/*", i)) { const j = css.indexOf("*/", i) + 2; out += css.slice(i, j); i = j; continue; }
    // Busca el siguiente { o } fuera de comentarios
    let j = i, buf = "";
    while (j < css.length && css[j] !== "{" && css[j] !== "}" && !css.startsWith("/*", j)) { buf += css[j]; j++; }
    if (css.startsWith("/*", j)) { out += buf; i = j; continue; }
    if (j >= css.length) { out += buf; break; }
    if (css[j] === "}") { out += buf + "}"; stack.pop(); i = j + 1; continue; }
    // css[j] === "{": buf es un prelude (selector o @regla) o, dentro de un bloque de reglas, no ocurre
    const inRule = stack.at(-1) === "rule";
    const lead = buf.match(/^\s*/)[0], prelude = buf.slice(lead.length);
    if (inRule) { out += buf + "{"; stack.push("rule"); i = j + 1; continue; }
    if (prelude.trimStart().startsWith("@")) { out += buf + "{"; stack.push(/^@(media|container|supports)/.test(prelude.trim()) ? "group" : "rule"); i = j + 1; continue; }
    const sels = splitTop(prelude.replace(/\s+$/, "")).map(s => {
      const ws = s.match(/^\s*/)[0], body = s.trim();
      if (body.startsWith(PREFIX.trim())) return s;
      missing.push(body);
      return ws + PREFIX + body;
    });
    out += lead + sels.join(",") + prelude.slice(prelude.replace(/\s+$/, "").length) + "{";
    stack.push("rule");
    i = j + 1;
  }
  return [out, missing];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const path = new URL("../styles/expedicion-ui.css", import.meta.url);
  const css = readFileSync(path, "utf8");
  const [out, missing] = scopeCss(css);
  if (process.argv.includes("--check")) {
    if (missing.length) { console.error(`Sin ${PREFIX.trim()}: ${missing.slice(0, 10).join(" | ")}`); process.exit(1); }
    console.log("xp-scope OK");
  } else { writeFileSync(path, out); console.log(`xp-scope: ${missing.length} selectores con prefijo nuevo`); }
}
