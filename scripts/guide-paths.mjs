/**
 * Lo que hacen solos el guía, su rama y los legados: el efecto que lleva cada miembro del grupo (iniciativa, velocidad,
 * ventajas) y lo que reparten al amanecer (puntos de golpe temporales y un descanso de verdad). Los números que cambian una
 * CD, un vigía o un encuentro no están aquí: los suma `sources()` de guides.mjs.
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { aeChange } from "./compat.mjs";
import { DAWN_AFTER_REST, dawnRest } from "./day.mjs";
import { recoverableExhaustion } from "./diseases.mjs";
import { currentGuide, guideName, guideNumber, guideTop, guideTurn, poem, sources } from "./guides.mjs";
import { upkeep } from "./upkeep.mjs";
import { rollMode } from "./roll-modes.mjs";
import { isAuthority } from "./socket.mjs";
import { getState } from "./state.mjs";
import { members } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const people = () => members().filter(a => a.type === "character" || a.type === "npc");
const names = (list) => list.map(a => a.name).join(", ");

/** Daño de más con armas (y, si se dice, ataque). */
export const honeChanges = (damage, attack = 0) => ["mwak", "rwak"].flatMap(k => [aeChange(`system.rolls.damage.${k}.bonus`, "add", damage), ...(attack ? [aeChange(`system.rolls.attack.${k}.bonus`, "add", attack)] : [])]);
/** Cambios del efecto del grupo hoy, o [] si no hay. */
export function auraChanges(g = currentGuide()) {
  const init = guideNumber("init", g), speed = guideNumber("speed", g), hone = guideNumber("hone", g), adv = new Set(sources(g).flatMap(({ def }) => def.adv ?? []));
  return [...(init ? [aeChange("system.attributes.init.roll.bonus", "add", init)] : []), ...(speed ? [aeChange("system.attributes.movement.speeds.walk", "add", speed)] : []), ...(hone ? honeChanges(hone) : []), ...[...adv].flatMap(t => rollMode(t, "adv"))];
}

const auraOf = (a) => [...(a.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.guideAura);
let syncing = Promise.resolve();
/** Deja a cada miembro del grupo con el efecto de hoy: lo pone, lo cambia o lo quita. A quien ya no está en el grupo se le quita. */
export function syncAura() {
  syncing = syncing.then(syncAuraNow).catch(err => console.warn(`${MODULE_ID} | efecto del guía`, err));
  return syncing;
}
async function syncAuraNow() {
  if (!isAuthority()) return;
  // Sin guía puede quedar la carta de hoy de Trece: vale hasta el amanecer aunque lo despidan.
  const g = currentGuide(), changes = auraChanges(g), key = g?.key ?? "trece", sign = changes.length ? JSON.stringify([key, changes]) : null;
  const inside = new Set(people()), left = [...(game.actors?.contents ?? [])].filter(a => auraOf(a).length);
  for (const a of new Set([...inside, ...left])) {
    const has = auraOf(a), keep = inside.has(a) && sign ? has.find(e => e.flags[MODULE_ID].guideAura === sign) : null;
    const drop = has.filter(e => e !== keep).map(e => e.id);
    if (drop.length) await a.deleteEmbeddedDocuments("ActiveEffect", drop);
    if (!sign || keep || !inside.has(a)) continue;
    const name = guideName(key);
    await a.createEmbeddedDocuments("ActiveEffect", [{ name: loc("Guides.AuraName", { name }), img: "icons/svg/upgrade.svg", changes,
      description: `<p>${esc(loc("Guides.AuraDesc", { name }))}</p>`, flags: { [MODULE_ID]: { guideAura: sign } } }]);
  }
}

/** Tras el descanso largo: puntos de golpe temporales y, cada tantos días, un nivel de cansancio menos. Sin descanso, nada. */
export async function guideMorning(_s, { rested = true, byHand = false, passing = false } = {}) {
  const g = currentGuide();
  if (!g || !(rested || byHand) || !isAuthority()) return [];
  // En una posada, los puntos temporales y los versos son de la última mañana; el cansancio que quita, de la que toque.
  const lines = [], hp = passing ? 0 : guideNumber("dawnHP");
  if (hp > 0) {
    const got = [];
    for (const a of people()) {
      if ((Number(a.system?.attributes?.hp?.temp) || 0) >= hp) continue;
      await a.update({ "system.attributes.hp.temp": hp }); got.push(a);
    }
    if (got.length) lines.push(loc("Guides.MorningHP", { n: hp, names: names(got) }));
  }
  if (guideTurn("restEvery")) {
    const [worst] = members().filter(a => recoverableExhaustion(a) > 0).sort((a, b) => recoverableExhaustion(b) - recoverableExhaustion(a));
    if (worst) {
      await worst.update({ "system.attributes.exhaustion": Math.max(0, (Number(worst.system?.attributes?.exhaustion) || 0) - 1) });
      lines.push(loc("Guides.Favor.Rested", { names: worst.name }));
    }
  }
  // Los días que Lyricus anima al grupo, un verso. Nadie se lo ha pedido.
  if (!passing && g.key === "lyricus" && guideTurn("cheer")) lines.push(poem());
  if (lines.length) await postCard(card({ icon: g.icon, kind: "guide", tone: "good", title: loc("Guides.Morning", { name: guideName(g.key) }), body: lines.map(l => `<p>${esc(l)}</p>`).join("") }), { flags: { kind: "guide" } });
  return lines;
}

/**
 * Un descanso largo hecho desde la hoja borra los puntos de golpe temporales. Si es de la mañana (el día no ha empezado), se
 * reponen los que dieron el guía y la carta de hoy. Suena solo en quien descansa. Los del descanso del módulo llegan después.
 */
export async function keepMorningHP(actor, result) {
  const long = !!(result?.longRest || result?.type === "long"), hp = Math.max(guideNumber("dawnHP"), guideTop("temp"));
  if (!long || dawnRest() || hp <= 0 || !actor?.isOwner || getState().phase !== PHASE.IDLE || !people().some(a => a.id === actor.id)) return 0;
  if ((Number(actor.system?.attributes?.hp?.temp) || 0) >= hp) return 0;
  await actor.update({ "system.attributes.hp.temp": hp });
  return hp;
}

/** El repaso de cada tantos días (Beatrix, su rama o su legado, que sigue aunque ella no esté). Solo se cuenta si había algo que arreglar. */
async function guideTidy() {
  if (!isAuthority() || !guideTurn("tidy")) return [];
  const lines = await upkeep({ worst: true });
  if (!lines.length) return lines;
  const g = currentGuide(), from = sources(g).find(({ def }) => def.tidy);
  await postCard(card({ icon: "fa-solid fa-screwdriver-wrench", kind: "guide", tone: "good", title: from.label, body: lines.map(l => `<p>${esc(l)}</p>`).join("") }), { flags: { kind: "guide" } });
  return lines;
}

export function initGuidePaths() {
  DAWN_AFTER_REST.push(guideMorning, guideTidy);
  Hooks.on("dnd5e.restCompleted", (actor, result) => { keepMorningHP(actor, result).catch(err => console.warn(`${MODULE_ID} | puntos de golpe del alba`, err)); });
  Hooks.on(`${MODULE_ID}.journeyChanged`, () => { syncAura(); });
  Hooks.on(`${MODULE_ID}.newDay`, () => { syncAura(); });
  // Al arrancar aún no hay usuario ni actores: el primer reparto espera al mundo.
  if (game.ready) syncAura(); else Hooks.once("ready", () => { syncAura(); });
}
