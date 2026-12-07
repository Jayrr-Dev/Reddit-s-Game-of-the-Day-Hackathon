import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard } from './cards.ts';
import { startCombat } from './combat.ts';
import { BOSS_CARD_REROLLS_CONQUEST_VERSION, CAMPAIGN_LENGTH, ELEMENTAL_HIT_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, type AreaBattle, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import type { Stop } from './kingdom.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { createRun, rewardRerollsLeft, runReducer, sinCurioGold, type RunState } from './run.ts';
import type { HellArtifactId } from './hellArtifacts.ts';
import { FATEWEAVER } from './equipmentCatalog.ts';
import { ringInventory } from './ringShop.ts';
import { rollBossCardOffers } from './rewards.ts';
import type { HeroId } from './heroes.ts';

/** Finish a representative boss encounter through the same card action used in the game. */
function winBoss(finish: 'location-boss' | 'region-boss' | 'elite', stopNumber: number, legacy = false, wearAmulet = false, artifact?: HellArtifactId, options?: {
  version?: ConquestVersion; heroId?: HeroId; dailyKey?: string; equipment?: RunState['character']['equipment']; curse?: RunState['blackNoteCurse'];
}): RunState {
  const site: AreaSite = { name: 'Boss test', map: 'Royal Court', kind: finish === 'region-boss' ? 'capital' : 'city', flavour: '' };
  const stop: Stop = { kind: finish === 'region-boss' ? 'champion' : 'horde', heroIds: [], site };
  const heroId = options?.heroId ?? 'squire';
  const battle: AreaBattle = { finish, waves: [{ name: 'Boss', heroIds: [heroId] }], rooms: 0, secrets: 0 };
  const initial = createRun(options?.dailyKey ?? 'boss-card-reward', undefined, 0, 0, wearAmulet ? [FATEWEAVER] : [],
    undefined, undefined, undefined, false, options?.version ?? (legacy ? ELEMENTAL_HIT_CONQUEST_VERSION : MAP_VISITS_CONQUEST_VERSION));
  const equipped = wearAmulet ? runReducer(initial, { type: 'equipItem', itemId: FATEWEAVER, slot: 'amulet' }) : initial;
  assert.equal(equipped.character.inventory.some(item => item.id === FATEWEAVER), wearAmulet);
  const equipment = options?.equipment ?? equipped.character.equipment;
  const combat = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['backhand'], heroIds: [heroId], might: 1,
    equipment });
  const foe = { ...combat.heroes[0]!, row: 'front' as const, col: 1, hp: 1, guard: 0 };
  const state: RunState = { ...equipped, ...(artifact && { artifacts: [artifact] }),
    ...(options?.curse && { blackNoteCurse: options.curse }), character: { ...equipped.character, equipment },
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

void test('new boss wins reroll only their fixed-tier card picks and keep the earned receipts', () => {
  for (const [finish, rarity, heroId] of [
    ['location-boss', 'epic', 'grandGriffon'],
    ['region-boss', 'legendary', 'grandangelCambiel'],
  ] as const) {
    const defeat = (dailyKey: string) =>
      winBoss(finish, 5, false, false, undefined, { version: BOSS_CARD_REROLLS_CONQUEST_VERSION, heroId, dailyKey });
    const win = finish === 'region-boss'
      ? Array.from({ length: 32 }, (_, i) => 'cambiel-reward-' + i).map(defeat)
        .find(candidate => candidate.phase.kind === 'reward' && candidate.phase.bossLoot === 'vr-boss-eclipse-signet')
      : defeat('city-boss-reward');
    assert.ok(win);
    assert.equal(win.phase.kind, 'reward');
    assert.equal(win.phase.bossCardRarity, rarity);
    assert.equal(rewardRerollsLeft(win.phase), 1);
    assert.equal(win.phase.offers.length, 3);
    if (finish === 'region-boss') {
      assert.equal(win.storyRingUnlocked, 1);
      assert.equal(win.phase.bossLoot, 'vr-boss-eclipse-signet');
      assert.ok(win.character.inventory.some(item => item.id === 'vr-boss-eclipse-signet'));
    }
    const originalOffers = win.phase.offers;
    const rerolled = runReducer(win, { type: 'rerollReward' });
    assert.equal(rerolled.phase.kind, 'reward');
    assert.equal(rewardRerollsLeft(rerolled.phase), 0);
    assert.equal(new Set(rerolled.phase.offers).size, 3);
    assert.ok(rerolled.phase.offers.every(id => getCard(id).rarity === rarity && !originalOffers.includes(id)));
    assert.deepEqual(runReducer(win, { type: 'rerollReward' }), rerolled);
    assert.equal(runReducer(rerolled, { type: 'rerollReward' }), rerolled);
    const { phase: _before, ...before } = win;
    const { phase: _after, ...after } = rerolled;
    assert.deepEqual(after, before);
    assert.deepEqual(rerolled.phase, {
      ...win.phase, offers: rerolled.phase.offers, rerolled: true, rerollsUsed: 1, previousOffers: win.phase.offers,
    });
  }
});

void test('boss reroll bonuses and penalties use existing Spoils rules without changing already-issued runs', () => {
  const version = BOSS_CARD_REROLLS_CONQUEST_VERSION;
  const base = winBoss('region-boss', 5, false, false, undefined, { version });
  assert.equal(base.phase.kind, 'reward');
  const { legacyTravelersDraw: _oldDraw, ...currentEquipment } = base.character.equipment;
  const equipment = { ...currentEquipment, amulet: 'travelers-amulet' as const };
  const extra = winBoss('region-boss', 5, false, false, undefined, { version, equipment });
  assert.equal(extra.phase.kind, 'reward');
  assert.equal(rewardRerollsLeft(extra.phase), 2);
  const once = runReducer(extra, { type: 'rerollReward' });
  assert.equal(once.phase.kind, 'reward');
  assert.equal(rewardRerollsLeft(once.phase), 1);
  const twice = runReducer(once, { type: 'rerollReward' });
  assert.equal(twice.phase.kind, 'reward');
  assert.equal(rewardRerollsLeft(twice.phase), 0);
  const earlier = new Set([...extra.phase.offers, ...once.phase.offers]);
  assert.ok(twice.phase.offers.every(id => !earlier.has(id) && getCard(id).rarity === 'legendary'));

  const curse = 'the-paupers-jinx';
  const denied = winBoss('region-boss', 5, false, false, undefined, { version, curse });
  assert.equal(denied.phase.kind, 'reward');
  assert.equal(rewardRerollsLeft(denied.phase), 0);
  assert.equal(denied.worldCurseFirstRerollApplied, true);
  assert.equal(runReducer(denied, { type: 'rerollReward' }), denied);

  const old = winBoss('region-boss', 5, false, false, undefined, { version: SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, curse });
  assert.equal(old.phase.kind, 'reward');
  assert.equal(rewardRerollsLeft(old.phase), 0);
  assert.equal(old.worldCurseFirstRerollApplied, undefined);
  assert.equal(runReducer(old, { type: 'rerollReward' }), old);
});

void test('a modern boss never substitutes an off-tier card for the class safety net', () => {
  const options = { classMatch: 'Archer', omitImbues: true } as const;
  assert.ok(rollBossCardOffers(12, 'legendary', 0, options).some(id => getCard(id).rarity === 'epic'));
  const modern = rollBossCardOffers(12, 'legendary', 0, { ...options, strictBossRarity: true });
  assert.equal(new Set(modern).size, 3);
  assert.ok(modern.every(id => getCard(id).rarity === 'legendary'));
});

void test('a nearly empty boss pool preserves the option count and disables rerolls once no surprise remains', () => {
  const win = winBoss('region-boss', 5, false, false, undefined, { version: BOSS_CARD_REROLLS_CONQUEST_VERSION });
  assert.equal(win.phase.kind, 'reward');
  const originalOffers = win.phase.offers;
  const remaining = rollBossCardOffers(3, 'legendary', 0, { exclude: originalOffers, offerCount: 1, omitImbues: true })[0]!;
  assert.ok(remaining);
  const previousOffers = cardsOfRarity('legendary').filter(id => id !== remaining && !originalOffers.includes(id));
  const ready: RunState = { ...win, phase: { ...win.phase, rerollLimit: 2, previousOffers } };
  const rerolled = runReducer(ready, { type: 'rerollReward' });
  assert.equal(rerolled.phase.kind, 'reward');
  assert.deepEqual(rerolled.phase.offers, [remaining, ...originalOffers.slice(1)]);
  assert.equal(rerolled.phase.rerollLimit, 2);
  assert.equal(rerolled.phase.rerollsUsed, 1);
  assert.equal(rewardRerollsLeft(rerolled.phase), 0);
  assert.equal(runReducer(rerolled, { type: 'rerollReward' }), rerolled);
});
