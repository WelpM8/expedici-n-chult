/**
 * Qué lugares del mapa conoce cada guía (1.81.0). Datos puros: el nombre de cada lugar, en `EXP.Places.<lugar>`; lo que dice de él cada
 * guía, con su voz, en `EXP.Guides.<guía>.Places.<lugar>`.
 *
 * `sure`: ha estado y sabe llegar. `heard`: se lo han contado. `quiet`: lo conoce y se lo calla (solo lo ve el DJ); con lealtad 10 o más
 * cuenta como `sure`. Si el destino del grupo es uno de ellos, orientarse baja lo de `KNOWS_DC`. Lo que calla cada uno sale de su `Secret`.
 *
 * `find`: cómo reconocer el lugar en las notas del mapa, en inglés o en español. Omu y los demás, por su nombre entero.
 */
export const KNOWS_DC = Object.freeze({ sure: -2, heard: -1 });

export const PLACES = Object.freeze({
  aldani: /aldani|lake luo|lago luo/i,
  ash: /ash and smoke|valley of embers|cenizas? y humo|valle de (?:las )?(?:ascuas|brasas)/i,
  bay: /bay of chult|bah[ií]a de chult/i,
  beluarian: /beluarian/i,
  dread: /valley of dread|valle del (?:pavor|terror|miedo)/i,
  dungrunglung: /dungrunglung/i,
  firefinger: /firefinger|dedo de fuego/i,
  heart: /heart of ubtao|coraz[oó]n de ubtao/i,
  hisari: /hisari/i,
  hrakhamar: /hrakhamar/i,
  jahaka: /jahaka/i,
  kirSabal: /kir sabal/i,
  mbala: /\bm.?bala\b/i,
  mezro: /mezro/i,
  nangalore: /nangalore/i,
  needles: /needle.?s bones|huesos de (?:aguja|needle)/i,
  omu: /\bomu\b/i,
  orolunga: /orolunga/i,
  righteous: /camp righteous|campamento (?:justo|recto|de los justos|justicia)/i,
  starGoddess: /star goddess|diosa de las estrellas/i,
  tiryki: /tiryki/i,
  vengeance: /camp vengeance|campamento (?:de la )?venganza/i,
  vorn: /\bvorn\b/i,
  wyrmheart: /wyrmheart/i,
  yellyark: /yellyark/i
});
export const PLACE_KEYS = Object.freeze(Object.keys(PLACES));

const g = (sure, heard = [], quiet = []) => Object.freeze({ sure, heard, quiet });
export const KNOWS = Object.freeze({
  salida: g(["righteous", "vengeance", "tiryki", "dungrunglung"], ["mezro"], ["omu", "hisari"]),
  qawasha: g(["beluarian", "vengeance", "aldani"], ["nangalore", "kirSabal"]),
  shago: g(["beluarian", "righteous", "vengeance"], ["heart", "firefinger"]),
  eku: g(["righteous", "vengeance", "mbala"], ["nangalore"], ["omu", "kirSabal", "orolunga"]),
  azaka: g(["firefinger", "tiryki", "orolunga"], ["dread", "righteous"]),
  river: g(["firefinger", "dungrunglung", "tiryki"], ["mbala", "yellyark"]),
  musharib: g(["vorn", "yellyark"], ["wyrmheart"], ["hrakhamar"]),
  hew: g(["vengeance", "ash"], ["hrakhamar"], ["wyrmheart"]),
  faroul: g(["dread"], ["heart", "mezro", "kirSabal"], ["needles"]),
  artus: g(["orolunga", "mezro", "dungrunglung"], ["heart"]),
  roshan: g(["jahaka", "bay", "tiryki"], ["starGoddess", "beluarian"]),
  beatrix: g(["beluarian"], ["vengeance", "jahaka"]),
  lyricus: g(["dungrunglung", "aldani"], ["righteous", "starGoddess"]),
  trece: g(["beluarian", "righteous"], ["mezro", "orolunga"])
});

/** Qué lugar es ese nombre del mapa, o null. */
export const placeOf = (label) => PLACE_KEYS.find(k => PLACES[k].test(String(label ?? ""))) ?? null;
/** Cómo conoce ese guía ese lugar: «sure», «heard», «quiet» o null. */
export const knowsPlace = (guide, place) => Object.keys(KNOWS[guide] ?? {}).find(how => KNOWS[guide][how].includes(place)) ?? null;
