import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GODLY_CITY_CONQUEST_VERSION } from '../constants/godlyCity.ts';
import { cityGodlyBlessingOf, GODLY_FIGHT_REWARDS } from './cityGodlyBlessing.ts';
import { buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { goldRewardFor } from './gold.ts';
import { getCard } from './cards.ts';
import { createHeroUnit } from './combat.ts';
import { createRun, runReducer, type RunState } from './run.ts';

// --- FIXTURES ---
const CITY: AreaSite = { name: 'Giltgate', map: 'Castle Gates', kind: 'city', cityBoss: 'twinAxeKnight', flavour: '' };
const STOP = 4;

/** A run camped after the City Gate, about to walk into street fight 2. */
function streetCamp(run: number): RunState {
  const base = createRun('godly-city', undefined, run, 0, [], undefined, 1, undefined, false, GODLY_CITY_CONQUEST_VERSION);
  const battles = buildAreaBattles(CITY, 'godly-city', STOP, 0, GODLY_CITY_CONQUEST_VERSION, 0);
  return { ...base, stop: STOP, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    area: { site: CITY, stop: { kind: 'horde', heroIds: [], site: CITY }, battles, battle: 1, wave: 0, approach: 0 } };
}
const blessingOf = (camp: RunState) => cityGodlyBlessingOf({ run: camp, stop: STOP, site: CITY, option: 0, battle: camp.area!.battles[2], battleIndex: 2 });

/** Starts street fight 2 and wins it at once with a Backhand on a 1-HP unit. */
function winStreetFight(camp: RunState): RunState {
  const started = runReducer(camp, { type: 'areaCamp', choice: 'continue' });
  if (started.phase.kind !== 'combat') return started;
  const uid = started.phase.combat.nextUid;
  const ready: RunState = { ...started, area: { ...started.area!, wave: started.area!.battles[2]!.waves.length - 1 },
    phase: { ...started.phase, combat: { ...started.phase.combat, energy: 5, hand: ['backhand'],
      heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }] } } };
  return runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: uid });
}

void test('a Blessing III win adds a Legendary card or equipment; I and II add none', () => {
  const camps = Array.from({ length: 1500 }, (_, run) => streetCamp(run));
  const third = camps.find(run => blessingOf(run)?.tier === 3)!;
  const first = camps.find(run => blessingOf(run)?.tier === 1)!;
  const won = winStreetFight(third);
  assert.equal(won.phase.kind, 'reward');
  if (won.phase.kind !== 'reward') return;
  const legendaryCard = won.phase.foundCards?.some(id => getCard(id).rarity === 'legendary');
  const legendaryGear = won.phase.godlyLoot && won.character.inventory.some(item => item.id === (won.phase as { godlyLoot?: string }).godlyLoot);
  assert.ok(legendaryCard || legendaryGear, 'Blessing III pays a Legendary');
  const plain = winStreetFight(first);
  assert.equal(plain.phase.kind === 'reward' && (plain.phase.godlyLoot ?? plain.phase.foundCards?.length), undefined);
});

void test('a rolled city blessing spawns the blessed unit and its win pays double Gold', () => {
  const camp = Array.from({ length: 300 }, (_, run) => streetCamp(run)).find(run => blessingOf(run));
  assert.ok(camp, 'some run meets a blessed unit');
  const blessing = blessingOf(camp)!;
  const started = runReducer(camp, { type: 'areaCamp', choice: 'continue' });
  assert.equal(started.phase.kind, 'combat');
  if (started.phase.kind !== 'combat') return;
  const blessed = started.phase.combat.heroes.filter(unit => unit.godlyBlessing);
  assert.deepEqual(blessed.map(unit => [unit.uid, unit.godlyBlessing]), [[blessing.slot + 1, blessing.tier]]);

  // Skip to the last wave and finish its one remaining 1-HP unit with a Backhand.
  const uid = started.phase.combat.nextUid;
  let run: RunState = { ...started, area: { ...started.area!, wave: started.area!.battles[2]!.waves.length - 1 },
    phase: { ...started.phase, combat: { ...started.phase.combat, energy: 5, hand: ['backhand'],
      heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }] } } };
  run = runReducer(run, { type: 'playCard', handIndex: 0, targetUid: uid });
  assert.equal(run.phase.kind, 'reward');
  const receipt = run.goldVictories.at(-1);
  assert.equal(receipt?.godlyBlessing, blessing.tier);
  const plain = goldRewardFor('x', 1, 'elite');
  assert.equal(goldRewardFor('x', 1, 'elite', undefined, undefined, undefined, 0, 0, 0, 0, blessing.tier), plain * GODLY_FIGHT_REWARDS[blessing.tier].goldMultiplier);
  if (run.phase.kind === 'reward') assert.equal(run.phase.godlyBlessing, blessing.tier);
});
