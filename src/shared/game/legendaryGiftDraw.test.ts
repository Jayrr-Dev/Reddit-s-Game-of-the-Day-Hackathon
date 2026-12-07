import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEGENDARY_GIFT_DRAW_CONQUEST_VERSION, LEGENDARY_TOLL_CONQUEST_VERSION, RUN_LONG_TOLLS_CONQUEST_VERSION, REGION_MATCH_TOLL_CONQUEST_VERSION, MOMENTUM_STACK_CONQUEST_VERSION, SIN_CARD_POOL_CONQUEST_VERSION } from './conquestAreas.ts';
import { getRunArtifact, hellGiftOffers, hellGiftSeed, legendaryGiftDrawPenalty, legendaryGiftTollOf, legendaryTollText, LEGENDARY_GIFT_TOLLS, SIN_LEGENDARY_GIFT_POOLS, type HellArtifactId, type LegendaryGiftToll } from './hellArtifacts.ts';
import { drawCards, endTurn, startCombat } from './combat.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import type { CardId } from './cards.ts';
import { regionIndexOf } from './kingdom.ts';

const latest = LEGENDARY_GIFT_DRAW_CONQUEST_VERSION;
const c = (key: string, version: import('./conquestAreas.ts').ConquestVersion = latest) => createRun('gift-draw', undefined, 0, 0, [], undefined, 1, undefined,
  false, version, undefined, false, 0, [], false, true, key);
const choose = (artifact: HellArtifactId) => ({ type: 'chooseStop', option: 0, hellArtifact: artifact } as const);

void test('only a Legendary card gift qualifies, once even for a bundle', () => {
  assert.equal(legendaryGiftDrawPenalty(getRunArtifact('gluttony-doom')), 1);
  for (const id of ['greed-rations', 'bone-sigil', 'ember-heart'] as const)
    assert.equal(legendaryGiftDrawPenalty(getRunArtifact(id)), 0);
  const doom = getRunArtifact('gluttony-doom');
  assert.ok('cards' in doom);
  assert.equal(legendaryGiftDrawPenalty({ ...doom, cards: ['doom', 'doom'] }), 1);
});

void test('Doom gives one less draw only if taken, and not in previous runs', () => {
  let key: string | undefined;
  for (let n = 0; n < 275; n++) {
    const candidate = 'legend-offer-' + n;
    const run = c(candidate);
    if (hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck, true, true, true, true, true).some(gift => gift.id === 'gluttony-doom')) { key = candidate; break; }
  }
  assert.ok(key);
  const run = c(key);
  const offered = hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck, true, true, true, true, true);
  const fallback = offered.find(gift => gift.effect !== 'card');
  assert.ok(fallback);
  const taken = runReducer(run, choose('gluttony-doom'));
  const passed = runReducer(run, choose(fallback.id));
  const old = runReducer(c(key, MOMENTUM_STACK_CONQUEST_VERSION), choose('gluttony-doom'));
  assert.equal(taken.phase.kind, 'combat');
  assert.equal(passed.phase.kind, 'combat');
  assert.equal(old.phase.kind, 'combat');
  assert.ok(taken.deck.includes('doom'));
  assert.equal(taken.phase.combat.legendaryGiftDrawPenalty, 1);
  assert.equal(passed.phase.combat.legendaryGiftDrawPenalty, undefined);
  assert.equal(old.phase.combat.legendaryGiftDrawPenalty, undefined);
  assert.equal(taken.phase.combat.hand.length, passed.phase.combat.hand.length - 1);
});

void test('the penalty persists across turns and does not shrink hand capacity or affect bonus draws', () => {
  const deck: CardId[] = Array.from({ length: 25 }, () => 'backhand');
  const setup = { deck, hp: 66, maxHp: 66, heroIds: ['punchingDummy' as const], might: 1, seed: 3 };
  const normal = startCombat(setup);
  const charged = startCombat({ ...setup, legendaryGiftDrawPenalty: 1 });
  assert.equal(charged.hand.length, normal.hand.length - 1);
  assert.equal(endTurn(charged).hand.length, endTurn(normal).hand.length - 1);
  assert.equal(drawCards(charged, 20).hand.length, drawCards(normal, 20).hand.length);
});

// --- V80 LEGENDARY TOLL ---
const offersOf = (run: RunState, legendaryPool = true) => hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck,
  true, true, true, true, true, true, true, true, legendaryPool);

void test('each Sin offers its new Legendary card gifts only from v80', () => {
  for (const pool of Object.values(SIN_LEGENDARY_GIFT_POOLS))
    for (const gift of pool) assert.equal(legendaryGiftDrawPenalty(getRunArtifact(gift.id)), 1, gift.id);
  const newIds = new Set<string>(Object.values(SIN_LEGENDARY_GIFT_POOLS).flat().map(gift => gift.id));
  const seen = { latest: false, old: false };
  for (let n = 0; n < 300; n++) {
    const run = c('legend-pool-' + n, LEGENDARY_TOLL_CONQUEST_VERSION);
    if (offersOf(run).some(gift => newIds.has(gift.id))) seen.latest = true;
    if (offersOf(run, false).some(gift => newIds.has(gift.id))) seen.old = true;
  }
  assert.deepEqual(seen, { latest: true, old: false });
  assert.ok(SIN_CARD_POOL_CONQUEST_VERSION < LEGENDARY_TOLL_CONQUEST_VERSION);
});

void test('a Legendary gift rolls a stable toll per run and offer, and older runs always pay Draw', () => {
  assert.equal(legendaryGiftTollOf('gluttony-doom', undefined), 'draw');
  assert.equal(legendaryGiftTollOf('gluttony-doom', 'seed-a'), legendaryGiftTollOf('gluttony-doom', 'seed-a'));
  const rolled = new Set(Array.from({ length: 200 }, (_, n) => legendaryGiftTollOf('gluttony-doom', 'seed-' + n)));
  assert.deepEqual([...rolled].sort(), [...LEGENDARY_GIFT_TOLLS].sort());
});

/** Takes the first offered Legendary card gift whose toll is the wanted one. */
function takeLegendaryWithToll(toll: LegendaryGiftToll, version: import('./conquestAreas.ts').ConquestVersion = LEGENDARY_TOLL_CONQUEST_VERSION) {
  for (let n = 0; n < 600; n++) {
    const run = c('legend-toll-' + n, version);
    const gift = offersOf(run).find(offer => legendaryGiftDrawPenalty(offer) && legendaryGiftTollOf(offer.id, hellGiftSeed(run)) === toll);
    const other = offersOf(run).find(offer => offer.effect !== 'card');
    if (!gift || !other) continue;
    const taken = runReducer(run, choose(gift.id));
    const passed = runReducer(run, choose(other.id));
    assert.equal(taken.phase.kind, 'combat');
    assert.equal(passed.phase.kind, 'combat');
    return { run, taken, passed, combat: taken.phase.combat, plain: passed.phase.combat };
  }
  throw new Error('no offer rolled ' + toll);
}

void test('each v80 toll costs what its offer says, and only the Draw toll costs a draw', () => {
  const draw = takeLegendaryWithToll('draw');
  assert.equal(draw.combat.legendaryGiftDrawPenalty, 1);
  assert.equal(draw.combat.legendaryGiftToll, 'draw');

  const energy = takeLegendaryWithToll('maxEnergy');
  assert.equal(energy.combat.legendaryGiftDrawPenalty, undefined);
  assert.equal(energy.combat.player.borrowedStats?.maxEnergy, (energy.plain.player.borrowedStats?.maxEnergy ?? 0) - 1);

  const reserve = takeLegendaryWithToll('reserveEnergy');
  assert.equal(reserve.combat.player.borrowedStats?.retainEnergy, (reserve.plain.player.borrowedStats?.retainEnergy ?? 0) - 1);

  const maxHp = takeLegendaryWithToll('maxHp');
  assert.equal(maxHp.taken.maxHp, maxHp.run.maxHp - Math.round(maxHp.run.maxHp / 10));
  assert.ok(maxHp.taken.hp <= maxHp.taken.maxHp);

  const damage = takeLegendaryWithToll('damage');
  assert.equal(damage.taken.hp, damage.passed.hp - 25);
  assert.equal(damage.taken.maxHp, damage.passed.maxHp);

  for (const [toll, stat] of [['weakDamage', 'outgoingDamage'], ['weakGuard', 'guardGained'], ['weakHealing', 'healingReceived']] as const) {
    const weak = takeLegendaryWithToll(toll);
    const active = weak.taken.storyCurioModifiers?.active.find(modifier => modifier.stat === stat);
    assert.ok(active && 'percent' in active, toll);
    assert.equal(active.percent, -25);
    assert.equal(weak.passed.storyCurioModifiers?.active.some(modifier => modifier.stat === stat) ?? false, false);
  }
});

void test('from v118 the weak tolls last the whole run; v80 runs keep 6 fights', () => {
  for (const [toll, stat] of [['weakDamage', 'outgoingDamage'], ['weakGuard', 'guardGained'], ['weakHealing', 'healingReceived']] as const) {
    const runLong = takeLegendaryWithToll(toll, RUN_LONG_TOLLS_CONQUEST_VERSION).taken.storyCurioModifiers?.active.find(modifier => modifier.stat === stat);
    assert.equal(runLong?.expiresAtCompletedFights, null, toll);
    const timed = takeLegendaryWithToll(toll).taken.storyCurioModifiers?.active.find(modifier => modifier.stat === stat);
    assert.equal(timed?.expiresAtCompletedFights, 6, toll);
  }
});

void test('from v129 Greed’s Last Match weak toll lasts only the next region; other gifts stay run-long', () => {
  const version = REGION_MATCH_TOLL_CONQUEST_VERSION;
  assert.match(legendaryTollText('greed-legend-finalMatch', 'weakGuard'), /next region/);
  assert.match(legendaryTollText('gluttony-doom', 'weakGuard'), /this run/);
  for (let n = 0; n < 4000; n++) {
    const run = c('last-match-' + n, version);
    const seed = hellGiftSeed(run);
    const offers = hellGiftOffers(seed, run.character.inventory.map(item => item.id), run.deck, true, true, true, true, true, true, true, true, true, true);
    if (!offers.some(offer => offer.id === 'greed-legend-finalMatch')) continue;
    if (!['weakDamage', 'weakGuard', 'weakHealing'].includes(legendaryGiftTollOf('greed-legend-finalMatch', seed))) continue;
    const taken = runReducer(run, choose('greed-legend-finalMatch'));
    const toll = taken.storyCurioModifiers?.active.find(modifier => modifier.sourceId === 'legendary-toll');
    assert.ok(toll);
    assert.equal(toll.region, regionIndexOf(run.stop));
    return;
  }
  throw new Error('no run offered Greed’s Last Match with a weak toll');
});
