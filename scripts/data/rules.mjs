/**
 * Reglas por defecto (las del diseño aprobado) y el parche «Solo reglas oficiales».
 * Todo lo que no es de ToA ni de los libros va marcado en el journal como «(añadido, no oficial)».
 */
const z = (nav, forage, hunt, water, table) => ({ nav, forage, hunt, water, table });

export const DEFAULT_RULES = Object.freeze({
  /** CD por zona y la tabla de encuentros que usa. `toa:<terreno>` = la de ToA; `new:<clave>` = la nuestra. */
  zones: {
    coast: z(10, 10, 10, 15, "toa:coast"),
    lake: z(10, 10, 10, 10, "toa:lake"),
    river: z(15, 10, 10, 10, "toa:river"),
    grassland: z(15, 12, 12, 15, "toa:grassland"),
    hill: z(15, 12, 12, 15, "toa:hill"),
    coastalJungle: z(15, 10, 12, 12, "new:coastal"),
    jungle: z(17, 12, 13, 13, "new:jungle"),
    deepJungle: z(20, 15, 15, 15, "new:deep"),
    swamp: z(17, 12, 15, 12, "toa:swamp"),
    mountain: z(17, 15, 15, 15, "toa:mountain"),
    wasteland: z(15, 20, 18, 20, "toa:wasteland"),
    ruins: z(15, 15, 15, 15, "toa:ruins"),
    ocean: z(null, null, null, null, null)
  },
  /** Modificadores a la CD (negativo = más fácil). */
  mods: { slow: -5, fast: 5, fog: 2, cartographer: -2, rainWater: -5, heatWater: 5, scorchingForage: 2, clearNav: -2, heavyNav: 2, lightHunt: -2, fogHunt: 2,
    noGuideNav: 3, noGuideWater: 2, noGuideForage: 2 },
  weather: {
    sky: { clear: [1, 3], light: [4, 12], heavy: [13, 20] },
    storm: 25,
    temp: { humid: [1, 12], hot: [13, 18], scorching: [19, 20] },
    fog: { min: 17, zones: ["coastalJungle", "jungle", "deepJungle", "river", "swamp", "lake"] }
  },
  /** Galones de agua por personaje según la temperatura; libras de comida (Mediano). */
  water: { humid: 2, hot: 3, scorching: 4 },
  /** Galones de más por persona en la temporada seca. */
  seasonDryWater: 1,
  food: 1,
  /** Multiplicador de agua y comida por tamaño. */
  sizes: { tiny: 0.25, sm: 1, med: 1, lg: 4, huge: 16, grg: 64 },
  /** Los animales sin pienso comen comida normal, pero más (por cada libra de pienso que les falta). */
  feedSubstitute: 2,
  /** Recolector de lluvia (ToA p. 32): 2 galones por pulgada, hasta 8. Las pulgadas por día son añadido. */
  rain: { perInch: 2, max: 8, inches: { light: "1d2", heavy: "1d4+1" } },
  encounters: { target: 16, omu: 18, repeat: 18, antiSaturation: true },
  exploreCache: 18,
  hunterNoise: 1,
  /** Sin guía: lo que baja el d20 a partir del cual hay encuentro de día. */
  noGuideEncounter: 1,
  marchAssistMode: "total",
  saves: {
    dehydration: 15, dehydrationFast: 20, malnutrition: 10, heat: 10, leeches: 14, storm: 10,
    shivering: 13, mist: 15, boil: 12, explore: 15, smoke: 11,
    malaria: 14, dysentery: 13, bogRot: 12, fungal: 15, flyPox: 13, blinding: 14,
    bloodRot: 14, cackleFever: 15, boneAche: 13,
    greenRot: 14, dengue: 13, venomFever: 15, jungleScab: 12, riverBlind: 14, ashLung: 14, redSlough: 16, swampMadness: 15,
    yellowFever: 15, chikungunya: 12, sandflyUlcer: 13, sleepingSickness: 14, snailFever: 12, typhoid: 13, rabies: 13,
    tombPallor: 14, mazeDream: 13, serpentMolt: 14, orchidFever: 13, tyrantBlood: 14,
    preserve: 12, locustPlague: 13, dryWell: 14, secureCamp: 13
  },
  meatgrinder: { dc: 2, saves: 2, diseases: 2, target: 15, omu: 17, exploreCache: 17, huntBonus: "1d6", cacheBestOf: 2, cacheExtra: true },
  /** Reglas añadidas que el preajuste oficial apaga. */
  extras: {
    temperature: true, fog: true, hunting: true, fishing: true, findWater: true, explore: true,
    hunterNoise: true, cartographer: true, boilCheck: true, heatSave: true, herbs: true, stormForage: true,
    campInspiration: true, magicItems: true, navHelp: true, marchForage: true, marchAssist: true, marchAssistTires: true, enhanceAbility: true, expeditionPotions: true, travelSpells: true, freshFood: true, waterRoom: true, preserveFood: true, altGoodberry: true, campBrew: true, campBrewTier2: true, navPreview: true,
    diseaseMalaria: true, diseaseDysentery: true, diseaseBogRot: true, diseaseFungal: true, diseaseFlyPox: true, diseaseBlinding: true, diseaseBloodRot: true, diseaseCackleFever: true, diseaseBoneAche: true, diseaseGreenRot: true, diseaseDengue: true, diseaseVenomFever: true, diseaseJungleScab: true, diseaseRiverBlind: true, diseaseAshLung: true, diseaseRedSlough: true, diseaseSwampMadness: true,
    diseaseYellowFever: true, diseaseChikungunya: true, diseaseSandflyUlcer: true, diseaseSleepingSickness: true, diseaseSnailFever: true, diseaseTyphoid: true, diseaseRabies: true, diseaseTombPallor: true, diseaseMazeDream: true, diseaseSerpentMolt: true, diseaseOrchidFever: true, diseaseTyrantBlood: true, nurseSick: true,
    weatherEffects: true, aaWetPowder: true, hamundHerbs: true,
    seasons: true, mapScars: true, weatherEncounters: true, morale: true, noGuide: true, guideBond: true, namedCamps: true, temper: true, temperSoft: false
  }
});

const nav = (n) => ({ nav: n });
/** «Solo reglas oficiales»: orientación de ToA (10 costa y lago, 15 el resto), forrajeo de la Guía del DM y sin añadidos. */
export const OFFICIAL_PATCH = Object.freeze({
  zones: {
    coast: { ...nav(10), forage: 15 }, lake: { ...nav(10), forage: 15 }, river: { ...nav(15), forage: 15 },
    grassland: { ...nav(15), forage: 15 }, hill: { ...nav(15), forage: 15 },
    coastalJungle: { ...nav(15), forage: 10 }, jungle: { ...nav(15), forage: 10 }, deepJungle: { ...nav(15), forage: 10 },
    swamp: { ...nav(15), forage: 15 }, mountain: { ...nav(15), forage: 15 }, wasteland: { ...nav(15), forage: 15 },
    ruins: { ...nav(15), forage: 15 }
  },
  extras: Object.fromEntries(Object.keys(DEFAULT_RULES.extras).map(k => [k, false]))
});
