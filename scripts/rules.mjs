export const ATTRIBUTES = {
  strength: "Strength", dexterity: "Dexterity", agility: "Agility",
  perception: "Perception", intelligence: "Intelligence", vigor: "Vigor", spirit: "Spirit"
};

export const COMBAT = {
  melee: ["Melee Combat", "strength"], ranged: ["Ranged Combat", "dexterity"],
  dodge: ["Dodge", "agility"], read: ["Read Movement", "perception"]
};

export const EXPERTISE = {
  acrobatics: ["Acrobatics", "agility"], athletics: ["Athletics", "strength"],
  concentration: ["Concentration", "intelligence"], control: ["Control", "intelligence"],
  culture: ["Culture", "intelligence"], deception: ["Deception", "intelligence"],
  eloquence: ["Eloquence", "perception"], escape: ["Escape", "dexterity"],
  mechanisms: ["Mechanisms", "intelligence"], medicine: ["Medicine", "intelligence"],
  sciences: ["Natural Sciences", "intelligence"], occultism: ["Occultism", "intelligence"],
  readiness: ["Readiness", "perception"], search: ["Search", "perception"],
  stealth: ["Stealth", "agility"]
};

export const LINEAGES = ["Shinigami", "Hollow", "Arrancar", "Human", "Fullbringer", "Quincy",
  "Shaman", "Adze", "Templar", "Dragon", "Custom"];

export const ACTIONS = ["", "Standard", "Move", "Partial", "Complete", "Reaction", "Free"];

export const PASSIVE_STATS = {
  hardness: "Body Hardness", vitality: "Maximum Vitality", reiatsu: "Maximum Reiatsu",
  initiative: "Initiative", melee: "Melee Combat", ranged: "Ranged Combat",
  dodge: "Dodge", read: "Read Movement"
};

export function passiveBonuses(items, bankai) {
  const stats = Object.fromEntries(Object.keys(PASSIVE_STATS).map(key => [key, 0]));
  let bankaiAbsorption = 0;
  const powerLevels = new Map([...items].filter(item => item.type === "power").map(item => [item.id, item.system.level]));
  for (const item of items) {
    const data = item.system;
    const p = data?.passive;
    if (!p?.enabled || data.destroyed || (item.type === "equipment" && !data.equipped)) continue;
    const level = p.powerId ? powerLevels.get(p.powerId) ?? -1 : data.level;
    if (level < p.minimumLevel || (p.requiresBankai && !bankai)) continue;
    for (const key of Object.keys(stats)) {
      if (key === "hardness") stats[key] = Math.max(stats[key], p[key]);
      else stats[key] += p[key];
    }
    if (bankai && level >= p.absorptionLevel) {
      bankaiAbsorption = Math.max(bankaiAbsorption, level * p.absorptionPerLevel);
    }
  }
  return {...stats, bankaiAbsorption};
}

export function incomingDamage({base, degree, fixed, hardness, ignoredHardness, absorption}) {
  const effective = Math.max(0, hardness - ignoredHardness);
  const total = Math.max(0, base - effective) * degree + Math.max(0, fixed - 2 * effective);
  const absorbed = Math.min(total, absorption);
  return {absorbed, vitality: total - absorbed};
}

export function derive(system, passive = passiveBonuses([], false)) {
  const attr = system.attributes;
  const combat = Object.fromEntries(Object.entries(COMBAT).map(([key, [,attribute]]) =>
    [key, system.combatBase[key] + attr[attribute] + passive[key]]));
  const expertise = Object.fromEntries(Object.entries(EXPERTISE).map(([key, [,attribute]]) =>
    [key, Math.ceil(attr[attribute] / 2) + system.expertiseRanks[key]]));
  return {combat, expertise, initiative: attr.agility + expertise.readiness + system.initiativeBonus + passive.initiative,
    vitalityMax: Math.max(1, 10 + 3 * attr.vigor + 5 * system.campaignLevel + system.vitalityBonus + passive.vitality),
    reiatsuMax: Math.max(0, 10 + 3 * attr.spirit + system.reiatsuBonus + passive.reiatsu)};
}

export function vitalityState(value) {
  if (value > 0) return "Conscious";
  if (value === 0) return "Incapacitated";
  if (value >= -10) return "Unconscious";
  if (value >= -20) return "Dying";
  return "Dead";
}

export function checkResult(dice, accuracy, difficulty) {
  if (dice >= 15) return "Automatic success";
  if (dice <= 3) return "Automatic failure";
  if (difficulty == null) return "";
  return dice + accuracy >= difficulty ? "Success" : "Failure";
}

export function applyLethalDamage(vitality, amount) {
  return vitality > 0 ? Math.max(0, vitality - amount) : vitality - amount;
}

// Core, pp. 254–255. Only the unmodified dice determine the damage degree.
export function attackDamage({dice, attribute, weaponDamage, bonus, critical, fixed}) {
  if (dice < 4) return {base: 0, degree: 0, damage: 0};
  const base = Math.max(0, Math.ceil(attribute / 2) + weaponDamage + bonus);
  const degree = dice >= critical ? 4 : dice >= 12 ? 3 : dice >= 9 ? 2 : 1;
  return {base, degree, damage: base * degree + fixed};
}
