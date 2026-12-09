import { curseCounterFrames } from './cursePlayback.ts';
// ===================================================================
// COMBAT ENGINE TESTS
// ===================================================================

import { eventSummonArt, frostSummonMaxHp } from './fieldObjects.ts';
import { appendCombatHistory, recordEffects } from './combatHistory.ts';
import { test } from 'node:test';
import { createCharacter, IRON_RING_RESERVE, type Traits } from './character.ts';
import { usesOf } from './uses.ts';
import assert from 'node:assert/strict';
import { advanceHeroes, cellsOf, displacementDestinations, targetRuleOf } from './battlefield.ts';
import { ALL_CARD_IDS, getCard, HELD_CONSUMABLE_IDS, isCardInPlay, push, type CardId } from './cards.ts';
import { canMove, hasPlayLeft, move, moveFree, movementCost, movementUsesRush } from './movement.ts';
import {
  attackDamage,
  endOfTurnUpkeep,
  armorOf,
  burnTick,
  applyBurn,
  shatterFrost,
  afflictionDamage,
  poisonTick,
  bleedOnAttack,
  bleedBiteOf,
  afterAction,
  afterPlayerTurnAfflictions,
  burstShock,
  frostThaw,
  hexBurn,
  applyHex,
  cleanseOne,
  dispelBuffs,
  disruptStatus,
  takeDamage,
  takeHit,
  addStatus,
  createCombatant,
  castProtection,
  castCardProtection,
  castTimedProtection,
  tickStackingBuffs,
  protectedAmount,
  expireGuard,
  NO_STATUSES,
} from './combatant.ts';
import {
  canPlayCard,
  canPlayCardOnSelf,
  SELF_TARGET_UID,
  combatOutcome,
  createHeroUnit,
  displaceHero,
  endTurn,
  endTurnSteps,
  drawCards,
  finishPlayerTurn,
  heroTurnOrder,
  playCard,
  previewCardPlay,
  playCardSteps,
  startPlayerTurn,
  pendingPlayerHexDamage,
  pendingPlayerBurnDamage,
  openPlayerRound,
  potentialEnemyHpLoss,
  startCombat,
  targetsFor,
  movementBlockReasonOn,
  soleTargetFor,
  wouldFell,
  autoTargets,
  playDamageFactor,
  plannedHeroMoves,
  plannedHeroMove,
  dodgeChanceAgainst,
  heroAttackHitChance,
  aimHitChance,
  aimCritChance,
  shotHitChance,
} from './combat.ts';
import {
  describeCard,
  describeCardUse,
  cardConditionOf,
  GLOSSARY,
  isCardModifier,
  describeCardEffect,
  describeStackedCardRule,
  describeHeroIntent,
  describeImbueGift,
  KEYWORD_INFO,
} from './describe.ts';
import { cardImbuesAt, imbueSlotsFor } from './imbue.ts';
import {
  ALOFT_EVASION,
  OUT_OF_RANGE_HIT_CHANCE,
  BANE_AFFLICTIONS,
  BLEED_BITE_FACTOR,
  RAMPAGE_MOMENTUM_FACTOR,
  EXHAUST_USES,
} from './rules.ts';
import { foldPerHitAfflictions, getHero } from './heroes.ts';
import {
  BACK_STEP_COST,
  CARDS_PER_TURN,
  ENERGY_PER_TURN,
  MAX_IMBUES_PER_CARD,
  SHOCK_BURST_FACTOR,
  STATUS_IS_AFFLICTION,
} from './rules.ts';
import type { CardDef, CombatState, HeroUnit, ImbueGift } from './types.ts';

// --- FIXTURES ---
/** A fight's lines once settled: melee heroes have stepped up. */
const settled = (state: CombatState): CombatState => ({
  ...state,
  heroes: advanceHeroes(state.heroes),
});

/** A fight against one Squire (in the front row) with the given deck. */
const fightWith = (deck: CardId[]): CombatState =>
  settled(
    startCombat({
      hp: 60,
      maxHp: 60,
      deck,
      heroIds: ['squire'],
      might: 1,
      seed: 7,
    })
  );

/** Puts a specific card in hand slot 0 so a test controls what is played. */
const withHand = (state: CombatState, hand: CardId[]): CombatState => ({
  ...state,
  hand,
});

void test('Reaver’s Grip tracks every kill in this fight, including previous waves', () => {
  const battle = withHand(fightWith(['reaversGrip']), ['reaversGrip']);
  const canAfford = (state: CombatState, energy: number) => canPlayCard({ ...state, energy }, 0);
  assert.equal(canAfford(battle, 2), false);
  const afterTurn = { ...battle, killsThisTurn: 0, slain: 1 };
  assert.equal(canAfford(afterTurn, 2), true);
  assert.equal(canAfford(afterTurn, 1), false);
  assert.equal(canAfford({ ...afterTurn, slain: 0, priorFightKills: 2 }, 1), true);
  const legacy = { ...afterTurn, player: { ...afterTurn.player, legacyRushNightshade: true as const } };
  assert.equal(canAfford(legacy, 2), false);
  assert.ok(describeCard('reaversGrip').includes('-1 cost per kill this fight'));
});

void test('Decimate spends one less energy per kill this turn, down to zero', () => {
  const battle = fightWith(['decimate']);
  const card = getCard('decimate');
  assert.equal(card.edge, 'blunt');
  assert.ok(card.keywords.includes('rampage'));
  assert.deepEqual(describeCard('decimate'), ['Damage 50', 'Rampage', '-1 cost per kill', 'This Turn']);
  assert.equal(cardConditionOf('-1 cost per kill')?.label, 'Cost per Kill');
  assert.equal(GLOSSARY['Cost per Kill']?.category, 'condition');
  assert.equal(isCardModifier('This Turn'), true);
  assert.equal(GLOSSARY['This Turn']?.category, 'modifier');
  assert.equal(card.cost, 4);
  for (const slain of [0, 1, 2, 3, 4, 5]) {
    const cost = Math.max(0, 4 - slain);
    const state = { ...battle, slain: slain + 5, killsThisTurn: slain, energy: cost };
    if (cost > 0) assert.equal(canPlayCard({ ...state, energy: cost - 1 }, 0), false);
    assert.equal(canPlayCard(state, 0), true);
    const after = playCard(state, 0, state.heroes[0]!.uid);
    assert.equal(after.energy, 0);
    assert.equal(after.slain, state.slain + 1);
    assert.equal(after.killsThisTurn, slain + 1);
    assert.equal(startPlayerTurn(after).killsThisTurn, 0);
  }
});

// --- COMBATANT RULES ---
void test('Penetrate bypasses all four defenses without spending Invincible; Piercing is blocked', () => {
  const ready = createCombatant(50, 50);
  const shielded = { ...ready, guard: 15, statuses: { ...ready.statuses, armor: 8, protection: 1 } };
  const hurt = takeHit(shielded, 20, 'melee', 'penetrate');
  assert.equal(hurt.hp, shielded.hp - 20);
  assert.equal(hurt.hp, takeHit(shielded, 20, 'melee', true).hp);
  assert.equal(hurt.guard, 15);
  assert.equal(hurt.statuses.armor, 8);
  const invincible = { ...shielded, statuses: { ...shielded.statuses, invincible: 1 } };
  const penetrated = takeHit(invincible, 20, 'melee', 'penetrate');
  assert.equal(penetrated.hp, shielded.hp - 20);
  assert.equal(penetrated.statuses.invincible, 1);
  assert.equal(penetrated.invincibleBlocks ?? 0, 0);
  const pierced = takeHit(invincible, 20, 'melee', true);
  assert.equal(pierced.hp, shielded.hp);
  assert.equal(pierced.statuses.invincible, 0);
});
void test('movement cards follow formation rules and Jump grants Momentum', () => {
  const front = withHand(fightWith(['retreat']), ['retreat']);
  const retreat = playCard(front, 0, 0);
  assert.deepEqual(retreat.heroes, move(front, 'backStep').heroes);
  assert.equal(retreat.energy, front.energy);
  assert.equal(retreat.freeMove?.move, 'backStep');
  assert.equal(retreat.lastMovement, front.lastMovement);
  assert.equal(movementCost(retreat, 'charge'), movementCost(front, 'charge'));

  const chargeReady = withHand({ ...retreat, energy: 0 }, ['chargeForward']);
  assert.equal(getCard('chargeForward').cost, 0);
  assert.equal(canPlayCard(chargeReady, 0), true);
  const charged = playCard(chargeReady, 0, 0);
  assert.equal(charged.energy, 0);
  assert.deepEqual(charged.heroes, move({ ...chargeReady, energy: 9 }, 'charge').heroes);
  assert.equal(charged.player.statuses.momentum, 1);
  assert.equal(charged.freeMove?.move, 'charge');
  assert.equal(charged.lastMovement, retreat.lastMovement);
  assert.equal(movementCost(charged, 'backStep'), movementCost(front, 'backStep'));
  assert.equal(canPlayCard(withHand(charged, ['chargeForward']), 0), false);

  const jumpReady = withHand(front, ['jump']);
  const jumped = playCard(jumpReady, 0, 0);
  assert.deepEqual(jumped.heroes, jumpReady.heroes);
  assert.equal(jumped.energy, jumpReady.energy - 1);
  assert.equal(jumped.player.statuses.momentum, 1);
  assert.equal(jumped.lastMovement, jumpReady.lastMovement);
});

void test('Jump boosts the next Melee card, then the boost is spent', () => {
  const front = withHand(fightWith(['jump', 'strike', 'strike']), ['jump', 'strike', 'strike']);
  const target = { ...front.heroes[0]!, hp: 60, maxHp: 60, guard: 0, armor: 0 };
  const ready = {
    ...front,
    energy: 3,
    heroes: [target],
    player: { ...front.player, statuses: { ...front.player.statuses, might: 0 } },
  };
  const jumped = playCard(ready, 0, 0);
  assert.equal(jumped.player.statuses.momentum, 1);
  assert.equal(jumped.heroes[0]?.hp, 60);
  assert.ok(describeCard('strike', jumped.player).includes('Damage 9'));

  const boosted = playCard(jumped, 0, target.uid);
  assert.equal(boosted.heroes[0]?.hp, 51, 'first Bash gets +50%');
  assert.equal(boosted.player.statuses.momentum, 0);
  const normal = playCard(boosted, 0, target.uid);
  assert.equal(normal.heroes[0]?.hp, 45, 'second Bash is back to normal');
});

void test('Invincible spends one stack on an entire enemy attack and blocks every on-hit proc', () => {
  const base = fightWith(['backhand']);
  const wolf = { ...base.heroes[0]!, heroId: 'ivoryWerewolf' as const, row: 'front' as const, moveIndex: 0 };
  const ready = { ...base, waveArrival: false, heroes: [wolf] };
  const rend = endTurnSteps(ready).find(step => step.move?.name === 'Rend');
  assert.ok(rend);
  assert.ok(rend.state.player.hp < ready.player.hp);
  assert.ok(rend.state.player.statuses.bleed > 0);
  const shielded = { ...ready, player: addStatus(ready.player, 'invincible', 2) };
  const blocked = endTurnSteps(shielded).find(step => step.move?.name === 'Rend');
  assert.ok(blocked);
  assert.equal(blocked.state.player.hp, shielded.player.hp);
  assert.equal(blocked.state.player.statuses.bleed, 0);
  assert.equal(blocked.state.player.statuses.invincible, 1);
  const last = endTurn({ ...shielded, player: addStatus(ready.player, 'invincible', 1) });
  assert.equal(last.player.statuses.invincible, 0);
  const unshielded = endTurn({ ...last, heroes: [{ ...wolf, moveIndex: 0 }] });
  assert.ok(unshielded.player.hp < last.player.hp);
});

void test('Invincible spends a stack on a Hex detonation but not on a support move', () => {
  const base = fightWith(['backhand']);
  const actor = { ...base.heroes[0]!, heroId: 'holt' as const, row: 'front' as const, moveIndex: 0 };
  const player = addStatus(addStatus(base.player, 'hex', 9), 'invincible', 2);
  const triggered = hexBurn(player);
  const after = endTurn({ ...base, player: triggered, heroes: [actor] });
  assert.equal(triggered.statuses.invincible, 1);
  assert.equal(triggered.invincibleBlocks, 1);
  assert.equal(after.player.invincibleBlocks, 1, "round decay does not count as an impact");
  assert.equal(after.player.hp, player.hp);
  // The support move costs nothing. The round's own decay spends the last stack.
  assert.equal(after.player.statuses.invincible, 0);
});

void test('the villain\'s Invincible loses 1 stack each round on top of the stacks attacks spend', () => {
  const base = fightWith(['backhand']);
  const shielded = { ...base, player: addStatus(base.player, 'invincible', 3) };
  assert.equal(openPlayerRound(shielded).player.statuses.invincible, 2);
  assert.equal(openPlayerRound({ ...base, player: addStatus(base.player, 'invincible', 1) }).player.statuses.invincible, 0);
});

void test('guard absorbs damage before HP', () => {
  const guarded = { ...createCombatant(20, 20), guard: 5 };
  const hit = takeDamage(guarded, 8);
  assert.equal(hit.guard, 0);
  assert.equal(hit.hp, 17);
});

void test('wrath adds to each hit and weaken cuts damage by 25%', () => {
  const base = createCombatant(10, 10);
  assert.equal(
    attackDamage(6, { ...base, statuses: { ...NO_STATUSES, wrath: 2 } }),
    8
  );
  assert.equal(
    attackDamage(8, { ...base, statuses: { ...NO_STATUSES, weaken: 1 } }),
    6
  );
});

void test('Poison loses one stack after each damage tick and expires', () => {
  const poisoned = {
    ...createCombatant(100, 100),
    statuses: { ...NO_STATUSES, poison: 8, weaken: 1 },
  };
  const ticked = poisonTick(poisoned);
  assert.equal(ticked.hp, 92);
  assert.equal(ticked.statuses.poison, 7);
  const next = poisonTick(ticked);
  assert.equal(next.hp, 85);
  assert.equal(next.statuses.poison, 6);
  assert.equal(next.poisonDamageTaken, 15);
  const expired = poisonTick(addStatus(createCombatant(10, 10), 'poison', 1));
  assert.equal(expired.hp, 9);
  assert.equal(expired.statuses.poison, 0);
  assert.equal(poisonTick(expired), expired);
  assert.equal(poisonTick(createCombatant(10, 10)).statuses.poison, 0);
  // Upkeep (after the turn) leaves it alone now.
  const upkept = endOfTurnUpkeep(poisoned);
  assert.equal(upkept.hp, 100);
  assert.deepEqual(upkept.statuses, { ...NO_STATUSES, poison: 8 });
});

void test('a poisoned hero loses HP right before it acts; the villain at turn start', () => {
  const start = squireAndArcher([]);
  const squire = start.heroes[0]!;
  const state: CombatState = {
    ...start,
    player: {
      ...start.player,
      statuses: { ...start.player.statuses, poison: 4 },
    },
    heroes: start.heroes.map((unit) =>
      unit.uid === squire.uid
        ? { ...unit, statuses: { ...unit.statuses, poison: 3 } }
        : unit
    ),
  };
  const steps = endTurnSteps(state);
  const moveAt = steps.findIndex((step) => step.actorUid === squire.uid);
  const before = steps[moveAt - 1]!.state.heroes.find(
    (unit) => unit.uid === squire.uid
  )!;
  assert.equal(before.hp, squire.hp - 3, 'its poison beat comes first');
  assert.equal(before.statuses.poison, 2);
  // The villain's poison ticks when its next turn starts.
  assert.equal(steps[0]!.state.player.statuses.poison, 4, 'not at its end');
  assert.equal(steps.at(-1)!.state.player.statuses.poison, 3);
});

void test('hex is left alone by end-of-turn upkeep', () => {
  const hexed = {
    ...createCombatant(20, 20),
    statuses: { ...NO_STATUSES, hex: 3 },
  };
  const after = endOfTurnUpkeep(hexed);
  assert.equal(after.hp, 20);
  assert.equal(after.statuses.hex, 3);
});

void test('a Hex trigger deals damage equal to its stacks without consuming them', () => {
  for (const hex of [0, 1, 2, 3, 4, 5, 6, 9, 12, 13, 16]) {
    const after = hexBurn(addStatus(createCombatant(100, 100), 'hex', hex));
    assert.equal(after.hp, 100 - hex);
    assert.equal(after.statuses.hex, hex);
  }
});

void test('first Hex primes; reapplication triggers at the combined count', () => {
  const target = createCombatant(100, 100);
  const primed = applyHex(target, 4);
  assert.equal(primed.hp, 100);
  assert.equal(primed.statuses.hex, 4);
  const burst = applyHex(primed, 3);
  assert.equal(burst.hp, 93);
  assert.equal(burst.statuses.hex, 7);
  assert.equal(burst.hexDamageTaken, 7);
  assert.equal(applyHex(burst, 0), burst);
});

void test('ordinary cards and movement leave active Hex unchanged on both sides', () => {
  const fight = fightWith(['backhand']);
  const state = { ...fight, player: addStatus(fight.player, 'hex', 4), heroes: [addStatus(fight.heroes[0]!, 'hex', 3)] };
  const paid = playCard(state, 0, state.heroes[0]!.uid);
  assert.equal(paid.player.hp, state.player.hp);
  assert.equal(paid.player.statuses.hex, 4);
  assert.equal(paid.heroes[0]?.statuses.hex, 3);
  assert.equal(paid.heroes[0]?.hexDamageTaken ?? 0, 0);
  const stepped = move(paid, 'backStep');
  assert.equal(stepped.player.hp, paid.player.hp);
  assert.equal(stepped.player.statuses.hex, 4);
  assert.equal(stepped.heroes[0]?.statuses.hex, 3);
  assert.equal(stepped.heroes[0]?.hexDamageTaken ?? 0, 0);
});

void test('Hex primes only its target, with no global growth or turn-start burst', () => {
  const fight = squireAndArcher(['mourningHex']);
  const [first, second] = fight.heroes;
  assert.ok(first && second);
  const state = { ...fight, heroes: [addStatus({ ...first, hp: 50, maxHp: 50 }, 'hex', 9), { ...second, hp: 50, maxHp: 50 }] };
  const applied = playCard(state, 0, second.uid);
  assert.deepEqual(applied.heroes.map(unit => unit.statuses.hex), [9, 3]);
  assert.deepEqual(applied.heroes.map(unit => unit.hp), [50, 50]);
  const opening = startPlayerTurn(applied);
  assert.deepEqual(opening.heroes.map(unit => unit.statuses.hex), [9, 3]);
  assert.deepEqual(opening.heroes.map(unit => unit.hp), [50, 50]);
});

void test('reapplying Hex can kill its recipient without affecting other Hexed units', () => {
  const fight = squireAndArcher(['mourningHex']);
  const [first, second] = fight.heroes;
  assert.ok(first && second);
  const state = { ...fight, heroes: [addStatus({ ...first, hp: 3 }, 'hex', 2), addStatus(second, 'hex', 3)] };
  const after = playCard(state, 0, first.uid);
  assert.equal(after.slain, fight.slain + 1);
  assert.equal(after.fallen.at(-1)?.hexDamageTaken, 5);
  assert.equal(after.heroes[0]?.statuses.hex, 3);
  assert.equal(after.heroes[0]?.hp, second.hp);
});

void test('Mass Disrupt triggers each Hexed recipient, and does not spread to another unit', () => {
  const fight = squireAndArcher(['massDisrupt']);
  const [first, second] = fight.heroes;
  assert.ok(first && second);
  const after = playCard({ ...fight, energy: 4, heroes: [addStatus({ ...first, hp: 50, maxHp: 50 }, 'hex', 7), second] }, 0, -1);
  assert.equal(after.heroes[0]?.hp, 43);
  assert.equal(after.heroes[0]?.statuses.hex, 7);
  assert.equal(after.heroes[1]?.hp, second.hp);
  assert.equal(after.heroes[1]?.statuses.hex, 0);
  assert.deepEqual(after.heroes.map(unit => unit.disruptedOutput), [5, 5]);
});

void test('incoming damage preview accounts for every attack and existing defenses but not Hex', () => {
  const state = settled(startCombat({
    hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['squire', 'archer'], might: 1, seed: 7,
  }));
  const single = { ...state, heroes: state.heroes.slice(0, 1) };
  const open = potentialEnemyHpLoss(state);
  assert.ok(open > potentialEnemyHpLoss(single) && potentialEnemyHpLoss(single) > 0);
  const guarded = { ...state, player: { ...state.player, guard: 100 } };
  assert.equal(potentialEnemyHpLoss(guarded), 0);
  const hexed = { ...state, player: addStatus(state.player, 'hex', 7) };
  assert.equal(potentialEnemyHpLoss(hexed), open);
  assert.equal(pendingPlayerHexDamage(hexed), 0);
  assert.equal(potentialEnemyHpLoss({ ...state, waveArrival: true }), 0);
  assert.equal(potentialEnemyHpLoss({ ...state, player: addStatus(state.player, 'cloak', 2) }), 0);
});

void test('incoming damage preview assumes chance-based misses do not save the player', () => {
  const state = fightWith(['backhand']);
  const evasive = { ...state, player: addStatus(state.player, 'reflex', 1) };
  const before = structuredClone(evasive);
  const incoming = potentialEnemyHpLoss(evasive);
  assert.equal(incoming, potentialEnemyHpLoss(state));
  assert.ok(incoming > 0);
  for (const rng of [2, 20, 200, 2000, 20000])
    assert.equal(potentialEnemyHpLoss({ ...evasive, rng }), incoming);
  assert.deepEqual(evasive, before);
  const fragile = { ...state, player: { ...state.player, hp: 2 } };
  assert.equal(potentialEnemyHpLoss(fragile), 2);
});

void test('the Burn preview matches the next opening tick without including Hex or enemy attacks', () => {
  const state = fightWith(['backhand']);
  const burning = { ...state, player: addStatus(addStatus(state.player, 'hex', 7), 'burn', 11) };
  assert.equal(pendingPlayerBurnDamage(state), 0);
  assert.equal(pendingPlayerBurnDamage(burning), 11);
  const protectedState = { ...burning, player: castTimedProtection(burning.player, 2) };
  const protectedLoss = pendingPlayerBurnDamage(protectedState);
  assert.ok(protectedLoss > 0 && protectedLoss < 11);
  const opened = openPlayerRound(finishPlayerTurn(protectedState)).player;
  assert.equal((opened.burnDamageTaken ?? 0) - (protectedState.player.burnDamageTaken ?? 0), protectedLoss);
  assert.equal(pendingPlayerBurnDamage({ ...burning, player: { ...burning.player, hp: 3 } }), 3);
});

void test('idle Hex never bursts or enters the forecast on a turn opening or wave arrival', () => {
  const fight = fightWith(['backhand']);
  for (const arrival of [false, true]) {
    const state = { ...fight, waveArrival: arrival, player: addStatus(fight.player, 'hex', 6),
      heroes: fight.heroes.map(unit => addStatus(unit, 'hex', 6)) };
    assert.equal(pendingPlayerHexDamage(state), 0);
    const result = endTurn(state);
    assert.equal(result.player.statuses.hex, 6);
    assert.equal(result.heroes[0]?.statuses.hex, 6);
    assert.equal(result.player.hexDamageTaken ?? 0, 0);
  }
});

void test('an ordinary enemy support move does not grow player Hex', () => {
  const fight = startCombat({
    hp: 50,
    maxHp: 50,
    deck: ['backhand'],
    heroIds: ['bard'],
    might: 1,
    seed: 7,
  });
  const hexed: CombatState = {
    ...fight,
    player: { ...fight.player, statuses: { ...NO_STATUSES, hex: 5 } },
  };
  const steps = endTurnSteps(hexed);
  const bard = steps.find(step => step.actorUid === fight.heroes[0]?.uid);
  assert.equal(bard?.state.player.statuses.hex, 5);
  assert.equal(bard?.state.player.hp, 50, 'no burst during the Bard move');
  const next = steps.at(-1)!.state;
  assert.equal(next.player.hp, 50);
  assert.equal(next.player.statuses.hex, 5);
  assert.equal(pendingPlayerHexDamage(hexed), 0);
  const below = { ...hexed, player: addStatus(hexed.player, 'hex', -1) };
  assert.equal(pendingPlayerHexDamage(below), 0);
  assert.equal(endTurn(below).player.hp, 50);
});

void test('the enemy caster applies its printed Hex and later allies do not grow it', () => {
  const battle = settled(startCombat({
    hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['archmage', 'squire'], might: 1, seed: 7,
  }));
  const heroes = battle.heroes.map(unit => unit.heroId === 'archmage' ? { ...unit, moveIndex: 1 } : unit);
  const steps = endTurnSteps({ ...battle, heroes });
  const enemyMoves = steps.filter(step => step.actorUid !== null);
  assert.deepEqual(enemyMoves.map(step => step.state.player.statuses.hex), [4, 4]);
  assert.ok(enemyMoves.every(step => !step.state.player.hexDamageTaken));
  assert.equal(steps.at(-1)?.state.player.hexDamageTaken ?? 0, 0);
  const stacked = endTurnSteps({ ...battle, heroes, player: addStatus(battle.player, 'hex', 2) });
  assert.deepEqual(stacked.filter(step => step.actorUid !== null).map(step => step.state.player.statuses.hex), [6, 6]);
  assert.equal(pendingPlayerHexDamage({ ...battle, heroes, player: addStatus(battle.player, 'hex', 2) }), 6);
  assert.equal(stacked.at(-1)?.state.player.hexDamageTaken, 6);
});

void test('burn deals its value, then halves (a half rounds down)', () => {
  const halves: [number, number][] = [
    [1, 0],
    [2, 1],
    [3, 1],
    [4, 2],
    [9, 4],
  ];
  for (const [burn, after] of halves) {
    const burning = burnTick({
      ...createCombatant(20, 20),
      statuses: { ...NO_STATUSES, burn },
    });
    assert.equal(burning.hp, 20 - burn);
    assert.equal(burning.statuses.burn, after, `burn ${burn}`);
  }
});

void test('new Burn deals damage immediately and keeps every new and existing stack', () => {
  const target = addStatus(createCombatant(30, 30), 'burn', 4);
  const ignited = applyBurn(target, 5);
  assert.equal(ignited.hp, 25);
  assert.equal(ignited.statuses.burn, 9);
  assert.equal(ignited.burnDamageTaken, 5);
  const ticked = burnTick(ignited);
  assert.equal(ticked.hp, 16);
  assert.equal(ticked.statuses.burn, 4);
  assert.equal(ticked.burnDamageTaken, 14);
});

void test('Guard absorbs Burn on application and on later ticks without counting as a Shock hit', () => {
  const target = { ...addStatus(createCombatant(30, 30), 'shock', 5), guard: 8, shockHits: 1 };
  const ignited = applyBurn(target, 5);
  assert.deepEqual([ignited.hp, ignited.guard, ignited.statuses.burn, ignited.burnDamageTaken], [30, 3, 5, 0]);
  const ticked = burnTick(ignited);
  assert.deepEqual([ticked.hp, ticked.guard, ticked.statuses.burn, ticked.burnDamageTaken], [28, 0, 2, 2]);
  assert.equal(ticked.shockHits, 1);
});

void test('Burn can break Sloth\'s charged Guard and stun him without taking HP', () => {
  const sloth = fightWith(['sear']).heroes[0]!;
  const charged = { ...sloth, heroId: 'sloth' as const, guard: 5, inertiaReady: true };
  const burned = applyBurn(charged, 5);
  assert.deepEqual([burned.hp, burned.guard, burned.stunTurns], [charged.hp, 0, 1]);
});

void test('Flame Rush has Charge and deals its melee hit, then applies Burn immediately', () => {
  const battle = fightWith(['sear']);
  const unit = battle.heroes[0]!;
  const result = playCard(battle, 0, unit.uid).heroes[0]!;
  assert.equal(getCard('sear').name, 'Flame Rush');
  assert.deepEqual(describeCard('sear'), ['Damage 5', 'Burn 3', 'Charge']);
  assert.equal(result.hp, unit.hp - 8);
  assert.equal(result.statuses.burn, 3);
  assert.equal(result.burnDamageTaken, 3);
});

void test('enemy Burn applies immediately before the next player turn', () => {
  const battle = settled(startCombat({
    hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['maren'], might: 1, seed: 7,
  }));
  const maren = { ...battle.heroes[0]!, moveIndex: 1 };
  const beat = endTurnSteps({ ...battle, heroes: [maren] }).find(step => step.actorUid === maren.uid);
  assert.equal(beat?.state.player.hp, 95);
  assert.equal(beat?.state.player.statuses.burn, 5);
  assert.equal(beat?.state.player.burnDamageTaken, 5);
});

void test('a burning hero burns once at the start of its turn, before it acts', () => {
  const fight = settled(
    startCombat({
      hp: 999,
      maxHp: 999,
      deck: ['backhand'],
      heroIds: ['squire'],
      might: 1,
      seed: 7,
    })
  );
  const burning: CombatState = {
    ...fight,
    heroes: fight.heroes.map((unit) => ({
      ...unit,
      statuses: { ...unit.statuses, burn: 3 },
    })),
  };
  const squire = burning.heroes[0]!;
  const steps = endTurnSteps(burning);
  const actedAt = steps.findIndex((step) => step.actorUid === squire.uid);
  // The tick is its own beat just before the action.
  const before = steps[actedAt - 1]!.state.heroes.find((unit) => unit.uid === squire.uid)!;
  assert.equal(before.hp, squire.hp - 3);
  assert.equal(before.statuses.burn, 1);
  // The action itself does not tick Burn again.
  const after = steps[actedAt]!.state.heroes.find((unit) => unit.uid === squire.uid)!;
  assert.equal(after.burnDamageTaken, 3);
  assert.equal(after.statuses.burn, 1);
});

void test('Lethal Burn resolves before the first action and cancels the move and pending volley', () => {
  const fight = startCombat({
    hp: 50, maxHp: 50, deck: ['backhand'], heroIds: ['archer', 'squire'], might: 1, seed: 7,
  });
  const archer = fight.heroes.find(unit => unit.heroId === 'archer')!;
  const burning = { ...archer, hp: 2, statuses: { ...archer.statuses, burn: 3 } };
  const steps = endTurnSteps({ ...fight,
    heroes: fight.heroes.map(unit => unit.uid === archer.uid ? burning : { ...unit, row: 'front' as const, col: 0 }),
    heavenGates: { actorUid: archer.uid, firesOnTurn: fight.turn, seed: 1 },
  });
  const tick = steps.find(step => step.burnUpkeepUid === archer.uid);
  assert.ok(tick);
  assert.ok(tick.state.fallen.some(unit => unit.uid === archer.uid));
  assert.equal(tick.state.player.hp, fight.player.hp);
  assert.ok(!steps.some(step => step.actorUid === archer.uid || step.heavenVolley));
  assert.ok(steps.some(step => step.actorUid === fight.heroes.find(unit => unit.heroId === 'squire')?.uid));
});

void test('Burn ticks once for a two-action enemy, not after each move', () => {
  const start = dragonFight();
  const dragon = start.heroes[0]!;
  const steps = endTurnSteps({ ...start, heroes: [addStatus(dragon, 'burn', 8)] });
  assert.equal(steps.filter(step => step.actorUid === dragon.uid).length, 2);
  const after = steps.at(-1)!.state.heroes.find(unit => unit.uid === dragon.uid)!;
  assert.equal(after.burnDamageTaken, 8);
  assert.equal(after.statuses.burn, 4);
});

void test('a villain who already ticked Burn this turn waits until its next opening', () => {
  const fight = startCombat({
    hp: 50,
    maxHp: 50,
    deck: ['backhand'],
    heroIds: ['bard'],
    might: 1,
    seed: 7,
  });
  const burning: CombatState = {
    ...fight,
    player: { ...fight.player, statuses: { ...NO_STATUSES, burn: 4 } },
    playerBurnTickTurn: fight.turn,
  };
  const steps = endTurnSteps(burning);
  assert.equal(steps[0]!.state.player.statuses.burn, 4);
  assert.equal(steps[0]!.state.player.burnDamageTaken ?? 0, 0);
  const opened = steps.at(-1)!.state.player;
  assert.equal(opened.burnDamageTaken, 4);
  assert.equal(opened.statuses.burn, 2);
});

void test('late player Burn ticks at turn end without another tick on the same transition', () => {
  const fight = startCombat({ hp: 50, maxHp: 50, deck: [], heroIds: ['bard'], might: 1, seed: 7 });
  const burning = { ...fight, waveArrival: true, player: applyBurn(fight.player, 4) };
  const steps = endTurnSteps(burning);
  assert.equal(pendingPlayerBurnDamage(burning), 4);
  assert.equal(burning.player.burnDamageTaken, 4); // Immediate application is not a periodic tick.
  assert.equal(steps[0]!.state.player.burnDamageTaken, 8);
  const opened = steps.at(-1)!.state;
  assert.equal(opened.player.burnDamageTaken, 8);
  assert.equal(opened.player.statuses.burn, 2);
  assert.equal(endTurn(opened).player.burnDamageTaken, 10);
});

void test('a burning arrival that never acts gets one fallback tick', () => {
  const fight = startCombat({ hp: 50, maxHp: 50, deck: [], heroIds: ['bard'], might: 1, seed: 7 });
  const hero = addStatus(fight.heroes[0]!, 'burn', 4);
  const steps = endTurnSteps({ ...fight, waveArrival: true, heroes: [hero] });
  assert.ok(steps.every(step => step.actorUid === null));
  assert.equal(steps.filter(step => step.burnUpkeepUid === hero.uid).length, 1);
  assert.equal(steps.at(-1)!.state.heroes[0]?.burnDamageTaken, 4);
  assert.equal(steps.at(-1)!.state.heroes[0]?.statuses.burn, 2);
});

void test('legacy Frost takes 1 per stack off every hit, never below 0', () => {
  const frozen = (frost: number) => ({
    ...createCombatant(20, 20),
    legacyFrostPenalty: true as const,
    statuses: { ...NO_STATUSES, frost },
  });
  assert.equal(attackDamage(8, frozen(3)), 5);
  assert.equal(attackDamage(8, frozen(10)), 0);
});

void test('Frost loses exactly one stack after the unit acts', () => {
  const thawed = frostThaw({
    ...createCombatant(20, 20),
    statuses: { ...NO_STATUSES, frost: 5 },
  });
  assert.equal(thawed.statuses.frost, 4);
  assert.equal(thawed.hp, 20);
  assert.equal(frostThaw(createCombatant(20, 20)).statuses.frost, 0);
});

void test('Frost no longer reduces outgoing damage and still thaws after the hero acts', () => {
  const fight = settled(
    startCombat({
      hp: 999,
      maxHp: 999,
      deck: ['backhand'],
      heroIds: ['squire'],
      might: 1,
      seed: 7,
    })
  );
  const frosted: CombatState = {
    ...fight,
    heroes: fight.heroes.map((unit) => ({
      ...unit,
      statuses: { ...unit.statuses, frost: 3 },
    })),
  };
  const squire = frosted.heroes[0]!;
  const acted = endTurnSteps(frosted).find(
    (step) => step.actorUid === squire.uid
  )!;
  assert.equal(frosted.player.hp - acted.state.player.hp, 5);
  const after = acted.state.heroes.find((unit) => unit.uid === squire.uid)!;
  assert.equal(after.statuses.frost, 2);
});

void test('player Frost thaws once per card or move, not on End Turn', () => {
  const base = withHand(fightWith(['twinDaggers']), ['twinDaggers']);
  const uid = base.heroes[0]!.uid;
  const frosted = {
    ...base,
    player: { ...base.player, statuses: { ...base.player.statuses, frost: 5 } },
    heroes: base.heroes.map(unit => ({ ...unit, statuses: { ...unit.statuses, frost: 5 } })),
  };
  const after = playCard(frosted, 0, uid);
  assert.equal(after.heroes.find(unit => unit.uid === uid)?.statuses.frost, 4, 'a card thaws enemy Frost once');
  assert.equal(after.player.statuses.frost, 4, 'multi-hit cards are one action');
  const retreated = move(after, 'backStep');
  assert.equal(retreated.player.statuses.frost, 3, 'a movement button is an action');
  assert.equal(retreated.heroes.find(unit => unit.uid === uid)?.statuses.frost, 3, 'movement thaws enemy Frost once');
  assert.equal(finishPlayerTurn(retreated).player.statuses.frost, 3);
});

void test('Shock keeps its stacks between actions; only a burst halves them', () => {
  const shocked = {
    ...createCombatant(50, 50),
    statuses: { ...NO_STATUSES, shock: 3 },
  };
  assert.equal(afterAction(afterAction(shocked)).statuses.shock, 3);
  assert.equal(afterPlayerTurnAfflictions(shocked).statuses.shock, 3);
  assert.equal(burstShock(shocked).statuses.shock, 1);
  assert.equal(burstShock(shocked).shockBursts, 1);
});

void test("a shocked hero's own attacks never set off its Shock", () => {
  const start = griffonFight();
  const griffon = griffonOf(start);
  const names = getHero('grandGriffon').moves.map((m) => m.name);
  const shocked: CombatState = {
    ...start,
    heroes: start.heroes.map((unit) =>
      unit.uid === griffon.uid
        ? {
            ...unit,
            moveIndex: names.indexOf('Triple Slice'),
            statuses: { ...unit.statuses, shock: 4 },
          }
        : unit
    ),
  };
  const after = endTurnSteps(shocked).find(
    (step) => step.actorUid === griffon.uid
  )!.state;
  const hero = after.heroes.find((unit) => unit.uid === griffon.uid)!;
  assert.equal(hero.shockBursts ?? 0, 0);
  assert.equal(hero.hp, griffon.hp);
  assert.equal(hero.statuses.shock, 4, 'Shock no longer fades');
});

/** A combatant with its Bleed set. */
const withBleed = <T extends { statuses: typeof NO_STATUSES }>(
  unit: T,
  bleed: number
): T => ({ ...unit, statuses: { ...unit.statuses, bleed } });

void test('Bleed totals one half-stack bite per landed physical attack, then loses one stack', () => {
  // A hit alone no longer sets it off.
  const bleeding = {
    ...createCombatant(50, 50),
    statuses: { ...NO_STATUSES, bleed: 9 },
  };
  const hit = takeHit(bleeding, 2, 'melee');
  assert.equal(hit.hp, 48);
  assert.equal(hit.statuses.bleed, 9);
  // A single landed hit contributes one bite, then Bleed -1.
  assert.equal(BLEED_BITE_FACTOR, 1 / 2);
  const bitten = bleedOnAttack(bleeding, 9);
  assert.equal(bitten.hp, 50 - 5);
  assert.equal(bitten.statuses.bleed, 8);
  assert.equal(bitten.bleedTaken, 5, 'counted for the bleed number');
  // Played: a three-hit volley on Bleed 9 adds one bite of 5.
  const start = withHand(fightWith([]), []);
  const uid = start.heroes[0]?.uid ?? -1;
  const state: CombatState = {
    ...start,
    heroes: start.heroes.map((unit) =>
      unit.uid === uid ? withBleed({ ...unit, hp: 500, maxHp: 500 }, 9) : unit
    ),
  };
  const play = (card: CardId) =>
    playCard(withHand(state, [card]), 0, uid).heroes.find(
      (unit) => unit.uid === uid
    )!;
  const volleyed = play('barbedVolley');
  assert.equal(volleyed.hp, 500 - 3 - 5);
  assert.equal(volleyed.bleedTaken, 5);
  assert.equal(previewCardPlay(withHand(state, ['barbedVolley']), 0, [uid]).bleedDamage.get(uid), 5);
  assert.equal(previewCardPlay(withHand(state, ['chaosBolt']), 0, [uid]).bleedDamage.has(uid), false);
  const alreadyBled = { ...state, heroes: state.heroes.map(unit => ({ ...unit, bleedTaken: 8 })) };
  assert.equal(previewCardPlay(withHand(alreadyBled, ['barbedVolley']), 0, [uid]).bleedDamage.get(uid), 5, 'exclude earlier bites');
  const guarded = { ...state, heroes: state.heroes.map(unit => ({ ...unit, guard: 100 })) };
  assert.equal(previewCardPlay(withHand(guarded, ['barbedVolley']), 0, [uid]).bleedDamage.has(uid), false, 'Guard prevents HP damage');
  // Its own 3 x Bleed 2 land too: 9 + 6, then -1 for the bite.
  assert.equal(volleyed.statuses.bleed, 14);
  const beats = playCardSteps(withHand(state, ['barbedVolley']), 0, uid).slice(0, -1);
  assert.ok(beats.slice(0, -1).every(beat => (beat.heroes[0]?.bleedTaken ?? 0) === 0));
  assert.equal(beats.at(-1)?.heroes[0]?.bleedTaken, 5);
  // Magic doesn't set it off, nor does it tick between actions.
  assert.equal(play('chaosBolt').statuses.bleed, 9);
  assert.equal(afterAction(bleeding).statuses.bleed, 9);
  assert.ok(BANE_AFFLICTIONS.has('bleed'));
  assert.ok(!('venom' in NO_STATUSES), 'Venom is gone');
});

void test('enemy volleys apply one Bleed bite per attack', () => {
  const base = squireAndArcher(['backhand']);
  const state = { ...base, player: withBleed({ ...base.player, hp: 100, maxHp: 100 }, 9) };
  const archer = heroNamed(state, 'archer')!;
  const steps = endTurnSteps(state);
  const index = steps.findIndex(step => step.actorUid === archer.uid && step.attackType === 'range');
  assert.ok(index >= 0);
  const before = steps[index - 1]?.state.player ?? state.player;
  const after = steps[index]!.state.player;
  assert.equal((after.bleedTaken ?? 0) - (before.bleedTaken ?? 0), bleedBiteOf(before.statuses.bleed));
  assert.equal(after.statuses.bleed, before.statuses.bleed - 1);
});

void test('Shock applications and individual hits share the same three-event counter', () => {
  const fight = fightWith(['staticCharge', 'twinDaggers', 'manaDart']);
  const target = fight.heroes[0]!;
  const charged = { ...fight, energy: 9, heroes: [{ ...target, hp: 500, maxHp: 500,
    statuses: { ...target.statuses, shock: 2 } }] };
  const applied = playCard(withHand(charged, ['staticCharge']), 0, target.uid);
  assert.equal(applied.heroes[0]!.shockBursts ?? 0, 0);
  assert.equal(applied.heroes[0]!.statuses.shock, 7);
  const attacked = playCard(withHand(applied, ['twinDaggers']), 0, target.uid);
  assert.equal(applied.heroes[0]!.shockHits, 1, 'a stack application counts once');
  assert.equal(attacked.heroes[0]!.shockBursts, 1, 'two hits plus one application trigger it');
  assert.equal(attacked.heroes[0]!.shockDamageTaken, 7 * SHOCK_BURST_FACTOR);
  assert.equal(attacked.heroes[0]!.statuses.shock, 3);
  const repeated = playCard(withHand(attacked, ['manaDart']), 0, target.uid);
  assert.equal(repeated.heroes[0]!.shockBursts, 1);
  assert.equal(repeated.heroes[0]!.shockHits, 1, 'Magic starts the next count');
  assert.equal(repeated.heroes[0]!.shockDamageTaken, 7 * SHOCK_BURST_FACTOR);
});

void test('Shock applications and landed attacks each count once in updated fights', () => {
  const fight = fightWith(['staticCharge', 'twinDaggers', 'manaDart']);
  const target = fight.heroes[0]!;
  const charged = {
    ...fight,
    player: { ...fight.player, shockPerAttack: true as const },
    energy: 9,
    heroes: [{ ...target, hp: 500, maxHp: 500, statuses: { ...target.statuses, shock: 2 } }],
  };
  const applied = playCard(withHand(charged, ['staticCharge']), 0, target.uid);
  assert.equal(applied.heroes[0]!.shockHits, 1);
  const attacked = playCard(withHand(applied, ['twinDaggers']), 0, target.uid);
  assert.equal(attacked.heroes[0]!.shockHits, 2, 'both dagger hits count as one attack');
  assert.equal(attacked.heroes[0]!.shockBursts ?? 0, 0);
  const repeated = playCard(withHand(attacked, ['manaDart']), 0, target.uid);
  assert.equal(repeated.heroes[0]!.shockBursts, 1);
  assert.equal(repeated.heroes[0]!.statuses.shock, 3);
});

void test('a multi-hit enemy attack advances the updated Shock counter once', () => {
  const start = griffonFight();
  const shocked = {
    ...start,
    player: {
      ...start.player,
      shockPerAttack: true as const,
      statuses: { ...start.player.statuses, shock: 6 },
    },
  };
  const sliced = endTurnSteps(shocked).find((step) => step.actorUid === griffonOf(start).uid)!.state;
  assert.equal(sliced.player.shockHits, 1);
  assert.equal(sliced.player.statuses.shock, 6);
  assert.equal(sliced.player.shockBursts ?? 0, 0);
});

void test('a hero shocked by the villain: four melee hits', () => {
  const fight = settled(
    startCombat({
      hp: 999,
      maxHp: 999,
      deck: ['backhand'],
      heroIds: ['shieldmaiden'],
      might: 1,
      seed: 7,
    })
  );
  const shocked: CombatState = {
    ...fight,
    hand: ['backhand', 'backhand', 'backhand', 'backhand'],
    energy: 4,
    heroes: fight.heroes.map((unit) => ({
      ...unit,
      hp: 99,
      maxHp: 99,
      statuses: { ...unit.statuses, shock: 5 },
    })),
  };
  const uid = shocked.heroes[0]!.uid;
  const after = [0, 0, 0, 0].reduce(
    (state) => playCard(state, 0, uid),
    shocked
  );
  const maiden = after.heroes.find((unit) => unit.uid === uid)!;
  assert.equal(maiden.hp, 99 - 6 * 4 - 5 * SHOCK_BURST_FACTOR);
  assert.equal(maiden.statuses.shock, 2);
  assert.equal(maiden.shockHits, 1);
});

void test("the Rogue's Poisoned Dart poisons instead of hexing", () => {
  const dart = getHero('rogue').moves[0]!;
  assert.equal(dart.name, 'Poisoned Dart');
  assert.ok(dart.effects.some((effect) => effect.kind === 'poison'));
  assert.ok(!dart.effects.some((effect) => effect.kind === 'hex'));
});

// --- TURN FLOW ---
void test('a fight starts with a full hand and full energy', () => {
  const state = fightWith(Array<CardId>(10).fill('backhand'));
  assert.equal(state.hand.length, CARDS_PER_TURN);
  assert.equal(state.energy, ENERGY_PER_TURN);
  assert.equal(state.turn, 1);
});

void test('playing a card spends energy and damages the target', () => {
  const state = withHand(fightWith(Array<CardId>(10).fill('backhand')), [
    'backhand',
  ]);
  const after = playCard(state, 0, 1);
  assert.equal(after.energy, ENERGY_PER_TURN - 1);
  assert.equal(after.heroes[0]?.hp, 24 - 6);
  assert.deepEqual(after.discardPile, ['backhand']);
});

void test('wouldFell counts Guard and leaves the state untouched', () => {
  const base = withHand(fightWith(['backhand']), ['backhand']);
  /** The squire (uid 1) set to `hp` HP behind `guard` Guard. */
  const squireAt = (hp: number, guard: number): CombatState => ({
    ...base,
    heroes: base.heroes.map((unit) =>
      unit.uid === 1 ? { ...unit, hp, guard } : unit
    ),
  });
  assert.equal(wouldFell(squireAt(14, 0), 0, [1], 1), false);
  assert.equal(wouldFell(squireAt(6, 0), 0, [1], 1), true);
  assert.equal(wouldFell(squireAt(6, 1), 0, [1], 1), false);
});

void test('autoTargets kills the toughest it can, else hits the weakest', () => {
  const base = withHand(
    settled(
      startCombat({
        hp: 60,
        maxHp: 60,
        deck: ['backhand'],
        heroIds: ['squire', 'squire', 'squire'],
        might: 1,
        seed: 7,
      })
    ),
    ['backhand']
  );
  /** The field with each hero (by board order) set to these HP. */
  const withHp = (...hps: number[]): CombatState => ({
    ...base,
    heroes: base.heroes.map((unit, index) => ({
      ...unit,
      hp: hps[index] ?? unit.hp,
      guard: 0,
    })),
  });
  const uidAt = (state: CombatState, index: number) =>
    state.heroes[index]?.uid ?? -1;
  // Backhand deals 6: no kill possible -> lowest HP.
  const noKill = withHp(14, 9, 12);
  assert.deepEqual(autoTargets(noKill, 0), [uidAt(noKill, 1)]);
  // Two killable (5 and 6 HP) -> the tougher of them, 6.
  const kills = withHp(5, 14, 6);
  assert.deepEqual(autoTargets(kills, 0), [uidAt(kills, 2)]);
});

void test('autoTargets fills a Target N card with distinct best heroes', () => {
  const base = withHand(
    settled(
      startCombat({
        hp: 60,
        maxHp: 60,
        deck: ['reapingCuts'],
        heroIds: ['squire', 'squire', 'squire'],
        might: 1,
        seed: 7,
      })
    ),
    ['reapingCuts']
  );
  const state: CombatState = {
    ...base,
    heroes: base.heroes.map((unit, index) => ({
      ...unit,
      hp: [14, 3, 9][index] ?? unit.hp,
      guard: 0,
    })),
  };
  const uids = state.heroes.map((unit) => unit.uid);
  // Reaping Cuts (4 each, Target 2): kills the 3 HP one, then the
  // weakest of the rest (9 HP).
  assert.deepEqual(autoTargets(state, 0), [uids[1], uids[2]]);
  // A pick already made stays first; the fill skips it.
  assert.deepEqual(autoTargets(state, 0, [uids[0] ?? -1]), [uids[0], uids[1]]);
});

void test('a card that costs too much is refused', () => {
  const broke = { ...withHand(fightWith(['ruin']), ['ruin']), energy: 1 };
  assert.equal(canPlayCard(broke, 0), false);
  assert.equal(playCard(broke, 0, 1), broke);
});

void test('Seethe adds one Wrath each play and is removed after its third use', () => {
  let state: CombatState = { ...withHand(fightWith(['seethe']), ['seethe']), energy: 3, drawPile: [], discardPile: [] };
  assert.ok(describeCard('seethe').includes('Consume 3/3'));
  for (let use = 1; use <= 3; use++) {
    state = playCard(state, 0, 1);
    assert.equal(state.player.statuses.wrath, use);
    if (use < 3) {
      assert.deepEqual(state.removedPile, []);
      assert.deepEqual(state.discardPile, ['seethe']);
      state = drawCards(state, 1);
    }
  }
  assert.deepEqual(state.removedPile, ['seethe']);
  assert.deepEqual(state.discardPile, []);
});

void test('removed cards stay out of the reshuffle', () => {
  const state = {
    ...withHand(fightWith(['purge']), ['purge']),
    drawPile: [],
    discardPile: [],
    usesSpent: { purge: 2 },
  };
  const after = endTurn(playCard(state, 0, 1));
  assert.deepEqual(after.hand, []);
  assert.deepEqual(after.removedPile, ['purge']);
});

void test('killing the last hero wins the fight and counts it as slain', () => {
  const dealt = withHand(fightWith(['backhand']), ['backhand']);
  // A wounded Squire, so one card is lethal whatever the catalog HP.
  const state = { ...dealt, heroes: dealt.heroes.map((hero) => ({ ...hero, hp: 1 })) };
  const after = playCard(state, 0, 1);
  assert.equal(combatOutcome(after), 'won');
  assert.equal(after.slain, 1);
});

void test('Undying Hatred grants Might and Momentum without attacking', () => {
  const state = withHand(fightWith(['undyingHatred']), ['undyingHatred']);
  const after = playCard(state, 0, -1);
  assert.equal(after.player.statuses.might, state.player.statuses.might + 3);
  assert.equal(after.player.statuses.momentum, 1);
  assert.deepEqual(after.heroes.map(hero => hero.hp), state.heroes.map(hero => hero.hp));
  assert.equal(getCard('undyingHatred').cost, 3);
  assert.equal(getCard('undyingHatred').uses, 2);
  assert.ok(getCard('undyingHatred').keywords.includes('fightUse'));
});

void test('a stale target falls back to a living hero', () => {
  const after = playCard(
    withHand(fightWith(['backhand']), ['backhand']),
    0,
    99
  );
  assert.equal(after.heroes[0]?.hp, 24 - 6);
});

void test('ending the turn lets the hero act and deals a new hand', () => {
  const state = fightWith(Array<CardId>(10).fill('backhand'));
  const after = endTurn(state);
  assert.equal(after.player.hp, 60 - 5); // Squire opens with Swing (5).
  assert.equal(after.turn, 2);
  assert.equal(after.hand.length, CARDS_PER_TURN);
  assert.equal(after.heroes[0]?.moveIndex, 1);
});

void test('heroes act fastest first, ties by uid, beat by beat', () => {
  const state = settled(
    startCombat({
      hp: 60,
      maxHp: 60,
      deck: ['backhand'],
      heroIds: ['squire', 'rogue', 'archer', 'shieldmaiden'],
      might: 1,
      seed: 3,
    })
  );
  const order = heroTurnOrder(state.heroes).map((unit) => unit.heroId);
  assert.deepEqual(order, ['rogue', 'archer', 'squire', 'shieldmaiden']);
  const steps = endTurnSteps(state);
  const actors = steps.flatMap(({ actorUid }) =>
    actorUid === null
      ? []
      : [state.heroes.find((unit) => unit.uid === actorUid)?.heroId]
  );
  assert.deepEqual(actors, order);
  assert.deepEqual(steps.at(-1)?.state, endTurn(state));
});

// --- BUFFS ---
/** The Squire's uid in a fightWith() fight. */
const squireUid = (state: CombatState): number => state.heroes[0]?.uid ?? -1;

/** Direct HP the Squire lost when a card is played, without separate affliction damage. */
const damageWith = (cardId: CardId, buffs: Partial<typeof NO_STATUSES>) => {
  const start = withHand(fightWith(['backhand']), [cardId]);
  const buffed = {
    ...start,
    player: { ...start.player, statuses: { ...NO_STATUSES, ...buffs } },
  };
  const before = buffed.heroes[0]?.hp ?? 0;
  const after = playCard(buffed, 0, squireUid(buffed));
  const result = after.heroes[0] ?? after.fallen.at(-1);
  const afflictions = (result?.hexDamageTaken ?? 0) + (result?.burnDamageTaken ?? 0);
  return before - (result?.hp ?? 0) - Math.min(afflictions, before);
};

void test('Might, Surge and Hone each power up only their own card type', () => {
  assert.equal(damageWith('backhand', { might: 2 }), 8);
  assert.equal(damageWith('backhand', { surge: 2, hone: 2 }), 6);
  // The Squire is in Frontline: half Range damage after Hone, rounded.
  assert.equal(damageWith('spiteBolt', { hone: 3 }), 5);
  assert.equal(damageWith('manaDart', { surge: 1 }), 7);
  // Repelling Curse's small hit (Sam, 2026-12-07) is a curse hit: Might and Surge leave it at 4.
  assert.equal(damageWith('mourningCurse', { might: 5, surge: 5 }), 4);
});

void test('a type buff adds to every hit of a multi-hit card', () => {
  assert.equal(damageWith('flurry', { might: 1 }), 12);
});

void test('Reinforce adds to every Guard a card gives', () => {
  const start = withHand(fightWith(['backhand']), ['darkCloak']);
  const guarded = {
    ...start,
    player: { ...start.player, statuses: { ...NO_STATUSES, reinforce: 2 } },
  };
  assert.equal(playCard(guarded, 0, -1).player.guard, 7);
});

void test('Protection cuts each hit by its tier: I 25%, II 50%, III 75%, IV 95%', () => {
  const shielded = (tier: number) => ({
    ...createCombatant(100, 100),
    statuses: { ...NO_STATUSES, protection: tier },
  });
  const lost = (tier: number) => 100 - takeHit(shielded(tier), 20, 'melee').hp;
  assert.deepEqual([0, 1, 2, 3, 4].map(lost), [20, 15, 10, 5, 1]);
});

void test('Protection and Enfeeble round up hits, while Guard and Armor can still stop them', () => {
  const base = createCombatant(60, 60);
  const tier = (id: 'protection' | 'enfeeble', n: number) => ({
    ...base, statuses: { ...base.statuses, [id]: n },
  });
  const amounts = [0, 1, 8, 20, 21];
  assert.deepEqual(amounts.map(n => protectedAmount(tier('protection', 4), n)), [0, 1, 1, 1, 2]);
  assert.deepEqual(amounts.map(n => attackDamage(n, tier('enfeeble', 4))), [0, 1, 1, 1, 2]);
  assert.equal(protectedAmount(tier('protection', 2), 5), 3);
  assert.equal(attackDamage(5, tier('enfeeble', 2)), 3);
  const protectedUnit = tier('protection', 4);
  assert.equal(takeHit({ ...protectedUnit, guard: 1 }, 8, 'melee').hp, 60);
  assert.equal(takeHit({ ...protectedUnit, statuses: { ...protectedUnit.statuses, armor: 1 } }, 8, 'melee').hp, 60);
  const enfeebled = tier('enfeeble', 4);
  assert.equal(attackDamage(8, { ...enfeebled, statuses: { ...enfeebled.statuses, frost: 1 } }), 1);
});

void test('Protection and Instinct cap at IV on repeated casts in a turn', () => {
  for (const [card, key] of [['bulwark', 'protection'], ['instinct', 'instinct']] as const) {
    const hand = Array.from({ length: 5 }, () => card);
    const tiers: number[] = [];
    let state = { ...withHand(fightWith(['backhand']), hand), energy: 9 };
    for (let cast = 0; cast < hand.length; cast += 1) {
      state = playCard(state, 0, -1);
      tiers.push(state.player.statuses[key]);
    }
    assert.deepEqual(tiers, [1, 2, 3, 4, 4]);
  }
  assert.ok(describeCard('instinct').includes('Instinct I'));
});

void test('Hammer Grip is a self-play Defend card with Guard 8 and Momentum', () => {
  const start = fightWith(['hammerGrip']);
  assert.equal(getCard('hammerGrip').type, 'defend');
  assert.deepEqual(describeCard('hammerGrip'), ['Guard 8', 'Momentum']);
  const played = playCard(start, 0, -1);
  assert.equal(played.player.guard, start.player.guard + 8);
  assert.equal(played.player.statuses.momentum, 1);
  assert.equal(played.heroes[0]?.hp, start.heroes[0]?.hp);
});

void test('Empower stacks up to IV, refreshes, expires with Malaise, and can be dispelled', () => {
  const start = fightWith(['backhand']);
  let player = start.player;
  for (const tier of [1, 2, 3, 4, 4]) {
    player = addStatus(player, 'empower', 1);
    assert.equal(player.statuses.empower, tier);
    assert.equal(player.empowerTurns, 2);
    assert.equal(afflictionDamage(10, player, 0, 'burn'), 10 + tier);
  }
  player = tickStackingBuffs(player);
  assert.equal(player.empowerTurns, 1);
  assert.equal(addStatus(player, 'empower', 1).empowerTurns, 2);
  const expired = openPlayerRound({ ...start, player }).player;
  assert.equal(expired.statuses.empower, 0);
  assert.equal(expired.statuses.malaise, 1);
  const [dispelled, , removed] = dispelBuffs({ ...player, statuses: { ...NO_STATUSES, empower: 4 } }, 1, start.rng);
  assert.deepEqual(removed, ['empower']);
  assert.equal(dispelled.statuses.empower, 0);
  assert.equal(dispelled.empowerTurns, 0);
  assert.match(describeStackedCardRule('Empower IV')!.description, /\+40% Magic and elemental damage/);
  assert.equal(STATUS_IS_AFFLICTION.empower, false);
});

void test('Empower boosts Magic and elemental damage, not stacks, other attacks or other afflictions', () => {
  const source = addStatus(createCombatant(100, 100), 'empower', 3);
  const target = createCombatant(100, 100);
  assert.equal(attackDamage(20, source), 20);
  assert.equal(attackDamage(20, source, 'melee'), 20);
  assert.equal(attackDamage(20, source, 'magic'), 26);
  const burned = applyBurn(target, 20, source);
  assert.equal(burned.hp, 74);
  assert.equal(burned.statuses.burn, 20);
  assert.equal(burnTick(burned, source).hp, 48);
  assert.equal(poisonTick(addStatus(target, 'poison', 20), source).hp, 80);
  assert.equal(hexBurn(addStatus(target, 'hex', 20), source).hp, 80);
  assert.equal(burstShock(addStatus(target, 'shock', 10), source).hp, 74);
  assert.equal(shatterFrost(addStatus(target, 'frost', 10), source).hp, 87);
  assert.equal(bleedOnAttack(addStatus(target, 'bleed', 30), 30, source).hp,
    100 - afflictionDamage(bleedBiteOf(30), source));
});

void test('Mirror of Want boosts affliction damage immediately for exactly three turns', () => {
  const start = withHand(fightWith(['backhand']), ['sinEnvyLegendary']);
  const cast = playCard({ ...start, energy: 9 }, 0, -1);
  assert.equal(cast.lastingPlays?.[0]?.cardId, 'sinEnvyLegendary');
  assert.deepEqual(describeCard('sinEnvyLegendary'), ['+50% Affliction Damage', 'Lasting 3']);
  const target = createCombatant(100, 100);
  const rounds = [cast, startPlayerTurn(cast), startPlayerTurn(startPlayerTurn(cast))];
  for (const { player } of rounds) {
    assert.equal(afflictionDamage(20, player), 30);
    assert.equal(attackDamage(20, player), 20);
    const burned = applyBurn(target, 20, player);
    assert.equal(burned.hp, 70);
    assert.equal(burned.statuses.burn, 20);
    assert.equal(poisonTick(addStatus(target, 'poison', 20), player).hp, 70);
    assert.equal(shatterFrost(addStatus(target, 'frost', 10), player).hp, 85);
  }
  const expired = startPlayerTurn(rounds[2]!);
  assert.equal(expired.player.lastingAfflictionDamagePercent, undefined);
  assert.equal(afflictionDamage(20, expired.player), 20);
  assert.equal(expired.usesSpent.sinEnvyLegendary, undefined);
});

void test('Instinct is discarded and can be drawn again instead of being removed', () => {
  const start = fightWith(['instinct']);
  const cast = playCard(start, 0, -1);
  assert.equal(cast.player.statuses.instinct, 1);
  assert.deepEqual(cast.discardPile, ['instinct']);
  assert.deepEqual(cast.removedPile, []);
  assert.equal(getCard('instinct').name, 'Quick Instincts');
  assert.deepEqual(describeCard('instinct'), ['Instinct I', 'Draw 1']);
  assert.ok(endTurn(cast).hand.includes('instinct'));
});

void test("Bulwark protects through two full enemy turns, then expires", () => {
  const start = { ...withHand(fightWith(['backhand']), ['bulwark', 'bulwark']), energy: 4 };
  const twice = playCard(playCard(start, 0, -1), 0, -1);
  assert.equal(twice.player.statuses.protection, 2);
  const first = endTurnSteps(twice);
  assert.ok(first.every(step => step.state.player.statuses.protection === 2));
  const next = first.at(-1)!.state;
  const second = endTurnSteps(next);
  assert.ok(second.slice(0, -1).every(step => step.state.player.statuses.protection === 2));
  const expired = second.at(-1)!.state;
  assert.equal(expired.player.statuses.protection, 0);
  const recast = playCard(withHand(expired, ['bulwark']), 0, -1);
  assert.equal(recast.player.statuses.protection, 1);
  const renewed = playCard(withHand(next, ['bulwark']), 0, -1);
  assert.equal(renewed.player.statuses.protection, 3, 'recast while active stacks');
  assert.equal(endTurn(renewed).player.statuses.protection, 3, 'recast refreshes the duration');
});

void test('recasting Protection IV preserves its timer and does not delay Malaise', () => {
  const start = fightWith(['backhand']);
  const player = { ...start.player, statuses: { ...start.player.statuses, protection: 3 }, cardProtectionTurns: 1 };
  const raised = castCardProtection(player);
  assert.equal(raised.statuses.protection, 4);
  assert.equal(raised.cardProtectionTurns, 2);
  const waiting = endTurn({ ...start, waveArrival: false, player: raised });
  assert.equal(waiting.player.cardProtectionTurns, 1);
  assert.equal(castTimedProtection(waiting.player, 3), waiting.player);
  assert.equal(castProtection(waiting.player), waiting.player);
  const recast = playCard({ ...withHand(waiting, ['bulwark']), energy: 9 }, 0, -1);
  assert.equal(recast.player.statuses.protection, 4);
  assert.equal(recast.player.cardProtectionTurns, 1);
  assert.equal(recast.player.cardProtectionDuration, 2);
  const expired = endTurn(recast);
  assert.equal(expired.player.statuses.protection, 0);
  assert.equal(expired.player.statuses.malaise, 1);
});

void test('a wave arrival without enemy actions does not spend a Stacking Buff turn', () => {
  const start = withHand(fightWith(['backhand']), ['bulwark', 'sapStrength']);
  const uid = start.heroes[0]!.uid;
  const active = playCard(playCard({ ...start, waveArrival: true }, 0, -1), 0, uid);
  const waiting = endTurn(active);
  assert.equal(waiting.player.cardProtectionTurns, 2);
  assert.equal(waiting.heroes.find(unit => unit.uid === uid)?.enfeebleTurns, 2);
});

void test('Natural expiry of max Protection or Instinct locks Buff cards for one player turn', () => {
  for (const card of ['bulwark', 'instinct'] as const) {
    let state = withHand(fightWith(['darkCloak']), [card, card, card, card]);
    state = { ...state, energy: 12 };
    for (let i = 0; i < 4; i++) state = playCard(state, 0, -1);
    state = endTurn(state);
    assert.equal(state.player.statuses.malaise, 0, 'not before Tier IV expires');
    state = endTurn(state);
    assert.equal(state.player.statuses.malaise, 1);
    const hand = withHand(state, [card, 'darkCloak', 'sapStrength']);
    assert.equal(canPlayCard(hand, 0), false);
    assert.equal(playCard(hand, 0, -1), hand, 'no charge or loss of the blocked card');
    assert.equal(canPlayCard(hand, 1), true, 'Defend is still allowed');
    assert.equal(canPlayCard(hand, 2), true, 'Curse is still allowed');
    state = endTurn(state);
    assert.equal(state.player.statuses.malaise, 0);
    assert.equal(canPlayCard(withHand(state, [card]), 0), true);
  }
});

void test('Malaise affects the unit whose Tier IV expires and skips its buff-only moves', () => {
  const state = fightWith(['darkCloak']);
  const bard = { ...state.heroes[0]!, heroId: 'bard' as const, row: 'back' as const };
  const buffIndex = getHero('bard').moves.findIndex(move => move.effects.some(effect => effect.kind === 'wrath'));
  assert.ok(buffIndex >= 0);
  const enfeebled = {
    ...bard, moveIndex: buffIndex, enfeebleTurns: 1,
    statuses: { ...bard.statuses, enfeeble: 4 },
  };
  const expired = endTurn({ ...state, heroes: [enfeebled] });
  assert.equal(expired.player.statuses.malaise, 0);
  const enemy = { ...expired.heroes[0]!, moveIndex: buffIndex };
  assert.equal(enemy.statuses.malaise, 1);
  assert.equal(plannedHeroMove(enemy, [enemy])?.move.effects.some(effect => effect.kind === 'wrath') ?? false, false);
  const afterFirst = endTurn({ ...expired, heroes: [enemy] });
  assert.equal(afterFirst.heroes[0]!.statuses.malaise, 0);
  const ready = { ...afterFirst.heroes[0]!, moveIndex: buffIndex };
  assert.equal(plannedHeroMove(ready, [ready])?.move.effects.some(effect => effect.kind === 'wrath'), true);
  assert.equal(cleanseOne(enemy, 7)[0].statuses.malaise, 0, 'Malaise is a normal cleanseable debuff');
});

void test('Malaise N prints and grants N turns without stacking the duration', () => {
  const unit = createCombatant(60, 60);
  const effect = { kind: 'malaise', amount: 2, target: 'one' } as const;
  assert.equal(describeCardEffect(effect, getCard('sap')), 'Malaise 2');
  const first = addStatus(unit, 'malaise', 2);
  assert.equal(first.statuses.malaise, 2);
  const longer = addStatus(first, 'malaise', 3);
  assert.equal(longer.statuses.malaise, 3);
  assert.equal(addStatus(longer, 'malaise', 2).statuses.malaise, 3);
  assert.equal(endOfTurnUpkeep(longer).statuses.malaise, 2);
});

void test('Malaise does not trigger when a lower tier expires or Tier IV has been cleansed', () => {
  const state = fightWith(['darkCloak']);
  const lower = { ...state, player: { ...state.player, instinctTurns: 1, statuses: { ...state.player.statuses, instinct: 3 } } };
  assert.equal(endTurn(lower).player.statuses.malaise, 0);
  const enemy = state.heroes[0]!;
  const [cleaned] = cleanseOne({ ...enemy, enfeebleTurns: 1, statuses: { ...enemy.statuses, enfeeble: 4 } }, 7);
  assert.equal(endTurn({ ...state, heroes: [cleaned] }).heroes[0]!.statuses.malaise, 0);
});

void test('afflictions are the harmful statuses, flagged in one table', () => {
  const afflictions = Object.entries(STATUS_IS_AFFLICTION)
    .filter(([, isAffliction]) => isAffliction)
    .map(([id]) => id)
    .sort();
  assert.deepEqual(afflictions, [
    'bleed',
    'burn',
    'enfeeble',
    'fatigue',
    'fatigueAll',
    'frost',
    'hex',
    'hitLimit',
    'malaise',
    'pin',
    'poison',
    'scramble',
    'shock',
    'strained',
    'vex',
    'weaken',
  ]);
});

void test('cleanse removes one random affliction and leaves buffs alone', () => {
  const sick = {
    ...createCombatant(50, 50),
    statuses: { ...NO_STATUSES, poison: 3, burn: 2, wrath: 2 },
  };
  const [cleansed, rng] = cleanseOne(sick, 7);
  const left = [cleansed.statuses.poison, cleansed.statuses.burn];
  assert.equal(left.filter((value) => value === 0).length, 1, 'one is gone');
  assert.ok(left.includes(3) || left.includes(2), 'the other stays');
  assert.equal(cleansed.statuses.wrath, 2);
  assert.notEqual(rng, 7, 'it drew from the rng');
  // Same rng, same pick: replays stay deterministic.
  assert.deepEqual(cleanseOne(sick, 7), [cleansed, rng]);
  // Nothing to cleanse: untouched, and the rng is not used.
  const healthy = createCombatant(50, 50);
  assert.deepEqual(cleanseOne(healthy, 7), [healthy, 7]);
});

void test('Cleansing Draught holds until played and cleanses three times per fight', () => {
  assert.ok(describeCard('purge').includes('Cleanse 1'));
  assert.ok(describeCard('purge').some(line => /Consume 3\/3/.test(line)));
  assert.equal(usesOf('purge'), 3);
  assert.ok(describeCard('darkRenewal').includes('Cleanse 1'));
  assert.ok(describeCard('purifyingRune').some(line => line.includes('Cleanse 1')));
  const start = withHand(fightWith(['backhand']), ['purge']);
  assert.ok(describeCard('purge').some(line => /\bHold\b/.test(line)));
  assert.ok(finishPlayerTurn(start).hand.includes('purge'), 'retained if unplayed');
  const used = playCard(start, 0, -1);
  assert.ok(!used.hand.includes('purge'), 'leaves hand when played');
  assert.ok(used.discardPile.includes('purge'), 'discarded until the last use');
  assert.equal(used.usesSpent.purge, 1);
  assert.deepEqual(playCard({ ...start, usesSpent: { purge: 2 } }, 0, -1).removedPile, ['purge']);
  const sick = {
    ...start,
    player: {
      ...start.player,
      statuses: { ...NO_STATUSES, hex: 4, weaken: 2 },
    },
  };
  const cleansed = playCard(sick, 0, -1).player;
  assert.equal([cleansed.statuses.hex, cleansed.statuses.weaken].filter(v => v === 0).length, 1);
  assert.equal(cleansed.cleanseCasts, 1);
  assert.equal(playCard(start, 0, -1).player.cleanseCasts, 1, 'the effect is visible even with nothing to clear');
});

void test("the Priest's Mend also cleanses an affliction from each ally", () => {
  const fight = startCombat({
    hp: 999,
    maxHp: 999,
    deck: ['backhand'],
    heroIds: ['priest'],
    might: 1,
    seed: 7,
  });
  const weakenedHero: CombatState = {
    ...fight,
    heroes: fight.heroes.map((unit) => ({
      ...unit,
      moveIndex: 1,
      statuses: { ...unit.statuses, weaken: 2 },
    })),
  };
  // Without the cleanse, Weaken 2 would only tick down to 1.
  assert.equal(endTurn(weakenedHero).heroes[0]?.statuses.weaken, 0);
});

void test('buff cards grant their buff for the rest of the fight', () => {
  const start = withHand(fightWith(['backhand']), ['bloodlust']);
  const after = playCard(start, 0, -1);
  assert.equal(after.player.statuses.might, 2);
  assert.equal(endTurn(after).player.statuses.might, 2);
});

void test('playCardSteps shows each hit and ends on the real play', () => {
  const start = withHand(fightWith(['backhand']), ['flurry']);
  const steps = playCardSteps(start, 0, squireUid(start));
  // One beat per hit, then the real play.
  assert.equal(steps.length, 4);
  assert.deepEqual(steps.at(-1), playCard(start, 0, squireUid(start)));
  const hpOf = (state: CombatState) => state.heroes[0]?.hp ?? 0;
  assert.ok(hpOf(steps[0] as CombatState) > hpOf(steps[1] as CombatState));
});

void test('a volley keeps landing on a hero it fells, for the numbers', () => {
  const fresh = withHand(fightWith(['backhand']), ['flurry']);
  // A 1 HP Squire: Flurry's first hit fells it; hits 2 and 3 still land.
  const start = {
    ...fresh,
    heroes: fresh.heroes.map((unit) => ({ ...unit, hp: 1, guard: 0 })),
  };
  const steps = playCardSteps(start, 0, squireUid(start));
  const taken = steps
    .slice(0, 3)
    .map((state) => state.heroes[0]?.damageTaken ?? 0);
  assert.deepEqual(taken, [3, 6, 9]);
  // HP never goes below 0, and the hero leaves once the card resolves.
  assert.equal(steps[2]?.heroes[0]?.hp, 0);
  assert.equal(steps.at(-1)?.heroes.length, 0);
  assert.equal(steps.at(-1)?.slain, 1);
});

// --- TARGET N ---
/** A fight against a Squire (front) and an Archer (back). */
const squireAndArcher = (hand: CardId[]): CombatState =>
  withHand(
    settled(
      startCombat({
        hp: 60,
        maxHp: 60,
        deck: ['backhand'],
        heroIds: ['squire', 'archer'],
        might: 1,
        seed: 7,
      })
    ),
    hand
  );

/** HP lost by each hero (by uid) between two states. */
const hpLost = (before: CombatState, after: CombatState) =>
  before.heroes.map(
    (unit) =>
      unit.hp - (after.heroes.find((now) => now.uid === unit.uid)?.hp ?? 0)
  );

void test('a Target N card can pick the same hero more than once', () => {
  const start = squireAndArcher(['scatterShot']);
  const [squire, archer] = start.heroes.map((unit) => unit.uid);
  const picks = [archer ?? -1, archer ?? -1, squire ?? -1];
  const after = playCard(start, 0, picks[0] ?? -1, picks);
  // The Squire takes half (rounded); the Midline Archer takes 3 twice.
  assert.deepEqual(hpLost(start, after), [2, 6]);
});

void test('every pick follows reach: a melee pick at the back row hits the front', () => {
  const start = squireAndArcher(['reapingCuts']);
  const [squire, archer] = start.heroes.map((unit) => unit.uid);
  const picks = [squire ?? -1, archer ?? -1];
  const after = playCard(start, 0, picks[0] ?? -1, picks);
  // 4 + 4, and no bite: only Bleed already present before the attack can bite.
  assert.deepEqual(hpLost(start, after), [8, 0]);
});

void test('a Target N card shows one beat per pick and ends on the real play', () => {
  const start = squireAndArcher(['scatterShot']);
  const [squire, archer] = start.heroes.map((unit) => unit.uid);
  const picks = [squire ?? -1, archer ?? -1, squire ?? -1];
  const steps = playCardSteps(start, 0, picks[0] ?? -1, picks);
  assert.equal(steps.length, 4);
  assert.deepEqual(steps.at(-1), playCard(start, 0, picks[0] ?? -1, picks));
});

// --- PREVIEW MATCHES THE ENGINE ---
void test('card text damage always equals the damage the engine deals', () => {
  const buffSets: Partial<typeof NO_STATUSES>[] = [
    {},
    { wrath: 2 },
    { might: 3 },
    { surge: 2, hone: 1 },
    { momentum: 1, might: 1 },
    { wrath: 1, weaken: 1 },
  ];
  const cards: CardId[] = ['backhand', 'spiteBolt', 'manaDart', 'twinDaggers'];
  for (const buffs of buffSets) {
    for (const cardId of cards) {
      const start = withHand(fightWith(['backhand']), [cardId]);
      const player = {
        ...start.player,
        statuses: { ...NO_STATUSES, ...buffs },
      };
      // Aimed at the Squire, so Weaken counts too.
      const squire = start.heroes[0];
      const [line = '', ...rest] = describeCard(cardId, player, squire);
      // The Hit line trails every other effect (Twin Daggers prints Backstep before it).
      const hitLine = rest.find(text => /^Hit \d+/.test(text)) ?? '';
      const perHit = Number(/Damage (\d+)/.exec(line)?.[1]);
      const hits = Number(/^Hit (\d+)/.exec(hitLine)?.[1] ?? 1);
      // The Squire stands in front, so no Range card gets its bonus.
      const dealt = damageWith(cardId, buffs);
      assert.equal(dealt, Math.min(perHit * hits, 14), `${cardId} ${line}`);
    }
  }
});

// --- DISTANCE ---
/** The hero with `heroId` in a state. */
const heroNamed = (state: CombatState, heroId: string) =>
  state.heroes.find((unit) => unit.heroId === heroId);

void test('a melee hero in the back row skips to a move it can make, or advances', () => {
  const fresh = startCombat({
    hp: 60,
    maxHp: 60,
    deck: ['backhand'],
    heroIds: ['squire', 'shieldmaiden'],
    might: 1,
    seed: 3,
  });
  const maiden = heroNamed(fresh, 'shieldmaiden');
  const squire = heroNamed(fresh, 'squire');
  assert.equal(maiden?.row, 'back');
  // Brace (Guard only) works from the back; the Squire's moves all melee.
  assert.equal(
    describeHeroIntent(maiden as HeroUnit, fresh.heroes).name,
    'Brace'
  );
  assert.equal(
    describeHeroIntent(squire as HeroUnit, fresh.heroes).name,
    'Advance'
  );
  const after = endTurn(fresh);
  assert.equal(after.player.hp, 60);
  assert.equal(heroNamed(after, 'squire')?.row, 'front');
  assert.equal(heroNamed(after, 'squire')?.moveIndex, 0);
});

void test('a Range hero shoots normally from Midline and at half damage from Frontline', () => {
  const fresh = startCombat({
    hp: 60,
    maxHp: 60,
    deck: ['backhand'],
    heroIds: ['archer'],
    might: 1,
    seed: 3,
  });
  const archer = heroNamed(fresh, 'archer') as HeroUnit;
  // Volley 2x3 from Midline uses base damage.
  const [shot] = describeHeroIntent(archer, fresh.heroes).intents;
  assert.deepEqual([shot?.kind, shot?.text, shot?.hoverText], ['range', '2×3', '6']);
  // Close Quarters keeps its type but halves the damage.
  const upClose = { ...archer, row: 'front' as const };
  const [strike] = describeHeroIntent(upClose, fresh.heroes).intents;
  assert.deepEqual([strike?.kind, strike?.text, strike?.hoverText], ['range', '1×3', '3']);
});

void test('the first Back Step costs 1 energy', () => {
  assert.equal(canMove({ ...fightWith(['backhand']), energy: 0 }, 'backStep'), false);
  const state = { ...fightWith(['backhand']), energy: 1 };
  assert.ok(canMove(state, 'backStep'));
  const after = move(state, 'backStep');
  assert.ok(after.heroes.every((unit) => unit.row === 'back'));
  assert.equal(after.energy, state.energy - BACK_STEP_COST);
  assert.equal(canMove(after, 'backStep'), false);
  // The Squire can't reach, so the heroes' turn costs no HP; it steps up.
  const next = endTurn(after);
  assert.equal(next.player.hp, 60);
  assert.equal(next.heroes[0]?.row, 'front');
});

void test('card text shows the damage for the aimed-at hero', () => {
  const start = squireAndArcher(['blackArrow']);
  const player = {
    ...start.player,
    statuses: { ...start.player.statuses, wrath: 2, hone: 3 },
  };
  const archer = heroNamed(start, 'archer') as HeroUnit;
  // Midline keeps the buffed base damage.
  assert.match(describeCard('blackArrow', player, archer).join(' '), /Damage 12/);
  // Not aimed: the bonus that needs a target is left out.
  assert.match(describeCard('blackArrow', player).join(' '), /12/);
});

void test('card text in hand shows only buffs; Weaken waits for an aim', () => {
  const start = squireAndArcher(['spiteBolt']);
  const player = {
    ...start.player,
    statuses: { ...start.player.statuses, wrath: 2, hone: 2, weaken: 1 },
  };
  const squire = heroNamed(start, 'squire') as HeroUnit;
  // In hand: 6 + 2 Wrath + 2 Hone, Weaken left out.
  assert.match(describeCard('spiteBolt', player).join(' '), /Damage 10/);
  // Weaken and half damage at Close Quarters.
  assert.match(describeCard('spiteBolt', player, squire).join(' '), /Damage 4/);
});

// --- CARD TEXT FITS ---
/**
 * A card face holds about three short lines. Keep cards to two or three
 * effects so the text never spills off the card.
 */
const MAX_CARD_LINES = 3;
const MAX_CARD_TEXT_CHARS = 48;

// Sam-approved 4th rules (2026-12-07) that print in the dense card layout:
// Wardbreaker's Back Step and Grow Dragonscales' Reinforce 1.
// Cursed Doll: Pay HP, Hex, Pin and Lasting (Sam, 2026-12-07).
const APPROVED_FOURTH_RULE_CARDS = new Set<CardId>(['wardbreaker', 'thunderBulwark', 'bloodTithe', 'returnOfTheScythe', 'citadelReversal']);
const COMPACT_STORY_SUMMONS = new Set<CardId>([
  'brambleFamiliar', 'chapelSentinel', 'cinderHound', 'kilnWitness', 'lanternWhelp', 'colossus', 'sedgeSaint',
]);
void test('every card text fits on the card face', () => {
  for (const cardId of ALL_CARD_IDS) {
    const lines = describeCard(cardId);
    if (COMPACT_STORY_SUMMONS.has(cardId)) {
      assert.ok(lines.length <= 5 && lines.every(line => !line.includes('\n') && line.length <= 21), cardId + ': ' + lines.join(' / '));
      continue;
    }
    // Summons print the unit's own stat block (name, Trigger, attacks) and fit it as one unit. HP is hidden on cards (Sam, 2026-12-07).
    // Event summons use compact icon rows capped at five (eventSummonCardText.test.ts checks that cap).
    const isSummonCard = lines[0]?.startsWith('Summon ') || getCard(cardId).effects.some(effect => effect.kind === 'place'
      && (frostSummonMaxHp(effect.object) !== undefined || eventSummonArt(effect.object) !== undefined));
    if (isSummonCard) continue;
    const text = lines.join(' ').replace('Projectile Damage ', '• Damage ');
    // Riders printed on their own row (Objection's draw, Bash) count like a nested rule.
    const hasNestedRule = lines.some(line => line.startsWith('& ') || line.includes('\n') || line.startsWith('Bash '));
    // An IF condition (e.g. If Momentum) prints on its own glyph row below the bonus.
    const hasCondition = lines.some(line => /^If\s/.test(line));
    const hasModifier = lines.some(isCardModifier) || hasNestedRule;
    // The dense layout also fits a short Wait rule below three printed effects.
    const hasWait = (getCard(cardId).waitTurns ?? 0) > 0;
    const hasRampageStrain = getCard(cardId).keywords.includes('rampage') && lines.some(line => line.startsWith('Strained '));
    const hasProtectionDuration = getCard(cardId).effects.some(effect => (effect.kind === 'protect' && effect.turns) || (effect.kind === 'cloak' && effect.untilNextAction));
    const hasRandomBackline = !!getCard(cardId).backlineOnly && lines.includes('Randomly');
    const detailedSummon = lines.some(line => /^\d+ HP$/.test(line)) && (lines[0]?.startsWith('Summon ') || lines[0]?.startsWith('Place '));
    const hasConditionalMomentum = lines.includes('If Momentum');
    const hasGuardScaling = getCard(cardId).effects.some(effect => effect.kind === 'damage' && effect.guardBonus);
    const hasMultiHitFrost = lines.some(line => /^Frost \d+$/.test(line)) && lines.some(line => /^Hit \d+$/.test(line));
    const extraDenseRows = detailedSummon ? 3 : hasConditionalMomentum ? 2 : hasGuardScaling || hasMultiHitFrost ? 1 : 0;
    assert.ok(lines.length <= MAX_CARD_LINES + Math.max(extraDenseRows, Number(hasCondition)) + Number(hasRandomBackline) + Number(hasProtectionDuration) + Number(hasModifier) + Number(hasWait || hasRampageStrain) + Number(getCard(cardId).keywords.includes('penetrate')) + Number(cardId === 'hammerPursuit' || cardId === 'winterTithe' || cardId === 'runawayAnvil' || !!getCard(cardId).repeatAfterPlay) + Number(getCard(cardId).type === 'imbue') + Number(getCard(cardId).keywords.includes('fightUse')) + (cardId === 'finalMatch' ? 2 : 0) + Number(APPROVED_FOURTH_RULE_CARDS.has(cardId)), `${cardId}: ${text}`);
    // Momentum's follow-up and each keyword render on their own fitted rows.
    const hasFollowUp = lines.some(line => line.startsWith('Momentum: '));
    const hasTimedStrain = getCard(cardId).effects.some(effect => effect.kind === 'strained' && effect.turns);
    assert.ok(text.length <= MAX_CARD_TEXT_CHARS + (detailedSummon ? 52 : hasConditionalMomentum || hasGuardScaling ? 20 : 0) + (getCard(cardId).backlineOnly ? 24 : hasModifier || hasFollowUp || getCard(cardId).lastingAfflictionDamagePercent ? 6 : 0) + (hasNestedRule ? 6 : 0) + (hasTimedStrain ? 21 : hasWait && lines.some(line => /^Strained /.test(line)) ? 6 : 0) + (hasProtectionDuration ? 22 : 0)
      // "Channel" prints three letters longer than "Wait".
      + (getCard(cardId).keywords.includes('channel') ? 3 : 0)
      // "Consume" prints three letters longer than the old "Uses".
      + (getCard(cardId).keywords.includes('exhaust') ? 3 : 0)
      // Mage heals print a "Use N/N" row (Sam, 2026-12-07).
      + (getCard(cardId).keywords.includes('fightUse') ? 8 : 0)
      // Potions and food print Hold on the keyword row (Sam, 2026-12-07).
      + (getCard(cardId).keywords.includes('hold') ? 6 : 0), `${cardId}: ${text}`);
  }
});

void test('moving with a card does not raise or reset an existing button streak', () => {
  const start = { ...fightWith(['backhand']), energy: 9 };
  const retreated = move(start, 'backStep');
  const charged = playCard(withHand(retreated, ['chargeForward']), 0, 0);
  assert.equal(charged.freeMove?.move, 'charge');
  assert.equal(charged.energy, retreated.energy);
  assert.equal(charged.lastMovement, retreated.lastMovement);
  assert.equal(movementCost(charged, 'charge'), 2);
  assert.equal(movementCost(charged, 'backStep'), 2);
  const next = move(charged, 'backStep');
  assert.equal(next.energy, charged.energy - 2);
  assert.equal(next.lastMovement?.streak, 2);
});

void test('movement buttons share one streak; a full turn off resets it', () => {
  const start = { ...fightWith(['backhand']), energy: 9 };
  assert.equal(movementCost(start, 'backStep'), 1);
  // Back Step, Charge, Back Step in one turn: a different move still
  // counts toward the streak, so they cost 1, 2 and 3.
  const mixed = move(move(move(start, 'backStep'), 'charge'), 'backStep');
  assert.equal(mixed.energy, 9 - 6);
  assert.equal(mixed.lastMovement?.streak, 3);
  // Every kind of movement prices off the same streak.
  assert.equal(movementCost(mixed, 'charge'), 4);
  assert.equal(movementCost(mixed, 'backStep'), 4);
  // The next turn doesn't reset it: the turn it was made never counts.
  assert.equal(movementCost({ ...mixed, turn: mixed.turn + 1 }, 'charge'), 4);
  // Only after one full turn without moving does it go back to base.
  assert.equal(movementCost({ ...mixed, turn: mixed.turn + 2 }, 'charge'), 1);
});

void test('playDamageFactor combines Charge, Weaken and the target bonus', () => {
  const [squire] = startCombat({
    hp: 60,
    maxHp: 60,
    deck: ['strike'],
    heroIds: ['squire'],
    might: 1,
    seed: 3,
  }).heroes;
  assert.ok(squire);
  const villain = createCombatant(60, 60);
  const charged = {
    ...villain,
    statuses: { ...villain.statuses, momentum: 1 },
  };
  const melee = getCard('strike');
  assert.equal(playDamageFactor(villain, squire, melee), 1);
  assert.equal(playDamageFactor(charged, squire, melee), 1.5);
  const chargedAndWeakened = {
    ...charged,
    statuses: { ...charged.statuses, weaken: 1 },
  };
  assert.equal(playDamageFactor(chargedAndWeakened, squire, melee), 1.13);
  // RAMPAGE doubles Momentum's bonus: +50% becomes +100%.
  assert.equal(RAMPAGE_MOMENTUM_FACTOR, 2);
  assert.equal(attackDamage(10, charged, 'melee'), 15);
  assert.equal(attackDamage(10, charged, 'melee', true), 20);
  assert.equal(attackDamage(10, villain, 'melee', true), 10, 'no Momentum');
  const quickJab = getCard('quickJab');
  assert.ok(quickJab.keywords.includes('rampage'));
  assert.equal(playDamageFactor(charged, squire, quickJab), 2);
  assert.ok(describeCard('quickJab', charged).includes('Damage 6'), '3 x 2');
});

/** A fresh fight against the Holy Dragon alone. */
const dragonFight = (): CombatState =>
  startCombat({
    hp: 999,
    maxHp: 999,
    deck: ['seerLance'],
    heroIds: ['holyDragon'],
    might: 1,
    seed: 4,
  });

void test('Poison ticks before both moves of a two-action enemy, but once at player turn start', () => {
  const start = dragonFight();
  const dragon = start.heroes[0]!;
  const steps = endTurnSteps({ ...start, player: addStatus(start.player, 'poison', 8), heroes: [addStatus(dragon, 'poison', 8)] });
  assert.equal(steps.filter(step => step.actorUid === dragon.uid).length, 2);
  const after = steps.at(-1)!.state.heroes.find(unit => unit.uid === dragon.uid)!;
  assert.equal(after.poisonDamageTaken, 15);
  assert.equal(after.statuses.poison, 6);
  const player = steps.at(-1)!.state.player;
  assert.equal(player.poisonDamageTaken, 8);
  assert.equal(player.statuses.poison, 7);
});

void test('Poison does not grow from hits, card plays, or movement', () => {
  const start = fightWith(['backhand']);
  const target = addStatus(start.heroes[0]!, 'poison', 8);
  const player = addStatus(start.player, 'poison', 8);
  const played = playCard({ ...start, player, heroes: [target] }, 0, target.uid);
  assert.ok(played.heroes[0]!.hp < target.hp);
  const moved = move(played, 'backStep');
  assert.notEqual(moved, played);
  assert.equal(moved.heroes[0]!.statuses.poison, 8);
  assert.equal(moved.player.statuses.poison, 8);
});

void test('the dragon makes two moves a turn: Sol summons, then breathes', () => {
  const start = dragonFight();
  const [dragon] = start.heroes;
  assert.ok(dragon);
  assert.deepEqual(
    plannedHeroMoves(dragon, start.heroes).map((planned) => planned.move.name),
    ['Call the Host', 'Holy Breath']
  );
  assert.equal(
    describeHeroIntent(dragon, start.heroes).name,
    'Call the Host, then Holy Breath'
  );
  const steps = endTurnSteps(start);
  const dragonSteps = steps.filter((step) => step.actorUid === dragon.uid);
  assert.equal(dragonSteps.length, 2);
  const after = steps.at(-1)?.state;
  assert.equal(after?.heroes.find((u) => u.uid === dragon.uid)?.moveIndex, 2);
  // The summons joined this turn. Each of Holy Breath's two hits deals 8 and applies Burn 4,
  // then the Burn 8 ticks at the start of the villain's next turn and halves.
  assert.equal(after?.player.hp, 999 - 16 - 8 - 8);
  assert.equal(after?.player.statuses.burn, 4);
});

void test('a summon fills the flanks of the summoner with fresh uids', () => {
  const after = endTurn(dragonFight());
  const angels = after.heroes.filter((unit) => unit.heroId === 'angelArcher');
  assert.deepEqual(
    angels.map((unit) => [unit.row, unit.col, unit.uid, unit.summonerUid]),
    [
      ['back', 0, 2, 1],
      ['back', 2, 3, 1],
    ]
  );
  assert.equal(after.nextUid, 4);
});

void test('a Biblical Angel heals the hurt dragon on its second move', () => {
  const angel = getHero('angelArcher');
  assert.equal(angel.name, 'Biblical Angel');
  const healMove = angel.moves[1]!;
  const healing = healMove.effects.find((effect) => effect.kind === 'heal');
  assert.ok(healing && healing.kind === 'heal' && healing.who === 'allies');
  // Summon the angels, then hurt the dragon and line the angels up to heal.
  const summoned = endTurn(dragonFight());
  const dragon = summoned.heroes.find((unit) => unit.heroId === 'holyDragon')!;
  const hurt: CombatState = {
    ...summoned,
    heroes: summoned.heroes.map((unit) =>
      unit.heroId === 'holyDragon'
        ? { ...unit, hp: unit.maxHp - 100 }
        : unit.heroId === 'angelArcher'
          ? { ...unit, moveIndex: 1 }
          : unit
    ),
  };
  const angelUids = hurt.heroes
    .filter((unit) => unit.heroId === 'angelArcher')
    .map((unit) => unit.uid);
  const healed = endTurnSteps(hurt)
    .filter((step) => angelUids.includes(step.actorUid ?? -1))
    .at(-1)!.state;
  const after = healed.heroes.find((unit) => unit.uid === dragon.uid)!;
  assert.ok(after.hp > dragon.maxHp - 100, 'the angels heal the dragon');
});

void test('a summoner with full flanks skips its summon', () => {
  const summoned = endTurn(dragonFight());
  const dragon = summoned.heroes.find((unit) => unit.heroId === 'holyDragon')!;
  const backToCall = { ...dragon, moveIndex: 0 };
  assert.deepEqual(
    plannedHeroMoves(backToCall, summoned.heroes).map((p) => p.move.name),
    ['Holy Breath', 'Sanctuary Wings']
  );
});

void test('a revive brings fallen allies back to their spots', () => {
  const summoned = endTurn(dragonFight());
  const angel = summoned.heroes.find((unit) => unit.heroId === 'angelArcher')!;
  const oneDown: CombatState = {
    ...summoned,
    heroes: summoned.heroes.map((unit) =>
      unit.uid === angel.uid ? { ...unit, hp: 1, guard: 0 } : unit
    ),
    hand: ['seerLance'],
    energy: 3,
  };
  const felled = playCard(oneDown, 0, angel.uid);
  assert.equal(felled.fallen.length, 1);
  const dragon = felled.heroes.find((unit) => unit.heroId === 'holyDragon')!;
  // Halo of Judgment is 4th in the cycle: revive, then the blast.
  const judging = {
    ...felled,
    heroes: felled.heroes.map((unit) =>
      unit.uid === dragon.uid ? { ...unit, moveIndex: 3 } : unit
    ),
  };
  const after = endTurn(judging);
  const back = after.heroes.find(
    (unit) => unit.heroId === 'angelArcher' && unit.col === angel.col
  );
  assert.ok(back);
  assert.equal(back.hp, back.maxHp);
  assert.equal(back.summonerUid, dragon.uid);
  assert.ok(back.uid > angel.uid);
  assert.equal(after.fallen.length, 0);
});

void test('summoned heroes fall with their summoner', () => {
  const summoned = endTurn(dragonFight());
  const dragon = summoned.heroes.find((unit) => unit.heroId === 'holyDragon')!;
  const nearlyDead: CombatState = {
    ...summoned,
    heroes: summoned.heroes.map((unit) =>
      unit.uid === dragon.uid ? { ...unit, hp: 1, guard: 0 } : unit
    ),
    hand: ['seerLance'],
    energy: 3,
  };
  const after = playCard(nearlyDead, 0, dragon.uid);
  assert.equal(after.heroes.length, 0);
  assert.equal(after.slain, 3);
  assert.equal(combatOutcome(after), 'won');
});

// --- GRAND GRIFFON (ALOFT AND THE TWO-TURN DIVE) ---
/** A fresh fight against Grand Griffon Rio alone. */
const griffonFight = (): CombatState =>
  startCombat({
    hp: 999,
    maxHp: 999,
    deck: ['backhand', 'seerLance', 'cleave', 'weakeningGaze'],
    heroIds: ['grandGriffon'],
    might: 1,
    seed: 4,
  });

/** The griffon after its first move (Triple Slice). */
const griffonSlashed = (): CombatState => endTurn(griffonFight());

/** The griffon a turn later: it took off (Heavenly Drive). */
const griffonAloft = (): CombatState => endTurn(griffonSlashed());

/** The griffon in a state's field. */
const griffonOf = (state: CombatState): HeroUnit =>
  state.heroes.find((unit) => unit.heroId === 'grandGriffon')!;

void test('Heavenly Drive flies the griffon up and ends its turn', () => {
  const start = griffonFight();
  assert.deepEqual(
    plannedHeroMoves(griffonOf(start), start.heroes).map((p) => p.move.name),
    ['Triple Slice']
  );
  const slashed = griffonSlashed();
  const after = griffonAloft();
  const griffon = griffonOf(after);
  assert.equal(griffon.statuses.aloft, 3);
  assert.equal(griffon.moveIndex, 2);
  // Taking off deals no damage.
  assert.equal(after.player.hp, slashed.player.hp);
  assert.equal(describeHeroIntent(griffon, after.heroes).name, 'Heavenly Dive');
});

void test('Rio’s Heavenly Dive uses Horizon before landing and the intent shows the actual hit', () => {
  const old = griffonAloft();
  const ready = { ...old, heroes: [{ ...griffonOf(old), rioHorizonDive: true as const }] };
  for (const [approach, expected] of [[0, 85], [1, 68], [2, 51]] as const) {
    const start = { ...ready, heroes: [{ ...griffonOf(ready), approachedAloft: approach }] };
    const intent = describeHeroIntent(griffonOf(start), start.heroes, 0, start.player);
    assert.equal(intent.name, 'Heavenly Dive');
    assert.equal(intent.intents[0]?.text, String(expected));
    assert.match(intent.intents[0]?.label ?? '', new RegExp('Distance from player: ' + (3 - approach)));
    assert.doesNotMatch(intent.intents[0]?.label ?? '', /Horizon/);
    const after = endTurn(start);
    assert.equal(start.player.hp - after.player.hp, expected);
    assert.equal(griffonOf(after).statuses.aloft, 0);
  }
  assert.equal(old.player.hp - endTurn(old).player.hp, 34, 'older fights keep the original hit');
});


void test('a hero Aloft is out of Melee reach', () => {
  const aloft = griffonAloft();
  for (const cardId of ['backhand', 'cleave'] as const) {
    const state = { ...aloft, hand: [cardId], energy: 3 };
    assert.equal(canPlayCard(state, 0), false, cardId);
    assert.deepEqual(autoTargets(state, 0), [], cardId);
  }
});

void test('Pull lowers Horizon 3 to 1, grounds on the third step, then moves on the board', () => {
  const flying = griffonAloft();
  const griffon = griffonOf(flying);
  const pullWith = (state: ReturnType<typeof griffonAloft>, card: CardId) =>
    playCard({ ...state, hand: [card], energy: 5 }, 0, griffon.uid);
  const first = pullWith(flying, 'grab');
  assert.equal(griffonOf(first).statuses.aloft, 2);
  assert.equal(griffonOf(first).hp, griffon.hp, 'the melee strike cannot reach an airborne unit');
  const second = pullWith(first, 'grab');
  assert.equal(griffonOf(second).statuses.aloft, 1);
  const landed = pullWith(second, 'grab');
  assert.equal(griffonOf(landed).statuses.aloft, 0);
  assert.equal(griffonOf(landed).row, 'horizon');
  assert.equal(griffonOf(landed).hp, griffon.hp, 'the Horizon is out of normal melee reach');
  assert.equal(griffonOf(pullWith(landed, 'lure')).row, 'back');

  const area = pullWith(flying, 'convergence');
  assert.equal(griffonOf(area).statuses.aloft, 1, 'Pull 2 ALL lowers flight by two steps');
  const pinned = { ...flying, heroes: flying.heroes.map(unit =>
    unit.uid === griffon.uid ? { ...unit, statuses: { ...unit.statuses, pin: 1 } } : unit) };
  assert.equal(griffonOf(pullWith(pinned, 'lure')).statuses.aloft, griffonOf(pullWith(flying, 'lure')).statuses.aloft, 'Pin does not stop a Pull');
});

void test('a Curse always lands on a hero Aloft', () => {
  const aloft = griffonAloft();
  const griffon = griffonOf(aloft);
  const state = { ...aloft, hand: ['mourningHex' as CardId], energy: 3 };
  assert.equal(canPlayCard(state, 0), true);
  assert.equal(aimHitChance(state, 0, griffon), 1);
  const cursed = playCard(state, 0, griffon.uid);
  assert.equal(griffonOf(cursed).statuses.hex, 3);
  assert.equal(griffonOf(cursed).hexDamageTaken ?? 0, 0);
});

void test('Range and Magic reach a hero Aloft but it evades 75% of shots', () => {
  assert.equal(ALOFT_EVASION, .75);
  const aloft = griffonAloft();
  const griffon = griffonOf(aloft);
  for (const cardId of ['spiteBolt', 'seerLance'] as const) {
    const state = { ...aloft, hand: [cardId], energy: 3 };
    assert.equal(canPlayCard(state, 0), true, cardId);
    assert.equal(aimHitChance(state, 0, griffon), (1 - ALOFT_EVASION) + (cardId === 'seerLance' ? .5 : 0), cardId);
  }
  // Rolled on the seeded rng: over many seeds most shots miss.
  const landed = Array.from({ length: 60 }, (_, rng) =>
    playCard({ ...aloft, rng, hand: ['spiteBolt'], energy: 3 }, 0, griffon.uid)
  ).filter((after) => griffonOf(after).hp < griffon.hp).length;
  assert.ok(landed > 0 && landed < 34, `landed ${landed} of 60`);
});

void test('the griffon calls lightning: Shock its triple hits charge', () => {
  const start = griffonFight();
  const griffon = griffonOf(start);
  const atMove = (moveIndex: number): CombatState => ({
    ...start,
    heroes: start.heroes.map((unit) =>
      unit.uid === griffon.uid ? { ...unit, moveIndex } : unit
    ),
  });
  const names = getHero('grandGriffon').moves.map((m) => m.name);
  // Both the contacts and the Shock applications advance the counter.
  const talons = endTurn(atMove(names.indexOf('Thunder Talons')));
  // Shock 6 on every one of its 3 hits.
  assert.equal(talons.player.statuses.shock, 12);
  assert.equal(talons.player.shockBursts, 1);
  // Storm Wings guards and charges more Shock without attacking.
  const wings = endTurn(atMove(names.indexOf('Storm Wings')));
  assert.ok(wings.player.statuses.shock > 0);
  // Triple Slice can now trigger the whole burst on its own.
  const shocked = {
    ...atMove(0),
    player: {
      ...start.player,
      statuses: { ...start.player.statuses, shock: 6 },
    },
  };
  const sliced = endTurnSteps(shocked).find(
    (step) => step.actorUid === griffon.uid
  )!.state;
  assert.equal(sliced.player.shockHits, 0);
  assert.equal(sliced.player.statuses.shock, 3);
  assert.equal(sliced.player.shockBursts, 1);
});

void test('the griffon Smites (sets off Shock) and swipes Crossed Talon 3x6', () => {
  const start = griffonFight();
  const griffon = griffonOf(start);
  const moves = getHero('grandGriffon').moves;
  const indexOf = (name: string) => moves.findIndex((m) => m.name === name);
  const shocked = (moveIndex: number): CombatState => ({
    ...start,
    player: {
      ...start.player,
      statuses: { ...start.player.statuses, shock: 5 },
    },
    heroes: start.heroes.map((unit) =>
      unit.uid === griffon.uid ? { ...unit, moveIndex } : unit
    ),
  });
  const actOf = (state: CombatState) =>
    endTurnSteps(state).find((step) => step.actorUid === griffon.uid)!.state;
  // Smite: no hits, the Shock goes off at once (doubled). The villain's
  // turn no longer fades it, so all 5 stacks burst.
  const smitten = actOf(shocked(indexOf('Smite')));
  assert.equal(smitten.player.statuses.shock, 2);
  assert.equal(start.player.hp - smitten.player.hp, 5 * SHOCK_BURST_FACTOR);
  // Crossed Talon: 6 hits of 3, which also set the Shock off.
  const crossed = moves[indexOf('Crossed Talon')]!;
  assert.deepEqual(crossed.effects[0], {
    kind: 'attack',
    amount: 3,
    hits: 6,
    type: 'melee',
  });
  const swiped = actOf(shocked(indexOf('Crossed Talon')));
  assert.equal(swiped.player.statuses.shock, 1);
  assert.equal(
    start.player.hp - swiped.player.hp,
    3 * 6 + (5 + 2) * SHOCK_BURST_FACTOR
  );
});

void test('Charge advances grounded enemies without closing in on an Aloft enemy', () => {
  const aloft = griffonAloft();
  const griffon = { ...griffonOf(aloft), row: 'horizon' as const };
  const runner = { ...createHeroUnit('squire', griffon.uid + 1, 1), row: 'back' as const, col: 0 };
  const prepared = { ...aloft, heroes: [griffon, runner], hand: ['spiteBolt' as const], energy: 10 };
  const expected = aimHitChance(prepared, 0, griffon);
  for (const charged of [move(prepared, 'charge'), moveFree(prepared, 'charge')]) {
    assert.equal(charged.heroes.find(unit => unit.uid === runner.uid)?.row, 'front');
    assert.equal(griffonOf(charged).row, 'horizon');
    assert.equal(aimHitChance(charged, 0, griffonOf(charged)), expected);
  }
  assert.equal(canMove({ ...prepared, heroes: [griffon] }, 'charge'), false);
});

void test('a Back Step while the griffon is Aloft does not cancel its dive', () => {
  const aloft = griffonAloft();
  const griffon = griffonOf(aloft);
  // Pushed back to the farthest line while in the sky.
  const pushedBack = {
    ...aloft,
    heroes: aloft.heroes.map((unit) =>
      unit.uid === griffon.uid ? { ...unit, row: 'horizon' as const } : unit
    ),
  };
  assert.deepEqual(
    plannedHeroMoves(griffonOf(pushedBack), pushedBack.heroes).map(
      (p) => p.move.name
    ),
    ['Heavenly Dive']
  );
  const landed = endTurnSteps(pushedBack).find(
    (step) => step.actorUid === griffon.uid
  )!.state;
  assert.equal(pushedBack.player.hp - landed.player.hp, 34);
  assert.equal(griffonOf(landed).statuses.aloft, 0);
});

void test('a turn later the griffon dives down with one crushing blow', () => {
  const aloft = griffonAloft();
  const steps = endTurnSteps(aloft);
  const griffonSteps = steps.filter(
    (step) => step.actorUid === griffonOf(aloft).uid
  );
  assert.deepEqual(
    griffonSteps.map((step) => step.move?.name),
    ['Heavenly Dive']
  );
  assert.equal(griffonSteps[0]?.move?.isSignature, true);
  const landed = steps.at(-1)!.state;
  assert.equal(griffonOf(landed).statuses.aloft, 0);
  assert.equal(aloft.player.hp - landed.player.hp, 34);
  // Back on the ground it can be hit again.
  assert.equal(canPlayCard({ ...landed, hand: ['backhand'] }, 0), true);
});

void test('a move with two effects is one action; only the dragon has two', () => {
  const fight = startCombat({
    hp: 60,
    maxHp: 60,
    deck: ['backhand'],
    heroIds: ['holt', 'holyDragon'],
    might: 1,
    seed: 3,
  });
  const holt = fight.heroes.find((unit) => unit.heroId === 'holt')!;
  const rally = describeHeroIntent(holt, fight.heroes);
  // Rally: Wrath and Guard, two chips but one move.
  assert.equal(rally.moves.length, 1);
  assert.equal(rally.moves[0]?.intents.length, 2);
  const dragon = fight.heroes.find((unit) => unit.heroId === 'holyDragon')!;
  assert.equal(describeHeroIntent(dragon, fight.heroes).moves.length, 2);
});

// --- MELEE EDGES ---
void test('Blunt cards normally hit once, with Cyclone Cleave as the five-hit exception', () => {
  const blunt = ALL_CARD_IDS.map(getCard).filter((c) => c.edge === 'blunt');
  for (const card of blunt.filter((card) => card.name !== 'Cyclone Cleave')) {
    const multi = card.effects.some(
      (effect) => effect.kind === 'damage' && effect.hits > 1
    );
    assert.equal(multi, false, `${card.name} hits once`);
  }
  assert.equal(getCard('flurry').edge, 'sharp');
  const knocks = blunt.filter((c) => c.effects.some((e) => e.kind === 'push'));
  assert.ok(knocks.length >= 3, 'Knockback is a Blunt staple');
  const rampages = blunt.filter((c) => c.keywords.includes('rampage'));
  assert.ok(rampages.length >= 3, 'so is Rampage');
});

// --- ALL-ALLY HERO MOVES ---
void test('hero moves can buff, guard or heal every hero (chip reads ALL)', () => {
  const rally = getHero('holt').moves.find((m) => m.name === 'Rally')!;
  assert.ok(
    rally.effects.some((e) => e.kind === 'wrath' && e.who === 'allies'),
    'Rally: Buff All'
  );
  const sanctuary = getHero('maren').moves.find((m) => m.name === 'Sanctuary')!;
  assert.ok(
    sanctuary.effects.some((e) => e.kind === 'guard' && e.who === 'allies'),
    'Sanctuary: Guard All'
  );
  const start = fightWith([]);
  const unit = { ...start.heroes[0]!, heroId: 'holt' as const, moveIndex: 0 };
  const [lead] = describeHeroIntent(unit, [unit]).intents;
  assert.equal(lead?.text, 'ALL +1');
  assert.ok(lead?.label.includes('every hero'));
});

// --- AFFLICTIONS ON HIT ---
void test("an attack card's afflictions land on every hit that lands", () => {
  const state = withHand(fightWith([]), ['barbedVolley']);
  const uid = state.heroes[0]?.uid ?? -1;
  const after = playCard(state, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  // Barbed Volley: Damage 2 x3, Bleed 2 on each hit. It had no Bleed
  // before the attack, so it doesn't bite this time.
  assert.equal(hero?.statuses.bleed, 6);
  assert.equal(hero?.bleedTaken ?? 0, 0);
  assert.deepEqual(describeCard('barbedVolley'), ['Damage 2', 'Bleed 2', 'Hit 3', 'Reload 1']);
  // One hit, one proc (and no "per hit" on the text).
  assert.ok(describeCard('cruelSlash').includes('Bleed 3'));
});

void test("a hero move's afflictions ride its attack, one per hit", () => {
  const breath = getHero('holyDragon').moves.find(
    (m) => m.name === 'Holy Breath'
  )!;
  const [attack, ...rest] = foldPerHitAfflictions(breath.effects);
  assert.equal(rest.length, 0, 'Burn folded into the attack');
  assert.ok(attack?.kind === 'attack');
  assert.deepEqual(attack.perHit, [{ status: 'burn', amount: 4 }]);
});

void test('the Holy Dragon breathes fire: its breaths lay Burn', () => {
  const moves = getHero('holyDragon').moves;
  const burns = moves.filter((m) =>
    m.effects.some(
      (e) =>
        e.kind === 'burn' ||
        (e.kind === 'attack' &&
          (e.perHit ?? []).some((proc) => proc.status === 'burn'))
    )
  );
  assert.deepEqual(
    burns.map((m) => m.name),
    ['Holy Breath', 'Dragonfire']
  );
});

void test('the Holy Dragon blesses its host; its angels cleanse it', () => {
  const dragon = getHero('holyDragon').moves.find(
    (m) => m.name === 'Blessing of the Host'
  )!;
  assert.deepEqual(
    dragon.effects.map((e) => [e.kind, 'who' in e ? e.who : '']),
    [
      ['wrath', 'allies'],
      ['protect', 'allies'],
    ]
  );
  const angel = getHero('angelArcher').moves.find((m) => m.name === 'Purify')!;
  assert.deepEqual(angel.effects, [{ kind: 'cleanse', who: 'allies' }]);
  // Protection on heroes: cast on their turn, gone when their next starts.
  const start = squireAndArcher([]);
  const squire = start.heroes[0]!;
  const blessed: CombatState = {
    ...start,
    heroes: start.heroes.map((unit) => ({
      ...unit,
      statuses: { ...unit.statuses, protection: 1 },
    })),
  };
  const steps = endTurnSteps(blessed);
  const after = steps[0]!.state.heroes.find((u) => u.uid === squire.uid)!;
  assert.equal(after.statuses.protection, 0, 'spent as their turn starts');
});

// --- HOLD ---
void test('only potion and food Utility cards (and Cleansing Draught) print Hold, and no card grants it', () => {
  const inPlay = ALL_CARD_IDS.filter(isCardInPlay);
  const printed = inPlay.filter(id => getCard(id).keywords.includes('hold'));
  // Cleansing Draught prints Hold on its own (#96); the rest come from the gated list.
  assert.deepEqual([...printed].sort(), [...HELD_CONSUMABLE_IDS.filter(isCardInPlay), 'purge'].sort());
  assert.ok(printed.includes('healingPotion') && printed.includes('crowbread'));
  assert.ok(printed.every(id => getCard(id).type === 'utility'));
  const inPlayCards = inPlay.map(getCard);
  const grantsHold = (card: CardDef) => card.effects.some(effect => effect.kind === 'imbue' && effect.gift.kind === 'keyword' && effect.gift.keyword === 'hold');
  assert.deepEqual(inPlayCards.filter(grantsHold).map(card => card.name), []);
});

// --- AFFLICTION CARDS ---
void test('Poison Dart poisons, Frost Bolt frosts and Serrated Slash shocks', () => {
  const cases: readonly [CardId, 'poison' | 'frost' | 'shock'][] = [
    ['venomDart', 'poison'],
    ['frostBolt', 'frost'],
    ['serratedSlash', 'shock'],
  ];
  cases.forEach(([cardId, status]) => {
    const state = withHand(fightWith([]), [cardId]);
    const uid = state.heroes[0]?.uid ?? -1;
    const after = playCard(state, 0, uid);
    const hero = after.heroes.find((unit) => unit.uid === uid);
    assert.ok((hero?.statuses[status] ?? 0) > 0, `${cardId} applies ${status}`);
  });
});

// --- FRONTLINE SWEEPS WITH NOBODY ON THE FRONTLINE ---
/** Squire on the Midline and Archer on the Backline: the Frontline is empty. */
const emptyFrontline = (hand: CardId[]): CombatState => {
  const state = squireAndArcher(hand);
  const rows = ['back', 'horizon'] as const;
  return { ...state, energy: 9, heroes: state.heroes.map((unit, i) => ({ ...unit, row: rows[i] ?? unit.row })) };
};

void test('Serrated Slash still Shocks All Units when its Frontline swing finds nobody', () => {
  const state = emptyFrontline(['serratedSlash']);
  const after = playCard(state, 0, state.heroes[0]?.uid ?? -1);
  assert.deepEqual(after.heroes.map(unit => unit.statuses.shock), [4, 4]);
});

void test('Warpath Edge pulls the field forward, then cuts whoever reached the Frontline', () => {
  const state = emptyFrontline(['warpathEdge']);
  const after = playCard(state, 0, state.heroes[0]?.uid ?? -1);
  assert.deepEqual(after.heroes.map(unit => unit.row), ['front', 'back']);
  assert.ok(hpLost(state, after)[0]! > 0, 'the pulled Squire takes the cut');
  assert.equal(hpLost(state, after)[1], 0, 'the Archer is still out of melee reach');
});

// --- IMBUE ---
/** A fight whose deck is all Dark Cloaks, so redraws never muddle a test. */
const cloakFight = (hand: CardId[]): CombatState =>
  withHand(
    fightWith(Array.from({ length: 12 }, (): CardId => 'darkCloak')),
    hand
  );

void test('an imbued Hold keeps a card in hand every turn until it is played', () => {
  const state = cloakFight(['holdFast', 'backhand']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  assert.deepEqual(imbued.hand, ['backhand']);
  const later = endTurn(endTurn(endTurn(imbued)));
  assert.ok(later.hand.includes('backhand'), 'held turn after turn');
});

void test('an imbued effect lands with the card, then waits in the piles', () => {
  const state = cloakFight(['venomCoat', 'backhand']);
  const uid = state.heroes[0]?.uid ?? -1;
  const imbued = playCard(state, 0, uid, undefined, 1);
  const after = playCard(imbued, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  assert.equal(hero?.statuses.poison, 4);
  assert.equal(hero?.hp, 24 - 6);
  // It lasts the battle: it goes to the pile with the Backhand.
  assert.equal(after.stowedImbues.length, 1);
});

void test('an imbue on a multi-hit card lands once per hit', () => {
  const state = cloakFight(['venomCoat', 'flurry']);
  const uid = state.heroes[0]?.uid ?? -1;
  const imbued = playCard(state, 0, uid, undefined, 1);
  const after = playCard(imbued, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  // Flurry hits 3 times, so Poison 4 lands 3 times.
  assert.equal(hero?.statuses.poison, 12);
});

void test("imbued damage adds to the card's own Damage (Keen Edge on Backhand: 6 + 2)", () => {
  const state = cloakFight(['keenEdge', 'strike']);
  const uid = state.heroes[0]?.uid ?? -1;
  const imbued = playCard(state, 0, uid, undefined, 1);
  const keen = imbued.handImbues[0] ?? [];
  assert.deepEqual(describeCard('keenEdge'), ['Damage +2', '↳ For Single Targets', 'Destroy']);
  assert.deepEqual(describeCard('strike', undefined, undefined, 0, keen), [
    'Damage 8',
  ]);
  const hpBefore = imbued.heroes.find((unit) => unit.uid === uid)?.hp ?? 0;
  const after = playCard(imbued, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  assert.equal(hpBefore - (hero?.hp ?? 0), 8, 'one hit of 8');
});

void test('the Hit keyword separates per-hit damage, count, and random targeting', () => {
  assert.deepEqual(describeCard('stormOfBlades'), ['Damage 3', 'Hit 4', 'Penetrate']);
  assert.deepEqual(describeCard('wildVolley'), ['Damage 3', 'Hit 4', 'Randomly']);
  const limited = addStatus(fightWith([]).player, 'hitLimit', 1);
  assert.deepEqual(describeCard('flurry', limited), ['Damage 3', 'Hit 1']);
});

void test('imbued damage adds to every hit of a multi-hit card', () => {
  const state = cloakFight(['keenEdge', 'flurry']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  const keen = imbued.handImbues[0] ?? [];
  assert.deepEqual(describeCard('flurry', undefined, undefined, 0, keen), [
    'Damage 5',
    'Hit 3',
  ]);
});

void test('an unplayed imbued card keeps its imbue through the discard and back', () => {
  const state = cloakFight(['venomCoat', 'backhand']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  const discarded = endTurn({ ...imbued, drawPile: [], discardPile: [] });
  // Only the Backhand to draw: it is discarded, reshuffled and redrawn.
  const slot = discarded.hand.indexOf('backhand');
  assert.ok(slot >= 0);
  assert.equal(discarded.handImbues[slot]?.length, 1);
  assert.equal(discarded.stowedImbues.length, 0);
});

void test('a hero effect can only be imbued onto a card that aims at a hero', () => {
  const state = cloakFight(['venomCoat', 'darkCloak']);
  assert.equal(playCard(state, 0, 0, undefined, 1), state);
  assert.equal(canPlayCard(cloakFight(['venomCoat', 'darkCloak']), 0), false);
  assert.equal(canPlayCard(cloakFight(['wardRune', 'darkCloak']), 0), true);
});

void test('an Imbue card needs another card in hand to imbue', () => {
  assert.equal(canPlayCard(cloakFight(['holdFast']), 0), false);
  // Without a card to imbue (or imbuing itself) the play is refused.
  const state = cloakFight(['holdFast', 'backhand']);
  assert.equal(playCard(state, 0, 0), state);
  assert.equal(playCard(state, 0, 0, undefined, 0), state);
});

void test('Imbue cards say what they grant', () => {
  assert.equal(getCard('venomCoat').type, 'imbue');
  assert.deepEqual(describeCard('holdFast'), ['Hold', 'Destroy']);
  assert.deepEqual(describeCard('venomCoat'), ['Poison 4', 'Destroy']);
});

void test('an imbued effect on a multi-hit card reads per hit', () => {
  const poison: ImbueGift = {
    kind: 'effect',
    effect: { kind: 'poison', amount: 3, target: 'one' },
  };
  assert.equal(
    describeImbueGift(poison, getCard('flurry')),
    'Poison 3 per hit'
  );
  assert.equal(describeImbueGift(poison, getCard('backhand')), 'Poison 3');
});

// --- UTILITY AND EXHAUST ---
void test('quest Apples leave the run on final use, but signed legacy runs only remove them for the fight', () => {
  for (const id of ['goldenApple', 'enchantedGoldenApple'] as const) {
    const fresh = startCombat({ hp: 30, maxHp: 70, deck: [id, id], heroIds: ['squire'], might: 1, seed: 4, albumUtilitySlots: { 1: 4 } });
    // Two of its three uses already spent: the next play is the final one.
    const state = { ...fresh, usesSpent: { [id]: 2 } };
    const copy = state.copies?.hand.indexOf(1) ?? -1;
    assert.ok(copy >= 0);
    const after = playCard(state, copy, -1);
    assert.ok(after.player.hp > 30, id);
    assert.deepEqual(after.removedPile, []);
    assert.deepEqual(after.exhausted, [id]);
    {
      assert.equal(after.lastingPlays?.[0]?.consumedAtCast, true, 'the buff remains after the Apple is consumed');
      const expiring = { ...after, turn: after.lastingPlays![0]!.expiresOnTurn };
      assert.deepEqual(startPlayerTurn(expiring).exhausted, [id], 'expiry must not destroy an extra copy');
    }
    assert.deepEqual(after.copies?.destroyed, [1]);
    assert.deepEqual(after.copies?.hand, [0]);
    assert.deepEqual(after.consumedAlbumUtilitySlots, [4]);
    assert.ok(describeCard(id).some(line => /\bConsume 3\/3/.test(line)), id);
    assert.match(describeCardUse(id)?.description ?? '', /left this run/);
    const legacy = { ...state, player: { ...state.player, legacyStoryPolish: true as const } };
    assert.deepEqual(playCard(legacy, copy, -1).exhausted, []);
    assert.match(describeCardUse(id, 0, legacy.player)?.description ?? '', /left this fight/);
  }
});

void test('the last use removes a card from the fight rather than destroying it', () => {
  const state = cloakFight(['rushPotion']);
  const worn = { ...state, usesSpent: { rushPotion: EXHAUST_USES - 1 } };
  const after = playCard(worn, 0, -1);
  assert.equal(after.player.statuses.rush, 2);
  assert.deepEqual(after.removedPile, ['rushPotion']);
  assert.deepEqual(after.exhausted, []);
  // The next copy starts fresh.
  assert.equal(after.usesSpent.rushPotion, undefined);
});

void test('a limited-use card keeps its numbered counter as uses are spent', () => {
  assert.ok(describeCard('rushPotion').some(line => line.includes(`Consume ${EXHAUST_USES}/${EXHAUST_USES}`)));
  assert.ok(describeCard('rushPotion', undefined, undefined, 1).some(line => line.includes(`Consume ${EXHAUST_USES - 1}/${EXHAUST_USES}`)));
  assert.ok(describeCard('rushPotion', undefined, undefined, EXHAUST_USES - 1).some(line => line.includes(`Consume 1/${EXHAUST_USES}`)));
});

void test('consumable potions and tonics Exhaust', () => {
  for (const id of ['healingPotion', 'antidote', 'swiftTonic', 'rushPotion'] as const)
    assert.ok(getCard(id).keywords.includes('exhaust'), id);
});

void test('healing spells are Magic, reusable, and heal you', () => {
  for (const cardId of ['mend', 'siphonBolt', 'darkRenewal'] as CardId[]) {
    const cardDef = getCard(cardId);
    assert.equal(cardDef.type, 'magic', cardId);
    assert.ok(!cardDef.keywords.includes('exhaust'), cardId);
    const state = cloakFight([cardId]);
    const hurt = { ...state, player: { ...state.player, hp: 20 }, energy: 5 };
    const uid = hurt.heroes[0]?.uid ?? -1;
    const after = playCard(hurt, 0, uid);
    assert.ok(after.player.hp > 20, cardId);
    assert.ok(after.discardPile.includes(cardId), `${cardId} is reused`);
  }
});

// --- ENFEEBLE ---
void test('Enfeeble cuts the damage a unit deals by its tier, like Protection', () => {
  const unit = createCombatant(50, 50);
  const tiers = [1, 2, 3, 4].map((tier) => ({
    ...unit,
    statuses: { ...unit.statuses, enfeeble: tier },
  }));
  assert.deepEqual(
    tiers.map((enfeebled) => attackDamage(20, enfeebled)),
    [15, 10, 5, 1]
  );
});

void test('Enfeeble climbs a tier when reapplied the next turn, up to IV', () => {
  const deck: CardId[] = Array.from({ length: 12 }, () => 'sapStrength');
  const battle = fightWith(deck);
  let state = { ...battle, heroes: battle.heroes.map(unit => ({ ...unit, hp: 100, maxHp: 100 })) };
  const uid = state.heroes[0]?.uid ?? -1;
  const tierOf = (current: CombatState) =>
    current.heroes.find((unit) => unit.uid === uid)?.statuses.enfeeble;
  for (const expected of [1, 2, 3, 4, 4]) {
    state = endTurn(playCard(withHand(state, ['sapStrength']), 0, uid));
    assert.equal(tierOf(state), expected);
  }
});

void test('Sap casts Enfeeble x3: tier III at once', () => {
  const deck: CardId[] = Array.from({ length: 12 }, () => 'darkCloak');
  const state = withHand(fightWith(deck), ['sap']);
  const uid = state.heroes[0]?.uid ?? -1;
  const after = playCard(state, 0, uid);
  assert.equal(
    after.heroes.find((unit) => unit.uid === uid)?.statuses.enfeeble,
    3
  );
  assert.equal(state.energy - after.energy, 2);
  assert.deepEqual(describeCard('sap'), ['Enfeeble III']);
  assert.equal(after.heroes.find(unit => unit.uid === uid)?.statuses.hex, 0);
  const target = state.heroes[0]!;
  const marked = { ...target, statuses: { ...target.statuses, hex: 4 } };
  const hit = playCard({ ...state, heroes: [marked, ...state.heroes.slice(1)] }, 0, uid).heroes.find(unit => unit.uid === uid);
  assert.equal(hit?.statuses.hex, 4);
  assert.equal(hit?.hexDamageTaken, 4, 'Enfeeble III counts as one application for Hex');
  assert.equal(hit?.enfeebleTurns, 2);
});

void test('Enfeeble lasts two enemy turns without reapplication', () => {
  const deck: CardId[] = Array.from({ length: 12 }, () => 'darkCloak');
  const state = withHand(fightWith(deck), ['sapStrength']);
  const uid = state.heroes[0]?.uid ?? -1;
  const once = endTurn(playCard(state, 0, uid));
  const tierOf = (current: CombatState) =>
    current.heroes.find((unit) => unit.uid === uid)?.statuses.enfeeble;
  assert.equal(tierOf(once), 1, 'still active after the first enemy turn');
  const second = endTurnSteps(once);
  assert.ok(second.slice(0, -1).every(step => tierOf(step.state) === 1));
  assert.equal(tierOf(second.at(-1)!.state), 0, 'gone after the second enemy turn');
});

void test('Enfeeble is an affliction Cleanse can remove', () => {
  assert.equal(STATUS_IS_AFFLICTION.enfeeble, true);
});

// --- PIERCING ---
/** A Squire up front in lane 0, archers behind it (lane 0) and beside (lane 1). */
const laneFight = (hand: CardId[]): CombatState => {
  const state = startCombat({
    hp: 60,
    maxHp: 60,
    deck: Array.from({ length: 12 }, (): CardId => 'darkCloak'),
    heroIds: ['squire', 'archer', 'archer'],
    might: 1,
    seed: 7,
  });
  const spots = [
    { row: 'front', col: 0 },
    { row: 'back', col: 0 },
    { row: 'back', col: 1 },
  ] as const;
  return {
    ...state,
    hand,
    energy: 5,
    heroes: state.heroes.map((unit, index) => ({
      ...unit,
      ...(spots[index] ?? spots[0]),
    })),
  };
};

void test('a Piercing hit never chains forward to the front hero', () => {
  const state = laneFight(['blackArrow']);
  const behind = state.heroes[1]?.uid ?? -1;
  const after = playCard(state, 0, behind);
  const [frontLost, backLost, besideLost] = hpLost(state, after);
  assert.ok((backLost ?? 0) > 0);
  assert.equal(frontLost, 0, 'in front of the target');
  assert.equal(besideLost, 0, 'one column only');
  // Lane 1 has nobody up front: nothing more to hit.
  const lone = playCard(state, 0, state.heroes[2]?.uid ?? -1);
  assert.equal(hpLost(state, lone)[0], 0);
});

void test('every pick of a Target N card pierces its own lane', () => {
  const base = laneFight(['barbedTip', 'forkedBolt']);
  const state = { ...base, heroes: base.heroes.map(unit => ({ ...unit, hp: 100, maxHp: 100 })) };
  const imbued = playCard(state, 0, 0, undefined, 1);
  const front = state.heroes[0]?.uid ?? -1;
  const after = playCard(imbued, 0, front, [front, front]);
  const [, backLost, besideLost] = hpLost(state, after);
  assert.ok((backLost ?? 0) > 0);
  const direct = (unit: (typeof after.heroes)[number]) => unit.damageTaken - (unit.shockDamageTaken ?? 0);
  const byOriginalSlot = (index: number) => after.heroes.find(unit => unit.uid === state.heroes[index]?.uid)!;
  assert.equal(direct(byOriginalSlot(0)), direct(byOriginalSlot(1)), 'pierced once per pick');
  assert.equal(besideLost, 0);
});

void test('a plain hit does not pierce', () => {
  const state = laneFight(['cruelSlash']);
  const after = playCard(state, 0, state.heroes[0]?.uid ?? -1);
  assert.equal(hpLost(state, after)[1], 0);
});

void test('Piercing can be imbued onto a single-target attack, for the turn', () => {
  const state = laneFight(['barbedTip', 'cruelSlash', 'darkCloak']);
  assert.equal(
    playCard(state, 0, 0, undefined, 2),
    state,
    'not onto a Guard card'
  );
  const imbued = playCard(state, 0, 0, undefined, 1);
  const after = playCard(imbued, 0, state.heroes[0]?.uid ?? -1);
  assert.ok((hpLost(state, after)[1] ?? 0) > 0);
  assert.ok(describeCard('impale').includes('Piercing 2'));
});

// --- CURSES ---
void test('Curse cards use controlled effects instead of direct damage', () => {
  const curses = ALL_CARD_IDS.filter((id) => getCard(id).type === 'curse');
  // Sam (2026-12-07): Repelling Curse and Chains of Grief also hit. Pin counts as a Curse effect (isCurseStatus).
  const DAMAGING_CURSES: readonly CardId[] = ['mourningCurse', 'chainsOfGrief'];
  for (const id of curses.filter((id) => !DAMAGING_CURSES.includes(id)))
    assert.ok(
      !getCard(id).effects.some((effect) => effect.kind === 'damage'),
      `${id} deals direct damage`
    );
  for (const id of curses)
    assert.ok(
      getCard(id).lastingAfflictionDamagePercent || getCard(id).effects.some(effect => effect.kind === 'hex' || effect.kind === 'poison' || effect.kind === 'bleed' || effect.kind === 'reap' || effect.kind === 'consumeHex' || effect.kind === 'randomCurses' || effect.kind === 'disrupt' || effect.kind === 'weaken' || effect.kind === 'vex' || effect.kind === 'enfeeble' || effect.kind === 'pin' ||
        (effect.kind === 'displacement' && (effect.disrupt ?? 0) > 0)),
      `${id} has no curse effect`
    );
});

void test('each status reads as its name and number, one per line', () => {
  assert.deepEqual(describeCard('sneer'), ['Guard 5', 'Weaken 2', 'Push 1']);
  assert.deepEqual(describeCard('beckon'), ['Pull 2', 'Weaken 1']);
  assert.ok(describeCard('hurlAside').includes('Knockback 1'));
  assert.deepEqual(describeCard('forcePull'), ['Hex 2', 'Pull 2']);
  assert.deepEqual(describeCard('forcePush'), ['Knockback 2', 'Hex 2']);
  assert.deepEqual(describeCard('plague'), ['Hex 4', 'ALL units']);
  assert.deepEqual(describeCard('rainOfThorns'), ['Damage 5', 'Poison 4', 'Longrange', 'ALL units']);
  assert.deepEqual(describeCard('cleave'), ['Damage 6', 'Charge', 'Frontline']);
  assert.deepEqual(describeCard('siegeBlast'), ['Damage 12', 'Knockback 2', 'Rampage', 'Frontline']);
  for (const id of ALL_CARD_IDS)
    assert.ok(!describeCard(id).join(' ').includes('Apply'), id);
});

// --- BRACE ---
void test('Brace keeps Guard from expiring, one turn per stack', () => {
  const unit = { ...createCombatant(30, 30), guard: 10 };
  const braced = { ...unit, statuses: { ...unit.statuses, brace: 2 } };
  const turn1 = expireGuard(braced);
  assert.equal(turn1.guard, 10);
  assert.equal(turn1.statuses.brace, 1);
  const turn2 = expireGuard(turn1);
  assert.equal(turn2.guard, 10);
  assert.equal(turn2.statuses.brace, 0);
  assert.equal(expireGuard(turn2).guard, 0, 'Brace spent: Guard expires');
  assert.equal(expireGuard(unit).guard, 0, 'no Brace: Guard expires');
});

void test('Stand Firm guards and braces; Brace can be imbued', () => {
  const state = cloakFight(['standFirm']);
  const after = playCard(state, 0, 0);
  assert.equal(after.player.statuses.brace, 1);
  assert.ok(after.player.guard > 0);
  assert.equal(STATUS_IS_AFFLICTION.brace, false);
});

// --- REMOVE, STACKING AND DURATIONS ---
void test('Remove can be imbued: the card goes to the Remove pile once played', () => {
  const state = cloakFight(['lastRites', 'backhand']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  assert.deepEqual(imbued.hand, ['backhand'], 'Last Rites only grants Remove');
  const slot = imbued.hand.indexOf('backhand');
  const after = playCard(imbued, slot, imbued.heroes[0]?.uid ?? -1);
  assert.deepEqual(after.removedPile, ['lastRites', 'backhand']);
  assert.ok(!after.discardPile.includes('backhand'));
});

void test('a keyword can not be imbued onto a card that already has it', () => {
  // Printed: Impale already pierces.
  const printed = laneFight(['barbedTip', 'impale']);
  assert.equal(canPlayCard(printed, 0), false);
  // Imbued: a second Hold Fast finds no card without Hold.
  const state = cloakFight(['holdFast', 'backhand', 'holdFast']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  assert.deepEqual(imbued.hand, ['backhand', 'holdFast']);
  assert.equal(canPlayCard(imbued, 1), false);
});

void test('a stackable effect stacks when imbued twice', () => {
  const state = cloakFight(['venomCoat', 'venomCoat', 'backhand']);
  const uid = state.heroes[0]?.uid ?? -1;
  const once = playCard(state, 0, uid, undefined, 2);
  const twice = playCard({ ...once, energy: 3 }, 0, uid, undefined, 1);
  const after = playCard({ ...twice, energy: 3 }, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  assert.equal(hero?.statuses.poison, 8);
});

void test('an effect that does not stack can not be imbued twice', () => {
  const state = cloakFight(['purifyingRune', 'backhand', 'purifyingRune']);
  const imbued = playCard({ ...state, energy: 5 }, 0, 0, undefined, 1);
  assert.deepEqual(imbued.hand, ['backhand', 'purifyingRune']);
  assert.equal(canPlayCard(imbued, 1), false);
});

void test('every imbue lasts the battle, coming back with its card', () => {
  const fight = cloakFight(['emberRune', 'backhand']);
  const state = { ...fight, heroes: fight.heroes.map(unit => ({ ...unit, hp: 50, maxHp: 50 })) };
  const uid = state.heroes[0]?.uid ?? -1;
  const imbued = playCard(state, 0, 0, undefined, 1);
  const played = playCard(imbued, 0, uid);
  // The Backhand is reshuffled and drawn again, Burn and all.
  const later = endTurn({ ...played, drawPile: [] });
  const slot = later.hand.indexOf('backhand');
  assert.ok(slot >= 0);
  assert.equal(later.handImbues[slot]?.length, 1);
  assert.deepEqual(describeCard('emberRune'), ['Pay 2 HP', 'Burn 3', 'Destroy']);
});

void test('an imbue outlasts other plays and the end of the turn', () => {
  const state = cloakFight(['keenEdge', 'backhand', 'darkCloak']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  const other = playCard(imbued, imbued.hand.indexOf('darkCloak'), 0);
  assert.equal(other.handImbues[other.hand.indexOf('backhand')]?.length, 1);
  const later = endTurn({ ...other, drawPile: [], discardPile: [] });
  assert.equal(later.handImbues[later.hand.indexOf('backhand')]?.length, 1);
});

void test('an Imbue card goes to the Remove pile once played', () => {
  const state = cloakFight(['holdFast', 'backhand']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  assert.deepEqual(imbued.removedPile, ['holdFast']);
  assert.ok(!imbued.discardPile.includes('holdFast'));
});

void test('an action buff lasts for the next card only', () => {
  const state = cloakFight(['steadyAim', 'blackArrow', 'blackArrow']);
  const uid = state.heroes[0]?.uid ?? -1;
  const aimed = playCard(state, 0, 0);
  assert.equal(aimed.player.statuses.hone, 4);
  const first = playCard(aimed, 0, uid);
  assert.equal(first.player.statuses.hone, 0, 'spent on the first arrow');
  assert.deepEqual(describeCard('steadyAim'), ['Hone 4 this action']);
});

void test('a turn buff wears off at the end of the turn', () => {
  const state = cloakFight(['battleFury']);
  const before = state.player.statuses.might;
  const furious = playCard(state, 0, 0);
  assert.equal(furious.player.statuses.might, before + 3);
  const later = endTurn(furious);
  assert.equal(later.player.statuses.might, before);
  assert.deepEqual(describeCard('battleFury'), ['Might 3 this turn']);
});

void test('a card holds at most MAX_IMBUES_PER_CARD imbues', () => {
  const runes = Array.from(
    { length: MAX_IMBUES_PER_CARD + 1 },
    (): CardId => 'venomCoat'
  );
  let state: CombatState = { ...cloakFight(['backhand', ...runes]), energy: 9 };
  // Imperative on purpose: each rune goes on the Backhand in slot 0.
  for (let i = 0; i < MAX_IMBUES_PER_CARD; i++)
    state = playCard(state, 1, 0, undefined, 0);
  assert.equal(state.handImbues[0]?.length, MAX_IMBUES_PER_CARD);
  assert.equal(canPlayCard(state, 1), false, 'the Backhand is full');
});

void test('elemental cards keep their attack types', () => {
  for (const id of ALL_CARD_IDS)
    if (getCard(id).element)
      // Ice Utility rewards (Hoarfrost Flask, Hailkeeper's Knuckle) carry the element for Frost synergies.
      assert.ok(['magic', 'range', 'melee', 'utility'].includes(getCard(id).type), `${id} has an element`);
  assert.equal(getCard('hoarfrostFlask').element, 'ice');
  assert.equal(getCard('hoarfrostFlask').type, 'utility');
  assert.equal(getCard('cataclysm').element, 'fire');
  assert.equal(getCard('frostBolt').element, 'ice');
  assert.equal(getCard('stormArrow').type, 'range');
  assert.equal(getCard('rimeSlash').type, 'melee');
  assert.equal(getCard('shadowBarrage').element, undefined, 'plain magic');
  assert.equal(getCard('wardingBolt').element, 'lightning');
});

void test('Epic Cataclysm applies only its charged Burn to every enemy', () => {
  assert.equal(getCard('cataclysm').rarity, 'epic');
  const start = squireAndArcher(['cataclysm']);
  const state = { ...start, energy: 3, heroes: start.heroes.map(unit => ({
    ...unit, hp: 100, maxHp: 100, guard: 0,
  })) };
  assert.equal(state.heroes.length, 2);
  const queued = playCard(state, 0, state.heroes[0]!.uid);
  assert.equal(queued.pendingWaitPlays?.[0]?.resolvesOnTurn, state.turn + 2);
  const waiting = startPlayerTurn(finishPlayerTurn(queued));
  assert.deepEqual(waiting.heroes.map(unit => unit.hp), [100, 100]);
  const resolved = startPlayerTurn(finishPlayerTurn(waiting));
  assert.deepEqual(resolved.heroes.map(unit => unit.statuses.burn), [23, 23]);
  assert.deepEqual(resolved.heroes.map(unit => unit.hp), [77, 77]);
});


void test('Ultimate Instincts waits 2 turns, then Back Steps 2 lines into Instinct IV and Parry 3', () => {
  const state = { ...withHand(fightWith(['backhand']), ['ultimateInstincts']), energy: 3 };
  const squire = state.heroes[0]!;
  assert.equal(squire.row, 'front');
  const sealed = playCard(state, 0, squire.uid);
  assert.equal(sealed.pendingWaitPlays?.[0]?.resolvesOnTurn, state.turn + 2);
  assert.equal(sealed.player.statuses.parry, 0, 'nothing happens while it waits');
  const waiting = startPlayerTurn(finishPlayerTurn(sealed));
  assert.equal(waiting.heroes[0]?.row, 'front');
  const released = startPlayerTurn(finishPlayerTurn(waiting));
  assert.equal(released.pendingWaitPlays?.length ?? 0, 0);
  assert.equal(released.heroes[0]?.row, 'horizon', 'Back Step 2 opens two lines');
  assert.equal(released.player.statuses.instinct, 4);
  assert.equal(released.player.statuses.parry, 3);
});

void test('Buff cards can not be imbued', () => {
  // Hold Fast fits any card, but never a Buff card (Imbue cards included).
  const state = cloakFight(['holdFast', 'bane', 'ironRune', 'backhand']);
  assert.deepEqual(imbueSlotsFor(state, 0), [3]);
});

// --- RAMPAGE ---
/** Squire (front, 1 HP) and Archer (back): one kill empties the front. */
const rampageFight = (hand: CardId[]): CombatState => {
  const state = squireAndArcher(hand);
  return {
    ...state,
    heroes: state.heroes.map((unit) =>
      unit.heroId === 'squire' ? { ...unit, hp: 1 } : unit
    ),
  };
};

/** Squire (front) and Archer (back, 1 HP): one kill leaves only the front. */
const distanceFight = (hand: CardId[]): CombatState => {
  const state = squireAndArcher(hand);
  return {
    ...state,
    heroes: state.heroes.map((unit) =>
      unit.heroId === 'archer' ? { ...unit, hp: 1 } : unit
    ),
  };
};

/** The uid of the Archer in a fight. */
const archerUid = (state: CombatState): number =>
  state.heroes.find((unit) => unit.heroId === 'archer')?.uid ?? -1;

/** The Distance fight, its first card imbued with Rampage. */
const distanceRampage = (hand: CardId[]): CombatState => {
  const state = distanceFight(hand);
  return {
    ...state,
    handImbues: [[{ gift: { kind: 'keyword', keyword: 'rampage' } }]],
  };
};

void test('a Rampage kill that empties the front row Charges for free', () => {
  const state = rampageFight(['backhand']);
  const after = playCard(state, 0, state.heroes[0]?.uid ?? -1);
  const archer = after.heroes.find((unit) => unit.heroId === 'archer');
  assert.equal(archer?.row, 'front', 'the back row stepped up');
  assert.equal(after.player.statuses.momentum, 1);
  assert.equal(after.energy, state.energy - 1, 'only the card was paid');
  assert.equal(after.lastMovement, null, 'no movement streak either');
  assert.equal(after.freeMove?.move, 'charge');
  // Even with no energy left, a kill still Charges.
  const broke = { ...rampageFight(['backhand']), energy: 1 };
  const brokeAfter = playCard(broke, 0, broke.heroes[0]?.uid ?? -1);
  assert.equal(brokeAfter.freeMove?.move, 'charge');
});

void test('Cyclone Cleave hits five times immediately, applies Strained 2 and only Charges after a kill', () => {
  const card = getCard('cycloneCleave');
  assert.equal(card.edge, 'blunt');
  assert.equal(card.cost, 3);
  assert.deepEqual(describeCard('cycloneCleave'), ['Damage 12', 'Strained 2', 'Hit 5', 'Rampage', 'All Frontline']);
  const base = { ...rampageFight(['cycloneCleave']), energy: 3 };
  const [squire, archer] = base.heroes;
  assert.ok(squire && archer);
  const squireAt = (hp: number) => ({ ...squire, hp, maxHp: hp, guard: 0, statuses: { ...NO_STATUSES } });
  const fresh = { ...base, player: { ...base.player, statuses: { ...NO_STATUSES } } };
  const survives = { ...fresh, heroes: [squireAt(61), archer] };
  const resolved = playCard(survives, 0, squire.uid);
  assert.equal(resolved.pendingWaitPlays?.length ?? 0, 0);
  assert.equal(resolved.energy, 0);
  assert.equal(resolved.player.statuses.strained, 2);
  const next = startPlayerTurn(resolved);
  assert.equal(next.energy, startPlayerTurn({ ...resolved, player: { ...resolved.player,
    statuses: { ...resolved.player.statuses, strained: 0 } } }).energy - 2);
  assert.equal(next.player.statuses.strained, 0);
  assert.equal(resolved.heroes[0]?.hp, 1);
  assert.equal(resolved.freeMove, null);
  const lethal = playCard({ ...fresh, heroes: [squireAt(60), archer] }, 0, squire.uid);
  assert.equal(lethal.freeMove?.move, 'charge');
  assert.equal(lethal.heroes[0]?.row, 'front');
  const rear = { ...archer, hp: 100, maxHp: 100, guard: 0, statuses: { ...NO_STATUSES } };
  const second = { ...squireAt(24), uid: 99, col: 2 };
  const chain = { ...fresh, heroes: [squireAt(12), second, rear] };
  const chained = playCard(chain, 0, 0);
  assert.equal(chained.freeMove?.move, 'charge');
  assert.equal(chained.heroes[0]?.row, 'front');
  assert.equal(chained.heroes[0]?.hp, 64, 'three hits remain after two hits clear the Frontline');
  assert.equal(chained.slain, 2);
  assert.equal(chained.player.statuses.momentum, 1, 'the next card gets Momentum');
  assert.equal(wouldFell(chain, 0, [squire.uid], squire.uid), true, 'the lethal preview is immediate');
  assert.equal(wouldFell(chain, 0, [squire.uid], rear.uid), false);
  const pinned = playCard({ ...chain, player: addStatus(chain.player, 'pin', 1) }, 0, squire.uid);
  assert.equal(pinned.freeMove, null);
  assert.equal(pinned.heroes[0]?.hp, 100, 'pinned Charge cannot reach the back row');

  const lastEnemy = { ...fresh, heroes: [squireAt(12)] };
  const old = { ...lastEnemy, player: { ...lastEnemy.player, legacyStoryPolish: true as const } };
  const steps = playCardSteps(lastEnemy, 0, 0);
  assert.ok(steps.length < playCardSteps(old, 0, 0).length, 'no phantom swings after the last kill');
  assert.equal(steps.at(-1)?.player.statuses.strained, 2);
  assert.equal(canPlayCard({ ...fresh, heroes: [rear] }, 0), false, 'no untargeted swing into an empty Frontline');
});

void test('Rampage grants Momentum on kill even when Charge is blocked', () => {
  // No kill: the Squire stands.
  const tough = squireAndArcher(['cleave']);
  assert.equal(playCard(tough, 0, tough.heroes[0]?.uid ?? -1).freeMove, null);
  // A kill in the back row leaves the Squire up front: no room to Charge.
  const back = distanceRampage(['blackArrow']);
  const blocked = playCard(back, 0, archerUid(back));
  assert.equal(blocked.freeMove, null);
  assert.equal(blocked.player.statuses.momentum, 1);
  assert.equal(playCard(tough, 0, tough.heroes[0]!.uid).player.statuses.momentum, 0);
  // A plain card kills without charging.
  const plain = rampageFight(['strike']);
  assert.equal(playCard(plain, 0, plain.heroes[0]?.uid ?? -1).freeMove, null);
});

void test('Rampage can be imbued onto an attack', () => {
  const state = rampageFight(['redMist', 'strike']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  const after = playCard(imbued, 0, imbued.heroes[0]?.uid ?? -1);
  assert.equal(after.freeMove?.move, 'charge', 'the imbued Backhand charged');
  assert.ok(describeCard('backhand').includes('Rampage'));
});

// --- DISTANCE ---
void test('a Distance kill that leaves only the front row Back Steps for free', () => {
  const state = distanceFight(['retreatingShot']);
  const after = playCard(state, 0, archerUid(state));
  const squire = after.heroes.find((unit) => unit.heroId === 'squire');
  assert.equal(squire?.row, 'back', 'the villain fell back');
  assert.equal(after.energy, state.energy, 'the 0-Energy card and Distance are both free');
  assert.equal(after.freeMove?.move, 'backStep');
  const broke = { ...distanceFight(['retreatingShot']), energy: 1 };
  assert.equal(playCard(broke, 0, archerUid(broke)).freeMove?.move, 'backStep');
});

void test('a Distance kill in an all-front line Back Steps the rest at once', () => {
  // Two Squires up front, nobody behind; one falls to Retreating Shot.
  const start = settled(
    startCombat({
      hp: 60,
      maxHp: 60,
      deck: ['backhand'],
      heroIds: ['squire', 'squire'],
      might: 1,
      seed: 7,
    })
  );
  const [first] = start.heroes;
  const state: CombatState = {
    ...start,
    hand: ['retreatingShot'],
    heroes: start.heroes.map((unit) =>
      unit.uid === first?.uid ? { ...unit, hp: 1 } : unit
    ),
  };
  assert.ok(state.heroes.every((unit) => unit.row === 'front'));
  const after = playCard(state, 0, first?.uid ?? -1);
  assert.equal(after.heroes.length, 1);
  assert.equal(after.heroes[0]?.row, 'back', 'the survivor is pushed back');
  assert.equal(after.freeMove?.move, 'backStep');
  assert.equal(after.energy, state.energy, 'the 0-Energy card and Distance are both free');
});

void test('Distance Back Steps on a hit, no kill needed', () => {
  // Two healthy Squires up front, nobody behind: the shot hits, nobody falls.
  const state: CombatState = {
    ...settled(
      startCombat({
        hp: 60,
        maxHp: 60,
        deck: ['backhand'],
        heroIds: ['squire', 'squire'],
        might: 1,
        seed: 7,
      })
    ),
    hand: ['retreatingShot'],
  };
  const after = playCard(state, 0, state.heroes[0]?.uid ?? -1);
  assert.equal(after.heroes.length, 2, 'nobody fell');
  assert.ok(after.heroes.every((unit) => unit.row === 'back'));
  assert.equal(after.freeMove?.move, 'backStep');
});

void test('Distance does nothing without room to Back Step', () => {
  // Both targets are already on the furthest line.
  const state = squireAndArcher(['retreatingShot']);
  const atLimit: CombatState = {
    ...state,
    heroes: state.heroes.map((unit, col) => ({ ...unit, row: 'horizon', col })),
  };
  assert.equal(playCard(atLimit, 0, archerUid(atLimit)).freeMove, null);
});

void test('Distance can be imbued onto an attack', () => {
  const state = distanceFight(['vanish', 'venomDart']);
  const imbued = playCard(state, 0, 0, undefined, 1);
  const after = playCard(imbued, 0, archerUid(imbued));
  assert.equal(after.freeMove?.move, 'backStep');
  assert.ok(describeCard('retreatingShot').includes('Backstep'));
});

// --- ELEMENTS ---
void test('every hit of an Ice card applies Frost (Frost Bolt hits twice)', () => {
  const state = withHand(fightWith([]), ['frostBolt']);
  const uid = state.heroes[0]?.uid ?? -1;
  const after = playCard(state, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  assert.equal(hero?.statuses.frost, 8, 'four Frost per hit');
  assert.deepEqual(describeCard('frostBolt'), ['Damage 2', 'Frost 4', 'Hit 2']);
  // Fire's Burn is printed on the card (Hexfire: Burn 4), not added per hit.
  const fire = withHand(fightWith([]), ['hexfire']);
  const burnt = playCard(fire, 0, uid).heroes.find((unit) => unit.uid === uid);
  assert.equal(burnt?.statuses.frost, 0);
  assert.equal(burnt?.statuses.burn, 4);
  assert.equal(burnt?.statuses.hex, 2);
  assert.equal(burnt?.burnDamageTaken, 4);
});

void test('elemental arrows and Ice Flurry land their printed effects', () => {
  for (const [card, status, stacks] of [
    ['emberArrow', 'burn', 2], ['frostBolt', 'frost', 8],
    ['stormArrow', 'shock', 2],
  ] as const) {
    const fight = withHand(fightWith([]), [card]);
    const target = fight.heroes[0]!;
    const after = playCard(fight, 0, target.uid);
    assert.equal(after.heroes[0]?.statuses[status], stacks, card);
    assert.ok(after.heroes[0]!.hp < target.hp, card);
  }
  const frost = squireAndArcher(['iceFlurry']);
  const chilled = playCard(frost, 0, 0);
  assert.deepEqual(chilled.heroes.map(unit => unit.statuses.frost), [8, 8]);
  const fight = withHand(fightWith([]), ['siphonArrow']);
  const wounded = { ...fight, player: { ...fight.player, hp: 30 } };
  const after = playCard(wounded, 0, fight.heroes[0]!.uid);
  assert.equal(after.player.hp, 33);
  assert.ok(after.heroes[0]!.hp < fight.heroes[0]!.hp);
});

void test('Whiteout applies Frost on cast and the next two turns, even behind Guard, without removing the card', () => {
  const battle = squireAndArcher(['whiteout']);
  const heroes = battle.heroes.map(unit => ({ ...unit, guard: 20 }));
  const cast = playCard({ ...battle, heroes }, 0, 0);
  assert.deepEqual(describeCard('whiteout'), ['Frost 10 to every unit', 'Lasting 3']);
  assert.deepEqual(cast.heroes.map(unit => unit.statuses.frost), [10, 10]);
  assert.deepEqual(cast.heroes.map(unit => unit.guard), [20, 20]);
  assert.equal(cast.player.statuses.frost, 10);
  assert.ok(!cast.discardPile.includes('whiteout'));
  assert.ok(!cast.removedPile.includes('whiteout'));
  assert.equal(cast.lastingPlays?.[0]?.cardId, 'whiteout');
  let next = cast;
  for (const expected of [20, 30, 30]) {
    next = startPlayerTurn(next);
    assert.deepEqual(next.heroes.map(unit => unit.statuses.frost), [expected, expected]);
    assert.equal(next.player.statuses.frost, expected);
  }
  assert.equal(next.lastingPlays?.length, 0);
  assert.ok(next.discardPile.includes('whiteout'), 'the sealed copy returns to the normal deck cycle');
});

void test('Glacial Repulsion pushes and restores Frost after Shatter', () => {
  assert.deepEqual(describeCard('rimeHook'), ['Knockback 2', 'Frost 16']);
  const fight = squireAndArcher(['rimeHook']);
  const target = fight.heroes.at(-1)!;
  const after = playCard(fight, 0, target.uid);
  assert.equal(after.heroes.find(unit => unit.uid === target.uid)?.statuses.frost, 16);
  assert.ok(describeCard('iceFlurry').includes('Frost 4'));
});

// --- AUTO END TURN ---
void test('a turn has a play left while a card or a move can be made', () => {
  const state = squireAndArcher(['backhand']);
  assert.equal(hasPlayLeft(state), true, 'Backhand is affordable');
  const broke = { ...state, energy: 0 };
  assert.equal(hasPlayLeft(broke), false, 'Back Step costs 1');
  const one = { ...broke, energy: 1 };
  const streak = { move: 'charge' as const, streak: 1, turn: state.turn };
  assert.equal(hasPlayLeft({ ...one, hand: [] }), true, 'first Back Step is affordable at 1');
  assert.equal(hasPlayLeft({ ...one, hand: [], lastMovement: streak }), false, 'consecutive Back Step is unaffordable');
  // An empty hand still has a Back Step (the Squire has room behind).
  const empty = { ...state, hand: [] };
  assert.equal(hasPlayLeft(empty), true, 'a Back Step is left');
  // An empty front row offers a Charge: that still counts as a play.
  const allBack: CombatState = {
    ...state,
    hand: [],
    heroes: state.heroes.map((unit) => ({ ...unit, row: 'back' })),
  };
  assert.equal(hasPlayLeft(allBack), true);
  assert.equal(hasPlayLeft({ ...allBack, energy: 1 }), true, 'first Charge costs 1');
  assert.equal(hasPlayLeft({ ...allBack, energy: 1, lastMovement: streak }), false, 'consecutive Charge is unaffordable');
});

// --- SHARPSHOOTER ---
void test('Sharpshooter: Range hits deal 20% more, other types are unchanged', () => {
  const state = withHand(fightWith([]), ['sharpshooter', 'blackArrow']);
  const after = playCard(state, 0, 0);
  assert.equal(after.player.statuses.sharpshooter, 3);
  assert.deepEqual(describeCard('blackArrow', after.player).slice(0, 1), [
    'Damage 8',
  ]);
  assert.deepEqual(describeCard('strike', after.player), ['Damage 6']);
  assert.deepEqual(describeCard('sharpshooter'), ['Accuracy +50%', 'Projectile Damage +20%', 'Turn 3 · Remove']);
  // +50% accuracy, added to each shot's chance (capped at 100%).
  const hero = after.heroes[0]!;
  const aloft = { ...hero, statuses: { ...hero.statuses, aloft: 1 } };
  assert.ok(
    Math.abs(shotHitChance('range', aloft, false, 0.5) - 0.75) < 1e-9,
    'Aloft 25% -> 75%'
  );
  const far = { ...hero, row: 'horizon' as const };
  assert.equal(shotHitChance('range', far, false), 1);
  assert.equal(shotHitChance('range', far, false, 0, 1, true), OUT_OF_RANGE_HIT_CHANCE, 'legacy replay');
});

// --- BERSERKER ---
void test('Berserker gives every Melee card Rampage for the fight', () => {
  const state = rampageFight(['berserker', 'backhand', 'blackArrow']);
  const berserk = playCard(state, 0, 0);
  assert.equal(berserk.player.statuses.berserker, 1);
  assert.equal(getCard('berserker').rarity, 'legendary');
  assert.ok(getCard('berserker').keywords.includes('enchant'));
  assert.match(GLOSSARY.Enchant?.description ?? '', /lasts for this battle/);
  assert.equal(finishPlayerTurn(berserk).player.statuses.berserker, 1);
  const opened = startPlayerTurn(finishPlayerTurn(berserk));
  assert.equal(opened.player.statuses.berserker, 1);
  assert.equal(startCombat({ hp: 50, maxHp: 50, deck: ['backhand'], heroIds: ['squire'], might: 1, seed: 7 }).player.statuses.berserker, 0);
  assert.deepEqual(describeCard('berserker'), [
    'Enchant:',
    '& Rampage',
    'All Melee',
    'Remove',
  ]);
  // The plain Backhand kills and now Charges for free.
  const after = playCard(berserk, 0, berserk.heroes[0]?.uid ?? -1);
  assert.equal(after.freeMove?.move, 'charge');
  // Melee only: the bow shot is untouched.
  assert.equal(cardImbuesAt(berserk, 0).length, 1, 'Backhand: Rampage');
  assert.equal(isCardModifier('All Melee'), true);
  assert.equal(GLOSSARY['All Melee']?.category, 'modifier');
  assert.equal(cardImbuesAt(berserk, 1).length, 0, 'Black Arrow: none');
  // Without it, the Backhand kill makes no move (see Rampage tests).
});

// --- BANE ---
void test('Bane adds its stacks to every affliction a card lays', () => {
  const state = withHand(fightWith([]), ['bane', 'venomDart', 'darkCloak']);
  const uid = state.heroes[0]?.uid ?? -1;
  const baned = playCard(state, 0, uid);
  assert.equal(baned.player.statuses.bane, 1);
  assert.deepEqual(describeCard('venomDart', baned.player), [
    'Damage 3',
    'Poison 9',
  ]);
  const after = playCard(baned, 0, uid);
  const hero = after.heroes.find((unit) => unit.uid === uid);
  assert.equal(hero?.statuses.poison, 8 + 1);
  assert.equal(getCard('bane').name, 'Cursed Bane');
  assert.deepEqual(describeCard('bane'), ['Bane 1', 'Remove']);
});

// --- VEX ---
void test('Vex adds its stacks to every affliction laid on the unit, with Bane', () => {
  const state = withHand(fightWith([]), ['vexingWord', 'venomDart', 'bane']);
  const uid = state.heroes[0]?.uid ?? -1;
  const vexed = playCard(state, 0, uid);
  const hero = vexed.heroes.find((unit) => unit.uid === uid);
  assert.equal(hero?.statuses.vex, 1);
  assert.equal(hero?.statuses.hex, 0);
  assert.deepEqual(describeCard('vexingWord'), ['Vex 1']);
  const baned = playCard(vexed, 1, uid);
  const after = playCard(baned, 0, uid);
  const poisoned = after.heroes.find((unit) => unit.uid === uid);
  // Poison 8, +1 Bane, +1 Vex.
  assert.equal(poisoned?.statuses.poison, 10);
});

void test('Vexing Word bursts existing Hex without adding or consuming Hex', () => {
  const state = withHand(fightWith([]), ['vexingWord']);
  const first = state.heroes[0]!;
  const seeded = { ...first, hp: 50, maxHp: 50, statuses: { ...first.statuses, hex: 4 } };
  const result = playCard({ ...state, heroes: [seeded, ...state.heroes.slice(1)] }, 0, seeded.uid);
  const target = result.heroes.find(unit => unit.uid === seeded.uid);
  assert.equal(target?.hp, 46);
  assert.equal(target?.statuses.hex, 4);
  assert.equal(target?.statuses.vex, 1);
});

void test('Sour Oath applies Vex 2 before Hex 3, triggering existing Hex on both effects', () => {
  const state = withHand(fightWith([]), ['sourOath']);
  const first = state.heroes[0]!;
  const seeded = { ...first, hp: 70, maxHp: 70, statuses: { ...first.statuses, hex: 4 } };
  assert.deepEqual(describeCard('sourOath'), ['Vex 2', 'Hex 3']);
  const result = playCard({ ...state, heroes: [seeded, ...state.heroes.slice(1)] }, 0, seeded.uid);
  const target = result.heroes.find(unit => unit.uid === seeded.uid);
  assert.equal(target?.statuses.vex, 2);
  assert.equal(target?.statuses.hex, 9); // Old 4 + printed 3 + 2 from Vex.
  assert.equal(target?.hexDamageTaken, 13); // Vex bursts at 4, then Hex bursts at 9.
});

void test('Devour Curses removes all Hex on the target and heals the villain for that much', () => {
  const state = withHand(fightWith([]), ['consumeCurses']);
  const first = state.heroes[0]!;
  const seeded = { ...first, statuses: { ...first.statuses, hex: 7 } };
  const wounded = { ...state.player, hp: state.player.maxHp - 20 };
  const battle = { ...state, player: wounded, heroes: [seeded, ...state.heroes.slice(1)] };
  assert.deepEqual(describeCard('consumeCurses'), ['Devour: Hex', '↳ Heal per stack']);
  assert.equal(targetRuleOf('consumeCurses'), 'any', 'aimed at one enemy like other curses');
  const result = playCard(battle, 0, seeded.uid);
  assert.equal(result.heroes.find(unit => unit.uid === seeded.uid)?.statuses.hex, 0);
  assert.equal(result.player.hp, wounded.hp + 7);
});

void test('Force Reap reaps every enemy and pushes each back 2 rows', () => {
  assert.equal(getCard('forceReap').rarity, 'epic');
  assert.equal(targetRuleOf('forceReap'), 'none', 'no aim: it hits every enemy');
  const state = withHand(fightWith([]), ['forceReap']);
  const first = state.heroes[0]!;
  const unit = { ...first, hp: 500, maxHp: 500, statuses: { ...first.statuses, hex: 5 } };
  const heroes = [
    { ...unit, row: 'front' as const, col: 0 },
    { ...unit, uid: unit.uid + 1, row: 'front' as const, col: 2 },
    { ...unit, uid: unit.uid + 2, row: 'back' as const, col: 1 },
  ];
  const result = playCard({ ...state, heroes, energy: 5 }, 0, -1);
  const after = (uid: number) => result.heroes.find(hero => hero.uid === uid)!;
  for (const hero of heroes) assert.ok(after(hero.uid).hp < 500, 'every enemy is reaped, Backline included');
  for (const front of heroes.slice(0, 2)) assert.notEqual(after(front.uid).row, 'front', 'pushed back');
});

void test("Vex wears off by 1 at the end of the unit's turn", () => {
  const vexed = {
    ...createCombatant(20, 20),
    statuses: { ...NO_STATUSES, vex: 2 },
  };
  assert.equal(endOfTurnUpkeep(vexed).statuses.vex, 1);
});

// --- RUSH ---
void test('Rush spends a stack only when it covers a paid movement', () => {
  const state = withHand(fightWith([]), ['adrenaline']);
  const rushed = {
    ...playCard(state, 0, 0),
  };
  assert.equal(rushed.player.statuses.rush, 2);
  assert.equal(movementCost(rushed, 'backStep'), 0);
  assert.equal(movementUsesRush(rushed, 'backStep'), true, 'Rush pays for the first step now that it costs 1');
  // Endurance makes the first step free again: no Rush is spent on it.
  const enduring = { ...rushed, player: { ...rushed.player, skillPicks: [{ branch: 0, tier: 0, slot: 0 }] } };
  assert.equal(movementUsesRush(enduring, 'backStep'), false, 'no Rush badge on a naturally free step');
  assert.equal(move(enduring, 'backStep').player.statuses.rush, 2);
  const moved = move(rushed, 'backStep');
  assert.equal(moved.energy, rushed.energy, 'the Back Step was free');
  assert.equal(moved.player.statuses.rush, 1, 'one stack spent to waive an energy cost');
  assert.equal(movementUsesRush(moved, 'charge'), true);
  assert.equal(movementUsesRush({ ...moved, trainingInfiniteEnergy: true }, 'charge'), false);
  const second = move(moved, 'charge');
  assert.equal(second.energy, rushed.energy, 'Rush pays for the consecutive move');
  assert.equal(second.player.statuses.rush, 0);
  assert.deepEqual(describeCard('adrenaline'), ['Rush 2', 'Draw 1']);
  const triple = {
    ...state,
    player: {
      ...state.player,
      statuses: { ...state.player.statuses, rush: 3 },
    },
  };
  assert.equal(move(triple, 'backStep').player.statuses.rush, 2);
  assert.equal(moveFree(triple, 'backStep').player.statuses.rush, 3, 'card-granted moves do not consume Rush');
});

void test('paid Movement cards cost zero and use one Rush stack', () => {
  const state = withHand(fightWith([]), ['jump', 'darkCloak', 'adrenaline']);
  const rushed = { ...state, player: { ...state.player, statuses: { ...state.player.statuses, rush: 2 } } };
  const movement = playCard(rushed, 0, 0);
  assert.equal(movement.hand.includes('jump'), false);
  assert.equal(movement.energy, rushed.energy);
  assert.equal(movement.player.statuses.rush, 1);
  const nonMovement = playCard(rushed, 1, 0);
  assert.equal(nonMovement.energy, rushed.energy - 1);
  assert.equal(nonMovement.player.statuses.rush, 2);
  const freeMovement = playCard(rushed, 2, 0);
  assert.equal(freeMovement.player.statuses.rush, 4, 'a naturally free card does not spend a stack');
});

void test('unused Rush decays by one stack per turn and old saves still clear it', () => {
  const rushed = {
    ...createCombatant(20, 20),
    statuses: { ...NO_STATUSES, rush: 2 },
  };
  const after = endOfTurnUpkeep(rushed);
  assert.equal(after.statuses.rush, 1);
  assert.equal(endOfTurnUpkeep(after).statuses.rush, 0);
  assert.equal(endOfTurnUpkeep({ ...rushed, legacyRushNightshade: true }).statuses.rush, 0);
  const fight = fightWith([]);
  const before = { ...fight, player: { ...fight.player, statuses: { ...fight.player.statuses, rush: 3 } } };
  const next = startPlayerTurn(finishPlayerTurn(before));
  assert.equal(next.player.statuses.rush, 2, 'opening the next turn does not remove a second stack');
});

// --- ARMOR ---
void test('Armor N takes N off each physical hit, never magic', () => {
  const armored = addStatus(createCombatant(30, 30), 'armor', 2);
  assert.equal(takeHit(armored, 5, 'melee').hp, 27, 'melee: 5 - 2');
  assert.equal(takeHit(armored, 5, 'range').hp, 27, 'range: 5 - 2');
  assert.equal(takeHit(armored, 5, 'magic').hp, 25, 'magic ignores it');
  assert.equal(takeHit(armored, 1, 'melee').hp, 30, 'never below 0');
  const absorbed = takeHit(armored, 1, 'melee');
  assert.equal(armorOf(absorbed), 2, 'a fully absorbed hit does not wear Armor');
  const first = takeHit({ ...absorbed, guard: 10 }, 3, 'melee');
  assert.equal(first.hp, 30);
  assert.equal(armorOf(first), 1, 'real Guard damage wears Armor');
  const unguarded = { ...first, guard: 0 };
  const second = takeHit(unguarded, 5, 'range');
  assert.equal(second.hp, 26, 'the second hit uses the worn value');
  assert.equal(armorOf(second), 0);
  assert.equal(armorOf(takeHit(armored, 5, 'magic')), 1, 'magic wears Armor without being reduced');
  assert.equal(armorOf(takeHit(armored, 0, 'range')), 2, 'zero-strength attacks do not wear Armor');
  const base = fightWith(['darkCloak']);
  const foe = { ...base.heroes[0]!, statuses: { ...base.heroes[0]!.statuses, armor: 3 } };
  const next = startPlayerTurn({ ...base, player: second, heroes: [takeHit(foe, 1, 'melee')] });
  assert.equal(armorOf(next.player), 2);
  assert.equal(armorOf(next.heroes[0]!), 3);
});

void test('Breaking Armor restores three quarters for player and enemy, rounded up, without Stun', () => {
  const base = fightWith(['darkCloak']);
  for (const total of [1, 8, 9]) {
    const recovered = Math.ceil(total * 3 / 4);
    for (const unit of [base.player, base.heroes[0]!]) {
      const worn = { ...unit, statuses: { ...unit.statuses, armor: total }, armorWear: total - 1 };
      const blocked = takeHit({ ...worn, statuses: { ...worn.statuses, invincible: 1 } }, 5, 'melee');
      assert.equal(armorOf(blocked), 1);
      const broken = takeHit(worn, 5, 'melee');
      assert.equal(armorOf(broken), 0);
      assert.equal(broken.statuses.armor, recovered);
      assert.ok(!('stunTurns' in broken));
      const hitAgain = takeHit(broken, 5, 'melee');
      assert.equal(hitAgain.statuses.armor, recovered);
    }
  }
  const legacy = { ...base.player, legacyArmorBreak: true as const,
    statuses: { ...base.player.statuses, armor: 9 }, armorWear: 8 };
  const historical = takeHit(legacy, 1, 'melee');
  assert.equal(armorOf(historical), 0, 'older replays still wear Armor on fully absorbed hits');
  assert.equal(historical.statuses.armor, 9, 'older replays recover their full stored Armor');
});

void test('Armor counts what it soaks, so the hit number can show it', () => {
  const armored = addStatus(createCombatant(30, 30), 'armor', 3);
  const partly = takeHit(armored, 5, 'melee');
  assert.equal(partly.armorSoaked, 3);
  const fully = takeHit(partly, 2, 'range');
  assert.equal(fully.armorSoaked, 5, 'a hit of 2 loses only 2');
  assert.equal(takeHit(armored, 5, 'magic').armorSoaked ?? 0, 0);
  assert.equal(takeHit(armored, 5, 'melee', true).armorSoaked ?? 0, 0);
});

void test('Plate Armor gives the villain Armor 2; Sir Brannoc starts armored', () => {
  const state = withHand(fightWith(['darkCloak']), ['plateArmor']);
  assert.equal(playCard(state, 0, -1).player.statuses.armor, 2);
  assert.equal(describeCard('plateArmor')[0], 'Armor 2');
  const maiden = startCombat({
    hp: 60,
    maxHp: 60,
    deck: ['darkCloak'],
    heroIds: ['brannoc'],
    might: 1,
    seed: 7,
  }).heroes[0];
  assert.equal(maiden?.statuses.armor, 3);
});

void test('Piercing ignores Armor, Protection and Guard', () => {
  const tough = castProtection(
    addStatus({ ...createCombatant(30, 30), guard: 1 }, 'armor', 2)
  );
  const pierced = takeHit(tough, 8, 'range', true);
  assert.equal(pierced.hp, 22, 'all 8, straight to HP');
  assert.equal(pierced.guard, 1, 'Guard is left standing');
  assert.ok(takeHit(tough, 8, 'range').hp > 22, 'unpierced is reduced');
  assert.ok(KEYWORD_INFO.piercing.description.includes('Guard'));
  assert.ok(KEYWORD_INFO.piercing.description.includes('Armor'));
});

// --- MELEE EDGE (COSMETIC) ---
void test('every Melee card is Sharp or Blunt; no other card has an edge', () => {
  for (const id of ALL_CARD_IDS) {
    const { type, edge } = getCard(id);
    assert.equal(edge !== undefined, type === 'melee', id);
  }
  assert.equal(getCard('cruelSlash').edge, 'sharp');
  assert.equal(getCard('ruin').edge, 'blunt');
});

void test('a card hit for 0 (all Armor) lays none of its on-hit effects', () => {
  const state = withHand(fightWith(['darkCloak']), ['barbedVolley']);
  const armored: CombatState = {
    ...state,
    heroes: state.heroes.map((unit) =>
      addStatus({ ...unit, guard: 0 }, 'armor', 20)
    ),
  };
  const uid = armored.heroes[0]?.uid ?? -1;
  const hero = playCard(armored, 0, uid).heroes[0];
  assert.equal(hero?.damageTaken, 0);
  assert.equal(hero?.statuses.bleed, 0, 'Barbed Volley lays no Bleed on a 0 hit');
  const landed = playCard(state, 0, uid).heroes[0];
  assert.ok((landed?.statuses.bleed ?? 0) > 0);
});

void test('Doom casts 33 random curses without bursting Hex for existing curses', () => {
  const doom = getCard('doom');
  assert.equal(targetRuleOf('doom'), 'any', 'the interface must ask for an enemy');
  assert.equal(doom.rarity, 'legendary');
  assert.equal(doom.cost, 3);
  assert.deepEqual(doom.effects, [{ kind: 'randomCurses', target: 'one', amount: 33 }]);
  const state = fightWith(['doom']);
  const target = { ...state.heroes[0]!, hp: 9999, maxHp: 9999, disruptedOutput: 1,
    statuses: { ...state.heroes[0]!.statuses, hex: 1, enfeeble: 1, vex: 1, pin: 1, weaken: 1, malaise: 1 } };
  const opening = { ...state, heroes: [target] };
  const result = playCard(opening, 0, target.uid);
  assert.notEqual(result.rng, opening.rng);
  assert.equal(result.heroes[0]?.hp, target.hp);
  assert.ok(result.heroes[0]!.statuses.hex > 1);
  assert.ok(result.heroes[0]!.statuses.vex > 1);
  const freshVex = { ...target, statuses: { ...target.statuses, vex: 0 } };
  const fresh = playCard({ ...opening, heroes: [freshVex] }, 0, target.uid);
  assert.ok(fresh.heroes[0]!.hp < target.hp);
  assert.ok(fresh.heroes[0]!.statuses.vex > 1);
  const shielded = { ...freshVex, statuses: { ...freshVex.statuses, invincible: 10 } };
  const oneBurst = playCard({ ...opening, heroes: [shielded] }, 0, target.uid).heroes[0]!;
  assert.equal(oneBurst.invincibleBlocks, 1);
  assert.equal(oneBurst.statuses.invincible, 9);
});

void test('Doom exposes each of its 33 real curse-roll snapshots without changing the outcome', () => {
  const state = fightWith(['doom']);
  const target = { ...state.heroes[0]!, hp: 9999, maxHp: 9999, disruptedOutput: 1,
    statuses: { ...state.heroes[0]!.statuses, hex: 1, enfeeble: 1, vex: 1, pin: 1, weaken: 1, malaise: 1 } };
  const opening = { ...state, heroes: [target] };
  const rolls: (typeof state.heroes)[number][] = [];
  const result = playCard(opening, 0, target.uid, undefined, undefined, unit => rolls.push(unit));
  assert.equal(rolls.length, 33);
  assert.deepEqual(result, playCard(opening, 0, target.uid));
  const curseTotal = (unit: Pick<(typeof rolls)[number], 'statuses' | 'disruptedOutput'>) =>
    unit.statuses.hex + unit.statuses.enfeeble + unit.statuses.vex + unit.statuses.pin +
    unit.statuses.weaken + unit.statuses.malaise + (unit.disruptedOutput ?? 0);
  let before = curseTotal(target);
  let increments = 0;
  for (const unit of curseCounterFrames(opening.heroes, rolls)) {
    const after = curseTotal(unit);
    assert.ok(after === before || after === before + 1);
    if (after > before) increments++;
    before = after;
  }
  assert.ok(increments > 12);
  assert.equal(before, curseTotal(result.heroes[0]!));
});

void test('Doom treats Pin as a curse, so curse bonuses raise its Pin rolls', () => {
  const state = fightWith(['doom']);
  const target = { ...state.heroes[0]!, hp: 9999, maxHp: 9999 };
  const opening = { ...state, heroes: [target] };
  const plain = playCard(opening, 0, target.uid).heroes[0]!;
  const scorned = { ...opening, player: { ...opening.player, traits: { ...createCharacter().traits, scorn: 64 } } };
  const boosted = playCard(scorned, 0, target.uid).heroes[0]!;
  assert.ok(plain.statuses.pin > 0);
  assert.ok(boosted.statuses.pin > plain.statuses.pin);
});

// --- RESERVE ENERGY ---
void test('unspent energy carries over into the reserve, up to its slots', () => {
  const start = startCombat({
    hp: 999,
    maxHp: 999,
    deck: ['backhand', 'backhand', 'backhand', 'backhand', 'backhand'],
    heroIds: ['squire'],
    might: 1,
    seed: 1,
  });
  assert.equal(start.reserve, 0);
  // The starter Iron Ring retains one of the three unspent energy.
  const steps = endTurnSteps(start);
  const heroesTurn = steps[0]!.state;
  assert.equal(heroesTurn.reserve, IRON_RING_RESERVE);
  assert.equal(heroesTurn.energy, 0);
  const next = steps.at(-1)!.state;
  assert.equal(next.energy, ENERGY_PER_TURN + IRON_RING_RESERVE);
  assert.equal(next.reserve, 0);
  // Ending with nothing left keeps nothing.
  const spent = endTurn({ ...next, energy: 0 });
  assert.equal(spent.energy, ENERGY_PER_TURN);
});

// --- LIGHTNING CARDS ---
void test('lightning cards: Static Charge only shocks, Overcharge doubles it', () => {
  assert.equal(getCard('forkedBolt').element, 'lightning');
  assert.ok(getCard('forkedBolt').effects.some((e) => e.kind === 'shock'));
  assert.ok(
    getCard('staticCharge').effects.every((e) => e.kind === 'shock'),
    'Static Charge deals no damage'
  );
  const state = fightWith(['backhand']);
  const uid = state.heroes[0]!.uid;
  const charged = playCard(
    { ...state, hand: ['staticCharge', 'overcharge'], energy: 9 },
    0,
    uid
  );
  const shockOf = (s: CombatState) =>
    s.heroes.find((unit) => unit.uid === uid)!.statuses.shock;
  const laid = shockOf(charged);
  assert.ok(laid > 0);
  const doubled = playCard(charged, 0, uid);
  assert.equal(shockOf(doubled), laid * 2);
});

void test('Overcharge doubles existing Shock on all enemies without adding stacks to others', () => {
  assert.deepEqual(describeCard('overcharge'), ['Double Shock', 'ALL units']);
  const start = squireAndArcher(['overcharge']);
  assert.equal(start.heroes.length, 2);
  const fight = (stacks: number[]) => playCard({
    ...start, energy: 3,
    heroes: start.heroes.map((unit, i) => ({ ...unit, statuses: { ...unit.statuses, shock: stacks[i] ?? 0 } })),
  }, 0, -1).heroes.map(unit => unit.statuses.shock);

  assert.deepEqual(fight([4, 7]), [8, 14]);
  assert.deepEqual(fight([4, 0]), [8, 0]);
});

void test('aiming Fire Bolt at a Ballista applies Burn there, never on Maren', () => {
  assert.deepEqual(describeCard('chaosBolt'), ['Burn 4']);
  const base = startCombat({
    hp: 60, maxHp: 60, deck: ['chaosBolt'], heroIds: ['maren', 'ballista'], might: 1, seed: 7,
  });
  const battle: CombatState = { ...base, heroes: base.heroes.map(unit => ({ ...unit, row: 'back' })) };
  const priest = battle.heroes.find(unit => unit.heroId === 'maren')!;
  const ballista = battle.heroes.find(unit => unit.heroId === 'ballista')!;
  assert.ok(targetsFor(battle, 'chaosBolt').some(unit => unit.uid === ballista.uid));
  for (let rng = 1; rng <= 20; rng++) {
    const start = { ...battle, rng, hand: ['chaosBolt' as const], energy: 3 };
    const result = playCard(start, 0, ballista.uid);
    const afterPriest = result.heroes.find(unit => unit.uid === priest.uid)!;
    const afterBallista = result.heroes.find(unit => unit.uid === ballista.uid)!;
    assert.equal(afterPriest.hp, priest.hp);
    assert.equal(afterPriest.statuses.burn, 0);
    assert.equal(ballista.hp - afterBallista.hp, 4);
    assert.equal(afterBallista.statuses.burn, 4);
  }
});

// --- RANDOMLY ---
void test('a Randomly card needs no aim and each hit picks a hero anew', () => {
  const start = squireAndArcher(['wildVolley']);
  assert.equal(targetRuleOf('wildVolley'), 'none');
  // Over many seeds both heroes get hit at some point, and the total
  // damage is always every hit landing on someone.
  const spreads = Array.from({ length: 30 }, (_, rng) => {
    const state = { ...start, rng, hand: ['wildVolley' as CardId], energy: 3 };
    const after = playCard(state, 0, -1);
    return hpLost(state, after);
  });
  assert.ok(spreads.some(([squire = 0]) => squire > 0));
  assert.ok(spreads.some(([, archer = 0]) => archer > 0));
  assert.ok(spreads.every((lost) => lost.reduce((a, b) => a + b, 0) > 0));
});

// --- MELEE KNOCKBACK REACH ---
void test('a Melee Knockback card only targets the front row, even if blocked', () => {
  const fresh = startCombat({
    hp: 99,
    maxHp: 99,
    deck: ['backhand'],
    heroIds: ['holt', 'paladin'],
    might: 1,
    seed: 3,
  });
  const state = { ...fresh, heroes: fresh.heroes.map(unit => ({ ...unit, row: unit.heroId === 'holt' ? 'front' as const : 'back' as const })) };
  for (const card of ['hurlAside', 'ruin'] as const) {
    assert.deepEqual(
      targetsFor(state, card).map((unit) => unit.heroId),
      ['holt'],
      `${card}: Holt in front, not the Paladin behind`
    );
  }
});

/** A sturdy target that survives both the attack and its Knockback impact. */
function knockbackFight(card: CardId, row: HeroUnit['row'] = 'front') {
  const battle = fightWith([card]);
  return { ...battle, heroes: battle.heroes.map(unit => ({ ...unit, row, hp: 500, maxHp: 500 })) };
}

void test('Knockback deals a separate 25% damage per row actually moved', () => {
  for (const [start, moved, hitHp, extra] of [['front', 'horizon', 484, 8], ['back', 'horizon', 482, 5]] as const) {
    const base = knockbackFight('ruin', start);
    // Lunge lets Ruin reach the midline to test a two-row push with only one row free, and buffs the hit.
    const battle = start === 'front' ? base : { ...base, player: { ...base.player, skillPicks: [{ branch: 1, tier: 3, slot: 1 }] } };
    const uid = battle.heroes[0]!.uid;
    const impacts: { index: number; uids: readonly number[] }[] = [];
    const [hit, push, impact, done] = playCardSteps(battle, 0, uid, undefined, undefined,
      (index, uids) => impacts.push({ index, uids }));
    assert.deepEqual(impacts, [{ index: 2, uids: [uid] }]);
    assert.equal(hit?.heroes[0]?.hp, hitHp, 'base hit first');
    assert.equal(hit?.heroes[0]?.row, start);
    assert.equal(push?.heroes[0]?.hp, hitHp, 'move before bonus damage');
    assert.equal(push?.heroes[0]?.row, moved);
    assert.equal(impact?.heroes[0]?.hp, hitHp - extra);
    assert.equal(done?.heroes[0]?.hp, hitHp - extra);
  }
});

void test('A blocked Knockback hit still knocks the target back', () => {
  const battle = knockbackFight('ruin');
  const target = battle.heroes[0]!;
  // Invincible blocks the whole hit: no HP or Guard lost, but the shove still lands.
  const shielded = { ...battle, heroes: [addStatus(target, 'invincible', 1)] };
  const after = playCard(shielded, 0, target.uid);
  assert.equal(after.heroes[0]?.hp, 500, 'the hit is blocked');
  assert.equal(after.heroes[0]?.row, 'horizon', 'the Knockback still moves it');
});

void test('Push moves like Knockback, but adds no hit or impact damage', () => {
  const card = getCard('ruin');
  const original = card.effects;
  // Exercise the real card resolver with a damage + Push card without changing the released Ruin.
  Object.assign(card, { effects: original.map(effect => effect.kind === 'push' ? push(effect.rows, effect.target) : effect) });
  try {
    const battle = knockbackFight('ruin');
    const target = battle.heroes[0]!;
    const impacts: number[] = [];
    const after = playCardSteps(battle, 0, target.uid, undefined, undefined, index => impacts.push(index)).at(-1);
    assert.deepEqual(impacts, []);
    assert.equal(after?.heroes[0]?.row, 'horizon');
    assert.equal(after?.heroes[0]?.hp, 484, 'only the regular hit lands');
    assert.equal(after?.followUpReady, true);
    assert.ok(describeCard('ruin').includes('Push 2'));
    assert.equal(GLOSSARY.Push?.category, 'keyword');

    const blocked = { ...battle, heroes: [addStatus(target, 'pin', 1)] };
    // Pin only stops a unit moving itself: Push still moves it.
    const pinned = playCard(blocked, 0, target.uid);
    assert.equal(pinned.heroes[0]?.row, after?.heroes[0]?.row);
    assert.equal(pinned.heroes[0]?.hp, 484);
    assert.equal(pinned.followUpReady, true);
  } finally {
    Object.assign(card, { effects: original });
  }
});

void test('Knockback counts magic damage and rounds up after the target moves', () => {
  const battle = knockbackFight('repulse');
  const unit = battle.heroes[0]!;
  const armored = { ...battle, heroes: [addStatus(unit, 'armor', 20)] };
  const [hit, push, impact] = playCardSteps(armored, 0, unit.uid);
  assert.equal(hit?.heroes[0]?.hp, 495, 'the 5 magic damage bypasses Armor');
  assert.equal(push?.heroes[0]?.row, 'back');
  assert.equal(push?.heroes[0]?.hp, 495);
  assert.equal(impact?.heroes[0]?.hp, 493, 'ceil(5 x 25%)');
});

void test('a blocked or non-damaging push adds no Knockback damage', () => {
  const battle = knockbackFight('repulse');
  const unit = battle.heroes[0]!;
  const blocked = { ...battle, heroes: [{ ...unit, heroId: 'ballista' as const }] };
  const stuck = playCard(blocked, 0, unit.uid).heroes[0];
  assert.equal(stuck?.hp, 495, 'an Anchored target does not move, so the push adds nothing');
  assert.equal(stuck?.row, 'front');

  const force = knockbackFight('forcePush');
  const shoved = playCard(force, 0, force.heroes[0]!.uid).heroes[0];
  assert.equal(shoved?.hp, 500);
  assert.equal(shoved?.row, 'horizon');
  assert.equal(shoved?.statuses.hex, 2);
});

void test('Displacement rerolls open positions on each step and triggers Hex twice', () => {
  const base = startCombat({ hp: 60, maxHp: 60, deck: [], heroIds: ['squire', 'ballista'], might: 1, seed: 7 });
  const squire = base.heroes.find(unit => unit.heroId === 'squire')!;
  const ballista = base.heroes.find(unit => unit.heroId === 'ballista')!;
  const target = { ...squire, hp: 100, maxHp: 100, statuses: { ...squire.statuses, hex: 4 } };
  const combat = { ...base, heroes: [target, ballista] };
  const occupied = cellsOf(ballista);
  const stepOne = displaceHero(combat, target.uid);
  const stepTwo = displaceHero(stepOne, target.uid);
  const first = stepOne.heroes[0]!;
  const second = stepTwo.heroes[0]!;
  assert.notDeepEqual([first.row, first.col], [target.row, target.col]);
  assert.notDeepEqual([second.row, second.col], [first.row, first.col]);
  assert.equal(first.statuses.hex, 4);
  assert.equal(second.statuses.hex, 4);
  assert.equal(second.hp, target.hp - 8);
  assert.equal(stepTwo.heroes[1], ballista);
  assert.ok([first, second].every(unit => cellsOf(unit).every(cell =>
    !occupied.some(other => other.row === cell.row && other.col === cell.col))));
  assert.deepEqual(displaceHero(displaceHero(combat, target.uid), target.uid), stepTwo);
  assert.equal(displaceHero(combat, ballista.uid), combat);
  const spots = (unit: HeroUnit) => displacementDestinations(combat.heroes, unit).map(spot => spot.row + ':' + spot.col);
  assert.deepEqual(spots({ ...target, statuses: { ...target.statuses, pin: 1 } }), spots(target), 'Pin does not stop Displacement');
  assert.equal(describeCardEffect({ kind: 'displacement', amount: 2, target: 'one' }, getCard('dispel')), 'Displacement 2');
});

void test('displacement and Hex recasts preserve stacks for each distinct trigger', () => {
  for (const [card, from, to, added] of [
    ['forcePush', 'front', 'horizon', 2],
    ['repulse', 'front', 'back', 0],
  ] as const) {
    const battle = knockbackFight(card, from);
    const unit = battle.heroes[0]!;
    const state = { ...battle, heroes: [addStatus(unit, 'hex', 6)] };
    const after = playCard(state, 0, unit.uid).heroes[0]!;
    assert.equal(after.row, to);
    assert.equal(after.hexDamageTaken, 6 + (added ? 6 + added : 0));
    assert.equal(after.statuses.hex, 6 + added);
    const pinned = playCard({ ...state, heroes: [addStatus(state.heroes[0]!, 'pin', 1)] }, 0, unit.uid).heroes[0]!;
    assert.equal(pinned.row, to, 'Pin does not stop forced movement');
    assert.equal(pinned.hexDamageTaken, after.hexDamageTaken);
  }
  for (const count of [0, 1, 5]) {
    const offBeat = knockbackFight('repulse');
    const unit = addStatus(offBeat.heroes[0]!, 'hex', count);
    const after = playCard({ ...offBeat, heroes: [unit] }, 0, unit.uid).heroes[0]!;
    assert.equal(after.row, 'back');
    assert.equal(after.statuses.hex, count);
    assert.equal(after.hexDamageTaken ?? 0, count);
  }
});

void test('Force Pull can still target and Hex an enemy already at the Frontline', () => {
  const battle = knockbackFight('forcePull', 'front');
  const uid = battle.heroes[0]!.uid;
  assert.ok(targetsFor(battle, 'forcePull', 0).some(unit => unit.uid === uid));
  assert.equal(movementBlockReasonOn(battle, 'forcePull', uid), undefined, 'not labelled Resisted');
  const after = playCard(battle, 0, uid).heroes[0];
  assert.equal(after?.row, 'front');
  assert.equal(after?.statuses.hex, 2);
});

void test('Force Pull resolves Hex before moving the target', () => {
  const battle = knockbackFight('forcePull', 'horizon');
  const unit = addStatus(battle.heroes[0]!, 'hex', 2);
  const steps = playCardSteps({ ...battle, heroes: [unit] }, 0, unit.uid);
  const cursed = steps.find(step => step.heroes[0]?.hexDamageTaken === 4)?.heroes[0];
  assert.equal(cursed?.row, 'horizon');
  assert.equal(cursed?.statuses.hex, 4);
  const pulled = steps.at(-1)?.heroes[0];
  assert.equal(pulled?.row, 'front');
  assert.equal(pulled?.hexDamageTaken, 8, '4 from applying Hex 2 and 4 from movement');
  assert.equal(pulled?.statuses.hex, 4);
  const logged = steps.at(-1)?.playHistory?.filter(entry => 'event' in entry && entry.event === 'hexDamage');
  assert.deepEqual(logged, [{ event: 'hexDamage', turn: battle.turn, subject: getHero(unit.heroId).name, status: 'hex', damage: 8, detail: 'Hex dealt 8 damage' }]);
  const fresh = playCard(battle, 0, unit.uid).heroes[0];
  assert.equal(fresh?.hexDamageTaken, 2, 'Pull triggers the newly applied Hex');
  assert.equal(fresh?.statuses.hex, 2);
});

void test('Chains of Grief hits for 3 and Pins the target, then pulses for 4 turns (Lasting 4)', () => {
  const battle = knockbackFight('chainsOfGrief', 'back');
  const unit = battle.heroes[0]!;
  assert.deepEqual(describeCard('chainsOfGrief'), ['Damage 3', 'Pin 1', 'Lasting 4']);
  assert.deepEqual(describeCard('mourningCurse'), ['Damage 4', 'Hex 1', 'Push 1']);
  const result = playCard(battle, 0, unit.uid);
  const target = result.heroes[0]!;
  assert.equal(target.hp, unit.hp - 3, 'only the hit deals damage');
  assert.equal(target.statuses.hex ?? 0, 0, 'no Hex any more');
  assert.ok((target.statuses.pin ?? 0) >= 1, 'the target is Pinned');
  assert.equal(target.row, 'back', 'no Pull');
  assert.equal(result.lastingPlays?.[0]?.cardId, 'chainsOfGrief');
});

void test('Lesser Hex applies exactly one Hex and can be played with zero Energy', () => {
  const fight = { ...knockbackFight('lesserHex'), energy: 0 };
  const target = fight.heroes[0]!;
  assert.deepEqual(describeCard('lesserHex'), ['Hex 1']);
  assert.equal(canPlayCard(fight, 0), true);
  const played = playCard(fight, 0, target.uid);
  assert.equal(played.energy, 0);
  assert.equal(played.heroes[0]?.statuses.hex, 1);
  assert.equal(played.heroes[0]?.hp, target.hp);
});

void test('an enemy pull triggers player Hex off-threshold before the player turn starts', () => {
  const battle = fightWith(['backhand']);
  const unit = { ...battle.heroes[0]!, heroId: 'ballista' as const, row: 'horizon' as const, moveIndex: 3, legacySiegePull: true as const };
  const player = addStatus(battle.player, 'hex', 5);
  const steps = endTurnSteps({ ...battle, player, heroes: [unit] });
  const forced = steps.find(step => step.state.forcedMovement?.distance === 1);
  assert.equal(forced?.state.player.hexDamageTaken, 5);
  assert.equal(forced?.state.player.statuses.hex, 5);
  assert.equal(steps.at(-1)?.state.player.hexDamageTaken, 5);
});

void test('Knockback impact is based on the landed attack, not a Shock burst', () => {
  const base = knockbackFight('repulse');
  const unit = base.heroes[0]!;
  const battle = { ...base, heroes: [{ ...unit, shockHits: 2, statuses: { ...unit.statuses, shock: 6 } }] };
  const target = playCard(battle, 0, unit.uid).heroes[0]!;
  assert.equal(target.shockBursts, 1);
  assert.equal(target.damageTaken - (target.shockDamageTaken ?? 0), 7);
});

void test('Knockback impact spends Guard without counting as another hit', () => {
  const base = knockbackFight('ruin');
  const unit = base.heroes[0]!;
  const battle = { ...base, heroes: [{ ...unit, guard: 20, shockHits: 2, statuses: { ...unit.statuses, shock: 6, armor: 4 } }] };
  const target = playCard(battle, 0, unit.uid).heroes[0]!;
  assert.equal(target.hp, 490, '4 Shock overflows Guard, then 6 Knockback impact damage');
  assert.equal(target.guard, 0);
  assert.equal(target.afflictionGuardSoaked, 8);
  assert.equal(target.shockDamageTaken, 4);
  assert.equal(target.shockBursts, 1);
});

void test('area Knockback adds bonus damage only to the hit targets it actually moves', () => {
  const base = { ...knockbackFight('siegeBlast'), energy: 5 };
  const unit = base.heroes[0]!;
  const held = { ...unit, uid: unit.uid + 1, col: 1, heroId: 'ballista' as const };
  const battle = { ...base, heroes: [{ ...unit, col: 0 }, held] };
  const impacts: (readonly number[])[] = [];
  const after = playCardSteps(battle, 0, unit.uid, undefined, undefined, (_index, uids) => impacts.push(uids)).at(-1)!;
  assert.deepEqual(after.heroes.map(hero => [hero.row, hero.hp]), [['horizon', 482], ['front', 488]]);
  assert.deepEqual(impacts, [[unit.uid]], 'only the displaced target gets the impact cue');
});

void test('Knockback bonus can defeat a surviving target and is included in the kill preview', () => {
  const base = knockbackFight('ruin');
  const target = base.heroes[0]!;
  const battle = { ...base, heroes: [{ ...target, hp: 20 }] };
  assert.equal(wouldFell(battle, 0, [target.uid], target.uid), true);
  const after = playCard(battle, 0, target.uid);
  assert.equal(after.slain, battle.slain + 1);
  assert.equal(after.mostKillsInOneHit, 1);
});

void test('play history records paid cards and hand moves once, in order', () => {
  const battle = { ...fightWith(['darkCloak', 'darkCloak']), energy: 10 };
  const failed = playCard(battle, 99, 0);
  assert.equal(failed.playHistory, undefined);
  const first = playCard(battle, 0, 0);
  const second = playCard(first, 0, 0);
  const cost = movementCost(second, 'backStep');
  const moved = move(second, 'backStep');
  assert.equal(second.playHistory?.length, 4);
  assert.deepEqual(moved.playHistory?.filter(entry => 'move' in entry), [
    { turn: battle.turn, move: 'backStep', cost },
  ]);
  assert.equal(move({ ...moved, energy: 0 }, 'charge').playHistory, moved.playHistory);
  assert.equal(battle.playHistory, undefined);
});

void test('resolved enemy attacks join played cards in the history on their own beat', () => {
  const played = playCard(fightWith(['darkCloak']), 0, 0);
  const steps = endTurnSteps(played);
  const attack = steps.find(step => step.attackType);
  assert.ok(attack);
  const record = attack.state.playHistory?.at(-1);
  assert.ok(record && 'heroId' in record);
  assert.equal(record.heroId, 'squire');
  assert.equal(record.attackName, attack.move?.name);
  assert.equal(record.turn, played.turn);
  assert.equal(record.hpLost, played.player.hp - attack.state.player.hp);
  assert.deepEqual(attack.state.playHistory?.slice(0, -1), played.playHistory);
  assert.equal(steps.at(-1)?.state.playHistory?.length, 3);
});
void test('Charge aims after a free advance and spends its Momentum on the same melee attack', () => {
  const battle = fightWith(['cruelSlash']);
  const distant = { ...battle, heroes: battle.heroes.map(hero => ({ ...hero, row: 'back' as const, hp: 50, maxHp: 50 })) };
  const uid = distant.heroes[0]!.uid;
  const beats = playCardSteps(distant, 0, uid);
  assert.ok(canPlayCard(distant, 0));
  assert.deepEqual(autoTargets(distant, 0), [uid]);
  assert.equal(beats[0]?.heroes[0]?.row, 'front');
  assert.equal(beats[0]?.heroes[0]?.hp, 50);
  assert.equal(beats[0]?.player.statuses.momentum, 1);
  const advanced = playCard(distant, 0, uid);
  const adjacent = { ...distant, heroes: distant.heroes.map(hero => ({ ...hero, row: 'front' as const })) };
  const ordinary = playCard(adjacent, 0, uid);
  assert.equal(ordinary.heroes[0]!.hp, 41);
  assert.ok(advanced.heroes[0]!.hp < ordinary.heroes[0]!.hp);
  assert.equal(advanced.player.statuses.momentum, 0);
  assert.equal(advanced.energy, distant.energy - 1);
  assert.equal(advanced.lastMovement, distant.lastMovement);
  assert.deepEqual(beats.at(-1), advanced);
  const beyondReach = { ...distant, heroes: distant.heroes.map(hero => ({ ...hero, row: 'horizon' as const })) };
  assert.equal(canPlayCard(beyondReach, 0), false);
  assert.equal(playCard(beyondReach, 0, uid), beyondReach);
});

/** Give the target enough HP to check every strike of a card. */
const traitFight = (cardId: CardId, traits: Partial<Traits>): CombatState => {
  const fight = fightWith([cardId]);
  return { ...fight, player: { ...fight.player, traits: { ...createCharacter().traits, ...traits } },
    heroes: fight.heroes.map(hero => ({ ...hero, maxHp: 500, hp: 500 })) };
};

void test('offensive traits scale printed damage before dividing flat bonuses across all hits and picks', () => {
  for (const [id, traits, perHit, hits] of [
    ['stormOfBlades', { strength: 64 }, 13, 4],
    ['spiteBolt', { dexterity: 64 }, 21, 1],
    ['forkedBolt', { intelligence: 64 }, 8, 2],
    ['stormOfBlades', { intelligence: 64 }, 3, 4],
  ] as const) {
    const fight = { ...traitFight(id, traits), energy: 4 };
    const target = fight.heroes[0]!;
    const preview = describeCard(id, fight.player, target);
    assert.ok(preview.some(line => line.startsWith('Damage ' + perHit)), id);
    const result = playCard(fight, 0, target.uid);
    const dealt = target.hp - result.heroes[0]!.hp - (result.heroes[0]!.shockDamageTaken ?? 0);
    if (id === 'spiteBolt') assert.ok(dealt === perHit || dealt === 2 * perHit);
    else assert.equal(dealt, perHit * hits, id);
  }
});

void test('Backline does not reduce Range or Magic accuracy', () => {
  const state = traitFight('spiteBolt', { dexterity: 64 });
  const enemy = { ...state.heroes[0]!, row: 'horizon' as const };
  const fight = { ...state, heroes: [enemy] };
  assert.equal(aimHitChance(fight, 0, enemy), 1);
  assert.ok(playCard(fight, 0, enemy.uid).heroes[0]!.hp < enemy.hp);
  const magic = withHand(fight, ['forkedBolt']);
  assert.equal(aimHitChance(magic, 0, enemy), 1);
});

void test('Scorn increases direct and elemental afflictions per application and respects the Enfeeble cap', () => {
  const fight = traitFight('frostBolt', { scorn: 64 });
  const target = fight.heroes[0]!;
  const ice = playCard(fight, 0, target.uid);
  assert.equal(ice.heroes[0]!.statuses.frost, 28);
  assert.ok(describeCard('frostBolt', fight.player).includes('Frost 14'));
  const cursed = playCard(withHand(fight, ['sapStrength']), 0, target.uid);
  assert.equal(cursed.heroes[0]!.statuses.enfeeble, 4);
  assert.equal(cursed.heroes[0]!.statuses.hex, 11);
  assert.ok(describeCard('sapStrength', fight.player, target).includes('Enfeeble IV'));
});

void test('Vigor and Endurance use the same Guard in hand and on resolution', () => {
  const base = fightWith(['darkCloak']);
  const traits = { ...createCharacter().traits, vigor: 64, endurance: 64 };
  const player = { ...base.player, traits };
  const battle = { ...base, player };
  assert.ok(describeCard('darkCloak', player).includes('Guard 40'));
  assert.equal(playCard(battle, 0, -1).player.guard, 40);

  const imbued: CombatState = {
    ...withHand(battle, ['flurry']),
    heroes: battle.heroes.map(unit => ({ ...unit, hp: 100, maxHp: 100 })),
    handImbues: [[{ gift: { kind: 'effect', effect: { kind: 'guard', amount: 4 } } }]],
  };
  // Three landed hits each grant 4 × 2 + floor(30 / 3).
  assert.equal(playCard(imbued, 0, imbued.heroes[0]!.uid).player.guard, 54);
});

void test('Energy spent tracks paid cost even if playing the card immediately earns Energy back', () => {
  const base = fightWith(['darkCloak']);
  const paid = playCard({
    ...base,
    handImbues: [[{ gift: { kind: 'effect', effect: { kind: 'energy', amount: 3 } } }]],
  }, 0, -1);
  assert.ok(paid.energy >= base.energy, 'card grants its cost back');
  assert.equal(paid.energySpent, getCard('darkCloak').cost);
  assert.equal(playCard({ ...base, trainingInfiniteEnergy: true }, 0, -1).energySpent, undefined);
});

void test('Endurance sets turn energy, retention and the cap on energy gains', () => {
  const traits = { ...createCharacter().traits, endurance: 64 };
  const battle = startCombat({ hp: 60, maxHp: 60, deck: ['bloodPact'], heroIds: ['squire'], might: 1, seed: 1, traits });
  assert.equal(battle.energy, 6);
  assert.equal(battle.bonusEnergyGained, undefined, 'ordinary refill is not a bonus');
  const capped = playCard({ ...battle, energy: 14 }, 0, -1);
  assert.equal(capped.energy, 15);
  assert.equal(capped.bonusEnergyGained, 1, 'only the Energy actually gained at the cap');
  assert.equal(playCard({ ...battle, energy: 15 }, 0, -1).bonusEnergyGained, undefined);
  const finished = finishPlayerTurn(capped);
  assert.equal(finished.reserve, 7);
  assert.equal(startPlayerTurn(finished).energy, 13);
  assert.equal(startPlayerTurn(finished).bonusEnergyGained, 1, 'reserve and refill do not count');
  const base = fightWith(['bloodPact']);
  assert.equal(playCard({ ...base, energy: 4 }, 0, -1).energy, 5);
  assert.equal(playCard({ ...base, energy: 9, player: { ...base.player, legacyEnergyAccuracy: true } }, 0, -1).energy, 10);
});
void test('an Uncommon Imbue displays only its gift and Destroy', () => {
  assert.deepEqual(describeCard('lastRites'), ['Imbue: Remove', 'Destroy']);
});
void test('Reap shows its Hex formula below the damage, aimed or unaimed', () => {
  assert.equal(getCard('reap').type, 'curse');
  assert.deepEqual(describeCard('reap'), ['Damage X', '& 2x Hex']);
  const fight = traitFight('reap', {});
  const target = addStatus(fight.heroes[0]!, 'hex', 3);
  assert.deepEqual(describeCard('reap', fight.player, target), ['Damage 6', '& 2x Hex']);
});
void test('a card previews its numbers on the only hero it can hit', () => {
  const alone = fightWith(['reap']);
  assert.equal(soleTargetFor(alone, 'reap', 0)?.uid, alone.heroes[0]!.uid);
  assert.equal(soleTargetFor(squireAndArcher(['reap']), 'reap', 0), undefined);
  assert.equal(soleTargetFor(alone, 'mend'), undefined);
});
void test('Reap previews and deals Intelligence-scaled magic damage based on target Hex', () => {
  const fight = traitFight('reap', { intelligence: 64 });
  const target = addStatus(fight.heroes[0]!, 'hex', 4);
  assert.ok(describeCard('reap', fight.player, target).includes('Damage 16'));
  const beats = playCardSteps({ ...fight, heroes: [target] }, 0, target.uid);
  assert.equal(beats[0]?.heroes[0]?.hp, 484, '16 Reap damage');
  const after = beats.at(-1)!;
  assert.equal(after.heroes[0]?.hp, 484, 'Reap does not trigger a burst');
  assert.equal(after.heroes[0]?.statuses.hex, 4);
  assert.equal(startPlayerTurn(after).heroes[0]?.hp, 484, '4 Hex does not burst at the next opening');
});
void test('Scorn scales Poison and Burn while idle Hex stays put', () => {
  const trigger = (scorn: number, hex: number) => {
    const battle = traitFight('mend', { scorn });
    const hero = battle.heroes[0]!;
    const afflicted = { ...hero, statuses: { ...hero.statuses, hex, poison: 7, burn: 9, frost: 2 } };
    return endTurn({ ...battle, heroes: [afflicted] });
  };
  const ordinary = trigger(0, 6);
  const scaled = trigger(64, 6);
  const enemy = scaled.heroes[0]!;
  const expected = [7, 9].reduce((sum, n) => sum + n * 2, 0);
  assert.equal(500 - enemy.hp, expected);
  assert.deepEqual(enemy.statuses, ordinary.heroes[0]!.statuses);
  assert.equal(scaled.player.hp, ordinary.player.hp);
  assert.equal(500 - trigger(64, 4).heroes[0]!.hp, 14 + 18);
  const source = traitFight('mend', { scorn: 64 }).player;
  assert.equal(hexBurn(addStatus(createCombatant(50, 50), 'hex', 6), source).hp, 41);
});

void test('Scorn scales the Bleed bite and Shock burst separately from the melee hit, including overkill counters', () => {
  const battle = traitFight('backhand', { scorn: 64 });
  const target = battle.heroes[0]!;
  const enemy = { ...target, hp: 1, shockHits: 2, statuses: { ...target.statuses, shock: 5, bleed: 10 } };
  const steps = playCardSteps({ ...battle, heroes: [enemy] }, 0, enemy.uid);
  const burst = steps.find(step => (step.heroes[0]?.shockDamageTaken ?? 0) > 0)?.heroes[0];
  assert.ok(burst);
  assert.equal(burst.shockDamageTaken, 20);
  assert.equal(burst.damageTaken, 6 + 20);
  // A living target also bleeds once per card, independently of the triggering hit.
  const live = playCard({ ...battle, heroes: [{ ...enemy, hp: 500 }] }, 0, enemy.uid).heroes[0]!;
  assert.equal(live.bleedTaken, 10);
  assert.equal(live.shockDamageTaken, 20);
  assert.equal(500 - live.hp, 6 + 20 + 10);
  assert.equal(live.statuses.bleed, 9);
});

void test('Scorn scales only the Hex-derived part of Reap before mitigation, and never incoming status damage', () => {
  const battle = traitFight('reap', { scorn: 64, intelligence: 64 });
  const enemy = addStatus(battle.heroes[0]!, 'hex', 5);
  const target = { ...enemy, guard: 4, statuses: { ...enemy.statuses, protection: 1 } };
  const boosted = 16 * 2;
  assert.ok(describeCard('reap', battle.player, enemy).includes('Damage ' + boosted));
  assert.ok(describeCard('reap', battle.player, target).includes('Damage ' + protectedAmount(target, boosted)));
  const struck = playCard({ ...battle, heroes: [target] }, 0, target.uid).heroes[0]!;
  assert.equal(struck.hp + (struck.hexDamageTaken ?? 0), takeHit(target, boosted, 'magic').hp);
  assert.equal(struck.hexDamageTaken ?? 0, 0, 'Reap uses Hex but does not apply it or trigger growth');
  const statuses = { ...battle.player.statuses, poison: 5, burn: 7, hex: 3, shock: 4, bleed: 8 };
  const archer = { ...battle.heroes[0]!, uid: battle.nextUid, heroId: 'archer' as const, col: 1, row: 'back' as const };
  const suffer = (scorn: number) => endTurn({ ...battle, heroes: [...battle.heroes, archer], player: {
    ...battle.player, hp: 500, maxHp: 500, statuses,
    traits: { ...createCharacter().traits, scorn },
  } }).player;
  const low = suffer(0), high = suffer(64);
  assert.equal(high.hp, low.hp);
  assert.equal(high.shockDamageTaken, low.shockDamageTaken);
  assert.equal(high.bleedTaken, low.bleedTaken);
  assert.ok(high.shockDamageTaken && high.bleedTaken);
});

void test('Endurance scales the displayed and actual healing and respects missing HP', () => {
  const fight = traitFight('mend', { endurance: 64 });
  const wounded = { ...fight.player, hp: 1 };
  assert.ok(describeCard('mend', wounded).includes('Heal 10% HP'));
  assert.equal(playCard({ ...fight, player: wounded }, 0, -1).player.hp, 10);
  const nearlyFull = { ...wounded, hp: wounded.maxHp - 1 };
  assert.equal(playCard({ ...fight, player: nearlyFull }, 0, -1).player.hp, nearlyFull.maxHp);
});

void test('overflow Accuracy does not grant critical hits or double damage', () => {
  for (const id of ['spiteBolt', 'forkedBolt', 'backhand'] as const) {
    const fight = traitFight(id, { dexterity: 64 });
    const target = fight.heroes[0]!;
    const focussed = { ...fight, player: addStatus(fight.player, 'sharpshooter', 1) };
    assert.equal(aimCritChance(fight, 0, target), 0);
    assert.equal(aimCritChance(focussed, 0, target), 0);
    const base = describeCard(id, focussed.player, target).find(line => line.startsWith('Damage '))!;
    const perHit = Number(base.match(/\d+/)![0]);
    const result = playCard(focussed, 0, target.uid);
    const hits = id === 'forkedBolt' ? 2 : 1;
    assert.equal(target.hp - result.heroes[0]!.hp - (result.heroes[0]!.shockDamageTaken ?? 0), perHit * hits);
    assert.equal(result.heroes[0]!.criticalHitsTaken ?? 0, 0);
    assert.equal(result.rng, focussed.rng, 'overflow does not consume a crit roll');
  }
});

void test('old replays still record their exact per-impact critical rolls', () => {
  const base = traitFight('forkedBolt', { dexterity: 64 });
  const fight = { ...base, player: { ...base.player, legacyEnergyAccuracy: true as const } };
  const target = fight.heroes[0]!;
  let mixed = false;
  for (let rng = 1; rng < 40; rng++) {
    const start = { ...fight, rng };
    const direct = (unit: typeof target) => unit.damageTaken - (unit.shockDamageTaken ?? 0);
    let priorDamage = direct(target);
    const impacts = playCardSteps(start, 0, target.uid).flatMap(step => {
      const unit = step.heroes[0];
      if (!unit || direct(unit) <= priorDamage) return [];
      priorDamage = direct(unit);
      return [unit];
    });
    assert.equal(impacts.length, 2);
    const [first, second] = impacts;
    assert.ok(first && second);
    const firstCrit = first.criticalHitsTaken ?? 0;
    const secondCrit = (second.criticalHitsTaken ?? 0) - firstCrit;
    if (firstCrit === secondCrit) continue;
    const firstDamage = direct(first) - direct(target);
    const secondDamage = direct(second) - direct(first);
    assert.equal(firstDamage * (1 + secondCrit), secondDamage * (1 + firstCrit));
    mixed = true;
  }
  assert.ok(mixed, 'fixture should exercise a volley with a normal hit and a critical hit');
});
void test('combat history retains the latest twenty plays and records actual healing, buffs and deaths', () => {
  const battle = fightWith(['backhand']);
  const old = { ...battle, player: { ...battle.player, hp: 5 } };
  const next = { ...old, heroes: [], player: { ...old.player, hp: 8, statuses: { ...old.player.statuses, wrath: 2 } } };
  const history = recordEffects(old, next).playHistory!;
  assert.deepEqual(history.map(entry => 'event' in entry && entry.event), ['heal', 'status', 'death']);
  const kept = appendCombatHistory(undefined, ...Array.from({length: 24}, (_, turn) => ({turn, cardId: 'backhand' as const, cost: 1})));
  assert.deepEqual(kept.map(entry => entry.turn), Array.from({length: 20}, (_, index) => index + 4));
});

void test('effect events never push earlier card plays out of the history', () => {
  const plays = Array.from({length: 3}, (_, turn) => ({turn, cardId: 'backhand' as const, cost: 1}));
  const events = Array.from({length: 30}, () => ({turn: 2, event: 'status' as const, subject: 'Squire', status: 'hex' as const, detail: 'Hex +1'}));
  const history = appendCombatHistory(appendCombatHistory(undefined, ...plays), ...events);
  assert.deepEqual(history.filter(entry => 'cardId' in entry).map(entry => entry.turn), [0, 1, 2]);
});

void test('Invincible spends one stack to block a Hex burst before Guard or HP', () => {
  const unit = createCombatant(100, 100);
  const target = { ...unit, guard: 3, statuses: { ...unit.statuses, hex: 6, invincible: 2 } };
  assert.strictEqual(hexBurn({ ...target, statuses: { ...target.statuses, hex: 0 } }).statuses.invincible, 2);
  const first = hexBurn(target);
  const second = hexBurn(first);
  assert.deepEqual([first.hp, first.guard, first.statuses.hex, first.statuses.invincible], [100, 3, 6, 1]);
  assert.deepEqual([second.hp, second.guard, second.statuses.hex, second.statuses.invincible], [100, 3, 6, 0]);
  assert.equal(second.hexDamageTaken ?? 0, 0);
  assert.equal(second.invincibleBlocks, 2);
  const unshielded = hexBurn(second);
  assert.equal(unshielded.guard, 0);
  assert.ok(unshielded.hp < 100);
});

void test('Protection mitigates afflictions before they spend Guard; none spend Armor', () => {
  const unit = createCombatant(100, 100);
  const base = {
    ...unit,
    guard: 9,
    statuses: { ...unit.statuses, protection: 2, armor: 5, hex: 6, poison: 7, burn: 9, bleed: 8, shock: 5 },
  };
  const effects = [hexBurn(base), poisonTick(base), burnTick(base), bleedOnAttack(base, 8), burstShock(base)];
  assert.deepEqual(effects.map(x => 100 - x.hp), [0, 0, 0, 0, 0]);
  assert.deepEqual(effects.map(x => x.guard), [6, 5, 4, 7, 4]);
  assert.ok(effects.every(x => x.statuses.armor === 5));
  assert.equal(effects[3]!.bleedTaken, 0);
  assert.equal(effects[4]!.shockDamageTaken, 0);
  const overflow = shatterFrost({ ...base, guard: 3, statuses: { ...base.statuses, frost: 5 } });
  assert.deepEqual([overflow.hp, overflow.guard, overflow.frostShatterDamageTaken, overflow.statuses.frost], [98, 0, 2, 0]);
  assert.deepEqual(effects.map((x, i) => x.statuses[(['hex','poison','burn','bleed','shock'] as const)[i]!]), [6, 6, 4, 7, 2]);
  const source = { ...unit, traits: { ...createCharacter().traits, scorn: 64 } };
  assert.equal(100 - poisonTick({ ...base, guard: 0 }, source).hp, 7);
  assert.equal(100 - poisonTick({ ...base, guard: 0, statuses: { ...base.statuses, protection: 4 } }).hp, 1);
  assert.equal(hexBurn({ ...base, guard: 0, statuses: { ...base.statuses, hex: 4 } }).hp, 98);
});

void test('a future Protection trait can add a turn without changing Bulwark’s base duration', () => {
  const unit = createCombatant(100, 100);
  assert.equal(castCardProtection(unit).cardProtectionTurns, 2);
  const extended = castCardProtection(unit, 1);
  assert.equal(extended.cardProtectionTurns, 3);
  assert.equal(extended.cardProtectionDuration, 3);
  const once = tickStackingBuffs(extended);
  const twice = tickStackingBuffs(once);
  assert.equal(once.cardProtectionTurns, 2);
  assert.equal(twice.cardProtectionTurns, 1);
  assert.equal(twice.cardProtectionDuration, 3);
  assert.equal(twice.statuses.protection, 1);
  assert.equal(tickStackingBuffs(twice).statuses.protection, 0);
});

void test('Dispel removes a random buff before dealing 5 magic damage', () => {
  const state = fightWith(['dispel']);
  const target = { ...state.heroes[0]!, guard: 2, cardProtectionTurns: 1, statuses: { ...state.heroes[0]!.statuses, protection: 4, poison: 3 } };
  const fight = { ...state, heroes: [target] };
  assert.equal(getCard('dispel').type, 'magic');
  assert.equal(targetRuleOf('dispel'), 'any');
  assert.deepEqual(describeCard('dispel', state.player, target), ['Dispel 1', 'Damage 5']);
  const firstBeat = playCardSteps(fight, 0, target.uid)[0]?.heroes[0];
  assert.equal(firstBeat?.statuses.protection, 0);
  assert.equal(firstBeat?.dispelCasts, 1);
  assert.equal(firstBeat?.guard, 2);
  assert.equal(firstBeat?.hp, target.hp);
  const result = playCard(fight, 0, target.uid);
  const hero = result.heroes[0]!;
  assert.equal(hero.statuses.protection, 0);
  assert.equal(hero.statuses.poison, 3);
  assert.equal(hero.guard, 0);
  assert.equal(hero.hp, target.hp - 3);
  assert.equal(playCard(state, 0, target.uid).heroes[0]?.dispelCasts, 1, 'marks the cast even without a removable buff');
  assert.deepEqual(playCard(fight, 0, target.uid), result);
});

void test('Dispel N picks distinct buff slots and removes timers without triggering natural-expiry effects', () => {
  const base = createCombatant(100, 100);
  const unit = { ...base, guard: 5, cardProtectionTurns: 1, instinctTurns: 1,
    statuses: { ...base.statuses, protection: 4, instinct: 4, armor: 3, aloft: 1, enfeeble: 2 } };
  const [result, rng, removed] = dispelBuffs(unit, 2, 7, 3);
  assert.deepEqual(new Set(removed), new Set(['protection', 'instinct']));
  assert.equal(result.statuses.protection, 0);
  assert.equal(result.statuses.instinct, 0);
  assert.equal(result.cardProtectionTurns, 0);
  assert.equal(result.instinctTurns, 0);
  assert.equal(result.statuses.malaise, 0);
  assert.equal(result.statuses.armor, 3);
  assert.equal(result.statuses.aloft, 1);
  assert.equal(result.statuses.enfeeble, 2);
  assert.equal(result.guard, 5);
  assert.deepEqual(dispelBuffs(result, 2, rng, 3), [result, rng, []]);
});

void test('Archmage and High Priestess Maren can each dispel one player buff on their cast', () => {
  for (const heroId of ['archmage', 'maren'] as const) {
    const state = fightWith(['darkCloak']);
    const moveIndex = getHero(heroId).moves.findIndex(move => move.effects.some(effect => effect.kind === 'dispel'));
    assert.ok(moveIndex >= 0, heroId);
    const hero = { ...state.heroes[0]!, heroId, row: 'back' as const, moveIndex };
    assert.equal(describeHeroIntent(hero, [hero]).intents.find(intent => intent.kind === 'dispel')?.text, '1');
    const player = castCardProtection(state.player);
    const next = endTurn({ ...state, waveArrival: false, heroes: [hero], player });
    assert.equal(next.player.statuses.protection, 0, heroId);
    assert.equal(next.player.dispelCasts, 1, heroId);
    assert.equal(next.player.statuses.malaise, 0);
  }
});

/** LIGHT FEET: the skill circle that turns Backstep into a Reflex dodge. */
const LIGHT_FEET = { branch: 0, tier: 1, slot: 1 };
/** A unit with all 5 Light Feet ranks, so Reflex gives the full 25% dodge. */
const withLightFeet = <T extends object>(unit: T): T => ({ ...unit, skillPicks: Array.from({ length: 5 }, () => LIGHT_FEET) });

void test('Back Step grants Reflex only with Light Feet: 5% dodge per rank', () => {
  const base = fightWith(['retreat']);
  const lightFeet = (ranks: number) => ({ ...base, waveArrival: false,
    player: { ...base.player, skillPicks: Array.from({ length: ranks }, () => LIGHT_FEET) } });
  for (const ranks of [1, 3, 5]) {
    const fight = lightFeet(ranks);
    for (const moved of [move(fight, 'backStep'), moveFree(fight, 'backStep')]) {
      assert.equal(moved.player.statuses.reflex, 1, `rank ${ranks}`);
      assert.ok(Math.abs(dodgeChanceAgainst(moved.player) - ranks * .05) < 1e-9, `rank ${ranks}`);
    }
  }
  assert.equal(move(lightFeet(2), 'charge').player.statuses.reflex, 0, 'Charge never grants Reflex');
});

void test('Back Step moves back without granting Reflex or touching Instinct', () => {
  const base = fightWith(['retreat']);
  const fight = { ...base, waveArrival: false, player: { ...base.player, instinctTurns: 1,
    statuses: { ...base.player.statuses, instinct: 2 } } };
  for (const moved of [move(fight, 'backStep'), playCard(fight, 0, -1), moveFree(fight, 'backStep')]) {
    assert.equal(moved.player.statuses.reflex, 0);
    assert.equal(moved.player.statuses.instinct, 2);
    assert.equal(moved.player.instinctTurns, 1);
    assert.equal(moved.heroes[0]!.row, 'back');
    const twice = moveFree(moved, 'backStep');
    assert.equal(twice.heroes[0]!.row, 'horizon');
    assert.equal(moveFree(twice, 'backStep'), twice, 'a failed Back Step changes nothing');
  }
  const unit = withLightFeet(base.player);
  const reflex = addStatus(addStatus(unit, 'reflex', 1), 'reflex', 1);
  assert.equal(reflex.statuses.reflex, 1);
  assert.equal(dodgeChanceAgainst(reflex), .25);
  assert.equal(dodgeChanceAgainst(addStatus(reflex, 'instinct', 3)), 1);
  assert.equal(dodgeChanceAgainst(addStatus(unit, 'instinct', 4)), .95);
});

void test('Attacks can miss, graze for half damage, or hit for full damage', () => {
  const state = withHand(fightWith(['backhand']), ['backhand']);
  const target = state.heroes[0]!;
  const damaged = playCard(state, 0, target.uid);
  const full = target.hp - damaged.heroes[0]!.hp;
  assert.ok(full > 0);
  const outcomes = new Set<number>();
  for (let seed = 0; seed < 100; seed++) {
    const evasive = { ...target, statuses: { ...target.statuses, instinct: 3 } };
    const after = playCard({ ...state, rng: seed, heroes: [evasive] }, 0, target.uid).heroes[0]!;
    const damage = target.hp - after.hp;
    if (after.grazesTaken) assert.equal(damage, Math.round(full * .50));
    outcomes.add(damage);
  }
  assert.deepEqual(outcomes, new Set([0, Math.round(full * .50), full]));

  const flying = griffonAloft();
  const counts = { miss: 0, graze: 0, full: 0 };
  for (let seed = 0; seed < 100; seed++) {
    const player = withLightFeet({ ...flying.player, statuses: { ...flying.player.statuses, instinct: 4, reflex: 1 } });
    const after = endTurnSteps({ ...flying, rng: seed, player }).find(step => step.move?.name === 'Heavenly Dive')!.state.player;
    if (after.grazesTaken) {
      assert.equal(player.hp - after.hp, 17);
      counts.graze++;
    } else if (player.hp === after.hp) counts.miss++;
    else counts.full++;
  }
  assert.ok(counts.miss > 0 && counts.graze > 0);
  assert.equal(counts.full, 0, 'Even 100% dodge can be grazed, but cannot be fully hit');
});

void test('enemy hit chance previews dodge, but Homing skips dodge', () => {
  const fight = fightWith(['backhand']);
  const actor = fight.heroes[0];
  assert.ok(actor);
  const distant = { ...actor, row: 'horizon' as const };
  const attack = { kind: 'attack', type: 'range', amount: 3, hits: 2 } as const;
  const reflex = addStatus(withLightFeet(fight.player), 'reflex', 1);
  assert.equal(heroAttackHitChance(distant, attack, fight.player), 1);
  assert.equal(heroAttackHitChance(distant, attack, reflex), .75);
  assert.equal(heroAttackHitChance(distant, { ...attack, isHoming: true }, reflex), 1);
  assert.equal(heroAttackHitChance({ ...actor, row: 'back' }, attack, fight.player), 1);
});

void test('enemy Longrange from the Backline adds 50% Accuracy against dodge', () => {
  const fight = fightWith(['backhand']);
  const actor = fight.heroes[0];
  assert.ok(actor);
  const attack = { kind: 'attack', type: 'range', amount: 3, hits: 1, longshot: true } as const;
  const reflex = addStatus(withLightFeet(fight.player), 'reflex', 1);
  assert.equal(heroAttackHitChance({ ...actor, row: 'horizon' }, attack, reflex), 1);
  assert.equal(heroAttackHitChance({ ...actor, row: 'back' }, attack, reflex), .75);
});

void test('bonus Accuracy directly subtracts dodge without a global 95 percent cap', () => {
  const target = addStatus(withLightFeet(createCombatant(100, 100)), 'reflex', 1);
  assert.equal(dodgeChanceAgainst(target, .10), .15);
  assert.equal(dodgeChanceAgainst(target, .25), 0);
  assert.equal(dodgeChanceAgainst(target, .50), 0);
  const combined = addStatus(target, 'instinct', 4);
  assert.equal(dodgeChanceAgainst(combined, 0), 1);
  assert.ok(Math.abs(dodgeChanceAgainst(combined, .30) - .90) < 1e-9);
  const state = fightWith(['arcaneBolt']);
  const foe = withLightFeet({ ...state.heroes[0]!, statuses: { ...state.heroes[0]!.statuses, reflex: 1 } });
  assert.equal(aimHitChance(state, 0, foe), .75);
  assert.equal(aimHitChance({ ...state, player: addStatus(state.player, 'sharpshooter', 1) }, 0, foe), 1);
});

void test('attack-reducing auto-target prioritizes announced multi-hit damage, not HP or single-hit size', () => {
  const base = startCombat({ hp: 60, maxHp: 60, deck: ['sap'],
    heroIds: ['holt', 'lysa', 'bard'], might: 1, seed: 7 });
  const holt = { ...base.heroes.find(unit => unit.heroId === 'holt')!, row: 'front' as const, moveIndex: 1, hp: 6 };
  const lysa = { ...base.heroes.find(unit => unit.heroId === 'lysa')!, row: 'back' as const, moveIndex: 0, hp: 30 };
  const bard = { ...base.heroes.find(unit => unit.heroId === 'bard')!, hp: 1 };
  const state = { ...base, heroes: [holt, lysa, bard] };
  for (const card of ['sap', 'sapStrength', 'sneer', 'frostBolt'] as const) {
    const hand = withHand(state, [card]);
    assert.deepEqual(autoTargets(hand, 0), [lysa.uid], card);
    assert.deepEqual(autoTargets(hand, 0, [holt.uid]), [holt.uid], 'an explicit target stays selected');
  }
  const debuffedLysa = { ...lysa, statuses: { ...lysa.statuses, enfeeble: 4 } };
  assert.deepEqual(autoTargets(withHand({ ...state, heroes: [holt, debuffedLysa, bard] }, ['sap']), 0), [holt.uid]);
  assert.deepEqual(autoTargets(withHand(state, ['backhand']), 0), [holt.uid], 'ordinary attacks keep their original ranking');
});

void test('Enemy Unravel lowers one random buff or affliction without stripping the whole effect', () => {
  const base = createCombatant(40, 40);
  const buff = { ...base, cardProtectionTurns: 1, statuses: { ...base.statuses, protection: 4 } };
  const [weakened, , which] = disruptStatus(buff, 1, 7);
  assert.equal(which, 'protection');
  assert.equal(weakened.statuses.protection, 3);
  assert.equal(weakened.cardProtectionTurns, 1);
  assert.equal(weakened.statuses.malaise, 0);
  const shocked = { ...base, guard: 6, shockHits: 2, statuses: { ...base.statuses, shock: 3, armor: 4, aloft: 1 } };
  const [lowered, rng] = disruptStatus(shocked, 1, 7, 4);
  assert.equal(lowered.statuses.shock, 2);
  assert.equal(lowered.shockHits, 2);
  const [cleared] = disruptStatus(lowered, 2, rng, 4);
  assert.equal(cleared.statuses.shock, 0);
  assert.equal(cleared.shockHits, 0);
  assert.equal(cleared.guard, 6);
  assert.equal(cleared.statuses.armor, 4);
  assert.equal(cleared.statuses.aloft, 1);
  assert.equal(describeCardEffect({ kind: 'disrupt', amount: 1, target: 'one' }, getCard('dispel')), 'Disrupt 1');
});

void test('only curses may target the portrait; even area curses affect just the player', () => {
  const initial = fightWith(['backhand']);
  const stored = { ...initial, heroes: initial.heroes.map(hero => ({ ...hero, row: 'back' as const })) };
  assert.equal(canPlayCard(stored, 0), false);
  assert.equal(canPlayCardOnSelf(stored, 0), false);
  assert.equal(playCard(stored, 0, SELF_TARGET_UID), stored);
  const curse = withHand(stored, ['sap']);
  assert.equal(canPlayCardOnSelf(curse, 0), true);
  const cursed = playCard(curse, 0, SELF_TARGET_UID);
  assert.equal(cursed.player.statuses.enfeeble, 3);
  assert.equal(cursed.player.statuses.hex, 0);
  assert.deepEqual(cursed.heroes, stored.heroes);
  const plague = { ...withHand(initial, ['plague']), energy: 4 };
  const afflicted = playCard(plague, 0, SELF_TARGET_UID);
  assert.equal(afflicted.player.statuses.hex, 4);
  assert.deepEqual(afflicted.heroes, plague.heroes);
  const lowEnergy = { ...plague, energy: 1 };
  assert.equal(playCard(lowEnergy, 0, SELF_TARGET_UID), lowEnergy);
});

void test('manual targeting rejects other card types and mixed targets without changing native buffs or healing', () => {
  const initial = fightWith(['mourningCurse']);
  const uid = initial.heroes[0]!.uid;
  for (const cardId of ['cleave', 'mend', 'bulwark'] as const) {
    const state = withHand(initial, [cardId]);
    assert.equal(canPlayCardOnSelf(state, 0), false);
    assert.equal(playCard(state, 0, SELF_TARGET_UID), state);
  }
  const buffs = withHand(initial, ['bulwark']);
  assert.equal(playCard(buffs, 0, uid).player.statuses.protection, 1);
  const hurt = withHand({ ...initial, player: { ...initial.player, hp: 10 } }, ['mend']);
  assert.equal(playCard(hurt, 0, uid).player.hp, 16);
  assert.equal(playCard(initial, 0, SELF_TARGET_UID, [uid]), initial);
  assert.equal(playCard(initial, 0, uid, [SELF_TARGET_UID]), initial);
});

void test('Mass Disrupt costs two energy and applies Disrupt 5 separately to every enemy', () => {
  const initial = startCombat({ hp: 60, maxHp: 60, deck: ['massDisrupt'],
    heroIds: ['squire', 'archer'], might: 1, seed: 7 });
  const first = initial.heroes[0]!, second = initial.heroes[1]!;
  const state = { ...initial, heroes: [
    { ...first, statuses: { ...first.statuses, wrath: 8 } },
    { ...second, statuses: { ...second.statuses, poison: 6 } },
  ] };
  assert.equal(getCard('massDisrupt').type, 'curse');
  assert.equal(targetRuleOf('massDisrupt'), 'none');
  assert.deepEqual(describeCard('massDisrupt'), ['Disrupt 5', 'ALL units']);
  const played = playCard(state, 0, first.uid);
  assert.equal(played.energy, state.energy - 2);
  assert.equal(played.heroes[0]!.disruptedOutput, 5);
  assert.equal(played.heroes[1]!.disruptedOutput, 5);
  assert.deepEqual(played.heroes.map(unit => unit.disruptCasts), [1, 1]);
  assert.deepEqual(played.heroes.map(unit => unit.statuses), state.heroes.map(unit => unit.statuses));
  assert.equal(played.heroes[0]!.hp, first.hp);
  assert.equal(played.heroes[1]!.hp, second.hp);
});

void test('Mass Disrupt reduces attack damage and hits, triggers Hex, and leaves other statuses alone', () => {
  const base = startCombat({ hp: 60, maxHp: 60, deck: ['massDisrupt'],
    heroIds: ['archer'], might: 3, seed: 7 });
  const enemy = { ...base.heroes[0]!, row: 'back' as const, moveIndex: 0,
    statuses: { ...base.heroes[0]!.statuses, hex: 5, burn: 4, poison: 6, wrath: 2, armor: 7 } };
  const state = { ...base, waveArrival: false, heroes: [enemy] };
  const normal = plannedHeroMove(enemy, [enemy])?.move.effects.find(effect => effect.kind === 'attack');
  assert.ok(normal && normal.hits > 1);
  const played = playCard(state, 0, enemy.uid);
  const affected = played.heroes[0]!;
  assert.deepEqual(affected.statuses, enemy.statuses);
  assert.equal(affected.hexDamageTaken, 5);
  const attack = plannedHeroMove(affected, [affected])?.move.effects.find(effect => effect.kind === 'attack');
  assert.deepEqual(attack, normal);
  const undisrupted = describeHeroIntent({ ...affected, disruptedOutput: 0 }, played.heroes).intents.find(intent => intent.kind === 'range');
  const perHit = Number(undisrupted?.text.split('×')[0]) - 5;
  assert.ok(perHit > 0);
  // Disrupt 5 also removes 5 hits from a multi-hit attack (never below one hit).
  const hits = Math.max(1, normal.hits - 5);
  const intent = describeHeroIntent(affected, played.heroes).intents.find(intent => intent.kind === 'range');
  assert.equal(intent?.text, hits > 1 ? perHit + '×' + hits : String(perHit));
  assert.equal(intent?.disrupted, true);
  const round = endTurn(played);
  assert.equal(round.player.hp, played.player.hp - perHit * hits);
  assert.equal(round.heroes[0]?.disruptedOutput ?? 0, 0);
});

void test('Mass Disrupt hides a zero Poisoned Dart rider without changing damage resolution', () => {
  const base = startCombat({ hp: 60, maxHp: 60, deck: ['massDisrupt'], heroIds: ['rogue'], might: 1, seed: 7 });
  const rogue = { ...base.heroes[0]!, row: 'back' as const, moveIndex: 0 };
  const fight = { ...base, waveArrival: false, heroes: [rogue] };
  const before = describeHeroIntent(rogue, fight.heroes).intents;
  assert.equal(before.find(intent => intent.kind === 'poison')?.text, '2');
  assert.ok(endTurn(fight).player.statuses.poison > 0);
  const played = playCard(fight, 0, -1);
  const after = describeHeroIntent(played.heroes[0]!, played.heroes).intents;
  assert.equal(after.find(intent => intent.kind === 'range')?.disrupted, true);
  assert.equal(after.some(intent => intent.kind === 'poison'), false);
  const round = endTurn(played);
  assert.equal(round.player.hp, played.player.hp);
  assert.equal(round.player.statuses.poison, 0);
  assert.equal(round.heroes[0]?.disruptedOutput ?? 0, 0);
});

void test('Disrupt reduces the announced ally Guard and cancels Protection for that turn', () => {
  const base = startCombat({ hp: 60, maxHp: 60, deck: ['massDisrupt'], heroIds: ['angelMage'], might: 1.6, seed: 7 });
  const mage = { ...base.heroes[0]!, row: 'back' as const,
    moveIndex: getHero('angelMage').moves.findIndex(move => move.name === 'Borrowed Time') };
  const played = playCard({ ...base, waveArrival: false, heroes: [mage] }, 0, -1);
  const intents = describeHeroIntent(played.heroes[0]!, played.heroes).intents;
  assert.ok(intents.some(intent => intent.kind === 'guard' && intent.disrupted && intent.text === 'ALL 3'));
  assert.ok(intents.some(intent => intent.kind === 'protect' && intent.disrupted && intent.text === 'ALL 0'));
  const stepped = endTurnSteps(played).find(step => step.move?.name === 'Borrowed Time');
  assert.ok(stepped);
  assert.equal(stepped.state.heroes[0]?.guard, 3);
  assert.equal(stepped.state.heroes[0]?.statuses.protection, 0);
});

void test('Disrupt reduces both healing intent and actual healing, with a floor of zero', () => {
  const base = startCombat({ hp: 60, maxHp: 60, deck: ['massDisrupt'], heroIds: ['angelMage'], might: 1, seed: 7 });
  const enemy = base.heroes[0]!;
  const mage = { ...enemy, row: 'back' as const, hp: enemy.maxHp - 15,
    moveIndex: getHero('angelMage').moves.findIndex(move => move.name === 'Reverse Time') };
  const state = { ...base, waveArrival: false, heroes: [mage] };
  const played = playCard(state, 0, -1);
  for (const amount of [5, 10, 15]) {
    const healer = { ...played.heroes[0]!, disruptedOutput: amount };
    const heroes = [healer];
    const expected = Math.max(0, 10 - amount);
    const intent = describeHeroIntent(healer, heroes).intents.find(item => item.kind === 'heal');
    assert.equal(intent?.text, String(expected));
    assert.equal(intent?.disrupted, true);
    const step = endTurnSteps({ ...played, heroes }).find(item => item.move?.name === 'Reverse Time');
    assert.equal(step?.state.heroes[0]?.hp, mage.hp + expected);
  }
});

void test('combat history records each unit’s dodge count delta, including a unit fallen on a later hit', () => {
  const state = fightWith(['backhand']);
  const old = { ...state, player: { ...state.player, dodgedHits: 1, missedShots: 1 } };
  const enemy = old.heroes[0]!;
  const next = { ...old, player: { ...old.player, dodgedHits: 3, missedShots: 4 },
    heroes: [], fallen: [{ ...enemy, hp: 0, dodgedHits: 1 }] };
  const history = recordEffects(old, next).playHistory!;
  assert.deepEqual(history, [
    { event: 'dodge', turn: old.turn, subject: 'Villain', detail: 'Dodged ×2' },
    { event: 'dodge', turn: old.turn, subject: 'Squire', detail: 'Dodged' },
    { event: 'death', turn: old.turn, subject: 'Squire', detail: 'Defeated' },
  ]);
  assert.equal(recordEffects(next, next).playHistory, next.playHistory);
});

// --- SHOCK CHAIN ---
/** Squire and Archer are both primed before the card is played. */
const chainReady = (): CombatState => {
  const start = squireAndArcher(['backhand']);
  const [squire, archer] = start.heroes;
  const charge = { row: 'front' as const, hp: 80, maxHp: 80, guard: 0 };
  return {
    ...start,
    energy: 3,
    heroes: [
      { ...squire!, ...charge, shockHits: 2, statuses: { ...squire!.statuses, shock: 5 } },
      { ...archer!, ...charge, statuses: { ...archer!.statuses, shock: 4 } },
    ],
  };
};

void test('one Shock going off sets off every other Shock on the field', () => {
  const state = chainReady();
  const [squire, archer] = state.heroes;
  const after = playCard(state, 0, squire!.uid);
  const archerAfter = after.heroes.find((unit) => unit.uid === archer!.uid)!;
  assert.equal(archerAfter.statuses.shock, 2);
  assert.equal(archerAfter.shockBursts, 1);
  // Never hit by the card: all it lost is its own burst (4 x 2).
  assert.equal(archerAfter.hp, 80 - 4 * SHOCK_BURST_FACTOR);
});

void test('the chained Shock goes off on its own beat, after the burst that set it off', () => {
  const state = chainReady();
  const [squire, archer] = state.heroes;
  const beats = playCardSteps(state, 0, squire!.uid).slice(0, -1);
  const burstsOf = (beat: CombatState, uid: number) =>
    beat.heroes.find((unit) => unit.uid === uid)!.shockBursts ?? 0;
  const first = beats.findIndex((beat) => burstsOf(beat, squire!.uid) === 1);
  const chained = beats.findIndex((beat) => burstsOf(beat, archer!.uid) === 1);
  assert.ok(first >= 0 && chained === first + 1);
});

void test('a Shock chain leaves heroes with no Shock alone', () => {
  const state = chainReady();
  const [squire, archer] = state.heroes;
  const calm = { ...state, heroes: [squire!, { ...archer!, statuses: { ...archer!.statuses, shock: 0 } }] };
  const after = playCard(calm, 0, squire!.uid);
  assert.equal(after.heroes.find((unit) => unit.uid === archer!.uid)!.hp, 80);
});

void test('Knockback shatters Frost for one damage per stack per Knockback, even when the target stays put', () => {
  const fight = knockbackFight('repulse');
  const target = fight.heroes[0]!;
  const frosted = addStatus(target, 'frost', 9);
  const plain = playCard(fight, 0, target.uid).heroes[0]!;
  const after = playCard({ ...fight, heroes: [frosted] }, 0, target.uid).heroes[0]!;
  assert.equal(after.row, 'back');
  assert.equal(after.hp, plain.hp - 9);
  assert.equal(after.statuses.frost, 0);
  const anchored = { ...frosted, heroId: 'ballista' as const };
  const blocked = playCard({ ...fight, heroes: [anchored] }, 0, target.uid).heroes[0]!;
  assert.equal(blocked.row, 'front');
  assert.equal(blocked.statuses.frost, 0);
  assert.equal(blocked.frostShatterDamageTaken, 9);
  const strongPush = knockbackFight('forcePush');
  const anchoredTarget = { ...addStatus(strongPush.heroes[0]!, 'frost', 9), heroId: 'ballista' as const };
  const strongAfter = playCard({ ...strongPush, heroes: [anchoredTarget] }, 0, anchoredTarget.uid).heroes[0]!;
  assert.equal(strongAfter.row, 'front');
  assert.equal(strongAfter.frostShatterDamageTaken, 18);
  assert.equal(strongAfter.statuses.frost, 0);
  const pull = knockbackFight('forcePull', 'horizon');
  assert.equal(playCard({ ...pull, heroes: [addStatus(pull.heroes[0]!, 'frost', 9)] }, 0, pull.heroes[0]!.uid).heroes[0]?.statuses.frost, 8, 'pull thaws one stack as a player action but does not shatter Frost');
});

void test('Fire magic attacks use standalone Burn without a direct damage effect', () => {
  for (const [id, amount] of [['hexfire', 4], ['chaosBolt', 4], ['cataclysm', 15]] as const) {
    const card = getCard(id);
    assert.ok(!card.effects.some(effect => effect.kind === 'damage'), id);
    assert.ok(card.effects.some(effect => effect.kind === 'burn' && effect.amount === amount), id);
  }
});

void test('Fire arrows deal a direct hit and then apply Burn', () => {
  for (const [id, damage, burn] of [['emberArrow', 2, 2]] as const) {
    const battle = withHand(fightWith([]), [id]);
    const target = { ...battle.heroes[0]!, hp: 100, maxHp: 100 };
    const after = playCard({ ...battle, energy: 10, heroes: [target] }, 0, target.uid).heroes[0]!;
    assert.equal(after.damageTaken - target.damageTaken, damage + burn);
    assert.equal(after.statuses.burn, burn);
  }
  assert.equal(getCard('sunspike').pierceCount, 5);
});

void test('Ember Parry grants Guard and Retaliate 3 with the Burn modifier, not Cleanse', () => {
  assert.deepEqual(describeCard('emberParry'), ['Guard 12', 'Retaliate 3', '& Burn']);
  const start = withHand(fightWith([]), ['emberParry']);
  const cast = playCard({ ...start, player: addStatus(start.player, 'poison', 1) }, 0, -1);
  assert.equal(cast.player.guard, 12);
  assert.equal(cast.player.statuses.retaliate, 3);
  assert.equal(start.energy - cast.energy, 2);
  assert.deepEqual(cast.player.retaliateModifiers, [{ affliction: 'burn', amount: 3, turnsLeft: 2 }]);
  assert.equal(cast.player.statuses.poison, 1, 'Cleanse was removed');
  const uid = cast.heroes[0]!.uid;
  const attack = endTurnSteps(cast).find(step =>
    step.actorUid === uid && (step.state.heroes.find(unit => unit.uid === uid)?.burnDamageTaken ?? 0) > 0);
  assert.ok(attack);
  assert.equal(attack.state.player.hp, cast.player.hp, 'Guard absorbed the landed hit');
  assert.ok(attack.state.player.guard < cast.player.guard);
  const attacker = attack.state.heroes.find(unit => unit.uid === uid)!;
  assert.equal(attacker.burnDamageTaken, 3);
  assert.equal(attacker.statuses.burn, 3);
  const mixed = { ...cast, player: addStatus(cast.player, 'retaliate', 4) };
  const second = startPlayerTurn(mixed);
  assert.equal(second.player.statuses.retaliate, 7);
  assert.equal(startPlayerTurn(second).player.statuses.retaliate, 4);
  assert.deepEqual(startPlayerTurn(second).player.retaliateModifiers, []);
});

void test('Shock counts three applications, ignores zero damage, and clears its progress each turn', () => {
  const base = fightWith(['backhand']);
  const target = { ...base.heroes[0]!, hp: 500, maxHp: 500 };
  const one = addStatus(target, 'shock', 5);
  assert.equal(one.shockHits, 1);
  assert.equal(takeHit(one, 0, 'magic').shockHits, 1);
  const two = addStatus(one, 'shock', 4);
  assert.equal(two.shockHits, 2);
  const cleared = startPlayerTurn({ ...base, heroes: [two] }).heroes[0]!;
  assert.equal(cleared.shockHits, 0);
  assert.equal(cleared.statuses.shock, 9);
  const burst = addStatus(two, 'shock', 3);
  assert.equal(burst.shockHits, 0);
  assert.equal(burst.shockBursts, 1);
  assert.equal(burst.statuses.shock, 6);
  assert.equal(burst.shockDamageTaken, 12 * SHOCK_BURST_FACTOR);
});

void test('play history credits a card with the damage it dealt', () => {
  const battle = { ...fightWith(['cruelSlash']), energy: 10 };
  const target = battle.heroes[0]!;
  const after = playCard(battle, 0, target.uid);
  const struck = after.heroes.find(unit => unit.uid === target.uid) ?? after.fallen.find(unit => unit.uid === target.uid)!;
  const record = after.playHistory?.find(entry => 'cardId' in entry);
  assert.ok(record && 'cardId' in record);
  assert.ok(struck.damageTaken > target.damageTaken);
  assert.equal(record.damage, struck.damageTaken - target.damageTaken + Math.max(0, target.guard - struck.guard));
});

void test('Charge closes on an Aloft Rio and reduces Heavenly Dive without granting Melee reach', () => {
  const old = griffonAloft();
  const rio = { ...griffonOf(old), rioChargeApproach: true as const, rioHorizonDive: true as const };
  const ready = { ...old, heroes: [rio], energy: 10, hand: ['backhand' as const] };
  const dive = (state: CombatState) => Number(describeHeroIntent(griffonOf(state), state.heroes, 0, state.player).intents[0]?.text);
  assert.equal(dive(ready), 85);
  for (const approach of [move, moveFree]) {
    const near = approach(ready, 'charge');
    assert.equal(griffonOf(near).statuses.aloft, 3);
    assert.equal(griffonOf(near).row, rio.row);
    assert.equal(near.travelRows, (ready.travelRows ?? 0) + 1);
    assert.equal(dive(near), 68);
    assert.equal(canPlayCard(near, 0), false);
    const close = approach(near, 'charge');
    assert.equal(dive(close), 51);
    assert.equal(close.player.hp - endTurn(close).player.hp, 51);
    assert.equal(canMove(close, 'charge'), false, 'stop at Distance 1');
    assert.equal(dive(moveFree(close, 'backStep')), 68);
  }
  assert.equal(canMove({ ...ready, player: { ...ready.player, statuses: { ...ready.player.statuses, pin: 1 } } }, 'charge'), false);
});
