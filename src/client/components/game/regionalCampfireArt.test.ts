import assert from 'node:assert/strict';
import { test } from 'node:test';
import { regionIndexOf } from '../../../shared/game/kingdom.ts';
import { STOPS_PER_REGION } from '../../../shared/game/rules.ts';
import { regionalCampfireArt } from './regionalCampfireArt.ts';

const filenames = [
  'gilded-lowlands', 'glacier-march', 'veiled-wilds', 'threefold-reach', 'dominion-escarpment',
  'astral-highlands', 'dawnfire-basin', 'twin-eclipse-range', 'world-summit',
];

void test('regional art stays on the current region through its last stop', () => {
  const art = Object.fromEntries(filenames.map(slug => ['../../assets/terrain/respite/' + slug + '.webp', slug]));
  filenames.forEach((slug, index) => {
    const firstStop = index * STOPS_PER_REGION + 1;
    const bossStop = (index + 1) * STOPS_PER_REGION;
    assert.equal(regionalCampfireArt(art, regionIndexOf(firstStop)), slug);
    assert.equal(regionalCampfireArt(art, regionIndexOf(bossStop)), slug);
  });
  assert.equal(regionalCampfireArt(art, regionIndexOf(filenames.length * STOPS_PER_REGION + 1)), undefined);
});

void test('unset regions and incomplete art sets leave the generic campfire available', () => {
  const art = { '../../assets/terrain/respite/gilded-lowlands.webp': 'Gilded' };
  assert.equal(regionalCampfireArt(art, undefined), undefined);
  assert.equal(regionalCampfireArt(art, -1), undefined);
  assert.equal(regionalCampfireArt(art, 1), undefined);
  assert.equal(regionalCampfireArt({}, 0), undefined);
  assert.equal(regionalCampfireArt(art, 0), 'Gilded');
});
