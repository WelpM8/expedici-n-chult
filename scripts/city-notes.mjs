/**
 * Lo que el grupo ha oído (1.85.0): la libreta, de dónde sale cada rumor y lo que se aprende de un lugar en los archivos.
 *
 * `journey.city.notes`: `[{ id, day, who, where, src, text, verdict, said }]`. El texto lo ven todos. Lo que hay de cierto NO se guarda
 * aquí: se busca por `src` y solo se enseña al DJ, hasta que él da un veredicto (`verdict`, `said`). `journey.city.paths`: `{ lugar: 1|2 }`.
 */
import { TOA_ID, loc } from "./constants.mjs";
import { LEADS, TOA_TRUTHS } from "./data/city.mjs";
import { INN_KEYS } from "./data/inns.mjs";
import { PLACE_KEYS, PLACES, placeOf } from "./data/guide-places.mjs";
import { destinationPlace } from "./guide-places.mjs";
import { innBook, plain, splitTruth } from "./inn-journal.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { getDay } from "./toa.mjs";
import { mapsCarried } from "./volo-maps.mjs";

const city = () => readJourney().city ?? {};
const C = (key, data) => loc(`City.${key}`, data);
const pickOne = (list) => list[Math.min(list.length - 1, Math.floor(Math.random() * list.length))];

/* -------------------------------------------- */
/*  De dónde salen                              */
/* -------------------------------------------- */

/** La tabla de rumores de la aventura: se lee del módulo de la mesa, nunca se copia aquí. */
const TOA_TABLE = `Compendium.${TOA_ID}.tables.RollTable.toaChultRumors00`, TOA_NAME = /(?:chult.*(?:rumors?|rumores)|(?:rumors?|rumores).*chult)/i;
let toa = null;
/** `[{ id, text, truth }]`. Una tabla del mundo con ese nombre (traducida, retocada) manda sobre la del compendio. */
export async function loadToaRumors() {
  try {
    const own = [...(game.tables?.contents ?? game.tables ?? [])].find(t => TOA_NAME.test(t?.name ?? "")), table = own ?? await fromUuid(TOA_TABLE);
    toa = [...(table?.results?.contents ?? table?.results ?? [])].map(r => ({ id: r.id ?? r._id, ...splitTruth(r.description || r.text || r.name || "") })).filter(r => r.id && r.text.length > 12);
  } catch { toa = []; }
  return toa;
}
const toaRumors = async () => (toa?.length ? toa : loadToaRumors());
const heardSrc = () => new Set([...(city().notes ?? []).map(n => n.src), ...(city().heard ?? [])]);
/** Lo que hay de cierto en un renglón de esa tabla: lo que diga la mesa o, si no lo dice (la original no lo dice), la nota nuestra. */
const toaTruth = (id) => toa?.find(r => r.id === id)?.truth || (TOA_TRUTHS.includes(id) ? C(`Toa.${id}`) : "");
/** Lo que queda por oír de cada fuente: `[{ src, text, truth, where }]`. */
const SOURCES = {
  toa: async () => (await toaRumors()).map(r => ({ src: `toa:${r.id}`, text: r.text, truth: toaTruth(r.id) })),
  inns: async () => INN_KEYS.flatMap(k => { const old = readJourney().rumors?.[k] ?? []; return innBook(k).rumors.map((r, i) => ({ src: `inn:${k}:${i}`, text: r.text, truth: r.truth, inn: k, i })).filter(r => !old.includes(r.i)); }),
  leads: async () => Array.from({ length: LEADS }, (_, i) => ({ src: `lead:${i + 1}`, text: C(`Lead.${i + 1}.Text`), truth: C(`Lead.${i + 1}.Truth`) }))
};
/** Algo que nadie haya oído, de la primera fuente a la que le quede; o null. Lo da por oído. */
export async function pickRumor(from = ["inns", "toa", "leads"]) {
  const had = heardSrc();
  for (const k of from) {
    const left = (await SOURCES[k]()).filter(r => !had.has(r.src));
    if (!left.length) continue;
    const r = pickOne(left);
    if (r.inn) await updateJourney({ rumors: { [r.inn]: [...(readJourney().rumors?.[r.inn] ?? []), r.i] } });
    // Aunque luego se borre de la libreta, no vuelve a salir.
    await updateJourney({ city: { heard: [...(city().heard ?? []), r.src] } });
    return r;
  }
  return null;
}
/** ¿Se puede leer en la mesa tal cual? Las notas nuestras sobre la tabla de la aventura son para el DJ: esas no. */
export const readable = (note) => { const [kind, id] = String(note?.src ?? "").split(":"); return !!truthOf(note) && !(kind === "toa" && !toa?.find(r => r.id === id)?.truth); };
/** Lo que hay de cierto en una nota (solo para el DJ), o "". */
export function truthOf(note) {
  const [kind, a, b] = String(note?.src ?? "").split(":");
  if (kind === "lead") return C(`Lead.${a}.Truth`);
  if (kind === "toa") return toaTruth(a);
  // Por el texto y no por el número: si el DJ mueve un renglón de su diario, sigue siendo el mismo.
  if (kind === "inn") { const all = innBook(a)?.rumors ?? []; return (all.find(r => r.text === note.text) ?? (all[b]?.text === note.text ? all[b] : null))?.truth ?? ""; }
  return "";
}

/* -------------------------------------------- */
/*  La libreta                                  */
/* -------------------------------------------- */

export const NOTES_MAX = 80;
export const VERDICTS = Object.freeze(["true", "half", "false", "unknown"]);
export const notes = () => city().notes ?? [];
export const noteById = (id) => notes().find(n => n.id === id) ?? null;
export const openNotes = () => notes().filter(n => !n.verdict);
/** Apunta algo. Si ya estaba (lo contó el DJ dos veces), no lo repite. */
export async function addNote({ text, who = "", where = "", src = "" }) {
  const all = notes(), clean = plain(text);
  if (!clean || all.some(n => (src && n.src === src) || n.text === clean)) return null;
  const note = { id: foundry.utils.randomID(), day: getDay(), who, where, src: src || "own", text: clean, verdict: "", said: "" };
  await updateJourney({ city: { notes: [...all, note].slice(-NOTES_MAX) } });
  return note;
}
export const editNote = (id, patch) => updateJourney({ city: { notes: notes().map(n => (n.id === id ? { ...n, ...patch } : n)) } });
export const dropNote = (id) => updateJourney({ city: { notes: notes().filter(n => n.id !== id) } });
/** De un texto como el del diario («Falso: …», «True»), qué veredicto es. */
export const verdictOf = (truth) => (/^\W*(verdad|cierto|true\b)/i.test(truth) ? "true" : /^\W*(fals)/i.test(truth) ? "false" : /^\W*(desconoc|unknown)/i.test(truth) ? "unknown" : "half");

/* -------------------------------------------- */
/*  Lugares                                     */
/* -------------------------------------------- */

/** Los lugares de Chult que nombra un texto. */
export const placesIn = (text) => PLACE_KEYS.filter(k => PLACES[k].test(text));
/** Aquellos por los que se puede preguntar en los archivos: el destino y los que hayan salido en la libreta. */
export function askablePlaces() {
  const dest = destinationPlace(), all = new Set([...(dest ? [dest] : []), ...notes().flatMap(n => placesIn(n.text))]);
  return [...all].filter(k => (city().paths?.[k] ?? 0) < 2);
}
export const knownPath = (place) => Number(city().paths?.[place]) || 0;
export const learnPath = (place, n) => updateJourney({ city: { paths: { [place]: Math.max(knownPath(place), n) } } });
/** Parte de la CD de orientarse. Un mapa de Volo a ese sitio dice lo mismo: no se suman. */
export function pathParts(kind) {
  const place = kind === "nav" ? destinationPlace() : null, n = place ? knownPath(place) : 0;
  return n && !mapsCarried().has(place) ? [{ label: C("PathDC"), value: -n }] : [];
}
export { placeOf };
