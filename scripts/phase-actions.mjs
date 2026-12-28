/**
 * Acciones de cada momento del día (1.41.3): las usan la barra de abajo del Panel y la tarjeta del HUD, para que los
 * dos ofrezcan siempre lo mismo. Cada acción: { action, key?, label, icon, primary?, tip }. `action` es el nombre de
 * la acción del Panel (ExpeditionPanel.DEFAULT_OPTIONS.actions); `key`, el data-key de «panelAction».
 */
import { PHASE, loc } from "./constants.mjs";

/** Acción principal del momento (la que destaca). */
export function phasePrimary(s, { mode = "auto" } = {}) {
  if (s.stopped === "storm") return { action: "storm", label: loc("Panel.Storm"), icon: "fa-solid fa-cloud-bolt" };
  if (s.stopped === "encounter") return { action: "continueDay", label: loc("Panel.Continue"), icon: "fa-solid fa-forward" };
  if (s.phase === PHASE.IDLE) return s.dawnStep > 0
    ? { action: "continueDay", label: loc(mode === "step" ? "Panel.NextStep" : "Panel.FinishDawn"), icon: "fa-solid fa-forward-step" }
    : { action: "startDay", label: loc("Panel.StartDay"), icon: "fa-solid fa-sun" };
  if (s.phase === PHASE.TRAVEL) return (s.hexes?.moved ?? 0) < (s.hexes?.allowed ?? 0)
    ? { action: "step", label: loc("Panel.Step"), icon: "fa-solid fa-compass" }
    : { action: "endTravel", label: loc("Panel.EndTravel"), icon: "fa-solid fa-campground" };
  if (s.phase === PHASE.CAMP) return { action: "panelAction", key: "resolveCamp", label: loc("Panel.ResolveCamp"), icon: "fa-solid fa-fire" };
  if (s.phase === PHASE.NIGHT) return { action: "panelAction", key: "dawn", label: loc("Panel.Dawn"), icon: "fa-solid fa-sun" };
  return { action: "startDay", label: loc("Panel.StartDay"), icon: "fa-solid fa-sun" };
}

/** Clave del texto de ayuda (Tip.*) de una acción. */
export const tipKey = (action, key, mode = "auto") => action === "panelAction" ? key : action === "continueDay" && mode === "step" ? "nextStep" : action;

/** Botones de la barra del Panel, en orden; el principal lleva primary. `route`: la ruta en curso (currentRoute). `inn`: `innState()`. */
export function phaseActions(s, { mode = "auto", route = null, inn = "" } = {}) {
  const b = phasePrimary(s, { mode });
  const a = (action, label, icon, extra = {}) => ({ action, label, icon, ...extra, tip: tipKey(action, extra.key, mode) });
  const out = [];
  if (b.action === "storm") {
    out.push(a("go", loc("Panel.PressOn"), "fa-solid fa-person-hiking"));
    out.push(a("shelter", loc("Panel.Shelter"), "fa-solid fa-house-chimney-crack", { primary: true }));
  } else if (b.action === "step") {
    if (!s.inPlace && !s.hexes?.moved) out.push(a("stayToday", loc("Panel.StayToday"), "fa-solid fa-tent"));
    out.push(a("openMarch", loc("March.Open"), "fa-solid fa-person-hiking"));
    out.push(a("arrive", loc("Panel.Arrive"), "fa-solid fa-flag-checkered"));
    out.push(a("endTravel", loc("Panel.EndTravel"), "fa-solid fa-campground"));
    if (route && !route.blocked && route.length) out.push(a("advanceRoute", loc("Route.Advance"), "fa-solid fa-route", { primary: true }));
  } else {
    if (b.action === "startDay") {
      out.push(a("inPlace", loc("Panel.InPlace"), "fa-solid fa-tent"));
      out.push(a("openMarch", loc("March.Open"), "fa-solid fa-person-hiking"));
    } else if (s.phase === PHASE.IDLE && s.dawnStep > 0 && !s.stopped && !s.inPlace) out.push(a("stayToday", loc("Panel.StayToday"), "fa-solid fa-tent"));
    // Clima vivo: de noche se puede leer el cielo (una vez) para saber el tiempo de mañana.
    if (s.phase === PHASE.NIGHT && !s.forecast?.read) out.push(a("panelAction", loc("Forecast.Button"), "fa-solid fa-binoculars", { key: "readSky" }));
    // En Puerto Nyanzaru, la posada; mientras se alojan, es lo principal y empezar el día pasa a segundo plano.
    if (inn) out.push(a("panelAction", loc("City.Open"), "fa-solid fa-city", { key: "city" }));
    if (inn) out.push(a("panelAction", loc("Inn.Button"), "fa-solid fa-bed", { key: "inn", ...(inn === "in" ? { primary: true } : {}) }));
    out.push(a(b.action, b.label, b.icon, { key: b.key ?? undefined, primary: inn !== "in" }));
  }
  return out;
}

/**
 * Lo que ofrece la tarjeta del HUD (como mucho dos botones): el principal y, si hace falta, el que lo acompaña.
 * En viaje sin ruta no hay un «siguiente hex» que pulsar desde la tarjeta: se abre el Panel en la pestaña Día
 * (`{ panelTab: "day" }`) para elegir dirección en la rosa.
 */
export function hudActions(s, { mode = "auto", route = null, inn = "" } = {}) {
  const all = phaseActions(s, { mode, route, inn });
  const pick = (name) => all.find(x => x.action === name);
  if (s.stopped === "storm") return [pick("go"), pick("shelter")].filter(Boolean);
  if (phasePrimary(s, { mode }).action === "step") {
    const adv = pick("advanceRoute");
    return [adv ?? { action: "openPanel", panelTab: "day", label: loc("Hud.ChooseHex"), icon: "fa-solid fa-compass", primary: true, tip: "chooseHex" }, pick("endTravel")].filter(Boolean);
  }
  return all.filter(x => x.primary || x.key === "readSky" || x.key === "inn" || (inn === "in" && x.action === "startDay"));
}
