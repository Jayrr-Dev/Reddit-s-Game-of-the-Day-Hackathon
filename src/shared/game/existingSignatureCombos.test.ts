import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, endTurnSteps, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroIntent } from './describe.ts';
import { getHero, type HeroId } from './heroes.ts';
import type { CombatState, HeroRow } from './types.ts';

function fight(ids: HeroId[], rows: HeroRow[] = ids.map(() => 'front'), enabled = true) {
  const state = startCombat({ hp: 800, maxHp: 800, deck: ['backhand'], heroIds: ids,
    seed: 973, might: 1, approvedSignatureCombos: enabled, boltReloads: true, siegeCloseKnockback: true });
  return { ...state, heroes: state.heroes.map((unit, index) => ({ ...unit, row: rows[index]!, col: index as 0 | 1 | 2, moveIndex: 0 })) };
}
const intent = (state: CombatState) => describeHeroIntent(state.heroes[0]!, state.heroes, 0, state.player);
const step = (state: CombatState, name: string) => {
  const at = endTurnSteps(state).find(entry => entry.move?.name === name);
  assert.ok(at, name);
  return at.state;
};

void test('Holt guards living allies in his own line then shoves on his normal next turn', () => {
  const start = fight(['holt', 'squire', 'archer'], ['front', 'front', 'back']);
  assert.equal(intent(start).name, 'Hold the Line');
  const guarded = step(start, 'Hold the Line');
  assert.deepEqual(guarded.heroes.map(unit => unit.guard), [6, 6, 0]);
  const armed = endTurn(start);
  assert.equal(intent(armed).name, 'Break the Line');
  const breakLine = step(armed, 'Break the Line');
  assert.ok((breakLine.forcedMovement?.distance ?? 0) > 0);
  assert.equal(breakLine.heroes[0]?.moveIndex, 0);
});

void test('Lysa applies a clearable ranged mark and then uses Marked Volley', () => {
  const ready = endTurn(fight(['lysa', 'archer'], ['back', 'front']));
  assert.ok(ready.lysaHunt);
  assert.equal(intent(ready).name, 'Marked Volley');
  const cleansed = { ...ready, player: { ...ready.player, cleanseCasts: (ready.player.cleanseCasts ?? 0) + 1,
    statuses: { ...ready.player.statuses, weaken: 0 } } };
  const marked = step(ready, 'Marked Volley');
  const unmarked = step(cleansed, 'Marked Volley');
  assert.equal(unmarked.player.hp - marked.player.hp, 8);
});

void test('Werewolf heals only from actual damage of a pre-existing Bleed tick', () => {
  const ready = endTurn(fight(['ivoryWerewolf']));
  assert.ok(ready.heroes[0]?.bloodHunt);
  const hurt = { ...ready, heroes: ready.heroes.map(unit => ({ ...unit, hp: unit.maxHp - 10 })) };
  const clean = { ...hurt, player: { ...hurt.player, statuses: { ...hurt.player.statuses, bleed: 0 } } };
  const hunted = step(hurt, 'Blood Hunt');
  const fresh = step(clean, 'Blood Hunt');
  assert.ok(hunted.heroes[0]!.hp > fresh.heroes[0]!.hp);
  assert.equal(fresh.heroes[0]?.hp, hurt.heroes[0]?.hp);
});

void test('Wolf-Centaur pull sets the threatened lane, and leaving it avoids Pack Ambush', () => {
  const ready = endTurn(fight(['wolfCentaur'], ['back']));
  assert.equal(intent(ready).name, 'Pack Ambush');
  assert.equal(ready.heroes[0]?.signatureCombo?.lane, ready.travelRows);
  const moved = { ...ready, travelRows: (ready.travelRows ?? 0) - 1 };
  assert.ok(step(ready, 'Pack Ambush').player.hp < ready.player.hp);
  assert.equal(step(moved, 'Pack Ambush').player.hp, moved.player.hp);
});

void test('Apollyon telegraphs the marked lane, impacts Cloak/Aloft there, and misses if you move', () => {
  const start = fight(['apollyonSeraph']);
  assert.equal(intent(start).name, 'Blade Fan');
  assert.match(intent(start).intents[0]!.label, /move forward or back/i);
  const ready = endTurn(start);
  const hidden = { ...ready, player: { ...ready.player, statuses: { ...ready.player.statuses, cloak: 2, aloft: 2 } } };
  assert.ok(step(hidden, 'Sixfold Verdict').player.hp < hidden.player.hp);
  const avoided = { ...hidden, travelRows: (hidden.travelRows ?? 0) + 1 };
  assert.equal(step(avoided, 'Sixfold Verdict').player.hp, avoided.player.hp);
});

void test('Ballista winds up, fires a pin without shove, and retains Siege Bolt 2; Cannon Broadside keeps Repel and reload', () => {
  const start = fight(['ballista'], ['back']);
  assert.equal(intent(start).name, 'Wind Up');
  const armed = endTurn(start);
  const bolt = step(armed, 'Pinning Bolt');
  assert.ok(bolt.player.statuses.pin > 0);
  assert.equal(bolt.forcedMovement, undefined);
  assert.equal(intent(bolt).name, 'Reload');
  assert.deepEqual(getHero('ballista').moves.find(move => move.name === 'Siege Bolt')?.effects.find(effect => effect.kind === 'knockBack'),
    { kind: 'knockBack', lines: 2 });
  const cannon = fight(['dwarfCannon']);
  assert.equal(intent(cannon).name, 'Cannon Fire');
  assert.equal(step(cannon, 'Cannon Fire').forcedMovement?.distance, 2);
  const close = { ...cannon, heroes: [{ ...cannon.heroes[0]!, moveIndex: 2 }] };
  assert.equal(intent(close).name, 'Repel');
});

void test('new combos never enter older signed combat settings', () => {
  const old = fight(['holt'], ['front'], false);
  assert.equal(plannedHeroMove(old.heroes[0]!, old.heroes)?.move.name, 'Rally');
});
