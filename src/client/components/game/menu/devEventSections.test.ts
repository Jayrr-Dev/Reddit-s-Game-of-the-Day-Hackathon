import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENT_LIBRARY } from '../../../../shared/game/eventLibrary.ts';
import { FIERY_CORRUPTION_CURIOS, CORRUPTED_KEY_CURIO_ID } from '../../../../shared/game/storyCurioFieryCorruption.ts';
import { KEMOR_QUEST_GATE } from '../../../../shared/game/storyCurioKemor.ts';
import { CORRUPTED_EVENTS, groupDevEventsBySection } from './devEventSections.ts';

void test('Corrupted Events groups the 15 discoveries and 2 encounters without changing their pool types', () => {
  const sections = groupDevEventsBySection(EVENT_LIBRARY);
  const group = sections.find(section => section.type === CORRUPTED_EVENTS)?.group ?? [];
  assert.deepEqual(new Set(group.map(event => event.id)), new Set([
    ...FIERY_CORRUPTION_CURIOS.map(event => event.id), CORRUPTED_KEY_CURIO_ID, KEMOR_QUEST_GATE,
  ]));
  assert.equal(group.length, 17);
  assert.equal(group.filter(event => event.type === 'Global' && event.curio).length, 15);
  assert.equal(group.filter(event => event.type === 'Triggered' && !event.curio).length, 2);
  assert.equal(sections.flatMap(section => section.group).length, EVENT_LIBRARY.length);
});
