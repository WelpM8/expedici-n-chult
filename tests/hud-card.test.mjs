// 1.41.0: el HUD es una tarjeta propia (movible y plegable) en vez de un bloque dentro del panel de Chult.
// DJ: CD y botón del Panel. Jugadores: según «HUD de jugadores»; perdidos, sin zona. La posición se mantiene en pantalla.
import assert from "node:assert/strict";
import { setState, settings, user, partyActor } from "./helpers/world.mjs";

const { hudCardHTML, clampPos, onRenderRegionHUD } = await import("../scripts/hud.mjs");
setState({ phase: "travel", hexes: { allowed: 3, moved: 1 } });

user.isGM = true;
const gm = hudCardHTML({ gm: true, mode: "full" });
assert.match(gm, /id="expedicion-hud"/);
assert.match(gm, /data-action="openPanel"/, "DJ: botón del Panel");
assert.match(gm, /class="xh-gm"/, "DJ: fila de CD");
assert.match(gm, /data-action="toggleHud"/, "plegar");
assert.match(gm, /Deep jungle/);
assert.match(gm, /class="xh-supplies"/);
assert.equal((gm.match(/class="xh-member/g) ?? []).length, 5, "cinco retratos");
assert.match(gm, /Day 14/);

user.isGM = false;
const full = hudCardHTML({ gm: false, mode: "full" });
assert.ok(!/data-action="openPanel"/.test(full) && !/class="xh-gm"/.test(full), "jugador: sin CD ni Panel");
assert.match(full, /class="xh-supplies"/);
const basic = hudCardHTML({ gm: false, mode: "basic" });
assert.match(basic, /Deep jungle/); assert.match(basic, /xh-chips/);
assert.ok(!/class="xh-supplies"/.test(basic), "básico: sin la reserva");
assert.ok(!/class="xh-member/.test(basic), "básico: sin el grupo (como hoy)");
assert.equal(hudCardHTML({ gm: false, mode: "none" }), "", "nada");

partyActor.flags["dnd-tomb-annihilation"] = { lost: true };
const lost = hudCardHTML({ gm: false, mode: "full" });
assert.ok(!lost.includes("Deep jungle"), "perdidos: el jugador no ve la zona");
assert.match(hudCardHTML({ gm: true, mode: "full" }), /Deep jungle/, "el DJ sí");
delete partyActor.flags["dnd-tomb-annihilation"];

// Plegada: solo la cabecera.
settings.set("expedicion-chult.hudCard", { collapsed: true });
const folded = hudCardHTML({ gm: true, mode: "full" });
assert.match(folded, /is-collapsed/);
assert.ok(!/class="xh-body"/.test(folded), "plegada sin cuerpo");
assert.match(folded, /aria-expanded="false"/);
settings.delete("expedicion-chult.hudCard");

assert.deepEqual(clampPos({ left: 5000, top: -20 }, { width: 320, height: 200 }, { innerWidth: 1280, innerHeight: 720 }), { left: 960, top: 0 });
assert.deepEqual(clampPos({ left: 40, top: 100 }, { width: 320, height: 200 }, { innerWidth: 1280, innerHeight: 720 }), { left: 40, top: 100 });
assert.deepEqual(clampPos({ left: 10, top: 10 }, { width: 2000, height: 900 }, { innerWidth: 1280, innerHeight: 720 }), { left: 0, top: 0 }, "más grande que la pantalla: arriba a la izquierda");

// El panel de Chult ya no recibe el bloque; a los jugadores perdidos se les sigue quitando terreno y amenaza.
let inserted = 0, removed = 0;
const fakeEl = { remove: () => removed++ };
const box = { insertAdjacentHTML: () => inserted++, querySelectorAll: () => [] };
const root = { querySelector: (q) => (q === ".region-contents" ? box : null), querySelectorAll: (q) => (q.includes("terrain-type") ? [fakeEl, fakeEl] : []) };
Object.setPrototypeOf(root, Object.prototype);
user.isGM = false;
partyActor.flags["dnd-tomb-annihilation"] = { lost: true };
onRenderRegionHUD({}, root);
assert.equal(inserted, 0, "sin bloque dentro del panel de Chult");
assert.equal(removed, 2, "terreno y amenaza fuera");
// Sin bucle: medir el panel de Chult no vuelve a pedir que se dibuje (antes, jugador perdido sin posición guardada → bucle).
let renders = 0;
globalThis.canvas = { scene: { id: "otra" }, manager: { hud: { render: () => renders++ } } };
const rootR = { ...root, getBoundingClientRect: () => ({ left: 10, top: 500, width: 300, height: 100 }) };
onRenderRegionHUD({}, rootR);
await new Promise(r => setTimeout(r, 150));
assert.equal(renders, 0, "onRenderRegionHUD no vuelve a dibujar el panel de Chult");
delete partyActor.flags["dnd-tomb-annihilation"];
// 1.41.2: la amenaza de la zona va en el HUD (salvo jugadores perdidos), y el recuadro de información del panel de Chult
// (terreno, amenaza, tiempo) se puede ocultar dejando el botón del Rastreador de Aventuras.
user.isGM = false;
assert.match(hudCardHTML({ gm: false, mode: "full" }), /greater threat/, "amenaza para el jugador");
partyActor.flags["dnd-tomb-annihilation"] = { lost: true };
assert.ok(!/greater threat/.test(hudCardHTML({ gm: false, mode: "full" })), "perdidos: sin amenaza");
delete partyActor.flags["dnd-tomb-annihilation"];
const { hideRegionInfo } = await import("../scripts/hud.mjs");
const el = (name, kids = []) => { const n = { name, hidden: false, children: kids, classList: { add(c) { if (c === "exp-toa-hidden") n.hidden = true; } } }; for (const k of kids) k.parentElement = n; return n; };
const btn = el("tracker");
const info = el("info", [el("terrain"), el("threat"), el("weather")]);
const wrap = el("wrap", [el("toggle"), btn]);
const toaRoot = el("root", [info, wrap]);
toaRoot.querySelector = (q) => (q === '[data-action="openTracker"]' ? btn : null);
assert.equal(hideRegionInfo(toaRoot), true);
assert.ok(info.hidden && wrap.children[0].hidden, "se oculta la información");
assert.ok(!btn.hidden && !wrap.hidden, "el botón queda");
const noBtn = el("root", [el("region-contents")]);
noBtn.querySelector = (q) => (q === ".region-contents" ? noBtn.children[0] : null);
assert.equal(hideRegionInfo(noBtn), true);
assert.ok(noBtn.children[0].hidden, "sin botón: se oculta el recuadro de la región");
console.log("hud-card OK");
