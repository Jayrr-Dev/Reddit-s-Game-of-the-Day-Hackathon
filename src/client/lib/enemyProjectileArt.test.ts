import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { HEROES, getHero, type HeroId } from '../../shared/game/heroes.ts';
import { enemyShotArt } from './enemyProjectileArt.ts';

void test('every catalog Range attack resolves to art and each custom sprite exists', () => {
  const custom = new Set<string>();
  const rangedUnits = new Set<string>();
  for (const id of Object.keys(HEROES) as HeroId[]) {
    for (const move of getHero(id).moves) {
      const range = move.effects.some(effect => effect.kind === 'attack' && effect.type === 'range');
      if (!range) continue;
      rangedUnits.add(id);
      const shot = enemyShotArt(id, 'range', move.name);
      assert.ok(shot, id + ': ' + move.name);
      if (shot.look) custom.add(shot.look);
    }
  }
  for (const [id, move] of [['hymnEngine', 'Hymn Blast'], ['starfallLens', 'Starbeam'], ['sunMirror', 'Solar Lance'], ['judgmentEngine', 'Spear of Heaven']] as const) {
    const shot = enemyShotArt(id, 'magic', move);
    assert.ok(shot?.look);
    custom.add(shot.look);
  }
  for (const look of custom) {
    const href = new URL('../assets/enemy-projectiles/' + look + '.svg', import.meta.url);
    assert.ok(existsSync(href), look);
    assert.match(readFileSync(href, 'utf8'), /^<svg [^>]*viewBox="0 0 112 40"/);
  }
  assert.ok(rangedUnits.size >= 31);
  assert.equal(custom.size, 24);
});

void test('special moves use distinctive silhouettes without affecting player combat', () => {
  assert.deepEqual(enemyShotArt('frostTrebuchet', 'range', 'Glacier Stone'), { kind: 'throw', look: 'iceBoulder' });
  assert.deepEqual(enemyShotArt('thornpodBombard', 'range', 'Thornpod Volley'), { kind: 'throw', look: 'thornpod' });
  assert.deepEqual(enemyShotArt('harpoonWhaler', 'range', 'Volley'), { kind: 'spear', look: 'harpoon' });
  assert.deepEqual(enemyShotArt('ballista', 'range', 'Piercing Bolt'), { kind: 'quarrel', look: 'siegeBolt' });
  assert.deepEqual(enemyShotArt('dwarfCannon', 'range', 'Grapeshot'), { kind: 'grapeshot' });
  assert.deepEqual(enemyShotArt('dwarfMusketeer', 'range', 'Musket Fire'), { kind: 'musket' });
  assert.deepEqual(enemyShotArt('archangelMikhael', 'range', 'Taxiarch', true), { kind: 'spear' });
  assert.equal(enemyShotArt('frostTrebuchet', 'melee', 'Repel'), undefined);
  assert.equal(enemyShotArt('starfallLens', 'support', 'Focus'), undefined);
  assert.equal(enemyShotArt('rimeWitch', 'magic', 'Ordinary Cast'), undefined);
});
