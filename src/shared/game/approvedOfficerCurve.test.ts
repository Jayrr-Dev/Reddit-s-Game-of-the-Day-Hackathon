// ===================================================================
// APPROVED OFFICER CURVE TESTS
// The four late approved Officers sit at the locked Officer power for
// their act (docs/BALANCING.md), between the region's grunts and Elites.
// ===================================================================
import assert from 'node:assert/strict';
import test from 'node:test';
import { COST_CURVE_CONFIG } from '../balance/costCurveConfig.ts';
import { unitPower } from '../balance/unitPower.ts';
import { tunedBaseHp } from './regionalEncounterBalance.ts';
import { slowOfficerPowerRatio } from '../constants/tierGrowth.ts';

const LOCKED_OFFICER_POWER = [
  ['orreryKeeperAldric', 5, 1750, 'starBlade', 'griffonKnight'],
  ['sunCaptainAzhar', 6, 3636, 'duneSpearman', 'royalGuard'],
  ['eclipseMarshalDaerys', 7, 7555, 'drakeSquire', 'moonKnight'],
  ['judgmentEngine', 8, 15698, 'angelAssassin', 'hornedSentinel'],
] as const;

for (const [id, region, target, grunt, elite] of LOCKED_OFFICER_POWER) {
  void test(`${id} plays at its region's Officer power`, () => {
    const power = unitPower(COST_CURVE_CONFIG, id, region).power;
    // From v152 Officers follow the slower ×1.70 growth (an estimate, so a loose band).
    const slowed = target * slowOfficerPowerRatio(region);
    assert.ok(Math.abs(power - slowed) / slowed < 0.55, `${id} power ${power} vs ${slowed}`);
    assert.ok(power > unitPower(COST_CURVE_CONFIG, grunt, region).power);
    // Since v151 Elites grow slower, so the Officer sits above them too.
    assert.ok(power > unitPower(COST_CURVE_CONFIG, elite, region).power);
  });
}

void test('runs before the officer curve keep the plain region scale', () => {
  assert.equal(tunedBaseHp(6, 'sunCaptainAzhar', 75, false, true, false), 481);
});
