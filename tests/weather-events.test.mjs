/**
 * Clima vivo (1.42.0): qué sucesos pueden salir según el cielo, la zona y la temperatura, y qué cambia cada uno
 * (`weatherMods`), y que las CD del día los recogen.
 * Uso: node tests/weather-events.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (o) => structuredClone(o) } };
globalThis.game = { i18n: { lang: "es", localize: (k) => k, format: (k) => k }, settings: { get: () => ({}) }, modules: { get: () => null } };

const E = await imp("data/weather-events.mjs");
const { DEFAULT_RULES } = await imp("data/rules.mjs");
const { computeDC } = await imp("dcs.mjs");
const rules = structuredClone(DEFAULT_RULES);

// 1. Cada suceso tiene sus condiciones.
const can = (event, w) => E.eventPossible(event, w);
assert.ok(can("monsoon", { sky: "heavy", zone: "jungle" }));
assert.ok(!can("monsoon", { sky: "light", zone: "jungle" }));
assert.ok(can("flashFlood", { sky: "storm", zone: "river" }) && !can("flashFlood", { sky: "storm", zone: "jungle" }));
assert.ok(can("mudslide", { sky: "heavy", zone: "mountain" }) && !can("mudslide", { sky: "heavy", zone: "swamp" }));
assert.ok(can("treefall", { sky: "storm", zone: "deepJungle" }) && !can("treefall", { sky: "heavy", zone: "deepJungle" }));
assert.ok(can("miasma", { sky: "light", zone: "swamp", fog: true }) && !can("miasma", { sky: "light", zone: "swamp", fog: false }));
assert.ok(can("wildfire", { sky: "clear", temp: "scorching", zone: "jungle", streak: "drought" }));
assert.ok(!can("wildfire", { sky: "clear", temp: "scorching", zone: "jungle", streak: null }), "sin sequía no hay incendio");
assert.ok(can("mirage", { sky: "clear", temp: "hot", zone: "wasteland" }) && !can("mirage", { sky: "clear", temp: "humid", zone: "wasteland" }));
assert.ok(can("starryNight", { sky: "clear", zone: "hill" }) && !can("starryNight", { sky: "light", zone: "hill" }));
assert.ok(can("eerieCalm", { sky: "clear", temp: "humid", zone: "jungle" }) && !can("eerieCalm", { sky: "clear", temp: "hot", zone: "jungle" }));
for (const k of E.WEATHER_EVENTS) assert.ok(E.EVENT_ICON[k], `icono de ${k}`);

// 2. Tirada: ~30 % de días con suceso (d20 ≥ 15); siempre uno posible.
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
assert.equal(E.rollWeatherEvent({ sky: "storm", zone: "jungle", rand: seq(0.5) }), null, "d20 11: nada");
const ev = E.rollWeatherEvent({ sky: "storm", zone: "jungle", rand: seq(0.99, 0.1) });
assert.ok(["monsoon", "treefall"].includes(ev), `tormenta en selva: ${ev}`);
for (let i = 0; i < 200; i++) {
  const w = { sky: "clear", temp: "hot", zone: "wasteland" };
  const e = E.rollWeatherEvent({ ...w, rand: Math.random });
  if (e) assert.ok(can(e, w), `${e} no puede salir con cielo despejado y calor en el yermo`);
}

// 3. Modificadores.
const mods = (w) => E.weatherMods(w, rules);
let m = mods({ sky: "light", event: "volcanicAsh" });
assert.deepEqual(m.nav, [{ key: "haze", value: 2 }]);
assert.deepEqual(m.hunt, [{ key: "haze", value: 2 }]);
assert.equal(m.watchDay, -5); assert.equal(m.smoke, true); assert.equal(m.rainRaw, true);
m = mods({ sky: "clear", temp: "scorching", event: "wildfire", streak: { kind: "drought", days: 3 } });
assert.deepEqual(m.hunt.map(p => p.key).sort(), ["flee"]);
assert.ok(m.water.some(p => p.key === "drought" && p.value === 2));
assert.equal(m.extraWater, 1, "sequía: +1 galón");
m = mods({ sky: "clear", event: "starryNight" });
assert.equal(m.watchNight, 5);
assert.deepEqual(mods({ sky: "light", after: "stars" }).nav, [{ key: "stars", value: -2 }]);
assert.deepEqual(mods({ sky: "light", after: "storm" }).hunt, [{ key: "afterStorm", value: -2 }]);
m = mods({ sky: "heavy", event: "flashFlood", streak: { kind: "flooding", days: 3 } });
assert.equal(m.slog, true); assert.equal(m.canoeHex, 1);
assert.deepEqual(m.supper, [{ kind: "leeches", who: "foot" }]);
assert.ok(m.water.some(p => p.key === "flooding" && p.value === -2));
assert.ok(m.fish.some(p => p.key === "flooding" && p.value === 2));
assert.deepEqual(mods({ sky: "light", event: "spores" }).supper, [{ kind: "fungal", who: "all" }]);
assert.equal(mods({ sky: "light", event: "spores" }).herb, -2);
assert.deepEqual(mods({ sky: "light", fog: true, event: "miasma" }).supper, [{ kind: "mist", who: "all" }]);
assert.equal(mods({ sky: "light", event: "insects" }).malariaAnywhere, true);
assert.equal(mods({ sky: "clear", temp: "hot", event: "oppressiveHeat" }).extraWater, 1);
assert.deepEqual(mods({ sky: "clear", temp: "hot", event: "mirage" }).nav, [{ key: "mirage", value: 2 }]);
assert.equal(mods({ sky: "storm", event: "treefall" }).card, "treefall");
assert.equal(mods({ sky: "light", event: "rainbow" }).card, "rainbow");
assert.equal(mods({ sky: "clear", event: "eerieCalm" }).stormTomorrow, true);
// Con los efectos tácticos apagados no cambia nada.
const off = structuredClone(rules); off.extras.weatherEffects = false;
assert.deepEqual(E.weatherMods({ sky: "light", event: "volcanicAsh", after: "stars" }, off), E.weatherMods({ sky: "light" }, off));
assert.equal(E.weatherMods({ sky: "light", event: "volcanicAsh" }, off).smoke, false);

// 4. Las CD del día los recogen (con su etiqueta).
const dc = (kind, weather, extra = {}) => computeDC(kind, { zone: "jungle", weather, rules, ...extra });
const base = dc("nav", { sky: "light" }).dc;
assert.equal(dc("nav", { sky: "light", event: "volcanicAsh" }).dc, base + 2);
assert.ok(dc("nav", { sky: "light", event: "volcanicAsh" }).parts.some(p => p.label === "EXP.DC.Mod.haze"));
assert.equal(dc("nav", { sky: "light", after: "stars" }).dc, base - 2);
const hunt = dc("hunt", { sky: "heavy" }).dc;
assert.equal(dc("hunt", { sky: "heavy", after: "storm" }).dc, hunt - 2);
const water = dc("water", { sky: "clear" }).dc;
assert.equal(dc("water", { sky: "clear", streak: { kind: "drought", days: 3 } }).dc, water + 2);
const fish = computeDC("fish", { zone: "river", weather: { sky: "heavy" }, rules }).dc;
assert.equal(computeDC("fish", { zone: "river", weather: { sky: "heavy", streak: { kind: "flooding", days: 4 } }, rules }).dc, fish + 2);

// 5. Distancia: barro a pie (−1 hex si el orientador falla la CD), crecida en canoa (+1).
const { weatherDistance } = await imp("data/weather-events.mjs");
const slogM = E.weatherMods({ sky: "heavy", event: "monsoon" }, rules);
assert.deepEqual(weatherDistance(1, { means: "foot", mods: slogM, total: 9, dc: 13 }), { hexes: 0, slog: { dc: 13, total: 9, ok: false } });
assert.deepEqual(weatherDistance(2, { means: "foot", mods: slogM, total: 15, dc: 13 }), { hexes: 2, slog: { dc: 13, total: 15, ok: true } });
assert.deepEqual(weatherDistance(0, { means: "foot", mods: slogM, total: 1, dc: 13 }), { hexes: 0, slog: null }, "sin hexes, no hay barro que tirar");
assert.deepEqual(weatherDistance(2, { means: "canoe", mods: slogM, total: 1, dc: 13 }), { hexes: 2, slog: null }, "el monzón no frena la canoa");
const floodM = E.weatherMods({ sky: "heavy", event: "flashFlood" }, rules);
assert.deepEqual(weatherDistance(2, { means: "canoe", mods: floodM }), { hexes: 3, slog: null, current: 1 });
assert.deepEqual(weatherDistance(1, { means: "foot", mods: E.weatherMods({ sky: "light" }, rules) }), { hexes: 1, slog: null });

// 6. Agua necesaria: bochorno +1 y sequía +1 (se suman); hierbas con esporas.
const { weatherEffects, effectLines } = await imp("weather.mjs");
const hotNeed = weatherEffects({ sky: "clear", temp: "hot" }, rules).waterNeed;
assert.equal(weatherEffects({ sky: "clear", temp: "hot", event: "oppressiveHeat" }, rules).waterNeed, hotNeed + 1);
assert.equal(weatherEffects({ sky: "clear", temp: "hot", event: "oppressiveHeat", streak: { kind: "drought", days: 3 } }, rules).waterNeed, hotNeed + 2);
assert.equal(weatherEffects({ sky: "light", event: "spores" }, rules).herbMod, -2);
assert.equal(weatherEffects({ sky: "heavy", event: "spores" }, rules).herbMod, -4);
// La tarjeta del clima explica cada suceso (y el barro con su CD).
const lines = effectLines({ sky: "storm", event: "treefall", after: "stars", streak: { kind: "flooding", days: 3 } }, rules);
assert.ok(lines.includes("EXP.Weather.Effect.treefall") && lines.includes("EXP.Weather.AfterEffect.stars") && lines.includes("EXP.Weather.StreakEffect.flooding"));
assert.ok(effectLines({ sky: "heavy", event: "monsoon" }, rules).includes("EXP.Weather.Effect.difficultTerrain"));

// 7. Repaso: «las llamas se apagan» solo con lluvia fuerte o ceniza (no con bruma ni humo); y con los efectos tácticos
// apagados, la tirada no trae racha ni «tras ayer».
assert.equal(weatherEffects({ sky: "light", event: "steamHaze" }, rules).obscured, false);
assert.equal(weatherEffects({ sky: "clear", event: "wildfire" }, rules).obscured, false);
assert.equal(weatherEffects({ sky: "light", event: "volcanicAsh" }, rules).obscured, true);
{
  const { rollWeather } = await import(pathToFileURL(path.join(ROOT, "scripts", "weather.mjs")).href);
  globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { this.total = 18; return this; } };
  game.settings.get = () => ({});
  const hist = [{ day: 1, sky: "storm" }, { day: 2, sky: "heavy" }];
  const on = await rollWeather({ zone: "jungle", rules, history: hist, show: false });
  assert.equal(on.after, "heavy", "ayer lluvia intensa: deja rastro heavy");
  assert.equal(on.streak?.kind, "flooding", "tormenta, intensa y hoy intensa (d20 18)");
  const offW = await rollWeather({ zone: "jungle", rules: off, history: [{ day: 2, sky: "storm" }, { day: 3, sky: "heavy" }], show: false });
  assert.equal(offW.streak, null); assert.equal(offW.after, null); assert.equal(offW.event, null);
}

// 8. 1.50.74: todos los sucesos pueden salir en algún sitio (con la niebla solo donde la hay), con textos en los dos idiomas.
{
  const { readFileSync } = await import("node:fs");
  const W = rules.weather, zones = ["coast", "lake", "river", "grassland", "hill", "coastalJungle", "jungle", "deepJungle", "swamp", "mountain", "wasteland", "ruins", "ocean"];
  const reach = new Set();
  for (const zone of zones) for (const sky of ["clear", "light", "heavy", "storm"]) for (const temp of ["clear", "light"].includes(sky) ? ["humid", "hot", "scorching"] : ["humid"])
    for (const fog of W.fog.zones.includes(zone) && sky !== "storm" ? [false, true] : [false]) for (const streak of [null, "drought", "flooding"]) for (const after of [null, "storm", "heavy"])
      for (const k of E.WEATHER_EVENTS) if (E.eventPossible(k, { zone, sky, temp, fog, streak, after })) reach.add(k);
  assert.deepEqual(E.WEATHER_EVENTS.filter(k => !reach.has(k)), [], "sucesos que no pueden salir nunca");
  const at = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);
  for (const l of ["es", "en"]) {
    const t = JSON.parse(readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8")).EXP;
    for (const k of E.WEATHER_EVENTS) {
      assert.ok(at(t, `Weather.Event.${k}`) && at(t, `Weather.Read.${k}`), `${l} ${k}`);
      if (k !== "mudslide") assert.ok(at(t, `Weather.Effect.${k}`), `${l} efecto de ${k}`);
      const m = E.weatherMods({ sky: "light", event: k }, rules);
      for (const kind of ["nav", "hunt", "forage", "water", "fish", "explore"]) for (const x of m[kind]) assert.ok(at(t, `DC.Mod.${x.key}`), `${l} etiqueta ${x.key}`);
    }
    for (const k of Object.keys(E.SCENES)) for (const x of ["Button", "Ok", "Fail"]) assert.ok(at(t, `Weather.Scene.${k}.${x}`), `${l} escena ${k}.${x}`);
  }
}
// Los de los últimos días no se repiten; uno puede traer el siguiente.
assert.notEqual(E.rollWeatherEvent({ sky: "storm", zone: "ocean", recent: ["monsoon"], rand: seq(0.99, 0) }), "monsoon");
assert.equal(E.rollFollowUp("dryLightning", { sky: "clear", temp: "hot", zone: "jungle" }, () => 0.1), "wildfire");
assert.equal(E.rollFollowUp("dryLightning", { sky: "heavy", zone: "jungle" }, () => 0.1), null, "con lluvia no arde");
assert.equal(E.rollFollowUp("rainbow", { sky: "clear", zone: "jungle" }, () => 0), null);
// 9. 1.50.77: dieciséis sucesos más.
{
  assert.equal(E.WEATHER_EVENTS.length, 72); assert.equal(Object.keys(E.SCENES).length, 23);
  assert.ok(can("floodedForest", { sky: "heavy", zone: "jungle", streak: "flooding" }) && !can("floodedForest", { sky: "heavy", zone: "jungle" }));
  assert.ok(can("mushroomFlush", { sky: "clear", zone: "jungle", after: "storm" }) && !can("mushroomFlush", { sky: "clear", zone: "jungle" }));
  assert.ok(can("saintElmo", { sky: "storm", zone: "ocean" }) && !can("saintElmo", { sky: "heavy", zone: "ocean" }));
  assert.equal(mods({ sky: "clear", event: "dragonflies" }).noMosquitoes, true);
  assert.deepEqual(mods({ sky: "clear", event: "desertDust" }).nav, [{ key: "haze", value: 2 }]);
  assert.equal(mods({ sky: "clear", event: "desertDust" }).smoke, false, "el polvo no es humo");
  assert.deepEqual(weatherDistance(2, { means: "foot", mods: mods({ sky: "heavy", event: "floodedForest" }), total: 5, dc: 13 }).hexes, 1);
  assert.equal(weatherDistance(2, { means: "canoe", mods: mods({ sky: "heavy", event: "riverBore" }) }).hexes, 3);
  // Lo que trae el día siguiente cabe siempre con algún cielo, y no arrastra a sí mismo.
  for (const [from, [to]] of Object.entries(E.FOLLOW_UPS)) { assert.ok(E.EVENTS[from] && E.EVENTS[to], `${from} → ${to}`); assert.notEqual(from, to); }
  assert.equal(E.rollFollowUp("monsoon", { sky: "clear", zone: "jungle", after: "heavy" }, () => 0.1), "mushroomFlush");
  assert.ok(E.eventEnds("desertDust", { sky: "light", temp: "hot", zone: "coast" }), "la lluvia limpia el polvo");
  // Una llovizna que el calor seca cuenta como día seco: con solo cielo despejado y calor, la sequía no llegaba nunca.
  const { computeWeatherStreak, isDryDay } = await imp("weather.mjs");
  assert.ok(isDryDay({ sky: "clear", temp: "humid" }) && isDryDay({ sky: "light", temp: "hot" }) && !isDryDay({ sky: "light", temp: "humid" }) && !isDryDay({ sky: "heavy" }) && !isDryDay(null));
  assert.equal(computeWeatherStreak([{ sky: "light", temp: "hot" }, { sky: "clear", temp: "humid" }, { sky: "light", temp: "scorching" }]).kind, "drought");
  assert.equal(computeWeatherStreak([{ sky: "clear" }, { sky: "light", temp: "humid" }, { sky: "clear" }]).kind, null);
  assert.ok(can("wildfire", { sky: "clear", zone: "jungle", streak: "drought" }) && !can("wildfire", { sky: "light", temp: "hot", zone: "jungle", streak: "drought" }));
  // En ninguna zona faltan sucesos buenos: con cielo tranquilo siempre puede salir alguno.
  for (const zone of ["coast", "lake", "river", "grassland", "hill", "coastalJungle", "jungle", "deepJungle", "swamp", "mountain", "wasteland", "ruins", "ocean"])
    assert.ok(E.WEATHER_EVENTS.some(k => E.EVENTS[k].tone === "jade" && can(k, { sky: "clear", temp: "hot", zone })), zone);
}
console.log("weather-events OK");
