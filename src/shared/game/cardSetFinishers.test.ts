import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAMPAIGN_CARD_REGIONS, getCard, type CardId } from './cards.ts';
import { CARD_RELEASE_ORDER, isReleaseOrderComplete } from './cardReleases.ts';
import { canPlayCard, endTurn, playCard, playCardSteps, removeFallen, repeatsRemaining, startCombat } from './combat.ts';
import { describeCard } from './describe.ts';
import { keepsUniqueLimit } from './unique.ts';
import { decksetPoolOf } from './decksetCatalog.ts';
import { imbueSlotsFor, piercingCountOf } from './imbue.ts';

/** Fixed hand and generous enemy HP keep each card test isolated. */
function loadHand(hand: CardId[]) {
  const state = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  return { ...state, hand, energy: 10, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 100, maxHp: 100 })) };
}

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

void test('Imbue owns exactly three Legendary cards and each grants two upgrades', () => {
  const legends = decksetPoolOf('imbueSet').filter(id => getCard(id).rarity === 'legendary');
  assert.deepEqual(legends, ['lifeThread', 'crownEtching', 'wardScript']);
  for (const id of legends) {
    assert.equal(getCard(id).pool, 'neutral');
    assert.equal(getCard(id).effects.filter(effect => effect.kind === 'imbue').length, 2);
  }
});

void test('Legendary Imbues grant both gifts to the same card and pay only once', () => {
  const life = loadHand(['lifeThread', 'backhand']);
  const threaded = playCard(life, 0, 0, undefined, 1);
  assert.deepEqual(threaded.removedPile, ['lifeThread']);
  assert.equal(threaded.energy, life.energy - 1);
  assert.equal(threaded.handImbues[0]?.length, 2);
  assert.ok(endTurn(threaded).hand.includes('backhand'));
  assert.equal(playCard(threaded, 0, life.heroes[0]!.uid).player.hp, 57);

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
  assert.equal(guarded.player.guard, 7);
  assert.equal(guarded.player.statuses.brace, 1);
});

void test('a Legendary bundle is rejected if only one slot remains or a keyword conflicts', () => {
  const crowded = loadHand(['wardScript', 'backhand', 'keenEdge', 'wardRune']);
  const once = playCard(crowded, 2, 0, undefined, 1);
  const twice = playCard(once, 2, 0, undefined, 1);
  assert.equal(twice.handImbues[1]?.length, 2);
  assert.equal(canPlayCard(twice, 0), false);
  assert.equal(playCard(twice, 0, 0, undefined, 1), twice);
  assert.deepEqual(imbueSlotsFor(loadHand(['lifeThread', 'ruin', 'backhand']), 0), [2]);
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
  const base = loadHand(['groundedBolt', 'unweave']);
  const uid = base.heroes[0]!.uid;
  const first = playCard(base, 0, uid);
  assert.equal(first.heroes[0]?.statuses.pin, 1);
  const protectedHero = { ...first.heroes[0]!, statuses: { ...first.heroes[0]!.statuses, protection: 2 } };
  const unbound = playCard({ ...first, heroes: [protectedHero] }, 0, uid);
  assert.equal(unbound.heroes[0]?.statuses.protection, 0);
  assert.ok(describeCard('groundedBolt').some(line => line.includes('Pin 1')));
  assert.ok(describeCard('unweave').some(line => line.includes('Dispel 1')));
});

void test('Epic mending wax heals now and places Cleanse on the selected card', () => {
  const base = loadHand(['mendingWax', 'backhand']);
  const waxed = playCard(base, 0, 0, undefined, 1);
  assert.equal(waxed.player.hp, 59);
  assert.equal(waxed.handImbues[0]?.length, 1);
  const burned = { ...waxed.player, statuses: { ...waxed.player.statuses, burn: 3 } };
  const cleansed = playCard({ ...waxed, player: burned }, 0, waxed.heroes[0]!.uid);
  assert.equal(cleansed.player.statuses.burn, 0);
});

void test('cheap Archer draft glue can deflect Mikhael’s star without taking kill credit', () => {
  const phase1 = startCombat({ campaignRules: true, hp: 950, maxHp: 950, deck: [], heroIds: ['archangelMikhael'], might: 1.3, seed: 6 });
  const changed = removeFallen({ ...phase1, heroes: phase1.heroes.map(unit => ({ ...unit, hp: 1_300 })) });
  const warning = endTurn({ ...changed, heroes: changed.heroes.map(unit => ({ ...unit, moveIndex: 3 })) });
  const star = warning.heroes.find(unit => unit.taxiarchStar);
  assert.ok(star);
  const deflected = playCard({ ...warning, energy: 3, hand: ['threadTheNeedle'] }, 0, star.uid);
  assert.ok(!deflected.heroes.some(unit => unit.taxiarchStar));
  assert.equal(deflected.slain, warning.slain);
  assert.equal(deflected.heroes[0]?.taxiarch?.rubbleCol, warning.heroes[0]?.col);
});

void test('Blood Tithe pays HP through Guard and cannot be played at lethal HP', () => {
  const fight = loadHand(['bloodTithe']);
  const initial = { ...fight, player: { ...fight.player, hp: 9, guard: 20 } };
  const target = initial.heroes[0]!;
  const played = playCard(initial, 0, target.uid);
  assert.equal(played.player.hp, 1);
  assert.equal(played.player.guard, 20);
  assert.equal(played.heroes[0]?.statuses.hex, 10);
  assert.deepEqual(played.removedPile, ['bloodTithe']);
  const lethal = { ...initial, player: { ...initial.player, hp: 8 } };
  assert.equal(canPlayCard(lethal, 0), false);
  assert.equal(playCard(lethal, 0, target.uid), lethal);
});

void test('Funeral Star is paid once and lands Burn only after three turns', () => {
  const fight = loadHand(['funeralStar']);
  let next = playCard(fight, 0, 0);
  assert.equal(next.energy, fight.energy - 4);
  assert.equal(next.heroes[0]?.statuses.burn, 0);
  assert.equal(next.pendingWaitPlays?.length, 1);
  next = endTurn(endTurn(next));
  assert.equal(next.heroes[0]?.statuses.burn, 0);
  assert.equal(next.pendingWaitPlays?.length, 1);
  next = endTurn(next);
  assert.equal(next.heroes[0]?.statuses.burn, 20);
  assert.deepEqual(next.removedPile, ['funeralStar']);
});

void test('Cutpurse’s Breath refills Energy without a kill and leaves the fight', () => {
  const fight = { ...loadHand(['cutpursesBreath']), energy: 0, drawPile: ['backhand'] satisfies CardId[] };
  const played = playCard(fight, 0, 0);
  assert.equal(played.slain, fight.slain);
  assert.equal(played.energy, 2);
  assert.deepEqual(played.hand, []);
  assert.deepEqual(played.drawPile, ['backhand']);
  assert.deepEqual(played.removedPile, ['cutpursesBreath']);
});

void test('Whisperblade sets up Bleed and draws a follow-up at zero Energy', () => {
  const fight = { ...loadHand(['whisperblade']), energy: 0, drawPile: ['backhand'] satisfies CardId[] };
  const played = playCard(fight, 0, fight.heroes[0]!.uid);
  assert.equal(played.energy, 0);
  assert.equal(played.heroes[0]?.statuses.bleed, 3);
  assert.deepEqual(played.hand, ['backhand', 'whisperblade']);
  assert.equal(repeatsRemaining(played, 'whisperblade'), 0);
});

void test('Crimson Sever consumes Bleed for one heavy hit and stays within blade range', () => {
  const fight = loadHand(['crimsonSever']);
  const pristine = fight.heroes[0]!;
  const marked = { ...pristine, statuses: { ...pristine.statuses, bleed: 8 } };
  const ready = { ...fight, heroes: [marked] };
  assert.deepEqual(describeCard('crimsonSever'), ['Consume Bleed', '3 damage per stack', 'Return 1']);
  assert.equal(describeCard('crimsonSever', ready.player, marked)[0], 'Damage 24');
  const burst = playCard(ready, 0, marked.uid);
  assert.equal(burst.heroes[0]?.hp, 76);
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
  assert.deepEqual(picks.heroes.map(hero => hero.statuses.poison), [1, 1]);
  const fan = playCard({ ...prepared, hand: ['venomFeint'] }, 0, 0);
  assert.deepEqual(fan.heroes.map(hero => hero.statuses.poison), [1, 1]);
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
  assert.equal(reloaded.copies?.hand[1], firstCopy);
  assert.equal(repeatsRemaining(reloaded, 'barbedVolley', firstCopy), 0);
  const spent = playCard(reloaded, 1, uid);
  assert.equal(spent.energy, 2);
  assert.equal(spent.hand.length, 1);
  assert.deepEqual(spent.discardPile, ['barbedVolley']);
  assert.equal(repeatsRemaining(spent, 'barbedVolley', spent.copies?.hand[0]), 1);
});
