Okay, let's work on the equipment and the like leveling technique and mechanics to the game. I kind of want to use this style

System Architecture Prompt: Modular Gear-Mastery RPG Engine

Configuration (Edit Before Running)

- Target Stack / Language: [e.g., TypeScript / Three.js, C# / Unity, GDScript / Godot]
- Combat Pacing: [e.g., Turn-based, Active Timeline (ATB), or Real-Time 3D Action]
- Surge Trigger Rule: [auto_on_full | manual_bankable]
- World Terminology Mapping:
  - Mastery Points = [e.g., Resonance / AP]
  - Passive Budget = [e.g., Attunement / Focus]
  - Utility Stat = [e.g., Resolve / Spirit]
  - Overdrive State = [e.g., Surge / Awakening]
  - Gear Fusion = [e.g., Reforging / Synthesis]


---

Architectural Goal

Build a data-driven, deterministic RPG progression and combat logic module completely decoupled from rendering, UI, and 3D scene code. Every system below must feed into the others so gear, combat, party composition, and crafting operate as one unified loop.

Do not hardcode individual items, spells, or characters into logic functions. Separate static Definitions (JSON/data tables) from mutable Runtime State (character progression, active battle state).


---

Core Systems & Fantasy Logic Rules

1. Equipment-Driven Ability Mastery

Equipment is the primary skill tree, not just a stat container.

- Slots: Each character has configurable equipment slots (weapon, head, wrist, body, accessory).
- Item Payload: Every item definition contains:
  - Base combat stats (attack, defense, magicDefense) and stat bonuses (strength, magic, speed, resolve).
  - Elemental affinities (weak, resist, immune, absorb, and boost for +50% outgoing elemental damage).
  - 0..3 attached abilities (each tagged as action or passive).
  - Optional dormantStatus: { statusId, procChance } (inert by default).
- Archetype Filtering: Items are shared across the inventory pool, but each ability defines which character archetypes/classes can learn it. A character only sees and gains mastery for compatible abilities on their equipped gear.
- Dual Availability & Mastery Transition:
  - While an item is equipped, its compatible abilities are immediately usable (for action abilities) or toggleable (for passive abilities).
  - Earning Mastery Points from encounters increments character.masteryProgress[abilityId] for every compatible ability currently equipped.
  - Mastery thresholds can vary per character/archetype (requiredPoints[archetype]).
  - Once progress >= requiredPoints, the ability flips to permanentlyMastered = true and remains available even after unequipping the item.
  - Support a passive modifier hook (e.g., masteryGainMultiplier = 2.0) that accelerates Mastery Point acquisition.

2. Bounded Passive Allocation (Focus / Attunement Budget)

Prevent late-game passive bloat by forcing deliberate loadout choices.

- Mastered action abilities are always available in combat at no slot cost.
- passive abilities (whether permanently mastered or temporarily granted by equipped gear) are inactive by default and must be toggled ON.
- Each character has a maxFocusCapacity that increases on level-up.
- Each passive has a discrete focusCost scaled to its impact (e.g., utility/status procs: 2–4; major immunities/killers: 4–7; permanent auto-buffs: 9–15).
- Invariant: sum(activePassives.focusCost) <= character.maxFocusCapacity. Reject toggles that exceed capacity.
- Dormant Status Rule: A weapon's dormantStatus never triggers on standard attacks unless the character has the AwakenWeaponStatus passive toggled ON (which enables the weapon's flat procChance), or uses a specific weapon-art command designed to trigger it.

3. Gear-Influenced Permanent Stat Growth

Gear choices subtly shape long-term character growth.

- Maintain a hidden floating-point accumulator per primary stat (strength, magic, speed, resolve) on each character.
- Whenever a character levels up, read the stat bonuses on their currently equipped gear and add equippedStatBonus * GROWTH_FACTOR (default 1 / 32, configurable) to the permanent accumulator.
- The integer floor of the accumulator permanently adds to the character's base stat, even after the gear is unequipped. Expose this cleanly in state so the UI can optionally show growth bonuses.

4. Two-Stage Combat Math & Utility Stat

Keep weapon upgrades, stats, and tactical modifiers multiplicative and legible.

- Two-Stage Damage Formula:
  - Base = max(1, AttackPower - TargetDefense) (or SpellPower - TargetMagicDefense).
  - Bonus = PrimaryStat + randomInt(0, floor((AttackerLevel + PrimaryStat) / 8)).
  - Apply tactical modifiers (protect, shell, rowPenalty, manualMultiTargetSplit) to Bonus (e.g., halving Bonus), and elemental multipliers (Weak: 1.5x, Resist: 0.5x, Immune: 0x, Absorb: -1.0x, GearBoost: 1.5x) to the result.
  - FinalDamage = floor(Base * ModifiedBonus * ElementalMultiplier).
- Positional / Stance Mitigation: Support a front vs back stance (or proximity/range check in 3D). Back/defensive stance reduces incoming and outgoing standard melee damage unless bypassed by ranged weapon tags, magic, or a LongReach passive.
- Utility Stat (Resolve): Rather than leaving a dump stat, route secondary combat timers through Resolve:
  - Status effect duration and resist scaling.
  - Periodic healing/damage tick rates.
  - Overdrive/Surge gauge fill rate on taking damage and drain rate while active.
  - Counter-attack and steal/proc interactions.

5. Asymmetric Characters, Party Synergy & Surge State

- Cross-Character Synergy Evaluator: Implement a reactive rule system that inspects the active party roster and live status conditions.
  - Example pattern: If Character A (martial) and Character B (caster) are both in the active party and Character B is neither incapacitated nor silenced, Character A dynamically unlocks an "Infused Strike" menu populated by Character B's currently known elemental spells.
  - Executing an Infused Strike calculates Base = WeaponAttack + SpellPower - TargetDefense, inherits the spell's element, and consumes only Character A's resource. If Character B is silenced or knocked out mid-battle, the menu dynamically locks.
- Surge (Overdrive) State:
  - Each character has a surgeGauge (0..100) that fills when taking damage (scaled by Resolve and optional passives).
  - Respect the configured Surge Trigger Rule: either trigger immediately upon reaching 100 (unbankable, drains per turn, resets on battle end) or allow manual activation.
  - While active, apply a character-specific rule mutation hook (e.g., doubleCast, attackPowerMultiplier, enhancedCaptureThreshold, echoingSummon) rather than just a generic flat stat buff.

6. Gear Upcycling (Reforging / Synthesis)

Give old mastered gear a sink so nothing becomes vendor trash.

- Define a ReforgeRecipe table: { id, inputItemA, inputItemB, goldCost, outputItem }.
- When evaluating a recipe, check whether any party member still has unmastered compatible abilities on inputItemA or inputItemB, and return a structured unmasteredWarnings[] payload so the UI can warn the player before consuming the item.


---

Implementation Deliverables

1. Data Schemas: Strongly typed definitions for Item, Ability, CharacterDefinition, CharacterState, SynergyRule, and ReforgeRecipe, plus a small sample dataset (at least 6 items, 8 abilities, 2 characters with a working synergy, and 2 reforge recipes).
2. Pure Logic Modules: Implement MasterySystem, FocusBudgetSystem, LevelUpGrowthSystem, CombatResolver, SynergyEvaluator, SurgeController, and ReforgeSystem with zero rendering or DOM/engine-scene dependencies.
3. Automated Unit Tests: Write tests verifying:
   - Equipping gear grants immediate access; unequipping revokes unmastered skills but preserves mastered ones.
   - Mastery points accumulate per-archetype and respect masteryGainMultiplier.
   - Focus budget rejects passive activation when exceeding maxFocusCapacity.
   - Dormant weapon statuses remain inert until AwakenWeaponStatus is active.
   - Two-stage damage handles elemental boost + absorption cleanly.
   - Party synergy dynamically unlocks and revokes when the partner is silenced/KO'd.
   - Reforging flags unmastered abilities on input items before consumption.