/** 1.71.1: quien va justo de equipo apaga la lluvia solo en su pantalla, y la tarjeta del HUD no se rehace si está igual. */
import assert from "node:assert/strict";
import { settings } from "./helpers/world.mjs";
import "./helpers/live.mjs";
const M = "expedicion-chult", { refreshMyWeather } = await import("../scripts/ambience.mjs"), on = (v) => settings.set(`${M}.myWeather`, v), old = globalThis.canvas;
const scene = (weather, flags = {}) => { globalThis.canvas = { weather: {}, scene: { weather, flags: { [M]: flags } } }; return refreshMyWeather(); };
on(true); assert.equal(scene("rain", { mapWeather: "rain" }), true);
on(false); assert.equal(scene("rain", { mapWeather: "rain" }), false); assert.equal(scene("rainStorm", { combatWeather: { before: "" } }), false, "también en los combates");
assert.equal(scene("snow", { mapWeather: "" }), true, "el que puso el DJ a mano se ve"); assert.equal(scene("snow", { mapWeather: "rain" }), true); assert.equal(scene("fog"), true);
globalThis.canvas = {}; assert.equal(refreshMyWeather(), null); globalThis.canvas = old;
console.log("MY_WEATHER_OK");
