/**
 * Motor de herbolaria de Hamund's Herbalism Handbook integrado en Expedición por Chult:
 * forrajeo por bioma, recolección dirigida (Picking CD 25), uso, toxicidad opcional,
 * elaboración de tinturas y reparto en alijos/botín.
 */
import { card, postCard } from "./chat.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { aeChange, giveShared, sharedHerbalism } from "./compat.mjs";
import { HAMUND_HERBS, HAMUND_TABLES, HERBS_BY_ID, HERB_BIOMES, herbItemData, zoneToHerbBiomes } from "./data/hamund-herbs.mjs";
import { buildHerbEffectData } from "./data/hamund-effects.mjs";
import { HAMUND_DESCRIPTIONS } from "./data/hamund-descriptions.mjs";
import { HERBAL_MEDICINE_ITEMS, HM_BY_ID, hmCoreExtraDocs, hmItemData } from "./data/herbal-medicine.mjs";
import { getRules, isHamundMeatgrinder } from "./settings.mjs";
import { currentZone } from "./zones.mjs";
import { rollMode } from "./roll-modes.mjs";

export const hamundActive = (rules = null) => { try { return (rules ?? getRules())?.extras?.hamundHerbs !== false; } catch { return true; } };

/** Evalúa una fórmula sencilla de dados (`1d4`, `1d8+4`, `2d6`, `4`) sin depender de Foundry. */
export function evalDiceFormula(formula, { max = false, rand = Math.random } = {}) {
  if (formula == null) return 1;
  if (typeof formula === "number") return Math.max(1, Math.floor(formula));
  const m = String(formula).trim().match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (!m) return Math.max(1, Number(formula) || 1);
  const count = Number(m[1]), sides = Number(m[2]), mod = m[3] ? (m[3] === "-" ? -Number(m[4]) : Number(m[4])) : 0;
  let total = 0;
  for (let i = 0; i < count; i++) total += max ? sides : (Math.floor(rand() * sides) + 1);
  return Math.max(1, total + mod);
}

/** Tira una hierba común o rara del bioma indicado (mantiene 2d8 clásico en tablas de 15 raras y reparto uniforme en tablas ampliadas). */
export function rollBiomeHerb(biome = "forest", rarity = "common", rand = Math.random) {
  // Con el Herbolario de Armería y Botica, su tabla: trae también la flora de Amethyst Dragon.
  const shared = sharedHerbalism()?.hamund?.rollBiomeHerb;
  if (typeof shared === "function") return shared(biome, rarity, rand);
  const b = HAMUND_TABLES[biome] ? biome : "forest";
  const table = HAMUND_TABLES[b];
  if (rarity === "rare") {
    const list = table.rare;
    const idx = list.length === 15
      ? Math.max(0, Math.min(14, (Math.floor(rand() * 8) + 1) + (Math.floor(rand() * 8) + 1) - 2))
      : Math.floor(rand() * list.length);
    return HERBS_BY_ID[list[idx]] ?? null;
  }
  const list = table.common;
  const idx = Math.floor(rand() * list.length);
  return HERBS_BY_ID[list[idx]] ?? null;
}

/**
 * Tabla de forrajeo de Hamund (cap. 2):
 *  - 16–20: 1 hierba común del bioma
 *  - 21+:   1 hierba común + 1 hierba rara del bioma
 */
export function herbsFromForage(total, biome = "forest", rand = Math.random) {
  if (total < 16) return [];
  const out = [rollBiomeHerb(biome, "common", rand)].filter(Boolean);
  if (total >= 21) {
    const rare = rollBiomeHerb(biome, "rare", rand);
    if (rare) out.push(rare);
  }
  return out;
}

/** Elige una hierba aleatoria para un alijo o botín según la zona actual (o Chult por defecto). */
export function pickHerbForLoot({ zone = currentZone()?.zone ?? "jungle", rarity = "common", rand = Math.random } = {}) {
  const biomes = zoneToHerbBiomes(zone);
  const biome = biomes[Math.floor(rand() * biomes.length)] ?? "forest";
  return rollBiomeHerb(biome, rarity, rand);
}

// Solo dotes, rasgos y trasfondos: unos «Útiles de herbolario» en la mochila no son un rasgo.
const hasFeature = (actor, re) => (actor?.items ?? []).some(i => (["feat", "background"].includes(i.type) && re.test(i.name ?? "")) || re.test(i.flags?.[MODULE_ID]?.hamundExtra ?? ""));
export const hasRipePickings = (actor) => hasFeature(actor, /ripe ?pickings|recolección madura|herbolario|herbalist/i);
export const hasNaturesBounty = (actor) => hasFeature(actor, /nature'?s bounty|generosidad de la naturaleza|naturesBounty/i);
export const hasTinctureMaster = (actor) => hasFeature(actor, /tincture master|maestría en tinturas|tinctureMaster/i);

/** Entrega una hierba de Hamund a un actor, evaluando cargas iniciales y dotes/rasgos. */
export async function giveHamundHerb(actor, herbId, qty = 1, { rand = Math.random, identified = true } = {}) {
  if (!actor || !herbId) return [];
  const shared = await giveShared("hamund", actor, herbId, qty, identified);
  if (shared !== undefined) return shared;
  const spec = HERBS_BY_ID[herbId];
  if (!spec) return [];
  const maxCharges = hasRipePickings(actor);
  const charges = spec.charges ? evalDiceFormula(spec.charges, { max: maxCharges, rand }) : 1;
  let totalQty = qty;
  // Dote Generosidad de la naturaleza: con 20 en 1d20 gana 1 copia extra.
  if (hasNaturesBounty(actor) && Math.floor(rand() * 20) + 1 === 20) totalQty += 1;

  if (!spec.charges) {
    const existing = (actor.items ?? []).find(i => i.flags?.[MODULE_ID]?.hamundHerb === herbId && !i.flags?.[MODULE_ID]?.tincture && Boolean(i.system?.identified ?? true) === Boolean(identified));
    if (existing) {
      await existing.update({ "system.quantity": Number(existing.system?.quantity ?? 1) + totalQty });
      return [existing];
    }
  }
  const data = herbItemData(herbId, totalQty, { charges, identified });
  if (!data) return [];
  const created = await actor.createEmbeddedDocuments("Item", [data]);
  return created;
}

/** Elimina cualquier ActiveEffect previo de hierbas de Hamund en el actor. */
export async function clearHerbActiveEffects(actor) {
  if (!actor?.effects) return;
  const ids = [];
  for (const e of actor.effects) {
    if (e.flags?.[MODULE_ID]?.hamundEffect && e.id) ids.push(e.id);
  }
  if (ids.length && actor.deleteEmbeddedDocuments) {
    await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

/** Aplica el ActiveEffect de una hierba de Hamund (reemplazando el anterior). */
export async function applyHerbActiveEffect(actor, spec) {
  await clearHerbActiveEffects(actor);
  const ef = buildHerbEffectData(actor, spec);
  if (ef && actor?.createEmbeddedDocuments) {
    await actor.createEmbeddedDocuments("ActiveEffect", [ef]);
    return true;
  }
  return false;
}


/** Limpia la hierba activa y su ActiveEffect en el actor. */
export async function clearActiveHerb(actor) {
  if (!actor) return;
  await clearHerbActiveEffects(actor);
  await actor.unsetFlag(MODULE_ID, "hamundActive");
}

/**
 * Procesa el uso de una hierba de Hamund cuando se activa directamente desde la hoja del personaje
 * (dnd5e.postUseActivity ya consumió el uso; aquí se aplica toxicidad y ActiveEffect).
 */
async function _rollConSave(actor, dc, rollConSave = null) {
  if (typeof rollConSave === "function") return await rollConSave(actor, dc);
  if (actor?.rollSavingThrow) {
    const rolls = await actor.rollSavingThrow({ ability: "con", targetValue: dc }, { configure: true });
    return rolls?.[0]?.total ?? 0;
  }
  return Math.floor(Math.random() * 20) + 1;
}

function _actorHitDiceCount(actor) {
  const lv = Number(actor?.system?.details?.level ?? 0);
  if (lv > 0) return lv;
  const hd = (actor?.items ?? []).filter(i => i.type === "class").reduce((s, c) => s + Number(c.system?.levels ?? 0), 0);
  return Math.max(1, hd || 1);
}

async function _applyHmSideEffects(actor, spec, { rollConSave = null } = {}) {
  const out = { addicted: false, hmPoisoned: false };
  if (!actor || !spec) return out;
  if (spec.id === "hmFlayleaf" || spec.id === "hmPoppyTears") {
    const dc = (spec.id === "hmPoppyTears" ? 17 : 11) + (isHamundMeatgrinder() ? 2 : 0);
    const total = await _rollConSave(actor, dc, rollConSave);
    if (total < dc) {
      out.addicted = true;
      const already = (actor.effects ?? []).some(e => !e.disabled && e.flags?.[MODULE_ID]?.hmAddiction?.id === spec.id);
      if (!already && actor.createEmbeddedDocuments) {
        const isV14 = (Number(globalThis.game?.release?.generation) || 14) >= 14;
        const hd = _actorHitDiceCount(actor);
        const changes = [aeChange("system.attributes.hp.tempmax", "add", String(-hd))];
        if (spec.id === "hmPoppyTears") {
          changes.push(
            ...rollMode("attack:mwak", "dis"),
            ...rollMode("check:str", "dis")
          );
        }
        await actor.createEmbeddedDocuments("ActiveEffect", [{
          name: `Adicción: ${spec.name}`,
          ...(isV14 ? { type: "base" } : {}),
          img: spec.img,
          origin: actor.uuid ?? null,
          disabled: false,
          changes,
          flags: {
            [MODULE_ID]: {
              hmAddiction: { id: spec.id, name: spec.name, dc, successes: 0, needed: spec.id === "hmPoppyTears" ? 2 : 1 },
              roll: spec.id === "hmPoppyTears" ? { dis: ["check:str", "attack:str"] } : null
            }
          }
        }]);
      }
    }
  } else if (spec.id === "hmTrollStyptic" || spec.id === "hmHobgoblinDraught") {
    const dc = 15 + (isHamundMeatgrinder() ? 2 : 0);
    const total = await _rollConSave(actor, dc, rollConSave);
    if (total < dc) {
      out.hmPoisoned = true;
      if (actor.setFlag) await actor.setFlag(MODULE_ID, "hamundPoisonBaseDC", 15);
      if (actor.toggleStatusEffect) await actor.toggleStatusEffect("poisoned", { active: true });
    }
  }
  return out;
}

export async function handleEffectEnded(actor, effect) {
  if (!actor) return 0;
  if (effect?.flags?.[MODULE_ID]?.hmLuckyCatOnEnd) {
    const roll = Math.floor(Math.random() * 6) + 1;
    if (roll <= 3) {
      if (actor.setFlag) await actor.setFlag(MODULE_ID, "hamundPoisonBaseDC", 12);
      if (actor.toggleStatusEffect) await actor.toggleStatusEffect("poisoned", { active: true });
    }
  }
  const n = Number(effect?.flags?.[MODULE_ID]?.hmExhaustOnEnd ?? 0);
  if (!n || !actor.update) return 0;
  const cur = Number(actor.system?.attributes?.exhaustion ?? 0);
  const next = Math.min(6, Math.max(0, cur + n));
  if (next !== cur) await actor.update({ "system.attributes.exhaustion": next });
  return next;
}

/** Tablas de efectos aleatorios para hierbas con tirada adicional al usarlas. */
export const RANDOM_TABLE_HERBS = Object.freeze({
  blightedPollen: {
    die: "1d6",
    title: "Reacción alérgica grave (10 min, si falla salv. CON CD 16)",
    results: [
      { text: "Cegada", status: "blinded" },
      { text: "Ensordecida", status: "deafened" },
      { text: "Aturdida por vértigo", status: "stunned" },
      { text: "Paralizada por choque anafiláctico", status: "paralyzed" },
      { text: "Ataques contra ella tienen ventaja (tos y estornudos)", status: null },
      { text: "Velocidad reducida a 0", status: null }
    ],
    footer: "Además queda Envenenada y puede repetir la salvación de CON CD 16 al final de cada turno."
  },
  tailorsGamble: {
    die: "1d8",
    title: "Color del tinte permanente",
    results: [
      { text: "Rojo", status: null },
      { text: "Naranja", status: null },
      { text: "Amarillo", status: null },
      { text: "Verde", status: null },
      { text: "Azul", status: null },
      { text: "Índigo", status: null },
      { text: "Violeta", status: null },
      { text: "Blanco", status: null }
    ],
    footer: ""
  },
  sillypad: {
    die: "1d6",
    title: "Transformación cómica (4 horas o Restablecimiento menor)",
    results: [
      { text: "Nariz grande, redonda y roja", status: null },
      { text: "Mata de pelo rizado verde brillante", status: null },
      { text: "Voz muy aguda", status: null },
      { text: "Tus pies chirrían al caminar (salvo en sigilo)", status: null },
      { text: "Rostro blanco pálido", status: null },
      { text: "Euforia y risa inoportuna", status: null }
    ],
    footer: ""
  },
  faeRingMushroom: {
    die: "1d4",
    title: "Bendición del círculo feérico (si supera Naturaleza CD 14)",
    results: [
      { text: "Cura una maldición o enfermedad", status: null },
      { text: "Aparece una poción de curación", status: null },
      { text: "Puede lanzar Remendar una vez", status: null },
      { text: "+1 a pruebas y salvaciones de Sabiduría hasta el descanso largo", status: null }
    ],
    footer: ""
  }
});

/** Tira la tabla aleatoria asociada a una hierba (p. ej. Polen marchito 1d6) y publica tarjeta en el chat. */
export async function rollHerbRandomEffect(herbId, { actor = null, postChat = true, rollFn = null } = {}) {
  const table = RANDOM_TABLE_HERBS[herbId];
  if (!table) return null;
  const sides = table.results.length;
  let value;
  if (typeof rollFn === "function") {
    value = Number(await rollFn(table.die));
  } else if (globalThis.Roll) {
    const r = await new globalThis.Roll(table.die).evaluate();
    value = Number(r.total);
  } else {
    value = Math.floor(Math.random() * sides) + 1;
  }
  const idx = Math.max(0, Math.min(sides - 1, value - 1));
  const picked = table.results[idx];
  const spec = HERBS_BY_ID[herbId];
  const out = { herbId, name: spec?.name ?? herbId, die: table.die, value: idx + 1, text: picked.text, status: picked.status };

  if (postChat && globalThis.ChatMessage?.create) {
    const footer = table.footer ? `<p class="exp-hint">${table.footer}</p>` : "";
    const statusHint = picked.status ? ` <small class="exp-muted">(${loc("HamundUI.Status", { s: `<code>${picked.status}</code>` })})</small>` : "";
    await globalThis.ChatMessage.create({
      speaker: actor ? globalThis.ChatMessage.getSpeaker?.({ actor }) : undefined,
      content: card({ icon: "fa-solid fa-seedling", kind: "hamund-table", title: out.name, subtitle: table.title,
        body: `<p><strong>${table.die} → ${out.value}:</strong> ${out.text}${statusHint}</p>${footer}` })
    });
  }
  return out;
}

export async function handleSheetHerbUse(actor, item, { rollConSave = null } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const f = item.flags?.[MODULE_ID] ?? {};
  if (f.herbalMed) {
    const hmSpec = HM_BY_ID[f.herbalMed];
    if (!hmSpec) return { ok: false, reason: "notHerb" };
    return await _processHerbalMedUse(actor, hmSpec, { rollConSave });
  }
  const spec = HERBS_BY_ID[f.hamundHerb];
  if (!spec) return { ok: false, reason: "notHerb" };

  const rules = getRules();
  const active = actor.getFlag(MODULE_ID, "hamundActive") ?? null;
  const usedCount = Number(actor.getFlag(MODULE_ID, "hamundHerbsUsed") ?? 0) + 1;
  const useToxicity = !!rules?.extras?.hamundToxicity && !!active;

  let poisoned = false;
  let saveTotal = null;
  let dc = null;
  if (useToxicity) {
    dc = toxicityDC(usedCount);
    if (typeof rollConSave === "function") {
      saveTotal = await rollConSave(actor, dc);
    } else if (actor.rollSavingThrow) {
      const rolls = await actor.rollSavingThrow({ ability: "con", targetValue: dc }, { configure: true });
      saveTotal = rolls?.[0]?.total ?? 0;
    } else {
      saveTotal = Math.floor(Math.random() * 20) + 1;
    }
    if (saveTotal < dc) poisoned = true;
  }

  await actor.setFlag(MODULE_ID, "hamundHerbsUsed", usedCount);
  if (poisoned) {
    await clearActiveHerb(actor);
    if (actor.setFlag) await actor.setFlag(MODULE_ID, "hamundPoisonBaseDC", Math.max(10, dc - (isHamundMeatgrinder() ? 2 : 0)));
    if (actor.toggleStatusEffect) await actor.toggleStatusEffect("poisoned", { active: true });
    return { ok: false, poisoned: true, replaced: active?.name ?? null, herb: spec.name, dc, saveTotal };
  }

  const randomEffect = await rollHerbRandomEffect(spec.id, { actor });
  const effectApplied = await applyHerbActiveEffect(actor, spec);
  await actor.setFlag(MODULE_ID, "hamundActive", { id: spec.id, name: spec.name, tincture: !!f.tincture, effectApplied, randomEffect, at: Date.now() });
  return { ok: true, poisoned: false, effectApplied, randomEffect, replaced: active?.name ?? null, herb: spec.name, dc, saveTotal };
}

/** Calcula la CD de toxicidad al intentar usar una nueva hierba estando otra activa. */
export function toxicityDC(usedSinceLongRest = 1, { meatgrinder = isHamundMeatgrinder() } = {}) {
  return 10 + 5 * Math.max(1, Number(usedSinceLongRest) || 1) + (meatgrinder ? 2 : 0);
}

/**
 * Usa una hierba o tintura de Hamund en un actor, aplicando la regla de 1 hierba activa a la vez
 * y la regla opcional de toxicidad (salvación de CON CD 10 + 5 × hierbas usadas desde el último descanso largo).
 */
export async function useHamundHerb(actor, item, { rollConSave = null } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const f = item.flags?.[MODULE_ID] ?? {};
  const spec = HERBS_BY_ID[f.hamundHerb];
  if (!spec) return { ok: false, reason: "notHerb" };

  const rules = getRules();
  const active = actor.getFlag(MODULE_ID, "hamundActive") ?? null;
  const usedCount = Number(actor.getFlag(MODULE_ID, "hamundHerbsUsed") ?? 0) + 1;
  const useToxicity = !!rules?.extras?.hamundToxicity && !!active;

  let poisoned = false;
  let saveTotal = null;
  let dc = null;
  if (useToxicity) {
    dc = toxicityDC(usedCount);
    if (typeof rollConSave === "function") {
      saveTotal = await rollConSave(actor, dc);
    } else if (actor.rollSavingThrow) {
      const rolls = await actor.rollSavingThrow({ ability: "con", targetValue: dc }, { configure: true });
      saveTotal = rolls?.[0]?.total ?? 0;
    } else {
      saveTotal = Math.floor(Math.random() * 20) + 1;
    }
    if (saveTotal < dc) poisoned = true;
  }

  // Consumir 1 uso / cantidad
  const spent = Number(item.system?.uses?.spent ?? 0);
  const max = Number(item.system?.uses?.max ?? 1);
  const qty = Number(item.system?.quantity ?? 1);
  if (spent + 1 < max) {
    await item.update({ "system.uses.spent": spent + 1 });
  } else if (qty > 1) {
    await item.update({ "system.quantity": qty - 1, "system.uses.spent": 0 });
  } else {
    await item.delete();
  }

  await actor.setFlag(MODULE_ID, "hamundHerbsUsed", usedCount);

  if (poisoned) {
    await clearHerbActiveEffects(actor);
    await actor.unsetFlag(MODULE_ID, "hamundActive");
    if (actor.setFlag) await actor.setFlag(MODULE_ID, "hamundPoisonBaseDC", Math.max(10, dc - (isHamundMeatgrinder() ? 2 : 0)));
    if (actor.toggleStatusEffect) {
      await actor.toggleStatusEffect("poisoned", { active: true });
    }
    return { ok: false, poisoned: true, replaced: active?.name ?? null, herb: spec.name, dc, saveTotal };
  }

  const randomEffect = await rollHerbRandomEffect(spec.id, { actor });
  const effectApplied = await applyHerbActiveEffect(actor, spec);
  await actor.setFlag(MODULE_ID, "hamundActive", { id: spec.id, name: spec.name, tincture: !!f.tincture, effectApplied, randomEffect, at: Date.now() });
  return { ok: true, poisoned: false, effectApplied, randomEffect, replaced: active?.name ?? null, herb: spec.name, dc, saveTotal };
}

/** Calcula el coste en po para destilar una tintura de una hierba. */
export function tinctureCost(herbId, { actor = null, mona = false } = {}) {
  const spec = HERBS_BY_ID[herbId];
  if (!spec) return 0;
  let cost = spec.price * 2;
  if (actor && hasTinctureMaster(actor)) cost *= 0.5;
  if (mona) cost *= 1.2;
  return Math.max(1, Math.round(cost * 100) / 100);
}

/** Destila una hierba del inventario del actor en una Tintura (uso en 1 acción). */
export async function brewTincture(actor, item, { mona = false } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const herbId = item.flags?.[MODULE_ID]?.hamundHerb;
  const spec = HERBS_BY_ID[herbId];
  if (!spec || item.flags?.[MODULE_ID]?.tincture) return { ok: false, reason: "invalid" };

  const cost = tinctureCost(herbId, { actor, mona });
  const gp = Number(actor.system?.currency?.gp ?? 0);
  if (gp < cost) return { ok: false, reason: "noGold", cost, gp };

  await actor.update({ "system.currency.gp": gp - cost });
  const qty = Number(item.system?.quantity ?? 1);
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();

  const tData = herbItemData(herbId, 1, { tincture: true });
  await actor.createEmbeddedDocuments("Item", [tData]);
  return { ok: true, name: tData.name, cost, days: mona ? 1 : (hasTinctureMaster(actor) ? 2.5 : 5) };
}


/** Precio de venta en la tienda ambulante de Harry Holderhek (-20 % en raras si mencionan a Hamund). */
export function harryPrice(herbId, { discount = false } = {}) {
  const spec = HERBS_BY_ID[herbId];
  if (!spec) return 0;
  if (!discount || spec.price <= 1) return spec.price;
  return Math.max(1, Math.round(spec.price * 0.8));
}

/** Compra una hierba de la Bolsa de especias de contención de Harry Holderhek. */
export async function buyFromHarry(actor, herbId, { discount = false } = {}) {
  const spec = HERBS_BY_ID[herbId];
  if (!actor || !spec) return { ok: false, reason: "missing" };
  const cost = harryPrice(herbId, { discount });
  const gp = Number(actor.system?.currency?.gp ?? 0);
  if (gp < cost) return { ok: false, reason: "noGold", cost, gp };
  await actor.update({ "system.currency.gp": gp - cost });
  await giveHamundHerb(actor, herbId, 1);
  return { ok: true, herb: spec.name, cost };
}

/** Reinicia el contador de toxicidad de Hamund y evalúa recuperación de adicciones tras un descanso largo. */
export async function resetHamundLongRest(actor, { rollConSave = null } = {}) {
  if (!actor) return;
  await actor.unsetFlag(MODULE_ID, "hamundHerbsUsed");
  // Una hierba sin efecto en la ficha no tiene quien la apague: que mañana no cuente para la toxicidad.
  const last = actor.getFlag?.(MODULE_ID, "hamundActive");
  if (last && ![...(actor.effects ?? [])].some(e => !e.disabled && e.flags?.[MODULE_ID]?.hamundEffect === last.id)) await actor.unsetFlag(MODULE_ID, "hamundActive");
  const addictions = (actor.effects ?? []).filter(e => !e.disabled && e.flags?.[MODULE_ID]?.hmAddiction);
  for (const ef of addictions) {
    const ad = ef.flags[MODULE_ID].hmAddiction;
    const total = await _rollConSave(actor, ad.dc, rollConSave);
    if (total >= ad.dc) {
      const nextSucc = Number(ad.successes ?? 0) + 1;
      if (nextSucc >= Number(ad.needed ?? 1)) {
        if (actor.deleteEmbeddedDocuments && ef.id) await actor.deleteEmbeddedDocuments("ActiveEffect", [ef.id]);
      } else if (ef.update) {
        const keptChanges = (ef.changes ?? []).filter(c => c.key === "system.attributes.hp.tempmax");
        await ef.update({
          changes: keptChanges,
          [`flags.${MODULE_ID}.hmAddiction.successes`]: nextSucc,
          [`flags.${MODULE_ID}.roll`]: null
        });
      }
    }
  }
}

/** Devuelve el estado actual de herbolaria, toxicidad y adicciones de un actor (para HUD y Heridas Graves). */
export function herbStatus(actor) {
  if (!actor) return { active: null, used: 0, nextDC: toxicityDC(1), poisoned: false, poisonBaseDC: null, poisonDC: null, addictions: [], meatgrinder: isHamundMeatgrinder() };
  const active = actor.getFlag?.(MODULE_ID, "hamundActive") ?? null;
  const used = Number(actor.getFlag?.(MODULE_ID, "hamundHerbsUsed") ?? 0);
  const poisoned = !!(actor.statuses?.has?.("poisoned") || (actor.effects ?? []).some(e => !e.disabled && (e.statuses?.has?.("poisoned") || e.flags?.[MODULE_ID]?.hamundPoisoned)));
  const rawBase = actor.getFlag?.(MODULE_ID, "hamundPoisonBaseDC");
  const poisonBaseDC = poisoned && rawBase != null ? Number(rawBase) : null;
  const mg = isHamundMeatgrinder();
  const poisonDC = poisonBaseDC != null ? poisonBaseDC + (mg ? 2 : 0) : null;
  const addictions = (actor.effects ?? []).filter(e => !e.disabled && e.flags?.[MODULE_ID]?.hmAddiction).map(e => e.flags[MODULE_ID].hmAddiction);
  return { active, used, nextDC: toxicityDC(used + 1), poisoned, poisonBaseDC, poisonDC, addictions, meatgrinder: mg };
}

/** ¿Lleva el Códice de Medicina Herbal o la dote Boticario? */
export const hasCodex = (actor) => (actor?.items ?? []).some(i => i.flags?.[MODULE_ID]?.herbalMedExtra === "codex" || /códice de medicina herbal|codex of herbal medicine/i.test(i.name ?? ""));
export const hasApothecary = (actor) => hasCodex(actor) || (actor?.items ?? []).some(i => i.flags?.[MODULE_ID]?.herbalMedExtra === "apothecary" || /^(boticario|apothecary)$/i.test((i.name ?? "").trim()));

/** CD de Boticario: 8 + BC + mod INT (null si no tiene la dote ni el Códice). */
export function apothecaryDC(actor) {
  if (!actor || !hasApothecary(actor)) return null;
  const prof = Number(actor.system?.attributes?.prof ?? 2);
  const intMod = Number(actor.system?.abilities?.int?.mod ?? Math.floor(((Number(actor.system?.abilities?.int?.value ?? 10)) - 10) / 2));
  return 8 + prof + intMod;
}

const findMedHerbsItem = (actor) => (actor?.items ?? []).find(i => i.system?.identified !== false && (i.flags?.[MODULE_ID]?.herbalMedExtra === "medicinalHerbs" || /hierbas medicinales|medicinal herbs/i.test(i.name ?? "")));
export const medicinalHerbsQty = (actor) => Number(findMedHerbsItem(actor)?.system?.quantity ?? 0);

/** Entrega libras de Hierbas medicinales (5 po/lb) apilando si ya tiene. */
export async function giveMedicinalHerbs(actor, lbs = 1, { identified = true } = {}) {
  if (!actor || lbs <= 0) return null;
  const shared = await giveShared("bulk", actor, null, lbs, identified);
  if (shared !== undefined) return shared;
  const existing = (actor.items ?? []).find(i =>
    (i.flags?.[MODULE_ID]?.herbalMedExtra === "medicinalHerbs" || /hierbas medicinales|medicinal herbs/i.test(i.name ?? ""))
    && Boolean(i.system?.identified ?? true) === Boolean(identified)
  );
  if (existing) {
    await existing.update({ "system.quantity": Number(existing.system?.quantity ?? 0) + lbs });
    return existing;
  }
  const tpl = hmCoreExtraDocs().find(d => d.flags?.[MODULE_ID]?.herbalMedExtra === "medicinalHerbs");
  if (!tpl) return null;
  const doc = {
    ...tpl,
    system: {
      ...tpl.system,
      quantity: lbs,
      identified: Boolean(identified),
      ...(identified ? {} : {
        unidentified: {
          name: loc("Hamund.Unid.Herbs"),
          description: `<p>${loc("Hamund.Unid.HerbsDesc")}</p>`
        }
      })
    }
  };
  delete doc._id;
  const created = await actor.createEmbeddedDocuments("Item", [doc]);
  return created?.[0] ?? null;
}

/** Recolección de Hierbas medicinales al forrajear (dote Boticario: 1d6 + mod SAB lb). */
export async function forageMedicinalHerbs(actor, { rand = Math.random } = {}) {
  if (!actor || !hasApothecary(actor)) return 0;
  const wisMod = Number(actor.system?.abilities?.wis?.mod ?? Math.floor(((Number(actor.system?.abilities?.wis?.value ?? 10)) - 10) / 2));
  const lbs = Math.max(1, evalDiceFormula("1d6", { rand }) + wisMod);
  await giveMedicinalHerbs(actor, lbs, { identified: false });
  return lbs;
}

/** Convierte 1 lb de Hierbas medicinales en cataplasma (equivale a 1 uso de útiles de sanador). */
export async function makePoultice(actor) {
  if (!actor || !hasApothecary(actor)) return { ok: false, reason: "noApothecary" };
  const item = findMedHerbsItem(actor);
  const qty = Number(item?.system?.quantity ?? 0);
  if (!item || qty < 1) return { ok: false, reason: "noHerbs" };
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();
  return { ok: true, remaining: qty - 1 };
}

/** Fabrica un objeto de Herbal Medicine (soporta lote ×2 de Boticario, -50 % del Códice ≤ 50 po y pago con hierbas medicinales). */
export async function craftHerbalMedicine(actor, itemId, { batch = false, useCodex = false, useHerbs = false } = {}) {
  const spec = HM_BY_ID[itemId];
  if (!actor || !spec) return { ok: false, reason: "missing" };
  const canBatch = batch && hasApothecary(actor);
  const canCodex = useCodex && hasCodex(actor) && spec.price <= 50;
  const qty = canBatch ? 2 : 1;
  const unitCost = canCodex ? Math.round((spec.price * 0.5) * 100) / 100 : spec.price;
  const cost = Math.round((unitCost * qty) * 100) / 100;

  if (useHerbs) {
    const lbsNeeded = Math.max(1, Math.ceil(cost / 5));
    const medItem = findMedHerbsItem(actor);
    const haveLbs = Number(medItem?.system?.quantity ?? 0);
    if (!medItem || haveLbs < lbsNeeded) return { ok: false, reason: "noHerbs", lbsNeeded, haveLbs };
    if (haveLbs > lbsNeeded) await medItem.update({ "system.quantity": haveLbs - lbsNeeded });
    else await medItem.delete();
  } else {
    const gp = Number(actor.system?.currency?.gp ?? 0);
    if (gp < cost) return { ok: false, reason: "noGold", cost, gp };
    await actor.update({ "system.currency.gp": Math.round((gp - cost) * 100) / 100 });
  }

  const data = hmItemData(itemId, qty, { customDC: apothecaryDC(actor) });
  await actor.createEmbeddedDocuments("Item", [data]);
  return { ok: true, name: spec.name, qty, cost, usedHerbs: !!useHerbs, customDC: apothecaryDC(actor) };
}

async function _processHerbalMedUse(actor, spec, { rollConSave = null } = {}) {
  const rules = getRules();
  const active = actor.getFlag?.(MODULE_ID, "hamundActive") ?? null;
  let poisoned = false, saveTotal = null, dc = null;
  if (spec.ingested) {
    const usedCount = Number(actor.getFlag?.(MODULE_ID, "hamundHerbsUsed") ?? 0) + 1;
    const useToxicity = !!rules?.extras?.hamundToxicity && !!active;
    if (useToxicity) {
      dc = toxicityDC(usedCount);
      saveTotal = await _rollConSave(actor, dc, rollConSave);
      if (saveTotal < dc) poisoned = true;
    }
    await actor.setFlag?.(MODULE_ID, "hamundHerbsUsed", usedCount);
    if (poisoned) {
      await clearActiveHerb(actor);
      if (actor.setFlag) await actor.setFlag(MODULE_ID, "hamundPoisonBaseDC", Math.max(10, dc - (isHamundMeatgrinder() ? 2 : 0)));
      if (actor.toggleStatusEffect) await actor.toggleStatusEffect("poisoned", { active: true });
      return { ok: false, poisoned: true, herb: spec.name, dc, saveTotal };
    }
  }

  const side = await _applyHmSideEffects(actor, spec, { rollConSave });
  const effectApplied = await applyHerbActiveEffect(actor, spec);
  if (spec.ingested && effectApplied) {
    await actor.setFlag?.(MODULE_ID, "hamundActive", { id: spec.id, name: spec.name, tincture: false, effectApplied, at: Date.now() });
  }
  return { ok: true, herbalMed: spec.id, name: spec.name, effectApplied, ...side };
}

/** Usa un objeto de Herbal Medicine desde el inventario/Herbolario, evalúa toxicidad y aplica su ActiveEffect. */
export async function useHerbalMedicine(actor, item, { rollConSave = null } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const id = item.flags?.[MODULE_ID]?.herbalMed;
  const spec = HM_BY_ID[id];
  if (!spec) return { ok: false, reason: "invalid" };

  const usesMax = Number(item.system?.uses?.max ?? 1) || 1;
  const spent = Number(item.system?.uses?.spent ?? 0);
  const qty = Number(item.system?.quantity ?? 1);
  if (usesMax > 1 && spent + 1 < usesMax) {
    await item.update({ "system.uses.spent": spent + 1 });
  } else if (qty > 1) {
    await item.update({ "system.quantity": qty - 1, "system.uses.spent": 0 });
  } else {
    await item.delete();
  }

  return await _processHerbalMedUse(actor, spec, { rollConSave });
}

/** Devuelve 1 planta silvestre de Herbal Medicine compatible con el bioma si se saca 18+ al forrajear (35 % prob.). */
export function wildHerbalMedForage(total, biome = "forest", rand = Math.random) {
  if (total < 18) return null;
  const pool = HERBAL_MEDICINE_ITEMS.filter(x => Array.isArray(x.wildBiomes) && x.wildBiomes.includes(biome));
  if (!pool.length || rand() >= 0.35) return null;
  return pool[Math.floor(rand() * pool.length)] ?? null;
}

/** Entrega 1 planta silvestre de Herbal Medicine (apilando si ya tiene). */
export async function giveWildHerbalMed(actor, id, qty = 1, { identified = true } = {}) {
  const spec = HM_BY_ID[id];
  if (!actor || !spec) return null;
  const shared = await giveShared("wild", actor, id, qty, identified);
  if (shared !== undefined) return shared;
  const existing = (actor.items ?? []).find(i => i.flags?.[MODULE_ID]?.herbalMed === id && Boolean(i.system?.identified ?? true) === Boolean(identified));
  if (existing && (Number(existing.system?.uses?.max ?? 1) <= 1)) {
    await existing.update({ "system.quantity": Number(existing.system?.quantity ?? 1) + qty });
    return existing;
  }
  const data = hmItemData(id, qty, { customDC: apothecaryDC(actor), identified });
  const created = await actor.createEmbeddedDocuments("Item", [data]);
  return created?.[0] ?? null;
}

export { HAMUND_DESCRIPTIONS, HAMUND_HERBS, HAMUND_TABLES, HERBS_BY_ID, HERB_BIOMES, HERBAL_MEDICINE_ITEMS, HM_BY_ID, zoneToHerbBiomes };

/** Identifica una hierba de Hamund sin identificar (Naturaleza o Medicina, la mejor). CD 12 común, CD 15 rara. */
export async function identifyHamundHerb(actor, itemId, { forceGM = false } = {}) {
  if (!actor) return null;
  const item = actor.items?.get?.(itemId) ?? (actor.items ?? []).find(i => i.id === itemId);
  if (!item) return null;
  const fl = item.flags?.[MODULE_ID] ?? {};
  let spec = null;
  let dc = 12;
  if (fl.hamundHerb && HERBS_BY_ID[fl.hamundHerb]) {
    spec = HERBS_BY_ID[fl.hamundHerb];
    dc = spec.rarity === "rare" ? 15 : 12;
  } else if (fl.herbalMed && HM_BY_ID[fl.herbalMed]) {
    spec = HM_BY_ID[fl.herbalMed];
    dc = 12;
  } else if (fl.mpIngredient) {
    spec = { name: item.name, rarity: "common" };
    dc = 13;
  } else if (fl.herbalMedExtra === "medicinalHerbs") {
    spec = { name: item.name, rarity: "common" };
    dc = 10;
  }
  if (!spec) return null;
  if (item.system?.identified !== false) return { already: true, name: spec.name };

  if (forceGM && game.user?.isGM) {
    await item.update({ "system.identified": true });
    await postCard(card({
      icon: "fa-solid fa-magnifying-glass",
      kind: "hamund-identify",
      tone: "good",
      title: loc("Hamund.IdentifySuccessTitle"),
      subtitle: actor.name,
      rows: [{ label: loc("Hamund.HerbLabel"), value: spec.name, tone: "good" }]
    }));
    return { success: true, name: spec.name, forced: true };
  }

  const natMod = Number(actor.system?.skills?.nat?.total ?? actor.system?.abilities?.int?.mod ?? 0);
  const medMod = Number(actor.system?.skills?.med?.total ?? actor.system?.abilities?.wis?.mod ?? 0);
  const hasVoloHerbalist = (actor.items ?? []).some(i => i.flags?.["heridas-graves"]?.voloFeat === "volosHerbalistFeat");
  if (hasVoloHerbalist) dc = Math.max(5, dc - 1);
  const skill = medMod > natMod ? "med" : "nat";
  const mod = skill === "med" ? medMod : natMod;
  let total;
  if (typeof actor.rollSkill === "function") {
    const rolls = await actor.rollSkill({ skill, target: dc }, { configure: true });
    if (!rolls || (Array.isArray(rolls) && !rolls.length)) return null;
    total = Number((Array.isArray(rolls) ? rolls[0] : rolls)?.total ?? 0);
  } else {
    total = Number((await new Roll(`1d20 + ${mod}`).evaluate()).total);
  }
  const success = total >= dc;
  if (success) await item.update({ "system.identified": true });
  await postCard(card({
    icon: "fa-solid fa-magnifying-glass",
    kind: "hamund-identify",
    tone: success ? "good" : "warn",
    title: loc(success ? "Hamund.IdentifySuccessTitle" : "Hamund.IdentifyFailTitle"),
    subtitle: actor.name,
    rows: [
      { label: loc(`Skill.${skill}`), value: `${total} / ${loc("Gear.DC", { n: dc })}`, tone: success ? "good" : "bad" },
      { label: loc("Hamund.HerbLabel"), value: success ? spec.name : loc("Hamund.UnknownHerb") }
    ]
  }));
  return { success, total, dc, skill, name: success ? spec.name : null };
}
