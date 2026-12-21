// 1.41.1: ApplicationV2 se queda las acciones «tab», «close» y «toggleControls» (las suyas van antes que las nuestras):
// con data-action="tab" el Panel pedía un grupo de pestañas y fallaba («You must pass both the tab and tab group
// identifier»). Ninguna ventana del módulo puede usar esos nombres.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const RESERVED = ["tab", "close", "toggleControls"];
const walk = (d) => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const bad = [];
for (const f of walk("scripts").filter(x => x.endsWith(".mjs"))) {
  const src = readFileSync(f, "utf8");
  for (const r of RESERVED) {
    if (new RegExp(`data-action="${r}"|action: "${r}"`).test(src)) bad.push(`${f}: ${r}`);
    if (new RegExp(`^\\s+${r}: (async )?function`, "m").test(src)) bad.push(`${f}: acción ${r}`);
  }
}
assert.deepEqual(bad, [], "acciones reservadas por ApplicationV2");
console.log("reserved-actions OK");
