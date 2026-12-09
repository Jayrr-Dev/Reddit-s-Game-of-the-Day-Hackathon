import test from 'node:test';
import assert from 'node:assert/strict';
import { createEndless, draftBorrowedOffers, draftPandoraReward, ENDLESS_BATTLE_VERSION, endlessClearedWaves, endlessWaveNumber, reduceEndless, restoreEndlessProfile, withDraftBorrowedPowers } from './endless.ts';
import { createHeroUnit, startPlayerTurn } from './combat.ts';
import { imbueEffectsOf } from './imbue.ts';
import { attackDamage, combatantBonuses } from './combatant.ts';
import { activeCopies, borrowedBenefit, eligiblePowerCopies, rollBorrowedPowers, type BorrowedPower } from './borrowedPowers.ts';
import { buildEndlessWaves } from './endlessWaves.ts';
import { canSetTraitNode, CURRENT_TRAIT_BOARD, progressionFromWins } from './character.ts';
import { createRun, type RunState } from './run.ts';
import { ALL_CARD_IDS, STORY_PREVIEW_DECKSET_CARD_IDS, getCard, isCardInPlay } from './cards.ts';
import { EVENT_DECKSET_CARD_IDS } from './eventDeckset.ts';
import { draftPandoraAt, draftPickProgress, draftPowerAt, draftRefreshesLeft, ENDLESS_CLASS_TYPES, GENERAL_DRAFT_POOL, endlessDraftRefreshes, endlessDraftOffers, openingClassPacks, endlessDraftSize, isSavedEndlessDraft, pendingDraftPandora, pendingDraftPower, refreshEndlessDraft, type EndlessDraft } from './endlessDraft.ts';
import { applyBorrowedPower, claimDailyPandoraPower, isRunAction, runReducer } from './run.ts';
import { endlessDraftMove } from './endlessPayout.ts';
import { dailyPandoraArtifact, storyPandoraArtifact } from './pandoraArtifacts.ts';
import { PANDORA_RUN_EFFECTS } from './pandora.ts';
import { starterNames } from './starters.ts';
import { CLASS_DECKSETS, GENERALIZED_DECKSET_IDS, decksetOwnerOf } from './decksetCatalog.ts';

/** Class offers only: the general-pool slot is tested on its own. */
const classOffers = (day: string, draft: EndlessDraft) => endlessDraftOffers(day, draft).filter(offer => !offer.general);

void test('Endless starts at a seeded fight without changing Conquest', () => {
  const day = '2026-11-27';
  const first = createEndless(day);
  assert.equal(first.phase.kind, 'combat');
  assert.equal(first.stop, 1);
  assert.deepEqual(createEndless(day), first);
  const tomorrow = createEndless('2026-11-28');
  assert.equal(tomorrow.phase.kind, 'combat');
  assert.notDeepEqual(tomorrow.phase.combat, first.phase.combat);
  assert.equal(createRun(day).phase.kind, 'route');
});

void test('Endless advances directly to seeded fights well past the campaign finale', () => {
  const start = createEndless('2026-11-27');
  const reward: RunState = { ...start, stop: 45, phase: { kind: 'reward', source: 'champion', offers: [] } };
  const next = reduceEndless(reward, { type: 'pickCard', offerIndex: null });
  assert.equal(next.stop, 46);
  assert.equal(next.phase.kind, 'combat');
  assert.equal(reduceEndless(next, { type: 'chooseStop', option: 1 }), next);
  const fallen = reduceEndless(next, { type: 'abandon' });
  assert.equal(fallen.phase.kind, 'fallen');
  assert.equal(reduceEndless(fallen, { type: 'endTurn' }), fallen);
});

void test('opening packs draw two class-pack cards and one Generalized deckset card', () => {
  const seen = new Map(starterNames.map(name => [name, [new Set<string>(), new Set<string>(), new Set<string>()]]));
  for (const day of ['2026-11-27', '2026-11-28']) {
    for (let number = 1; number <= 30; number++) {
      const draft: EndlessDraft = { number, cards: [] };
      const packs = endlessDraftOffers(day, draft);
      assert.deepEqual(packs.map(pack => pack.name), [...starterNames]);
      assert.deepEqual(endlessDraftOffers(day, JSON.parse(JSON.stringify(draft))), packs);
      assert.equal(new Set(packs.flatMap(pack => pack.cards)).size, 12);
      for (const { name, cards } of packs) {
        assert.ok(name);
        assert.equal(cards.length, 3);
        const series = seen.get(name)!;
        const classPacks: readonly string[] = openingClassPacks(name);
        const generalPacks: readonly string[] = GENERALIZED_DECKSET_IDS;
        assert.ok(!classPacks.includes('guardSet'));
        cards.forEach((id, index) => {
          const card = getCard(id);
          assert.ok(isCardInPlay(id) && !card.trainingOnly && card.pool !== 'unit' && card.type !== 'imbue');
          assert.ok(!STORY_PREVIEW_DECKSET_CARD_IDS.includes(id));
          assert.ok((index < 2 ? classPacks : generalPacks).includes(decksetOwnerOf(id)!), name + ' got ' + id);
          // Archer packs have no Rare yet, so its premium slot falls back to any Archer pack card.
          if (index === 1 && name !== 'Archer') assert.ok(['rare', 'legendary'].includes(card.rarity));
          if (index !== 1) assert.ok(card.cost <= 2 && ['common', 'uncommon'].includes(card.rarity));
          series[index]!.add(id);
        });
      }
    }
  }
  for (const [name, slots] of seen) for (const choices of slots) assert.ok(choices.size > 1, name);
});

void test('saved class opener picks keep their identities instead of taking the new pack', () => {
  const draft: EndlessDraft = { number: 1, starter: 'Archer', cards: ['venomDart', 'barbedVolley', 'retreatingShot'] };
  assert.ok(isSavedEndlessDraft(draft));
  const next = endlessDraftOffers('2026-11-27', draft);
  assert.ok(next.every(offer => offer.name === undefined && offer.cards.length === 1));
  assert.deepEqual(draft.cards, ['venomDart', 'barbedVolley', 'retreatingShot']);
});

void test('all four Endless classes draft 20 cards with three distinct offers and defensive rounds', () => {
  for (let number = 1; number <= 50; number++) {
    const day = '2026-11-27';
    const draft: EndlessDraft = { number, cards: [] };
    for (let picks = 0; picks < 18; picks++) {
      const offers = classOffers(day, draft);
      assert.deepEqual(classOffers(day, draft), offers);
      assert.equal(offers.length, picks === 0 ? 4 : 3);
      assert.equal(new Set(offers.flatMap(offer => offer.cards)).size, picks === 0 ? 12 : 3);
      assert.ok(offers.flatMap(offer => offer.cards).every(id => !draft.cards.includes(id) && getCard(id).type !== 'imbue'));
      if ([7, 13].includes(draft.cards.length)) {
        assert.ok(offers.flatMap(offer => offer.cards).every(id => getCard(id).type === 'defend'));
      }
      const chosen = offers[(number + picks) % offers.length]!;
      draft.cards.push(...chosen.cards);
      if (chosen.name) draft.starter = chosen.name;
      assert.ok(isSavedEndlessDraft(draft));
    }
    assert.equal(endlessDraftSize(draft), 20);
    assert.equal(draft.cards.length, 20);
    assert.deepEqual(classOffers(day, draft), []);
    const run = createEndless(day, draft.cards);
    assert.deepEqual(run.deck, draft.cards);
    assert.equal(run.phase.kind, 'combat');
    assert.deepEqual(
      [...run.phase.combat.hand, ...run.phase.combat.drawPile].sort(),
      [...draft.cards].sort(),
    );
  }
  assert.equal(isSavedEndlessDraft({ number: 1, cards: ['not-a-card'] }), false);
});

void test('the first single-card Endless pick varies by attempt and is not restricted to defense', () => {
  const day = '2026-11-27';
  const openers = classOffers(day, { number: 1, cards: [] });
  for (const { name, cards } of openers) {
    assert.ok(name);
    const seen = new Set<string>();
    let mixed = 0;
    for (let number = 1; number <= 20; number++) {
      const draft: EndlessDraft = { number, starter: name, cards: [...cards] };
      const ids = classOffers(day, draft).flatMap(offer => offer.cards);
      assert.equal(new Set(ids).size, 3);
      assert.deepEqual(classOffers(day, draft).flatMap(offer => offer.cards), ids);
      if (ids.some(id => getCard(id).type !== 'defend')) mixed++;
      seen.add([...ids].sort().join(','));
    }
    assert.ok(mixed > 15, name);
    assert.ok(seen.size >= 10, name);
  }
});

void test('legacy fifth Daily Run offers keep their original Rare or Legendary picks', () => {
  const day = '2026-11-29';
  for (const { name, cards } of classOffers(day, { number: 1, cards: [] })) {
    assert.ok(name);
    let draft: EndlessDraft = { number: 1, starter: name, cards: [...cards], pandora: 'deferred', powerPicks: { 10: 0 } };
    const rarePicks: number[] = [];
    while (draft.cards.length < endlessDraftSize(draft)) {
      const pick = draft.cards.length + 1;
      const offers = classOffers(day, draft).flatMap(offer => offer.cards);
      assert.equal(offers.length, 3);
      if (pick % 5 === 0) {
        rarePicks.push(pick);
        const isRare = (id: typeof offers[number]) => ['rare', 'legendary'].includes(getCard(id).rarity);
        assert.ok(offers.every(isRare));
        const refreshed = refreshEndlessDraft(day, draft);
        assert.notEqual(refreshed, draft);
        assert.equal(refreshed.classOfferGuarantee, true);
      }
      draft = { ...draft, cards: [...draft.cards, offers[0]!] };
    }
    assert.deepEqual(rarePicks, [5, 10, 15, 20]);
  }
});

void test('class bias favors its primary type without locking the draft or breaking old 11-card decks', () => {
  for (const starter of starterNames) {
    const type = ENDLESS_CLASS_TYPES[starter][0];
    const cards = ['cruelSlash', 'cleave', 'boneWard', 'hexfire', 'spiteBolt'] as const;
    let favored = 0;
    let unbiased = 0;
    for (let number = 1; number <= 240; number++) {
      const selections = { number, cards: [...cards] };
      const count = (draft: EndlessDraft) => classOffers('class', draft)
        .flatMap(offer => offer.cards).filter(id => getCard(id).type === type).length;
      unbiased += count(selections);
      favored += count({ ...selections, starter });
    }
    assert.ok(favored > unbiased, starter);
    assert.ok(favored < 240 * 3, starter);
  }
  assert.equal(endlessDraftSize({ number: 1, cards: ['cruelSlash', 'cleave', 'boneWard'] }), 11);
});

void test('Endless clears five waves, drafts a prize, and carries the same combat into Wave 6 on a fresh turn', () => {
  const initial = createEndless('2026-11-27', undefined, ENDLESS_BATTLE_VERSION);
  assert.equal(initial.area?.battles[0]?.waves.length, 5);
  assert.equal(initial.area?.battles[0]?.waves.at(-1)?.name, 'Officer');
  let run = initial;
  for (let wave = 1; wave <= 5; wave++) {
    assert.equal(run.phase.kind, 'combat');
    assert.equal(endlessWaveNumber(run), wave);
    const target = { ...createHeroUnit('squire', 255, 1), hp: 1, guard: 0, row: 'front' as const, col: 1 };
    const combat = { ...run.phase.combat, heroes: [target], hand: ['backhand'] as const, energy: 3 };
    const ready = { ...run, phase: { ...run.phase, combat: { ...combat, hand: [...combat.hand] } } };
    run = reduceEndless(ready, { type: 'playCard', handIndex: 0, targetUid: target.uid });
    assert.equal(endlessClearedWaves(run), wave);
    if (wave < 5) {
      assert.equal(run.phase.kind, 'combat');
      assert.equal(run.goldVictories.length, 0);
      assert.equal(reduceEndless(run, { type: 'abandon' }).stats.wavesCleared, wave);
      run = reduceEndless(run, { type: 'nextBattleWave' });
    }
  }
  assert.equal(run.phase.kind, 'combat');
  assert.ok(run.area?.respite);
  assert.equal(run.goldVictories.length, 0);
  assert.equal(run.stats.regionsConquered, 0);
  assert.equal(reduceEndless(run, { type: 'nextBattleWave' }), run);
  const spoils = reduceEndless(run, { type: 'battleRespite', choice: 'fight' });
  const offered = spoils.area?.respite?.offers?.[0];
  assert.ok(offered);
  const next = reduceEndless(spoils, { type: 'pickCard', offerIndex: 0 });
  assert.equal(next.phase.kind, 'combat');
  assert.equal(endlessWaveNumber(next), 6);
  assert.equal(endlessClearedWaves(next), 5);
  // Wave 6 opens on a fresh player turn of the same combat.
  assert.equal(next.phase.combat.player.hp, run.phase.combat.player.hp);
  assert.equal(next.phase.combat.turn, run.phase.combat.turn + 1);
  assert.ok(!next.phase.combat.waveArrival);
  const { hand, drawPile, discardPile } = next.phase.combat;
  assert.ok([...hand, ...drawPile, ...discardPile].includes(offered));
  assert.equal(next.deck.at(-1), offered);
  assert.equal(next.area?.site, initial.area?.site);
  const choice = { type: 'battleRespite', choice: 'borrow' } as const;
  assert.ok(isRunAction(choice));
  const powers = reduceEndless(run, choice);
  assert.equal(powers.area?.respite?.powers?.length, 3);
  assert.equal(reduceEndless(powers, { type: 'takeBorrowedPower', index: 3 }), powers);
  const cancel = reduceEndless(powers, { type: 'closeBorrowedPowers' });
  assert.deepEqual(reduceEndless(cancel, choice), powers);
  // Take the first power that needs no deck picks; pick powers wait for targets.
  const plain = powers.area?.respite?.powers?.findIndex(power => !['destroy', 'transform', 'addCard'].includes(power.benefit.kind)) ?? -1;
  assert.ok(plain >= 0);
  const borrowed = reduceEndless(powers, { type: 'takeBorrowedPower', index: plain });
  assert.equal(endlessWaveNumber(borrowed), 6);
  assert.equal(borrowed.phase.kind, 'combat');
  assert.equal(borrowed.phase.combat.borrowedPowers?.length, 1);
  assert.equal(borrowed.phase.combat.turn, run.phase.combat.turn + 1);
});

void test('Endless refills once after an End Turn clear at the fifth-wave respite', () => {
  const start = createEndless('refill', ['backhand'], ENDLESS_BATTLE_VERSION);
  assert.equal(start.phase.kind, 'combat');
  assert.ok(start.area);
  const combat = start.phase.combat;
  const last = createHeroUnit('squire', combat.heroes[0]!.uid, 1);
  const ready = { ...start, area: { ...start.area, wave: 4 }, phase: { ...start.phase, combat: {
    ...combat, energy: 0, waveArrival: false, heroes: [{ ...last, row: 'front' as const, col: 1, hp: 1,
      statuses: { ...last.statuses, poison: 3 } }],
  } } };
  const pending = reduceEndless(ready, { type: 'endTurn' });
  assert.ok(pending.area?.respite);
  // From Daily v28 Rest opens the campfire Rest Site; leaving it resumes the waves.
  const camp = reduceEndless(pending, { type: 'battleRespite', choice: 'rest' });
  const next = reduceEndless(camp, { type: 'restSite', choice: 'continue' });
  assert.equal(endlessWaveNumber(next), 6);
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.phase.combat.turn, combat.turn + 1);
  assert.equal(next.phase.combat.energy, combatantBonuses(combat.player).startingEnergy);
});

void test('draft refreshes replace offers, preserve cards, stop at ten and pause at both power milestones', () => {
  const day = '2026-11-27';
  let draft: EndlessDraft = { number: 1, starter: 'Mage', cards: ['forkedBolt', 'frostBolt', 'mend', 'boneWard', 'arcaneBolt'] };
  for (let i = 0; i < 10; i++) {
    const next = refreshEndlessDraft(day, draft);
    assert.equal(next.cards, draft.cards);
    assert.notDeepEqual(endlessDraftOffers(day, next), endlessDraftOffers(day, draft));
    assert.equal(next.refreshesUsed, i + 1);
    draft = next;
  }
  assert.equal(refreshEndlessDraft(day, draft), draft);
  while (draft.cards.length < 20) draft.cards.push(...endlessDraftOffers(day, draft)[0]!.cards);
  assert.equal(pendingDraftPower(draft), 10);
  const first = draftBorrowedOffers(day, draft, 10);
  assert.deepEqual(first, draftBorrowedOffers(day, { ...draft, cards: draft.cards.slice(0, 10) }, 10));
  draft.powerPicks = { 10: 0 };
  assert.equal(pendingDraftPower(draft), 20);
  draft.powerPicks[20] = 1;
  assert.equal(pendingDraftPower(draft), undefined);
  const run = createEndless(day, draft.cards, ENDLESS_BATTLE_VERSION);
  const ready = withDraftBorrowedPowers(run, day, draft);
  assert.equal(ready.phase.kind, 'combat');
  assert.equal(ready.phase.combat.turn, 1);
  assert.deepEqual(ready.phase.combat.borrowedPowers, [first[0], draftBorrowedOffers(day, draft, 20)[1]]);
});

void test('borrowed stats, blood prices, HP scaling and Imbue affect live combat without changing the profile', () => {
  const deck = ['backhand', 'backhand', 'darkCloak', 'forkedBolt', 'frostBolt', 'mend', 'boneWard', 'cleave'] as const;
  const initial = createEndless('test', deck, ENDLESS_BATTLE_VERSION);
  assert.equal(initial.phase.kind, 'combat');
  const baseline = initial.phase.combat;
  const energy: BorrowedPower = { rarity: 'rare', benefit: { kind: 'stat', stat: 'startingEnergy', amount: 1 },
    price: { kind: 'blood', percent: 20 }, seed: 123 };
  let run = applyBorrowedPower(initial, energy);
  assert.equal(run.phase.kind, 'combat');
  assert.equal(run.hp, initial.hp - Math.ceil(initial.maxHp * 0.2));
  assert.equal(run.character, initial.character);
  assert.equal(startPlayerTurn(run.phase.combat).energy, startPlayerTurn(initial.phase.combat).energy + 1);
  run = applyBorrowedPower(run, { rarity: 'rare', benefit: { kind: 'stat', stat: 'magicPercent', amount: 30 }, seed: 1 });
  assert.equal(run.phase.kind, 'combat');
  assert.equal(attackDamage(10, run.phase.combat.player, 'magic'), 13);
  run = applyBorrowedPower(run, { rarity: 'rare', benefit: { kind: 'hp', percent: true, amount: 20 }, seed: 1 });
  assert.equal(run.maxHp, initial.maxHp + Math.ceil(initial.maxHp * 0.2));
  run = applyBorrowedPower(run, { rarity: 'uncommon', benefit: { kind: 'stat', stat: 'cardsPerTurn', amount: 1 }, seed: 1 });
  assert.equal(run.phase.kind, 'combat');
  assert.equal(combatantBonuses(run.phase.combat.player).cardsPerTurn, combatantBonuses(initial.phase.combat.player).cardsPerTurn + 1);
  const gift = { kind: 'effect', effect: { kind: 'guard', amount: 2 } } as const;
  const eligible = eligiblePowerCopies(run.phase.combat, deck, gift);
  const power: BorrowedPower = { rarity: 'legendary', benefit: { kind: 'imbue', count: 'all', gift, label: 'Guard 2', eligible: eligible.length }, seed: 1 };
  const all = applyBorrowedPower(run, power);
  const three = applyBorrowedPower(run, { ...power, benefit: { kind: 'imbue', count: 3, gift, label: 'Guard 2', eligible: eligible.length } });
  assert.equal(all.phase.kind, 'combat');
  assert.equal(three.phase.kind, 'combat');
  assert.equal(Object.keys(all.phase.combat.copies?.gifts ?? {}).length, eligible.length);
  assert.equal(Object.keys(three.phase.combat.copies?.gifts ?? {}).length, 3);
  const copies = all.phase.combat.copies;
  assert.deepEqual(all.phase.combat.handImbues, copies?.hand.map(i => copies.gifts[i] ?? []));
  const rolled = Array.from({ length: 100 }, (_, n) => rollBorrowedPowers('roll-' + n, 30, baseline, deck));
  assert.ok(rolled.every(offer => new Set(offer.map(borrowedBenefit)).size === 3));
  assert.deepEqual(new Set(rolled.flat().map(power => power.rarity)), new Set(['common', 'uncommon', 'rare', 'legendary']));
  assert.ok(rolled.flat().some(power => power.price));
  assert.ok(rolled.flat().every(power => !power.price || power.rarity === 'rare' || power.rarity === 'legendary'));
  // Random imbue powers: one card or several, each copy gets the full gift bundle of its rolled imbue card.
  const wild = rolled.flat().flatMap(power => power.benefit.kind === 'randomImbue' ? [{ power, benefit: power.benefit }] : []);
  assert.ok(wild.some(({ benefit }) => benefit.scope === 'one'));
  assert.ok(wild.some(({ benefit }) => benefit.scope === 'deck' && benefit.picks.length > 1));
  for (const { power, benefit } of wild.slice(0, 10)) {
    const imbued = applyBorrowedPower(initial, power);
    assert.equal(imbued.phase.kind, 'combat');
    assert.equal(new Set(benefit.picks.map(pick => pick.copy)).size, benefit.picks.length);
    for (const { copy, imbue } of benefit.picks)
      assert.deepEqual(imbued.phase.combat.copies?.gifts[copy], imbueEffectsOf(imbue).map(({ gift }) => ({ gift })));
  }
});

void test('deck powers destroy, transform or add only the cards the player picked', () => {
  const deck = ['backhand', 'backhand', 'darkCloak', 'forkedBolt', 'frostBolt', 'mend', 'boneWard', 'cleave'] as const;
  const initial = createEndless('test', deck, ENDLESS_BATTLE_VERSION, undefined, 'Warrior');
  assert.equal(initial.phase.kind, 'combat');
  const live = (run: RunState) => run.phase.kind === 'combat' ? activeCopies(run.phase.combat) : [];
  const destroy: BorrowedPower = { rarity: 'rare', benefit: { kind: 'destroy', count: 2 }, seed: 5 };
  // Missing, duplicate or too few picks are refused without changing the run.
  assert.equal(applyBorrowedPower(initial, destroy), initial);
  assert.equal(applyBorrowedPower(initial, destroy, [1, 1]), initial);
  const destroyed = applyBorrowedPower(initial, destroy, [0, 3]);
  assert.deepEqual(live(destroyed), [1, 2, 4, 5, 6, 7]);
  assert.equal(destroyed.phase.kind === 'combat' && destroyed.phase.combat.drawPile.length + destroyed.phase.combat.hand.length, 6);
  // Destroy never leaves fewer than five live cards.
  assert.equal(applyBorrowedPower(destroyed, { ...destroy, benefit: { kind: 'destroy', count: 2 } }, [1, 2]), destroyed);
  const transform: BorrowedPower = { rarity: 'rare', benefit: { kind: 'transform', count: 1, rarityUp: true }, seed: 9 };
  const changed = applyBorrowedPower(initial, transform, [6]);
  assert.notEqual(changed.deck[6], 'boneWard');
  assert.deepEqual(changed.deck.filter((_, i) => i !== 6), initial.deck.filter((_, i) => i !== 6));
  assert.equal(changed.phase.kind === 'combat' && [...changed.phase.combat.hand, ...changed.phase.combat.drawPile].includes(changed.deck[6]!), true);
  const add: BorrowedPower = { rarity: 'legendary', benefit: { kind: 'addCard', rarity: 'legendary', cards: ['cleave', 'mend', 'jump'] }, seed: 2 };
  assert.equal(applyBorrowedPower(initial, add, [3]), initial);
  const added = applyBorrowedPower(initial, add, [2]);
  assert.deepEqual(added.deck, [...deck, 'jump']);
  assert.deepEqual(live(added), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  // Rolled Add card offers stay in the run's class and match the tier's rarity.
  const offers = Array.from({ length: 60 }, (_, n) => rollBorrowedPowers('deck-' + n, 30, initial.phase.kind === 'combat' ? initial.phase.combat : (undefined as never), deck, 'Warrior')).flat();
  const cardOffers = offers.flatMap(power => power.benefit.kind === 'addCard' ? [power.benefit] : []);
  assert.ok(cardOffers.length > 0);
  assert.ok(cardOffers.every(offer => offer.cards.length === 3 && offer.cards.every(id => offer.rarity === 'rarePlus'
    ? ['rare', 'epic', 'legendary'].includes(getCard(id).rarity) : getCard(id).rarity === offer.rarity)));
});

void test('Endless snapshots the profile level and allocated traits without replacing its drafted deck', () => {
  let wins = 1;
  while (progressionFromWins(wins, false, 0, 200).level < 12) wins++;
  const profile = restoreEndlessProfile({ wins, xpStartWins: 0, bonusXp: 200, shopRings: [],
    edits: [{ type: 'setTraitNode', trait: 'vigor', node: 1, owned: true }],
    rings: { bossWins: 2, rareSlots: [] } });
  assert.ok(profile);
  const deck = ['backhand', 'boneWard'] as const;
  const run = createEndless('test', deck, ENDLESS_BATTLE_VERSION, profile);
  assert.equal(run.character.level, 12);
  assert.equal(run.character.ringProgress.bossWins, 2);
  assert.equal(run.character.traits.vigor, 1);
  // The starting star no longer grants HP on the current board.
  assert.equal(run.maxHp, 66);
  assert.deepEqual(run.deck, deck);
  assert.deepEqual(createEndless('test', deck, ENDLESS_BATTLE_VERSION, restoreEndlessProfile(JSON.parse(JSON.stringify(profile)))), run);
});

void test('new Endless drops the extra Vigor HP without changing Conquest, older saves or Borrowed Power', () => {
  const nodes = Array.from({ length: 64 }, (_, index) => (
    { type: 'setTraitNode', trait: 'vigor', node: index + 1, owned: true } as const
  ));
  const edits: typeof nodes = [];
  let conquest = createRun('vigor-test', undefined, 0, 10000);
  for (let i = 0; i < 64; i++) {
    const action = nodes.find(({ node }) => canSetTraitNode(conquest.character, 'vigor', node, true));
    assert.ok(action);
    edits.push(action);
    conquest = runReducer(conquest, action);
  }
  const profile = { wins: 10000, shopRings: [], rings: { bossWins: 0, rareSlots: [] }, edits };
  const fresh = createEndless('vigor-test', ['backhand'], ENDLESS_BATTLE_VERSION, profile);
  const old = createEndless('vigor-test', ['backhand'], 1, profile);
  assert.equal(fresh.character.traits.vigor, 64);
  // New Endless runs use the balanced trait board, whose Vigor cap is 66 + 260.
  assert.equal(fresh.maxHp, 326);
  assert.equal(old.maxHp, 666);
  assert.equal(conquest.maxHp, 666);
  assert.equal(fresh.phase.kind, 'combat');
  assert.equal(fresh.phase.combat.player.hp, 326);
  assert.equal(applyBorrowedPower(fresh, { rarity: 'common', benefit: { kind: 'hp', amount: 8, percent: false }, seed: 1 }).maxHp, 334);
});

void test('a fresh Endless run fills HP after replaying Vigor edits without changing earlier saves', () => {
  const vigor = (owned: boolean) => ({ type: 'setTraitNode', trait: 'vigor', node: 1, owned } as const);
  const profile = { wins: 100, shopRings: [], rings: { bossWins: 0, rareSlots: [] },
    edits: [vigor(true), vigor(false), vigor(true)] };
  const deck = ['backhand'] as const;
  const old = createEndless('respec', deck, 2, profile);
  const fresh = createEndless('respec', deck, ENDLESS_BATTLE_VERSION, profile);
  assert.equal(old.phase.kind, 'combat');
  assert.equal(fresh.phase.kind, 'combat');
  assert.equal(old.phase.combat.player.hp, 66);
  assert.equal(old.maxHp, 76);
  assert.equal(fresh.phase.combat.player.hp, 66);
  assert.equal(fresh.hp, fresh.maxHp);
  assert.equal(fresh.maxHp, 66);
  const { legacyRetainNodes, ...oldCharacter } = old.character;
  assert.equal(legacyRetainNodes, true);
  const { legacyVigor, ...currentBoard } = oldCharacter;
  assert.equal(legacyVigor, true);
  assert.deepEqual(fresh.character, { ...currentBoard, ...CURRENT_TRAIT_BOARD, fivePointCapstones: true, highestVigorHp: 66 });
  const paid = applyBorrowedPower(fresh, { rarity: 'rare', benefit: { kind: 'stat', stat: 'startingEnergy', amount: 1 },
    price: { kind: 'blood', percent: 20 }, seed: 123 });
  assert.equal(paid.phase.kind, 'combat');
  assert.equal(paid.phase.combat.player.hp, fresh.maxHp - Math.ceil(fresh.maxHp * .2));
});

void test('Endless recruits mixed mobs in progressively larger and stronger waves beyond Wave 100', () => {
  const early = buildEndlessWaves('test', 0).waves;
  const late = buildEndlessWaves('test', 100).waves;
  assert.equal(early[0]?.heroIds.length, 1);
  assert.equal(late[0]?.heroIds.length, 6);
  assert.ok(late.every(wave => (wave.might ?? 0) > (early.at(-1)?.might ?? 0)));
  assert.ok(new Set(late.flatMap(wave => wave.heroIds)).size >= 5);
});

void test('Daily Run Pandora rolls a replayable reward only once and continues to the next wave', () => {
  const run = createEndless('2026-11-28', undefined, ENDLESS_BATTLE_VERSION);
  assert.ok(run.area);
  const open = { type: 'battleRespite', choice: 'pandora' } as const;
  const accept = { type: 'acceptDailyPandora' } as const;
  assert.ok(isRunAction(open));
  assert.ok(isRunAction(accept));
  assert.equal(reduceEndless(run, open), run, 'not during a fight');
  assert.equal(reduceEndless(run, accept), run);
  const checkpoint = { ...run, area: { ...run.area, wave: 4, respite: {} } };
  const opened = reduceEndless(checkpoint, open);
  const reward = opened.area?.respite?.pandora;
  assert.ok(reward);
  assert.deepEqual(reduceEndless(checkpoint, open), opened, 'reload cannot reroll');
  assert.equal(reduceEndless(opened, open), opened);
  assert.equal(reduceEndless(opened, { type: 'battleRespite', choice: 'rest' }), opened);
  const next = reduceEndless(opened, accept);
  assert.equal(endlessWaveNumber(next), 6);
  assert.equal(next.phase.kind, 'combat');
  assert.deepEqual(next.phase.combat.borrowedPowers?.at(-1), reward);
  assert.deepEqual(next.dailyPandoraPower, reward, 'wave respite grants the same recorded reward');
  assert.equal(claimDailyPandoraPower(next, reward), next, 'the same box cannot apply its power twice');
  assert.ok(next.area?.pandoraOpened);
  assert.ok(next.area);
  const later = { ...next, area: { ...next.area, wave: 4, respite: {} } };
  assert.equal(reduceEndless(later, open), later, 'already opened in this attempt');
  assert.equal(reduceEndless(later, accept), later);
  const conquest = { ...checkpoint, area: { ...checkpoint.area,
    battles: checkpoint.area.battles.map(battle => ({ ...battle, finish: 'elite' as const })) } };
  assert.equal(runReducer(conquest, open), conquest);
});

void test('draft Pandora appears at eight cards and uses the same box from wave one', () => {
  const day = '2026-11-28';
  const draft: EndlessDraft = { number: 1, starter: 'Mage',
    cards: ['forkedBolt', 'frostBolt', 'mend', 'boneWard', 'arcaneBolt', 'cleave', 'sneer'] };
  assert.equal(pendingDraftPandora(draft), false);
  assert.equal(draftPandoraReward(day, draft), undefined);
  draft.cards.push(...endlessDraftOffers(day, draft)[0]!.cards);
  assert.equal(draft.cards.length, 8);
  assert.ok(pendingDraftPandora(draft));
  assert.equal(refreshEndlessDraft(day, draft), draft);
  const revealing = { ...draft, pandora: 'revealing' } as const;
  const reward = draftPandoraReward(day, revealing);
  assert.ok(reward && pendingDraftPandora(revealing));
  assert.ok(isSavedEndlessDraft(JSON.parse(JSON.stringify(revealing))));
  const deferred = { ...draft, pandora: 'deferred' } as const;
  const opened = { ...draft, pandora: 'opened' } as const;
  assert.equal(pendingDraftPandora(deferred), false);
  assert.equal(pendingDraftPandora(opened), false);
  while (opened.cards.length < 20) opened.cards.push(...endlessDraftOffers(day, opened)[0]!.cards);
  assert.deepEqual(draftPandoraReward(day, opened), reward);
  const run = createEndless(day, opened.cards, ENDLESS_BATTLE_VERSION);
  assert.equal(withDraftBorrowedPowers(run, day, deferred), run);
  const prepared = withDraftBorrowedPowers(run, day, opened);
  assert.equal(endlessWaveNumber(prepared), 1);
  assert.equal(prepared.phase.kind, 'combat');
  assert.deepEqual(prepared.phase.combat.borrowedPowers, [reward]);
  assert.deepEqual(prepared.dailyPandoraPower, reward);
  assert.deepEqual(dailyPandoraArtifact(prepared.dailyPandoraPower), dailyPandoraArtifact(draftPandoraReward(day, opened)));
  assert.deepEqual(withDraftBorrowedPowers(run, day, JSON.parse(JSON.stringify(opened))), prepared);
  assert.equal(prepared.area?.pandoraOpened, true);
});

void test('new class drafts guarantee a focus card in each offer and refresh at every rarity', () => {
  const day = '2026-11-29';
  for (const { name, cards } of classOffers(day, { number: 1, cards: [] })) {
    assert.ok(name);
    const focus = ENDLESS_CLASS_TYPES[name];
    let mixedOffers = 0;
    for (let number = 1; number <= 12; number++) {
      let draft: EndlessDraft = { number, starter: name, cards: [...cards], classOfferGuarantee: true, powerPicks: { 10: 0 } };
      while (draft.cards.length < endlessDraftSize(draft)) {
        if (draft.cards.length === 8) draft = { ...draft, pandora: 'deferred' };
        const pick = draft.cards.length + 1;
        const idsOf = (d: EndlessDraft) => classOffers(day, d).flatMap(offer => offer.cards);
        const base = idsOf(draft);
        const restored: unknown = JSON.parse(JSON.stringify(draft));
        assert.ok(isSavedEndlessDraft(restored));
        assert.deepEqual(idsOf(restored), base);
        const expanded = idsOf({ ...draft, cardChoiceBonus: 1 });
        assert.deepEqual(expanded.slice(0, 3), base);
        const refreshed = refreshEndlessDraft(day, draft);
        if (refreshed !== draft) assert.ok(idsOf(refreshed).some(id => !base.includes(id)));
        for (const ids of [base, expanded, idsOf(refreshed)]) {
          assert.ok(ids.some(id => focus.includes(getCard(id).type)), name + ' pick ' + pick);
          assert.equal(new Set(ids).size, ids.length);
          assert.ok(ids.every(id => !draft.cards.includes(id) && isCardInPlay(id) && !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)));
          if (pick % 5 === 0) {
            const isRare = (id: typeof ids[number]) => ['rare', 'legendary'].includes(getCard(id).rarity);
            const fittingRare = ALL_CARD_IDS.some(id => {
              const card = getCard(id);
              return isCardInPlay(id) && !card.trainingOnly && !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id) &&
                card.pool !== 'unit' && !draft.cards.includes(id) && focus.includes(card.type) && isRare(id);
            });
            const lower = ids.filter(id => !isRare(id));
            assert.equal(lower.length, fittingRare ? 0 : 1);
            assert.ok(lower.every(id => focus.includes(getCard(id).type) &&
              ['common', 'uncommon'].includes(getCard(id).rarity)));
          }
          if ([8, 14].includes(pick)) assert.ok(ids.filter(id => getCard(id).type === 'defend').length >= 2);
        }
        if (base.some(id => !focus.includes(getCard(id).type))) mixedOffers++;
        draft = { ...draft, cards: [...draft.cards, base[(number + pick) % base.length]!] };
      }
    }
    assert.ok(mixedOffers > 25, name);
  }
});

void test('legacy open offers keep their seed on resume, with a guarantee on refresh after class selection', () => {
  const day = '2026-11-29';
  const legacy: EndlessDraft = { number: 9, starter: 'Archer',
    cards: ['venomDart', 'barbedVolley', 'retreatingShot', 'frostBolt', 'mend', 'boneWard', 'cleave'] };
  const base = classOffers(day, legacy);
  const restored: unknown = JSON.parse(JSON.stringify(legacy));
  assert.ok(isSavedEndlessDraft(restored));
  assert.deepEqual(classOffers(day, restored), base);
  assert.ok(base.every(offer => getCard(offer.cards[0]!).type === 'defend'));
  const refreshed = refreshEndlessDraft(day, restored);
  assert.equal(refreshed.classOfferGuarantee, true);
  assert.ok(classOffers(day, refreshed).some(offer => ENDLESS_CLASS_TYPES.Archer.includes(getCard(offer.cards[0]!).type)));
  const noClass: EndlessDraft = { number: 1, cards: [...legacy.cards] };
  assert.deepEqual(classOffers(day, noClass), classOffers(day, { ...noClass, classOfferGuarantee: true }));
});

void test('a 10-card class draft finishes at ten and scales Pandora and both powers to 4, 5 and 10 cards', () => {
  const day = '2026-12-05';
  const start: EndlessDraft = { number: 1, cards: [] };
  const draft = endlessDraftMove(day, start, { type: 'pick', index: 1, at: 0, size: 10 });
  assert.equal(draft.size, 10);
  assert.equal(endlessDraftSize(draft), 10);
  // The class offers match the default 20-card draft, so the seed stays fair.
  const { size: _size, ...twenty } = draft;
  assert.deepEqual(endlessDraftOffers(day, draft), endlessDraftOffers(day, twenty));
  const pickTo = (target: EndlessDraft, cards: number) => {
    let next = target;
    while (next.cards.length < cards) next = endlessDraftMove(day, next, { type: 'pick', index: 0, at: next.cards.length });
    return next;
  };
  const atPandora = pickTo(draft, 4);
  assert.ok(pendingDraftPandora(atPandora));
  const opened = endlessDraftMove(day, endlessDraftMove(day, atPandora, { type: 'draftPandora', choice: 'reveal' }), { type: 'draftPandora', choice: 'continue' });
  assert.equal(opened.pandora, 'opened');
  assert.ok(draftPandoraReward(day, opened));
  const atFirstPower = pickTo(opened, 5);
  assert.equal(pendingDraftPower(atFirstPower), 10);
  // A Borrowed Power reroll spends one shared refresh token and rolls new offers for that stage.
  const rerolled = endlessDraftMove(day, atFirstPower, { type: 'rerollPower' });
  assert.equal(draftRefreshesLeft(rerolled), draftRefreshesLeft(atFirstPower) - 1);
  assert.notDeepEqual(draftBorrowedOffers(day, rerolled, 10), draftBorrowedOffers(day, atFirstPower, 10));
  assert.deepEqual(endlessDraftOffers(day, rerolled), endlessDraftOffers(day, atFirstPower));
  assert.ok(isSavedEndlessDraft(JSON.parse(JSON.stringify(rerolled))));
  const drained = { ...atFirstPower, refreshesUsed: endlessDraftRefreshes(atFirstPower) };
  assert.equal(endlessDraftMove(day, drained, { type: 'rerollPower' }), drained);
  assert.equal(endlessDraftMove(day, opened, { type: 'rerollPower' }), opened);
  const firstPicked = endlessDraftMove(day, atFirstPower, { type: 'draftPower', stage: 10, index: 0 });
  const full = pickTo(firstPicked, 10);
  assert.equal(full.cards.length, 10);
  assert.equal(endlessDraftOffers(day, full).length, 0);
  assert.equal(pendingDraftPower(full), 20);
  const done = endlessDraftMove(day, full, { type: 'draftPower', stage: 20, index: 0 });
  assert.equal(pendingDraftPower(done), undefined);
  assert.ok(isSavedEndlessDraft(JSON.parse(JSON.stringify(done))));
  assert.equal(isSavedEndlessDraft({ ...done, cards: [...done.cards, 'cleave'] }), false);
  // Saves without a size stay 20-card drafts.
  const { size: _doneSize, ...legacy } = done;
  assert.equal(endlessDraftSize(legacy), 20);
});

void test('from Daily v30 the 3-card class pack sits on top: 10 picks make 13 cards, checkpoints count drafted picks', () => {
  const day = '2026-12-07';
  const pickTo = (target: EndlessDraft, cards: number) => {
    let next = target;
    while (next.cards.length < cards) next = endlessDraftMove(day, next, { type: 'pick', index: 0, at: next.cards.length });
    return next;
  };
  for (const size of [10, 20] as const) {
    const start: EndlessDraft = { number: 1, cards: [], startersApart: true };
    const draft = endlessDraftMove(day, start, { type: 'pick', index: 1, at: 0, ...(size === 10 && { size }) });
    assert.equal(draft.cards.length, 3);
    assert.equal(endlessDraftSize(draft), size + 3);
    assert.deepEqual(draftPickProgress(draft), { picks: 0, target: size });
    const half = size / 2;
    // Pandora after 4 / 8 drafted picks, powers after 5 and 10 / 10 and 20.
    assert.equal(draftPandoraAt(draft), Math.round(size * 0.4) + 3);
    assert.equal(draftPowerAt(draft, 10), half + 3);
    assert.equal(draftPowerAt(draft, 20), size + 3);
    let next = pickTo(draft, draftPandoraAt(draft) - 1);
    assert.ok(!pendingDraftPandora(next));
    next = pickTo(next, draftPandoraAt(draft));
    assert.ok(pendingDraftPandora(next));
    next = endlessDraftMove(day, next, { type: 'draftPandora', choice: 'defer' });
    next = pickTo(next, half + 3);
    assert.equal(pendingDraftPower(next), 10);
    next = pickTo(endlessDraftMove(day, next, { type: 'draftPower', stage: 10, index: 0 }), size + 3);
    assert.equal(next.cards.length, size + 3);
    assert.deepEqual(draftPickProgress(next), { picks: size, target: size });
    assert.equal(endlessDraftOffers(day, next).length, 0);
    assert.equal(pendingDraftPower(next), 20);
    const done = endlessDraftMove(day, next, { type: 'draftPower', stage: 20, index: 0 });
    assert.ok(isSavedEndlessDraft(JSON.parse(JSON.stringify(done))));
    assert.equal(isSavedEndlessDraft({ ...done, cards: [...done.cards, 'cleave'] }), false);
    // Refresh tokens are unchanged: 5 for a 10-pick draft, 10 for 20.
    assert.equal(endlessDraftRefreshes(done), size === 10 ? 5 : 10);
  }
});

void test('every draft round adds a fourth general-pool offer, with Event and Quest cards only now and then', () => {
  const general = new Set(GENERAL_DRAFT_POOL);
  const rare = new Set<string>([...EVENT_DECKSET_CARD_IDS, ...ALL_CARD_IDS.filter(id => getCard(id).questOnly)]);
  let rareOffers = 0;
  const rounds = 200;
  for (let number = 1; number <= rounds; number++) {
    const draft: EndlessDraft = { number, starter: 'Archer', classOfferGuarantee: true, cards: ['blackArrow', 'jump', 'dispel', 'venomDart'] };
    const offers = endlessDraftOffers('2026-12-06', draft).flatMap(offer => offer.cards);
    assert.equal(offers.length, 4);
    assert.equal(endlessDraftOffers('2026-12-06', draft)[3]?.general, true);
    assert.equal(new Set(offers).size, 4);
    const extra = offers[3]!;
    assert.ok(general.has(extra) || rare.has(extra), extra);
    assert.ok(!draft.cards.includes(extra));
    if (rare.has(extra) && !general.has(extra)) rareOffers++;
  }
  // Event (8%) and Quest reward (5%) cards show up only now and then.
  assert.ok(rareOffers > 0 && rareOffers < rounds * 0.25, String(rareOffers));
  // The general pool covers Starter, Guard, Movement, Healing, Imbue and Utility cards.
  const owners = new Set(GENERAL_DRAFT_POOL.map(id => getCard(id).rarity === 'basic' ? 'starter' : decksetOwnerOf(id)));
  assert.deepEqual([...owners].sort(), ['guardSet', 'healingSet', 'imbueSet', 'movementSet', 'otherSet', 'starter']);
});

void test('a 20-card draft gets ten refreshes and a 10-card draft keeps five', () => {
  const cards = ['forkedBolt', 'frostBolt', 'mend', 'boneWard', 'arcaneBolt'] as const;
  let draft: EndlessDraft = { number: 1, starter: 'Mage', cards: [...cards] };
  const short: EndlessDraft = { ...draft, size: 10 };
  assert.equal(endlessDraftRefreshes(draft), 10);
  assert.equal(endlessDraftRefreshes(short), 5);
  for (let i = 0; i < 10; i++) draft = refreshEndlessDraft('2026-12-06', draft);
  assert.equal(draft.refreshesUsed, 10);
  assert.ok(isSavedEndlessDraft(JSON.parse(JSON.stringify(draft))));
  assert.equal(refreshEndlessDraft('2026-12-06', draft), draft);
});

void test('Pandora artifacts preserve the source benefit, but never disguise a pure curse', () => {
  const seed = 13;
  const power = { rarity: 'rare', benefit: { kind: 'stat', stat: 'startingEnergy', amount: 2 }, seed } as const;
  assert.deepEqual(dailyPandoraArtifact(power), { name: 'Dawn Spark', icon: 'lightning', rarity: 'rare', effect: '+2 Energy per turn' });
  assert.equal(dailyPandoraArtifact({ rarity: 'rare', benefit: { kind: 'curse' }, price: { kind: 'blood', percent: 20 }, seed }), undefined);
  const story = PANDORA_RUN_EFFECTS.map(storyPandoraArtifact).filter(artifact => artifact !== undefined);
  assert.equal(story.length, 6);
  assert.equal(new Set(story.map(artifact => artifact.icon)).size, story.length);
  assert.equal(storyPandoraArtifact('brittle-blood'), undefined);
  assert.match(storyPandoraArtifact('reckless-opening')?.effect ?? '', /Draw 1 fewer card/);
});

void test('old Daily drafts keep their revealed Pandora reward and indexed Borrowed Power picks after Wild Imbue ships', () => {
  const day = '2026-12-07';
  const old: EndlessDraft = { number: 1, starter: 'Warrior', size: 10,
    cards: ['cleave', 'darkCloak', 'flurry', 'chargeForward', 'backhand', 'ironHide', 'keenEdge', 'healingPotion', 'arrowShot', 'boltShot'],
    pandora: 'opened', powerPicks: { 10: 0, 20: 0 } };
  const serialized: unknown = JSON.parse(JSON.stringify(old));
  assert.ok(isSavedEndlessDraft(serialized));
  const preWildArtifact: BorrowedPower = { rarity: 'uncommon', benefit: { kind: 'stat', stat: 'retainEnergy', amount: 2 }, seed: 338258326 };
  const preWildPick: BorrowedPower = { rarity: 'uncommon', benefit: { kind: 'stat', stat: 'accuracyPercent', amount: 18 }, seed: 2831178999 };
  assert.deepEqual(draftPandoraReward(day, serialized), preWildArtifact);
  assert.deepEqual(draftBorrowedOffers(day, serialized, 10)[0], preWildPick);
  const replayed = withDraftBorrowedPowers(createEndless(day, old.cards, 25), day, serialized);
  assert.equal(replayed.phase.kind, 'combat');
  assert.deepEqual(replayed.dailyPandoraPower, preWildArtifact);
  assert.deepEqual(replayed.phase.combat.borrowedPowers?.[1], preWildPick);
  const fresh: EndlessDraft = { ...old, wildImbues: true };
  const newArtifact = draftPandoraReward(day, fresh);
  assert.equal(newArtifact?.benefit.kind, 'randomImbue');
  assert.equal(dailyPandoraArtifact(newArtifact)?.icon, 'wild-seal');
  assert.notDeepEqual(draftBorrowedOffers(day, fresh, 10)[0], preWildPick);
  assert.equal(createEndless(day, fresh.cards, ENDLESS_BATTLE_VERSION).wildImbues, true);
});

void test('Daily v32 class drafts offer a card from the class deck pool every round, even after refreshes', () => {
  const day = '2026-12-07';
  const fromPool = (name: keyof typeof CLASS_DECKSETS, id: Parameters<typeof decksetOwnerOf>[0]) =>
    (CLASS_DECKSETS[name] as readonly string[]).includes(decksetOwnerOf(id)!);
  for (const { name, cards } of endlessDraftOffers(day, { number: 1, cards: [] })) {
    assert.ok(name);
    for (let number = 1; number <= 8; number++) {
      let draft: EndlessDraft = { number, starter: name, cards: [...cards], startersApart: true, classOfferGuarantee: true, classPoolOffers: true,
        pandora: 'deferred', powerPicks: { 10: 0, 20: 0 } };
      while (draft.cards.length < endlessDraftSize(draft)) {
        const offers = endlessDraftOffers(day, draft);
        // Archer has few draftable pack cards; once every one is drafted there is nothing left to guarantee.
        const left = ALL_CARD_IDS.some(id => fromPool(name, id) && isCardInPlay(id) && getCard(id).type !== 'imbue' &&
          !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id) && !draft.cards.includes(id));
        const refreshed = endlessDraftOffers(day, refreshEndlessDraft(day, draft));
        if (left) for (const round of [offers, refreshed])
          assert.ok(round.some(offer => !offer.general && fromPool(name, offer.cards[0]!)), name + ' draft ' + number + ' pick ' + draft.cards.length);
        draft = { ...draft, cards: [...draft.cards, offers[number % offers.length]!.cards[0]!] };
      }
    }
  }
});
