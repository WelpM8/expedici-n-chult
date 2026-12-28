/**
 * Resolver el campamento: ganancias del día, lluvia, hervir, reparto de agua y comida, y salvaciones.
 */
import { burnIncense, incenseRow } from "./repellent.mjs";
import { MODULE_ID, PHASE, loc } from "./constants.mjs";
import { boiling, campGains } from "./camp.mjs";
import { SCARS } from "./data/scars.mjs";
import { campNumber } from "./named-camps.mjs";
import { scarHere } from "./trip-mods.mjs";
import { SHELTER_GEAR_BY_KEY, hasGear, purifyWithSalts, spendPartyGear } from "./data/shelter-gear.mjs";
import { mealToday } from "./meals.mjs";
import { drySurplus } from "./preserve.mjs";
import { guideNumber } from "./guides.mjs";
import { card, postCard, readAloud } from "./chat.mjs";
import { pickText } from "./data/texts.mjs";
import { currentZone } from "./zones.mjs";
import { heavyArmor, isHeavyArmorOnly, requestSaves } from "./saves.mjs";
import { getRules, isPublic } from "./settings.mjs";
import { exclusive, getState, log, updateState } from "./state.mjs";
import { changeReserve, getReserve, isAnimal, needsFor, setReserve } from "./supplies.mjs";
import { fitWater, waterCapacity } from "./inventory.mjs";
import { getDay, members } from "./toa.mjs";
import { rainGallons, weatherEffects } from "./weather.mjs";
import { weatherMods } from "./data/weather-events.mjs";
import { applyWeatherShift, prepareForecast } from "./weather-day.mjs";
import { resolvePendingShelterFire } from "./shelter-fire.mjs";

/** Clima vivo: salvaciones de la cena por el clima (humo de ceniza o incendio, a ritmo rápido y marchando). */
export function weatherSupperSaves(s, ids, rules = getRules()) {
  const m = weatherMods(s?.weather ?? {}, rules);
  if (!m.smoke || s?.inPlace || s?.plan?.pace !== "fast") return [];
  return ids.map(actorId => ({ actorId, kind: "smoke" }));
}
import { runNight } from "./day.mjs";
import { runVigil } from "./vigil.mjs";
import { campMagic } from "./provisions.mjs";
import { supperExposures } from "./diseases.mjs";

import { expDialog } from "./ui.mjs";
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Reparte agua y comida. Primero los de `fullIds` (completo), luego el resto a partes iguales con lo que quede.
 * @returns {{water: object, food: object, shortWater: string[], shortFood: string[], halfFood: string[], leftWater: number, leftFood: number}}
 */
export function allocate(list, reserve, needs, { fullIds = null } = {}) {
  const ids = list.map(a => a.id).filter(id => needs[id]);
  const first = fullIds ? ids.filter(id => fullIds.includes(id)) : ids;
  const rest = ids.filter(id => !first.includes(id));
  const out = { water: {}, food: {}, shortWater: [], shortFood: [], halfFood: [] };
  for (const kind of ["water", "food"]) {
    let left = Number(reserve[kind]) || 0;
    for (const id of first) { const g = Math.min(needs[id][kind], left); out[kind][id] = r2(g); left -= g; }
    const share = rest.length ? left / rest.length : 0;
    for (const id of rest) { const g = Math.min(needs[id][kind], share); out[kind][id] = r2(g); left -= g; }
    out[kind === "water" ? "leftWater" : "leftFood"] = r2(Math.max(0, left));
  }
  for (const id of ids) {
    if (out.water[id] < needs[id].water) out.shortWater.push(id);
    const f = out.food[id], need = needs[id].food;
    if (f < need / 2) out.shortFood.push(id);
    else if (f < need) out.halfFood.push(id);
  }
  return out;
}

/** Cuenta para la tarjeta de la cena lo que se gastó: «Ana: Sarta de cuentas de agua −2 (quedan 3)». */
const spentLines = (spent) => [...spent.reduce((map, x) => map.set(x.item, { ...x, used: x.used + (map.get(x.item)?.used ?? 0) }), new Map()).values()].map(x => loc("Gear.Spent", { name: x.actor.name, item: x.item.name, n: x.used, left: x.left }));

/**
 * Lo que saca el grupo de la mochila cuando no alcanza (1.57.0): cuentas de agua para la sed y raíces de azote del hambre
 * para quien más necesite comer. Cambia `needs` y devuelve `{ water, fed, lines }`.
 */
export async function emergencyGear(list, needs, { water = 0, food = 0 } = {}) {
  const out = { water: 0, fed: [], lines: [] };
  const total = (k) => Object.values(needs).reduce((n, x) => n + x[k], 0);
  const thirst = total("water") - water, per = SHELTER_GEAR_BY_KEY.waterBeads.gallonsPerUse;
  if (thirst > 0) {
    const r = await spendPartyGear(list, "waterBeads", Math.ceil(thirst / per));
    out.water = r.used * per; out.lines.push(...spentLines(r.spent));
  }
  const roots = [];
  while (total("food") > food) {
    const [actor] = list.filter(a => needs[a.id]?.food > 0 && !isAnimal(a)).sort((a, b) => needs[b.id].food - needs[a.id].food);
    if (!actor) break;
    const r = await spendPartyGear(list, "hungerBraid", 1);
    if (!r.used) break;
    needs[actor.id] = { ...needs[actor.id], food: 0 };
    out.fed.push(actor.id); roots.push(...r.spent);
  }
  out.lines.push(...spentLines(roots));
  return out;
}

/** Quien bebe agua sin hervir y toma una dosis de estómago puro (la suya) no se arriesga a nada. Devuelve quién sí. */
export async function safeDrinkers(drinkers, lines = []) {
  const out = [];
  for (const id of drinkers) {
    const actor = game.actors?.get?.(id);
    const r = actor && hasGear(actor, "pureStomach") ? await spendPartyGear([actor], "pureStomach", 1) : null;
    if (r?.used) lines.push(...spentLines(r.spent)); else out.push(id);
  }
  return out;
}

/** Diálogo de escasez: quién come y bebe completo y quién se arriesga con agua sin hervir. */
async function chooseRations(list, needs, reserve) {
  const rows = list.filter(a => needs[a.id]).map((a, i) => `<tr><td>${esc(a.name)}</td><td>${needs[a.id].water} gal · ${needs[a.id].food} lb</td>`
    + `<td><input type="checkbox" name="full" value="${a.id}"${i < list.length ? " checked" : ""}></td><td><input type="checkbox" name="raw" value="${a.id}"${reserve.raw > 0 ? " checked" : ""}></td></tr>`).join("");
  const lead = loc("Consume.ShortHint", { water: r2(reserve.water), raw: r2(reserve.raw), food: r2(reserve.food) });
  const content = `<table class="exp-rations"><thead><tr><th></th><th>${esc(loc("Consume.Needs"))}</th><th>${esc(loc("Consume.Full"))}</th><th>${esc(loc("Consume.Raw"))}</th></tr></thead><tbody>${rows}</tbody></table>`;
  const answer = await expDialog("wait", {
    title: loc("Consume.ShortTitle"), icon: "fa-solid fa-scale-unbalanced", lead, content, width: 520, rejectClose: false,
    buttons: [{ action: "ok", label: loc("Consume.Share"), icon: "fa-solid fa-utensils", default: true,
      callback: (ev, button) => {
        const form = button.form;
        const get = (n) => [...form.querySelectorAll(`input[name=${n}]:checked`)].map(x => x.value);
        return { fullIds: get("full"), rawIds: get("raw") };
      } }]
  });
  return answer && typeof answer === "object" ? answer : { fullIds: null, rawIds: [] };
}

/** Resuelve el campamento y pasa a la noche. */
export function resolveCamp() { return exclusive(resolveCampImpl); }

async function resolveCampImpl() {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  const s = getState();
  if (s.phase !== PHASE.CAMP) throw new Error(loc("Errors.notCamp"));
  // Refugio y fuego que quedó tirado y sin resolver: se resuelve ya (cansancio y escalofrío incluidos).
  await resolvePendingShelterFire();
  const rules = getRules(), weather = s.weather ?? {};
  // 1. Lo conseguido y la lluvia.
  const gains = campGains(s);
  const before = getReserve();
  const rain = await rainGallons(weather, before.catchers, rules);
  // Magia y objetos: el agua va a la reserva; la comida mágica se come hoy o se estropea.
  const magic = campMagic(s, rules);
  // Comida fresca (regla añadida «freshFood»): lo cazado, pescado o forrajeado no se guarda: se come hoy o se estropea.
  // Con ahumadero, parte de lo fresco se guarda.
  const freshFood = rules.extras?.freshFood !== false ? Math.max(0, r2(gains.food - campNumber("keepFood") - guideNumber("keepFood"))) : 0;
  // Con ceniza volcánica, lo que recogen los recolectores es agua sin hervir.
  const rainRaw = weatherMods(weather, rules).rainRaw || !!SCARS[scarHere()?.kind]?.rainRaw;
  await changeReserve({ food: gains.food - freshFood + magic.food, water: gains.water + (rainRaw ? 0 : rain) + magic.water, raw: gains.raw + (rainRaw ? rain : 0), feed: gains.feed });
  // 2. Hervir o purificar.
  let reserve = getReserve();
  if ((boiling(s) || magic.purify) && reserve.raw > 0) {
    const boiledByFire = s.camp?.shelter?.fireLit !== false && Object.values(s.camp?.results ?? {}).some(r => r.key === "camp" && r.boil);
    // Sin fuego ni magia, las sales: cada sobre purifica más o menos según su rareza; lo que no alcance se queda sin hervir.
    let clean = reserve.raw;
    if (!magic.purify && !boiledByFire) {
      const salts = await purifyWithSalts(members(), reserve.raw);
      clean = salts.purified;
      for (const x of salts.spent) ui.notifications?.info?.(loc("Gear.Spent", { name: x.actor.name, item: x.item.name, n: x.used, left: x.left }));
    }
    reserve = { ...reserve, water: r2(reserve.water + clean), raw: r2(reserve.raw - clean) };
    await setReserve(reserve);
  }
  // 3. Necesidades.
  const list = members();
  const needs = Object.fromEntries(list.map(a => [a.id, needsFor(a, weather, rules)]).filter(([, n]) => n));
  // Quien ha comido hoy un plato que llena no necesita más.
  for (const actor of list) if (needs[actor.id] && mealToday(actor.id, s)?.fills) needs[actor.id] = { ...needs[actor.id], food: 0 };
  // Pienso: los animales comen pienso primero (lo que necesitan por tamaño); lo que les falte lo comen de la comida
  // normal, pero más (×feedSubstitute, 2 por defecto).
  let feedLeft = reserve.feed ?? 0;
  const feed = { used: 0, short: [] };
  for (const actor of list) {
    const n = needs[actor.id];
    if (!n?.food || !isAnimal(actor)) continue;
    const f = Math.min(feedLeft, n.food);
    feedLeft = r2(feedLeft - f); feed.used = r2(feed.used + f);
    if (f < n.food) feed.short.push(actor.id);
    needs[actor.id] = { ...n, food: r2((n.food - f) * (Number(rules.feedSubstitute) || 2)) };
  }
  const totalWater = Object.values(needs).reduce((n, x) => n + x.water, 0);
  // Antes de pasar hambre o sed, lo que lleven para eso.
  const emergency = await emergencyGear(list, needs, { water: magic.decanter ? Infinity : reserve.water, food: reserve.food + magic.perishableFood + freshFood });
  if (emergency.water) reserve = { ...reserve, water: r2(reserve.water + emergency.water) };
  const totalFood = Object.values(needs).reduce((n, x) => n + x.food, 0);
  // La jarra de agua infinita da a cada uno lo que necesita; las bayas y la comida mágica se reparten primero.
  const extraWater = magic.decanter ? totalWater : 0;
  const pool = { ...reserve, water: reserve.water + extraWater, food: reserve.food + magic.perishableFood + freshFood };
  let fullIds = null, rawIds = [];
  if (pool.water < totalWater || pool.food < totalFood) ({ fullIds, rawIds } = await chooseRations(list, needs, pool));
  // 4. Reparto: agua potable, y agua sin hervir a quien se arriesgue.
  const a = allocate(list, pool, needs, { fullIds });
  let raw = reserve.raw;
  const rawDrinkers = [];
  for (const id of [...a.shortWater]) {
    if (!(rawIds ?? Object.keys(needs)).includes(id) || raw <= 0) continue;
    const g = Math.min(needs[id].water - a.water[id], raw);
    a.water[id] = r2(a.water[id] + g); raw -= g; rawDrinkers.push(id);
    if (a.water[id] >= needs[id].water) a.shortWater.splice(a.shortWater.indexOf(id), 1);
  }
  const usedWater = Object.values(a.water).reduce((n, x) => n + x, 0) - (reserve.raw - raw);
  const usedFood = Object.values(a.food).reduce((n, x) => n + x, 0);
  // Se come primero lo que no dura (la comida mágica y la fresca); lo que sobra se estropea.
  const fromMagicFood = Math.min(magic.perishableFood, usedFood);
  const spoiled = r2(magic.perishableFood - fromMagicFood);
  const fromFresh = Math.min(freshFood, usedFood - fromMagicFood);
  const surplus = r2(freshFood - fromFresh);
  // Lo que alguien puso a secar: solo lo que de verdad sobra, y solo entonces se gasta la sal.
  const dry = surplus > 0 ? await drySurplus(surplus, s) : { dried: 0, salt: 0, room: 0 };
  const freshSpoiled = r2(surplus - dry.dried);
  // Lo que no se ha bebido se guarda, y lo que no tiene dónde se tira: la limpia y la que falta hervir no comparten recipiente.
  const leftWater = Math.max(0, r2(reserve.water - Math.max(0, usedWater - extraWater))), leftRaw = Math.max(0, r2(raw));
  const kept = rules.extras?.waterRoom === false ? { water: leftWater, raw: leftRaw, lost: null } : fitWater(leftWater, leftRaw), finalWater = kept.water, finalRaw = kept.raw;
  await setReserve({ ...reserve, water: finalWater, raw: finalRaw, food: Math.max(0, r2(reserve.food - (usedFood - fromMagicFood - fromFresh) + dry.dried)), feed: feedLeft });
  const waterCap = waterCapacity();
  const waterOverflow = waterCap > 0 && finalWater + finalRaw > waterCap ? r2(finalWater + finalRaw - waterCap) : 0;
  // 5. Días sin comer y desnutrición de hoy.
  for (const actor of list) {
    if (!needs[actor.id]) continue;
    const ate = a.food[actor.id] > 0 || !needs[actor.id].food;
    const days = ate ? 0 : (Number(actor.getFlag(MODULE_ID, "daysUnfed")) || 0) + 1;
    await actor.update({ [`flags.${MODULE_ID}.daysUnfed`]: days, [`flags.${MODULE_ID}.malnourished`]: a.shortFood.includes(actor.id) });
  }
  // 6. Salvaciones.
  const exposed = await safeDrinkers(rawDrinkers, emergency.lines);
  const tinyHut = !!s.camp?.campWard?.tinyHut;
  const heat = weatherEffects(weather, rules).heatSave && !tinyHut;
  const hotArmor = rules.extras?.temperature && rules.extras?.heatSave && rules.extras?.weatherEffects !== false && weather?.temp === "hot" && !tinyHut;
  const scorchingArmor = heat && rules.extras?.weatherEffects !== false;
  const saves = [];
  for (const id of Object.keys(needs)) {
    const actor = game.actors?.get?.(id);
    if (a.shortWater.includes(id)) saves.push({ actorId: id, kind: "dehydration" });
    const needHeat = (heat && a.shortWater.includes(id))
      || (scorchingArmor && heavyArmor(actor))
      || (hotArmor && isHeavyArmorOnly(actor));
    if (needHeat) saves.push({ actorId: id, kind: "heat" });
    if (a.shortFood.includes(id)) saves.push({ actorId: id, kind: "malnutrition" });
    if (exposed.includes(id)) saves.push({ actorId: id, kind: "leeches" });
  }
  saves.push(...weatherSupperSaves(s, Object.keys(needs), rules));
  // Enfermedades de la selva: agua estancada, pies mojados, ruinas.
  saves.push(...await supperExposures({ state: s, list: list.filter(a => needs[a.id]), rawDrinkers: exposed }));
  // 7. Incienso para la noche.
  const incense = await burnIncense(s);
  // 8. Tarjeta de la cena y estado.
  const consumption = { water: a.water, food: a.food, shortWater: a.shortWater, shortFood: a.shortFood, rawDrinkers, rain, incense, freshSpoiled, dried: dry.dried, driedSalt: dry.salt, gear: emergency.lines, waterCap, waterLost: kept.lost, waterOverflow,
    feed: { used: feed.used, left: feedLeft, short: feed.short, animals: list.some(x => isAnimal(x) && needsFor(x, weather, rules)?.food) },
    magic: { water: magic.water, food: r2(magic.perishableFood + magic.food), purify: magic.purify, decanter: magic.decanter, jugs: magic.jugs, spoiled } };
  await updateState({ phase: PHASE.NIGHT, camp: { resolved: true, consumption } });
  await postSupperCard(list, needs, consumption, gains);
  if (saves.length) await requestSaves(saves);
  // Clima vivo: el cambio de tiempo de la noche y el pronóstico de mañana (en secreto).
  try { await applyWeatherShift("night"); await prepareForecast(); } catch (err) { console.warn(`${MODULE_ID} | clima de la noche`, err); }
  await log("camp", loc("Log.camp", { water: r2(usedWater + (reserve.raw - raw)), food: r2(usedFood), rain }));
  Hooks.callAll(`${MODULE_ID}.campResolved`);
  await runVigil().catch(err => console.warn(`${MODULE_ID} | velada`, err));
  await runNight();
  return consumption;
}

export async function postSupperCard(list, needs, c, gains) {
  const names = (ids) => ids.map(id => game.actors.get(id)?.name).filter(Boolean).join(", ");
  const res = getReserve();
  const rows = [
    { label: loc("Consume.Gains"), value: loc("Camp.Gains", { food: gains.food, water: gains.water, raw: gains.raw }).replace(/^[^:]+:\s*/, "") },
    { label: loc("Consume.Rain"), value: c.rain ? loc("Camp.Water", { n: c.rain }) : "—" },
    { label: loc("Consume.Left"), value: loc("Consume.LeftValue", { water: r2(res.water), raw: r2(res.raw), food: r2(res.food) }) }
  ];
  const m = c.magic ?? {};
  const magicBits = [m.water ? loc("Camp.Water", { n: r2(m.water) }) : "", m.food ? loc("Camp.Food", { n: r2(m.food) }) : "",
    m.purify ? loc("Magic.Purify") : "", m.decanter ? loc("Magic.Decanter", { name: m.decanter }) : ""].filter(Boolean);
  if (magicBits.length) rows.push({ label: loc("Magic.Supper"), value: magicBits.join(" · "), tone: "good" });
  if (m.spoiled) rows.push({ label: loc("Magic.SpoiledLabel"), value: loc("Magic.Spoiled", { n: m.spoiled }) });
  if (c.feed?.animals) {
    if (c.feed.used) rows.push({ label: loc("Feed.Row"), value: loc("Feed.Used", { n: c.feed.used, left: c.feed.left }) });
    if (c.feed.short?.length) rows.push({ label: loc("Feed.ShortRow"), value: loc(c.feed.short.length > 1 ? "Feed.ShortMany" : "Feed.Short", { names: names(c.feed.short) }), tone: "bad" });
  }
  if (c.gear?.length) rows.push({ label: loc("Consume.GearRow"), value: c.gear.join(" · "), tone: "good" });
  if (c.dried) rows.push({ label: loc("Preserve.Dried"), value: loc(c.driedSalt ? c.driedSalt > 1 ? "Preserve.DriedSaltMany" : "Preserve.DriedSalt" : "Preserve.DriedSmoke", { n: c.dried, salt: c.driedSalt }), tone: "good" });
  if (c.freshSpoiled) rows.push({ label: loc("Consume.FreshSpoiledLabel"), value: loc("Consume.FreshSpoiled", { n: c.freshSpoiled }) });
  if (c.waterLost?.water || c.waterLost?.raw) rows.push({ label: loc("Consume.WaterOverflowLabel"), value: loc("Consume.WaterLost", { list: [c.waterLost.water ? loc("Consume.LostClean", { n: c.waterLost.water }) : "", c.waterLost.raw ? loc("Consume.LostRaw", { n: c.waterLost.raw }) : ""].filter(Boolean).join(", ") }), tone: "bad" });
  if (c.waterOverflow) rows.push({ label: loc("Consume.WaterOverflowLabel"), value: loc("Consume.WaterOverflow", { over: c.waterOverflow, cap: c.waterCap }), tone: "bad" });
  if (c.shortWater.length) rows.push({ label: loc("Consume.Thirsty"), value: names(c.shortWater), tone: "bad" });
  if (c.shortFood.length) rows.push({ label: loc("Consume.Hungry"), value: names(c.shortFood), tone: "bad" });
  if (c.rawDrinkers.length) rows.push({ label: loc("Consume.RawDrinkers"), value: names(c.rawDrinkers), tone: "bad" });
  if (c.incense) rows.push({ ...incenseRow(c.incense), tone: c.incense.lit ? "good" : "bad" });
  const html = card({ icon: "fa-solid fa-utensils", kind: "supper", title: loc("Consume.Title"), rows,
    body: readAloud(pickText("night", currentZone()?.zone, { day: getDay() }))
      + (c.shortWater.length || c.shortFood.length ? "" : `<p class="exp-good">${esc(loc("Consume.AllFed"))}</p>`) });
  return postCard(html, { gmOnly: !isPublic("camp"), flags: { kind: "supper" } });
}
