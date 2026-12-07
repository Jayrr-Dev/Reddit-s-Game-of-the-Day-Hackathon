// --- UNIFIED TRAIT STATS ---
// Sam (2026-12-07): the Traits screen showed different numbers than a run for the same
// build. The profile, a new Story run and a new Daily Run must read one trait board.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNodeGains, buildStats, TRAIT_CAP, TRAITS, type CharacterState } from './character.ts';
import { combatantBonuses } from './combatant.ts';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { createEndless, ENDLESS_BATTLE_VERSION } from './endless.ts';
import { profileRun } from './playerBuild.ts';
import { createRun, runReducer, type RunAction } from './run.ts';

// --- FIXTURES ---
const TOTALS = { wins: 400, xpStartWins: 0, bonusXp: 60_000, shopRings: [] };
/** A spread build like Sam's (Vigor 4, Endurance 22) plus every damage trait. */
const EDITS: RunAction[] = ([['vigor', 4], ['endurance', 22], ['strength', 9], ['dexterity', 7], ['intelligence', 11], ['scorn', 5]] as const)
  .flatMap(([trait, ranks]) => Array.from({ length: ranks }, (): RunAction => ({ type: 'allocateTrait', trait })));

/** The same edits on the profile, a new Story run and a new Daily Run. */
function characters(): Record<'profile' | 'story' | 'daily', CharacterState> {
  const story = EDITS.reduce(runReducer, createRun('unify', undefined, 0, TOTALS.wins, [], undefined, 1, undefined, false,
    LATEST_CONQUEST_VERSION, TOTALS.xpStartWins, false, TOTALS.bonusXp));
  const daily = createEndless('unify', undefined, ENDLESS_BATTLE_VERSION, { ...TOTALS, rings: { bossWins: 0, rareSlots: [] }, edits: EDITS });
  return { profile: profileRun('unify', TOTALS, EDITS).character, story: story.character, daily: daily.character };
}

// --- TESTS ---
void test('the profile, a Story run and the Daily Run show identical trait stats', () => {
  const { profile, story, daily } = characters();
  assert.deepEqual(profile.traits, story.traits);
  assert.deepEqual(buildStats(profile), buildStats(story));
  assert.deepEqual(buildStats(profile), buildStats(daily));
});

void test('every node tooltip grants the same amount on the profile as in a run', () => {
  const { profile, story, daily } = characters();
  for (const trait of TRAITS) for (let node = 1; node <= TRAIT_CAP; node++) {
    const shown = buildNodeGains(profile, trait, node);
    assert.deepEqual(buildNodeGains(story, trait, node), shown, trait + ' node ' + node);
    assert.deepEqual(buildNodeGains(daily, trait, node), shown, trait + ' node ' + node);
  }
});

void test('combat reads the same stats the Player stats panel shows', () => {
  const run = createEndless('unify', ['backhand'], ENDLESS_BATTLE_VERSION, { ...TOTALS, rings: { bossWins: 0, rareSlots: [] }, edits: EDITS });
  assert.equal(run.phase.kind, 'combat');
  if (run.phase.kind !== 'combat') return;
  const { player } = run.phase.combat;
  const panel = buildStats(profileRun('unify', TOTALS, EDITS).character);
  const live = combatantBonuses(player);
  for (const key of ['shieldPercent', 'shieldFlat', 'meleePercent', 'meleeFlat', 'rangePercent', 'magicPercent', 'magicFlat',
    'afflictionDamagePercent', 'healingPercent', 'startingEnergy', 'retainEnergy', 'maxEnergy', 'handSize'] as const)
    assert.equal(live[key], panel[key], key);
  assert.equal(player.maxHp, panel.maxHp);
});
