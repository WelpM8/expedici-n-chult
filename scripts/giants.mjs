/**
 * Los gigantes de escarcha que buscan el Anillo del Invierno: lo que cuesta viajar con Artus Cimber. El rastro (0 a 20) crece
 * cada amanecer y cada vez que usa el anillo; la lluvia fuerte y la tormenta lo borran un poco. Al amanecer sale 1d20: si es
 * la mitad del rastro o menos, los encuentran. Avisa antes: escarcha en las hojas, huellas heladas. Va en `journey.giants`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { launchEncounterNow } from "./day.mjs";
import { secretRoll } from "./dice.mjs";
import { rollDistance } from "./creatures.mjs";
import { currentGuide, guideNumber } from "./guides.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { isMeatgrinder } from "./settings.mjs";
import { isAuthority } from "./socket.mjs";
import { getState, log } from "./state.mjs";
import { getDay, members } from "./toa.mjs";
import { currentZone } from "./zones.mjs";

export const TRAIL_MAX = 20;
/** Con ese rastro, el primer aviso y el segundo. */
const OMENS = [5, 11];
const clamp = (n) => Math.max(0, Math.min(TRAIL_MAX, Math.round(Number(n) || 0)));

/** ¿Viaja Artus con el grupo? Sin él, nadie los busca. */
export const hunted = () => currentGuide()?.key === "artus";
export const giantsTrail = () => clamp(readJourney().giants?.trail);
/** 1d20 igual o menor que esto, y los encuentran. */
export const giantsOdds = (trail = giantsTrail()) => Math.floor(trail / 2);
/** Lo que crece cada día: 2 (3 con la picadora), 1 menos si Artus es leal y lo que diga su rama. */
export const dailyTrail = (g = currentGuide()) => Math.max(0, 2 + (isMeatgrinder() ? 1 : 0) - (g?.loyal ? 1 : 0) + guideNumber("trail", g));

const setTrail = (trail, patch = {}) => updateJourney({ giants: { trail: clamp(trail), ...patch } });
/** Sube o baja el rastro (el anillo, o el DJ a mano). */
export async function raiseTrail(n) { const t = clamp(giantsTrail() + n); await setTrail(t); return t; }

const levelOf = (a) => Number(a.system?.details?.level) || 1;
/** Cuántos vienen, según el nivel del grupo: un explorador, uno con lobos o la partida entera. */
export function giantsParty(list = members().filter(a => a.type === "character")) {
  const avg = list.length ? list.reduce((n, a) => n + levelOf(a), 0) / list.length : 1;
  return avg < 5 ? 1 : avg < 9 ? 2 : 3;
}

const GIANT = "Compendium.dnd5e.monsters.Actor.Buxe6dDK5Mw7kxe6", WOLF = "Compendium.dnd5e.monsters.Actor.yGTh874etxUckmAf";

/** Los encuentran: encuentro en el campamento al alba, con su tarjeta de siempre y otra para decir cómo acabó. */
async function giantsArrive({ roll, odds, trail }) {
  const tier = giantsParty(), esc = foundry.utils.escapeHTML, zone = currentZone()?.zone ?? "jungle";
  const text = `<p>${esc(loc(`Giants.Text${tier}`))}</p><p>${esc(loc("Giants.Links"))}: @UUID[${GIANT}], @UUID[${WOLF}]</p>`;
  const distance = await rollDistance(zone);
  await launchEncounterNow({ slot: "morning", draw: { name: loc(`Giants.Name${tier}`), uuid: GIANT, img: null, text, total: null, cache: false, category: "battle", detect: null, distance }, pauseTrip: true });
  await postCard(card({ icon: "fa-solid fa-snowflake", kind: "guide", tone: "bad", title: loc("Giants.Found"), subtitle: loc("Guides.OnlyGM"),
    body: `<p>${esc(loc("Giants.Rolled", { trail, roll, odds }))}</p><p>${esc(loc("Giants.After"))}</p>`,
    buttons: [{ action: "exp-giants-lost", label: loc("Giants.Lost"), icon: "fa-solid fa-check", gmOnly: true }, { action: "exp-giants-fled", label: loc("Giants.Fled"), icon: "fa-solid fa-person-running", gmOnly: true }] }), { gmOnly: true, flags: { kind: "guideCue" } });
}

/** Cada amanecer con Artus en el grupo: crece el rastro, avisa y, si toca, llegan. Una vez al día. */
export async function giantsDawn(day = getDay(), weather = getState().weather ?? {}) {
  if (!hunted() || !isAuthority() || readJourney().giants?.day === day) return null;
  const before = giantsTrail(), washed = ["heavy", "storm"].includes(weather.sky) ? 2 : 0;
  const trail = clamp(before + dailyTrail() - washed), odds = giantsOdds(trail);
  await setTrail(trail, { day });
  const omen = OMENS.findLastIndex(n => before < n && trail >= n);
  const roll = odds > 0 ? (await secretRoll("1d20", { theme: "danger" })).total : null;
  if (roll !== null && roll <= odds) { await giantsArrive({ roll, odds, trail }); return { trail, odds, roll, found: true }; }
  if (omen >= 0) await postCard(card({ icon: "fa-solid fa-snowflake", kind: "guide", title: loc("Giants.Title"), body: readAloud(loc(`Giants.Omen${omen + 1}`)) }), { flags: { kind: "guide" } });
  return { trail, odds, roll, found: false };
}

/** Cómo acabó: vencidos o despistados, el rastro se borra; si escaparon por poco, siguen cerca. */
export async function giantsOver(fled = false) {
  await setTrail(fled ? 8 : 0);
  await log("guide", loc(fled ? "Giants.FledLog" : "Giants.LostLog"));
}

/** El muro de hielo de Artus, solo esta noche. */
export const iceWall = () => { const w = readJourney().giants?.wall; return hunted() && w?.day === getDay() ? Number(w.n) || 0 : 0; };
export const raiseIceWall = (n) => updateJourney({ giants: { wall: { day: getDay(), n } } });

export function initGiants() {
  Hooks.on(`${MODULE_ID}.cardAction`, async (action) => {
    if (!game.user.isGM || !["exp-giants-lost", "exp-giants-fled"].includes(action)) return;
    await giantsOver(action === "exp-giants-fled");
    ui.notifications?.info?.(loc(action === "exp-giants-fled" ? "Giants.FledLog" : "Giants.LostLog"));
  });
}
