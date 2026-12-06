import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { startCombat } from './combat.ts';
import { CAMPAIGN_LENGTH, ELEMENTAL_HIT_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import type { Stop } from './kingdom.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { createRun, runReducer, sinCurioGold, type RunState } from './run.ts';
import type { HellArtifactId } from './hellArtifacts.ts';
import { FATEWEAVER } from './equipmentCatalog.ts';
import { ringInventory } from './ringShop.ts';

/** Finish a representative boss encounter through the same card action used in the game. */
function winBoss(finish: 'location-boss' | 'region-boss' | 'elite', stopNumber: number, legacy = false, wearAmulet = false, artifact?: HellArtifactId): RunState {
  const site: AreaSite = { name: 'Boss test', map: 'Royal Court', kind: finish === 'region-boss' ? 'capital' : 'city', flavour: '' };
  const stop: Stop = { kind: finish === 'region-boss' ? 'champion' : 'horde', heroIds: [], site };
  const battle: AreaBattle = { finish, waves: [{ name: 'Boss', heroIds: ['squire'] }], rooms: 0, secrets: 0 };
  const initial = createRun('boss-card-reward', undefined, 0, 0, wearAmulet ? [FATEWEAVER] : [],
    undefined, undefined, undefined, false, legacy ? ELEMENTAL_HIT_CONQUEST_VERSION : MAP_VISITS_CONQUEST_VERSION);
  const equipped = wearAmulet ? runReducer(initial, { type: 'equipItem', itemId: FATEWEAVER, slot: 'amulet' }) : initial;
  assert.equal(equipped.character.inventory.some(item => item.id === FATEWEAVER), wearAmulet);
  const combat = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['backhand'], heroIds: ['squire'], might: 1,
    equipment: equipped.character.equipment });
  const foe = { ...combat.heroes[0]!, row: 'front' as const, col: 1, hp: 1, guard: 0 };
  const state: RunState = { ...equipped, ...(artifact && { artifacts: [artifact] }),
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

void test('Fateweaver adds one distinct pick without changing the usual options or number taken', () => {
  for (const [finish, expected] of [['location-boss', 4], ['region-boss', 4], ['elite', 6]] as const) {
    const bare = winBoss(finish, 5);
    const worn = winBoss(finish, 5, false, true);
    assert.equal(bare.phase.kind, 'reward');
    assert.equal(worn.phase.kind, 'reward');
    assert.ok(ringInventory([FATEWEAVER]).some(item => item.slot === 'amulet'));
    assert.equal(worn.phase.offers.length, expected);
    assert.equal(new Set(worn.phase.offers).size, expected);
    assert.deepEqual(worn.phase.offers.slice(0, -1), bare.phase.offers);
    const picked = runReducer(worn, { type: 'pickCard', offerIndex: expected - 1 });
    assert.deepEqual(picked.deck, [...worn.deck, worn.phase.offers[expected - 1]]);
    if (finish === 'elite') {
      const prior = worn.phase.offers;
      const rerolled = runReducer(worn, { type: 'rerollReward' });
      assert.equal(rerolled.phase.kind, 'reward');
      assert.equal(new Set(rerolled.phase.offers).size, 6);
      assert.ok(rerolled.phase.offers.every(id => !prior.includes(id)));
    }
  }
});

void test('Greed reward blessings appear in actual Story victory payouts', () => {
  const bare = winBoss('elite', 5);
  const richer = winBoss('elite', 5, false, false, 'greed-gilded-dividend');
  assert.equal(richer.goldVictories[0]?.artifactGoldPercent, 30);
  assert.equal(sinCurioGold(richer), Math.floor(sinCurioGold(bare) * 1.3));
  const extra = winBoss('region-boss', 5, false, false, 'greed-house-advantage');
  assert.equal(extra.phase.kind, 'reward');
  assert.equal(extra.phase.offers.length, 4);
  assert.ok(extra.phase.offers.every(id => getCard(id).rarity === 'legendary'));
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
