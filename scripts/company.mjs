/**
 * Quién va en la expedición y cómo: viajero (hace actividades y guardias) o animal (come forraje y no hace nada de eso),
 * y si sale en la tarjeta del HUD. Se detecta solo; el DJ lo corrige con el botón del HUD o de la pestaña Grupo.
 *
 * Se guarda en el actor: `travelAs` ("person", "animal" o nada) y `hud` (true, false o nada).
 */
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { GUIDES } from "./data/guides.mjs";
import { diseasesOf } from "./diseases.mjs";
import { currentGuide } from "./guides.mjs";
import { participates } from "./needs.mjs";
import { getState, updateState } from "./state.mjs";
import { carriers, looksStored, members } from "./toa.mjs";
import { expDialog } from "./ui.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const flag = (actor, key) => actor?.getFlag?.(MODULE_ID, key) ?? null;
/** Lo que haría falta ver aunque no salga por defecto: cansancio, enfermedad o, si se pasa, heridas. */
const ailing = (actor, wounds) => (Number(actor.system?.attributes?.exhaustion) || 0) > 0 || diseasesOf(actor).length > 0 || wounds(actor) > 0;

/** ¿Es la hoja del guía contratado? (ya tiene su franja en la tarjeta). */
export const isHiredGuide = (actor, guide = currentGuide()) => !!guide && actor?.type === "npc" && !!GUIDES[guide.key]?.match?.test(actor.name ?? "");

/** ¿Sale en la tarjeta? Lo que diga el DJ; si no, todos menos el guía contratado, que solo sale cuando le pasa algo. */
export function onCard(actor, { wounds = () => 0, guide } = {}) {
  const set = flag(actor, "hud");
  return typeof set === "boolean" ? set : !isHiredGuide(actor, guide) || ailing(actor, wounds);
}

/** Los de la tarjeta, por separado: quienes viajan haciendo algo y quienes solo acompañan (animales y demás). */
export function cardCompany(o = {}, list = members()) {
  const shown = list.filter(a => onCard(a, o));
  return { people: shown.filter(participates), others: shown.filter(a => !participates(a)) };
}

/** Quien deja de participar suelta lo que tenía hoy: la orientación, su papel, su actividad y su guardia. */
export async function standDown(actor) {
  const s = getState(), id = actor.id, delta = {};
  if (s.plan?.navigatorId === id) (delta.plan ??= {}).navigatorId = null;
  if ((s.plan?.roles?.[id] ?? "none") !== "none") (delta.plan ??= {}).roles = { [id]: "none" };
  if ((s.camp?.watches ?? []).some(w => (w ?? []).includes(id))) (delta.camp ??= {}).watches = s.camp.watches.map(w => (w ?? []).filter(x => x !== id));
  if (s.phase === PHASE.CAMP && s.camp?.choices?.[id] && !s.camp?.results?.[id]) (delta.camp ??= {}).choices = { [id]: null };
  if (Object.keys(delta).length) await updateState(delta);
  return delta;
}

/** Guarda cómo viaja un miembro y si sale en la tarjeta. Al cambiar cómo viaja, la corrección suelta de «participa» se quita. */
export async function setCompany(actor, { as = null, hud = null }) {
  const now = { as: flag(actor, "travelAs"), hud: flag(actor, "hud") };
  if (now.as === as && now.hud === hud) return false;
  await actor.update({ [`flags.${MODULE_ID}.travelAs`]: as, [`flags.${MODULE_ID}.hud`]: hud, ...(now.as === as ? {} : { [`flags.${MODULE_ID}.needs.acts`]: null }) });
  if (!participates(actor)) await standDown(actor);
  return true;
}

/** Cuadro del DJ: por cada miembro, cómo viaja y si sale en la tarjeta. */
export async function editCompany() {
  if (!game.user?.isGM) return null;
  const list = carriers();
  if (!list.length) return null;
  const opt = (v, label, on) => `<option value="${v}"${on ? " selected" : ""}>${esc(label)}</option>`;
  const row = (a) => {
    const as = flag(a, "travelAs") ?? "", hud = flag(a, "hud");
    const auto = looksStored(a) ? "storage" : a.type === "npc" && a.system?.details?.type?.value === "beast" ? "animal" : "person";
    const seen = isHiredGuide(a) ? loc("Company.AutoGuide") : loc("Company.AutoShow");
    return `<div class="xc-row"><img src="${esc(a.prototypeToken?.texture?.src || a.img || "icons/svg/mystery-man.svg")}" alt=""><strong>${esc(a.name)}</strong>`
      + `<select name="as.${a.id}" aria-label="${esc(`${a.name}: ${loc("Company.As")}`)}">${opt("", loc("Company.Auto", { what: loc(`Company.${auto}`).toLowerCase() }), !as)}${opt("person", loc("Company.person"), as === "person")}${opt("animal", loc("Company.animal"), as === "animal")}</select>`
      + `<select name="hud.${a.id}" aria-label="${esc(`${a.name}: ${loc("Company.Card")}`)}">${opt("", loc("Company.Auto", { what: seen }), hud === null)}${opt("yes", loc("Company.Show"), hud === true)}${opt("no", loc("Company.Hide"), hud === false)}</select></div>`;
  };
  const answer = await expDialog("wait", {
    title: loc("Company.Title"), icon: "fa-solid fa-users-gear", width: 640, lead: loc("Company.Lead"),
    content: `<div class="xc-list"><div class="xc-row xc-head"><span></span><span></span><span>${esc(loc("Company.As"))}</span><span>${esc(loc("Company.Card"))}</span></div>${list.map(row).join("")}</div>`,
    buttons: [
      { action: "save", label: loc("Company.Save"), icon: "fa-solid fa-floppy-disk", default: true, callback: (ev, button) => ({ rows: list.map(a => ({ id: a.id, as: button.form.elements[`as.${a.id}`].value || null, hud: { yes: true, no: false }[button.form.elements[`hud.${a.id}`].value] ?? null })) }) },
      { action: "cancel", label: loc("Transfer.Cancel"), icon: "fa-solid fa-xmark" }
    ]
  });
  if (!answer?.rows) return null;
  let n = 0;
  for (const r of answer.rows) { const a = list.find(x => x.id === r.id); if (a && await setCompany(a, r)) n++; }
  return n;
}
