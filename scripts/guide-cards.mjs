/**
 * Las tarjetas de los guías de la mesa: el papel que reparte cada uno para que lo contraten, como las que trae la aventura
 * para los suyos. Son imágenes (assets/cards) y no cuentan nada que el DJ tenga que callar. El DJ abre la de uno en la
 * pantalla de todos; un jugador, la del guía que va con ellos, cuando quiera.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { GUIDES } from "./data/guides.mjs";
import { guideName } from "./guides.mjs";
import { emit, register } from "./socket.mjs";

/** Ruta de su tarjeta, o null si no tiene. */
export const cardOfGuide = (key) => (GUIDES[key]?.card ? `modules/${MODULE_ID}/assets/cards/${key}.webp` : null);

/** Abre la tarjeta en esta pantalla. */
export function openGuideCard(key) {
  const src = cardOfGuide(key), Popout = foundry.applications?.apps?.ImagePopout;
  if (!src || !Popout) return null;
  const app = new Popout({ src, window: { title: loc("Cards.Title", { name: guideName(key) }) } });
  app.render({ force: true });
  return app;
}

/** El DJ: la abre en la pantalla de todos los conectados (y en la suya). */
export function showGuideCard(key) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  if (!cardOfGuide(key)) return null;
  emit("guideCard", { key }, "all");
  ui.notifications?.info?.(loc("Cards.Shown", { name: guideName(key) }));
  return openGuideCard(key);
}

export function initGuideCards() {
  // Solo si lo manda un DJ.
  register("guideCard", ({ key } = {}, from) => { if (game.users.get(from)?.isGM) openGuideCard(key); });
}
