import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CITY_BOSS_ARENAS, cityBossArenaMeta } from './cityBossArenaManifest.ts';
import { buildAreaBattles, conquestStops, LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { getHero } from './heroes.ts';
import { STOPS_PER_REGION } from './rules.ts';

void test('every current Story city finale has a unique map-matched arena and only flight moves get half-ground', () => {
  const expected = new Set<string>();
  for (let region = 0; region < 9; region++) {
    const at = (region + 1) * STOPS_PER_REGION - 1;
    for (const [branch, { site }] of conquestStops('city-arena-test', at, 0, LATEST_CONQUEST_VERSION).entries()) {
      if (site?.kind !== 'city' || !site.cityBoss) continue;
      const finale = buildAreaBattles(site, 'city-arena-test', at, branch, LATEST_CONQUEST_VERSION).at(-1);
      assert.equal(finale?.finish, 'location-boss', site.name);
      const arena = cityBossArenaMeta(site);
      assert.ok(arena, site.name);
      assert.equal(arena[5] === 50, getHero(site.cityBoss).moves.some(move => move.effects.some(effect => effect.kind === 'soar')), site.name);
      assert.equal(cityBossArenaMeta({ name: site.name }), undefined);
      expected.add(arena[2]);
    }
  }
  assert.equal(expected.size, CITY_BOSS_ARENAS.length);
  for (const stem of expected) {
    const asset = new URL('../../client/assets/terrain/boss/cities/' + stem + '.webp', import.meta.url);
    assert.ok(existsSync(asset), stem);
    assert.equal(readFileSync(asset).toString('ascii', 8, 12), 'WEBP', stem);
  }
});
