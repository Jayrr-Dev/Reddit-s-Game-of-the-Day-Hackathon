import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterSectionsByName } from './sectionNameSearch.ts';

const SECTIONS = [
  {
    id: 'lowlands',
    label: 'Gilded Lowlands',
    scenarios: [{ name: 'Archer' }, { name: 'Hedge Wizard' }],
  },
  {
    id: 'forest',
    label: 'Elven Forest',
    scenarios: [{ name: 'Elven Archer' }, { name: 'Dryad' }],
  },
];

void test('blank search keeps every section as is', () => {
  assert.equal(filterSectionsByName(SECTIONS, '  '), SECTIONS);
});

void test('search keeps matching units, ignores case and drops empty sections', () => {
  const archers = filterSectionsByName(SECTIONS, ' ARCH');
  assert.deepEqual(
    archers.map((section) => section.scenarios.map((unit) => unit.name)),
    [['Archer'], ['Elven Archer']]
  );
  const dryads = filterSectionsByName(SECTIONS, 'dryad');
  assert.deepEqual(
    dryads.map((section) => section.id),
    ['forest']
  );
});
