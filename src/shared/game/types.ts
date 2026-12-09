import type { Equipment, TraitNodes, Traits } from './character.ts';
import type { LegendaryGiftToll } from './hellArtifacts.ts';
// ===================================================================
// GAME TYPES
// The vocabulary of Villain Run. Catalogs (cards, heroes) are data that
// match these shapes, and every rule is a pure function over them.
// ===================================================================

import type { CardId } from './cards.ts';
import type { StoryCurioFight, StoryCurioMovementWindow } from './storyCurioTimedModifiers.ts';
import type { HeroId } from './heroes.ts';
import type { RngState } from './rng.ts';
import type { SkillPick } from './skills.ts';

// --- STATUSES ---
/**
 * Lingering effects on a combatant (guard, the block value, shown to
 * players as "Guard", lives on the
 * combatant itself because it resets every turn):
 * - poison: deals its value before each enemy action or at player turn
 *           start, then loses 1 stack
 * - burn:   deals damage on application and right after each of its actions (a hero
 *           move; the villain's whole turn), then halves (3 -> 1, 1 -> 0)
 * - frost:  increases damage received by 1% per stack and loses 1 stack after each action;
 *           Knockback clears the stacks for 2 Shatter damage each
 * - shock:  every third landed attack or Shock application bursts and halves the stacks
 * - bleed:  once after a landed Melee/Range attack, deal half the existing stacks
 *           past Guard and lose 1 stack (see Combatant.bleedTaken)
 * - hex:    the first application primes the target; there is no passive growth.
 *           Reapplication, Disrupt and forced movement trigger it and halve its stacks.
 * - vex:    every affliction laid on it gets this many more stacks;
 *           drops by 1 at the end of its turn
 * - weaken: deals 25% less attack damage; drops by 1 at the end of its turn
 * - wrath: adds this much to every hit; lasts the whole fight
 * Buffs, gained from the villain's Buff cards, also last the whole fight:
 * - might:      adds this much to every Melee hit
 * - surge:      adds this much to every Magic hit
 * - hone:   adds this much to every Range hit
 * - reinforce: adds this much to every Guard a card gives
 * - instinct:  a chance to dodge each hero hit or affliction (Hex never;
 *              lasts through two enemy turns; Stacked Buff tiers I–IV)
 * - bane:      adds this much to every affliction your cards lay (Hex,
 *              Poison, Burn, Frost, Bleed, Shock; see BANE_AFFLICTIONS)
 * - sharpshooter: lasts N turns (-1 each turn end); +50% hit chance on every shot, and Range
 *   hits deal SHARPSHOOTER_DAMAGE_FACTOR times as much
 * - berserker: on or off; every Melee card has Rampage (BUFF_KEYWORDS)
 * Momentum comes from charging: while above 0 the next Melee card deals
 * 50% more damage (every hit of it), then it is spent; it is lost at
 * the end of the turn if no Melee card used it.
 * Aloft (heroes only): Horizon distance; starts at 3 and Pull reduces it.
 * At zero the hero lands. While above 0 Melee can't
 * reach the hero, Range and Magic hits mostly miss (ALOFT_EVASION) and
 * Curses always land; its next move comes down from the sky and clears it.
 */
export type BuffId =
  | 'might'
  | 'surge'
  | 'hone'
  | 'reinforce'
  | 'fortify'
  | 'sharpshooter'
  | 'berserker'
  | 'bane'
  | 'reflex'
  | 'invincible'
  | 'reflect'
  | 'thorns'
  | 'retaliate'
  | 'instinct'
  | 'empower'
  /** Parry N: blocks the next N physical (Melee/Range) hits; each block adds Fatigue 1 to the villain. */
  | 'parry';
export type StatusId =
  | 'hex'
  | 'poison'
  | 'burn'
  | 'frost'
  | 'shock'
  | 'bleed'
  /** Afflictions laid on it get this many more stacks; -1 a turn. */
  | 'vex'
  | 'weaken'
  | 'wrath'
  | 'momentum'
  | 'protection'
  /** Cuts the damage its bearer deals by tier; lapses unless reapplied. */
  | 'enfeeble'
  /** Remaining player turns on which Buff cards are locked. */
  | 'malaise'
  /** Turns during which an attack can hit only once. */
  | 'hitLimit'
  /** Keeps Guard from expiring, one turn per stack. */
  | 'brace'
  | 'aloft'
  /** Remaining opposing turns during which this unit cannot be targeted directly. */
  | 'cloak'
  /** Rush: each stack pays for one Charge or Back Step that would cost energy. */
  | 'move'
  | 'rush'
  | 'armor'
  /** Pin: this unit can't move (Charge, Back Step, Pull, Knockback, march) for this many of its turns. */
  | 'pin'
  /** Fatigue: draw this many fewer cards when the next player turn starts. */
  | 'fatigue'
  /** Strained N: lose up to N from the next Energy gain, then clear it. */
  | 'strained'
  /** Fatigue ALL: at the villain's turn start, every card (of fatigueAllType, if set) costs this much more this turn. */
  | 'fatigueAll'
  /** Scramble N, for N of its turns: an enemy makes a random move; the villain auto-plays a random card at turn start. */
  | 'scramble'
  /** Mana Well N: end your turn with 0 Energy and gain N extra Energy next turn. Lasts the fight. */
  | 'manaWell'
  | BuffId;
export type Statuses = Record<StatusId, number>;
/**
 * A boss's built-in trait: always on, never stacks or fades.
 * vigor      acts twice every heroes' turn
 * anchored   resists forced movement (the Ballista)
 * longRange  Longrange: shots from the Backline get +25% damage, +50% accuracy
 * obstacle   a Wall, Gate or Blockage: never acts, never moves, shelters the units behind it
 * intercept  the Wall: takes the Range hits aimed at the units behind it
 * passable   the Gate: the unit right behind it can Melee through it
 */
export type PassiveId = 'masterSwordsman' | 'lightningAspect' | 'reveredSovereign' | 'heroicLastStand' | 'vigor' | 'swift' | 'longRange' | 'anchored' | 'obstacle' | 'intercept' | 'passable' | 'divineIntervention' | 'heavy' | 'heavy2' | 'adaptiveStoneskin' | 'hellsDomain' | 'ironMight' | 'winterHolds';

/** Anything with HP that fights: the villain or a hero. */
export type RetaliateAffliction = 'burn' | 'bleed';
export type RetaliateModifier = { affliction?: RetaliateAffliction; amount: number; turnsLeft?: number; untilNextTurn?: true; duration?: Exclude<Duration, 'battle'> };

export type Combatant = {
  /** Unspent Guard granted by Sloth’s one-turn Basalt Layer. */
  basaltLayerGuard?: number | undefined;
  /** Unspent Adaptive Stoneskin Guard, reserved for the next player turn. */
  adaptiveStoneskinGuard?: number | undefined;
  /** Remaining turns of Sloth’s Basalt Cage visual, separate from other sources of Pin. */
  basaltCageTurns?: number | undefined;
  /** Honor pre-v4 combat skills when replaying issued campaign or ranked logs. */
  legacyCombatSkills?: true;
  /** Previously issued Story runs keep Arcane Focus's original Magic accuracy. */
  legacyArcaneFocus?: true;
  /** Preserve damage math when replaying a Story run issued before elemental hit scaling. */
  legacyElementalScaling?: true;
  legacyTraitLayout?: true;
  /** Old signed runs keep the previous rules for repeated Momentum gains. */
  legacyChargeMomentum?: true;
  /** Old signed runs keep free first moves and the Endurance streak discount. */
  legacyFreeMoves?: true;
  /** Existing run logs keep their original Energy cap and accuracy crit rolls. */
  legacyEnergyAccuracy?: true;
  /** Preserve legacy traps, potion exhaustion and Cyclone behavior for issued replays. */
  /** Uses count across the whole run; the last use destroys the copy for the run (Sam, 2026-12-06). */
  runWideUses?: true;
  legacyStoryPolish?: true;
  legacyRangeRules?: true;
  legacyBaseDraw?: true;
  legacyRetainNodes?: true;
  legacyEnduranceDraw?: true;
  balancedTraitBoard?: true;
  /** Conquest v65+ Intelligence board (400% Magic + 110 flat). */
  arcaneCharge?: true;
  /** Strength and Dexterity arms raise their own edge (Conquest v76+). */
  edgeArms?: true;
  /** Every damage trait's arms raise only their own side (Conquest v79+). */
  specificArms?: true;
  legacyPerHitBleed?: true;
  legacyArmorBreak?: true;
  legacyStagArmorBreak?: true;
  legacyHalfArmorRecovery?: true;
  legacyFrostPenalty?: true;
  /** Runs issued before single-cell units (Conquest v142 / Daily v29): non-boss units keep their wide footprint. */
  legacyWideUnits?: true;
  legacyFrostSummons?: true;
  legacyIceSummonScaling?: true;
  legacyIceSummonDurability?: true;
  /** Identifies ordinary Momentum stacks separately from explicit Double Damage. */
  stackedMomentum?: 1 | 2 | undefined;
  /** "Momentum: Double Damage" (v138+): all damage x2 until this Momentum ends. */
  momentumDoubleDamage?: true | undefined;
  legacyDoubleDamage?: true;
  legacyDodgeRoll?: true;
  /** The new Movement skill, replacing the old Skirmisher projectile bonus. */
  defensiveManeuvers?: true;
  /** Voluntary movement sheds one Shock stack. */
  shockPerAttack?: true;
  parryDecay?: true;
  pinHoldsFormation?: true;
  deferLastingRecycle?: true;
  shockShedOnMove?: true;
  legacyCardTuning?: true;
  legacyScytheEbb?: true;
  legacyAngelHeart?: true;
  legacyWhisperblade?: true;
  legacyFollowUp?: true;
  legacyBash?: true;
  legacyThinCut?: true;
  legacyRushNightshade?: true;
  legacyVeilbreaker?: true;
  legacyRuinShelter?: true;
  /** Runs issued before v140: potion and food cards discard at end of turn. */
  legacyUnheldConsumables?: true;
  /** Local Illusion Training only; never set by a run or replay. */
  trainingImmortal?: true;
  borrowedStats?: import('./borrowedPowers.ts').BorrowedStats;
  worldCurse?: import('./worldCurses.ts').WorldCurseRules;
  worldCurseSavedLife?: true;
  /** Sunclay Ring grants Guard only after the first real HP damage of a fight. */
  storyCurioScornRanks?: number;
  storyCurioRelics?: readonly import('./storyCurioRelics.ts').StoryCurioRelicId[];
  faultlineCrownSpent?: true;
  coalOathSpent?: true;
  censerOfPassageSpent?: true;
  penumbraSpent?: true;
  cloakUntilAction?: true | undefined;
  sunclayGuardSpent?: true;
  eclipseShellSpent?: true;
  unnamedRingSpent?: true;
  crucibleMittSpent?: true;
  /** Scope equipped combat-only healing modifiers to combat recipient calculations. */
  combatHealingScope?: true;
  /** Active for a Story Curio's one-use 50% lethal-hit blessing. */
  storyCurioRevive?: 'armed' | 'spent';
  /** Source ID of a timed opening Guard bundle which ends if it revives you. */
  storyCurioGuardReviveSource?: string;
  traits?: Traits;
  traitNodes?: TraitNodes;
  /** The villain's skill tree ranks (see skills.ts SKILL_EFFECTS). */
  skillPicks?: readonly SkillPick[];
  equipment?: Equipment;
  highestEquipmentHpBonus?: number;
  equipmentUsesCard?: CardId;
  equipmentUsesCopy?: number;
  /** Keepsake (v139+): free plays left this battle per card, one per eligible copy. */
  equipmentBonusUses?: Partial<Record<CardId, number>>;
  equipmentDrawPending?: number;
  equipmentDetonated?: boolean;
  hp: number;
  maxHp: number;
  /** Absorbs damage before HP. Clears at the start of the owner's turn. */
  guard: number;
  statuses: Statuses;
  /** Existing Thorns also apply an equal amount of Bleed on retaliation. */
  bleedingThorns?: boolean;
  /** Portions of the single Retaliate stack converted to afflictions. */
  retaliateModifiers?: readonly RetaliateModifier[];
  /** Wrath borrowed from placed Ice Beacons, not a removable or expiring status stack. */
  fieldWrath?: number;
  /**
   * All damage that got past Guard this fight, overkill included (HP
   * stops at 0, this does not). Display only: hit numbers diff it, so a
   * 40-damage blow on a 10 HP hero still reads 40). Also keeps practice
   * damage numbers visible in Immortal mode.
   */
  damageTaken: number;
  /** Critical hits received this fight, for the impact number. */
  criticalHitsTaken?: number;
  /** Landed attack rolls reduced by evasion. */
  grazesTaken?: number;
  /**
   * Shots at it that missed this fight (Out of Range). Display only:
   * the view diffs it to pop "Miss". Missing on older saves (0).
   */
  missedShots?: number;
  /** Damage Armor has soaked in the fight, for the hit number's armor icon. */
  armorSoaked?: number;
  /** Real Invincible blocks (not stack expiry), for the impact effect. */
  invincibleBlocks?: number;
  /** Physical hits Parry has blocked in the fight, for the "Parry" pop. */
  parryBlocks?: number;
  /** Portion of Invincible supplied by Ruthless Sun; spent before other charges. */
  ruthlessSunWardRemaining?: number;
  /** Armor points worn down by hits this round. */
  armorWear?: number;
  yulaelParryTurns?: number;
  yulaelStepDodgeTurns?: number;
  /** Hits and afflictions dodged (Instinct), for the "Dodge" pop. */
  dodgedHits?: number;
  /** HP Bleed has cost in the fight, for the bleed number on a hit. */
  bleedTaken?: number;
  /** Cumulative HP paid to play cards, separate from Bleed and attack effects. */
  hpPaid?: number;
  /** Cumulative HP damage from Hex, even when the stacks do not drop. */
  hexDamageTaken?: number;
  /** Cumulative raw HP loss from Frost shattering on Knockback. */
  frostShatterDamageTaken?: number;
  /** Cumulative HP lost to Burn applications and later ticks. */
  burnDamageTaken?: number;
  /** Cumulative HP lost to Poison ticks. */
  poisonDamageTaken?: number;
  /** Qualifying attacks (hits on older rules) and Shock applications toward the next burst this turn. */
  shockHits?: number;
  /**
   * Times Shock has gone off this fight. The view watches this to show a
   * burst: Shock can also reach 0 by fading, which is not a burst.
   */
  shockBursts?: number;
  shockDamageTaken?: number;
  /** Guard spent absorbing status damage, not part of the triggering hit. */
  afflictionGuardSoaked?: number;
  /** Cleanse casts received this fight, including casts with nothing to clear. */
  cleanseCasts?: number;
  /** Dispel casts received this fight, including casts that found no buff. */
  dispelCasts?: number;
  /** Disrupt casts received this fight, used to show the impact. */
  disruptCasts?: number;
  /** True when Protection was cast this turn (else it lapses at turn end). */
  protectionCast?: boolean;
  /** Opposing turns remaining for timed Protection. */
  cardProtectionTurns?: number;
  /** The only card type Fatigue ALL raises (none: every card). */
  fatigueAllType?: CardType | undefined;
  /** Draws still prevented during the current turn. */
  fatigueDrawLoss?: number;
  /** Full duration this Protection was applied with, including any trait extension. */
  cardProtectionDuration?: number;
  /** Count successful card Protection casts, including same-tier refreshes. */
  cardProtectionCasts?: number;
  /**
   * Consume Curses heals counted, and how much the last one drew out: the
   * heal effect plays even when you are already at full HP (UI only).
   */
  consumeHeals?: number;
  lastConsumeHeal?: number;
  /** Future turn openings that Strained affects; zero means expire after this turn. */
  strainedTurns?: number | undefined;
  /** Enemy turns remaining for Instinct. */
  instinctTurns?: number;
  /** Remaining turns of the stacking affliction-damage buff. */
  empowerTurns?: number;
  /** Outgoing affliction damage granted by active Lasting cards. */
  shrineDamagePercent?: number;
  /** Stats captured when a version-gated Story fight entered. */
  storyCurioFight?: StoryCurioFight;
  storyCurioOpeningTurn?: true;
  /** Flat Accuracy in percentage points; not a run modifier or a card's printed keyword. */
  turnAccuracy?: number;
  lastingAfflictionDamagePercent?: number;
  /** Enemy turns remaining for Enfeeble. */
  enfeebleTurns?: number;
};

// --- CARDS ---
/** Who a hostile card effect hits: the tapped hero or every hero. */
export type CardTarget = 'one' | 'all';
export type BashLevel = 1 | 2 | 3;

/** One step of a card (everything but Imbue, which grants these). */
export type BaseCardEffect =
  | { kind: 'killLowerHp'; target: 'one' }
  /**
   * Damage. `random` (Randomly): no aim; each hit lands on a random hero
   * it can reach, picked anew per hit on the fight's seeded rng.
   */
  | {
      kind: 'damage';
      amount: number;
      hits: number;
      target: CardTarget | 'random';
      /** Roll each strike independently across all eligible enemies. */
      allRandomly?: true;
      /** Hit grounded enemies in the same clipped diamond as Cryobomb. */
      cryobombGrid?: true;
      /** Add the defender's current Affliction stacks to base damage. */
      fromAfflictions?: true;
      /** Consume the remaining Afflictions on units hit after all strikes. */
      consumeAfflictions?: true;
      /** Heal the player for the chosen enemy’s max HP if this hit kills it. */
      healTargetMaxHpOnKill?: true;
      /** Adds 50% of current Guard per level and spends half once per play. */
      bash?: BashLevel;
      /** Pre-rework capped Guard bonus for replaying old runs. */
      guardBonus?: { percent: number; max: number };
    }
  | { kind: 'repair'; amount: number }
  | { kind: 'hex'; amount: number; target: CardTarget | 'random'; hits?: number }
  | { kind: 'vex'; amount: number; target: CardTarget }
  /** Strip every Hex stack from the target and heal the caster for that many HP. */
  | { kind: 'consumeHex'; target: CardTarget }
  /** Doom: rolls `amount` single curses from the enemy curse pool onto the selected target. */
  | { kind: 'randomCurses'; amount: number; target: 'one' }
  /** The next `amount` movements this turn cost 0 (see Rush). */
  | { kind: 'move'; amount: number }
  | { kind: 'rush'; amount: number }
  /** Move as if using the battlefield button, or gain Momentum. */
  | { kind: 'charge'; rows?: number }
  | { kind: 'backStep'; rows?: number }
  | { kind: 'momentum'; doubleDamage?: true }
  /** Armor N reduces physical hits and loses 1 per hit until the next round. */
  | { kind: 'armor'; amount: number }
  /** Hide the player from direct targeting until this duration or their next attack. */
  | { kind: 'cloak'; amount: number; untilNextAction?: true }
  | { kind: 'poison'; amount: number; target: CardTarget }
  | { kind: 'burn'; amount: number; target: CardTarget; self?: true; recastBurn?: true; /** Channel growth on the gathered Burn (Flamelance). */ channelPercent?: number }
  | { kind: 'removePoison'; amount: number }
  /** Add Accuracy percentage points through the end of the player's current turn. */
  | { kind: 'turnAccuracy'; amount: number }
  | { kind: 'frost'; amount: number; target: CardTarget; fieldWide?: true }
  | { kind: 'shock'; amount: number; target: CardTarget | 'random'; hits?: number }
  | { kind: 'bleed'; amount: number; target: CardTarget }
  | { kind: 'weaken'; amount: number; target: CardTarget }
  /** Locks the target's buffs for this many turns. */
  | { kind: 'malaise'; amount: number; target: CardTarget }
  /** Pin N: the target can't move for N of its turns. */
  | { kind: 'pin'; amount: number; target: CardTarget }
  /** Enfeebles the target: one tier up when reapplied turn after turn. */
  /** Enfeeble ×N: cast `times` times (default 1), a tier each, to IV. */
  | { kind: 'enfeeble'; target: CardTarget; times?: number }
  /** Deals damage equal to the target's hex times `multiplier`. */
  | { kind: 'reap'; multiplier: number; consumeBleed?: true; target?: CardTarget }
  /** perActiveChannel: `amount` for each of your Channel spells still charging (Protection Barrier). */
  | { kind: 'guard'; amount: number; perActiveChannel?: true }
  /** Grants the villain Brace: its Guard lasts this many turns longer. */
  | { kind: 'brace'; amount: number }
  | { kind: 'wrath'; amount: number }
  /** Removes 1 random affliction from the villain (see STATUS_IS_AFFLICTION). */
  | { kind: 'cleanse'; amount?: number }
  /** Strips this many distinct random buffs from each target. */
  | { kind: 'dispel'; amount: number; target: CardTarget }
  /** Reduces what the target does on its next turn. */
  | {
      kind: 'disrupt';
      /** Draw after this disruption only if the target had a planned move before it. */
      drawIfIntent?: number;
      amount: number;
      hits?: number;
      target: CardTarget;
    }
  /** Casts Protection on the villain (tiers up when cast turn after turn). */
  | { kind: 'protect'; tier?: 1 | 2 | 3 | 4; turns?: number }
  /** Grants the villain a fight-long buff. */
  /** perActiveChannel: `amount` for each of your Channel spells still charging (Hexagonal Matrix). */
  | { kind: 'buff'; buff: BuffId; amount: number; duration?: Duration; inflictsBleed?: true; retaliateWith?: RetaliateAffliction; untilNextTurn?: true; perActiveChannel?: true }
  | import('./fieldObjects.ts').PlaceEffect
  | { kind: 'draw'; amount: number }
  /** perActiveChannel: `amount` for each of your Channel spells still charging (Dark Surge). */
  | { kind: 'energy'; amount: number; whenEmpty?: true; perActiveChannel?: true }
  | { kind: 'manaWell'; amount: number }
  /** Haste N: your active Channels resolve N turns sooner (never before next turn), without the skipped turns' growth. */
  | { kind: 'accelerate'; amount: number }
  | { kind: 'strained'; amount: number; turns?: number }
  | { kind: 'fatigue'; amount: number; thisTurn?: true }
  | { kind: 'heal'; amount: number; percentMaxHp?: true }
  /** Pull N: drags the target up to `rows` rows nearer. */
  | { kind: 'pull'; rows: number; target?: 'all' }
  /** Force the target back. Push (unlike Knockback) has no impact damage. */
  | { kind: 'push'; rows: number; target?: 'all'; noImpactDamage?: true }
  /** Moves the target to a different random open spot per step. */
  | { kind: 'displacement'; amount: number; target: 'one' | 'all'; disrupt?: number; step?: number }
  | { kind: 'shuffle'; target?: 'all' }
  /** Multiplies a status already on the target (Overcharge: Shock ×2). */
  | { kind: 'amplify'; status: 'shock' | 'burn'; factor: number; target: CardTarget };

// --- DURATION ---
/**
 * How long a gift lasts, printed after it in italics ("this turn"):
 *   action  until the next card is played (that card still gets it)
 *   turn    until the end of this turn
 *   battle  for the whole fight
 * Without one, a buff lasts the fight. (Imbues always last the fight.)
 */
export type Duration = 'action' | 'turn' | 'battle';

/** A buff that wears off: taken back off the villain when it lapses. */
export type TimedBuff = {
  buff: BuffId;
  amount: number;
  duration: Exclude<Duration, 'battle'>;
  retaliateWith?: RetaliateAffliction;
};

// --- IMBUE ---
/** A keyword a card can be printed with or imbued with. */
export type CardKeyword =
  | 'charge'
  | 'hold'
  | 'opening'
  | 'wait'
  /** Magic's Wait: same countdown, plus damage for each turn spent channeling. */
  | 'channel'
  | 'lasting'
  | 'enchant'
  | 'piercing'
  | 'extraHit'
  | 'randomAim'
  | 'allEnemyAim'
  | 'penetrate'
  | 'remove'
  | 'exhaust'
  /** Use N/3 (Sam, 2026-12-07): limited plays per fight; the last one Removes the copy until next fight. */
  | 'fightUse'
  | 'rampage'
  | 'distance'
  | 'longRange'
  | 'line'
  | 'unique';
/**
 * Effects an imbue may grant. Pull and Push are left out: they change
 * who a card may aim at, and an imbue never changes a card's aim.
 */
export type ImbuableEffect = Exclude<
  BaseCardEffect,
  { kind: 'pull' | 'push' | 'displacement' | 'shuffle' | 'amplify' | 'charge' | 'backStep' | 'momentum' | 'place' | 'repair' | 'killLowerHp' | 'removePoison' | 'turnAccuracy' | 'accelerate' | 'consumeHex' | 'randomCurses' }
>;
/** What an imbue grants a card: a keyword, an effect, or a paired cost and damage tradeoff. */
export type ImbueGift =
  | { kind: 'keyword'; keyword: CardKeyword; pierceCount?: number; channelTurns?: number }
  | { kind: 'effect'; effect: ImbuableEffect }
  | { kind: 'damageTrade'; costReduction: number; damagePercent: number };
/** A gift on one card. It stays with that card for the rest of the battle. */
export type Imbue = { gift: ImbueGift };
/** Run deck positions distinguish otherwise identical copies through every pile. */
export type CopyImbues = Partial<Record<number, Imbue[]>>;
export type BattleCardCopies = { hand: number[]; draw: number[]; discard: number[]; destroyed: number[]; gifts: CopyImbues };

/** One step of a card. A card's effects resolve in order. */
export type CardEffect =
  | BaseCardEffect
  /** Roll a fresh combat effect of this strength for each hit. */
  | { kind: 'random'; amount: number; hits: number; baseDamage?: number }
  /** Grants another card in hand a keyword or an effect (see imbue.ts). */
  | ({ kind: 'imbue' } & Imbue);

/** Five tiers, rarest last; Basic is the starter deck (no gem). */
export type CardRarity = 'basic' | 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

/**
 * A Magic card's element. It changes how the spell looks (its bolt,
 * its burst and the icon on its type pill), and some elements add to
 * every hit (see ELEMENT_ON_HIT in rules.ts: Ice lays Frost).
 */
export type MagicElement = 'fire' | 'ice' | 'healing' | 'lightning';

/**
 * A Melee card's edge: Sharp (blades: a slice lands) or Blunt (fists,
 * shields, hammers: a crushing thud lands). Cosmetic only: its icon on
 * the type ribbon and its hit effect; the rules never read it.
 */
export type MeleeEdge = 'sharp' | 'blunt';

/**
 * What kind of card it is. Shown on the card, and it decides reach:
 * Melee hits the front row only; Range, Magic and Curse reach any hero.
 * Defend and Buff cards act on the villain: Defend cards are mainly
 * Guard, Buff cards power the villain up (Wrath, buffs, energy, healing).
 * Utility cards generally grant energy, restore HP, or draw cards. Some are consumables.
 */
export type CardType =
  | 'melee'
  | 'range'
  | 'magic'
  | 'defend'
  | 'buff'
  | 'imbue'
  | 'curse'
  | 'utility'
  | 'movement';

/** Acquisition category, independent of how the card plays. */
export type CardPool = 'player' | 'neutral' | 'unit';

export type RangedProjectile = 'arrow' | 'bolt' | 'other';

export type CardDef = {
  /** Override the default stacks of the card element on a landed hit. */
  elementOnHitAmount?: number;
  /** A sentence imposed by Heaven; not eligible as ordinary deck-wager material. */
  judgement?: true;
  projectile?: RangedProjectile;
  equipmentAccuracyBonus?: number;
  /** The shot can only be aimed at units in the Backline. */
  backlineOnly?: true;
  /** Explicit Frontline target; unlike a standard Melee edge, Lunge cannot widen it. */
  frontlineOnly?: true;
  /** Choose one enemy: Pull only on Midline, or damage only on Frontline. */
  laneSplitPull?: true;
  /** Can target enemies with Aloft. Combined with Backline, either qualifies. */
  targetsAloft?: true;
  /** HP paid up front, bypassing Guard. A payment cannot be lethal. */
  hpCost?: number;
  /** Fatigue the caster takes the moment the card is played, even when it starts a Channel. */
  castFatigue?: number;
  /** Fatigue gained only when a delayed spell resolves, naturally or early. */
  releaseFatigue?: number;
  /** Percentage of max HP paid from current HP when played, rounded up. */
  hpCostPercent?: number;
  /** Extra effect if Momentum is active when the card starts resolving. */
  momentumBonus?: { kind: 'draw' | 'guard'; amount: number };
  repeatAfterPlay?: { name: 'Return' | 'Reload'; count: number };
  /** Turns after this card is played before its effects resolve. */
  waitTurns?: number;
  /** Number of turns this card's effect stays active, including the cast turn. */
  lastingTurns?: number;
  /** Increases outgoing affliction damage only while this Lasting card is active. */
  shrineDamagePercent?: number;
  lastingAfflictionDamagePercent?: number;
  /** Extra targets behind the primary when this card has Piercing. */
  pierceCount?: number;
  costReductionPerKill?: number;
  requiredKillsInOneHit?: number;
  name: string;
  type: CardType;
  pool: CardPool;
  cost: number;
  rarity: CardRarity;
  effects: readonly CardEffect[];
  /**
   * Its printed keywords: Hold stays in hand at the end of the turn;
   * Piercing hits also strike up to the printed number of enemies behind the target; Remove
   * goes to the Remove pile once played; Uses does so after its last play.
   */
  keywords: readonly CardKeyword[];
  /** A Magic card's element (its look and on-hit rule), if any. */
  element?: MagicElement;
  /** A Melee card's edge (cosmetic: ribbon icon and hit effect). */
  edge?: MeleeEdge;
  /** A card's own number of uses per run (default EXHAUST_USES; see uses.ts). */
  uses?: number;
  /** The printed number cannot be raised by an extra-use skill. */
  fixedUses?: true;
  /**
   * Retired cards stay defined (old saves and decks still load) but leave
   * the pool: no rewards, test decks or deck editor.
   */
  retired?: boolean;
  /** Available for testing, not from random campaign or draft rewards. */
  trainingOnly?: true;
  /** Quest reward only: excluded from normal acquisition and public card lists. */
  questOnly?: true;
  /**
   * Reach cards can hit the back row. Without Reach, damage is melee and
   * only reaches the front row (curses and Hex always reach). Derived
   * from `type` when the card is built (see REACHING_TYPES in cards.ts).
   */
  reach: boolean;
  /**
   * Target N: how many picks the card takes. Each pick is a target the
   * player chooses (the same hero may be picked again), and the card's
   * effects resolve once per pick, in order. 1 for ordinary cards.
   */
  targets: number;
};

// --- HEROES ---
/**
 * How a hero attack lands. Melee only works from the front row; Range
 * hits harder from the back row and loses that bonus up close (front
 * row), but stays Range; Magic works anywhere.
 */
export type HeroAttackType = Extract<CardType, 'melee' | 'range' | 'magic'>;

/** One step of a hero's move. `allies` means every living hero. */
/** The afflictions a hero attack can lay on every hit that lands. */
export type HeroHitAffliction =
  'hex' | 'poison' | 'burn' | 'frost' | 'bleed' | 'shock' | 'weaken';

/** One affliction an attack lays on each hit that lands. */
export type HeroHitProc = { status: HeroHitAffliction; amount: number; fixed?: true };

export type HeroEffect =
  | { kind: 'rioTwinLightning'; small?: true }
  | {
      kind: 'attack';
      amount: number;
      hits: number;
      type: HeroAttackType;
      /** Homing: its hits can't be dodged (they skip Instinct). */
      isHoming?: boolean;
      /** Uses the listed damage instead of scaling it with the unit’s Might. */
      fixedDamage?: boolean;
      /** Bypasses the same defenses as the player’s Penetrate keyword. */
      penetrates?: boolean;
      /** Longrange: from the Backline, +25% damage and +50% accuracy (see longRangeRule). */
      longshot?: boolean;
      /** Immediate affliction damage without adding stacks. */
      damageKind?: 'burn';
      element?: MagicElement;
      /** Special rules of the attack's equipped weapon. */
      weapon?: HeroWeapon;
      /** Uses current Guard instead of base damage. */
      guardMultiplier?: number;
      /** Add this percentage of base damage per Horizon point before landing. */
      damagePerHorizonPercent?: number;
      currentHpDamageFraction?: number;
      artusExecution?: true;
      /** Farthest lane this attack reaches, including the front lane. */
      maxRange?: 1 | 2 | 3;
      /**
       * Afflictions laid on the villain by every hit that lands. A move's
       * own affliction effects join these (see foldPerHitAfflictions).
       */
      perHit?: readonly HeroHitProc[];
    }
  | { kind: 'hex'; amount: number }
  | { kind: 'poison'; amount: number }
  | { kind: 'burn'; amount: number }
  | { kind: 'frost'; amount: number }
  | { kind: 'shock'; amount: number }
  | { kind: 'bleed'; amount: number }
  | { kind: 'weaken'; amount: number }
  /** The acting hero gains Hone N: +N damage on each of its own Range hits for the rest of the fight. */
  | { kind: 'hone'; amount: number }
  /** Locks the villain's Buff cards for this many turns. */
  | { kind: 'malaise'; amount: number }
  /** Pin N on the villain: no Charge or Back Step for N turns (enemies can still move it). */
  | { kind: 'pin'; amount: number; basaltCage?: true }
  | { kind: 'basaltLayer' }
  /** Defensive plating. A capped action raises Armor to this value but never adds to it. */
  | { kind: 'armor'; amount: number; cap?: true }
  | { kind: 'stagSpendArmor' }
  | { kind: 'absorbPain' }
  | { kind: 'stoneSleep'; currentHpFraction: number; pulses: number }
  | { kind: 'angelParry' | 'concentratePower' }
  /** Parry N on the acting hero: blocks its next N physical hits. */
  | { kind: 'parry'; amount: number }
  | { kind: 'brace'; amount: number }
  | { kind: 'inertiaGather' }
  | { kind: 'inertiaShatter'; burnPercent: number; knockback: number }
  /** Scramble N on the villain: a random playable card auto-plays at its turn start, for N turns. */
  | { kind: 'scramble'; amount: number }
  /**
   * Fatigue N on the villain: draw N fewer cards next turn.
   * With `all`, every card in that hand costs N more instead
   * (only cards of `cardType` when given: "Fatigue 1 ALL Movement").
   */
  | { kind: 'fatigue'; amount: number; all?: true; cardType?: CardType }
  | ({ kind: 'guard'; who: 'self' | 'allies'; sameLine?: true } &
      ({ amount: number; maxHpFraction?: never } | { maxHpFraction: number; amount?: never }))
  /** Hide the acting hero from direct targeting until this duration or their next attack. */
  | { kind: 'cloak'; amount: number }
  | { kind: 'wrath'; amount: number; who: 'self' | 'allies' }
  /** Grants survivors a minimum Might bonus without stacking additional casts. */
  | { kind: 'might'; amount: number; who: 'allies' }
  | { kind: 'heal'; amount: number; who: 'self' | 'allies' }
  /** Casts Protection (a tier up); untimed casts expire at the start of the next hero turn. */
  | { kind: 'protect'; who: 'self' | 'allies'; turns?: number; tier?: 4 | 6 }
  | { kind: 'dispel'; amount: number }
  | { kind: 'disrupt'; amount: number }
  /** Removes random distinct afflictions from itself, or from each ally (one by default). */
  | { kind: 'cleanse'; who: 'self' | 'allies'; amount?: number }
  /**
   * Calls `count` more of a hero onto the field, into open columns of
   * the summoner's own row, nearest first. Bound to the summoner: they
   * fall when it falls.
   */
  | { kind: 'summon'; heroId: HeroId; count: number; onceAt?: { row: 'back' | 'front' | 'horizon'; col: number }; artusPriest?: true }
  /**
   * Brings every fallen ally back at full HP, into the spot it fell in
   * when that spot is free.
   */
  | { kind: 'artusOrder'; buff: 'might' | 'invincible' | 'move' | 'cleanse' | 'guard'; amount: number }
  | { kind: 'artusPriestAid'; aid: 'heal' | 'cleanse' | 'invincible' | 'guard' | 'selfInvincible' | 'reflect' | 'thorns'; amount: number }
  | { kind: 'artusRecovery' }
  | { kind: 'artusTakeover' }
  | { kind: 'revive' }
  | { kind: 'heavenGates' }
  | { kind: 'apostlesGate' }
  | { kind: 'raptureWindup' }
  | { kind: 'demonBarrier' | 'angelBarrier'; amount: number }
  | { kind: 'ruthlessSun'; stage: 1 | 2 | 3; power: 1 | 2 | 3; holdTurn?: number; ward?: number }
  /**
   * Flies up out of reach (Aloft) and ends the hero's turn. Its next
   * move, a turn later, is made from the sky and brings it back down.
   */
  | { kind: 'soar'; airRow?: HeroRow; height?: number }
  /**
   * Knocks the villain back `lines` lines: every hero ends up that much
   * farther, as with a Back Step (and nobody walks in that turn).
   */
  | { kind: 'knockBack' | 'pullPlayer'; lines: number }
  | { kind: 'retreatSelf'; lines: number; fullDistance?: true; side?: 'right' }
  | { kind: 'advanceSelf'; lines: number; mountedCharge?: true; backlineOnly?: true }
  /** Sets off the villain's Shock now, however many hits it has taken. */
  | { kind: 'detonate' };

/**
 * Heroes that only ever join a fight by being summoned. Named here, not
 * derived from the catalog, because the catalog's own moves use it
 * (each one must still be a HeroId: getHero checks that).
 */
export type SummonId = 'angelArcher';

export type HeroMove = {
  /** This attack's slot may instead use Repel when the player is on its Frontline. */
  closeRangeShove?: true;
  /** A dive cannot be selected when the unit has been grounded. */
  requiresAloft?: true;
  signatureCombo?: 'setup' | 'payoff';
  yulaelBank?: import('./angelknightYulael.ts').YulaelSide;
  bowlingCombo?: 'setup' | 'followUp';
  colossusCombo?: 'setup' | 'followUp';
  element?: MagicElement;
  name: string;
  effects: readonly HeroEffect[];
  /** The hero's signature move: it plays its own special animation. */
  isSignature?: boolean;
  /** Cosmetic: a two-handed swipe (claws cross; see GriffonFigure). */
  isTwoHanded?: boolean;
  visual?: 'cervielBladeVolley';
};

export type HeroArchetype = 'tank' | 'fighter' | 'assassin' | 'ranged' | 'sniper' | 'mage' | 'support';
export type HeroWeapon = 'blunt' | 'sharp' | 'thrown' | 'crossbow' | 'bow' | 'longbow' | 'gun' | 'spell' | 'none';

export type HeroTier = 'grunt' | 'elite' | 'officer' | 'boss' | 'summon';
/** What kind of being a hero is (Illusion Training groups scenarios by it). */
export type UnitType = 'angel' | 'dragon' | 'beast' | 'human' | 'demiHuman' | 'demon' | 'sin';

// --- BATTLEFIELD ---
/**
 * The heroes stand on a grid 3 columns wide and 3 rows deep (see
 * BATTLEFIELD_ROWS): the Front line, the Backline and the Horizon.
 * Fighters take the front; healers, buffers and archers the Backline.
 * The Horizon is where a new horde marches in from, and Out of Range.
 */
export type HeroRow = 'front' | 'back' | 'horizon';

/** Where a broken Wall or Gate fell: its ruin stays there as scenery until the villain Charges past. */
export type ObstacleRuin = { heroId: 'wall' | 'gate'; row: HeroRow; col: number };
/** How many columns a hero fills: grunts 1, elites 2, champions 3. */
export type HeroSize = 1 | 1.5 | 2 | 3;
export type HeroDef = {
  name: string;
  archetype?: HeroArchetype;
  weapon?: HeroWeapon;
  unitType?: UnitType;
  /** Base strength of a regional reskin before encounter scaling. */
  innateMight?: number;
  /** Special practice units are not part of the campaign or automatic hordes. */
  trainingOnly?: true;
  /** Quest reward only: excluded from normal acquisition and public card lists. */
  questOnly?: true;
  tier: HeroTier;
  maxHp: number;
  /** Moves repeat in order, so players can read and plan around them. */
  moves: readonly HeroMove[];
  openingMove?: HeroMove;
  secondPhase?: {
    restoreHpFraction: number;
    triggerHpFraction?: number;
    row?: HeroRow;
    moves: readonly HeroMove[];
    visual: 'cervielBladeVolley' | 'mikhaelSpear';
  };
  /** A narrative defeat: do not drop a corpse or credit a kill. */
  survivesDefeat?: true;
  /** Portrait hue (0 to 360). Each hero gets its own heraldic colour. */
  hue: number;
  /** Preferred fighting row. After acting, the hero tries to return here. */
  row: HeroRow;
  size: HeroSize;
  /**
   * For a hero that stands in the front row and reaches back (a boss):
   * the columns, as offsets from its own leftmost one, it also fills in
   * the back row. [0, 1, 2] on a size-3 hero fills the whole field;
   * [1] makes a T. Such a hero never changes row.
   */
  backCols?: readonly number[];
  /** Built-in traits, e.g. Vigor: two moves a turn; Longrange. */
  passives?: readonly PassiveId[];
  /** Who acts first on the heroes' turn: higher goes earlier. */
  speed: number;
  /** Armor the hero starts every fight with (see the Armor status). */
  armor?: number;
};

// --- COMBAT STATE ---
/** A hero on the field. `uid` tells two Archers apart for targeting. */
export type HeroUnit = Combatant & {
  /** Godly Blessing tier (training test only for now); HP and might already include it. */
  godlyBlessing?: import('./godlyBlessing.ts').GodlyBlessingTier;
  /** The bonus a blessed unit rolled (always at III, a chance at I and II): a boss passive or a move boost. */
  godlyPassive?: import('./godlyBlessing.ts').GodlyBonus;
  yulaelCombo?: import('./angelknightYulael.ts').YulaelComboState;
  yulaelParryUsed?: true;
  yulaelFocusTurns?: 1 | 2 | undefined;
  yulaelBarrierUsed?: true;
  yulaelFlank?: import('./angelknightYulael.ts').YulaelSide;
  yulaelBackstepSide?: import('./angelknightYulael.ts').YulaelSide | undefined;
  yulaelScrambledMove?: true | undefined;
  /** Fixed Stars remembers the villain's Line at Align the Stars; Heat Haze rolls once per turn. */
  rosterMarkedLine?: number | undefined;
  rosterMirageTurn?: number;
  /** Halo Charge must finish before Judgment Engine can release its spear. */
  judgmentSpearReady?: true | undefined;
  /** The Iron Stag spends half his plates once, on his phase finisher. */
  stagIronAvalancheUsed?: true;
  /** Lock the Plates readies the Stag's next rotational Clamp. */
  stagClampReady?: true;
  /** A seeded random name shown instead of the unit type (v93+ Story Officers and Elites). */
  nickname?: string;
  /** The region + role line shown under a nickname, e.g. "Gilded Lowlands Ranger". */
  nicknameType?: string;
  ruthlessSun?: import('./kemor.ts').RuthlessSunPhase;
  ruthlessSunPower?: import('./kemor.ts').RuthlessSunPower;
  ruthlessSunTurns?: number;
  demonBarrierCast?: true;
  /** Hell’s Domain applications in this fight. */
  hellsDomainBurn?: number;
  ruthlessSunWardSize?: number;
  stoneSleep?: { remaining: number } & (
    { currentHpFraction: number; maxHpFraction?: never } |
    { currentHpFraction?: never; maxHpFraction: number }); // Legacy active effects in saved battles.
  bowlingReady?: true;
  colossusChargeReady?: true;
  inertiaReady?: true;
  inertiaDamageStart?: number;
  inertiaDamageLocked?: number;
  /** Brace already protected Sloth’s Guard at this enemy turn’s opening. */
  bracedTemporaryGuard?: true;
  inertiaDamageRecord?: number;
  /** Enemy turns skipped by Stun. */
  stunTurns?: number;
  summonTaunt?: { sourceUid: number; turns: number };
  /** Legacy Freeze counter retained for already active fights. */
  frozenTurns?: number;
  /** Enables updated Sniper behavior in training. */
  trainingSniper?: true;
  /** New combat rules require a reload action after a bolt attack. */
  boltReloads?: true;
  siegeCloseKnockback?: true;
  /** Replay only: older signed Ballistas still pull on Winch Back. */
  legacySiegePull?: true;
  rioHorizonDive?: true;
  /** Allow ordinary Charge to close distance while Rio remains Aloft. */
  rioChargeApproach?: true;
  /** Rio’s scoped distant opening: clip his trailing footprint at the grounded edge. */
  rioDistantStart?: true;
  rioMidlineAirStart?: true;
  rioMidlineFlight?: true;
  rioAirKit?: true;
  unifiedAloft?: true;
  aloftHeight?: number;
  aloftFlightHeight?: number | undefined;
  aloftBaseRow?: HeroRow | undefined;
  lightningAspect?: true;
  rioThundercry?: true;
  rioAloftLightning?: true;
  rioLingeringLightning?: true;
  reveredSovereign?: true;
  artusSupport?: true;
  tyrellSwordsman?: true;
  tyrellAttackProgress?: number;
  artusPriest?: true;
  artusEarlyLeo?: true;
  artusLeoWards?: true;
  artusTookOver?: true;
  artusPinTurn?: number;
  artusExecutionPinTurn?: number | undefined;
  artusExecutionReady?: boolean;
  artusRecovery?: number | undefined;
  rioLightningReady?: true;
  rioTwinSkiesUsed?: true;
  rioWatchtowerKit?: true;
  rioReducedDive?: true;
  rioMidlinePhase?: true | undefined;
  rioSkiesSeals?: true | undefined;
  rioSkiesCast?: import('./rioAir.ts').RioSealCast | undefined;
  rioHalfRotation?: import('./rioAir.ts').RioHalfRotation;
  rioTwinLightningUsed?: true;
  rioTwinLightning?: { turns: number; castTurn: number; broken?: readonly ('left' | 'right')[] } | undefined;
  approvedSignatureCombos?: true;
  /** Conquest v126+: Snare Hones the Ranger itself. */
  rangerRework?: true;
  /** Conquest v143+: the valen Officer fights as a Paladin. */
  paladinKit?: true;
  yulaelBleedKit?: true;
  yulaelConcentrateKit?: true;
  yulaelStrikeTuning?: true;
  yulaelLastStand?: true;
  yulaelAwakened?: true;
  /** Ranger has Swift (+1 move): pre-v132 replays and v155+ runs. Name kept for saved fights. */
  legacyRangerSwift?: true;
  signatureCombo?: { readyTurn: number; lane: number; spent?: true };
  bloodHunt?: true;
  boltReloadPending?: true;
  /** Region rules at spawn; absent in older replays and unthemed fights. */
  regionalMoveRegion?: number;
  tunedRegion?: import('./regionalEncounterBalance.ts').TunedRegion;
  /** Spawned by a run issued before Conquest v144: approved Officers keep the plain region scale. */
  legacyOfficerScale?: true;
  /** Spawned by a run issued before Conquest v151: Grunts and Elites keep the faster growth. */
  legacyTierGrowth?: true;
  /** Spawned by a run issued before Conquest v152: Officers keep the faster growth. */
  legacyOfficerGrowth?: true;
  /** Spawned by a v151-v152 run: the steady growth stays ×1.70. */
  legacySteadyGrowth?: true;
  mountedTactics?: true;
  /** Rolled once for an eligible Midline unit on entry. */
  rangedHomeRow?: 'back' | 'horizon';
  /** Retain the old Inquisitor move rotation for already-issued campaigns. */
  legacyInquisitor?: true;
  /** Preserve pre-v20 enemy positioning and attack kits for issued runs. */
  legacyFormation?: true;
  /** Spawned in a run issued before the Gilded Lowlands band change (old HP). */
  legacyUnitStats?: true;
  /** Temporary allied obstacle for formation geometry, not an enemy turn actor. */
  isFieldObject?: true;
  /** Secret Sins retreat to Hell rather than using a death presentation. */
  secretRetreat?: true;
  taxiarch?: import('./mikhaelCampaign.ts').Taxiarch;
  taxiarchStar?: { ownerUid: number };
  /** Flat reduction of the next enemy turn's outgoing buffs and afflictions. */
  disruptedOutput?: number;
  /** Last player turn on which Sixfold breached this hero's ward. */
  wardBreachedTurn?: number;
  uid: number;
  heroId: HeroId;
  moveIndex: number;
  phase?: 2;
  summonedOnceIds?: readonly HeroId[];
  onceSummoned?: true;
  apostlesGateCast?: true;
  /** Health thresholds already spent; healing never resets them. */
  divineInterventionMask?: number;
  finalJudgmentCast?: true;
  raptureReady?: boolean;
  /** Strength multiplier from how deep into the kingdom this fight is. */
  might: number;
  row: HeroRow;
  /** The villain has charged under Mikhael; changes horizontal range, not altitude. */
  approachedAloft?: number | boolean;
  /** Leftmost battlefield column (0 to 2) this hero stands in. */
  col: number;
  /**
   * In one of its line's reserve spots: Knockback or Pull forced it into
   * a full line (see RESERVE_SPOTS_PER_LINE). It is in that line for
   * reach and targeting, but blocks no seat; it leaves on its next move.
   */
  inReserve?: boolean;
  /** The hero that summoned this one: it falls when that hero falls. */
  summonerUid?: number;
  /** Summoned or revived during the fight (it arrives in holy light). */
  joinedMidFight?: boolean;
};

/** The villain's moves on the battlefield itself (see movement.ts). */
export type MovementId = 'charge' | 'backStep';

/** The last movement: on what turn, and how many in a row so far. */
export type MovementRecord = {
  /** Which move it was (its speed lines show the way). */
  move: MovementId;
  turn: number;
  streak: number;
};

/** Battle imbues waiting in the piles for their card to be drawn. */
export type StowedImbue = { cardId: CardId; imbues: Imbue[] };

/**
 * Uses spent on the current copy of each Exhaust card, for the run.
 * Copies can't be told apart, so they wear one at a time: once a copy
 * is used up the count starts again for the next.
 */
export type UsesSpent = Partial<Record<CardId, number>>;

/** A committed player play, with the cost and card upgrades at that moment. */
export type CardPlayRecord = { turn: number; cost: number } & (
  | {
      cardId: CardId; imbues?: readonly Imbue[]; usesSpent?: number;
      /** Total damage the play dealt to heroes (Guard broken plus damage past it); a Wait spell's lands when it releases. */
      damage?: number;
      /** The sealed Wait/Channel spell this play queued, so its damage is credited here when it lands. */
      waitId?: string;
      /** A Lasting card going off again on a later turn (no Energy paid). */
      lastingPulse?: true;
    }
  | { move: MovementId }
);

export type EnemyAttackRecord = {
  heroId: HeroId;
  turn: number;
  attackName: string;
  attackType: HeroAttackType;
  element?: MagicElement;
  hpLost: number;
  /** Damage shown in Immortal training, though no HP was lost. */
  simulatedDamage?: number;
  guardLost: number;
};

export type CombatHistoryRecord =
  | CardPlayRecord
  | EnemyAttackRecord
  | { turn: number; event: 'hexDamage'; subject: string; status: 'hex'; damage: number; detail: string }
  | {
      turn: number;
      event: 'death' | 'heal' | 'guard' | 'status' | 'arrival' | 'dodge';
      subject: string;
      detail: string;
      status?: StatusId;
    };

export type TrainingTurnDamage = { turn: number; damage: number };
export type TrainingDamageLog = {
  completed: readonly TrainingTurnDamage[];
  recordedDamage?: number | undefined;
  startDamageTaken?: number | undefined;
};

export type CombatState = {
  /** Current battle flight-height setting (Training may change it live). */
  unifiedAloftHeight?: number;
  lysaHunt?: { ownerUid: number; throughTurn: number; cleanseCount: number };
  storyCurioMovementWindow?: StoryCurioMovementWindow;
  storyCurioRushTurnsOpened?: number;
  albumUtilitySlots?: Record<number, number> | undefined;
  consumedAlbumUtilitySlots?: number[];
  legendaryGiftDrawPenalty?: 1;
  legendaryGiftToll?: LegendaryGiftToll;
  equipmentCounters?: Record<string, number>;
  equipmentResolution?: { damage?: boolean; guard?: boolean; heal?: boolean; shockApplied?: boolean };
  equipmentManualTurn?: number;
  equipmentManualCount?: number;
  equipmentUsesSpent?: number;
  equipmentAutomatic?: boolean;
  equipmentBackstepTurn?: number;
  equipmentPaidEnergy?: number;
  equipmentRepeatPlay?: boolean;
  equipmentResolvingManual?: boolean;
  equipmentChoir?: boolean;
  equipmentNaturalFrost?: boolean;
  equipmentShockTarget?: number;
  /** Spent per-fight Return/Reload charges, keyed by physical card copy when available. */
  repeatsSpent?: Readonly<Record<string, number>>;
  /** Player-side objects and recent one-shot field effects, retained across waves. */
  kilnWitnessSummoned?: true;
  sedgeSaintSummoned?: true;
  shadeclutchSummoned?: true;
  fieldObjects?: readonly import('./fieldObjects.ts').FieldObject[];
  fieldExplosions?: readonly import('./fieldObjects.ts').FieldExplosion[];
  fieldHits?: readonly import('./fieldObjects.ts').FieldHit[];
  pendingFieldSupply?: { energy: number; draw: number };
  /** The Sun Trial ends when its required turns are survived, not when its priests fall. */
  surviveUntilTurn?: number;
  campaignRules?: boolean;
  pandoraEffect?: import('./pandora.ts').PandoraRunEffect;
  worldCurseContinuation?: true;
  worldCurseFlags?: import('./worldCurses.ts').WorldCurseFlags;
  /** Tracks the player's periodic Burn tick, separate from damage when Burn is applied. */
  playerBurnTickTurn?: number;
  playerBurnFallbackTurn?: number;
  rosterSiphonBurn?: number | undefined;
  rosterGlareTurn?: number;
  /** Latest player turns on which the skill paid its once-per-turn Guard. */
  grimoireGuardTurn?: number;
  fleshWoundGuardTurn?: number;
  /** Energy banked by Mana Well when the last turn ended on 0 Energy; paid at the next turn start. */
  manaWellEnergy?: number;
  taxiarchLine?: number;
  /** Illusion Training only: tracks simulated HP loss across rounds. */
  trainingDamage?: TrainingDamageLog | undefined;
  /** Admin Illusion Training only; bypasses energy payments, not combat rules. */
  trainingInfiniteEnergy?: true;
  heavenGates?: import('./heavenGates.ts').HeavenGates;
  apostlesGate?: import('./heavenGates.ts').ApostlesGate;
  borrowedPowers?: readonly import('./borrowedPowers.ts').BorrowedPower[];
  /** Replacement wave spends its first enemy phase entering the battlefield. */
  waveArrival?: boolean;
  /** AMBUSH: the heroes take the first turn; your drawn hand waits on top of the draw pile. */
  ambushStrike?: true;
  playHistory?: readonly CombatHistoryRecord[];
  player: Combatant;
  heroes: HeroUnit[];
  energy: number;
  /** Running total of bonus Energy actually gained this fight, for the HUD. */
  bonusEnergyGained?: number;
  /** Actual Energy paid in this battle, independent of Energy gained or refilled. */
  energySpent?: number;
  /** Unspent energy carried over from last turn. */
  reserve: number;
  hand: CardId[];
  drawPile: CardId[];
  discardPile: CardId[];
  /** Cards out of play for the rest of the fight (Remove, Uses or Destroy). */
  removedPile: CardId[];
  /** Destroyed cards the run drops permanently after the fight. */
  exhausted: CardId[];
  /** Uses spent on a card's current copy, carried across the run under run-wide Uses (see uses.ts). */
  usesSpent: UsesSpent;
  /** What each card in hand is imbued with, slot for slot with `hand`. */
  handImbues: Imbue[][];
  /** Extra energy each hand slot costs this turn (Fatigue); slot for slot with hand. */
  handFatigue?: number[];
  /** Paid Wait cards set aside until their scheduled turn. */
  pendingWaitPlays?: readonly import('./combat.ts').PendingWaitPlay[];
  /** Active repeat effects expire before upkeep on this turn. */
  lastingPlays?: readonly import('./combat.ts').LastingPlay[];
  /** Never reuse a seal ID during a fight, even when its spell is skipped early. */
  nextWaitPlayId?: number;
  /** Extra energy Charge and Back Step cost this turn (Fatigue ALL on Movement). */
  movementFatigue?: number;
  /** The card Scramble auto-played at the start of this turn (the view shows a scramble first). */
  scrambledPlay?: { cardId: CardId; turn: number };
  /**
   * Battle imbues of cards that left the hand for the piles. Copies of a
   * card can't be told apart there, so the next copy drawn takes them.
   */
  stowedImbues: StowedImbue[];
  copies?: BattleCardCopies;
  /** Buffs that wear off after the next card or at the end of the turn. */
  timedBuffs: TimedBuff[];
  turn: number;
  /** Heroes defeated so far in this fight. */
  slain: number;
  /** Broken Walls and Gates leave ruins where they stood until the villain Charges past them (knockback never clears them). */
  ruins?: readonly ObstacleRuin[];
  killsThisTurn?: number;
  /** Foes defeated in completed waves of this same fight. */
  priorFightKills?: number;
  rng: RngState;
  /** Net rows the villain has travelled toward the enemy since combat began. */
  travelRows?: number;
  forcedMovement?: { count: number; move: MovementId; distance: number };
  followUpReady?: boolean;
  mostKillsInOneHit?: number;
  /** The last movement-button use (its streak raises the next button's cost). */
  lastMovement: MovementRecord | null;
  /**
   * The last move from a card effect or keyword: a fresh object each time
   * for speed lines, with no separate button cost or streak increase.
   */
  freeMove: { move: MovementId } | null;
  /** The uid the next hero to join (a summon) gets; never reused. */
  nextUid: number;
  /** Heroes fallen this fight, as they fell (a revive brings them back). */
  fallen: HeroUnit[];
};

export type CombatOutcome = 'ongoing' | 'won' | 'lost';
