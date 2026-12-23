/**
 * Ventana «Herbolario de Hamund»: forrajeo por bioma, recolección dirigida (Picking CD 25),
 * uso con toxicidad opcional, destilación de tinturas (Mona), mercader (Harry Holderhek) y catálogo A–Z.
 */
import { herbForageBonus } from "../weather-day.mjs";
import { MODULE_ID, loc } from "../constants.mjs";
import { card, postCard } from "../chat.mjs";
import { managedMessage, sharedHerbalism } from "../compat.mjs";
import { HAMUND_DESCRIPTIONS } from "../data/hamund-descriptions.mjs";
import {
  HAMUND_HERBS,
  HERBS_BY_ID,
  HERB_BIOMES,
  brewTincture,
  apothecaryDC,
  buyFromHarry,
  craftHerbalMedicine,
  forageMedicinalHerbs,
  hasApothecary,
  hasCodex,
  HERBAL_MEDICINE_ITEMS,
  HM_BY_ID,
  makePoultice,
  medicinalHerbsQty,
  giveWildHerbalMed,
  useHerbalMedicine,
  wildHerbalMedForage,
  clearActiveHerb,
  giveHamundHerb,
  identifyHamundHerb,
  harryPrice,
  herbStatus,
  herbsFromForage,
  tinctureCost,
  toxicityDC,
  useHamundHerb,
  zoneToHerbBiomes
} from "../hamund.mjs";
import {
  MP_BIOMES,
  MP_ING_BY_ID,
  MP_INGREDIENTS,
  MP_RECIPES,
  giveMpIngredient,
  mpCraftPotion,
  mpForageThresholds,
  mpLearnRecipe,
  mpMatchIngredients,
  mpNotebook,
  mpRollForage,
  zoneToMpBiomes
} from "../medica-plantarum.mjs";
import { getRules, getSetting, isHamundMeatgrinder, setSetting } from "../settings.mjs";
import { members } from "../toa.mjs";
import { currentZone } from "../zones.mjs";

import { xpChip, xpPlaque } from "../ui.mjs";
const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();


function iconBadgeHtml(kind = "herb") {
  const map = {
    herb: ["fa-seedling", "is-herb"],
    tincture: ["fa-flask", "is-tincture"],
    kit: ["fa-kit-medical", "is-kit"],
    codex: ["fa-book-medical", "is-codex"],
    hm: ["fa-mortar-pestle", "is-hm"]
  };
  const [icon, cls] = map[kind] ?? map.herb;
  return `<span class="exp-hamund-icon-badge ${cls}" aria-hidden="true"><i class="fa-solid ${icon}"></i></span>`;
}

function herbDetailsHtml(h) {
  const full = HAMUND_DESCRIPTIONS[h.id];
  if (!full) return `<div class="exp-hint">${esc(h.summary)}</div>`;
  return `
    <div class="exp-hint">${esc(h.summary)}</div>
    <details class="exp-hamund-more">
      <summary>${esc(loc("Hamund.ReadFull"))}</summary>
      <p>${esc(full.lore)}</p>
      <p><strong>${esc(loc("Hamund.EffectLabel"))}:</strong> ${esc(full.effect)}</p>
      ${full.note ? `<p><em>${esc(full.note)}</em></p>` : ""}
    </details>`;
}

export class HamundApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "expedicion-hamund",
    classes: ["expedicion", "exp-hamund-app", "xp-app"],
    tag: "section",
    window: { title: "EXP.Hamund.Title", icon: "fa-solid fa-seedling", resizable: true },
    position: { width: 760, height: 660 },
    actions: {
      switchTab: function (_ev, t) { this.tab = t.dataset.tab; this.render(); },
      forageRoll: async function () { await this._doForage(); },
      pickRoll: async function () { await this._doPick(); },
      useHerb: async function (_ev, t) { await this._doUse(t.dataset.itemId); },
      identifyHerb: async function (_ev, t) { const a = this._selectedActor(); if (a) { await identifyHamundHerb(a, t.dataset.itemId, { forceGM: t.dataset.gm === "1" }); this.render(); } },
      brewHerb: async function (_ev, t) { await this._doBrew(t.dataset.itemId, t.dataset.mona === "1"); },
      buyHerb: async function (_ev, t) { await this._doBuy(t.dataset.herbId); },
      giveHerb: async function (_ev, t) { await this._doGive(t.dataset.herbId); },
      clearActive: async function () { const a = this._selectedActor(); if (a) { await clearActiveHerb(a); this.render(); } },
      craftHm: async function (_ev, t) { await this._doCraftHm(t.dataset.hmId, { batch: t.dataset.batch === "1", useCodex: t.dataset.codex === "1" }); },
      useHm: async function (_ev, t) { await this._doUseHm(t.dataset.itemId); },
      giveHm: async function (_ev, t) { await this._doGiveHm(t.dataset.hmId); },
      poultice: async function () { await this._doPoultice(); },
      mpForageRoll: async function () { await this._doMpForage(); },
      mpCraft: async function (_ev, t) { await this._doMpCraft(t.dataset.recId); },
      mpLearn: async function (_ev, t) { await this._doMpLearn(t.dataset.recId, false); },
      mpUnlock: async function (_ev, t) { await this._doMpLearn(t.dataset.recId, true); },
      mpGiveIng: async function () { await this._doMpGiveIng(); }
    }
  };

  constructor(options = {}) {
    super(options);
    this.tab = "forage";
    this.actorId = null;
    this.biome = null;
    this.pickHerbId = null;
    this.search = "";
    this.filterBiome = "all";
    this.harryDiscount = false;
    this.useMedHerbs = false;
    this.mpBiome = zoneToMpBiomes(currentZone()?.id)[0] ?? "tropicalForest";
    this.mpSearch = "";
    this.mpFilter = "all";
    this.mpIngId = MP_INGREDIENTS[0]?.id ?? "";
  }

  get title() { return loc("Hamund.Title"); }

  _visibleActors() {
    const gm = !!game.user?.isGM;
    return members().filter(a => gm || a.isOwner);
  }

  _selectedActor() {
    const list = this._visibleActors();
    if (this.actorId && list.some(a => a.id === this.actorId)) return list.find(a => a.id === this.actorId);
    const owned = list.find(a => a.isOwner);
    const fallback = owned ?? list[0] ?? null;
    this.actorId = fallback?.id ?? null;
    return fallback;
  }

  _selectedBiome() {
    if (this.biome && HERB_BIOMES.includes(this.biome)) return this.biome;
    const z = currentZone()?.zone ?? "jungle";
    const mapped = zoneToHerbBiomes(z)[0] ?? "forest";
    this.biome = mapped;
    return mapped;
  }

  _filterHerbs() {
    const q = norm(this.search);
    return HAMUND_HERBS.filter(h => {
      if (this.filterBiome !== "all" && h.env !== this.filterBiome) return false;
      if (!q) return true;
      const full = HAMUND_DESCRIPTIONS[h.id];
      return norm(`${h.name} ${h.en} ${h.summary} ${full?.lore ?? ""} ${full?.effect ?? ""}`).includes(q);
    });
  }

  _catalogRowsHtml(filtered, gm) {
    return filtered.map(h => `
      <li class="exp-hamund-item">
        <div class="exp-hamund-head-row">
          ${iconBadgeHtml("herb")}
          <div>
            <strong>${esc(h.name)}</strong> <em>(${esc(h.en)})</em> · <small>${esc(loc(`Hamund.Biome.${h.env}`))} · ${esc(loc("HamundUI.Gp", { n: h.price }))}${h.prep ? ` · ${esc(loc("HamundUI.Prep"))}` : ""}</small>
            ${herbDetailsHtml(h)}
          </div>
        </div>
        ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="giveHerb" data-herb-id="${esc(h.id)}"><i class="fa-solid fa-plus"></i> ${esc(loc("Hamund.GiveBtn"))}</button>` : ""}
      </li>`).join("");
  }

  _shopRowsHtml(filtered) {
    return filtered.map(h => {
      const price = harryPrice(h.id, { discount: this.harryDiscount });
      return `
        <li class="exp-hamund-item">
          <div class="exp-hamund-head-row">
            ${iconBadgeHtml("herb")}
            <div>
              <strong>${esc(h.name)}</strong> <em>(${esc(h.en)})</em> · <small>${esc(loc(`Hamund.Biome.${h.env}`))}${h.prep ? " · Prep." : ""}</small>
              ${herbDetailsHtml(h)}
            </div>
          </div>
          <button type="button" class="exp-btn exp-mini" data-action="buyHerb" data-herb-id="${esc(h.id)}"><i class="fa-solid fa-coins"></i> ${esc(loc("HamundUI.Gp", { n: price }))}</button>
        </li>`;
    }).join("");
  }


  _mpRowsHtml(actor, gm) {
    const q = norm(this.mpSearch);
    const nb = mpNotebook(actor);
    const list = MP_RECIPES.filter(r => {
      if (this.mpFilter === "known" && !nb.knownSet.has(r.id)) return false;
      if (this.mpFilter === "standard" && !r.standard) return false;
      return !q || norm(`${r.name} ${r.en} ${r.effect}`).includes(q);
    });
    if (!list.length) return `<li class="exp-hint">${esc(loc("Hamund.EmptyCatalog"))}</li>`;
    return list.map(r => {
      const known = nb.knownSet.has(r.id);
      const match = actor ? mpMatchIngredients(actor, r.id) : { ok: false, missing: [] };
      const ingText = r.ingredients.map(req => {
        if (req.id) return `${MP_ING_BY_ID[req.id]?.name ?? req.id}${req.qty > 1 ? ` ×${req.qty}` : ""}`;
        return req.label ?? "Ingrediente";
      }).join(", ");
      const complex = r.rarity === "rare" || r.rarity === "veryRare" || r.rarity === "legendary";
      const missingTip = match.missing.length ? `${loc("Hamund.MP.Missing")}: ${match.missing.join(", ")}` : "";
      const dcText = r.saveDC ? ` (${loc("HamundUI.DC", { n: r.saveDC + (isHamundMeatgrinder() ? 2 : 0) })})` : "";
      return `<li class="exp-hamund-item">
        <div class="exp-hamund-head-row">
          ${iconBadgeHtml(r.id === "mpLuckyCat" || r.id === "mpPoison" ? "kit" : "tincture")}
          <div>
            <strong>${esc(r.name)}</strong> <span class="exp-tag">${esc(loc(`Hamund.Rarity.${r.rarity}`))}</span>${r.standard ? ` <span class="exp-tag">${esc(loc("Hamund.MP.Standard"))}</span>` : ""}${r.homebrew ? ` <span class="exp-tag">Homebrew</span>` : ""} <span class="exp-hint">(${r.copyHours} h)</span>
            <div class="exp-hint"><strong>${esc(loc("Hamund.MP.Ingredients"))}:</strong> ${esc(ingText)}</div>
            <div class="exp-hint">${esc(r.effect)}${esc(dcText)}</div>
          </div>
        </div>
        <div class="exp-hamund-actions">
          ${known
            ? `<button type="button" class="exp-btn exp-mini" data-action="mpCraft" data-rec-id="${esc(r.id)}" ${match.ok ? "" : `disabled title="${esc(missingTip)}"`}><i class="fa-solid fa-flask"></i> ${esc(loc("Hamund.MP.CraftBtn"))}</button>`
            : `<button type="button" class="exp-btn exp-mini" data-action="mpLearn" data-rec-id="${esc(r.id)}"><i class="fa-solid fa-book-open"></i> ${esc(complex ? loc("Hamund.MP.DecipherBtn", { pct: nb.decipherPct }) : loc("Hamund.MP.CopyBtn"))}</button>
               ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="mpUnlock" data-rec-id="${esc(r.id)}" title="${esc(loc("Hamund.MP.UnlockTip"))}"><i class="fa-solid fa-unlock"></i></button>` : ""}`}
        </div>
      </li>`;
    }).join("");
  }

  _hmRowsHtml(actor, gm) {
    const q = norm(this.search);
    const apoth = hasApothecary(actor);
    const codex = hasCodex(actor);
    const ownedMap = new Map();
    for (const i of actor?.items ?? []) {
      const k = i.flags?.[MODULE_ID]?.herbalMed;
      if (k && !ownedMap.has(k)) ownedMap.set(k, i);
    }
    return HERBAL_MEDICINE_ITEMS.filter(x => !q || norm(`${x.name} ${x.enName} ${x.summary} ${x.lore} ${x.effect} ${x.ingredient ?? ""}`).includes(q)).map(x => {
      const owned = ownedMap.get(x.id);
      const codexPrice = Math.round((x.price * 0.5) * 100) / 100;
      return `
      <li class="exp-hamund-item">
        <div class="exp-hamund-head-row">
          ${iconBadgeHtml(x.id === "hmAntidoteKit" ? "kit" : "hm")}
          <div>
            <strong>${esc(x.name)}</strong> <em>(${esc(x.enName)})</em> · <small>${esc(loc("HamundUI.Gp", { n: x.price }))}${x.uses > 1 ? ` · ${esc(loc("HamundUI.Uses", { n: x.uses }))}` : ""}</small>
            <div class="exp-hint">${esc(x.summary)}</div>
            <details class="exp-hamund-more">
              <summary>${esc(loc("Hamund.ReadFull"))}</summary>
              <p>${esc(x.lore)}</p>
              <p><strong>${esc(loc("Hamund.EffectLabel"))}:</strong> ${esc(x.effect)}</p>
              ${x.ingredient ? `<p><strong>${esc(loc("Hamund.IngredientLabel"))}:</strong> ${esc(x.ingredient)}</p>` : ""}
            </details>
          </div>
        </div>
        <div class="exp-hamund-actions">
          ${owned ? `<button type="button" class="exp-btn exp-mini" data-action="useHm" data-item-id="${esc(owned.id)}">${esc(loc("Hamund.UseBtn"))}</button>` : ""}
          <button type="button" class="exp-btn exp-mini" data-action="craftHm" data-hm-id="${esc(x.id)}"><i class="fa-solid fa-mortar-pestle"></i> ${this.useMedHerbs ? `${Math.max(1, Math.ceil(x.price / 5))} lb` : `${esc(loc("HamundUI.Gp", { n: x.price }))}`}</button>
          ${apoth ? `<button type="button" class="exp-btn exp-mini" data-action="craftHm" data-hm-id="${esc(x.id)}" data-batch="1" title="${esc(loc("Hamund.BatchHint"))}">×2</button>` : ""}
          ${codex && x.price <= 50 ? `<button type="button" class="exp-btn exp-mini" data-action="craftHm" data-hm-id="${esc(x.id)}" data-codex="1" title="${esc(loc("Hamund.CodexHint"))}">${esc(loc("HamundUI.Gp", { n: codexPrice }))}</button>` : ""}
          ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="giveHm" data-hm-id="${esc(x.id)}"><i class="fa-solid fa-plus"></i> ${esc(loc("Hamund.GiveBtn"))}</button>` : ""}
        </div>
      </li>`;
    }).join("");
  }

  async _renderHTML() {
    const actor = this._selectedActor();
    const biome = this._selectedBiome();
    const list = this._visibleActors();
    const actorOpts = list.map(a => `<option value="${esc(a.id)}"${a.id === actor?.id ? " selected" : ""}>${esc(a.name)}</option>`).join("");
    const biomeOpts = HERB_BIOMES.map(b => `<option value="${esc(b)}"${b === biome ? " selected" : ""}>${esc(loc(`Hamund.Biome.${b}`))}</option>`).join("");

    const gm = !!game.user?.isGM;
    if (!gm && this.tab === "shop") this.tab = "use";
    const TAB_ICONS = { forage: "fa-leaf", use: "fa-flask", apothecary: "fa-mortar-pestle", medica: "fa-book-medical", shop: "fa-store", catalog: "fa-book-open" };
    const tabs = ["forage", "use", "apothecary", "medica", ...(gm ? ["shop"] : []), "catalog"].map(t =>
      `<button type="button" class="xp-subtab${this.tab === t ? " is-active" : ""}" role="tab" aria-selected="${this.tab === t}" data-action="switchTab" data-tab="${t}"><i class="fa-solid ${TAB_ICONS[t]}" inert></i><span>${esc(loc(`Hamund.Tab.${t}`))}</span></button>`
    ).join("");

    let body = "";
    if (this.tab === "forage") {
      const biomeHerbs = HAMUND_HERBS.filter(h => h.env === biome);
      if (!this.pickHerbId || !biomeHerbs.some(h => h.id === this.pickHerbId)) this.pickHerbId = biomeHerbs[0]?.id ?? null;
      const pickOpts = biomeHerbs.map(h =>
        `<option value="${esc(h.id)}"${h.id === this.pickHerbId ? " selected" : ""}>${esc(h.name)} (${esc(h.en)}) — ${h.rarity === "rare" ? loc("Hamund.Rare") : loc("Hamund.Common")}</option>`
      ).join("");
      body = `
        <div class="exp-hamund-box">
          <div class="exp-hamund-row">
            <label>${esc(loc("Hamund.BiomeLabel"))} <select data-role="biome">${biomeOpts}</select></label>
            <button type="button" class="exp-btn" data-action="forageRoll"><i class="fa-solid fa-leaf"></i> ${esc(loc("Hamund.ForageButton"))}</button>
          </div>
          <p class="exp-hint">${esc(loc("Hamund.ForageHint"))}</p>
        </div>
        <div class="exp-hamund-box">
          <h4>${esc(loc("Hamund.PickTitle").replace("25", String(isHamundMeatgrinder() ? 27 : 25)))}</h4>
          <div class="exp-hamund-row">
            <select data-role="pickHerb">${pickOpts}</select>
            <button type="button" class="exp-btn" data-action="pickRoll"><i class="fa-solid fa-magnifying-glass"></i> ${esc(loc("Hamund.PickButton").replace("25", String(isHamundMeatgrinder() ? 27 : 25)))}</button>
          </div>
          <p class="exp-hint">${esc(loc("Hamund.PickHint"))}</p>
        </div>`;
    } else if (this.tab === "use") {
      const active = actor?.getFlag(MODULE_ID, "hamundActive");
      const used = Number(actor?.getFlag(MODULE_ID, "hamundHerbsUsed") ?? 0);
      const toxOn = !!getRules()?.extras?.hamundToxicity;
      const items = (actor?.items ?? []).filter(i => {
        const fl = i.flags?.[MODULE_ID] ?? {};
        if (fl.hamundHerb) return true;
        return i.system?.identified === false && (fl.herbalMed || fl.mpIngredient || fl.herbalMedExtra === "medicinalHerbs");
      });
      const rows = items.length
        ? items.map(i => {
          const f = i.flags[MODULE_ID];
          const spec = HERBS_BY_ID[f.hamundHerb];
          const isTinc = !!f.tincture;
          const cost = tinctureCost(f.hamundHerb, { actor });
          const monaCost = tinctureCost(f.hamundHerb, { actor, mona: true });
          const qty = Number(i.system?.quantity ?? 1);
          const usesLeft = Math.max(0, Number(i.system?.uses?.max ?? 1) - Number(i.system?.uses?.spent ?? 0));
          const isUnid = i.system?.identified === false;
          const displayName = isUnid && !gm ? (i.system?.unidentified?.name || loc("Hamund.UnknownHerb")) : i.name;
          const unidTag = isUnid ? ` <span class="exp-tag">${esc(loc("Hamund.UnidentifiedTag"))}</span>` : "";
          const isOtherHerb = !f.hamundHerb;
          const dcId = isOtherHerb ? (f.mpIngredient ? 13 : f.herbalMedExtra === "medicinalHerbs" ? 10 : 12) : (spec?.rarity === "rare" ? 15 : 12);
          return `<li class="exp-hamund-item">
            <div class="exp-hamund-head-row">
              ${iconBadgeHtml(isTinc ? "tincture" : "herb")}
              <div>
                <strong>${esc(displayName)}</strong>${unidTag} <small>(×${qty}${usesLeft > 1 ? `, ${esc(loc("HamundUI.Uses", { n: usesLeft }))}` : ""})</small>
                ${spec && (!isUnid || gm) ? herbDetailsHtml(spec) : (isOtherHerb && gm ? `<p class="exp-hint">${esc(i.name)} · ${esc(loc("Gear.DC", { n: dcId }))}</p>` : `<p class="exp-hint">${esc(loc("Hamund.UnidentifiedHint", { dc: dcId }))}</p>`)}
              </div>
            </div>
            <div class="exp-hamund-actions">
              ${isUnid
                ? `<button type="button" class="exp-btn exp-mini" data-action="identifyHerb" data-item-id="${esc(i.id)}" data-gm="0"><i class="fa-solid fa-magnifying-glass"></i> ${esc(loc("Hamund.IdentifyBtn"))}</button>${gm ? ` <button type="button" class="exp-btn exp-mini" data-action="identifyHerb" data-item-id="${esc(i.id)}" data-gm="1"><i class="fa-solid fa-eye"></i> ${esc(loc("Hamund.RevealBtn"))}</button>` : ""}`
                : `<button type="button" class="exp-btn exp-mini" data-action="useHerb" data-item-id="${esc(i.id)}">${esc(loc("Hamund.UseBtn"))}</button>
              ${!isTinc ? `<button type="button" class="exp-btn exp-mini" data-action="brewHerb" data-item-id="${esc(i.id)}" data-mona="0" title="${esc(loc("Hamund.BrewHint", { cost }))}">${esc(loc("Hamund.BrewBtn", { cost }))}</button>
              ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="brewHerb" data-item-id="${esc(i.id)}" data-mona="1" title="${esc(loc("Hamund.MonaHint", { cost: monaCost }))}">${esc(loc("Hamund.MonaBtn", { cost: monaCost }))}</button>` : ""}` : ""}`}
            </div>
          </li>`;
        }).join("")
        : `<p class="exp-hint">${esc(loc("Hamund.NoHerbs"))}</p>`;

      body = `
        <div class="exp-hamund-status">
          <span><strong>${esc(loc("Hamund.ActiveLabel"))}:</strong> ${active ? `${esc(active.name)} <button type="button" class="exp-btn exp-mini" data-action="clearActive">${esc(loc("Hamund.ClearActive"))}</button>` : esc(loc("Hamund.None"))}</span>
          <span><strong>${esc(loc("Hamund.GoldLabel"))}:</strong> ${esc(loc("HamundUI.Gp", { n: Number(actor?.system?.currency?.gp ?? 0) }))}</span>
          ${toxOn && active ? `<span><strong>${esc(loc("Hamund.NextToxDC"))}:</strong> ${esc(loc("HamundUI.DC", { n: toxicityDC(used + 1) }))}</span>` : ""}
          ${(() => { const ads = herbStatus(actor).addictions; return ads.length ? `<span><strong>${esc(loc("HamundUI.Addiction"))}:</strong> ${ads.map(a => esc(a.name)).join(", ")}</span>` : ""; })()}
        </div>
        <ul class="exp-hamund-list">${rows}</ul>`;
    } else if (this.tab === "apothecary") {
      const apoth = hasApothecary(actor);
      const codex = hasCodex(actor);
      const dc = apothecaryDC(actor);
      const medLbs = medicinalHerbsQty(actor);
      const gp = Number(actor?.system?.currency?.gp ?? 0);
      body = `
        <div class="exp-hamund-status">
          <span><strong>${esc(loc("Hamund.ApothLabel"))}:</strong> ${apoth ? esc(loc("Hamund.Yes")) : esc(loc("Hamund.No"))}</span>
          <span><strong>${esc(loc("Hamund.CodexLabel"))}:</strong> ${codex ? esc(loc("Hamund.Yes")) : esc(loc("Hamund.No"))}</span>
          <span><strong>${esc(loc("Hamund.ApothDCLabel"))}:</strong> ${dc ? esc(loc("HamundUI.DC", { n: dc })) : "—"}</span>
          <span><strong>${esc(loc("Hamund.MedHerbsLabel"))}:</strong> ${medLbs} lb (${esc(loc("HamundUI.Gp", { n: medLbs * 5 }))})</span>
          <span><strong>${esc(loc("Hamund.GoldLabel"))}:</strong> ${esc(loc("HamundUI.Gp", { n: gp }))}</span>
        </div>
        <div class="exp-hamund-box">
          <div class="exp-hamund-row">
            <label class="exp-hamund-check"><input type="checkbox" data-role="useMedHerbs"${this.useMedHerbs ? " checked" : ""}> ${esc(loc("Hamund.PayWithHerbs"))}</label>
            ${apoth && medLbs >= 1 ? `<button type="button" class="exp-btn exp-mini" data-action="poultice"><i class="fa-solid fa-kit-medical"></i> ${esc(loc("Hamund.PoulticeBtn"))}</button>` : ""}
          </div>
          <p class="exp-hint">${esc(loc("Hamund.ApothHint"))}</p>
        </div>
        <div class="exp-hamund-row">
          <input type="search" data-role="search" value="${esc(this.search)}" placeholder="${esc(loc("Hamund.SearchPlaceholder"))}">
        </div>
        <ul class="exp-hamund-list" data-role="hmList">${this._hmRowsHtml(actor, gm)}</ul>`;
    } else if (this.tab === "medica") {
      const nb = mpNotebook(actor);
      const th = mpForageThresholds();
      const mpBiomeOpts = MP_BIOMES.map(b => `<option value="${b}"${b === this.mpBiome ? " selected" : ""}>${esc(loc(`Hamund.MP.Biome.${b}`))}</option>`).join("");
      const ownedIngs = (actor?.items ?? []).filter(i => i.flags?.[MODULE_ID]?.mpIngredient);
      const ownedSummary = ownedIngs.length
        ? ownedIngs.map(i => `${i.name} ×${Number(i.system?.quantity ?? 1)}`).join(" · ")
        : loc("Hamund.MP.NoIngredients");
      const ingOpts = MP_INGREDIENTS.map(i => `<option value="${i.id}"${i.id === this.mpIngId ? " selected" : ""}>${esc(i.name)} (${esc(i.en)})</option>`).join("");
      body = `
        <div class="exp-hamund-box">
          <div class="exp-hamund-row">
            <label>${esc(loc("Hamund.BiomeLabel"))} <select data-role="mpBiome">${mpBiomeOpts}</select></label>
            <button type="button" class="exp-btn" data-action="mpForageRoll"><i class="fa-solid fa-seedling"></i> ${esc(loc("Hamund.MP.ForageBtn"))}</button>
          </div>
          <p class="exp-hint">${esc(loc("Hamund.MP.ForageHint", { c: th.common, u: th.uncommon, r: th.rare }))}</p>
        </div>
        <div class="exp-hamund-status">
          <span><strong>${esc(loc("Hamund.MP.Notebook"))}:</strong> ${nb.count}/${MP_RECIPES.length} · <strong>${esc(loc("Hamund.MP.DecipherChance"))}:</strong> ${nb.decipherPct}%</span>
          <span><strong>${esc(loc("Hamund.MP.Pouch"))}:</strong> ${esc(ownedSummary)}</span>
        </div>
        ${gm ? `<div class="exp-hamund-row"><select data-role="mpIngSelect">${ingOpts}</select><button type="button" class="exp-btn exp-mini" data-action="mpGiveIng"><i class="fa-solid fa-plus"></i> ${esc(loc("Hamund.GiveBtn"))}</button></div>` : ""}
        <div class="exp-hamund-row">
          <input type="search" data-role="mpSearch" value="${esc(this.mpSearch)}" placeholder="${esc(loc("Hamund.MP.SearchPlaceholder"))}">
          <select data-role="mpFilter">
            <option value="all"${this.mpFilter === "all" ? " selected" : ""}>${esc(loc("Hamund.MP.FilterAll"))}</option>
            <option value="known"${this.mpFilter === "known" ? " selected" : ""}>${esc(loc("Hamund.MP.FilterKnown"))}</option>
            <option value="standard"${this.mpFilter === "standard" ? " selected" : ""}>${esc(loc("Hamund.MP.Standard"))}</option>
          </select>
        </div>
        <ul class="exp-hamund-list" data-role="mpList">${this._mpRowsHtml(actor, gm)}</ul>`;
    } else if (this.tab === "shop") {
      const fBiomeOpts = `<option value="all">${esc(loc("Hamund.AllBiomes"))}</option>`
        + HERB_BIOMES.map(b => `<option value="${esc(b)}"${b === this.filterBiome ? " selected" : ""}>${esc(loc(`Hamund.Biome.${b}`))}</option>`).join("");
      const filtered = this._filterHerbs();
      const gp = Number(actor?.system?.currency?.gp ?? 0);
      body = `
        <div class="exp-hamund-box">
          <p class="exp-hint">${esc(loc("Hamund.ShopIntro"))} <strong>${esc(loc("HamundUI.Gp", { n: gp }))}</strong>.</p>
          <label class="exp-hamund-check"><input type="checkbox" data-role="harryDiscount"${this.harryDiscount ? " checked" : ""}> ${esc(loc("Hamund.ShopDiscount"))}</label>
        </div>
        <div class="exp-hamund-row">
          <input type="search" data-role="search" value="${esc(this.search)}" placeholder="${esc(loc("Hamund.SearchPlaceholder"))}">
          <select data-role="filterBiome">${fBiomeOpts}</select>
        </div>
        <ul class="exp-hamund-list" data-role="shopList">${this._shopRowsHtml(filtered)}</ul>`;
    } else {
      const fBiomeOpts = `<option value="all">${esc(loc("Hamund.AllBiomes"))}</option>`
        + HERB_BIOMES.map(b => `<option value="${esc(b)}"${b === this.filterBiome ? " selected" : ""}>${esc(loc(`Hamund.Biome.${b}`))}</option>`).join("");
      const filtered = this._filterHerbs();
      const gm = !!game.user?.isGM;
      body = `
        <div class="exp-hamund-row">
          <input type="search" data-role="search" value="${esc(this.search)}" placeholder="${esc(loc("Hamund.SearchPlaceholder"))}">
          <select data-role="filterBiome">${fBiomeOpts}</select>
        </div>
        <ul class="exp-hamund-list" data-role="catalogList">${this._catalogRowsHtml(filtered, gm)}</ul>`;
    }

    const mgOn = isHamundMeatgrinder();
    const mgTool = gm
      ? `<label class="exp-hamund-mg${mgOn ? " is-on" : ""}" data-tooltip="${esc(loc("Settings.hamundMeatgrinder.Hint"))}"><i class="fa-solid fa-skull" inert></i> <span>${esc(loc("Hamund.MeatgrinderLabel"))}</span> <select data-role="hamundMg">${["auto", "on", "off"].map(m => `<option value="${m}"${(getSetting("hamundMeatgrinder") ?? "auto") === m ? " selected" : ""}>${esc(loc(`Settings.hamundMeatgrinder.${m}`))}</option>`).join("")}</select></label>`
      : "";
    const plaque = xpPlaque({ title: loc("Hamund.Title"),
      sub: [`<label class="xp-inline exp-hamund-char"><span>${esc(loc("Hamund.Character"))}</span> <select data-role="actor">${actorOpts}</select></label>`],
      chips: !gm && mgOn ? xpChip({ icon: "fa-solid fa-skull", label: loc("Hamund.MeatgrinderOnBadge"), tone: "coral" }) : "",
      tools: mgTool });
    return `<div class="xp-frame exp-hamund">${plaque}<nav class="xp-subtabs" role="tablist" aria-label="${esc(loc("Hamund.Title"))}">${tabs}</nav>`
      + `<div class="xp-body exp-hamund-body">${body}</div></div>`;
  }

  _replaceHTML(result, content) {
    const scroller = () => content.querySelector(".xp-body") ?? content;
    const top = scroller().scrollTop;
    content.innerHTML = result;
    scroller().scrollTop = top;
    content.querySelector('[data-role="actor"]')?.addEventListener("change", e => { this.actorId = e.target.value; this.render(); });
    content.querySelector('[data-role="hamundMg"]')?.addEventListener("change", async e => { await setSetting("hamundMeatgrinder", e.target.value); this.render(); });
    content.querySelector('[data-role="biome"]')?.addEventListener("change", e => { this.biome = e.target.value; this.render(); });
    content.querySelector('[data-role="pickHerb"]')?.addEventListener("change", e => { this.pickHerbId = e.target.value; });
    content.querySelector('[data-role="filterBiome"]')?.addEventListener("change", e => { this.filterBiome = e.target.value; this.render(); });
    content.querySelector('[data-role="mpBiome"]')?.addEventListener("change", e => { this.mpBiome = e.target.value; });
    content.querySelector('[data-role="mpFilter"]')?.addEventListener("change", e => { this.mpFilter = e.target.value; this.render(); });
    content.querySelector('[data-role="mpIngSelect"]')?.addEventListener("change", e => { this.mpIngId = e.target.value; });
    content.querySelector('[data-role="mpSearch"]')?.addEventListener("input", e => {
      this.mpSearch = e.target.value;
      const ul = content.querySelector('[data-role="mpList"]');
      if (ul) ul.innerHTML = this._mpRowsHtml(this._selectedActor(), !!game.user?.isGM);
    });
    content.querySelector('[data-role="harryDiscount"]')?.addEventListener("change", e => { this.harryDiscount = e.target.checked; this.render(); });
    content.querySelector('[data-role="useMedHerbs"]')?.addEventListener("change", e => { this.useMedHerbs = e.target.checked; this.render(); });
    content.querySelector('[data-role="search"]')?.addEventListener("input", e => {
      this.search = e.target.value;
      const filtered = this._filterHerbs();
      const catUl = content.querySelector('[data-role="catalogList"]');
      if (catUl) catUl.innerHTML = this._catalogRowsHtml(filtered, !!game.user?.isGM);
      const shopUl = content.querySelector('[data-role="shopList"]');
      if (shopUl) shopUl.innerHTML = this._shopRowsHtml(filtered);
      const hmUl = content.querySelector('[data-role="hmList"]');
      if (hmUl) hmUl.innerHTML = this._hmRowsHtml(this._selectedActor(), !!game.user?.isGM);
    });
    requestAnimationFrame(() => { scroller().scrollTop = top; });
  }

  async _rollSurvival(actor) {
    if (!actor) return 0;
    if (actor.rollSkill) {
      const rolls = await actor.rollSkill({ skill: "sur" }, { configure: true });
      return rolls?.[0]?.total ?? 0;
    }
    const r = await new Roll("1d20").evaluate();
    return r.total;
  }

  async _doForage() {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const biome = this._selectedBiome();
    // Clima vivo: la humedad y las esporas facilitan el forrajeo; el calor extremo lo dificulta.
    const total = await this._rollSurvival(actor) + herbForageBonus();
    const found = herbsFromForage(total, biome);
    for (const h of found) await giveHamundHerb(actor, h.id, 1);
    const medLbs = total >= 16 ? await forageMedicinalHerbs(actor) : 0;
    const wildHm = wildHerbalMedForage(total, biome);
    if (wildHm) await giveWildHerbalMed(actor, wildHm.id, 1);
    const names = found.map(h => `<strong>${esc(h.name)}</strong> (${h.rarity === "rare" ? loc("Hamund.Rare") : loc("Hamund.Common")})`).join(", ");
    const msg = found.length
      ? loc("Hamund.ForageSuccess", { name: actor.name, total, herbs: names })
      : loc("Hamund.ForageFail", { name: actor.name, total });
    const medLine = (medLbs ? `<p class="exp-hint"><strong>${esc(loc("Hamund.MedHerbsLabel"))}:</strong> +${medLbs} lb</p>` : "") + (wildHm ? `<p class="exp-hint"><strong>${esc(wildHm.name)}:</strong> ${esc(wildHm.summary)}</p>` : "");
    const details = found.map(h => `<p class="exp-hint"><strong>${esc(h.name)}:</strong> ${esc(HAMUND_DESCRIPTIONS[h.id]?.effect ?? h.summary)}</p>`).join("") + medLine;
    await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: found.length ? "good" : "neutral", title: loc("Hamund.Title"), body: `<p>${msg}</p>${details}` }));
    this.render();
  }

  async _doPick() {
    const actor = this._selectedActor();
    const spec = HERBS_BY_ID[this.pickHerbId];
    if (!actor || !spec) return ui.notifications.warn(loc("Hamund.NoActor"));
    const total = await this._rollSurvival(actor);
    const pickDC = isHamundMeatgrinder() ? 27 : 25;
    const ok = total >= pickDC;
    if (ok) await giveHamundHerb(actor, spec.id, 1);
    const msg = ok
      ? loc("Hamund.PickSuccess", { name: actor.name, total, herb: esc(spec.name) })
      : loc("Hamund.PickFail", { name: actor.name, total, herb: esc(spec.name) });
    const details = ok ? `<p class="exp-hint">${esc(HAMUND_DESCRIPTIONS[spec.id]?.effect ?? spec.summary)}</p>` : "";
    await postCard(card({ icon: "fa-solid fa-magnifying-glass", kind: "hamund", tone: ok ? "good" : "warn", title: loc("Hamund.PickTitle"), body: `<p>${msg}</p>${details}` }));
    this.render();
  }

  async _doUse(itemId) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    const spec = HERBS_BY_ID[item.flags?.[MODULE_ID]?.hamundHerb];
    const res = await useHamundHerb(actor, item);
    if (res.poisoned) {
      ui.notifications.warn(loc("Hamund.ToxFail", { name: actor.name, herb: res.herb, total: res.saveTotal, dc: res.dc }));
      await postCard(card({ icon: "fa-solid fa-skull-crossbones", kind: "hamund", tone: "warn", title: loc("Hamund.Title"), body: `<p>${esc(loc("Hamund.ToxFail", { name: actor.name, herb: res.herb, total: res.saveTotal, dc: res.dc }))}</p>` }));
    } else if (res.ok) {
      ui.notifications.info(loc("Hamund.UseOk", { name: actor.name, herb: res.herb }));
      const eff = spec ? (HAMUND_DESCRIPTIONS[spec.id]?.effect ?? spec.summary) : "";
      await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: "good", title: res.herb, body: `<p><strong>${esc(actor.name)}</strong>: ${esc(eff)}</p>` }));
    }
    this.render();
  }

  async _doBrew(itemId, mona = false) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    const res = await brewTincture(actor, item, { mona });
    if (!res.ok) {
      if (res.reason === "noGold") ui.notifications.warn(loc("Hamund.NoGold", { cost: res.cost, gp: res.gp }));
      return;
    }
    ui.notifications.info(loc("Hamund.BrewOk", { name: res.name, cost: res.cost, days: res.days }));
    this.render();
  }

  async _doBuy(herbId) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await buyFromHarry(actor, herbId, { discount: this.harryDiscount });
    if (!res.ok) {
      if (res.reason === "noGold") ui.notifications.warn(loc("Hamund.NoGold", { cost: res.cost, gp: res.gp }));
      return;
    }
    ui.notifications.info(loc("Hamund.BuyOk", { name: actor.name, herb: res.herb, cost: res.cost }));
    this.render();
  }

  async _doGive(herbId) {
    const actor = this._selectedActor();
    const spec = HERBS_BY_ID[herbId];
    if (!actor || !spec) return;
    await giveHamundHerb(actor, spec.id, 1);
    ui.notifications.info(loc("Hamund.GiveOk", { name: actor.name, herb: spec.name }));
    this.render();
  }
  async _doCraftHm(hmId, { batch = false, useCodex = false } = {}) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await craftHerbalMedicine(actor, hmId, { batch, useCodex, useHerbs: this.useMedHerbs });
    if (!res.ok) {
      if (res.reason === "noGold") ui.notifications.warn(loc("Hamund.NoGold", { cost: res.cost, gp: res.gp }));
      if (res.reason === "noHerbs") ui.notifications.warn(loc("Hamund.NoMedHerbs", { need: res.lbsNeeded, have: res.haveLbs }));
      return;
    }
    ui.notifications.info(loc("Hamund.CraftHmOk", { name: res.name, qty: res.qty, cost: res.cost }));
    this.render();
  }

  async _doUseHm(itemId) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    const spec = HM_BY_ID[item.flags?.[MODULE_ID]?.herbalMed];
    const res = await useHerbalMedicine(actor, item);
    if (res.poisoned) {
      ui.notifications.warn(loc("Hamund.ToxFail", { name: actor.name, herb: res.herb, total: res.saveTotal, dc: res.dc }));
      await postCard(card({ icon: "fa-solid fa-skull-crossbones", kind: "hamund", tone: "warn", title: res.herb, body: `<p>${esc(loc("Hamund.ToxFail", { name: actor.name, herb: res.herb, total: res.saveTotal, dc: res.dc }))}</p>` }));
    } else if (res.ok) {
      ui.notifications.info(loc("Hamund.UseOk", { name: actor.name, herb: res.name }));
      const notes = [
        res.addicted ? `<p class="exp-hint"><strong>${esc(loc("HamundUI.Addiction"))}:</strong> ${esc(loc("HamundUI.AddictedCard", { name: actor.name }))}</p>` : "",
        res.hmPoisoned ? `<p class="exp-hint"><strong>${esc(loc("HamundUI.Poisoned"))}:</strong> ${esc(loc("HamundUI.PoisonedCard", { name: actor.name, dc: isHamundMeatgrinder() ? 17 : 15 }))}</p>` : ""
      ].filter(Boolean).join("");
      await postCard(card({ icon: "fa-solid fa-mortar-pestle", kind: "hamund", tone: (res.addicted || res.hmPoisoned) ? "warn" : "good", title: res.name, body: `<p><strong>${esc(actor.name)}</strong>: ${esc(spec?.effect ?? "")}</p>${notes}` }));
    }
    this.render();
  }

  async _doGiveHm(hmId) {
    const actor = this._selectedActor();
    const spec = HM_BY_ID[hmId];
    if (!actor || !spec) return;
    const { hmItemData } = await import("../data/herbal-medicine.mjs");
    const { apothecaryDC } = await import("../hamund.mjs");
    await actor.createEmbeddedDocuments("Item", [hmItemData(hmId, 1, { customDC: apothecaryDC(actor) })]);
    ui.notifications.info(loc("Hamund.GiveOk", { name: actor.name, herb: spec.name }));
    this.render();
  }


  async _doMpForage() {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    let total = null;
    if (actor.rollSkill) {
      const res = await actor.rollSkill({ skill: "nat" }, {}, managedMessage());
      const roll = Array.isArray(res) ? res[0] : res;
      total = roll?.total ?? null;
    }
    if (total === null) {
      const mod = actor.system?.skills?.nat?.total ?? 0;
      const r = await new Roll(`1d20 + ${mod}`).evaluate();
      total = r.total;
    }
    const found = mpRollForage(this.mpBiome, total, { actor });
    if (found) await giveMpIngredient(actor, found.id, 1);
    const msg = found
      ? loc("Hamund.MP.ForageOk", { name: actor.name, total, item: found.name })
      : loc("Hamund.MP.ForageFail", { name: actor.name, total });
    await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: found ? "good" : "warn", title: loc("Hamund.Tab.medica"), body: `<p>${esc(msg)}</p>` }));
    this.render();
  }

  async _doMpLearn(recipeId, gmForce = false) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await mpLearnRecipe(actor, recipeId, { gmForce });
    if (res.ok) {
      ui.notifications.info(loc("Hamund.MP.LearnOk", { name: actor.name, recipe: res.recipe.name }));
    } else if (res.reason === "decipherFailed") {
      ui.notifications.warn(loc("Hamund.MP.LearnFail", { rolled: res.rolled, target: res.target, recipe: res.recipe.name }));
    }
    this.render();
  }

  async _doMpCraft(recipeId) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await mpCraftPotion(actor, recipeId);
    if (!res.ok) {
      if (res.reason === "missingIngredients") ui.notifications.warn(`${loc("Hamund.MP.Missing")}: ${res.missing.join(", ")}`);
      return;
    }
    ui.notifications.info(loc("Hamund.MP.CraftOk", { name: actor.name, recipe: res.recipe.name }));
    await postCard(card({ icon: "fa-solid fa-flask", kind: "hamund", tone: "good", title: res.recipe.name, body: `<p><strong>${esc(actor.name)}</strong>: ${esc(res.recipe.effect)}</p>` }));
    this.render();
  }

  async _doMpGiveIng() {
    const actor = this._selectedActor();
    const spec = MP_ING_BY_ID[this.mpIngId];
    if (!actor || !spec) return;
    await giveMpIngredient(actor, spec.id, 1);
    ui.notifications.info(loc("Hamund.GiveOk", { name: actor.name, herb: spec.name }));
    this.render();
  }

  async _doPoultice() {
    const actor = this._selectedActor();
    if (!actor) return;
    const res = await makePoultice(actor);
    if (res.ok) {
      await postCard(card({ icon: "fa-solid fa-kit-medical", kind: "hamund", tone: "good", title: loc("Hamund.PoulticeBtn"), body: `<p>${esc(loc("Hamund.PoulticeOk", { name: actor.name, left: res.remaining }))}</p>` }));
    }
    this.render();
  }
}

let app = null;
export function openHerbalism(actorId = null) {
  // Con Armería y Botica Ampliadas activa, un solo herbolario: el suyo (más completo).
  const shared = sharedHerbalism();
  if (shared) return shared.openHerbalism(actorId);
  app ??= new HamundApp();
  if (actorId) app.actorId = actorId;
  return app.render({ force: true });
}
