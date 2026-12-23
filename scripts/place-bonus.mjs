/** Lo que el guía y el campamento con nombre suman a las CD de refugio y de fuego (negativo = más fácil). */
import { loc } from "./constants.mjs";
import { currentGuide, guideNumber } from "./guides.mjs";
import { campNumber } from "./named-camps.mjs";

/** `kind`: "shelter" o "fire". */
export const placeBonus = (kind) => guideNumber(kind) + campNumber(kind);

/** De dónde sale, para enseñarlo: `["Techado −5", …]`. */
export function placeLabels() {
  const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`, out = [], g = currentGuide();
  for (const kind of ["shelter", "fire"]) {
    const what = loc(`DC.Base.${kind}`).toLowerCase();
    if (guideNumber(kind, g)) out.push(`${loc(`Guides.${g.key}.Name`)}: ${what} ${signed(guideNumber(kind, g))}`);
    if (campNumber(kind)) out.push(`${loc(`Upgrade.${kind === "shelter" ? "roof" : "hearth"}.Name`)}: ${what} ${signed(campNumber(kind))}`);
  }
  return out;
}
