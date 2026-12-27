/** 1.62.0 a 1.65.0: Roshan Blackwater, Beatrix Flint, Lyricus Notadorada y Trece. Sus fichas (con las cifras de sus textos), su compendio, su favor, la parte de los alijos y su sitio en la lista. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { members, setState, settings, user } from "./helpers/world.mjs";
import { dialogs, dice, hooks, liven, messages, partyActor, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`), here = (f) => new URL(`../${f}`, import.meta.url);
const C = await imp("data/cast"), U = await imp("upkeep"), Grime = await imp("gear-grime"), P = await imp("guide-paths"), Pack = await imp("cast-pack"), G = await imp("guides"), B = await imp("guide-bond"), F = await imp("guide-favors"), V = await imp("apps/guide-view");
const Day = await imp("day"); F.initGuideFavors(); P.initGuidePaths();
const { GUIDES, TIERS, GUIDE_KEYS } = await imp("data/guides"), { computeDC } = await imp("dcs"), { DEFAULT_RULES: rules } = await imp("data/rules"), { getState } = await imp("state"), { hudCardHTML } = await imp("hud");
(await imp("trip-mods")).initTripMods(); G.initGuides();
const clean = (h) => { assert.doesNotMatch(h, /undefined|NaN|\[object|EXP\.[A-Z]/); return h; }, last = () => clean(messages.at(-1).content);
setDay(50);

// 1. La ficha: ids válidos y sin repetir, nada sin traducir, imágenes que existen y las cifras que dicen sus textos.
const [, bea] = C.castDocs();
for (const [who, r] of Object.entries({ roshan: C.castDocs()[0], beatrix: C.castDocs()[1], lyricus: C.castDocs()[2], trece: C.castDocs()[3] })) {
  const ids = [r._id, ...r.items.flatMap(i => [i._id, ...Object.keys(i.system.activities ?? {}), ...i.effects.map(e => e._id)])];
  for (const id of ids) assert.match(id, /^[A-Za-z0-9]{16}$/, id); assert.equal(new Set(ids).size, ids.length); clean(JSON.stringify(r));
  for (const src of [r.img, r.prototypeToken.texture.src, GUIDES[who].img]) assert.ok(existsSync(here(src.replace("modules/expedicion-chult/", ""))), src);
  assert.ok(r.prototypeToken.actorLink); assert.equal(r.type, "npc"); assert.ok(GUIDES[who].match.test(r.name)); assert.equal(C.castId(who), r._id);
  const s = r.system, mod = (k) => Math.floor((s.abilities[k].value - 10) / 2), prof = 2 + Math.floor((Math.max(1, s.details.cr) - 1) / 4), item = (at) => r.items.find(i => i.flags["expedicion-chult"].cast === `${who}.${at}`), text = (at) => item(at).system.description.value;
  const [n, die, plus] = s.attributes.hp.formula.match(/\d+/g).map(Number); assert.equal(plus, n * mod("con")); assert.equal(s.attributes.hp.max, Math.floor(n * (die + 1) / 2) + plus);
  for (const [at, k] of who === "roshan" ? [["Sabre", "str"], ["Claws", "str"], ["Pistol", "dex"]] : who === "beatrix" ? [["Revolver", "dex"], ["Knife", "dex"], ["Claw", "dex"]] : who === "trece" ? [["Fist", "str"]] : [["Dagger", "dex"]]) {
    const { number, denomination } = item(at).system.damage.base, m = mod(k), hit = m + prof;
    assert.ok(text(at).includes(`${hit >= 0 ? "+" : "−"}${Math.abs(hit)} to hit`), at); assert.ok(text(at).includes(`${Math.floor(number * (denomination + 1) / 2 + m)} (${number}d${denomination} ${m < 0 ? "−" : "+"} ${Math.abs(m)})`), at);
  }
  // Su Supervivencia sin hoja es la misma que con ella.
  assert.equal(GUIDES[who].sur, mod("wis") + prof * s.skills.sur.value, "Supervivencia");
  for (const i of r.items) for (const a of Object.values(i.system.activities ?? {})) if (a.type === "save") { assert.ok(text(i.flags["expedicion-chult"].cast.split(".")[1]).includes(`DC ${a.save.dc.formula}`)); for (const e of a.effects) assert.ok(i.effects.some(x => x._id === e._id && !x.transfer)); for (const d of a.damage.parts) assert.ok(text(i.flags["expedicion-chult"].cast.split(".")[1]).includes(`${d.number}d${d.denomination}`)); }
  assert.match(s.details.biography.value, { roshan: /Aremag/, beatrix: /5000 gp/, lyricus: /fled his village/, trece: /Master Corvo/ }[who]);
  // La historia entera: once apartados, en párrafos y listas, y nada de lo que el personaje no sabe en lo que dice o en lo que ven los jugadores.
  { const bio = s.details.biography.value; assert.equal((bio.match(/<h3>/g) ?? []).length, 11); assert.ok((bio.match(/<ul>/g) ?? []).length === 2 && (bio.match(/<li><strong>[^<]+:<\/strong>/g) ?? []).length >= 8, who); assert.doesNotMatch(bio, /<p><\/p>|<li>- |\n/);
    for (const l of ["es", "en"]) { const L = JSON.parse(readFileSync(here(`lang/${l}.json`))).EXP, g = L.Guides[who], open = JSON.stringify([g.Title, g.Perk, g.Flaw, g.Deal, g.Say, g.Favor, g.FavorLoyal, g.FlawGone, g.Legacy, g.Paths, L.Cast[who].Public]); assert.doesNotMatch(open, /Nela|Aremag|Pike|Crewe|Corvo|Artus/, `${l} ${who}`); } } assert.doesNotMatch(s.details.biography.public, /Artus|Candela|Black Network|Nela|Pike|Crewe|Corvo|Aremag|nineteen|debt|can't shoot|caste|fled|Odalys/, "lo que calla, solo para el DJ");
  // Los dos idiomas, con las mismas cifras.
  const [es, en] = ["es", "en"].map(l => JSON.parse(readFileSync(here(`lang/${l}.json`))).EXP), nums = (t) => (t.replaceAll("1,000", "1000").match(/\d+/g) ?? []).sort().join();
  for (const at of Object.keys(es.Cast[who].Item)) assert.equal(nums(es.Cast[who].Item[at].Text), nums(en.Cast[who].Item[at].Text), at);
  for (const k of ["Perk", "Flaw", "Favor", "FavorLoyal", "Legacy", "FlawGone", "Cue", "Secret"]) assert.equal(nums(es.Guides[who][k]), nums(en.Guides[who][k]), k);
  assert.equal(new Set(Object.keys(es.Cast[who].Item).concat(r.items.map(i => i.flags["expedicion-chult"].cast.split(".")[1]))).size, r.items.length, "un texto por objeto, y ninguno suelto");
  if (who === "roshan") for (const [t, piles, paid] of [[es, /^Once montones/, /ocho familias de diecinueve/], [en, /^Eleven piles/, /eight families out of nineteen/]]) { assert.match(t.Guides.roshan.Say.legacy, piles, "19 − 8"); assert.match(t.Cast.roshan.Bio.Past.Text, paid); assert.ok(t.Cast.roshan.Bio.Clues.Text.split("\n").length >= 5); }
  if (who === "beatrix") { const [dc] = [8 + prof + mod("dex")]; assert.ok(text("Lucky").includes(`DC ${dc}`) && text("Lucky").includes("14 (4d6)")); assert.ok(text("Chatter").includes(`DC ${8 + prof + mod("cha")}`)); assert.equal(item("Bullets").system.quantity, 24); assert.deepEqual(item("Aim").effects[0].changes.map(c => [c.key, c.value]), [["system.rolls.attack.rwak.mode", "-1"]]); for (const [t, own, belt, name] of [[es, /saloon de su padre/, /en el cinturón/, /Beluarian[^\n]*Ezra Harrow/], [en, /father's saloon/, /on her belt/, /Beluarian[^\n]*Ezra Harrow/]]) { const b = t.Cast.beatrix; assert.match(b.Bond, own, "pista a propósito"); assert.match(b.Bio.Ends.Text, belt); assert.match(b.Bio.Clues.Text, name, "Goal1 tiene respuesta"); assert.doesNotMatch(b.Bio.Ends.Text, /al cuello/); } assert.match(item("Kit").name, /gunsmith/i, "Armería lo reconoce por el nombre"); assert.equal(s.attributes.movement.climb, 20); continue; }
  if (who === "lyricus") {
    const dc = 8 + prof + mod("cha"); for (const at of ["Sonnet", "Eyes", "Tantrum"]) assert.ok(text(at).includes(`DC ${dc}`), at);
    for (const [at, n, d] of [["Sonnet", 3, 6], ["Tantrum", 2, 8], ["Dagger", 2, 4]]) assert.ok(text(at).includes(`${Math.floor(n * (d + 1) / 2)} (${n}d${d})`), at);
    assert.equal(item("Sonnet").system.activities.expLyricusSonnAc.damage.onSave, "none"); assert.deepEqual([...item("Skin").effects[0].statuses, ...item("Eyes").effects[0].statuses], ["poisoned", "charmed"]); assert.equal(item("Inspire").system.uses.max, "3"); assert.equal(s.traits.size, "sm"); assert.deepEqual(s.traits.di.value, ["poison"]);
    for (const t of [es, en]) assert.equal(Object.values(t.Guides.lyricus.Poems).filter(Boolean).length, G.POEMS);
    // Su historia (1.75.1): cinco años, un solo dorado en la aldea y una mochila de más con su porqué.
    for (const t of [es, en]) { const B = t.Cast.lyricus.Bio; assert.doesNotMatch(JSON.stringify([B, t.Guides.lyricus.Secret]), /veinte años|twenty years|los dorados (?:decid|pregunt)|the golds (?:decid|asked)/); for (const at of ["Past", "Knows"]) assert.match(B[at].Text, /cinco años|five years/i); assert.match(B.Truth.Text, /su mochila|his pack/); assert.match(B.Clues.Text, /descalzas|barefoot/); }
    continue;
  }
  if (who === "trece") {
    const dc = 8 + prof + mod("wis"), hit = prof + mod("wis"); assert.equal(s.details.cr, 11); for (const at of ["Spread", "Nameless", "Spellcasting"]) assert.ok(text(at).includes(`DC ${dc}`), at);
    for (const at of ["Card", "Spellcasting"]) assert.ok(text(at).includes(`+${hit} to hit`)); assert.ok(text("Card").includes(`18 (3d8 + ${mod("wis")})`)); for (const [at, n, d] of [["Spread", 8, 8], ["Nameless", 10, 8]]) assert.ok(text(at).includes(`${Math.floor(n * (d + 1) / 2)} (${n}d${d})`), at);
    assert.deepEqual([["Sleeve", "2"], ["Foreseen", "3"], ["Luck", "3"], ["Nameless", "1"]].map(([at]) => item(at).system.uses.max), ["2", "3", "3", "1"]); assert.equal(s.attributes.senses.truesight, 30);
    // Los conjuros: los que dice el rasgo, con sus espacios.
    for (const n of Object.values(C.SPELLS.trece)) assert.ok(text("Spellcasting").includes(n), n); assert.deepEqual(Object.values(s.spells).map(x => x.value), [4, 3, 3, 3, 2, 1]); assert.equal(s.attributes.spell.level, 11);
    // Needs y mantenimiento lo reconocen por su nombre, en los dos idiomas; el coste es el de su texto.
    const { hasFeat, careOf } = await imp("feats"); assert.ok(hasFeat(r, "maintenance")); assert.deepEqual(careOf(r), { gp: 10, hands: true, ask: "Cast.trece.Help" }); assert.ok(text("Maintenance").includes("10 gp"));
    for (const t of [es, en]) { assert.match(t.Cast.trece.Item.Maintenance.Name, /^(mantenimiento|maintenance)\b/i); assert.match(t.Cast.trece.Item.Resilience.Name, /constructed resilience|resiliencia construida/i); assert.doesNotMatch([t.Guides.trece.Perk, t.Guides.trece.Flaw, t.Guides.trece.Deal, JSON.stringify(t.Guides.trece.Say), JSON.stringify(t.Tarot)].join(), /Artus|Corvo/, "a los jugadores no se les escapa");
      // Su historia (1.75.0): una cadena de causas, y cada cosa por descubrir con tres pistas o más (frases tras los dos puntos).
      const B = t.Cast.trece.Bio, all = JSON.stringify([B, t.Cast.trece.Item, t.Guides.trece.Secret]); assert.doesNotMatch(all, /raspad|scraped|desván|attic|«A\.»|“A\.”/); for (const at of [B.Clues.Text, t.Cast.trece.Item.Contract.Text]) assert.match(at, /seis jarras de aceite|six jars of oil/);
      const clues = B.Clues.Text.split("\n").filter(x => x.startsWith("- ")); assert.equal(clues.length, 4); for (const c of clues) assert.ok(c.split(/[.:] /).length >= 4, c); assert.equal(B.Ends.Text.split("\n").length, 5); }
    continue;
  }
  const slam = Object.values(item("Slam").system.activities)[0]; assert.equal(slam.save.dc.formula, String(8 + prof + mod("str"))); assert.ok(text("Slam").includes(`DC ${slam.save.dc.formula}`)); assert.ok(text("Slam").includes(`15 (2d10 + ${mod("str")})`));
  assert.deepEqual([slam.damage.parts[0].number, slam.damage.parts[0].denomination], [2, 10]); assert.equal(slam.effects[0]._id, item("Slam").effects[0]._id); assert.equal(item("Slam").system.uses.recovery[0].formula, "5");
  const shell = item("Shell").effects[0]; assert.equal(shell.changes.find(c => c.key === "system.attributes.ac.bonus").value, "4"); assert.match(text("Shell"), /\+4 bonus to AC/); assert.equal(shell.transfer, false); assert.deepEqual(shell.changes.slice(1).map(c => c.value), ["1", "1", "-1", "0"]);
  assert.equal(item("Clumsy").effects[0].changes.length, 3); assert.equal(item("Clumsy").effects[0].transfer, true); assert.equal(item("Bullets").system.quantity, 6); assert.equal(item("Pistol").system.ammunition.type, "firearmBullet");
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
  game.packs = packs; game.actors = actors; hooks["expedicion-chult.guideHired"].length = 0;
}
// 3b. Los conjuros de Trece se copian de dnd5e, preparados; si no están, la ficha sale igual.
{
  const packs = game.packs, made = []; const pack = { locked: false, configure: async () => {}, getIndex: async () => [], documentClass: { deleteDocuments: async () => {}, createDocuments: async (d) => made.push(...d) } };
  const spells = { getDocument: async (id) => (id in C.SPELLS.trece ? { toObject: () => ({ _id: id, name: C.SPELLS.trece[id], type: "spell", folder: "x", system: { method: "", prepared: 0 } }) } : null) };
  game.packs = { get: (id) => (id === "dnd5e.spells" ? spells : pack) }; await Pack.syncCastPack({ force: true });
  const got = made.find(d => d._id === C.castId("trece")).items.filter(i => i.type === "spell"); assert.equal(got.length, Object.keys(C.SPELLS.trece).length); assert.ok(got.every(i => i.system.method === "spell" && i.system.prepared === 2 && !("folder" in i))); assert.ok(made.filter(d => d._id !== C.castId("trece")).every(d => d.items.every(i => i.type !== "spell")));
  made.length = 0; game.packs = { get: (id) => (id === "dnd5e.spells" ? null : pack) }; await Pack.syncCastPack({ force: true }); assert.equal(made.length, C.CAST_KEYS.length); game.packs = packs;
}
// 3c. Las tarjetas: una por guía, menos Artus; el DJ las enseña a todos y un jugador solo abre la suya.
{
  const Cards = await imp("guide-cards"), Socket = await imp("socket"), opened = [], sent = [], sock = game.socket, users = game.users.get; let heard = null;
  const WITH = GUIDE_KEYS.filter(k => Cards.cardOfGuide(k)); assert.deepEqual(GUIDE_KEYS.filter(k => !WITH.includes(k)).sort(), ["artus"]); assert.ok(C.CAST_KEYS.every(k => WITH.includes(k))); for (const k of WITH) assert.ok(existsSync(here(Cards.cardOfGuide(k).replace("modules/expedicion-chult/", ""))), k);
  foundry.applications.apps = { ImagePopout: class { constructor(o) { this.o = o; } render() { opened.push(this.o); } } }; game.socket = { emit: (_c, m) => sent.push(m), on: (_c, f) => { heard = f; } };
  Cards.initGuideCards(); Socket.initSocket(); Cards.showGuideCard("trece"); assert.equal(opened.length, 1); assert.match(opened[0].src, /assets\/cards\/trece\.webp$/); assert.match(clean(opened[0].window.title), /Thirteen/); assert.deepEqual([sent[0].action, sent[0].to, sent[0].payload.key], ["guideCard", "all", "trece"]);
  assert.equal(Cards.showGuideCard("artus"), null); assert.equal(opened.length, 1);
  game.users.get = (id) => ({ isGM: id === "gm" }); await heard({ action: "guideCard", payload: { key: "beatrix" }, to: "all", from: "gm" }); assert.equal(opened.length, 2); await heard({ action: "guideCard", payload: { key: "beatrix" }, to: "all", from: "ana" }); assert.equal(opened.length, 2, "un jugador no abre nada a los demás"); game.users.get = users;
  user.isGM = false; assert.throws(() => Cards.showGuideCard("trece")); user.isGM = true; game.socket = sock;
}
// 3d. Su cara: todos menos Artus la traen. La del actor manda, salvo que sea la misteriosa de Foundry; y habla con ella en el chat.
{
  assert.deepEqual(GUIDE_KEYS.filter(k => !GUIDES[k].img), ["artus"]); for (const k of GUIDE_KEYS) if (GUIDES[k].img) assert.ok(existsSync(here(GUIDES[k].img.replace("modules/expedicion-chult/", ""))), k);
  const actors = game.actors, with_ = (img) => { game.actors = { contents: [{ id: "a", name: "Salida", type: "npc", img, system: {}, flags: {}, getFlag: () => undefined }] }; };
  game.actors = { contents: [] }; assert.equal(G.guideImg("salida"), GUIDES.salida.img); assert.equal(G.guideImg("artus"), null); with_("worlds/mesa/salida.webp"); assert.equal(G.guideImg("salida"), "worlds/mesa/salida.webp"); with_("icons/svg/mystery-man.svg"); assert.equal(G.guideImg("salida"), GUIDES.salida.img);
  game.actors = { contents: [] }; const make = ChatMessage.create; let said = ""; ChatMessage.create = async (d) => { said = d.content; return d; }; await G.voiceCard("salida", "hello"); assert.match(said, /exp-card-ico has-face"><img src="[^"]*salida-face\.webp"/); await G.voiceCard("artus", "hello"); assert.match(said, /exp-card-ico"><i class=/); ChatMessage.create = make; game.actors = actors;
}
// 4. Cobra lo que cobra, y ayuda donde ayuda.
{
  assert.deepEqual(G.guidePrice("roshan"), { fee: 20, days: 30, gp: 600 }); assert.ok(GUIDE_KEYS.every(k => TIERS.includes(GUIDES[k].tier))); assert.ok(GUIDE_KEYS.every(k => k === "roshan" || GUIDES[k].fee < 20), "nadie cobra más");
  const dc = (kind, zone) => { const [all, bare] = [false, true].map(b => computeDC(kind, { zone, rules, weather: { sky: "light" }, bare: b }).parts.reduce((n, p) => n + p.value, 0)); return all - bare; };
  assert.equal(dc("nav", "coastalJungle"), -4); assert.equal(dc("nav", "deepJungle"), 0); assert.equal(dc("explore", "jungle"), -4); assert.equal(G.guideNumber("cache"), 2); assert.equal(G.guideNumber("shelter"), 2); assert.equal(G.guideNumber("day"), -1);
  let html = ""; dialogs.answer = (o) => { html += o.content; return null; }; await V.chooseGuide(); clean(html); assert.ok(html.indexOf('value="roshan"') < html.indexOf('value="salida"'), "el primero, por caro"); assert.match(html, /assets\/guides\/roshan-face\.webp/); assert.match(html, /data-xg-need="loot"/); assert.match(html, /on the coast and in coastal jungle/);
  assert.equal((html.match(/data-xg-card=/g) ?? []).length, GUIDE_KEYS.filter(k => GUIDES[k].card).length); assert.match(clean(V.guideCardHTML()), /data-key="guideCard"/); assert.match(clean(V.sheetHTML()), /data-xg-card="roshan"/); assert.match(clean(hudCardHTML()), /roshan-face\.webp/);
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
// 7. Beatrix: pone a punto el equipo de verdad, y lo cuenta solo si había algo que arreglar.
{
  const aa = globalThis.ArmasAmpliadas, mods = game.modules, tended = [];
  globalThis.ArmasAmpliadas = { tendFirearms: async (a) => { tended.push(a.id); return a.id === "a" ? ["Old Betsy"] : []; } }; game.modules = { get: (id) => (id === "armas-ampliadas" ? { active: true } : mods.get(id)) };
  const wear = (a, level) => a.effects.push({ id: `w${a.id}`, flags: { "expedicion-chult": { weatherWear: { level, itemId: "x", itemName: "Rope", itemType: "weapon", cause: "flooding" } } }, delete: async () => a.effects.splice(a.effects.findIndex(e => e.id === `w${a.id}`), 1), update: async function (u) { this.flags["expedicion-chult"].weatherWear = u["flags.expedicion-chult.weatherWear"]; } });
  const lvl = (a) => a.effects.find(e => e.flags["expedicion-chult"]?.weatherWear)?.flags["expedicion-chult"].weatherWear.level ?? 0, honed = (a) => a.effects.filter(e => e.flags["expedicion-chult"]?.honed != null);
  const [a, b] = members; for (const m of members) { liven(m); m.effects.length = 0; } wear(a, 3); wear(b, 1); await Grime.soilGear(b, "gritty"); assert.equal(U.needsUpkeep(), true);
  setDay(60); await G.hireGuide("beatrix", "deal"); assert.equal(G.guideNumber("watchDay"), 2); assert.equal(G.guideNumber("watchNight"), -2);
  setDay(61); let said = messages.length; for (const f of Day.DAWN_AFTER_REST) await f(getState(), { rested: true }); assert.equal(messages.length, said, "día impar: hoy no toca");
  setDay(62); for (const f of Day.DAWN_AFTER_REST) await f(getState(), { rested: true }); assert.equal(lvl(a), 2, "a quien más tenía"); assert.equal(lvl(b), 1); assert.equal(Grime.grimeOn(b), null); assert.match(last(), /Old Betsy/); assert.equal(tended.length, members.length);
  // El favor: todos, hoy y mañana.
  setState({ phase: "camp" }); await B.patchBond("beatrix", { loyalty: 6, favorDay: null }); assert.equal(F.favorState().now, true); await F.useFavor(); assert.equal(lvl(a), 1); assert.equal(lvl(b), 0); assert.deepEqual(honed(a)[0].changes.map(c => c.key), ["system.rolls.damage.mwak.bonus", "system.rolls.damage.rwak.bonus"]);
  const dawn = async () => { for (const f of Day.DAWN_AFTER_REST) await f(getState(), { rested: true }); }; await dawn(); assert.equal(honed(a).length, 1, "mañana también"); setDay(63); await dawn(); assert.equal(honed(a).length, 0, "pasado mañana, no");
  setDay(70); await B.patchBond("beatrix", { loyalty: 10 }); await F.useFavor(); assert.equal(honed(a)[0].changes.length, 4, "leal: también a acertar"); await F.clearHoned();
  // Su rama y su legado: el legado sigue sin ella.
  await B.patchBond("beatrix", { loyalty: 6, path: "duel", shared: 15 }); assert.ok(P.auraChanges().some(c => c.key === "system.rolls.damage.rwak.bonus" && c.value === "2")); await B.patchBond("beatrix", { path: "door" }); assert.equal(G.guideEvery("tidy"), 1); clean(V.guideCardHTML());
  await B.patchBond("beatrix", { goal: 3 }); await G.dismissGuide(); assert.equal(G.guideEvery("tidy"), 3); setDay(72); wear(b, 2); said = messages.length; await dawn(); assert.equal(messages.length, said + 1); assert.match(last(), /box from the door/); setDay(75); for (const m of members) m.effects.length = 0; globalThis.ArmasAmpliadas.tendFirearms = async () => []; said = messages.length; await dawn(); assert.equal(messages.length, said, "sin nada que arreglar, callada");
  globalThis.ArmasAmpliadas = aa; game.modules = mods;
}
// 8. Lyricus: tres canciones, siempre con su verso; la nana dura esa noche, y su legado anima sin él.
{
  setDay(80); await G.hireGuide("lyricus", "deal"); assert.equal(G.guideNumber("noMosquitoes"), 1); assert.equal(G.guideNumber("night"), -1); assert.match(clean(G.poem()), /Lyricus improvises: “.+”/);
  for (const m of members) { m.system.attributes.inspiration = false; m.system.attributes.hp ??= {}; m.system.attributes.hp.temp = 0; } members[0].system.attributes.inspiration = true;
  let seen = []; const sing = async (song, o = {}, loyalty = 6) => { setState({ phase: "camp", stopped: null, inPlace: false, encounters: [], ...o }); await B.patchBond("lyricus", { loyalty, favorDay: null }); dialogs.answer = (x) => { seen = x.buttons.map(b => b.action); return song; }; return F.useFavor(); };
  assert.equal(await sing(null), null, "si no eligen, no se gasta"); assert.equal(G.currentGuide().favorDay, null); assert.deepEqual(seen, ["cheer", "sleep"], "acampados no hay marcha");
  await sing("cheer"); assert.ok(members.every(m => m.system.attributes.inspiration)); assert.doesNotMatch(last(), new RegExp(`Inspired: ${members[0].name}`), "a quien ya tenía, no"); assert.match(last(), /improvises/);
  await sing("cheer"); assert.match(last(), /already had inspiration/);
  await sing("sleep"); assert.equal(F.lullTonight(), 3); setDay(81); assert.equal(F.lullTonight(), 0, "solo esa noche"); setDay(80);
  await sing("march", { phase: "travel", hexes: { allowed: 1, moved: 0 } }, 10); assert.ok(seen.includes("march")); assert.equal(getState().hexes.allowed, 2); assert.ok(members.every(m => m.system.attributes.hp.temp === 5), "leal: con bis"); clean(V.guideCardHTML());
  await B.patchBond("lyricus", { loyalty: 6, path: "poems", shared: 15 }); assert.equal(G.guideNumber("night"), 1, "su poesía puede más que sus ensayos"); assert.equal(G.guideNumber("cache"), 2);
  await B.patchBond("lyricus", { goal: 3 }); await G.dismissGuide(); assert.equal(G.guideEvery("cheer", null), 5); assert.equal(G.guideTurn("cheer", 85, null), true);
}
assert.ok(bea && members.length && hooks && settings); console.log("CAST_OK");
