import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACKPACK_SLOTS } from '../constants/game.ts';
import { LARGER_BACKPACK_CONQUEST_VERSION, STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import {
  createRun,
  canChooseStoryCurio,
  storyCurioChoiceBlockReason,
  type RunState,
} from './run.ts';
import { STORY_CURIOS } from './storyCurios.ts';

// TEST FIXTURES
const MOTH_ID = 'curio-the-moth-in-the-lock';
const moth = STORY_CURIOS.find((event) => event.id === MOTH_ID);
const letItOut = moth?.choices[0];

/** A run standing at the Moth in the Lock with the given gold and pack contents. */
function atMoth(gold: number, packAlbum: readonly string[] = [], version: ConquestVersion = LARGER_BACKPACK_CONQUEST_VERSION): RunState {
  const base = createRun(
    'moth-block-test',
    undefined,
    0,
    0,
    [],
    undefined,
    1,
    undefined,
    false,
    version
  );
  return {
    ...base,
    storyCurioGold: gold,
    curioEventsSeen: [MOTH_ID],
    startingCapacity: {
      stash: 0,
      carry: 0,
      backpack: 0,
      worldItemBag: { items: [], album: [...packAlbum], belt: [] },
    },
    phase: { kind: 'area-camp', explored: 1, storyCurio: { id: MOTH_ID } },
  };
}

// MOTH IN THE LOCK
void test('Let It Out is open with enough gold and a free pack slot', () => {
  assert.ok(letItOut);
  assert.equal(storyCurioChoiceBlockReason(atMoth(149), letItOut), undefined);
  assert.ok(canChooseStoryCurio(atMoth(149), letItOut));
});

void test('Let It Out with a full pack says the pack is full, even with enough gold', () => {
  assert.ok(letItOut);
  const fullPack = Array.from(
    { length: BACKPACK_SLOTS },
    (_, i) => 'card-' + i
  );
  const run = atMoth(149, fullPack);
  assert.equal(canChooseStoryCurio(run, letItOut), false);
  assert.match(
    storyCurioChoiceBlockReason(run, letItOut) ?? '',
    /pack is full/i
  );
});

void test('Let It Out without enough gold names the gold it needs', () => {
  assert.ok(letItOut);
  assert.match(
    storyCurioChoiceBlockReason(atMoth(20), letItOut) ?? '',
    /80 Gold/
  );
});

// AUDIT: EVERY CURIO CHOICE
void test('every Curio choice that is blocked says why', () => {
  for (const gold of [0, 1000])
    for (const entry of STORY_CURIOS) {
      const base = atMoth(gold);
      const run: RunState = {
        ...base,
        curioEventsSeen: [entry.id],
        phase: { kind: 'area-camp', explored: 1, storyCurio: { id: entry.id } },
      };
      for (const option of entry.choices) {
        const reason = storyCurioChoiceBlockReason(run, option);
        assert.equal(
          canChooseStoryCurio(run, option),
          reason === undefined,
          entry.title + ' / ' + option.label
        );
        if (reason !== undefined)
          assert.ok(
            reason.trim().length > 0,
            entry.title + ' / ' + option.label
          );
      }
    }
});

void test('Curios accept a new stack at 12 items in a new run but honor the original cap when replaying', () => {
  assert.ok(letItOut);
  const twelveStacks = Array.from({ length: 12 }, (_, i) => 'card-' + i);
  assert.equal(canChooseStoryCurio(atMoth(149, twelveStacks), letItOut), true);
  const legacy = atMoth(149, twelveStacks, STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION);
  assert.match(storyCurioChoiceBlockReason(legacy, letItOut) ?? '', /pack is full/i);
});
