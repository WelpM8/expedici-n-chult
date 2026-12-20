// Vocabulario oficial del SRD 5.1 (1.40.0): las dotes reconocen las herramientas por su nombre oficial.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
globalThis.foundry ??= { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (b) => b, DialogV2: class {} }, handlebars: {} } };
globalThis.Hooks ??= { on() {}, once() {} };
globalThis.game ??= { i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false }, settings: { get: () => true } };
const { TOOLS } = await import(pathToFileURL(path.join(ROOT, "scripts/feats.mjs")).href);
for (const n of ["Útiles de herborista", "Herbalism Kit", "Útiles de herbolario", "Kit de herbolario"]) assert.ok(TOOLS.herb.test(n), `herborista: «${n}»`);
for (const n of ["Herramientas de manitas", "Herramientas de hojalatero", "Tinker's Tools"]) assert.ok(TOOLS.tinker.test(n), `manitas: «${n}»`);
for (const n of ["Útiles de cocinero", "Suministros de cervecero", "Herramientas de herrero"]) assert.ok(Object.values(TOOLS).some(r => r.test(n)), `oficial: «${n}»`);
assert.ok(!TOOLS.herb.test("Útiles de envenenador"));
// Glosario (docs/glosario-srd.md): ningún texto visible usa formas no oficiales.
{
  const { srdGuard } = await import(pathToFileURL(path.join(ROOT, "tests/srd-guard.mjs")).href);
  const hits = srdGuard(ROOT);
  assert.deepEqual(hits, [], `términos no oficiales:\n${hits.join("\n")}`);
}
console.log("srd-tools OK");
