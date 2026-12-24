/**
 * Puente con Heridas Graves (si está activo y trae la API de afecciones, 3.9.0+). Sin imports del resto del módulo
 * para que lo puedan usar `diseases.mjs`, `camp.mjs` y `disease-care.mjs` sin ciclos.
 */
export const HG_ID = "heridas-graves";

/** API de afecciones de Heridas Graves, o null si no está activo o es una versión anterior. */
export function hgAfflictions() {
  const mod = game.modules?.get?.(HG_ID);
  return mod?.active ? mod.api?.afflictions ?? null : null;
}

/** ¿Las enfermedades se tratan en la clínica de Heridas Graves? */
export const hgCare = () => typeof hgAfflictions()?.register === "function";

/** Abre la clínica de Heridas Graves (si está). */
export const openHGClinic = (options) => game.modules?.get?.(HG_ID)?.api?.openClinic?.(options);

/** Al acampar: un aviso con los heridos del grupo por tratar (Heridas Graves 3.22.0+). Nunca falla. */
export async function remindWounds(list) {
  try { return await game.modules?.get?.(HG_ID)?.api?.remindWounds?.(list) ?? []; }
  catch (err) { console.warn("expedicion-chult | aviso de heridas", err); return []; }
}

/** Heridas Graves por tratar de un personaje, como lista (las permanentes no se tratan). La API da `{ grievous, permanent }`. */
export function grievousOf(actor) {
  const mod = game.modules?.get?.(HG_ID);
  if (!mod?.active) return [];
  try { return [...(mod.api?.getWounds?.(actor)?.grievous ?? [])]; } catch { return []; }
}

/** Apunta algo en el historial del paciente en Heridas Graves («bad» en rojo, «good» en verde). Nunca falla. */
export async function hgLog(actor, text, tone = "bad") {
  try {
    await hgAfflictions()?.log?.(actor, text, { tone });
  } catch (err) {
    console.warn("expedicion-chult | historial de Heridas Graves", err);
  }
}
