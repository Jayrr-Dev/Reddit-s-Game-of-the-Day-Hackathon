import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRIDE_RUSH_CONQUEST_VERSION } from './conquestAreas.ts';
import { finishPlayerTurn, handCardCost, playCard, startCombat, startPlayerTurn } from './combat.ts';
import { getRunArtifact, hellGiftOffers, hellGiftSeed, hellGiftStats, pickHellHost } from './hellArtifacts.ts';
import { createRun, runReducer } from './run.ts';

void test('Pride offers the Legendary Gilded Spur as a run artifact, not gear', () => {
  const id = 'pride-rush-toll';
  const base = createRun('pride-spur-test', undefined, 0, 0, [], undefined, 1, undefined, false, PRIDE_RUSH_CONQUEST_VERSION);
  const offer = (key: string, enabled: boolean) => hellGiftOffers(hellGiftSeed({ ...base, hellGiftKey: key }),
    [], base.deck, true, true, true, true, true, true, enabled);
  const key = Array.from({ length: 2000 }, (_, index) => String(index)).find(k => offer(k, true)[0]?.id === id);
  assert.ok(key);
  const run = { ...base, hellGiftKey: key };
  assert.equal(pickHellHost(hellGiftSeed(run)), 'pride');
  assert.deepEqual(offer(key, true).slice(1), offer(key, false).slice(1));
  assert.ok(!offer(key, false).some(item => item.id === id));
  const artifact = getRunArtifact(id);
  assert.ok('effect' in artifact && artifact.effect === 'runRush');
  assert.equal(artifact.rarity, 'Legendary');
  const selected = runReducer(run, { type: 'chooseStop', option: 0, hellArtifact: id });
  assert.deepEqual(selected.artifacts, [id]);
  assert.deepEqual(selected.character.inventory, run.character.inventory);
});

void test('the Gilded Spur gives one Rush every turn, with +1 cost after the free movement', () => {
  const start = startCombat({ hp: 90, maxHp: 90, deck: ['jump', 'jump'], heroIds: ['squire'],
    might: 1, seed: 4, borrowedStats: hellGiftStats(['pride-rush-toll'], true) });
  assert.equal(start.player.statuses.rush, 1);
  assert.equal(handCardCost(start, 0), 0);
  const after = playCard(start, 0, 0);
  assert.equal(after.player.statuses.rush, 0);
  assert.equal(after.energy, start.energy);
  assert.equal(handCardCost(after, 0), 2);
  const stocked = { ...after, player: { ...after.player, statuses: { ...after.player.statuses, rush: 5 } } };
  const closed = finishPlayerTurn(stocked);
  assert.equal(closed.player.statuses.rush, 4);
  assert.equal(startPlayerTurn(closed).player.statuses.rush, 5, 'the Spur adds one to the retained stacks');
  const previous = finishPlayerTurn({ ...stocked, player: { ...stocked.player, legacyRushNightshade: true } });
  assert.equal(startPlayerTurn(previous).player.statuses.rush, 1, 'old saves clear Rush before the Spur adds one');
});
