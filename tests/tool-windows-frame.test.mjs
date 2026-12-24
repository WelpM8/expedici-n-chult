// 1.41.0: Generador de encuentros, Reglas y Diagnóstico con el marco nuevo (placa, cuerpo, barra de abajo),
// sin perder ninguna acción de la 1.40.0.
import assert from "node:assert/strict";
import { setState, actionsOf, user } from "./helpers/world.mjs";

user.isGM = true;
setState({});
const { EncounterGenApp } = await import("../scripts/apps/encounter-gen.mjs");
const { RulesApp } = await import("../scripts/apps/rules-app.mjs");
const { DiagnosticsApp } = await import("../scripts/apps/diagnostics-app.mjs");

const footOf = (html) => { const i = html.indexOf('class="xp-foot"'); return i < 0 ? "" : html.slice(i); };
const check = (name, html, old, inFoot) => {
  assert.match(html, /class="xp-frame/, `${name}: marco`);
  assert.match(html, /class="xp-plaque/, `${name}: placa`);
  const acts = actionsOf(html);
  for (const a of old) assert.ok(acts.has(a), `${name}: falta «${a}»`);
  const foot = footOf(html);
  assert.ok(foot, `${name}: barra de abajo`);
  for (const a of inFoot) assert.match(foot, new RegExp(`data-action="${a}"`), `${name}: «${a}» en la barra`);
  assert.match(foot, /xp-primary/, `${name}: un botón principal en la barra`);
};

const enc = await new EncounterGenApp()._renderHTML();
check("encgen", enc, ["setFilter", "launch", "openCacheDirect"], ["launch", "openCacheDirect"]);
assert.match(enc, /aria-pressed="true"[^>]*data-filter="all"|data-filter="all"[^>]*aria-pressed="true"/, "encgen: filtro activo marcado");
for (const n of ["zone", "threat", "slot", "resultId", "gmOnly"]) assert.match(enc, new RegExp(`name="${n}"`), `encgen: campo ${n}`);

const rules = await new RulesApp()._renderHTML();
check("rules", rules, ["journal", "official", "exportRules", "importRules"], []);
assert.match(footOf(rules), /type="submit"/, "rules: guardar en la barra");
assert.match(rules, /name="zones\.jungle\.nav"/, "rules: campos de zona");
assert.match(rules, /name="extras\.diseaseRabies" checked/); assert.match(rules, /name="saves\.rabies" value="13"/); assert.equal(rules.split(`name="extras.diseaseRabies"`).length, 2, "una sola vez");
assert.match(rules, /data-meatgrinder/, "rules: casilla de la picadora");

const diag = await new DiagnosticsApp()._renderHTML();
check("diag", diag, ["recheck"], ["recheck"]);
console.log("tool-windows-frame OK");
