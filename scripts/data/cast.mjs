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
/** Texto largo de la biografía: un párrafo por línea y, con guion delante, una lista (en negrita, hasta los dos puntos). */
const prose = (t) => String(t ?? "").split("\n").map(x => (x.startsWith("- ") ? `<li>${esc(x.slice(2)).replace(/^([^:]{1,90}:)/, "<strong>$1</strong>")}</li>` : p(x))).join("").replace(/(?:<li>.*?<\/li>)+/g, "<ul>$&</ul>");
const source = { custom: "Expedición por Chult", book: "", page: "", license: "", rules: "2014", revision: 1 };

/* Actividades de dnd5e, con lo justo: el sistema completa el resto. */
const act = (id, type, activation, o = {}) => ({ [id]: { _id: id, type, activation: { type: activation, value: activation === "special" ? null : 1, condition: "", override: false },
  consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true }, duration: { units: "inst", value: "", special: "", concentration: false, override: false }, effects: [], uses: { max: "", spent: 0, recovery: [] }, ...o } });
const range = (value) => ({ value: String(value), units: "ft", special: "", override: false });
const one = (type = "creature") => ({ template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, affects: { count: "1", type, choice: false, special: "" }, prompt: true, override: false });
const self = { template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, affects: { count: "", type: "self", choice: false, special: "" }, prompt: false, override: false };
/** `then`: la actividad que Midi-QOL lanza sola al acertar. */
const attack = (id, value, reach, then = null) => act(id, "attack", "action", { ...(then ? { otherActivityId: then } : {}), attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value, classification: "weapon" } }, damage: { critical: { bonus: "" }, includeBase: true, parts: [] }, range: range(reach), target: one("") });
const die = (number, denomination, types, bonus = "") => ({ number, denomination, bonus, types, custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } });

const inch = { count: "", contiguous: false, width: "", height: "", units: "ft" };
/** Salvación: `dc`, característica, daño (`parts`) y lo que deja si falla. */
const save = (id, activation, { ability, dc, parts = [], fails = null, reach, target = one(), uses = false, onSave = "half", name = "", only = null }) => act(id, "save", activation, { ...(only ? { useConditionText: only } : {}), ...(uses ? { consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: {} }], scaling: { allowed: false, max: "" }, spellSlot: true } } : {}),
  name, damage: { onSave, parts }, save: { ability: [ability], dc: { calculation: "", formula: String(dc) } }, range: range(reach), target, effects: fails ? [{ _id: fails, onSave: false }] : [] });
const recharge = { max: "1", spent: 0, recovery: [{ period: "recharge", formula: "5", type: "recoverAll" }] };

/* Objetos. `at` es la clave de sus textos: `EXP.Cast.<quien>.Item.<at>`. */
const maker = (who) => {
  const T = (at, k) => loc(`Cast.${who}.Item.${at}.${k}`);
  const base = (id, at, type, img, system, effects = []) => ({ _id: id, name: T(at, "Name"), type, img, effects, flags: { [MODULE_ID]: { cast: `${who}.${at}` } },
    system: { identifier: `${who}-${at.toLowerCase()}`, description: { value: p(T(at, "Text")), chat: "" }, source, ...system } });
  const gear = (weight, gp, quantity = 1) => ({ quantity, weight: { value: weight, units: "lb" }, price: { value: gp, denomination: "gp" }, identified: true, container: null });
  return {
    T, feat: (id, at, img, { activities = {}, uses, effects = [] } = {}) => base(id, at, "feat", img, { type: { value: "monster", subtype: "" }, activities, ...(uses ? { uses } : {}) }, effects),
    weapon: (id, at, img, { activities, damage, kind, baseItem = "", properties = [], weight = 0, gp = 0, far = null, thrown = null, ammo = null, equipped = true }) => base(id, at, "weapon", img, { ...gear(weight, gp), equipped, type: { value: kind, baseItem }, properties, damage: { base: damage }, activities,
      range: far ? { value: far[0], long: far[1], units: "ft", reach: null } : thrown ? { value: thrown[0], long: thrown[1], units: "ft", reach: 5 } : { value: null, long: null, units: "ft", reach: 5 }, ...(ammo ? { ammunition: { type: ammo } } : {}) }),
    armor: (id, at, img, weight, gp, { value, kind, baseItem }) => base(id, at, "equipment", img, { ...gear(weight, gp), equipped: true, proficient: 1, armor: { value, dex: null, magicalBonus: null }, type: { value: kind, baseItem }, properties: [] }),
    loot: (id, at, img, weight, gp, quantity) => base(id, at, "loot", img, { ...gear(weight, gp, quantity), type: { value: "gear", subtype: "" } }),
    tool: (id, at, img, weight, gp, baseItem, value, ability) => base(id, at, "tool", img, { ...gear(weight, gp), type: { value, baseItem }, ability, proficient: 1 }),
    ammo: (id, at, img, weight, gp, quantity, subtype) => base(id, at, "consumable", img, { ...gear(weight, gp, quantity), type: { value: "ammo", subtype }, uses: { max: "", spent: 0, recovery: [], autoDestroy: false } }),
    bag: (id, at, img, weight, currency) => base(id, at, "container", img, { ...gear(weight, 0), currency: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0, ...currency } })
  };
};
/** En Foundry 14 los cambios de un efecto van dentro de `system`. */
const inSystem = () => { try { return !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { return false; } };
const effect = (id, name, img, changes, { transfer = true, statuses = [], text = "", rounds = 0, seconds = 0, until = null } = {}) => ({ _id: id, name, img, ...(inSystem() ? { system: { changes } } : { changes }), transfer, disabled: false, statuses, description: text ? p(text) : "",
  ...(rounds ? { duration: { rounds } } : seconds ? { duration: { seconds } } : {}), ...(until ? { flags: { dae: { specialDuration: until } } } : {}) });
/** Cuándo ofrece Midi-QOL una reacción (`useConditionText`). Sin esto, las ofrece todas cada vez que aciertan a quien la tiene. */
const ONLY = Object.freeze({ hurt: 'reaction === "isDamaged"', hit: 'reaction === "isHit"', byHand: "false" });
/** La mitad del daño: resistencia a todo, solo para ese golpe. */
const halved = (id, name, img, text) => effect(id, name, img, [aeChange("system.traits.dr.value", "add", "ALL")], { transfer: false, text, rounds: 1, until: ["isDamaged", "turnStart"] });
const speed = (n) => aeChange("system.attributes.movement.multiplier", "override", n);

const ability = (value, proficient = 0) => ({ value, proficient });

/** Roshan Blackwater, tortuga y antiguo contador del barco de Lucky Jack. Valor de desafío 4. */
function roshan() {
  const who = "roshan", m = maker(who), shellImg = "icons/commodities/biological/shell-tan.webp";
  const items = [
    m.feat("expRoshanBreath0", "Breath", "icons/creatures/fish/fish-man-eye-green.webp"),
    m.feat("expRoshanClumsy0", "Clumsy", "icons/skills/movement/feet-winged-boots-brown.webp", { effects: [effect("expRoshanClumsyE", m.T("Clumsy", "Name"), "icons/svg/falling.svg", ["skill:acr", "skill:slt", "skill:ste"].flatMap(t => rollMode(t, "dis")), { text: m.T("Clumsy", "Text") })] }),
    m.feat("expRoshanNose000", "Nose", "icons/commodities/currency/coins-plain-stack-gold.webp"),
    m.feat("expRoshanMulti00", "Multi", "icons/skills/melee/blade-tips-triple-steel.webp", { activities: act("expRoshanMultiAc", "utility", "action", { range: { units: "self" }, target: self }) }),
    m.weapon("expRoshanSabre00", "Sabre", "icons/weapons/swords/scimitar-guard.webp", { kind: "martialM", baseItem: "scimitar", properties: ["fin", "lgt"], damage: die(1, 6, ["slashing"]), weight: 3, gp: 25, activities: attack("expRoshanSabreAt", "melee", 5) }),
    m.weapon("expRoshanClaws00", "Claws", "icons/commodities/claws/claw-lizard-white-black.webp", { kind: "natural", damage: die(1, 4, ["slashing"]), activities: attack("expRoshanClawsAt", "melee", 5) }),
    m.feat("expRoshanSlam000", "Slam", shellImg, { uses: recharge, activities: save("expRoshanSlamAct", "action", { ability: "str", dc: 14, parts: [die(2, 10, ["bludgeoning"], "@abilities.str.mod")], reach: 5, fails: "expRoshanProneE0", uses: true }),
      effects: [effect("expRoshanProneE0", m.T("Slam", "Name"), "icons/svg/falling.svg", [], { transfer: false, statuses: ["prone"] })] }),
    m.feat("expRoshanShell00", "Shell", "icons/magic/defensive/armor-shield-barrier-steel.webp", { activities: act("expRoshanShellAc", "utility", "action", { range: { units: "self" }, target: self, effects: [{ _id: "expRoshanShellEf" }] }),
      effects: [effect("expRoshanShellEf", m.T("Shell", "Name"), shellImg, [aeChange("system.attributes.ac.bonus", "add", 4), ...["save:str", "save:con"].flatMap(t => rollMode(t, "adv")), ...rollMode("save:dex", "dis"), speed(0)], { transfer: false, statuses: ["prone"], text: m.T("Shell", "Text") })] }),
    m.feat("expRoshanCover00", "Cover", "icons/magic/defensive/shield-barrier-deflect-gold.webp", { activities: act("expRoshanCoverAc", "utility", "reaction", { useConditionText: ONLY.byHand, range: range(5), target: one("ally"), effects: [{ _id: "expRoshanCoverEf" }] }),
      effects: [effect("expRoshanCoverEf", m.T("Cover", "Name"), "icons/magic/defensive/shield-barrier-deflect-gold.webp", [aeChange("system.attributes.ac.bonus", "add", 2)], { transfer: false, text: m.T("Cover", "Text"), rounds: 1, until: ["isAttacked", "turnStart"] })] }),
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
  return sheet(who, "expCastRoshan000", items, {
    abilities: { str: ability(18, 1), dex: ability(8), con: ability(18, 1), int: ability(12), wis: ability(14), cha: ability(13) }, cr: 4, languages: ["common", "aquan"],
    attributes: { ac: { flat: 17, calc: "natural" }, hp: { value: 93, max: 93, formula: "11d8 + 44" }, movement: { walk: 25, units: "ft" }, senses: { units: "ft", special: "" } },
    skills: { ath: { value: 1 }, dec: { value: 1 }, inv: { value: 1 }, prc: { value: 1 }, sur: { value: 1 } },
    tools: { navg: { value: 1, ability: "wis" }, dice: { value: 1, ability: "cha" }, water: { value: 1, ability: "wis" } }, currency: { gp: 3, sp: 4, cp: 9 }
  });
}

/** Beatrix Flint, tabaxi de la Marca del Oeste. Valor de desafío 3. */
function beatrix() {
  const who = "beatrix", m = maker(who), revolver = "icons/weapons/guns/gun-pistol-flintlock-metal.webp";
  const items = [
    m.feat("expBeatrixAgile0", "Agility", "icons/creatures/mammals/humanoid-cat-skulking-teal.webp", { activities: act("expBeatrixAgileA", "utility", "special", { range: { units: "self" }, target: self, effects: [{ _id: "expBeatrixAgileE" }] }),
      effects: [effect("expBeatrixAgileE", m.T("Agility", "Name"), "icons/creatures/mammals/humanoid-cat-skulking-teal.webp", [speed(2)], { transfer: false, text: m.T("Agility", "Text"), rounds: 1, until: ["turnEnd"] })] }),
    m.feat("expBeatrixAim000", "Aim", "icons/skills/targeting/crosshair-bars-yellow.webp", { effects: [effect("expBeatrixAimEff", m.T("Aim", "Name"), "icons/skills/targeting/crosshair-bars-yellow.webp", rollMode("attack:rwak", "dis"), { text: m.T("Aim", "Text") })] }),
    m.feat("expBeatrixCare00", "Care", "icons/environment/settlement/blacksmith.webp"),
    m.feat("expBeatrixMulti0", "Multi", "icons/skills/melee/blade-tips-triple-steel.webp", { activities: act("expBeatrixMultiA", "utility", "action", { range: { units: "self" }, target: self }) }),
    m.weapon("expBeatrixRevolv", "Revolver", revolver, { kind: "martialR", baseItem: "pistol", properties: ["amm"], damage: die(1, 10, ["piercing"]), weight: 3, gp: 250, far: [40, 120], ammo: "firearmBullet", activities: attack("expBeatrixRevolA", "ranged", 40) }),
    m.weapon("expBeatrixKnife0", "Knife", "icons/weapons/daggers/knife-green.webp", { kind: "simpleM", baseItem: "dagger", properties: ["fin", "lgt", "thr"], damage: die(1, 4, ["piercing"]), weight: 1, gp: 2, thrown: [20, 60], activities: attack("expBeatrixKnifeA", "melee", 5) }),
    m.weapon("expBeatrixClaw00", "Claw", "icons/commodities/claws/claw-canine-brown-grey.webp", { kind: "natural", properties: ["fin"], damage: die(1, 4, ["slashing"]), activities: attack("expBeatrixClawAt", "melee", 5) }),
    m.feat("expBeatrixLucky0", "Lucky", "icons/skills/targeting/crosshair-triple-strike-orange.webp", { uses: recharge, activities: save("expBeatrixLuckyA", "action", { ability: "dex", dc: 14, parts: [die(4, 6, ["bludgeoning"])], reach: 60, uses: true, target: { template: { ...inch, type: "sphere", size: "10" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true, override: false } }) }),
    m.feat("expBeatrixChat00", "Chatter", "icons/magic/control/mouth-smile-deception-purple.webp", { activities: save("expBeatrixChatAc", "bonus", { ability: "wis", dc: 13, reach: 30, fails: "expBeatrixChatEf" }),
      effects: [effect("expBeatrixChatEf", m.T("Chatter", "Name"), "icons/magic/control/mouth-smile-deception-purple.webp", rollMode("attack:all", "dis"), { transfer: false, text: m.T("Chatter", "Text"), rounds: 1, until: ["1Attack", "turnEnd"] })] }),
    m.feat("expBeatrixDodge0", "Dodge", "icons/magic/fire/explosion-embers-evade-silhouette.webp", { activities: act("expBeatrixDodgeA", "utility", "reaction", { useConditionText: ONLY.hit, range: { units: "self" }, target: self, effects: [{ _id: "expBeatrixDodgeE" }] }),
      effects: [halved("expBeatrixDodgeE", m.T("Dodge", "Name"), "icons/magic/fire/explosion-embers-evade-silhouette.webp", m.T("Dodge", "Text"))] }),
    m.armor("expBeatrixCoat00", "Coat", "icons/equipment/chest/breastplate-rivited-red.webp", 13, 45, { value: 12, kind: "light", baseItem: "studded" }),
    m.ammo("expBeatrixBullet", "Bullets", "icons/containers/ammunition/bullets-belt.webp", 0.2, 0.3, 24, "firearmBullet"),
    m.tool("expBeatrixKit000", "Kit", "icons/tools/hand/hammer-and-nail.webp", 10, 50, "tinker", "art", "int"),
    m.loot("expBeatrixOil000", "Oil", "icons/consumables/potions/bottle-round-label-cork-yellow.webp", 0.5, 2, 3),
    m.loot("expBeatrixBadge0", "Badge", "icons/commodities/treasure/token-engraved-blue.webp", 0, 5),
    m.loot("expBeatrixPoster", "Poster", "icons/sundries/documents/document-torn-diagram-tan.webp", 0, 0, 8),
    m.loot("expBeatrixLetter", "Letter", "icons/skills/social/diplomacy-writing-letter.webp", 0, 0),
    m.loot("expBeatrixList00", "List", "icons/sundries/documents/document-writing-pink.webp", 0, 0),
    m.bag("expBeatrixSatche", "Satchel", "icons/containers/bags/sack-leather-brown-green.webp", 2, { gp: 46, sp: 12, cp: 7 })
  ];
  return sheet(who, "expCastBeatrix00", items, {
    abilities: { str: ability(10), dex: ability(18, 1), con: ability(14), int: ability(14), wis: ability(12), cha: ability(16, 1) }, cr: 3, languages: ["common"],
    attributes: { ac: { calc: "default" }, hp: { value: 84, max: 84, formula: "13d8 + 26" }, movement: { walk: 30, climb: 20, units: "ft" }, senses: { darkvision: 60, units: "ft", special: "" } },
    skills: { acr: { value: 1 }, per: { value: 1 }, prc: { value: 1 }, slt: { value: 1 }, ste: { value: 1 }, sur: { value: 2 } },
    tools: { tinker: { value: 1, ability: "int" }, smith: { value: 1, ability: "int" }, leatherworker: { value: 1, ability: "dex" } }, currency: { gp: 2, sp: 1 }
  });
}

/** Lyricus Notadorada, grung bardo. Valor de desafío 2. */
function lyricus() {
  const who = "lyricus", m = maker(who), hypno = "icons/magic/control/hypnosis-mesmerism-eye.webp", drip = "icons/magic/acid/dissolve-drip-droplet-smoke.webp";
  const around = { template: { ...inch, type: "radius", size: "10" }, affects: { count: "", type: "creature", choice: true, special: "" }, prompt: true, override: false };
  const items = [
    m.feat("expLyricusAmphib", "Amphibious", "icons/creatures/fish/fish-man-eye-green.webp"),
    m.feat("expLyricusWater0", "Water", "icons/consumables/potions/bottle-round-corked-blue.webp"),
    m.feat("expLyricusLeap00", "Leap", "icons/skills/movement/feet-winged-boots-brown.webp"),
    m.feat("expLyricusSkin00", "Skin", drip, { activities: save("expLyricusSkinAc", "special", { ability: "con", dc: 12, reach: 5, fails: "expLyricusSkinEf" }), effects: [effect("expLyricusSkinEf", m.T("Skin", "Name"), drip, [aeChange("flags.midi-qol.OverTime", "override", `turn=end, saveAbility=con, saveDC=12, saveCount=1-, label="${m.T("Skin", "Name")}"`)], { transfer: false, statuses: ["poisoned"], text: m.T("Skin", "Text"), seconds: 60 })] }),
    m.feat("expLyricusMulti0", "Multi", "icons/skills/melee/blade-tips-triple-steel.webp", { activities: act("expLyricusMultiA", "utility", "action", { range: { units: "self" }, target: self }) }),
    m.weapon("expLyricusDagger", "Dagger", "icons/weapons/daggers/knife-green.webp", { kind: "simpleM", baseItem: "dagger", properties: ["fin", "lgt", "thr"], damage: die(1, 4, ["piercing"]), weight: 1, gp: 2, thrown: [20, 60],
      activities: { ...attack("expLyricusDaggAt", "melee", 5, "expLyricusDaggSv"), ...save("expLyricusDaggSv", "special", { ability: "con", dc: 12, parts: [die(2, 4, ["poison"])], reach: 5, onSave: "none", name: m.T("Skin", "Name") }) } }),
    m.feat("expLyricusSonnet", "Sonnet", "icons/skills/social/diplomacy-writing-letter.webp", { activities: save("expLyricusSonnAc", "action", { ability: "wis", dc: 14, parts: [die(3, 6, ["psychic"])], reach: 60, onSave: "none" }) }),
    m.feat("expLyricusInspir", "Inspire", "icons/magic/light/explosion-star-glow-yellow.webp", { uses: { max: "3", spent: 0, recovery: [{ period: "day", formula: "", type: "recoverAll" }] },
      activities: act("expLyricusInspAc", "utility", "bonus", { consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: {} }], scaling: { allowed: false, max: "" }, spellSlot: true }, roll: { formula: "1d8", name: "", prompt: false, visible: false }, range: range(60), target: one("ally") }) }),
    m.feat("expLyricusEyes00", "Eyes", hypno, { activities: save("expLyricusEyesAc", "bonus", { ability: "wis", dc: 14, reach: 30, fails: "expLyricusEyesEf" }), effects: [effect("expLyricusEyesEf", m.T("Eyes", "Name"), hypno, [], { transfer: false, statuses: ["charmed"], text: m.T("Eyes", "Text"), rounds: 1, until: ["turnEnd"] })] }),
    m.feat("expLyricusAngry0", "Tantrum", "icons/magic/sonic/explosion-shock-sound-wave.webp", { uses: recharge, activities: save("expLyricusAngryA", "reaction", { ability: "con", dc: 14, parts: [die(2, 8, ["thunder"])], reach: 10, target: around, uses: true, only: ONLY.hurt }) }),
    m.armor("expLyricusDouble", "Doublet", "icons/equipment/chest/coat-collared-red-gold.webp", 10, 10, { value: 11, kind: "light", baseItem: "leather" }),
    m.tool("expLyricusLute00", "Lute", "icons/tools/instruments/lute-gold-brown.webp", 2, 35, "lute", "music", "cha"),
    m.loot("expLyricusHorn00", "Horn", "icons/tools/instruments/horn-flared-wood.webp", 2, 3),
    m.loot("expLyricusFrog00", "Frog", "icons/creatures/amphibians/frog-confused-green-blue.webp", 0.1, 0),
    m.loot("expLyricusSongs0", "Songs", "icons/sundries/books/book-worn-brown.webp", 2, 0),
    m.loot("expLyricusNames0", "Names", "icons/sundries/documents/document-torn-diagram-tan.webp", 1, 0),
    m.loot("expLyricusPoems0", "Poems", "icons/sundries/documents/document-writing-pink.webp", 4, 0),
    m.loot("expLyricusWax000", "Wax", "icons/consumables/potions/bottle-round-label-cork-yellow.webp", 0.1, 1),
    m.bag("expLyricusPurse0", "Purse", "icons/containers/bags/coinpouch-simple-leather-tan.webp", 0.5, { gp: 11, sp: 23, cp: 40 })
  ];
  return sheet(who, "expCastLyricus00", items, {
    abilities: { str: ability(8), dex: ability(16, 1), con: ability(14), int: ability(12), wis: ability(10), cha: ability(18, 1) }, cr: 2, languages: ["common"], size: "sm", immune: ["poison"], unaffected: ["poisoned"],
    attributes: { ac: { calc: "default" }, hp: { value: 66, max: 66, formula: "12d6 + 24" }, movement: { walk: 25, climb: 25, swim: 25, units: "ft" }, senses: { units: "ft", special: "" } },
    skills: { acr: { value: 1 }, per: { value: 1 }, prc: { value: 1 }, prf: { value: 2 }, sur: { value: 2 } },
    tools: { lute: { value: 1, ability: "cha" }, horn: { value: 1, ability: "cha" } }, currency: { sp: 6, cp: 12 }
  });
}

/** Trece, forjado viejo, cartomante y clérigo de Tymora. Valor de desafío 11; lanza conjuros como clérigo de nivel 11 (SPELLS). */
function trece() {
  const who = "trece", m = maker(who), deck = "icons/sundries/gaming/playing-cards.webp", nameless = "icons/magic/death/skull-humanoid-white-blue.webp";
  const spellAttack = (id, reach, parts) => act(id, "attack", "action", { attack: { ability: "wis", bonus: "", critical: { threshold: null }, flat: false, type: { value: "ranged", classification: "spell" } }, damage: { critical: { bonus: "" }, includeBase: false, parts }, range: range(reach), target: one() });
  const daily = (max) => ({ max: String(max), spent: 0, recovery: [{ period: "day", formula: "", type: "recoverAll" }] }), spends = { targets: [{ type: "itemUses", target: "", value: "1", scaling: {} }], scaling: { allowed: false, max: "" }, spellSlot: true };
  const rolls = (id, activation, formula, target = one(), reach = 60) => act(id, "utility", activation, { ...(activation === "reaction" ? { useConditionText: ONLY.byHand } : {}), consumption: spends, roll: { formula, name: "", prompt: false, visible: false }, range: target === self ? { units: "self" } : range(reach), target });
  const old = m.feat("expTreceMaint000", "Maintenance", "icons/commodities/tech/cog-steel.webp");
  // Modelo viejo: piezas caras y hacen falta otras manos (feats.mjs lo lee de aquí).
  old.flags[MODULE_ID].maint = { gp: 10, hands: true, ask: "Cast.trece.Help" };
  const items = [
    m.feat("expTreceResilien", "Resilience", "icons/magic/defensive/armor-shield-barrier-steel.webp"),
    m.feat("expTreceSentry00", "Sentry", "icons/magic/perception/eye-ringed-green.webp"),
    old,
    m.feat("expTreceThirdEye", "ThirdEye", "icons/magic/perception/hand-eye-fire-blue.webp"),
    m.feat("expTreceCasting0", "Spellcasting", "icons/magic/perception/orb-crystal-ball-scrying-blue.webp"),
    m.feat("expTreceMulti000", "Multi", "icons/sundries/gaming/playing-cards-black.webp", { activities: act("expTreceMultiAct", "utility", "action", { range: { units: "self" }, target: self }) }),
    m.feat("expTreceCard0000", "Card", deck, { activities: spellAttack("expTreceCardAct0", 90, [die(3, 8, ["radiant"], "@abilities.wis.mod")]) }),
    m.weapon("expTreceFist0000", "Fist", "icons/equipment/hand/gauntlet-armored-steel-grey.webp", { kind: "natural", damage: die(1, 10, ["bludgeoning"]), activities: attack("expTreceFistAct0", "melee", 5) }),
    m.feat("expTreceSpread00", "Spread", "icons/magic/holy/projectiles-blades-salvo-yellow.webp", { uses: recharge, activities: save("expTreceSpreadAc", "action", { ability: "dex", dc: 17, parts: [die(8, 8, ["radiant"])], reach: 90, uses: true, target: { template: { ...inch, type: "sphere", size: "15" }, affects: { count: "", type: "creature", choice: true, special: "" }, prompt: true, override: false } }) }),
    m.feat("expTreceNameless", "Nameless", nameless, { uses: daily(1), activities: save("expTreceNamelesA", "action", { ability: "con", dc: 17, parts: [die(10, 8, ["necrotic"])], reach: 60, fails: "expTreceNamelesE", uses: true }),
      effects: [effect("expTreceNamelesE", m.T("Nameless", "Name"), nameless, [aeChange("system.traits.di.value", "add", "healing")], { transfer: false, text: m.T("Nameless", "Text"), rounds: 2, until: ["turnEndSource"] })] }),
    m.feat("expTreceSleeve00", "Sleeve", "icons/sundries/gaming/playing-cards-grey.webp", { uses: daily(2), activities: rolls("expTreceSleeveAc", "special", "1d20") }),
    m.feat("expTreceForeseen", "Foreseen", "icons/magic/perception/eye-ringed-glow-angry-teal.webp", { uses: daily(3), activities: act("expTreceForeseeA", "utility", "reaction", { useConditionText: ONLY.hurt, consumption: spends, range: { units: "self" }, target: self, effects: [{ _id: "expTreceForeseeE" }] }),
      effects: [halved("expTreceForeseeE", m.T("Foreseen", "Name"), "icons/magic/perception/eye-ringed-glow-angry-teal.webp", m.T("Foreseen", "Text"))] }),
    m.feat("expTreceLuck0000", "Luck", "icons/magic/control/buff-luck-fortune-green-gold.webp", { uses: daily(3), activities: rolls("expTreceLuckAct0", "reaction", "1d6") }),
    m.tool("expTreceDeck0000", "Deck", deck, 0, 0, "card", "game", "wis"),
    m.loot("expTreceCoin0000", "Coin", "icons/commodities/currency/coin-engraved-sun-smile-copper.webp", 0, 1),
    m.loot("expTreceHat00000", "Hat", "icons/equipment/head/hat-belted-simple.webp", 1, 5),
    m.loot("expTreceCape0000", "Cape", "icons/equipment/back/cloak-collared-feathers-green.webp", 4, 30),
    m.tool("expTreceKit00000", "Kit", "icons/tools/hand/wrench-steel.webp", 10, 50, "tinker", "art", "int"),
    m.loot("expTreceParts000", "Parts", "icons/commodities/tech/cog-bronze.webp", 1, 10, 3),
    m.loot("expTreceVials000", "Vials", "icons/consumables/potions/bottle-round-corked-blue.webp", 0.5, 25, 2),
    m.loot("expTreceContract", "Contract", "icons/sundries/documents/document-torn-diagram-tan.webp", 0, 0),
    m.loot("expTreceDrawing0", "Drawing", "icons/sundries/documents/document-writing-pink.webp", 0, 0),
    m.bag("expTrecePurse000", "Purse", "icons/containers/bags/coinpouch-simple-leather-brown.webp", 1, { gp: 60, sp: 15 })
  ];
  return sheet(who, "expCastTrece0000", items, {
    abilities: { str: ability(16), dex: ability(14), con: ability(18, 1), int: ability(14), wis: ability(20, 1), cha: ability(12, 1) }, cr: 11, languages: ["common", "cant"], resist: ["poison"],
    attributes: { ac: { flat: 18, calc: "natural" }, hp: { value: 187, max: 187, formula: "22d8 + 88" }, movement: { walk: 30, units: "ft" }, senses: { truesight: 30, units: "ft", special: "" }, spellcasting: "wis", spell: { level: 11 } },
    spells: Object.fromEntries([4, 3, 3, 3, 2, 1].map((value, i) => [`spell${i + 1}`, { value, override: null }])),
    skills: { arc: { value: 1 }, dec: { value: 1 }, ins: { value: 2 }, prc: { value: 1 }, rel: { value: 1 }, sur: { value: 1 } },
    tools: { tinker: { value: 1, ability: "int" }, card: { value: 1, ability: "wis" } }, currency: { gp: 5, sp: 2 }
  });
}
/** Los conjuros preparados de cada ficha: id en el compendio «Spells (SRD)» de dnd5e y nombre (cast-pack.mjs los copia). */
export const SPELLS = Object.freeze({ trece: Object.freeze({
  P7mF2MxSuVJwHRRY: "Guidance", n9pJzTDsAwQxJVRl: "Sacred Flame", "8zT7njvqbpXs4Cel": "Spare the Dying", MUO1uYN7JR1hm4dR: "Thaumaturgy",
  "8dzaICjGy6mTUaUr": "Bless", arzCrMRgcNiQuh43: "Command", ghXTfe7sgCbgf1Q8: "Detect Magic", "7buEm5KhI5lP8m1z": "Guiding Bolt", o8Dh7fblk1d16tnO: "Healing Word",
  "4v2H3hHb3Ph9XLNd": "Augury", F0GsG0SJzsIOacwV: "Lesser Restoration", SleYkHovQ8NagmeV: "Locate Object", JbxsYXxSOTZbf9I0: "Spiritual Weapon", CylBa7jR8DSbo8Z3: "Zone of Truth",
  cg50KpBkBdPK6vPL: "Clairvoyance", "15Fa6q1nH27XfbR8": "Dispel Magic", LmRHHMtplpxr9fX6: "Revivify", uCud2s4TjMfjiXUb: "Spirit Guardians",
  ImlCJQwR1VL40Qem: "Arcane Eye", pxpb2eOB6bv4phAf: "Banishment", XqzXSKNR75ZdYTA9: "Divination", gXtzz9t1DTzJeLr4: "Locate Creature",
  d54VDyFulD9xxY7J: "Commune", "5e1xTohkzqFqbYH4": "Flame Strike", W4Qx5z0id6da0vqg: "Legend Lore", fVbCxFRaORalHB20: "Scrying",
  cYI4RNNjI5GAmLhy: "Find the Path", XzkJpE6XpZfKjODD: "True Seeing"
}) });

/** Lo que tienen todas las fichas: arte, token, biografía (con lo que calla y lo que ni él sabe, solo para el DJ) y textos. */
const BIO = Object.freeze(["Look", "Manner", "Past", "Wants", "Knows", "Hides", "Truth", "Clues", "Ends", "Others", "Play"]);
function sheet(who, _id, items, { cr, languages, currency = {}, size = "med", immune = [], unaffected = [], resist = [], ...system }) {
  const eyes = system.attributes.senses.darkvision ?? system.attributes.senses.truesight, C = (k) => loc(`Cast.${who}.${k}`), sec = (k) => `<h3>${esc(C(`Bio.${k}.Title`))}</h3>${prose(C(`Bio.${k}.Text`))}`;
  return {
    _id, name: C("Name"), type: "npc", img: `${CAST_ART}/${who}.webp`, items, effects: [], ownership: { default: 0 }, flags: { [MODULE_ID]: { cast: who } },
    prototypeToken: { name: C("Name"), displayName: 20, displayBars: 20, actorLink: true, disposition: 1, width: 1, height: 1, texture: { src: `${CAST_ART}/${who}-token.webp` }, bar1: { attribute: "attributes.hp" }, ...(eyes ? { sight: { enabled: true, range: eyes, visionMode: "darkvision" } } : {}) },
    system: { ...system,
      details: { alignment: C("Alignment"), type: { value: "humanoid", subtype: C("Subtype"), swarm: "", custom: "" }, cr,
        biography: { value: BIO.map(sec).join(""), public: p(C("Public")) }, ideal: C("Ideal"), bond: C("Bond"), flaw: C("Flaw") },
      traits: { size, languages: { value: languages, custom: C("Language") }, di: { value: immune, bypasses: [], custom: "" }, dr: { value: resist, bypasses: [], custom: "" }, ci: { value: unaffected, custom: "" } }, currency: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0, ...currency }, source }
  };
}

const CAST = Object.freeze({ roshan, beatrix, lyricus, trece });
/** Quién tiene ficha propia. */
export const CAST_KEYS = Object.freeze(Object.keys(CAST));
/** Los documentos del compendio de personajes, en el idioma de quien lo pone al día. */
export const castDocs = () => CAST_KEYS.map(k => CAST[k]());
/** Id de su ficha en el compendio, o null si no tiene. */
export const castId = (key) => (Object.hasOwn(CAST, key) ? CAST[key]()._id : null);
