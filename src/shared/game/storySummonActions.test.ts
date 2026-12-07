import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playCard, startCombat } from './combat.ts';
import { attackWithFieldGolems, FIELD_OBJECTS, fieldSlotOf, openFieldGuardTurn, openPlacementSlots, tickFieldTriggers } from './fieldObjects.ts';
import type { CardId } from './cards.ts';
import type { CombatState } from './types.ts';

const SUMMONS = ['brambleFamiliar', 'chapelSentinel', 'cinderHound', 'kilnWitness', 'lanternWhelp', 'colossus', 'sedgeSaint'] as const satisfies readonly CardId[];

function summon(id: typeof SUMMONS[number]) {
  const original = startCombat({ hp: 70, maxHp: 100, deck: [id], heroIds: ['squire'], might: 1, seed: 4 });
  const card = { ...original, energy: 10, hand: [id] } satisfies CombatState;
  const slot = openPlacementSlots(card)[0]!;
  const tile = fieldSlotOf(slot)!;
  const ready = { ...card, heroes: original.heroes.map(hero => ({ ...hero, row: tile.row, col: tile.col + 1, hp: 100, maxHp: 100, guard: 0 })) };
  const placed = playCard(ready, 0, slot, [slot]);
  const object = placed.fieldObjects?.[0];
  assert.equal(object?.kind, id);
  assert.equal(object?.slot, slot);
  assert.equal(placed.hand.length, 0);
  return { placed, object: object! };
}

void test('all seven event summons can be played onto a legal combat tile', () => {
  for (const id of SUMMONS) summon(id);
});

void test('the five attackers emit their existing combat cue when striking forward', () => {
  for (const id of ['brambleFamiliar', 'cinderHound', 'lanternWhelp', 'colossus', 'sedgeSaint'] as const) {
    const { placed, object } = summon(id);
    const hit = attackWithFieldGolems(placed);
    const target = hit.heroes[0]!;
    assert.ok(target.hp < placed.heroes[0]!.hp, id);
    assert.equal(hit.fieldExplosions?.find(cue => cue.uid === object.uid && cue.kind === 'iceGolem')?.targets?.[0], target.uid, id);
    if (id === 'brambleFamiliar') assert.ok(hit.player.hp > placed.player.hp);
    if (id === 'cinderHound' || id === 'lanternWhelp') assert.equal(target.statuses.burn, FIELD_OBJECTS[id].burn);
    if (id === 'sedgeSaint') {
      assert.equal(target.statuses.poison, FIELD_OBJECTS.sedgeSaint.firstHitPoison);
      assert.equal(attackWithFieldGolems(hit).heroes[0]!.statuses.poison, target.statuses.poison);
    }
  }
});

void test('the two defensive summons do not attack and keep their separate Guard mechanics', () => {
  const chapel = summon('chapelSentinel');
  const chapelTick = tickFieldTriggers(chapel.placed);
  assert.equal(attackWithFieldGolems(chapel.placed), chapel.placed);
  assert.equal(chapelTick.player.guard - chapel.placed.player.guard, FIELD_OBJECTS.chapelSentinel.triggeredGuard);
  assert.equal(chapelTick.fieldExplosions?.find(cue => cue.uid === chapel.object.uid)?.kind, 'iceWardPulse');
  const kiln = summon('kilnWitness');
  assert.equal(attackWithFieldGolems(kiln.placed), kiln.placed);
  assert.equal(openFieldGuardTurn(kiln.placed).fieldObjects?.[0]?.guard, FIELD_OBJECTS.kilnWitness.fixedGuard);
});
