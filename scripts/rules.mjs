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

export function passiveBonuses(items, bankai, form = bankai ? "bankai" : "sealed") {
  const stats = Object.fromEntries(Object.keys(PASSIVE_STATS).map(key => [key, 0]));
  let bankaiAbsorption = 0;
  const powerLevels = new Map([...items].filter(item => item.type === "power").map(item => [item.id, item.system.level]));
  for (const item of items) {
    const data = item.system;
    const p = data?.passive;
    if (!p?.enabled || data.destroyed || (item.type === "equipment" && !data.equipped)) continue;
    const level = p.powerId ? powerLevels.get(p.powerId) ?? -1 : data.level;
    if (level < p.minimumLevel || (p.requiresBankai && !bankai) || (p.release && p.release !== form)) continue;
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

export function releaseForm(system) {
  if (system.customFormActive) return "custom";
  if (system.fullbringActive) return "fullbring";
  if (system.vollstandigActive) return "vollstandig";
  if (system.segundaActive) return "segunda";
  if (system.resurreccionActive) return "resurreccion";
  if (system.bankaiActive) return "bankai";
  return system.shikaiActive ? "shikai" : "sealed";
}

export function isZanpakuto(item) {
  return item?.type === "power" && (Boolean(item.system.zanpakuto?.weaponType) ||
    /^(zanpakut[oōu]+)(?:$|\s|:)/i.test(item.name));
}

export function supportsItemProfiles(item) {
  return ["power", "equipment", "lineage"].includes(item?.type);
}

export function itemReleaseProfile(items, form) {
  if (form === "sealed") return null;
  const source = [...items].find(item => supportsItemProfiles(item) &&
    item.system.zanpakuto?.useProfiles && !item.system.destroyed);
  return source?.system.zanpakuto.forms?.[form] ?? null;
}

export function derive(system, passive = passiveBonuses([], false), form = system.releases?.[releaseForm(system)]) {
  const base = Object.fromEntries(Object.entries(system.attributes).map(([key, value]) =>
    [key, Math.max(0, value + (form?.attributes[key] ?? 0))]));
  const size = system.creatureSize ?? {};
  const attr = {...base, strength: Math.max(0, base.strength + (size.strength ?? 0)),
    vigor: Math.max(0, base.vigor + (size.vigor ?? 0))};
  const combat = Object.fromEntries(Object.entries(COMBAT).map(([key, [,attribute]]) =>
    [key, system.combatBase[key] + base[attribute] + passive[key] + (form?.[key] ?? 0)]));
  const expertise = Object.fromEntries(Object.entries(EXPERTISE).map(([key, [,attribute]]) =>
    [key, Math.ceil(base[attribute] / 2) + system.expertiseRanks[key] + (key === "stealth" ? size.stealth ?? 0 : 0)]));
  return {attributes: attr, combat, expertise, initiative: attr.agility + expertise.readiness + system.initiativeBonus + passive.initiative + (form?.initiative ?? 0),
    vitalityMax: Math.max(1, 10 + 3 * attr.vigor + 5 * system.campaignLevel + system.vitalityBonus + passive.vitality + (form?.vitality ?? 0)),
    reiatsuMax: Math.max(0, 10 + 3 * attr.spirit + system.reiatsuBonus + passive.reiatsu + (form?.reiatsu ?? 0))};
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

export function powerPointCost(item) {
  if (item.type === "power") return Math.max(0, (item.system.level ?? 0) + (item.system.purchaseAdjustment ?? 0));
  return item.type === "aptitude" && item.system.aptitudeFunding === "paid" ? 2 : 0;
}

export function purchaseIssue(budget, before, after) {
  const old = before?.system;
  const next = after.system;
  if (after.type === "power" && next.level > budget.powerLimit && next.level > (old?.level ?? 0)) {
    return `Power level limit is ${budget.powerLimit}.`;
  }
  if (after.type === "aptitude" && next.aptitudeFunding === "free" &&
      old?.aptitudeFunding !== "free" && budget.freeAptitudes >= 3) {
    return "All three free aptitude slots are occupied.";
  }
  const increase = powerPointCost(after) - (before ? powerPointCost(before) : 0);
  if (increase > 0 && budget.powerSpent + increase > budget.powerTotal) return "Insufficient power points.";
  return null;
}

// Core evolution table, pp. 17–21. The prose on p. 20 conflicts with its table.
export function advancement(system, items) {
  const cl = system.campaignLevel;
  const powerBudget = Math.max(0, cl < 4 ? 0 : 2 * (cl - 2) + (cl >= 20 ? 4 : 0));
  const entries = [...items];
  const powerSpent = entries.reduce((total, item) => total + powerPointCost(item), 0);
  const freeAptitudes = entries.filter(item => item.type === "aptitude" && item.system.aptitudeFunding === "free").length;
  const sum = values => Object.values(values).reduce((total, value) => total + value, 0);
  return {
    powerSpent, freeAptitudes,
    powerTotal: powerBudget + (system.powerBudgetAdjustment ?? 0),
    powerLimit: Math.floor(cl / 2),
    attributeSpent: sum(system.attributes),
    attributeTotal: Math.max(0, 6 * (cl - 2)),
    expertiseSpent: sum(system.expertiseRanks),
    expertiseTotal: Math.max(0, 4 * (cl - 2))
  };
}

// Attack-versus-defense is ordered. A critical hit prevents a defense roll.
export function opposedDefense({attackDice, attackAccuracy, defenseDice, defenseAccuracy, critical = 15}) {
  if (attackDice >= critical) return "Critical hit · Defense unavailable";
  if (attackDice <= 3 || defenseDice >= 15) return "Defense succeeds automatically";
  if (defenseDice <= 3) return "Defense fails automatically";
  const difference = (defenseDice + defenseAccuracy) - (attackDice + attackAccuracy);
  if (difference === 0 && defenseAccuracy === attackAccuracy) return "Tie · Reroll";
  const wins = difference === 0 ? defenseAccuracy > attackAccuracy : difference > 0;
  return wins ? "Defense succeeds" : "Defense fails";
}
