// --- SKILL PROGRESSION ---
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCharacter,
  healingAmount,
  restoreCharacter,
  traitNodeArms,
} from './character.ts';
import {
  aimCritChance,
  aimHitChance,
  cardHitOn,
  endTurn,
  playCard,
  SELF_TARGET_UID,
  startCombat,
  targetsFor,
} from './combat.ts';
import { describeCard } from './describe.ts';
import { fieldObjectDamage, trapPayload } from './fieldObjects.ts';
import { getCard } from './cards.ts';
import { isCurseStatus } from './rules.ts';
import {
  addStatus,
  attackDamage,
  createCombatant,
  afflictionAmount,
  afflictionDamage,
  scornBonus,
  enfeeble,
  damageFactorOf,
  incomingAfflictionDamage,
  hexBurst,
  hexBurnAmount,
  takeHit,
} from './combatant.ts';
import { move, movementCost, moveFree } from './movement.ts';
import {
  planSkillPath,
  skillPurchases,
  buySkill,
  skillPointsLeft,
  movementDiscountOf,
  reflexDodgeOf,
  bonusUsesOf,
  empoweredStacks,
  handSizeBonusOf,
  volleyHitsOf,
  arcaneFocusPercentOf,
  cardChanceBonusOf,
  edgeDamageBonusOf,
  chargeGuardOf,
  lineTwoRangeBonusOf,
  movementGuardOf,
  skillEffectOf,
} from './skills.ts';

void test('a path entry circle costs 3 skill points', () => {
  const entry = { branch: 4, tier: 0, slot: 0 };
  const low = createCharacter();
  assert.equal(buySkill(low, entry), low, 'level 1 cannot afford it');
  const c = buySkill({ ...low, level: 3 }, entry);
  assert.equal(skillPointsLeft(c), 0);
  assert.equal(buySkill(c, { branch: 1, tier: 0, slot: 0 }), c);
  assert.equal(skillPointsLeft({ ...c, level: 4 }), 1);
});

void test('buying or refunding an entry circle names its skill point cost', () => {
  const entry = { branch: 1, tier: 0, slot: 0 };
  const ready = { ...createCharacter(), level: 3 };
  assert.equal(skillPurchases(ready, entry).message, 'Spend 3 skill points');
  assert.equal(planSkillPath(ready, entry).message, 'Spend 3 skill points');
  const short = { ...createCharacter(), level: 2 };
  assert.equal(skillPurchases(short, entry).steps.length, 0, 'two points cannot buy it');
  const owned = buySkill(ready, entry);
  assert.equal(planSkillPath(owned, entry).message, 'Refund 3 skill points');
});

void test('Endurance (Movement entry) grants a 1-energy streak discount', () => {
  assert.equal(movementDiscountOf([]), 0);
  assert.equal(movementDiscountOf([{ branch: 0, tier: 0, slot: 0 }]), 1);
  assert.equal(
    skillEffectOf({ branch: 0, tier: 0, slot: 0 })?.name,
    'Endurance'
  );
});

void test('one click buys the missing route or refunds its dependants atomically', () => {
  const c = { ...createCharacter(), level: 20 };
  const left = { branch: 1, tier: 2, slot: 0 };
  assert.equal(
    planSkillPath({ ...c, level: 1 }, left).character.skillPicks,
    undefined
  );
  const first = planSkillPath(c, left).character;
  assert.equal(first.skillPicks?.length, 3);
  const both = planSkillPath(first, { ...left, slot: 1 }).character;
  assert.equal(both.skillPicks?.length, 5);
  const refunded = planSkillPath(both, { ...left, tier: 1 }).character;
  assert.deepEqual(
    refunded.skillPicks,
    both.skillPicks?.filter((p) => p.tier === 0 || p.slot === 1)
  );
  assert.deepEqual(restoreCharacter(refunded).skillPicks, refunded.skillPicks);
  assert.equal(
    planSkillPath(refunded, { ...left, tier: 3 }).character.skillPicks?.length,
    11
  );
});

void test('each path ends at two gated endpoints (both can be taken) and restores only surviving circles', () => {
  for (const slot of [0, 1]) {
    const start = { ...createCharacter(), level: 70 };
    const target = { branch: 2, tier: 3, slot };
    assert.equal(buySkill(start, target), start);
    const end = planSkillPath(start, target).character;
    assert.equal(skillPointsLeft(end), 57);
    // Both capstones can be taken: the other one is still buyable.
    assert.notEqual(
      planSkillPath(end, { ...target, slot: 1 - slot }).character,
      end
    );
    const legacy = {
      ...end,
      skillPicks: [
        ...end.skillPicks!,
        { branch: 2, tier: 4, slot: 1 },
        { branch: 2, tier: 6, slot, option: 1 },
      ],
    };
    assert.deepEqual(restoreCharacter(legacy).skillPicks, end.skillPicks);
  }
});

void test('Charge and Back Step cost 1, and Endurance knocks one off the base cost', () => {
  const setup = {
    hp: 50,
    maxHp: 50,
    deck: ['backhand' as const],
    heroIds: ['squire' as const],
    might: 1,
    seed: 3,
  };
  const plain = startCombat(setup);
  const enduring = startCombat({
    ...setup,
    skillPicks: [{ branch: 0, tier: 0, slot: 0 }],
  });
  const legacyPlain = startCombat({ ...setup, legacyFreeMoves: true });
  const legacyEnduring = startCombat({ ...setup, legacyFreeMoves: true, skillPicks: [{ branch: 0, tier: 0, slot: 0 }] });
  for (const button of ['backStep', 'charge'] as const) {
    assert.equal(movementCost(plain, button), 1);
    assert.equal(movementCost(enduring, button), 0);
    for (const streak of [1, 2, 3]) {
      const lastMovement = { move: button, streak, turn: plain.turn };
      assert.equal(movementCost({ ...plain, lastMovement }, button), streak + 1);
      assert.equal(movementCost({ ...enduring, lastMovement }, button), streak);
      assert.equal(movementCost({ ...enduring, lastMovement, turn: enduring.turn + 2 }, button), 0);
      // Runs issued before paid moves: free first move, Endurance trims the streak.
      assert.equal(movementCost({ ...legacyPlain, lastMovement }, button), streak);
      assert.equal(movementCost({ ...legacyEnduring, lastMovement }, button), streak - 1);
    }
    assert.equal(movementCost(legacyPlain, button), 0);
    assert.equal(movementCost({ ...enduring, movementFatigue: 2 }, button), 2);
  }
});

void test('Invincible turns the next hit to 0, one stack per hit', () => {
  const unit = createCombatant(30, 30);
  const shielded = { ...unit, statuses: { ...unit.statuses, invincible: 2 } };
  const first = takeHit(shielded, 9, 'melee');
  assert.equal(first.hp, 30);
  assert.equal(first.statuses.invincible, 1);
  const second = takeHit(first, 9, 'magic', true);
  assert.equal(second.hp, 30, 'even Piercing');
  assert.equal(takeHit(second, 9, 'melee').hp, 21, 'then hits land');
});

void test('Invincibility Frames: each Back Step adds Invincible 1; Battle Rush gives energy on a kill', () => {
  const setup = {
    hp: 50,
    maxHp: 50,
    deck: ['backhand' as const],
    heroIds: ['squire' as const],
    might: 1,
    seed: 3,
  };
  const iFrames = { branch: 0, tier: 3, slot: 1 };
  const stepped = (picks: { branch: number; tier: number; slot: number }[], status: 'parry' | 'invincible' = 'parry', legacyDodgeRoll = false) => {
    const state = startCombat({ ...setup, skillPicks: picks, legacyDodgeRoll });
    const front = {
      ...state,
      energy: 9,
      heroes: state.heroes.map((u) => ({ ...u, row: 'front' as const })),
    };
    return move(front, 'backStep').player.statuses[status] ?? 0;
  };
  // DODGE ROLL: Parry from v164; older runs keep Invincible.
  assert.equal(stepped([iFrames]), 1);
  assert.equal(stepped([iFrames], 'invincible'), 0);
  assert.equal(stepped([iFrames], 'invincible', true), 1);
  assert.equal(stepped([iFrames], 'parry', true), 0);
  assert.equal(stepped([]), 0);
  const rage = { branch: 0, tier: 3, slot: 0 };
  const fight = (
    picks: { branch: number; tier: number; slot: number }[],
    momentum = 1
  ) => {
    const state = startCombat({ ...setup, skillPicks: picks });
    const weak = {
      ...state,
      player: {
        ...state.player,
        statuses: { ...state.player.statuses, momentum },
      },
      energy: 5,
      heroes: state.heroes.map((u) => ({
        ...u,
        row: 'front' as const,
        hp: 1,
        guard: 0,
      })),
    };
    return playCard(weak, 0, weak.heroes[0]!.uid).energy;
  };
  assert.equal(fight([rage]), fight([]) + 1);
  assert.equal(fight([rage], 0), fight([], 0), 'no Momentum: no energy');
});

void test('Bull Rush: each rank adds 5% to the Momentum bonus', () => {
  const unit = createCombatant(30, 30);
  const charged = { ...unit, statuses: { ...unit.statuses, momentum: 1 } };
  const rank = { branch: 0, tier: 1, slot: 0 };
  assert.equal(attackDamage(100, charged, 'melee'), 150);
  const maxed = { ...charged, skillPicks: [rank, rank, rank, rank, rank] };
  assert.equal(attackDamage(100, maxed, 'melee'), 175);
  // Rampage doubles the whole bonus: +75% becomes +150%.
  assert.equal(attackDamage(100, maxed, 'melee', true), 250);
});

void test('Light Feet: Reflex dodge comes only from its ranks, 5% each', () => {
  const rank = { branch: 0, tier: 1, slot: 1 };
  assert.equal(reflexDodgeOf({}), 0);
  assert.equal(reflexDodgeOf({ skillPicks: [rank] }), 0.05);
  assert.equal(
    reflexDodgeOf({ skillPicks: [rank, rank, rank, rank, rank] }),
    0.25
  );
});

void test('Shield Rush and Skirmisher scale per rank', () => {
  const rush = { branch: 0, tier: 2, slot: 0 };
  const skirm = { branch: 0, tier: 2, slot: 1 };
  assert.equal(chargeGuardOf([rush, rush, rush]), 3);
  assert.ok(
    Math.abs(lineTwoRangeBonusOf([skirm, skirm, skirm, skirm, skirm]) - 0.25) <
      1e-9
  );
  assert.equal(lineTwoRangeBonusOf([]), 0);
});

void test('Defensive Maneuvers grants Guard per rank on button and card movement, not stalled moves', () => {
  const pick = { branch: 0, tier: 2, slot: 1 };
  const skillPicks = Array.from({ length: 5 }, () => pick);
  const make = (defensiveManeuvers: boolean) => {
    const combat = startCombat({ hp: 60, maxHp: 60, deck: [], heroIds: ['squire'], might: 1, seed: 6, defensiveManeuvers, skillPicks });
    return { ...combat, energy: 10, heroes: combat.heroes.map(hero => ({ ...hero, row: 'front' as const })) };
  };
  const state = make(true);
  const back = move(state, 'backStep');
  assert.equal(back.player.guard, 5);
  const advance = move(back, 'charge');
  assert.equal(advance.player.guard, 10);
  assert.equal(moveFree(advance, 'charge'), advance);
  const played = playCard({ ...state, hand: ['duststep'] }, 0, 0);
  assert.equal(played.player.guard, 9); // Backstep's 5 plus the card's Guard 4.
  assert.equal(move(make(false), 'backStep').player.guard, 0);
  assert.equal(movementGuardOf([pick]), 1);
  assert.equal(movementGuardOf([...skillPicks, pick]), 5);
  assert.equal(skillEffectOf(pick)?.name, 'Defensive Maneuvers');
  assert.equal(skillEffectOf(pick, true)?.name, 'Skirmisher');
});

void test('Defensive Maneuvers replaces Skirmisher in combat and the range damage preview', () => {
  const pick = { branch: 0, tier: 2, slot: 1 };
  const picks = Array.from({ length: 5 }, () => pick);
  const combat = startCombat({ hp: 60, maxHp: 60, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  const foe = { ...combat.heroes[0]!, row: 'back' as const };
  const card = getCard('arrowShot');
  assert.equal(cardHitOn(foe, 100, card, picks, false, false, true), cardHitOn(foe, 100, card));
  assert.ok(cardHitOn(foe, 100, card, picks) > cardHitOn(foe, 100, card));
  const legacy = { ...combat.player, skillPicks: picks };
  assert.deepEqual(describeCard('arrowShot', { ...legacy, defensiveManeuvers: true }, foe), describeCard('arrowShot', combat.player, foe));
  assert.notDeepEqual(describeCard('arrowShot', legacy, foe), describeCard('arrowShot', combat.player, foe));
});

void test('Lunge reaches Midline; Shockwave Cleaves with Momentum', () => {
  const setup = {
    hp: 50,
    maxHp: 50,
    deck: ['backhand' as const],
    heroIds: ['squire' as const, 'squire' as const],
    might: 1,
    seed: 3,
  };
  const field = (picks: { branch: number; tier: number; slot: number }[]) => {
    const state = startCombat({ ...setup, skillPicks: picks });
    return {
      ...state,
      energy: 5,
      player: {
        ...state.player,
        statuses: { ...state.player.statuses, momentum: 1 },
      },
      heroes: state.heroes.map((u, i) => ({
        ...u,
        row: i === 0 ? ('front' as const) : ('back' as const),
        hp: 100,
        guard: 0,
      })),
    };
  };
  const lunge = { branch: 1, tier: 3, slot: 1 };
  assert.equal(targetsFor(field([]), 'backhand').length, 1);
  assert.equal(targetsFor(field([lunge]), 'backhand').length, 2);
  const shock = { branch: 1, tier: 3, slot: 0 };
  const hurt = (picks: (typeof shock)[]) => {
    const state = field(picks);
    return playCard(state, 0, state.heroes[0]!.uid).heroes.filter(
      (u) => u.hp < 100
    ).length;
  };
  assert.equal(hurt([]), 1);
  assert.equal(hurt([shock]), 1, 'Midline is out of reach');
  assert.equal(hurt([shock, lunge]), 2, 'Cleave + Lunge hits both lines');
});

void test('Heavy Hands and Keen Edge: +5% per rank to Blunt or Sharp Melee', () => {
  const heavy = { branch: 1, tier: 1, slot: 0 };
  const picks = [heavy, heavy, heavy, heavy, heavy];
  assert.ok(Math.abs(edgeDamageBonusOf(picks, 'blunt') - 0.25) < 1e-9);
  assert.equal(edgeDamageBonusOf(picks, 'sharp'), 0);
  const villain = { ...createCombatant(50, 50), skillPicks: picks };
  assert.equal(attackDamage(100, villain, 'melee', false, 1, 'blunt'), 125);
  assert.equal(attackDamage(100, villain, 'melee', false, 1, 'sharp'), 100);
});

void test('Guard Break: Blunt hits a guarded hero +5% per rank', () => {
  const brk = { branch: 1, tier: 2, slot: 0 };
  const picks = [brk, brk, brk, brk, brk];
  const state = startCombat({
    hp: 50,
    maxHp: 50,
    deck: ['backhand' as const],
    heroIds: ['squire' as const],
    might: 1,
    seed: 3,
  });
  const hero = { ...state.heroes[0]!, row: 'front' as const };
  const blunt = getCard('backhand');
  assert.equal(blunt.edge, 'blunt');
  assert.equal(cardHitOn({ ...hero, guard: 5 }, 100, blunt, picks), 125);
  assert.equal(cardHitOn({ ...hero, guard: 0 }, 100, blunt, picks), 100);
});

void test('Guard Break also hits armored heroes harder', () => {
  const brk = { branch: 1, tier: 2, slot: 0 };
  const state = startCombat({
    hp: 50,
    maxHp: 50,
    deck: ['backhand' as const],
    heroIds: ['squire' as const],
    might: 1,
    seed: 3,
  });
  const hero = state.heroes[0]!;
  const armored = {
    ...hero,
    guard: 0,
    statuses: { ...hero.statuses, armor: 2 },
  };
  assert.equal(cardHitOn(armored, 100, getCard('backhand'), [brk, brk]), 110);
});

void test('Flesh Wound: Sharp hits an unprotected hero +5% per rank', () => {
  const fw = { branch: 1, tier: 2, slot: 1 };
  const picks = [fw, fw, fw, fw, fw];
  const state = startCombat({
    hp: 50,
    maxHp: 50,
    deck: ['twinDaggers' as const],
    heroIds: ['squire' as const],
    might: 1,
    seed: 3,
  });
  const hero = { ...state.heroes[0]!, guard: 0 };
  const sharp = getCard('twinDaggers');
  assert.equal(cardHitOn(hero, 100, sharp, picks), 125);
  assert.equal(cardHitOn({ ...hero, guard: 3 }, 100, sharp, picks), 100);
});

void test('Armory and Range boost their matching offers, including Magic for Range', () => {
  const armory = { branch: 1, tier: 0, slot: 0 };
  assert.equal(cardChanceBonusOf([armory], 'melee'), 0.3);
  assert.equal(cardChanceBonusOf([armory], 'range'), 0);
  assert.equal(cardChanceBonusOf([{ branch: 2, tier: 0, slot: 0 }], 'magic'), 0.3);
  assert.equal(
    cardChanceBonusOf([{ branch: 2, tier: 0, slot: 0 }], 'range'),
    0.3
  );
});

void test('Overwhelming Power no longer adds Frontline Magic damage; Sniper still adds Range damage past it', () => {
  const bm = { branch: 2, tier: 1, slot: 0 };
  const sn = { branch: 2, tier: 1, slot: 1 };
  const focus = { branch: 2, tier: 2, slot: 0 };
  const state = startCombat({
    hp: 50,
    maxHp: 50,
    deck: ['twinDaggers' as const],
    heroIds: ['squire' as const],
    might: 1,
    seed: 3,
  });
  const hero = { ...state.heroes[0]!, guard: 0 };
  const magic = { ...getCard('twinDaggers'), type: 'magic' as const };
  const range = { ...getCard('twinDaggers'), type: 'range' as const };
  const front = { ...hero, row: 'front' as const };
  const back = { ...hero, row: 'back' as const };
  assert.equal(cardHitOn(front, 100, magic, [bm, bm, bm, bm, bm]), 100);
  assert.equal(cardHitOn(back, 100, magic, [bm, bm, bm, bm, bm]), 100);
  assert.equal(cardHitOn(front, 100, range, [sn, sn]), 50);
  assert.equal(arcaneFocusPercentOf([focus, focus, focus]), 15);
});

void test('Arcane Focus boosts elemental damage and stacks but never Magic accuracy or non-elemental effects', () => {
  const focus = { branch: 2, tier: 2, slot: 0 };
  const plain = createCombatant(66, 66);
  const player = { ...plain, skillPicks: Array.from({ length: 5 }, () => focus) };
  assert.equal(arcaneFocusPercentOf([...player.skillPicks, focus]), 25);
  for (const element of ['fire', 'ice', 'lightning'] as const)
    assert.equal(attackDamage(20, player, 'magic', false, 1, undefined, element), 25);
  assert.equal(attackDamage(20, player, 'magic'), 20);
  assert.equal(attackDamage(20, player, 'magic', false, 1, undefined, 'healing'), 20);
  for (const status of ['burn', 'frost', 'shock'] as const) assert.equal(afflictionAmount(10, player, status), 13);
  for (const status of ['hex', 'poison', 'bleed'] as const) assert.equal(afflictionAmount(10, player, status), 10);
  assert.equal(afflictionDamage(20, player), 20, 'the stack tick is not boosted again');
  assert.equal(fieldObjectDamage('cryobomb', player), 18);
  assert.equal(fieldObjectDamage('iceGolem', player), 0, 'Ice Golem is Frost only');
  assert.equal(fieldObjectDamage('explodingBarrel', player), 50);
  assert.deepEqual(trapPayload('emberTrap', player), { damage: 6, burn: 4, fx: 'fire' });
  const combat = startCombat({ hp: 66, maxHp: 66, deck: ['manaDart'], heroIds: ['squire'], seed: 3, might: 1 });
  const hero = { ...combat.heroes[0]!, row: 'front' as const };
  const aimed = { ...hero, statuses: { ...hero.statuses, reflex: 1 } };
  assert.equal(aimHitChance({ ...combat, player }, 0, aimed), aimHitChance(combat, 0, aimed));
  assert.equal(aimCritChance({ ...combat, player }, 0, aimed), aimCritChance(combat, 0, aimed));
  const preview = describeCard('emberArrow', player);
  assert.ok(preview.includes('Damage 5'));
  assert.ok(preview.includes('Burn 3'));
  assert.ok(describeCard('staticCharge', player).includes('Shock 6'));
  assert.ok(describeCard('whiteout', player).includes('Frost 13 to every unit'));
  assert.ok(describeCard('manaDart', player).includes('Damage 6'));
  const fire = { ...combat, player, heroes: [hero], hand: ['emberArrow'] as typeof combat.hand };
  const hit = playCard(fire, 0, aimed.uid);
  assert.equal(hit.heroes[0]?.statuses.burn, 3);
  assert.equal(hero.hp - hit.heroes[0]!.hp, 6, '3 Close Quarters damage plus 3 immediate Burn');
});

void test('previously issued Story runs keep Arcane Focus accuracy, not elemental bonuses', () => {
  const focus = { branch: 2, tier: 2, slot: 0 };
  const skillPicks = Array.from({ length: 5 }, () => focus);
  const setup = { hp: 66, maxHp: 66, deck: ['arcaneBolt'], heroIds: ['squire'], seed: 3, might: 1 } as const;
  const old = startCombat({ ...setup, deck: [...setup.deck], heroIds: [...setup.heroIds], skillPicks, legacyArcaneFocus: true, legacyEnergyAccuracy: true });
  const current = startCombat({ ...setup, deck: [...setup.deck], heroIds: [...setup.heroIds], skillPicks });
  assert.ok(aimCritChance(old, 0, old.heroes[0]!) > aimCritChance(current, 0, current.heroes[0]!));
  assert.equal(attackDamage(20, old.player, 'magic', false, 1, undefined, 'ice'), 20);
  assert.equal(attackDamage(20, current.player, 'magic', false, 1, undefined, 'ice'), 25);
  assert.equal(afflictionAmount(10, old.player, 'shock'), 10);
  assert.equal(afflictionAmount(10, current.player, 'shock'), 13);
});

void test('Volley adds a hit to every Range card after a Back Step', () => {
  const base = createCombatant(50, 50);
  const archer = { ...base, skillPicks: [{ branch: 2, tier: 3, slot: 1 }] };
  const stepped = { ...archer, statuses: { ...archer.statuses, reflex: 1 } };
  assert.equal(volleyHitsOf(1, 'range', stepped), 2);
  assert.equal(volleyHitsOf(3, 'range', stepped), 4);
  assert.equal(volleyHitsOf(3, 'magic', stepped), 3);
  assert.equal(volleyHitsOf(3, 'range', archer), 3, 'no Back Step yet');
});

void test('Everlasting: Stacked Buffs last one more turn', () => {
  const base = createCombatant(50, 50);
  const buffed = { ...base, skillPicks: [{ branch: 3, tier: 3, slot: 0 }] };
  assert.equal(addStatus(base, 'instinct', 1).instinctTurns, 2);
  assert.equal(addStatus(buffed, 'instinct', 1).instinctTurns, 3);
});

void test('Overflow: Utility cards get +1 use', () => {
  const of = [{ branch: 3, tier: 3, slot: 1 }];
  assert.equal(bonusUsesOf('utility', of), 1);
  assert.equal(bonusUsesOf('melee', of), 0);
  assert.equal(bonusUsesOf('utility', []), 0);
});

void test('Overflow gives no Hold; potions Hold on their own except in pre-v140 runs', () => {
  const kept = (
    cardId: 'ascendance' | 'antidote',
    picks: { branch: number; tier: number; slot: number }[],
    legacyUnheldConsumables = false,
  ) => {
    const state = startCombat({
      hp: 50,
      maxHp: 50,
      deck: ['backhand' as const],
      heroIds: ['squire' as const],
      might: 1,
      seed: 3,
      skillPicks: picks,
      legacyUnheldConsumables,
    });
    const held = {
      ...state,
      hand: [cardId],
      handImbues: [[]],
      drawPile: Array.from({ length: 12 }, () => 'backhand' as const),
      discardPile: [],
    };
    return !endTurn(held).discardPile.includes(cardId);
  };
  assert.equal(kept('ascendance', []), false);
  assert.equal(kept('ascendance', [{ branch: 3, tier: 3, slot: 1 }]), false);
  assert.equal(kept('antidote', []), true);
  assert.equal(kept('antidote', [], true), false);
});

void test('Empower: 5% more buff stacks per rank, rounded to nearest', () => {
  const emp = { branch: 3, tier: 1, slot: 0 };
  assert.equal(empoweredStacks(4, [emp, emp, emp, emp, emp]), 5);
  assert.equal(empoweredStacks(3, [emp, emp, emp, emp, emp]), 4);
  assert.equal(empoweredStacks(1, [emp, emp, emp, emp, emp]), 1);
  assert.equal(empoweredStacks(10, [emp, emp]), 11);
});

void test('Mender: healing +5% per rank', () => {
  const m = { branch: 3, tier: 1, slot: 1 };
  assert.equal(healingAmount(20, { skillPicks: [m, m, m, m, m] }), 25);
  assert.equal(healingAmount(20, {}), 20);
});

void test('Deep Pockets: +1 hand size per rank', () => {
  const dp = { branch: 3, tier: 2, slot: 1 };
  assert.equal(handSizeBonusOf([dp, dp, dp]), 3);
});

void test('Potency: buffs 3% stronger per rank', () => {
  const pot = { branch: 3, tier: 2, slot: 0 };
  const base = createCombatant(50, 50);
  const angry = {
    ...base,
    skillPicks: [pot, pot, pot, pot, pot],
    statuses: { ...base.statuses, wrath: 20 },
  };
  assert.equal(attackDamage(0, angry, 'melee'), 23);
  assert.equal(attackDamage(0, { ...angry, skillPicks: [] }, 'melee'), 20);
});

void test('the second capstone is still offered once the first is owned', () => {
  const start = { ...createCharacter(), level: 70 };
  const first = planSkillPath(start, { branch: 3, tier: 3, slot: 0 }).character;
  const offer = skillPurchases(first, { branch: 3, tier: 3, slot: 1 });
  assert.ok(offer.steps.length > 0, offer.message);
});

void test('Sixfold Curse doubles one triggered burst at multiples of six', () => {
  const hexer = { skillPicks: [{ branch: 4, tier: 3, slot: 0 }] };
  assert.equal(hexBurnAmount(6), 6);
  assert.equal(hexBurnAmount(6, hexer), 12);
  assert.equal(hexBurnAmount(12, hexer), 24);
  assert.equal(hexBurnAmount(9, hexer), 9);
  assert.equal(hexBurnAmount(16, hexer), 16);
  const target = createCombatant(40, 40);
  const burst = hexBurst({ ...target, statuses: { ...target.statuses, hex: 6 } }, { ...target, ...hexer });
  assert.equal(burst.hp, 28);
  assert.equal(burst.statuses.hex, 6);
  const protectedTarget = { ...target, statuses: { ...target.statuses, hex: 6, protection: 1 } };
  const protectedBurst = hexBurst(protectedTarget, { ...target, ...hexer });
  assert.equal(protectedBurst.hp, 30, 'Sixfold doubles the normal burst after Protection');
});

void test('Malediction: afflictions deal 5% more per rank', () => {
  const m = { branch: 4, tier: 1, slot: 0 };
  const hexer = { ...createCombatant(50, 50), skillPicks: [m, m, m, m, m] };
  assert.equal(afflictionDamage(20, hexer), 25);
  assert.equal(afflictionDamage(20), 20);
});

void test('Virulence: +5% stacks per rank on non-Hex afflictions, rounded', () => {
  const v = { branch: 4, tier: 1, slot: 1 };
  const unit = { ...createCombatant(50, 50), skillPicks: [v, v, v, v, v] };
  assert.equal(afflictionAmount(4, unit, 'poison'), 5);
  assert.equal(afflictionAmount(10, unit, 'bleed'), 13);
  assert.equal(afflictionAmount(4, unit, 'hex'), 4);
  assert.equal(afflictionAmount(4, createCombatant(50, 50), 'poison'), 4);
});

void test('Debilitate: adds 5% per rank to Weaken and Enfeeble cuts', () => {
  const base = createCombatant(50, 50);
  const weak = { ...base, statuses: { ...base.statuses, weaken: 2 } };
  assert.equal(damageFactorOf(weak), 0.75);
  assert.equal(damageFactorOf(weak, undefined, false, undefined, 0.25), 0.5);
  assert.equal(
    damageFactorOf(createCombatant(50, 50), undefined, false, undefined, 0.25),
    1
  );
});

void test('Everlasting: Enfeeble the villain applies lasts 1 more turn', () => {
  assert.equal(enfeeble(createCombatant(50, 50)).enfeebleTurns, 2);
  assert.equal(enfeeble(createCombatant(50, 50), 1).enfeebleTurns, 3);
});

void test('Tolerance: affliction damage taken is 5% lower per rank', () => {
  const a = { branch: 4, tier: 2, slot: 1 };
  const villain = { ...createCombatant(50, 50), skillPicks: [a, a, a, a, a] };
  assert.equal(incomingAfflictionDamage(villain, 20), 15);
  assert.equal(incomingAfflictionDamage(createCombatant(50, 50), 20), 20);
});

void test('Relentless: a hit Armor blocks to 0 still poisons', () => {
  const poisoned = (
    picks: { branch: number; tier: number; slot: number }[]
  ) => {
    const state = startCombat({
      hp: 50,
      maxHp: 50,
      deck: ['venomDart' as const],
      heroIds: ['squire' as const],
      might: 1,
      seed: 3,
      skillPicks: picks,
    });
    const walled = {
      ...state,
      energy: 9,
      heroes: state.heroes.map((u) => ({
        ...u,
        row: 'front' as const,
        guard: 0,
        statuses: { ...u.statuses, armor: 999 },
      })),
    };
    const after = playCard(walled, 0, walled.heroes[0]!.uid);
    return after.heroes[0]!.statuses.poison;
  };
  assert.equal(poisoned([]) > 0, false, 'a hit for 0 procs nothing');
  assert.ok(poisoned([{ branch: 4, tier: 3, slot: 1 }]) > 0);
});

// --- LATE ENCOUNTER COUNTERPLAY ---
void test('Tank scales from max HP and rewards a real Charge', () => {
  const tank = { branch: 0, tier: 2, slot: 0 };
  const skillPicks = Array.from({ length: 5 }, () => tank);
  const state = startCombat({ hp: 125, maxHp: 600, skillPicks, deck: [], heroIds: ['archer'], formation: 'furthest', might: 1, seed: 3 });
  assert.equal(chargeGuardOf(skillPicks, 600), 35);
  assert.equal(move(state, 'charge').player.guard, 35);
});

void test('Lunge reaches grounded Horizon without targeting an Aloft enemy', () => {
  const lunge = [{ branch: 1, tier: 3, slot: 1 }];
  const start = startCombat({ hp: 50, maxHp: 50, skillPicks: lunge, deck: ['backhand'], heroIds: ['squire'], might: 1, seed: 3 });
  const unit = { ...start.heroes[0]!, row: 'horizon' as const };
  assert.deepEqual(targetsFor({ ...start, heroes: [unit] }, 'backhand').map(u => u.uid), [unit.uid]);
  assert.deepEqual(targetsFor({ ...start, heroes: [{ ...unit, statuses: { ...unit.statuses, aloft: 3 } }] }, 'backhand'), []);
});

void test('Debilitate boosts Disrupt and Sixfold breaches Guard bosses once each turn', () => {
  const debilitate = { branch: 4, tier: 2, slot: 0 };
  const sixfold = { branch: 4, tier: 3, slot: 0 };
  const state = startCombat({ hp: 600, maxHp: 600, skillPicks: [debilitate, debilitate, debilitate, sixfold],
    deck: [], heroIds: ['archangelMikhael'], might: 1, seed: 3 });
  const boss = { ...state.heroes[0]!, statuses: { ...state.heroes[0]!.statuses, protection: 4 } };
  const ready = { ...state, heroes: [boss], hand: ['massDisrupt', 'massDisrupt'] as const };
  const first = playCard({ ...ready, hand: [...ready.hand], energy: 10 }, 0, boss.uid);
  assert.equal(first.heroes[0]?.disruptedOutput, 11);
  assert.equal(first.heroes[0]?.statuses.protection, 3);
  assert.equal(first.heroes[0]?.wardBreachedTurn, state.turn);
  const second = playCard(first, 0, boss.uid);
  assert.equal(second.heroes[0]?.disruptedOutput, 22);
  assert.equal(second.heroes[0]?.statuses.protection, 3);
});

void test('Grimoire gives early HP-scaled Guard only on the first enemy Curse each turn', () => {
  const grimoire = { branch: 4, tier: 0, slot: 0 };
  const start = startCombat({ hp: 100, maxHp: 100, skillPicks: [grimoire], deck: [], heroIds: ['squire'], might: 1, seed: 4 });
  const uid = start.heroes[0]!.uid;
  const ready = { ...start, hand: ['whisperHex' as const, 'whisperHex' as const] };
  const self = playCard(ready, 0, SELF_TARGET_UID);
  assert.equal(self.player.guard, 0);
  const first = playCard(ready, 0, uid);
  assert.equal(first.player.guard, 10);
  const next = playCard(first, 0, uid);
  assert.equal(next.player.guard, first.player.guard);
  const round = endTurn(next);
  assert.equal(playCard({ ...round, hand: ['whisperHex'] }, 0, uid).player.guard, 10);
});

void test('Flesh Wound earns its HP-scaled Guard once, even with multiple Sharp hits', () => {
  const rank = { branch: 1, tier: 2, slot: 1 };
  const start = startCombat({ hp: 500, maxHp: 500, skillPicks: [rank, rank], deck: [], heroIds: ['squire'], might: 1, seed: 4 });
  const unit = { ...start.heroes[0]!, row: 'front' as const };
  const ready = { ...start, heroes: [unit], hand: ['twinDaggers' as const, 'twinDaggers' as const] };
  const first = playCard(ready, 0, unit.uid);
  assert.equal(first.player.guard, 14);
  assert.equal(playCard(first, 0, unit.uid).player.guard, 14);
});

void test('Lunge damage applies beyond Frontline, not on the front line', () => {
  const lunge = { branch: 1, tier: 3, slot: 1 };
  const start = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire'], might: 1, seed: 4 });
  const foe = start.heroes[0]!;
  assert.equal(cardHitOn({ ...foe, row: 'back' }, 100, getCard('backhand'), [lunge]), 115);
  assert.equal(cardHitOn({ ...foe, row: 'front' }, 100, getCard('backhand'), [lunge]), 100);
});

void test('persisted purchases retain the coordinates and point cost of revamped paths', () => {
  const revampPaths = [
    { branch: 1, tier: 3, slot: 1 }, // Lunge, through Flesh Wound.
    { branch: 4, tier: 3, slot: 0 }, // Sixfold, through Grimoire and Debilitate.
    { branch: 0, tier: 2, slot: 0 }, // Tank.
  ];
  const purchased = revampPaths.reduce((build, pick) => planSkillPath(build, pick).character, { ...createCharacter(), level: 70 });
  const restored = restoreCharacter(JSON.parse(JSON.stringify(purchased)));
  assert.deepEqual(restored.skillPicks, purchased.skillPicks);
  assert.equal(skillPointsLeft(restored), skillPointsLeft(purchased));
  assert.ok(revampPaths.every(pick => restored.skillPicks?.some(old =>
    old.branch === pick.branch && old.tier === pick.tier && old.slot === pick.slot)));
});

void test('Blunt and Sharp only scale their matching melee damage', () => {
  const traits = createCharacter().traits;
  const { left, right } = traitNodeArms('strength');
  const arm = (ids: readonly number[]) => ({ ...createCombatant(66, 66), traits: { ...traits, strength: ids.length }, traitNodes: { strength: [...ids] } });
  assert.equal(attackDamage(20, arm(left), 'melee', false, 1, 'blunt'), 70);
  assert.equal(attackDamage(20, arm(left), 'melee', false, 1, 'sharp'), 20);
  assert.ok(attackDamage(20, arm(right), 'melee', false, 1, 'sharp') > 60);
  assert.equal(attackDamage(20, arm(right), 'melee', false, 1, 'blunt'), 20);
});

void test('Arrow and Bolt specialization boost only their own shot family and both keep Accuracy', () => {
  const { left, right } = traitNodeArms('dexterity');
  const traits = createCharacter().traits;
  const arm = (ids: readonly number[]) => ({ ...createCombatant(66, 66), traits: { ...traits, dexterity: ids.length }, traitNodes: { dexterity: [...ids] } });
  assert.equal(attackDamage(6, arm(left), 'range', false, 1, undefined, undefined, 0, 'arrow'), 42);
  assert.equal(attackDamage(6, arm(left), 'range', false, 1, undefined, undefined, 0, 'bolt'), 6);
  assert.equal(attackDamage(6, arm(right), 'range', false, 1, undefined, undefined, 0, 'bolt'), 42);
  assert.equal(attackDamage(6, arm(right), 'range', false, 1, undefined, undefined, 0, 'other'), 6);
  assert.equal(getCard('spiteBolt').projectile, 'bolt');
  assert.ok(describeCard('spiteBolt', arm(right)).some(line => line.includes('Damage 42')));
  assert.ok(describeCard('spiteBolt', arm(left)).some(line => line.includes('Damage 6')));
});

void test('Scorn keeps curses and stacking status effects independent', () => {
  const traits = createCharacter().traits;
  const { left, right } = traitNodeArms('scorn');
  const arm = (ids: readonly number[]) => ({ ...createCombatant(66, 66), traits: { ...traits, scorn: ids.length }, traitNodes: { scorn: [...ids] } });
  const status = arm(left), curse = arm(right);
  for (const id of ['hex', 'vex', 'enfeeble', 'weaken', 'pin', 'fatigue'] as const) {
    assert.equal(isCurseStatus(id), true, id);
    assert.equal(scornBonus(status, id), 0, id);
    assert.equal(scornBonus(curse, id), 10, id);
  }
  for (const id of ['burn', 'frost', 'shock', 'poison', 'bleed'] as const) {
    assert.equal(isCurseStatus(id), false, id);
    assert.equal(scornBonus(status, id), 10, id);
    assert.equal(scornBonus(curse, id), 0, id);
  }
  assert.equal(isCurseStatus('wrath'), false);
  assert.equal(afflictionDamage(20, status, 0, 'burn'), 40);
  assert.equal(afflictionDamage(20, status, 0, 'hex'), 20);
  assert.equal(afflictionDamage(20, curse, 0, 'burn'), 20);
  assert.equal(afflictionDamage(20, curse, 0, 'hex'), 31);
});

void test('Elemental Damage powers Ember Arrow, but Magic Damage does not and Burn stays unchanged', () => {
  const base = startCombat({ hp: 66, maxHp: 66, deck: ['emberArrow'], heroIds: ['squire'], seed: 3, might: 1 });
  const [target] = base.heroes;
  assert.ok(target);
  const hero = { ...target, row: 'front' as const };
  const fire = { ...base, heroes:[hero], hand: ['emberArrow'] as typeof base.hand };
  const magic = { ...fire.player, borrowedStats: { magicPercent: 100 } };
  assert.ok(describeCard('emberArrow', fire.player).includes('Damage 4'));
  const elementalIds = traitNodeArms('intelligence').right;
  const elemental = { ...fire.player, traits: { ...createCharacter().traits, intelligence: elementalIds.length }, traitNodes: { intelligence: [...elementalIds] } };
  assert.ok(describeCard('emberArrow', magic).includes('Damage 4'));
  assert.ok(describeCard('emberArrow', elemental).includes('Damage 8'));
  assert.ok(describeCard('emberArrow', magic).includes('Burn 2'));
  const plain = playCard(fire, 0, hero.uid).heroes[0]!;
  const strong = playCard({...fire, player:elemental}, 0, hero.uid).heroes[0]!;
  assert.equal(playCard({ ...fire, player: magic }, 0, hero.uid).heroes[0]?.hp, plain.hp);
  const legacy = playCard({...fire, player:{...magic,legacyElementalScaling:true}}, 0, hero.uid).heroes[0]!;
  assert.equal(hero.hp - plain.hp, 4);
  assert.equal(hero.hp - strong.hp, 6);
  assert.equal(strong.statuses.burn, plain.statuses.burn);
  assert.equal(legacy.hp, plain.hp);
});

void test('elemental attacks ignore Magic Damage and preserve native physical and affliction rules', () => {
  const owner = { ...createCombatant(66, 66), borrowedStats:{magicPercent:50, rangePercent:25} };
  const afflicted = { ...owner, borrowedStats:{...owner.borrowedStats,afflictionDamagePercent:50} };
  assert.equal(attackDamage(20, owner, 'magic', false, 1, undefined, 'ice'), 20, 'elemental spells ignore Magic Damage');
  assert.equal(attackDamage(20, owner, 'range', false, 1, undefined, 'lightning'), 25, 'elemental ranged attacks keep only their native bonus');
  assert.equal(attackDamage(20, owner, 'range'), 25, 'untyped Range does not get Magic');
  assert.equal(attackDamage(20, afflicted, 'range', false, 1, undefined, 'fire'), 25, 'Affliction Damage does not affect direct hits');
  assert.equal(attackDamage(20, owner, 'magic'), 30, 'non-elemental magic still scales');
  assert.equal(afflictionDamage(20, owner), 20);
  assert.equal(afflictionDamage(20, afflicted), 30);
  assert.deepEqual(trapPayload('emberTrap', afflicted), { damage: 5, burn: 3, fx: 'fire' });
  assert.deepEqual(trapPayload('emberTrap', { ...afflicted, legacyElementalScaling:true }), { damage: 5, burn: 3, fx: 'fire' });
});

void test('half skill point characters earn 1 skill point every second level and drop only the newest excess picks', () => {
  const half = { ...createCharacter(), level: 5, halfSkillPoints: true as const };
  assert.equal(skillPointsLeft(half), 2);
  const entry = { branch: 4, tier: 0, slot: 0 };
  assert.equal(buySkill(half, entry), half, 'level 5 cannot afford a 3-point entry');
  assert.equal(skillPointsLeft(buySkill({ ...half, level: 6 }, entry)), 0);
  // An old level 6 build with 6 points spent restores with only what 3 points can buy.
  const old = planSkillPath({ ...createCharacter(), level: 6 }, { branch: 4, tier: 1, slot: 0 }).character;
  assert.ok((old.skillPicks?.length ?? 0) > 1);
  assert.deepEqual(restoreCharacter({ ...old, halfSkillPoints: true }).skillPicks, [entry]);
});
