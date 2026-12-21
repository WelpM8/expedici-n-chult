// 1.41.0: todos los cuadros de diálogo de Expedición pasan por expDialog (ui.mjs), que les pone el marco
// (clases expedicion/exp-dialog, icono, frase de entrada) sin cambiar lo que devuelve DialogV2.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import "./helpers/world.mjs";

const { expDialog } = await import("../scripts/ui.mjs");

// 1) Ningún archivo llama a DialogV2 directamente salvo ui.mjs.
const walk = (d) => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const offenders = walk("scripts").filter(f => f.endsWith(".mjs") && !f.endsWith("ui.mjs"))
  .filter(f => /applications\??\.api\??\.DialogV2|DialogV2\??\.(wait|confirm|prompt)\(|\bD\(\)\.(wait|confirm|prompt)/.test(readFileSync(f, "utf8")));
assert.deepEqual(offenders, [], "DialogV2 directo fuera de ui.mjs");

// 2) expDialog arma las opciones y devuelve lo mismo que DialogV2.
let got = null;
const fake = { wait: async (o) => { got = ["wait", o]; return "a"; }, confirm: async (o) => { got = ["confirm", o]; return true; }, prompt: async (o) => { got = ["prompt", o]; return "x"; } };
const render = () => {};
assert.equal(await expDialog("wait", { title: "T", icon: "fa-solid fa-fire", lead: "Hola <b>", content: "<p>c</p>", buttons: [{ action: "a", label: "A" }], render, DialogV2: fake }), "a");
const [kind, o] = got;
assert.equal(kind, "wait");
assert.deepEqual(o.window, { title: "T", icon: "fa-solid fa-fire" });
assert.ok(o.classes.includes("expedicion") && o.classes.includes("exp-dialog"));
assert.equal(o.content, '<div class="xp-dlg"><p class="xp-dlg-lead">Hola &lt;b&gt;</p><p>c</p></div>', "frase de entrada escapada antes del contenido");
assert.equal(o.rejectClose, false, "cerrar no lanza error por defecto");
assert.equal(o.render, render, "pasa las demás opciones tal cual");
assert.equal(o.position.width, 460);
assert.equal(await expDialog("confirm", { title: "C", content: "<p>?</p>", width: 380, DialogV2: fake }), true);
assert.equal(got[0], "confirm"); assert.equal(got[1].position.width, 380);
assert.equal(await expDialog("prompt", { title: "P", content: "", DialogV2: fake }), "x");
await assert.rejects(() => expDialog("nope", { DialogV2: fake }), /expDialog/);
assert.equal(await expDialog("wait", { title: "x", DialogV2: null }), null, "sin DialogV2 devuelve null");
console.log("dialogs-frame OK");
