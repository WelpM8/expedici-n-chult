// 1.41.0: piezas del marco común de las ventanas (scripts/ui.mjs): escapan los textos, marcan el botón principal y
// no ponen acciones donde no las hay.
import assert from "node:assert/strict";

globalThis.game = { i18n: { lang: "es", localize: (k) => k, format: (k) => k }, settings: { get: () => undefined }, modules: { get: () => null } };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;") } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };

const { xpBtn, xpChip, xpPlaque, xpFoot, xpSection, xpEmpty } = await import("../scripts/ui.mjs");

const b = xpBtn({ action: "go", icon: "fa-solid fa-x", label: "A<b>", primary: true, data: { dir: 2 }, tip: "Ir \"ya\"" });
assert.match(b, /data-action="go"/);
assert.match(b, /data-dir="2"/);
assert.match(b, /class="exp-btn xp-btn xp-primary"/);
assert.match(b, /A&lt;b&gt;/);
assert.match(b, /data-tooltip="Ir &quot;ya&quot;"/);
assert.match(xpBtn({ action: "x", label: "y", disabled: true }), / disabled/);
assert.doesNotMatch(xpBtn({ action: "x", label: "y" }), /xp-primary/);

assert.match(xpChip({ icon: "fa-solid fa-sun", label: "Calor", tone: "coral" }), /class="xp-chip is-coral"/);
assert.match(xpChip({ label: "x" }), /class="xp-chip"/);

const p1 = xpPlaque({ badge: { label: "Día", value: 14 }, title: "Selva", sub: ["a", "b"], chips: "", tools: "" });
assert.match(p1, /class="xp-plaque"/);
assert.doesNotMatch(p1, /data-action/, "sin acción en la insignia, no hay botón");
const p2 = xpPlaque({ badge: { label: "Día", value: 14, action: "editDay", tip: "Cambiar" }, title: "Selva" });
assert.match(p2, /<button type="button" class="xp-badge" data-action="editDay"/);

const f = xpFoot({ left: "<span>pasos</span>", buttons: [b] });
assert.match(f, /class="xp-foot"/);
assert.ok(f.indexOf("pasos") < f.indexOf("data-action=\"go\""), "los pasos a la izquierda, los botones a la derecha");

assert.match(xpSection({ icon: "fa-solid fa-map", title: "Plan", hint: "h", body: "<p>x</p>" }), /<section class="xp-section">[\s\S]*<h3>Plan<\/h3>[\s\S]*<p>x<\/p>/);
assert.match(xpEmpty({ icon: "fa-solid fa-box", text: "Nada" }), /class="xp-empty"/);

console.log("ui-frame OK");
