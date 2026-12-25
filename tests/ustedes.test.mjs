// Los textos en español tratan de «tú» y «ustedes», nunca de «vosotros».
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), OK = /^(?:dieciséis|veintiséis|samuráis)$/i;
const VOS = /(?<![\p{L}])(?:\p{L}{2,}(?:áis|éis|asteis|isteis)|sois|vuestr\p{L}+|vosotr\p{L}+|os (?=(?:da|queda|falta|deja|hace|toca|lleva|espera|puede|permite|cuesta|pide|protege|ayuda|sirve|comunicá|teletrans)\p{L}*))(?![\p{L}])/giu;
const files = (dir) => readdirSync(ROOT + dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`) : /\.mjs$/.test(e.name) ? [`${dir}/${e.name}`] : []);
const found = [];
for (const f of ["lang/es.json", ...files("scripts")]) readFileSync(ROOT + f, "utf8").split("\n").forEach((line, i) => {
  // Los comentarios del código y las notas que nombran la palabra no son textos de la mesa.
  const text = line.replace(/^\s*(?:\/\/|\/?\*).*$/, "").replace(/\s\/\/ .*$/, "").replace(/\/\*.*?\*\//g, "").replace(/«vosotros»/g, "");
  for (const [w] of text.matchAll(VOS)) if (!OK.test(w)) found.push(`${f}:${i + 1} ${w}`);
});
assert.deepEqual(found, [], "textos con «vosotros»");
console.log("USTEDES_OK");
