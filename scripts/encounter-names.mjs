/**
 * Cómo se llama un encuentro. Las tablas de la aventura no siempre traen nombre: a veces, donde va el nombre viene el texto
 * entero de la fila, con HTML, enlaces y tiradas. Aquí se queda en un nombre corto que se puede poner en cualquier frase.
 */
import { loc } from "./constants.mjs";
import { KNOWN_ENCOUNTERS } from "./data/encounter-names.mjs";

const MAX = 60;
const upper = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const plain = (t) => String(t ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** «1d4 + 1 crocodiles» → «crocodiles». */
const noDice = (t) => t.replace(/^(?:\d*d\d+(?:\s*[+\-−×x*]\s*\d+)?|\d+)\s+/i, "");

/** El texto sin etiquetas, enlaces ni tiradas en línea. */
export const plainText = (raw) => plain(String(raw ?? "").replace(/@\w+\[[^\]]*\](?:\{([^}]*)\})?/g, (_m, label) => label ?? " ").replace(/\[\[.*?\]\](?:\{([^}]*)\})?/g, (_m, label) => label ?? " "));

/** Nombre corto: el que ya lo es, se queda igual; de un texto con enlaces, lo primero que enlaza; si no, su principio. */
export function shortName(raw) {
  const text = String(raw ?? "").trim();
  const markup = /<\/?[a-z][^>]*>|@\w+\[|\[\[/i.test(text);
  if (!markup && text.length <= MAX) return text;
  const linked = text.match(/@(?:UUID|Actor|Compendium|JournalEntry|Item|Embed)\[[^\]]*\]\{([^}]+)\}/i)?.[1] ?? text.match(/<a\b[^>]*content-link[^>]*>(.*?)<\/a>/is)?.[1];
  const name = noDice(plain(linked));
  if (name && name.length <= MAX) return upper(name);
  const all = plainText(text);
  return upper(all.length <= MAX ? all : `${all.slice(0, MAX).replace(/\s+\S*$/, "")}…`);
}

/** Para enseñarlo: limpio y, si es uno de los del módulo, en el idioma de quien lee. */
export function encounterName(raw) {
  const name = shortName(raw), at = KNOWN_ENCOUNTERS.indexOf(name);
  return (at < 0 ? name : loc("TestDay.Samples").split("|")[at]) || "—";
}

/** Dentro de una frase: en minúscula, salvo los nombres propios («Artus Cimber»). */
export const inSentence = (name) => (/^\S+(?:\s+\p{Lu}\S*)+$/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));
