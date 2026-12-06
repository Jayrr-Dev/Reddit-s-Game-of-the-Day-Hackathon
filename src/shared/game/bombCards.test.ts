import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOMB_CARDS, PLACED_BOMBS, type PlacedBombId } from './bombCards.ts';
import { cardsOfRarity, NEW_STORY_UTILITY_CARD_IDS, type CardId } from './cards.ts';
import { playCard, startCombat, targetsFor } from './combat.ts';
import { describeCard } from './describe.ts';
import { openPlacementSlots, tickFieldTriggers } from './fieldObjects.ts';
import { usesOf } from './uses.ts';
import { rollOffers, rollStoryPreviewOffers } from './rewards.ts';

const fight = (id: CardId) => {
  const start = startCombat({ hp: 90, maxHp: 90, deck: [id], heroIds: ['squire', 'squire', 'archer'], might: 1, seed: 4 });
  return {
    ...start, hand: [id], energy: 10,
    heroes: start.heroes.map((hero, index) => ({
      ...hero, hp: 60, maxHp: 60, row: index === 2 ? 'horizon' as const : 'front' as const, col: index,
    })),
  };
};

void test('every new fantasy bomb is a released Utility with three printed uses', () => {
  for (const id of Object.keys(BOMB_CARDS) as (keyof typeof BOMB_CARDS)[]) {
    assert.ok(cardsOfRarity(BOMB_CARDS[id].rarity).includes(id));
    assert.equal(BOMB_CARDS[id].type, 'utility');
    assert.equal(usesOf(id, 1), 3, 'extra uses from skills do not alter the printed cap');
    assert.ok(describeCard(id).includes('Uses 3/3'));
  }
});

void test('placed bombs expend a card use, count down, then apply their effects once', () => {
  for (const id of Object.keys(PLACED_BOMBS) as PlacedBombId[]) {
    const before = fight(id);
    const slot = openPlacementSlots(before).find(value => value === 3) ?? openPlacementSlots(before)[0]!;
    const spec = PLACED_BOMBS[id];
    const placed = playCard(before, 0, slot, [slot]);
    assert.equal(placed.fieldObjects?.[0]?.hitsRemaining, spec.triggerHits, id);
    assert.deepEqual(placed.heroes.map(unit => unit.hp), before.heroes.map(unit => unit.hp));
    assert.equal(placed.usesSpent[id], 1);
    let ticking = placed;
    for (let step = 1; step < spec.triggerHits; step++) {
      ticking = tickFieldTriggers(ticking);
      assert.equal(ticking.fieldObjects?.[0]?.hitsRemaining, spec.triggerHits - step);
    }
    const blasted = tickFieldTriggers(ticking);
    assert.equal(blasted.fieldObjects?.length, 0);
    assert.equal(blasted.fieldExplosions?.at(-1)?.bombKind, id);
    const targetIds = blasted.fieldExplosions?.at(-1)?.targets ?? [];
    assert.ok(targetIds.length > 0, id);
    const hit = blasted.heroes.find(hero => hero.uid === targetIds[0])!;
    assert.equal(hit.hp < 60, spec.onDeath.amount > 0, id);
    assert.ok((hit.statuses[spec.status] ?? 0) > 0, id);
    assert.equal(blasted.heroes[2]?.hp, 60, 'does not hit enemies outside its area');
    assert.equal(tickFieldTriggers(blasted).fieldExplosions, blasted.fieldExplosions);
  }
});

void test('mini bombs affect exactly the chosen hero and leave no field object', () => {
  for (const id of ['cinderPip', 'frostBead', 'duskAmpoule'] as const) {
    const before = fight(id);
    const uid = before.heroes[1]!.uid;
    assert.ok(targetsFor(before, id).some(target => target.uid === uid));
    const after = playCard(before, 0, uid);
    assert.equal(after.usesSpent[id], 1);
    assert.ok(after.heroes[1]!.hp < 60);
    assert.equal(after.heroes[0]!.hp, 60);
    assert.equal(after.heroes[2]!.hp, 60);
    assert.equal(after.fieldObjects?.length ?? 0, 0);
  }
});

void test('the modern Utility bundle does not enter seeded legacy reward tiers', () => {
  const modern = new Set(NEW_STORY_UTILITY_CARD_IDS);
  const sampled: CardId[] = [];
  for (let seed = 1; seed <= 128; seed++) {
    assert.ok(rollOffers(seed, 'elite').every(id => !modern.has(id)));
    sampled.push(...rollStoryPreviewOffers(seed, 'elite', 3, { offerCount: 5 }));
  }
  assert.ok(sampled.some(id => modern.has(id)), 'new Story has modern Utility options');
});
void test('Storm Lantern applies exactly six Shock with no direct damage; old replays retain damage and Shock 3', () => {
  for (const legacy of [false, true]) {
    const scenario = fight('stormLantern');
    const before = legacy ? { ...scenario, player: { ...scenario.player, legacyStormLanternDamage: true as const } } : scenario;
    const rules = describeCard('stormLantern', before.player).join(' ');
    assert.ok(rules.includes(legacy ? 'Shock 3' : 'Shock 6'));
    assert.equal(rules.includes('Damage 10'), legacy);
    const slots = openPlacementSlots(before);
    const slot = slots.find(value => value === 3) ?? slots[0]!;
    const placed = playCard(before, 0, slot, [slot]);
    const resolved = tickFieldTriggers(tickFieldTriggers(tickFieldTriggers(placed)));
    const targets = resolved.fieldExplosions?.at(-1)?.targets ?? [];
    assert.ok(targets.length > 0);
    for (const hero of resolved.heroes) {
      const nearby = targets.includes(hero.uid);
      assert.equal(hero.hp, legacy && nearby ? 50 : 60);
      assert.deepEqual(hero.statuses, { ...before.heroes.find(unit => unit.uid === hero.uid)!.statuses, shock: nearby ? (legacy ? 3 : 6) : 0 });
    }
  }
});
