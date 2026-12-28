/**
 * Cómo los tratan en cada posada: puntos, lo que ganan y los encargos de la casa. Se guarda en `journey.inns`:
 * `{ <casa>: { pts, day, told, job, done } }`. El número y la nota de cada encargo son solo del DJ. Los datos, en `data/inn-regulars.mjs`.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { card, postCard } from "./chat.mjs";
import { JOBS, JOB_POINTS, KNOWN_AT, PERKS, levelOf } from "./data/inn-regulars.mjs";
import { INNS } from "./data/inns.mjs";
import { readJourney, updateJourney } from "./journey.mjs";
import { getDay, party } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const T = (key, data) => loc(`Inn.${key}`, data);
const needGM = () => { if (!game.user.isGM) throw new Error(loc("Errors.gmOnly")); };

/** `{ pts, level, next, day, told, job, done }` de esa casa. */
export function knownAt(inn) {
  const k = readJourney().inns?.[inn] ?? {}, pts = Math.max(0, Number(k.pts) || 0), level = levelOf(pts);
  return { pts, level, next: KNOWN_AT[level] ?? null, day: k.day ?? null, told: Number(k.told) || 0, job: JOBS[inn][k.job] ? k.job : null, done: Array.isArray(k.done) ? k.done : [] };
}
export const hasPerk = (perk) => Object.keys(PERKS).some(inn => { const n = PERKS[inn].indexOf(perk); return n >= 0 && knownAt(inn).level > n; });

/** Cambia los puntos. Al llegar por primera vez a un trato, lo cuenta en el chat. */
async function change(inn, n, extra = {}) {
  const was = knownAt(inn), pts = Math.min(99, Math.max(0, was.pts + n)), level = levelOf(pts);
  await updateJourney({ inns: { [inn]: { pts, told: Math.max(was.told, level), ...extra } } });
  for (let x = was.told + 1; x <= level; x++) await postCard(card({ icon: INNS[inn].icon, kind: "inn", tone: "good", title: T(`Known.Level.${x}`), subtitle: T(`${inn}.Name`),
    body: `<blockquote class="exp-read">${esc(T(`Known.${inn}.${x}`))}</blockquote><p><strong>${esc(T(`Known.Perk.${PERKS[inn][x - 1]}`))}</strong></p>` }), { flags: { kind: "inn" } });
  return pts;
}
/** Hoy han estado en esa casa (solo cuenta una vez al día). Lo llama el DJ activo al servir y al pasar la noche. */
export async function visited(inn, day = getDay()) { if (INNS[inn] && knownAt(inn).day !== day) await change(inn, 1, { day }); }
/** El DJ: se portaron bien (+1) o mal (−1). */
export async function moveKnown(inn, n) { needGM(); return change(inn, Math.sign(Number(n) || 0)); }

/* -------------------------------------------- */
/*  Encargos de la casa                         */
/* -------------------------------------------- */

export const jobsLeft = (inn) => Object.keys(JOBS[inn]).filter(k => !knownAt(inn).done.includes(k));
export const jobText = (inn, job, part) => T(`Job.${inn}.${job}.${part}`);
/** El DJ: la casa les pide algo. Lo que piden lo ven todos; lo que pasa de verdad, solo él. */
export async function askJob(inn) {
  needGM();
  if (knownAt(inn).job) return knownAt(inn).job;
  const left = jobsLeft(inn);
  if (!left.length) throw new Error(T("Job.None"));
  const n = (await new Roll(`1d${left.length}`).evaluate()).total, job = left[Math.min(left.length, Math.max(1, n)) - 1];
  await updateJourney({ inns: { [inn]: { job } } });
  await postCard(card({ icon: "fa-solid fa-handshake", kind: "inn", title: jobText(inn, job, "Name"), subtitle: T(`${inn}.Name`), body: `<blockquote class="exp-read">${esc(jobText(inn, job, "Ask"))}</blockquote>` }), { flags: { kind: "inn" } });
  await postCard(card({ icon: "fa-solid fa-user-secret", kind: "inn", title: jobText(inn, job, "Name"), subtitle: loc("Guides.OnlyGM"), body: `<p>${esc(jobText(inn, job, "Note"))}</p>` }), { gmOnly: true, flags: { kind: "innJob" } });
  return job;
}
/** El DJ: cumplido (cobra el fondo del grupo y sube el trato) o dejado (puede volver a salir). `coins`: cómo se escribe un precio. */
export async function endJob(inn, ok, coins = String) {
  needGM();
  const { job, done } = knownAt(inn), fund = party();
  if (!job) return false;
  if (!ok) { await updateJourney({ inns: { [inn]: { job: null } } }); return false; }
  const cp = JOBS[inn][job], c = fund?.system?.currency ?? {};
  await updateJourney({ inns: { [inn]: { job: null, done: [...done, job] } } });
  if (fund?.update) await fund.update({ "system.currency": { ...c, gp: (Number(c.gp) || 0) + Math.floor(cp / 100), sp: (Number(c.sp) || 0) + Math.floor((cp % 100) / 10) } });
  await postCard(card({ icon: "fa-solid fa-handshake", kind: "inn", tone: "good", title: jobText(inn, job, "Name"), subtitle: T(`${inn}.Name`), body: `<p>${esc(T("Job.Paid", { gp: coins(cp) }))}</p>` }), { flags: { kind: "inn" } });
  await change(inn, JOB_POINTS);
  Hooks.callAll(`${MODULE_ID}.innJob`, { inn, job });
  return true;
}
