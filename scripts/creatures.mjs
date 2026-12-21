/**
 * Encuentros con cuerpo: a qué distancia aparecen (DMG, «Distancia del encuentro») y qué criaturas son, sacadas de los
 * enlaces a actores de la página del apéndice B que enlaza cada resultado. El DJ elige cuántas y salen ocultas en la
 * escena que tenga abierta, alrededor del centro, listas para revelarlas.
 *
 * Si la criatura está en el mundo se usa esa; si sólo está en un compendio, se importa una vez a la carpeta
 * «Expedición: criaturas» y las siguientes veces se reutiliza.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { secretRoll } from "./dice.mjs";
import { regionScene } from "./toa.mjs";

import { expDialog } from "./ui.mjs";
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** Distancia del encuentro por zona (DMG, cap. 3): dados × pies. */
export const DISTANCE = Object.freeze({
  coastalJungle: { dice: "2d6", mult: 10 }, jungle: { dice: "2d6", mult: 10 }, deepJungle: { dice: "2d6", mult: 10 },
  ruins: { dice: "2d6", mult: 10 },
  swamp: { dice: "2d8", mult: 10 }, river: { dice: "2d8", mult: 10 },
  coast: { dice: "6d6", mult: 10 }, lake: { dice: "6d6", mult: 10 }, grassland: { dice: "6d6", mult: 10 },
  hill: { dice: "2d10", mult: 10 }, wasteland: { dice: "2d10", mult: 10 },
  mountain: { dice: "4d10", mult: 10 }
});

/** Tira la distancia del encuentro en esa zona (o null si no aplica). */
export async function rollDistance(zone) {
  const d = DISTANCE[zone];
  if (!d) return null;
  const total = (await secretRoll(d.dice, { theme: "danger" })).total;
  return { feet: total * d.mult, dice: d.dice, mult: d.mult, formula: `${d.dice} × ${d.mult}`, zone };
}

/* -------------------------------------------- */
/*  Criaturas de la página                      */
/* -------------------------------------------- */

const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
const ACTOR_UUID = /(^|\.)Actor\.[A-Za-z0-9]{16}$/;

/** Cuántas: lo que va justo antes del enlace («[[/r 1d4 + 3]]», «2d4», «3», «un»…). */
function countBefore(text) {
  const t = text.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").slice(-80).trimEnd();
  let m = /\[\[\/r(?:oll)?\s+([^\]#]+?)(?:#[^\]]*)?\]\](?:\{[^}]*\})?$/i.exec(t);
  if (m) return m[1].replace(/\s+/g, "").replace(/−/g, "-");
  m = /(\d+d\d+(?:\s*[+\-−]\s*\d+)?)$/i.exec(t);
  if (m) return m[1].replace(/\s+/g, "").replace(/−/g, "-");
  m = /(?:^|[^\w])(\d+)$/.exec(t);
  if (m) return m[1];
  m = /(?:^|[^\p{L}])(\p{L}+)$/u.exec(t);
  if (m && WORDS[m[1].toLowerCase()]) return String(WORDS[m[1].toLowerCase()]);
  return null;
}

/** Enlaces a actores de un texto (sin repetir), con cuántas si lo dice. */
export function parseCreatures(html) {
  const text = String(html ?? "");
  const out = new Map();
  const re = /@UUID\[([^\]]+)\](?:\{([^}]*)\})?|@Actor\[([^\]]+)\](?:\{([^}]*)\})?|<a\b[^>]*data-uuid="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  for (let m; (m = re.exec(text));) {
    const uuid = m[1] ?? (m[3] ? `Actor.${m[3]}` : m[5]);
    if (!ACTOR_UUID.test(uuid) || out.has(uuid)) continue;
    const name = (m[2] ?? m[4] ?? m[6] ?? "").replace(/<[^>]*>/g, "").trim();
    out.set(uuid, { uuid, name: name || null, count: countBefore(text.slice(0, m.index)) });
  }
  return [...out.values()];
}

const pageText = (doc) => doc?.text?.content ?? [...(doc?.pages ?? [])].map(p => p.text?.content ?? "").join("\n") ?? "";

/** Criaturas del resultado de un encuentro (su enlace: un actor o una página). */
export async function creaturesFor(draw) {
  const uuid = draw?.uuid;
  if (!uuid) return [];
  if (ACTOR_UUID.test(uuid)) {
    const a = await fromUuid(uuid);
    return a ? [{ uuid, name: a.name, count: "1" }] : [];
  }
  const doc = await fromUuid(uuid);
  const list = parseCreatures(pageText(doc));
  for (const c of list) c.name ??= (await fromUuid(c.uuid))?.name ?? "—";
  return list;
}

/** Carpeta de actores para las criaturas importadas. */
async function creatureFolder() {
  const found = game.folders?.find?.(f => f.type === "Actor" && f.getFlag?.(MODULE_ID, "creatures"));
  if (found) return found;
  return globalThis.Folder?.create ? Folder.create({ name: loc("Creatures.Folder"), type: "Actor", flags: { [MODULE_ID]: { creatures: true } } }) : null;
}

const sourceOf = (a) => a?._stats?.compendiumSource ?? a?.flags?.core?.sourceId ?? null;

/** El actor del mundo para esa criatura (importándolo del compendio una vez si hace falta). */
export async function resolveCreature({ uuid, name }) {
  if (!uuid) return null;
  if (uuid.startsWith("Actor.")) return game.actors.get(uuid.slice(6)) ?? null;
  const linked = game.actors.find(a => sourceOf(a) === uuid);
  if (linked) return linked;
  const m = /^Compendium\.([^.]+\.[^.]+)\.Actor\.([^.]+)$/.exec(uuid);
  const pack = m ? game.packs?.get?.(m[1]) : null;
  if (!pack) return null;
  const entry = pack.index?.get?.(m[2]);
  const realName = entry?.name ?? name;
  const byName = realName && game.actors.find(a => a.type === "npc" && a.name?.toLowerCase() === realName.toLowerCase());
  if (byName) return byName;
  const folder = await creatureFolder();
  return game.actors.importFromCompendium(pack, m[2], { folder: folder?.id ?? null });
}

/* -------------------------------------------- */
/*  Colocar los tokens                          */
/* -------------------------------------------- */

/** Casillas en espiral cuadrada alrededor de (0,0). */
function* spiral() {
  yield [0, 0];
  for (let r = 1; r < 50; r++) {
    for (let x = -r; x <= r; x++) { yield [x, -r]; yield [x, r]; }
    for (let y = -r + 1; y <= r - 1; y++) { yield [-r, y]; yield [r, y]; }
  }
}

/**
 * Pone los tokens (ocultos por defecto) en la escena abierta, alrededor de su centro y sin pisar otros.
 * @param {{actor: Actor, count: number}[]} list
 */
export async function placeCreatures(list, { scene = globalThis.canvas?.scene, hidden = true } = {}) {
  if (!scene) throw new Error(loc("Creatures.NoScene"));
  if (scene.id === regionScene()?.id) throw new Error(loc("Creatures.ChultMap"));
  const size = scene.dimensions?.size ?? scene.grid?.size ?? 100;
  const d = scene.dimensions ?? {};
  const cx = (d.sceneX ?? 0) + (d.sceneWidth ?? scene.width ?? 0) / 2, cy = (d.sceneY ?? 0) + (d.sceneHeight ?? scene.height ?? 0) / 2;
  const span = Math.max(1, ...list.map(c => Math.ceil(c.actor?.prototypeToken?.width ?? 1)));
  const step = size * span;
  const x0 = Math.floor(cx / size) * size, y0 = Math.floor(cy / size) * size;
  const taken = new Set([...(scene.tokens ?? [])].map(t => `${Math.round(t.x / step)},${Math.round(t.y / step)}`));
  const cells = spiral();
  const docs = [];
  for (const { actor, count } of list) {
    for (let k = 0; k < Math.max(0, Math.floor(count)); k++) {
      // Con .next() a mano: un «break» dentro de for…of cerraría la espiral para las siguientes.
      let x = x0, y = y0;
      for (let c = cells.next(); !c.done; c = cells.next()) {
        x = x0 + c.value[0] * step; y = y0 + c.value[1] * step;
        if (!taken.has(`${Math.round(x / step)},${Math.round(y / step)}`)) break;
      }
      taken.add(`${Math.round(x / step)},${Math.round(y / step)}`);
      const td = await actor.getTokenDocument({ x, y, hidden });
      docs.push(td?.toObject?.() ?? td);
    }
  }
  if (!docs.length) return [];
  return scene.createEmbeddedDocuments("Token", docs);
}

/** Cuántas por defecto: tira la fórmula (sin dados en pantalla). */
async function defaultCount(formula) {
  if (!formula) return 1;
  try { return Math.max(1, (await new Roll(formula).evaluate()).total); } catch { return 1; }
}

/**
 * Botón «Colocar criaturas» de la tarjeta: lista las criaturas del encuentro, el DJ elige cuántas de cada una y se
 * colocan ocultas en la escena abierta.
 */
export async function placeFromEncounter(uuid, { feet = null } = {}) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const list = await creaturesFor({ uuid });
  if (!list.length) { ui.notifications?.warn(loc("Creatures.None")); return []; }
  const scene = globalThis.canvas?.scene ?? null;
  const onMap = scene && scene.id === regionScene()?.id;
  for (const c of list) c.default = await defaultCount(c.count);
  const rows = list.map(c => `<li class="exp-creature"><a class="content-link" data-link data-uuid="${esc(c.uuid)}"><i class="fa-solid fa-dragon"></i> ${esc(c.name)}</a>`
    + `<input type="number" name="n" data-uuid="${esc(c.uuid)}" min="0" max="40" value="${c.default}">`
    + `<span class="exp-muted">${c.count && c.count !== String(c.default) ? esc(loc("Creatures.Rolled", { formula: c.count })) : ""}</span></li>`).join("");
  const content = `<div class="exp-creatures">`
    + (feet != null ? `<p><i class="fa-solid fa-ruler"></i> ${esc(loc("Creatures.Distance", { feet }))}</p>` : "")
    + `<ul class="exp-list">${rows}</ul>`
    + `<label class="exp-check"><input type="checkbox" name="hidden" checked> ${esc(loc("Creatures.Hidden"))}</label>`
    + `<p class="${onMap || !scene ? "exp-bad" : "exp-hint"}">${esc(!scene ? loc("Creatures.NoScene") : onMap ? loc("Creatures.ChultMap") : loc("Creatures.Where", { scene: scene.name }))}</p></div>`;
  const answer = await expDialog("wait", {
    title: loc("Creatures.Title"), icon: "fa-solid fa-chess-pawn", content, rejectClose: false,
    buttons: [
      { action: "place", label: loc("Creatures.Place"), icon: "fa-solid fa-chess-pawn", default: true,
        callback: (ev, button) => ({ counts: Object.fromEntries([...button.form.querySelectorAll("input[name=n]")].map(i => [i.dataset.uuid, Number(i.value) || 0])),
          hidden: !!button.form.querySelector("input[name=hidden]")?.checked }) },
      { action: "cancel", label: loc("Creatures.Cancel"), icon: "fa-solid fa-xmark" }
    ]
  });
  if (!answer || typeof answer !== "object") return [];
  const chosen = [];
  for (const c of list) {
    const n = answer.counts?.[c.uuid] ?? 0;
    if (n <= 0) continue;
    const actor = await resolveCreature(c);
    if (!actor) { ui.notifications?.warn(loc("Creatures.Missing", { name: c.name })); continue; }
    chosen.push({ actor, count: n });
  }
  const made = await placeCreatures(chosen, { hidden: answer.hidden !== false });
  if (made.length) ui.notifications?.info(loc(answer.hidden !== false ? "Creatures.PlacedHidden" : "Creatures.Placed", { n: made.length, scene: (globalThis.canvas?.scene)?.name ?? "" }));
  return made;
}

export function initCreatures() {
  Hooks.on(`${MODULE_ID}.cardAction`, async (action, message, button) => {
    if (action !== "exp-enc-place" || !game.user.isGM) return;
    try { await placeFromEncounter(button.dataset.uuid, { feet: button.dataset.feet ? Number(button.dataset.feet) : null }); }
    catch (err) { ui.notifications.error(err.message); }
  });
}
