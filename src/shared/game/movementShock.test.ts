import assert from 'node:assert/strict';
import test from 'node:test';
import { createSandboxWith } from './sandbox.ts';
import { canMove, move, moveFromCard } from './movement.ts';
import { hasAttackShock, hasMovementShockShed } from './movementShock.ts';

test('each voluntary Charge or Back Step sheds exactly one Shock without firing it', () => {
  const fight = createSandboxWith(7, ['squire'], true);
  const start = { ...fight, player: { ...fight.player, shockHits: 2, statuses: { ...fight.player.statuses, shock: 3 } } };
  assert.ok(canMove(start, 'backStep'));
  const back = move(start, 'backStep');
  assert.equal(back.player.statuses.shock, 2);
  assert.equal(back.player.shockHits, 2);
  assert.equal(back.player.hp, start.player.hp);
  const charged = moveFromCard(back, 'charge', 2);
  assert.notEqual(charged.travelRows, back.travelRows);
  assert.equal(charged.player.statuses.shock, 1);
  const clear = moveFromCard(charged, 'backStep');
  assert.equal(clear.player.statuses.shock, 0);
  assert.equal(clear.player.shockHits, 0);
  assert.equal(move(clear, 'charge').player.statuses.shock, 0);
});

test('blocked moves do not shed Shock and old combat keeps its issued rules', () => {
  const fight = createSandboxWith(7, ['squire'], true);
  const player = { ...fight.player, shockHits: 2, statuses: { ...fight.player.statuses, shock: 3, pin: 1 } };
  const blocked = { ...fight, player };
  assert.equal(move(blocked, 'backStep'), blocked);
  assert.equal(moveFromCard(blocked, 'backStep'), blocked);
  const { shockShedOnMove: _current, ...old } = player;
  const legacy = { ...fight, player: { ...old, statuses: { ...old.statuses, pin: 0 } } };
  assert.equal(move(legacy, 'backStep').player.statuses.shock, 3);
  assert.equal(hasMovementShockShed({ dailyKey: '2026-12-08', conquestVersion: 194, rankedDaily: true }), false);
  assert.equal(hasMovementShockShed({ dailyKey: '2026-12-09', conquestVersion: 193 }), false);
  assert.equal(hasMovementShockShed({ dailyKey: '2026-12-09', conquestVersion: 194 }), true);
  assert.equal(hasMovementShockShed({ dailyKey: '2026-12-09', currentEndlessMovementShockShed: true, rankedDaily: true }), true);
});

test('attack-based Shock protects old saves and starts on the Dec 10 ranked Daily', () => {
  assert.equal(hasAttackShock({ dailyKey: '2026-12-09', conquestVersion: 201 }), false);
  assert.equal(hasAttackShock({ dailyKey: '2026-12-09', conquestVersion: 202 }), true);
  assert.equal(hasAttackShock({ dailyKey: '2026-12-09', conquestVersion: 202, rankedDaily: true }), false);
  assert.equal(hasAttackShock({ dailyKey: '2026-12-10', conquestVersion: 201, rankedDaily: true }), false);
  assert.equal(hasAttackShock({ dailyKey: '2026-12-10', conquestVersion: 202, rankedDaily: true }), true);
  assert.equal(hasAttackShock({ dailyKey: 'endless', currentEndlessAttackShock: true }), true);
});