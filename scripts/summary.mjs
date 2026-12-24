/**
 * Resumen de la expedición: al amanecer se apuntan las cifras del día que termina (hexágonos, encuentros, comida y
 * agua, lluvia, magia, cansancio, enfermedades, alijos) y con ellas se hace una tarjeta para el DJ y una página
 * «Resumen de la expedición» en el diario, con los totales y un día por fila.
 */
import { encounterName, shortName } from "./encounter-names.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { diaryJournal } from "./diary.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const sum = (o) => r2(Object.values(o ?? {}).reduce((n, x) => n + (Number(x) || 0), 0));

/** Lo que hizo cada uno ese día, para la crónica: comida, agua, cuidados, historias y obra. */
function peopleOf(s) {
  const by = new Map();
  const add = (id, field, n) => {
    const name = game.actors?.get?.(id)?.name;
    if (!name || !(n > 0)) return;
    const p = by.get(id) ?? { name };
    p[field] = r2((p[field] ?? 0) + n);
    by.set(id, p);
  };
  for (const group of [s.camp?.results, s.camp?.march]) for (const [id, r] of Object.entries(group ?? {})) {
    add(id, "food", r?.food); add(id, "water", (r?.water ?? 0) + (r?.raw ?? 0));
    if (r?.success && ["nurse", "tend"].includes(r.key)) add(id, "care", 1);
    if (r?.success && r.key === "tales") add(id, "tales", 1);
    add(id, "work", r?.work);
  }
  return [...by.values()];
}

/** Cifras de un día a partir del estado de la expedición antes del amanecer. */
export function statsFromState(s, day) {
  const c = s.camp?.consumption ?? {};
  const hits = (s.encounters ?? []).filter(e => e.hit && e.countsAsEncounter !== false);
  const logs = s.log ?? [];
  const path = s.hexes?.path ?? [];
  return {
    day, zone: s.startZone ?? null, hexes: s.inPlace ? 0 : Math.max(0, path.length - 1),
    encounters: hits.length, names: hits.map(e => shortName(e.draw?.name) || "—"),
    food: sum(c.food), water: sum(c.water), rain: r2(c.rain), magicWater: r2(c.magic?.water), magicFood: r2(c.magic?.food),
    exhaustion: logs.filter(l => l.kind === "exhaustion").length,
    diseases: logs.filter(l => l.kind === "disease" && l.contracted).length,
    caches: logs.filter(l => l.kind === "cache").length,
    sky: s.weather?.sky ?? null, lost: !!(s.nav && !s.nav.success),
    event: s.weather?.event ?? null, season: s.weather?.season ?? null, hungry: !!(c.shortWater?.length || c.shortFood?.length), people: peopleOf(s),
    from: path[0] ?? null, to: path.at(-1) ?? null
  };
}

/** Días apuntados, en orden. */
export const dayStats = () => [...(game.settings.get(MODULE_ID, "stats")?.days ?? [])].sort((a, b) => a.day - b.day);

/** Apunta (o sustituye) las cifras de un día. */
export async function recordDay(entry) {
  const days = dayStats().filter(d => d.day !== entry.day);
  days.push(entry);
  days.sort((a, b) => a.day - b.day);
  await game.settings.set(MODULE_ID, "stats", { days });
  return entry;
}

/** Olvida todas las cifras (al borrar el diario). */
export const clearStats = () => game.settings.set(MODULE_ID, "stats", { days: [] });

/** Totales de la expedición. */
export function totals(days = dayStats()) {
  const t = (k) => r2(days.reduce((n, d) => n + (Number(d[k]) || 0), 0));
  return { days: days.length, first: days[0]?.day ?? null, last: days.at(-1)?.day ?? null, hexes: t("hexes"), encounters: t("encounters"),
    food: t("food"), water: t("water"), rain: t("rain"), magicWater: t("magicWater"), magicFood: t("magicFood"),
    exhaustion: t("exhaustion"), diseases: t("diseases"), caches: t("caches"), lost: days.filter(d => d.lost).length };
}

const rowsOf = (T) => [
  { label: loc("Summary.Days"), value: String(T.days) },
  { label: loc("Summary.Hexes"), value: String(T.hexes) },
  { label: loc("Summary.Encounters"), value: String(T.encounters) },
  { label: loc("Summary.Food"), value: loc("Summary.Lb", { n: T.food }) },
  { label: loc("Summary.Water"), value: loc("Summary.Gal", { n: T.water }) },
  { label: loc("Summary.Rain"), value: loc("Summary.Gal", { n: T.rain }) },
  { label: loc("Summary.Magic"), value: `${loc("Summary.Gal", { n: T.magicWater })} · ${loc("Summary.Lb", { n: T.magicFood })}` },
  { label: loc("Summary.Exhaustion"), value: String(T.exhaustion) },
  { label: loc("Summary.Diseases"), value: String(T.diseases) },
  { label: loc("Summary.Caches"), value: String(T.caches) },
  { label: loc("Summary.Lost"), value: String(T.lost) }
];

const zoneName = (z) => (z ? loc(`Zone.${z}`) : "—");
const skyName = (k) => (k && game.i18n?.has?.(`EXP.Weather.Sky.${k}`) ? loc(`Weather.Sky.${k}`) : (k ?? "—"));

/** HTML de la página del resumen. */
export function summaryHTML(days = dayStats()) {
  const T = totals(days);
  const head = ["Day", "Zone", "Hexes", "Encounters", "Food", "Water", "Rain", "Magic", "Exhaustion", "Diseases", "Caches", "Weather"]
    .map(k => `<th>${esc(loc(`Summary.Col.${k}`))}</th>`).join("");
  const body = days.map(d => `<tr><td>${d.day}${d.lost ? " ⚠" : ""}</td><td>${esc(zoneName(d.zone))}</td><td>${d.hexes ?? 0}</td>`
    + `<td>${d.encounters ?? 0}${d.names?.length ? ` <small>(${esc(d.names.map(encounterName).join(", "))})</small>` : ""}</td>`
    + `<td>${r2(d.food)}</td><td>${r2(d.water)}</td><td>${r2(d.rain)}</td><td>${r2(d.magicWater)} / ${r2(d.magicFood)}</td>`
    + `<td>${d.exhaustion ?? 0}</td><td>${d.diseases ?? 0}</td><td>${d.caches ?? 0}</td><td>${esc(skyName(d.sky))}</td></tr>`).join("");
  const list = rowsOf(T).map(r => `<li><strong>${esc(r.label)}:</strong> ${esc(r.value)}</li>`).join("");
  return `<p><em>${esc(T.days ? loc("Summary.Intro", { first: T.first, last: T.last }) : loc("Summary.Empty"))}</em></p>`
    + `<h3>${esc(loc("Summary.Totals"))}</h3><ul>${list}</ul>`
    + `<h3>${esc(loc("Summary.ByDay"))}</h3><table class="exp-summary"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
    + `<p class="exp-hint"><small>${esc(loc("Summary.Legend"))}</small></p>`;
}

/** Crea o actualiza la página del resumen en el diario. */
export async function writeSummaryPage() {
  const j = await diaryJournal();
  const content = summaryHTML();
  const page = [...(j.pages ?? [])].find(p => p.getFlag?.(MODULE_ID, "summary") ?? p.flags?.[MODULE_ID]?.summary);
  if (page) { await page.update({ name: loc("Summary.PageName"), "text.content": content }); return page; }
  const [created] = await j.createEmbeddedDocuments("JournalEntryPage", [{ name: loc("Summary.PageName"), type: "text", sort: -100000,
    text: { content, format: 1 }, flags: { [MODULE_ID]: { summary: true } } }]);
  return created;
}

/** Tarjeta del resumen para el DJ (y la página del diario al día). */
export async function postSummary() {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const days = dayStats();
  const T = totals(days);
  const page = await writeSummaryPage();
  const link = page?.uuid ? `<p><a class="content-link" draggable="true" data-link data-uuid="${esc(page.uuid)}"><i class="fa-solid fa-book-open"></i> ${esc(loc("Summary.PageName"))}</a></p>` : "";
  const html = card({ icon: "fa-solid fa-scroll", kind: "summary", title: loc("Summary.Title"),
    subtitle: T.days ? loc("Summary.Range", { first: T.first, last: T.last }) : "", rows: rowsOf(T),
    body: (T.days ? "" : `<p>${esc(loc("Summary.Empty"))}</p>`) + link });
  const message = await postCard(html, { gmOnly: true, flags: { kind: "summary" } });
  return { message, page, totals: T };
}
