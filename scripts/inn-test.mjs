/**
 * Prueba de la carta en tu propio Foundry (1.79.0): un personaje temporal toma cada cosa, se mira en su ficha si la cifra ha
 * cambiado lo que tenía que cambiar, y se borra. No toca a nadie más ni saca tarjetas. La lanza el diagnóstico.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { fullRest } from "./rest-guard.mjs";
import { COCKTAIL, FARE, changesOf, upOf } from "./data/inns.mjs";

const num = (v) => Number(v) || 0;
/** Dónde se ve en la ficha cada cosa que sube la carta. */
const READ = {
  init: (a) => num(a.system.attributes?.init?.total), conc: (a) => num(a.system.attributes?.concentration?.save), speed: (a) => num(a.system.attributes?.movement?.speeds?.walk ?? a.system.attributes?.movement?.walk),
  conSave: (a) => num(a.system.abilities?.con?.save?.value ?? a.system.abilities?.con?.save), wisSave: (a) => num(a.system.abilities?.wis?.save?.value ?? a.system.abilities?.wis?.save)
};
const read = (a, stat) => (READ[stat] ?? ((x) => num(x.system.skills?.[stat]?.total)))(a);

/** El último resultado, para enseñarlo en el diagnóstico: `{ ok, bad: [«…»] }`. */
let last = null;
export const lastInnTest = () => last;

/** @returns {Promise<{ok: number, bad: string[]}>} */
export async function innSelfTest() {
  const actor = await Actor.create({ name: loc("Inn.TestName"), type: "character", system: { attributes: { movement: { speeds: { walk: "30" } } } }, flags: { [MODULE_ID]: { innTest: true } } });
  const bad = [];
  let ok = 0;
  let inSystem = false;
  try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
  try {
    for (const f of [...Object.values(FARE), COCKTAIL]) for (const up of f.flip ?? [upOf(f, "lizard")]) {
      const changes = changesOf({ up, adv: f.adv });
      if (!changes.length) continue;
      const before = up.map(([stat]) => read(actor, stat));
      const [fx] = await actor.createEmbeddedDocuments("ActiveEffect", [{ name: f.key, disabled: false, duration: { seconds: 3600 }, ...(inSystem ? { system: { changes } } : { changes }) }]);
      const miss = up.filter(([stat, n], i) => read(actor, stat) - before[i] !== n).map(([stat]) => loc(`Inn.Stat.${stat}`));
      // Lo que da ventaja lo lee AC5E en cada tirada: aquí se mira que el efecto haya quedado puesto y en marcha.
      if (f.adv && (!fx || fx.disabled || fx.duration?.expired)) miss.push(loc("Inn.TestAdv"));
      if (miss.length) bad.push(`${loc(`Inn.Fare.${f.key}.Name`)} (${miss.join(", ")})`); else ok++;
      await actor.deleteEmbeddedDocuments("ActiveEffect", [fx.id]);
    }
    // Un descanso largo de verdad, con los módulos de esta mesa (Rest Recovery lo guarda a su manera).
    if (await fullRest(actor, { dialog: false, chat: false, newDay: true, advanceTime: false })) ok++; else bad.push(loc("Inn.TestRest"));
  } finally { await actor.delete(); }
  last = { ok, bad };
  return last;
}
