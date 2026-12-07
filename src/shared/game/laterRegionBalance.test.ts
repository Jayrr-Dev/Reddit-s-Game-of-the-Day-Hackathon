import { slowGrowthPowerRatio, slowOfficerPowerRatio } from '../constants/tierGrowth.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { powerLevelOf } from '../balance/unitPower.ts';
import { buildAreaBattles, conquestStops, isConquestVersion, storyWaveMight } from './conquestAreas.ts';
import { getHero, type HeroId } from './heroes.ts';
import { movesForHeroPhase } from './heroPhases.ts';
import { LATER_REGIONS, LATEST_REGION_BALANCE_VERSION, type LaterBalanceVersion, type LaterRegion } from './laterRegionBalance.ts';
import { tunedBossMight, tunedRegionFor } from './regionalEncounterBalance.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { describeUnitStats, createSandboxWith } from './sandbox.ts';

const bands: Record<LaterRegion, readonly [number, number, number, number, number]> = {
  3: [115, 329, 405, 591, 1183],
  4: [288, 828, 842, 1107, 2214],
  5: [724, 2081, 1750, 2073, 4146],
  6: [1820, 5234, 3636, 3881, 7762],
  7: [4577, 13160, 7555, 7267, 14534],
  8: [11510, 33090, 15698, 13606, 27213],
};
/** Grunt and Elite bands follow the slower v151 growth (constants/tierGrowth.ts). */
const slowBand = (region: LaterRegion, band: readonly [number, number, number, number, number]) =>
  [band[0] * slowGrowthPowerRatio(region), band[1] * slowGrowthPowerRatio(region), band[2] * slowOfficerPowerRatio(region), band[3], band[4]] as const;
const legacyTrialSins = new Set<HeroId>(['greed', 'sloth', 'envy', 'pride', 'gluttony', 'lust']);
for (const [key, profile] of Object.entries(LATER_REGIONS)) {
  if (!profile) continue;
  const region = Number(key) as LaterRegion;
  const current = profile.version;
  const previous = (current - 1) as LaterBalanceVersion;
  void test('Act ' + (region + 1) + ' balances the live roster and preserves legacy routes', () => {
    assert.ok(isConquestVersion(current));
    assert.equal(tunedRegionFor(region, current), region);
    assert.equal(tunedRegionFor(region, previous), undefined);
    const seen = new Map<HeroId, { roles: Set<string>; scales: Set<number> }>();
    for (let stop = region * STOPS_PER_REGION + 1; stop <= (region + 1) * STOPS_PER_REGION; stop++) {
      for (const key of ['remaining-audit-0', 'remaining-audit-3', 'remaining-audit-5']) {
        for (const branch of [0, 1] as const) {
          const route = conquestStops(key, stop, branch, current, true);
          assert.deepEqual(route, conquestStops(key, stop, branch, previous, true));
          for (const [option, entry] of route.entries()) {
            if (!entry.site) continue;
            const fresh = buildAreaBattles(entry.site, key, stop, option, current);
            const old = buildAreaBattles(entry.site, key, stop, option, previous);
            const topology = (battles: typeof fresh) => battles.map(b => ({ ...b, waves: b.waves.map(w => ({ name: w.name, heroIds: w.heroIds })) }));
            assert.deepEqual(topology(fresh), topology(old));
            for (const battle of fresh) for (const [waveIndex, wave] of battle.waves.entries()) {
              wave.heroIds.forEach((id, index) => {
                const row = seen.get(id) ?? { roles: new Set(), scales: new Set() };
                const role = index > 0 && battle.finish !== 'elite' ? 'escort' : battle.finish;
                row.roles.add(role);
                row.scales.add(storyWaveMight(battle, waveIndex, stop, current));
                seen.set(id, row);
                const expected = index === 0 && battle.finish !== 'elite' ? tunedBossMight(region, id) : undefined;
                if (expected !== undefined) assert.equal(wave.might, expected);
              });
            }
          }
        }
      }
    }
    assert.ok(seen.size >= 11);
    for (const [id, row] of seen) {
      if (region === 8 && legacyTrialSins.has(id)) continue;
      const unit = profile.units[id];
      assert.ok(unit, id + ' is missing regional stats');
      const def = getHero(id);
      const role = row.roles.has('region-boss') || row.roles.has('secret-boss') || row.roles.has('dragon-boss') ? 4 :
        row.roles.has('location-boss') ? 3 : ['grunt', 'elite', 'officer'].indexOf(def.tier);
      const escortOnly = row.roles.has('escort') && !row.roles.has('elite');
      const target = slowBand(region, bands[region])[role]! * (escortOnly ? .4 : 1);
      const might = profile.bossMight[id] ?? 1;
      const score = powerLevelOf(id, might, region);
      // Grunt/Elite slow growth scales HP and damage by the square root of the power ratio, an
      // estimate (Armor, statuses and flat effects don't shrink), so those roles get a looser band.
      const tolerance = role <= 2 ? .55 : .03;
      assert.ok(Math.abs(score - target) / target <= tolerance, id + ': ' + score + ' vs ' + target);
      const training = createSandboxWith(4, [id], true, undefined, undefined, undefined, undefined, undefined,
        might, undefined, region).heroes[0]!;
      assert.equal(Number(describeUnitStats(id, might, region).find(stat => stat.label === 'HP')!.value), training.maxHp);
      for (const candidate of [training, ...(def.secondPhase ? [{ ...training, phase: 2 as const }] : [])]) {
        for (const move of movesForHeroPhase(candidate, def)) {
          const raw = move.effects.reduce((sum, effect) => sum + (effect.kind === 'attack' ? effect.amount * effect.hits : 0), 0);
          assert.ok(raw <= unit.maxDamage, id + ' ' + move.name + ': ' + raw + ' > ' + unit.maxDamage);
        }
      }
    }
  });
}
void test('latest supported version is actually registered', () => {
  assert.ok(isConquestVersion(LATEST_REGION_BALANCE_VERSION));
});
