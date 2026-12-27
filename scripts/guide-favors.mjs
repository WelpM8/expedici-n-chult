/**
 * El favor de cada guía: algo que solo hace él, cada pocos días. Lo concede el DJ (el HUD, el Panel o la tarjeta con la que
 * lo pide un jugador). Hace falta que confíe en el grupo (lealtad 5) y, con lealtad 10, sale mejor y descansa un día menos.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { aeChange, giveInspiration, inspirationCount } from "./compat.mjs";
import { markAmbush } from "./ambush.mjs";
import { DAWN_AFTER_REST, continueDay, markAvoided } from "./day.mjs";
import { treatDisease } from "./disease-care.mjs";
import { heal } from "./feats.mjs";
import { diseasesOf, recoverableExhaustion } from "./diseases.mjs";
import { FAVOR_AT, TRUST, bondOf, bondsOn, isLoyal, patchBond } from "./guide-bond.mjs";
import { raiseIceWall, raiseTrail } from "./giants.mjs";
import { addTrust, currentGuide, ended, guideName, guideNumber, poem, voiceCard } from "./guides.mjs";
import { noteMorale } from "./morale.mjs";
import { honeChanges } from "./guide-paths.mjs";
import { needsUpkeep, upkeep } from "./upkeep.mjs";
import { rollMode } from "./roll-modes.mjs";
import { isMeatgrinder } from "./settings.mjs";
import { readJourney } from "./journey.mjs";
import { getState, log, updateState } from "./state.mjs";
import { changeReserve, getReserve } from "./supplies.mjs";
import { getDay, members, party, setTravelFlags, travelFlags } from "./toa.mjs";
import { expDialog } from "./ui.mjs";

const T = (k, data) => loc(`Guides.Favor.${k}`, data);
const roll = async (f) => (await new Roll(f).evaluate()).total;
const names = (list) => list.map(a => a.name).join(", ");
const hpMax = (a) => Number(a.system?.attributes?.hp?.effectiveMax ?? a.system?.attributes?.hp?.max) || 0;
const people = () => members().filter(a => a.type === "character" || a.type === "npc");

/* -------------------------------------------- */
/*  Cuándo                                      */
/* -------------------------------------------- */

/** ¿Es el momento? «any» vale siempre. */
function rightMoment(when, s) {
  if (when === "travel") return s.phase === PHASE.TRAVEL && !s.inPlace && s.stopped !== "storm";
  if (when === "encounter") return s.stopped === "encounter";
  if (when === "camp") return s.phase === PHASE.CAMP;
  return true;
}
/** ¿Vendría bien justo ahora? (el HUD lo destaca). */
function timely(key, s) {
  if (key === "shago" || key === "azaka") return s.stopped === "encounter";
  if (key === "eku") return members().some(a => recoverableExhaustion(a) >= 2);
  if (key === "qawasha") return members().some(a => diseasesOf(a).length);
  if (key === "musharib") return s.phase === PHASE.CAMP && !s.camp?.shelter;
  if (key === "beatrix") return needsUpkeep();
  if (key === "trece") return people().some(a => (Number(a.system?.attributes?.hp?.value) || 0) < hpMax(a) / 2);
  if (key === "roshan") return s.phase === PHASE.TRAVEL && s.hexes?.allowed > 0 && s.hexes.moved >= s.hexes.allowed;
  if (key === "salida") return s.phase === PHASE.TRAVEL && (!!travelFlags().lost || (s.hexes?.allowed > 0 && s.hexes.moved >= s.hexes.allowed));
  return false;
}

/** Días entre favores: con lealtad 10, uno menos; en la picadora de carne, uno más. */
export const favorRest = (g) => Math.max(1, g.favor.rest - (g.loyal ? 1 : 0) + (isMeatgrinder() ? 1 : 0) + guideNumber("favorRest", g));

/** Cómo está su favor: `{ ready, now, wait, label }`. `label` explica por qué no, si no se puede. */
export function favorState(g = currentGuide(), s = getState(), { gm = true } = {}) {
  if (!g || !bondsOn()) return null;
  const day = getDay(), wait = g.favorDay == null || g.favorDay > day ? 0 : Math.max(0, g.favorDay + favorRest(g) - day);
  if (g.loyalty < FAVOR_AT) return { ready: false, now: false, wait, label: T(gm ? "Cold" : "ColdPublic") };
  if (wait) return { ready: false, now: false, wait, label: g.favorDay === day ? T("Active") : wait === 1 ? T("InOne") : T("In", { n: wait }) };
  if (!rightMoment(g.favor.when, s)) return { ready: false, now: false, wait: 0, label: T(`when.${g.favor.when}`) };
  if (g.key === "eku" && !tired().length) return { ready: false, now: false, wait: 0, label: T("Nobody") };
  return { ready: true, now: timely(g.key, s), wait: 0, label: T("Ready") };
}

/* -------------------------------------------- */
/*  Lo que hace cada uno                        */
/* -------------------------------------------- */

/** Hexágonos de más (o de menos) hoy. */
async function moreHexes(n) {
  const h = getState().hexes ?? {};
  await updateState({ hexes: { allowed: Math.max(h.moved ?? 0, (h.allowed ?? 0) + n) } });
}
/** Quita un nivel de cansancio (el de las enfermedades no). */
async function rest(list) {
  for (const a of list) await a.update({ "system.attributes.exhaustion": Math.max(0, (Number(a.system?.attributes?.exhaustion) || 0) - 1) });
  return list.length ? [T("Rested", { names: names(list) })] : [];
}
const tired = () => members().filter(a => recoverableExhaustion(a) > 0).sort((a, b) => recoverableExhaustion(b) - recoverableExhaustion(a));

/** La nana de Lyricus (lo que suma al d20 de los encuentros de esa noche) y su bis. */
const LULL = 3, ENCORE = 5;
const levelOf = (a) => Number(a.system?.details?.level) || Math.max(1, Math.round(Number(a.system?.details?.cr) || 1));

/** Clave → `(guía) => { lines, after? }`, o null si al final no se hace. */
export const FAVORS = Object.freeze({
  async salida(g) {
    const n = g.loyal ? 2 : 1, lost = !!travelFlags().lost, lines = [T(n === 1 ? "HexesOne" : "Hexes", { n })];
    await moreHexes(n);
    if (lost) {
      await setTravelFlags({ lost: false });
      if (getState().nav) await updateState({ nav: { success: true } });
      lines.push(T("Found"));
    }
    return { lines };
  },
  async qawasha(g) {
    const n = members().length * (g.loyal ? 2 : 1), sick = members().filter(a => diseasesOf(a).length);
    await changeReserve({ food: n });
    for (const a of sick) for (const k of diseasesOf(a)) await treatDisease(a, k, { result: "advantage", healerName: guideName("qawasha") });
    return { lines: [T("Food", { n }), sick.length ? T("Treated", { names: names(sick) }) : T("NoSick"), ...(g.loyal ? await rest(tired().slice(0, 1)) : [])] };
  },
  async shago(g) {
    const got = [];
    for (const a of people()) {
      const n = 5 + levelOf(a);
      if (a.applyTempHP) await a.applyTempHP(n);
      else await a.update({ "system.attributes.hp.temp": Math.max(n, Number(a.system?.attributes?.hp?.temp) || 0) });
      got.push(`${a.name} ${n}`);
    }
    const inspired = [];
    if (g.loyal) for (const a of members()) if (await giveInspiration(a)) inspired.push(a);
    return { lines: [T("TempHP", { list: got.join(", ") }), ...(inspired.length ? [T("Inspired", { names: names(inspired) })] : [])] };
  },
  async eku(g) {
    const list = g.loyal ? tired() : tired().slice(0, 1);
    return { lines: await rest(list) };
  },
  async azaka(g) {
    const index = (getState().encounters ?? []).findLastIndex(e => e.hit);
    const choice = await expDialog("wait", { title: loc("Guides.azaka.FavorName"), icon: g.icon, lead: loc("Guides.azaka.Say.favor"), content: `<p>${foundry.utils.escapeHTML(T("AvoidAsk"))}</p>`,
      buttons: [{ action: "avoid", label: T("Avoid"), icon: "fa-solid fa-shoe-prints", default: true }, { action: "ambush", label: T("Ambush"), icon: "fa-solid fa-crosshairs" }] });
    if (!["avoid", "ambush"].includes(choice)) return null;
    const lines = [T(choice === "avoid" ? "Avoided" : "Ambushed")];
    if (g.loyal) { const n = await roll("2d6"); await changeReserve({ food: n }); lines.push(T("Food", { n })); }
    return { lines, after: choice === "avoid" ? async () => { await markAvoided(index); await log("encounter", loc("Log.avoided")); await continueDay(); } : () => markAmbush(index) };
  },
  async river(g) {
    const k = g.loyal ? 2 : 1, water = await roll(`${k}d6`), food = await roll(`${k}d6`), repellent = members().length * k;
    await changeReserve({ water, food, repellent, incense: k });
    return { lines: [T("Salve", { n: repellent }), T("Incense", { n: k }), T("Water", { n: water }), T("Food", { n: food })] };
  },
  async artus(g) {
    const moving = rightMoment("travel", getState()), n = { bridge: g.loyal ? 2 : 1, water: members().length * (g.loyal ? 5 : 3), wall: g.loyal ? 8 : 4 };
    const button = (action, key, icon) => ({ action, label: loc(`Giants.${key}`), icon });
    const choice = await expDialog("wait", { title: loc("Guides.artus.FavorName"), icon: g.icon, lead: loc("Guides.artus.Say.favor"), content: `<p>${foundry.utils.escapeHTML(loc("Giants.Ask"))}</p>`,
      buttons: [...(moving ? [button("bridge", "Bridge", "fa-solid fa-bridge")] : []), button("water", "Water", "fa-solid fa-snowflake"), button("wall", "Wall", "fa-solid fa-shield-halved")] });
    if (!n[choice]) return null;
    const lines = [];
    if (choice === "bridge") { await moreHexes(n.bridge); lines.push(T(n.bridge === 1 ? "HexesOne" : "Hexes", { n: n.bridge })); }
    if (choice === "water") { await changeReserve({ water: n.water }); lines.push(T("Water", { n: n.water })); }
    if (choice === "wall") { await raiseIceWall(n.wall); lines.push(loc("Giants.WallDone", { n: n.wall })); }
    // Lo que cuesta: solo lo sabe el DJ (el grupo verá la escarcha).
    const trail = await raiseTrail(g.loyal ? 2 : 4);
    await log("guide", loc("Giants.Raised", { n: trail }));
    return { lines };
  },
  async lyricus(g) {
    const moving = rightMoment("travel", getState()), button = (action, key, icon) => ({ action, label: T(key), icon });
    const song = await expDialog("wait", { title: loc("Guides.lyricus.FavorName"), icon: g.icon, lead: loc("Guides.lyricus.Say.favor"), content: `<p>${foundry.utils.escapeHTML(T("SongAsk"))}</p>`,
      buttons: [button("cheer", "SongCheer", "fa-solid fa-star"), button("sleep", "SongSleep", "fa-solid fa-moon"), ...(moving ? [button("march", "SongMarch", "fa-solid fa-person-walking")] : [])] });
    if (!["cheer", "sleep", ...(moving ? ["march"] : [])].includes(song)) return null;
    const lines = [poem()];
    if (song === "cheer") {
      const got = [];
      for (const a of members()) if (a.type === "character" && inspirationCount(a) <= 0 && await giveInspiration(a)) got.push(a);
      lines.push(got.length ? T("Inspired", { names: names(got) }) : T("AllInspired"));
    }
    if (song === "sleep") { await patchBond("lyricus", { lull: { day: getDay(), n: LULL } }); lines.push(T("Lulled", { n: LULL })); }
    if (song === "march") { await moreHexes(1); lines.push(T("HexesOne")); }
    if (g.loyal) {
      for (const a of people()) { if (a.applyTempHP) await a.applyTempHP(ENCORE); else await a.update({ "system.attributes.hp.temp": Math.max(ENCORE, Number(a.system?.attributes?.hp?.temp) || 0) }); }
      lines.push(T("Encore", { n: ENCORE }));
    }
    return { lines };
  },
  async beatrix(g) {
    const lines = await upkeep(), list = people();
    await clearHoned(list);
    for (const a of list) await a.createEmbeddedDocuments("ActiveEffect", [{
      name: T("HonedEffect"), img: "icons/environment/settlement/blacksmith.webp", changes: honeChanges(1, g.loyal ? 1 : 0),
      description: `<p>${foundry.utils.escapeHTML(loc("Guides.beatrix.Favor"))}</p>`, flags: { [MODULE_ID]: { honed: getDay() } }
    }]);
    return { lines: [...lines, T("Honed", { names: names(list) }), ...(g.loyal ? [T("HonedLoyal")] : [])] };
  },
  async trece(g) {
    const got = [];
    for (const a of people()) {
      // Una moneda por cada uno; leal, si sale cruz, otra vez.
      let heads = (await roll("1d2")) === 1;
      if (!heads && g.loyal) heads = (await roll("1d2")) === 1;
      const n = (await roll("3d8 + 4")) * (heads ? 2 : 1);
      await heal(a, n);
      got.push(T(heads ? "Heads" : "Tails", { name: a.name, n }));
    }
    return { lines: got };
  },
  async roshan(g) {
    const found = await roll("4d6") * 5, gp = g.loyal ? found : Math.floor(found / 2), p = party(), h = getState().hexes ?? {}, lines = [];
    // Cava donde cree que era: si aún quedaba camino, el desvío cuesta un hexágono.
    if (!g.loyal && (h.allowed ?? 0) > (h.moved ?? 0)) { await moreHexes(-1); lines.push(T("Dug")); }
    await p?.update?.({ "system.currency.gp": (Number(p.system?.currency?.gp) || 0) + gp });
    lines.push(T(g.loyal ? "Chest" : "ChestHalf", { gp, keep: found - gp }));
    // Y lo que hay además del oro: un alijo, que abre el DJ desde su tarjeta.
    return { lines, after: async () => { Hooks.callAll(`${MODULE_ID}.campCache`, null, {}); } };
  },
  async musharib(g) { return { lines: [T(g.loyal ? "WallLoyal" : "Wall")] }; },
  async hew(g) {
    const list = people(), changes = [...rollMode("save:con", "adv"), ...(g.loyal ? [aeChange("system.abilities.con.bonuses.save", "add", "1d4")] : [])];
    await clearGrog();
    for (const a of list) await a.createEmbeddedDocuments("ActiveEffect", [{
      name: T("GrogEffect"), img: "icons/consumables/drinks/alcohol-beer-stein-wooden-brown.webp", changes,
      description: `<p>${foundry.utils.escapeHTML(loc("Guides.hew.Favor"))}</p>`, flags: { [MODULE_ID]: { grog: true } }
    }]);
    return { lines: [T("Grog", { names: names(list) }), ...(g.loyal ? [T("GrogLoyal")] : [])] };
  },
  async faroul(g) {
    const dice = [await roll("1d6"), ...(g.loyal ? [await roll("1d6")] : [])], best = Math.max(...dice), h = getState().hexes ?? {};
    // Sin hexágonos por andar no hay círculos que dar: Zongo se come la compra.
    const what = best === 1 && !((h.allowed ?? 0) > (h.moved ?? 0)) ? 2 : best, data = {};
    if (what === 1) await moreHexes(-1);
    if (what === 2) { data.n = Math.min(await roll("1d4"), getReserve().food); await changeReserve({ food: -data.n }); }
    if (what === 3) await noteMorale("story");
    if (what === 4) await moreHexes(1);
    if (what === 5) { data.food = await roll("2d6"); data.water = await roll("1d6"); await changeReserve(data); }
    if (what === 6) { const p = party(); data.gp = await roll("2d6") * 5; await p?.update?.({ "system.currency.gp": (Number(p.system?.currency?.gp) || 0) + data.gp }); }
    return { lines: [T("Dice", { dice: dice.join(", ") }), T(`Map.${what}`, data)] };
  }
});

/* -------------------------------------------- */
/*  Pedirlo                                     */
/* -------------------------------------------- */

let running = false;

/** El DJ lo concede: se hace, se anuncia con la voz del guía y empieza a contar el descanso. */
export async function useFavor() {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  if (running) return null;
  const g = currentGuide(), st = favorState(g);
  if (!st) return null;
  if (!st.ready) throw new Error(`${guideName(g.key)}: ${st.label}`);
  running = true;
  try {
    const done = await FAVORS[g.key](g);
    if (!done) return null;
    await patchBond(g.key, { favorDay: getDay() });
    await addTrust(g.key, TRUST.favor);
    await voiceCard(g.key, "favor", { subtitle: loc(`Guides.${g.key}.FavorName`), lines: done.lines });
    await log("guide", T("Log", { name: guideName(g.key), favor: `${ended(loc(`Guides.${g.key}.FavorName`))} ${done.lines.join(" ")}` }));
    await done.after?.();
    return done.lines;
  } finally { running = false; }
}

/** El DJ: que vuelva a estar listo (se usó sin querer, o se lo ganaron). */
export async function resetFavor() {
  const g = currentGuide();
  return g ? patchBond(g.key, { favorDay: null }) : null;
}

/** Un jugador lo pide: sale en el chat con un botón para el DJ. */
export async function askFavor() {
  const g = currentGuide(), st = favorState(g, getState(), { gm: false });
  if (!st) return null;
  if (!st.ready) { ui.notifications?.info?.(`${guideName(g.key)}: ${st.label}`); return null; }
  return postCard(card({ icon: g.icon, kind: "guide", title: loc(`Guides.${g.key}.FavorName`), subtitle: T("Asked", { user: game.user.character?.name ?? game.user.name, name: guideName(g.key) }),
    body: `<p>${foundry.utils.escapeHTML(loc(`Guides.${g.key}.Favor`))}</p>`,
    buttons: [{ action: "exp-guide-favor", label: T("Grant"), icon: "fa-solid fa-check", gmOnly: true, data: { guide: g.key } }] }), { flags: { kind: "guide" } });
}

/* -------------------------------------------- */
/*  Lo que dura hasta el alba                   */
/* -------------------------------------------- */

/** El muro de Musharib, solo la noche del día en que lo levanta. */
const wall = () => { const g = currentGuide(); return bondsOn() && g?.key === "musharib" && g.favorDay === getDay() ? g : null; };
/** Lo que suma al d20 de los encuentros de esta noche: 4 o, si es leal, tanto que no hay encuentro. */
export const wallTonight = () => { const g = wall(); return !g ? 0 : isLoyal(bondOf("musharib")) ? 20 : 4; };
/** La nana de Lyricus, solo la noche del día en que la canta (y aunque lo despidan después). */
export const lullTonight = () => { const x = bondsOn() ? readJourney().bonds?.lyricus?.lull : null; return x?.day === getDay() ? Number(x.n) || 0 : 0; };
export const wallShelter = () => (wall() ? -10 : 0);

/** Quita el trago de Hew. */
export async function clearGrog(list = members()) {
  for (const a of list) {
    const ids = [...(a.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.grog).map(e => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

/** Quita el repaso de Beatrix (`before`: solo los de antes de ese día). */
export async function clearHoned(list = people(), before = Infinity) {
  for (const a of list) {
    const ids = [...(a.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.honed != null && e.flags[MODULE_ID].honed < before).map(e => e.id);
    if (ids.length) await a.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

export function initGuideFavors() {
  DAWN_AFTER_REST.push(() => clearGrog());
  // Al cerrar el día siguiente al del favor: dura «hoy y mañana».
  DAWN_AFTER_REST.push(() => clearHoned(people(), getDay()));
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, _message, button) => {
    if (action !== "exp-guide-favor" || !game.user.isGM || currentGuide()?.key !== button?.dataset?.guide) return;
    try { await useFavor(); } catch (err) { ui.notifications?.warn?.(err.message); }
  });
}
