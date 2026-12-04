import assert from 'node:assert/strict';
import { test } from 'node:test';
import { powerLevelOf } from '../balance/unitPower.ts';
import { heroAttackOf } from './combat.ts';
import { campaignPreviewsOf } from './campaignUnitPreview.ts';
import { ARCHANGEL_BOSSES, GRANDANGEL_BOSSES } from './conquestAreas.ts';
import { tunedBossMight, tunedRegionFor } from './regionalEncounterBalance.ts';
import { describeHeroMoveList } from './describe.ts';
import { getHero, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { regionBalanceOf } from './regionBalance.ts';
import { createSandboxWith, describeUnitStats } from './sandbox.ts';

void test('every regional roster has a real regional wave reference', () => {
  for (const [region, roster] of REGIONAL_UNIT_IDS.entries()) {
    for (const id of new Set(Object.values(roster).flat() as HeroId[])) {
      assert.ok(campaignPreviewsOf(id).some(match => match.region === region && match.label.endsWith('Reinforcement')), id);
    }
  }
});

void test('capital bosses use their exact campaign might; the solo fight matches both HP and moves shown', () => {
  for (const [region, id] of [...GRANDANGEL_BOSSES, ...ARCHANGEL_BOSSES].entries()) {
    const preview = campaignPreviewsOf(id)[0]!;
    assert.equal(preview.region, region);
    assert.equal(preview.might, tunedBossMight(tunedRegionFor(region), id) ?? regionBalanceOf(region).bossMight);
    const fight = createSandboxWith(32, [id], true, undefined, undefined, undefined, undefined, undefined, preview.might);
    assert.equal(fight.campaignRules, true);
    const hp = describeUnitStats(id, preview.might).find(stat => stat.label === 'HP');
    assert.equal(Number(hp?.value), fight.heroes[0]!.maxHp);
  }
  assert.ok(describeHeroMoveList('archangelMikhael', 1.146).some(move => move.name.includes('Light Through the Rift')));
  assert.equal(powerLevelOf('archangelMikhael', 1.146), 13991);
});

void test('regional attack and passive stat values use the same math as combat', () => {
  const id = 'dwarfMusketeer';
  const context = campaignPreviewsOf(id)[0]!;
  const story = describeHeroMoveList(id, context.might)[0]!.intents[0]!;
  const attack = getHero(id).moves[0]!.effects[0]!;
  assert.equal(attack.kind, 'attack');
  if (attack.kind !== 'attack') throw new Error('Expected a ranged attack');
  const fight = createSandboxWith(32, [id], true, undefined, undefined, undefined, undefined, undefined, context.might);
  assert.equal(Number(story.text), heroAttackOf(fight.heroes[0]!, attack).perHit);
  assert.equal(describeUnitStats(id).find(stat => stat.label === 'HP')?.value, String(getHero(id).maxHp));
  assert.equal(describeUnitStats(id, context.might).find(stat => stat.label === 'Speed')?.value, String(getHero(id).speed));
  assert.ok(campaignPreviewsOf('lightLordMori').length > 1);
});

void test('unit backdrops come from regional terrain or the specific campaign encounter', () => {
  assert.equal(campaignPreviewsOf('snowRanger')[0]?.map, 'Snowfield');
  assert.equal(campaignPreviewsOf('dwarfMusketeer')[0]?.map, 'Dwarf Forge Hall');
  assert.equal(campaignPreviewsOf('elfQueen')[0]?.map, 'Elven Forest');
  assert.equal(campaignPreviewsOf('abbess')[0]?.map, 'Cathedral Nave');
  assert.equal(campaignPreviewsOf('greed')[0]?.kind, 'secret');
  assert.equal(campaignPreviewsOf('lust')[0]?.region, 5);
  assert.equal(campaignPreviewsOf('lust')[0]?.map, 'Ancient Ruins');
  // New runs swap Pride (Dawnfire) and the Holy Dragon (Threefold Reach).
  assert.equal(campaignPreviewsOf('pride')[0]?.region, 6);
  assert.equal(campaignPreviewsOf('holyDragon').find(preview => preview.kind === 'secret')?.region, 3);
  assert.equal(campaignPreviewsOf('archangelMikhael')[0]?.kind, 'capital');
});

void test('previews use the might new runs give, not a legacy wave might stacked on tuned stats', () => {
  // Version 4 layout showed the Horned Sentinel at might 3.95 on Act 9 stats: 516,285 power.
  for (const preview of campaignPreviewsOf('hornedSentinel')) assert.equal(preview.might, 1, preview.label);
  const summit = campaignPreviewsOf('hornedSentinel').find(preview => preview.region === 8)!;
  assert.equal(powerLevelOf('hornedSentinel', summit.might, summit.region), 33090);
});
