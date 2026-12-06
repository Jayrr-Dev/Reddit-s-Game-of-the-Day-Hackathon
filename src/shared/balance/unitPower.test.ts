import assert from 'node:assert/strict';
import { isCityObstacleId } from '../game/obstacles.ts';
import test from 'node:test';
import { campaignPreviewsOf } from '../game/campaignUnitPreview.ts';
import { getHero, HEROES, type HeroId } from '../game/heroes.ts';
import { trainingUnitRegion } from '../game/trainingUnitCatalog.ts';
import { COST_CURVE_CONFIG, withOverride } from './costCurveConfig.ts';
import { setUnitOverrides } from '../game/unitOverrides.ts';
import { allUnitPowers, powerLevelOf, scenarioPowerOf, toughnessOf, unitPower, villainDamagePerTurn } from './unitPower.ts';

const CONFIG = COST_CURVE_CONFIG;

void test('The villain deals a full turn of energy at the curve price', () => {
  assert.equal(villainDamagePerTurn(CONFIG), 24);
});

void test('Power is threat times the turns it takes to kill the unit', () => {
  const squire = unitPower(CONFIG, 'squire');
  // Swing 5, Raise Shield (Guard 4 + 3): 6 a turn on average; 24 HP in the front line.
  assert.equal(squire.threat, 6);
  assert.equal(squire.toughness, 24);
  assert.equal(squire.power, Math.round(6 * (24 / 24) * 10) / 10);
});

void test('Armor and standing out of Melee reach both add toughness', () => {
  assert.ok(toughnessOf(CONFIG, getHero('brannoc')) > getHero('brannoc').maxHp);
  assert.equal(toughnessOf(CONFIG, getHero('archer')), 14 * (1 + CONFIG.unit.backlineShield));
});

void test('Every unit gets a finite, positive power and overrides change it', () => {
  const powers = allUnitPowers(CONFIG);
  assert.equal(powers.length, Object.keys(HEROES).length);
  // Obstacles never act, so they have no threat: they only add toughness to a wave.
  for (const unit of powers) assert.ok(Number.isFinite(unit.power) && (unit.power > 0 || isCityObstacleId(unit.id)), unit.id);
  const tougherVillain = withOverride(CONFIG, 'curve.energyValue', 16);
  assert.ok(unitPower(tougherVillain, 'squire').power < unitPower(CONFIG, 'squire').power);
});

void test('The power level badge is a whole number that follows admin stat edits', () => {
  const before = powerLevelOf('squire');
  assert.equal(before, Math.round(unitPower(CONFIG, 'squire').power));
  setUnitOverrides({ squire: { maxHp: 28 } });
  try {
    assert.ok(powerLevelOf('squire') > before);
  } finally {
    setUnitOverrides({});
  }
});

void test('scenario power counts every unit and accounts for overlapping threats', () => {
  const solo = scenarioPowerOf(['squire']);
  assert.equal(solo.power, powerLevelOf('squire'));
  assert.equal(solo.overlap, 0);
  assert.equal(scenarioPowerOf(['pride'], 4.75).power, powerLevelOf('pride', 4.75));
  assert.equal(scenarioPowerOf(['lust'], 3.35).power, powerLevelOf('lust', 3.35));
  const pair = scenarioPowerOf(['squire', 'squire']);
  assert.equal(pair.units, 2);
  assert.ok(pair.power > 2 * solo.power && pair.overlap > 0);
  assert.deepEqual(scenarioPowerOf(['squire', 'archer']), scenarioPowerOf(['archer', 'squire']));
  assert.deepEqual(scenarioPowerOf([]), { units: 0, power: 0, overlap: 0 });
});

// --- GILDED LOWLANDS POWER BANDS ---
// Bands relative to the hero at full health (about 90 power = 1.0):
// grunts about 0.07, officers about 0.5, city bosses 1.0, region and
// secret bosses about 2.0. Valen and Brannoc stay above the officer band
// on purpose (elite officers), so they are not checked here.
const GILDED_LOWLANDS_BANDS = [
  { ids: ['archer', 'bard', 'hedgeWizard', 'priest', 'rogue', 'shieldmaiden', 'squire', 'townCrossbowman'], min: 6, max: 7.5 },
  { ids: ['holt', 'lysa', 'seris', 'maren'], min: 43, max: 48 },
  // General Khan no longer guards Giltgate (the Grand Griffon does), so only Arturus is checked.
  { ids: ['holyKing'], min: 85, max: 95 },
  { ids: ['grandangelCambiel', 'greed'], min: 170, max: 190 },
] as const;

/**
 * The power the training Units tab badge shows: the unit's Gilded Lowlands
 * encounter might, or its home region and might 1 when it has none (officers).
 */
const gildedLowlandsPower = (id: HeroId): number => {
  const preview = campaignPreviewsOf(id).find((entry) => entry.region === 0);
  return powerLevelOf(id, preview?.might, preview?.region ?? trainingUnitRegion(id));
};

void test('Gilded Lowlands units and officers sit in their power bands', () => {
  for (const { ids, min, max } of GILDED_LOWLANDS_BANDS) {
    for (const id of ids) {
      const power = gildedLowlandsPower(id);
      assert.ok(power >= min && power <= max, `${id}: ${power} outside ${min}-${max}`);
    }
  }
});
