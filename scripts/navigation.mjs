/**
 * Orientación, hexágonos del día y movimiento del grupo con la brújula.
 */
import { loc } from "./constants.mjs";
import { computeDC } from "./dcs.mjs";
import { rollD20Formula, secretRoll } from "./dice.mjs";
import { flashAPI, managedMessage, messageMode } from "./compat.mjs";
import { getRules, isMeatgrinder } from "./settings.mjs";
import { hexData, hexKey, moveTokenTo, neighbor, partyOffset, setTravelFlags } from "./toa.mjs";
import { zoneOfHex } from "./zones.mjs";

/** Claves de la brújula en el orden del 1d6: N, NE, SE, S, SO, NO. */
export const DIRECTIONS = Object.freeze(["N", "NE", "SE", "S", "SW", "NW"]);
export const dirLabel = (i) => loc(`Dir.${DIRECTIONS[i]}`);

/** Lo más que se espera a que vuelva la tirada del jugador (con otros módulos que preguntan, puede no volver). */
export const NAV_TIMEOUT = 90000;

const MODE_ADV = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0);
const diceBonus = (f) => (typeof f === "string" && /\dd\d/i.test(f) ? f.trim().replace(/^\+/, "") : null);

/**
 * Tirada secreta de una habilidad, sin pasar por la tirada de dnd5e (ni por los avisos de otros módulos ni por el
 * chat): d20 con ventaja o desventaja + el total de la habilidad + los bonos con dados de la hoja.
 * Desventaja también si la hoja tiene desventaja en pruebas (cansancio con las reglas de 2014, envenenado…)
 * o el mal de los temblores.
 */
export async function secretSkillRoll(actor, skill, { advantage = false, disadvantage = false, theme = "jungle" } = {}) {
  const sk = actor?.system?.skills?.[skill] ?? {};
  const sheetMode = MODE_ADV(Number(sk.roll?.mode) || 0);
  const sheetDis = (typeof actor?.hasConditionEffect === "function" && actor.hasConditionEffect("abilityCheckDisadvantage"))
    || !!actor?.effects?.find?.(e => e.flags?.["expedicion-chult"]?.disease === "shivering" && !e.disabled);
  // Ventajas y desventajas que Midi-QOL guarda en la hoja (sus efectos se aplican al tirar con dnd5e).
  const midi = (kind) => ["skill." + skill, "skill.all", "ability.check.wis", "ability.check.all", "all"]
    .some(path => !!foundry.utils.getProperty(actor?.flags?.["midi-qol"]?.[kind] ?? {}, path));
  // Como en las reglas: con alguna ventaja y alguna desventaja, ninguna de las dos.
  const hasAdv = advantage || sheetMode > 0 || midi("advantage"), hasDis = disadvantage || sheetMode < 0 || sheetDis || midi("disadvantage");
  const adv = hasAdv && !hasDis, dis = hasDis && !hasAdv;
  const parts = [rollD20Formula({ advantage: adv, disadvantage: dis }), String(Number(sk.total) || 0)];
  for (const f of [sk.roll?.bonus, actor?.system?.rolls?.ability?.check?.bonus, actor?.system?.rolls?.ability?.skill?.bonus]) {
    const b = diceBonus(f); if (b) parts.push(b);
  }
  const roll = await secretRoll(parts.join(" + "), { theme, data: actor?.getRollData?.() ?? {} });
  return { roll, total: roll.total, advantage: adv, disadvantage: dis };
}

/**
 * Prueba de Sabiduría (Supervivencia) del orientador. Marca o quita «perdidos» en ToA.
 * Secreta (por defecto): la tira el DM sin mensaje. Del jugador: tirada normal de dnd5e, a la vista.
 * @returns {Promise<{dc: number|null, total: number|null, success: boolean, roll: Roll|null, disadvantage: boolean, parts: object[]}>}
 */
export async function rollNavigation({ navigator, zone, pace = "normal", weather = {}, cartographer = false, secret = true, timeout = NAV_TIMEOUT, help = null, explorerPotion = null, revisitAdv = false }) {
  const info = computeDC("nav", { zone, pace, weather, cartographer, rules: getRules(), meatgrinder: isMeatgrinder() });
  if (info && revisitAdv) info.advantage = true;
  if (info && explorerPotion?.noDis) info.disadvantage = false;
  if (!info) return { dc: null, total: null, success: true, roll: null, disadvantage: false, parts: [] };
  if (!navigator) throw new Error(loc("Errors.noNavigator"));
  let roll, total, disadvantage = !!info.disadvantage;
  if (secret) {
    const r = await secretSkillRoll(navigator, "sur", { advantage: !!info.advantage, disadvantage: !!info.disadvantage });
    ({ roll, total } = r); disadvantage = r.disadvantage;
  } else {
    const api = flashAPI();
    if (api?.requestRoll) {
      const groupRollId = foundry.utils.randomID();
      let timer, hookId;
      try {
        const res = await new Promise((resolve, reject) => {
          timer = setTimeout(() => reject(new Error(loc("Errors.navTimeout"))), timeout);
          hookId = Hooks.on("flash-rolls-5e.rollComplete", (data) => {
            if (data?.groupRollId === groupRollId && data?.actorId === navigator.id) resolve(data);
          });
          Promise.resolve(api.requestRoll({
            requestType: "skill",
            rollKey: "sur",
            actorIds: [navigator.id],
            dc: info.dc,
            advantage: info.advantage || undefined,
            disadvantage: info.disadvantage || undefined,
            groupRollId,
            sendAsRequest: true
          })).catch(reject);
        });
        roll = res?.roll ?? null;
        total = Number(res?.total) || 0;
      } finally {
        clearTimeout(timer);
        if (hookId != null) Hooks.off("flash-rolls-5e.rollComplete", hookId);
      }
    } else {
      const flavor = loc("Nav.Flavor", { dc: info.dc });
      let timer;
      const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(loc("Errors.navTimeout"))), timeout); });
      try {
        const rolls = await Promise.race([navigator.rollSkill(
          { skill: "sur", target: info.dc, advantage: info.advantage || undefined, disadvantage: info.disadvantage || undefined },
          { configure: true },
          managedMessage({ rollMode: messageMode("public"), data: { flavor } })
        ), late]);
        roll = rolls?.[0] ?? null;
      } finally { clearTimeout(timer); }
      total = roll?.total ?? 0;
    }
  }
  // Quien ayuda al orientador suma su dado (a la vista si la orientación es a la vista).
  let helped = null;
  if (help?.formula) {
    const h = (await secretRoll(help.formula, { theme: "jungle", public: !secret })).total;
    total += h;
    helped = { name: help.actor?.name ?? "—", formula: help.formula, total: h };
  }
  let potionBonus = null;
  if (explorerPotion?.die) {
    const p = (await secretRoll(explorerPotion.die, { theme: "jungle", public: !secret })).total;
    total += p;
    potionBonus = { key: explorerPotion.key, formula: explorerPotion.die, total: p };
  }
  const success = total >= info.dc;
  await setTravelFlags({ lost: !success });
  return { dc: info.dc, total, success, roll, disadvantage, parts: info.parts, help: helped, potion: potionBonus };
}

/**
 * Hexágonos que puede avanzar el grupo hoy.
 * Normal: 1 a pie, 2 en canoa por río o lago, 1 en canoa por pantano. Rápido: +1 con 3–4 en 1d4. Lento: −1 con 1–2 en 1d4.
 */
export async function distanceToday({ pace = "normal", means = "foot", zone }) {
  const canoe = means === "canoe";
  let hexes = canoe && (zone === "river" || zone === "lake") ? 2 : 1;
  let roll = null;
  if (pace === "fast" || pace === "slow") {
    roll = (await secretRoll("1d4", { theme: "jungle" })).total;
    if (pace === "fast" && roll >= 3) hexes += 1;
    if (pace === "slow" && roll <= 2) hexes -= 1;
  }
  hexes = Math.max(canoe ? 1 : 0, hexes);
  return { hexes, roll };
}

/**
 * Mueve el grupo un hexágono. Si están perdidos, un 1d6 secreto decide la dirección real.
 * @returns {Promise<{intended: number, actual: number, from: object, to: object|null, key: string|null, zone: string|null, roll: number|null, blocked: null|"ocean"|"notWater"|"noParty"}>}
 */
export async function stepParty(dir, { lost = false, means = "foot" } = {}) {
  const from = partyOffset();
  if (!from) return { intended: dir, actual: dir, from: null, to: null, key: null, zone: null, roll: null, blocked: "noParty" };
  let actual = dir, roll = null;
  if (lost) { roll = (await secretRoll("1d6", { theme: "jungle" })).total; actual = Math.min(6, Math.max(1, roll)) - 1; }
  const to = neighbor(from, actual);
  const key = hexKey(to), { terrain } = hexData(key);
  const out = { intended: dir, actual, from, to, key, zone: zoneOfHex(key), roll, blocked: null };
  if (terrain === "ocean") return { ...out, blocked: "ocean" };
  if (means === "canoe" && !["river", "lake", "swamp"].includes(terrain)) return { ...out, blocked: "notWater" };
  await moveTokenTo(to);
  return out;
}
