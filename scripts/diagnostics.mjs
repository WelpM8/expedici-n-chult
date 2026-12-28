/**
 * Diagnóstico: comprueba todo lo que la expedición necesita y ofrece arreglar lo que se puede con un clic.
 * Cada comprobación: { id, status: "ok" | "info" | "warn" | "error", label, detail, fix }.
 */
import { flawEffectOk, temperOf, temperOn, tidyFlawEffects, travellers } from "./temper.mjs";
import { navigatorOf } from "./guides.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { AA, FTB } from "./compat.mjs";
import { getSetting, readRules } from "./settings.mjs";
import { STALE_MS, forceUnlock, getState, isBusy, lockAge } from "./state.mjs";
import { getReserve, needsFor } from "./supplies.mjs";
import { members, party, partyToken, regionScene, toaReady } from "./toa.mjs";
import { cleanParty, missingMembers } from "./tools.mjs";
import { pauseRestRecovery, restRecoveryClash } from "./provisions.mjs";
import { ensureTables } from "./tables.mjs";
import { syncManual } from "./manual.mjs";
import { ITEMS_PACK, itemDocs, syncItemsPack } from "./items-pack.mjs";
import { CAST_PACK, syncCastPack } from "./cast-pack.mjs";
import { CAST_KEYS } from "./data/cast.mjs";
import { guideBargain, guideNumber } from "./guides.mjs";
import { calendariaAdvanceTimeOnRest, calendarKind, calendarOn } from "./days.mjs";
import { hgCare } from "./hg-bridge.mjs";
import { VOLO_MAPS, mapName } from "./data/volo-maps.mjs";
import { MEALS, mealName } from "./data/meals.mjs";
import { SHELTER_GEAR_ITEMS, gearName, partyGearSummary } from "./data/shelter-gear.mjs";
import { WEATHER_EVENTS } from "./data/weather-events.mjs";
import { JUNGLE_DISEASES } from "./data/diseases.mjs";
import { REMEDIES } from "./data/remedies.mjs";
import { INN_KEYS } from "./data/inns.mjs";
import { innBook } from "./inn-journal.mjs";
import { openShops, shopsState } from "./city-shops.mjs";
import { innName } from "./stay.mjs";
import { innSelfTest, lastInnTest } from "./inn-test.mjs";

/** Puerto Nyanzaru en la rejilla de Chult (donde se coloca el token si falta). */
const PORT_NYANZARU = Object.freeze({ i: 45, j: 63 });
const active = (id) => !!game.modules?.get?.(id)?.active;
const row = (id, status, data = {}, fix = null) => ({ id, status, label: loc(`Diag.${id}.label`), detail: loc(`Diag.${id}.${status}`, data), fix });

function tablesAlive() {
  const cur = getSetting("tables");
  const keys = ["coastal", "jungle", "deep", "cache", "loot"];
  return !!cur && keys.every(k => cur[k] && (globalThis.fromUuidSync?.(cur[k]) ?? game.tables?.get?.(String(cur[k]).split(".").pop())));
}

async function manualReady() {
  const pack = game.packs?.get?.(`${MODULE_ID}.manual`);
  if (!pack) return null;
  const index = await pack.getIndex?.().catch(() => null);
  return !!index && (index.size ?? index.length ?? 0) > 0;
}

async function itemsReady() {
  const pack = game.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
  if (!pack) return null;
  const index = await pack.getIndex?.().catch(() => null);
  return !!index && (index.size ?? index.length ?? 0) >= itemDocs().length;
}

/** Ejecuta todas las comprobaciones. */
export async function runDiagnostics({ staleMs = STALE_MS } = {}) {
  const out = [];
  const toa = toaReady();
  out.push(row("toa", toa ? "ok" : "error"));
  const scene = regionScene();
  out.push(row("scene", scene ? "ok" : "error"));
  const p = party();
  const toaParty = game.actors?.find?.(a => a.type === "group" && a.id !== p?.id) ?? null;
  out.push(row("party", p ? "ok" : "error", { name: p?.name ?? "" }, !p && toaParty ? "setParty" : null));
  const list = members();
  out.push(row("members", list.length ? "ok" : "error", { n: list.length }));
  out.push(row("token", partyToken() ? "ok" : "error", {}, !partyToken() && p && scene ? "placeToken" : null));
  const missing = missingMembers();
  out.push(row("missing", missing ? "warn" : "ok", { n: missing }, missing ? "cleanParty" : null));
  const s = getState();
  const nav = navigatorOf(s.plan.navigatorId);
  out.push(row("navigator", nav ? "ok" : "warn", { name: nav?.name ?? "" }));
  // Reserva para hoy
  const need = list.reduce((acc, a) => { const n = needsFor(a, s.weather ?? { temp: "humid" }); if (n) { acc.water += n.water; acc.food += n.food; } return acc; }, { water: 0, food: 0 });
  const r = getReserve();
  const short = list.length && (r.water < need.water || r.food < need.food);
  out.push(row("reserve", short ? "warn" : "ok", { water: r.water, food: r.food, needWater: need.water, needFood: need.food }));
  out.push(row("tables", tablesAlive() ? "ok" : "warn", {}, tablesAlive() ? null : "tables"));
  const manual = await manualReady();
  out.push(row("manual", manual ? "ok" : "warn", {}, manual === false ? "manual" : null));
  const objetos = await itemsReady();
  out.push(row("objetos", objetos ? "ok" : "warn", {}, objetos === false ? "objetos" : null));
  const cast = await game.packs?.get?.(`${MODULE_ID}.${CAST_PACK}`)?.getIndex?.().catch(() => null) ?? null, hasCast = !!cast && (cast.size ?? cast.length ?? 0) >= CAST_KEYS.length;
  out.push(row("cast", hasCast ? "ok" : "warn", {}, hasCast ? null : "cast"));
  const clash = restRecoveryClash();
  out.push(row("rr", clash ? "warn" : "ok", {}, clash ? "rrPause" : null));
  // Las posadas: qué diarios se han encontrado. Sin ellos hay una carta corta, así que no es un fallo.
  const books = INN_KEYS.map(k => [k, innBook(k)]), noBook = books.filter(([, b]) => !b.found);
  out.push(row("inns", noBook.length ? "info" : "ok", { list: books.map(([k, b]) => `${innName(k)}: ${b.found ? loc("Diag.innRead", { menu: b.menu.length, rumors: b.rumors.length }) : loc("Diag.innPlain")}`).join("; ") }));
  // Las tiendas de la ciudad: hace falta una Armería que las deje abrir desde fuera.
  out.push(row("city", shopsState() === "old" ? "warn" : "info", { shops: shopsState() === "ok" ? openShops().map(m => m.name).join(", ") || loc("Diag.cityNone") : loc(shopsState() ? "City.Shops.Old" : "City.Shops.Missing") }));
  const tried = lastInnTest();
  out.push(row("innFx", !tried ? "info" : tried.bad.length ? "warn" : "ok", { n: tried?.ok ?? 0, bad: tried?.bad.join("; ") ?? "" }, "innTest"));
  const age = lockAge(), stuck = isBusy() && age >= staleMs;
  out.push(row("lock", stuck ? "warn" : "ok", { s: Math.round(age / 1000) }, stuck ? "unlock" : null));
  out.push(row("dsn", "info", { on: game.dice3d ? loc("Diag.yes") : loc("Diag.no") }));
  out.push(row("ih", "info", { on: active("inspiracion-heroica") ? loc("Diag.yes") : loc("Diag.no") }));
  // Con la 3.9 o posterior, además, las enfermedades se tratan en su clínica.
  out.push(row("hg", "info", { on: !active("heridas-graves") ? loc("Diag.no") : hgCare() ? loc("Diag.hgCare") : loc("Diag.hgOld") }));
  out.push(row("aa", "info", { on: active(AA) ? loc("Diag.aaOn") : loc("Diag.no") }));
  // La rama del mercado negro de Trece pide una Armería y Botica que sepa de rebajas y contrabando.
  if (active(AA) && (guideBargain().pct || guideNumber("stash"))) out.push(row("market", typeof globalThis.ArmasAmpliadas?.contraband === "function" ? "ok" : "warn"));
  out.push(row("ftb", "info", { on: active(FTB) ? loc("Diag.ftbIdle") : loc("Diag.no") }));
  const calKind = calendarKind();
  out.push(row("calendar", "info", { on: calendarOn() ? `${loc("Diag.yes")} (${calKind})` : loc("Diag.no") }));
  if (calKind?.includes("Calendaria")) {
    const restAdv = calendariaAdvanceTimeOnRest();
    out.push(row("calendariaRest", restAdv ? "warn" : "ok"));
  }
  // Comprobaciones de contenido nuevo (equipo, climas y CDs modulares)
  const objPack = game.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
  const objIdx = objPack ? await objPack.getIndex?.().catch(() => null) : null;
  const idxNames = objIdx ? new Set([...(objIdx.values?.() ?? objIdx)].map(e => e.name)) : new Set();
  const travelGear = [...SHELTER_GEAR_ITEMS.map(it => gearName(it)), ...MEALS.map(m => mealName(m)), ...VOLO_MAPS.map(m => mapName(m.place))];
  const gearSynced = travelGear.filter(name => idxNames.has(name)).length;
  out.push(row("shelterGear", gearSynced === travelGear.length ? "ok" : "warn", { n: gearSynced, total: travelGear.length }, gearSynced < travelGear.length ? "objetos" : null));

  const remKeys = Object.keys(REMEDIES);
  const remSynced = remKeys.filter(k => idxNames.has(loc(`Remedy.${k}.Name`))).length;
  out.push(row("remedies", remSynced === remKeys.length ? "ok" : "warn", { n: remSynced, total: remKeys.length }, remSynced < remKeys.length ? "objetos" : null));

  const missingEv = WEATHER_EVENTS.filter(ev => {
    const hasEv = game.i18n?.has?.(`EXP.Weather.Event.${ev}`);
    const hasRead = game.i18n?.has?.(`EXP.Weather.Read.${ev}`);
    const hasEff = ev === "mudslide" || game.i18n?.has?.(`EXP.Weather.Effect.${ev}`);
    return !(hasEv && hasRead && hasEff);
  }).length;
  out.push(row("weatherEvents", missingEv === 0 ? "ok" : "warn", { n: WEATHER_EVENTS.length - missingEv, total: WEATHER_EVENTS.length, missing: missingEv }));

  const rs = readRules()?.saves ?? {};
  const needDcs = ["locustPlague", "dryWell", "secureCamp"];
  const dcsOk = needDcs.filter(k => Number.isFinite(Number(rs[k]))).length;
  out.push(row("modularSaves", dcsOk === needDcs.length ? "ok" : "warn", { n: dcsOk, total: needDcs.length }));

  const disKeys = Object.keys(JUNGLE_DISEASES);
  const disOk = disKeys.filter(k =>
    Number.isFinite(Number(rs[k])) &&
    game.i18n?.has?.(`EXP.Save.${k}`) &&
    game.i18n?.has?.(`EXP.Save.${k}Cure`) &&
    game.i18n?.has?.(`EXP.Disease.${k}`) &&
    [1, 2, 3, 4].every(n => game.i18n?.has?.(`EXP.Disease.Stages.${k}.${n}`))
  ).length;
  out.push(row("diseases", disOk === disKeys.length ? "ok" : "warn", { n: disOk, total: disKeys.length }));

  const activeGear = partyGearSummary(list);
  out.push(row("partyGear", "info", { n: activeGear.length, list: activeGear.length ? activeGear.join(", ") : loc("Diag.none") }));

  // Moral individual: test hecho y falencias sin efecto suelto.
  if (temperOn()) {
    const all = travellers(), done = all.filter(a => temperOf(a).known).length, loose = all.filter(a => !flawEffectOk(a));
    out.push(row("temper", loose.length ? "warn" : done < all.length ? "info" : "ok", { n: done, total: all.length, names: loose.map(a => a.name).join(", ") }, loose.length ? "temper" : null));
  }
  out.push(row("mode", "info", { mode: loc(`Settings.mode.${getSetting("mode")}`), nav: loc(`Settings.navRoll.${getSetting("navRoll")}`) }));
  return out;
}

/** Arregla una comprobación (lo que indica su `fix`). */
export async function fixDiagnostic(fix) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  switch (fix) {
    case "cleanParty": return cleanParty();
    case "tables": return ensureTables({ force: true });
    case "manual": return syncManual({ force: true });
    case "cast": return syncCastPack({ force: true });
    case "objetos": return syncItemsPack({ force: true });
    case "rrPause": return pauseRestRecovery();
    case "temper": await tidyFlawEffects(); return true;
    case "unlock": forceUnlock(); return true;
    case "innTest": return innSelfTest();
    case "setParty": {
      const g = game.actors.find(a => a.type === "group");
      if (g) await game.settings.set("dnd5e", "primaryParty", { actor: g.id });
      return !!g;
    }
    case "placeToken": {
      const p = party(), scene = regionScene();
      if (!p || !scene) return false;
      const { x, y } = scene.grid.getTopLeftPoint(PORT_NYANZARU);
      const doc = await p.getTokenDocument({ x, y });
      const data = typeof doc?.toObject === "function" ? doc.toObject() : doc;
      return scene.createEmbeddedDocuments("Token", [data]);
    }
    default: return null;
  }
}
