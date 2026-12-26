// El camino recorrido (1.67.0): una línea por día, que se apaga y se borra sola, y el botón para borrarlas.
import assert from "node:assert/strict";
import { members, setState, settings } from "./helpers/world.mjs";
import { liven, scene, setDay } from "./helpers/live.mjs";
const imp = (f) => import(`../scripts/${f}.mjs`);
const R = await imp("route"), { getState } = await imp("state"), { cancelDay, restoreSnapshot } = await imp("tools");
const set = (k, v) => settings.set(`expedicion-chult.${k}`, v), P = ["0010-0024", "0011-0024", "0012-0024"], days = () => scene.drawings.map(d => d.flags["expedicion-chult"]?.trail).filter(d => d !== undefined).sort((a, b) => a - b);
set("trail", "all"); set("trailDays", 5);
scene.drawings.push({ id: "ajeno", flags: {}, strokeAlpha: 1 });
// Cada día, su línea; repetir el día la cambia, no la dobla.
for (let d = 40; d <= 44; d++) { setDay(d); await R.drawTrail(P, d); }
await R.drawTrail(P.slice(0, 2), 44); assert.deepEqual(days(), [40, 41, 42, 43, 44]); assert.equal(scene.drawings.find(d => d.flags["expedicion-chult"]?.trail === 44).shape.points.length, 4);
assert.equal(await R.drawTrail(["0010-0024"], 44), null, "sin moverse no hay camino");
// Al amanecer: la que cumplió 5 días se va y las demás se apagan, las viejas más. Lo que no es del módulo no se toca.
assert.equal(await R.fadeTrails(45), 1); assert.deepEqual(days(), [41, 42, 43, 44]);
const alpha = (d) => scene.drawings.find(x => x.flags["expedicion-chult"]?.trail === d).strokeAlpha;
assert.ok(alpha(41) < alpha(42) && alpha(43) < alpha(44) && alpha(44) < 0.85 && alpha(41) > 0.25); assert.equal(scene.drawings.find(d => d.id === "ajeno").strokeAlpha, 1);
// Si la fecha va hacia atrás no se borra nada; con «Nunca», tampoco, y vuelven a verse enteras.
assert.equal(await R.fadeTrails(41), 0); assert.equal(alpha(44), 0.85);
set("trailDays", 0); assert.equal(await R.fadeTrails(400), 0); assert.ok([41, 42, 43, 44].every(d => alpha(d) === 0.85));
// Cambiar quién lo ve vale también para lo ya dibujado.
set("trail", "gm"); await R.fadeTrails(45); assert.ok(scene.drawings.filter(d => d.id !== "ajeno").every(d => d.hidden)); set("trail", "all"); await R.fadeTrails(45); assert.ok(scene.drawings.every(d => !d.hidden));
// Dos a la vez no se pisan.
set("trailDays", 3); const [a, b] = await Promise.all([R.fadeTrails(45), R.fadeTrails(45)]); assert.deepEqual([a, b], [2, 0]); assert.deepEqual(days(), [43, 44]);
// Cancelar un día ya acampado borra su línea; volver a la copia la devuelve.
setDay(44); setState({ phase: "camp", inPlace: false, startKey: P[0], hexes: { allowed: 2, moved: 2, path: P }, visitedHexes: P });
scene.grid.getTopLeftPoint = (o) => ({ x: o.i * 100, y: o.j * 100 }); scene.tokens[0] && (scene.tokens[0].update ??= async () => {});
members.forEach(liven);
await cancelDay(); assert.deepEqual(days(), [43]); await restoreSnapshot(); assert.deepEqual(days(), [43, 44]);
// El Panel: el plazo, y el botón, que pregunta. Decir que no, no borra; la casilla olvida los hexágonos.
const { journeySection, registerJourneySection } = await imp("apps/journey-section"); const heard = {}; Hooks.on = (n, f) => { (heard[n] ??= []).push(f); }; registerJourneySection();
let html = journeySection(); assert.match(html, /data-trail-days/); assert.match(html, /data-key="trailClear"/); assert.match(html, /<option value="3" selected>/);
const DV = foundry.applications.api.DialogV2, confirm = DV.confirm, asked = []; let answer = null;
DV.confirm = async (o) => { asked.push(o); return answer === null ? false : o.yes.callback(null, { form: { elements: { forget: { checked: answer } } } }); };
const run = async () => { for (const f of heard["expedicion-chult.panelAction"]) f("trailClear", {}); for (let i = 0; i < 60; i++) await new Promise(r => setTimeout(r, 0)); };
await run(); assert.equal(asked.length, 1); assert.match(asked[0].content, /name="forget"/); assert.deepEqual(days(), [43, 44]);
answer = false; await run(); assert.deepEqual(days(), []); assert.equal(getState().visitedHexes.length, 3, "sin la casilla, el terreno se recuerda"); assert.ok(scene.drawings.some(d => d.id === "ajeno"));
answer = true; await run(); assert.deepEqual(getState().visitedHexes, []);
html = journeySection(); assert.ok(!/data-key="trailClear"/.test(html), "sin nada que borrar no hay botón");
// Olvidar en plena marcha conserva lo de hoy.
setState({ phase: "travel", hexes: { allowed: 2, moved: 1, path: P.slice(0, 2) }, visitedHexes: ["0001-0001", ...P], ground: { key: P[1], known: true } });
assert.equal(await R.forgetGround(), 2); assert.deepEqual(getState().visitedHexes, P.slice(0, 2)); assert.equal(getState().ground.known, false);
DV.confirm = confirm;
console.log("TRAIL_OK");
