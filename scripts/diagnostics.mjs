/**
 * Diagnóstico: comprueba todo lo que la expedición necesita y ofrece arreglar lo que se puede con un clic.
 * Cada comprobación: { id, status: "ok" | "info" | "warn" | "error", label, detail, fix }.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { AA, FTB } from "./compat.mjs";
import { getSetting } from "./settings.mjs";
import { STALE_MS, forceUnlock, getState, isBusy, lockAge } from "./state.mjs";
import { getReserve, needsFor } from "./supplies.mjs";
import { members, party, partyToken, regionScene, toaReady } from "./toa.mjs";
import { cleanParty, missingMembers } from "./tools.mjs";
import { pauseRestRecovery, restRecoveryClash } from "./provisions.mjs";
import { ensureTables } from "./tables.mjs";
import { syncManual } from "./manual.mjs";
import { ITEMS_PACK, itemDocs, syncItemsPack } from "./items-pack.mjs";
import { EXPEDITION_POTIONS } from "./data/potions.mjs";
import { REMEDIES } from "./data/remedies.mjs";
import { calendarOn } from "./days.mjs";
import { hgCare } from "./hg-bridge.mjs";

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
  const nav = s.plan.navigatorId ? game.actors.get(s.plan.navigatorId) : null;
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
  const clash = restRecoveryClash();
  out.push(row("rr", clash ? "warn" : "ok", {}, clash ? "rrPause" : null));
  const age = lockAge(), stuck = isBusy() && age >= staleMs;
  out.push(row("lock", stuck ? "warn" : "ok", { s: Math.round(age / 1000) }, stuck ? "unlock" : null));
  out.push(row("dsn", "info", { on: game.dice3d ? loc("Diag.yes") : loc("Diag.no") }));
  out.push(row("ih", "info", { on: active("inspiracion-heroica") ? loc("Diag.yes") : loc("Diag.no") }));
  // Con la 3.9 o posterior, además, las enfermedades se tratan en su clínica.
  out.push(row("hg", "info", { on: !active("heridas-graves") ? loc("Diag.no") : hgCare() ? loc("Diag.hgCare") : loc("Diag.hgOld") }));
  out.push(row("aa", "info", { on: active(AA) ? loc("Diag.aaOn") : loc("Diag.no") }));
  out.push(row("ftb", "info", { on: active(FTB) ? loc("Diag.ftbOn") : loc("Diag.no") }));
  out.push(row("calendar", "info", { on: calendarOn() ? loc("Diag.yes") : loc("Diag.no") }));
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
    case "objetos": return syncItemsPack({ force: true });
    case "rrPause": return pauseRestRecovery();
    case "unlock": forceUnlock(); return true;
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
