/**
 * Tablas propias en el mundo (encuentros de jungla, alijos y botín de la picadora) y el reparto de los alijos.
 */
import { SALVE_PER_VIAL } from "./repellent.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { CACHE_TABLE, ENCOUNTER_TABLES, LOOT_EXTRA, TABLE_IDS, TABLES_VERSION } from "./data/tables.mjs";
import { potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { buildShelterGearItem, pickCacheGear } from "./data/shelter-gear.mjs";
import { card, postCard } from "./chat.mjs";
import { waitDice } from "./dice.mjs";
import { getSetting, isMeatgrinder, setSetting } from "./settings.mjs";
import { isAuthority } from "./socket.mjs";
import { log } from "./state.mjs";
import { changeReserve } from "./supplies.mjs";
import { getDay, members, party } from "./toa.mjs";
import { guideNumber, guideNumberParts } from "./guides.mjs";
import { currentZone } from "./zones.mjs";
import { hgActive } from "./camp.mjs";
import { giveHerb, herbsArriveUnknown, herbsOn, lootHerb } from "./herbs.mjs";

import { expDialog } from "./ui.mjs";
const APPB = "toaAppBRandomEnc";
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** UUID de una página del ap. B de ToA (por id conocido o buscando por nombre en inglés). */
function pageUuid(entry) {
  if (entry.page) return `JournalEntry.${APPB}.JournalEntryPage.${entry.page}`;
  if (!entry.find) return null;
  const re = new RegExp(entry.find, "i");
  const page = game.journal?.get(APPB)?.pages?.find?.(p => re.test(p.name));
  return page ? `JournalEntry.${APPB}.JournalEntryPage.${page.id}` : null;
}

function toResult(entry) {
  const uuid = entry.give ? null : pageUuid(entry);
  return {
    type: uuid ? "document" : "text", name: entry.name, description: entry.text, documentUuid: uuid ?? undefined,
    img: entry.cache || entry.give ? "icons/containers/chest/chest-reinforced-steel-brown.webp" : "icons/svg/d20-grey.svg",
    range: entry.range, weight: entry.range[1] - entry.range[0] + 1,
    flags: { [MODULE_ID]: { cache: !!entry.cache, give: entry.give ?? null } }
  };
}

async function tableFolder() {
  const found = game.folders?.find?.(f => f.type === "RollTable" && f.getFlag?.(MODULE_ID, "folder"));
  if (found) return found;
  return globalThis.Folder?.create ? Folder.create({ name: loc("Title"), type: "RollTable", flags: { [MODULE_ID]: { folder: true } } }) : null;
}

/** Crea o actualiza las tablas del módulo en el mundo. Devuelve sus UUID. */
export async function ensureTables({ force = false } = {}) {
  const cur = getSetting("tables");
  if (!isAuthority()) return cur;
  const keys = ["coastal", "jungle", "deep", "cache", "loot"];
  const alive = cur && keys.every(k => cur[k] && fromUuidSync(cur[k]));
  if (!force && alive && cur.version === TABLES_VERSION) return cur;
  for (const t of game.tables.filter(t => t.flags?.[MODULE_ID]?.table || Object.values(TABLE_IDS).includes(t.id))) await t.delete();
  const folder = await tableFolder();
  const make = (key, data, formula) => RollTable.create({
    _id: TABLE_IDS[key], name: data.name, description: data.description, formula, replacement: true, displayRoll: true, folder: folder?.id ?? null,
    img: "icons/environment/wilderness/tree-jungle-palm.webp",
    results: data.results.map(toResult), flags: { [MODULE_ID]: { table: key, version: TABLES_VERSION } }
  }, { keepId: true });
  const out = { version: TABLES_VERSION };
  for (const key of ["coastal", "jungle", "deep"]) out[key] = (await make(key, ENCOUNTER_TABLES[key], "1d100")).uuid;
  out.cache = (await make("cache", CACHE_TABLE, CACHE_TABLE.formula)).uuid;
  out.loot = (await make("loot", LOOT_EXTRA, LOOT_EXTRA.formula)).uuid;
  await setSetting("tables", out);
  return out;
}

/* -------------------------------------------- */
/*  Alijos                                      */
/* -------------------------------------------- */

async function rollPublic(formula) {
  const roll = await new Roll(String(formula)).evaluate();
  await waitDice(roll, { theme: "loot" });
  return roll.total;
}

async function entryFor(kind, total) {
  const uuid = getSetting("tables")?.[kind];
  const table = uuid ? await fromUuid(uuid) : null;
  const res = table?.getResultsForRoll?.(total)?.[0];
  if (res) return { name: res.name || res.text, text: res.description ?? "", give: res.flags?.[MODULE_ID]?.give ?? [] };
  const data = (kind === "cache" ? CACHE_TABLE : LOOT_EXTRA).results.find(r => total >= r.range[0] && total <= r.range[1]);
  return data ? { name: data.name, text: data.text, give: data.give } : null;
}

/**
 * Tira un alijo. Con la picadora: dos tiradas, la mejor, y el botín extra.
 * @returns {Promise<{total: number, rolls: number[], entry: object, extra: {total: number, entry: object}|null}>}
 */
export async function rollCache({ meatgrinder = isMeatgrinder() } = {}) {
  const n = meatgrinder ? 2 : 1;
  const rolls = [];
  for (let i = 0; i < n; i++) rolls.push(await rollPublic(CACHE_TABLE.formula));
  const total = Math.max(...rolls);
  const entry = await entryFor("cache", total);
  let extra = null;
  if (meatgrinder) { const t = await rollPublic(LOOT_EXTRA.formula); extra = { total: t, entry: await entryFor("loot", t) }; }
  return { total, rolls, entry, extra };
}

async function packItem(packId, test) {
  const pack = game.packs?.get(packId);
  if (!pack) return null;
  if (typeof test === "string") {
    const idx = (await pack.getIndex?.())?.find?.(i => i.name === test) ?? pack.index?.find?.(i => i.name === test);
    return idx ? (await pack.getDocument(idx._id))?.toObject() : null;
  }
  const docs = await pack.getDocuments();
  return docs.find(test)?.toObject() ?? null;
}

/** Remedio de la selva de un alijo: el que diga la tabla o uno al azar. */
export function pickRemedy(g, rand = Math.random) {
  if (REMEDIES[g?.key]) return g.key;
  const keys = Object.keys(REMEDIES);
  return keys[Math.min(keys.length - 1, Math.floor(rand() * keys.length))];
}

async function itemData(g, qty) {
  // Equipo de viaje: una pieza al azar de las que valen eso, con la cantidad con que se vende.
  if (g.source === "gear") { const { _id, ...piece } = buildShelterGearItem(pickCacheGear(g.tier)); return piece; }
  let data = null;
  if (g.source === "remedy") {
    const key = pickRemedy(g);
    data = (await packItem(`${MODULE_ID}.objetos`, d => d.flags?.[MODULE_ID]?.remedy === key)) ?? remedyItemData(key, qty);
  }
  if (g.source === "srd") data = await packItem("dnd5e.items", g.name);
  else if (g.source === "toa") data = await packItem("dnd-tomb-annihilation.items", g.name);
  else if (g.source === "hg") data = await packItem("heridas-graves.objetos", d => d.flags?.["heridas-graves"]?.item === g.key);
  else if (g.source === "chult") data = (await packItem(`${MODULE_ID}.objetos`, d => d.flags?.[MODULE_ID]?.potion === g.key)) ?? potionItemData(g.key, qty);
  data ??= { name: g.label ?? g.name, type: "loot", img: "icons/containers/bags/pack-leather-white-tan.webp",
    system: { price: { value: g.price ?? 0, denomination: "gp" } } };
  delete data._id;
  foundry.utils.setProperty(data, "system.quantity", qty);
  return data;
}

/**
 * Reparte un alijo: comida, agua, repelente y recolectores a la reserva; objetos y monedas al personaje.
 * @returns {Promise<{reserve: object, items: {name: string, qty: number}[], coins: number, skipped: string[]}>}
 */
export async function distributeCache(c, { toActorId } = {}) {
  const actor = game.actors.get(toActorId) ?? members()[0];
  const gives = [...(c.entry?.give ?? []), ...(c.extra?.entry?.give ?? [])];
  const out = { reserve: {}, items: [], coins: 0, skipped: [] };
  for (const g of gives) {
    if (g.kind === "reserve") {
      // El repelente de los alijos son frascos de ungüento: 20 aplicaciones cada uno.
      for (const k of ["food", "water", "raw", "repellent", "catchers"]) if (g[k] != null) out.reserve[k] = (out.reserve[k] ?? 0) + await rollPublic(g[k]) * (k === "repellent" ? SALVE_PER_VIAL : 1);
    } else if (g.kind === "coins") {
      out.coins += (await rollPublic(g.gp)) * (g.mult ?? 1);
    } else if (g.kind === "item") {
      const label = g.label ?? g.name;
      if (g.source === "hg" && !hgActive()) { out.skipped.push(label); continue; }
      if (g.source === "hamund" && !herbsOn()) { out.skipped.push(label); continue; }
      const qty = await rollPublic(g.qty ?? 1);
      if (!actor) { out.skipped.push(label); continue; }
      if (g.source === "hamund") {
        const herb = lootHerb(g.rarity ?? "common");
        if (herb) {
          await giveHerb("hamund", actor, herb.id, qty);
          out.items.push({ name: herbsArriveUnknown() ? loc("Herbs.Unid") : herb.name, qty });
        } else out.skipped.push(label);
        continue;
      }
      const data = await itemData(g, qty);
      await actor.createEmbeddedDocuments("Item", [data]);
      // Los remedios y el equipo al azar se anuncian por su nombre («Corteza amarga»), no por la etiqueta genérica.
      out.items.push({ name: ["remedy", "gear"].includes(g.source) ? data.name : label, qty: g.source === "gear" ? data.system.quantity : qty });
    }
  }
  if (Object.keys(out.reserve).length) await changeReserve(out.reserve);
  if (out.coins && actor) await actor.update({ "system.currency.gp": (Number(actor.system?.currency?.gp) || 0) + out.coins });
  await log("cache", loc("Log.cache", { name: c.entry?.name ?? "—", to: actor?.name ?? "—" }));
  return out;
}

/** Elige quién se queda los objetos del alijo. */
async function chooseRecipient(defaultId) {
  const list = members();
  if (list.length <= 1) return list[0]?.id ?? null;
  const options = list.map(a => `<option value="${a.id}"${a.id === defaultId ? " selected" : ""}>${esc(a.name)}</option>`).join("");
  const res = await expDialog("wait", {
    title: loc("Cache.WhoTitle"), icon: "fa-solid fa-box-open", rejectClose: false,
    lead: loc("Cache.Who"), content: `<select name="actor">${options}</select>`,
    buttons: [{ action: "ok", label: loc("Cache.Give"), default: true, callback: (ev, b) => b.form.elements.actor.value }]
  });
  return list.some(a => a.id === res) ? res : (defaultId ?? list[0]?.id);
}

/** Abre un alijo: tira, elige a quién, reparte y lo cuenta en el chat. */
export async function openCache({ finderId = null } = {}) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const c = await rollCache();
  const to = await chooseRecipient(finderId);
  const out = await distributeCache(c, { toActorId: to });
  const lines = [
    ...Object.entries(out.reserve).map(([k, v]) => `${loc(`Reserve.${k}`)}: +${v}`),
    ...out.items.map(i => `${i.qty > 1 ? `${i.qty} × ` : ""}${i.name}`),
    ...(out.coins ? [loc("Cache.Coins", { n: out.coins })] : []),
    ...out.skipped.map(x => loc("Cache.Skipped", { name: x }))
  ];
  const rows = [{ label: loc("Cache.Roll"), value: c.rolls.length > 1 ? `${c.total} (${c.rolls.join(", ")})` : String(c.total) }];
  if (c.extra) rows.push({ label: loc("Cache.Extra"), value: `${c.extra.total}: ${c.extra.entry?.name ?? "—"}` });
  rows.push({ label: loc("Cache.To"), value: game.actors.get(to)?.name ?? "—" });
  const html = card({ icon: "fa-solid fa-box-open", kind: "cacheResult", title: c.entry?.name ?? loc("Cache.Title"), subtitle: c.entry?.text ?? "", rows,
    body: `<ul class="exp-list">${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>` });
  const msg = await postCard(html, { flags: { kind: "cacheResult" } });
  announceOpened(c, { to, finderId, messageId: msg?.id ?? null });
  return { ...c, ...out, to };
}

/** Frascos del mercado negro que el guía saca de cada alijo. */
const stashNow = () => { try { return guideNumber("stash"); } catch { return 0; } };
/**
 * Aviso para otros módulos (p. ej. Armas y Armaduras Ampliadas añade hallazgos de su arsenal). Corre en el cliente del
 * DM que abrió el alijo, después de publicar la tarjeta del resultado:
 * `Hooks.on("expedicion-chult.cacheOpened", (data) => …)`.
 */
function announceOpened(c, { to, finderId, messageId }) {
  let z = null;
  try { z = currentZone(); } catch { z = null; }
  const terrain = z?.terrain ?? null;
  const data = {
    name: c.entry?.name ?? "", text: c.entry?.text ?? "",
    total: c.total, rolls: [...(c.rolls ?? [])],
    extra: c.extra ? { total: c.extra.total, name: c.extra.entry?.name ?? "" } : null,
    meatgrinder: !!c.extra,
    recipientId: to ?? null, finderId: finderId || null,
    zone: z?.zone ?? null, terrain, terrainLabel: terrain && game.i18n?.has?.(`EXP.Zone.${terrain}`) ? loc(`Zone.${terrain}`) : "",
    day: getDay(), messageId,
    // Lo que Trece saca del mercado negro en cada alijo (lo reparte Armería y Botica).
    stash: stashNow()
  };
  try { Hooks.callAll(`${MODULE_ID}.cacheOpened`, data); }
  catch (err) { console.error(`${MODULE_ID} | aviso de alijo`, err); }
  return data;
}

/** Sin Armería y Botica (o con una versión que no sabe) no hay frascos que dar: Trece los vende y el dinero va al fondo. */
const STASH_GP = 25;
export async function sellStash({ stash = 0 } = {}) {
  const fund = party();
  if (!stash || !game.user.isGM || typeof globalThis.ArmasAmpliadas?.contraband === "function" || !fund?.update) return 0;
  const gp = STASH_GP * stash;
  await fund.update({ "system.currency.gp": (Number(fund.system?.currency?.gp) || 0) + gp });
  const text = loc("Guides.StashSold", { gp });
  await log("guide", text);
  await postCard(card({ icon: "fa-solid fa-flask", kind: "guide", tone: "good", title: guideNumberParts("stash")[0]?.label ?? "", body: `<p>${esc(text)}</p>` }), { flags: { kind: "guide" } });
  return gp;
}

/** Aviso al DM de que alguien encontró un alijo. */
async function announceCache(finderId, result = null) {
  const isDouble = !!result?.bonusCache;
  const html = card({ icon: "fa-solid fa-box-open", kind: "cache", title: loc("Cache.Found") + (isDouble ? " ×2" : ""), subtitle: game.actors.get(finderId)?.name ?? "",
    body: `<p>${esc(loc("Cache.FoundHint"))}${isDouble ? ` <strong>(${esc(loc("ActCard.CacheDouble"))})</strong>` : ""}</p>`,
    buttons: [{ action: "exp-open-cache", label: isDouble ? `${loc("Cache.Open")} ×2` : loc("Cache.Open"), icon: "fa-solid fa-box-open", gmOnly: true, data: { actor: finderId ?? "", count: isDouble ? "2" : "1" } }] });
  return postCard(html, { gmOnly: true, flags: { kind: "cache" } });
}

export function initTables() {
  Hooks.on(`${MODULE_ID}.cacheOpened`, (data) => { sellStash(data).catch(err => console.warn(`${MODULE_ID} | mercado negro`, err)); });
  Hooks.on(`${MODULE_ID}.campCache`, (actorId, result) => announceCache(actorId, result));
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action === "exp-open-cache" && game.user.isGM) {
      const count = Math.max(1, Number(button.dataset.count) || 1);
      for (let i = 0; i < count; i++) {
        await openCache({ finderId: button.dataset.actor || null });
      }
    } else if (action === "exp-aa-loot" && game.user.isGM) {
      const aa = globalThis.ArmasAmpliadas;
      if (typeof aa?.openLoot === "function") {
        aa.openLoot();
        ui.notifications?.info?.(loc("Enc.AALootOpened"));
      } else {
        ui.notifications?.warn?.(loc("Enc.AALootMissing"));
      }
    }
  });
}
