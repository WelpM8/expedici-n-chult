/** 1.62.0: Roshan Blackwater. Su ficha (con las cifras de sus textos), su compendio, su favor, la parte de los alijos y su sitio en la lista. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, hooks, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`), here = (f) => new URL(`../${f}`, import.meta.url);
const C = await imp("data/cast"), Pack = await imp("cast-pack"), G = await imp("guides"), B = await imp("guide-bond"), F = await imp("guide-favors"), V = await imp("apps/guide-view");
const { GUIDES, TIERS, GUIDE_KEYS } = await imp("data/guides"), { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { getState } = await imp("state"), { hudCardHTML } = await imp("hud");
(await imp("trip-mods")).initTripMods(); G.initGuides();
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; }, last = () => clean(messages.at(-1).content);
setDay(50);

// 1. La ficha: ids válidos y sin repetir, nada sin traducir, imágenes que existen y las cifras que dicen sus textos.
const [r] = C.castDocs();
{
  const ids = [r._id, ...r.items.flatMap(i => [i._id, ...Object.keys(i.system.activities ?? {}), ...i.effects.map(e => e._id)])];
  for (const id of ids) assert.match(id, /^[A-Za-z0-9]{16}$/, id); assert.equal(new Set(ids).size, ids.length); clean(JSON.stringify(r));
  for (const src of [r.img, r.prototypeToken.texture.src, GUIDES.roshan.img]) assert.ok(existsSync(here(src.replace("modules/expedicion-chult/", ""))), src);
  assert.ok(r.prototypeToken.actorLink); assert.equal(r.type, "npc"); assert.ok(GUIDES.roshan.match.test(r.name));
  const s = r.system, mod = (k) => Math.floor((s.abilities[k].value - 10) / 2), prof = 2, item = (at) => r.items.find(i => i.flags["expedicion-chult"].cast === `roshan.${at}`), text = (at) => item(at).system.description.value;
  const [n, die, plus] = s.attributes.hp.formula.match(/\d+/g).map(Number); assert.equal(plus, n * mod("con")); assert.equal(s.attributes.hp.max, Math.floor(n * (die + 1) / 2) + plus);
  for (const [at, k] of [["Sabre", "str"], ["Claws", "str"], ["Pistol", "dex"]]) {
    const { number, denomination } = item(at).system.damage.base, m = mod(k), hit = m + prof;
    assert.ok(text(at).includes(`${hit >= 0 ? "+" : "−"}${Math.abs(hit)} to hit`), at); assert.ok(text(at).includes(`${Math.floor(number * (denomination + 1) / 2 + m)} (${number}d${denomination} ${m < 0 ? "−" : "+"} ${Math.abs(m)})`), at);
  }
  const slam = Object.values(item("Slam").system.activities)[0]; assert.equal(slam.save.dc.formula, String(8 + prof + mod("str"))); assert.ok(text("Slam").includes(`DC ${slam.save.dc.formula}`)); assert.ok(text("Slam").includes(`15 (2d10 + ${mod("str")})`));
  assert.deepEqual([slam.damage.parts[0].number, slam.damage.parts[0].denomination], [2, 10]); assert.equal(slam.effects[0]._id, item("Slam").effects[0]._id); assert.equal(item("Slam").system.uses.recovery[0].formula, "5");
  const shell = item("Shell").effects[0]; assert.equal(shell.changes.find(c => c.key === "system.attributes.ac.bonus").value, "4"); assert.match(text("Shell"), /\+4 bonus to AC/); assert.equal(shell.transfer, false); assert.deepEqual(shell.changes.slice(1).map(c => c.value), ["1", "1", "-1"]);
  assert.equal(item("Clumsy").effects[0].changes.length, 3); assert.equal(item("Clumsy").effects[0].transfer, true); assert.equal(item("Bullets").system.quantity, 6); assert.equal(item("Pistol").system.ammunition.type, "firearmBullet");
  assert.match(s.details.biography.value, /Aremag/); assert.doesNotMatch(s.details.biography.public, /Aremag|nineteen/, "lo que calla, solo para el DJ");
  // Los dos idiomas, con las mismas cifras.
  const [es, en] = ["es", "en"].map(l => JSON.parse(readFileSync(here(`lang/${l}.json`))).EXP), nums = (t) => (t.replaceAll("1,000", "1000").match(/\d+/g) ?? []).sort().join();
  for (const at of Object.keys(es.Cast.roshan.Item)) assert.equal(nums(es.Cast.roshan.Item[at].Text), nums(en.Cast.roshan.Item[at].Text), at);
  for (const k of ["Perk", "Flaw", "Favor", "Legacy", "FlawGone", "Cue"]) assert.equal(nums(es.Guides.roshan[k]), nums(en.Guides.roshan[k]), k);
  for (const t of [es, en]) { assert.match(t.Guides.roshan.Perk, /−4.*\+2.*−4/); assert.match(t.Guides.roshan.Flaw, /−1.*\+2/); assert.match(t.Guides.roshan.Legacy, /−2.*\+1/); }
}
// 2. El manifiesto lleva el compendio, con su carpeta en el módulo.
{
  const m = JSON.parse(readFileSync(here("module.json"))), p = m.packs.find(x => x.name === Pack.CAST_PACK); assert.equal(p.type, "Actor"); assert.ok(existsSync(here(`${p.path}/CURRENT`))); assert.ok(m.packFolders[0].packs.includes(p.name)); assert.equal(p.ownership.PLAYER, "NONE", "los jugadores no leen lo que calla");
}
// 3. Contratarlo pone su ficha en el mundo, una vez, aunque el compendio esté recién hecho.
{
  const store = new Map(), world = [...(game.actors.contents ?? [])], packs = game.packs, actors = game.actors;
  const pack = { collection: "expedicion-chult.personajes", locked: false, configure: async () => {}, getIndex: async () => [...store.values()], getDocument: async (id) => store.get(id) ?? null, documentClass: { deleteDocuments: async (ids) => ids.forEach(i => store.delete(i)), createDocuments: async (d) => d.forEach(x => store.set(x._id, x)) } };
  let brought = 0; game.packs = { get: (id) => (id === "expedicion-chult.personajes" ? pack : null) };
  game.actors = Object.assign(Object.create(actors), { contents: world, importFromCompendium: async (p, id) => { brought++; const a = { ...p.documentClass, ...store.get(id), id: "w1" }; world.push(a); return a; } });
  Pack.registerCastPack(); assert.equal(Pack.canBring("roshan"), true); assert.equal(Pack.canBring("azaka"), false);
  await G.hireGuide("roshan", "advance", { charge: false }); await new Promise(f => setTimeout(f, 10)); assert.equal(brought, 1); assert.equal(G.guideActor("roshan").id, "w1");
  await Promise.all([Pack.bringGuide("roshan"), Pack.bringGuide("roshan")]); assert.equal(brought, 1, "no se repite"); assert.equal(await Pack.syncCastPack(), "current");
  user.isGM = false; world.pop(); await assert.rejects(Pack.bringGuide("roshan")); user.isGM = true;
  game.packs = packs; game.actors = actors;
}
// 4. Cobra lo que cobra, y ayuda donde ayuda.
{
  assert.deepEqual(G.guidePrice("roshan"), { fee: 20, days: 30, gp: 600 }); assert.ok(GUIDE_KEYS.every(k => TIERS.includes(GUIDES[k].tier))); assert.ok(GUIDE_KEYS.every(k => k === "roshan" || GUIDES[k].fee < 20), "nadie cobra más");
  const dc = (kind, zone) => { const [all, bare] = [false, true].map(b => computeDC(kind, { zone, rules, weather: { sky: "light" }, bare: b }).parts.reduce((n, p) => n + p.value, 0)); return all - bare; };
  assert.equal(dc("nav", "coastalJungle"), -4); assert.equal(dc("nav", "deepJungle"), 0); assert.equal(dc("explore", "jungle"), -4); assert.equal(G.guideNumber("cache"), 2); assert.equal(G.guideNumber("shelter"), 2); assert.equal(G.guideNumber("day"), -1);
  let html = ""; dialogs.answer = (o) => { html += o.content; return null; }; await V.chooseGuide(); clean(html); assert.ok(html.indexOf('value="roshan"') < html.indexOf('value="salida"'), "el primero, por caro"); assert.match(html, /assets\/guides\/roshan-face\.webp/); assert.match(html, /data-xg-need="loot"/); assert.match(html, /on the coast and in coastal jungle/);
  clean(V.guideCardHTML()); clean(V.sheetHTML()); assert.match(clean(hudCardHTML()), /roshan-face\.webp/);
}
// 5. Su favor: medio cofre y un hexágono menos; leal, el cofre entero y sin desvío. Siempre con un alijo para el DJ.
{
  let caches = 0; Hooks.on("expedicion-chult.campCache", () => { caches++; });
  const go = async (loyalty, hexes) => { setState({ phase: "travel", stopped: null, inPlace: false, weather: { sky: "light", event: null }, hexes, encounters: [] }); await B.patchBond("roshan", { loyalty, favorDay: null }); partyActor.system.currency.gp = 0; await F.useFavor(); return partyActor.system.currency.gp; };
  dice.queue.push(15); assert.equal(await go(5, { allowed: 2, moved: 1 }), 37); assert.equal(getState().hexes.allowed, 1); assert.equal(caches, 1); assert.match(messages.map(m => m.content).join(), /keeps 38/);
  dice.queue.push(15); assert.equal(await go(6, { allowed: 2, moved: 2 }), 37); assert.equal(getState().hexes.allowed, 2, "ya no quedaba camino que perder");
  dice.queue.push(15); assert.equal(await go(10, { allowed: 2, moved: 0 }), 75); assert.equal(getState().hexes.allowed, 2); assert.equal(caches, 3); assert.equal(G.guideNumber("shelter"), 0, "leal: ya no estorba");
}
// 6. «El oficio»: cada alijo deja algo para el fondo, y más con el último rango.
{
  await B.patchBond("roshan", { loyalty: 6, path: "plunder", shared: 3 }); partyActor.system.currency.gp = 0; assert.equal(await G.cacheCoin(), 15); assert.equal(partyActor.system.currency.gp, 15); assert.match(last(), /inside pocket/);
  await B.patchBond("roshan", { shared: 15 }); assert.equal(await G.cacheCoin(), 30); assert.equal(F.favorRest(G.currentGuide()), 3); await B.patchBond("roshan", { path: "crew" }); assert.equal(await G.cacheCoin(), 0); assert.equal(G.guideNumber("dawnHP"), 6);
}
assert.ok(members.length && hooks && settings); console.log("CAST_OK");
