// 1.41.0: el HUD es una tarjeta propia (movible y plegable) en vez de un bloque dentro del panel de Chult.
// DJ: CD y botón del Panel. Jugadores: según «HUD de jugadores»; perdidos, sin zona. La posición se mantiene en pantalla.
import assert from "node:assert/strict";
import { setState, settings, user, partyActor, members } from "./helpers/world.mjs";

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
assert.match(basic, /Deep jungle/); assert.match(basic, /xh-sky/);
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
// 1.41.3: el DJ lleva en la tarjeta los botones del momento (los mismos que la barra del Panel), el progreso del día
// (puntos de hexes y comprobaciones de encuentro), accesos al Panel y el papel de cada uno.
{
  const { setState: set } = await import("./helpers/world.mjs");
  const acts = (h) => [...h.matchAll(/<button[^>]*data-hud="(run|panel)"[^>]*>/g)].map(m => m[1] === "run" ? m[0].match(/data-run="([^"]+)"/)[1] : `panel:${m[0].match(/data-tab="([^"]+)"/)[1]}`);
  const foot = (h) => { const i = h.indexOf('class="xh-actions"'); return i < 0 ? "" : h.slice(i, h.indexOf("</div>", i)); };
  user.isGM = true;
  set({});
  assert.deepEqual(acts(foot(hudCardHTML({ gm: true }))), ["startDay"], "amanecer: Empezar el día");
  assert.match(foot(hudCardHTML({ gm: true })), /xp-primary/);
  set({ dawnStep: 2 });
  assert.deepEqual(acts(foot(hudCardHTML({ gm: true }))), ["continueDay"]);
  set({ phase: "travel", hexes: { allowed: 3, moved: 1, path: [] } });
  let h = hudCardHTML({ gm: true });
  assert.deepEqual(acts(foot(h)), ["panel:day", "endTravel"], "viaje sin ruta: elegir hex en el Panel y acampar");
  assert.equal((h.match(/class="xh-pip(?: is-done)?"/g) ?? []).length, 3, "tres puntos de hexes");
  assert.equal((h.match(/class="xh-pip is-done/g) ?? []).length, 1, "uno hecho");
  set({ phase: "travel", stopped: "storm", hexes: { allowed: 3, moved: 1, path: [] } });
  assert.deepEqual(acts(foot(hudCardHTML({ gm: true }))), ["go", "shelter"], "tormenta: seguir o refugiarse");
  set({ phase: "travel", hexes: { allowed: 3, moved: 3, path: [] } });
  assert.deepEqual(acts(foot(hudCardHTML({ gm: true }))), ["endTravel"]);
  set({ phase: "camp" });
  assert.deepEqual(acts(foot(hudCardHTML({ gm: true }))), ["panelAction"]);
  assert.match(foot(hudCardHTML({ gm: true })), /data-key="resolveCamp"/);
  set({ phase: "night" });
  assert.match(foot(hudCardHTML({ gm: true })), /data-key="dawn"/);
  assert.match(foot(hudCardHTML({ gm: true })), /data-key="readSky"/, "de noche: leer el cielo");
  set({ phase: "night", forecast: { day: 15, zone: "jungle", weather: { sky: "heavy" }, read: { ok: true } } });
  assert.ok(!/data-key="readSky"/.test(foot(hudCardHTML({ gm: true }))), "ya leído: no se ofrece");
  assert.match(hudCardHTML({ gm: true }), /Tomorrow: Heavy rain/, "ficha del pronóstico");
  user.isGM = false;
  assert.match(hudCardHTML({ gm: false, mode: "full" }), /Tomorrow: Heavy rain/, "leído: también los jugadores");
  set({ phase: "night", forecast: { day: 15, zone: "jungle", weather: { sky: "heavy" }, read: null } });
  assert.ok(!/Tomorrow:/.test(hudCardHTML({ gm: false, mode: "full" })), "sin leer: los jugadores no");
  user.isGM = true;
  assert.match(hudCardHTML({ gm: true }), /Tomorrow: Heavy rain \(unread\)/, "el DJ sí, marcado");
  // Comprobaciones de encuentro del día
  set({ phase: "travel", hexes: { allowed: 3, moved: 1, path: [] }, encounters: [{ slot: "morning", hit: false, roll: 4, target: 15 }, { slot: "afternoon", hit: true, roll: 17, target: 15, draw: { name: "Girallons" } }] });
  h = hudCardHTML({ gm: true });
  assert.match(h, /class="xh-slot is-clear"[^>]*data-slot="morning"/);
  assert.match(h, /class="xh-slot is-hit"[^>]*data-slot="afternoon"/);
  assert.match(h, /class="xh-slot is-pending"[^>]*data-slot="night"/);
  // Accesos: la reserva abre el Panel en Reserva; las CD, en Día
  assert.match(h, /class="xh-stock[^"]*"[^>]*data-hud="panel"[^>]*data-tab="supplies"/);
  assert.match(h, /class="xh-gm"[^>]*data-hud="panel"[^>]*data-tab="day"/);
  // Papeles: orientador, busca comida, caza
  assert.match(h, /data-actor-id="a"[\s\S]*?class="xh-role"[^>]*><i class="fa-solid fa-compass"/);
  assert.match(h, /data-actor-id="b"[\s\S]*?class="xh-role"[^>]*><i class="fa-solid fa-leaf"/);
  set({ phase: "camp", camp: { choices: { a: "hunt" }, results: {}, watches: [["d"], [], []], magic: [] } });
  h = hudCardHTML({ gm: true });
  assert.match(h, /data-actor-id="a"[\s\S]*?class="xh-role"[^>]*><i class="fa-solid fa-crosshairs"/, "campamento: actividad");
  // Jugador: sin botones, sin accesos al Panel, sin comprobaciones; su personaje resaltado
  user.isGM = false;
  for (const m of members) m.isOwner = m.id === "c";
  h = hudCardHTML({ gm: false, mode: "full" });
  assert.ok(!/xh-actions|data-hud=|xh-slot/.test(h), "jugador: nada del DJ");
  assert.match(h, /class="xh-member[^"]*is-mine[^"]*" data-actor-id="c"/, "su personaje");
  assert.ok(!/is-mine[^"]*" data-actor-id="a"/.test(h));
  for (const m of members) m.isOwner = true;
  set({});
}
// 1.41.3: se pliega solo al empezar un combate y vuelve como estaba al acabar (si no lo tocaste); atajo para ocultarlo.
{
  const { combatFold, toggleHudHidden, hudVisible, hudCardState: st } = await import("../scripts/hud.mjs");
  globalThis.game.settings.set = async (m, k, v) => settings.set(`${m}.${k}`, v);
  settings.set("expedicion-chult.hudCombatFold", true);
  settings.set("expedicion-chult.hudCard", { left: 5, top: 6 });
  await combatFold(true);
  assert.deepEqual(st(), { left: 5, top: 6, collapsed: true, autoFolded: true }, "combate: plegado");
  await combatFold(false);
  assert.deepEqual(st(), { left: 5, top: 6, collapsed: false, autoFolded: false }, "fin: como estaba");
  settings.set("expedicion-chult.hudCard", { collapsed: true });
  await combatFold(true); await combatFold(false);
  assert.equal(st().collapsed, true, "si ya estaba plegado, sigue plegado");
  settings.set("expedicion-chult.hudCombatFold", false);
  settings.set("expedicion-chult.hudCard", {});
  await combatFold(true);
  assert.ok(!st().collapsed, "ajuste apagado: no se pliega");
  assert.equal(hudVisible(), true);
  await toggleHudHidden();
  assert.equal(hudVisible(), false, "atajo: oculto");
  await toggleHudHidden();
  assert.equal(hudVisible(), true, "atajo otra vez: visible");
  settings.delete("expedicion-chult.hudCard");
}
// 1.50.77: el momento del día, el cielo con lo que le hace al viaje, avisos, y de qué sale cada CD.
{
  const { hudAlerts } = await import("../scripts/hud.mjs");
  const { setState: set } = await import("./helpers/world.mjs");
  const impacts = (h) => [...h.matchAll(/data-impact="([^"]+)"/g)].map(m => m[1]);
  const res = partyActor.flags["expedicion-chult"].reserve, before = { ...res };
  user.isGM = true;
  set({ phase: "camp" });
  let h = hudCardHTML({ gm: true });
  assert.match(h, /class="xh-track"[^>]*aria-label="Camp[^"]*"><span class="is-done"[^>]*><\/span><span class="is-done"[^>]*><\/span><span class="is-now"/);
  // Barro y corriente, según cómo viajen; el agua por persona, siempre.
  const flood = { sky: "heavy", temp: "humid", fog: false, event: "swampTide" };
  set({ phase: "travel", plan: { means: "foot" }, weather: flood });
  h = hudCardHTML({ gm: true });
  assert.deepEqual(impacts(h), ["water", "mud", "contagion", "gear"]);
  assert.match(h, /class="xh-event is-coral" data-tooltip="[^"]+"/, "el suceso explica lo que hace");
  set({ phase: "travel", plan: { means: "canoe" }, weather: flood });
  assert.deepEqual(impacts(hudCardHTML({ gm: true })), ["water", "current", "contagion", "gear"]);
  set({ weather: { sky: "clear", temp: "humid", fog: false, event: "dragonflies" } });
  assert.deepEqual(impacts(hudCardHTML({ gm: true })), ["water", "noMosquitoes"]);
  // El cambio de tiempo que aún no llega; cuando llega, desaparece.
  set({ weather: { sky: "heavy", temp: "humid", fog: false, event: null, shift: { slot: "night", kind: "squall", sky: "storm" } } });
  assert.match(hudCardHTML({ gm: true }), /Tonight: Tropical storm/);
  set({ weather: { sky: "storm", temp: "humid", fog: false, event: null, shift: { slot: "night", kind: "squall", sky: "storm", applied: true } } });
  assert.doesNotMatch(hudCardHTML({ gm: true }), /Tonight:/);
  // Con la tarjeta del clima solo para el DJ, el jugador ve el cielo y el suceso, no lo que hacen ni lo que viene.
  settings.set("expedicion-chult.publicCards", { weather: false });
  set({ weather: { ...flood, shift: { slot: "night", kind: "squall", sky: "storm" } } });
  user.isGM = false;
  h = hudCardHTML({ gm: false, mode: "full" });
  assert.match(h, /Swamp tide/); assert.deepEqual(impacts(h), []);
  assert.doesNotMatch(h, /Tonight:/); assert.doesNotMatch(h, /class="xh-event[^>]*data-tooltip/);
  settings.set("expedicion-chult.publicCards", { weather: true });
  assert.ok(impacts(hudCardHTML({ gm: false, mode: "full" })).length);
  user.isGM = true;
  settings.delete("expedicion-chult.publicCards");
  // Las CD dicen de qué salen y si el día las sube o las baja.
  set({ phase: "travel", weather: { sky: "storm", temp: "humid", fog: false, event: null } });
  h = hudCardHTML({ gm: true });
  assert.match(h, /<div class="is-up" data-tooltip="[^"]*with disadvantage"><dt>Nav<\/dt>/);
  assert.match(h, /<div class="is-down" data-tooltip="Deep jungle \d+, [^"]+−\d+[^"]*"><dt>Water<\/dt>/);
  assert.match(h, /class="xh-slots-label">Encounters <b>\d+\+<\/b>/);
  // Avisos: el viaje parado, siempre a la vista; plegada, también la reserva y quien está al límite.
  Object.assign(res, { water: 1, food: 50 });
  set({ phase: "travel", stopped: "storm" });
  assert.deepEqual(hudAlerts().map(x => x.key), ["storm", "water", "exhausted"]);
  assert.deepEqual(hudAlerts(undefined, { mode: "basic" }).map(x => x.key), ["storm"], "básico: sin reserva ni grupo");
  assert.match(hudCardHTML({ gm: true }), /class="xh-alert is-coral" role="status"/);
  settings.set("expedicion-chult.hudCard", { collapsed: true });
  h = hudCardHTML({ gm: true });
  assert.equal((h.match(/class="xh-glyph/g) ?? []).length, 4, "el cielo y tres avisos");
  assert.match(h, /class="xh-track"/);
  settings.delete("expedicion-chult.hudCard");
  // La reserva, en filas completas.
  assert.match(hudCardHTML({ gm: true }), /class="xh-supplies" style="--xh-cols:[345]"/);
  for (const k of Object.keys(res)) delete res[k];
  Object.assign(res, before);
  set({});
}
// La hierba activa, con el Herbolario de Armería y Botica, es la suya.
{
  const get = game.modules.get;
  game.modules.get = (id) => (id === "armas-ampliadas" ? { active: true } : get.call(game.modules, id));
  globalThis.HerbolarioAlquimia = { openHerbalism() {}, hamund: { herbStatus: () => ({ active: { id: "fanana", name: "Fanana" } }) } };
  assert.match(hudCardHTML({ gm: true, mode: "full" }), /class="exp-hud-herb" data-herb-actor="[^"]+" title="Fanana"/);
  globalThis.HerbolarioAlquimia.hamund.herbStatus = () => ({ active: null });
  assert.doesNotMatch(hudCardHTML({ gm: true, mode: "full" }), /exp-hud-herb/);
  game.modules.get = get; delete globalThis.HerbolarioAlquimia;
}
console.log("hud-card OK");
