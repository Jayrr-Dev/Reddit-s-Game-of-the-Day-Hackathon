import assert from 'node:assert/strict';
import test from 'node:test';
import { createCharacter } from './character.ts';
import { RESPEC_ITEM } from './items.ts';
import { defaultBuild, isPlayerBuild, type PlayerBuild } from './playerBuild.ts';
import { allowsSkillEdits, respecBuildSkills } from './skillRespec.ts';
import { skillPointsLeft } from './skills.ts';

const pick = { branch: 0, tier: 0, slot: 0 };
const owner = { ...createCharacter(), level: 4, skillPicks: [pick] };
const build: PlayerBuild = {
  ...defaultBuild(),
  character: [{ type: 'setTraitNode', trait: 'vigor', node: 1, owned: true }, { type: 'buySkill', pick }, { type: 'saveTraits' }],
};

void test('respec costs exactly one Tome and refunds only Skills', () => {
  const result = respecBuildSkills(build, { [RESPEC_ITEM]: 2 }, owner);
  assert.equal(result.status, 'respec');
  if (result.status !== 'respec') return;
  assert.equal(result.items[RESPEC_ITEM], 1);
  assert.deepEqual(result.build.character.map(a => a.type), ['setTraitNode', 'saveTraits']);
  assert.equal(result.build.skillRevision, 1);
  assert.ok(isPlayerBuild(result.build));
  assert.equal(skillPointsLeft({ ...owner, skillPicks: [] }), 4);
  assert.equal(allowsSkillEdits(result.build, build), false);
});

void test('no Tome is used for zero skills; no skill changes are returned without a Tome', () => {
  assert.deepEqual(respecBuildSkills(build, { [RESPEC_ITEM]: 2 }, { skillPicks: [] }), { status: 'empty' });
  assert.deepEqual(respecBuildSkills(build, {}, owner), { status: 'unaffordable' });
});

void test('ordinary profile saves keep prior skills and may only append purchases', () => {
  const blank = defaultBuild();
  assert.equal(allowsSkillEdits(blank, build), true);
  assert.equal(allowsSkillEdits(build, blank), false);
  assert.equal(allowsSkillEdits(build, { ...build, character: [...build.character, { type: 'skillPath', pick }] }), false);
  assert.equal(allowsSkillEdits(build, { ...build, character: [...build.character, { type: 'buySkill', pick }] }), true);
  const legacy: PlayerBuild = { ...build, character: [...build.character, { type: 'skillPath', pick }] };
  assert.equal(allowsSkillEdits(legacy, legacy), true);
});
