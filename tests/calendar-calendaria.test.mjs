import assert from "node:assert/strict";

const settings = new Map();
const modules = new Map();
const calls = [];
let worldDay = 3;

globalThis.foundry = {
  utils: {
    escapeHTML: (s) => String(s ?? ""),
    deepClone: (o) => structuredClone(o),
    mergeObject: (a, b) => Object.assign({}, a, b)
  }
};
globalThis.Hooks = { callAll: () => {} };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.game = {
  user: { isGM: true, isActiveGM: true },
  users: Object.assign([{ id: "gm", isGM: true }], { activeGM: null }),
  actors: [],
  i18n: {
    localize: (k) => k,
    format: (k, d) => `${k}:${JSON.stringify(d ?? {})}`,
    has: () => true
  },
  modules: { get: (id) => modules.get(id) ?? null },
  settings: {
    get: (ns, key) => {
      if (ns === "dnd-tomb-annihilation" && key === "day") return worldDay;
      if (ns === "dnd-tomb-annihilation" && key === "deathCurse") return false;
      return settings.get(`${ns}.${key}`);
    },
    set: async (ns, key, value) => {
      if (ns === "dnd-tomb-annihilation" && key === "day") worldDay = value;
      settings.set(`${ns}.${key}`, value);
    }
  },
  time: {
    components: { hour: 6, minute: 0, second: 0 },
    calendar: { days: { secondsPerMinute: 60, minutesPerHour: 60, hoursPerDay: 24 } },
    advance: async (delta) => { calls.push(delta); }
  }
};

const days = await import("../scripts/days.mjs");

// calendarKind()
assert.equal(days.calendarKind(), null);
settings.set("dnd5e.calendarConfig", { enabled: true });
assert.equal(days.calendarKind(), "dnd5e");
modules.set("calendaria", { active: true });
assert.equal(days.calendarKind(), "dnd5e + Calendaria");
settings.set("dnd5e.calendarConfig", { enabled: false });
assert.equal(days.calendarKind(), "Calendaria");

// calendariaAdvanceTimeOnRest()
assert.equal(days.calendariaAdvanceTimeOnRest(), false);
settings.set("calendaria.advanceTimeOnRest", true);
assert.equal(days.calendariaAdvanceTimeOnRest(), true);

// dawnAdvanceSeconds()
settings.set("expedicion-chult.dawnSyncTime", true);
settings.set("expedicion-chult.dawnHour", 6);
game.time.components = { hour: 6, minute: 0, second: 0 };
assert.equal(days.dawnAdvanceSeconds(), 24 * 3600);
game.time.components = { hour: 10, minute: 30, second: 0 };
assert.equal(days.dawnAdvanceSeconds(), 19.5 * 3600);
game.time.components = { hour: 22, minute: 0, second: 0 };
assert.equal(days.dawnAdvanceSeconds(), 8 * 3600);
game.time.components = { hour: 2, minute: 0, second: 0 };
assert.equal(days.dawnAdvanceSeconds(), 4 * 3600);
settings.set("expedicion-chult.dawnSyncTime", false);
assert.equal(days.dawnAdvanceSeconds(), 24 * 3600);

// handleCalendariaDayChange() disabled by default
settings.set("expedicion-chult.calendariaSyncDay", false);
assert.equal(await days.handleCalendariaDayChange(), false);
assert.equal(worldDay, 3);

// handleCalendariaDayChange() enabled & guarded
settings.set("expedicion-chult.calendariaSyncDay", true);
assert.equal(await days.withCalendarGuard(() => days.handleCalendariaDayChange()), false);
assert.equal(worldDay, 3);
assert.equal(await days.handleCalendariaDayChange(), true);
assert.equal(worldDay, 4);

// setDayTo() advances calendar without re-entering handleCalendariaDayChange
calls.length = 0;
const res = await days.setDayTo(6, { calendar: true });
assert.equal(res.from, 4);
assert.equal(res.to, 6);
assert.deepEqual(calls, [2 * 86400]);


// calendariaWeatherPreset() & syncCalendariaWeather()
assert.equal(days.calendariaWeatherPreset({ sky: "clear" }), "clear");
assert.equal(days.calendariaWeatherPreset({ sky: "light" }), "drizzle");
assert.equal(days.calendariaWeatherPreset({ sky: "heavy" }), "rain");
assert.equal(days.calendariaWeatherPreset({ sky: "storm" }), "thunderstorm");
assert.equal(days.calendariaWeatherPreset({ sky: "light", fog: true }), "fog");
assert.equal(days.calendariaWeatherPreset({ sky: "clear", event: "denseFog" }), "fog");
const wCalls = [];
modules.set("calendaria", { active: true, api: { setWeather: async (p) => wCalls.push(p) } });
settings.set("expedicion-chult.calendariaSyncWeather", true);
assert.equal(await days.syncCalendariaWeather({ sky: "storm" }), true);
assert.deepEqual(wCalls, ["thunderstorm"]);
settings.set("expedicion-chult.calendariaSyncWeather", false);
assert.equal(await days.syncCalendariaWeather({ sky: "clear" }), false);

console.log("calendar-calendaria.test.mjs: ALL PASSED");
