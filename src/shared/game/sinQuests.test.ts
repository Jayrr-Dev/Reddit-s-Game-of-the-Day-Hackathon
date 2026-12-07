import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard, isCardInPlay } from './cards.ts';
import { playCard, startCombat, startPlayerTurn } from './combat.ts';
import { describeCard } from './describe.ts';
import { makeSecretSite, secretAftermath } from './secretEncounters.ts';
import { WRATH_DIALOGUE } from './wrathDialogue.ts';
import { SIN_CARD_SET, SIN_QUEST_DRAFTS, WRATH_MEETING_REQUIREMENT } from './sinQuests.ts';

void test('Pride measures merit against secret bosses, then demands a Charge and Rampage clear before his duel', () => {
  const [epic, legendary] = SIN_QUEST_DRAFTS.pride;
  assert.match(epic.trigger, /secret boss/);
  assert.match(epic.objective, /different secret boss/);
  assert.match(legendary.trigger, /four region bosses and four secret bosses/);
  assert.match(legendary.objective, /Charge.*Rampage.*clear the enemy wave that turn.*challenge Pride/);
});

void test('meeting the previous Lord of Wrath requires three active curses including a Conquest Curse', () => {
  const [first, followup] = SIN_QUEST_DRAFTS.wrath;
  assert.match(WRATH_MEETING_REQUIREMENT, /3 active Curses, including at least 1 Conquest Curse/);
  assert.ok(first.trigger.startsWith(WRATH_MEETING_REQUIREMENT));
  assert.match(first.trigger, /after defeating ten enemies/);
  assert.match(followup.trigger, /key from Red Trail/);
  assert.equal(followup.objective, 'Defeat the Previous Lord of Wrath at The Seventh Seal.');
  assert.equal(first.objective, 'Obtain two additional Curses after accepting this quest.');
  assert.equal(first.card, 'sinWrathEpic');
  assert.equal(followup.card, 'sinWrathLegendary');
  assert.ok(makeSecretSite(8, true)?.flavour?.includes(followup.offer));
  assert.ok(secretAftermath(8)?.includes(followup.turnIn));
  for (const line of [WRATH_DIALOGUE.omen, WRATH_DIALOGUE.offer, WRATH_DIALOGUE.trial, WRATH_DIALOGUE.key])
    assert.doesNotMatch(line, /conquest|curses|tantrum|wraith ender|seventh seal/i);
});

void test('Gluttony’s first quest is offered at an Inn or Shop with over forty run cards', () => {
  assert.equal(SIN_QUEST_DRAFTS.gluttony[0].trigger, 'Enter an Inn or Shop with at least 41 cards in your run deck.');
});

void test('Green of Another Sort requires Hungry Maw, three trashes, and a full inventory at an Inn or Shop', () => {
  const quest = SIN_QUEST_DRAFTS.gluttony[1];
  assert.equal(quest.title, 'Green of Another Sort');
  assert.equal(quest.trigger, 'After claiming Hungry Maw, use the Inventory trash 3 times, then enter an Inn or Shop with a full inventory.');
  assert.equal(quest.card, 'sinGluttonyLegendary');
});

void test('Gluttony dialogue hints at excess without revealing his unlock rules', () => {
  for (const { offer, trigger } of SIN_QUEST_DRAFTS.gluttony) {
    assert.notEqual(offer, trigger);
    assert.doesNotMatch(offer, /\d|forty|three|inventory|Hungry Maw|Inn or Shop/i);
  }
});

void test('the Sin Card Set has distinct Epic and Legendary rewards that do not enter ordinary loot', () => {
  assert.equal(Object.keys(SIN_QUEST_DRAFTS).length, 7);
  assert.equal(new Set(SIN_CARD_SET).size, 14);
  for (const line of Object.values(SIN_QUEST_DRAFTS)) {
    assert.deepEqual(line.map(draft => getCard(draft.card).rarity), ['epic', 'legendary']);
    for (const draft of line) {
      const card = getCard(draft.card);
      const utility = card.type === 'utility';
      assert.equal(card.questOnly, true);
      assert.ok(!card.keywords.includes('unique'));
      assert.equal(card.keywords.includes('exhaust'), utility, draft.card);
      assert.equal(card.uses, utility ? 1 : undefined, draft.card);
      const rules = describeCard(draft.card).join(' ');
      if (utility) assert.match(rules, /Consume 3\/3/, draft.card);
      else assert.doesNotMatch(rules, /Uses? \d+\/\d+/, draft.card);
      assert.equal(isCardInPlay(draft.card), false);
      assert.ok(!cardsOfRarity(getCard(draft.card).rarity).includes(draft.card));
      assert.ok(draft.trigger && draft.objective && draft.offer && draft.turnIn);
    }
  }
});

void test('Tantrum is a Blunt quest reward with Frontline knockback and Lasting', () => {
  const tantrum = getCard('sinWrathEpic');
  assert.equal(tantrum.name, 'Tantrum');
  assert.equal(tantrum.lastingTurns, 3);
  assert.deepEqual(describeCard('sinWrathEpic'), ['Damage 15', 'Knockback 1', 'Frontline', 'Lasting 3']);
  assert.equal(tantrum.edge, 'blunt');
  assert.equal(tantrum.cost, 2);
  assert.equal(tantrum.rarity, 'epic');
  assert.deepEqual(tantrum.effects, [
    { kind: 'damage', amount: 15, hits: 1, target: 'all' },
    { kind: 'push', rows: 1, target: 'all' },
  ]);
  assert.equal(tantrum.questOnly, true);
});

void test('Wraith Ender is a 5-Energy Legendary Blunt quest reward', () => {
  const card = getCard('sinWrathLegendary');
  assert.equal(card.name, 'Wraith Ender');
  assert.equal(card.type, 'melee');
  assert.equal(card.edge, 'blunt');
  assert.equal(card.cost, 5);
  assert.deepEqual(describeCard('sinWrathLegendary'), ['Damage 30', 'Burn ALL 10', 'Knockback 2']);
  assert.deepEqual(card.effects, [
    { kind: 'damage', amount: 30, hits: 1, target: 'one' },
    { kind: 'burn', amount: 10, target: 'all' },
    { kind: 'push', rows: 2, target: 'all' },
  ]);
});

void test('Wraith Ender strikes one frontline enemy and burns every enemy and knocks back the frontline', () => {
  const base = startCombat({ hp: 100, maxHp: 100, deck: ['sinWrathLegendary'], heroIds: ['squire', 'squire', 'archer'], seed: 5, might: 1 });
  const heroes = base.heroes.map((hero, i) => ({
    ...hero, hp: 250, maxHp: 250, guard: 0, row: i < 2 ? 'front' as const : 'horizon' as const, col: i,
  }));
  const cast = playCard({ ...base, energy: 5, hand: ['sinWrathLegendary'], heroes }, 0, heroes[0]!.uid);
  // Existing Knockback damage bonus adds 15 to the 30-point direct hit.
  assert.deepEqual(cast.heroes.map(hero => 250 - hero.hp - (hero.burnDamageTaken ?? 0)), [45, 0, 0]);
  assert.deepEqual(cast.heroes.map(hero => hero.row), ['horizon', 'horizon', 'horizon']);
  assert.ok(cast.heroes.every(hero => hero.statuses.burn === 10));
});

void test('Scarlet Promise reapplies its board-wide Bleed with Lasting 3', () => {
  const fight = startCombat({ hp: 100, maxHp: 100, deck: ['sinLustLegendary'], heroIds: ['squire', 'archer'], seed: 5, might: 1 });
  const cast = playCard({ ...fight, energy: 3 }, 0, -1);
  assert.equal(cast.lastingPlays?.[0]?.expiresOnTurn, fight.turn + 3);
  assert.ok(cast.heroes.every(hero => hero.statuses.bleed === 8));
  assert.ok(startPlayerTurn(cast).heroes.every(hero => hero.statuses.bleed === 16));
});

void test('Green Hunger adds Disrupt 4 to its Poison 18', () => {
  assert.deepEqual(describeCard('sinEnvyEpic'), ['Poison 18', 'Disrupt 4']);
});

void test('Silken Hex keeps Bleed and Weaken with Lasting 4', () => {
  assert.deepEqual(describeCard('sinLustEpic'), ['Bleed 7', 'Weaken 2', 'Lasting 4']);
  const fight = startCombat({ hp: 100, maxHp: 100, deck: ['sinLustEpic'], heroIds: ['squire'], seed: 5, might: 1 });
  const cast = playCard(fight, 0, fight.heroes[0]!.uid);
  assert.equal(cast.lastingPlays?.[0]?.expiresOnTurn, fight.turn + 4);
});

void test("King's Challenge deals 10 damage, keeps Guard, and grants Might 2", () => {
  assert.deepEqual(describeCard('sinPrideEpic'), ['Damage 10', 'Guard 8', 'Might 2']);
});

void test('Devour the Feast heals based on the chosen enemy’s max HP only on a killing hit', () => {
  const card = getCard('sinGluttonyLegendary');
  assert.equal(card.edge, 'sharp');
  assert.equal(card.cost, 3);
  assert.ok(card.keywords.includes('charge'));
  const lines = describeCard('sinGluttonyLegendary');
  assert.ok(lines.includes('Damage 6'));
  assert.ok(lines.includes('On Kill: Heal target’s max HP'));
  const fight = startCombat({ hp: 12, maxHp: 100, deck: ['sinGluttonyLegendary'], heroIds: ['squire'], seed: 5, might: 1 });
  const target = { ...fight.heroes[0]!, row: 'front' as const, hp: 1, maxHp: 30, guard: 0 };
  const base = { ...fight, energy: 3 };
  const kill = playCard({ ...base, heroes: [target] }, 0, target.uid);
  assert.equal(kill.player.hp, 42);
  const survive = playCard({ ...base, heroes: [{ ...target, hp: 30 }] }, 0, target.uid);
  assert.equal(survive.player.hp, 12);
  assert.ok((survive.heroes[0]?.hp ?? 30) < 30);
  const capped = playCard({ ...base, player: { ...base.player, hp: 90 }, heroes: [target] }, 0, target.uid);
  assert.equal(capped.player.hp, 100);
});

void test('Above All charges into a six-hit Frontline attack with Rampage', () => {
  const card = getCard('sinPrideLegendary');
  assert.equal(card.cost, 4);
  assert.equal(card.edge, 'sharp');
  assert.ok(card.keywords.includes('charge'));
  assert.ok(card.keywords.includes('rampage'));
  assert.deepEqual(card.effects, [{ kind: 'damage', amount: 6, hits: 6, target: 'all' }]);
});

void test('Tantrum knocks back only the Frontline and pulses again through Lasting', () => {
  const base = startCombat({ hp: 100, maxHp: 100, deck: ['sinWrathEpic'], heroIds: ['squire', 'squire', 'archer'], seed: 5, might: 1 });
  const heroes = base.heroes.map((hero, i) => ({
    ...hero, hp: 100, maxHp: 100, guard: 0, row: i < 2 ? 'front' as const : 'horizon' as const, col: i,
  }));
  const cast = playCard({ ...base, energy: 3, hand: ['sinWrathEpic'], heroes }, 0, heroes[0]!.uid);
  assert.equal(cast.lastingPlays?.[0]?.expiresOnTurn, base.turn + 3);
  assert.ok(cast.heroes.slice(0, 2).every(hero => hero.row === 'back' && hero.hp <= 85));
  assert.equal(cast.heroes[2]?.hp, 100);
  const next = startPlayerTurn({ ...cast, heroes: cast.heroes.map((hero, i) => i === 2 ? { ...hero, row: 'front' } : hero) });
  assert.equal(next.heroes[2]?.row, 'back');
  assert.ok((next.heroes[2]?.hp ?? 100) <= 85);
});
