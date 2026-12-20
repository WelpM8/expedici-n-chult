// Prueba compartida del glosario SRD: ningún texto visible usa las formas de la columna «No usar».
import fs from "node:fs";
import path from "node:path";
export function srdGuard(root, { skip = ["migrate.mjs", "update-notes.mjs"] } = {}) {
  const BAD_ES = /\bkit de (herbolario|herborista|envenenador|sanador|curandero|alquimista)\b|\bbotiquín de sanador\b|\bútiles de (herbolario|alquimista)\b|\bagotamientos?\b|\bacción (bonus|extra)\b/i;
  const BAD_EN = /\bherbalist'?s? kit\b/i;
  const hits = [];
  const scan = (file, re) => fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => { if (re.test(line)) hits.push(`${path.relative(root, file)}:${i + 1}: ${line.trim().slice(0, 120)}`); });
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith(".mjs") && !skip.includes(e.name)) scan(p, new RegExp(`${BAD_ES.source}|${BAD_EN.source}`, "i")); } };
  walk(path.join(root, "scripts"));
  scan(path.join(root, "lang/es.json"), BAD_ES);
  scan(path.join(root, "lang/en.json"), BAD_EN);
  return hits;
}
