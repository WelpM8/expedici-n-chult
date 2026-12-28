/**
 * Lee la carta, los precios y los rumores de las posadas en los diarios de la mesa: tablas de dos columnas, con el precio o
 * el rumor en la segunda. Si el DJ cambia un precio en su diario, cambia aquí. Sin diario, la carta corta de `data/inns.mjs`.
 */
import { EXTRAS, FARE, INNS, PLAIN_MENU, STABLES, fareOf } from "./data/inns.mjs";
import { loc } from "./constants.mjs";
import { getSetting } from "./settings.mjs";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", "#39": "'" };
const UUID = /@(?:UUID|Compendium|Item)\[([^\]]+)\](?:\{([^}]*)\})?/;
/** Texto de un trozo de HTML, sin etiquetas y con los enlaces por su nombre. */
export const plain = (html) => String(html ?? "").replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, k) => ENTITIES[k])
  .replace(new RegExp(UUID, "g"), (_, id, label) => label ?? id).replace(/\s+/g, " ").trim();

const COIN = { po: 100, gp: 100, pp: 10, sp: 10, pc: 1, cp: 1 };
/** Precio en cobre: «1 po, 6 pp» son 160. Lo gratis es 0; lo que no es un precio, null. En estos diarios, «pp» es plata. */
export function priceOf(text) {
  const t = plain(text).toLowerCase();
  if (/^(gratis|free|n\/a|—|-)$/.test(t)) return 0;
  const found = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(po|gp|pp|sp|pc|cp)\b/g)];
  return found.length ? Math.round(found.reduce((n, m) => n + Number(m[1].replace(",", ".")) * COIN[m[2]], 0)) : null;
}

/** Las filas de todas las tablas de una página, cada una con el último título que la precede. */
export function rowsOf(html) {
  const out = [];
  let section = "";
  for (const m of String(html ?? "").matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>|<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    if (m[1] !== undefined) { section = plain(m[1]); continue; }
    const cells = [...m[2].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => c[1]);
    if (cells.length >= 2) out.push({ section, cells });
  }
  return out;
}
const lodging = (name) => (/suite|nupcial|honeymoon/i.test(name) ? "suite" : /compartid|\bdorm/i.test(name) ? "dorm" : /habitaci[oó]n|\broom\b|lodging/i.test(name) ? "room" : null);
const withMeals = (name) => /inclu/i.test(name) && !/not included|no incluid/i.test(name);

/** Una clave que no depende del orden: si el DJ mueve o quita un renglón, los demás siguen siendo los mismos. */
function idFor(inn, name, used) {
  const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";
  let id = `${inn}:${slug}`;
  for (let n = 2; used.has(id); n++) id = `${inn}:${slug}-${n}`;
  used.add(id);
  return id;
}

/**
 * Separa un rumor de lo que hay de cierto: `{ text, truth }`. Va al final, entre paréntesis y en negrita: solo la ve el DJ.
 * Si alguien le quitó la negrita, se reconoce por cómo empieza: así no se cuenta sin querer.
 */
export function splitTruth(html) {
  const h = String(html ?? ""), m = h.match(/<(?:strong|b)[^>]*>\s*\(([\s\S]*?)\)\s*<\/(?:strong|b)>(?:\s|&nbsp;|<\/?\w+[^>]*>)*$/i)
    ?? h.match(/\(\s*((?:verdad|cierto|fals|parcial|desconocid|true|false|partial|unknown)[\s\S]*)\)\.?(?:\s|&nbsp;|<\/?\w+[^>]*>)*$/i);
  return { text: plain(m ? h.slice(0, m.index) : h), truth: m ? plain(m[1]) : "" };
}

/** Lo que dice un diario: `{ menu, rooms, stables, rumors }`. */
export function readInn(pages, key) {
  const menu = [], rooms = structuredClone(Object.fromEntries(Object.entries(INNS[key].rooms).map(([k, r]) => [k, { bed: r.bed, full: r.full }])));
  const stables = structuredClone(STABLES), rumors = [], used = new Set();
  for (const html of pages) for (const { section, cells } of rowsOf(html)) {
    const name = plain(cells[0]), cp = priceOf(cells[1]);
    if (/rumor/i.test(section) && /^\d+$/.test(name)) {
      const r = splitTruth(cells[1]);
      if (r.text) rumors.push(r);
      continue;
    }
    if (cp === null || !name) continue;
    if (/alojamiento|lodging|accom/i.test(section) || /comidas incluidas|sin comidas|meals (not )?included/i.test(name)) {
      const room = lodging(name);
      if (room && rooms[room]) rooms[room][withMeals(name) ? "full" : "bed"] = cp;
      continue;
    }
    if (/establo|stabling|pienso|\bfeed\b|alimento de carne/i.test(name)) {
      stables[/carn[ií]vor/i.test(name) ? "carnivore" : "herbivore"][/^establo|stabling/i.test(name) ? "stall" : "feed"] = cp;
      continue;
    }
    const uuid = cells[0].match(/@UUID\[([^\]]+)\]/)?.[1] ?? null;
    menu.push({ id: idFor(key, name, used), inn: key, name: name.replace(/\s*\.,/g, ",").replace(/\.$/, ""), cp, section, uuid, fare: fareOf(name, section) });
  }
  return { menu, rooms, stables, rumors };
}

const pagesOf = (entry) => [...(entry?.pages?.contents ?? entry?.pages ?? [])].map(p => p?.text?.content).filter(Boolean);
/** El diario de esa posada con más precios, o null. */
export function innJournal(key) {
  const all = [...(game.journal?.contents ?? game.journal ?? [])].filter(j => INNS[key].journal.test(j?.name ?? ""));
  return all.map(j => ({ j, n: readInn(pagesOf(j), key).menu.length })).filter(x => x.n).sort((a, b) => b.n - a.n)[0]?.j ?? null;
}
const cache = new Map();
/** Carta, cuartos y rumores de una posada, con `found` si vienen del diario. Se guarda un momento: la ventana lo pide mucho. */
export function innBook(key) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 5000) return hit.book;
  const j = innJournal(key), book = readInn(pagesOf(j), key);
  if (!j) book.menu = PLAIN_MENU[key].map(([fare, cp], n) => { const name = loc(`Inn.Fare.${fare}.Name`); return { id: `${key}:${n}`, inn: key, name, cp, section: loc("Inn.House"), uuid: null, fare: FARE[fare] }; });
  let extras = true;
  try { extras = getSetting("innExtras") !== false; } catch { /* aún sin ajustes */ }
  if (extras) for (const [fare, cp] of EXTRAS[key]) if (!book.menu.some(l => l.fare?.key === fare)) book.menu.push({ id: `${key}:mas-${fare}`, inn: key, name: loc(`Inn.Fare.${fare}.Name`), cp, section: loc("Inn.House"), uuid: null, fare: FARE[fare], extra: true });
  Object.assign(book, { found: !!j, journal: j?.name ?? null, uuid: j?.uuid ?? null });
  cache.set(key, { at: Date.now(), book });
  return book;
}
export const forgetBooks = () => cache.clear();
