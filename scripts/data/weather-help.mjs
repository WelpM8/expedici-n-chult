/**
 * Qué equipo de viaje ayuda en cada apuro del clima (1.57.0). Datos puros: los lee `gear-help.mjs`.
 *
 * Por apuro (clave de `SCENES` o de los botones de `weather-day.mjs`), una lista de ayudas:
 *  · `gear`: clave de `SHELTER_GEAR_BY_KEY`, o `rope` (una cuerda cualquiera).
 *  · `give`: `adv` (ventaja en la prueba o la salvación), `half` (la mitad del daño o de lo que se pierde) o `immune`
 *    (sin daño).
 *  · `self`: solo si lo lleva quien tira. Sin él, basta con que lo lleve alguien del grupo.
 *  · `spend`: gasta un uso, y solo cuando sirve de algo.
 * Una ayuda de cada tipo por apuro: primero, la que no se gasta. Lo que hace cada objeto va también en su texto.
 */
const help = (gear, give, opts = {}) => Object.freeze({ gear, give, ...opts });
const SPEND = { spend: true }, SELF = { self: true };

export const GEAR_HELP = Object.freeze({
  // Lo que cae
  treefall: [help("shellShield", "half", SPEND)],
  hail: [help("shellShield", "half", SPEND)],
  rockfall: [help("shellShield", "half", SPEND)],
  lightningStrike: [help("waxCloak", "half", SELF)],
  // El suelo
  crevasse: [help("probePole", "adv"), help("boneGrapnel", "half")],
  sinkhole: [help("probePole", "adv"), help("boneGrapnel", "half")],
  geyser: [help("fireBlanket", "half", SELF)],
  slog: [help("probePole", "adv")],
  ford: [help("boneGrapnel", "adv"), help("rope", "adv"), help("dryCanister", "half"), help("warWagon", "half")],
  // El río y el mar
  squall: [help("stormHarness", "adv"), help("samRum", "adv", SPEND), help("canoeFloats", "half")],
  waterspout: [help("stormHarness", "adv"), help("samRum", "adv", SPEND), help("canoeFloats", "half")],
  bore: [help("samRum", "adv", SPEND), help("canoeFloats", "half")],
  whirlpool: [help("samRum", "adv", SPEND), help("canoeFloats", "half")],
  // El fuego y la sed
  firebreak: [help("jungleMachete", "adv"), help("waterBeads", "adv", SPEND), help("fireBlanket", "half")],
  dryWell: [help("chultTarp", "adv")],
  secureCamp: [help("chultTarp", "adv")],
  dew: [help("chultTarp", "adv")],
  // Lo que se come la comida
  ants: [help("antAsh", "adv", SPEND), help("warWagon", "half")],
  locustPlague: [help("antAsh", "adv", SPEND), help("warWagon", "half")],
  beeHive: [help("citronellaLamp", "adv"), help("mosquitoNet", "half", SELF)],
  mushrooms: [help("pureStomach", "immune", { ...SELF, ...SPEND })],
  // Lo que engaña
  mirage: [help("obsidianCompass", "adv"), help("jungleGoggles", "adv")],
  lostInFog: [help("boneWhistle", "adv")],
  whispers: [help("savrasAmulet", "adv", SELF)],
  darkNoon: [help("savrasAmulet", "adv", SELF)],
  grave: [help("savrasAmulet", "adv")],
  sporeNightmare: [help("sporeMask", "adv", SELF), help("savrasAmulet", "adv", SELF)]
});
