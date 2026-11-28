export const HOLLOW_STAGES = {
  base: "Base Hollow", gillian: "Gillian", adjuchas: "Adjuchas", vasto: "Vasto Lorde", arrancar: "Arrancar"
};
export const HOLLOW_ADAPTATIONS = {
  hide: "Armored Hide", reflexes: "Predator’s Reflexes", regeneration: "Rapid Regeneration"
};
export const HOLLOW_MASTERIES = {
  cero: "Perfected Cero", denial: "Predator’s Denial", recovery: "Devouring Recovery"
};
export const HOLLOW_SIZES = {
  Medium: {strength: 0, vigor: 0, stealth: 0, movement: 0, reach: 1},
  Large: {strength: 1, vigor: 1, stealth: -1, movement: 3, reach: 2},
  Huge: {strength: 3, vigor: 3, stealth: -2, movement: 6, reach: 3}
};

export function hollowProgress(system) {
  const h = system.hollow;
  if (!h?.enabled) return null;
  const {stage, hunger, feedings, attempted, mindless, fedThisScene} = h;
  const active = !mindless && stage !== "arrancar";
  return {
    ...h, label: HOLLOW_STAGES[stage], trackHunger: stage === "adjuchas",
    warned: stage === "adjuchas" && hunger >= 7,
    regressionDue: stage === "adjuchas" && hunger >= 14,
    canFeed: active && ["adjuchas", "gillian"].includes(stage) && !fedThisScene,
    canEvolve: active && (
      (stage === "base" && system.campaignLevel >= 8) ||
      (stage === "gillian" && system.campaignLevel >= 12 && feedings >= 3) ||
      (stage === "adjuchas" && system.campaignLevel >= 16 && feedings >= 3 && !attempted && hunger < 14)),
    canBreakMask: active && stage !== "base" && !(stage === "adjuchas" && hunger >= 14),
    adaptationLabel: ["adjuchas", "vasto"].includes(stage) ? HOLLOW_ADAPTATIONS[h.adaptation] : "",
    masteryLabel: stage === "vasto" ? HOLLOW_MASTERIES[h.mastery] : "",
    naturalDamage: ["gillian", "adjuchas", "vasto"].includes(stage) ? 1 : 0
  };
}
