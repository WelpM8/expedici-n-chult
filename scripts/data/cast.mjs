/**
 * Las fichas de los personajes del módulo (los guías que no salen de la aventura): datos de dnd5e 6 con las cifras. Los
 * textos están en `EXP.Cast.<clave>` y se leen al hacer la ficha, en el idioma de quien la pone (cast-pack.mjs).
 * Toda cifra que salga en una descripción sale también de aquí: si cambias una, cambia su texto en los dos idiomas.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { aeChange } from "../compat.mjs";
import { rollMode } from "../roll-modes.mjs";

export const CAST_ART = `modules/${MODULE_ID}/assets/guides`;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const p = (t) => `<p>${esc(t)}</p>`;
const source = { custom: "Expedición por Chult", book: "", page: "", license: "", rules: "2014", revision: 1 };

/* Actividades de dnd5e, con lo justo: el sistema completa el resto. */
const act = (id, type, activation, o = {}) => ({ [id]: { _id: id, type, activation: { type: activation, value: activation === "special" ? null : 1, condition: "", override: false },
  consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true }, duration: { units: "inst", value: "", special: "", concentration: false, override: false }, effects: [], uses: { max: "", spent: 0, recovery: [] }, ...o } });
const range = (value) => ({ value: String(value), units: "ft", special: "", override: false });
const one = (type = "creature") => ({ template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, affects: { count: "1", type, choice: false, special: "" }, prompt: true, override: false });
const self = { template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, affects: { count: "", type: "self", choice: false, special: "" }, prompt: false, override: false };
const attack = (id, value, reach) => act(id, "attack", "action", { attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value, classification: "weapon" } }, damage: { critical: { bonus: "" }, includeBase: true, parts: [] }, range: range(reach), target: one("") });
const die = (number, denomination, types, bonus = "") => ({ number, denomination, bonus, types, custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } });

/* Objetos. `at` es la clave de sus textos: `EXP.Cast.<quien>.Item.<at>`. */
const maker = (who) => {
  const T = (at, k) => loc(`Cast.${who}.Item.${at}.${k}`);
  const base = (id, at, type, img, system, effects = []) => ({ _id: id, name: T(at, "Name"), type, img, effects, flags: { [MODULE_ID]: { cast: `${who}.${at}` } },
    system: { identifier: `${who}-${at.toLowerCase()}`, description: { value: p(T(at, "Text")), chat: "" }, source, ...system } });
  const gear = (weight, gp, quantity = 1) => ({ quantity, weight: { value: weight, units: "lb" }, price: { value: gp, denomination: "gp" }, identified: true, container: null });
  return {
    T, feat: (id, at, img, { activities = {}, uses, effects = [] } = {}) => base(id, at, "feat", img, { type: { value: "monster", subtype: "" }, activities, ...(uses ? { uses } : {}) }, effects),
    weapon: (id, at, img, { activities, damage, kind, baseItem = "", properties = [], weight = 0, gp = 0, far = null, ammo = null, equipped = true }) => base(id, at, "weapon", img, { ...gear(weight, gp), equipped, type: { value: kind, baseItem }, properties, damage: { base: damage }, activities,
      range: far ? { value: far[0], long: far[1], units: "ft", reach: null } : { value: null, long: null, units: "ft", reach: 5 }, ...(ammo ? { ammunition: { type: ammo } } : {}) }),
    loot: (id, at, img, weight, gp, quantity) => base(id, at, "loot", img, { ...gear(weight, gp, quantity), type: { value: "gear", subtype: "" } }),
    tool: (id, at, img, weight, gp, baseItem, value, ability) => base(id, at, "tool", img, { ...gear(weight, gp), type: { value, baseItem }, ability, proficient: 1 }),
    ammo: (id, at, img, weight, gp, quantity, subtype) => base(id, at, "consumable", img, { ...gear(weight, gp, quantity), type: { value: "ammo", subtype }, uses: { max: "", spent: 0, recovery: [], autoDestroy: false } }),
    bag: (id, at, img, weight, currency) => base(id, at, "container", img, { ...gear(weight, 0), currency: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0, ...currency } })
  };
};
/** En Foundry 14 los cambios de un efecto van dentro de `system`. */
const inSystem = () => { try { return !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { return false; } };
const effect = (id, name, img, changes, { transfer = true, statuses = [], text = "" } = {}) => ({ _id: id, name, img, ...(inSystem() ? { system: { changes } } : { changes }), transfer, disabled: false, statuses, description: text ? p(text) : "" });

const ability = (value, proficient = 0) => ({ value, proficient });

/** Roshan Blackwater, tortuga y antiguo contador del barco de Lucky Jack. Valor de desafío 4. */
function roshan() {
  const who = "roshan", m = maker(who), C = (k) => loc(`Cast.${who}.${k}`), shellImg = "icons/commodities/biological/shell-tan.webp";
  const sec = (k) => `<h3>${esc(C(`Bio.${k}.Title`))}</h3>${p(C(`Bio.${k}.Text`))}`;
  const items = [
    m.feat("expRoshanBreath0", "Breath", "icons/creatures/fish/fish-man-eye-green.webp"),
    m.feat("expRoshanClumsy0", "Clumsy", "icons/skills/movement/feet-winged-boots-brown.webp", { effects: [effect("expRoshanClumsyE", m.T("Clumsy", "Name"), "icons/svg/falling.svg", ["skill:acr", "skill:slt", "skill:ste"].flatMap(t => rollMode(t, "dis")), { text: m.T("Clumsy", "Text") })] }),
    m.feat("expRoshanNose000", "Nose", "icons/commodities/currency/coins-plain-stack-gold.webp"),
    m.feat("expRoshanMulti00", "Multi", "icons/skills/melee/blade-tips-triple-steel.webp", { activities: act("expRoshanMultiAc", "utility", "action", { range: { units: "self" }, target: self }) }),
    m.weapon("expRoshanSabre00", "Sabre", "icons/weapons/swords/scimitar-guard.webp", { kind: "martialM", baseItem: "scimitar", properties: ["fin", "lgt"], damage: die(1, 6, ["slashing"]), weight: 3, gp: 25, activities: attack("expRoshanSabreAt", "melee", 5) }),
    m.weapon("expRoshanClaws00", "Claws", "icons/commodities/claws/claw-lizard-white-black.webp", { kind: "natural", damage: die(1, 4, ["slashing"]), activities: attack("expRoshanClawsAt", "melee", 5) }),
    m.feat("expRoshanSlam000", "Slam", shellImg, { uses: { max: "1", spent: 0, recovery: [{ period: "recharge", formula: "5", type: "recoverAll" }] },
      activities: act("expRoshanSlamAct", "save", "action", { consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: {} }], scaling: { allowed: false, max: "" }, spellSlot: true },
        damage: { onSave: "half", parts: [die(2, 10, ["bludgeoning"], "@abilities.str.mod")] }, save: { ability: ["str"], dc: { calculation: "", formula: "14" } }, range: range(5), target: one(), effects: [{ _id: "expRoshanProneE0", onSave: false }] }),
      effects: [effect("expRoshanProneE0", m.T("Slam", "Name"), "icons/svg/falling.svg", [], { transfer: false, statuses: ["prone"] })] }),
    m.feat("expRoshanShell00", "Shell", "icons/magic/defensive/armor-shield-barrier-steel.webp", { activities: act("expRoshanShellAc", "utility", "action", { range: { units: "self" }, target: self, effects: [{ _id: "expRoshanShellEf" }] }),
      effects: [effect("expRoshanShellEf", m.T("Shell", "Name"), shellImg, [aeChange("system.attributes.ac.bonus", "add", 4), ...["save:str", "save:con"].flatMap(t => rollMode(t, "adv")), ...rollMode("save:dex", "dis")], { transfer: false, statuses: ["prone"], text: m.T("Shell", "Text") })] }),
    m.feat("expRoshanCover00", "Cover", "icons/magic/defensive/shield-barrier-deflect-gold.webp", { activities: act("expRoshanCoverAc", "utility", "reaction", { range: range(5), target: one("ally") }) }),
    m.weapon("expRoshanPistol0", "Pistol", "icons/weapons/guns/gun-purple.webp", { kind: "martialR", baseItem: "pistol", properties: ["amm", "lod"], damage: die(1, 10, ["piercing"]), weight: 3, gp: 250, far: [30, 90], ammo: "firearmBullet", activities: attack("expRoshanPistolA", "ranged", 30) }),
    m.ammo("expRoshanBullet0", "Bullets", "icons/containers/ammunition/bullets-belt.webp", 0.2, 0.3, 6, "firearmBullet"),
    m.tool("expRoshanNavig00", "Navigator", "icons/tools/navigation/sextant-brass-brown.webp", 2, 25, "navg", "", "wis"),
    m.tool("expRoshanDice000", "Dice", "icons/sundries/gaming/dice-runed-brown.webp", 0, 0.1, "dice", "game", "cha"),
    m.loot("expRoshanPipe000", "Pipe", "icons/svg/fire.svg", 0.5, 2),
    m.loot("expRoshanGlass00", "Spyglass", "icons/tools/navigation/spyglass-telescope-brass.webp", 1, 100),
    m.loot("expRoshanShovel0", "Shovel", "icons/tools/hand/shovel-spade-steel-grey.webp", 5, 2),
    m.loot("expRoshanMap0000", "Map", "icons/sundries/documents/document-torn-diagram-tan.webp", 0, 0),
    m.loot("expRoshanLedger0", "Ledger", "icons/sundries/books/book-worn-brown.webp", 1, 0),
    m.bag("expRoshanPurse00", "Purse", "icons/containers/bags/coinpouch-simple-leather-brown.webp", 1, { gp: 214, sp: 60 })
  ];
  return {
    _id: "expCastRoshan000", name: C("Name"), type: "npc", img: `${CAST_ART}/roshan.webp`, items, effects: [], ownership: { default: 0 }, flags: { [MODULE_ID]: { cast: who } },
    prototypeToken: { name: C("Name"), displayName: 20, displayBars: 20, actorLink: true, disposition: 1, width: 1, height: 1, texture: { src: `${CAST_ART}/roshan-token.webp` }, bar1: { attribute: "attributes.hp" } },
    system: {
      abilities: { str: ability(18, 1), dex: ability(8), con: ability(18, 1), int: ability(12), wis: ability(14), cha: ability(13) },
      attributes: { ac: { flat: 17, calc: "natural" }, hp: { value: 93, max: 93, formula: "11d8 + 44" }, movement: { walk: 25, units: "ft" }, senses: { units: "ft", special: "" } },
      details: { alignment: C("Alignment"), type: { value: "humanoid", subtype: C("Subtype"), swarm: "", custom: "" }, cr: 4,
        biography: { value: ["Look", "Manner", "Wants", "Knows", "Hides", "Play"].map(sec).join(""), public: p(C("Public")) }, ideal: C("Ideal"), bond: C("Bond"), flaw: C("Flaw") },
      traits: { size: "med", languages: { value: ["common", "aquan"], custom: C("Language") } },
      skills: { ath: { value: 1 }, dec: { value: 1 }, inv: { value: 1 }, prc: { value: 1 }, sur: { value: 1 } },
      tools: { navg: { value: 1, ability: "wis" }, dice: { value: 1, ability: "cha" }, water: { value: 1, ability: "wis" } },
      currency: { pp: 0, gp: 3, ep: 0, sp: 4, cp: 9 }, source
    }
  };
}

const CAST = Object.freeze({ roshan });
/** Quién tiene ficha propia. */
export const CAST_KEYS = Object.freeze(Object.keys(CAST));
/** Los documentos del compendio de personajes, en el idioma de quien lo pone al día. */
export const castDocs = () => CAST_KEYS.map(k => CAST[k]());
/** Id de su ficha en el compendio, o null si no tiene. */
export const castId = (key) => (Object.hasOwn(CAST, key) ? CAST[key]()._id : null);
