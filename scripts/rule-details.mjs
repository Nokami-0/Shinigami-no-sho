// Table summaries for the English 4.5 core rules. Page references remain on catalog entries.
export const APTITUDE_DETAILS = {
  Acuity: "Use Dexterity instead of Strength for melee accuracy with light weapons, unarmed attacks, touch techniques and other eligible attacks. Damage is unchanged. It also works for eligible Blocks. At Dexterity 7, repurchase to use Dexterity for damage with eligible light or medium weapons.",
  Ambidexterity: "Use paired, dual, light or eligible ranged weapons together and add their weapon damage. Different weapons must share a damage attribute, critical range and accuracy. Dual Zanpakutō grants +1 to Block. Repurchase at Strength or Dexterity 12 for +1 damage.",
  "Attack In Motion": "Split movement around an attack within your normal movement budget. You cannot reverse direction, combine it with Charge, or use it against a foe already engaged with you. With Multiple Attack you can move between attacks, at most twice per round.",
  Shooter: "Choose bows for +1 weapon damage or simple thrown weapons for +3 weapon damage on ranged attacks. This applies to attacks that use weapon damage.",
  "Deceptive Target": "Spend a Move action beside an enemy to gain partial cover from their body until your next turn starts or they move away. Incompatible with Defensive Combat while active.",
  "Defensive Combat": "Declare before a melee attack or touch technique. Take −2 attack accuracy and gain +3 Dodge until your next turn. Incompatible with maneuvers that grant attack accuracy bonuses.",
  Standing: "Stand with a Partial action instead of a Move action. Acrobatics’ Quick Stand becomes a Free action.",
  Diligent: "Gain +3 initiative. Once per scene you can reroll initiative, including a tiebreak, and must keep the second roll.",
  "Point-Blank Shot": "When an opponent hinders a ranged attack in melee, test Sleight of Hand against 3 + the highest opposing melee combat score in range. Success avoids the melee penalties. On failure the foe diverts your aim and nobody is hit.",
  "Exert Pressure": "Unlocks Release Spiritual Pressure. Repurchase at Control or Spirit 14 and choose the Crushing or Intimidating improvement."
};

export const EFFECT_DETAILS = {
  "kido-cannon": "Hadō. Standard action, common range, one target, instantaneous. Base damage is twice the power level used. Minimum 1 Reiatsu.",
  "kido-to": "Bakudō. Standard action, common range, one target, concentration, 1 Reiatsu. The target cannot Block. On a hit it takes no damage but has weakened attack and defense. It can destroy the restraints or try Strength, Escape or Spirit as a Partial action.",
  "kido-ray": "Hadō. A lightning strike deals twice the power level used. An ordinary weapon or unarmed Block cannot stop it. Higher evolutions add multiple bolts or a stronger single bolt.",
  "kido-restrictive": "Bakudō. Standard action, common range, circle, continuous. Slows grounded creatures in the area. An affected creature can use a Free Strength or Escape check on its turn to move normally until turn end. Area attacks clear the effect until its level 9 evolution.",
  "kido-repulsion": "Bakudō. Reaction, touch, instantaneous, 2 Reiatsu. Pay before an Anticipate check against a melee attack. Success moves the attacker back 1 m and deals no damage or knockdown.",
  "kido-sleep": "Bakudō. Standard action, common range, one target. Failed Intelligence resistance causes fatigue, then unconsciousness after five rounds. Repeat resistance each round with the difficulty falling by 1 per retry. Damage or physical assistance wakes the target.",
  "kido-barrier": "Bakudō. Move action, common range. Make a wall or half-cylinder at half the normal size with standard hardness. It needs space from the attacker and cannot stop a melee attack. Pay its cost before the defense check, which gains +2 accuracy. Damage over hardness carries through if it breaks.",
  "kido-barrier-6": "The barrier can form an enclosed dome. To use it to trap a foe, take a Standard action and make the ranged combat check at −2.",
  "kido-barrier-9": "The barrier gains another 2 hardness.",
  "kido-cloud": "Standard action, common range, concentration. A cone settles into a circle at twice normal diameter. At the start of their turns, creatures inside test Stamina at standard difficulty −2 or take 1 fixed damage per level used and become Slowed. The caster is immune. Wind and explosions can wear away the cloud’s hardness.",
  "kido-destructive": "Hadō. Standard action, common range, cone, instantaneous. Apply standard power damage to targets in the cone.",
  "kido-destructive-7": "After Dodge or Anticipate, even a successful defender must pass Acrobatics or take degree 1 residual damage. Accelerated targets pass automatically.",
  "kido-destructive-10": "Residual damage becomes degree 2 if the original attack rolled at least degree 2.",
  "kido-communication": "Bakudō. Standard action, touch, continuous. Creates a telepathic network holding up to the power level in participants. Enchantment removes the distance limit when the caster knows each participant’s location.",
  "kido-current": "Hadō. Standard action, common range, wave, instantaneous. Deals standard power damage. A failed Stamina check at standard difficulty −2 pushes a target to the wave’s end. Impact with a blocking obstacle adds +1 bludgeoning damage.",
  "kido-current-8": "A target that fails resistance and hits an obstacle is also Stunned until the end of its next turn.",
  "kido-flammable": "Bakudō. Move action, common range, circle, instantaneous. Spend 3 Reiatsu plus the ignition effect cost. The substance itself deals no damage and amplifies a subsequent ignition attack."
};
