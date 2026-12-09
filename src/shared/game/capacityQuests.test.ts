import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeRunQuestlines } from './activeRunQuestlines.ts';
import { describeCard } from './describe.ts';
import { arrangeBag } from './bagLayout.ts';
import { CAPACITY_QUESTS, backpackRunProgress, capacityQuestMetric, capacityQuestObjective, illusionQuestTarget, capacityOfferChance, capacityQuestDrops, capacityQuestVisit } from './capacityQuests.ts';
import { backpackSlotsForBag, capacityTiersForBag, carrySlotsForBag } from './capacityUpgrades.ts';
import { CAPACITY_GOALS_CONQUEST_VERSION, HALF_DESTROY_QUESTS_CONQUEST_VERSION, HALF_SKILL_POINTS_CONQUEST_VERSION, GUARANTEED_INN_DRINK_CONQUEST_VERSION, INN_DRINK_CONQUEST_VERSION, RUN_GEAR_QUEST_CONQUEST_VERSION, WORLD_CAPACITY_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { implementedEquipment } from './equipmentCatalog.ts';
import { restStashCapacity, restStashDeckFloor } from './restSites.ts';
import { beginAreaBattle, createRun, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { activeShrineOfferings, shrineChoiceVisit, SHRINE_DAMAGE_BONUS, SHRINE_OFFERING_FIGHTS } from './shrineBlessing.ts';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';

const site: AreaSite = { name: 'Village Shrine', map: 'Village', kind: 'field', flavour: '' };
const area: NonNullable<RunState['area']> = { site, stop: { kind: 'horde', heroIds: [], site }, battle: 0, wave: 0,
  battles: [{ finish: 'elite', waves: [{ name: 'Watch', heroIds: ['squire'] }], rooms: 0, secrets: 0 }] };
const initial = (day = '2026-12-03'): RunState => ({
  ...createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, WORLD_CAPACITY_CONQUEST_VERSION,
    undefined, false, 0, [], false, false, undefined, undefined, capacityTiersForBag({})), area,
  phase: { kind: 'area-camp', explored: 1, event: { title: 'Village Shrine', detail: 'A lamp burns.' }, visited: [2] },
});

void test('inventory, stash and bag quests read different progress and preserve v35 progress', () => {
  const old = initial();
  const run: RunState = { ...old, conquestVersion: CAPACITY_GOALS_CONQUEST_VERSION,
    capacityGearFound: ['ring-one'], capacityCardWork: 6, capacitySeenUnits: ['archer', 'squire'],
    startingCapacity: capacityTiersForBag({}, 0, ['squire']) };
  assert.equal(capacityQuestMetric(run, 'backpack'), 1);
  assert.equal(capacityQuestMetric(run, 'stash'), 0, 'utility plays alone never count');
  assert.equal(capacityQuestMetric({ ...run, capacityCardsDestroyed: 10 }, 'stash'), 10);
  const stash = CAPACITY_QUESTS.filter(q => q.item.upgrade === 'stash');
  assert.deepEqual(stash.map(q => capacityQuestObjective(q.item)), [5, 8, 10].map(n => 'Destroy ' + n + ' cards in one run.'));
  assert.deepEqual(stash.map(q => capacityQuestObjective(q.item, false, 0, true, false)), [10, 15, 20].map(n => 'Destroy ' + n + ' cards in one run.'));
  const pack = CAPACITY_QUESTS.find(q => q.item.upgrade === 'backpack' && q.item.tier === 1)!;
  assert.equal(capacityQuestObjective(pack.item, false, 0, false), 'Find 3 pieces of equipment, then return.');
  assert.equal(capacityQuestMetric(run, 'carry'), 2);
  assert.equal(capacityQuestMetric({ ...run, conquestVersion: WORLD_CAPACITY_CONQUEST_VERSION }, 'stash'), 0);
  assert.deepEqual(new Set(CAPACITY_QUESTS.map(entry => entry.host.name)).size, 3);
  assert.ok(CAPACITY_QUESTS.every(entry => !capacityQuestObjective(entry.item).includes('Win a battle')));
});

void test('backpack milestones count 5 new pieces, then 2 Epic+, then 3 Legendary in a single run', () => {
  const ids = (rarity: string) => implementedEquipment.filter(item => item.rarity === rarity).map(item => item.id);
  const commons = ids('Common');
  const epics = ids('Epic');
  const legends = ids('Legendary');
  const packs = CAPACITY_QUESTS.filter(quest => quest.item.upgrade === 'backpack');
  const scenarios = [
    { partial: commons.slice(0, 4), next: commons[4]!, text: 'Obtain 5 new pieces of equipment in a single run.' },
    { partial: [epics[0]!, ...commons], next: legends[0]!, text: 'Obtain 2 Epic or higher pieces of equipment in a single run.' },
    { partial: [...legends.slice(0, 2), ...epics], next: legends[2]!, text: 'Obtain 3 Legendary pieces of equipment in a single run.' },
  ];
  for (const [index, { partial, next, text }] of scenarios.entries()) {
    const pack = packs[index]!;
    const bag = index ? { [packs[index - 1]!.item.id]: 1 } : {};
    const run: RunState = {
      ...initial(), conquestVersion: RUN_GEAR_QUEST_CONQUEST_VERSION,
      phase: { kind: 'rest-site', style: 'inn' }, startingCapacity: capacityTiersForBag(bag),
      capacityQuestStarted: { [pack.item.id]: partial.length },
      capacityGearFound: [...partial, partial[0]!],
    };
    assert.equal(capacityQuestObjective(pack.item), text);
    assert.equal(backpackRunProgress(run, pack.item.tier).found, [4, 1, 2][index]);
    assert.notEqual(capacityQuestVisit(run)?.stage, 'turnIn');
    const ready = { ...run, capacityGearFound: [...partial, next] };
    assert.equal(capacityQuestVisit(ready)?.stage, 'turnIn');
    assert.equal(capacityQuestDrops(runReducer(ready, { type: 'capacityQuest', accept: true }))[0]?.item, pack.item.id);
    assert.equal(backpackRunProgress({ ...ready, capacityGearFound: [] }, pack.item.tier).found, 0);
  }
});

void test('only new in-run purchases count, and discarding or rebuying gear cannot change the count', () => {
  const stock = [
    { kind: 'item', id: 'vr-r001', name: 'Iron Vow', rarity: 'Common', price: 28, slot: 'ring', description: 'Melee damage +1' },
    { kind: 'item', id: 'vr-r002', name: 'Edge Signet', rarity: 'Common', price: 28, slot: 'ring', description: 'Sharp damage +1' },
  ] as const;
  const run = createRun('gear-quest', undefined, 0, 0, ['vr-r001'], undefined, 1, undefined, false, RUN_GEAR_QUEST_CONQUEST_VERSION);
  assert.equal(backpackRunProgress(run, 1).found, 0);
  const reopen = (state: RunState): RunState => ({ ...state, hellGiftGold: 200,
    phase: { kind: 'sin-curio', sin: 'envy', explored: 1, offers: [...stock] } });
  const discard = (state: RunState, itemId: string) => runReducer(state, { type: 'discardItem', itemId });
  const shop = reopen(discard(run, 'vr-r001'));
  const reboughtStarter = runReducer(shop, { type: 'sinCurioBuy', index: 0 });
  assert.ok(reboughtStarter.character.inventory.some(item => item.id === 'vr-r001'));
  assert.equal(backpackRunProgress(reboughtStarter, 1).found, 0);
  const acquired = runReducer(reboughtStarter, { type: 'sinCurioBuy', index: 1 });
  const discarded = discard(acquired, 'vr-r002');
  assert.equal(backpackRunProgress(discarded, 1).found, 1);
  const duplicate = runReducer(reopen(discarded), { type: 'sinCurioBuy', index: 1 });
  assert.deepEqual(duplicate.capacityGearFound, ['vr-r002']);
});

void test('the Illusion Room target grows with accepted progress but stays reachable late in the campaign', () => {
  assert.equal(illusionQuestTarget(1, 0), 16);
  assert.equal(illusionQuestTarget(1, 20), 28);
  assert.equal(illusionQuestTarget(2, 43), 53);
  assert.equal(illusionQuestTarget(3, 62), 74);
  assert.equal(illusionQuestTarget(3, 88), 90);
});

void test('the nine quests unlock separate tiers and do not reduce existing inventory access', () => {
  assert.equal(CAPACITY_QUESTS.length, 9);
  for (const group of ['stash', 'carry', 'backpack'])
    assert.deepEqual(CAPACITY_QUESTS.filter(q => q.item.upgrade === group).map(q => q.item.tier), [1, 2, 3]);
  assert.equal(carrySlotsForBag({}), 4);
  assert.equal(carrySlotsForBag({ 'hellbound-reliquary': 1 }), 7);
  assert.equal(backpackSlotsForBag({}), 16);
  assert.equal(backpackSlotsForBag({ 'wayfarer-pack': 1 }), 20);
  assert.equal(backpackSlotsForBag({ 'hollow-satchel': 1 }), 24);
  assert.equal(backpackSlotsForBag({ 'endless-knapsack': 1 }), 28);
  assert.equal(arrangeBag(undefined, [], 28).backpack.length, 28);
  assert.equal(restStashCapacity(initial()), 2);
  assert.equal(restStashDeckFloor(initial()), 1);
  assert.equal(restStashCapacity({ ...initial(), capacityQuestClaims: ['wayfarer-cache'] }), 4);
  assert.equal(restStashCapacity({ ...initial(), capacityQuestClaims: ['hollow-lockbox'] }), 8);
  assert.equal(restStashCapacity({ ...initial(), capacityQuestClaims: ['vault-of-embers'] }), 16);
});

void test('shrine exploration has better quest odds, unfinished quests lower the roll, and a turn-in is one-time', () => {
  assert.ok(capacityOfferChance('chapel', 0) > capacityOfferChance('inn', 0));
  assert.ok(capacityOfferChance('chapel', 3) < capacityOfferChance('chapel', 1));
  const offered = Array.from({ length: 25 }, (_, i) => runReducer(initial('quest-' + i), { type: 'shrineChoice', choice: 'explore' }))
    .find(run => capacityQuestVisit(run)?.stage === 'offer');
  assert.ok(offered);
  const accepted = runReducer(offered, { type: 'capacityQuest', accept: true });
  assert.equal(capacityQuestDrops(accepted).length, 0);
  const inn: RunState = { ...accepted, stop: 2, phase: { kind: 'rest-site', style: 'inn' },
    goldVictories: [{ stop: 1, encounter: 'horde' }] };
  assert.equal(capacityQuestVisit(inn)?.stage, 'turnIn');
  const claimed = runReducer(inn, { type: 'capacityQuest', accept: true });
  assert.deepEqual(capacityQuestDrops(claimed), [{ id: 'capacity:wayfarer-cache', item: 'wayfarer-cache' }]);
  const newRun = { ...initial(), startingCapacity: capacityTiersForBag({ 'wayfarer-cache': 1 }) };
  assert.equal(capacityQuestVisit(runReducer(newRun, { type: 'shrineChoice', choice: 'explore' })), undefined);
});

void test('inn drinks use a higher quest threshold, respect active quests, and consume the visit', () => {
  assert.equal(capacityOfferChance('inn', 0), 50);
  assert.equal(capacityOfferChance('drink', 0), 75);
  assert.ok(capacityOfferChance('drink', 2) < capacityOfferChance('drink', 0));
  assert.ok(capacityOfferChance('drink', 2) > capacityOfferChance('inn', 2));
  const newerInn = (day: string): RunState => ({
    ...initial(day), conquestVersion: INN_DRINK_CONQUEST_VERSION,
    phase: { kind: 'rest-site', style: 'inn' },
  });
  const drink = { type: 'restSite', choice: 'drink' } as const;
  const explore = { type: 'restSite', choice: 'explore', curatedEvents: true } as const;
  assert.ok(isRunAction(drink));
  const sample = Array.from({ length: 80 }, (_, index) => newerInn('round-' + index)).find(run =>
    capacityQuestVisit(runReducer(run, drink))?.stage === 'offer' && !capacityQuestVisit(runReducer(run, explore)));
  assert.ok(sample);
  assert.equal(capacityQuestVisit(sample), undefined);
  const offered = runReducer(sample, drink);
  assert.equal(runReducer(offered, drink), offered);
  assert.equal(runReducer(offered, explore), offered);
  const accepted = runReducer(offered, { type: 'capacityQuest', accept: true });
  assert.equal(accepted.capacityQuestStarted?.['wayfarer-cache'], 0);
  assert.equal(accepted.phase.kind === 'rest-site' && accepted.phase.outcome?.title, 'Quest accepted');
  assert.equal(runReducer(accepted, drink), accepted);
  const campfire: RunState = { ...sample, phase: { kind: 'rest-site', style: 'campfire' } };
  assert.equal(runReducer(campfire, drink), campfire);
  const completed = { ...sample, startingCapacity: capacityTiersForBag({ 'wayfarer-cache': 1 }) };
  assert.equal(capacityQuestVisit(runReducer(completed, drink)), undefined);
});

void test('v114 inn drinks always offer eligible work or award Gold once, without changing v113 replay', () => {
  const drink = { type: 'restSite', choice: 'drink' } as const;
  const legacy = Array.from({ length: 80 }, (_, i): RunState => ({
    ...initial('quiet-round-' + i), conquestVersion: 113, phase: { kind: 'rest-site', style: 'inn' },
  })).find(run => {
    const next = runReducer(run, drink);
    return next.phase.kind === 'rest-site' && next.phase.outcome?.title === 'A Quiet Drink';
  });
  assert.ok(legacy, 'an old replay can still roll no quest');
  const run: RunState = { ...legacy, conquestVersion: GUARANTEED_INN_DRINK_CONQUEST_VERSION };
  const offered = runReducer(run, drink);
  assert.equal(capacityQuestVisit(offered)?.stage, 'offer');
  // The spoken ask uses the run's own target: old runs hear 10, v124+ runs hear 5.
  for (const [version, count] of [[GUARANTEED_INN_DRINK_CONQUEST_VERSION, '10'], [HALF_DESTROY_QUESTS_CONQUEST_VERSION, '5']] as const) {
    const offer = capacityQuestVisit(runReducer({ ...run, conquestVersion: version }, drink));
    assert.ok(offer?.stage === 'offer' && offer.item.id === 'wayfarer-cache');
    assert.match(offer.objective, new RegExp('Destroy ' + count + ' '));
    assert.match(offer.lines[2], new RegExp('Destroy ' + count + ' '));
  }
  const noQuest = { ...run, startingCapacity: capacityTiersForBag({ 'wayfarer-cache': 1 }) };
  const rewarded = runReducer(noQuest, drink);
  assert.equal(capacityQuestVisit(rewarded), undefined);
  assert.equal(sinCurioGold(rewarded) - sinCurioGold(noQuest), 10);
  assert.equal(runReducer(rewarded, drink), rewarded);
});

void test('the blessing skips exploration and applies a non-stacking 25% combat buff', () => {
  const run = initial();
  assert.ok(shrineChoiceVisit(run));
  const blessed = runReducer(run, { type: 'shrineChoice', choice: 'bless' });
  assert.equal(blessed.shrineBlessedFights, 2);
  assert.equal(capacityQuestVisit(blessed), undefined);
  assert.equal(shrineChoiceVisit(blessed), undefined);
  const started = beginAreaBattle(blessed, area);
  assert.equal(started.phase.kind === 'combat' && started.phase.combat.player.shrineDamagePercent, SHRINE_DAMAGE_BONUS);
});

void test('a paid shrine blessing spends Gold once and grants its tier for 3 battles', () => {
  const run: RunState = { ...initial(), conquestVersion: LATEST_CONQUEST_VERSION, storyCurioGold: 250 };
  assert.ok(isRunAction({ type: 'shrineOffering', blessing: 'ward', tier: 'donation' }));
  assert.equal(isRunAction({ type: 'shrineOffering', blessing: 'ward', tier: 'free' }), false);
  const paid = runReducer(run, { type: 'shrineOffering', blessing: 'ward', tier: 'donation' });
  assert.equal(sinCurioGold(run) - sinCurioGold(paid), 100);
  assert.deepEqual(activeShrineOfferings(paid).map(({ word, percent, fights }) => ({ word, percent, fights })),
    [{ word: 'Guard', percent: 50, fights: SHRINE_OFFERING_FIGHTS }]);
  assert.equal(shrineChoiceVisit(paid), undefined);
  // A replayed or second purchase at the same shrine is a no-op.
  assert.equal(runReducer(paid, { type: 'shrineOffering', blessing: 'wrath', tier: 'tithe' }), paid);
  // Too poor: nothing changes.
  const poor = { ...run, storyCurioGold: 150 };
  assert.equal(runReducer(poor, { type: 'shrineOffering', blessing: 'whim', tier: 'offering' }), poor);
  // Randomly lands on one of the three stats, at the paid percent.
  const whim = activeShrineOfferings(runReducer(run, { type: 'shrineOffering', blessing: 'whim', tier: 'tithe' }));
  assert.equal(whim.length, 1);
  assert.ok(['Damage', 'Healing', 'Guard'].includes(whim[0]!.word) && whim[0]!.percent === 25);
});

void test('a new run can stash from a small deck but cannot stash its last card', () => {
  const camp: RunState = { ...initial(), deck: ['ruin', 'wardingBolt'], phase: { kind: 'rest-site', style: 'inn' } };
  const action = { type: 'restSite', choice: 'stash', indices: [0] } as const;
  assert.ok(isRunAction(action));
  assert.equal(runReducer(camp, { ...action, indices: [0] }).deck.length, 1);
  const single = { ...camp, deck: camp.deck.slice(0, 1) };
  assert.equal(runReducer(single, { ...action, indices: [0] }), single);
});

void test('rest-site stash accepts 16 cards at tier III and rejects 17', () => {
  const base = initial();
  const run: RunState = { ...base, phase: { kind: 'rest-site', style: 'inn' },
    deck: Array.from({ length: 20 }, () => base.deck[0]!),
    capacityQuestClaims: ['vault-of-embers'] };
  const action = { type: 'restSite', choice: 'stash', indices: Array.from({ length: 16 }, (_, index) => index) } as const;
  assert.equal(isRunAction(action), true);
  assert.equal(runReducer(run, action).restStash?.length, 16);
  // The action shape allows the doubled Starting Stash boon; the run itself still caps tier III at 16.
  const tooMany = { ...action, indices: [...action.indices, 16] };
  assert.equal(isRunAction(tooMany), true);
  assert.equal(runReducer(run, tooMany), run);
  assert.equal(isRunAction({ ...action, indices: Array.from({ length: 33 }, (_, index) => index) }), false);
});

void test('active quests show only accepted and unclaimed objectives', () => {
  const run: RunState = { ...initial(), conquestVersion: CAPACITY_GOALS_CONQUEST_VERSION };
  assert.deepEqual(activeRunQuestlines(run), []);
  const ongoing = { ...run, capacityQuestStarted: { 'wayfarer-cache': 0 }, capacityCardsDestroyed: 7 };
  assert.deepEqual(activeRunQuestlines(ongoing), [{
    id: 'wayfarer-cache', title: 'A Place to Rest', giver: 'stash', objective: 'Destroy 10 cards in one run.', current: 7, target: 10,
  }]);
  assert.deepEqual(activeRunQuestlines({ ...ongoing, capacityQuestClaims: ['wayfarer-cache'] }), []);
});

void test('Conquest v124 runs need half the Destroyed cards; older runs keep the old count', () => {
  const half: RunState = { ...initial(), conquestVersion: HALF_DESTROY_QUESTS_CONQUEST_VERSION,
    capacityQuestStarted: { 'wayfarer-cache': 0 }, capacityCardsDestroyed: 5 };
  assert.deepEqual(activeRunQuestlines(half), [{
    id: 'wayfarer-cache', title: 'A Place to Rest', giver: 'stash', objective: 'Destroy 5 cards in one run.', current: 5, target: 5, turnInHint: 'Visit any inn.',
  }]);
  const older: RunState = { ...half, conquestVersion: HALF_SKILL_POINTS_CONQUEST_VERSION };
  assert.equal(activeRunQuestlines(older)[0]?.target, 10);
});

void test('Fang First prints its draw bonus before the Momentum condition', () => {
  assert.deepEqual(describeCard('fangFirst').slice(-2), ['Draw 1', 'If Momentum']);
});

// --- QUEST DIALOGUE MATCHES THE QUEST ---
void test('every capacity offer greets, introduces the host, asks for the real objective, and names the real reward', () => {
  const numberIn = (text: string) => text.match(/\d+/)?.[0];
  for (const quest of CAPACITY_QUESTS) {
    const [, introduction, ask, reason] = quest.lines;
    const hostWord = quest.host.name.split(' ').at(-1)!;
    assert.ok(introduction.includes(hostWord) || introduction.includes(quest.host.name.split(' ')[0]!), quest.item.id + ' introduces ' + quest.host.name);
    if (quest.item.upgrade === 'carry') assert.match(ask, /Illusion Room/, quest.item.id);
    else assert.ok(ask.includes(numberIn(capacityQuestObjective(quest.item))!), quest.item.id + ' ask matches its objective');
    assert.ok(reason.includes(quest.item.name), quest.item.id + ' names its reward');
    assert.ok(reason.includes(numberIn(quest.item.summary)!), quest.item.id + ' states the reward size');
  }
});

void test('Wick offers a completed stash quest on arrival and claiming leaves the inn action available', () => {
  const inn: RunState = { ...initial(), conquestVersion: LATEST_CONQUEST_VERSION, stop: 3,
    capacityQuestStarted: { 'wayfarer-cache': 0 }, capacityCardsDestroyed: 4,
    phase: { kind: 'rest-site', style: 'inn' } };
  assert.notEqual(capacityQuestVisit(inn)?.stage, 'turnIn');
  const ready = { ...inn, capacityCardsDestroyed: 5 };
  assert.equal(activeRunQuestlines(ready).find(quest => quest.id === 'wayfarer-cache')?.turnInHint, 'Visit any inn.');
  assert.equal(capacityQuestVisit(ready)?.stage, 'turnIn');
  const claim = { type: 'capacityQuest', accept: true } as const;
  const claimed = runReducer(ready, claim);
  assert.deepEqual(claimed.phase, inn.phase);
  assert.deepEqual(capacityQuestDrops(runReducer(claimed, claim)), [
    { id: 'capacity:wayfarer-cache', item: 'wayfarer-cache' },
  ]);
  assert.ok(!activeRunQuestlines(claimed).some(quest => quest.id === 'wayfarer-cache'));
  const rested = runReducer(claimed, { type: 'restSite', choice: 'rest' });
  assert.equal(rested.phase.kind === 'rest-site' && rested.phase.outcome?.title, 'Rested');
});