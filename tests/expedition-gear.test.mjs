/**
 * 1.57.0: el equipo de viaje hace lo que dice su ficha (42 objetos), ayuda en los apuros del clima, sale en los alijos y
 * los platos de Amethyst Dragon tienen efecto.
 * Uso: node tests/expedition-gear.test.mjs
 */
import assert from "node:assert/strict";
import { members, setState, settings } from "./helpers/world.mjs";

const MOD = "expedicion-chult";
const setPath = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
let die = 8;
const messages = [], warnings = [];
globalThis.Roll = class { constructor(f) { this.formula = String(f); } static validate() { return true; } async evaluate() { this.total = /d/.test(this.formula) ? die : Number(this.formula); this.dice = []; return this; } async toMessage() { return {}; } };
globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (d) => { const m = { id: `m${messages.length + 1}`, ...structuredClone(d) }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(m, k, v); }; m.setFlag = async (s, k, v) => setPath(m, `flags.${s}.${k}`, structuredClone(v)); messages.push(m); return m; } };
ui.notifications.warn = (t) => warnings.push(t);
game.user.isActiveGM = true; game.users = Object.assign([game.user], { activeGM: game.user, get: () => game.user, contents: [game.user], filter: () => [] });
game.messages = { get: (id) => messages.find(m => m.id === id) ?? null, contents: messages, [Symbol.iterator]: () => messages[Symbol.iterator]() };
const hooks = {};
Hooks.on = (k, f) => { (hooks[k] ??= []).push(f); };
const partyDoc = settings.get("dnd5e.primaryParty").actor;
for (const a of [...members, partyDoc]) {
  a.update = async (p) => { for (const [k, v] of Object.entries(p)) setPath(a, k, v); };
  a.setFlag = async (s, k, v) => setPath(a, `flags.${s}.${k}`, structuredClone(v));
  a.testUserPermission = () => true;
  a.createEmbeddedDocuments = async (t, docs) => { (t === "Item" ? a.items : a.effects)?.push(...docs); return docs; };
  a.updateEmbeddedDocuments = async (_t, ups) => { for (const { _id, ...u } of ups) { const it = a.items.find(i => i.id === _id); for (const [k, v] of Object.entries(u)) setPath(it, k, structuredClone(v)); } return ups; };
  a.applyDamage = async ([d]) => { a.hurt = d.value; };
  a.rollSkill = async (c) => { a.last = c; return [{ total: a.next ?? 1 }]; };
  a.rollSavingThrow = a.rollSkill; a.rollAbilityCheck = a.rollSkill;
}
const [ana, beto] = members;
const G = await import("../scripts/data/shelter-gear.mjs");
const { GEAR_HELP } = await import("../scripts/data/weather-help.mjs");
const E = await import("../scripts/data/weather-events.mjs");
const M = await import("../scripts/data/meals.mjs");
const Meals = await import("../scripts/meals.mjs");
const { sceneHelp } = await import("../scripts/gear-help.mjs");
const Sc = await import("../scripts/weather-scenes.mjs");
const W = await import("../scripts/weather-day.mjs");
const { saveSpec } = await import("../scripts/saves.mjs");
const C = await import("../scripts/consume.mjs");
const { getReserve, setReserve } = await import("../scripts/supplies.mjs");
const { getState } = await import("../scripts/state.mjs");
const { waterCapacity, scanInventories } = await import("../scripts/inventory.mjs");
const { dayReasons } = await import("../scripts/morale.mjs");
const T = await import("../scripts/data/tables.mjs");
const { distributeCache } = await import("../scripts/tables.mjs");
const { itemDocs } = await import("../scripts/items-pack.mjs");
Meals.initMeals();

let seq = 0;
const give = (a, doc) => { const it = { ...structuredClone(doc), id: `it${++seq}`, actor: a }; it.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(it, k, structuredClone(v)); }; it.getFlag = (s, k) => it.flags?.[s]?.[k]; a.items.push(it); return it; };
const gear = (a, key) => give(a, G.buildShelterGearItem(G.SHELTER_GEAR_BY_KEY[key]));
const empty = () => { for (const a of members) { a.items.length = 0; a.effects.length = 0; delete a.hurt; delete a.last; delete a.next; } };
const left = (it) => it.system.uses?.max ? Number(it.system.uses.max) * it.system.quantity - it.system.uses.spent : it.system.quantity;

/* 1. Fichas: 42 objetos y 15 platos; ids de 16, sin repetir, y nada de Amethyst Dragon se queda sin hacer algo. */
{
  const docs = [...G.shelterGearDocs(), ...M.mealDocs()];
  assert.equal(G.SHELTER_GEAR_ITEMS.length, 42); assert.equal(M.MEALS.length, 15);
  assert.equal(new Set(itemDocs().map(d => d._id)).size, itemDocs().length);
  for (const d of docs) {
    assert.match(d._id, /^[A-Za-z0-9]{16}$/, d.name);
    assert.doesNotMatch(d.system.description.value, /m[oó]dulo|Expedici[oó]n por Chult|autom[aá]tic|Ampliadas|undefined|\[object/i, d.name);
  }
  assert.equal(new Set(G.SHELTER_GEAR_ITEMS.map(d => d.flag)).size, 42);
  for (const d of G.SHELTER_GEAR_ITEMS) assert.equal(G.findShelterGearDef({ name: d.name, flags: {} })?.key, d.key, `se reconoce por su nombre: ${d.name}`);
  for (const d of G.SHELTER_GEAR_ITEMS) assert.equal(G.findShelterGearDef({ name: d.en, flags: {} })?.key, d.key, `y por el inglés: ${d.en}`);
  // Los objetos sueltos del Herbolario se llaman casi igual y no son estos.
  for (const name of ["Cuenta de agua", "Azote del hambre", "Tintura del estómago puro", "Sidra tres veces especiada", "Escudo de caparazón"]) assert.equal(G.findShelterGearDef({ name, flags: {} }), null, name);
  for (const m of M.MEALS) {
    assert.ok(m.fills || m.temp || m.cool || m.thirst || m.warm || m.fx || m.cheer, `${m.name}: sin efecto`);
    if (m.temp) assert.ok(m.does.includes(m.temp), `${m.name}: el dado va en el texto`);
    for (const n of [m.cool, m.thirst]) if (n) assert.ok(m.does.includes(`<b>${n}</b>`), m.name);
    assert.equal(!!m.fills, /No necesitas más comida/.test(m.does), m.name);
  }
}

/* 2. La tabla de ayudas: cada apuro existe, cada objeto existe y su ficha dice en qué ayuda. */
{
  const hazards = ["treefall", "lightningStrike", "slog", "whirlpool", "dryWell", "secureCamp", "locustPlague", "beeHive", "lostInFog", "sporeNightmare"];
  for (const [key, list] of Object.entries(GEAR_HELP)) {
    assert.ok(E.SCENES[key] || hazards.includes(key), `apuro desconocido: ${key}`);
    for (const h of list) {
      const def = G.SHELTER_GEAR_BY_KEY[h.gear];
      if (h.gear === "rope") continue;
      assert.ok(def, `${key}: ${h.gear}`);
      const text = def.traits.flat().join(" ");
      assert.match(text, h.give === "adv" ? /ventaja/ : h.give === "half" ? /mitad/ : /te libra del daño/, `${def.name} no cuenta que ayuda en ${key}`);
    }
  }
}

/* 3. Escenas: ventaja, mitad, y solo se gasta lo que se usa. */
empty();
{
  const rope = give(beto, { name: "Hempen Rope (50 ft.)", type: "loot", system: { quantity: 1 } });
  assert.equal(sceneHelp("ford", ana).adv.item, rope, "cualquier cuerda del grupo vale para vadear");
  gear(beto, "dryCanister"); die = 7; await setReserve({ ...getReserve(), food: 20 });
  const r = await Sc.resolveScene("ford", { rand: () => 0 });
  assert.equal(r.actor.last.advantage, true); assert.equal(getReserve().food, 17, "7 a la mitad: 3");
  assert.match(r.text, /Rope/); assert.match(r.text, /Watertight Supply Canister/);
}
empty();
{
  const rum = gear(beto, "samRum");
  await Sc.resolveScene("squall"); assert.equal(left(rum), 5);
  gear(ana, "stormHarness");
  await Sc.resolveScene("squall"); assert.equal(left(rum), 5, "con el arnés no se abre el barrilete");
  const shell = gear(ana, "shellShield"); die = 8;
  const hit = await Sc.resolveScene("hail", { rand: () => 0.3 });
  assert.equal(hit.actor.hurt, 4); assert.equal(left(shell), 7);
}
empty();
{
  const amulet = gear(beto, "savrasAmulet");
  assert.equal(sceneHelp("whispers", ana).adv, null, "protege a quien lo lleva"); assert.equal(sceneHelp("whispers", beto).adv.item, amulet);
  const flask = gear(ana, "pureStomach"); die = 5;
  for (const a of members) a.system.skills.nat = { total: a === ana ? 9 : 0 };
  const r = await Sc.resolveScene("mushrooms");
  assert.equal(r.actor, ana); assert.equal(ana.hurt, undefined, "la seta mala no le hace nada"); assert.equal(left(flask), 3);
  ana.next = 30; await Sc.resolveScene("mushrooms"); assert.equal(left(flask), 3, "si acierta, no gasta dosis");
}

/* 4. Los otros apuros. */
empty();
{
  const msg = async () => ChatMessage.create({ content: "", flags: { [MOD]: {} } });
  const shell = gear(beto, "shellShield"); die = 10;
  let r = await W.resolveTreefall(await msg(), { rand: () => 0 }); assert.equal(r.damage, 5); assert.equal(left(shell), 7);
  gear(ana, "waxCloak"); r = await W.resolveLightningStrike(await msg(), { rand: () => 0 }); assert.equal(r.damage, 5);
  gear(beto, "citronellaLamp"); r = await W.resolveBeeHive(await msg(), { rand: () => 0 }); assert.equal(ana.last.advantage, true); assert.equal(r.damage, 10);
  gear(ana, "sporeMask"); await W.resolveSporeNightmare(await msg(), { rand: () => 0 }); assert.equal(ana.last.advantage, true);
  gear(beto, "boneWhistle"); await W.resolveLostInFog(await msg()); assert.ok(members.some(a => a.last?.advantage));
  // Langostas: ventaja al tirar, y el saquito y la carreta cuentan al resolver.
  const ash = gear(beto, "antAsh"); gear(beto, "warWagon"); die = 20; await setReserve({ ...getReserve(), food: 100 });
  const { DialogV2 } = foundry.applications.api;
  DialogV2.prompt = DialogV2.wait = async () => ana.id; ana.next = 5;
  await W.startSupplyHazard("locustPlague", null);
  assert.equal(ana.last.advantage, true); assert.equal(left(ash), 3, "aún no");
  const pending = messages.findLast(m => m.flags?.[MOD]?.supplyHazard);
  r = await W.finalizeSupplyHazard(pending);
  assert.equal(r.lost, 10, "20, a la mitad por la carreta"); assert.equal(left(ash), 2); assert.equal(getReserve().food, 90);
  // Lluvia de brasas: la manta salva el equipo de quien la lleva.
  setState({ weather: { sky: "clear", temp: "hot", event: "emberRain" } });
  for (const a of members) a.items.length = 0;
  gear(ana, "fireBlanket"); give(beto, { name: "Espada", type: "weapon", system: { equipped: true, quantity: 1 } });
  const worn = await W.applyGearWear(await msg(), { rand: () => 0 });
  assert.ok(worn.protected.some(x => x.startsWith(ana.name))); assert.ok(worn.applied.some(x => x.startsWith(beto.name)));
}

/* 5. Desgaste y usos: los consumibles no se gastan con la lluvia, y apilados se acaba uno y empieza otro. */
empty();
{
  const keg = gear(ana, "samRum"), shell = gear(ana, "shellShield");
  assert.deepEqual(await G.decayGearOnDawn([ana], { sky: "storm", rand: () => 0 }), []);
  const furs = gear(ana, "winterFurs");
  assert.equal((await G.decayGearOnDawn([ana], { sky: "storm", rand: () => 0 })).length, 1); assert.equal(left(furs), 11);
  keg.system.quantity = 2;
  const r = await G.spendPartyGear([ana], "samRum", 7);
  assert.equal(r.used, 7); assert.equal(left(keg), 5); assert.equal(keg.system.quantity, 1);
  await G.spendPartyGear([ana], "samRum", 9);
  assert.equal(left(keg), 0); assert.equal(G.hasGear(ana, "samRum"), false); assert.equal(left(shell), 8);
}

/* 6. La cena: cuentas de agua, azote del hambre y estómago puro. */
empty();
{
  const needs = { a: { water: 3, food: 1 }, b: { water: 3, food: 4 }, c: { water: 3, food: 1 } };
  const beads = gear(beto, "waterBeads"), braid = gear(ana, "hungerBraid");
  let e = await C.emergencyGear(members, structuredClone(needs), { water: 9, food: 6 });
  assert.deepEqual([e.water, e.fed.length, left(beads), left(braid)], [0, 0, 5, 5], "si alcanza, no se toca nada");
  const n = structuredClone(needs);
  e = await C.emergencyGear(members, n, { water: 4, food: 2 });
  assert.equal(e.water, 6, "faltan 5 galones: 3 cuentas"); assert.equal(left(beads), 2);
  assert.deepEqual(e.fed, ["b"], "una raíz para quien más come, y ya alcanza"); assert.equal(n.b.food, 0); assert.equal(left(braid), 4);
  assert.equal(e.lines.length, 2);
  const flask = gear(ana, "pureStomach");
  assert.deepEqual(await C.safeDrinkers(["a", "b"]), ["b"]); assert.equal(left(flask), 3);
}

/* 7. Salvaciones: túnicas, pieles y sidra (que solo se gasta si hace falta). */
empty(); setState({ camp: { meals: {} } });
{
  assert.equal(saveSpec("heat", ana).advantage, false);
  gear(ana, "desertRobes"); assert.equal(saveSpec("heat", ana).advantage, true); assert.equal(saveSpec("dehydration", ana).advantage, false);
  gear(beto, "spicedCider");
  let s = saveSpec("shivering", beto); assert.equal(s.advantage, true); assert.deepEqual(s.consumedGear, ["spicedCider"]);
  s = saveSpec("shelterChill", beto); assert.deepEqual(s.consumedGear, ["spicedCider"]);
  gear(beto, "mosquitoNet"); assert.deepEqual(saveSpec("shivering", beto).consumedGear, [], "con el mosquitero ya tiene ventaja: no gasta sidra"); beto.items.pop();
  gear(beto, "winterFurs");
  s = saveSpec("shivering", beto); assert.equal(s.advantage, true); assert.deepEqual(s.consumedGear, []);
}

/* 8. Platos: efecto, uno al día, cena, calor y ánimo. */
empty(); setState({ camp: { meals: {} } });
{
  const use = async (item) => {
    const activity = { item };
    if (hooks["dnd5e.preUseActivity"].some(f => f(activity) === false)) return false;
    for (const f of hooks["dnd5e.postUseActivity"]) f(activity);
    await new Promise(r => setTimeout(r, 5)); return true;
  };
  const meal = (a, id) => give(a, M.mealItemData(M.MEAL_BY_ID[id]));
  die = 6; ana.system.attributes.hp.temp = 0;
  const base = saveSpec("heat", beto).dc, dry = saveSpec("dehydration", beto).dc;
  assert.equal(await use(meal(ana, "ad-food-rhinobeast-roast")), true);
  assert.equal(ana.system.attributes.hp.temp, 6); assert.equal(Meals.mealToday("a").fills, true);
  assert.equal(await use(meal(ana, "ad-food-bork")), false); assert.match(warnings.at(-1), /special dish/);
  assert.equal(dayReasons(getState()).includes("meals"), false, "uno de cinco no anima a nadie");
  await use(meal(beto, "ad-food-floating-snowball"));
  assert.equal(saveSpec("heat", beto).dc, base - 2); assert.equal(saveSpec("dehydration", beto).dc, dry - 2);
  await use(meal(members[2], "ad-food-crystal-leaf-tea"));
  assert.equal(members[2].effects[0].duration.seconds, 3600);
  assert.equal(members[2].effects[0].changes[0].key, "system.attributes.concentration.roll.bonus");
  assert.equal(dayReasons(getState()).includes("meals"), true, "tres de cinco, sí");
  settings.set("dnd-tomb-annihilation.day", 15);
  assert.equal(Meals.mealToday("a"), null, "al día siguiente, otro");
  settings.set("dnd-tomb-annihilation.day", 14);
  setState({ camp: { meals: { a: { id: "ad-food-sparkle-cookie", day: 14 }, b: { id: "ad-food-bork", day: 14 } } } });
  assert.equal(Meals.mealsCheer(getState()), true, "la galleta cuenta por dos");
}

/* 9. Inventario: la bebida va al agua, la comida a la comida, el equipo se queda; la carreta añade 40 galones. */
empty();
{
  give(ana, M.mealItemData(M.MEAL_BY_ID["ad-food-bubble-juice"], 16)); give(ana, M.mealItemData(M.MEAL_BY_ID["ad-food-bork"], 3));
  const cap = waterCapacity(); gear(beto, "warWagon"); gear(beto, "canoeFloats"); gear(beto, "samRum");
  assert.equal(waterCapacity(), cap + 40);
  const { rows, totals } = scanInventories();
  assert.equal(totals.water, 1, "16 × ½ lb = 1 galón"); assert.equal(totals.food, 3); assert.equal(totals.canoes, 0, "los flotadores no son canoas");
  assert.equal(rows.filter(r => r.kind.startsWith("gear:")).length, 3);
}

/* 10. Alijos: piezas por su valor; ni la carreta ni lo legendario. */
{
  const seen = new Set(), fine = new Set();
  for (let i = 0; i < 400; i++) for (const t of ["basic", "good"]) {
    const vals = [((i * 37) % 100) / 100, i / 400]; let k = 0;
    const d = G.pickCacheGear(t, () => vals[k++ % (t === "good" ? 2 : 1)]);
    if (t === "basic") assert.ok(d.cost <= 90 && (d.rarity ?? "common") === "common", d.name);
    if (["rare", "veryRare"].includes(d.rarity)) fine.add(d.key);
    assert.ok(d.key !== "warWagon" && d.rarity !== "legendary"); seen.add(d.key);
  }
  assert.deepEqual([...fine].sort(), ["waterSaltsEldath", "waterSaltsNacre"]);
  assert.equal(seen.size, G.SHELTER_GEAR_ITEMS.length - 2, "salen todas las demás");
  const gives = [...T.CACHE_TABLE.results, ...T.LOOT_EXTRA.results].filter(r => r.give.some(g => g.source === "gear"));
  assert.ok(gives.length >= 7); for (const r of gives) assert.match(r.text, /equipo de viaje/, r.name);
  empty();
  const out = await distributeCache({ entry: { name: "x", give: [{ kind: "item", source: "gear", tier: "basic", label: "Equipo de viaje" }] } }, { toActorId: "a" });
  assert.equal(ana.items.length, 1); assert.equal(out.items[0].name, ana.items[0].name); assert.ok(ana.items[0].flags[MOD].shelterGear); assert.equal("_id" in ana.items[0], false);
}

/* 11. Lo que ya estaba repartido se pone al día sin perder nada ni pisar lo del DJ. */
empty();
{
  const old = (id, name, q = 1, type = "consumable") => give(ana, { name, type, img: "x", flags: { [MOD]: { amethystDragon: true, adId: id } }, system: { quantity: q, description: { value: "viejo" } } });
  const bead = old("ad-water-bead", "Cuenta de agua", 7), robe = old("ad-desert-robes", "Túnicas del desierto", 1, "equipment"), bork = old("ad-food-bork", "Bork", 4);
  const tarp = gear(ana, "chultTarp"); tarp.system.uses.spent = 4;
  tarp.system.description.value = `<div class="exp-item-desc"><p>Nota del DJ.</p><p class="exp-source">Yo</p></div>`;
  const other = give(ana, { name: "Mosquito Net", type: "loot", flags: {}, system: { quantity: 1, description: { value: "mío" } } });
  const up = (it) => G.gearUpgrade(it) ?? M.mealUpgrade(it);
  assert.equal(await G.refreshGearDescriptions([ana], [], up), 4);
  assert.equal(bead.name, "String of Water Beads"); assert.equal(left(bead), 7, "siete cuentas siguen siendo siete"); assert.equal(G.hasGear(ana, "waterBeads"), true);
  assert.equal(left(robe), 10); assert.equal(bork.system.quantity, 4); assert.ok(bork.system.activities[M.EAT_ACTIVITY_ID]);
  assert.match(tarp.system.description.value, /Nota del DJ\..*In a Pinch.*exp-source/); assert.equal(tarp.system.uses.spent, 4);
  assert.equal(other.system.description.value, "mío");
  assert.equal(await G.refreshGearDescriptions([ana], [], up), 0, "la segunda vez no toca nada");
}
/* 12. Un paquete vale lo que pone, se mire por unidad o en la tienda; dos paquetes, el doble. */
{
  const { buildChultCatalogItem } = await import("../scripts/aa-bridge.mjs");
  for (const d of G.SHELTER_GEAR_ITEMS) {
    const doc = buildChultCatalogItem(`ec_shlt_${d.key}`, 1), p = doc.system.price, total = p.value * (p.denomination === "sp" ? 0.1 : 1) * doc.system.quantity;
    assert.equal(doc.system.quantity, d.quantity, `${d.name}: la tienda da el paquete entero`);
    assert.ok(total <= d.cost + 1e-6 && total > d.cost * 0.97, `${d.name}: ${total} de ${d.cost}`);
    assert.equal(buildChultCatalogItem(`ec_shlt_${d.key}`, 2).system.quantity, d.quantity * 2);
  }
  assert.equal(buildChultCatalogItem("ec_meal_ad-food-bork", 3).system.quantity, 3);
  empty();
  const salts = gear(ana, "waterSalts"); salts.system.quantity = 3; salts.system.price = { value: 65, denomination: "gp" };
  await G.refreshGearDescriptions([ana]); assert.equal(salts.system.price.value, 13); assert.equal(salts.system.quantity, 3);
}
/* 13. Fichas de todo el compendio: como en un libro, con cuerpo, y en el catálogo con su nombre y no con su clave. */
{
  const P = await import("../scripts/data/potions.mjs"), R = await import("../scripts/data/remedies.mjs"), { chultCatalogEntries } = await import("../scripts/aa-bridge.mjs");
  const { readFileSync } = await import("node:fs");
  const { T: EN } = await import("./helpers/world.mjs");
  const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
  const es = flat(JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url), "utf8")));
  const talk = /m[oó]dulo|Foundry|\bHUD\b|cl[ií]nica|clinic\b|Picadora|\bmodule\b|undefined|\[object|EXP\.|\{\w+\}|aros\b del|\b(pod[eé]is|ten[eé]is|vuestr[oa]s?|venid|perderos|contagiaros)\b/i;
  const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  for (const [lang, dict] of [["es", es], ["en", { ...EN }]]) {
    const old = game.i18n; game.i18n = { ...old, lang, localize: (k) => dict[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), dict[k] ?? k), has: (k) => k in dict };
    for (const d of itemDocs()) { const t = plain(d.system.description.value); assert.doesNotMatch(t, talk, d.name); assert.ok(t.length > (d.flags["expedicion-chult"]?.supply ? 100 : 260), `${d.name}: ficha floja (${t.length})`); } // Una provisión es algo sencillo: una o dos líneas (CLAUDE.md §6).
    game.i18n = old;
  }
  for (const e of chultCatalogEntries()) assert.match(e.es, /[ A-ZÁÉÍÓÚÑ]/, `${e.id}: sale con su clave (${e.es})`), assert.notEqual(e.es, e.rawId);
  // Lo que dice cada poción es lo que hace.
  for (const p of Object.values(P.EXPEDITION_POTIONS)) {
    const t = es[`EXP.Potion.${p.key}.Desc`];
    for (const v of [p.die, p.passive, p.cacheMod, p.shelterDCMod && -p.shelterDCMod, p.heatBonus]) if (v) assert.ok(t.includes(String(v)), `${p.key}: falta ${v}`);
    if (p.halfWater) assert.match(t, /mitad de agua/); if (p.exhaustion) assert.match(t, /1 nivel de cansancio/); if (p.chillAdv || p.heatAdv || p.cacheAdv) assert.match(t, /ventaja/);
    assert.doesNotMatch(t, /</, "sin etiquetas: también se enseña como texto");
  }
  // Los comprados en Armería y Botica llevan su marca y valen igual; los antiguos se ponen al día una vez.
  const bought = { name: "Corteza amarga", type: "consumable", flags: { "armas-ampliadas": { remedy: "malaria" } }, system: { type: { value: "potion" }, description: { value: "… dáselo desde la clínica de Heridas Graves" } } };
  assert.equal(R.remedyOf(bought), "malaria");
  assert.ok(R.remedyUpgrade(bought)["system.description.value"]); assert.equal(R.remedyUpgrade(R.remedyItemData("malaria")), null);
  const flask = { name: "Rara", type: "consumable", flags: { "armas-ampliadas": { potion: "watcher_3" } }, system: { type: { value: "potion" }, description: { value: "El módulo aplica el efecto" } } };
  assert.equal(P.potionKeyOf(flask), "watcher_3"); assert.ok(P.isExpeditionPotion(flask) && P.potionUpgrade(flask)); assert.equal(P.potionUpgrade(P.potionItemData("watcher_3")), null);
}
console.log("expedition-gear OK");
