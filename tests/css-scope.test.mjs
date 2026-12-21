// 1.41.0: cada selector de expedicion-ui.css lleva `:not(.xp-off) ` delante, así el marco gana siempre a las hojas
// viejas (expedicion.css y la copia de Armería y Botica), carguen en el orden que carguen. Arreglo: node tools/xp-scope.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scopeCss } from "../tools/xp-scope.mjs";

const css = readFileSync(new URL("../styles/expedicion-ui.css", import.meta.url), "utf8");
const [out, missing] = scopeCss(css);
assert.deepEqual(missing, [], "selectores sin :not(.xp-off) (ejecuta node tools/xp-scope.mjs)");
assert.equal(out, css);
assert.ok(!/(^|[\s,}]):root\b[^)]*\{/m.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "nada en :root");
// El transformador respeta paréntesis, @container y comentarios.
const [t] = scopeCss("/* a{b} */ .a, :is(.b, .c) > i { x: 1 } @container (max-width: 1px) { .d { y: 2 } }");
assert.equal(t, "/* a{b} */ :not(.xp-off) .a, :not(.xp-off) :is(.b, .c) > i { x: 1 } @container (max-width: 1px) { :not(.xp-off) .d { y: 2 } }");
console.log("css-scope OK");
