import {advancement, powerPointCost} from "./rules.mjs";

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
  sacred: {label: "Heilige Kunst", entries: SACRED,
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

export function effectCatalog(system, items) {
  if (!["Fullbringer", "Quincy"].includes(system.lineage)) return [];
  const budget = advancement(system, items);
  const type = system.humanLineage.type;
  const powers = system.lineage === "Fullbringer"
    ? {fullbring: {label: "Soul Manifestation", entries: FULLBRING[type], inherited: FULLBRING_INHERITED[type]}}
    : catalogs;
  const aliases = {fullbring: /^(soul manifestation|manifestation of the soul|fullbring)$/i,
    sacred: /^(heilige kunst|heilige kunst \(sacred arts\)|heilige bogen|heilige bolgen)$/i,
    schrift: /^schrift$/i};
  return items.filter(item => item.type === "power").flatMap(item => {
    const group = Object.keys(powers).find(key => aliases[key].test(item.name.trim()));
    if (!group) return [];
    const {label, entries, inherited} = powers[group];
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
    const quoteEffect = min => {
      const ranks = [...slotLevels, min].sort((a,b) => a-b);
      for (let next = Math.max(level, min); next <= Math.max(level, budget.powerLimit); next++) {
        if (ranks.length > slotsAt(next) ||
            (group !== "schrift" && !ranks.every((rank, index) => rank <= next - ranks.length + index + 1))) continue;
        const points = powerPointCost({type: "power", system: {level: next,
          purchaseAdjustment: item.system.purchaseAdjustment}}) - powerPointCost(item);
        return {level: next, points, affordable: points === 0 || budget.powerSpent + points <= budget.powerTotal};
      }
      return null;
    };
    const rows = entries.map(([id, name, min, page, prerequisite]) => {
      const dependencies = prerequisite?.split("&") ?? [];
      const prerequisitesMet = dependencies.every(part => part.split("|").some(has));
      const required = dependencies.map(part => part.split("|").map(key => names.get(key) ?? key.replace(/^@/, "")).join(" or ")).join(" and ");
      const learned = selected.has(id);
      const quote = !learned && prerequisitesMet ? quoteEffect(min) : null;
      return {id, name, min, page, required, learned, tiered: group !== "schrift",
        quote, canLearn: Boolean(quote?.affordable),
        dormant: learned && (level < min || !prerequisitesMet || (group === "fullbring" && !unlocked && (min >= 6 || id.endsWith("-6") || id.endsWith("-7") || id.endsWith("-9"))))};
    }).sort((a,b) => a.min-b.min);
    return [{id: item.id, label, rows, inherited, level, slots, used: slotLevels.length,
      selected: [...selected], extra, allowInherited: group !== "schrift", quoteEffect,
      choices: rows.filter(row => row.canLearn)}];
  });
}
