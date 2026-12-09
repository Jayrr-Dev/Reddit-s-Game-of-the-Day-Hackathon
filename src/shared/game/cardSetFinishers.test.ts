import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_CARD_IDS, CAMPAIGN_CARD_REGIONS, cardCost, getCard, type CardId } from './cards.ts';
import { CARD_RELEASE_ORDER, isReleaseOrderComplete } from './cardReleases.ts';
import { canPlayCard, channelPercentOf, handCardCost, lastingPulsesLeft, liveGatheredBurn, cardHitOn, endTurn, endTurnSteps, playCard, playCardSteps, repeatsRemaining, skipWait, startCombat, startPlayerTurn, targetsFor } from './combat.ts';
import { cellsOf, shufflePair, targetRuleOf } from './battlefield.ts';
import { describeCard, GLOSSARY } from './describe.ts';
import { randomOutcomes } from './randomEffects.ts';
import type { CombatState, HeroUnit } from './types.ts';
import { buffedAttackDamage, flamelanceBurnTotal, tickProtection } from './combatant.ts';
import { keepsUniqueLimit } from './unique.ts';
import { usesOf } from './uses.ts';
import { decksetPoolOf } from './decksetCatalog.ts';
import { canImbueOnto, imbueEffectsOf, imbueSlotsFor, piercingCountOf } from './imbue.ts';
import { openPlacementSlots } from './fieldObjects.ts';

/** Fixed hand and generous enemy HP keep each card test isolated. */
function loadHand(hand: CardId[]) {
  const state = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  return { ...state, hand, energy: 10, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 100, maxHp: 100 })) };
}

void test('the weaker Utility offers gain distinct bonuses without changing price or uses', () => {
  const entries = [
    ['bloodPact', 'Might 1', 0],
    ['fieldRation', 'Heal 8', 0],
    ['lanternMine', 'Guard 4', 2],
  ] as const;
  for (const [id, rule, cost] of entries) {
    assert.equal(getCard(id).cost, cost);
    assert.equal(usesOf(id), 3);
    assert.ok(describeCard(id).some(line => line.includes(rule)), `${id} should show ${rule}`);
  }

  const ration = { ...loadHand(['fieldRation']), energy: 0, drawPile: ['ruin'] as CardId[] };
  const afterRation = playCard(ration, 0, -1);
  assert.equal(afterRation.player.hp, ration.player.hp + 8);
  assert.equal(afterRation.energy, 2);
  assert.ok(afterRation.hand.includes('ruin'));

  const pact = { ...loadHand(['bloodPact']), energy: 0 };
  const afterPact = playCard(pact, 0, -1);
  assert.equal(afterPact.energy, 2);
  assert.equal(afterPact.player.statuses.might, pact.player.statuses.might + 1);

  // Traps are paused for new runs; issued runs from before Story Polish can still play them.
  const ready = loadHand(['lanternMine']);
  const mine = { ...ready, player: { ...ready.player, legacyStoryPolish: true as const } };
  const tile = openPlacementSlots(mine, { kind: 'place', object: 'emberTrap', count: 1 })[0]!;
  assert.equal(playCard(ready, 0, tile, [tile]), ready, 'Lantern Mine is disabled during the trap rework');
  const afterMine = playCard(mine, 0, tile, [tile]);
  assert.equal(afterMine.player.guard, mine.player.guard + 4);
  assert.equal(afterMine.fieldObjects?.[0]?.hitsRemaining, 2);
});

void test('previous run versions retain the issued Nightshade and Thunder Assembly behavior', () => {
  const ready = loadHand(['nightshadeDance', 'thunderAssembly']);
  const front = ready.heroes[0]!;
  const back = { ...front, uid: front.uid + 1, row: 'back' as const };
  const old: CombatState = { ...ready, heroes: [front, back], player: { ...ready.player, legacyEnergyAccuracy: true } };
  const danced = playCard(old, 0, -1);
  assert.equal(danced.heroes.find(hero => hero.uid === front.uid)?.hp, 91);
  assert.equal(danced.heroes.find(hero => hero.uid === back.uid)?.hp, 100);
  const queued = playCard(old, 1, -1);
  assert.equal(queued.pendingWaitPlays?.[0]?.resolvesOnTurn, old.turn + 1);
  assert.equal(queued.heroes[0]?.hp, 100);
  assert.ok(describeCard('thunderAssembly', old.player).includes('Wait 1'));
});

void test('the new rarity group is issued once and neutral Imbues remain neutral', () => {
  assert.ok(isReleaseOrderComplete());
  assert.ok(keepsUniqueLimit(['sunspike', 'lifeThread']));
  assert.ok(!keepsUniqueLimit(['winterTithe', 'winterTithe']));
  assert.equal(getCard('mendingWax').rarity, 'epic');
  assert.equal(getCard('mendingWax').pool, 'neutral');
  assert.equal(getCard('lifeThread').pool, 'neutral');
  assert.equal(CAMPAIGN_CARD_REGIONS.groundedBolt, 2);
  assert.ok(CARD_RELEASE_ORDER.indexOf('foldingGuard') < CARD_RELEASE_ORDER.indexOf('rampartRend'));
});

void test('Assassinate hits twice as normal melee, with Affliction stacks as base damage', () => {
  const card = 'redRefrain';
  const ready = loadHand([card]);
  const clean = ready.heroes[0]!;
  const target = { ...clean, statuses: { ...clean.statuses, hex: 3, poison: 5, bleed: 7, shock: 8, pin: 2, wrath: 12 } };
  const state = { ...ready, heroes: [target] };
  assert.deepEqual(describeCard(card), ['Damage X', '& Total Afflictions', 'Devour All Afflictions', 'Hit 2']);
  assert.deepEqual(describeCard(card, state.player, target), ['Damage 25', '& Total Afflictions', 'Devour All Afflictions', 'Hit 2']);
  const after = playCard(state, 0, target.uid);
  assert.equal(after.energy, 7);
  assert.equal(after.heroes[0]?.hp, 46, 'half the seven Bleed stacks rounds up to four bonus damage');
  assert.deepEqual(playCardSteps(state, 0, target.uid).slice(0, 2).map(step => step.heroes[0]?.hp), [75, 50]);
  assert.equal(after.heroes[0]?.statuses.poison, 0);
  assert.equal(after.heroes[0]?.statuses.hex, 0);
  assert.equal(after.heroes[0]?.statuses.shock, 0);
  assert.equal(after.heroes[0]?.statuses.wrath, 12);
  assert.equal(playCard({ ...ready, heroes: [clean] }, 0, clean.uid).heroes[0]?.hp, 100);
});

void test('Assassinate recalculates the second hit after the first hit bursts Shock', () => {
  const ready = loadHand(['redRefrain']);
  const unit = ready.heroes[0]!;
  const target = { ...unit, shockHits: 2, statuses: { ...unit.statuses, poison: 5, shock: 8 } };
  const [first, second] = playCardSteps({ ...ready, heroes: [target] }, 0, target.uid);
  assert.equal(first?.heroes[0]?.statuses.shock, 4);
  assert.equal(first?.heroes[0]?.statuses.poison, 5);
  assert.equal((first?.heroes[0]?.hp ?? 0) - (second?.heroes[0]?.hp ?? 0), 9, '5 Poison plus 4 remaining Shock, not the original 13');
});

void test('Assassinate uses normal Wrath and Guard rules on each strike', () => {
  const ready = loadHand(['redRefrain']);
  const unit = ready.heroes[0]!;
  const target = { ...unit, guard: 5, statuses: { ...unit.statuses, poison: 10 } };
  const player = { ...ready.player, statuses: { ...ready.player.statuses, wrath: 3 } };
  const [first, second] = playCardSteps({ ...ready, player, heroes: [target] }, 0, target.uid);
  assert.equal(first?.heroes[0]?.guard, 0);
  assert.equal(first?.heroes[0]?.hp, 92);
  assert.equal(second?.heroes[0]?.hp, 79);
});

void test('Imbue cards cost at least one Energy and show Destroy as the bottom line', () => {
  const imbues = ALL_CARD_IDS.filter(id => getCard(id).type === 'imbue');
  assert.ok(imbues.length > 0);
  for (const id of imbues) {
    assert.ok(getCard(id).cost >= 1, id);
    assert.ok(cardCost(id, 99) >= 1, id);
    const lines = describeCard(id);
    assert.equal(lines.at(-1), 'Destroy', id);
    assert.ok(!lines.includes('Remove'), id);
  }
  assert.equal(getCard('emberRune').cost, 3);
  const ready = loadHand(['wardRune', 'backhand']);
  assert.equal(canPlayCard({ ...ready, energy: 0 }, 0), false);
  assert.equal(canPlayCard({ ...ready, energy: 1 }, 0), true);
  assert.equal(playCard({ ...ready, energy: 1 }, 0, ready.heroes[0]!.uid, undefined, 1).energy, 0);
});

void test('Steady Hand is Epic and can be used three times to draw three cards without Cleanse', () => {
  const id = 'steadyHand';
  const card = getCard(id);
  assert.equal(card.rarity, 'epic');
  assert.deepEqual(card.effects, [{ kind: 'draw', amount: 3 }]);
  const printed = describeCard(id).join(' ');
  assert.match(printed, /Draw 3/);
  assert.ok(printed.includes('Consume 3/3'));
  const ready = loadHand([id]);
  const first = playCard(ready, 0, -1);
  assert.equal(first.usesSpent?.[id], 1);
  assert.match(describeCard(id, undefined, undefined, first.usesSpent?.[id]).join(' '), /Consume 2\/3/);
  assert.ok(!first.removedPile.includes(id));
  const second = playCard({ ...first, hand: [id] }, 0, -1);
  assert.equal(second.energy, 8);
  assert.ok(!second.removedPile.includes(id));
  assert.ok(playCard({ ...second, hand: [id] }, 0, -1).removedPile.includes(id));
});

void test('Call Banshees waits two turns then rolls three Hex 1 applications at no energy cost', () => {
  const id = 'hemorrhage';
  assert.equal(getCard(id).name, 'Call Banshees');
  assert.equal(getCard(id).cost, 0);
  assert.equal(getCard(id).waitTurns, 2);
  assert.equal(targetRuleOf(id), 'none');
  const ready = { ...loadHand([id]), energy: 0 };
  const played = playCard(ready, 0, -1);
  assert.equal(played.energy, 0);
  assert.equal(played.heroes[0]?.statuses.hex, 0);
  assert.equal(played.pendingWaitPlays?.length, 1);
  const afterOne = startPlayerTurn(played);
  assert.equal(afterOne.heroes[0]?.statuses.hex, 0);
  const afterTwo = startPlayerTurn(afterOne);
  assert.equal(afterTwo.pendingWaitPlays?.length, 0);
  assert.equal(afterTwo.heroes[0]?.statuses.hex, 3);
});

void test('Wither the Roots applies Hex 1 to every enemy for 1 Energy', () => {
  const id = 'witherTheRoots';
  const ready = loadHand([id]);
  const first = ready.heroes[0]!;
  const heroes = [first, { ...first, uid: first.uid + 1, col: 2, statuses: { ...first.statuses, hex: 3 } }];
  assert.equal(cardCost(id, 0), 1);
  assert.deepEqual(getCard(id).effects, [{ kind: 'hex', amount: 1, target: 'all' }]);
  const played = playCard({ ...ready, heroes, energy: 1 }, 0, 0);
  assert.equal(played.energy, 0);
  assert.deepEqual(played.heroes.map(unit => unit.statuses.hex), [1, 4]);
  assert.deepEqual(played.heroes.map(unit => unit.hexDamageTaken ?? 0), [0, 4]);
});

void test('Convergence, Divergence, and Wraith Lure each cost 2 Energy', () => {
  for (const id of ['convergence', 'divergence', 'wraithLure'] as const) assert.equal(cardCost(id, 0), 2);
  const lure = getCard('wraithLure');
  assert.deepEqual(lure.effects, [
    { kind: 'hex', amount: 2, target: 'all' },
    { kind: 'push', rows: 1, target: 'all', noImpactDamage: true },
  ]);
  assert.equal(lure.waitTurns, 1);
});

void test('Calamity rolls three Hex targets each time it activates across three turns', () => {
  const id = 'sunderSigil';
  const ready = loadHand([id]);
  const unit = ready.heroes[0]!;
  const heroes = [0, 1, 2, 3].map(i => ({ ...unit, uid: unit.uid + i, col: i % 3, row: i === 3 ? 'back' as const : 'front' as const, hp: 1000, maxHp: 1000 }));
  const state = { ...ready, heroes };
  assert.equal(getCard(id).name, 'Calamity');
  assert.equal(targetRuleOf(id), 'none');
  assert.deepEqual(describeCard(id), ['Hex 3', 'Target 3', 'Lasting 3', 'Randomly']);
  let after = playCard(state, 0, -1);
  assert.equal(after.energy, 8);
  assert.deepEqual(playCard(state, 0, -1), after);
  const total = () => after.heroes.reduce((sum, hero) => sum + hero.statuses.hex, 0);
  assert.equal(total(), 9);
  assert.notEqual(after.rng, state.rng);
  assert.equal(after.lastingPlays?.length, 1);
  for (const expected of [18, 27]) {
    const rng = after.rng;
    after = startPlayerTurn(after);
    assert.equal(total(), expected);
    assert.notEqual(after.rng, rng);
  }
  const beforeExpiry = after.rng;
  after = startPlayerTurn(after);
  assert.equal(total(), 27);
  assert.equal(after.rng, beforeExpiry);
  assert.equal(after.lastingPlays?.length, 0);
  assert.ok(after.discardPile.includes(id));
});

void test('each Lasting pulse adds its own history entry with the damage it dealt', () => {
  for (const id of ['sunderSigil', 'winterTithe'] as const) {
    const ready = loadHand([id]);
    const unit = ready.heroes[0]!;
    const state = { ...ready, heroes: [{ ...unit, hp: 1000, maxHp: 1000 }] };
    const played = playCard(state, 0, -1);
    const pulses = (history: CombatState['playHistory']) => (history ?? []).filter(entry => 'cardId' in entry && entry.cardId === id && entry.lastingPulse);
    assert.equal(pulses(played.playHistory).length, 0, id);
    const next = endTurn(played);
    const [pulse] = pulses(next.playHistory);
    assert.ok(pulse && 'cardId' in pulse, id + ' pulse is in the history');
    assert.equal(pulse.turn, next.turn, id);
    // Played on turn T, a Lasting N card acts N times: on cast, then on turns T+1 .. T+N-1.
    assert.equal(pulses(endTurn(next).playHistory).length, Math.min(2, getCard(id).lastingTurns! - 1), id);
  }
});

void test('the Lasting counter only counts pulses that will still go off', () => {
  const ready = loadHand(['winterTithe', 'sinEnvyLegendary']);
  let state = playCard(ready, 0, -1);
  const panic = () => state.lastingPlays?.find(play => play.cardId === 'winterTithe');
  // Lasting 3: acts on cast, then on each of the next two turns.
  assert.equal(lastingPulsesLeft(panic()!, state.turn), 2);
  state = startPlayerTurn(state);
  assert.equal(lastingPulsesLeft(panic()!, state.turn), 1);
  state = startPlayerTurn(state);
  assert.equal(lastingPulsesLeft(panic()!, state.turn), 0, 'no phantom last stack after the final pulse');
  const mirror = { cardId: 'sinEnvyLegendary' as const, expiresOnTurn: 4, plan: panic()!.plan, imbues: [] };
  assert.equal(lastingPulsesLeft(mirror, 3), 1, 'a passive Lasting card still counts its last active turn');
});

void test('Panic shuffles every movable enemy on a full board and applies Disrupt 2 once', () => {
  const id = 'winterTithe';
  const ready = loadHand([id]);
  const unit = ready.heroes[0]!;
  const heroes = (['front', 'back', 'horizon'] as const).flatMap((row, i) =>
    [0, 1, 2].map(col => ({ ...unit, uid: unit.uid + i * 3 + col, row, col })));
  const state = { ...ready, heroes: heroes.map((hero, index) => ({ ...hero, statuses: { ...hero.statuses, hex: 3, pin: index === 8 ? 1 : 0 } })) };
  assert.equal(getCard(id).name, 'Panic');
  assert.equal(getCard(id).cost, 2);
  assert.deepEqual(describeCard(id), ['Shuffle All', 'Disrupt 2', 'Unique, Lasting 3', 'All units']);
  assert.equal(getCard(id).lastingTurns, 3);
  assert.equal(targetRuleOf(id), 'none');
  const after = playCard(state, 0, -1);
  assert.ok(after.lastingPlays?.some(play => play.cardId === id), 'Lasting keeps Panic on the field');
  const position = (unit: HeroUnit) => unit.row + ':' + unit.col;
  assert.deepEqual(after.heroes.map(position).sort(), heroes.map(position).sort());
  after.heroes.forEach((unit, index) => {
    // Pin no longer holds a unit against being moved (index 8 is Pinned).
    assert.notEqual(position(unit), position(heroes[index]!));
    assert.equal(unit.disruptedOutput, 2);
    assert.equal(unit.statuses.hex, 3);
    assert.equal(unit.hexDamageTaken, 6, 'every moved enemy gets an extra Hex burst');
  });
  assert.deepEqual(playCard(state, 0, -1), after, 'the same seed reproduces the same permutation');
});

void test('Panic sends a lone enemy to a random open tile without a pick', () => {
  const id = 'winterTithe';
  const state = loadHand([id]);
  const unit = state.heroes[0]!;
  const after = playCard(state, 0, -1);
  assert.ok(after.lastingPlays?.some(play => play.cardId === id));
  assert.equal(after.heroes[0]?.disruptedOutput, 2);
  assert.notEqual(after.heroes[0]?.row, unit.row);
  assert.notDeepEqual(after.rng, state.rng);
});

void test('Shuffle All and regular Shuffle respect mixed unit footprints', () => {
  const state = loadHand(['winterTithe']);
  const unit = state.heroes[0]!;
  const wide: HeroUnit = { ...unit, heroId: 'holt', col: 0, legacyWideUnits: true };
  const right: HeroUnit = { ...unit, uid: unit.uid + 1, col: 2 };
  const back: HeroUnit = { ...right, uid: unit.uid + 2, row: 'back', col: 0 };
  const heroes = [wide, right, back];
  assert.equal(shufflePair(heroes, wide, right), undefined);
  assert.ok(shufflePair(heroes, wide, back));
  const after = playCard({ ...state, heroes }, 0, -1);
  const occupied = after.heroes.flatMap(cellsOf).map(cell => cell.row + ':' + cell.col);
  assert.equal(new Set(occupied).size, occupied.length);
  assert.ok(after.heroes.flatMap(cellsOf).every(cell => cell.col >= 0 && cell.col < 3));
  assert.notDeepEqual(after.heroes.map(({ row, col }) => [row, col]), heroes.map(({ row, col }) => [row, col]));
});

void test('Paper Wound hits for 1, applies Bleed 1, and returns once for no Energy', () => {
  const id = 'paperWound';
  const ready = loadHand([id]);
  const target = ready.heroes[0]!;
  assert.equal(getCard(id).cost, 0);
  assert.deepEqual(describeCard(id), ['Damage 1', 'Bleed 1', 'Return 1', 'Penetrate']);
  const after = playCard(ready, 0, target.uid);
  assert.equal(after.energy, ready.energy);
  assert.equal(after.heroes[0]?.hp, target.hp - 1);
  assert.equal(after.heroes[0]?.statuses.bleed, 1);
  assert.deepEqual(after.hand, [id]);
  const replay = playCard(after, 0, target.uid);
  assert.equal(replay.energy, ready.energy);
  assert.ok(!replay.hand.includes(id));
});

void test('Bloodhound Step gives six Rush for one Energy and Removes for the fight', () => {
  const id = 'crosswindStep';
  const ready = loadHand([id]);
  const after = playCard(ready, 0, ready.heroes[0]!.uid);
  assert.equal(getCard(id).name, 'Bloodhound Step');
  assert.ok(describeCard(id).includes('Rush 6'));
  assert.ok(getCard(id).keywords.includes('remove'));
  assert.ok(!getCard(id).keywords.includes('exhaust'));
  assert.equal(getCard(id).uses, undefined);
  assert.equal(after.player.statuses.rush, 6);
  assert.equal(ready.energy - after.energy, 1);
  assert.ok(after.removedPile.includes(id));
  assert.equal(after.player.guard, ready.player.guard);
  assert.equal(after.travelRows, ready.travelRows);
});

void test("Demonlord's Assault charges immediately, doubles all damage while Momentum lasts, and applies Strained 2", () => {
  const id = 'ironAdvance';
  const ready = loadHand([id]);
  const initial = { ...ready, heroes: ready.heroes.map(unit => ({ ...unit, row: 'horizon' as const })) };
  assert.equal(getCard(id).name, "Demonlord's Assault");
  assert.deepEqual(describeCard(id), ['Charge 2', 'Momentum: Double Damage', 'Strained 2']);
  assert.deepEqual(getCard(id).keywords, []);
  const charged = playCard(initial, 0, 0);
  assert.equal(initial.energy - charged.energy, 2);
  assert.equal(charged.pendingWaitPlays?.length ?? 0, 0);
  assert.equal(charged.travelRows, (initial.travelRows ?? 0) + 2);
  assert.equal(charged.player.statuses.momentum, 1);
  assert.equal(charged.player.momentumDoubleDamage, true);
  assert.equal(charged.player.guard, 0);
  // DOUBLE DAMAGE (Sam): every card type is doubled while Momentum lasts; Melee also keeps Momentum's x1.5.
  assert.equal(buffedAttackDamage(10, charged.player, 'range'), 2 * buffedAttackDamage(10, ready.player, 'range'));
  assert.equal(buffedAttackDamage(10, charged.player, 'magic'), 2 * buffedAttackDamage(10, ready.player, 'magic'));
  assert.equal(buffedAttackDamage(10, charged.player, 'melee'), 3 * buffedAttackDamage(10, ready.player, 'melee'));
  const prepared = { ...charged, hand: ['backhand'] as CardId[], energy: 10 };
  const target = prepared.heroes[0]!;
  const momentumOnly = playCard({ ...prepared, player: { ...prepared.player, momentumDoubleDamage: undefined } }, 0, target.uid);
  const boosted = playCard(prepared, 0, target.uid);
  assert.ok(momentumOnly.heroes[0]!.hp < target.hp);
  assert.equal(target.hp - boosted.heroes[0]!.hp, 2 * (target.hp - momentumOnly.heroes[0]!.hp));
  // It ends with the Momentum the Melee card spent.
  assert.equal(boosted.player.statuses.momentum, 0);
  assert.equal(boosted.player.momentumDoubleDamage, undefined);

  assert.equal(charged.player.statuses.strained, 2);
  const regular = startPlayerTurn(ready).energy;
  const first = startPlayerTurn(charged);
  assert.equal(first.energy, Math.max(0, regular - 2));
  assert.equal(first.player.statuses.strained, 0);
  assert.equal(endTurn(charged).player.momentumDoubleDamage, undefined, 'lost with Momentum at end of turn');
  assert.equal(startPlayerTurn(first).energy, regular);
});

void test("runs issued before v138 keep Demonlord's Assault as a flat x2 on the next Melee hit", () => {
  const ready = loadHand(['ironAdvance']);
  const legacy = { ...ready, player: { ...ready.player, legacyDoubleDamage: true as const },
    heroes: ready.heroes.map(unit => ({ ...unit, row: 'horizon' as const })) };
  const charged = playCard(legacy, 0, 0);
  assert.equal(charged.player.statuses.momentum, 2);
  assert.equal(charged.player.momentumDoubleDamage, undefined);
  assert.equal(buffedAttackDamage(10, charged.player, 'range'), buffedAttackDamage(10, ready.player, 'range'));
  assert.equal(buffedAttackDamage(10, charged.player, 'melee'), 2 * buffedAttackDamage(10, ready.player, 'melee'));
});

void test('Strained reduces the next Energy gain without spending held or reserved Energy', () => {
  const ready = { ...loadHand(['bloodPact', 'bloodPact']), energy: 2, reserve: 1 };
  const strained = (amount: number) => ({ ...ready, player: {
    ...ready.player, statuses: { ...ready.player.statuses, strained: amount },
  } });
  const cardGain = playCard(strained(1), 0, 0);
  assert.equal(cardGain.energy, 3);
  assert.equal(cardGain.player.statuses.strained, 0);
  assert.equal(playCard(cardGain, 0, 0).energy, 5);
  const baseline = startPlayerTurn(ready);
  const taxed = startPlayerTurn(strained(1));
  assert.equal(taxed.energy, baseline.energy - 1);
  assert.equal(taxed.player.statuses.strained, 0);
  assert.equal(startPlayerTurn(strained(99)).energy, ready.reserve);
  assert.equal(playCard(strained(99), 0, 0).energy, ready.energy);
});

void test('Saint Ward pulses four times after Wait 1 with Protection I and 5% healing', () => {
  const id = 'saintWard';
  const base = loadHand([id]);
  const ready = { ...base, player: { ...base.player, maxHp: 100 } };
  assert.deepEqual(describeCard(id), ['Protection I', 'Heal 5% HP', 'Wait 1, Lasting 4']);
  const sealed = playCard(ready, 0, 0);
  assert.equal(ready.energy - sealed.energy, 3);
  assert.equal(sealed.player.statuses.protection, 0);
  assert.equal(sealed.pendingWaitPlays?.[0]?.resolvesOnTurn, ready.turn + 1);
  const after = startPlayerTurn(sealed);
  assert.equal(after.player.statuses.protection, 1);
  assert.equal(after.player.cardProtectionTurns, 2);
  assert.equal(after.player.hp, ready.player.hp + 5);
  assert.equal(after.lastingPlays?.[0]?.expiresOnTurn, after.turn + 4);
  let current = after;
  for (let tick = 1; tick < 4; tick++) {
    current = startPlayerTurn({ ...current, player: tickProtection({ ...current.player, hp: ready.player.hp }) });
    assert.equal(current.player.hp, ready.player.hp + 5);
    assert.equal(current.player.statuses.protection, 1);
    assert.equal(current.player.cardProtectionTurns, 2);
  }
  const expired = startPlayerTurn({ ...current, player: tickProtection({ ...current.player, hp: ready.player.hp }) });
  assert.equal(expired.player.hp, ready.player.hp);
  assert.equal(expired.player.statuses.protection, 1, 'the final pulse still has one full turn left');
  assert.equal(expired.player.cardProtectionTurns, 1);
  assert.equal(tickProtection(expired.player).statuses.protection, 0);
  assert.equal(expired.lastingPlays?.length, 0);
  assert.ok(!expired.removedPile.includes(id));
});

void test('Saint Ward grants and refreshes Protection while the player is at full HP', () => {
  const base = loadHand(['saintWard']);
  const initial = { ...base, player: { ...base.player, hp: base.player.maxHp } };
  assert.ok(canPlayCard(initial, 0));
  let state = playCard(initial, 0, 0);
  assert.equal(state.player.cardProtectionCasts ?? 0, 0);
  for (let pulse = 1; pulse <= 4; pulse++) {
    state = startPlayerTurn({ ...state, player: tickProtection(state.player) });
    assert.equal(state.player.hp, initial.player.maxHp);
    assert.equal(state.player.statuses.protection, 1);
    assert.equal(state.player.cardProtectionTurns, 2);
    assert.equal(state.player.cardProtectionCasts, pulse);
  }
  const expired = startPlayerTurn({ ...state, player: tickProtection(state.player) });
  assert.equal(expired.player.cardProtectionCasts, 4);
  assert.equal(expired.lastingPlays?.length, 0);
});

void test('Slow Recovery heals 3 on cast and on the next three turns, with no Use limit', () => {
  const id = 'slowRecovery';
  const ready = loadHand([id]);
  const low = { ...ready, player: { ...ready.player, hp: 50, maxHp: 200 } };
  assert.deepEqual(describeCard(id), ['Heal 3', 'Lasting 4']);
  assert.ok(!getCard(id).keywords.includes('fightUse'));
  let current = playCard(low, 0, 0);
  assert.equal(current.energy, ready.energy - 1);
  assert.equal(current.player.hp, 53);
  for (const hp of [56, 59, 62]) {
    current = startPlayerTurn(current);
    assert.equal(current.player.hp, hp);
  }
  current = startPlayerTurn(current);
  assert.equal(current.player.hp, 62);
});

void test('Regenerate Flesh heals 5% of max HP on cast and on the next three turns', () => {
  const id = 'regenerateFlesh';
  const ready = loadHand([id]);
  const low = { ...ready, player: { ...ready.player, hp: 50, maxHp: 200 } };
  assert.deepEqual(describeCard(id), ['Heal 5% HP', 'Lasting 4, Use 2/2']);
  let current = playCard(low, 0, 0);
  assert.equal(current.energy, ready.energy - 2);
  assert.equal(current.player.hp, 60);
  for (const hp of [70, 80, 90]) {
    current = startPlayerTurn(current);
    assert.equal(current.player.hp, hp);
  }
  current = startPlayerTurn(current);
  assert.equal(current.player.hp, 90);
  assert.equal(current.lastingPlays?.length, 0);
  assert.ok(current.discardPile.includes(id));
});

void test('Angel Heart Elixir heals 8% of max HP on cast and on the next nine turns', () => {
  const id = 'pilgrimStep';
  const ready = loadHand([id]);
  const low = { ...ready, player: { ...ready.player, hp: 30, maxHp: 200 } };
  assert.equal(getCard(id).name, 'Angel Heart Elixir');
  assert.equal(getCard(id).type, 'utility');
  assert.deepEqual(describeCard(id), ['Heal 8% HP', 'Lasting 10, Hold, Consume 2/2']);
  let current = playCard(low, 0, 0);
  assert.equal(current.energy, low.energy - 1);
  assert.equal(current.player.hp, 46);
  assert.equal(current.lastingPlays?.[0]?.expiresOnTurn, low.turn + 10);
  assert.equal(current.hand.includes(id), false);
  for (let tick = 1; tick < 10; tick++) {
    current = startPlayerTurn({ ...current, player: { ...current.player, hp: 30 } });
    assert.equal(current.player.hp, 46, `healing pulse ${tick + 1}`);
    assert.equal(current.removedPile.includes(id), false);
  }
  const expired = startPlayerTurn({ ...current, player: { ...current.player, hp: 30 } });
  assert.equal(expired.player.hp, 30);
  // Consume 2/2: the first cast leaves one more, so the card stays in the run.
  assert.equal(expired.removedPile.includes(id), false);
  assert.equal(expired.lastingPlays?.length, 0);
  const spent = playCard({ ...expired, hand: [id], energy: 10 }, 0, 0);
  const ended = Array.from({ length: 10 }).reduce<CombatState>(state => startPlayerTurn(state), spent);
  assert.ok(ended.removedPile.includes(id), 'the second cast consumes the copy');
  const old = { ...low, player: { ...low.player, legacyAngelHeart: true as const } };
  assert.deepEqual(describeCard(id, old.player), ['Heal 10% HP', 'Lasting 10, Hold, Consume 3/3']);
  assert.equal(playCard(old, 0, 0).player.hp, 50);
});

void test('Mend heals 10 percent of current maximum HP', () => {
  const ready = loadHand(['mend']);
  const base = { ...ready, player: { ...ready.player, maxHp: 120 } };
  const after = playCard(base, 0, 0);
  assert.ok(describeCard('mend').includes('Heal 10% HP'));
  assert.equal(after.player.hp - base.player.hp, 12);
});

void test('Eviscerate Angels immediately hits Backline or Aloft enemies randomly', () => {
  const id = 'processionOfKnives';
  const ready = loadHand([id]);
  const foe = { ...ready.heroes[0]!, hp: 250, maxHp: 250 };
  const formation = { ...ready, heroes: [
    foe,
    { ...foe, uid: foe.uid + 1, row: 'horizon' as const, col: 0 },
    { ...foe, uid: foe.uid + 2, row: 'back' as const, col: 2, statuses: { ...foe.statuses, aloft: 2 } },
    { ...foe, uid: foe.uid + 3, row: 'back' as const },
  ] };
  const released = playCard(formation, 0, 0);
  assert.equal(getCard(id).name, 'Eviscerate Angels');
  assert.deepEqual(describeCard(id), ['Damage 5', 'Target 13', 'Randomly', 'Backline, Aloft', 'Penetrate']);
  assert.equal(formation.energy - released.energy, 3);
  assert.ok(!released.pendingWaitPlays?.length);
  const [front, left, right, mid] = released.heroes;
  assert.equal(front?.hp, 250);
  assert.equal(mid?.hp, 250);
  assert.ok(left!.hp < 250 && right!.hp < 250, 'rerolls each hit across eligible targets');
  assert.equal(500 - left!.hp - right!.hp, 65);

  const far = { ...ready, heroes: [{ ...foe, row: 'horizon' as const }] };
  const focused = playCard(far, 0, 0);
  assert.equal(focused.travelRows, far.travelRows);
  assert.equal(focused.heroes[0]?.row, 'horizon');
  assert.equal(focused.heroes[0]?.hp, 185, 'a lone Backline enemy takes all thirteen hits');
  const flyer = formation.heroes[2]!;
  const flying = { ...ready, heroes: [{ ...flyer, guard: 80, statuses: { ...flyer.statuses, armor: 10, protection: 4 } }] };
  assert.equal(canPlayCard(flying, 0), true, 'an Aloft enemy outside the Backline is eligible');
  const againstDefense = playCard(flying, 0, 0).heroes[0];
  assert.equal(againstDefense?.hp, 185, 'Penetrate ignores Armor, Guard and Protection');
  assert.equal(againstDefense?.guard, 80);
  assert.equal(canPlayCard(ready, 0), false, 'cannot be played with no eligible Backline enemy');
});

void test('Grow Dragonscales retains its slot and grants Brace 10, Guard 10 and Reinforce 1', () => {
  const id = 'thunderBulwark';
  const card = getCard(id);
  assert.equal(card.name, 'Grow Dragonscales');
  assert.equal(card.rarity, 'legendary');
  assert.ok(describeCard(id).includes('Brace 10'));
  assert.ok(describeCard(id).includes('Guard 10'));
  assert.ok(describeCard(id).includes('Reinforce 1'));
  const ready = loadHand([id]);
  const after = playCard(ready, 0, 0);
  assert.equal(after.player.guard - ready.player.guard, 10);
  assert.equal(after.player.statuses.brace - ready.player.statuses.brace, 10);
  assert.equal(after.player.statuses.reinforce - ready.player.statuses.reinforce, 1);
});

void test('Adamantine Cloak grants Guard 10 and Armor 7', () => {
  const id = 'oathOfStone';
  assert.equal(getCard(id).name, 'Adamantine Cloak');
  assert.ok(describeCard(id).includes('Guard 10'));
  assert.ok(describeCard(id).includes('Armor 7'));
  const ready = loadHand([id]);
  const after = playCard(ready, 0, 0);
  assert.equal(after.player.statuses.armor - ready.player.statuses.armor, 7);
  assert.equal(after.player.guard - ready.player.guard, 10);
  assert.ok(after.removedPile.includes(id));
});

void test('Storm Piercer deals 5 Close Quarters damage and 20 Shock after Wait 1', () => {
  const ready = loadHand(['stormPiercer']);
  const target = ready.heroes[0]!;
  const sealed = playCard(ready, 0, target.uid);
  assert.equal(sealed.heroes[0]?.hp, target.hp);
  assert.equal(getCard('stormPiercer').waitTurns, 1);
  assert.equal(getCard('stormPiercer').pierceCount, 2);
  assert.equal(sealed.pendingWaitPlays?.[0]?.resolvesOnTurn, ready.turn + 1);
  const resolved = startPlayerTurn(sealed);
  assert.equal(resolved.heroes[0]?.hp, target.hp - 5);
  assert.equal(resolved.heroes[0]?.statuses.shock, 20);
});

void test('Storm Piercer carries Shock to each enemy it pierces', () => {
  const id = 'stormPiercer';
  const ready = loadHand([id]);
  const unit = ready.heroes[0]!;
  const line = [
    { ...unit, row: 'front' as const, col: 1 },
    { ...unit, uid: unit.uid + 1, row: 'back' as const, col: 1 },
    { ...unit, uid: unit.uid + 2, row: 'horizon' as const, col: 1 },
    { ...unit, uid: unit.uid + 3, row: 'back' as const, col: 0 },
  ];
  for (let rng = 1; rng <= 40; rng++) {
    const result = startPlayerTurn(playCard({ ...ready, heroes: line, rng }, 0, unit.uid));
    for (const enemy of result.heroes) {
      assert.equal(enemy.statuses.shock, enemy.hp < unit.hp ? 20 : 0);
    }
    assert.ok(result.heroes[3]!.hp < unit.hp, 'Piercing reaches into other columns');
    assert.equal(result.heroes[2]?.hp, unit.hp, 'past the Piercing count');
  }
});

void test('Quick Nock keeps its hit, grants Hone 1 and returns to hand once', () => {
  const ready = loadHand(['quickNock']);
  const target = ready.heroes[0]!;
  const fired = playCard(ready, 0, target.uid);
  assert.equal(fired.heroes[0]?.hp, 95);
  assert.equal(fired.player.statuses.hone, 1);
  assert.ok(fired.hand.includes('quickNock'));
  assert.ok(describeCard('quickNock').includes('Reload 1'));
  assert.ok(!playCard(fired, 0, target.uid).hand.includes('quickNock'));
});

void test('Hit and Run deals three in Close Quarters, grants Rush 1 and repeats once', () => {
  const id = 'rimeArrow';
  const ready = loadHand([id]);
  const target = ready.heroes[0]!;
  assert.equal(getCard(id).name, 'Hit and Run');
  assert.deepEqual(describeCard(id), ['Damage 6', 'Rush 1', 'Reload 1']);
  const first = playCard(ready, 0, target.uid);
  assert.equal(first.heroes[0]?.hp, 97);
  assert.equal(first.heroes[0]?.statuses.frost, 0);
  assert.equal(first.player.statuses.rush, 1);
  assert.equal(first.energy, ready.energy - 1);
  assert.deepEqual(first.hand, [id]);
  assert.ok(!playCard(first, 0, target.uid).hand.includes(id));
});

void test('Watchtower Volley gains Rush 1 and can be replayed once for one Energy', () => {
  const id = 'watchtowerVolley';
  const ready = loadHand([id]);
  const target = ready.heroes[0]!;
  const fired = playCard(ready, 0, target.uid);
  assert.equal(fired.player.statuses.rush, 1);
  assert.equal(fired.energy, ready.energy - 1);
  assert.deepEqual(fired.hand, [id]);
  assert.ok(describeCard(id).includes('Reload 1'));
  assert.ok(!describeCard(id).some(line => line.includes('Repeat Cost')));
  const repeated = playCard(fired, 0, target.uid);
  assert.equal(repeated.energy, fired.energy - 1);
  assert.equal(repeated.player.statuses.rush, 2);
  assert.ok(!repeated.hand.includes(id));
});

void test('Thornwind grants Rush instead of backing up, while Rolling Quiver no longer grants Hone', () => {
  const ready = loadHand(['thornwind']);
  const after = playCard(ready, 0, ready.heroes[0]!.uid);
  assert.equal(after.player.statuses.rush, 1);
  assert.equal(after.travelRows, ready.travelRows);
  assert.ok(after.hand.includes('thornwind'));
  assert.deepEqual(describeCard('rollingQuiver'), ['Damage 6', 'ALL units']);
});

void test('Grappling Hook has 4 base damage and charges up to two rows without a movement payment', () => {
  const id = 'graveyardFletching';
  const ready = loadHand([id]);
  const foe = ready.heroes[0]!;
  assert.equal(getCard(id).name, 'Grappling Hook');
  assert.deepEqual(describeCard(id), ['Damage 4', 'Charge 2']);
  const fromBack = { ...ready, heroes: [{ ...foe, row: 'horizon' as const }] };
  const hooked = playCard(fromBack, 0, foe.uid);
  assert.equal(hooked.energy, ready.energy - 1);
  assert.equal(hooked.heroes[0]?.row, 'front');
  assert.equal(hooked.travelRows, 2);
  assert.equal(hooked.lastMovement, ready.lastMovement);
  const blocked = playCard(ready, 0, foe.uid);
  assert.equal(blocked.heroes[0]?.hp, 98);
  assert.equal(blocked.travelRows, ready.travelRows);
});

void test('Horizon Puncture keeps its knockback and bypasses Invincible', () => {
  const id = 'horizonPuncture';
  const ready = loadHand([id]);
  const target = ready.heroes[0]!;
  const after = playCard({ ...ready, heroes: [{ ...target, guard: 20, statuses: { ...target.statuses, armor: 8, protection: 1, invincible: 3 } }] }, 0, target.uid);
  assert.ok(describeCard(id).includes('Penetrate'));
  assert.equal(after.heroes[0]?.statuses.invincible, 3);
  assert.equal(after.heroes[0]?.row, 'back');
  assert.equal(after.heroes[0]?.guard, 20);
  assert.equal(after.heroes[0]?.hp, 92);
});

void test('Gravewind Ballista knocks its main target back two rows and keeps Piercing 2', () => {
  const id = 'gravewindBallista';
  const ready = loadHand([id]);
  const card = getCard(id);
  assert.equal(card.pierceCount, 2);
  assert.ok(describeCard(id).includes('Knockback 2'));
  const after = playCard(ready, 0, ready.heroes[0]!.uid);
  assert.equal(after.heroes[0]?.row, 'horizon');
});

void test('Heavy Bolt spends one Energy, has 10 base damage and knocks back one row', () => {
  const id = 'emberlessShaft';
  const ready = loadHand([id]);
  const card = getCard(id);
  assert.equal(card.name, 'Heavy Bolt');
  assert.deepEqual(describeCard(id), ['Damage 10', 'Knockback 1']);
  const after = playCard(ready, 0, ready.heroes[0]!.uid);
  assert.equal(ready.energy - after.energy, 1);
  assert.equal(after.heroes[0]?.row, 'back');
  assert.equal(after.heroes[0]?.hp, 93); // Five Close Quarters damage plus Knockback impact.
  assert.equal(after.player.statuses.hone, 0);
});

void test('Angelkiller Bolt costs 5, pierces five enemies behind, and lands at once with Strained 2', () => {
  const id = 'sunspike';
  const card = getCard(id);
  assert.equal(card.name, 'Angelkiller Bolt');
  assert.equal(card.cost, 5);
  assert.equal(card.pierceCount, 5);
  assert.deepEqual(describeCard(id), ['Damage 100', 'Strained 2', 'Piercing 5, Longrange']);
  const ready = { ...loadHand([id]), energy: 5 };
  const front = { ...ready.heroes[0]!, col: 1, hp: 400, maxHp: 400 };
  const beside = { ...front, uid: front.uid + 1, col: 0 };
  // Six enemies behind the target: Piercing 5 reaches all but one.
  const behind = (['back', 'horizon'] as const).flatMap((row, r) =>
    [0, 1, 2].map(col => ({ ...front, uid: front.uid + 2 + r * 3 + col, row, col })));
  const formation = { ...ready, heroes: [front, beside, ...behind] };
  // No Wait: the bolt resolves on the play itself.
  const after = playCard(formation, 0, front.uid);
  assert.equal(ready.energy - after.energy, 5);
  assert.equal(after.pendingWaitPlays?.length ?? 0, 0);
  assert.equal(after.player.statuses.strained, 2);
  const hpOf = (uid: number) => after.heroes.find(unit => unit.uid === uid)!.hp;
  assert.ok(hpOf(front.uid) < 400, 'the target is hit');
  assert.equal(hpOf(beside.uid), 400, 'a unit beside the target is not behind it');
  assert.equal(behind.filter(unit => hpOf(unit.uid) < 400).length, 5);
});

void test('Furnace Gust doubles all existing enemy Burn and Cinder Ward gains 7 Guard', () => {
  const id = 'furnaceGust';
  const ready = loadHand([id, 'cinderWard']);
  assert.equal(getCard(id).rarity, 'rare');
  assert.deepEqual(describeCard(id), ['Double Burn', 'ALL units']);
  const front = { ...ready.heroes[0]!, statuses: { ...ready.heroes[0]!.statuses, burn: 4 } };
  const back = { ...front, uid: front.uid + 1, row: 'back' as const, statuses: { ...front.statuses, burn: 7 } };
  const zero = { ...front, uid: front.uid + 2, col: 2, statuses: { ...front.statuses, burn: 0 } };
  const result = playCard({ ...ready, heroes: [front, back, zero] }, 0, -1);
  assert.equal(result.energy, ready.energy - 3);
  assert.deepEqual(result.heroes.map(unit => unit.statuses.burn), [8, 14, 0]);
  assert.deepEqual(result.heroes.map(unit => unit.hp), [100, 100, 100]);
  assert.equal(getCard('cinderWard').rarity, 'common');
  assert.deepEqual(describeCard('cinderWard'), ['Cleanse 1', 'Guard 7']);
  assert.equal(playCard(result, 0, -1).player.guard, 7);
});

void test('Fire Spear costs 2 and applies Burn 7 to its target and one enemy behind', () => {
  const id = 'looseSpark';
  const ready = loadHand([id]);
  const front = { ...ready.heroes[0]!, col: 1 };
  const mid = { ...front, uid: front.uid + 1, row: 'back' as const };
  const far = { ...front, uid: front.uid + 2, row: 'horizon' as const };
  const outside = { ...front, uid: front.uid + 3, col: 0 };
  const after = playCard({ ...ready, heroes: [front, mid, far, outside] }, 0, front.uid);
  assert.equal(getCard(id).name, 'Fire Spear');
  assert.deepEqual(describeCard(id), ['Burn 7', 'Piercing 1']);
  assert.equal(after.energy, ready.energy - 2);
  assert.deepEqual(after.heroes.map(unit => unit.statuses.burn), [7, 7, 0, 0]);
});

void test("Wraith's Flamelance costs 5, channels 3, and applies Burn down its column when released", () => {
  const id = 'wraithFlamelance';
  const card = getCard(id);
  assert.equal(card.rarity, 'legendary');
  assert.deepEqual(describeCard(id), ['Devour All Burn', 'Burn X', '& Total Burn', 'Piercing 3, Channel 3']);
  const ready = loadHand([id]);
  const front = { ...ready.heroes[0]!, col: 1, statuses: { ...ready.heroes[0]!.statuses, burn: 8 } };
  const mid = { ...front, uid: front.uid + 1, row: 'back' as const, statuses: { ...front.statuses, burn: 2 } };
  const far = { ...front, uid: front.uid + 2, row: 'horizon' as const, statuses: { ...front.statuses, burn: 0 } };
  const outside = { ...front, uid: front.uid + 3, col: 0 };
  const reserve = { ...front, uid: front.uid + 4, inReserve: true };
  const formation = { ...ready, heroes: [front, mid, far, outside, reserve] };
  const burn = flamelanceBurnTotal(formation.heroes);
  assert.equal(describeCard(id, ready.player, undefined, 0, [], undefined, burn)[1], 'Burn 18');
  assert.equal(describeCard(id, ready.player, undefined, 0, [], undefined, 0)[1], 'Burn 0');
  const played = playCard(formation, 0, front.uid);
  assert.equal(played.energy, ready.energy - 5);
  assert.equal(played.pendingWaitPlays?.length, 1);
  // The channel seal reads the Burn it will gather, live from the board.
  assert.equal(liveGatheredBurn(id, played), 18);
  // Hasted at once: no Channel bonus, the plain recast.
  const fired = skipWait({ ...played, energy: 10 }, played.pendingWaitPlays![0]!.id);
  assert.deepEqual(fired.heroes.map(unit => unit.statuses.burn), [18, 18, 18, 0, 8]);
  assert.deepEqual(fired.heroes.map(unit => unit.hp), [82, 82, 82, 100, 100]);
  // Channelled two turns: the gathered Burn grows with the Channel, and the seal agrees.
  const spell = played.pendingWaitPlays![0]!;
  const later = { ...played, energy: 10, turn: played.turn + 2 };
  const grown = liveGatheredBurn(id, later, channelPercentOf(spell, later.turn))!;
  assert.ok(grown > 18);
  assert.equal(skipWait(later, spell.id).heroes[0]!.statuses.burn, grown);
});

void test('Thunderhead Arrow costs 2 and deals 9 damage with Shock 5 and Piercing 1', () => {
  const id = 'thunderheadArrow';
  assert.equal(cardCost(id, 0), 2);
  assert.equal(getCard(id).pierceCount, 1);
  assert.deepEqual(describeCard(id), ['Damage 9', 'Shock 5', 'Piercing 1']);
});

void test('Ebb and Flow hits, Backsteps, and Parries; only Momentum draws', () => {
  const id = 'ebbAndFlow';
  const initial = loadHand([id]);
  const ready = { ...initial, drawPile: ['backhand', 'darkCloak'] as CardId[] };
  const enemy = ready.heroes[0]!;
  assert.deepEqual(describeCard(id), ['Damage 12', 'Backstep', 'Parry 1', 'Draw 2', 'If Momentum']);
  const steps = playCardSteps(ready, 0, enemy.uid);
  assert.equal(steps[0]?.heroes[0]?.hp, enemy.hp - 12);
  const without = steps.at(-1)!;
  assert.equal(without.player.statuses.parry, 1);
  assert.equal(without.hand.length, 0);
  assert.equal(without.player.statuses.rush, 0);
  const withMomentum = { ...ready, player: { ...ready.player, statuses: { ...ready.player.statuses, momentum: 1 } } };
  assert.deepEqual(playCard(withMomentum, 0, enemy.uid).hand, ['backhand', 'darkCloak']);
  const legacy = { ...ready.player, legacyScytheEbb: true as const };
  assert.deepEqual(describeCard(id, legacy), ['Backstep', 'Rush 2', 'Damage 12', 'Draw 2', 'If Momentum']);
});

void test('Return of the Scythe pulls Midline or damages Frontline without charging', () => {
  const id = 'returnOfTheScythe';
  const ready = loadHand([id]);
  const front = ready.heroes[0]!;
  const mid = { ...front, row: 'back' as const, col: 0, uid: front.uid + 1 };
  const far = { ...front, row: 'horizon' as const, col: 1, uid: front.uid + 2 };
  const board = { ...ready, heroes: [front, mid, far] };
  assert.deepEqual(describeCard(id), ['Pull 1', '↳ Midline', 'Damage 10', '↳ Frontline']);
  assert.deepEqual(targetsFor(board, id, 0).map(hero => hero.uid), [front.uid, mid.uid]);

  const pulled = playCard(board, 0, mid.uid);
  assert.equal(pulled.heroes.find(hero => hero.uid === mid.uid)?.row, 'front');
  assert.equal(pulled.heroes.find(hero => hero.uid === mid.uid)?.hp, mid.hp);
  assert.equal(pulled.heroes.find(hero => hero.uid === front.uid)?.hp, front.hp);
  assert.equal(pulled.energy, board.energy - 2);

  const struck = playCard(board, 0, front.uid);
  assert.equal(struck.heroes.find(hero => hero.uid === front.uid)?.hp, front.hp - 10);
  assert.equal(struck.heroes.find(hero => hero.uid === mid.uid)?.row, 'back');
  assert.equal(playCard(board, 0, far.uid), board, 'cannot select Backline or silently retarget');

  const old = { ...ready.player, legacyScytheEbb: true as const };
  assert.deepEqual(describeCard(id, old), ['Pull 1', 'Damage 10', 'Charge']);
});

void test('Hookblade pulls two rows, Harrowstep grants Parry, and Grave Draw draws instead of pulling', () => {
  const hook = loadHand(['hookblade']);
  const rear = { ...hook.heroes[0]!, row: 'horizon' as const, homeRow: 'horizon' as const };
  const hooked = { ...hook, heroes: [rear] };
  assert.deepEqual(describeCard('hookblade'), ['Pull 2', 'Damage 7']);
  assert.ok(targetsFor(hooked, 'hookblade', 0).some(unit => unit.uid === rear.uid));
  const pulled = playCard(hooked, 0, rear.uid);
  assert.equal(pulled.heroes[0]?.row, 'front');
  assert.ok(pulled.heroes[0]!.hp < rear.hp);

  const harrow = loadHand(['harrowstep']);
  assert.ok(describeCard('harrowstep').includes('Parry 1'));
  assert.ok(describeCard('harrowstep').includes('Charge'));
  assert.ok(!describeCard('harrowstep').some(line => line.startsWith('Pull')));
  const advanced = playCard(harrow, 0, harrow.heroes[0]!.uid);
  assert.equal(advanced.player.statuses.parry, 1);
  assert.equal(advanced.energy, harrow.energy - 2);

  const draw = { ...loadHand(['graveDraw']), drawPile: ['backhand'] as CardId[] };
  assert.deepEqual(describeCard('graveDraw'), ['Damage 5', 'Draw 1']);
  const drawn = playCard(draw, 0, draw.heroes[0]!.uid);
  assert.ok(drawn.hand.includes('backhand'));
  assert.equal(drawn.energy, draw.energy);

  const legacy = { ...hook.player, legacyCardTuning: true as const };
  assert.ok(describeCard('hookblade', legacy).includes('Pull 1'));
  assert.ok(describeCard('harrowstep', legacy).includes('Pull 1'));
  assert.ok(describeCard('graveDraw', legacy).includes('Pull 1'));
  assert.deepEqual(describeCard('fangFirst'), ['Charge 2', 'Damage 5', 'Draw 1', 'If Momentum']);
  assert.ok(describeCard('fangFirst', legacy).includes('Backstep'));
  assert.ok(!targetsFor({ ...hooked, player: legacy }, 'hookblade', 0).some(unit => unit.uid === rear.uid));
});

void test('Chaos Barrage pays once and rolls six separate, replayable combat effects', () => {
  const id = 'chaosBarrage';
  const card = getCard(id);
  assert.equal(card.name, 'Chaos Barrage');
  assert.equal(card.cost, 1);
  assert.equal(card.type, 'range');
  assert.equal(card.projectile, 'arrow');
  assert.deepEqual(describeCard(id), ['Damage 2', 'Random 3', 'Hit 6', 'Reload 2']);
  assert.match(GLOSSARY.Random!.description, /Does not roll card modifiers like Wait/);
  const ready = loadHand([id]);
  const steps = playCardSteps(ready, 0, 0);
  assert.deepEqual(steps, playCardSteps(ready, 0, 0));
  assert.equal(steps.length, 13, 'six base damage beats and six rolls, then cleanup');
  const target = ready.heroes[0]!;
  assert.equal(steps[0]!.heroes[0]!.hp, target.hp - cardHitOn(target, 2, card));
  const old = { ...ready, player: { ...ready.player, legacyCardTuning: true as const } };
  assert.deepEqual(describeCard(id, old.player), ['Damage 3', 'Random 3', 'Hit 6', 'Reload 2']);
  assert.equal(playCardSteps(old, 0, 0)[0]!.heroes[0]!.hp, target.hp - 3);
  for (let i = 0; i < 12; i += 2) {
    const before = i === 0 ? ready : steps[i - 1]!;
    const unit = before.heroes[0]!;
    assert.ok(steps[i]!.heroes[0]!.hp < unit.hp, 'base damage before roll ' + (i / 2 + 1));
  }
  const result = playCard(ready, 0, 0);
  assert.equal(result.energy, 9);
  assert.deepEqual(result.hand, [id]);
  assert.equal(repeatsRemaining(result, id), 1);
  assert.equal(result.pendingWaitPlays?.length ?? 0, 0);
  assert.equal(result.lastingPlays?.length ?? 0, 0);
  assert.ok(result.heroes[0]!.hp < ready.heroes[0]!.hp);
  const limited = { ...ready, player: { ...ready.player, statuses: { ...ready.player.statuses, hitLimit: 1 } } };
  assert.equal(playCardSteps(limited, 0, 0).length, 3);
});

void test('Chaos Barrage directs its base hits and hostile rolls to the selected enemy', () => {
  const id = 'chaosBarrage';
  const combat = startCombat({ hp: 60, maxHp: 60, deck: [], heroIds: ['squire', 'archer'], might: 1, seed: 6 });
  const heroes = combat.heroes.map(unit => ({ ...unit, hp: 1000, maxHp: 1000 }));
  const ready: CombatState = { ...combat, heroes, hand: [id], energy: 4 };
  const [first, chosen] = heroes;
  assert.ok(first && chosen);
  assert.deepEqual(targetsFor(ready, id, 0).map(unit => unit.uid).sort(), [first.uid, chosen.uid].sort());
  const steps = playCardSteps(ready, 0, chosen.uid);
  const result = steps.at(-1)!;
  assert.ok(steps.every(step => step.heroes[0] === first), 'no roll shifts to the unselected enemy');
  assert.ok(result.heroes[1]!.hp < chosen.hp);
});

void test('Chaos Barrage returns twice in the same slot and costs 1 Energy on each cast', () => {
  const id = 'chaosBarrage';
  const ready = loadHand(['backhand', id, 'darkCloak']);
  let state: CombatState = { ...ready, heroes: ready.heroes.map(unit => ({ ...unit, hp: 1000, maxHp: 1000 })) };
  for (let cast = 1; cast <= 3; cast++) {
    assert.ok(canPlayCard(state, state.hand.indexOf(id)));
    const remaining = repeatsRemaining(state, id);
    const printed = describeCard(id, undefined, undefined, 0, [], remaining).filter(line => line.startsWith('Reload'));
    assert.deepEqual(printed, cast < 3 ? ['Reload ' + (3 - cast)] : []);
    const next = playCard(state, state.hand.indexOf(id), 0);
    assert.equal(next.energy, state.energy - 1);
    if (cast <= 2) {
      assert.deepEqual(next.hand.slice(0, 3), ['backhand', id, 'darkCloak']);
      assert.equal(repeatsRemaining(next, id), 2 - cast);
    }
    state = next;
  }
  assert.ok(!state.hand.includes(id));
  assert.deepEqual(state.discardPile, [id]);
});

void test('Random can roll damage types, elemental damage, afflictions, debuffs, buffs, Guard and Draw', () => {
  const pool = randomOutcomes(3);
  const kinds = new Set(pool.map(outcome => outcome.effect.kind));
  assert.deepEqual([...kinds], ['damage', 'heal', 'burn', 'frost', 'shock', 'bleed', 'poison', 'hex', 'vex', 'weaken', 'pin', 'malaise', 'disrupt', 'buff', 'guard', 'draw']);
  const profiles = pool.flatMap(roll => roll.profile ? [roll.profile] : []);
  assert.deepEqual([...new Set(profiles.map(profile => profile.type))], ['melee', 'range', 'magic']);
  assert.deepEqual(profiles.flatMap(profile => profile.element ? [profile.element] : []), ['fire', 'ice', 'lightning']);

  const id = 'chaosBarrage';
  const ready = loadHand([id]);
  let gainedGuard = false;
  let drewCards = false;
  let gainedBuff = false;
  for (let seed = 1; seed <= 80; seed++) {
    const { rng } = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire'], might: 1, seed });
    const result = playCard({ ...ready, rng, drawPile: ['backhand', 'backhand', 'backhand'] }, 0, 0);
    gainedGuard ||= result.player.guard > ready.player.guard;
    drewCards ||= result.hand.includes('backhand');
    gainedBuff ||= result.timedBuffs.some(buff => buff.duration === 'turn');
  }
  assert.ok(gainedGuard && drewCards && gainedBuff);
});

void test('Demon Army Volley waits one turn, then fires nine random hits per turn for three turns', () => {
  const id = 'winterbindArrow';
  const card = getCard(id);
  assert.equal(card.name, 'Demon Army Volley');
  assert.equal(card.cost, 3);
  assert.equal(card.type, 'range');
  assert.equal(card.rarity, 'legendary');
  assert.equal(card.element, undefined);
  assert.deepEqual(card.effects, [{ kind: 'damage', amount: 9, hits: 9, target: 'random' }]);
  assert.deepEqual(describeCard(id), ['Damage 9', 'Target 9', 'Randomly', 'Wait 1, Lasting 3']);
  const hand = loadHand([id]);
  const ready = { ...hand, heroes: hand.heroes.map(unit => ({ ...unit, hp: 1000, maxHp: 1000 })) };
  const damage = 9 * cardHitOn(ready.heroes[0]!, 9, card);
  let after = playCard(ready, 0, 0);
  assert.equal(ready.energy - after.energy, 3);
  assert.equal(after.pendingWaitPlays?.[0]?.resolvesOnTurn, ready.turn + 1);
  for (let turns = 0; turns < 4; turns += 1) {
    if (turns > 0) after = startPlayerTurn(after);
    assert.equal(after.heroes[0]?.hp, 1000 - turns * damage, 'turn offset ' + turns);
    assert.equal(after.heroes[0]?.statuses.frost, 0);
  }
  assert.equal(after.lastingPlays?.length, 1);
  const expired = startPlayerTurn(after);
  assert.equal(expired.heroes[0]?.hp, after.heroes[0]?.hp);
  assert.equal(expired.lastingPlays?.length, 0);
});

void test('Land of Storms applies three Shock charges that can trigger a burst', () => {
  const id = 'stormBrand';
  const card = getCard(id);
  assert.equal(card.name, 'Land of Storms');
  assert.ok(!describeCard(id).includes('Unique'));
  assert.equal(card.element, 'lightning');
  assert.equal(card.cost, 3);
  assert.equal(card.waitTurns, 1);
  assert.deepEqual(card.effects, [{ kind: 'shock', amount: 10, hits: 3, target: 'random' }]);
  assert.ok(describeCard(id).includes('Shock 10'));
  assert.ok(describeCard(id).includes('Target 3'));
  assert.ok(describeCard(id).includes('Randomly'));
  const start = loadHand([id]);
  const ready = { ...start, heroes: start.heroes.map(h => ({ ...h, hp: 1000, maxHp: 1000 })) };
  const sealed = playCard(ready, 0, 0);
  assert.equal(sealed.heroes[0]?.statuses.shock, 0);
  let after = startPlayerTurn(sealed);
  // Channel 1 grows each Shock 10 by 25% (13).
  for (const [index, [shock, hp]] of [[19, 922], [29, 806], [34, 670], [34, 670]].entries()) {
    if (index > 0) after = startPlayerTurn(after);
    assert.equal(after.heroes[0]?.hp, hp);
    assert.equal(after.heroes[0]?.statuses.shock, shock);
  }
  assert.equal(after.lastingPlays?.length, 0);
});

void test('Black Hour lands one 65-damage blast when hasted, and x1.25 compounding over a full Channel 5', () => {
  const id = 'blackHour';
  const initial = loadHand([id]);
  const ready = { ...initial, waveArrival: false, heroes: initial.heroes.map(enemy => ({ ...enemy, hp: 1000, maxHp: 1000 })) };
  const sealed = playCard(ready, 0, 0);
  assert.equal(sealed.player.hpPaid ?? 0, 0);
  assert.equal(sealed.player.statuses.bleed, 0);
  const spell = sealed.pendingWaitPlays?.[0];
  assert.ok(spell);
  let manualHits: number[] = [];
  const hasted = skipWait({ ...sealed, energy: 99 }, spell.id, undefined, states => { manualHits = states.map(step => step.heroes[0]!.hp); });
  assert.equal(hasted.player.hpPaid ?? 0, 0, 'Black Hour costs no HP');
  assert.deepEqual(manualHits, [935]);
  let beforeRelease = sealed;
  for (let turn = 1; turn < 5; turn++) beforeRelease = startPlayerTurn(beforeRelease);
  const opening = endTurnSteps(beforeRelease).at(-1)!;
  // One hit needs no staggered impact frames; five channeled turns compound x1.25 each (+205%, 65 -> 198).
  assert.equal(opening.state.heroes[0]?.hp, 802);
  assert.equal(opening.state.player.hpPaid ?? 0, 0);
});

void test('single-hit Lasting curse cards (Cursed Doll, Panic) still report their pulse for banshees and sounds', () => {
  for (const id of ['bloodTithe', 'winterTithe'] as const) {
    const ready = loadHand([id]);
    const played = playCard({ ...ready, waveArrival: false, energy: 9 }, 0, ready.heroes[0]!.uid);
    const next = endTurnSteps(played).at(-1)!;
    const pulse = next.lastingPulses?.find(beat => beat.cardId === id);
    assert.ok(pulse, id);
    assert.ok(pulse.impacts.length >= 1);
  }
});

void test('Demon Army Volley and Land of Storms retain ordered impacts on release and Lasting pulses', () => {
  for (const [id, hits] of [['winterbindArrow', 9], ['stormBrand', 3]] as const) {
    const ready = loadHand([id]);
    const unit = ready.heroes[0]!;
    const heroes = [0, 1, 2].map(col => ({ ...unit, uid: unit.uid + col, col, hp: 1000, maxHp: 1000 }));
    let sealed = playCard({ ...ready, waveArrival: false, heroes }, 0, 0);
    for (let i = 1; i < getCard(id).waitTurns!; i++) sealed = endTurn(sealed);
    const opening = endTurnSteps(sealed).at(-1)!;
    assert.equal(opening.waitReleases?.[0]?.impacts?.length, hits);
    const next = endTurnSteps(opening.state).at(-1)!;
    const pulse = next.lastingPulses?.[0];
    assert.ok(pulse);
    const pulses = pulse.impacts;
    assert.equal(pulses.length, hits);
    const last = endTurnSteps(next.state).at(-1)!;
    assert.equal(last.lastingPulses?.[0]?.impacts.length, hits, 'all shots fire on the third volley');
    assert.equal(endTurnSteps(last.state).at(-1)?.lastingPulses?.length ?? 0, 0, 'no phantom fourth volley');
    const value = (enemy: HeroUnit) => id === 'stormBrand' ? enemy.statuses.shock : enemy.damageTaken;
    for (const [index, impact] of pulses.entries()) {
      const before: CombatState = pulses[index - 1] ?? pulse.before;
      const targets = impact.heroes.filter(enemy => value(enemy) > value(before.heroes.find(previous => previous.uid === enemy.uid)!));
      assert.equal(targets.length, 1);
      if (id === 'stormBrand') assert.equal(targets[0]!.statuses.shock - before.heroes.find(enemy => enemy.uid === targets[0]!.uid)!.statuses.shock, 13);
    }
  }
});

void test('Thunder Assembly rolls three strikes independently and applies Shock 10 only to struck enemies', () => {
  const ready = loadHand(['thunderAssembly']);
  const solo = playCard(ready, 0, -1);
  assert.equal(solo.heroes[0]?.hp, 42);
  assert.equal(solo.heroes[0]?.statuses.shock, 20);
  assert.equal(solo.pendingWaitPlays?.length ?? 0, 0);
  const front = ready.heroes[0]!;
  const partner = { ...front, uid: front.uid + 1 };
  const outcomes = Array.from({ length: 32 }, (_, i) => playCard({ ...ready, rng: i * 7919 + 1, heroes: [front, partner] }, 0, -1));
  for (const result of outcomes) {
    assert.equal(result.heroes.reduce((sum, h) => sum + 100 - h.hp - (h.shockDamageTaken ?? 0), 0), 18);
    for (const h of result.heroes) {
      const hits = (100 - h.hp - (h.shockDamageTaken ?? 0)) / 6;
      assert.equal(h.statuses.shock, [0, 10, 10, 20][hits]);
    }
  }
  assert.ok(outcomes.some(result => result.heroes.some(h => h.statuses.shock === 20)), 'may roll all three strikes onto one enemy');
});

void test('Nightshade Dance rolls each of nine strikes independently across all eligible enemies', () => {
  assert.deepEqual(describeCard('nightshadeDance'), ['Damage 1', 'Target 9', 'All Randomly', 'Poison 3', 'Penetrate']);
  assert.equal(targetRuleOf('nightshadeDance'), 'none');
  assert.equal(GLOSSARY['All Randomly']?.category, 'modifier');
  const ready = loadHand(['nightshadeDance']);
  const unit = ready.heroes[0]!;
  const front = { ...unit, guard: 20, statuses: { ...unit.statuses, armor: 5 } };
  const mid = { ...unit, uid: unit.uid + 1, row: 'back' as const };
  const back = { ...unit, uid: unit.uid + 2, row: 'horizon' as const };
  const hidden = { ...unit, uid: unit.uid + 3, statuses: { ...unit.statuses, cloak: 1 } };
  const reserve = { ...unit, uid: unit.uid + 4, inReserve: true as const };
  const battle = { ...ready, heroes: [front, mid, back, hidden, reserve] };
  const after = playCard(battle, 0, -1);
  const distribute = (state: CombatState) => [front, mid, back].map(unit => unit.hp - state.heroes.find(h => h.uid === unit.uid)!.hp);
  const hits = distribute(after);
  assert.equal(hits.reduce((total, count) => total + count, 0), 9);
  assert.deepEqual(after.heroes.slice(0, 3).map(h => h.statuses.poison), hits.map(n => n * 3));
  const past = { ...battle, player: { ...battle.player, legacyRushNightshade: true as const } };
  assert.ok(describeCard('nightshadeDance', past.player).includes('Poison 4'));
  assert.deepEqual(playCard(past, 0, -1).heroes.slice(0, 3).map(h => h.statuses.poison), hits.map(n => n * 4));
  const patterns = Array.from({ length: 40 }, (_, i) => distribute(playCard({ ...battle, rng: i * 7919 + 1 }, 0, -1)));
  assert.ok(patterns.some(counts => counts.includes(0) && counts.some(n => n >= 3)), 'may skip enemies and concentrate strikes');
  for (const index of [0, 1, 2]) assert.ok(patterns.some(counts => counts[index]! > 0), 'every eligible lane is in the pool');
  assert.equal(after.heroes[0]?.guard, 20);
  assert.equal(after.heroes[0]?.statuses.armor, 5);
  for (const target of [hidden, reserve]) {
    const unchanged = after.heroes.find(h => h.uid === target.uid)!;
    assert.equal(unchanged.hp, target.hp);
    assert.equal(unchanged.statuses.poison, 0);
  }
  assert.equal(canPlayCard({ ...battle, heroes: [hidden, reserve] }, 0), false);
  const impacts = (rng: number) => {
    const seen = new Set<number>();
    return playCardSteps({ ...battle, rng }, 0, -1).flatMap(step => step.heroes.filter(h => {
      if (!h.damageTaken || seen.has(h.uid)) return false;
      seen.add(h.uid);
      return true;
    }).map(h => h.uid)).join(',');
  };
  assert.equal(impacts(11), impacts(11));
  assert.ok(new Set(Array.from({ length: 20 }, (_, i) => impacts(i + 1))).size > 1);

  const solo = playCard({ ...ready, heroes: [front] }, 0, -1).heroes[0]!;
  assert.equal(solo.hp, front.hp - 9);
  assert.equal(solo.statuses.poison, 27);
  const fragile = { ...mid, hp: 1 };
  const afterKill = playCard({ ...ready, heroes: [front, fragile] }, 0, -1);
  assert.equal(afterKill.heroes[0]?.hp, front.hp - 8);
  const crowd = Array.from({ length: 11 }, (_, i) => ({ ...front, uid: front.uid + i }));
  const capped = playCard({ ...ready, heroes: crowd }, 0, -1);
  assert.equal(capped.heroes.reduce((sum, h) => sum + front.hp - h.hp, 0), 9);
  assert.ok(capped.heroes.filter(h => h.hp === front.hp && h.statuses.poison === 0).length >= 2);
  assert.ok(capped.heroes.every(h => h.statuses.poison === (front.hp - h.hp) * 3));
  // Reflex dodges only with Light Feet ranks (5 ranks = 25%).
  const dodger = { ...back, skillPicks: Array.from({ length: 5 }, () => ({ branch: 0, tier: 1, slot: 1 })), statuses: { ...back.statuses, reflex: 1 } };
  const againstDodge = Array.from({ length: 80 }, (_, i) => playCard({ ...ready, rng: i * 7919 + 1, heroes: [front, dodger] }, 0, -1));
  assert.ok(againstDodge.some(state => state.heroes.reduce((sum, h) => sum + 100 - h.hp, 0) < 9), 'the fixture includes a confirmed evade');
  for (const state of againstDodge) {
    const struck = state.heroes.find(h => h.uid === dodger.uid)!;
    assert.equal(struck.statuses.poison, (dodger.hp - struck.hp) * 3, 'missed strikes do not apply Poison');
  }
});

void test('Imbue can exceed three Legendaries, each with two or three effects', () => {
  const legends = decksetPoolOf('imbueSet').filter(id => getCard(id).rarity === 'legendary');
  assert.equal(legends.length, 9);
  for (const id of legends) {
    assert.equal(getCard(id).pool, 'neutral');
    const modifiers = getCard(id).effects.reduce((count, effect) => count + (effect.kind !== 'imbue' ? 0 : effect.gift.kind === 'damageTrade' ? 2 : 1), 0);
    // Life Thread lost its Hold gift when Hold was removed from every card.
    assert.ok((id === 'lifeThread' ? [1] : [2, 3]).includes(modifiers), id);
  }
});

void test('Thin Edge and Hollow Edge trade printed Energy for lower direct damage on the same copy', () => {
  for (const [id, rarity, price, discount, percent, expected] of [
    ['thinEdge', 'epic', 3, 1, 10, 9], ['hollowEdge', 'legendary', 4, 2, 20, 8],
  ] as const) {
    const ready = loadHand([id, 'strike', 'strike', 'boneWard']);
    const start = { ...ready, player: { ...ready.player, statuses: { ...ready.player.statuses, wrath: 4 } } };
    assert.equal(getCard(id).rarity, rarity);
    assert.deepEqual(describeCard(id), [`Energy Cost -${discount}`, `Direct Damage -${percent}%`, 'Destroy']);
    assert.deepEqual(imbueSlotsFor(start, 0), [1, 2]);
    const installed = playCard(start, 0, -1, undefined, 1);
    assert.equal(installed.energy, start.energy - price);
    assert.deepEqual(installed.removedPile, [id]);
    assert.equal(handCardCost(installed, 0), 0);
    assert.equal(handCardCost(installed, 1), 1);
    assert.deepEqual(describeCard('strike', installed.player, undefined, 0, installed.handImbues[0]), [`Damage ${expected}`]);
    const hit = playCard(installed, 0, start.heroes[0]!.uid);
    assert.equal(hit.energy, installed.energy);
    assert.equal(hit.heroes[0]!.hp, 100 - expected);
  }
});

void test('Legendary Imbues grant both gifts to the same card and pay only once', () => {
  const life = loadHand(['lifeThread', 'backhand']);
  const threaded = playCard(life, 0, 0, undefined, 1);
  assert.deepEqual(threaded.removedPile, ['lifeThread']);
  assert.equal(threaded.energy, life.energy - 4);
  assert.equal(threaded.handImbues[0]?.length, 1);
  assert.equal(playCard(threaded, 0, life.heroes[0]!.uid).player.hp, 65);

  const etched = playCard(loadHand(['crownEtching', 'backhand']), 0, 0, undefined, 1);
  assert.equal(piercingCountOf('backhand', etched.handImbues[0] ?? []), 2);
  const target = { ...etched.heroes[0]!, guard: 50 };
  const hit = playCard({ ...etched, heroes: [target] }, 0, target.uid);
  const printed = getCard('backhand').effects.find(effect => effect.kind === 'damage')?.amount ?? 0;
  assert.equal(hit.heroes[0]?.hp, target.hp - printed - 5);
  assert.equal(hit.heroes[0]?.guard, 50);

  const warded = playCard(loadHand(['wardScript', 'backhand']), 0, 0, undefined, 1);
  assert.equal(warded.handImbues[0]?.length, 2);
  const guarded = playCard(warded, 0, warded.heroes[0]!.uid);
  assert.equal(guarded.player.guard, 12);
  assert.equal(guarded.player.statuses.brace, 2);
});

void test('Bone Filing adds one damage to each hit of the imbued card', () => {
  const ready = loadHand(['boneFiling', 'flurry']);
  const installed = playCard(ready, 0, -1, undefined, 1);
  assert.deepEqual(describeCard('boneFiling'), ['+1 dmg', 'Destroy']);
  const after = playCard(installed, 0, ready.heroes[0]!.uid);
  assert.equal(after.heroes[0]?.hp, 88); // Three hits of 4, up from 3.
});

void test('Echo Edge adds exactly one hit only to an already multi-hit attack', () => {
  const ready = loadHand(['echoEdge', 'backhand', 'flurry', 'darkCloak', 'echoEdge']);
  assert.deepEqual(imbueSlotsFor(ready, 0), [2]);
  assert.deepEqual(describeCard('echoEdge'), ['Pay 2 HP', 'Hit +1', 'Destroy']);
  const imbued = playCard(ready, 0, -1, undefined, 2);
  assert.ok(describeCard('flurry', undefined, undefined, 0, imbued.handImbues[1]).includes('Hit 4'));
  assert.deepEqual(imbueSlotsFor(imbued, 3), [], 'the Hit upgrade cannot stack on the same card');
  const uid = imbued.heroes[0]!.uid;
  assert.equal(playCard(imbued, 1, uid).heroes[0]?.hp, 88);
  const limited = { ...imbued, player: { ...imbued.player, statuses: { ...imbued.player.statuses, hitLimit: 1 } } };
  assert.equal(playCard(limited, 1, uid).heroes[0]?.hp, 97);
});

void test('Echo Edge checks the printed hit count, not how many targets the card picks', () => {
  const hand = loadHand(['echoEdge', 'skirmishersArc', 'wolfswoodReload']);
  assert.deepEqual(imbueSlotsFor(hand, 0), [2]);
  const imbued = playCard(hand, 0, -1, undefined, 2);
  assert.ok(describeCard('wolfswoodReload', undefined, undefined, 0, imbued.handImbues[1]).includes('Hit 3'));
});

void test('Penetrate and Piercing imbues conflict in either order', () => {
  for (const [first, second] of [['breachRune', 'twinPointInlay'], ['twinPointInlay', 'breachRune']] as const) {
    const hand = loadHand([first, second, 'backhand']);
    assert.deepEqual(imbueSlotsFor(hand, 0), [2]);
    const attached = playCard(hand, 0, -1, undefined, 2);
    assert.equal(attached.handImbues[1]?.length, 1);
    assert.deepEqual(imbueSlotsFor(attached, 0), []);
    assert.equal(playCard(attached, 0, -1, undefined, 1), attached);
  }
});

void test('Legendary aim modifiers cannot combine and respect eligible enemies', () => {
  const hand = loadHand(['legionStamp', 'manaDart', 'crookedSight', 'darkCloak', 'impale', 'skirmishersArc']);
  const base = hand.heroes[0]!;
  const ready = { ...hand, heroes: [
    base, { ...base, uid: base.uid + 1, col: 1 },
    { ...base, uid: base.uid + 2, col: 2, statuses: { ...base.statuses, cloak: 1 } }
  ] };
  assert.deepEqual(imbueSlotsFor(ready, 0), [1]);
  const all = playCard(ready, 0, -1, undefined, 1);
  assert.deepEqual(imbueSlotsFor(all, 1), []);
  const playedAll = playCard(all, 0, -1);
  assert.deepEqual(playedAll.heroes.map(enemy => enemy.hp), [92, 92, 100]);
  assert.equal(playedAll.player.statuses.fatigue, 1);
  const random = playCard(ready, 2, -1, undefined, 1);
  assert.deepEqual(imbueSlotsFor(random, 0), []);
  const playedRandom = playCard(random, 1, -1);
  assert.equal(playedRandom.heroes.filter(enemy => enemy.hp === 88).length, 1);
  assert.equal(playedRandom.heroes[2]?.hp, 100);
  assert.notEqual(playedRandom.rng, random.rng);
});

void test('Overdraw Heart gains Energy and applies Strained once per upgraded play', () => {
  const ready = loadHand(['overdrawHeart', 'groundedBolt', 'backhand']);
  assert.deepEqual(imbueSlotsFor(ready, 0), [1]);
  const installed = playCard(ready, 0, -1, undefined, 1);
  assert.equal(installed.energy, 6);
  assert.equal(installed.player.statuses.strained, 0);
  assert.equal(installed.handImbues[0]?.length, 3);
  const played = playCard(installed, 0, ready.heroes[0]!.uid);
  assert.equal(played.energy, 5, 'the Energy gain stops at capacity');
  assert.equal(played.player.statuses.strained, 2);
});

void test('Cauterize applies Burn to yourself before healing and is Removed', () => {
  const base = loadHand(['hearthThief']);
  const hand = { ...base, energy: 2, player: { ...base.player, hp: 90, maxHp: 100 } };
  const after = playCard(hand, 0, -1);
  assert.equal(targetRuleOf('hearthThief'), 'none');
  assert.equal(getCard('hearthThief').name, 'Cauterize');
  assert.deepEqual(describeCard('hearthThief'), ['Burn 5', '& Self', 'Heal 20% HP', 'Remove']);
  assert.equal(after.energy, 0);
  assert.equal(after.player.hp, 100);
  assert.equal(after.player.statuses.burn, 5);
  assert.equal(after.player.burnDamageTaken, 5);
  assert.equal(after.heroes[0]?.statuses.burn, 0);
  assert.ok(after.removedPile.includes('hearthThief'));
});

void test('Fireball applies Burn 8 to the selected grounded row, not a column or the whole board', () => {
  const base = loadHand(['kickTheBrazier']);
  const unit = base.heroes[0]!;
  const uid = unit.uid;
  const hand: CombatState = { ...base, energy: 2, heroes: [
    { ...unit, col: 0, row: 'back' },
    { ...unit, uid: uid + 1, col: 1, row: 'back', guard: 3 },
    { ...unit, uid: uid + 2, col: 0, row: 'front' },
    { ...unit, uid: uid + 3, col: 2, row: 'back', statuses: { ...unit.statuses, aloft: 1 } },
  ] };
  assert.equal(getCard('kickTheBrazier').name, 'Fireball');
  assert.deepEqual(describeCard('kickTheBrazier'), ['Burn 8', 'Line']);
  assert.equal(playCard(hand, 0, uid + 3), hand);
  const after = playCard(hand, 0, uid);
  assert.equal(after.energy, 0);
  assert.equal(after.player.hp, hand.player.hp);
  assert.deepEqual(after.heroes.map(enemy => enemy.hp), [92, 95, 100, 100]);
  assert.equal(after.heroes[1]?.guard, 0);
  assert.deepEqual(after.heroes.map(enemy => enemy.statuses.burn), [8, 8, 0, 0]);
});

void test('Burndown applies Burn 3 across the enemy field for three pulses', () => {
  const ready = loadHand(['furnacePsalm']);
  const base = ready.heroes[0]!;
  const hand = { ...ready, energy: 3, heroes: [base, { ...base, uid: base.uid + 1, col: 2, row: 'back' as const }] };
  const initial = playCard(hand, 0, -1);
  assert.equal(getCard('furnacePsalm').name, 'Burndown');
  assert.equal(initial.energy, 0);
  assert.deepEqual(initial.heroes.map(enemy => enemy.statuses.burn), [3, 3]);
  assert.equal(initial.pendingWaitPlays?.length ?? 0, 0);
  const tick = startPlayerTurn;
  const second = tick(initial);
  const third = tick(second);
  assert.deepEqual(second.heroes.map(enemy => enemy.statuses.burn), [6, 6]);
  assert.deepEqual(third.heroes.map(enemy => enemy.statuses.burn), [9, 9]);
  assert.deepEqual(tick(third).heroes.map(enemy => enemy.statuses.burn), [9, 9]);
});

void test('Eclipse Reliquary pays 10% of max HP once when imbued and only upgrades Defend', () => {
  const ready = loadHand(['eclipseReliquary', 'darkCloak', 'backhand']);
  assert.deepEqual(imbueSlotsFor(ready, 0), [1]);
  const installed = playCard(ready, 0, -1, undefined, 1);
  assert.ok(describeCard('eclipseReliquary').includes('Pay 10% Max HP'));
  assert.equal(installed.player.hp, 45);
  assert.equal(installed.player.maxHp, 70);
  assert.equal(installed.player.hpPaid, 7);
  const tougher = { ...ready, player: { ...ready.player, maxHp: 121, guard: 20 } };
  const paid = playCard(tougher, 0, -1, undefined, 1);
  assert.equal(paid.player.hp, 39);
  assert.equal(paid.player.guard, 20);
  const tooLow = { ...tougher, player: { ...tougher.player, hp: 13 } };
  assert.equal(playCard(tooLow, 0, -1, undefined, 1), tooLow);
  assert.equal(installed.player.statuses.invincible, 0);
  const played = playCard(installed, 0, -1);
  assert.equal(played.player.statuses.invincible, 1);
  assert.equal(played.player.hp, installed.player.hp);
});

void test('Breach Rune ignores defenses and Lunge Sigil only fits damaging Melee cards', () => {
  const ready = loadHand(['breachRune', 'backhand', 'darkCloak', 'lungeSigil', 'emberArrow']);
  assert.deepEqual(imbueSlotsFor(ready, 0), [1, 4]);
  assert.deepEqual(imbueSlotsFor(ready, 3), [1]);
  assert.deepEqual(imbueSlotsFor(loadHand(['breachRune', 'impale', 'backhand']), 0), [2]);
  assert.deepEqual(imbueSlotsFor(loadHand(['lungeSigil', 'sear', 'backhand']), 0), [2]);
  assert.deepEqual(describeCard('lungeSigil'), ['Charge', 'Destroy']);
  assert.deepEqual(describeCard('breachRune'), ['Penetrate', 'Destroy']);
  const imbued = playCard(ready, 0, -1, undefined, 1);
  const target = imbued.heroes[0]!;
  const after = playCard({ ...imbued, heroes: [{ ...target, guard: 20, statuses: { ...target.statuses, armor: 8, protection: 1 } }] }, 0, target.uid);
  assert.equal(after.heroes[0]?.guard, 20);
  assert.equal(after.heroes[0]?.hp, 94);
});

void test('a Legendary bundle is rejected if only one slot remains or a keyword conflicts', () => {
  const crowded = loadHand(['wardScript', 'backhand', 'keenEdge', 'wardRune']);
  const once = playCard(crowded, 2, 0, undefined, 1);
  const twice = playCard(once, 2, 0, undefined, 1);
  assert.equal(twice.handImbues[1]?.length, 2);
  assert.equal(canPlayCard(twice, 0), false);
  assert.equal(playCard(twice, 0, 0, undefined, 1), twice);
  assert.deepEqual(imbueSlotsFor(loadHand(['lifeThread', 'ruin', 'backhand']), 0), [1, 2]);
  assert.deepEqual(imbueSlotsFor(loadHand(['crownEtching', 'impale', 'backhand']), 0), [2]);
});

void test('cheap defense and disengage use the real combat engine', () => {
  const base = loadHand(['foldingGuard', 'hookAndFade']);
  const first = playCard({ ...base, drawPile: ['clearMind'] }, 0, 0);
  assert.equal(first.player.guard, 6);
  assert.deepEqual(first.hand, ['hookAndFade', 'clearMind']);
  const retreat = playCard(first, 0, 0);
  assert.equal(retreat.player.guard, 16);
  assert.notEqual(retreat.heroes[0]?.row, 'front');
});

void test('Pin and Dispel resolve and appear on the card face', () => {
  const base = loadHand(['groundedBolt', 'dispel']);
  const uid = base.heroes[0]!.uid;
  const first = playCard(base, 0, uid);
  assert.equal(first.heroes[0]?.statuses.pin, 1);
  const protectedHero = { ...first.heroes[0]!, statuses: { ...first.heroes[0]!.statuses, protection: 2 } };
  const unbound = playCard({ ...first, heroes: [protectedHero] }, 0, uid);
  assert.equal(unbound.heroes[0]?.statuses.protection, 0);
  assert.ok(describeCard('groundedBolt').some(line => line.includes('Pin 1')));
  assert.ok(describeCard('dispel').some(line => line.includes('Dispel 1')));
});

void test('Epic Mending Wax puts Heal and Cleanse on the selected card', () => {
  const base = loadHand(['mendingWax', 'backhand']);
  const waxed = playCard(base, 0, 0, undefined, 1);
  assert.equal(waxed.player.hp, base.player.hp - 2);
  assert.equal(waxed.handImbues[0]?.length, 2);
  const burned = { ...waxed.player, statuses: { ...waxed.player.statuses, burn: 3 } };
  const cleansed = playCard({ ...waxed, player: burned }, 0, waxed.heroes[0]!.uid);
  assert.equal(cleansed.player.statuses.burn, 0);
  assert.equal(cleansed.player.hp, base.player.hp + 3);
});

void test('Cursed Doll pays HP once through Guard, Pins, and pulses Hex 3 across three turns', () => {
  const fight = loadHand(['bloodTithe']);
  const initial = { ...fight, player: { ...fight.player, hp: 9, guard: 20 } };
  const target = initial.heroes[0]!;
  const played = playCard(initial, 0, target.uid);
  assert.equal(played.player.hp, 1);
  assert.equal(played.player.hpPaid, 8);
  assert.equal(played.player.bleedTaken ?? 0, 0);
  assert.equal(played.player.statuses.bleed, 0);
  assert.equal(played.player.guard, 20);
  assert.equal(played.energy, fight.energy - 2);
  assert.equal(getCard('bloodTithe').name, 'Cursed Doll');
  assert.equal(played.heroes[0]?.statuses.hex, 3);
  assert.ok((played.heroes[0]?.statuses.pin ?? 0) >= 1, 'Sam (2026-12-07): the doll Pins its target');
  assert.equal(played.lastingPlays?.[0]?.cardId, 'bloodTithe');
  const next = startPlayerTurn(played);
  const last = startPlayerTurn(next);
  const expired = startPlayerTurn(last);
  assert.deepEqual([next, last, expired].map(state => state.heroes[0]?.statuses.hex), [6, 9, 9]);
  assert.deepEqual([next, last, expired].map(state => state.player.hpPaid), [8, 8, 8]);
  assert.equal(expired.lastingPlays?.length, 0);
  assert.ok(!expired.removedPile.includes('bloodTithe'));
  const lethal = { ...initial, player: { ...initial.player, hp: 8 } };
  assert.equal(canPlayCard(lethal, 0), false);
  assert.equal(playCard(lethal, 0, target.uid), lethal);
});

void test('Funeral Star costs 5 and lands Burn 30 (+95% from Channel 3) only after three turns', () => {
  const fight = loadHand(['funeralStar']);
  let next = playCard(fight, 0, 0);
  assert.equal(next.energy, fight.energy - 5);
  assert.equal(next.heroes[0]?.statuses.burn, 0);
  assert.equal(next.pendingWaitPlays?.length, 1);
  next = endTurn(endTurn(next));
  assert.equal(next.heroes[0]?.statuses.burn, 0);
  assert.equal(next.pendingWaitPlays?.length, 1);
  next = endTurn(next);
  assert.equal(next.heroes[0]?.statuses.burn, 59);
  assert.deepEqual(next.removedPile, ['funeralStar']);
});

void test('Cutpurse’s Breath grants Energy 2 three times before leaving the fight', () => {
  const id = 'cutpursesBreath';
  const fight = { ...loadHand([id]), energy: 0, drawPile: ['backhand'] satisfies CardId[] };
  assert.match(describeCard(id).join(' '), /Consume 3\/3/);
  const first = playCard(fight, 0, 0);
  assert.equal(first.slain, fight.slain);
  assert.equal(first.energy, 2);
  assert.deepEqual(first.hand, []);
  assert.deepEqual(first.drawPile, ['backhand']);
  assert.ok(first.discardPile.includes(id));
  assert.ok(!first.removedPile.includes(id));
  assert.match(describeCard(id, undefined, undefined, first.usesSpent[id]).join(' '), /Consume 2\/3/);
  const second = playCard({ ...first, hand: [id] }, 0, 0);
  assert.equal(second.energy, 4);
  const third = playCard({ ...second, hand: [id], energy: 0 }, 0, 0);
  assert.equal(third.energy, 2);
  assert.deepEqual(third.removedPile, [id]);
  assert.ok(!third.exhausted.includes(id));
});

void test('Utility defaults to 3 Uses and the five added limited items leave only the current fight', () => {
  const ids = ALL_CARD_IDS.filter(id => getCard(id).type === 'utility' && !getCard(id).retired);
  for (const id of ids) {
    if (id === 'pilgrimStep') assert.equal(usesOf(id), 2);
    else assert.ok((usesOf(id) ?? 0) >= 3, id);
    assert.match(describeCard(id).join(' '), /Consume [1-9]\d*\/[1-9]\d*/, id);
  }
  const newlyLimited = ['thawingSalve', 'fieldRation', 'clearMind', 'sinGreedEpic', 'sinGreedLegendary'] as const;
  for (const id of newlyLimited) {
    assert.equal(usesOf(id, 3), 3, id);
    const ready = loadHand([id]);
    const once = playCard(ready, 0, -1);
    const twice = playCard({ ...once, hand: [id] }, 0, -1);
    const played = playCard({ ...twice, hand: [id] }, 0, -1);
    assert.deepEqual(played.removedPile, [id]);
    assert.deepEqual(played.exhausted, []);
  }
  assert.ok(getCard('fieldRation').keywords.includes('unique'));
});

void test('Thin Cut deals 1 base damage and keeps Bleed 3, Guard 10 and Return 1', () => {
  const id = 'thinCut';
  const ready = loadHand([id]);
  const target = ready.heroes[0]!;
  assert.deepEqual(describeCard(id), ['Damage 1', 'Bleed 3', 'Guard 10', 'Return 1']);
  const played = playCard(ready, 0, target.uid);
  assert.equal(played.heroes[0]!.hp, target.hp - 1);
  assert.equal(played.heroes[0]!.statuses.bleed, 3);
  assert.equal(played.player.guard, 10);
  assert.ok(played.hand.includes(id));
  const old = { ...ready, player: { ...ready.player, legacyThinCut: true as const } };
  assert.equal(playCard(old, 0, target.uid).heroes[0]!.hp, target.hp);
});

void test('Whisperblade sets up Bleed and draws a follow-up at zero Energy', () => {
  const fight = { ...loadHand(['whisperblade']), energy: 0, drawPile: ['backhand'] satisfies CardId[] };
  const played = playCard(fight, 0, fight.heroes[0]!.uid);
  assert.equal(played.energy, 0);
  assert.equal(played.heroes[0]?.statuses.bleed, 3);
  assert.deepEqual(played.hand, ['backhand']);
  assert.ok(played.discardPile.includes('whisperblade'));
  assert.ok(!describeCard('whisperblade').includes('Return 1'));
  assert.equal(repeatsRemaining(played, 'whisperblade'), 0);
  const previous = { ...fight, player: { ...fight.player, legacyWhisperblade: true as const } };
  assert.ok(describeCard('whisperblade', previous.player).includes('Return 1'));
  assert.deepEqual(playCard(previous, 0, previous.heroes[0]!.uid).hand, ['backhand', 'whisperblade']);
});

void test('Blood Burst consumes Bleed for one heavy hit and stays within blade range', () => {
  const fight = loadHand(['crimsonSever']);
  const pristine = fight.heroes[0]!;
  const marked = { ...pristine, statuses: { ...pristine.statuses, bleed: 8 } };
  const ready = { ...fight, heroes: [marked] };
  assert.deepEqual(describeCard('crimsonSever'), ['Damage X', '& 2x Bleed', 'Devour Bleed', 'Return 1']);
  assert.equal(describeCard('crimsonSever', ready.player, marked)[0], 'Damage 16');
  const burst = playCard(ready, 0, marked.uid);
  assert.equal(burst.heroes[0]?.hp, 84);
  assert.equal(burst.heroes[0]?.statuses.bleed, 0);
  const far = { ...ready, heroes: [{ ...marked, row: 'back' as const }] };
  assert.equal(canPlayCard(far, 0), false);
  assert.equal(playCard(fight, 0, pristine.uid).heroes[0]?.hp, 100);
});

void test('Rogue spreads Poison by picks and by area; Lightning primes and chains across a group', () => {
  const fight = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire', 'squire'], might: 1, seed: 6 });
  const heroes = fight.heroes.map((hero, i) => ({ ...hero, hp: 100, maxHp: 100, row: 'front' as const, col: i }));
  const [left, right] = heroes;
  assert.ok(left && right);
  const prepared = { ...fight, heroes, energy: 10 };
  const picks = playCard({ ...prepared, hand: ['adderJabs'] }, 0, left.uid, [left.uid, right.uid]);
  assert.deepEqual(picks.heroes.map(hero => hero.statuses.poison), [3, 3]);
  const fan = playCard({ ...prepared, hand: ['venomFeint'] }, 0, 0);
  assert.deepEqual(fan.heroes.map(hero => hero.statuses.poison), [3, 3]);
  const primed = playCard({ ...prepared, hand: ['stormFront', 'overcharge', 'stormArrow'] }, 0, 0);
  const doubled = playCard(primed, 0, 0);
  assert.deepEqual(doubled.heroes.map(hero => hero.statuses.shock), [8, 8]);
  const chained = playCard(doubled, 0, left.uid);
  assert.ok(chained.heroes.every(hero => (hero.shockDamageTaken ?? 0) >= 16));
});

void test('Blunt Momentum setups fund the next hit; Sharp cards gain their own extra rewards', () => {
  const fight = { ...loadHand(['hammerWindup', 'windwardCut']), drawPile: ['backhand'] satisfies CardId[] };
  const target = fight.heroes[0]!;
  const windup = playCard(fight, 0, 0);
  assert.equal(windup.energy, fight.energy);
  assert.equal(windup.player.statuses.momentum, 1);
  const powered = playCard(windup, 0, target.uid);
  assert.deepEqual(powered.hand, ['backhand']);
  const plain = playCard({ ...fight, hand: ['windwardCut'] }, 0, target.uid);
  assert.deepEqual(plain.hand, []);
  assert.ok(powered.heroes[0]!.hp < plain.heroes[0]!.hp);
  const braced = playCard({ ...fight, hand: ['braceTheHammer', 'razorsReturn'] }, 0, 0);
  assert.equal(braced.player.guard, 9);
  assert.equal(braced.player.statuses.momentum, 1);
  const reached = { ...braced, heroes: [{ ...braced.heroes[0]!, row: 'back' as const }] };
  const returned = playCard(reached, 0, target.uid);
  assert.equal(returned.heroes[0]?.row, 'front');
  assert.equal(returned.player.guard, 14);
});

void test('Faultline Tap pushes all Frontline targets at one Energy and leaves the back alone', () => {
  const fight = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire', 'squire', 'archer'], might: 1, seed: 6 });
  const heroes = fight.heroes.map((hero, i) => ({ ...hero, hp: 100, maxHp: 100, row: i < 2 ? 'front' as const : 'back' as const, col: i }));
  const resolved = playCard({ ...fight, heroes, energy: 1, hand: ['faultlineTap'] }, 0, 0);
  assert.equal(resolved.energy, 0);
  assert.deepEqual(resolved.heroes.map(hero => hero.row), ['back', 'back', 'back']);
  assert.ok(resolved.heroes[0]!.hp < 100 && resolved.heroes[1]!.hp < 100);
  assert.equal(resolved.heroes[2]?.hp, 100);
});

void test('Hammer Pursuit shoves two picks, Charges once, then hits the same targets', () => {
  const fight = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire', 'squire', 'archer'], might: 1, seed: 6 });
  const heroes = fight.heroes.map((hero, i) => ({ ...hero, hp: 100, maxHp: 100, row: i < 2 ? 'front' as const : 'horizon' as const, col: i }));
  const [left, right] = heroes;
  assert.ok(left && right);
  const state = { ...fight, heroes, energy: 2, hand: ['hammerPursuit'] satisfies CardId[] };
  assert.equal(canPlayCard(state, 0), true, 'the knockback opens space for Charge after the card is paid');
  const steps = playCardSteps(state, 0, left.uid, [left.uid, right.uid]);
  const shoved = steps.find(step => step.heroes[0]?.row === 'back' && step.heroes[1]?.row === 'back');
  assert.ok(shoved && shoved.heroes.every(hero => hero.hp === 100));
  const charged = steps.find(step => step.freeMove?.move === 'charge');
  assert.ok(charged && steps.indexOf(charged) > steps.indexOf(shoved));
  assert.ok(charged.heroes.every(hero => hero.hp === 100));
  const last = steps.at(-1)!;
  assert.equal(last.energy, 0);
  assert.deepEqual(last.heroes.map(hero => hero.hp), [94, 94, 100]);
  assert.deepEqual(last.discardPile, ['hammerPursuit']);
});

void test('Reload returns each physical copy only once and each play still pays Energy', () => {
  const fight = startCombat({ hp: 52, maxHp: 70, deck: ['barbedVolley', 'barbedVolley'], heroIds: ['squire'], might: 1, seed: 6 });
  const state = { ...fight, energy: 4, heroes: fight.heroes.map(hero => ({ ...hero, row: 'front' as const, hp: 100, maxHp: 100 })) };
  const firstCopy = state.copies?.hand[0];
  assert.notEqual(firstCopy, undefined);
  const uid = state.heroes[0]!.uid;
  const reloaded = playCard(state, 0, uid);
  assert.equal(reloaded.energy, 3);
  assert.equal(reloaded.hand.length, 2);
  assert.equal(reloaded.copies?.hand[0], firstCopy);
  assert.equal(repeatsRemaining(reloaded, 'barbedVolley', firstCopy), 0);
  const spent = playCard(reloaded, 0, uid);
  assert.equal(spent.energy, 2);
  assert.equal(spent.hand.length, 1);
  assert.deepEqual(spent.discardPile, ['barbedVolley']);
  assert.equal(repeatsRemaining(spent, 'barbedVolley', spent.copies?.hand[0]), 1);
});

void test('Channel wax imbues give an instant Magic spell Channel 1, 2 or 3 by rarity', () => {
  const waxes = [['patientWax', 'rare', 1], ['gatheringWax', 'epic', 2], ['eclipseWax', 'legendary', 3]] as const;
  for (const [wax, rarity, turns] of waxes) {
    assert.equal(getCard(wax).rarity, rarity);
    const ready = loadHand([wax, 'chaosBolt']);
    const waxed = playCard(ready, 0, 0, undefined, 1);
    assert.equal(waxed.handImbues[0]?.length, getCard(wax).effects.length, wax);
    const sealed = playCard(waxed, 0, waxed.heroes[0]!.uid);
    const spell = sealed.pendingWaitPlays?.[0];
    assert.ok(spell, `${wax} should seal Fire Bolt`);
    assert.equal(spell.resolvesOnTurn, sealed.turn + turns);
    assert.equal(channelPercentOf(spell, sealed.turn + turns), Math.round((1.25 ** turns - 1) * 100));
  }
  // Spells that already print a Channel keep their own timing.
  assert.deepEqual(imbueSlotsFor(loadHand(['patientWax', 'fallenDown']), 0), []);
});

void test('Channel wax goes on any damage card and grows its damage when it releases', () => {
  const ready = loadHand(['patientWax', 'strike']);
  assert.deepEqual(imbueSlotsFor(ready, 0), [1]);
  const target = ready.heroes[0]!;
  const hpAfter = (state: CombatState) => state.heroes.find(unit => unit.uid === target.uid)!.hp;
  const plain = playCard(loadHand(['strike']), 0, target.uid);
  const plainDamage = target.hp - hpAfter(plain);
  assert.ok(plainDamage > 0);
  const waxed = playCard(ready, 0, 0, undefined, 1);
  const sealed = playCard(waxed, 0, target.uid);
  assert.equal(hpAfter(sealed), target.hp, 'the Melee attack seals instead of hitting now');
  assert.equal(sealed.pendingWaitPlays?.[0]?.cardId, 'strike');
  const released = startPlayerTurn(sealed);
  assert.equal(released.pendingWaitPlays?.length ?? 0, 0);
  // Channel 1 adds x1.25 to the attack percent (flat Might is added after it).
  assert.ok(target.hp - hpAfter(released) > plainDamage);
});

void test('runs issued before Conquest v141 keep Channel waxes on Magic spells only', () => {
  const channel = imbueEffectsOf('patientWax')[0]!.gift;
  assert.equal(canImbueOnto(channel, 'strike'), true);
  assert.equal(canImbueOnto(channel, 'strike', [], { anyCardChannel: false }), false);
  assert.equal(canImbueOnto(channel, 'chaosBolt', [], { anyCardChannel: false }), true);
});

void test('Reload uses the same hand slot and counter on formerly Reload and Repeat cards', () => {
  for (const id of ['rookVolley', 'quickNock', 'watchtowerVolley'] as const) {
    const ready = loadHand(['backhand', id, 'darkCloak']);
    assert.equal(getCard(id).repeatAfterPlay?.name, 'Reload');
    const first = playCard(ready, 1, ready.heroes[0]!.uid);
    assert.deepEqual(first.hand, ['backhand', id, 'darkCloak']);
    assert.equal(repeatsRemaining(first, id), 0);
    assert.ok(!describeCard(id, undefined, undefined, 0, [], 0).some(line => line.startsWith('Reload')));
    const second = playCard(first, 1, ready.heroes[0]!.uid);
    assert.deepEqual(second.hand, ['backhand', 'darkCloak']);
    assert.equal(ready.energy - second.energy, 2);
  }
});