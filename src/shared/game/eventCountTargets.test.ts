import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { DevEvent } from './eventLibrary.ts';
import { eventCountRows, EVENT_COUNT_TOTAL, GLOBAL_EVENT_COUNT_TOTAL } from './eventCountTargets.ts';

const item = (id: string, type: DevEvent['type'], rarity: DevEvent['rarity'], location?: string): DevEvent =>
  ({ id, type, rarity, title: id, description: '', art: 'ruins', choices: [], ...(location && { location }) });

void test('event targets track all campaign regions and Global; count shared encounters once in each eligible region', () => {
  const benny = { ...item('benny', 'Region', 'Rare'), curio: {
    region: 'Glacier March', alternateRegion: 'Gilded Lowlands', room: { title: 'Benny', detail: '' },
  } };
  const global = item('note', 'Global', 'Legendary');
  const rows = eventCountRows([benny, benny, global, item('cache', 'Region', 'Uncommon', 'Gilded Lowlands'),
    item('quest', 'Triggered', 'Legendary', 'Glacier March')], [global, item('draft', 'Global', 'Legendary')]);
  assert.equal(EVENT_COUNT_TOTAL, 30);
  assert.equal(GLOBAL_EVENT_COUNT_TOTAL, 44);
  assert.equal(rows.length, 10);
  assert.deepEqual(rows[0]?.tiers.map(tier => tier.target), [3, 5, 8, 12, 16]);
  for (const region of rows.slice(1)) {
    assert.deepEqual(region.tiers.map(tier => tier.target), [2, 3, 5, 8, 12]);
  }
  assert.deepEqual(rows[0]?.tiers[0], { rarity: 'Legendary', target: 3, live: 1, draft: 1 });
  assert.equal(rows.find(row => row.scope === 'Glacier March')?.live, 1);
  assert.equal(rows.find(row => row.scope === 'Gilded Lowlands')?.live, 2);
  assert.equal(rows.find(row => row.scope === 'Twin Eclipse Range')?.live, 0);
});
