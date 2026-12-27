/**
 * Diario de la expedición: una página por día en un journal del mundo, escrita sola al amanecer.
 */
import { encounterName } from "./encounter-names.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { ACTIVITIES } from "./camp.mjs";
import { zoneOfHex } from "./zones.mjs";
import { weatherLabel } from "./weather.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const name = (id) => game.actors.get(id)?.name ?? "—";

export async function diaryJournal() {
  const title = loc("Diary.Title");
  let j = game.journal.find(e => e.getFlag?.(MODULE_ID, "diary")) ?? game.journal.getName(title);
  if (j) return j;
  let folder = game.folders?.find?.(f => f.type === "JournalEntry" && f.getFlag?.(MODULE_ID, "folder"));
  if (!folder && globalThis.Folder?.create) folder = await Folder.create({ name: loc("Title"), type: "JournalEntry", flags: { [MODULE_ID]: { folder: true } } });
  return JournalEntry.create({ name: title, folder: folder?.id ?? null, flags: { [MODULE_ID]: { diary: true } } });
}

const section = (title, body) => body ? `<h3>${esc(title)}</h3>${body}` : "";
const list = (items) => items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>` : "";

/** Contenido HTML del día. */
export function dayHTML(s, day) {
  const parts = [];
  const route = (s.hexes?.path ?? []).map(k => `${esc(k)} (${esc(loc(`Zone.${zoneOfHex(k)}`))})`);
  parts.push(section(loc("Diary.Route"), s.inPlace ? `<p>${esc(loc("Card.End.InPlace"))}</p>` : `<p>${route.join(" → ") || "—"}</p>`));
  parts.push(section(loc("Diary.Weather"), `<p>${esc(weatherLabel(s.weather))}</p>`));
  if (s.nav) parts.push(section(loc("Diary.Navigation"), `<p>${esc(loc(s.nav.success ? "Log.navOk" : "Log.navLost", { dc: s.nav.dc ?? "—", total: s.nav.total ?? "—" }))} ${esc(s.nav.navigator ?? "")}</p>`));
  parts.push(section(loc("Diary.Encounters"), list((s.encounters ?? []).filter(e => e.countsAsEncounter !== false).map(e =>
    `${esc(loc(`Enc.Slot.${e.slot}`))}: ${e.hit ? `<strong>${esc(encounterName(e.draw?.name))}</strong>` : esc(loc("Diary.NoEncounter", { roll: e.roll, target: e.target }))}`))));
  const camp = Object.entries(s.camp?.choices ?? {}).filter(([, k]) => k).map(([id, k]) => {
    const r = s.camp.results?.[id];
    const res = r ? (r.success ? ` ✔${r.food ? ` ${r.food} lb` : ""}${r.water ? ` ${r.water} gal` : ""}${r.raw ? ` ${r.raw} gal ${loc("Reserve.raw").toLowerCase()}` : ""}${r.cache ? ` · ${loc("Camp.Cache")}` : ""}` : " ✖") : "";
    return `${esc(name(id))}: ${esc(ACTIVITIES[k] ? loc(`Activity.${k}`) : k)}${esc(res)}`;
  });
  parts.push(section(loc("Diary.Camp"), list(camp)));
  const c = s.camp?.consumption;
  if (c) parts.push(section(loc("Diary.Supper"), list([
    ...(c.shortWater?.length ? [`${esc(loc("Consume.Thirsty"))}: ${esc(c.shortWater.map(name).join(", "))}`] : []),
    ...(c.shortFood?.length ? [`${esc(loc("Consume.Hungry"))}: ${esc(c.shortFood.map(name).join(", "))}`] : []),
    ...(c.rawDrinkers?.length ? [`${esc(loc("Consume.RawDrinkers"))}: ${esc(c.rawDrinkers.map(name).join(", "))}`] : []),
    ...(!c.shortWater?.length && !c.shortFood?.length ? [esc(loc("Consume.AllFed"))] : [])
  ])));
  const watches = (s.camp?.watches ?? []).map((w, i) => `${esc(loc("Camp.Shift", { n: i + 1 }))}: ${esc(w.map(name).join(", ") || "—")}`);
  parts.push(section(loc("Diary.Night"), list(watches)));
  const events = (s.log ?? []).filter(l => ["save", "exhaustion", "disease"].includes(l.kind)).map(l => esc(l.text));
  parts.push(section(loc("Diary.Health"), list(events)));
  return `<p><em>${esc(loc("Diary.Intro", { day }))}</em></p>${parts.join("")}`;
}

/** Una página para los días pasados en la ciudad. */
export async function writeCityPage(from, to, html) {
  const j = await diaryJournal();
  const [page] = await j.createEmbeddedDocuments("JournalEntryPage", [{ name: loc("Diary.PageName", { day: to - from > 1 ? `${from}–${to - 1}` : from, zone: loc("Inn.Port") }), type: "text", text: { content: html, format: 1 }, flags: { [MODULE_ID]: { day: from, city: true } } }]);
  return page;
}

/** Escribe la página del día que termina. */
export async function writeDayPage(s, day) {
  const j = await diaryJournal();
  const zone = loc(`Zone.${s.startZone ?? "unknown"}`);
  const [page] = await j.createEmbeddedDocuments("JournalEntryPage", [{
    name: loc("Diary.PageName", { day, zone }), type: "text", text: { content: dayHTML(s, day), format: 1 },
    flags: { [MODULE_ID]: { day } }
  }]);
  return page;
}
