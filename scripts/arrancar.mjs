export const HOLLOW_FORM_BONUSES = {
  strength: "+4 Strength",
  damage: "+2 base attack damage",
  attack: "+1 attack accuracy",
  defense: "+1 defense accuracy",
  difficulty: "+1 technique difficulty",
  hardness: "+1 Body Hardness (stacks only with Hierro)",
  movement: "+5 m movement"
};

export const SECOND_STAGE_BONUSES = {
  ...HOLLOW_FORM_BONUSES,
  accelerated: "Accelerated (+2 to Feint instead if you have High Speed)",
  vitality: "+3 Vitality per power level",
  reiatsu: "+3 Reiatsu per power level",
  difficultyScaling: "+1 effect difficulty per 2 power levels"
};

export function arrancarReleases(system, items) {
  if (system.lineage !== "Arrancar") return null;
  const config = system.arrancarRelease;
  const powers = items.filter(item => item.type === "power");
  const power = config.power
    ? powers.find(item => item.id === config.power)
    : powers.find(item => /^(zanpakuto|resurreccion)(?:$|\s|:)/i.test(
      item.name.normalize("NFD").replace(/\p{Diacritic}/gu, "")));
  const level = power?.system.level ?? 0;
  const eligible = level >= 3;
  const secondEligible = level >= 8 && Boolean(config.hollowForm);
  const hollowChoices = [config.firstBonus, config.secondBonus].filter(Boolean);
  const hollowReady = !config.hollowForm || (hollowChoices.length === 2 && new Set(hollowChoices).size === 2);
  const secondReady = secondEligible && Boolean(config.secondStage) && hollowReady &&
    Boolean(config.stageBonus) && !hollowChoices.includes(config.stageBonus);
  return {level, eligible, secondEligible, hollowReady, secondReady,
    powers: Object.fromEntries([["", "Auto-detect Zanpakutō or Resurrección"],
      ...powers.map(item => [item.id, `${item.name} (Lv. ${item.system.level})`])]),
    hollowBonuses: {"": "Choose a bonus", ...HOLLOW_FORM_BONUSES},
    stageBonuses: {"": "Choose a bonus", ...Object.fromEntries(Object.entries(SECOND_STAGE_BONUSES)
      .filter(([key]) => !hollowChoices.includes(key)))}
  };
}
