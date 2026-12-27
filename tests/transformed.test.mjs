// 1.68.0: el puente con Transformaciones de Grim Hollow. Quien ya no está vivo no come, y su olfato baja la CD de cazar.
import assert from "node:assert/strict";
import { members, user } from "./helpers/world.mjs";

const { detectNeeds, needsProfile } = await import("../scripts/needs.mjs");
const { computeDC, DC_SOURCES, registerDC } = await import("../scripts/dcs.mjs");
const { getRules } = await import("../scripts/settings.mjs").then(m => (m.getRules ? m : import("../scripts/rules.mjs")));
user.isGM = true;
const vera = members[0], GHT = "transformaciones-grim-hollow";
vera.system.details = { type: { value: "humanoid" } };
const hungry = (t) => { const n = detectNeeds(vera); return [n.food, n.water, n.diseaseImmune, t]; };
assert.deepEqual(hungry("viva"), [true, true, false, "viva"]);

const get = game.modules.get;
let type = "undead", api = { creatureTypeOf: (a) => (a === vera ? type : null) };
game.modules.get = (id) => (id === GHT ? { active: true, api } : get.call(game.modules, id));
assert.deepEqual(hungry("vampira"), [false, false, true, "vampira"]);
assert.equal(detectNeeds(members[1]).food, true, "solo ella");
type = "humanoid"; assert.equal(detectNeeds(vera).food, true, "un licántropo come como cualquiera");
vera.system.details.type.value = "construct"; assert.equal(detectNeeds(vera).food, false, "y a un constructo no se le abre el hambre"); vera.system.details.type.value = "humanoid";
api = {}; assert.equal(detectNeeds(vera).food, true, "una versión vieja del módulo no rompe nada");
api = { creatureTypeOf() { throw new Error("x"); } }; assert.equal(needsProfile(vera).food, true);
game.modules.get = get;

const ctx = { zone: Object.keys(getRules().zones).find(z => getRules().zones[z].hunt), rules: getRules() };
const before = computeDC("hunt", ctx), n = DC_SOURCES.length;
const nose = (kind) => (kind === "hunt" ? [{ label: "Buen olfato", value: -2 }, { label: "", value: 5 }, { label: "roto", value: NaN }] : null);
assert.equal(registerDC(nose), true); assert.equal(registerDC(nose), false, "una sola vez"); assert.equal(registerDC("x"), false); assert.equal(DC_SOURCES.length, n + 1);
const after = computeDC("hunt", ctx);
assert.equal(after.dc, before.dc - 2); assert.deepEqual(after.parts.at(-1), { label: "Buen olfato", value: -2 });
assert.equal(computeDC("nav", ctx).dc, computeDC("nav", { ...ctx, bare: true }).dc);
DC_SOURCES.length = n;
console.log("TRANSFORMED_OK");
