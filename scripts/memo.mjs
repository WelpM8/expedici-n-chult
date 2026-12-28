/**
 * Recuerda lo que sale de un texto, para no repetir la misma cuenta con cada objeto en cada dibujo. Solo vale para funciones que dependen del texto y
 * de nada más: así no hay nada que olvidar cuando cambia una ficha (un nombre nuevo es otra entrada).
 */
export function byText(fn, max = 5000) {
  const seen = new Map();
  return (text) => {
    let v = seen.get(text);
    if (v === undefined) { v = fn(text) ?? null; if (seen.size >= max) seen.clear(); seen.set(text, v); }
    return v;
  };
}
const tests = new Map();
/** ¿Casa ese nombre con esa expresión? Las que tienen memoria propia (`g`, `y`) se prueban siempre. */
export function nameMatches(re, name) {
  if (re.flags !== "i") return re.test(name);
  let f = tests.get(re.source);
  if (!f) tests.set(re.source, f = byText(t => re.test(t)));
  return f(name);
}
