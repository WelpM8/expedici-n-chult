/**
 * Agua y comida que sale de la magia y de los objetos del grupo:
 *  · Crear o destruir agua: 10 galones por nivel del espacio.
 *  · Crear comida y agua: 30 galones y comida para 15 personas (la comida se estropea en 24 horas).
 *  · Bayas del bien (goodberry): 10 bayas, cada una alimenta un día (se estropean en 24 horas).
 *  · Purificar comida y bebida: el agua sin hervir pasa a ser potable (también como ritual).
 *  · Jarra de agua infinita: nadie pasa sed.
 *  · Jarra alquímica: 8 galones de agua dulce al día.
 *
 * Se lanzan desde la ventana del campamento (gasta el espacio) o desde la hoja como siempre: si es un conjuro de
 * la lista, el módulo lo apunta solo. Lo apuntado se suma en la cena.
 *
 * Rest Recovery: si su comida y agua está activa, gastaría también raciones en el descanso largo. El DJ puede
 * pausarla mientras dure la expedición (y devolverla luego) desde el panel.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { isExpeditionPotion, potionKeyOf, potionSpec } from "./data/potions.mjs";
import { card, postCard } from "./chat.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { getSetting, readRules, setSetting } from "./settings.mjs";
import { getState, log, updateState } from "./state.mjs";
import { recoverableExhaustion } from "./diseases.mjs";
import { changeReserve } from "./supplies.mjs";
import { members } from "./toa.mjs";

import { expDialog } from "./ui.mjs";
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** Fuentes conocidas. `food` en días de comida (se pasan a libras con las reglas). */
export const SOURCES = Object.freeze({
  createWater: { kind: "spell", level: 1, ids: ["create-or-destroy-water"], re: /(create (or destroy )?water|crear (o destruir )?agua)/i,
    icon: "fa-solid fa-faucet-drip", water: (lvl) => 10 * lvl },
  createFoodWater: { kind: "spell", level: 3, ids: ["create-food-and-water"], re: /(create food and water|crear (comida|alimentos) y agua)/i,
    icon: "fa-solid fa-bowl-food", water: () => 30, food: () => 15, perishable: true },
  goodberry: { kind: "spell", level: 1, ids: ["goodberry"], re: /(goodberry|bayas? (del bien|buenas|nutritivas|benditas|curativas))/i,
    icon: "fa-solid fa-seedling", food: () => 10, perishable: true },
  purify: { kind: "spell", level: 1, ritual: true, ids: ["purify-food-and-drink"], re: /(purify food and drink|purificar (comida|alimentos|comida y bebida|alimentos y bebida))/i,
    icon: "fa-solid fa-hand-sparkles", purify: true },
  decanter: { kind: "item", ids: ["decanter-of-endless-water"], re: /(decanter of endless water|(jarra|decantador|garrafa|frasco) de agua (infinita|inagotable|sin fin|eterna))/i,
    icon: "fa-solid fa-bottle-water", decanter: true },
  alchemyJug: { kind: "item", ids: ["alchemy-jug"], re: /(alchemy jug|jarr[ao]n? alqu[ií]mic[ao])/i, icon: "fa-solid fa-jar", water: () => 8, daily: true }
});

const matches = (item, src) => src.ids.includes(item.system?.identifier ?? "") || src.re.test(item.name ?? "");
const keyOf = (item, kind) => Object.entries(SOURCES).find(([, src]) => src.kind === kind && matches(item, src))?.[0] ?? null;

/** ¿Tiene el conjuro listo para lanzar (preparado, innato, a voluntad, de pacto…)? */
function spellReady(item) {
  const sys = item.system ?? {};
  const method = sys.method ?? (sys.preparation?.mode === "prepared" ? "spell" : sys.preparation?.mode) ?? "spell";
  const prepares = globalThis.CONFIG?.DND5E?.spellcasting?.[method]?.prepares ?? ["spell", "prepared"].includes(method);
  if (!prepares) return true;
  const prepared = sys.prepared ?? (sys.preparation?.prepared ? 1 : 0);
  return Number(prepared) >= 1 || prepared === true;
}

/** Formas de lanzarlo: espacios con cargas (nivel ≥ el del conjuro), pacto, ritual, a voluntad o usos del objeto. */
function castOptions(actor, item, src) {
  const sys = item.system ?? {};
  const method = sys.method ?? sys.preparation?.mode ?? "spell";
  const out = [];
  if (["atwill"].includes(method)) return [{ level: sys.level ?? src.level, via: "atwill" }];
  if (method === "innate") {
    const uses = sys.uses ?? {};
    const left = uses.max ? (Number(uses.max) || 0) - (Number(uses.spent) || 0) : null;
    if (left === null || left > 0) out.push({ level: sys.level ?? src.level, via: "innate", left });
    return out;
  }
  const spells = actor.system?.spells ?? {};
  for (let lvl = Math.max(1, src.level); lvl <= 9; lvl++) {
    const slot = spells[`spell${lvl}`];
    if (slot && (Number(slot.value) || 0) > 0) out.push({ level: lvl, via: "slot", left: Number(slot.value) });
  }
  const pact = spells.pact;
  if (pact && (Number(pact.value) || 0) > 0 && (Number(pact.level) || 0) >= src.level) out.push({ level: Number(pact.level), via: "pact", left: Number(pact.value) });
  const ritual = src.ritual && (sys.properties?.has?.("ritual") || (Array.isArray(sys.properties) && sys.properties.includes("ritual")) || src.ritual);
  if (ritual) out.push({ level: src.level, via: "ritual" });
  return out;
}

/**
 * Fuentes de agua y comida de un actor.
 * @returns {{key: string, item: Item, src: object, options: {level: number, via: string, left?: number}[]}[]}
 */
export function sourcesOf(actor) {
  const out = [];
  for (const item of actor?.items ?? []) {
    if (item.type === "spell") {
      const key = keyOf(item, "spell");
      if (!key) continue;
      // Sin preparar se ve (para que el DM sepa por qué no se puede lanzar), pero sin formas de lanzarlo.
      const ready = spellReady(item);
      out.push({ key, item, src: SOURCES[key], ready, options: ready ? castOptions(actor, item, SOURCES[key]) : [] });
    } else {
      const key = keyOf(item, "item");
      if (key) out.push({ key, item, src: SOURCES[key], ready: true, options: [] });
    }
  }
  return out;
}

/** Lo que da un lanzamiento (agua en galones; comida en días). */
export function yieldOf(key, level) {
  const src = SOURCES[key];
  return { water: src?.water?.(level) ?? 0, food: src?.food?.(level) ?? 0, perishable: !!src?.perishable, purify: !!src?.purify };
}

/* -------------------------------------------- */
/*  Lanzar                                      */
/* -------------------------------------------- */

/** Gasta lo que cuesta lanzarlo (en el cliente del dueño). */
async function spend(actor, item, opt) {
  if (opt.via === "slot") return actor.update({ [`system.spells.spell${opt.level}.value`]: Math.max(0, opt.left - 1) });
  if (opt.via === "pact") return actor.update({ "system.spells.pact.value": Math.max(0, opt.left - 1) });
  if (opt.via === "innate" && opt.left !== null && opt.left !== undefined) return item.update({ "system.uses.spent": (Number(item.system?.uses?.spent) || 0) + 1 });
  return null;
}

/**
 * Lanza un conjuro de la lista desde la ventana del campamento: gasta el espacio y lo apunta para la cena.
 * @param {string} actorId
 * @param {string} key      Clave de SOURCES.
 * @param {object} [options]
 * @param {number} [options.level]  Nivel del espacio (por defecto el más bajo que tenga).
 * @param {string} [options.via]    «slot», «pact», «ritual», «innate» o «atwill».
 * @param {boolean} [options.quiet] Sin tarjeta de magia (la actividad «Bayas del bien» saca la suya).
 * @param {boolean} [options.bad]   Lanzado sobre «bayas» malas (1 natural en la actividad): no alimentan.
 */
/** Si hay barriles o recipientes en el grupo, pregunta si «Crear agua» se sirve ahora o llena un recipiente. */
export async function askCreateWaterTarget(actorId, gallons) {
  const { partyContainers } = await import("./inventory.mjs");
  const containers = partyContainers().sort((a, b) => (a.actorId === actorId ? -1 : 0) - (b.actorId === actorId ? -1 : 0));
  if (!containers.length) return { mode: "serve", containerName: null };
  const opts = containers.map((c, i) => `<option value="${i}">${esc(`${c.itemName} (${c.actorName}) — ${c.gallons} gal`)}</option>`).join("");
  const content = `<div class="exp-fill-form">`
    + `<label class="exp-check"><input type="radio" name="mode" value="serve" checked> ${esc(loc("Magic.CreateWaterServe"))}</label>`
    + `<label class="exp-check"><input type="radio" name="mode" value="container"> ${esc(loc("Magic.CreateWaterBarrel"))}</label>`
    + `<div class="form-group"><label>${esc(loc("Camp.FillWaterSource"))}</label><select name="container">${opts}</select></div></div>`;
  const res = await expDialog("wait", {
    title: loc("Magic.Source.createWater"), icon: "fa-solid fa-faucet-drip",
    width: 420,
    lead: loc("Magic.CreateWaterAsk", { n: gallons }), content,
    rejectClose: false,
    render: (ev, dialog) => {
      const el = dialog.element;
      const sel = el?.querySelector("select[name=container]");
      const rad = el?.querySelector("input[name=mode][value=container]");
      sel?.addEventListener("change", () => { if (rad) rad.checked = true; });
    },
    buttons: [
      {
        action: "ok", label: loc("Magic.CastButton"), icon: "fa-solid fa-check", default: true,
        callback: (ev, button) => {
          const mode = button.form.querySelector("input[name=mode]:checked")?.value || "serve";
          const idx = Number(button.form.querySelector("select[name=container]")?.value);
          const c = containers[idx];
          return { mode, containerName: mode === "container" && c ? c.itemName : null };
        }
      },
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark", callback: () => false }
    ]
  });
  return res === undefined ? false : res;
}

export async function castProvision(actorId, key, { level = null, via = null, quiet = false, bad = false, storedInContainer = null } = {}) {
  const actor = game.actors.get(actorId);
  if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const found = sourcesOf(actor).filter(s => s.key === key && s.src.kind === "spell");
  const source = found.find(s => s.ready);
  if (!source) throw new Error(loc(found.length ? "Magic.NotPreparedError" : "Magic.NoSpell"));
  const opt = source.options.find(o => (level === null || o.level === Number(level)) && (via === null || o.via === via));
  if (!opt) throw new Error(loc("Magic.NoSlot"));
  await spend(actor, source.item, opt);
  return asGM("campMagic", { actorId, key, level: opt.level, itemId: source.item.id, via: opt.via, quiet, bad, storedInContainer });
}

/** Lo que pasa cuando alguien lanza uno de estos conjuros desde su hoja (gancho de dnd5e). */
export function onPostUseActivity(activity, usageConfig) {
  try {
    const item = activity?.item ?? activity?.parent?.parent ?? null;
    const actor = activity?.actor ?? item?.actor ?? item?.parent ?? null;
    if (!item || item.type !== "spell" || !actor) return;
    const key = keyOf(item, "spell");
    if (!key) return;
    // Crear o destruir agua lanzado para destruir: no da agua.
    if (key === "createWater" && /(destroy|destruir)/i.test(activity?.name ?? "")) return;
    if (game.user.id !== (usageConfig?.userId ?? game.user.id) || !actor.isOwner) return;
    const level = (Number(item.system?.level) || SOURCES[key].level) + (Number(usageConfig?.scaling) || 0);
    if (key === "createWater") {
      askCreateWaterTarget(actor.id, SOURCES.createWater.water(level)).then((choice) => {
        if (choice === false) return null;
        return asGM("campMagic", { actorId: actor.id, key, level, itemId: item.id, via: "sheet", storedInContainer: choice?.containerName ?? null });
      }).catch(err => console.warn(`${MODULE_ID} | magia`, err));
      return;
    }
    asGM("campMagic", { actorId: actor.id, key, level, itemId: item.id, via: "sheet" }).catch(err => console.warn(`${MODULE_ID} | magia`, err));
  } catch (err) { console.warn(`${MODULE_ID} | magia`, err); }
}

/** Lado del DM: apunta un lanzamiento (para la cena de hoy) y lo anuncia. */
async function recordMagic({ actorId, key, level, itemId, via, quiet = false, bad = false, storedInContainer = null }) {
  const actor = game.actors.get(actorId);
  if (!actor || !SOURCES[key]) return null;
  const y = yieldOf(key, level);
  const s = getState();
  const entry = { actorId, key, level, itemId, via, ...y };
  if (bad && key === "goodberry") {
    // «Bayas» malas: no alimentan. Qué son, lo sabe sólo el DM (1d2 sin mostrar).
    const d = (await new Roll("1d2").evaluate()).total;
    Object.assign(entry, { food: 0, bad: d === 1 ? "poison" : "monkey" });
    await updateState({ camp: { magic: [...(s.camp.magic ?? []), entry] } });
    await postCard(card({ icon: "fa-solid fa-skull-crossbones", kind: "badBerries", tone: "bad", title: loc("Berry.SecretTitle"),
      body: `<p>${esc(loc(`Berry.Secret.${entry.bad}`, { name: actor.name }))}</p><p class="exp-muted">${esc(loc("Berry.SecretHint"))}</p>` }), { gmOnly: true, flags: { kind: "badBerries" } });
    await log("magic", loc("Berry.Log", { name: actor.name }));
    return { ...entry, bad: true };
  }
  if (storedInContainer && key === "createWater" && y.water > 0) {
    entry.storedInContainer = storedInContainer;
    await changeReserve({ water: y.water });
  }
  if (s.phase === PHASE.NIGHT && s.camp.resolved) {
    // Ya se ha cenado: el agua va a la reserva; la comida, también (se comerá mañana).
    if (!entry.storedInContainer) await changeReserve({ water: y.water, food: y.food * (readRules().food ?? 1) });
    else if (y.food) await changeReserve({ food: y.food * (readRules().food ?? 1) });
  } else await updateState({ camp: { magic: [...(s.camp.magic ?? []), entry] } });
  const name = loc(`Magic.Source.${key}`);
  const what = [
    y.water ? loc("Camp.Water", { n: y.water }) : "",
    entry.storedInContainer ? loc("Magic.InContainer", { item: entry.storedInContainer }) : "",
    y.food ? loc("Magic.Days", { n: y.food }) : "",
    y.purify ? loc("Magic.Purify") : ""
  ].filter(Boolean).join(" · ");
  const text = loc("Magic.Cast", { name: actor.name, spell: name, level, what });
  await log("magic", text);
  if (!quiet) await postCard(card({ icon: SOURCES[key].icon, kind: "magic", tone: "good", title: loc("Magic.Title"), body: `<p>${esc(text)}</p>` }), { flags: { kind: "magic" } });
  return entry;
}

/* -------------------------------------------- */
/*  En la cena                                  */
/* -------------------------------------------- */

/**
 * Lo que aportan hoy la magia y los objetos.
 * @returns {{water: number, perishableFood: number, food: number, purify: boolean, decanter: string|null, jugs: number, lines: string[]}}
 */
export function campMagic(state = getState(), rules) {
  const out = { water: 0, perishableFood: 0, food: 0, purify: false, decanter: null, jugs: 0, lines: [] };
  const perDay = rules?.food ?? 1;
  for (const m of state.camp?.magic ?? []) {
    if (!m.storedInContainer) out.water += Number(m.water) || 0;
    const lb = (Number(m.food) || 0) * perDay;
    if (m.perishable) out.perishableFood += lb; else out.food += lb;
    if (m.purify) out.purify = true;
  }
  if (rules?.extras?.magicItems === false) return out;
  for (const actor of members()) {
    for (const s of sourcesOf(actor)) {
      if (s.key === "decanter" && !out.decanter) out.decanter = actor.name;
      if (s.key === "alchemyJug") { out.jugs++; out.water += s.src.water(); out.lines.push(loc("Magic.Jug", { name: actor.name })); }
    }
  }
  return out;
}

/* -------------------------------------------- */
/*  Rest Recovery                               */
/* -------------------------------------------- */

const RR = "rest-recovery";
const FOOD_RE = /(food|water|sated|starv|hunger|thirst|ration|comida|agua)/i;

/** Ajustes de comida y agua de Rest Recovery (de tipo sí/no), con su valor. */
export function restRecoveryFood() {
  if (!game.modules?.get?.(RR)?.active) return [];
  const out = [];
  for (const [id, cfg] of game.settings.settings ?? []) {
    if (!id.startsWith(`${RR}.`)) continue;
    const key = id.slice(RR.length + 1);
    if (!FOOD_RE.test(key)) continue;
    let value;
    try { value = game.settings.get(RR, key); } catch { continue; }
    if (typeof value !== "boolean" && cfg.type !== Boolean) continue;
    out.push({ key, value: !!value });
  }
  return out;
}

/** ¿Hay que avisar? (Rest Recovery gasta comida y agua y no está en pausa.) */
export const restRecoveryClash = () => !getSetting("rrBackup") && restRecoveryFood().some(x => x.value);

/** Pausa la comida y el agua de Rest Recovery y guarda cómo estaba. */
export async function pauseRestRecovery() {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const list = restRecoveryFood().filter(x => x.value);
  await setSetting("rrBackup", Object.fromEntries(list.map(x => [x.key, x.value])));
  for (const x of list) await game.settings.set(RR, x.key, false);
  await log("rest", loc("Magic.RR.Paused"));
  return list.length;
}

/** Devuelve la comida y el agua de Rest Recovery como estaba. */
export async function restoreRestRecovery() {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const backup = getSetting("rrBackup") ?? {};
  for (const [key, value] of Object.entries(backup)) {
    try { await game.settings.set(RR, key, value); } catch (err) { console.warn(`${MODULE_ID} | Rest Recovery`, err); }
  }
  await setSetting("rrBackup", null);
  await log("rest", loc("Magic.RR.Restored"));
  return Object.keys(backup).length;
}

/* -------------------------------------------- */

export function initProvisions() {
  register("campMagic", async (payload, from) => {
    const actor = game.actors.get(payload.actorId);
    const user = game.users.get(from);
    if (!actor || !user || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
    if (!isAuthority()) return null;
    return recordMagic(payload);
  });
  Hooks.on("dnd5e.postUseActivity", onPostUseActivity);
  Hooks.on("dnd5e.preUseActivity", onPreUsePotion);
}

/**
 * «Usar» una poción de expedición desde la hoja: en vez de la actividad normal de dnd5e (que sólo gastaría la unidad),
 * se bebe como con los botones de Marcha y Campamento, con su efecto de 8 h. Fuera de momento avisa y no se gasta.
 * @returns {false|undefined} false para cancelar el uso normal
 */
export function onPreUsePotion(activity) {
  const item = activity?.item;
  if (!isExpeditionPotion(item) || !item.actor) return undefined;
  const scope = [PHASE.CAMP, PHASE.NIGHT].includes(getState()?.phase) ? "camp" : "march";
  useExpeditionPotion(item.actor.id, item.id, scope).catch(err => ui.notifications?.warn?.(err.message));
  return false;
}

const ENHANCE_DEF = {
  level: 2,
  ids: ["enhance-ability"],
  re: /(enhance ability|potenciar caracter[ií]stica|mejorar caracter[ií]stica)/i,
  icon: "fa-solid fa-wand-magic-sparkles"
};

/** Opciones disponibles de «Potenciar característica» en este actor. */
export function enhanceSourcesOf(actor) {
  const out = [];
  for (const item of actor?.items ?? []) {
    if (item.type !== "spell") continue;
    if (!matches(item, ENHANCE_DEF)) continue;
    const ready = spellReady(item);
    out.push({ key: "enhance", item, src: ENHANCE_DEF, ready, options: ready ? castOptions(actor, item, ENHANCE_DEF) : [] });
  }
  return out;
}

/** Lanza «Potenciar característica» sobre un compañero para anular la desventaja de marcha. */
export async function castEnhanceAbility(casterId, targetActorId, { via = null, level = null } = {}) {
  const caster = game.actors.get(casterId);
  const target = game.actors.get(targetActorId);
  if (!caster?.isOwner) throw new Error(loc("Errors.notOwner"));
  if (!target) throw new Error(loc("Errors.noActor"));
  const found = enhanceSourcesOf(caster).find(s => s.ready && s.options.length);
  if (!found) throw new Error(loc("Errors.noSlot"));
  const opt = (via && found.options.find(o => o.via === via && (level == null || o.level === level))) ?? found.options[0];
  await spend(caster, found.item, opt);
  await asGM("marchEnhance", { casterId, targetActorId, level: opt.level });
  return { casterId, targetActorId, level: opt.level };
}


/** Pociones de expedición en el inventario del actor (filtradas por tipo: explorer, watcher, restorative). */
export function potionItemsOf(actor, kinds = ["explorer", "watcher", "restorative"]) {
  const out = [];
  for (const item of actor?.items ?? []) {
    if (item.type !== "consumable" && item.type !== "loot") continue;
    if ((Number(item.system?.quantity) || 0) <= 0) continue;
    if (!isExpeditionPotion(item)) continue;
    const key = potionKeyOf(item);
    const spec = key ? potionSpec(key) : null;
    if (!spec || !kinds.includes(spec.kind)) continue;
    out.push({ item, key, spec });
  }
  return out;
}

/** Bebe una poción de expedición (gasta 1 unidad del inventario y activa su efecto de 8h/turno). */
export async function useExpeditionPotion(actorId, itemId, scope = "march") {
  const actor = game.actors.get(actorId);
  if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const item = actor.items?.get?.(itemId);
  if (!item) throw new Error(loc("Errors.noItem"));
  const key = potionKeyOf(item);
  const spec = key ? potionSpec(key) : null;
  if (!spec) throw new Error(loc("Errors.noItem"));
  // Primero el efecto (el DM comprueba que sea momento); sólo si sale bien se gasta la poción.
  await asGM("usePotion", { actorId, key, scope });
  const qty = Number(item.system?.quantity) || 1;
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();
  if (spec.exhaustion) {
    // El cansancio de una enfermedad activa no se bebe: hay que curarla.
    const cur = Number(actor.system?.attributes?.exhaustion) || 0;
    const cut = Math.min(spec.exhaustion, recoverableExhaustion(actor));
    if (cut > 0) await actor.update({ "system.attributes.exhaustion": cur - cut });
    else if (cur > 0) ui.notifications?.warn?.(loc("Disease.ExhaustionPotion", { name: actor.name }));
  }
  return { actorId, key, spec };
}

export const TRAVEL_SPELL_DEFS = Object.freeze({
  passWithoutTrace: {
    scope: "march", level: 2,
    ids: ["pass-without-trace"],
    re: /(pass without trace|pasar sin rastro|sin dejar rastro)/i,
    icon: "fa-solid fa-shoe-prints"
  },
  tinyHut: {
    scope: "camp", level: 3, ritual: true,
    ids: ["leomunds-tiny-hut", "tiny-hut"],
    re: /(tiny hut|peque[nñ]a choza|choza de leomund)/i,
    icon: "fa-solid fa-igloo"
  },
  alarm: {
    scope: "camp", level: 1, ritual: true,
    ids: ["alarm"],
    re: /(^alarm$|alarma)/i,
    icon: "fa-solid fa-bell"
  }
});

/** Conjuros de viaje/campamento disponibles en este actor según el ámbito ("march" o "camp"). */
export function travelSpellSourcesOf(actor, scope = "march") {
  const out = [];
  for (const [key, def] of Object.entries(TRAVEL_SPELL_DEFS)) {
    if (def.scope !== scope) continue;
    for (const item of actor?.items ?? []) {
      if (item.type !== "spell") continue;
      if (!matches(item, def)) continue;
      const ready = spellReady(item);
      out.push({ key, item, src: def, ready, options: ready ? castOptions(actor, item, def) : [] });
    }
  }
  return out;
}

/** Lanza un conjuro de viaje/campamento (Pasar sin rastro, Pequeña choza de Leomund, Alarma). */
export async function castTravelSpell(casterId, key, { via = null, level = null } = {}) {
  const caster = game.actors.get(casterId);
  if (!caster?.isOwner) throw new Error(loc("Errors.notOwner"));
  const def = TRAVEL_SPELL_DEFS[key];
  if (!def) throw new Error(loc("Errors.noSlot"));
  const found = travelSpellSourcesOf(caster, def.scope).find(s => s.key === key && s.ready && s.options.length);
  if (!found) throw new Error(loc("Errors.noSlot"));
  const opt = (via && found.options.find(o => o.via === via && (level == null || o.level === level))) ?? found.options[0];
  await spend(caster, found.item, opt);
  await asGM("travelSpell", { actorId: casterId, key, level: opt.level });
  return { casterId, key, level: opt.level };
}
