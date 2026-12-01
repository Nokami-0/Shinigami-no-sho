const FULLBRINGER = [
  {id: "soul", name: "Soul Manifestation", type: "power", page: "211–221",
    description: "Build a Fullbring around a Vector Object using the chosen type. Release and select effects using the Zanpakutō rules with the Fullbringer exceptions on p. 212."},
  {id: "bringerLight", name: "Bringer Light", type: "technique", page: "211",
    description: "Fullbringer version of Quick Movement. Use the Basic Techniques rules."}
];

const QUINCY = [
  {id: "sacredArts", name: "Heilige Kunst", type: "power", page: "226–229",
    description: "Quincy Sacred Arts. Choose from Kidō effects except Sleep and Sacrifice, and the Quincy-specific effects on pp. 226–228. Heilige Bogen enables its weapon effects."},
  {id: "blut", name: "Blut", type: "aptitude", page: "223",
    description: "Choose offensive or defensive Blut according to the aptitude rules.", requires: "Spirit or Control 8",
    qualified: ({spirit, control}) => Math.max(spirit, control) >= 8},
  {id: "artisan", name: "Quincy Artisan", type: "aptitude", page: "223",
    description: "Craft Quincy equipment using the rules on p. 223.", requires: "Mechanisms 8 and trained",
    qualified: ({mechanisms, trained}) => mechanisms >= 8 && trained},
  {id: "reishi", name: "Reishi Gathering", type: "aptitude", page: "224",
    description: "Gather ambient Reishi and resolve environment-dependent action and benefit choices using p. 224."},
  {id: "distribution", name: "Distribution", type: "aptitude", page: "225",
    description: "Share Reiatsu using the printed Distribution rules. Distributing Reiatsu requires Reishi Gathering Lv. 1."},
  {id: "schrift", name: "Schrift", type: "power", page: "229–230",
    description: "Build a letter-themed power around the character's personal concept. Passive effects are continuously active.",
    requires: "Control 12 and completed soul awakening",
    qualified: ({control, awakened}) => control >= 12 && awakened},
  {id: "ransoutengai", name: "Ransoutengai", type: "technique", page: "228",
    description: "Sustained movement action, personal, 10 Reiatsu. Follow the printed rules for acting below 0 Vitality.",
    requires: "Spirit or Control 14 and Heilige Bogen (Heilige Kunst) Lv. 6",
    qualified: ({spirit, control, sacredArts}) => Math.max(spirit, control) >= 14 && sacredArts >= 6,
    action: "Move", cost: 10}
];

function normalize(name) {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
}

function levelOf(items, names) {
  return Math.max(0, ...items.filter(item => item.type === "power" && names.includes(normalize(item.name)))
    .map(item => item.system.level));
}

export function humanLineage(system, items) {
  const fullbringer = system.lineage === "Fullbringer";
  if (!fullbringer && system.lineage !== "Quincy") return null;
  const catalog = fullbringer ? FULLBRINGER : QUINCY;
  const config = system.humanLineage;
  const sacredArts = levelOf(items, ["heilige kunst", "heilige kunst (sacred arts)", "heilige bogen", "heilige bolgen"]);
  const soul = levelOf(items, ["soul manifestation", "manifestation of the soul", "fullbring"]);
  const control = system.expertise.control;
  const attributes = system.effectiveAttributes;
  const blut = items.some(item => item.type === "aptitude" && /^blut(?:$|\s|\()/i.test(item.name));
  const context = {control, spirit: attributes.spirit, sacredArts, awakened: config.awakened,
    mechanisms: system.expertise.mechanisms, trained: system.expertiseRanks.mechanisms > 0};
  const entries = catalog.map(({qualified, ...entry}) => ({...entry,
    eligible: qualified ? Boolean(qualified(context)) : true,
    owned: items.some(item => item.type === entry.type && normalize(item.name) === normalize(entry.name)) ||
      (entry.id === "soul" && soul > 0) || (entry.id === "sacredArts" && sacredArts > 0) || (entry.id === "blut" && blut)
  }));
  return {fullbringer, entries, soul, completeEligible: soul >= 6, control, sacredArts,
    fullbringReady: soul >= 3 && (config.type === "Reconstruction" || Boolean(config.vector.trim())),
    vollstandigReady: control >= 14 && sacredArts >= 7 && blut && Boolean(config.focus.trim())};
}
