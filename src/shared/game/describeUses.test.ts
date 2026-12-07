import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeCard, describeCardUse } from './describe.ts';
import { createCombatant } from './combatant.ts';
import { ALL_CARD_IDS, getCard } from './cards.ts';

void test('every Use card puts its final-use behavior in the tooltip only', () => {
  for (const id of ALL_CARD_IDS) {
    const lines = describeCard(id);
    assert.ok(lines.every(line => !line.includes('The final use')), id);
    assert.equal(lines.some(line => /\bConsume \d+\/\d+/.test(line)), getCard(id).keywords.includes('exhaust'), id);
    if (getCard(id).keywords.includes('exhaust')) assert.match(describeCardUse(id)?.description ?? '', /\nThe final use \*\*(destroys|removes)\*\*/, id);
  }
});

void test('Uses tooltip matches three-use Apples, three-use potions, and spent uses', () => {
  assert.ok(describeCard('goldenApple').some(line => /\bConsume 3\/3/.test(line)));
  assert.equal(describeCardUse('goldenApple')?.label, 'Consume');
  assert.match(describeCardUse('goldenApple')?.description ?? '', /destroys\*\* this copy for the rest of the run/);
  assert.match(describeCardUse('goldenApple')?.description ?? '', /\*\*3\*\* plays left/);
  assert.ok(describeCard('healingPotion').some(line => line.includes('Consume 3/3')));
  assert.match(describeCardUse('healingPotion')?.description ?? '', /destroys\*\* this copy for the rest of the run/);
  assert.ok(describeCard('rushPotion').some(line => line.includes('Consume 3/3')));
  assert.match(describeCardUse('rushPotion')?.description ?? '', /\*\*3\*\* plays left/);
  assert.ok(describeCard('rushPotion', undefined, undefined, 1).some(line => line.includes('Consume 2/3')));
  assert.match(describeCardUse('rushPotion', 1)?.description ?? '', /\*\*2\*\* plays left/);
  assert.match(describeCardUse('rushPotion', 2)?.description ?? '', /\*\*1\*\* play left/);
  assert.equal(describeCardUse('arcaneBolt'), null);
  assert.match(describeCardUse('goldenApple')?.description ?? '', /this run/);
  assert.match(describeCardUse('rushPotion')?.description ?? '', /this run/, 'no live fighter: today\'s run-wide rule');
  assert.match(describeCardUse('rushPotion', 0, createCombatant(50, 50))?.description ?? '', /this fight/, 'a pre-v91 fighter still resets each fight');
});

void test('Uses tooltip matches the bonus use from Overflow', () => {
  const player = { ...createCombatant(50, 50), skillPicks: [{ branch: 3, tier: 3, slot: 1 }] };
  assert.ok(describeCard('healingPotion', player).includes('Consume 4/4, Hold'));
  assert.ok(describeCard('healingPotion', player, undefined, 1).includes('Consume 3/4, Hold'));
  assert.ok(describeCard('ascendance', player).includes('Consume 3/3'));
  assert.match(describeCardUse('healingPotion', 0, player)?.description ?? '', /\*\*4\*\* plays left/);
  assert.match(describeCardUse('healingPotion', 1, player)?.description ?? '', /\*\*3\*\* plays left/);
});

void test('Use N/3 counts plays per fight: the last play Removes the copy and the count resets next fight', async () => {
  const { spendUse, hasRunUses, runUsesSpent } = await import('./uses.ts');
  const { KEYWORD_INFO } = await import('./describe.ts');
  const cards = await import('./cards.ts');
  // Borrow a Consume card and give it the per-fight Use keyword instead.
  const id = 'goldenApple' as const;
  const original = cards.getCard(id);
  const patched = { ...original, keywords: original.keywords.map(k => k === 'exhaust' ? 'fightUse' as const : k) };
  Object.assign(original, patched);
  try {
    assert.equal(KEYWORD_INFO.fightUse.label, 'Use');
    assert.equal(hasRunUses(id, false, true), false);
    assert.ok(describeCard(id).some(line => /^Use 3\/3\b/.test(line)), describeCard(id).join(' | '));
    let spent = {};
    for (let i = 0; i < 2; i++) spent = spendUse(spent, id).usesSpent;
    assert.deepEqual(runUsesSpent(spent, false, true), {});
    assert.equal(spendUse(spent, id).isExhausted, true);
  } finally {
    Object.assign(original, { keywords: original.keywords.map(k => k === 'fightUse' ? 'exhaust' as const : k) });
  }
});
