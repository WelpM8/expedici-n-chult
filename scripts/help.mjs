/**
 * Ayuda dentro del juego: la página del manual que toca en cada momento y la bienvenida al DJ.
 */
import { MODULE_ID, loc } from "./constants.mjs";

const MANUAL = `Compendium.${MODULE_ID}.manual.JournalEntry.expManual0000000`;
const pageId = (key) => `expMan${key}`.padEnd(16, "0").slice(0, 16);

/** Página del manual para cada fase del día. */
export const HELP_FOR_PHASE = Object.freeze({ idle: "day", travel: "day", camp: "camp", night: "saves" });

/** Abre una página del manual (clave de la página: «day», «camp», «reserve»…). */
export async function openHelp(key = "welcome") {
  const uuid = `${MANUAL}.JournalEntryPage.${pageId(key)}`;
  const page = await fromUuid(uuid).catch(() => null);
  if (!page) { ui.notifications?.warn(loc("Help.NoManual")); return null; }
  page.parent?.sheet?.render?.(true, { pageId: page.id });
  return page;
}

/** Bienvenida al DJ la primera vez que abre la expedición (una vez por DJ). */
export async function maybeWelcome() {
  if (!game.user?.isGM) return false;
  let seen = false;
  try { seen = !!game.settings.get(MODULE_ID, "welcomed"); } catch { return false; }
  if (seen) return false;
  await game.settings.set(MODULE_ID, "welcomed", true);
  const steps = ["Help.Welcome.1", "Help.Welcome.2", "Help.Welcome.3", "Help.Welcome.4"].map(k => `<li>${loc(k)}</li>`).join("");
  const answer = await foundry.applications.api.DialogV2.wait({
    window: { title: loc("Help.Welcome.Title"), icon: "fa-solid fa-route" }, position: { width: 460 }, rejectClose: false,
    content: `<p>${loc("Help.Welcome.Intro")}</p><ol class="exp-welcome">${steps}</ol><p class="exp-hint">${loc("Help.Welcome.Outro")}</p>`,
    buttons: [
      { action: "manual", label: loc("Help.Welcome.Manual"), icon: "fa-solid fa-book-open" },
      { action: "ok", label: loc("Help.Welcome.Ok"), icon: "fa-solid fa-check", default: true }
    ]
  });
  if (answer === "manual") await openHelp("setup");
  return true;
}
