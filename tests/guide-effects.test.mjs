// Cada mejora de cada guía (rangos, pegas y legados) cambia algo que se mide, y solo lo que dice.
import assert from "node:assert/strict";
import { members, setState, settings } from "./helpers/world.mjs";
import { dice, liven, messages, setDay } from "./helpers/live.mjs";
const imp=(f)=>import(`../scripts/${f}.mjs`);
const G=await imp("guides"),{daySigns}=await imp("guide-bond"),F=await imp("guide-favors"),Day=await imp("day"),P=await imp("guide-paths"),Gi=await imp("giants"),Camp=await imp("camp"),{computeDC}=await imp("dcs"),{DEFAULT_RULES:rules}=await imp("data/rules"),{placeBonus}=await imp("place-bonus"),{herbForageBonus}=await imp("weather-day"),{GUIDES}=await imp("data/guides"),Tarot=await imp("tarot"),{getState}=await imp("state"),{getJourney}=await imp("journey");
(await imp("trip-mods")).initTripMods(); members.forEach(liven); setDay(52); messages.length=0;
const zones=Object.keys(rules.zones), kinds=["nav","forage","hunt","water","explore"];
const J=(k,path,shared,loyalty,goals={})=>settings.set("expedicion-chult.journey",{bonds:{...(k?{[k]:{loyalty,goal:0,shared,path}}:{}),...goals},guide:k?{id:k,since:40,deal:true,fee:1}:null});
const probe=async()=>{const o = {}; for(const z of zones)for(const k of kinds){const d=computeDC(k,{zone:z,rules,weather:{sky:"light"}}); if(d)o[`dc.${k}.${z}`]=d.parts.reduce((n,p)=>n+p.value,0);}
 o.day=Day.nightOrDay("morning");o.night=Day.nightOrDay("night");o.dayU=Day.nightOrDay("morning","lesser");o.nightU=Day.nightOrDay("night","lesser");o.nightG=Day.nightOrDay("night","greater");
 o.watchDay=Day.weatherWatch({weather:{}},"morning")?.n??0;o.watchNight=Day.weatherWatch({weather:{}},"night")?.n??0;o.shelter=placeBonus("shelter");o.fire=placeBonus("fire");setState({phase:"camp",weather:{sky:"light"},camp:{choices:{},results:{}}});o.herb=herbForageBonus();const g=Camp.campGains();o.supplyFood=g.food;o.supplyWater=g.water;
 for(const a of members){a.system.attributes.hp.temp=0;a.system.attributes.exhaustion=2;} for(let d=41;d<=52;d++){setDay(d);await P.guideMorning({}, {rested:true});} setDay(52);o.dawnHP=members[0].system.attributes.hp.temp;o.rests=members.filter(a=>["character","npc"].includes(a.type)).reduce((n,a)=>n+2-a.system.attributes.exhaustion,0);
 await P.syncAura();o.aura=members[0].effects.filter(e=>e.flags["expedicion-chult"]?.guideAura).flatMap(e=>e.changes.map(c=>c.key+"="+c.value)).sort().join(" ");
 const c=G.currentGuide(); for(const f of ["cheer","tidy","stride","reading"]){let n=0;for(let d=41;d<=100;d++)if(G.guideTurn(f,d))n++;o["turn."+f]=n;} for(const f of ["keepFood","nurse","noMosquitoes","cache","coin","stash"])o[f]=G.guideNumber(f); o.bargain=G.guideBargain("smith").pct;o.tarot=Tarot.tarotLevel();o.favorRest=c?F.favorRest(c):0;o.trail=c?Gi.dailyTrail():0;return o;};
const change=(a,b)=>Object.keys(b).filter(k=>a[k]!==b[k]);
await J(null); const nobody=await probe(); let n=0;
const check=(def,moved,where)=>{ n++; assert.ok(moved.length,`${where}: no hace nada`);
  for(const p of def.dc??[]) for(const k of p.kinds) for(const z of zones) if(nobody[`dc.${k}.${z}`]!=null) assert.equal(moved.includes(`dc.${k}.${z}`),!p.zones||p.zones.includes(z),`${where}: ${k} ${z}`);
  assert.equal(moved.some(k=>k.startsWith("dc.")),!!def.dc,`${where}: CD`);
  for(const f of ["shelter","fire","herb","supplyFood","supplyWater","watchDay","watchNight","dawnHP","keepFood","nurse","noMosquitoes","cache","coin","stash","bargain","tarot","favorRest","trail"]) assert.equal(moved.includes(f),!!def[f],`${where}: ${f}`);
  for(const f of ["cheer","tidy","stride","reading"]) assert.equal(moved.includes("turn."+f),!!def[f],`${where}: ${f}`);
  assert.equal(moved.includes("rests"),!!def.restEvery,`${where}: descanso`); assert.equal(moved.includes("aura"),!!(def.init||def.speed||def.hone||def.adv),`${where}: hoja`);
  assert.equal(moved.includes("day"),!!def.day,`${where}: día`); assert.equal(moved.includes("night"),!!def.night,`${where}: noche`); assert.equal(moved.includes("dayU"),!!(def.day||def.undead),`${where}: muertos`); };
for(const [k,g] of Object.entries(GUIDES)){ await J(k,null,0,10); const base=await probe();
  if(Object.keys(g.flaw).length){ await J(k,null,0,6); check(g.flaw,change(base,await probe()).filter(f=>!["favorRest","trail"].includes(f)),`${k}, pega`); }
  for(const x of Object.keys(g.paths)){ let prev=base; for(const [i,s] of [3,8,15].entries()){ await J(k,x,s,10); const now=await probe(); check(g.paths[x][i],change(prev,now),`${k}, ${x} ${i+1}`); prev=now; } }
  await J(null,null,0,0,{[k]:{loyalty:10,goal:3,shared:15}}); check(g.legacy,change(nobody,await probe()),`${k}, legado`); }
assert.equal(n,111);
// La carta de hoy vale en la hoja aunque despidan a Trece; al día siguiente, no.
await J(null,null,0,0,{trece:{loyalty:6,goal:0,shared:15,path:"tarot",card:{day:52,ids:["major-7"]}}}); setDay(52); await P.syncAura(); const aura=()=>members[0].effects.filter(e=>e.flags["expedicion-chult"]?.guideAura).length;
assert.equal(aura(),1); setDay(53); await P.syncAura(); assert.equal(aura(),0);
// La historia de Faroul y Gondolo sube la moral de cada uno.
const {dayReasons}=await imp("morale"),{DAY_UP}=await imp("data/temper"),{temperFacts}=await imp("temper");
await J("faroul",null,0,6); setState({phase:"travel",inPlace:false,stopped:null,hexes:{allowed:2,moved:0}}); dice.queue.push(3); await F.useFavor();
const why=dayReasons(getState(),{pending:getJourney().morale.pending}); assert.ok(why.some(r=>DAY_UP.includes(r)),String(why)); assert.ok(temperFacts(getState(),why).has("tales")); assert.ok(daySigns(getState(),{reasons:why}).has("tales"),"y a él le gusta");
console.log("GUIDE_EFFECTS_OK");
