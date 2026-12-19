// 1.38.5: los objetos de Amethyst Dragon de Expedición (comidas, clima, carreta) salían con la tarjeta vacía: expCard se
// llamaba con argumentos sueltos y espera un objeto.
import assert from "node:assert/strict";
import { AD_EXP_ITEMS, ad_expItemData } from "../scripts/data/amethyst-dragon-expedition.mjs";
const inner = (h) => String(h ?? "").replace(/^<div class="exp-item-desc">/, "").replace(/<\/div>$/, "").trim();
for (const e of AD_EXP_ITEMS) {
  const html = ad_expItemData(e, "expedicion-chult")?.system?.description?.value ?? "";
  assert.ok(inner(html).length > 40, `${e.id}: descripción vacía`);
  assert.ok(html.includes(e.desc.slice(0, 25)), `${e.id}: falta su texto`);
  assert.doesNotMatch(html, /\[object Object\]|undefined/, `${e.id}: texto roto`);
}
console.log(`ad-descriptions: OK (${AD_EXP_ITEMS.length})`);
