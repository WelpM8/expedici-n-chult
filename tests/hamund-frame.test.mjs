// 1.41.0: el Herbolario de Hamund con el marco nuevo (placa con el personaje, pestañas, cuerpo) sin perder ninguna
// acción, y sin textos en español metidos en el código (po, usos, CD, Adicción) cuando la mesa está en inglés.
import assert from "node:assert/strict";
import { actionsOf, user, members } from "./helpers/world.mjs";

const { HamundApp } = await import("../scripts/apps/hamund-app.mjs");
const { HAMUND_HERBS } = await import("../scripts/data/hamund-herbs.mjs");
const herb = HAMUND_HERBS[0];
members[0].items.push({ id: "h1", name: herb.name, flags: { "expedicion-chult": { hamundHerb: herb.id } }, system: { quantity: 2, uses: { max: 3, spent: 0 } } });
members[0].system.currency = { gp: 40 };
members[0].getFlag = (m, k) => (k === "hamundActive" ? { name: herb.name } : k === "hamundHerbsUsed" ? 1 : undefined);

const OLD = {"gm:forage":["forageRoll","pickRoll","switchTab"],"gm:use":["brewHerb","clearActive","switchTab","useHerb"],"gm:apothecary":["craftHm","giveHm","switchTab"],"gm:medica":["mpCraft","mpForageRoll","mpGiveIng","mpLearn","mpUnlock","switchTab"],"gm:shop":["buyHerb","switchTab"],"gm:catalog":["giveHerb","switchTab"],"pl:forage":["forageRoll","pickRoll","switchTab"],"pl:use":["brewHerb","clearActive","switchTab","useHerb"],"pl:apothecary":["craftHm","switchTab"],"pl:medica":["mpCraft","mpForageRoll","mpLearn","switchTab"],"pl:shop":["switchTab"],"pl:catalog":["switchTab"]};
// (las descripciones de las hierbas son datos y siguen en su idioma; aquí solo se mira lo que pone la ventana)
const SPANISH = [/\d po<\//, / · \d+ usos</, /, \d+ usos\)</, /<strong>Adicción/, /<\/strong> CD \d/, /\(CD \d+\)</];
for (const gm of [true, false]) {
  user.isGM = gm;
  for (const tab of ["forage", "use", "apothecary", "medica", "shop", "catalog"]) {
    const key = `${gm ? "gm" : "pl"}:${tab}`;
    if (!gm && tab === "shop") continue;
    const app = new HamundApp(); app.tab = tab; app.actorId = "a";
    const html = await app._renderHTML();
    assert.match(html, /class="xp-frame/, `${key}: marco`);
    assert.match(html, /class="xp-plaque/, `${key}: placa`);
    assert.match(html, new RegExp(`role="tab"[^>]*aria-selected="true"[^>]*data-tab="${tab}"|data-tab="${tab}"[^>]*aria-selected="true"`), `${key}: pestaña marcada`);
    const acts = actionsOf(html);
    for (const a of OLD[key]) assert.ok(acts.has(a), `${key}: falta «${a}»`);
    assert.match(html, /data-role="actor"/, `${key}: selector de personaje`);
    for (const re of SPANISH) assert.ok(!re.test(html), `${key}: texto en español ${re}`);
  }
}
console.log("hamund-frame OK");
