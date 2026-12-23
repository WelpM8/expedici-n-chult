/**
 * Qué criaturas trae cada suceso del clima: expresión que se busca en los nombres de la tabla de la zona (en español) y en
 * las páginas de encuentros de la aventura (en inglés). Datos puros.
 */
const T = {
  dead: "zombi|necr[oó]fago|ghoul|ghast|wight|specter|skeleton|undead",
  spirits: "will-o|specter|eblis",
  sky: "pterafolk|pteranodon|quetzalcoatlus|aarakocra",
  swarm: "swarm|insect|enjambre|stirge|wasp",
  water: "cocodrilo|crocodile|hombres lagarto|lizardfolk|constrictor|giant frog|snapping turtle",
  fire: "magmin|mephit|firenewt",
  herd: "triceratops|brontosaur|hadrosaur|stegosaur|ankylosaur|tiranosaurio$|tyrannosaurus$|alosaurio|allosaurus|rhinoceros",
  fungus: "vegepygm|yellow musk|mont[ií]culo andante|shambling|violet",
  plants: "enredadera|assassin vine|mantrap|tri-flower|plantas raras|rare plant",
  night: "tigre|tiger|kamadan|wereboar|weretiger|girall",
  fey: "chwinga|faerie dragon|almiraj",
  mist: "bruma m[aá]gica|mad monkey mist|flying monkey|eblis"
};
export const WEATHER_ENCOUNTERS = Object.freeze(Object.fromEntries(Object.entries({
  graveChill: T.dead, bloodMoon: `${T.night}|${T.dead}`, darkNoon: T.night, whisperFog: T.spirits, denseFog: T.mist, miasma: T.mist,
  thermals: T.sky, cloudSea: T.sky, antMarch: T.swarm, insects: T.swarm, bloodSwarm: T.swarm, locustStorm: T.swarm, dragonflies: T.water,
  flashFlood: T.water, floodedForest: T.water, swampTide: T.water, leechMonsoon: T.water, deluge: T.water, riverBore: T.water, fishRain: T.water, turtleNight: T.water,
  dryWell: T.water, heatwave: T.water, wildfire: `${T.herd}|${T.fire}`, giantMigration: T.herd, earthTremor: T.herd,
  boilingGround: T.fire, emberRain: T.fire, volcanicAsh: T.fire, ashSquall: T.fire, volcanoGlow: T.fire,
  spores: T.fungus, feverSpore: T.fungus, blackMold: T.fungus, mushroomFlush: T.fungus, jungleBloom: `${T.plants}|${T.fey}`,
  butterflyRiver: T.fey, rainbow: T.fey, bioluminescence: T.fey, saintElmo: T.fey
}).map(([k, v]) => [k, new RegExp(v, "i")])));
/** De cada cien encuentros con un suceso así, los que trae el tiempo. */
export const WEATHER_ENCOUNTER_CHANCE = 40;
