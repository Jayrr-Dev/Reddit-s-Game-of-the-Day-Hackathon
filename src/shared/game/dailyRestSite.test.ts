import test from 'node:test';
import assert from 'node:assert/strict';
import { createEndless, ENDLESS_BATTLE_VERSION, reduceEndless } from './endless.ts';
import { activeCopies } from './borrowedPowers.ts';
import { dailyStashLimits, type RunState } from './run.ts';
import { createHeroUnit } from './combat.ts';
import { EXPLORE_EVENTS_ENDLESS_VERSION } from '../constants/dailyExploreEvents.ts';
import { DAILY_REST_SITE_ENDLESS_VERSION } from '../constants/dailyRestSite.ts';

// --- HELPERS ---
/** A hurt Daily run paused at a Respite. */
function atRespite(version: typeof EXPLORE_EVENTS_ENDLESS_VERSION | typeof ENDLESS_BATTLE_VERSION): RunState {
  const run = createEndless('2026-12-07', undefined, version);
  assert.ok(run.area && run.phase.kind === 'combat');
  const player = { ...run.phase.combat.player, hp: 10 };
  return { ...run, area: { ...run.area, respite: {} }, phase: { ...run.phase, combat: { ...run.phase.combat, player } } };
}
const combatOf = (run: RunState) => { assert.equal(run.phase.kind, 'combat'); return run.phase.kind === 'combat' ? run.phase.combat : undefined; };

// --- REST SITE ---
void test('Daily Rest opens a campfire that heals once and stashes cards once', () => {
  assert.equal(ENDLESS_BATTLE_VERSION, DAILY_REST_SITE_ENDLESS_VERSION);
  const camp = reduceEndless(atRespite(ENDLESS_BATTLE_VERSION), { type: 'battleRespite', choice: 'rest' });
  assert.deepEqual(camp.area?.respite?.restSite, {});
  const rested = reduceEndless(camp, { type: 'restSite', choice: 'rest' });
  assert.ok((rested.area?.respite?.restSite?.healed ?? 0) > 0);
  assert.equal(combatOf(rested)!.player.hp, 10 + rested.area!.respite!.restSite!.healed!);
  assert.equal(reduceEndless(rested, { type: 'restSite', choice: 'rest' }), rested);
  const live = activeCopies(combatOf(rested)!);
  const { capacity } = dailyStashLimits(rested, combatOf(rested)!);
  assert.ok(capacity >= 1);
  assert.equal(reduceEndless(rested, { type: 'restSite', choice: 'stash', indices: live.slice(0, capacity + 1) }), rested);
  const stashed = reduceEndless(rested, { type: 'restSite', choice: 'stash', indices: [live[0]!] });
  assert.deepEqual(stashed.dailyStash, [live[0]]);
  assert.ok(!activeCopies(combatOf(stashed)!).includes(live[0]!));
  assert.equal(reduceEndless(stashed, { type: 'restSite', choice: 'stash', indices: [live[1]!] }), stashed);
  const resumed = reduceEndless(stashed, { type: 'restSite', choice: 'continue' });
  assert.equal(resumed.area?.respite, undefined);
  assert.deepEqual(resumed.dailyStash, [live[0]]);
});

void test('stashed cards come back at the next Respite', () => {
  const camp = reduceEndless(atRespite(ENDLESS_BATTLE_VERSION), { type: 'battleRespite', choice: 'rest' });
  const copy = activeCopies(combatOf(camp)!)[0]!;
  let run = reduceEndless(reduceEndless(camp, { type: 'restSite', choice: 'stash', indices: [copy] }), { type: 'restSite', choice: 'continue' });
  for (let step = 0; step < 5 && !run.area?.respite; step++) {
    assert.equal(run.phase.kind, 'combat');
    if (run.phase.kind !== 'combat') return;
    const combat = run.phase.combat;
    const target = { ...createHeroUnit('squire', 255, 1), hp: 1, guard: 0, row: 'front' as const, col: 1 };
    // A one-HP squire and a free Backhand clear each wave quickly.
    run = reduceEndless({ ...run, phase: { ...run.phase, combat: { ...combat, heroes: [target], hand: ['backhand'], handImbues: [[]], energy: 3,
      ...(combat.copies && { copies: { ...combat.copies, hand: [-1] } }) } } }, { type: 'playCard', handIndex: 0, targetUid: target.uid });
    if (!run.area?.respite) run = reduceEndless(run, { type: 'nextBattleWave' });
  }
  assert.equal(run.area?.respite?.returned, 1);
  assert.equal(run.dailyStash, undefined);
  assert.ok(activeCopies(combatOf(run)!).includes(copy));
});

void test('older Daily logs keep the plain Rest heal', () => {
  const legacy = reduceEndless(atRespite(EXPLORE_EVENTS_ENDLESS_VERSION), { type: 'battleRespite', choice: 'rest' });
  assert.equal(legacy.area?.respite, undefined);
  assert.ok(combatOf(legacy)!.player.hp > 10);
});
