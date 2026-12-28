/**
 * Platos especiales de viaje (1.57.0): lo que pasa al comerlos desde la hoja. Los datos, en `data/meals.mjs`.
 * Lo que hace en el cuerpo (puntos temporales, efecto) lo aplica quien come; lo que cuenta para la jornada (la cena, el
 * calor, el ánimo) lo apunta el DM en `camp.meals[actorId] = { id, day }` y se borra con el día.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { MEAL_BY_ID, mealDoes, mealName, mealOf } from "./data/meals.mjs";
import { DISH_BY_ID } from "./data/inns.mjs";
import { card, postCard } from "./chat.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { getState, log, updateState } from "./state.mjs";
import { getDay, members } from "./toa.mjs";

const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** Un plato de viaje, o uno de la carta de las posadas (con su nombre). */
const dishById = (id) => (MEAL_BY_ID[id] ? { ...MEAL_BY_ID[id], name: mealName(MEAL_BY_ID[id]) } : null) ?? (DISH_BY_ID[id] ? { ...DISH_BY_ID[id], name: loc(`Inn.Fare.${DISH_BY_ID[id].key}.Name`) } : null);
/** El plato que ha tomado hoy, o null. */
export function mealToday(actorId, state = getState(), day = getDay()) {
  const m = state?.camp?.meals?.[actorId];
  return m && m.day === day ? dishById(m.id) : null;
}

/** Lo que ha tomado hoy de una clase en una posada («drink», «smoke», «game», «show» o la clave de un tratamiento), o null. */
export function treatToday(actorId, slot, state = getState(), day = getDay()) {
  const m = state?.camp?.treats?.[actorId]?.[slot];
  return m && m.day === day ? dishById(m.id) : null;
}
/** Lo que alivia hoy el calor (`cool`), la sed (`thirst`) y los temblores (`warm`): lo mejor entre lo que comió, bebió o se hizo. */
export function reliefToday(actorId, state = getState(), day = getDay()) {
  const slots = Object.keys(state?.camp?.treats?.[actorId] ?? {}), all = [mealToday(actorId, state, day), ...slots.map(k => treatToday(actorId, k, state, day))].filter(Boolean);
  return { cool: Math.max(0, ...all.map(x => x.cool ?? 0)), thirst: Math.max(0, ...all.map(x => x.thirst ?? 0)), warm: all.some(x => x.warm) };
}

/** ¿Alegra la noche? Si al menos la mitad del grupo ha tomado algo especial ese día. */
export function mealsCheer(state, list = members()) {
  const people = list.filter(a => a.type === "character");
  if (!people.length) return false;
  const ate = people.reduce((n, a) => { const m = dishById(state?.camp?.meals?.[a.id]?.id); return n + (m ? m.cheer ?? 1 : 0); }, 0);
  return ate * 2 >= people.length;
}

/** Quien come: puntos temporales y efecto. Devuelve los puntos ganados. */
export async function feel(actor, item, meal) {
  let temp = 0;
  if (meal.temp) {
    temp = (await new Roll(meal.temp).evaluate()).total;
    // No se suman: valen si son más que los que ya tenía.
    if (temp > (Number(actor.system?.attributes?.hp?.temp) || 0)) await actor.update({ "system.attributes.hp.temp": temp });
  }
  if (meal.fx) {
    const changes = meal.fx.changes();
    let inSystem = false;
    try { inSystem = !CONFIG.ActiveEffect.documentClass.schema.fields.changes; } catch { inSystem = false; }
    await actor.createEmbeddedDocuments("ActiveEffect", [{
      name: mealName(meal), img: item?.img ?? meal.img, origin: actor.uuid, disabled: false,
      duration: { seconds: meal.fx.secs }, description: `<p>${mealDoes(meal)}</p>`,
      ...(inSystem ? { system: { changes } } : { changes }), flags: { [MODULE_ID]: { meal: meal.id } }
    }]);
  }
  return temp;
}

/** DM: apunta lo que comió alguien del grupo hoy. */
async function noteMeal({ actorId, id }, from) {
  const actor = game.actors?.get?.(actorId), user = game.users?.get?.(from);
  if (!isAuthority() || !actor || !MEAL_BY_ID[id]) return false;
  if (from && !(user?.isGM || actor.testUserPermission?.(user, "OWNER"))) throw new Error(loc("Errors.notOwner"));
  if (!members().some(a => a.id === actorId)) return false;
  await updateState({ camp: { meals: { [actorId]: { id, day: getDay() } } } });
  await log("meal", loc("Meal.Log", { name: actor.name, meal: mealName(MEAL_BY_ID[id]) }));
  return true;
}

/** Come (o bebe) ese plato: efecto, apunte del día y tarjeta. */
export async function eatMeal(actor, item) {
  const meal = mealOf(item);
  if (!meal || !actor) return null;
  const temp = await feel(actor, item, meal);
  await asGM("noteMeal", { actorId: actor.id, id: meal.id });
  await postCard(card({ icon: meal.drink ? "fa-solid fa-mug-hot" : "fa-solid fa-utensils", kind: "cook", tone: "good", title: mealName(meal), subtitle: actor.name,
    body: `<p>${mealDoes(meal)}</p>${temp ? `<p>${esc(loc("Meal.Temp", { n: temp }))}</p>` : ""}` }), { flags: { kind: "cook" } });
  return { meal, temp };
}

export function initMeals() {
  register("noteMeal", noteMeal);
  // Un plato especial al día: el segundo no se gasta.
  Hooks.on("dnd5e.preUseActivity", (activity) => {
    const item = activity?.item, actor = item?.actor;
    if (!actor || !mealOf(item)) return;
    const had = mealToday(actor.id);
    if (!had || had.plain) return;
    ui.notifications?.warn?.(loc("Meal.Already", { name: actor.name, meal: had.name }));
    return false;
  });
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const item = activity?.item, actor = item?.actor;
    if (!actor?.isOwner || !mealOf(item)) return;
    eatMeal(actor, item).catch(err => console.warn(`${MODULE_ID} | plato`, err));
  });
}
