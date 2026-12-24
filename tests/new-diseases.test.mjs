/** 1.54.0: enfermedades nuevas. Cada una completa (fases, textos que dicen lo que hacen, remedio, CD, interruptor) y sus reglas propias. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { T, members, settings } from "./helpers/world.mjs";
import { dialogs, liven, messages, setDay } from "./helpers/live.mjs";

const imp = (f) => import(`../scripts/${f}.mjs`);
const Data = await imp("data/diseases"), { DEFAULT_RULES: rules } = await imp("data/rules"), { REMEDIES, remedyItemData } = await imp("data/remedies");
const D = await imp("diseases"), { needsFor } = await imp("supplies"), { saveSpec } = await imp("saves");
const MOD = "expedicion-chult", [ana, beto] = members;
members.forEach(liven);

// 1. Completas, en los dos idiomas, y el texto de cada fase nombra lo que esa fase añade.
const words = {
  es: { noHeal: /no recupera PG/i, thirst: /1 galón de agua más/i, blinded: /cegado/i, attackDis: /tiradas de ataque/i, speed: (n) => new RegExp(`velocidad −${Math.abs(n)} pies`, "i"), exh: /\+1 de cansancio/, fixed: /Fase fija/,
    ab: { str: "Fuerza", dex: "Destreza", con: "Constitución", int: "Inteligencia", wis: "Sabiduría", cha: "Carisma" }, check: /prueba|característica/i, save: /salvaci/i,
    sk: { prc: "Percepción", ins: "Perspicacia", ste: "Sigilo", ath: "Atletismo", slt: "Juego de Manos", inv: "Investigación", sur: "Supervivencia" } },
  en: { noHeal: /cannot regain HP/i, thirst: /1 more gallon/i, blinded: /blinded/i, attackDis: /attack rolls/i, speed: (n) => new RegExp(`speed −${Math.abs(n)} ft`, "i"), exh: /\+1 exhaustion/, fixed: /Fixed stage/,
    ab: { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" }, check: /check/i, save: /saving throw/i,
    sk: { prc: "Perception", ins: "Insight", ste: "Stealth", ath: "Athletics", slt: "Sleight of Hand", inv: "Investigation", sur: "Survival" } }
};
const NEW = ["yellowFever", "chikungunya", "sandflyUlcer", "sleepingSickness", "snailFever", "typhoid", "rabies", "tombPallor", "mazeDream", "serpentMolt", "orchidFever", "tyrantBlood"];
for (const l of ["es", "en"]) {
  const E = JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).EXP, w = words[l];
  for (const k of Data.JUNGLE_KEYS) {
    assert.ok(E.Save[k] && E.Save[`${k}Cure`] && E.Disease[k] && E.Remedy[k].Name && E.Remedy[k].Desc, `${l} ${k}`);
    assert.ok(rules.saves[k] && REMEDIES[k], k);
    const t = Data.JUNGLE_DISEASES[k].toggle;
    if (t) assert.ok(rules.extras[t] === true && E.Rules.Extra[t], `${k}: interruptor`);
  }
  for (const k of Object.keys(rules.saves)) assert.ok(Data.JUNGLE_DISEASES[k] ? E.Save[k] : E.Rules.Save[k], `${l}: nombre de la CD ${k}`);
  for (const k of NEW) Data.JUNGLE_DISEASES[k].stages.forEach((s, i) => {
    const text = E.Disease.Stages[k][i + 1], at = `${l} ${k} ${i + 1}: ${text}`;
    assert.equal(w.exh.test(text), !!s.exhaustion, at); assert.equal(w.fixed.test(text), !!s.fixed, at);
    for (const e of s.effects) {
      const [type, arg] = e.split(":");
      if (type === "speed") assert.match(text, w.speed(arg), at);
      else if (type === "skillDis") assert.ok(text.includes(w.sk[arg]), at);
      else if (type === "saveDis") assert.ok(w.save.test(text) && text.includes(w.ab[arg]), at);
      else if (type === "checkDis") assert.ok(w.check.test(text) && (!arg || text.includes(w.ab[arg])), at);
      else assert.match(text, w[type], at);
    }
  });
}
for (const k of NEW) { const x = remedyItemData(k); assert.ok(x.name && x.flags[MOD].remedy === k); }

// 2. La sed de la fiebre tifoidea y de la amarilla: un galón más, uno solo aunque tenga las dos.
setDay(20);
const water = (a) => needsFor(a, {}, rules).water, dry = water(ana);
await D.applyDisease(ana, "typhoid", { incubate: false }); assert.equal(water(ana), dry + 1);
await D.applyDisease(ana, "yellowFever", { incubate: false, stage: 2, exhaustion: false }); assert.equal(water(ana), dry + 1);

// 3. Quien pasa la fiebre amarilla no la vuelve a coger; la malaria, sí.
await D.cureDisease(ana, "yellowFever"); await D.cureDisease(ana, "typhoid");
assert.equal(water(ana), dry);
assert.deepEqual(D.exposureSaves("yellowFever", [ana, beto]).map(x => x.actorId), ["b"]);
assert.equal(D.exposureSaves("typhoid", [ana]).length, 1);
// Limpiar las enfermedades también borra eso.
await (await imp("tools")).clearAllDiseases();
assert.equal(D.exposureSaves("yellowFever", [ana]).length, 1);

// 4. La rabia: desde la fase 3 ya solo la quita la magia.
assert.equal(Data.nextStage("rabies", 2, { success: true, total: 20, dc: 13 }), 0);
assert.equal(Data.nextStage("rabies", 3, { success: true, total: 20, dc: 13 }), 3);

// 5. El mosquitero, contra todo lo que pica.
assert.equal(saveSpec("yellowFever", ana, { rules }).advantage, false);
await ana.createEmbeddedDocuments("Item", [{ name: "Mosquitero", type: "equipment", system: { quantity: 1, uses: { max: 8, spent: 0 } }, flags: {} }]);
for (const k of Data.MOSQUITO_FEVERS.map(f => f.key)) assert.equal(saveSpec(k, ana, { rules }).advantage, true, k);
ana.items.pop();

// 6. A qué expone cada encuentro: palabras enteras y plurales.
assert.deepEqual(Data.exposuresFor("Batiri goblins"), ["bloodRot", "redSlough"], "«bat» no está en «batiri»");
assert.ok(!Data.exposuresFor("Kamadans").includes("cackleFever"), "ni «mad» en «kamadan»");
assert.ok(Data.exposuresFor("Hombres lagarto").includes("snailFever")); assert.ok(Data.exposuresFor("Exploradores muertos").includes("typhoid"));
assert.ok(Data.exposuresFor("Zombis").includes("tombPallor")); assert.ok(Data.exposuresFor("Babuinos").includes("rabies"));
assert.deepEqual(Data.exposuresFor("Estatua de Ubtao"), ["mazeDream"]);

// 7. Con muchas posibles, el DJ elige en un cuadro; una vez por enfermedad.
const [button] = D.exposureButtons("Yuan-ti", rules);
assert.equal(button.action, "exp-expose-pick"); assert.equal(button.label, T["EXP.Disease.ExposePick"]);
const msg = { flags: {}, content: "<p>x</p>", async setFlag(m, k, v) { foundry.utils.setProperty(this.flags, `${m}.${k}`, v); }, async update() {} };
let seen = "";
dialogs.answer = (o) => { seen = o.content; return "serpentMolt"; };
messages.length = 0;
await D.pickExposure(msg, button.data.kinds.split(" "));
assert.ok(seen.includes(T["EXP.Save.serpentMolt"]) && seen.includes("DC 14"), seen);
assert.equal(msg.flags[MOD].exposed.serpentMolt, true); assert.equal(messages.length, 1);
await D.pickExposure(msg, button.data.kinds.split(" "));
assert.ok(!seen.includes(T["EXP.Save.serpentMolt"]), "la que ya se pidió no vuelve a salir");
settings.set("expedicion-chult.meatgrinder", false);
console.log("NEW_DISEASES_OK");
