import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { availableCarryCards, changeAlbum } from './carryCards.ts';
import { buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { HEX_BOX, spendItem, startingBag } from './items.ts';
import { hexBoxLogAllowed, pendingHexSeal, releaseHexCard, reserveHexCard } from './hexBox.ts';
import { quoteShopPurchase, readShopWallet, recoverCardFromHell } from './ringShop.ts';
import { canOpenHexBox, createRun, isRunAction, runReducer, type RunAction, type RunState } from './run.ts';

const day = '2026-12-01';
const runId = '00000000-0000-4000-8000-000000000001';
const run2 = '00000000-0000-4000-8000-000000000002';
const digest = (log: readonly RunAction[]) => createHash('sha256').update(JSON.stringify(log)).digest('hex');

void test('sealing removes exactly one copy, only outside combat, and only once per run', () => {
  const base: RunState = { ...createRun(day), deck: ['ruin', 'ruin', 'arcaneBolt'], deckImbues: {} };
  const action = { type: 'sealHexBox', index: 1 } as const;
  assert.ok(isRunAction(action));
  assert.equal(isRunAction({ ...action, index: -1 }), false);
  assert.ok(canOpenHexBox(base));
  const used = runReducer(base, action);
  assert.equal(used.sealedHexCard, 'ruin');
  assert.deepEqual(used.deck, ['ruin', 'arcaneBolt']);
  assert.equal(runReducer(used, { type: 'sealHexBox', index: 0 }), used);
  const abandoned = runReducer(base, { type: 'abandon' });
  assert.equal(runReducer(abandoned, action), abandoned);
  assert.equal(canOpenHexBox({ ...base, deck: ['ruin'] }), false);
  assert.ok(runReducer(used, { type: 'abandon' }).sealedHexCard);
});

void test('an explored room can award the Unclaimed Reliquary prize only once per run', () => {
  const explore = { type: 'areaCamp', choice: 'explore', room: 0 } as const;
  let found: RunState | undefined;
  let camp: RunState | undefined;
  for (let i = 1; i <= 90 && !found; i++) {
    const seed = new Date(Date.UTC(2026, 8, i)).toISOString().slice(0, 10);
    const stop = 3;
    const route = conquestStops(seed, stop).find(route => route.site && route.site.kind === 'field')!;
    const site = route.site!;
    const battles = buildAreaBattles(site, seed, stop, 0);
    camp = { ...createRun(seed), stop, phase: { kind: 'area-camp', explored: 0 }, area: { site, stop: route, battles, battle: 0, wave: 0 } };
    const visited = runReducer(camp, explore);
    if (visited.foundHexBox) found = visited;
  }
  assert.ok(found && camp);
  assert.equal(found.phase.kind, 'area-camp');
  assert.equal(found.phase.event?.title, 'The Unclaimed Reliquary');
  assert.equal(found.phase.event?.result, 'Found: Hex Box');
  assert.equal(runReducer(found, explore), found);
  const anotherRoom = runReducer({ ...camp, foundHexBox: true }, explore);
  assert.notEqual(anotherRoom.phase.kind === 'area-camp' && anotherRoom.phase.event?.title, 'The Unclaimed Reliquary');
});

void test('a copied client seal is rejected unless server approval matches the exact prefix and position', () => {
  const first = { type: 'saveTraits' } as const;
  const forged = { type: 'sealHexBox', index: 2 } as const;
  const paid = { type: 'sealHexBox', index: 1 } as const;
  const finish = { type: 'abandon' } as const;
  const approval = { actionCount: 1, index: 1, digest: digest([first]) };
  assert.equal(hexBoxLogAllowed([first, forged, finish], undefined, digest), false);
  assert.equal(hexBoxLogAllowed([first, forged, finish], approval, digest, true), false);
  assert.equal(hexBoxLogAllowed([first, finish], approval, digest, true), false);
  assert.equal(hexBoxLogAllowed([first, paid, finish], approval, digest, true), true);
  assert.equal(hexBoxLogAllowed([paid, finish], approval, digest, true), false);
  assert.equal(hexBoxLogAllowed([first, paid, paid, finish], approval, digest, true), false);
  assert.deepEqual(pendingHexSeal([first], approval, digest), paid);
  assert.equal(pendingHexSeal([first, paid], approval, digest), undefined);
});

void test('reserve Hell Coffin capacity before consuming the Hex Box, and expose the card only after release', () => {
  assert.equal(spendItem(startingBag(), HEX_BOX), null);
  assert.equal(spendItem({ [HEX_BOX]: 2 }, HEX_BOX)?.[HEX_BOX], 1);
  const initial = recoverCardFromHell(readShopWallet(), run2, 'ruin')!;
  const reserved = reserveHexCard(initial, runId, 'ruin')!;
  assert.ok(reserved);
  assert.equal(reserveHexCard(reserved, run2, 'ruin'), undefined);
  const reloaded = readShopWallet(JSON.stringify(reserved));
  assert.equal(availableCarryCards(reloaded.carry).length, 1);
  assert.equal(changeAlbum(reloaded.carry!, { type: 'trash', id: 'hex-box:' + runId }), undefined);
  const offer = { id: 'imbue-card', name: 'Sample', flavor: '', slot: 'card', rarity: 'Common', price: 85, cardId: 'ruin' } as const;
  assert.equal(quoteShopPurchase(100, reloaded, offer, day, 'test').status, 'owned');
  assert.equal(recoverCardFromHell(reloaded, '00000000-0000-4000-8000-000000000003', 'ruin'), undefined);
  assert.equal(releaseHexCard(reloaded, runId, 'arcaneBolt'), undefined);
  const released = releaseHexCard(reloaded, runId, 'ruin')!;
  assert.deepEqual(availableCarryCards(released.carry).map(card => card.cardId), ['ruin', 'ruin']);
  assert.equal(releaseHexCard(released, runId, 'ruin'), undefined);
});
