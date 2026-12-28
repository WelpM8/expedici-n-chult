/**
 * De día en Puerto Nyanzaru (1.84.0). Datos puros; los textos, en `EXP.City`. Todo el dinero, en cobre.
 *
 * Cada personaje tiene unos ratos al día (`ERRANDS`, el DJ lo cambia) y cada cosa ocupa los suyos (`time`). Es lo que hace que un día en
 * la ciudad sea una elección: trabajar, preguntar, correr o descansar, pero no todo. Lo de las posadas (comer, el spa) no gasta ratos.
 */
export const ERRANDS = 2;
export const ERRAND_STEPS = Object.freeze([1, 2, 3, 4, 6]);

/* ---------- según el nivel y la Picadora ---------- */
/** Desde qué nivel medio del grupo empieza cada tramo, y lo que cambia: CD, bono de los rivales, jinetes de la casa, dados de daño y oro. */
export const TIER_AT = Object.freeze([1, 5, 11, 17]);
export const TIERS = Object.freeze([{ dc: 0, rival: 0, jockey: 0, damage: 1, gold: 1 }, { dc: 1, rival: 2, jockey: 1, damage: 2, gold: 2 }, { dc: 2, rival: 4, jockey: 2, damage: 3, gold: 4 }, { dc: 3, rival: 6, jockey: 3, damage: 4, gold: 6 }]);
/** Con la Picadora de carne, encima de eso: +2 a las CD y a los rivales, un dado más de daño y lo que se gana, la mitad más. */
export const GRINDER = Object.freeze({ dc: 2, dice: 1, gain: 1.5 });

/* ---------- trabajar ---------- */
/** Oficio → habilidades con las que se hace (cuenta la mejor). */
export const JOBS = Object.freeze({ docks: ["ath"], pens: ["ani"], scribe: ["his", "inv"], street: ["prf"], barker: ["per", "dec"], guard: ["prc", "itm"], infirmary: ["med"], garden: ["nat", "sur"] });
/** Lo que pagan según el total: `[desde, cobre]`. Es un jornal, no un negocio. */
export const WAGES = Object.freeze([[0, 20], [10, 100], [15, 200], [20, 400], [25, 700]]);
export const WORK_TIME = 2;
export const wageOf = (total) => WAGES.filter(([from]) => total >= from).at(-1)?.[1] ?? 0;

/* ---------- preguntar ---------- */
/**
 * Dónde se pregunta y qué se saca (`gives`): `rumor`, de las fuentes de `from` por orden; `place`, notas de un lugar que baja la CD de
 * orientarse yendo a él; `sky`, el tiempo de mañana; `check`, si algo de la libreta es cierto. `risk`: lo que roban si falla por 5 o más, en oro.
 */
export const ASK = Object.freeze({
  docks: { icon: "fa-solid fa-anchor", skills: ["per", "itm"], cp: 50, gives: "rumor", from: ["toa", "inns", "leads"] },
  souk: { icon: "fa-solid fa-mug-saucer", skills: ["ins", "per"], cp: 100, gives: "rumor", from: ["inns", "leads", "toa"] },
  archive: { icon: "fa-solid fa-scroll", skills: ["his", "inv"], cp: 100, gives: "place" },
  umbrellas: { icon: "fa-solid fa-umbrella", skills: ["nat", "ins"], cp: 20, gives: "sky" },
  oldCity: { icon: "fa-solid fa-mask", skills: ["dec", "ste"], cp: 20, gives: "check", risk: "1d6" }
});
/** Con la CD más esto sale mejor: dos rumores en vez de uno, o el lugar entero. */
export const ASK_MORE = 5;
export const ASK_DC = 12, ASK_TIME = 1;
/** Rumores que se pueden sacar en un día entre todos: a partir de ahí, la calle repite lo mismo. */
export const ASK_MAX = 3;
/** Pistas de la casa, para cuando los diarios de las posadas no dan más: `City.Lead.<n>` (`Text` se cuenta; `Truth`, solo el DJ). */
export const LEADS = 12;
/** Renglones de «Chult Rumors», por su id, de los que el módulo sabe qué hay de cierto (`City.Toa.<id>`, solo el DJ). El texto del rumor es de la aventura y no está aquí. */
export const TOA_TRUTHS = Object.freeze(["Wxn7DjzRczcdbJRL", "vfMCpkolOgB83m2U", "ZuVixyWB9IZco4Zk", "ocV8pAEfF8jTnqCA", "ftY9dIvwTnOlXvQ7", "BbaIrnAZXGHHgMY1", "GghpwD3Tcv5xU4RV", "cMIUmUvtWdRr0w1U", "r9WdsZn3GAEDA6qw", "l3e9547eh0qqPtrD", "9kCbz7Y389DVBGWM", "FEUPW50kngxXl8sG", "WzCW1JiOFN8CBQwo", "jdbux46R6RNm51dK", "JyLCBh489Ypps5FN", "24BQz2YwUFJgMVNv", "f2qIvCirLziaiV8F", "6zzuMAWUSuGC7am9", "VONiTgKZkmv8Zt6W"]);

/* ---------- templos ---------- */
/** Conjuros por encargo, a los precios de las guías de juego organizado de 2014. */
export const SERVICES = Object.freeze({
  heal: { cp: 1000, img: "fa-solid fa-heart-pulse", roll: "2d8 + 3" },
  disease: { cp: 4000, img: "fa-solid fa-virus-slash" },
  curse: { cp: 9000, img: "fa-solid fa-hand-sparkles" },
  greater: { cp: 45000, img: "fa-solid fa-sun" },
  truth: { cp: 2500, img: "fa-solid fa-eye" }
});
/** Bendiciones: una a la vez, duran `BLESS_DAYS` días contando hoy. Para salir a la selva con ella puesta. */
export const BLESS_CP = 1000, BLESS_DAYS = 3;
export const BLESSINGS = Object.freeze({ savras: { icon: "fa-solid fa-eye", up: [["prc", 1], ["ins", 1]] }, sune: { icon: "fa-solid fa-heart", up: [["per", 1], ["prf", 1]] }, gond: { icon: "fa-solid fa-gear", up: [["inv", 1], ["slt", 1]] }, tymora: { icon: "fa-solid fa-clover", coin: true } });
/** Lo que da Tymora si la moneda cae de cara. */
export const LUCK = Object.freeze({ key: "system.bonuses.abilities.save", value: "+1" });

/* ---------- el Gran Coliseo ---------- */
/** Rival → `[bonificador, premio en cobre, daño por asalto perdido]`. Tres asaltos; gana quien se lleve dos. */
export const RIVALS = Object.freeze({ novice: [3, 1500, "1d6"], veteran: [6, 3500, "2d6"], champion: [9, 8000, "3d6"] });
export const ARENA_CP = 500, ARENA_TIME = 1;
/** Con qué se decide cada asalto. */
export const BOUTS = Object.freeze([{ skills: ["ath"] }, { skills: ["acr", "slt"] }, { save: "con" }]);

/* ---------- carreras ---------- */
/** Corredor → `spd`, lo que avanza en un tramo bueno; `dc`, lo que cuesta gobernarlo (Trato con animales). Los rápidos son los tercos. */
export const RUNNERS = Object.freeze({
  bella: { spd: 30, dc: 6 }, duke: { spd: 35, dc: 8 }, porridge: { spd: 40, dc: 9 }, senator: { spd: 40, dc: 10 }, dawn: { spd: 45, dc: 11 },
  whisper: { spd: 50, dc: 12 }, debt: { spd: 55, dc: 13 }, widow: { spd: 60, dc: 15 }, scandal: { spd: 65, dc: 16 }, thunder: { spd: 80, dc: 18 }
});
export const FIELD = 4, LEGS = 4;
/** Las carreras son semanales; cualquier otro día, si el DJ quiere. */
export const RACE_EVERY = 7;
/** Lo que se suma a cada tramo, para que ninguna carrera esté decidida. */
export const STRIDE = "1d20";
/** Lo que suma un jinete de la casa. */
export const JOCKEY = 5;
/** Forzar: ventaja y la mitad más de avance; si falla por 5 o más, el animal se desboca. No se puede dos tramos seguidos. */
export const PUSH = 1.5, BOLT_BY = 5;
/** Lo que avanza en un tramo, sin el azar: gobernado, forzado, a medias o desbocado. */
export function strideOf({ spd, dc }, total, push = false) {
  if (total >= dc) return Math.round(spd * (push ? PUSH : 1));
  return push && dc - total >= BOLT_BY ? 0 : Math.round(spd / 2);
}
/** Inscribirse a correr (con el animal), los premios por puesto y cada cuánto se puede. */
export const RIDE_CP = 3000, PRIZES = Object.freeze([10000, 5000, 0, 0]), RIDE_EVERY = 7, RIDE_TIME = 2;
export const BET_MIN = 10, BET_MAX = 50000;
/** La casa se queda una parte: por eso se paga algo menos de lo que tocaría. */
export const HOUSE = 0.9;
export const ODDS = Object.freeze([1.1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 30]);

/* ---------- los bajos fondos ---------- */
/**
 * Los tres locales de la mesa: `City.Dive.<local>` con `Name` y `Look`, y por cada cosa `Name`, `Lore`, `Good`, `Bad` y, si lleva `worse`, `Worse`.
 * Cada cosa, una vez al día por persona. `skills` o `save` y `dc`; sin ellos, sale siempre. `win`, `lose` y `worse` (falla por 5 o más), como en
 * `EVENTS`, y además `stake` (lo que cuesta sube con el nivel, como el premio) y: `calm` (se le pasa la falencia), `hd` (1 Dado de Golpe), `poison` (horas envenenado), `market` (hoy le venden en el mercado
 * negro) y `favor` (de los príncipes mendigos; `needs` es lo que gasta).
 */
export const DIVES = Object.freeze({
  grin: { icon: "fa-solid fa-dice", acts: {
    dice: { cp: 500, stake: true, skills: ["slt", "prc"], dc: 14, win: { gp: "1d6 + 8" }, lose: {}, worse: { hp: "1d6" } },
    knives: { cp: 0, skills: ["ath", "acr"], dc: 15, win: { gp: "4d6", mood: 1 }, lose: { hp: "2d6" }, worse: { hp: "4d6" } },
    market: { cp: 100, skills: ["dec"], dc: 15, win: { market: true }, lose: {}, worse: { gp: "-2d6" } } } },
  nest: { icon: "fa-solid fa-smog", acts: {
    cushions: { cp: 500, save: "con", dc: 12, win: { mood: 1, calm: true, hd: true }, lose: { mood: 1, calm: true, poison: "1d4", gp: "-2d6" } },
    secret: { cp: 500, skills: ["per", "ins"], dc: 13, win: { rumor: true }, lose: {} } } },
  chalice: { icon: "fa-solid fa-wine-glass-empty", acts: {
    stew: { cp: 5, skills: ["ins", "inv"], dc: 14, win: { favor: 1 }, lose: {} },
    debt: { cp: 0, skills: ["per", "itm"], dc: 14, win: { gp: "3d6", favor: 1 }, lose: {}, worse: { favor: -1 } },
    ask: { cp: 0, needs: 1, win: { rumor: true, market: true } } } }
});
export const DIVE_TIME = 1, FAVOR_MAX = 3;
/** Todo lo que se puede hacer en ellos: `{ "grin.dice": … }`. */
export const DIVE_ACTS = Object.freeze(Object.fromEntries(Object.entries(DIVES).flatMap(([k, d]) => Object.entries(d.acts).map(([a, x]) => [`${k}.${a}`, x]))));

/* ---------- un día libre ---------- */
export const RELAX_TIME = 2;

/* ---------- sucesos ---------- */
/** Que pase algo en la primera salida del día: de 100. */
export const EVENT_CHANCE = 40;
export const EVENT_STEPS = Object.freeze([0, 25, 40, 60, 100]);
/**
 * `sky`: solo con lluvia (`wet`) o sin ella (`dry`).
 * Un suceso de la calle: `City.Event.<clave>` con `Name`, `Read` (para leer), `Note` (solo el DJ) y, por cada opción, `Do.<opción>`, `Win.<opción>` y
 * `Lose.<opción>`. Una opción lleva `skills` y `dc`, o nada (sale siempre bien). `win` y `lose`: `gp` (fórmula, para quien lo hace; negativa, se la
 * quitan), `fund` (para el fondo), `mood`, `hp` (daño, nunca por debajo de 1), `sale` (rebaja de hoy en las tiendas, en %), `rumor`, `gear`
 * (una pieza del equipo de viaje) y `cp` (lo que cuesta elegirla).
 */
const pick = (skills, dc, win = {}, lose = {}) => ({ skills, dc, win, lose }), free = (win = {}, cp = 0) => ({ win, cp });
export const EVENTS = Object.freeze({
  loose: { icon: "fa-solid fa-dragon", do: { calm: pick(["ani"], 13, { gp: "3d6" }, { hp: "1d8" }), lure: pick(["prf", "sur"], 13, { gp: "2d6" }, { hp: "1d4" }), clear: pick(["ath", "itm"], 11, { mood: 1 }) } },
  thief: { icon: "fa-solid fa-hand", do: { chase: pick(["ath", "acr"], 13, { rumor: true }, { gp: "-2d6" }), trip: pick(["slt", "prc"], 14, { gp: "1d6" }, { gp: "-2d6" }), let: free({ gp: "-1d6" }) } },
  parade: { icon: "fa-solid fa-flag", do: { join: pick(["prf", "acr"], 12, { mood: 1, gp: "1d6" }), sell: pick(["per", "dec"], 13, { gp: "2d6" }), watch: free({ mood: 1 }) } },
  flood: { icon: "fa-solid fa-water", sky: "wet", do: { cart: pick(["ath"], 14, { sale: 10 }, { hp: "1d6" }), child: pick(["acr", "ath"], 12, { mood: 1, rumor: true }, { hp: "1d6" }), roof: free() } },
  alarm: { icon: "fa-solid fa-bell", do: { gate: pick(["ath", "itm"], 14, { gp: "4d6", mood: 1 }, { hp: "2d6" }), tend: pick(["med", "rel"], 12, { gp: "2d6" }), shelter: free({ rumor: true }) } },
  parrot: { icon: "fa-solid fa-feather", do: { catch: pick(["ani", "slt"], 13, { rumor: true }), chat: pick(["per", "prf"], 15, { rumor: true, gp: "1d6" }), ignore: free() } },
  minstrel: { icon: "fa-solid fa-guitar", do: { correct: pick(["per", "his"], 12, { gp: "1d6", mood: 1 }), duet: pick(["prf"], 14, { gp: "3d6", mood: 1 }), pay: free({ mood: 1 }, 50) } },
  seer: { icon: "fa-solid fa-eye", do: { coin: free({ rumor: true }, 100), read: pick(["ins"], 14, { rumor: true }), laugh: free() } },
  crate: { icon: "fa-solid fa-box", do: { buy: free({ gear: true }, 2000), shake: pick(["inv", "prc"], 14, { gear: true, sale: 5 }), pass: free() } },
  lost: { icon: "fa-solid fa-child-reaching", do: { track: pick(["inv", "prc"], 12, { fund: "3d6", mood: 1 }), ask: pick(["per"], 13, { fund: "2d6" }), guard: free() } },
  mistaken: { icon: "fa-solid fa-user-secret", do: { talk: pick(["per", "dec"], 13, {}, { gp: "-2d6" }), stare: pick(["itm"], 13, { rumor: true }, { hp: "1d6" }), pay: free({}, 500) } },
  volo: { icon: "fa-solid fa-hat-wizard", do: { pose: pick(["prf", "per"], 11, { sale: 15 }), correct: pick(["his", "nat"], 13, { sale: 15, mood: 1 }), flee: free() } },
  heat: { icon: "fa-solid fa-temperature-high", sky: "dry", do: { tend: pick(["med", "sur"], 12, { gp: "2d6", mood: 1 }), carry: pick(["ath"], 12, { gp: "2d6" }), water: free({ mood: 1 }, 20) } },
  fruit: { icon: "fa-solid fa-lemon", do: { dodge: pick(["acr", "slt"], 12, { mood: 1 }, { hp: "1d4" }), throw: pick(["slt", "ath"], 13, { mood: 1, gp: "1d6" }), sell: pick(["per"], 12, { gp: "2d6" }) } }
});
export const EVENT_KEYS = Object.freeze(Object.keys(EVENTS));

/* ---------- antes de salir ---------- */
/** El mostrador del Bazar Rojo: `[cobre, cuánto de la reserva trae]`. El agua de las cisternas es gratis. */
export const STOCK = Object.freeze({ water: [0, 1], food: [50, 1], feed: [5, 10], repellent: [100, 20], incense: [10, 1], tinderbox: [50, 1], catchers: [100, 1], canoes: [5000, 1] });
export const STOCK_KEYS = Object.freeze(Object.keys(STOCK));
/** Días de agua que conviene llevar encima (el resto, de la lluvia) y gente por recolector y por canoa. */
export const WATER_DAYS = 3, PER_CATCHER = 4, PER_CANOE = 6;
export const TRIP_DAYS = Object.freeze({ min: 1, max: 30, usual: 7 });
