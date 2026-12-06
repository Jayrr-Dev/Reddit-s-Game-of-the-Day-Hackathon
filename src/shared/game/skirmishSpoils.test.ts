import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, isConquestVersion, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, SKIRMISH_SPOILS_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { createHeroUnit } from './combat.ts';
import { battleReceiptId, itemAtVictory } from './gold.ts';
import { createRun, runReducer, type RunState } from './run.ts';

const road: AreaSite = { name: "King's Road", map: "King's Road", kind: 'field', flavour: '' };
const key = 'even-lane-check';
const room = 40; // The Pilgrim Cairn has a plain roadside Skirmish in the first area.
const explore = { type: 'areaCamp', choice: 'explore', room, chooseReward: true, eventLibrary: true, manualCurio: true } as const;

function skirmish(version: ConquestVersion) {
  const setup = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const battles = buildAreaBattles(road, key, 1, 0, version);
  const camp: RunState = { ...setup, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    area: { site: road, stop: { kind: 'horde', heroIds: [], site: road }, battles, battle: 0, wave: 0, branchRules: STORY_POLISH_CONQUEST_VERSION } };
  const started = runReducer(camp, explore);
  assert.equal(started.phase.kind, 'combat');
  assert.equal(started.area?.branchCombat?.room, room);
  assert.equal(started.area.battles[started.area.battle]?.trial, undefined);
  const uid = started.phase.combat.heroes[0]!.uid;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...started.phase.combat,
    heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }], hand: ['backhand'], energy: 5 } } };
  return runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: uid });
}

void test('new lane Skirmish wins offer normal Spoils before returning to the same cleared map node', () => {
  assert.equal(isConquestVersion(SKIRMISH_SPOILS_CONQUEST_VERSION), true);
  const won = skirmish(SKIRMISH_SPOILS_CONQUEST_VERSION);
  assert.equal(won.phase.kind, 'reward');
  assert.equal(won.phase.skirmishRoom, room);
  assert.equal(won.phase.source, 'horde');
  assert.ok(won.phase.offers.length > 0);
  assert.ok(won.phase.goldEarned && won.phase.goldEarned >= 10);
  assert.deepEqual(won.area?.branchWon, { battle: 0, room, visitManually: true });
  assert.equal(won.goldVictories.length, 1);
  const receipt = won.goldVictories[0]!;
  assert.deepEqual(receipt.trial, { kind: 'skirmish', lane: room });
  assert.notEqual(battleReceiptId('r', 1, 0, receipt.trial), battleReceiptId('r', 1, 0));
  assert.notEqual(battleReceiptId('r', 1, 0, receipt.trial), battleReceiptId('r', 1, 0, { kind: 'skirmish', lane: room + 1 }));

  assert.equal(runReducer(won, { type: 'pickCard', offerIndex: 99 }), won);
  const rerolled = runReducer(won, { type: 'rerollReward' });
  assert.deepEqual(rerolled.goldVictories, won.goldVictories);
  if (rerolled.phase.kind !== 'reward') throw Error('Reroll should remain on Spoils');
  assert.equal(rerolled.phase.goldEarned, won.phase.goldEarned);

  const card = won.phase.offers[0]!;
  const picked = runReducer(won, { type: 'pickCard', offerIndex: 0 });
  assert.equal(picked.phase.kind, 'area-camp');
  assert.deepEqual(picked.deck, [...won.deck, card]);
  assert.equal(runReducer(picked, { type: 'pickCard', offerIndex: 0 }), picked);
  const next = runReducer(picked, explore);
  assert.notEqual(next, picked, 'the player can enter the destination manually');
  assert.notEqual(next.phase.kind, 'combat', 'the defeated guard cannot replay');
  assert.deepEqual(next.goldVictories, won.goldVictories);

  const skipped = runReducer(won, { type: 'pickCard', offerIndex: null });
  assert.equal(skipped.phase.kind, 'area-camp');
  assert.deepEqual(skipped.deck, won.deck);
  assert.deepEqual(skipped.goldVictories, won.goldVictories);
  assert.notEqual(runReducer(skipped, explore), skipped, 'skip still opens the route');
});

void test('older Skirmishes preserve the original direct return and no reward receipt', () => {
  const old = skirmish(SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION);
  assert.equal(old.phase.kind, 'area-camp');
  assert.equal(old.goldVictories.length, 0);
  assert.notEqual(runReducer(old, explore).phase.kind, 'combat');
});

void test('Skirmish loot has regular battle drop odds, not the trial bonus', () => {
  const kind = Array.from({ length: 1000 }, (_, n) => 'sample' + n);
  const drops = (trial: NonNullable<Parameters<typeof itemAtVictory>[5]>) =>
    kind.filter(id => itemAtVictory(id, 1, 'horde', 0, 0, trial)).length;
  const skirmish = drops({ kind: 'skirmish', lane: room });
  assert.ok(skirmish >= 70 && skirmish <= 130, 'normal 10% drop rate');
  assert.ok(drops({ kind: 'siege', lane: room }) > skirmish, 'Siege keeps its bonus');
});