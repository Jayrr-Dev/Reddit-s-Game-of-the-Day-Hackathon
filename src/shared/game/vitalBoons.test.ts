import assert from 'node:assert/strict';
import test from 'node:test';
import { createEndless, VITAL_POWERS_ENDLESS_VERSION } from './endless.ts';
import { borrowedBenefit, rollBorrowedPowers } from './borrowedPowers.ts';
import { gearMaxHpTradePercent } from './character.ts';
import { HALLOWED_MARROW, SERAPHS_GIRDLE } from './equipmentCatalog.ts';
import { rollSinCurioStock } from './sinCurios.ts';

// --- GEAR ---
void test('Vital Boon gear raises max HP by a percent and stacks across slots', () => {
  assert.equal(gearMaxHpTradePercent({ rings: [SERAPHS_GIRDLE, null], amulet: HALLOWED_MARROW } as never), -65);
  assert.equal(gearMaxHpTradePercent({ rings: [null, null], amulet: null } as never), 0);
});

void test('Sloth shows the Sanctum shelf only on runs that allow it', () => {
  const plain = rollSinCurioStock('sloth', 400, 42, true, true, [], { tomes: true });
  const vital = rollSinCurioStock('sloth', 400, 42, true, true, [], { tomes: true, vitalGear: true });
  assert.deepEqual(vital.slice(0, plain.length), plain);
  assert.equal(vital.length - plain.length, 2);
  assert.ok(vital.slice(plain.length).every(offer => offer.id.startsWith('vr-vital-')));
});

// --- BORROWED POWERS ---
void test('Sanctified Flesh and Dune Bulwark only roll at Rare or Legendary, and only when enabled', () => {
  const run = createEndless('2026-12-07', undefined, VITAL_POWERS_ENDLESS_VERSION);
  assert.equal(run.phase.kind, 'combat');
  if (run.phase.kind !== 'combat') return;
  const seen = { vital: 0, old: 0 };
  for (let wave = 0; wave < 400; wave++) {
    for (const power of rollBorrowedPowers('vital:' + wave, wave, run.phase.combat, run.deck, undefined, { vitalPowers: true })) {
      if (/Sanctified Flesh|Dune Bulwark/.test(borrowedBenefit(power))) {
        seen.vital++;
        assert.ok(power.rarity === 'rare' || power.rarity === 'legendary');
      }
    }
    for (const power of rollBorrowedPowers('vital:' + wave, wave, run.phase.combat, run.deck))
      if (/Sanctified Flesh|Dune Bulwark/.test(borrowedBenefit(power))) seen.old++;
  }
  assert.ok(seen.vital > 0);
  assert.equal(seen.old, 0);
});
