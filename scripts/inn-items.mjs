/**
 * Lo que se llevan de las posadas (1.77.0): botellas y barriles con sus medidas, tabaco, juegos, comida y recuerdos. Cada
 * objeto dice qué es y qué hace, y al usarlo hace lo mismo que en la mesa (`stay.mjs`). La marca es `innFare`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { expCard } from "./data/item-card.mjs";
import { fareText, innName, lineCost, loreOf } from "./stay.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (key, data) => loc(`Inn.${key}`, data);
/** Id fijo de la actividad (16 caracteres). */
export const USE_ID = "expInnFareUse001";

function useActivity(spends) {
  return { _id: USE_ID, type: "utility", name: "", sort: 0, activation: { type: "minute", value: 1, condition: "", override: false },
    consumption: { targets: spends ? [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }] : [], scaling: { allowed: false, max: "" }, spellSlot: true },
    duration: { units: "inst", concentration: false, override: false }, range: { units: "self", override: false },
    target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false }, roll: { formula: "", name: "", prompt: false, visible: false } };
}
const priceData = (cp) => (cp % 100 === 0 ? { value: cp / 100, denomination: "gp" } : cp % 10 === 0 ? { value: cp / 10, denomination: "sp" } : { value: cp, denomination: "cp" });

/** Los datos del objeto. `linked`: el que enlaza el diario, si hay uno; se le añade lo nuestro. */
export function innItemData(line, f, linked = null) {
  const { kind, uses, weight = 0 } = f.carry, key = f.pour ?? f.key, food = ["rations", "food"].includes(kind), spends = !!uses;
  const does = food || f.slot === "gear" || uses || f.slot === "game";
  const text = expCard({ pills: [{ text: T(`Kind.${kind}`), kind: "type" }], body: `<p>${esc(loreOf(f))}</p>`, rule: does ? esc(fareText(f, null, null, line.inn)) : "", source: esc(T("From", { inn: innName(line.inn) })) });
  const system = { quantity: 1, weight: { value: weight, units: "lb" }, price: priceData(lineCost(line)), rarity: "common", identified: true, description: { value: text } };
  const base = kind === "rations" ? { name: T("Fare.rations.Name"), type: "consumable", system: { ...system, identifier: "rations", type: { value: "food" }, properties: ["nutritious"] } }
    : kind === "food" ? { name: line.name, type: "consumable", system: { ...system, type: { value: "food" }, properties: ["nutritious"] } }
    : f.slot === "game" ? { name: line.name, type: "tool", system: { ...system, type: { value: "game", baseItem: ["dice", "card"].includes(kind) ? kind : "" }, activities: { [USE_ID]: useActivity(false) } } }
    : f.slot === "gear" ? { name: line.name, type: "loot", system }
    : { name: line.name, type: "consumable", system: { ...system, type: { value: "trinket" }, uses: { max: String(uses), spent: 0, autoDestroy: true, recovery: [] }, activities: { [USE_ID]: useActivity(spends) } } };
  const doc = { img: f.img, ...base, flags: { [MODULE_ID]: { innFare: key, inn: line.inn } } };
  if (!linked) return doc;
  const out = foundry.utils.deepClone(linked);
  delete out._id;
  out.flags = { ...(out.flags ?? {}), ...doc.flags };
  out.system = { ...(out.system ?? {}), quantity: 1, price: doc.system.price, description: { ...(out.system?.description ?? {}), value: text } };
  if (doc.system.activities) out.system.activities = { ...(out.system.activities ?? {}), ...doc.system.activities };
  return out;
}

/** Se lo guarda. Lo que ya llevaba igual y sin empezar se amontona. */
export async function giveInnItem(actor, line, f) {
  let linked = null;
  if (line.uuid) try { const doc = await fromUuid(line.uuid); if (doc?.documentName === "Item") linked = doc.toObject(); } catch { linked = null; }
  const data = innItemData(line, f, linked);
  const same = [...(actor.items ?? [])].find(i => i.name === data.name && i.type === data.type && i.flags?.[MODULE_ID]?.innFare === data.flags[MODULE_ID].innFare && !Number(i.system?.uses?.spent));
  if (same) return same.update({ "system.quantity": (Number(same.system?.quantity) || 0) + 1 });
  return actor.createEmbeddedDocuments("Item", [data]);
}
