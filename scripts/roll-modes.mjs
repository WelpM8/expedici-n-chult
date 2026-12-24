/**
 * Ventaja y desventaja en los efectos, con los campos propios de dnd5e 6 (`….roll.mode`): valen con o sin Midi-QOL y
 * AC5E, que los leen. No se escriben a mano claves `flags.midi-qol.(dis)advantage.…` ni `flags.ac5e.(dis)advantage.…`:
 * - Midi-QOL quitó `advantage.ability.save.X` y `advantage.ability.check.X`.
 * - AC5E solo mira el tipo de tirada de la clave: «save.con» cuenta para todas las salvaciones y «all», para todo.
 * Lo que depende de una condición (luz, veneno…) va con `rollWhen`, que la escribe como la lee AC5E.
 * Este archivo es el mismo en Armas Ampliadas y en Expedición por Chult.
 */
const AE_MODES = { custom: 0, add: 2, override: 5 };
const make = (key, type, value) => (Number(globalThis.game?.release?.generation) || 14) >= 14
  ? { key, type, value: String(value), priority: null }
  : { key, mode: AE_MODES[type], value: String(value), priority: null };

const ABILITY = /^(str|dex|con|int|wis|cha|hon|san)$/;
const ATTACK = /^(mwak|rwak|msak|rsak)$/;

/** Campos de dnd5e de una tirada: «save:dex», «check:all», «skill:prc», «attack:mwak», «attack:str», «init», «concentration», «ability» (pruebas y salvaciones) o «all». */
export function rollModeKeys(target) {
  const [kind, id = "all"] = String(target).split(":");
  if (kind === "all") return ["rolls.attack", "rolls.ability.check", "rolls.ability.save", "attributes.death.roll"].map(k => `system.${k}.mode`);
  if (kind === "ability") return ["system.rolls.ability.check.mode", "system.rolls.ability.save.mode"];
  if (kind === "init") return ["system.attributes.init.roll.mode"];
  if (kind === "concentration") return ["system.attributes.concentration.roll.mode"];
  if (kind === "save" || kind === "check") return [id === "all" ? `system.rolls.ability.${kind}.mode` : `system.abilities.${id}.${kind}.roll.mode`];
  if (kind === "skill") return [id === "all" ? "system.rolls.ability.skill.mode" : `system.skills.${id}.roll.mode`];
  if (kind === "attack") return [id === "all" ? "system.rolls.attack.mode" : ATTACK.test(id) ? `system.rolls.attack.${id}.mode` : `system.abilities.${id}.attack.roll.mode`];
  throw new Error(`tirada desconocida: ${target}`);
}

/** Cambios de efecto que dan ventaja («adv») o desventaja («dis») en esas tiradas. */
export const rollMode = (target, side) => rollModeKeys(target).map(k => make(k, "add", side === "adv" ? "1" : "-1"));
/** Cambios que quitan toda ventaja y desventaja. */
export const noRollModes = () => rollModeKeys("all").map(k => make(k, "override", "0"));

/** Condiciones, escritas como las lee AC5E 14. */
export const WHEN = Object.freeze({
  dark: "rollingActor.lightLevel?.dim || rollingActor.lightLevel?.darkness",
  bright: "rollingActor.lightLevel?.bright",
  poison: "riderStatuses?.poisoned || damageTypes?.poison || item?.type?.value === 'poison'",
  frightened: "riderStatuses?.frightened",
  spell: "isSpell || item?.type === 'spell'"
});
/** Ventaja o desventaja solo si se cumple `when` (necesita AC5E). `target`: «save:con», «save:all», «skill:ste»… */
export function rollWhen(target, side, when) {
  const [kind, id = "all"] = String(target).split(":");
  const only = id === "all" ? "" : ABILITY.test(id) ? `ability.${id}` : `skill.${id}`;
  return make(`flags.automated-conditions-5e.${kind}.${side === "adv" ? "advantage" : "disadvantage"}`, "override", only ? `${only} && (${when})` : when);
}

const OLD = /^flags\.(midi-qol|ac5e)\.(advantage|disadvantage)\.(?:ability\.)?(all|initiative|concentration|(?:save|check|skill|attack)\.\w+)$/;
const oldTarget = (key, rest) => rest === "all" ? (/\.ability\.all$/.test(key) ? "ability" : "all") : rest === "initiative" ? "init" : rest.replace(".", ":");
/** Condiciones de antes que ya no existen en AC5E 14. */
const modernWhen = (v) => String(v)
  .replace(/dimLight \|\| darkness/g, WHEN.dark).replace(/\bbrightLight\b/g, WHEN.bright)
  .replace(/effect\?\.statuses\?\.has\('frightened'\) \|\| statuses\?\.frightened/g, WHEN.frightened)
  .replace(/opponentActor\?\.system\?\./g, "opponentActor?.")
  .replace(/statuses\?\.poisoned \|\| item\?\.system\?\.type\?\.value === 'poison'/g, WHEN.poison);

function modernChange(c) {
  const key = String(c?.key ?? "");
  if (key === "flags.dnd5e.initiativeDisadv") return rollMode("init", "dis");
  if (key === "flags.dnd5e.initiativeAdv") return rollMode("init", "adv");
  if (key === "flags.dnd5e.concentrationAdvantage") return rollMode("concentration", "adv");
  if (key === "flags.midi-qol.noAdvantage" || key === "flags.midi-qol.noDisadvantage") return noRollModes();
  if (key === "system.traits.dm.amount.all") return [{ ...c, key: "system.traits.dm.amount.ALL" }];
  if (key === "flags.midi-qol.OverTime" && /tempHP=(\d+)/.test(c.value)) return [{ ...c, value: c.value.replace(/tempHP=(\d+)/, "damageRoll=$1,damageType=temphp") }];
  const m = key.match(OLD);
  if (!m) return [c];
  const target = oldTarget(key, m[3]), side = m[2] === "advantage" ? "adv" : "dis";
  if (/^(1|true)$/i.test(String(c.value).trim())) return rollMode(target, side);
  return m[1] === "ac5e" && target.includes(":") ? [rollWhen(target, side, modernWhen(c.value))] : [c];
}

/** Los cambios de un efecto con las claves de hoy y sin repetir; null si ya lo estaban. */
export function modernRollChanges(changes = []) {
  const seen = new Set(), out = [];
  for (const n of changes.flatMap(modernChange)) {
    const id = `${n.key}|${n.value}`;
    if (/roll\.mode$|rolls\..*\.mode$/.test(n.key) && seen.has(id)) continue;
    seen.add(id); out.push(n);
  }
  const same = out.length === changes.length && out.every((n, i) => n === changes[i]);
  return same ? null : out;
}

const list = (c) => [...(c?.contents ?? c ?? [])];
/** Pone al día los efectos ya repartidos (objetos del mundo, fichas y fichas sueltas de escena) de los que diga `ours`. */
export async function migrateRollModes(ours) {
  let n = 0;
  const fix = async (parent) => {
    const updates = list(parent?.effects).filter(e => ours(e, parent)).map(e => {
      const inSystem = Array.isArray(e._source?.system?.changes);
      const next = modernRollChanges((inSystem ? e._source.system.changes : e._source?.changes ?? e.changes) ?? []);
      return next ? { _id: e.id ?? e._id, [inSystem ? "system.changes" : "changes"]: next } : null;
    }).filter(Boolean);
    if (!updates.length) return;
    // De uno en uno: si otro arreglo del arranque acaba de borrar un efecto, los demás se ponen al día igual.
    for (const u of updates) {
      if (parent.effects?.get && !parent.effects.get(u._id)) continue;
      try { await parent.updateEmbeddedDocuments("ActiveEffect", [u]); n++; }
      catch (err) { if (!parent.effects?.get || parent.effects.get(u._id)) console.warn(`ventajas de ${parent.name}`, err); }
    }
  };
  const actors = [...list(globalThis.game?.actors), ...list(globalThis.game?.scenes).flatMap(s => list(s.tokens).filter(t => !t.actorLink && t.actor).map(t => t.actor))];
  for (const item of list(globalThis.game?.items)) await fix(item);
  for (const actor of actors) { await fix(actor); for (const item of list(actor.items)) await fix(item); }
  return n;
}
