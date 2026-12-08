import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOM_EVENTS, ROOM_SECRET_EVENTS } from '../../../shared/game/conquestAreas.ts';
import { roomEncounterArtKind } from './roomEncounterArtKind.ts';

void test('generic card rewards use painted cache or dungeon reliquary art', () => {
  const hidden = ROOM_SECRET_EVENTS.find(event => event.title === 'Hidden Reliquary');
  const quartermaster = ROOM_EVENTS.find(event => event.reward === 'horde');
  assert.ok(hidden && quartermaster);
  assert.equal(roomEncounterArtKind(hidden), 'reliquary');
  assert.equal(roomEncounterArtKind(quartermaster), 'cache');
});

void test('Hex Box uses reliquary art without changing non-reward room art', () => {
  assert.equal(roomEncounterArtKind({}, true), 'reliquary');
  assert.equal(roomEncounterArtKind({ heal: 0.25, secret: true }), 'shrine');
  assert.equal(roomEncounterArtKind({}), 'ruins');
});
