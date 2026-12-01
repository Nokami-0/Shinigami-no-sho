import {APTITUDE_DETAILS} from "./rule-details.mjs";
import {coreAptitudes} from "./core-aptitudes.mjs";
import {effectCatalog, learnedReleaseArmor} from "./lineage-effects.mjs";
import {humanLineage} from "./human-lineages.mjs";
import {arrancarReleases, HOLLOW_FORM_BONUSES, SECOND_STAGE_BONUSES} from "./arrancar.mjs";
import {LINEAGE_SHEETS} from "./lineages.mjs";
import {HOLLOW_STAGES, HOLLOW_ADAPTATIONS, HOLLOW_MASTERIES, HOLLOW_SIZES, hollowProgress} from "./hollow.mjs";
import {ATTRIBUTES, COMBAT, EXPERTISE, LINEAGES, ACTIONS, derive, vitalityState, checkResult,
  applyLethalDamage, attackDamage, PASSIVE_STATS, passiveBonuses, incomingDamage, advancement, opposedDefense, releaseForm, powerPointCost, purchaseIssue, isZanpakuto, supportsItemProfiles, itemReleaseProfile} from "./rules.mjs";

const ID = "shinigami-no-sho";
const ROOT = `systems/${ID}`;
const RELEASES = {shikai: "Shikai", bankai: "Bankai", resurreccion: "Resurrección", segunda: "Segunda Etapa", fullbring: "Fullbring", vollstandig: "Vollständig", custom: "Custom form"};
const WEAPON_TYPES = {"": "Choose weapon type", light: "Light", medium: "Medium",
  long: "Long", heavy: "Heavy", ranged: "Ranged"};

const FULLBRING_TYPES = ["Weaponry", "Space-Time", "Reality", "Reconstruction"];
const RELEASE_FIELDS = {vitality: "Maximum Vitality modifier", reiatsu: "Maximum Reiatsu modifier",
  initiative: "Initiative modifier", hardness: "Body Hardness"};
const INITIATIVE_FORMULA = "1d8 + @initiative";
const ACTOR_TABS = {
  main: "Main", combat: "Combat", aptitudes: "Aptitudes", powers: "Powers",
  techniques: "Techniques", lineage: "Lineage", inventory: "Inventory",
  databook: "Databook", settings: "Settings"
};
const ITEM_TAB = {
  equipment: "inventory", power: "powers", technique: "techniques",
  aptitude: "aptitudes", condition: "combat", lineage: "lineage"
};
const ROUND_ACTIONS = {standard: "Standard", move: "Move", partial: "Partial"};
const {NumberField, StringField, SchemaField, BooleanField} = foundry.data.fields;
const {ActorSheetV2, ItemSheetV2} = foundry.applications.sheets;
const {HandlebarsApplicationMixin, DialogV2} = foundry.applications.api;
const {DocumentSheetConfig} = foundry.applications.apps;

const SHEET_FIELDS = {
  profile: {
    raceSize: "Race and size", alignment: "Alignment", background: "Background",
    characterClass: "Class", archetype: "Archetype", factionRenown: "Faction and renown",
    rankTitle: "Rank title", subFaction: "Sub-faction", pronouns: "Pronouns",
    age: "Age", height: "Height", weight: "Weight"
  },
  armament: {
    name: "Armament name", type: "Armament type", releaseCommand: "Release command",
    details: "Armament details"
  },
  biography: {
    backgroundFeature: "Background feature", personality: "Personality traits",
    ideals: "Ideals", bonds: "Bonds", flaws: "Flaws", appearance: "Physical appearance",
    backstory: "Character backstory", inventoryNotes: "Inventory notes", features: "Features and traits",
    proficiencies: "Proficiencies"
  }
};

function usesReleaseEffectPicker(item, system) {
  if (item.type !== "power") return false;
  if (system.lineage === "Fullbringer" && /^(soul manifestation|manifestation of the soul|fullbring)$/i.test(item.name.trim())) return true;
  if (system.lineage === "Arrancar" && /^resurrecci[oó]n(?:$|\s|:)/i.test(item.name.trim())) return true;
  return isZanpakuto(item) && ["Shinigami", "Custom", "Arrancar"].includes(system.lineage);
}

function actorReleaseForms(actor) {
  return LINEAGE_SHEETS[actor.system.lineage]?.forms ??
    (itemReleaseProfile(actor.items, "custom") ? ["custom"] : []);
}

function textFields(fields) {
  return new SchemaField(Object.fromEntries(Object.keys(fields).map(key =>
    [key, new StringField({initial: ""})])));
}

function sheetFields(system, group) {
  return Object.entries(SHEET_FIELDS[group]).map(([key, label]) => ({
    label, path: `system.${group}.${key}`, value: system[group][key],
    multiline: group === "biography" || key === "details"
  }));
}

function integer(initial = 0, options = {}) {
  return new NumberField({required: true, nullable: false, integer: true, initial, ...options});
}

function fieldSet(keys, initial, options = {}) {
  return new SchemaField(Object.fromEntries(Object.keys(keys).map(key => [key, integer(initial, options)])));
}

function resource() {
  // A null current value lets a new actor start at their calculated maximum.
  return new SchemaField({
    value: new NumberField({required: true, nullable: true, integer: true, initial: null}),
    max: integer(0, {min: 0})
  });
}

function releaseSchema(extra = {}) {
  return new SchemaField({
    ...extra,
    name: new StringField({initial: "", blank: true}),
    command: new StringField({initial: "", blank: true}),
    effects: new StringField({initial: "", blank: true}),
    texture: new StringField({initial: "", blank: true}),
    width: integer(0, {min: 0}), height: integer(0, {min: 0}),
    attributes: fieldSet(ATTRIBUTES, 0),
    ...Object.fromEntries(Object.keys(RELEASE_FIELDS).map(key =>
      [key, integer(0, key === "hardness" ? {min: 0} : {})]))
  });
}

class CharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      campaignLevel: integer(4, {min: 1}),
      lineage: new StringField({initial: "Custom", choices: LINEAGES}),
      lineageNotes: new SchemaField(Object.fromEntries(Object.entries(LINEAGE_SHEETS).map(([lineage, sheet]) =>
        [lineage, textFields(Object.fromEntries(sheet.fields.map((label, index) => [`field${index}`, label])))]))),
      notes: new StringField({initial: ""}),
      profile: textFields(SHEET_FIELDS.profile),
      armament: textFields(SHEET_FIELDS.armament),
      biography: textFields(SHEET_FIELDS.biography),
      attributes: fieldSet(ATTRIBUTES, 0, {min: 0}),
      combatBase: fieldSet(COMBAT, 3, {min: 0}),
      expertiseRanks: fieldSet(EXPERTISE, 0, {min: 0}),
      vitality: resource(), reiatsu: resource(),
      vitalityBonus: integer(), reiatsuBonus: integer(), initiativeBonus: integer(),
      powerBudgetAdjustment: integer(),
      hollow: new SchemaField({
        enabled: new BooleanField({initial: false}),
        stage: new StringField({initial: "base", choices: Object.keys(HOLLOW_STAGES)}),
        origin: new StringField({initial: "", blank: true}),
        adaptation: new StringField({initial: "", blank: true}),
        mastery: new StringField({initial: "", blank: true}),
        feedings: integer(0, {min: 0, max: 3}),
        hunger: integer(0, {min: 0}),
        attempted: new BooleanField({initial: false}),
        mindless: new BooleanField({initial: false}),
        fedThisScene: new BooleanField({initial: false}),
        adaptationUsed: new BooleanField({initial: false}),
        masteryUsed: new BooleanField({initial: false})
      }),
      creatureSize: new SchemaField({
        strength: integer(), vigor: integer(), stealth: integer(),
        movement: integer(), reach: integer(1, {min: 0})
      }),
      baseHardness: integer(0, {min: 0}),
      releases: new SchemaField(Object.fromEntries(Object.keys(RELEASES).map(form => [form, releaseSchema()]))),
      humanLineage: new SchemaField({
        vector: new StringField({initial: "", blank: true}),
        type: new StringField({initial: "Weaponry", choices: FULLBRING_TYPES}),
        completed: new BooleanField({initial: false}),
        focus: new StringField({initial: "", blank: true}),
        awakened: new BooleanField({initial: false}),
        schrift: new StringField({initial: "", blank: true})
      }),
      customFormActive: new BooleanField({initial: false}),
      fullbringActive: new BooleanField({initial: false}),
      vollstandigActive: new BooleanField({initial: false}),
      arrancarRelease: new SchemaField({
        power: new StringField({initial: "", blank: true}),
        type: new StringField({initial: "Body", choices: ["Body", "Kidō", "Elemental"]}),
        hollowForm: new BooleanField({initial: false}),
        secondStage: new BooleanField({initial: false}),
        firstBonus: new StringField({initial: "", blank: true, choices: ["", ...Object.keys(HOLLOW_FORM_BONUSES)]}),
        secondBonus: new StringField({initial: "", blank: true, choices: ["", ...Object.keys(HOLLOW_FORM_BONUSES)]}),
        stageBonus: new StringField({initial: "", blank: true, choices: ["", ...Object.keys(SECOND_STAGE_BONUSES)]})
      }),
      segundaActive: new BooleanField({initial: false}),
      resurreccionActive: new BooleanField({initial: false}),
      shikaiActive: new BooleanField({initial: false}),
      bankaiActive: new BooleanField({initial: false}),
      absorptionSpent: integer(0, {min: 0}),
      bleedingStacks: integer(0, {min: 0}),
      stabilized: new BooleanField({initial: false}),
      spentActions: new SchemaField(Object.fromEntries(Object.keys(ROUND_ACTIONS).map(key =>
        [key, new BooleanField({initial: false})])))
    };
  }

  prepareDerivedData() {
    const items = this.parent?.items ?? [];
    const activeForm = releaseForm(this);
    const profile = itemReleaseProfile(items, activeForm) ?? this.releases[activeForm];
    const passive = passiveBonuses(items, this.bankaiActive, activeForm);
    const learnedArmor = learnedReleaseArmor(this, items, activeForm);
    const hollow = hollowProgress(this);
    if (hollow?.adaptationLabel && hollow.adaptation === "reflexes") {
      passive.read += 1;
      passive.initiative += 1;
    }
    if (hollow?.adaptationLabel && hollow.adaptation === "hide") passive.hardness = Math.max(1, passive.hardness);
    const stats = derive(this, passive, profile);
    this.effectiveAttributes = stats.attributes;
    this.bodyHardness = Math.max(this.baseHardness, passive.hardness, profile?.hardness ?? 0, learnedArmor.hardness);
    this.absorptionMax = Math.max(passive.bankaiAbsorption, learnedArmor.absorption);
    this.absorption = Math.max(0, this.absorptionMax - this.absorptionSpent);
    this.vitality.max = stats.vitalityMax;
    this.reiatsu.max = stats.reiatsuMax;
    this.vitality.value = Math.min(this.vitality.value ?? this.vitality.max, this.vitality.max);
    this.reiatsu.value = Math.max(0, Math.min(this.reiatsu.value ?? this.reiatsu.max, this.reiatsu.max));
    this.combat = stats.combat;
    this.expertise = stats.expertise;
    this.initiative = stats.initiative;
  }
}

class EntryData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new StringField({initial: ""}), source: new StringField({initial: ""}),
      prerequisites: new StringField({initial: ""}),
      action: new StringField({initial: "", blank: true, choices: ACTIONS}),
      range: new StringField({initial: ""}), duration: new StringField({initial: ""}),
      level: integer(0, {min: 0}), cost: new NumberField({integer: true, min: 0, nullable: true, initial: null}),
      purchaseAdjustment: integer(),
      zanpakuto: new SchemaField({
        effectType: new StringField({initial: "", blank: true, choices: ["", "Body", "Kidō", "Elemental", "Sensory", "Poison", "Unique"]}),
        weaponType: new StringField({initial: "", blank: true, choices: Object.keys(WEAPON_TYPES)}),
        useProfiles: new BooleanField({initial: false}),
        forms: new SchemaField(Object.fromEntries(Object.keys(RELEASES).map(form => [form, releaseSchema({
          weaponDamage: new NumberField({integer: true, min: 0, nullable: true, initial: null}),
          ...Object.fromEntries(Object.keys(COMBAT).map(key => [key, integer()]))
        })])))
      }),
      effectReleases: new StringField({initial: "", blank: true}),
      learnedEffects: new StringField({initial: "", blank: true}),
      inheritedEffects: new StringField({initial: "", blank: true}),
      aptitudeFunding: new StringField({initial: "", blank: true, choices: ["", "free", "paid", "granted"]}),
      quantity: integer(1, {min: 0}), equipped: new BooleanField({initial: false}),
      hollowNatural: new BooleanField({initial: false}),
      weapon: new BooleanField({initial: false}),
      weaponDamage: integer(0, {min: 0}),
      critical: integer(15, {min: 4, max: 15}),
      armor: new BooleanField({initial: false}),
      destroyed: new BooleanField({initial: false}),
      passive: new SchemaField({
        enabled: new BooleanField({initial: false}),
        powerId: new StringField({initial: "", blank: true}),
        release: new StringField({initial: "", blank: true, choices: ["", "sealed", ...Object.keys(RELEASES)]}),
        requiresBankai: new BooleanField({initial: false}),
        minimumLevel: integer(0, {min: 0}),
        absorptionLevel: integer(6, {min: 0}),
        absorptionPerLevel: integer(0, {min: 0}),
        ...Object.fromEntries(Object.keys(PASSIVE_STATS).map(key =>
          [key, integer(0, key === "hardness" ? {min: 0} : {})]))
      })
    };
  }
}

class ShinigamiActor extends foundry.documents.Actor {
  getRollData() {
    return {...super.getRollData(), initiative: this.system.initiative};
  }

  async changeVitality(amount) {
    const current = this.system.vitality.value;
    const next = amount < 0 ? applyLethalDamage(current, -amount) : Math.min(this.system.vitality.max, current + amount);
    await this.update({"system.vitality.value": next, ...(amount < 0 || next >= -10 ? {"system.stabilized": false} : {})});
  }
}

function dialog(title, content) {
  return DialogV2.input({window: {title}, content, ok: {label: "Confirm"}, rejectClose: false});
}

function checkedInteger(value) {
  if (value == null || String(value).trim() === "") return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

async function announce(actor, message, title) {
  const body = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  body.append(heading, document.createElement("br"), document.createTextNode(message));
  return foundry.documents.ChatMessage.create({
    speaker: foundry.documents.ChatMessage.getSpeaker({actor}),
    content: body.outerHTML
  });
}

async function rollCheck(actor, label, accuracy, {opposed = false} = {}) {
  const fields = await dialog(label, `<label>Modifier <input name="modifier" type="number" step="1" value="0"></label>
    ${opposed ? `<label>Attacker’s raw 2d8 (optional) <input name="attackDice" type="number" min="2" max="16"></label>
    <label>Attacker’s final accuracy <input name="attackAccuracy" type="number" value="0"></label>
    <label>Attacker’s critical threshold <input name="critical" type="number" min="4" max="15" value="15"></label>` : '<label>Difficulty (optional) <input name="difficulty" type="number" step="1"></label>'}`);
  if (!fields) return;
  const modifier = checkedInteger(fields.modifier);
  const difficulty = opposed ? null : checkedInteger(fields.difficulty);
  if (modifier == null) return;
  const totalAccuracy = accuracy + modifier;
  const attackDice = opposed ? checkedInteger(fields.attackDice) : null;
  const attackAccuracy = checkedInteger(fields.attackAccuracy);
  const critical = checkedInteger(fields.critical);
  if (attackDice != null) {
    if (attackDice < 2 || attackDice > 16 || attackAccuracy == null || critical == null || critical < 4 || critical > 15) return;
    if (attackDice >= critical || attackDice <= 3) {
      await announce(actor, opposedDefense({attackDice, critical}), label);
      return;
    }
  }
  const roll = await new foundry.dice.Roll("2d8 + @accuracy", {accuracy: totalAccuracy}).evaluate();
  const dice = roll.dice[0].total;
  const result = attackDice == null ? checkResult(dice, totalAccuracy, difficulty)
    : opposedDefense({attackDice, attackAccuracy, defenseDice: dice, defenseAccuracy: totalAccuracy, critical});
  const target = opposed ? " · Opposed defense" : difficulty == null ? "" : ` vs. difficulty ${difficulty}`;
  const escape = document.createElement("span");
  escape.textContent = `${label}${target}${result ? ` · ${result}` : ""}`;
  await roll.toMessage({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), flavor: escape.innerHTML});
}

const ITEM_TYPES = {
  power: "Power", technique: "Technique", aptitude: "Aptitude",
  equipment: "Equipment", condition: "Condition", lineage: "Lineage"
};

class ShinigamiActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: [ID, "sns-actor"],
    position: {width: 790, height: 760},
    form: {submitOnChange: true, closeOnSubmit: false},
    window: {resizable: true},
    actions: {
      actorTab: ShinigamiActorSheet.actorTab,
      importEditableActor: ShinigamiActorSheet.importEditableActor,
      roll: ShinigamiActorSheet.roll,
      defend: ShinigamiActorSheet.defend,
      advancePower: ShinigamiActorSheet.advancePower,
      hollow: ShinigamiActorSheet.hollow,
      lineageRule: ShinigamiActorSheet.lineageRule,
      lineageEntry: ShinigamiActorSheet.lineageEntry,
      lineageEffect: ShinigamiActorSheet.lineageEffect,
      formEffect: ShinigamiActorSheet.formEffect,
      attack: ShinigamiActorSheet.attack,
      roundAction: ShinigamiActorSheet.roundAction,
      editItem: ShinigamiActorSheet.editItem,
      addItem: ShinigamiActorSheet.addItem,
      browseItems: ShinigamiActorSheet.browseItems,
      deleteItem: ShinigamiActorSheet.deleteItem,
      equip: ShinigamiActorSheet.equip,
      useItem: ShinigamiActorSheet.useItem,
      vitality: ShinigamiActorSheet.vitality,
      receiveAttack: ShinigamiActorSheet.receiveAttack,
      transform: ShinigamiActorSheet.transform,
      rest: ShinigamiActorSheet.rest,
      stabilize: ShinigamiActorSheet.stabilize,
      bleed: ShinigamiActorSheet.bleed,
      bleeding: ShinigamiActorSheet.bleeding
    }
  };

  static PARTS = {main: {template: `${ROOT}/templates/actor.hbs`, scrollable: [".sns-scroll"]}};

  activeActorTab = null;

  get canEditActor() {
    return this.isEditable && (!this.document.system.hollow?.mindless || Boolean(globalThis.game?.user?.isGM));
  }

  _prepareSubmitData(event, form, formData, updateData) {
    const data = super._prepareSubmitData(event, form, formData, updateData);
    const changed = event?.target?.name;
    if (event?.type !== "change" || !changed) return data;
    // Do not persist unrelated derived resource values on a stat edit.
    const value = Object.hasOwn(data, changed) ? data[changed] : foundry.utils.getProperty(data, changed);
    return value === undefined ? {} : {[changed]: value};
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const system = actor.system;
    const lineage = LINEAGE_SHEETS[system.lineage] ?? LINEAGE_SHEETS.Custom;
    const lineageKey = Object.hasOwn(LINEAGE_SHEETS, system.lineage) ? system.lineage : "Custom";
    const activeForm = releaseForm(system);
    const arrancar = arrancarReleases(system, actor.items);
    const humanArts = humanLineage(system, actor.items);
    const forms = actorReleaseForms(actor);
    const activeTab = this.activeActorTab ?? "main";
    const progress = advancement(system, actor.items);
    progress.powerRemaining = progress.powerTotal - progress.powerSpent;
    if (humanArts) {
      for (const entry of humanArts.entries) {
        entry.buyPower = entry.type === "power";
        entry.aptitude = entry.type === "aptitude";
        entry.canBuy = progress.powerRemaining >= (entry.aptitude ? 2 : 1) &&
          (!entry.buyPower || progress.powerLimit >= 1);
        entry.canUseFreeSlot = progress.freeAptitudes < 3;
      }
    }
    const groups = Object.entries(ITEM_TYPES).map(([type, label]) => ({
      type, label, items: actor.items.filter(item => item.type === type).sort((a,b) => a.name.localeCompare(b.name))
        .map(item => ({id: item.id, name: item.name, img: item.img, ...item.system.toObject(),
          pointCost: powerPointCost(item), power: type === "power", equipment: type === "equipment", canAttack: (type === "equipment" && item.system.weapon && item.system.equipped) || (type === "power" && Boolean(item.system.zanpakuto?.weaponType)), usable: ["power","technique"].includes(type) && !item.system.passive?.enabled &&
            !usesReleaseEffectPicker(item, system)}))
    }));
    const tabs = Object.entries(ACTOR_TABS).map(([id, label]) => {
      const active = id === activeTab;
      const title = id === "lineage" ? lineage.title : id === "powers" ? lineage.powers : label;
      return {id, label: title, active, groups: groups.filter(group => ITEM_TAB[group.type] === id)};
    });
    return {...context, actor, system, editable: this.canEditActor, tabs, progress,
      hollow: hollowProgress(system),
      manageHollow: Boolean(globalThis.game?.user?.isGM && this.canEditActor),
      canImportEditableActor: Boolean(globalThis.game?.user?.isGM && actor.pack),
      state: vitalityState(system.vitality.value),
      dying: system.vitality.value >= -20 && system.vitality.value <= -11,
      dodge: 9 + system.combat.dodge,
      lineage,
      arrancar, humanArts, lineageEffects: effectCatalog(system, actor.items), fullbringTypes: FULLBRING_TYPES,
      lineageRules: (lineage.rules ?? []).map(([label, reference]) => ({label, reference})),
      lineageFields: lineage.fields.map((label, index) => ({
        label, path: `system.lineageNotes.${lineageKey}.field${index}`,
        value: system.lineageNotes[lineageKey][`field${index}`]
      })),
      showRelease: forms.length > 0 || activeForm !== "sealed",
      releaseLabel: (itemReleaseProfile(actor.items, activeForm) ?? system.releases[activeForm])?.name || RELEASES[activeForm] || "Sealed",
      releases: forms.map(id => ({
        label: RELEASES[id],
        canRelease: id === activeForm || (humanArts
          ? (id === "fullbring" ? humanArts.fullbringReady : humanArts.vollstandigReady)
          : !arrancar || (id === "resurreccion"
          ? arrancar.eligible && arrancar.hollowReady && activeForm !== "segunda"
          : arrancar.secondReady && activeForm === "resurreccion" && system.reiatsu.value >= 1)),
        id, itemManaged: Boolean(itemReleaseProfile(actor.items, id)), config: system.releases[id],
        modifiers: Object.entries(ATTRIBUTES).map(([key, label]) => ({
          label, path: `system.releases.${id}.attributes.${key}`,
          value: system.releases[id].attributes[key]
        })).concat(Object.entries(RELEASE_FIELDS).map(([key, label]) => ({
          label, path: `system.releases.${id}.${key}`, value: system.releases[id][key]
        })))
      })),
      roundActions: Object.entries(ROUND_ACTIONS).map(([key, label]) => ({key, label, spent: system.spentActions[key]})),
      lineages: Object.fromEntries(LINEAGES.map(label => [label, label])),
      sheetSections: [
        {label: "Character profile", fields: sheetFields(system, "profile")},
        {label: "Armament and release", fields: sheetFields(system, "armament")},
        {label: "Biography and traits", fields: sheetFields(system, "biography")}
      ],
      attributes: Object.entries(ATTRIBUTES).map(([key,label]) => ({key,label,value:system.attributes[key], effective:system.effectiveAttributes[key], modified:system.attributes[key] !== system.effectiveAttributes[key]})),
      combat: Object.entries(COMBAT).map(([key,[label]]) => ({key,label,base:system.combatBase[key],value:system.combat[key]})),
      expertise: Object.entries(EXPERTISE).map(([key,[label]]) => ({key,label,rank:system.expertiseRanks[key],value:system.expertise[key]}))
    };
  }

  static async formEffect(_event, target) {
    if (!this.canEditActor || this.pendingFormEffect) return;
    const actor = this.document;
    const item = actor.items.get(target.dataset.power);
    if (!item) return;
    const key = target.dataset.effect;
    const index = key?.startsWith("recorded-") ? checkedInteger(key.slice(9)) : null;
    const selection = () => {
      const group = effectCatalog(actor.system, actor.items).find(candidate => candidate.id === item.id);
      if (!group) return null;
      const row = index == null ? group.rows.find(candidate => candidate.id === key && candidate.learned)
        : group.recorded[index];
      return row?.release ? {group, row} : null;
    };
    const initial = selection();
    if (!initial) return;
    this.pendingFormEffect = true;
    try {
      const {row} = initial;
      if (target.dataset.mode === "assign") {
        const scopes = row.release.choices;
        const options = scopes.map(([id, label]) =>
          `<option value="${id}" ${row.release.scope === id ? "selected" : ""}>${label}</option>`).join("");
        const fields = await dialog("Assign release effect",
          `<label>Technique name <input name="name" placeholder="Use the effect name"></label>
          <label>Available in <select name="scope">${options}</select></label>
          <label>Effect mode <select name="kind"><option value="active">Active</option>
          <option value="passive" ${row.release.passive ? "selected" : ""}>Passive</option></select></label>`);
        const current = selection();
        if (!fields || !current || current.row.name !== row.name || !this.canEditActor ||
            !current.row.release.choices.some(([id]) => id === fields.scope)) return;
        const previousName = current.row.release.displayName !== current.row.name ? current.row.release.displayName : "";
        const config = {scope: fields.scope, name: fields.name?.trim() || previousName,
          passive: fields.kind === "passive"};
        if (index == null) {
          await item.update({"system.effectReleases": JSON.stringify({...current.group.configuration, [key]: config})});
        } else {
          const entries = current.group.extra.map((entry, position) => position === index ? {...entry, release: config} : entry);
          await item.update({"system.inheritedEffects": JSON.stringify(entries)});
        }
      } else if (target.dataset.mode === "use") {
        if (!row.release.active || row.release.passive) return ui.notifications.warn("This effect is unavailable in the current form.");
        const costFields = await dialog(row.release.displayName,
          `<label>Reiatsu cost <input name="cost" type="number" min="0" step="1" value="${row.min}" required></label>`);
        const cost = checkedInteger(costFields?.cost);
        const current = selection();
        if (cost == null || cost < 0 || !current?.row.release.active || current.row.release.passive ||
            current.row.name !== row.name || !this.canEditActor) return;
        if (this.pendingSpend) return;
        this.pendingSpend = true;
        try {
          if (cost > actor.system.reiatsu.value) return ui.notifications.warn("Insufficient Reiatsu.");
          if (cost) await actor.update({"system.reiatsu.value": actor.system.reiatsu.value - cost});
          await announce(actor, `Reiatsu spent ${cost} · ${current.row.name}${current.row.details ? ` · ${current.row.details}` : ""}`, current.row.release.displayName);
        } finally {
          this.pendingSpend = false;
        }
      }
    } finally {
      this.pendingFormEffect = false;
    }
  }

  static async lineageEffect(_event, target) {
    if (!this.canEditActor || this.pendingLineageEffect) return;
    const actor = this.document;
    const item = actor.items.get(target.dataset.power);
    if (!item) return;
    const getCatalog = () => effectCatalog(actor.system, actor.items).find(group => group.id === item.id);
    const group = getCatalog();
    if (!group) return;
    this.pendingLineageEffect = true;
    try {
      const mode = target.dataset.mode;
      if (mode === "remove-record") {
        const index = checkedInteger(target.dataset.effect);
        await item.update({"system.inheritedEffects": JSON.stringify(group.extra.filter((_, i) => i !== index))});
        return;
      }
      if (mode === "remove") {
        const selected = group.selected.filter(id => id !== target.dataset.effect);
        await item.update({"system.learnedEffects": selected.join(",")});
        return;
      }
      let name, min, effect;
      if (mode === "record" && group.allowInherited) {
        const fields = await dialog("Record a permitted inherited effect",
          '<label>Effect name <input name="name" required></label><label>Minimum effect level <input name="level" type="number" min="1" step="1" required></label><label>Other rulebook prerequisites <select name="verified" required><option value="">Confirm eligibility</option><option value="met">Actor meets all prerequisites</option></select></label>');
        name = fields?.name?.trim();
        min = checkedInteger(fields?.level);
        if (!name || min == null || min < 1 || fields.verified !== "met") return;
      } else if (mode === "choose") {
        effect = target.closest(".sns-lineage-picker")?.querySelector("select")?.value;
        if (!effect) return;
      } else {
        return;
      }
      const getSelection = () => {
        const current = getCatalog();
        if (!current) return null;
        if (effect) return current.rows.find(entry => entry.id === effect)?.canLearn ? current : null;
        const key = name.toLowerCase();
        if (!current.allowInherited || !current.hasOpenSlot(min) ||
            current.extra.some(row => row.name.toLowerCase() === key) ||
            current.rows.some(row => row.name.toLowerCase() === key)) return null;
        return current;
      };
      if (!getSelection()) return ui.notifications.warn("Check the effect's prerequisites and available slots. Use the picker for listed effects.");
      if (!await DialogV2.confirm({window: {title: "Learn effect"},
        content: "<p>Learn this effect in an open slot?</p>", rejectClose: false})) return;
      const updated = getSelection();
      if (!updated || !this.canEditActor) return ui.notifications.warn("The actor no longer qualifies for this effect.");
      const changes = effect
        ? {"system.learnedEffects": [...updated.selected, effect].join(",")}
        : {"system.inheritedEffects": JSON.stringify([...updated.extra, {name, min}])};
      await item.update(changes);
    } finally {
      this.pendingLineageEffect = false;
    }
  }

  static async lineageEntry(_event, target) {
    if (!this.canEditActor || this.pendingLineageEntry) return;
    const actor = this.document;
    const entry = humanLineage(actor.system, actor.items)?.entries.find(option => option.id === target.dataset.entry);
    if (!entry?.eligible || entry.owned) return;
    this.pendingLineageEntry = true;
    try {
      const {type, name, description, page, action = "", cost = null, requires = ""} = entry;
      const aptitudeFunding = type === "aptitude" ? target.dataset.funding : "";
      if (type === "aptitude" && !["free", "paid"].includes(aptitudeFunding)) return;
      await actor.createEmbeddedDocuments("Item", [{type, name, system: {
        description, source: `Core pp. ${page}`, prerequisites: requires, action, cost,
        level: type === "power" ? 1 : 0, aptitudeFunding
      }}]);
    } finally {
      this.pendingLineageEntry = false;
    }
  }

  static async lineageRule(_event, target) {
    const item = await fromUuid(`Compendium.${ID}.${target.dataset.reference}`);
    if (!item?.sheet) return ui.notifications.warn("This compendium entry is unavailable.");
    await item.sheet.render({force: true});
  }

  static async importEditableActor() {
    const actor = this.document;
    if (!game.user.isGM || !actor.pack || this.importingActor) return;
    const pack = game.packs.get(actor.pack);
    if (!pack) return ui.notifications.warn("Actor compendium is unavailable.");
    this.importingActor = true;
    try {
      const imported = await game.actors.importFromCompendium(pack, actor.id);
      await imported?.sheet?.render({force: true});
    } finally {
      this.importingActor = false;
    }
  }

  static actorTab(_event, target) {
    const tab = target.dataset.tab;
    if (!Object.hasOwn(ACTOR_TABS, tab)) return;
    this.activeActorTab = tab;
    const shell = target.closest(".sns-actor-shell");
    for (const button of shell.querySelectorAll(".sns-navigation [data-action=actorTab]")) {
      if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
    for (const panel of shell.querySelectorAll("[data-sheet-panel]")) {
      panel.hidden = panel.dataset.sheetPanel !== tab;
    }
    shell.scrollTop = Math.min(shell.scrollTop, shell.querySelector(".sns-navigation").offsetTop);
  }

  static async roll(_event, target) {
    if (!this.document.isOwner || (this.document.system.hollow?.mindless && !globalThis.game?.user?.isGM)) return;
    const {group, key} = target.dataset;
    const labels = group === "attributes" ? ATTRIBUTES : group === "combat" ? COMBAT : EXPERTISE;
    const label = labels[key];
    if (label) await rollCheck(this.document, Array.isArray(label) ? label[0] : label, this.document.system[group === "attributes" ? "effectiveAttributes" : group][key]);
  }

  static async defend(_event, target) {
    const actor = this.document;
    if (!actor.isOwner || (actor.system.hollow?.mindless && !globalThis.game?.user?.isGM)) return;
    const {combat} = actor.system;
    switch (target.dataset.defense) {
      case "block":
        await rollCheck(actor, "Block", combat.melee, {opposed: true});
        break;
      case "dodge":
        await announce(actor, `Attack difficulty ${9 + combat.dodge}`, "Dodge");
        break;
      case "anticipate":
        await rollCheck(actor, "Anticipate", combat.read, {opposed: true});
        break;
    }
  }

  static async advancePower(_event, target) {
    if (!this.canEditActor || this.pendingUpgrade) return;
    const actor = this.document;
    const item = actor.items.get(target.dataset.id);
    if (item?.type !== "power") return;
    this.pendingUpgrade = true;
    try {
      await item.update({"system.level": item.system.level + 1});
    } finally {
      this.pendingUpgrade = false;
    }
  }

  static async hollow(_event, target) {
    if (!this.canEditActor || this.pendingHollow) return;
    const actor = this.document;
    const key = target.dataset.hollow;
    const gm = Boolean(globalThis.game?.user?.isGM);
    const state = hollowProgress(actor.system);
    if (key === "enable" && gm && !state && actor.system.lineage === "Hollow") {
      if (actor.system.campaignLevel < 4) return ui.notifications.warn("Base Hollow requires Campaign Level 4.");
      await actor.update({"system.hollow.enabled": true});
      return;
    }
    if (!state || (!gm && !["regeneration", "cero", "denial", "recovery"].includes(key))) return;
    this.pendingHollow = true;
    try {
      let changes = {};
      let result;
      const next = (stage, size, extra = {}) => ({
        "system.hollow.stage": stage, "system.hollow.feedings": 0, "system.hollow.hunger": 0,
        ...Object.fromEntries(Object.entries(HOLLOW_SIZES[size]).map(([k,v]) => [`system.creatureSize.${k}`, v])),
        "system.profile.raceSize": `${HOLLOW_STAGES[stage]} · ${size}`, ...extra
      });
      if (key === "feed" && state.canFeed) {
        changes = {"system.hollow.hunger": 0, "system.hollow.fedThisScene": true,
          "system.hollow.feedings": Math.min(3, state.feedings + 1)};
      } else if (key === "scene") {
        changes = {"system.hollow.fedThisScene": false, "system.hollow.adaptationUsed": false, "system.hollow.masteryUsed": false};
      } else if (key === "days" && state.trackHunger) {
        const fields = await dialog("Advance hunger", '<label>Days since last update <input type="number" min="1" name="days" value="1"></label>');
        const days = checkedInteger(fields?.days);
        if (!(days > 0)) return;
        changes["system.hollow.hunger"] = state.hunger + days;
      } else if (key === "evolve" && state.canEvolve) {
        const choices = (map, name) => '<select name="' + name + '">' + Object.entries(map)
          .map(([id, label]) => '<option value="' + id + '">' + label + '</option>').join("") + '</select>';
        const fields = await dialog("Resolve completed Hollow trial",
          '<p>Confirm the scene has ended and the GM has approved the stage trial.</p>' +
          (state.stage === "gillian" ? '<label>Size ' + choices({Medium:"Medium",Large:"Large"},"size") + '</label>'
            + (state.adaptation ? "" : '<label>Adaptation ' + choices(HOLLOW_ADAPTATIONS,"adaptation") + '</label>')
            : state.stage === "adjuchas" ? '<label>Mastery on success ' + choices(HOLLOW_MASTERIES,"mastery") + '</label>' : ""));
        if (!fields) return;
        if (state.stage === "base") changes = next("gillian", "Huge");
        if (state.stage === "gillian" && ["Medium","Large"].includes(fields.size)) {
          const adaptation = state.adaptation || fields.adaptation;
          if (!Object.hasOwn(HOLLOW_ADAPTATIONS, adaptation)) return;
          changes = next("adjuchas", fields.size, {"system.hollow.adaptation": adaptation});
        }
        if (state.stage === "adjuchas" && Object.hasOwn(HOLLOW_MASTERIES, fields.mastery)) {
          if (!hollowProgress(actor.system)?.canEvolve || actor.system.hollow.stage !== "adjuchas") return;
          const roll = await new foundry.dice.Roll("2d8 + @spirit", {spirit: actor.system.effectiveAttributes.spirit}).evaluate();
          const passed = ["Success", "Automatic success"].includes(checkResult(roll.dice[0].total, actor.system.effectiveAttributes.spirit, 28));
          changes = passed ? next("vasto", "Medium", {"system.hollow.mastery": fields.mastery}) : {};
          changes["system.hollow.attempted"] = true;
          result = {roll, flavor: passed ? "Vasto Lorde breakthrough · Success" : "Vasto Lorde breakthrough · Failed, attempt spent"};
        }
      } else if (key === "regress" && state.regressionDue) {
        const confirmed = await DialogV2.confirm({window:{title:"Resolve Gillian regression"},
          content:"<p>Confirm the scene has ended and the Adjuchas has gone at least 14 days without feeding.</p>", rejectClose:false});
        if (!confirmed || !hollowProgress(actor.system)?.regressionDue) return;
        const spirit = actor.system.effectiveAttributes.spirit;
        const roll = await new foundry.dice.Roll("2d8 + @spirit",{spirit}).evaluate();
        const passed = ["Success", "Automatic success"].includes(checkResult(roll.dice[0].total, spirit, 21));
        changes = next("gillian","Huge",{"system.hollow.mindless": !passed});
        result = {roll, flavor: passed ? "Identity check · Self-aware Gillian" : "Identity check · Mindless Gillian, GM control"};
      } else if (key === "arrancar" && state.canBreakMask) {
        if (!await DialogV2.confirm({window:{title:"Break the mask"},
          content:"<p>Become Arrancar and leave Hollow feeding progression?</p>",rejectClose:false})) return;
        changes = {"system.lineage":"Arrancar","system.hollow.stage":"arrancar","system.hollow.origin":state.stage,
          "system.hollow.hunger":0,"system.hollow.feedings":0};
      } else if (key === "regeneration" && state.adaptationLabel && state.adaptation === "regeneration" && !state.adaptationUsed) {
        const {vitality, reiatsu, spentActions, effectiveAttributes} = actor.system;
        if (vitality.value <= 0 || reiatsu.value < 4 || spentActions.standard) return ui.notifications.warn("Requires consciousness, 4 Reiatsu, and a Standard Action.");
        changes = {"system.reiatsu.value":reiatsu.value-4,"system.spentActions.standard":true,
          "system.vitality.value":Math.min(vitality.max,vitality.value+Math.ceil(effectiveAttributes.vigor/2)),
          "system.hollow.adaptationUsed":true};
      } else if (state.masteryLabel && state.mastery === key && !state.masteryUsed) {
        changes["system.hollow.masteryUsed"] = true;
        if (key === "denial") {
          if (actor.system.reiatsu.value < 3) return ui.notifications.warn("Insufficient Reiatsu.");
          changes["system.reiatsu.value"] = actor.system.reiatsu.value - 3;
          result = {roll:await new foundry.dice.Roll("2d8 + @accuracy",{accuracy:actor.system.combat.read}).evaluate(),
            flavor:"Predator’s Denial · Keep this Read Movement result"};
        }
        if (key === "recovery") changes["system.reiatsu.value"] = Math.min(actor.system.reiatsu.max,actor.system.reiatsu.value+4);
        if (key === "cero") result = {flavor:"Perfected Cero · Add +2 base damage to this Cero; pay its normal cost."};
      }
      if (!Object.keys(changes).length) return;
      await actor.update(changes);
      const size = changes["system.profile.raceSize"]?.split(" · ").at(-1);
      if (size) {
        const width = {Medium:1,Large:2,Huge:3}[size];
        if (!actor.isToken) await actor.update({"prototypeToken.width":width,"prototypeToken.height":width});
        const tokens = actor.isToken ? [actor.token] : actor.getActiveTokens(true,true);
        await Promise.all(tokens.filter(Boolean).map(token => token.update({width,height:width})));
      }
      if (result?.roll) await result.roll.toMessage({speaker:foundry.documents.ChatMessage.getSpeaker({actor}),flavor:result.flavor});
      else if (result) await announce(actor,result.flavor,"Hollow mastery");
    } finally {
      this.pendingHollow = false;
    }
  }

  static async attack(_event, target) {
    const actor = this.document;
    if (!this.canEditActor) return;
    const weapon = target.dataset.id ? actor.items.get(target.dataset.id) : null;
    const weaponType = weapon?.system.zanpakuto?.weaponType;
    const typedPower = weapon?.type === "power" && Boolean(weaponType);
    if (target.dataset.id && !typedPower && (!weapon || !weapon.system.weapon || !weapon.system.equipped || weapon.system.destroyed)) return;
    const form = releaseForm(actor.system);
    const weaponForm = weapon?.system.zanpakuto?.useProfiles ? weapon.system.zanpakuto.forms[form] : null;
    const defaultDamage = weaponForm?.weaponDamage ?? weapon?.system.weaponDamage ?? 0;
    const fields = await dialog(weapon?.name ?? "Attack damage", `
      <label>Attack type <select name="mode"><option value="melee">Melee</option>
        <option value="ranged" ${weaponType === "ranged" ? "selected" : ""}>Ranged</option><option value="kidou">Standard Kidō / elemental</option></select></label>
      <label>Accuracy modifier <input name="modifier" type="number" value="0"></label>
      <label>Defense difficulty (optional) <input name="difficulty" type="number"></label>
      <label>Weapon damage or power level <input name="weaponDamage" type="number" min="0" value="${defaultDamage + (weapon?.system.hollowNatural ? hollowProgress(actor.system)?.naturalDamage ?? 0 : 0)}"></label>
      <label>Base damage modifier <input name="bonus" type="number" value="0"></label>
      <label>Fixed damage <input name="fixed" type="number" min="0" value="0"></label>
      <label>Critical threshold <input name="critical" type="number" min="4" max="15" value="${weapon?.system.critical ?? 15}"></label>`);
    if (!fields) return;
    const mode = fields.mode;
    if (!["melee", "ranged", "kidou"].includes(mode)) return;
    const modifier = checkedInteger(fields.modifier);
    const weaponDamage = checkedInteger(fields.weaponDamage);
    const bonus = checkedInteger(fields.bonus);
    const fixed = checkedInteger(fields.fixed);
    const critical = checkedInteger(fields.critical);
    const difficulty = checkedInteger(fields.difficulty);
    if ([modifier, weaponDamage, bonus, fixed, critical].some(value => value == null)
      || weaponDamage < 0 || fixed < 0 || critical < 4 || critical > 15) return;
    const system = actor.system;
    const attribute = system.effectiveAttributes[mode === "melee" ? "strength" : mode === "ranged" ? "dexterity" : "spirit"];
    const accuracy = (mode === "melee" ? system.combat.melee : system.combat.ranged) + modifier;
    const roll = await new foundry.dice.Roll("2d8 + @accuracy", {accuracy}).evaluate();
    const dice = roll.dice[0].total;
    const {base, degree, damage} = attackDamage({dice, attribute, weaponDamage, bonus, critical, fixed});
    const result = degree === 4 ? "Critical hit" : checkResult(dice, accuracy, difficulty);
    const flavor = document.createElement("span");
    const targetLabel = difficulty == null && degree > 0 && degree !== 4 ? " on a hit" : "";
    const damageLabel = ["Failure", "Automatic failure"].includes(result) ? "" : ` · ${damage} damage${targetLabel} (base ${base}, degree ${degree})`;
    flavor.textContent = [weapon?.name ?? "Attack", result].filter(Boolean).join(" · ") + damageLabel;
    await roll.toMessage({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), flavor: flavor.innerHTML});
  }

  static async roundAction(_event, target) {
    if (!this.canEditActor) return;
    const actor = this.document;
    const key = target.dataset.key;
    const spent = actor.system.spentActions;
    if (key === "reset") {
      await actor.update(Object.fromEntries(Object.keys(ROUND_ACTIONS).map(action =>
        [`system.spentActions.${action}`, false])));
    } else if (key === "complete" && !spent.standard && !spent.move) {
      await actor.update({"system.spentActions.standard": true, "system.spentActions.move": true});
    } else if (Object.hasOwn(ROUND_ACTIONS, key)) {
      await actor.update({[`system.spentActions.${key}`]: !spent[key]});
    }
  }

  static editItem(_event, target) {
    return this.document.items.get(target.dataset.id)?.sheet?.render({force: true});
  }

  static async browseItems(_event, target) {
    if (!this.canEditActor || this.pendingCatalog) return;
    const type = target.dataset.type;
    if (!Object.hasOwn(ITEM_TYPES, type)) return;
    const actor = this.document;
    const lineageEntry = () => humanLineage(actor.system, actor.items)?.entries ?? [];
    this.pendingCatalog = true;
    try {
      const packs = game.packs.filter(pack => pack.documentName === "Item" && pack.metadata.system === ID && pack.visible);
      const indexes = await Promise.allSettled(packs.map(pack => pack.getIndex({fields: ["type"]})));
      const catalog = new Map();
      const select = document.createElement("select");
      select.name = "entry";
      select.required = true;
      select.append(new Option("Choose an entry", ""));
      const addGroup = (label, rows) => {
        if (!rows.length) return;
        const group = document.createElement("optgroup");
        group.label = label;
        for (const row of rows.sort((a,b) => a.name.localeCompare(b.name))) {
          catalog.set(row.key, row);
          const option = new Option(row.available === false ? `${row.name} · ${row.reason}` : row.name, row.key);
          option.disabled = row.available === false;
          group.append(option);
        }
        select.append(group);
      };
      const common = () => coreAptitudes(actor.system, actor.items);
      if (type === "aptitude") addGroup("Core aptitudes", common().map(entry => ({
        key: `aptitude:${entry.name}`, name: entry.name, coreAptitude: true,
        available: entry.eligible && !entry.owned, reason: entry.owned ? "On sheet" : entry.requires
      })));
      const lineageOptions = lineageEntry().filter(entry => entry.type === type);
      addGroup(actor.system.lineage, lineageOptions.map(entry => ({
        key: `lineage:${entry.id}`, id: entry.id, name: entry.name,
        available: entry.eligible && !entry.owned, reason: entry.owned ? "On sheet" : entry.requires || "Locked"
      })));
      indexes.forEach((result, index) => {
        if (result.status !== "fulfilled") return;
        const pack = packs[index];
        const rows = [...result.value].filter(entry => entry.type === type &&
          !lineageOptions.some(option => option.name === entry.name) &&
          !(type === "aptitude" && catalog.has(`aptitude:${entry.name}`)) &&
          !(entry.name === "Blut" && actor.system.lineage !== "Quincy") &&
          !(actor.system.lineage === "Quincy" && /^(Kidō|Zanpakutō)(?:$|\s)/i.test(entry.name)));
        addGroup(pack.metadata.label, rows.map(entry => ({
          key: `${pack.collection}:${entry._id}`, pack, id: entry._id, name: entry.name
        })));
      });
      if (!select.querySelector("optgroup")) return ui.notifications.warn("No catalog entries are available for this category.");
      if (indexes.some(result => result.status === "rejected")) ui.notifications.warn("Some catalog packs could not be loaded.");
      const budget = advancement(actor.system, actor.items);
      const funding = type === "aptitude" ? `<label>Aptitude funding <select name="funding">
        <option value="free" ${budget.freeAptitudes >= 3 ? "disabled" : ""}>Free aptitude slot</option>
        <option value="paid">Buy for 2 Power Points</option></select></label>` : "";
      const powerCost = type === "power" ? "<p>Train the selected power at its listed starting level, with a minimum of Lv. 1. Costs use your shared Power Points.</p>" : "";
      const fields = await dialog(`Browse ${ITEM_TYPES[type]} entries`,
        `<label>${ITEM_TYPES[type]} ${select.outerHTML}</label>${funding}${powerCost}`);
      const row = catalog.get(fields?.entry);
      if (!row || !this.canEditActor) return;
      if (type === "aptitude" && !["free", "paid"].includes(fields.funding)) return;
      if (row.coreAptitude) {
        const entry = common().find(option => option.name === row.name);
        if (!entry?.eligible || entry.owned) return ui.notifications.warn("The actor no longer qualifies for this aptitude.");
        await actor.createEmbeddedDocuments("Item", [{name: entry.name, type: "aptitude", system: {
          source: `Core p. ${entry.page}`, prerequisites: entry.requires,
          description: APTITUDE_DETAILS[entry.name] ?? `Apply this aptitude using the rules on core p. ${entry.page}.`,
          aptitudeFunding: fields.funding
        }}]);
        return;
      }
      if (!row.pack) {
        await ShinigamiActorSheet.lineageEntry.call(this, _event, {dataset: {entry: row.id, funding: fields.funding}});
        return;
      }
      const source = await row.pack.getDocument(row.id);
      if (!source || source.type !== type || !this.canEditActor) return;
      const data = source.toObject();
      delete data._id;
      if (type === "power") data.system.level = Math.max(1, data.system.level ?? 0);
      if (type === "aptitude") data.system.aptitudeFunding = fields.funding;
      const currentBudget = advancement(actor.system, actor.items);
      const issue = purchaseIssue(currentBudget, null, data);
      if (issue) return ui.notifications.warn(issue);
      const points = powerPointCost(data);
      if (points && !await DialogV2.confirm({window: {title: "Confirm purchase"},
        content: `<p>Spend ${points} Power Points?</p>`, rejectClose: false})) return;
      if (!this.canEditActor) return;
      await actor.createEmbeddedDocuments("Item", [data]);
    } finally {
      this.pendingCatalog = false;
    }
  }

  static async addItem(_event, target) {
    if (!this.canEditActor) return;
    const type = target.dataset.type;
    if (!Object.hasOwn(ITEM_TYPES, type)) return;
    const [item] = await this.document.createEmbeddedDocuments("Item", [{name: `New ${ITEM_TYPES[type]}`, type}]);
    await item?.sheet?.render({force: true});
  }

  static async deleteItem(_event, target) {
    if (!this.canEditActor) return;
    const item = this.document.items.get(target.dataset.id);
    if (item && await DialogV2.confirm({window: {title: "Delete entry"}, content: "<p>Remove this entry from the actor?</p>", rejectClose: false})) {
      await item.delete();
    }
  }

  static async equip(_event, target) {
    if (!this.canEditActor) return;
    const item = this.document.items.get(target.dataset.id);
    if (item?.type === "equipment" && !item.system.destroyed) await item.update({"system.equipped": !item.system.equipped});
  }

  static async useItem(_event, target) {
    if (!this.canEditActor) return;
    const actor = this.document;
    const item = actor.items.get(target.dataset.id);
    if (!item || item.system.passive?.enabled || !["power","technique"].includes(item.type)) return;
    if (usesReleaseEffectPicker(item, actor.system)) {
      return ui.notifications.warn("Choose the learned effect from this power’s Effects list.");
    }
    const fields = await dialog(item.name, `<label>Reiatsu cost <input name="cost" type="number" min="0" step="1"
      value="${item.system.cost ?? ""}" required></label>`);
    const cost = checkedInteger(fields?.cost);
    if (cost == null || cost < 0 || this.pendingSpend) return;
    this.pendingSpend = true;
    try {
      if (cost > actor.system.reiatsu.value) return ui.notifications.warn("Insufficient Reiatsu.");
      if (cost) await actor.update({"system.reiatsu.value": actor.system.reiatsu.value - cost});
      await announce(actor, `Reiatsu spent ${cost}${item.system.action ? ` · ${item.system.action} action` : ""}`, item.name);
    } finally {
      this.pendingSpend = false;
    }
  }

  static async transform(_event, target) {
    if (!this.canEditActor || this.pendingRelease) return;
    const actor = this.document;
    const form = target.dataset.form;
    const forms = actorReleaseForms(actor);
    if (form !== "sealed" && !forms.includes(form)) return;
    const before = releaseForm(actor.system);
    const arrancar = arrancarReleases(actor.system, actor.items);
    const humanArts = humanLineage(actor.system, actor.items);
    if (before !== form && form === "fullbring" && !humanArts?.fullbringReady) {
      return ui.notifications.warn("Fullbring requires Soul Manifestation Lv. 3 and a Vector Object, except for Reconstruction.");
    }
    if (before !== form && form === "vollstandig" && !humanArts?.vollstandigReady) {
      return ui.notifications.warn("Vollständig requires Control 14, Heilige Kunst 7, Blut, and a focus object.");
    }
    if (before === "segunda" && form === "resurreccion") {
      return ui.notifications.warn("Segunda Etapa lasts until the release ends.");
    }
    if (arrancar && before !== form && form === "resurreccion" &&
        (!arrancar.eligible || !arrancar.hollowReady)) {
      return ui.notifications.warn("Resurrección requires Zanpakutō 3 and two distinct bonuses if Hollow Form is learned.");
    }
    if (before !== form && form === "segunda" &&
        (!arrancar?.secondReady || before !== "resurreccion" || actor.system.reiatsu.value < 1)) {
      return ui.notifications.warn("Segunda Etapa requires active Resurrección, Zanpakutō 8, Hollow Form, a learned Second Stage with a distinct bonus, and 1 Reiatsu.");
    }
    if (form === "bankai" && before !== "shikai" && before !== "bankai") return ui.notifications.warn("Release Shikai before Bankai.");
    this.pendingRelease = true;
    try {
      if (before !== form) {
        const evolves = form === "bankai" &&
          Math.max(passiveBonuses(actor.items, true).bankaiAbsorption,
            learnedReleaseArmor(actor.system, actor.items, "bankai").absorption) > 0;
        const armor = evolves ? actor.items.filter(item => item.type === "equipment" && item.system.equipped
          && !item.system.destroyed && item.system.armor) : [];
        if (form !== "sealed") {
          const content = armor.length
            ? "<p>Mark Bankai active and destroy the equipped armor? Resolve release costs and prerequisites at the table.</p>"
            : form === "segunda"
              ? "<p>Spend 1 Reiatsu and enter Segunda Etapa for the rest of Resurrección? Resolve the Transformation action at the table.</p>"
              : "<p>Mark this release active after resolving its costs and prerequisites.</p>";
          if (!await DialogV2.confirm({window: {title: `Release ${RELEASES[form]}`}, content, rejectClose: false})) return;
          if (releaseForm(actor.system) !== before) return;
          if (form === "segunda" &&
              (!arrancarReleases(actor.system, actor.items)?.secondReady || actor.system.reiatsu.value < 1)) return;
        }
        if (armor.length) await actor.updateEmbeddedDocuments("Item", armor.map(item => ({
          _id: item.id, "system.equipped": false, "system.destroyed": true
        })));
        const changes = {
          "system.shikaiActive": form === "shikai",
          "system.bankaiActive": form === "bankai",
          "system.resurreccionActive": form === "resurreccion" || form === "segunda",
          "system.segundaActive": form === "segunda",
          "system.customFormActive": form === "custom",
          "system.fullbringActive": form === "fullbring",
          "system.vollstandigActive": form === "vollstandig"
        };
        if (form === "segunda") changes["system.reiatsu.value"] = actor.system.reiatsu.value - 1;
        if (form === "bankai") changes["system.absorptionSpent"] = 0;
        await actor.update(changes);
      }
      const profile = itemReleaseProfile(actor.items, form) ?? actor.system.releases[form];
      const inherited = form === "segunda"
        ? itemReleaseProfile(actor.items, "resurreccion") ?? actor.system.releases.resurreccion
        : null;
      const tokens = actor.isToken ? [actor.token] : actor.getActiveTokens(true, true);
      const results = await Promise.allSettled(tokens.filter(Boolean).map(async token => {
        const previous = token.getFlag(ID, "releaseAppearance");
        if (!previous && !profile?.texture && !profile?.width && !profile?.height && !inherited?.texture && !inherited?.width && !inherited?.height) return;
        const original = previous ?? {texture: token.texture.src, width: token.width, height: token.height};
        const update = {
          "texture.src": profile?.texture || inherited?.texture || original.texture,
          width: profile?.width || inherited?.width || original.width,
          height: profile?.height || inherited?.height || original.height
        };
        if (form === "sealed") update[`flags.${ID}.-=releaseAppearance`] = null;
        else if (!previous) update[`flags.${ID}.releaseAppearance`] = original;
        await token.update(update);
      }));
      if (results.some(result => result.status === "rejected")) {
        ui.notifications.warn("Some token appearances could not be updated. A GM can apply the same form again to retry.");
      }
    } finally {
      this.pendingRelease = false;
    }
  }

  static async receiveAttack() {
    if (!this.canEditActor) return;
    const actor = this.document;
    const values = await dialog("Apply incoming attack", `
      <label>Base damage <input name="base" type="number" min="0" value="0"></label>
      <label>Damage degree <input name="degree" type="number" min="1" max="4" value="1"></label>
      <label>Fixed damage <input name="fixed" type="number" min="0" value="0"></label>
      <label>Ignored hardness <input name="ignoredHardness" type="number" min="0" value="0"></label>`);
    if (!values) return;
    const hit = Object.fromEntries(["base", "degree", "fixed", "ignoredHardness"].map(key =>
      [key, checkedInteger(values[key])]));
    if (Object.values(hit).some(value => value == null || value < 0) || hit.degree < 1 || hit.degree > 4) return;
    const system = actor.system;
    const damage = incomingDamage({...hit, hardness: system.bodyHardness, absorption: system.absorption});
    const changes = {};
    if (damage.absorbed) changes["system.absorptionSpent"] = system.absorptionSpent + damage.absorbed;
    if (damage.vitality) {
      changes["system.vitality.value"] = applyLethalDamage(system.vitality.value, damage.vitality);
      changes["system.stabilized"] = false;
    }
    if (Object.keys(changes).length) await actor.update(changes);
    await announce(actor, `${damage.absorbed} absorbed · ${damage.vitality} Vitality damage before the zero-Vitality rule`, "Incoming attack");
  }

  static async vitality(_event, target) {
    if (!this.canEditActor) return;
    const heal = target.dataset.mode === "heal";
    const fields = await dialog(heal ? "Heal Vitality" : "Apply lethal damage",
      '<label>Amount <input type="number" name="amount" min="1" step="1" required></label>');
    const amount = checkedInteger(fields?.amount);
    if (amount > 0) await this.document.changeVitality(heal ? amount : -amount);
  }

  static async rest() {
    if (!this.canEditActor) return;
    const actor = this.document;
    if (actor.system.vitality.value <= -21) return ui.notifications.warn("A dead character cannot recover by resting.");
    if (!await DialogV2.confirm({window: {title:"Full night's rest"}, content:"<p>Recover Vitality and Reiatsu after at least eight hours of uninterrupted sleep.</p>", rejectClose:false})) return;
    const {attributes, vitality, reiatsu} = actor.system;
    await actor.update({
      "system.vitality.value": Math.min(vitality.max, vitality.value + 10 + 2 * attributes.vigor),
      "system.reiatsu.value": Math.min(reiatsu.max, reiatsu.value + 5 + 2 * attributes.spirit)
    });
  }

  static async stabilize() {
    if (!this.canEditActor) return;
    const actor = this.document;
    if (vitalityState(actor.system.vitality.value) === "Dying") {
      await actor.update({"system.stabilized": !actor.system.stabilized});
    }
  }

  static async bleeding(_event, target) {
    if (!this.canEditActor) return;
    const actor = this.document;
    const {bleedingStacks} = actor.system;
    switch (target.dataset.mode) {
      case "add":
        await actor.update({"system.bleedingStacks": bleedingStacks + 1});
        break;
      case "remove":
        if (bleedingStacks > 0) await actor.update({"system.bleedingStacks": bleedingStacks - 1});
        break;
      case "tick":
        if (bleedingStacks > 0) await actor.changeVitality(-2 * bleedingStacks);
        break;
    }
  }

  static async bleed() {
    if (!this.canEditActor) return;
    const actor = this.document;
    if (vitalityState(actor.system.vitality.value) === "Dying" && !actor.system.stabilized) await actor.changeVitality(-2);
  }
}

class ShinigamiItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: [ID, "sns-item"], position: {width: 530, height: 590},
    form: {submitOnChange: true, closeOnSubmit: false}, window: {resizable: true}
  };
  static PARTS = {main: {template: `${ROOT}/templates/item.hbs`, scrollable: [".sns-scroll"]}};
  async _prepareContext(options) {
    const catalog = this.document.type === "power" && this.document.parent?.items
      ? effectCatalog(this.document.parent.system, this.document.parent.items).find(group => group.id === this.document.id)
      : null;
    return {...await super._prepareContext(options), item: this.document,
      system: this.document.system, editable: this.isEditable,
      aptitudeReference: this.document.type === "aptitude" && APTITUDE_DETAILS[this.document.name],
      learnedRuleDetails: catalog?.rows.filter(row => row.learned) ?? [],
      recordedRuleDetails: catalog?.extra ?? [],
      actions: Object.fromEntries(ACTIONS.map(action => [action, action || "—"])),
      powerChoices: Object.fromEntries([
        ["", "Use this item’s level"],
        ...(this.document.parent?.items?.filter(item => item.type === "power" && item.id !== this.document.id)
          .map(item => [item.id, item.name]) ?? [])
      ]),
      passiveStats: Object.entries(PASSIVE_STATS).map(([key, label]) =>
        ({key, label, value: this.document.system.passive[key]})),
      weaponProfiles: supportsItemProfiles(this.document),
      weaponHeading: isZanpakuto(this.document) ? "Zanpakutō" : "Weapon and forms",
      weaponTypes: WEAPON_TYPES,
      showEffectType: isZanpakuto(this.document) || /^resurrecci[oó]n$/i.test(this.document.name),
      effectTypes: {"": "Choose effect type", Body: "Body", Kidō: "Kidō", Elemental: "Elemental", Sensory: "Sensory", Poison: "Poison", Unique: "Unique"},
      releaseChoices: {"": "Any form", sealed: "Sealed", ...RELEASES},
      itemForms: (this.document.parent?.system?.lineage
        ? (LINEAGE_SHEETS[this.document.parent.system.lineage]?.forms ?? ["custom"])
        : Object.keys(RELEASES)).map(id => {
        const config = this.document.system.zanpakuto.forms[id];
        const prefix = `system.zanpakuto.forms.${id}`;
        const modifiers = Object.entries(ATTRIBUTES).map(([key, label]) =>
          ({label, path: `${prefix}.attributes.${key}`, value: config.attributes[key]}));
        for (const [key, label] of Object.entries({...RELEASE_FIELDS,
          ...Object.fromEntries(Object.entries(COMBAT).map(([key, [label]]) => [key, `${label} modifier`]))})) {
          modifiers.push({label, path: `${prefix}.${key}`, value: config[key]});
        }
        return {label: RELEASES[id], config, prefix, modifiers};
      }),
      aptitude: this.document.type === "aptitude",
      fundingChoices: {"": "Unclassified", free: "Free aptitude slot", paid: "Purchased (2 power points)", granted: "Granted by another rule"},
      power: this.document.type === "power",
      kind: ITEM_TYPES[this.document.type], equipment: this.document.type === "equipment"};
  }
}

function checkOwnedPurchase(item, changes) {
  const actor = item.parent;
  if (!actor?.items || !["power", "aptitude"].includes(item.type)) return;
  const keys = ["level", "purchaseAdjustment", "aptitudeFunding"];
  const system = Object.fromEntries(keys.map(key => {
    const path = `system.${key}`;
    const value = changes?.[path] ?? changes?.system?.[key] ?? item.system[key];
    return [key, key === "aptitudeFunding" ? value : Number(value ?? 0)];
  }));
  const issue = purchaseIssue(advancement(actor.system, actor.items), changes ? item : null, {type: item.type, system});
  if (issue) {
    ui.notifications.warn(issue);
    return false;
  }
}

Hooks.on("preCreateItem", item => checkOwnedPurchase(item));
Hooks.on("preUpdateItem", (item, changes) => {
  const locked = item.system.zanpakuto?.weaponType;
  const next = changes["system.zanpakuto.weaponType"] ?? changes.system?.zanpakuto?.weaponType;
  if (locked && (next !== undefined && next !== locked ||
      Object.hasOwn(changes, "system.zanpakuto.-=weaponType") ||
      Object.hasOwn(changes.system?.zanpakuto ?? {}, "-=weaponType"))) {
    ui.notifications.warn("The weapon type is locked.");
    return false;
  }
  const useProfiles = changes["system.zanpakuto.useProfiles"] ?? changes.system?.zanpakuto?.useProfiles;
  if (useProfiles && item.parent?.items?.some(other => other.id !== item.id &&
      supportsItemProfiles(other) && other.system.zanpakuto?.useProfiles)) {
    ui.notifications.warn("Turn off release profiles on the other item before selecting this one.");
    return false;
  }
  return checkOwnedPurchase(item, changes);
});

Hooks.once("init", () => {
  CONFIG.Actor.documentClass = ShinigamiActor;
  CONFIG.Combat.initiative.formula = INITIATIVE_FORMULA;
  CONFIG.Actor.dataModels = {character: CharacterData, npc: CharacterData};
  CONFIG.Item.dataModels = Object.fromEntries(Object.keys(ITEM_TYPES).map(type => [type, EntryData]));
  DocumentSheetConfig.registerSheet(foundry.documents.Actor, ID, ShinigamiActorSheet, {makeDefault: true});
  DocumentSheetConfig.registerSheet(foundry.documents.Item, ID, ShinigamiItemSheet, {makeDefault: true});
});
