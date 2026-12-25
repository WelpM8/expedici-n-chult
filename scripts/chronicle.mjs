/**
 * La crónica: lo que pasó desde la última vez, contado para leerlo en voz alta al acabar la sesión. Sale de las cifras de
 * cada día (`summary.mjs`) y de los momentos apuntados en `journey.deeds` (quién levantó a quién, quién cayó, dónde
 * acamparon).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { EVENT_TONE } from "./data/weather-events.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { encounterName, inSentence } from "./encounter-names.mjs";
import { diaryJournal } from "./diary.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { isAuthority } from "./socket.mjs";
import { dayStats, totals } from "./summary.mjs";
import { getDay, members } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const MAX_DEEDS = 200;

/** Apunta un momento: `kind` (saved, death, arrived, founded, hired, friend) y sus datos (`a`, `b`: nombres). */
export async function addDeed(kind, data = {}) {
  if (!isAuthority()) return null;
  const deeds = [...(readJourney().deeds ?? []), { day: getDay(), kind, ...data }].slice(-MAX_DEEDS);
  await updateJourney({ deeds });
  return deeds.at(-1);
}

/** «Ana, Beto y Ciri». */
export function listNames(names) {
  const list = names.filter(Boolean);
  return list.length < 2 ? list[0] ?? "" : loc("Chronicle.And", { first: list.slice(0, -1).join(", "), last: list.at(-1) });
}

/** Quién destacó en algo: `[nombre, cantidad]` o null. */
function best(days, field) {
  const sum = new Map();
  for (const d of days) for (const p of d.people ?? []) if (p[field]) sum.set(p.name, (sum.get(p.name) ?? 0) + p[field]);
  return [...sum.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
}

/** Lo dura que fue una jornada (cuanto más, peor). */
export const hardship = (d) => (d.encounters ?? 0) * 2 + (d.exhaustion ?? 0) * 2 + (d.diseases ?? 0) * 3 + (d.lost ? 2 : 0) + (EVENT_TONE[d.event] === "coral" ? 2 : 0) + (d.hungry ? 2 : 0) - (EVENT_TONE[d.event] === "jade" ? 2 : 0) - (d.caches ?? 0) * 2 - (d.morale ?? 0);

/** Párrafos de la crónica de esos días. */
export function chronicleText(days, deeds = []) {
  if (!days.length) return [];
  const T = totals(days), out = [], one = (key, n, data = {}) => loc(`Chronicle.${key}${n === 1 ? "One" : ""}`, { n, ...data });
  out.push([loc(T.first === T.last ? "Chronicle.OpenDay" : "Chronicle.Open", { first: T.first, last: T.last }), T.hexes ? one("Hexes", T.hexes) : loc("Chronicle.Still"), T.lost ? one("Lost", T.lost) : ""].filter(Boolean).join(" "));

  const events = days.filter(d => d.event), named = (tone) => [...new Set(events.filter(d => EVENT_TONE[d.event] === tone).map(d => loc(`Weather.Event.${d.event}`).toLowerCase()))].slice(0, 3);
  const bad = named("coral"), good = named("jade");
  const sky = [bad.length ? loc("Chronicle.SkyBad", { events: listNames(bad) }) : "", good.length ? loc("Chronicle.SkyGood", { events: listNames(good) }) : ""].filter(Boolean).join(" ");
  if (sky) out.push(sky);

  const foes = [...new Set(days.flatMap(d => d.names ?? []).map(encounterName).filter(n => n !== "—").map(inSentence))].slice(0, 5);
  if (foes.length) out.push(loc("Chronicle.Foes", { foes: listNames(foes) }));

  const byWorst = [...days].sort((a, b) => hardship(b) - hardship(a)), worst = byWorst[0], kindest = byWorst.at(-1);
  if (hardship(worst) >= 4) {
    const why = [worst.encounters ? one("WhyFoes", worst.encounters) : "", worst.exhaustion ? loc("Chronicle.WhyTired") : "", worst.diseases ? loc("Chronicle.WhySick") : "", worst.lost ? loc("Chronicle.WhyLost") : "", worst.hungry ? loc("Chronicle.WhyHungry") : "",
      worst.event && EVENT_TONE[worst.event] === "coral" ? loc("Chronicle.WhySky", { event: loc(`Weather.Event.${worst.event}`).toLowerCase() }) : ""].filter(Boolean);
    out.push(loc("Chronicle.Worst", { day: worst.day, why: listNames(why) }));
  }
  if (days.length > 1 && hardship(kindest) < 0 && kindest !== worst) out.push(loc("Chronicle.Best", { day: kindest.day }));

  const food = best(days, "food"), water = best(days, "water"), healer = best(days, "care"), bard = best(days, "tales"), builder = best(days, "work");
  const praise = [food ? loc("Chronicle.Food", { name: food[0], n: Math.round(food[1]) }) : "", water ? loc("Chronicle.Water", { name: water[0], n: Math.round(water[1]) }) : "",
    healer ? loc("Chronicle.Care", { name: healer[0] }) : "", bard ? loc("Chronicle.Tales", { name: bard[0] }) : "", builder ? loc("Chronicle.Work", { name: builder[0] }) : ""].filter(Boolean).join(" ");
  if (praise) out.push(praise);

  const inRange = deeds.filter(d => d.day >= T.first && d.day <= T.last);
  const moments = inRange.filter(d => ["saved", "arrived", "founded", "hired", "friend"].includes(d.kind)).slice(-8).map(d => loc(`Chronicle.Deed.${d.kind}`, { a: d.a ?? "", b: d.b ?? "", day: d.day }));
  if (moments.length) out.push([...new Set(moments)].join(" "));
  for (const d of inRange.filter(x => x.kind === "death")) out.push(loc("Chronicle.Deed.death", { a: d.a ?? "", day: d.day }));

  const v = days.at(-1).morale ?? 0;
  out.push(loc(`Chronicle.End.${v >= 1 ? "high" : v <= -1 ? "low" : "calm"}`));
  return out;
}

/** Días que faltan por contar (o todos si ya se contó todo). */
export function untoldDays() {
  const days = dayStats(), since = readJourney().readUntil;
  const fresh = since == null ? days : days.filter(d => d.day > since);
  return fresh.length ? fresh : days;
}

/** Publica la crónica para todos y la guarda en el diario. */
export async function tellChronicle({ all = false } = {}) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const days = all ? dayStats() : untoldDays();
  if (!days.length) throw new Error(loc("Summary.Empty"));
  const paragraphs = chronicleText(days, readJourney().deeds);
  const title = loc("Chronicle.Title"), range = loc("Summary.Range", { first: days[0].day, last: days.at(-1).day });
  await postCard(card({ icon: "fa-solid fa-book-open-reader", kind: "chronicle", title, subtitle: range, body: paragraphs.map(readAloud).join("") }), { flags: { kind: "chronicle" } });
  const j = await diaryJournal();
  const html = `<h3>${esc(range)}</h3>${paragraphs.map(p => `<p>${esc(p)}</p>`).join("")}`;
  const page = [...(j.pages ?? [])].find(p => p.flags?.[MODULE_ID]?.chronicle);
  if (page) await page.update({ "text.content": `${page.text?.content ?? ""}${html}` });
  else await j.createEmbeddedDocuments("JournalEntryPage", [{ name: title, type: "text", sort: -90000, text: { content: html, format: 1 }, flags: { [MODULE_ID]: { chronicle: true } } }]);
  await updateJourney({ readUntil: days.at(-1).day });
  return paragraphs;
}

/** Vida de cada miembro la última vez que se miró, para saber quién levanta a quién. */
const lastHp = new Map();
const hpOf = (a) => Number(a?.system?.attributes?.hp?.value) || 0;

export function initChronicle() {
  for (const a of members()) lastHp.set(a.id, hpOf(a));
  Hooks.on("updateActor", (actor, changes, options, userId) => {
    if (changes?.system?.attributes?.hp === undefined || !members().some(m => m.id === actor.id)) return;
    const before = lastHp.get(actor.id), now = hpOf(actor);
    lastHp.set(actor.id, now);
    if (before !== 0 || now <= 0 || actor.type !== "character" || options?.isRest || !isAuthority()) return;
    // Quien actúa en el combate o, fuera de él, el personaje de quien ha hecho el cambio.
    const by = [game.combat?.combatant?.actor, game.users?.get?.(userId)?.character].find(x => x && x.id !== actor.id && members().some(m => m.id === x.id));
    if (by) addDeed("saved", { a: by.name, b: actor.name }).catch(err => console.warn(`${MODULE_ID} | crónica`, err));
  });
  Hooks.on("createActiveEffect", (effect) => {
    if (effect?.statuses?.has?.("dead") && effect.parent?.type === "character" && members().some(m => m.id === effect.parent.id)) addDeed("death", { a: effect.parent.name });
  });
  Hooks.on(`${MODULE_ID}.deed`, (kind, data) => { addDeed(kind, data); });
  Hooks.on(`${MODULE_ID}.arrived`, (dest) => { if (dest?.label) addDeed("arrived", { a: dest.label }); });
}
