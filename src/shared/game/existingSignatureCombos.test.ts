import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rangerHasSwift } from '../constants/rangerRework.ts';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { actionsOf, endTurn, endTurnSteps, passivesOf, plannedHeroMove, removeFallen, startCombat } from './combat.ts';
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
  const fresh = fight(['apollyonSeraph']);
  assert.equal(intent(fresh).name, 'Seal of the Host');
  const start = endTurn(fresh);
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

void test('adjacent wolves strengthen Pack Ambush and reservists do not join', () => {
  const ready = endTurn(fight(['wolfCentaur', 'ivoryWerewolf'], ['front', 'front']));
  const wolf = ready.heroes.find(unit => unit.heroId === 'wolfCentaur')!;
  const attackOf = (state: CombatState) => plannedHeroMove(wolf, state.heroes, state.fieldObjects, state)?.move.effects.find(effect => effect.kind === 'attack');
  assert.equal(attackOf(ready)?.hits, 2);
  const retired = { ...ready, heroes: ready.heroes.map(unit => unit.heroId === 'ivoryWerewolf' ? { ...unit, inReserve: true as const } : unit) };
  assert.equal(attackOf(retired)?.hits, 1);
});

void test('Dwarf Cannon Powder Backlash warns in intent, is adjacent only, triggers once, and respects Guard', () => {
  const adjacent = fight(['dwarfCannon']);
  assert.match(intent(adjacent).intents.find(intent => intent.kind === 'hold')!.label, /powder backlash/i);
  const destroyed = (state: CombatState) => removeFallen({ ...state, heroes: state.heroes.map(unit => ({ ...unit, hp: 0 })) });
  const after = destroyed(adjacent);
  assert.equal(after.player.hp, adjacent.player.hp - 8);
  assert.ok(after.playHistory?.some(entry => 'attackName' in entry && entry.attackName === 'Powder Backlash'));
  assert.equal(removeFallen(after).player.hp, after.player.hp);
  const guarded = destroyed({ ...adjacent, player: { ...adjacent.player, guard: 20 } });
  assert.equal(guarded.player.hp, adjacent.player.hp);
  assert.ok(guarded.player.guard < 20);
  const shielded = destroyed({ ...adjacent, player: { ...adjacent.player, statuses: { ...adjacent.player.statuses, invincible: 1 } } });
  assert.equal(shielded.player.hp, adjacent.player.hp);
  assert.equal(shielded.player.statuses.invincible, 0);
  const ranged = fight(['dwarfCannon'], ['back']);
  assert.equal(destroyed(ranged).player.hp, ranged.player.hp);
  const older = fight(['dwarfCannon'], ['front'], false);
  assert.equal(destroyed(older).player.hp, older.player.hp);
});

void test('Powder Backlash hurts adjacent enemy units, excludes diagonals, and chains each Cannon only once', () => {
  const ready = fight(['dwarfCannon', 'dwarfCannon', 'squire'], ['front', 'front', 'back']);
  const [one, two, distant] = ready.heroes;
  assert.ok(one && two && distant);
  const after = removeFallen({ ...ready, heroes: [{ ...one, hp: 0 }, { ...two, hp: 4 }, distant] });
  assert.equal(after.player.hp, ready.player.hp - 16);
  assert.deepEqual(after.fallen.map(unit => unit.uid), [one.uid, two.uid]);
  assert.equal(after.heroes[0]?.hp, distant.hp);
  assert.equal(after.playHistory?.filter(entry => 'attackName' in entry && entry.attackName === 'Powder Backlash').length, 2);
  const far = { ...ready, heroes: [{ ...one, row: 'back' as const, hp: 0 }, { ...two, row: 'back' as const }, distant] };
  const friendly = removeFallen(far);
  assert.equal(friendly.player.hp, far.player.hp);
  assert.ok(friendly.heroes.find(unit => unit.uid === two.uid)!.hp < two.hp);
});

// --- RANGER REWORK (CONQUEST v126) ---
const rangerFight = (ids: HeroId[], rows: HeroRow[]) => {
  const state = fight(ids, rows);
  return { ...state, heroes: state.heroes.map(unit => unit.heroId === 'lysa' ? { ...unit, rangerRework: true as const } : unit) };
};
const lysaOf = (state: CombatState) => state.heroes.find(unit => unit.heroId === 'lysa')!;

void test('Reworked Ranger Snare Hones itself instead of marking the villain', () => {
  const start = rangerFight(['lysa', 'archer'], ['back', 'front']);
  const snared = step(start, 'Snare');
  assert.equal(snared.player.statuses.weaken, start.player.statuses.weaken);
  assert.equal(snared.lysaHunt, undefined);
  assert.equal(lysaOf(snared).statuses.hone, 2);
  assert.ok(!intent(start).intents.some(entry => entry.label?.includes('Cleanse it')));
});

void test('Reworked Ranger Hone adds damage to every Range hit of Marked Volley', () => {
  const ready = endTurn(rangerFight(['lysa', 'archer'], ['back', 'front']));
  const unhoned = { ...ready, heroes: ready.heroes.map(unit => unit.heroId === 'lysa' ? { ...unit, statuses: { ...unit.statuses, hone: 0 } } : unit) };
  const honed = step(ready, 'Marked Volley');
  const plain = step(unhoned, 'Marked Volley');
  assert.equal(plain.player.hp - honed.player.hp, 8);
});

void test('Ranger keeps Swift (+1 move) only outside Conquest v132-v154', () => {
  assert.ok(rangerHasSwift(131));
  assert.ok(!rangerHasSwift(132));
  assert.ok(!rangerHasSwift(154));
  assert.ok(rangerHasSwift(155));
  assert.ok(rangerHasSwift(LATEST_CONQUEST_VERSION));
});

void test('Ranger acts once without Swift and only legacy replays keep Swift', () => {
  const reworked = rangerFight(['lysa'], ['back']);
  assert.ok(!passivesOf(lysaOf(reworked)).includes('swift'));
  const legacySwift = { ...lysaOf(reworked), legacyRangerSwift: true as const };
  assert.ok(passivesOf(legacySwift).includes('swift'));
  assert.equal(actionsOf(legacySwift), 2);
  assert.equal(actionsOf(lysaOf(reworked)), 1);
  const legacy = fight(['lysa'], ['back']);
  assert.ok(!passivesOf(lysaOf(legacy)).includes('swift'));
  assert.equal(actionsOf(lysaOf(legacy)), 1);
});

void test('Reworked Ranger rotation Snare Hones itself by 1 and never Weakens', () => {
  const start = rangerFight(['lysa'], ['back']);
  const rotation = { ...start, heroes: start.heroes.map(unit => ({ ...unit, signatureCombo: { readyTurn: 0, lane: 0, spent: true as const }, moveIndex: 1 })) };
  assert.equal(plannedHeroMove(rotation.heroes[0]!, rotation.heroes)?.move.name, 'Snare');
  const snared = step(rotation, 'Snare');
  assert.equal(snared.player.statuses.weaken, 0);
  assert.equal(lysaOf(snared).statuses.hone, 1);
});
