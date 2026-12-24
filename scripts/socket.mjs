/**
 * Canal del módulo: los jugadores piden al DM y el DM pide a un jugador. Con respuesta y tiempo de espera.
 */
import { MODULE_ID } from "./constants.mjs";

const CHANNEL = `module.${MODULE_ID}`;
const handlers = new Map();
const pending = new Map();

/** ¿Es este cliente quien escribe el mundo? */
export const isAuthority = () => !!game.user?.isGM && (game.users.activeGM ? game.users.activeGM === game.user || game.user.isActiveGM : true);

export function initSocket() { game.socket.on(CHANNEL, onMessage); }

/** Registra lo que hace este cliente al recibir una acción. */
export const register = (action, fn) => handlers.set(action, fn);

/** Aviso sin respuesta. `to`: "all", "gm" o el id de un usuario. */
export const emit = (action, payload = {}, to = "all") => game.socket.emit(CHANNEL, { action, payload, to, from: game.user.id });

function request(to, action, payload, timeout) {
  return new Promise((resolve, reject) => {
    const id = foundry.utils.randomID();
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(game.i18n.localize("EXP.Errors.timeout"))); }, timeout);
    pending.set(id, { resolve, reject, timer });
    game.socket.emit(CHANNEL, { action, payload, to, from: game.user.id, id });
  });
}

/** Pide algo al DM activo (o lo hace si este cliente es el DM). */
export function asGM(action, payload = {}, timeout = 10000) {
  if (isAuthority()) return Promise.resolve(handlers.get(action)?.(payload, game.user.id));
  if (!game.users.activeGM) return Promise.reject(new Error(game.i18n.localize("EXP.Errors.noGM")));
  return request("gm", action, payload, timeout);
}

/** Pide algo a un usuario concreto (o lo hace si es este cliente). */
export function asUser(userId, action, payload = {}, timeout = 60000) {
  if (userId === game.user.id) return Promise.resolve(handlers.get(action)?.(payload, game.user.id));
  return request(userId, action, payload, timeout);
}

async function onMessage(msg) {
  if (!msg) return;
  if (msg.reply) {
    if (msg.to !== game.user.id) return;
    const p = pending.get(msg.reply);
    if (!p) return;
    pending.delete(msg.reply); clearTimeout(p.timer);
    return msg.error ? p.reject(new Error(msg.error)) : p.resolve(msg.result);
  }
  if (msg.to === "gm" && !isAuthority()) return;
  if (msg.to && !["all", "gm"].includes(msg.to) && msg.to !== game.user.id) return;
  const fn = handlers.get(msg.action);
  if (!fn) return;
  try {
    const result = await fn(msg.payload, msg.from);
    if (msg.id) game.socket.emit(CHANNEL, { reply: msg.id, to: msg.from, result: result ?? null });
  } catch (err) {
    if (msg.id) game.socket.emit(CHANNEL, { reply: msg.id, to: msg.from, error: err.message });
    else console.error(`${MODULE_ID} |`, err);
  }
}
