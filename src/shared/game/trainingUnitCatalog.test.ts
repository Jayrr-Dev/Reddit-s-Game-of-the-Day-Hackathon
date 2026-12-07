import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_HERO_IDS, soloUnitScenario } from './sandbox.ts';
import { APPROVED_ROSTER_VARIANTS, isApprovedRosterId } from './approvedRoster.ts';
import { groupTrainingUnitsByRegion, trainingUnitLabels, trainingUnitRegion } from './trainingUnitCatalog.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { groupMapsByCampaignRegion } from './routeLocation.ts';

void test('regional training lists contain every unit once, in campaign order', () => {
  const groups = groupTrainingUnitsByRegion(ALL_HERO_IDS);
  assert.deepEqual(groups.map(group => group.label), [...CAMPAIGN_REGION_NAMES, 'Other encounters']);
  assert.deepEqual(groups.flatMap(group => group.heroIds).toSorted(), ALL_HERO_IDS.toSorted());
  assert.equal(trainingUnitRegion('priest'), 0);
  assert.equal(trainingUnitRegion('elfQueen'), 2);
  assert.equal(trainingUnitRegion('dwarfMusketeer'), 4);
  assert.equal(trainingUnitRegion('cervielBow'), 3);
  assert.equal(trainingUnitRegion('archangelMikhael'), 8);
  assert.equal(trainingUnitRegion('ballista'), undefined);
});

void test('Mori is selectable alongside Yulael in the Astral Highlands Units list', () => {
  const groups = groupTrainingUnitsByRegion(ALL_HERO_IDS);
  const astral = groups.find(group => group.label === 'Astral Highlands');
  assert.ok(astral?.heroIds.includes('angelknightYulael'));
  assert.ok(astral?.heroIds.includes('lightLordMori'));
  assert.equal(groups.flatMap(group => group.heroIds).filter(id => id === 'lightLordMori').length, 1);
  assert.deepEqual(soloUnitScenario('lightLordMori').heroIds, ['lightLordMori']);
});

void test('unit card labels distinguish race from combat style', () => {
  assert.deepEqual(trainingUnitLabels('elfBladedancer'), { race: 'Elf', style: 'Rogue' });
  assert.deepEqual(trainingUnitLabels('dwarfMusketeer'), { race: 'Dwarf', style: 'Sniper' });
  assert.deepEqual(trainingUnitLabels('shieldmaiden'), { race: 'Human', style: 'Tank' });
  assert.deepEqual(trainingUnitLabels('hedgeWizard'), { race: 'Human', style: 'Mage' });
  assert.deepEqual(trainingUnitLabels('valen'), { race: 'Human', style: 'Paladin' });
  for (const id of ALL_HERO_IDS) {
    assert.ok(trainingUnitLabels(id).race && trainingUnitLabels(id).style, id);
  }
});

void test('training roster lists every approved newcomer once as a solo encounter', () => {
  const groups = groupTrainingUnitsByRegion(ALL_HERO_IDS.filter(isApprovedRosterId));
  const ids = groups.flatMap(group => group.heroIds);
  assert.equal(ids.length, 15);
  assert.deepEqual(ids.toSorted(), Object.keys(APPROVED_ROSTER_VARIANTS).toSorted());
  for (const id of ids) assert.deepEqual(soloUnitScenario(id).heroIds, [id]);
});

void test('training region maps sit once under their first campaign region', () => {
  const names = ['Village Green', 'King’s Road', 'Mountain Pass', 'Snowfield', 'Throne Hall', 'Nowhere'];
  const groups = groupMapsByCampaignRegion(names);
  assert.deepEqual(groups.map(group => group.label), [CAMPAIGN_REGION_NAMES[0], CAMPAIGN_REGION_NAMES[1], CAMPAIGN_REGION_NAMES[8], 'Other maps']);
  assert.deepEqual(groups.map(group => group.mapIndices.map(index => names[index])),
    [['Village Green', 'King’s Road'], ['Snowfield', 'Mountain Pass'], ['Throne Hall'], ['Nowhere']]);
});
