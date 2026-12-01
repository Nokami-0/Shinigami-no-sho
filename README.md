# Shinigami no Sho

An unofficial Foundry VTT game system for the English *Shinigami no Sho 4.5* rulebook and *The World Beyond the East*. Targets Foundry VTT v13 and v14. Live Foundry verification is pending. AI assisted with implementation.

## Install

1. Stop Foundry if it is running, and create `shinigami-no-sho` in your Foundry User Data `Data/systems` directory and extract the ZIP contents into that folder.
2. Check that `Data/systems/shinigami-no-sho/system.json` exists.
3. Start Foundry and create a world with **Shinigami no Sho** as the game system.
4. Create a Character or NPC from the Actors tab. Drag entries from the **Shinigami no Sho 4.5** and **The World Beyond the East** compendiums onto an editable sheet.

For a manifest install, open **Setup → Game Systems → Install System** and paste `https://raw.githubusercontent.com/Nokami-0/Shinigami-no-sho/main/system.json` into the Manifest URL field.

## First session

Create a Character or NPC, set the campaign level and enter the attributes. A new campaign level 4 actor with Vigor 0 and Spirit 0 starts at 30 Vitality and 10 Reiatsu. Put the actor’s token on a scene and add it to combat to roll initiative. Click an attribute on the sheet to roll a check, then drag a power from a compendium and open it to review its effect before spending Reiatsu.

## Actor sheet tabs

The lineage selector changes the sheet accent, lineage tab, and Powers tab label. Each lineage has its own saved notes and relevant compendium shortcuts. Hollow evolution uses the Hollow evolution tab. Shinigami configure Shikai and Bankai under Zanpakutō. Arrancar configure Resurrección in its own tab, using the same stat and scene token controls and resolving the release requirements and costs at the table. Custom actors can configure all three forms.

The header keeps Vitality, Reiatsu, initiative and Dodge visible. Main opens to attributes, combat skills and expertise. Combat holds actions, reactions and conditions. Aptitudes tracks free slots and purchased aptitudes. Powers holds the shared pool, owned powers and learned-effect pickers. The lineage tab holds progression and release profiles. Techniques and Inventory contain editable items. Databook holds profile, armament and biography. Settings holds adjustments and notes. Use Browse entries to attach catalog items, or New custom to create an original item.

## Passive effects

Enable **Apply passive effects** on an item and enter the modifiers it grants. Equipment applies its modifiers while equipped. Use **Level source** to link an effect to another Power on the same actor, or leave it on the effect's own level. The highest Body Hardness applies. Supported numeric modifiers also include maximum Vitality, maximum Reiatsu, initiative, and the four combat accuracies.

The Passive Effects compendium contains **Armor (Zanpakutō)**. Add it to an actor and link its level to their Zanpakutō power. At level 2 it grants Hardness 1. From level 6, the **Bankai** button grants twice the power level as absorption and marks equipped items tagged **Worn armor** destroyed. Confirm Bankai's own costs separately. **Apply incoming attack** applies hardness before damage degree and spends Bankai absorption before damaging Vitality. **Lethal damage** remains available to enter a final Vitality loss directly.

## Advancement and combat resolution

The Powers tab totals owned Power levels and purchased aptitudes against the normal Campaign Level budget. Use **Upgrade** to spend an available point within the power-level cap. Set item cost adjustments for discounted or free levels, and the actor's budget adjustment for alternate advancement. Because the prose and table disagree, the normal power budget follows the evolution table and its Captain-Commander exception. The Main tab displays attribute and purchased expertise totals.

For Block or Anticipate, enter the attacker's raw dice, final accuracy and critical threshold to resolve the opposition. Leaving the attack dice blank produces a defense roll for manual comparison. Use the separate bleeding stack and dying controls to resolve their effects. The Mechanics Guide compendium lists covered systems and their rules references. Lineage-specific powers, custom Effects, and optional variants still require rules judgment.

## Shikai and Bankai forms

Use Powers → Zanpakutō effects to learn or record an effect, then choose **Assign form** to give it a technique name and assign it to Shikai, Bankai, or both. Learned effects default to Shikai. The **Use effect** button is available only during its assigned release and prompts for Reiatsu. Body Armor applies automatically in its assigned form. The Bankai Armor evolution is Bankai-only. Resolve other effect outcomes with the printed rules, or use configured numeric passives for supported modifiers.


Open the actor's Zanpakutō power item in Powers to set its sealed weapon type and damage. Selecting a weapon type locks it. Customize both release profiles and enable **Use this item's release profiles on the actor** to apply those settings during transformation. Actors can keep using their existing lineage-tab profiles by leaving the item option off. Numeric passive modifiers can use a linked power level and apply in any form or a specific form. Rules written in the Effects and appearance field are table references.


Configure each form in the lineage tab. Enter a Foundry token image path and optional grid width and height, then set any stat modifiers granted by the release. The header buttons activate Shikai, advance into Bankai, or seal the Zanpakutō. Each form uses its own modifier set. These buttons apply and undo token appearance on the linked tokens in the current scene, or on the specific unlinked token whose sheet is open. The token remains at its current position and retains its combatant. With multiple scenes, apply the same current form again on the relevant scene to sync its tokens.

Resolve release action, Reiatsu cost, eligibility, and duration at the table. Use the release button to record the form after resolving those rules. Sealing restores the saved token art and size.

## Fullbringer and Quincy

The Fullbring and Quincy arts tabs show available lineage entries and prerequisites. Buy an eligible power at level 1 with 1 shared power point, then use Powers → Upgrade for later levels. Eligible aptitudes use one of the three free aptitude slots or cost 2 points from that same pool. For existing aptitude items, set Aptitude funding to a free slot, purchased, or granted according to the character build. Draft powers start at level 0. Rules that grant discounted levels still use the item’s Power point cost adjustment. Fullbringers can record a Vector Object, type and completion trial, and configure a Fullbring form. Quincy can record a Schrift concept and ritual, check Sacred Form prerequisites and configure Vollständig. Form profiles control the token and saved modifiers. The effects list on each lineage tab shows the relevant effects and printed pages once its parent power is on the actor. Fullbring effects are grouped by type; Heilige Kunst and Schrift use separate lists. Select effects on the parent power. The effect picker offers effects when the actor already meets the listed requirements and has an eligible slot at the current power level. Upgrade the parent power separately with Power Points. Learning in an open slot costs no extra points. Removing an effect leaves the purchased power levels in place. Schrift gets one slot per three levels, up to three. Shared inherited effects can be recorded by name and printed level; confirm permission for the specific effect with the core rules. The listed options summarize core pp. 211–242. Resolve individual effect choices, duration, activation costs, temporary resources and special equipment exceptions at the table.

## Assigning effects to forms

Go to **Powers**, learn or record an effect, then click **Assign form**. Each actor sees their own forms in the list. Arrancar release powers default to Resurrección, Soul Manifestation defaults to Fullbring, and ordinary powers such as Heilige Kunst and Schrift default to Any form. Actors with an enabled custom form can assign effects to it. An active effect can spend Reiatsu through **Use effect** only while available. Existing numeric item passives can be scoped to the same forms.

## Item-based form profiles

Power, equipment and lineage items can supply an actor’s form settings. Enable **Use this item's release profiles on the actor** on one item. The item displays the forms for its owner’s lineage, and the actor’s existing release buttons keep their normal requirements. Lineages without a built-in release can opt into a GM-defined Custom form through the same item checkbox. Choose a weapon type only for items that act as weapons. A saved weapon type is permanent. Numeric item passives can be scoped to the relevant form.

## Arrancar releases

On the Resurrección tab, select the actor's Zanpakutō power, or use auto-detection. The eligibility list checks power levels 3 and 8 and the learned Hollow Form prerequisite. Record purchased effects, choose the two distinct Hollow Form bonuses, then record Second Stage and choose a distinct extra bonus once eligible. Each form has a name, command, effect notes, token appearance and stat modifiers. Blank Segunda Etapa token settings inherit Resurrección settings. Activating Segunda Etapa requires active Resurrección and spends 1 Reiatsu. Apply selected bonuses through form modifiers or resolve them at the table, including any temporary resource subtraction on sealing. Release duration, the basic release cost and the Transformation action are tracked at the table. Core pp. 117–118, 121 and 134–135.

## At the table

- Mark Standard, Move and Partial actions as spent as needed. Complete spends Standard and Move. Reset the tracker once per new round. Free actions, reactions, swaps and rule exceptions are adjudicated at the table.
- Roll Attack calculates base damage and damage degree using core pp. 254–255. Equip a weapon to use its saved damage and critical threshold. Leave the defense difficulty blank for an opposed defense and apply the damage only if the attack hits. Review armor, bleeding, nonlethal damage, and technique-specific exceptions before applying damage.
- The Weapons and Armor and Combat Maneuvers compendiums add drag-and-drop entries. Rulebook Chapter Indexes gives printed page references for both PDFs.

- **Character profile**, **Armament and release**, and **Biography and traits** adapt the identity, weapon and narrative fields from the supplied Bleach character sheet. Use the existing gear, aptitude, power and technique lists for playable entries. This system uses Shinigami no Sho campaign levels, Vitality and Reiatsu. The PDF's D&D-style armor class, death saves and spell-slot mechanics require a different ruleset.

- Click an attribute, combat skill, or expertise name to roll. Set a situational modifier or a difficulty in the prompt. Leave the difficulty blank to compare rolls manually.
- Enter combat base scores and purchased expertise ranks in the editable fields. The adjacent totals update from the associated attributes. Combat uses the explicit formula on core page 23, since the character creation overview also prints a conflicting formula.
- Use the core Combat Tracker to roll initiative. Resolve tied initiatives and shared NPC initiative manually.
- The Vitality controls handle lethal damage, healing, stabilization and the dying bleed step. The hit that first reduces Vitality to 0 stops there. Use the **Bleed 2** button on the dying character’s turn when required. Roll the stabilization check before clicking **Stabilize**.
- Powers and techniques have a **Use** button. Enter or confirm the Reiatsu cost for that use. Apply the effect, targets and any sustained costs as described in the book. Use the editable current Vitality field for rule exceptions, and track nonlethal damage separately.
- Compendium entries summarize selected rules and cite their pages. Dragged entries are editable on the actor. The packs contain 86 item entries and two chapter indexes. The PDFs remain the reference for full rules, build requirements, effect selections and material outside these packs.

## Editing the system

The manifest is `system.json`. Data models and Foundry sheet behavior are in `scripts/system.mjs`, and formulas are in `scripts/rules.mjs`. Source JSON for both compendiums is in `content`. After editing a compendium source, use the Foundry CLI to rebuild into a clean target directory and replace the matching pack.

## Credits

Original *Shinigami no Sho* credits include Juan Pablo, Bruno Chagas (BrSama), Lucas (Tazrex), and the contributors credited in the supplied rulebooks. The core book credits Diego “Fesant” Silva for *Shinobi no Sho*, and *Bleach* is by Tite Kubo. Consult the original PDFs for their full credits and licensing notices. This fan implementation uses Foundry's built-in icons.

GMs can open a compendium actor and click **Import editable actor** to create and open a world copy. A world actor can be edited on its sheet with normal Foundry ownership permissions. The full actor sheet scrolls in short windows.

**The Hollow Expansion** compendium contains the progression reference. **Hollow Bestiary** includes all four encounter actors. Use Databook to manage feeding, hunger, trials, and masteries. A GM advances world days and resets scene uses manually.
