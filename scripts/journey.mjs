/**
 * Lo que dura toda la expedición y no se borra al amanecer: hexágonos marcados por el clima, guía contratado, ánimo del
 * grupo, campamentos con nombre y momentos para recordar. Va en un ajuste aparte del estado del día (que se reinicia al
 * amanecer y al cancelar el día).
 */
import { getSetting, setSetting, shared } from "./settings.mjs";
import { isAuthority } from "./socket.mjs";

const { mergeObject, deepClone } = foundry.utils;

export const defaultJourney = () => ({
  /** Última temporada anunciada. */
  season: null,
  /** Hexágonos marcados: clave → { kind, from, until }. */
  hexes: {},
  /** Guía: { id, since, paidUntil, deal, fee } o null. */
  guide: null,
  /** Lo último pactado con cada guía: clave → { fee, days, gp }. */
  prices: {},
  /** Vínculo con cada guía (guide-bond.mjs): clave → { loyalty, trust, goal, favorDay, opened, last, shared, path }. */
  bonds: {},
  /** Los gigantes que buscan a Artus (giants.mjs): { trail, day, wall }. */
  giants: { trail: 0 },
  /** Ánimo: valor de −3 a 3, los motivos del último cambio y lo que se apunta durante el día. */
  morale: { value: 0, last: null, pending: [] },
  /** Moral individual (temper.mjs): lo de cada personaje y lo que es de todos. */
  temper: { chars: {}, party: {} },
  /** Campamentos con nombre: id → campamento. */
  camps: {},
  /** Estancia en una posada (stay.mjs), o null; y los rumores ya oídos en cada una. */
  stay: null,
  /** Cómo los tratan en cada posada (inn-regulars.mjs): casa → { pts, day, told, job, done }. */
  inns: {},
  /** De día en la ciudad (city.mjs, city-race.mjs): `{ used, asked, seen, event, sale, race, market, favor, notes, heard, paths, log }`. */
  city: {},
  rumors: {},
  /** Momentos para la crónica. */
  deeds: [],
  /** Último día leído en la crónica. */
  readUntil: null
});

export const getJourney = () => deepClone(readJourney());
/** Lo mismo sin copiarlo: solo para leer. Con una campaña larga, el HUD lo consulta decenas de veces por dibujo. */
export const readJourney = () => shared("journey", buildJourney);
function buildJourney() {
  let saved = {};
  try { saved = getSetting("journey") ?? {}; } catch { saved = {}; }
  return mergeObject(defaultJourney(), deepClone(saved));
}

/** Cambia lo guardado (solo el DJ). Los mapas (`hexes`, `camps`) se fusionan: para quitar una entrada, ponla a null. */
export async function updateJourney(patch) {
  if (!isAuthority()) return null;
  const next = mergeObject(getJourney(), deepClone(patch));
  for (const map of ["hexes", "camps"]) for (const [k, v] of Object.entries(next[map] ?? {})) if (v === null) delete next[map][k];
  await setSetting("journey", next);
  return next;
}

/** Sustituye todo (copia de seguridad, borrar). */
export async function replaceJourney(journey) {
  if (!isAuthority()) return null;
  await setSetting("journey", deepClone(journey ?? {}));
  return journey;
}
