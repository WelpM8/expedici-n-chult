/**
 * Active Effects automáticos para las hierbas de Hamund's Herbalism Handbook.
 * Compatibles con Foundry v14 (type: "base" y aeChange), dnd5e 6.1+, Midi-QOL, AC5e y Nik's.
 */
import { MODULE_ID } from "../constants.mjs";
import { aeChange } from "../compat.mjs";
import { herbIconFor } from "./hamund-herbs.mjs";
import { WHEN, noRollModes, rollMode, rollWhen } from "../roll-modes.mjs";

const H = 3600;
const M = 60;

/**
 * Definición de efectos automáticos por ID de hierba:
 * - seconds: duración en segundos
 * - changes(actor): array de cambios ActiveEffect
 * - roll: { adv?: [...], dis?: [...], noAdvDis?: true } para ganchos dnd5e/AC5e/Nik's cuando no hay Midi
 */
export const HERB_EFFECT_SPECS = Object.freeze({
  elvenLeaf: { seconds: 4 * H, changes: () => [] },
  icestoneTrunk: { seconds: 4 * H, changes: () => [] },
  magicMistletoe: { seconds: 4 * H, changes: () => [] },
  icicleMoss: { seconds: 1 * H, changes: () => [] },
  goldenPine: { seconds: 1 * H, changes: () => [] },
  sungi: { seconds: 1 * H, changes: () => [] },
  silverRoot: { seconds: 1 * H, changes: () => [] },
  jellyfishVine: { seconds: 1 * H, changes: () => [] },
  fireFlower: { seconds: 1 * H, changes: () => [] },
  echoWood: { seconds: 1 * H, changes: () => [] },
  corpseHands: { seconds: 1 * H, changes: () => [] },
  peacekeepersLily: { seconds: 1 * H, changes: () => [] },
  basiliskTongue: { seconds: 10 * M, changes: () => [] },
  mudBane: { seconds: 10 * M, changes: () => [] },
  naturesCurse: { seconds: 10 * M, changes: () => [] },

  // ── Ártico ──
  crystalFruit: {
    seconds: 10 * M,
    changes: (actor) => {
      const out = [aeChange("system.attributes.movement.speeds.walk", "multiply", "0.5")];
      if (Number(actor?.system?.attributes?.ac?.value ?? 10) < 15) {
        out.push(aeChange("system.attributes.ac.calc", "override", "flat"), aeChange("system.attributes.ac.flat", "override", "15"));
      }
      return out;
    }
  },
  winterlightBloom: {
    seconds: 4 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "cold")]
  },

  // ── Cuevas ──
  titansField: {
    seconds: 8 * H,
    changes: () => [
      aeChange("system.attributes.senses.tremorsense", "upgrade", "60"),
      ...rollMode("skill:prc", "adv"),
      ...rollMode("skill:ins", "adv")
    ],
    roll: { adv: ["skill:prc", "skill:ins"] }
  },
  creepersFolly: {
    seconds: 4 * H,
    changes: () => [
      ...rollMode("init", "adv")
    ]
  },
  brighteyeCarrots: {
    seconds: 8 * H,
    changes: () => [aeChange("system.attributes.senses.darkvision", "upgrade", "60")]
  },
  flumphFungi: {
    seconds: 4 * H,
    changes: () => [...rollMode("skill:ins", "adv")],
    roll: { adv: ["skill:ins"] }
  },
  gloomsCloak: {
    seconds: 4 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "radiant")]
  },
  purpleWormBulb: {
    seconds: 4 * H,
    changes: (actor) => {
      const out = [
        aeChange("system.attributes.movement.speeds.burrow", "upgrade", "20"),
        aeChange("system.attributes.senses.tremorsense", "upgrade", "60")
      ];
      if (Number(actor?.system?.attributes?.ac?.value ?? 10) < 18) {
        out.push(aeChange("system.attributes.ac.calc", "override", "flat"), aeChange("system.attributes.ac.flat", "override", "18"));
      }
      return out;
    }
  },

  // ── Costa ──
  glideWeed: {
    seconds: 4 * H,
    changes: (actor) => {
      const walk = Number(actor?.system?.attributes?.movement?.speeds?.walk ?? actor?.system?.attributes?.movement?.walk ?? 30) || 30;
      return [aeChange("system.attributes.movement.speeds.swim", "upgrade", String(walk))];
    }
  },
  seaSoap: {
    seconds: 4 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "acid")]
  },
  sailorsOmen: {
    seconds: 8 * H,
    changes: () => [
      aeChange("system.traits.di.value", "add", "poison"),
      aeChange("system.traits.ci.value", "add", "poisoned")
    ]
  },

  // ── Desierto ──
  stickyFig: {
    seconds: 1 * H,
    changes: (actor) => {
      const walk = Number(actor?.system?.attributes?.movement?.speeds?.walk ?? actor?.system?.attributes?.movement?.walk ?? 30) || 30;
      return [aeChange("system.attributes.movement.speeds.climb", "upgrade", String(walk))];
    }
  },
  tlincalliThorn: {
    seconds: 4 * H,
    changes: () => [aeChange("system.attributes.ac.bonus", "add", "1")]
  },
  rageroot: {
    seconds: 10 * M,
    changes: () => [
      aeChange("system.traits.ci.value", "add", "stunned"),
      aeChange("system.traits.ci.value", "add", "frightened"),
      aeChange("system.traits.ci.value", "add", "charmed")
    ]
  },
  embergrass: {
    seconds: 1 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "fire")]
  },

  // ── Bosque / Jungla ──
  goldenTruffle: {
    seconds: 4 * H,
    changes: (actor) => {
      const lvl = Math.max(1, Number(actor?.system?.details?.level ?? 1));
      return [aeChange("system.attributes.hp.tempmax", "add", String(lvl * 2))];
    }
  },
  dryadsSecret: {
    seconds: 4 * H,
    changes: () => [...rollMode("skill:per", "adv")],
    roll: { adv: ["skill:per"] }
  },
  speedApple: {
    seconds: 4 * H,
    changes: () => [aeChange("system.attributes.movement.speeds.walk", "add", "10")]
  },
  mordenkainensMint: {
    seconds: 10 * M,
    changes: () => [
      ...rollMode("concentration", "adv")
    ],
    roll: { adv: ["concentration"] }
  },
  steelwoodSap: {
    seconds: 4 * H,
    changes: (actor) => {
      const out = [
        aeChange("system.traits.dr.value", "add", "bludgeoning"),
        aeChange("system.traits.dr.value", "add", "piercing"),
        aeChange("system.traits.dr.value", "add", "slashing"),
        aeChange("system.traits.dr.bypasses", "add", "mgc")
      ];
      if (Number(actor?.system?.attributes?.ac?.value ?? 10) < 18) {
        out.push(aeChange("system.attributes.ac.calc", "override", "flat"), aeChange("system.attributes.ac.flat", "override", "18"));
      }
      return out;
    }
  },

  // ── Pradera ──
  shunflower: {
    seconds: 4 * H,
    changes: () => [...rollMode("check:cha", "dis")],
    roll: { dis: ["check:cha"] }
  },
  musicalFruit: {
    seconds: 1 * H,
    changes: () => [...rollMode("skill:prf", "adv")],
    roll: { adv: ["skill:prf"] }
  },
  shepherdsSoap: {
    seconds: 4 * H,
    changes: () => [...rollMode("skill:ani", "adv")],
    roll: { adv: ["skill:ani"] }
  },
  spectrumRose: {
    seconds: 4 * H,
    changes: () => ["str", "dex", "con", "int", "wis", "cha"].map(a => aeChange(`system.abilities.${a}.proficient`, "upgrade", "1"))
  },
  heartstopperWeed: {
    seconds: 1 * H,
    changes: () => [
      ...noRollModes()
    ],
    roll: { noAdvDis: true }
  },
  numbingBush: {
    seconds: 1 * H,
    changes: () => [
      ...rollMode("save:dex", "dis"),
      ...rollMode("check:dex", "dis"),
      aeChange("flags.midi-qol.OverTime", "add", "turn=start,damageRoll=8,damageType=temphp,label=Arbusto adormecedor")
    ],
    roll: { dis: ["save:dex", "check:dex"] }
  },
  trackersLeaf: {
    seconds: 10 * M,
    changes: () => [...rollMode("skill:prc", "adv")],
    roll: { adv: ["skill:prc"] }
  },
  grounderSeed: {
    seconds: 4 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "lightning")]
  },
  twiceBlessedClover: {
    seconds: 6,
    changes: () => [...rollMode("all", "adv")],
    roll: { adv: ["all"] }
  },

  // ── Montaña ──
  mountainHeartGinseng: {
    seconds: 8 * H,
    changes: () => [...rollMode("save:con", "adv")],
    roll: { adv: ["save:con"] }
  },
  ironleafThicket: {
    seconds: 4 * H,
    changes: () => [aeChange("system.attributes.ac.bonus", "add", "2")]
  },
  rumbleCotton: {
    seconds: 4 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "thunder")]
  },

  // ── Pantano ──
  trollsSnot: {
    seconds: 8 * H,
    changes: () => [...rollMode("skill:ath", "adv")],
    roll: { adv: ["skill:ath"] }
  },
  hagsHair: {
    seconds: 24 * H,
    changes: () => [aeChange("system.traits.ci.value", "add", "diseased")]
  },
  graveRoot: {
    seconds: 4 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "necrotic")]
  },

  // ── Plants and Fungi of the Realms (efectos automatizados) ──
  silverleaf: { seconds: 10 * M, changes: () => [] },
  specterflower: { seconds: 1 * H, changes: () => [] },
  bloodrootRealms: {
    seconds: 2 * H,
    changes: () => [aeChange("system.abilities.con.bonuses.save", "add", "2")]
  },
  twilightBirch: { seconds: 1 * H, changes: () => [] },
  crimsonLadies: { seconds: 3 * H, changes: () => [] },
  rubyBlushrose: {
    seconds: 7 * M,
    changes: () => [
      ...rollMode("save:con", "dis"),
      ...rollMode("save:wis", "dis")
    ],
    roll: { dis: ["save:con", "save:wis"] }
  },
  mallowTea: { seconds: 1 * H, changes: () => [] },
  dathlilPetals: { seconds: 1 * H, changes: () => [] },
  goldenweb: { seconds: 1 * H, changes: () => [] },
  allathorneTea: { seconds: 1 * H, changes: () => [] },
  calithilWine: { seconds: 1 * H, changes: () => [] },
  stonewortPaste: {
    seconds: 12 * M,
    changes: () => [aeChange("system.attributes.ac.bonus", "add", "1")]
  },
  spellbane: {
    seconds: 6 * H,
    changes: () => [rollWhen("save:all", "adv", WHEN.spell)]
  },
  aadarna: { seconds: 1 * H, changes: () => [] },

  // ── The Barovian Plant Companion (efectos automatizados) ──
  wolftail: {
    seconds: 8 * H,
    changes: () => [...rollMode("skill:sur", "adv")],
    roll: { adv: ["skill:sur"] }
  },
  underbridgeCrista: {
    seconds: 8 * H,
    changes: () => [...rollMode("skill:ste", "dis")],
    roll: { dis: ["skill:ste"] }
  },
  heatberryBush: {
    seconds: 1 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "cold")]
  },
  sunkenMaple: {
    seconds: 2 * H,
    changes: () => [aeChange("system.abilities.cha.bonuses.check", "add", "2")]
  },
  roeyenWort: {
    seconds: 8 * H,
    changes: () => [aeChange("system.attributes.senses.darkvision", "upgrade", "60")]
  },
  vayaGrass: {
    seconds: 1 * M,
    changes: () => [...rollMode("check:int", "adv")],
    roll: { adv: ["check:int"] }
  },
  dragonsBreathBarovia: {
    seconds: 1 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "cold")]
  },
  gravelsCompanion: {
    seconds: 24 * H,
    changes: () => [aeChange("system.attributes.movement.speeds.walk", "add", "10")]
  },
  apparativeBlossom: { seconds: 1 * M, changes: () => [] },

  // ── A Botanical Guide to Barovia (efectos automatizados) ──
  screamvine: {
    seconds: 8 * H,
    changes: () => [rollWhen("save:con", "adv", "/disease|enferm/i.test(activity?.name ?? item?.name ?? '')")]
  },
  woodcress: {
    seconds: 2 * H,
    changes: () => [rollWhen("save:wis", "dis", "/charm|hechiz/i.test(activity?.name ?? item?.name ?? '')")]
  },
  daydreamerPeony: { seconds: 1 * M, changes: () => [] },

  faeRingMushroom: {
    seconds: 8 * H,
    changes: () => [
      aeChange("system.abilities.wis.bonuses.check", "add", "1"),
      aeChange("system.abilities.wis.bonuses.save", "add", "1")
    ]
  },



  // ── Herbal Medicine ──
  hmAllnight: {
    exhaustOnEnd: 1,
    seconds: 8 * H,
    changes: () => [...rollMode("ability", "dis")],
    roll: { dis: ["check:all"] }
  },
  hmAmbrosia: {
    seconds: 1 * H,
    changes: () => [aeChange("system.traits.dr.value", "add", "necrotic")]
  },
  hmAntiplague: {
    seconds: 1 * H,
    changes: () => []
  },
  hmBarbarianChew: {
    seconds: 1 * M,
    changes: () => [
      ...rollMode("check:str", "adv"),
      ...rollMode("save:str", "adv"),
      aeChange("system.bonuses.mwak.damage", "add", "2")
    ],
    roll: { adv: ["check:str", "save:str"] }
  },
  hmBeastScent: {
    seconds: 1 * H,
    changes: () => [...rollMode("skill:ani", "adv")],
    roll: { adv: ["skill:ani"] }
  },
  hmClearEar: {
    seconds: 6 * H,
    changes: () => [
      ...rollMode("check:int", "adv"),
      ...rollMode("skill:prc", "adv"),
      ...rollMode("check:cha", "dis")
    ],
    roll: { adv: ["check:int", "skill:prc"], dis: ["check:cha"] }
  },
  hmFlayleaf: {
    exhaustOnEnd: 1,
    seconds: 1 * H,
    changes: () => [...rollMode("check:wis", "dis")],
    roll: { dis: ["check:wis"] }
  },
  hmHobgoblinDraught: {
    seconds: 10 * M,
    changes: () => [aeChange("system.traits.ci.value", "add", "frightened")]
  },
  hmHoundsBlood: {
    seconds: 1 * H,
    changes: () => [...rollMode("skill:prc", "adv")],
    roll: { adv: ["skill:prc"] }
  },
  hmCamouflageLichen: {
    seconds: 72 * H,
    changes: () => [...rollMode("skill:ste", "adv")],
    roll: { adv: ["skill:ste"] }
  },
  hmMellowroot: {
    seconds: 1 * H,
    changes: () => []
  },
  hmPoppyTears: {
    exhaustOnEnd: 1,
    seconds: 1 * H,
    changes: () => [
      ...rollMode("attack:mwak", "adv"),
      ...rollMode("check:str", "adv")
    ],
    roll: { adv: ["check:str", "attack:str"] }
  },
  hmSeeingSlime: {
    seconds: 1 * H,
    changes: () => [aeChange("system.attributes.senses.darkvision", "upgrade", "30")]
  },
  hmMeditationTea: {
    seconds: 10 * M,
    changes: () => []
  },
  hmTwitchTonic: {
    seconds: 1 * H,
    changes: () => []
  },
  hmTrollStyptic: {
    seconds: 1 * M,
    changes: () => [aeChange("flags.midi-qol.OverTime", "override", "turn=start,damageRoll=2,damageType=healing,label=Estíptico de trol")]
  },
  hmWinterbite: {
    seconds: 1 * H,
    changes: () => [...rollMode("skill:prc", "adv")],
    roll: { adv: ["skill:prc"] }
  }
});

/** Construye los datos del ActiveEffect para una hierba de Hamund, o null si no aplica efecto pasivo en ficha. */
export function buildHerbEffectData(actor, spec) {
  if (!actor || !spec) return null;
  const def = HERB_EFFECT_SPECS[spec.id];
  if (!def) return null;
  const isV14 = (Number(globalThis.game?.release?.generation) || 14) >= 14;
  return {
    name: `Hierba: ${spec.name}`,
    ...(isV14 ? { type: "base" } : {}),
    img: spec.img || herbIconFor(spec),
    origin: actor.uuid ?? null,
    disabled: false,
    duration: { seconds: def.seconds },
    changes: def.changes(actor),
    flags: {
      [MODULE_ID]: {
        hamundEffect: spec.id,
        hmExhaustOnEnd: def.exhaustOnEnd ?? 0,
        roll: def.roll ?? null
      }
    }
  };
}

/** Calcula ventaja/desventaja activa por hierbas de Hamund (cuando no hay Midi-QOL). */
export function hamundRollState(actor, type, { ability = null, skill = null } = {}) {
  const out = { adv: false, dis: false, noAdvDis: false };
  for (const e of actor?.effects ?? []) {
    if (e.disabled) continue;
    const roll = e.flags?.[MODULE_ID]?.roll;
    if (!roll) continue;
    if (roll.noAdvDis) out.noAdvDis = true;
    const match = (list) => (list ?? []).some(k =>
      k === "all"
      || (type === "concentration" && k === "concentration")
      || (type === "skill" && skill && k === `skill:${skill}`)
      || (type === "check" && ability && k === `check:${ability}`)
      || (type === "skill" && ability && k === `check:${ability}`) || ((type === "check" || type === "skill") && k === "check:all")
      || (type === "save" && ability && k === `save:${ability}`) || (type === "attack" && ability && k === `attack:${ability}`)
    );
    if (match(roll.adv)) out.adv = true;
    if (match(roll.dis)) out.dis = true;
  }
  return out;
}
