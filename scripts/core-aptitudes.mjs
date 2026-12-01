import {COMBAT, EXPERTISE} from "./rules.mjs";

const APTITUDES = [
  ["Acuity", 50, "Dexterity 3"],
  ["Ambidexterity", 51, "Hand-to-hand combat or ranged combat 12"],
  ["Attack In Motion", 51, "Agile 4"],
  ["Shooter", 52, "Dexterity 12"],
  ["Deceptive Target", 52, "Agility 9, Reflexes"],
  ["Defensive Combat", 52, "Hand-to-hand combat 9"],
  ["Standing", 53, ""],
  ["Point-Blank Shot", 53, "Dexterity 11"],
  ["Diligent", 53, ""],
  ["Risk Avoidance", 54, "Reflexes, Dodge 11"],
  ["Warrior", 55, "Strength or Dexterity 10"],
  ["Acrobatic Wrestlist", 55, "Acrobatics 12, Blind Spot"],
  ["Gun-Fu", 57, "Acuity, Ranged Combat 13"],
  ["Blind Spot", 58, "Agility 6 or Sleight of Hand 6"],
  ["Iron Fist", 58, "Strength 2"],
  ["Reflexes", 58, ""],
  ["Fast Pickup", 58, "Agile 10"],
  ["Long Shot", 59, "Dexterity 12"],
  ["Precise Shot", 59, "Dexterity 9"],
  ["Wear Heavy Armor", 60, "Strength 10 or Stamina 15"],
  ["Aggressive Grab", 60, "Fighter or Warrior"],
  ["Stunning Attack", 61, "Strength 12"],
  ["Spinning Attack", 61, "CC 8"],
  ["Multiple Attack", 62, "CC or CD 11"],
  ["Powerful Attack", 62, "CC 7"],
  ["Reverse Struggle", 64, "CC 14; Blind Spot"],
  ["Debilitating Blow", 64, "CC 10, specialist"],
  ["Scam In Sight", 64, "CC 11"],
  ["Aggressive Takedown", 65, "Fighter, Swordsman, or Warrior"],
  ["Aggressive Disarmament", 65, "Fighter, Swordsman, or Warrior"],
  ["Remote Disarm", 65, "Ranged Combat 11"],
  ["Arrow To The Knee", 66, "Ranged Combat 11"],
  ["Follow Shadow", 66, "Throw, Attack in Motion"],
  ["Sharp Aim", 67, "Dexterity 12, Long Shot"],
  ["Vital Sight", 67, "Dexterity 12, Long Shot"],
  ["Stop Transformation", 67, "Agility or Perception 11, Diligent"],
  ["Grab Punch", 68, "Fighter"],
  ["Exert Pressure", 69, "Control or Spirit 12"],
  ["Deep Illusion", 70, "Intelligence 5"],
  ["Constant Release", 71, "Zanpakutou 3; Expanded Reiatsu (aptitude)"],
  ["Extended Release", 71, "Constant Release, Zanpakutou 6"],
  ["Mirage", 71, "Intelligence 2"],
  ["Sensor", 72, "Search for 10"],
  ["Subtype", 76, "Zanpakutou 1 or Soul Manifestation 1"],
  ["Doctor", 78, "Medicine 7"],
  ["Chemical", 78, "Intelligence 8"]
];

const ALIASES = {
  agile: "agility", stamina: "vigor", cc: "melee", cd: "ranged",
  "hand-to-hand combat": "melee", "melee combat": "melee",
  "ranged combat": "ranged", kidou: "kido", zanpakutou: "zanpakuto"
};

function normalized(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
}

function requirementMet(requirement, system, items) {
  const clean = normalized(requirement).replace(/\s*\(aptitude\)$/, "").replace(/^search for /, "search ");
  const rank = /^(.*?)(?: level)? (\d+)$/.exec(clean);
  if (!rank) return items.some(item => item.type === "aptitude" && normalized(item.name) === clean);
  const key = ALIASES[rank[1]] ?? rank[1];
  const needed = Number(rank[2]);
  const combat = COMBAT[key];
  const expertise = EXPERTISE[key];
  const score = system.attributes[key] ?? (combat
    ? system.combatBase[key] + system.attributes[combat[1]]
    : expertise ? Math.ceil(system.attributes[expertise[1]] / 2) + system.expertiseRanks[key] : undefined);
  return score !== undefined ? score >= needed : items.some(item => item.type === "power" &&
    normalized(item.name) === key && item.system.level >= needed);
}

export function coreAptitudes(system, items) {
  return APTITUDES.map(([name, page, requires]) => {
    const eligible = !requires || requires.replace(/Fighter, Swordsman, or Warrior/i, "Fighter or Swordsman or Warrior").split(/\s*[;,]\s*/)
      .every(clause => {
        const alternatives = clause.split(/,\s*|\s+or\s+/i);
        const rank = / (\d+)$/.exec(alternatives.at(-1));
        return alternatives.some(part => requirementMet(rank && !/\d$/.test(part) ? part + rank[0] : part, system, items));
      });
    return {name, page, requires, eligible, owned: items.some(item => item.type === "aptitude" && normalized(item.name) === normalized(name))};
  });
}
