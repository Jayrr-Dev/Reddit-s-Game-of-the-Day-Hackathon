import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BATTLE_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION } from '../constants/battleTrials.ts';
import { OFFICER_TITLES, REGION_NICKNAMES } from '../constants/unitNicknames.ts';
import type { HeroId } from './heroes.ts';
import { unitDisplayName, withUnitNicknames } from './unitNicknames.ts';

// --- FIXTURES ---
const WAVE: { uid: number; heroId: HeroId; nickname?: string }[] = [{ uid: 1, heroId: 'holt' }, { uid: 2, heroId: 'templar' }, { uid: 3, heroId: 'squire' }];

// --- TESTS ---
void test('Officers get a titled regional name, Elites a name, grunts keep their type', () => {
  const [officer, elite, grunt] = withUnitNicknames(WAVE, SIEGE_COMMAND_CONQUEST_VERSION, 3, 'run:4:1:0');
  const [title, name] = officer!.nickname!.split(' ');
  assert.ok(OFFICER_TITLES.includes(title!) && REGION_NICKNAMES[3]!.includes(name!));
  assert.ok(REGION_NICKNAMES[3]!.includes(elite!.nickname!));
  assert.equal(grunt!.nickname, undefined);
  assert.equal(unitDisplayName(grunt!), 'Squire');
});

void test('names are seeded, and runs before v93 keep unit types', () => {
  assert.deepEqual(withUnitNicknames(WAVE, SIEGE_COMMAND_CONQUEST_VERSION, 0, 'same'), withUnitNicknames(WAVE, SIEGE_COMMAND_CONQUEST_VERSION, 0, 'same'));
  assert.ok(withUnitNicknames(WAVE, BATTLE_TRIALS_CONQUEST_VERSION, 0, 'same').every(unit => !('nickname' in unit)));
});
