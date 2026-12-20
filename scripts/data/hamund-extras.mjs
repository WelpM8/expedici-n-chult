/**
 * Dotes, conjuros y trasfondo completos de Hamund's Herbalism Handbook para el compendio de objetos.
 */
import { MODULE_ID } from "../constants.mjs";
import { expCard, expList, expSubhead } from "./item-card.mjs";

export function hamundExtraDocs() {
  return [
    // ── DOTES (2) ──
    {
      _id: "expHamFeatTinct1",
      name: "Maestría en tinturas",
      type: "feat",
      img: "icons/svg/regen.svg",
      ownership: { default: 2 },
      system: {
        type: { value: "feat" },
        description: {
          value: expCard({
            pills: [
              { text: "Dote", kind: "type", icon: "fa-solid fa-star" },
              { text: "Destilación -50 %", kind: "craft", icon: "fa-solid fa-flask" }
            ],
            lead: "Tincture Master · Especialista en destilación de tinturas",
            body: "<p>Has alcanzado tal maestría en el arte de destilar hierbas en tinturas que reduces a la mitad tanto el tiempo de trabajo como el coste en oro necesarios para elaborar una tintura.</p>",
            rule: "<strong>En el módulo:</strong> Reduce automáticamente el coste de destilación en la pestaña <em>Hamund</em> del Herbolario.",
            source: "Hamund's Herbalism Handbook · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "tinctureMaster" } }
    },
    {
      _id: "expHamFeatBount1",
      name: "Generosidad de la naturaleza",
      type: "feat",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        type: { value: "feat" },
        description: {
          value: expCard({
            pills: [
              { text: "Dote", kind: "type", icon: "fa-solid fa-star" },
              { text: "Forrajeo extra (nat. 20)", kind: "biome", icon: "fa-solid fa-leaf" }
            ],
            lead: "Nature's Bounty · Recolección afortunada",
            body: "<p>Tu sintonía con la naturaleza hace que encuentres más hierbas allá donde vayas, casi como si la propia naturaleza intentara ayudarte.</p>",
            rule: "<strong>Efecto:</strong> Cada vez que recolectes una hierba, tira <code>1d20</code>; con un resultado de <code>20</code>, obtienes una copia adicional de la hierba recién recolectada.",
            source: "Hamund's Herbalism Handbook · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "naturesBounty" } }
    },

    // ── CONJUROS (3) ──
    {
      _id: "expHamSplCornu01",
      name: "Cornucopia",
      type: "spell",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        level: 5,
        school: "trs",
        properties: ["vocal", "somatic", "material", "ritual"],
        materials: { value: "una bolsita de tierra fértil", consumed: false, cost: 0, supply: 0 },
        activation: { type: "minute", value: 10 },
        range: { units: "self" },
        duration: { value: "1", units: "hour" },
        description: {
          value: expCard({
            pills: [
              { text: "Conjuro · Nv. 5", kind: "type", icon: "fa-solid fa-wand-sparkles" },
              { text: "Transmutación", kind: "craft", icon: "fa-solid fa-sparkles" },
              { text: "Ritual · 1 h", kind: "uses", icon: "fa-solid fa-clock" }
            ],
            lead: "Bardo, Clérigo, Druida · V, S, M (una bolsita de tierra fértil)",
            body: [
              expSubhead("Datos de lanzamiento"),
              expList([
                "<strong>Tiempo de lanzamiento:</strong> 10 minutos.",
                "<strong>Alcance:</strong> Personal (vínculo hasta 30 pies).",
                "<strong>Duración:</strong> 1 hora."
              ]),
              "<p>Al lanzar este conjuro, designas hasta 4 criaturas voluntarias que puedas ver a 30 pies para compartir un vínculo mágico contigo. Mientras dure el conjuro, cada vez que uses una hierba sobre ti mismo, los efectos de esa hierba se duplican entre todas las criaturas que compartan el vínculo mágico contigo, siempre que se encuentren en el mismo plano de existencia.</p>"
            ].join(""),
            source: "Hamund's Herbalism Handbook · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "cornucopia" } }
    },
    {
      _id: "expHamSplHypod01",
      name: "Hipodérmica herbal de Hamund",
      type: "spell",
      img: "icons/svg/poison.svg",
      ownership: { default: 2 },
      system: {
        level: 2,
        school: "trs",
        properties: ["vocal", "somatic"],
        activation: { type: "bonus", value: 1 },
        range: { units: "self" },
        duration: { value: "10", units: "minute" },
        description: {
          value: expCard({
            pills: [
              { text: "Conjuro · Nv. 2", kind: "type", icon: "fa-solid fa-wand-sparkles" },
              { text: "Transmutación", kind: "craft", icon: "fa-solid fa-sparkles" },
              { text: "Acción adicional · 10 min", kind: "uses", icon: "fa-solid fa-clock" }
            ],
            lead: "Artífice, Brujo, Druida, Explorador, Hechicero, Mago · V, S",
            body: [
              expSubhead("Datos de lanzamiento"),
              expList([
                "<strong>Tiempo de lanzamiento:</strong> 1 acción adicional.",
                "<strong>Alcance:</strong> Personal.",
                "<strong>Duración:</strong> 10 minutos."
              ]),
              "<p>Al lanzar este conjuro, de tu brazo brota una aguja hueca que puede usarse como arma natural sutil para realizar ataques sin armas que infligen <code>1d4 + modificador de Destreza</code> de daño.</p>",
              "<p>Los impactos con esta aguja sirven para aplicar rápidamente un veneno o una hierba. Como acción adicional, puedes absorber un veneno o hierba de recubrimiento; la aguja actúa como si estuviera recubierta con ese compuesto.</p>"
            ].join(""),
            source: "Hamund's Herbalism Handbook · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "herbalHypodermic" } }
    },
    {
      _id: "expHamSplInfus01",
      name: "Infusión herbal",
      type: "spell",
      img: "icons/svg/regen.svg",
      ownership: { default: 2 },
      system: {
        level: 3,
        school: "trs",
        properties: ["somatic", "material"],
        materials: { value: "una hierba que el conjuro consume", consumed: true, cost: 0, supply: 0 },
        activation: { type: "action", value: 1 },
        range: { units: "self" },
        duration: { units: "spec" },
        description: {
          value: expCard({
            pills: [
              { text: "Conjuro · Nv. 3", kind: "type", icon: "fa-solid fa-wand-sparkles" },
              { text: "Transmutación", kind: "craft", icon: "fa-solid fa-sparkles" },
              { text: "1 acción · Variable", kind: "uses", icon: "fa-solid fa-clock" }
            ],
            lead: "Druida, Explorador, Hechicero, Mago · S, M (una hierba consumida)",
            body: "<p>Extraes y absorbes mágicamente la esencia de una hierba que sostienes en la mano, lo que te permite usarla al instante sin importar cuánto tiempo requiera normalmente su preparación o uso.</p>",
            rule: "<strong>Restricción:</strong> Solo puede utilizarse con hierbas que afecten a tu propio cuerpo.",
            source: "Hamund's Herbalism Handbook · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "herbalInfusion" } }
    },

    // ── TRASFONDO (1) ──
    {
      _id: "expHamBgHerbal01",
      name: "Herbolario (Hamund)",
      type: "background",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        description: {
          value: expCard({
            pills: [
              { text: "Trasfondo", kind: "type", icon: "fa-solid fa-scroll" },
              { text: "Naturaleza · Supervivencia", kind: "biome", icon: "fa-solid fa-leaf" },
              { text: "Útiles de herborista", kind: "craft", icon: "fa-solid fa-mortar-pestle" }
            ],
            lead: "Herbalist · Unido al mundo salvaje y a sus plantas medicinales",
            body: [
              "<p>Desde antes del descubrimiento de la agricultura, la sociedad ha dependido de los dones de la naturaleza y de los herbolarios que los recolectan y aprovechan para sanar enfermos, dar vigor a los débiles y obrar efectos mágicos.</p>",
              expSubhead("Competencias y equipo"),
              expList([
                "<strong>Habilidades:</strong> Naturaleza, Supervivencia.",
                "<strong>Herramientas:</strong> Útiles de herborista.",
                "<strong>Idiomas:</strong> Uno a tu elección.",
                "<strong>Equipo:</strong> Ropas de viajero, útiles de herborista, joya con una flor seca y bolsa con 10 po."
              ]),
              expSubhead("Características sugeridas"),
              expList([
                "<strong>Rasgo de personalidad (1d6):</strong> 1. Recojo cada flor bonita. 2. Reverencio a las plantas como amigas. 3. Regalo flores o saquitos aromáticos. 4. Puedo hablar horas de botánica. 5. Adorno todo con flores. 6. Me fascinan las plantas letales.",
                "<strong>Ideal (1d6):</strong> 1. Naturalismo (Cualquiera). 2. Sostenibilidad (Legal). 3. Ira (Malvado). 4. Descubrimiento (Neutral). 5. Conservación (Caótico). 6. Sanación (Bueno).",
                "<strong>Vínculo (1d6):</strong> 1. Investigar hierbas sobre el terreno. 2. Curar una enfermedad de mi aldea. 3. Hallar una planta legendaria. 4. Reunir oro para cultivar mi propia parcela. 5. Sembrar mi flor favorita por el mundo. 6. Devolver el favor al herbolario que me salvó.",
                "<strong>Defecto (1d6):</strong> 1. Siempre voy cubierto de tierra. 2. Valoro la vida vegetal sobre la animal. 3. Pido permiso a las plantas antes de cortarlas. 4. En secreto no me importa la sostenibilidad. 5. Me distraigo si veo una hierba rara. 6. Creo que toda crisis se resuelve con una planta."
              ])
            ].join(""),
            rule: "<strong>Rasgo — Recolección madura (Ripe Pickings):</strong> Cada vez que recolectes una hierba que tenga cargas aleatorias, esa hierba empieza siempre con el número máximo de cargas posible.",
            source: "Hamund's Herbalism Handbook · Expedición por Chult"
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "herbalistBg" } }
    }
  ];
}
