import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroIntent } from './describe.ts';

const encounter = (legacyFormation = false) => startCombat({
  heroIds: ['dwarfCannon'], deck: ['backhand'], hp: 300, maxHp: 300, might: 1, seed: 7, legacyFormation,
});

void test('Dwarf Cannon fires one shot with Knockback 2, then cycles Reload, four-pellet Grapeshot, Reload', () => {
  const start = encounter();
  // Give the player two lines of space to be displaced through.
  const ready = { ...start, heroes: [{ ...start.heroes[0]!, row: 'front' as const, col: 1 }] };
  const intent = describeHeroIntent(ready.heroes[0]!, ready.heroes, 0, ready.player);
  assert.equal(intent.name, 'Cannon Fire');
  assert.equal(intent.intents.find(part => part.kind === 'knockBack')?.text, '2');
  const fired = endTurn(ready);
  assert.equal(ready.player.hp - fired.player.hp, Number(intent.intents.find(part => part.kind === 'range')?.text));
  assert.equal(fired.forcedMovement?.distance, 2);
  assert.equal(plannedHeroMove(fired.heroes[0]!, fired.heroes)?.move.name, 'Reload');
  const reloaded = endTurn(fired);
  assert.equal(reloaded.player.hp, fired.player.hp);
  const volley = plannedHeroMove(reloaded.heroes[0]!, reloaded.heroes)?.move;
  assert.equal(volley?.name, 'Grapeshot');
  const pellets = volley?.effects[0];
  assert.ok(pellets?.kind === 'attack' && pellets.type === 'range' && pellets.amount === 3 &&
    pellets.hits === 4 && pellets.weapon === 'gun');
  const volleyIntent = describeHeroIntent(reloaded.heroes[0]!, reloaded.heroes, 0, reloaded.player);
  const sprayed = endTurn(reloaded);
  const [perHit, hits] = volleyIntent.intents.find(part => part.kind === 'range')!.text.split(/[^0-9]+/).map(Number);
  assert.equal(hits, 4);
  assert.equal(reloaded.player.hp - sprayed.player.hp, perHit! * hits!);
  assert.equal(sprayed.forcedMovement?.count, fired.forcedMovement?.count);
  assert.equal(plannedHeroMove(sprayed.heroes[0]!, sprayed.heroes)?.move.name, 'Reload');
  const fullCycle = endTurn(sprayed);
  assert.equal(plannedHeroMove(fullCycle.heroes[0]!, fullCycle.heroes)?.move.name, 'Cannon Fire');
});

void test('already-issued Story runs retain the old Cannon Fire and Reload rotation', () => {
  const state = encounter(true);
  const intent = describeHeroIntent(state.heroes[0]!, state.heroes, 0, state.player);
  assert.equal(intent.intents.find(part => part.kind === 'knockBack')?.text, '1');
  const { legacyFormation: _legacy, ...currentCannon } = state.heroes[0]!;
  const standardDamage = describeHeroIntent(currentCannon,
    state.heroes, 0, state.player).intents.find(part => part.kind === 'range')?.text;
  assert.equal(intent.intents.find(part => part.kind === 'range')?.text, standardDamage);
  const reload = endTurn(state);
  assert.equal(plannedHeroMove(reload.heroes[0]!, reload.heroes)?.move.name, 'Reload');
  const nextFire = endTurn(reload);
  assert.equal(plannedHeroMove(nextFire.heroes[0]!, nextFire.heroes)?.move.name, 'Cannon Fire');
});
