import test from 'node:test';
import assert from 'node:assert/strict';
import { bossRecoveryDeck, bossRecoveryRequest, prepareBossRecovery, selectBossRecovery } from './bossRecovery.ts';
import { availableCarryCards } from './carryCards.ts';
import { HELL_RETURN_CONQUEST_VERSION } from './conquestAreas.ts';
import type { CardId } from './cards.ts';
import { startCombat } from './combat.ts';
import type { Stop } from './kingdom.ts';
import { quoteShopPurchase, readShopWallet, recoverCardFromHell, selectCarryCards, type ShopWallet } from './ringShop.ts';
import { hashSeed, nextInt } from './rng.ts';
import { createRun, runReducer, type RunState } from './run.ts';

const runId = (index: number) => '00000000-0000-4000-8000-' + String(index).padStart(12, '0');
const deck: CardId[] = ['arcaneBolt', 'arrowShot', 'ruin', 'wardingBolt', 'keenEdge', 'emberRune', 'darkCloak', 'ruin'];

void test('first eligible boss death offers up to five different cards below the Album cap from the active deck', () => {
  const first = recoverCardFromHell(readShopWallet(), runId(5), 'arcaneBolt')!;
  const initial = recoverCardFromHell(first, runId(6), 'arcaneBolt')!;
  assert.deepEqual(prepareBossRecovery(initial, runId(0), ['arcaneBolt'], 'x'), {});
  const prepared = prepareBossRecovery(initial, runId(1), deck, 'x');
  assert.equal(prepared.offer?.cards.length, 5);
  assert.equal(new Set(prepared.offer?.cards).size, 5);
  assert.ok(prepared.offer?.cards.every(id => deck.includes(id) && id !== 'arcaneBolt'));
  const loaded = readShopWallet(JSON.stringify(prepared.next));
  assert.deepEqual(prepareBossRecovery(loaded, runId(1), deck, 'y'), { offer: prepared.offer });
  const one = prepareBossRecovery(initial, runId(1), ['ruin', 'ruin'], 'z');
  assert.deepEqual(one.offer?.cards, ['ruin']);
});

void test('chance falls after eligible attempts, not after refresh, and a miss is permanent', () => {
  const chance = [100, 60, 40, 25, 15, 10, 5, 5];
  const id = runId(0);
  const byRoll = Array.from({ length: 2000 }, (_, i) => '' + i)
    .reduce((found, entropy) => found.set(nextInt(hashSeed('boss-recovery:' + entropy + ':' + id), 100)[0], entropy), new Map<number, string>());
  chance.forEach((percent, count) => {
    const bossRecovery = Object.fromEntries(Array.from({ length: count }, (_, i) => [runId(i + 1), { cards: [] }]));
    const wallet = { ...readShopWallet(), bossRecovery };
    assert.ok(prepareBossRecovery(wallet, id, deck, byRoll.get(percent - 1)!).offer);
    if (percent < 100) {
      const missed = prepareBossRecovery(wallet, id, deck, byRoll.get(percent)!);
      assert.equal(missed.offer, undefined);
      assert.deepEqual(prepareBossRecovery(missed.next!, id, deck, byRoll.get(0)!), { offer: undefined });
    }
  });
});

void test('only the offered choice is accepted, retry is idempotent and skip is final', () => {
  const id = runId(1);
  const wallet = prepareBossRecovery(readShopWallet(), id, ['ruin', 'keenEdge'], 'x').next!;
  assert.equal(bossRecoveryRequest({ runId: 'other', cardId: 'ruin' }), undefined);
  assert.equal(selectBossRecovery(wallet, id, 'arcaneBolt'), undefined);
  const first = recoverCardFromHell(wallet, runId(2), 'keenEdge')!;
  assert.ok(selectBossRecovery(first, id, 'keenEdge')?.next);
  const differentRun = recoverCardFromHell(first, runId(3), 'keenEdge')!;
  assert.deepEqual(prepareBossRecovery(differentRun, id, deck, 'y').offer?.cards, ['ruin']);
  assert.equal(selectBossRecovery(differentRun, id, 'keenEdge'), undefined);
  const selected = selectBossRecovery(wallet, id, 'ruin');
  assert.ok(selected?.next);
  const restored = readShopWallet(JSON.stringify(selected.next));
  assert.deepEqual(selectCarryCards(restored, ['boss-recovery:' + id]), ['ruin']);
  assert.deepEqual(selectBossRecovery(restored, id, 'ruin'), { cardId: 'ruin' });
  assert.equal(selectBossRecovery(restored, id, 'keenEdge'), undefined);
  assert.equal(prepareBossRecovery(restored, id, deck, 'y').offer, undefined);
  const skipped = selectBossRecovery(wallet, id, null);
  assert.ok(skipped?.next);
  assert.equal(selectBossRecovery(skipped.next, id, 'ruin'), undefined);
  assert.deepEqual(selectBossRecovery(skipped.next, id, null), { cardId: null });
});

void test('only actual boss deaths count, excluding destroyed cards and pre-boss waves', () => {
  const day = '2026-12-01';
  const starting = { ...createRun(day), deck };
  const combat = startCombat({ hp: 66, maxHp: 66, deck, heroIds: ['holyKing'], seed: 23, might: 1, copyImbues: {} });
  const fallen = { ...combat, player: { ...combat.player, hp: 0 }, copies: { ...combat.copies!, destroyed: [0] } };
  const champion: Stop = { kind: 'champion', heroIds: ['holyKing'] };
  const death: RunState = { ...starting, phase: { kind: 'fallen', battlefield: { stop: champion, combat: fallen } } };
  assert.deepEqual(bossRecoveryDeck(death), deck.slice(1));
  assert.equal(bossRecoveryDeck(runReducer(starting, { type: 'abandon' })), undefined);
  assert.equal(bossRecoveryDeck({ ...death, phase: { kind: 'fallen', battlefield: { stop: champion,
    combat: { ...fallen, heroes: fallen.heroes.map(hero => ({ ...hero, hp: 0 })) } } } }), undefined);
  assert.equal(bossRecoveryDeck({ ...death, phase: { kind: 'fallen', battlefield: { stop: { kind: 'horde', heroIds: ['holyKing'] }, combat: fallen } } }), undefined);
});

void test('new deaths require a fought region boss and always keep fixed options after that', () => {
  const combat = startCombat({ hp: 66, maxHp: 66, deck, heroIds: ['squire'], seed: 23, might: 1 });
  const run: RunState = { ...createRun('death-test'), conquestVersion: HELL_RETURN_CONQUEST_VERSION, deck,
    phase: { kind: 'fallen', battlefield: { stop: { kind: 'horde', heroIds: ['squire'] }, combat: { ...combat, player: { ...combat.player, hp: 0 } } } } };
  assert.equal(bossRecoveryDeck(run), undefined);
  assert.deepEqual(bossRecoveryDeck({ ...run, facedRegionBoss: true }), ['ruin', 'wardingBolt', 'keenEdge', 'emberRune', 'ruin']);
  const wallet = { ...readShopWallet(), bossRecovery: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [runId(i), { cards: [] }])) };
  const issue = prepareBossRecovery(wallet, runId(9), deck, 'yes', true);
  assert.equal(issue.offer?.cards.length, 5);
  assert.deepEqual(prepareBossRecovery(issue.next!, runId(9), deck, 'refresh', true).offer, issue.offer);
});

void test('Album grants stop at two copies without deleting legacy copies', () => {
  const one = recoverCardFromHell(readShopWallet(), runId(1), 'keenEdge')!;
  const two = recoverCardFromHell(one, runId(2), 'keenEdge')!;
  assert.equal(recoverCardFromHell(two, runId(3), 'keenEdge'), undefined);
  const stock = '2026-12-01';
  const offer = { id: 'imbue-card', name: 'Sample', flavor: '', slot: 'card', rarity: 'Common', price: 85, cardId: 'keenEdge' } as const;
  assert.equal(quoteShopPurchase(200, one, offer, stock, 'test').status, 'buy');
  assert.equal(quoteShopPurchase(200, two, offer, stock, 'test').status, 'owned');
  const extraId = 'hell:' + runId(3);
  const legacy: ShopWallet = { ...two, carry: { ...two.carry, [extraId]: { id: extraId, cardId: 'keenEdge', source: 'ferryman' } } };
  const restored = readShopWallet(JSON.stringify(legacy));
  assert.ok(restored.carry?.[extraId], 'the excess receipt is not deleted');
  assert.equal(availableCarryCards(restored.carry).length, 2);
  assert.equal(selectCarryCards(restored, [extraId]), undefined);

  const unique = recoverCardFromHell(readShopWallet(), runId(4), 'arcaneCascade')!;
  assert.equal(recoverCardFromHell(unique, runId(5), 'arcaneCascade'), undefined);
  assert.deepEqual(prepareBossRecovery(unique, runId(6), ['arcaneCascade'], 'test'), {});
  assert.equal(quoteShopPurchase(200, unique, { ...offer, cardId: 'arcaneCascade' }, stock, 'test').status, 'owned');
});
