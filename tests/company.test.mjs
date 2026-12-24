// 1.54.1: quién va en la expedición. Un animal de carga no hace guardias ni sale con papel en el HUD, aunque quedara uno
// apuntado; el DJ corrige cómo viaja cada uno y quién sale. Y el cuadro de elegir guía ya no se desplaza.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { setDay } from "./helpers/live.mjs";

const { hudCardHTML, roleOf } = await import("../scripts/hud.mjs");
const { cardCompany, setCompany, editCompany } = await import("../scripts/company.mjs");
const { roleOf: dayRole, watchers } = await import("../scripts/day.mjs");
const { isAnimal, participates, needsProfile } = await import("../scripts/needs.mjs");
const { getState } = await import("../scripts/state.mjs");
const { needsFor } = await import("../scripts/supplies.mjs");
const { guideHelps, NEED_KEYS, GUIDE_KEYS } = await import("../scripts/data/guides.mjs");
user.isGM = true;
setDay(14);
const set = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
for (const a of members) a.update = async (d) => { for (const [k, v] of Object.entries(d)) set(a, k, v); return a; };
const mule = members[4], dren = members[3];
mule.type = "npc"; mule.system.details = { type: { value: "beast" } };

// Un papel viejo guardado no vale: el HUD dice lo mismo que las reglas.
setState({ phase: "travel", hexes: { allowed: 3, moved: 1, path: [] }, plan: { navigatorId: "a", roles: { e: "watch", d: "watch" } } });
assert.equal(roleOf(mule), null, "la mula no vigila");
assert.equal(dayRole(mule, getState().plan), "none");
assert.ok(roleOf(dren), "Dren sí");
const row = (h) => h.split('class="xh-others"')[1] ?? "";
let h = hudCardHTML({ gm: true });
assert.match(row(h), /data-actor-id="e"/, "la mula va en la fila de animales");
assert.ok(!/class="xh-role"/.test(row(h).split("</div>")[0]), "sin icono de papel");
assert.match(h, /data-action="editCompany"/);
assert.ok(!/data-action="editCompany"/.test(hudCardHTML({ gm: false, mode: "full" })), "el jugador no lo edita");

// Fuera de la tarjeta, pero sigue contando.
await setCompany(mule, { as: null, hud: false });
assert.ok(!/data-actor-id="e"/.test(hudCardHTML({ gm: true })), "oculta");
assert.ok(needsFor(mule, {})?.food > 0, "sigue comiendo");
await setCompany(mule, { as: null, hud: null });

// Un personaje marcado como animal: deja la guardia, la orientación y el papel; come forraje.
setState({ phase: "camp", plan: { navigatorId: "d", roles: { d: "hunt" } }, camp: { choices: { d: "hunt" }, results: {}, watches: [["d", "a"], [], ["d"]], magic: [] } });
await setCompany(dren, { as: "animal", hud: null });
assert.ok(isAnimal(dren) && !participates(dren));
const s = getState();
assert.deepEqual([s.plan.navigatorId, s.plan.roles.d, s.camp.watches, s.camp.choices.d], [null, "none", [["a"], [], []], null]);
assert.ok(!watchers(s.plan, s).some(w => w.id === "d"));
// Y una bestia que viaja como viajera hace guardias.
await setCompany(mule, { as: "person", hud: null });
assert.ok(participates(mule) && !isAnimal(mule) && needsProfile(mule).food);
await setCompany(mule, { as: null, hud: null });
await setCompany(dren, { as: null, hud: null });
assert.ok(participates(dren) && !participates(mule), "automático otra vez");

// El guía contratado ya tiene su franja: con el grupo solo sale si le pasa algo.
const q = members[1]; q.name = "Qawasha"; q.type = "npc"; q.system.attributes.exhaustion = 0;
settings.set("expedicion-chult.journey", { guide: { id: "qawasha", since: 1, deal: true } });
assert.ok(!cardCompany().people.includes(q), "no se repite");
q.system.attributes.exhaustion = 2;
assert.ok(cardCompany().people.includes(q), "cansado: sale");
q.system.attributes.exhaustion = 0;
await setCompany(q, { as: null, hud: true });
assert.ok(cardCompany().people.includes(q), "el DJ manda");

// El cuadro enseña a todos y guarda solo lo que cambia.
foundry.applications.api.DialogV2.wait = async (o) => {
  assert.equal((o.content.match(/name="as\./g) ?? []).length, members.length);
  const elements = Object.fromEntries(members.flatMap(a => [[`as.${a.id}`, { value: "" }], [`hud.${a.id}`, { value: a === q ? "yes" : a === mule ? "no" : "" }]]));
  return o.buttons[0].callback(null, { form: { elements } });
};
assert.equal(await editCompany(), 1, "solo la mula cambia");

// Elegir guía: los botones invisibles no pueden estirar la ventana, y cada necesidad tiene a alguien que ayuda.
const css = readFileSync(new URL("../styles/expedicion-ui.css", import.meta.url), "utf8");
assert.match(css, /:is\(\.xg-list, \.xg-detail\) \{ position: relative/);
assert.match(css, /\.xg-item \{ position: relative/);
for (const n of NEED_KEYS) { const k = GUIDE_KEYS.filter(g => guideHelps(g, n)); assert.ok(k.length && k.length < GUIDE_KEYS.length, `${n}: ${k}`); }
console.log("COMPANY_OK");
