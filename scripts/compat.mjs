/**
 * Compatibilidad con otros módulos de la mesa: Inspiración Heroica, Afortunado, Midi-QOL, Automated Conditions 5e
 * y Heridas Graves.
 *
 * - Las tiradas que resuelve este módulo (orientación, actividades, salvaciones) se marcan para que Inspiración
 *   Heroica no ofrezca repetirlas luego desde el chat: el resultado ya se aplicó. El aviso de Inspiración Heroica
 *   y el de Afortunado al salir el dado siguen funcionando, porque cambian la tirada antes de que se use.
 * - El mal de los temblores da desventaja en pruebas y ataques: con Midi-QOL lo hacen sus flags; sin Midi, este
 *   módulo la añade en los ganchos de dnd5e (también con Automated Conditions 5e, que suma sus propias ventajas).
 * - Un 20 natural en el campamento da inspiración (regla añadida que se apaga).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { log } from "./state.mjs";
import { JUNGLE_DISEASES, stageEffects } from "./data/diseases.mjs";
import { hamundRollState } from "./data/hamund-effects.mjs";

const AE_MODES = { custom: 0, multiply: 1, add: 2, downgrade: 3, upgrade: 4, override: 5 };
export const aeChange = (key, type, value, priority = null) => (Number(globalThis.game?.release?.generation) || 14) >= 14
  ? { key, type, value: String(value), priority }
  : { key, mode: AE_MODES[type] ?? 2, value: String(value), priority };

export const IH = "inspiracion-heroica";
export const MIDI = "midi-qol";
export const AC5E = "automated-conditions-5e";
export const HG = "heridas-graves";
export const AA = "armas-ampliadas";
export const FTB = "flash-rolls-5e";
export const flashAPI = () => (active(FTB) ? (game.modules?.get?.(FTB)?.api ?? globalThis.FlashAPI ?? null) : null);

/** Moja las armas de pólvora de Armas Ampliadas durante lluvia intensa o tormenta (respeta impermeabilización). */
export async function wetBlackpowderParty(actors) {
  const api = active(AA) ? globalThis.ArmasAmpliadas : null;
  if (!api?.setWet) return 0;
  let n = 0;
  for (const actor of actors ?? []) {
    for (const it of actor?.items ?? []) {
      const props = it.system?.properties;
      const isPowder = props instanceof Set ? props.has("aaBlackpowder") : Array.isArray(props) && props.includes("aaBlackpowder");
      if (!isPowder || it.getFlag?.(AA, "wet")) continue;
      const res = await api.setWet(it, true);
      if (res !== false) n++;
    }
  }
  return n;
}
export const AF = "afortunado";

/** ¿Está activo el módulo? */
export const active = (id) => !!game.modules?.get?.(id)?.active;

/**
 * Herbolario compartido: con Armería y Botica Ampliadas activa (trae el Herbolario completo de Hamund, Medica Plantarum,
 * la flora de Amethyst Dragon y la botica), los botones de Expedición abren ese en vez de un segundo herbolario. El
 * ajuste del mundo «Usar el Herbolario de Armería y Botica» lo apaga. Devuelve su API o null.
 */
export function sharedHerbalism() {
  if (!active(AA)) return null;
  let on = true;
  try { on = game.settings.get(MODULE_ID, "sharedHerbalism") !== false; } catch { on = true; }
  const api = globalThis.HerbolarioAlquimia;
  return on && typeof api?.openHerbalism === "function" ? api : null;
}
const apiOf = (id) => (active(id) ? game.modules.get(id).api ?? null : null);

/**
 * Tercer argumento de `rollSkill`, `rollSavingThrow`… con la marca para Inspiración Heroica.
 * @param {object} [message]  Configuración del mensaje (p. ej. `{ rollMode, data: { flavor } }`).
 */
export function managedMessage(message = {}) {
  const data = message.data ?? {};
  return { ...message, data: { ...data, flags: { ...(data.flags ?? {}), [IH]: { ...(data.flags?.[IH] ?? {}), managed: MODULE_ID } } } };
}

/**
 * Modo de mensaje de una tirada: en Foundry 14 los nuevos («blind», «gm», «public», «self»); en la 13, los de
 * siempre («blindroll»…), sin tocar CONST.DICE_ROLL_MODES en la 14 (avisa de obsoleto).
 * @param {"blind"|"gm"|"public"|"self"} kind
 */
export function messageMode(kind) {
  if (globalThis.CONFIG?.ChatMessage?.modes?.[kind]) return kind;
  return { blind: "blindroll", gm: "gmroll", public: "publicroll", self: "selfroll" }[kind] ?? "publicroll";
}

/** Dado natural de una tirada de d20 (el que cuenta con ventaja o desventaja). */
export function naturalD20(roll) {
  const die = roll?.dice?.find?.(d => d.faces === 20) ?? null;
  if (!die) return null;
  const n = Number(die.total);
  return Number.isFinite(n) ? n : null;
}

/* -------------------------------------------- */
/*  Inspiración                                 */
/* -------------------------------------------- */

/**
 * Da 1 de inspiración a un personaje: la de Inspiración Heroica si está, si no la de dnd5e.
 * Solo el DM. Devuelve true si la ha dado.
 */
export async function awardInspiration(actor, { reason = "", activity = "" } = {}) {
  if (!actor || actor.type !== "character" || !game.user.isGM) return false;
  const ih = apiOf(IH);
  let given = false;
  if (ih?.add) {
    try { await ih.add(actor, 1, { reason: "expedition" }); given = true; }
    catch (err) { console.warn(`${MODULE_ID} | Inspiración Heroica`, err); }
  } else if (!actor.system?.attributes?.inspiration) {
    await actor.update({ "system.attributes.inspiration": true });
    given = true;
  }
  if (!given) return false;
  const text = loc("Compat.Inspired", { name: actor.name, activity });
  await postCard(card({ icon: "fa-solid fa-star", kind: "inspiration", tone: "good", title: loc("Compat.InspiredTitle"),
    body: `<p>${foundry.utils.escapeHTML(text)}</p>${reason ? `<p class="exp-hint">${foundry.utils.escapeHTML(reason)}</p>` : ""}` }),
  { flags: { kind: "inspiration", actorId: actor.id } });
  await log("inspiration", text);
  return true;
}

/* -------------------------------------------- */
/*  Enfermedades sin Midi-QOL                   */
/* -------------------------------------------- */

const SKILL_ABILITY = { acr: "dex", ani: "wis", arc: "int", ath: "str", dec: "cha", his: "int", ins: "wis", itm: "cha", inv: "int", med: "wis", nat: "int", prc: "wis", prf: "cha", per: "cha", rel: "int", slt: "dex", ste: "dex", sur: "wis" };

/** Efectos de enfermedad activos del actor: el mal de los temblores y las fases de las de la selva. */
function diseaseEffects(actor) {
  const out = new Set();
  for (const e of actor?.effects ?? []) {
    const f = e.flags?.[MODULE_ID];
    if (!f?.disease || e.disabled) continue;
    if (f.disease === "shivering") { out.add("checkDis"); out.add("attackDis"); continue; }
    if (JUNGLE_DISEASES[f.disease]) for (const x of stageEffects(f.disease, Number(f.stage) || 1)) out.add(x);
  }
  return out;
}

/** ¿Desventaja por enfermedad en esta tirada? `type`: check, skill, save o attack. */
export function diseaseDisadvantage(actor, type, { ability = null, skill = null } = {}) {
  const fx = diseaseEffects(actor);
  if (!fx.size) return false;
  const abl = ability ?? (skill ? SKILL_ABILITY[skill] : null);
  if (type === "attack") return fx.has("attackDis");
  if (type === "save") return !!abl && fx.has(`saveDis:${abl}`);
  if (fx.has("checkDis") || (abl && fx.has(`checkDis:${abl}`))) return true;
  return type === "skill" && !!skill && fx.has(`skillDis:${skill}`);
}

function actorOfRoll(config) {
  const s = config?.subject;
  if (s?.documentName === "Actor" || s?.effects) return s;
  return s?.actor ?? s?.item?.actor ?? s?.parent?.actor ?? null;
}

/** Gancho `dnd5e.preRoll…` / `postBuild…RollConfig`: con Midi-QOL lo hacen sus flags; sin Midi, se pone aquí (compatible con AC5e y Nik's). */
const disadvantageHook = (type) => (process, rollCfg = null) => {
  try {
    if (active(MIDI)) return;
    const cfg = rollCfg && typeof rollCfg === "object" ? rollCfg : process;
    const subj = process?.subject ? process : (process?.config?.subject ? process.config : cfg);
    const actor = actorOfRoll(subj) ?? actorOfRoll(cfg);
    const ability = subj?.ability ?? cfg?.ability ?? null;
    const skill = subj?.skill ?? cfg?.skill ?? null;
    const disDisease = diseaseDisadvantage(actor, type, { ability, skill });
    const hr = hamundRollState(actor, type, { ability, skill });
    const wantAdv = hr.adv && !hr.noAdvDis;
    const wantDis = (disDisease || hr.dis) && !hr.noAdvDis;
    if (!wantAdv && !wantDis && !hr.noAdvDis) return;
    const setFlag = (key, val) => {
      if (cfg && typeof cfg === "object") {
        cfg[key] = val;
        if (cfg.options && typeof cfg.options === "object") cfg.options[key] = val;
        for (const r of cfg.rolls ?? []) r.options = { ...(r.options ?? {}), [key]: val };
      }
      if (process && process !== cfg && typeof process === "object") process[key] = val;
    };
    if (hr.noAdvDis) { setFlag("advantage", false); setFlag("disadvantage", false); }
    else {
      if (wantAdv) setFlag("advantage", true);
      if (wantDis) setFlag("disadvantage", true);
    }
  } catch (err) { console.warn(`${MODULE_ID} | enfermedad`, err); }
};

/** Prueba de característica o ataque (nombre de antes, para quien lo use). */
export const onPreRollShivering = (config) => disadvantageHook(config?.attackMode || config?.subject?.item ? "attack" : "check")(config);

export function initCompat() {
  Hooks.on("dnd5e.preRollAbilityCheck", disadvantageHook("check"));
  Hooks.on("dnd5e.preRollSkill", disadvantageHook("skill"));
  Hooks.on("dnd5e.preRollSavingThrow", disadvantageHook("save"));
  Hooks.on("dnd5e.preRollAttack", disadvantageHook("attack"));
  Hooks.on("dnd5e.preRollAttackV2", disadvantageHook("attack"));
  Hooks.on("dnd5e.postBuildAbilityCheckRollConfig", disadvantageHook("check"));
  Hooks.on("dnd5e.postBuildSkillRollConfig", disadvantageHook("skill"));
  Hooks.on("dnd5e.postBuildSavingThrowRollConfig", disadvantageHook("save"));
  Hooks.on("dnd5e.postBuildAttackRollConfig", disadvantageHook("attack"));
  Hooks.on("dnd5e.preRollConcentration", disadvantageHook("concentration"));
  Hooks.on("dnd5e.postBuildConcentrationRollConfig", disadvantageHook("concentration"));
}
