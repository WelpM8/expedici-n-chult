/**
 * Qué necesita cada miembro del grupo para sobrevivir en Chult, leído de su hoja:
 * si come, si bebe, si es inmune a las enfermedades o al cansancio y si aguanta el calor.
 *
 * Se detecta por el tipo de criatura (también el de la raza de los personajes), sus inmunidades y resistencias,
 * y rasgos u objetos conocidos (en español y en inglés). El DJ puede corregir cada cosa a mano.
 */
import { byText } from "./memo.mjs";
import { MODULE_ID, loc } from "./constants.mjs";

/** Claves del perfil que el DJ puede corregir. */
export const NEED_KEYS = Object.freeze(["food", "water", "diseaseImmune", "exhaustionImmune", "heatAdapted", "acts"]);

const NO_NEEDS_TYPES = new Set(["undead", "construct", "elemental"]);

/** Rasgos y objetos que se reconocen. `equipped`: sólo cuenta llevándolo puesto (y sintonizado si lo pide). */
const RULES = Object.freeze([
  { // Forjados (Eberron): ni comen, ni beben, inmunes a las enfermedades.
    ids: ["constructed-resilience", "warforged-resilience"],
    re: /(constructed resilience|warforged resilience|resiliencia (construida|de forjado|del forjado|artificial)|resistencia (construida|artificial|del forjado))/i,
    food: false, water: false, diseaseImmune: true
  },
  { // Autognomos (Spelljammer): ni comen ni beben.
    ids: ["mechanical-nature"], re: /(mechanical nature|naturaleza mec[aá]nica)/i, food: false, water: false
  },
  { // Renacidos: ni comen ni beben; ventaja contra las enfermedades.
    ids: ["deathless-nature"], re: /(deathless nature|naturaleza (imperecedera|inmortal|sin muerte))/i,
    food: false, water: false, diseaseAdvantage: true
  },
  { // Anillo de sustento: ni come ni bebe mientras lo lleva.
    ids: ["ring-of-sustenance"], re: /(ring of sustenance|anillo de (sustento|sustentaci[oó]n|alimento))/i,
    food: false, water: false, equipped: true
  },
  { // Amuleto de salud: no contrae enfermedades.
    ids: ["periapt-of-health"], re: /(periapt of health|(amuleto|talism[aá]n|periapto) de (la )?salud)/i, diseaseImmune: true, equipped: true
  },
  { // Heridas Graves: Yelmo del Caballero Vampiro (ventaja en salvaciones contra enfermedades).
    ids: ["helm-vampire-knight"], re: /(helm of the vampire knight|yelmo del caballero vampiro)/i, diseaseAdvantage: true, equipped: true
  },
  { // Heridas Graves: Amuleto de la Quimera (desventaja en las salvaciones de Constitución contra enfermedades).
    ids: ["amulet-of-the-chimera"], re: /(amulet of the chimera|amuleto de la quimera)/i, diseaseDisadvantage: true, equipped: true
  },
  { // Paladín (Salud divina) y monje (Pureza de cuerpo): inmunes a las enfermedades.
    ids: ["divine-health", "purity-of-body"], re: /(divine health|salud divina|purity of body|pureza (del|de) cuerpo|pureza corporal)/i, diseaseImmune: true
  },
  { // Dote Gran Fortaleza: ventaja vs cansancio/enfermedades y mitad de comida/agua.
    ids: ["gran-fortaleza", "great-fortitude"], re: /^\s*(gran fortaleza|great fortitude)\b/i,
    diseaseAdvantage: true, exhaustionAdvantage: true, halfNeeds: true
  }
]);

/** Las reglas que cumple un objeto por su identificador o su nombre (`identificador\nnombre`): casi todos, ninguna. */
const rulesOf = byText(t => { const at = t.indexOf("\n"), id = t.slice(0, at), name = t.slice(at + 1); return RULES.filter(r => r.ids.includes(id) || r.re.test(name)); });

const setHas = (actor, trait, v) => {
  const set = actor?.system?.traits?.[trait]?.value;
  return set instanceof Set ? set.has(v) : Array.isArray(set) ? set.includes(v) : false;
};

/** Tipo de criatura: el de la hoja (dnd5e lo copia de la raza en los personajes) o el de la raza. */
export function creatureType(actor) {
  return actor?.system?.details?.type?.value ?? actor?.system?.details?.race?.system?.type?.value ?? null;
}

/** Tipo que le da una transformación de Grim Hollow, si ese módulo está activo (un vampiro es un no muerto aunque su hoja diga humano). */
const transformedType = (actor) => { try { return globalThis.game?.modules?.get?.("transformaciones-grim-hollow")?.api?.creatureTypeOf?.(actor) ?? null; } catch { return null; } };

/** ¿Viaja como animal del grupo (montura, mascota, dinosaurio)? Lo que diga el DJ; si no, las bestias PNJ. Come forraje. */
export function isAnimal(actor) {
  const as = actor?.getFlag?.(MODULE_ID, "travelAs");
  if (as === "animal" || as === "person") return as === "animal";
  return actor?.type === "npc" && actor?.system?.details?.type?.value === "beast";
}

const worn = (item) => {
  const sys = item?.system ?? {};
  if (sys.equipped === false) return false;
  if (sys.attunement === "required" || sys.attunement === 1) return sys.attuned !== false;
  return true;
};

/**
 * Lo que se lee de la hoja, sin las correcciones del DJ.
 * @returns {{food: boolean, water: boolean, diseaseImmune: boolean, diseaseAdvantage: boolean, diseaseDisadvantage: boolean, exhaustionImmune: boolean, heatAdapted: boolean, sources: Record<string, string[]>}}
 */
export function detectNeeds(actor) {
  const out = { food: true, water: true, diseaseImmune: false, diseaseAdvantage: false, diseaseDisadvantage: false, exhaustionImmune: false, exhaustionAdvantage: false, halfNeeds: false, heatAdapted: false, acts: true };
  const sources = { food: [], water: [], diseaseImmune: [], diseaseAdvantage: [], diseaseDisadvantage: [], exhaustionImmune: [], exhaustionAdvantage: [], halfNeeds: [], heatAdapted: [], acts: [] };
  const mark = (key, value, why) => { out[key] = value; sources[key].push(why); };
  if (!actor) return { ...out, sources };
  const type = creatureType(actor);
  // Los PNJ vienen preparados por defecto (no piden comida, agua ni repelente, y son inmunes a enfermedades,
  // cansancio y calor). Las bestias PNJ siguen necesitando comida (pienso) y agua, pero no hacen actividades ni guardias.
  // El DJ puede activar o desactivar cualquier clave manualmente desde «El grupo».
  const animal = isAnimal(actor), beast = type === "beast";
  if (animal && !(actor.type === "npc" && beast)) mark("acts", false, loc("Company.animal"));
  if (actor.type === "npc") {
    if (beast || animal) {
      const beastLabel = animal && !beast ? loc("Company.animal") : game.i18n?.localize?.(globalThis.CONFIG?.DND5E?.creatureTypes?.beast?.label ?? "beast") ?? "beast";
      if (animal && beast) mark("acts", false, beastLabel);
      mark("diseaseImmune", true, beastLabel);
      mark("exhaustionImmune", true, beastLabel);
      mark("heatAdapted", true, beastLabel);
    } else {
      const npcLabel = loc("Needs.NpcPrepared");
      mark("food", false, npcLabel);
      mark("water", false, npcLabel);
      mark("diseaseImmune", true, npcLabel);
      mark("exhaustionImmune", true, npcLabel);
      mark("heatAdapted", true, npcLabel);
    }
  }
  const deathless = [type, transformedType(actor)].find(t => NO_NEEDS_TYPES.has(t));
  if (deathless) {
    const label = game.i18n?.localize?.(globalThis.CONFIG?.DND5E?.creatureTypes?.[deathless]?.label ?? deathless) ?? deathless;
    mark("food", false, label); mark("water", false, label); mark("diseaseImmune", true, label);
  }
  if (actor.getFlag?.(MODULE_ID, "noNeeds")) { mark("food", false, "noNeeds"); mark("water", false, "noNeeds"); }
  if (setHas(actor, "ci", "exhaustion")) mark("exhaustionImmune", true, game.i18n?.localize?.("DND5E.ConImm") ?? "ci");
  if (setHas(actor, "ci", "diseased")) mark("diseaseImmune", true, game.i18n?.localize?.("DND5E.ConImm") ?? "ci");
  if (setHas(actor, "dr", "fire") || setHas(actor, "di", "fire")) mark("heatAdapted", true, game.i18n?.localize?.("DND5E.DamageFire") ?? "fire");
  for (const item of actor.items ?? []) {
    for (const rule of rulesOf(`${item.system?.identifier ?? ""}\n${item.name ?? ""}`)) {
      if (rule.equipped && !worn(item)) continue;
      for (const key of ["food", "water", "diseaseImmune", "diseaseAdvantage", "diseaseDisadvantage", "exhaustionAdvantage", "halfNeeds"]) if (key in rule) mark(key, rule[key], item.name);
    }
  }
  return { ...out, sources };
}

/** ¿Hace actividades (roles de la marcha, campamento y guardias)? */
export const participates = (actor) => !!actor && needsProfile(actor).acts !== false;

/** Correcciones del DJ: `true`/`false` por clave, o nada (automático). */
export const needOverrides = (actor) => actor?.getFlag?.(MODULE_ID, "needs") ?? {};

/**
 * Perfil de necesidades: lo detectado con las correcciones del DJ encima.
 * `overridden[key]` dice si esa clave la ha fijado el DJ.
 */
export function needsProfile(actor) {
  const d = detectNeeds(actor);
  const o = needOverrides(actor);
  const overridden = {};
  for (const key of NEED_KEYS) {
    overridden[key] = typeof o[key] === "boolean";
    if (overridden[key]) d[key] = o[key];
  }
  return { ...d, overridden };
}

/** El DJ corrige una clave (`true`, `false`) o la devuelve a automático (`null`). */
export async function setNeedOverride(actor, key, value) {
  if (!actor || !NEED_KEYS.includes(key)) return null;
  // `null` = automático (se guarda así para no depender de borrar claves).
  return actor.update({ [`flags.${MODULE_ID}.needs.${key}`]: value === null || value === undefined ? null : !!value });
}
