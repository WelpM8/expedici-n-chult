/** Lo que el guía y el campamento con nombre suman a las CD de refugio y de fuego (negativo = más fácil). */
import { loc } from "./constants.mjs";
import { guideNumber, guideNumberParts } from "./guides.mjs";
import { wallShelter } from "./guide-favors.mjs";
import { campNumber } from "./named-camps.mjs";

/** `kind`: "shelter" o "fire". */
export const placeBonus = (kind) => guideNumber(kind) + campNumber(kind) + (kind === "shelter" ? wallShelter() : 0);

/** De dónde sale, para enseñarlo: `["Techado −5", …]`. */
export function placeLabels() {
  const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`, out = [];
  for (const kind of ["shelter", "fire"]) {
    const what = loc(`DC.Base.${kind}`).toLowerCase();
    for (const p of guideNumberParts(kind)) out.push(`${p.label}: ${what} ${signed(p.value)}`);
    if (kind === "shelter" && wallShelter()) out.push(`${loc("Guides.musharib.FavorName")}: ${what} ${signed(wallShelter())}`);
    if (campNumber(kind)) out.push(`${loc(`Upgrade.${kind === "shelter" ? "roof" : "hearth"}.Name`)}: ${what} ${signed(campNumber(kind))}`);
  }
  return out;
}
