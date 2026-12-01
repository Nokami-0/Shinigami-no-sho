import {LINEAGE_SHEETS} from "./lineages.mjs";
import {itemReleaseProfile, releaseForm} from "./rules.mjs";
import {EFFECT_DETAILS} from "./rule-details.mjs";

const weaponry = [
  ["manipulate", "Manipulate", 3, 212],
  ["conditional", "Conditional Power Increase", 5, 213],
  ["luck", "Luck", 5, 213],
  ["manipulate-6", "Manipulate evolution", 6, 213, "manipulate"],
  ["alternate", "Alternative Mode", 6, 214],
  ["maximum", "Maximum Power", 6, 214, "@Expanded Reiatsu"],
  ["absorption", "Fullbring Absorption", 6, 214],
  ["conditional-7", "Conditional Power Increase evolution", 7, 213, "conditional"]
];

const spaceTime = [
  ["protection", "Protection", 3, 215],
  ["deny", "Deny", 4, 216],
  ["deteriorate", "Deteriorate", 5, 217],
  ["deny-6", "Deny evolution", 6, 216, "deny"],
  ["protection-6", "Protection evolution", 6, 215, "protection"],
  ["redirect", "Redirect", 8, 217, "protection|repulsion"],
  ["protection-9", "Protection evolution", 9, 215, "protection-6"]
];

const FULLBRING = {
  Weaponry: weaponry,
  "Space-Time": spaceTime,
  Reality: [
    ["pocket", "Pocket Dimension", 1, 218],
    ["create", "Create Weapon", 2, 217],
    ["clone", "Clone", 3, 217],
    ["rule", "Create Rule", 3, 217],
    ["spirit", "Spirit", 3, 217],
    ["dimension", "Dimension Manipulation", 4, 219, "pocket"],
    ["external", "External Manipulation", 5, 219, "pocket"],
    ["pocket-6", "Pocket Dimension evolution", 6, 218, "pocket"],
    ["shrinkage", "Shrinkage", 6, 219]
  ],
  Reconstruction: [
    ["immaterial", "Immaterial Body", 2, 221],
    ["create", "Create Weapon", 3, 221],
    weaponry.find(([id]) => id === "alternate"),
    ["intangible", "Intangibility", 8, 221]
  ]
};

const BODY_EFFECTS = [
  ["body-range", "Greater Range", 1, 118],
  ["body-form", "Alternative Form", 1, 119],
  ["body-armor", "Armor", 2, 120],
  ["body-defense", "Defensive Form", 2, 120, "body-form"],
  ["body-gestural", "Gestural Control", 2, 121, "body-range"],
  ["body-cut", "Deep Cut", 2, 122],
  ["body-create", "Create Weapon", 2, 122],
  ["body-tremor", "Tremor", 2, 123],
  ["body-energize", "Energize Zanpakutō", 3, 125],
  ["body-extra", "Extra Limbs", 3, 126],
  ["body-trap", "Trap", 4, 128],
  ["body-cut-5", "Deep Cut evolution", 5, 122, "body-cut"],
  ["body-create-5", "Create Weapon evolution", 5, 122, "body-create"],
  ["body-form-5", "Alternative Form evolution", 5, 120, "body-form"],
  ["body-armor-6", "Armor evolution (Bankai)", 6, 120, "body-armor"]
];

const ELEMENTAL_EFFECTS = [
  ["element-natural", "Natural Environment", 1, 147],
  ["element-shield", "Elemental Shield", 2, 147],
  ["element-immerse", "Immerse", 2, 148],
  ["element-immerse-4", "Immerse evolution", 4, 148, "element-immerse"],
  ["element-aura", "Elemental Aura", 5, 149],
  ["element-blind", "Blinding", 5, 149]
];

const KIDO = [
  ["kido-cannon", "Cannon", 1, 88],
  ["kido-to", "To Secure", 1, 88],
  ["kido-ongoing", "Ongoing Damage", 2, 89],
  ["kido-smoke", "Smoke", 2, 89],
  ["kido-design", "Design", 2, 90],
  ["kido-orb", "Orb", 2, 90],
  ["kido-ray", "Ray", 2, 90],
  ["kido-restrictive", "Restrictive", 2, 91],
  ["kido-repulsion", "Repulsion", 2, 91],
  ["kido-sleep", "Sleep", 3, 92],
  ["kido-barrier", "Barrier", 3, 92],
  ["kido-explosive-discharge", "Explosive Discharge", 3, 93],
  ["kido-arrows", "Arrows", 3, 93],
  ["kido-spear", "Spear (Launch)", 3, 94],
  ["kido-ricochet", "Ricochet", 3, 94],
  ["kido-column", "Column", 4, 94],
  ["kido-energize", "Energize", 4, 95],
  ["kido-location", "Location", 4, 95],
  ["kido-cloud", "Cloud", 4, 95],
  ["kido-destructive", "Destructive Breath", 4, 96],
  ["kido-communication", "Communication", 5, 97],
  ["kido-current", "Current", 5, 97],
  ["kido-flammable", "Flammable", 5, 97],
  ["kido-explosive-wave", "Explosive Wave", 5, 98],
  ["kido-missile", "Missile", 5, 98],
  ["kido-handcuffs", "Handcuffs", 6, 99],
  ["kido-discharge", "Discharge", 6, 99],
  ["kido-swirl", "Swirl", 6, 99],
  ["kido-anti-kidō", "Anti-Kidō", 7, 100],
  ["kido-sacrifice", "Sacrifice", 7, 101],
  ["kido-prohibition", "Prohibition", 7, 101],
  ["kido-meteors", "Meteors", 8, 102],
  ["kido-black", "Black Coffin", 9, 102],
  ["kido-interference", "Interference", 10, 103]
];

const KIDO_EVOLUTIONS = [
  ["orb", "Orb", 5, 90], ["barrier", "Barrier", 6, 93], ["barrier", "Barrier", 9, 93, 6],
  ["arrows", "Arrows", 6, 93], ["arrows", "Arrows", 9, 93, 6],
  ["spear", "Spear", 6, 94], ["spear", "Spear", 9, 94, 6],
  ["column", "Column", 7, 95], ["column", "Column", 10, 95, 7],
  ["cloud", "Cloud", 7, 96], ["cloud", "Cloud", 10, 96, 7],
  ["destructive", "Destructive Breath", 7, 96], ["destructive", "Destructive Breath", 10, 96, 7],
  ["current", "Current", 8, 97], ["missile", "Missile", 8, 98], ["missile", "Missile", 10, 98, 8],
  ["flammable", "Flammable", 8, 98]
].map(([id, name, level, page, previous]) => [`kido-${id}-${level}`, `${name} evolution`, level, page,
  `kido-${id}${previous ? `-${previous}` : ""}`]);
const KIDO_EFFECTS = [...KIDO, ...KIDO_EVOLUTIONS];

const SACRED = [
  ["bogen", "Heilig Bogen", 1, 226],
  ["range", "Greater Range", 1, 226, "bogen"],
  ["cut", "Deep Cut", 2, 226, "bogen"],
  ["double", "Double Shot", 2, 226, "bogen"],
  ["assassin", "Assassin Form", 2, 226, "bogen"],
  ["defensive", "Defensive Form", 2, 226, "bogen"],
  ["multi", "Multi-Target", 3, 226, "bogen"],
  ["destroyer", "Destroyer", 4, 226, "bogen"],
  ["shots", "Multiple Shots", 5, 227],
  ["collector", "Anhäufer", 6, 227, "bogen&@Quincy Artisan"],
  ["precise", "Precise Strike", 6, 226, "bogen"],
  ["rocket", "Rocket Form", 6, 226, "bogen"],
  ["seal", "Five-Point Seal", 7, 228, "@Quincy Artisan"]
];

const SCHRIFT = [
  [230, "Ally"],
  [231, "Reactive Attack", "Cancel Condition", "Weapon"],
  [232, "Brute Force Increase", "Copy Form", "Clone", "Copy Memories", "Combo"],
  [233, "Converter", "Damage", "Plume Body", "Rigid Body"],
  [234, "Absolute Defense", "Deceive", "Extend", "Return Attack"],
  [235, "Animal Form", "Gluttony", "Unstoppable Attack"],
  [236, "Illusionist", "Violate Condition"],
  [237, "Intangibility", "Change", "Manipulate Element", "Manipulation"],
  [238, "Regeneration", "Penetrate", "Free Power", "Damage Resistance"],
  [239, "Steal Power", "Survive", "Seal Reiatsu"],
  [240, "Transfer from Others", "Transfer Damage", "Transfer Conditions", "Fast"],
  [241, "Display"]
].flatMap(([page, ...names]) => names.map(name => [name.toLowerCase().replaceAll(" ", "-"), name, 3, page]));
for (const [base, page, level] of [
  ["return-attack", 234, 6], ["unstoppable-attack", 236, 6], ["illusionist", 236, 6],
  ["violate-condition", 236, 6], ["change", 238, 6], ["fast", 240, 9]
]) {
  const title = SCHRIFT.find(([id]) => id === base)[1];
  SCHRIFT.push([`${base}-evolution`, `${title} evolution`, level, page, base]);
}

const catalogs = {
  sacred: {label: "Heilige Kunst", entries: [...SACRED, ...KIDO_EFFECTS.filter(([, name]) => !["Sleep", "Sacrifice"].includes(name))],
    inherited: "Kidō effects except Sleep and Sacrifice (core pp. 85–104)."},
  schrift: {label: "Schrift", entries: SCHRIFT,
    inherited: "Choose effects that fit your Schrift’s concept. One selection per three power levels, to a maximum of three; evolutions also occupy selections."}
};

const FULLBRING_INHERITED = {
  Weaponry: "Body-type Zanpakutō effects (core pp. 118–135).",
  "Space-Time": "Kidō and Kidō-type Zanpakutō effects (core pp. 85–104 and 135–145).",
  Reality: "Kidō effects (core pp. 85–104). Use Reality effects inside your pocket dimension.",
  Reconstruction: "Kidō and Elemental Zanpakutō effects (core pp. 85–104 and 145 onward)."
};

function recordedEffects(text) {
  try {
    const entries = JSON.parse(text || "[]");
    return Array.isArray(entries) ? entries.filter(row => typeof row?.name === "string" &&
      Number.isInteger(row.min) && row.min > 0) : [];
  } catch {
    return [];
  }
}

function assignments(text) {
  try {
    const value = JSON.parse(text || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

const PASSIVE_RELEASE_EFFECTS = new Set([
  "body-range", "body-form", "body-armor", "body-defense", "body-gestural", "body-cut",
  "body-energize", "body-extra", "body-cut-5", "body-form-5", "body-armor-6",
  "element-natural", "element-shield"
]);

const FORM_NAMES = {
  sealed: "While sealed", shikai: "Shikai", bankai: "Bankai",
  resurreccion: "Resurrección", segunda: "Segunda Etapa", fullbring: "Fullbring",
  vollstandig: "Vollständig", custom: "Custom form"
};

function powerEffectScopes(system, items, group, zanpakuto) {
  let forms = LINEAGE_SHEETS[system.lineage]?.forms ??
    (itemReleaseProfile(items, "custom") ? ["custom"] : []);
  let defaultScope = "always";
  if (zanpakuto && ["Shinigami", "Custom"].includes(system.lineage)) {
    forms = ["shikai", "bankai"];
    defaultScope = "shikai";
  } else if (zanpakuto && system.lineage === "Arrancar") {
    defaultScope = "resurreccion";
  } else if (group === "fullbring") {
    defaultScope = "fullbring";
  }
  const choices = forms.map(id => [id, FORM_NAMES[id]]);
  if (forms.length > 1) choices.push(["both", forms.map(id => FORM_NAMES[id]).join(" and ")]);
  if (defaultScope === "always") choices.unshift(["always", "Any form"], ["sealed", "While sealed"]);
  return {forms, defaultScope, choices};
}

export function releaseEffectState(row, configuration, form, options) {
  const bankaiOnly = options.defaultScope === "shikai" &&
    (row.id === "body-armor-6" || (row.id.startsWith("kido-") && row.min >= 8));
  const choices = bankaiOnly ? [["bankai", "Bankai"]] : options.choices;
  const scope = bankaiOnly ? "bankai" : choices.some(([id]) => id === configuration?.scope)
    ? configuration.scope : options.defaultScope;
  return {
    scope, choices, scopeLabel: choices.find(([id]) => id === scope)?.[1],
    displayName: typeof configuration?.name === "string" && configuration.name.trim() ? configuration.name.trim() : row.name,
    passive: PASSIVE_RELEASE_EFFECTS.has(row.id) || Boolean(configuration?.passive),
    active: !row.dormant && (scope === "always" || scope === form || (scope === "both" && options.forms.includes(form)))
  };
}

export function learnedReleaseArmor(system, items, form) {
  if (!["shikai", "bankai", "resurreccion", "segunda", "fullbring"].includes(form)) return {hardness: 0, absorption: 0};
  let hardness = 0;
  let absorption = 0;
  for (const group of effectCatalog(system, items, form)) {
    if (form === "bankai" && group.rows.some(row => row.id === "body-armor-6" && row.learned && row.release?.active)) {
      hardness = 1;
      absorption = Math.max(absorption, 2 * group.level);
    } else if (group.rows.some(row => row.id === "body-armor" && row.learned && row.release?.active)) {
      hardness = 1;
    }
  }
  return {hardness, absorption};
}

export function effectCatalog(system, items, activeForm = releaseForm(system)) {
  const type = system.humanLineage.type;
  const powers = system.lineage === "Fullbringer"
    ? {fullbring: {label: "Soul Manifestation", entries: [...(FULLBRING[type] ?? []), ...(type === "Weaponry" ? BODY_EFFECTS : KIDO_EFFECTS), ...(type === "Reconstruction" ? ELEMENTAL_EFFECTS : [])], inherited: FULLBRING_INHERITED[type]}}
    : system.lineage === "Quincy" ? catalogs : {};
  if (system.lineage !== "Quincy") powers.kido = {label: "Kidō", entries: KIDO_EFFECTS,
    inherited: "Core Kidō effects, pp. 88–103. Record eligible evolutions with their printed levels."};
  const aliases = {fullbring: /^(soul manifestation|manifestation of the soul|fullbring)$/i,
    sacred: /^(heilige kunst|heilige kunst \(sacred arts\)|heilige bogen|heilige bolgen)$/i,
    schrift: /^schrift$/i, kido: /^(kidō|kido|kidou)$/i};
  return items.filter(item => item.type === "power").flatMap(item => {
    const group = Object.keys(powers).find(key => aliases[key].test(item.name.trim()));
    const zanpakuto = /^(zanpakut[oōu]+|resurrecci[oó]n)(?:$|\s|:)/i.test(item.name.trim());
    const school = item.system.zanpakuto?.effectType;
    const scopes = powerEffectScopes(system, items, group, zanpakuto);
    const configuration = assignments(item.system.effectReleases);
    const releaseEntries = school === "Body" ? BODY_EFFECTS
      : school === "Kidō" ? KIDO_EFFECTS
      : school === "Elemental" ? [...KIDO_EFFECTS.filter(([, name]) =>
          !["Sleep", "Location", "Communication", "Prohibition", "Sacrifice", "Black Coffin"].includes(name)), ...ELEMENTAL_EFFECTS]
      : [];
    const {label, entries, inherited} = powers[group] ?? {
      label: item.name, entries: zanpakuto ? releaseEntries : [],
      inherited: zanpakuto && !school
        ? "Choose the Zanpakutō effect type on its item sheet, or record an eligible effect by name and level."
        : "Record an effect permitted by this power. Enter its printed minimum level."
    };
    const level = item.system.level;
    const selected = new Set((item.system.learnedEffects ?? "").split(",").filter(Boolean));
    const extra = recordedEffects(item.system.inheritedEffects);
    const slotLevels = [...entries.filter(([id]) => selected.has(id)).map(([, , min]) => min),
      ...extra.map(row => row.min)];
    const slotsAt = at => group === "schrift" ? Math.min(3, Math.floor(at / 3)) : at;
    const slots = slotsAt(level);
    const unlocked = group !== "fullbring" || (level >= 6 && system.humanLineage.completed);
    const names = new Map(entries.map(([id, title]) => [id, title]));
    const has = key => key.startsWith("@")
      ? items.some(entry => entry.type === "aptitude" && entry.name.toLowerCase() === key.slice(1).toLowerCase())
      : selected.has(key);
    const hasOpenSlot = min => {
      if (min > level || slotLevels.length >= slots) return false;
      if (group === "schrift") return true;
      const ranks = [...slotLevels, min].sort((a,b) => a-b);
      return ranks.every((rank, index) => rank <= level - ranks.length + index + 1);
    };
    const rows = entries.map(([id, name, min, page, prerequisite]) => {
      const dependencies = prerequisite?.split("&") ?? [];
      const prerequisitesMet = dependencies.every(part => part.split("|").some(has));
      const required = dependencies.map(part => part.split("|").map(key => names.get(key) ?? key.replace(/^@/, "")).join(" or ")).join(" and ");
      const learned = selected.has(id);
      const lockReason = !prerequisitesMet ? `Requires ${required}`
        : level < min ? `Requires power Lv. ${min}`
        : !hasOpenSlot(min) ? "No eligible effect slot available" : "";
      const row = {id, name, min, page, details: EFFECT_DETAILS[id], required, learned, tiered: group !== "schrift",
        lockReason, canLearn: !learned && !lockReason,
        dormant: learned && (level < min || !prerequisitesMet || (group === "fullbring" && !unlocked && (min >= 6 || id.endsWith("-6") || id.endsWith("-7") || id.endsWith("-9"))))};
      if (learned) row.release = releaseEffectState(row,
        Object.hasOwn(configuration, id) ? configuration[id] : null, activeForm, scopes);
      return row;
    }).sort((a,b) => a.min-b.min);
    const recorded = extra.map((row, index) => {
      const effect = {...row, id: `recorded-${index}`, dormant: row.min > level};
      return {...effect, release: releaseEffectState(effect, row.release, activeForm, scopes)};
    });
    return [{id: item.id, label, rows, recorded, inherited, level, slots, used: slotLevels.length,
      selected: [...selected], extra, configuration, allowInherited: group !== "schrift", hasOpenSlot,
      choices: rows.filter(row => row.canLearn)}];
  });
}
