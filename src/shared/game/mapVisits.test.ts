import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard, type CardId } from './cards.ts';
import { prepareBossRecovery, selectBossRecovery } from './bossRecovery.ts';
import { readShopWallet, selectCarryCards } from './ringShop.ts';
import { beginAreaBattle, createRun, imbueBoxTargets, localRunGoldSeed, runReducer, sinCurioGold, type RunState } from './run.ts';
import { WAVE_TURN_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { MAP_VISITS_CONQUEST_VERSION, storyFightTier, storyFightWaves } from './mapVisits.ts';
import { rollBlacksmithStock } from './sinCurios.ts';
import { sealedTurnsOf } from './combat.ts';

const village: AreaSite = { name: 'Village Green', kind: 'field', map: 'Village', flavour: '' };
const wave = { name: 'Watch', heroIds: ['squire'] } as const;
const battle: AreaBattle = { finish: 'elite', waves: [wave, wave], rooms: 3, secrets: 0 };
const makeRun = (deck: CardId[] = ['backhand', 'arrowShot']): RunState => ({
  ...createRun('map-visits', undefined, 0, 0, [], undefined, 1, undefined, false, MAP_VISITS_CONQUEST_VERSION),
  deck, area: { site: village, stop: { kind: 'elite', site: village, heroIds: [] }, battle: 0, wave: 0, battles: [battle] },
  phase: { kind: 'area-camp', explored: 0 },
});

void test('story encounter bands are disjoint and support 1, 5, 6, 10, and 11 waves', () => {
  assert.deepEqual([1, 5, 6, 10, 11].map(storyFightTier), ['Skirmish', 'Skirmish', 'Regimental', 'Regimental', 'Grand Battle']);
  for (const [band, min, max] of [['short', 3, 5], ['medium', 6, 10], ['long', 11, 15]] as const) {
    for (let seed = 0; seed < 10; seed++) {
      const waves = storyFightWaves(seed, band, false);
      assert.ok(waves >= min && waves <= max);
    }
  }
});

void test('new fight wave resets combat without healing or losing its permanent copy Imbue', () => {
  const run = makeRun();
  const started = beginAreaBattle(run, run.area!);
  assert.equal(started.phase.kind, 'combat');
  const { combat } = started.phase;
  const gift = { gift: { kind: 'keyword', keyword: 'piercing', pierceCount: 2 } } as const;
  const prior: RunState = { ...started, area: { ...started.area!, wavePending: true },
    phase: { ...started.phase, combat: { ...combat, turn: 4, slain: 1,
      player: { ...combat.player, hp: 23, statuses: { ...combat.player.statuses, frost: 9 } },
      copies: { ...combat.copies!, destroyed: [0], gifts: { 1: [gift] } },
    } } };
  const next = runReducer(prior, { type: 'nextBattleWave' });
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.area?.wave, 1);
  assert.equal(next.phase.combat.player.hp, 23);
  assert.equal(next.phase.combat.player.statuses.frost, 0);
  assert.equal(next.phase.combat.turn, combat.turn);
  assert.equal(next.stats.wavesCleared, 1);
  assert.equal(next.stats.heroesSlain, 1);
  assert.deepEqual(next.deck, ['arrowShot']);
  assert.deepEqual(next.phase.combat.copies?.gifts, { 0: [gift] });
});

void test('a Channel spell keeps counting across a story wave reset as if it were the next turn', () => {
  const run: RunState = { ...makeRun(['crimsonExplosion', 'backhand', 'arrowShot']), conquestVersion: WAVE_TURN_CONQUEST_VERSION };
  const started = beginAreaBattle(run, run.area!);
  assert.equal(started.phase.kind, 'combat');
  const { combat } = started.phase;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...combat, turn: 3, energy: 9 } } };
  const cast = runReducer(ready, { type: 'playCard', handIndex: combat.hand.indexOf('crimsonExplosion'), targetUid: combat.heroes[0]!.uid });
  assert.equal(cast.phase.kind, 'combat');
  const sealed = cast.phase.combat.pendingWaitPlays?.[0];
  assert.ok(sealed);
  const prior: RunState = { ...cast, area: { ...cast.area!, wavePending: true } };
  const next = runReducer(prior, { type: 'nextBattleWave' });
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.area?.wave, 1);
  const carried = next.phase.combat.pendingWaitPlays?.[0];
  assert.ok(carried, 'the sealed spell survives the wave break');
  assert.equal(sealedTurnsOf(carried, next.phase.combat.turn), sealedTurnsOf(sealed, 4));
  assert.equal(carried.resolvesOnTurn - next.phase.combat.turn, sealed.resolvesOnTurn - 4);
  const { hand, drawPile, discardPile } = next.phase.combat;
  assert.ok(![...hand, ...drawPile, ...discardPile].includes('crimsonExplosion'), 'the sealed copy is not drawn again');
});

void test('a wave killed on arrival by a carried Channel spell still ends, so the fight moves on', () => {
  // Sealed spells due on the new wave's first turn can wipe it before the player acts (persona playtest softlock).
  const threeWaves: AreaBattle = { ...battle, waves: [wave, wave, wave] };
  const base = makeRun(['fallenDown', 'backhand', 'arrowShot']);
  const run: RunState = { ...base, conquestVersion: WAVE_TURN_CONQUEST_VERSION, area: { ...base.area!, battles: [threeWaves] } };
  const started = beginAreaBattle(run, run.area!);
  assert.equal(started.phase.kind, 'combat');
  const { combat } = started.phase;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...combat, turn: 3, energy: 9 } } };
  const cast = runReducer(ready, { type: 'playCard', handIndex: combat.hand.indexOf('fallenDown'), targetUid: combat.heroes[0]!.uid });
  assert.equal(cast.phase.kind, 'combat');
  const sealed = cast.phase.combat.pendingWaitPlays?.[0];
  assert.ok(sealed);
  // Due on the turn the next wave opens, and the wave it was aimed at is already gone.
  const due = { ...sealed, resolvesOnTurn: 4 };
  const prior: RunState = { ...cast, area: { ...cast.area!, wavePending: true },
    phase: { ...cast.phase, combat: { ...cast.phase.combat, heroes: [], pendingWaitPlays: [due] } } };
  const arrived = runReducer(prior, { type: 'nextBattleWave' });
  assert.equal(arrived.phase.kind, 'combat');
  assert.equal(arrived.phase.combat.heroes.length, 0, 'the carried spell wiped the arriving wave');
  assert.equal(arrived.area?.wavePending, true, 'the cleared wave waits for the next one instead of locking the fight');
  const third = runReducer(arrived, { type: 'nextBattleWave' });
  assert.equal(third.phase.kind, 'combat');
  assert.equal(third.area?.wave, 2);
  assert.ok(third.phase.combat.heroes.length > 0);
});

void test('the Blacksmith box imbues only one exact copy outside combat and charges gold once', () => {
  const stock = rollBlacksmithStock(21, () => true, false, false);
  assert.equal(stock.length, 5);
  assert.equal(new Set(stock.map(offer => offer.id)).size, 5);
  for (const offer of stock) { assert.equal(offer.kind, 'card'); assert.equal(getCard(offer.id).type, 'imbue'); }
  assert.equal(stock.filter(row => row.kind === 'card' && row.mystery).length, 1);
  const run = makeRun(['arrowShot', 'arrowShot', 'backhand']);
  assert.ok(localRunGoldSeed(run).startsWith('local:'));
  const enter = { type: 'areaCamp', choice: 'explore', room: 1, chooseReward: true } as const;
  const shop = runReducer(run, enter);
  assert.equal(shop.phase.kind, 'sin-curio');
  assert.ok(shop.phase.blacksmith);
  const index = shop.phase.offers.findIndex(offer => offer?.kind === 'card' && offer.mystery);
  const box = shop.phase.offers[index]!;
  assert.equal(box.kind, 'card');
  const buy = { type: 'sinCurioBuy', index } as const;
  assert.equal(runReducer(shop, buy), shop);
  const funded: RunState = { ...shop, goldVictories: Array.from({ length: 20 }, (_, index) => ({ stop: index + 1, encounter: 'champion' })) };
  const purchased = runReducer(funded, buy);
  assert.equal(purchased.phase.kind, 'sin-curio');
  assert.equal(purchased.phase.blacksmith?.revealed, box.id);
  assert.deepEqual(purchased.deck, funded.deck);
  assert.equal(sinCurioGold(funded) - sinCurioGold(purchased), box.price);
  assert.equal(runReducer(purchased, buy), purchased);
  const target = imbueBoxTargets(purchased, box.id)[0]!;
  assert.equal(runReducer(purchased, { type: 'applyImbueBox', index: 999 }), purchased);
  const applied = runReducer(purchased, { type: 'applyImbueBox', index: target });
  assert.equal(applied.phase.kind, 'sin-curio');
  assert.equal(applied.phase.blacksmith?.revealed, undefined);
  assert.equal(applied.phase.blacksmith?.applied, purchased.deck[target]);
  assert.equal(Object.keys(applied.deckImbues ?? {}).length, 1);
  assert.ok(applied.deckImbues?.[target]?.length);
  assert.equal(runReducer(applied, { type: 'applyImbueBox', index: target }), applied);
  assert.equal(runReducer(applied, buy), applied);
  assert.deepEqual(applied.deck, funded.deck);
  const started = beginAreaBattle(applied, applied.area!);
  assert.equal(started.phase.kind, 'combat');
  assert.deepEqual(started.phase.combat.copies?.gifts, applied.deckImbues);
  const exited = runReducer(applied, { type: 'sinCurioExit' });
  assert.equal(exited.phase.kind, 'area-camp');
  assert.equal(runReducer(exited, enter), exited);
});

void test('an Imbue card uses normal post-boss recovery and starts its next run as a base card', () => {
  const id = '00000000-0000-4000-8000-000000000013';
  const run = makeRun(['keenEdge']);
  const initial = readShopWallet();
  const offered = prepareBossRecovery(initial, id, run.deck, 'map-visits');
  assert.deepEqual(offered.offer?.cards, ['keenEdge']);
  const saved = selectBossRecovery(offered.next!, id, 'keenEdge')?.next;
  assert.deepEqual(selectCarryCards(saved!, ['boss-recovery:' + id]), ['keenEdge']);
  const next = createRun('new-run', undefined, 0, 0, [], undefined, 1, ['keenEdge'], false, MAP_VISITS_CONQUEST_VERSION);
  assert.deepEqual(next.deckImbues, {});
});
