/**
 * Campamentos con nombre: guardar un buen sitio, mejorarlo noche a noche y volver a él. Cada uno está en un hexágono del
 * mapa (`journey.camps`). Mientras el grupo acampa allí, sus mejoras cuentan; en ausencia, la selva hace lo suyo.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { UPGRADES, UPGRADE_KEYS } from "./data/camp-upgrades.mjs";
import { card, postCard } from "./chat.mjs";
import { expDialog } from "./ui.mjs";
import { isPublic, readRules } from "./settings.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { getState, log } from "./state.mjs";
import { RATION_LB } from "./data/supplies.mjs";
import { changeReserve, foodLb, getReserve } from "./supplies.mjs";
import { getDay, hexKey, partyOffset, regionScene } from "./toa.mjs";
import { currentZone } from "./zones.mjs";
import { scarAt } from "./scars.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const requireGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };
export const campsOn = () => { try { return readRules().extras?.namedCamps !== false; } catch { return false; } };

/** Campamentos, del más nuevo al más viejo. */
export const allCamps = (journey = readJourney()) => Object.values(journey.camps ?? {}).filter(c => c?.id).sort((a, b) => (b.day ?? 0) - (a.day ?? 0));
export const campAt = (key, journey = readJourney()) => (key && campsOn() ? allCamps(journey).find(c => c.key === key) ?? null : null);

/** Campamento con nombre del hexágono donde está el grupo, o null. */
export function campHere(journey = readJourney()) {
  const off = campsOn() ? partyOffset() : null;
  return off ? campAt(hexKey(off), journey) : null;
}
/** El de esta noche: solo cuenta mientras se acampa o se duerme en él. */
export const homeTonight = (s = getState()) => ([PHASE.CAMP, PHASE.NIGHT].includes(s?.phase) ? campHere() : null);

/** Mejoras hechas de un campamento. */
export const upgradesOf = (camp) => UPGRADE_KEYS.filter(k => camp?.upgrades?.[k]);
/** Suma de un número de sus mejoras (shelter, fire, night, watchNight, forage…). */
export const campNumber = (field, camp = homeTonight()) => upgradesOf(camp).reduce((n, k) => n + (Number(UPGRADES[k][field]) || 0), 0);
export const campHas = (field, camp = homeTonight()) => upgradesOf(camp).some(k => UPGRADES[k][field]);

/* -------------------------------------------- */
/*  Fundar, mejorar, dejar                      */
/* -------------------------------------------- */

const IDEAS = 8;
const ideas = () => Array.from({ length: IDEAS }, (_, i) => loc(`NamedCamp.Idea.${i + 1}`));
/** Un nombre de la lista que no se haya usado; si se acaban, con número. */
export function freeName() {
  const used = new Set(allCamps().map(c => c.name)), free = ideas().filter(n => !used.has(n));
  return free[0] ?? loc("NamedCamp.Numbered", { n: used.size + 1 });
}

/** Guarda el sitio donde está el grupo. */
export async function foundCamp(name) {
  requireGM();
  const zone = currentZone();
  if (!zone || zone.zone === "ocean") throw new Error(loc("NamedCamp.NoGround"));
  if (campAt(zone.key)) throw new Error(loc("NamedCamp.Taken", { name: campAt(zone.key).name }));
  const label = String(name ?? "").trim() || freeName();
  const id = foundry.utils.randomID(), day = getDay();
  const camp = { id, name: label, key: zone.key, zone: zone.zone, day, lastDay: day, nights: 0, upgrades: {}, project: null, work: 0, stash: { food: 0, water: 0 } };
  await updateJourney({ camps: { [id]: camp } });
  Hooks.callAll(`${MODULE_ID}.deed`, "founded", { a: label });
  await log("camp", loc("NamedCamp.Log.Founded", { name: label }));
  await drawCamps();
  return camp;
}
const patchCamp = (id, patch) => updateJourney({ camps: { [id]: patch } });

export async function renameCamp(id, name) {
  requireGM();
  const label = String(name ?? "").trim();
  if (!label || !readJourney().camps?.[id]) return false;
  await patchCamp(id, { name: label });
  await drawCamps();
  return true;
}

/** Deja de contar con él (lo que hubiera guardado, si están allí, vuelve a la reserva). */
export async function leaveCamp(id) {
  requireGM();
  const camp = readJourney().camps?.[id];
  if (!camp) return false;
  if (campHere()?.id === id) await changeReserve({ food: camp.stash?.food ?? 0, water: camp.stash?.water ?? 0 }, null, { foodLb: stashLb(camp) });
  await patchCamp(id, null);
  await log("camp", loc("NamedCamp.Log.Left", { name: camp.name }));
  await drawCamps();
  return true;
}

/** Qué se construye. Cambiar de obra no pierde el trabajo hecho. */
export async function setProject(id, key) {
  requireGM();
  const camp = readJourney().camps?.[id];
  if (!camp || (key && (!UPGRADES[key] || camp.upgrades?.[key]))) return false;
  await patchCamp(id, { project: key || null });
  return true;
}

/** Suma trabajo a la obra (del DJ, al apuntarse «Construir»). Devuelve la mejora terminada, o null. */
export async function addWork(n, camp = homeTonight()) {
  if (!camp?.project || !UPGRADES[camp.project] || !(n > 0)) return null;
  const work = (Number(camp.work) || 0) + n, { cost } = UPGRADES[camp.project];
  if (work < cost) { await patchCamp(camp.id, { work }); return null; }
  const done = camp.project;
  await patchCamp(camp.id, { work: work - cost, project: null, upgrades: { [done]: true } });
  const text = loc("NamedCamp.Built", { name: camp.name, what: loc(`Upgrade.${done}.Name`) });
  await postCard(card({ icon: UPGRADES[done].icon, kind: "namedCamp", tone: "good", title: camp.name, subtitle: loc(`Upgrade.${done}.Name`),
    body: `<p>${esc(text)}</p><p class="exp-hint">${esc(loc(`Upgrade.${done}.Effect`))}</p>` }), { flags: { kind: "namedCamp" } });
  await log("camp", text);
  return done;
}

/** Lo que pesa la comida del escondite. Antes de la 1.89.1 no se apuntaba: se toma por raciones. */
const stashLb = (camp) => { const n = Number(camp.stash?.food) || 0; return !n ? 0 : Number.isFinite(camp.stash.foodLb) ? camp.stash.foodLb : n / (Number(readRules().food) || 1) * RATION_LB; };
/** Deja o recoge comida y agua del escondite (`food` y `water` positivos: dejar). */
export async function moveStash(id, { food = 0, water = 0 } = {}) {
  requireGM();
  const camp = readJourney().camps?.[id];
  if (!camp || !campHas("stash", camp) || campHere()?.id !== id) throw new Error(loc("NamedCamp.NoStash"));
  const res = getReserve(), next = {}, delta = {};
  for (const [k, v] of Object.entries({ food, water })) {
    const have = Number(camp.stash?.[k]) || 0;
    const n = Math.max(-have, Math.min(Number(res[k]) || 0, Number(v) || 0));
    next[k] = Math.round((have + n) * 100) / 100; delta[k] = -n;
  }
  // La comida se lleva su peso, en proporción: ni al dejarla ni al recogerla cambia.
  const lb = stashLb(camp), moved = delta.food < 0 ? foodLb() * -delta.food / res.food : delta.food > 0 ? lb * delta.food / camp.stash.food : 0;
  await patchCamp(id, { stash: { ...next, foodLb: Math.round(Math.max(0, lb + (delta.food < 0 ? moved : -moved)) * 100) / 100 } });
  await changeReserve(delta, null, { foodLb: moved });
  return next;
}

/* -------------------------------------------- */
/*  Volver y dormir                             */
/* -------------------------------------------- */

/** Al acampar en un sitio con nombre tras una ausencia: lo que se encuentran. Una vez por regreso. */
export async function returnToCamp({ roll = null } = {}) {
  const camp = campHere(), day = getDay();
  if (!camp || day - (camp.lastDay ?? day) < 2) return null;
  const away = day - camp.lastDay, scar = scarAt(camp.key), have = upgradesOf(camp);
  const d20 = roll ?? (await new Roll("1d20").evaluate()).total;
  const lines = [], patch = { lastDay: day };
  // El aljibe: lo llovido en ausencia (dos de cada tres días llueve en Chult).
  if (have.includes("cistern")) {
    const n = Math.min(UPGRADES.cistern.rainMax, Math.round(away * 2 / 3) * UPGRADES.cistern.rain);
    if (n > 0) { await changeReserve({ water: n }); lines.push(loc("NamedCamp.Return.Rain", { n })); }
  }
  const breakOne = (why) => {
    const k = have.length ? have[(d20 * 7 + away) % have.length] : null;
    if (k) { patch.upgrades = { [k]: false }; lines.push(loc(why, { what: loc(`Upgrade.${k}.Name`) })); }
    return k;
  };
  const stash = Number(camp.stash?.food) || Number(camp.stash?.water);
  let kind = "intact";
  if (scar && ["burned", "flooded", "felled"].includes(scar.kind) && scar.from >= camp.lastDay && breakOne("NamedCamp.Return.Scar")) kind = "scar";
  else if (d20 <= 2) kind = "occupied";
  else if (d20 <= 5 && stash) {
    kind = "looted";
    const left = Math.floor((camp.stash.food || 0) / 2); patch.stash = { food: left, water: Math.floor((camp.stash.water || 0) / 2), foodLb: camp.stash.food ? stashLb(camp) * left / camp.stash.food : 0 };
  } else if (d20 <= 5 && breakOne("NamedCamp.Return.Broken")) kind = "worn";
  else if (d20 >= 19) { kind = "gift"; const n = (await new Roll("2d6").evaluate()).total; await changeReserve({ food: n }); lines.push(loc("NamedCamp.Return.GiftFood", { n })); }
  await patchCamp(camp.id, patch);
  const body = `<p>${esc(loc(`NamedCamp.Return.${kind}`, { name: camp.name, days: away }))}</p>` + (lines.length ? `<ul class="exp-list">${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : "");
  await postCard(card({ icon: "fa-solid fa-campground", kind: "namedCamp", tone: ["intact", "gift"].includes(kind) ? "good" : "warn", title: camp.name, subtitle: loc("NamedCamp.Return.Title", { days: away }), body }),
    { gmOnly: !isPublic("camp"), flags: { kind: "namedCamp" } });
  await log("camp", loc("NamedCamp.Log.Returned", { name: camp.name }));
  return { kind, away, lines };
}

/** Al amanecer: otra noche allí. Devuelve `{ camp, comfort }` para el ánimo, o null. */
export async function sleptAtCamp() {
  const camp = homeTonight();
  if (!camp) return null;
  await patchCamp(camp.id, { lastDay: getDay() + 1, nights: (Number(camp.nights) || 0) + 1 });
  return { camp, comfort: campHas("comfort", camp) };
}

/* -------------------------------------------- */
/*  Mapa y cuadros                              */
/* -------------------------------------------- */

let drawing = Promise.resolve();
export const drawCamps = () => (drawing = drawing.then(drawCampsNow).catch(err => console.warn(`${MODULE_ID} | campamentos en el mapa`, err)));

async function drawCampsNow() {
  const scene = regionScene();
  if (!scene?.drawings || !scene.createEmbeddedDocuments) return 0;
  const want = new Map(allCamps().map(c => [c.id, c]));
  const drop = [], have = new Set();
  for (const d of scene.drawings) {
    const f = d.flags?.[MODULE_ID];
    if (f?.camp === undefined) continue;
    if (want.get(f.camp)?.name === f.name) have.add(f.camp); else drop.push(d.id);
  }
  if (drop.length) await scene.deleteEmbeddedDocuments("Drawing", drop);
  const size = scene.grid?.sizeX ?? scene.grid?.size ?? 100;
  const docs = [...want.values()].filter(c => !have.has(c.id)).map(c => {
    const [i, j] = c.key.split("-").map(Number), p = scene.grid.getCenterPoint({ i, j });
    const width = Math.round(size * 2.4), height = Math.round(size * 0.55);
    return { x: Math.round(p.x - width / 2), y: Math.round(p.y + size * 0.15), shape: { type: "r", width, height }, fillType: 0, strokeWidth: 0, strokeAlpha: 0,
      text: `⛺ ${c.name}`, fontSize: Math.max(18, Math.round(size * 0.3)), textColor: "#ffe9bf", textAlpha: 1, locked: true, author: game.user.id, flags: { [MODULE_ID]: { camp: c.id, name: c.name } } };
  });
  if (docs.length) await scene.createEmbeddedDocuments("Drawing", docs);
  return docs.length;
}

/** Pide el nombre y guarda el sitio (o lo cambia de nombre). */
export async function askCampName(camp = null) {
  requireGM();
  const value = camp?.name ?? "";
  const name = await expDialog("prompt", {
    title: loc(camp ? "NamedCamp.Rename" : "NamedCamp.Found"), icon: "fa-solid fa-campground", width: 480,
    lead: loc(camp ? "NamedCamp.RenameLead" : "NamedCamp.FoundLead"),
    content: `<label class="xp-field">${esc(loc("NamedCamp.Name"))}<input type="text" name="name" maxlength="40" value="${esc(value)}" placeholder="${esc(freeName())}" autofocus></label><p class="xp-sub">${esc(loc("NamedCamp.Ideas", { ideas: ideas().slice(0, 4).join(", ") }))}</p>`,
    ok: { label: loc(camp ? "NamedCamp.Rename" : "NamedCamp.Found"), icon: "fa-solid fa-check", callback: (ev, button) => button.form.elements.name.value ?? "" }
  });
  if (name === null || name === undefined) return null;
  return camp ? renameCamp(camp.id, name) : foundCamp(name);
}

/** Dejar o recoger del escondite. */
export async function askStash(camp) {
  requireGM();
  const res = getReserve();
  const field = (k) => `<label class="xp-field">${esc(loc(`Reserve.${k}`))}<input type="number" name="${k}" value="${Number(camp.stash?.[k]) || 0}" min="0" max="${(Number(camp.stash?.[k]) || 0) + (Number(res[k]) || 0)}" step="1"></label>`;
  const want = await expDialog("prompt", {
    title: loc("NamedCamp.Stash"), icon: "fa-solid fa-box-archive", width: 440, lead: loc("NamedCamp.StashLead", { food: res.food, water: res.water }),
    content: `<div class="xp-fields">${field("food")}${field("water")}</div>`,
    ok: { label: loc("NamedCamp.StashSave"), icon: "fa-solid fa-check", callback: (ev, button) => ({ food: Number(button.form.elements.food.value) || 0, water: Number(button.form.elements.water.value) || 0 }) }
  });
  if (!want) return null;
  return moveStash(camp.id, { food: want.food - (Number(camp.stash?.food) || 0), water: want.water - (Number(camp.stash?.water) || 0) });
}
