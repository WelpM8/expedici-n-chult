// Dados temáticos: modelos propios por tipo de tirada, con el color de respaldo si no se pueden usar.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
let themeOn = true, calm = false;
globalThis.game = {
  user: { id: "gm" }, i18n: { localize: k => k, format: k => k },
  settings: { get: (m, k) => (m === "core" ? (k === "photosensitiveMode" ? calm : undefined) : k === "dsnTheme" ? themeOn : undefined) }
};
globalThis.foundry = { utils: { getRoute: p => `/prefijo/${p}` } };
class DiceSystem {
  constructor(id, name, mode, group) { Object.assign(this, { id, name, mode, group }); }
  registerProcessMaterialCallback(fn) { this.paint = fn; }
}
const fakeDice3d = () => {
  const d = { colorsets: new Map(), systems: new Map(), presets: [] };
  d.addColorset = async (c, mode) => { d.colorsets.set(c.name, { ...c, mode }); };
  d.addSystem = (s) => d.systems.set(s.id, s);
  d.addDicePreset = (p) => { assert.ok(d.systems.has(p.system), "el juego se registra antes que sus dados"); d.presets.push(p); };
  return d;
};
const rollOf = (...dice) => ({ dice: dice.map(([faces, options = {}]) => ({ faces, options })) });

const { THEMES, applyTheme, previewDice, registerDice } = await import("../scripts/dice.mjs");
const names = Object.values(THEMES);

// Sin los modelos registrados, el color de siempre y el dado estándar: un juego 3D del jugador taparía el tema.
const early = applyTheme(rollOf([20]), THEMES.weather).dice[0].options;
assert.deepEqual(early.appearance, { colorset: "chult-clima", system: "standard" });
assert.equal(early.colorset, "chult-clima");

// Si la API de Dice So Nice no carga, siguen los colores y no se rompe nada.
const broken = fakeDice3d(), { warn } = console;
console.warn = () => {};
await registerDice(broken, { loadApi: async () => { throw new Error("no está"); } });
console.warn = warn;
assert.deepEqual([...broken.colorsets.keys()], names);
assert.equal(broken.presets.length, 0);
assert.equal(applyTheme(rollOf([20]), THEMES.camp).dice[0].options.appearance.system, "standard");

const dice3d = fakeDice3d();
let route = null;
await registerDice(dice3d, { loadApi: async (r) => { route = r; return { DiceSystem }; } });
assert.equal(route, "/prefijo/modules/dice-so-nice/api.js", "respeta el prefijo de ruta del servidor");
assert.deepEqual([...dice3d.systems.keys()], names, "un juego por tipo de tirada");
for (const s of dice3d.systems.values()) { assert.equal(s.mode, "default"); assert.equal(s.group, "EXP.Dice.Category"); }

// Todos los modelos declarados existen, son GLB y su único nodo raíz es el dado.
const types = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"];
for (const name of names) {
  const mine = dice3d.presets.filter(p => p.system === name);
  assert.deepEqual(mine.map(p => p.type).filter(t => t !== "d3").sort(), [...types].sort(), name);
  for (const p of mine) {
    assert.ok(p.modelFile.startsWith("modules/expedicion-chult/models/"));
    const buf = fs.readFileSync(path.join(root, p.modelFile.replace("modules/expedicion-chult/", "")));
    assert.equal(buf.toString("latin1", 0, 4), "glTF");
    const json = JSON.parse(buf.toString("utf8", 20, 20 + buf.readUInt32LE(12)));
    assert.equal(json.scenes[0].nodes.length, 1, p.modelFile);
    assert.ok(json.materials.some(m => m.name === "Cuerpo"), `${p.modelFile}: el brillo se busca por nombre`);
  }
}
// El 1d3 que decide cuántos encuentros o jornadas se retrasa rueda con los dados de peligro.
assert.ok(dice3d.presets.some(p => p.type === "d3" && p.system === THEMES.danger));
const files = fs.readdirSync(path.join(root, "models"), { recursive: true }).filter(f => String(f).endsWith(".glb"));
assert.equal(files.length, dice3d.presets.length, "ni modelos sueltos ni de menos");

// Cada color de respaldo dice todo lo suyo: lo que falte lo pondría el dado del jugador.
for (const c of dice3d.colorsets.values()) {
  for (const k of ["foreground", "background", "outline", "edge", "texture", "material", "font"]) assert.ok(c[k], `${c.name}: ${k}`);
  assert.notEqual(c.texture, "none", c.name);
  assert.equal(c.mode, "default");
}

// La tirada lleva el juego y conserva lo que ya traían los dados.
const roll = applyTheme(rollOf([20, { flavor: "Guía", rollOrder: 1 }], [4]), THEMES.jungle);
for (const d of roll.dice) assert.deepEqual(d.options.appearance, { colorset: "chult-jungla", system: "chult-jungla" });
assert.equal(roll.dice[0].options.flavor, "Guía", "el rótulo del dado no se pisa");
assert.equal(roll.dice[0].options.rollOrder, 1);
assert.equal(roll.dice[1].options.flavor, undefined);
// Un dado sin modelo en el juego (el 1d2 de la lluvia ligera) sale con el estándar y el color del tema.
const odd = applyTheme(rollOf([2], [3], [7], [100]), THEMES.weather).dice.map(d => d.options.appearance);
assert.deepEqual(odd.map(a => a.system), ["standard", "standard", "standard", "chult-clima"]);
assert.ok(odd.every(a => a.colorset === "chult-clima"));
assert.equal(applyTheme(rollOf([3]), THEMES.danger).dice[0].options.appearance.system, "chult-peligro");
themeOn = false;
assert.deepEqual(applyTheme(rollOf([20]), THEMES.jungle).dice[0].options, {}, "apagado, no se toca nada");
themeOn = true;

// Verlos sin viajar: los cinco juegos, un d20 y un d6 de cada uno, solo en esta pantalla y aunque el ajuste esté apagado.
themeOn = false;
let shown = null, enabled = true;
globalThis.Roll = class { constructor(f) { this.dice = f.split(" + ").map(x => ({ faces: Number(x.slice(2)), options: {} })); } async evaluate() { return this; } };
assert.equal(await previewDice(), false, "sin Dice So Nice, lo dice");
game.dice3d = { showForRoll: async (roll, user, sync) => { shown = { roll, sync }; return enabled; } };
assert.equal(await previewDice(), true);
assert.equal(shown.sync, false);
assert.deepEqual(shown.roll.dice.map(d => [d.faces, d.options.appearance.system]), names.flatMap(n => [[20, n], [6, n]]));
enabled = false; assert.equal(await previewDice(), false, "si el usuario tiene los dados apagados, avisa");
delete game.dice3d; themeOn = true;

// Los dados viven: el brillo cambia con el tiempo, sin apagarse ni deslumbrar.
const glow = (name, seconds = 12) => {
  const m = { name: "Cuerpo", emissiveIntensity: 1 };
  dice3d.systems.get(name).paint("d20", m, {});
  if (!m.mixer) return null;
  const out = [];
  for (let t = 0; t < seconds; t += 1 / 60) { m.mixer.update(1 / 60); out.push(m.emissiveIntensity); }
  return out;
};
for (const name of names) {
  const g = glow(name);
  assert.ok(Math.max(...g) - Math.min(...g) > 0.1, `${name} se mueve`);
  assert.ok(Math.min(...g) > 0.2 && Math.max(...g) < 3, `${name}: ${Math.min(...g)}–${Math.max(...g)}`);
}
const other = { name: "Numeros" };
dice3d.systems.get(THEMES.weather).paint("d20", other, {});
assert.equal(other.mixer, undefined, "los números no parpadean");
// Con el modo fotosensible de Foundry, luz fija.
calm = true;
for (const name of names) assert.equal(glow(name), null, name);
console.log("DICE_THEMES_OK");
