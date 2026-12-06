import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardId } from './cards.ts';
import { CURIO_ARTIFACTS_CONQUEST_VERSION, ENVY_CURSE_TRADE_CONQUEST_VERSION, LATEST_CONQUEST_VERSION, SIN_CARD_TRADES_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { capacityTiersForBag } from './capacityUpgrades.ts';
import { createRun, canChooseStoryCurio, runReducer, type RunState } from './run.ts';
import { ENVY_CURSE_CURIO_ID, ENVY_CURSE_FAMILY, GLUTTONY_FEAST_CURIO_ID, GREED_BUYOUT_CURIO_ID, GREED_BUYOUT_GOLD, gluttonyFeastJewelry } from './storyCurioSinTrades.ts';
import { storyCurioChoices, storyCurioFor } from './storyCurios.ts';
import { drawCurioEvent } from './eventLibrary.ts';
import { WORLD_CURSES, worldCurseFor } from './worldCurses.ts';

// --- FIXTURES ---
const LEGENDARY: CardId = 'crimsonExplosion';

/** A run standing at one Sin trade event with a small deck and a free bag slot. */
function atEvent(id: string, deck: CardId[], version: ConquestVersion = LATEST_CONQUEST_VERSION): RunState {
  const base = createRun('sin-trade-test:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...base, deck: [...base.deck, ...deck], startingCapacity: capacityTiersForBag({}, 0, [], { items: [], album: [], belt: [] }),
    phase: { kind: 'area-camp', explored: 1, storyCurio: { id } } };
}
const lastIndexOf = (run: RunState, card: CardId) => run.deck.lastIndexOf(card);

// --- GATING ---
void test('Envy only joins from v92, so live earlier runs keep their Curio rolls', () => {
  const envy = storyCurioFor(ENVY_CURSE_CURIO_ID)!;
  assert.equal(storyCurioChoices(envy, SIN_CARD_TRADES_CONQUEST_VERSION).length, 0);
  assert.equal(storyCurioChoices(envy, ENVY_CURSE_TRADE_CONQUEST_VERSION).length, 1);
});

void test('Gluttony and Greed are Rare Global events issued from v90', () => {
  for (const id of [GLUTTONY_FEAST_CURIO_ID, GREED_BUYOUT_CURIO_ID]) {
    const event = storyCurioFor(id)!;
    assert.equal(event.rarity, 'Rare');
    assert.equal(event.region, undefined);
    assert.equal(storyCurioChoices(event, CURIO_ARTIFACTS_CONQUEST_VERSION).length, 0);
    assert.equal(storyCurioChoices(event, SIN_CARD_TRADES_CONQUEST_VERSION).length, 1);
  }
});

void test('older runs can never draw a Sin trade', () => {
  const site = { kind: 'field', name: 'Test Road', map: 'Wayside Road' } as never;
  for (let seed = 0; seed < 400; seed++) {
    const drawn = drawCurioEvent({ site, version: CURIO_ARTIFACTS_CONQUEST_VERSION }, [], seed, true);
    assert.ok(![GLUTTONY_FEAST_CURIO_ID, GREED_BUYOUT_CURIO_ID, ENVY_CURSE_CURIO_ID].includes(drawn?.id ?? ''));
  }
});

// --- GLUTTONY ---
void test('a Legendary card always buys Epic or better jewelry from Gluttony', () => {
  for (let attempt = 0; attempt < 40; attempt++) {
    const run = { ...atEvent(GLUTTONY_FEAST_CURIO_ID, [LEGENDARY]), attempt };
    const piece = gluttonyFeastJewelry(run, GLUTTONY_FEAST_CURIO_ID, LEGENDARY);
    assert.ok(piece, 'attempt ' + attempt);
    assert.ok(['Epic', 'Legendary'].includes(equipmentItem(piece.id)!.rarity), piece.id);
  }
});

void test('feeding Gluttony removes the card and adds the jewelry', () => {
  const run = atEvent(GLUTTONY_FEAST_CURIO_ID, [LEGENDARY]);
  const index = lastIndexOf(run, LEGENDARY);
  const next = runReducer(run, { type: 'storyCurioChoice', choice: 0, deckCopies: [{ index, card: LEGENDARY }] });
  assert.equal(next.deck.length, run.deck.length - 1);
  assert.ok(!next.deck.includes(LEGENDARY));
  assert.equal(next.character.inventory.length, run.character.inventory.length + 1);
  assert.ok(next.phase.kind === 'area-camp' && next.phase.storyCurio?.result?.equipment);
});

void test('Gluttony will not take a card when the bag has no room', () => {
  const run = atEvent(GLUTTONY_FEAST_CURIO_ID, [LEGENDARY]);
  const { startingCapacity: _bag, ...full } = run;
  assert.equal(canChooseStoryCurio(full, storyCurioFor(GLUTTONY_FEAST_CURIO_ID)!.choices[0]), false);
});

// --- GREED ---
void test('Greed pays more Gold for rarer cards', () => {
  const prices = [GREED_BUYOUT_GOLD.basic, GREED_BUYOUT_GOLD.common, GREED_BUYOUT_GOLD.uncommon, GREED_BUYOUT_GOLD.rare, GREED_BUYOUT_GOLD.epic, GREED_BUYOUT_GOLD.legendary];
  assert.deepEqual([...prices].sort((a, b) => a - b), prices);
  assert.equal(new Set(prices).size, prices.length);
});

void test('selling to Greed removes the card and pays its rarity price', () => {
  const run = atEvent(GREED_BUYOUT_CURIO_ID, [LEGENDARY]);
  const index = lastIndexOf(run, LEGENDARY);
  const next = runReducer(run, { type: 'storyCurioChoice', choice: 0, deckCopies: [{ index, card: LEGENDARY }] });
  assert.ok(!next.deck.includes(LEGENDARY));
  assert.equal((next.storyCurioGold ?? 0) - (run.storyCurioGold ?? 0), GREED_BUYOUT_GOLD.legendary);
  assert.ok(next.phase.kind === 'area-camp' && next.phase.storyCurio?.result?.gold === GREED_BUYOUT_GOLD.legendary);
});

void test('either Sin can be refused without losing anything', () => {
  for (const id of [GLUTTONY_FEAST_CURIO_ID, GREED_BUYOUT_CURIO_ID, ENVY_CURSE_CURIO_ID]) {
    const run = atEvent(id, [LEGENDARY]);
    const next = runReducer(run, { type: 'storyCurioChoice', choice: 'leave' });
    assert.deepEqual(next.deck, run.deck);
    assert.equal(next.storyCurioGold, run.storyCurioGold);
  }
});

// --- ENVY ---
const STARTER = (run: RunState) => run.deck.find(card => card !== LEGENDARY)!;
const giveEnvy = (run: RunState, card: CardId) =>
  runReducer(run, { type: 'storyCurioChoice', choice: 0, deckCopies: [{ index: run.deck.lastIndexOf(card), card }] });

void test('a poor card earns a Death Curse from Envy, a Legendary one a Conquest Curse', () => {
  const poor = atEvent(ENVY_CURSE_CURIO_ID, [LEGENDARY]);
  const cheap = STARTER(poor);
  const afterPoor = giveEnvy(poor, cheap);
  assert.equal(worldCurseFor(afterPoor.storyCurioCurses?.at(-1))?.family, ENVY_CURSE_FAMILY.basic);
  assert.equal(ENVY_CURSE_FAMILY.basic, 'Death');
  const afterFine = giveEnvy(atEvent(ENVY_CURSE_CURIO_ID, [LEGENDARY]), LEGENDARY);
  assert.equal(worldCurseFor(afterFine.storyCurioCurses?.at(-1))?.family, 'Conquest');
  assert.ok(!afterFine.deck.includes(LEGENDARY));
});

void test('Envy falls back to another family once hers are all taken', () => {
  const run = atEvent(ENVY_CURSE_CURIO_ID, [LEGENDARY]);
  const allConquest = WORLD_CURSES.filter(curse => curse.family === 'Conquest').map(curse => curse.id);
  const next = giveEnvy({ ...run, storyCurioCurses: allConquest }, LEGENDARY);
  assert.equal(worldCurseFor(next.storyCurioCurses?.at(-1))?.family, 'War');
});
