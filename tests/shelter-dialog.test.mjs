// 1.39.3: el selector de yesqueros extra de «Refugio y fuego» (1.39.1). DialogV2.wait de Foundry devuelve el `action`
// del botón cuando su callback devuelve null/undefined, así que «Cancelar» llegaba como "cancel" → 0 y la tirada se hacía
// igual. Cancelar o cerrar la ventana debe anular la acción; con 0–1 yesqueros no se pregunta nada.
import assert from "node:assert/strict";

globalThis.game = { i18n: { lang: "es", localize: (k) => k, format: (k) => k }, settings: { get: () => undefined }, modules: { get: () => null } };
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), mergeObject: (a, b) => ({ ...a, ...b }) } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };

const { askExtraTinderboxes } = await import("../scripts/weather.mjs");

// DialogV2 falso con la misma regla que el real: resultado = callback() ?? action; cerrar con rejectClose:false → null.
let shown = null;
const fakeDialog = (pick) => ({
  async wait(cfg) {
    shown = cfg;
    if (pick === "close") return null;
    const b = cfg.buttons.find(x => x.action === pick);
    return (await b.callback?.()) ?? b.action;
  }
});

assert.equal(await askExtraTinderboxes({ avail: 3, DialogV2: fakeDialog("cancel") }), null, "Cancelar anula");
assert.equal(await askExtraTinderboxes({ avail: 3, DialogV2: fakeDialog("close") }), null, "cerrar la ventana anula");
assert.equal(await askExtraTinderboxes({ avail: 3, DialogV2: fakeDialog("0") }), 0, "solo el yesquero base");
assert.equal(await askExtraTinderboxes({ avail: 3, DialogV2: fakeDialog("2") }), 2, "+2 extra");
assert.deepEqual(shown.buttons.map(b => b.action), ["0", "1", "2", "cancel"], "con 3 en reserva se ofrecen +1 y +2");

shown = null;
assert.equal(await askExtraTinderboxes({ avail: 2, DialogV2: fakeDialog("1") }), 1);
assert.deepEqual(shown.buttons.map(b => b.action), ["0", "1", "cancel"], "con 2 en reserva solo +1");

shown = null;
assert.equal(await askExtraTinderboxes({ avail: 1, DialogV2: fakeDialog("cancel") }), 0, "con 1 yesquero no se pregunta");
assert.equal(shown, null);
assert.equal(await askExtraTinderboxes({ avail: 5, DialogV2: null }), 0, "sin DialogV2 sigue sin extras");
console.log("shelter-dialog: OK");
