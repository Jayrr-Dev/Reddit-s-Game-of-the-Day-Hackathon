import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { startCombat } from './combat.ts';
import { CAMPAIGN_LENGTH, ELEMENTAL_HIT_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import type { Stop } from './kingdom.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { createRun, runReducer, type RunState } from './run.ts';

/** Finish a representative boss encounter through the same card action used in the game. */
function winBoss(finish: 'location-boss' | 'region-boss', stopNumber: number, legacy = false): RunState {
  const site: AreaSite = { name: 'Boss test', map: 'Royal Court', kind: finish === 'region-boss' ? 'capital' : 'city', flavour: '' };
  const stop: Stop = { kind: finish === 'region-boss' ? 'champion' : 'horde', heroIds: [], site };
  const battle: AreaBattle = { finish, waves: [{ name: 'Boss', heroIds: ['squire'] }], rooms: 0, secrets: 0 };
  const combat = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['backhand'], heroIds: ['squire'], might: 1 });
  const foe = { ...combat.heroes[0]!, row: 'front' as const, col: 1, hp: 1, guard: 0 };
  const state: RunState = { ...createRun('boss-card-reward'), conquestVersion: legacy ? ELEMENTAL_HIT_CONQUEST_VERSION : MAP_VISITS_CONQUEST_VERSION,
    deck: ['backhand'], stop: stopNumber, area: { site, stop, battles: [battle], battle: 0, wave: 0 },
    phase: { kind: 'combat', stop, combat: { ...combat, heroes: [foe], energy: 5, hand: ['backhand'] } } };
  return runReducer(state, { type: 'playCard', handIndex: 0, targetUid: foe.uid });
}

void test('city and region boss victories each offer three distinct cards at the fixed rarity', () => {
  for (const [finish, rarity, stopNumber] of [['location-boss', 'epic', 4], ['region-boss', 'legendary', 5]] as const) {
    const won = winBoss(finish, stopNumber);
    assert.equal(won.phase.kind, 'reward');
    assert.equal(won.phase.bossCardRarity, rarity);
    assert.equal(new Set(won.phase.offers).size, 3);
    assert.ok(won.phase.offers.every(id => getCard(id).rarity === rarity));
    assert.deepEqual(winBoss(finish, stopNumber).phase, won.phase);
    assert.equal(runReducer(won, { type: 'rerollReward' }), won);
    assert.equal(runReducer(won, { type: 'pickCard', offerIndex: 3 }), won);
    assert.deepEqual(runReducer(won, { type: 'pickCard', offerIndex: 1 }).deck, [...won.deck, won.phase.offers[1]]);
    assert.deepEqual(runReducer(won, { type: 'pickCard', offerIndex: null }).deck, won.deck);
  }
});

void test('the final Legendary choice goes through sealing and preserves legacy final transitions', () => {
  const stopNumber = CAMPAIGN_LENGTH * STOPS_PER_REGION;
  const won = winBoss('region-boss', stopNumber);
  assert.equal(won.phase.kind, 'reward');
  assert.equal(won.phase.sealsKingdom, true);
  assert.equal(runReducer(won, { type: 'finishSealing' }), won);
  const claimed = runReducer(won, { type: 'pickCard', offerIndex: 2 });
  assert.equal(claimed.phase.kind, 'sealing');
  assert.deepEqual(claimed.deck, [...won.deck, won.phase.offers[2]]);
  assert.equal(runReducer(claimed, { type: 'finishSealing' }).phase.kind, 'conquered');
  assert.equal(winBoss('region-boss', stopNumber, true).phase.kind, 'sealing');
});
