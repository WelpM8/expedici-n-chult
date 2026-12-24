// 1.41.0: Marcha y Campamento con el marco nuevo (placa, tabla, barra): conservan sus acciones de la 1.40.0 como DJ y
// como jugador, las acciones del DJ solo las ve el DJ, y un jugador con el grupo perdido no ve la zona.
import assert from "node:assert/strict";
import { setState, actionsOf, user, members, partyActor } from "./helpers/world.mjs";

const { MarchApp } = await import("../scripts/apps/march-app.mjs");
const { CampApp } = await import("../scripts/apps/camp-app.mjs");
// El botón del Herbolario sale con Armería y Botica.
const mods = game.modules.get;
game.modules.get = (id) => (id === "armas-ampliadas" ? { active: true } : mods.call(game.modules, id));
globalThis.HerbolarioAlquimia = { openHerbalism() {} };
const m = new MarchApp(), c = new CampApp();
const OLD = {"gm:marchIdle": [], "gm:marchTravel": ["rollMarchAbsent"], "gm:campOpen": ["autoWatches", "fillWater", "openHerbalism", "resolve", "rollAbsent", "shelterFire"], "gm:campDone": ["autoWatches", "fillWater", "openHerbalism", "resolve", "rollAbsent", "shelterFire"], "pl:marchIdle": [], "pl:marchTravel": [], "pl:campOpen": ["fillWater", "openHerbalism", "roll"], "pl:campDone": ["fillWater", "openHerbalism"]};
const CASES = {
  marchIdle: [m, {}], marchTravel: [m, { phase: "travel", hexes: { allowed: 3, moved: 1 } }],
  campOpen: [c, { phase: "camp", camp: { choices: { a: "forage", b: "rest" }, results: {}, watches: [["a"], [], []], magic: [] } }],
  campDone: [c, { phase: "camp", camp: { choices: { a: "forage" }, results: { a: { success: true, total: 15, dc: 12 } }, watches: [["a"], ["b"], ["c"]], magic: [] } }]
};
const GM_ONLY = ["resolve", "rollAbsent", "shelterFire", "autoWatches", "rollMarchAbsent"];
for (const gm of [true, false]) {
  user.isGM = gm;
  for (const mem of members) mem.isOwner = gm || mem.id === "a";
  for (const [k, [app, st]] of Object.entries(CASES)) {
    setState(st);
    const html = await app._renderHTML();
    const key = `${gm ? "gm" : "pl"}:${k}`;
    assert.match(html, /class="xp-plaque/, `${key}: placa`);
    assert.match(html, /class="xp-table/, `${key}: tabla de personajes`);
    const acts = actionsOf(html);
    for (const a of OLD[key]) assert.ok(acts.has(a), `${key}: falta «${a}»`);
    if (!gm) for (const a of GM_ONLY) assert.ok(!acts.has(a), `${key}: un jugador no ve «${a}»`);
    // Las acciones del DJ, en la barra de abajo.
    if (gm && k === "campOpen") {
      const foot = html.slice(html.indexOf('class="xp-foot"'));
      for (const a of ["resolve", "rollAbsent", "shelterFire"]) assert.match(foot, new RegExp(`data-action="${a}"`), `${key}: «${a}» en la barra`);
      assert.match(foot, /data-action="resolve"[^>]*|xp-primary[^>]*data-action="resolve"/);
    }
  }
}
// Resultado como sello.
user.isGM = true;
setState(CASES.campDone[1]);
assert.match(await c._renderHTML(), /class="xp-stamp is-ok"/);

// Jugador con el grupo perdido: ni Marcha ni Campamento dicen la zona.
user.isGM = false;
partyActor.flags["dnd-tomb-annihilation"] = { lost: true };
setState(CASES.campOpen[1]);
assert.doesNotMatch(await c._renderHTML(), /Deep jungle/);
setState({});
assert.doesNotMatch(await m._renderHTML(), /Deep jungle/);
delete partyActor.flags["dnd-tomb-annihilation"];
user.isGM = true;

console.log("march-camp-frame OK");
