import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPlayCard, channelPercentOf, drawCards, endTurn, endTurnSteps, finishPlayerTurn, playCard, playCardSteps, skipWait, startCombat, startPlayerTurn, waitSkipCost, wouldFell } from './combat.ts';
import { describeCard, describeCardWait, GLOSSARY } from './describe.ts';
import { ALL_CARD_IDS, getCard } from './cards.ts';
import { tickFieldTriggers } from './fieldObjects.ts';
import { isRunAction } from './run.ts';
import { sandboxReducer } from './sandbox.ts';
import type { CombatState } from './types.ts';

/** Advances the player clock without enemy damage in the fixture. */
const nextTurn = (state: CombatState) => startPlayerTurn(finishPlayerTurn(state));
const fight = () => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  return { ...state, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 300, maxHp: 300 })) };
};

void test('Wait 1 is playable when drawn, charges Energy immediately, and lands next turn', () => {
  const base = fight();
  const drawn = drawCards({ ...base, energy: 10, drawPile: ['stormPiercer'] }, 1);
  const target = drawn.heroes[0]!;
  assert.equal(canPlayCard(drawn, 0), true);
  assert.equal(wouldFell({ ...drawn, heroes: [{ ...target, hp: 1 }] }, 0, [target.uid], target.uid), false);
  const skipped = finishPlayerTurn(drawn);
  assert.deepEqual(skipped.hand, []);
  assert.deepEqual(skipped.discardPile, ['stormPiercer']);
  assert.equal(skipped.pendingWaitPlays, undefined);
  assert.equal(nextTurn(drawn).pendingWaitPlays, undefined);
  const cast = playCard(drawn, 0, target.uid);
  assert.deepEqual(playCardSteps(drawn, 0, target.uid), [cast]);
  assert.equal(cast.energy, 7);
  assert.deepEqual(cast.hand, []);
  assert.deepEqual(cast.discardPile, []);
  assert.equal(cast.heroes[0]!.hp, target.hp);
  assert.equal(cast.pendingWaitPlays?.[0]?.resolvesOnTurn, drawn.turn + 1);
  const opened = nextTurn(cast);
  assert.equal(opened.energy, nextTurn({ ...drawn, hand: [], energy: 7 }).energy);
  assert.ok(opened.heroes[0]!.hp < target.hp);
  assert.deepEqual(opened.pendingWaitPlays, []);
  assert.deepEqual(opened.discardPile, ['stormPiercer']);
});

void test('Dragonfire channels, then applies Burn 25 (20 +25%) along each targeted column', () => {
  const base = fight();
  const enemy = base.heroes[0]!;
  const setup: CombatState = { ...base, energy: 3, hand: ['rainOfCoals'], heroes: [
    { ...enemy, col: 0 }, { ...enemy, uid: enemy.uid + 1, col: 0, row: 'back' },
    { ...enemy, uid: enemy.uid + 2, col: 1 }, { ...enemy, uid: enemy.uid + 3, col: 1, row: 'back' },
    { ...enemy, uid: enemy.uid + 4, col: 2 },
  ] };
  const cast = playCard(setup, 0, enemy.uid, [enemy.uid, enemy.uid + 2]);
  assert.equal(cast.energy, 0);
  assert.deepEqual(cast.heroes.map(unit => unit.statuses.burn), [0, 0, 0, 0, 0]);
  const resolved = nextTurn(cast);
  assert.deepEqual(resolved.heroes.map(unit => unit.statuses.burn), [25, 25, 25, 25, 0]);
  assert.ok(resolved.heroes.every(unit => unit.statuses.vex === 0));
});

void test('Wait 2 skips the first turn, resolves on the second, then returns its exact copy', () => {
  const setup = startCombat({ hp: 100, maxHp: 100, deck: ['arcaneTorrent'], heroIds: ['squire'], might: 1, seed: 6, copyImbues: {} });
  const first = { ...setup, energy: 10, heroes: fight().heroes };
  const originalCopy = first.copies?.hand[0];
  const cast = playCard(first, 0, -1);
  const second = nextTurn(cast);
  assert.equal(second.pendingWaitPlays?.[0]?.resolvesOnTurn, second.turn + 1);
  assert.equal(second.heroes[0]!.hp, first.heroes[0]!.hp);
  assert.deepEqual(second.discardPile, []);
  const third = nextTurn(second);
  assert.ok(third.heroes[0]!.hp < first.heroes[0]!.hp);
  assert.equal(third.copies?.discard[0], originalCopy);
  assert.deepEqual(third.discardPile, ['arcaneTorrent']);
  const drawn = drawCards({ ...third, energy: 10 }, 1);
  assert.equal(canPlayCard(drawn, 0), true);
  assert.equal(drawn.pendingWaitPlays?.length, 0);
  assert.equal(drawn.copies?.hand[0], originalCopy);
});

void test('a shorter spell resolves before an earlier longer spell in the same queue', () => {
  const starting = { ...fight(), hand: ['arcaneTorrent', 'starLance'] as const, energy: 10 };
  const first = playCard({ ...starting, hand: [...starting.hand] }, 0, -1);
  const both = playCard(first, 0, first.heroes[0]!.uid);
  const opened = endTurn(both);
  assert.deepEqual(opened.pendingWaitPlays?.map(spell => spell.cardId), ['arcaneTorrent']);
  assert.deepEqual(opened.discardPile, ['starLance']);
  assert.ok(opened.heroes[0]!.hp < starting.heroes[0]!.hp);
  assert.match(describeCard('arcaneBolt').join(' '), /Channel 1/);
  assert.match(describeCard('arcaneTorrent').join(' '), /Channel 2/);
  assert.equal(GLOSSARY.Wait?.category, 'keyword');
  assert.match(GLOSSARY.Wait?.description ?? '', /Haste/);
  assert.equal(describeCardWait(1).description, 'Activates after **1** turn.\nStays in hand while counting down.\nHaste with Energy');
  assert.equal(describeCardWait(2).description, 'Activates after **2** turns.\nStays in hand while counting down.\nHaste with Energy');
});

void test('Crown of Cinders grants Empower on cast and for three more openings', () => {
  const first = { ...fight(), hand: ['crownOfCinders' as const], energy: 3 };
  assert.deepEqual(describeCard('crownOfCinders'), ['Empower I', 'Lasting 4', 'Remove']);
  let battle = playCard(first, 0, -1);
  assert.equal(battle.energy, 0);
  assert.equal(battle.pendingWaitPlays?.length ?? 0, 0);
  assert.equal(battle.lastingPlays?.length, 1);
  for (const tier of [1, 2, 3, 4]) {
    assert.equal(battle.player.statuses.empower, tier);
    assert.equal(battle.heroes[0]?.hp, first.heroes[0]?.hp);
    battle = endTurn(battle);
  }
  assert.equal(battle.lastingPlays?.length, 0);
  assert.deepEqual(battle.removedPile, ['crownOfCinders']);
  assert.equal(battle.player.statuses.empower, 4, 'last application keeps its own timer');
  assert.equal(endTurn(battle).player.statuses.empower, 0);
});

void test('paying one Energy per remaining turn skips Wait without paying the card again', () => {
  const first = { ...fight(), hand: ['arcaneTorrent' as const], energy: 7 };
  const cast = playCard(first, 0, -1);
  const seal = cast.pendingWaitPlays![0]!;
  assert.equal(waitSkipCost(cast, seal), 2);
  assert.equal(cast.energySpent, 5);
  assert.equal(endTurn(cast).energySpent, 5, 'refilling after a cast is not spending');
  assert.equal(endTurn(endTurn(cast)).energySpent, 5, 'natural release is free');
  const broke = { ...cast, energy: 1 };
  assert.strictEqual(skipWait(broke, seal.id), broke);
  const action = { type: 'skipWait' as const, waitId: seal.id };
  assert.ok(isRunAction(action));
  assert.ok(!isRunAction({ ...action, waitId: '8' }));
  const done = sandboxReducer(cast, action);
  assert.equal(done.energy, 0);
  assert.equal(done.energySpent, 7, 'add only the actual two Energy paid to skip');
  assert.ok(done.heroes[0]!.hp < first.heroes[0]!.hp);
  assert.deepEqual(done.discardPile, ['arcaneTorrent']);
  assert.strictEqual(skipWait(done, seal.id), done);
});

void test('the Skip cost drops when the countdown drops, and seal IDs are never reused', () => {
  const first = { ...fight(), hand: ['arcaneTorrent' as const, 'starLance' as const], energy: 12 };
  const cast = playCard(first, 0, -1);
  const id = cast.pendingWaitPlays![0]!.id;
  const now = skipWait(cast, id);
  const next = playCard(now, 0, now.heroes[0]!.uid);
  assert.notEqual(next.pendingWaitPlays![0]!.id, id);
  assert.strictEqual(skipWait(next, id), next);
  const aged = nextTurn(cast);
  assert.equal(waitSkipCost(aged, aged.pendingWaitPlays![0]!), 1);
});

void test('dragging a paid aimed spell can redirect it, but an illegal drop spends nothing', () => {
  const base = fight();
  const first = base.heroes[0]!;
  const second = { ...first, uid: first.uid + 100, col: (first.col + 1) % 3 };
  const cast = playCard({ ...base, heroes: [first, second], hand: ['starLance'], energy: 10 }, 0, first.uid);
  const waitId = cast.pendingWaitPlays![0]!.id;
  const action = { type: 'skipWait' as const, waitId, targetUid: second.uid };
  assert.ok(isRunAction(action));
  assert.ok(!isRunAction({ ...action, targetUid: -2 }));
  assert.strictEqual(skipWait(cast, waitId, 9999), cast);
  const released = sandboxReducer(cast, action);
  assert.equal(released.heroes.find(unit => unit.uid === first.uid)?.hp, first.hp);
  assert.ok(released.heroes.find(unit => unit.uid === second.uid)!.hp < second.hp);
  assert.equal(released.energy, cast.energy - 1);
});

void test('a turn-opening Wait preview keeps HP untouched until the spell lands', () => {
  const base = { ...fight(), hand: ['starLance' as const], energy: 10 };
  const cast = playCard(base, 0, base.heroes[0]!.uid);
  const last = endTurnSteps(cast).at(-1)!;
  const release = last.waitReleases?.[0];
  assert.equal(release?.spell.cardId, 'starLance');
  assert.equal(release?.state.turn, cast.turn + 1);
  assert.equal(release?.state.heroes[0]?.hp, base.heroes[0]?.hp);
  assert.ok(release!.resolved.heroes[0]!.hp < base.heroes[0]!.hp);
  assert.equal(last.state.heroes[0]?.hp, release!.resolved.heroes[0]?.hp);
  assert.equal(last.state.pendingWaitPlays?.length, 0);
});


void test('Cataclysm retains its full Channel power across all three Lasting pulses', () => {
  const base = { ...fight(), hand: ['cataclysm' as const], energy: 6 };
  const cast = playCard(base, 0, -1);
  const waiting = nextTurn(cast);
  assert.equal(waiting.heroes[0]?.statuses.burn, 0);
  const opened = nextTurn(waiting);
  const chargedBurn = opened.heroes[0]!.statuses.burn;
  assert.equal(chargedBurn, 23);
  const pulses: string[] = [];
  const second = startPlayerTurn(finishPlayerTurn(opened), undefined, pulse => pulses.push(pulse.cardId));
  const third = startPlayerTurn(finishPlayerTurn(second), undefined, pulse => pulses.push(pulse.cardId));
  const expired = startPlayerTurn(finishPlayerTurn(third), undefined, pulse => pulses.push(pulse.cardId));
  assert.deepEqual(pulses, ['cataclysm', 'cataclysm'], 'both repeats are reported for meteor playback');
  assert.equal(second.heroes[0]?.statuses.burn, 2 * chargedBurn);
  assert.equal(third.heroes[0]?.statuses.burn, 3 * chargedBurn);
  assert.equal(expired.heroes[0]?.statuses.burn, 3 * chargedBurn);
  assert.equal(expired.lastingPlays?.length, 0);
});

void test('Cataclysm also keeps its weaker Burn when released early', () => {
  const base = { ...fight(), hand: ['cataclysm' as const], energy: 10 };
  const cast = playCard(base, 0, -1);
  const released = skipWait(cast, cast.pendingWaitPlays![0]!.id);
  assert.equal(released.heroes[0]?.statuses.burn, 15);
  assert.equal(nextTurn(released).heroes[0]?.statuses.burn, 30);
  assert.equal(nextTurn(nextTurn(released)).heroes[0]?.statuses.burn, 45);
});

// --- CHANNEL ---
void test('Magic prints Channel instead of Wait; other types keep Wait', () => {
  assert.ok(getCard('arcaneTorrent').keywords.includes('channel'));
  assert.ok(!getCard('arcaneTorrent').keywords.includes('wait'));
  assert.ok(describeCard('arcaneTorrent').some(line => line.includes('Channel 2')));
  const waits = ALL_CARD_IDS.map(getCard).filter(card => card.waitTurns);
  assert.ok(waits.every(card => card.keywords.includes(card.type === 'magic' ? 'channel' : 'wait')));
});

void test('Channel multiplies damage by 1.25 per turn channeled, compounding; Haste adds none for skipped turns', () => {
  const ready = { ...fight(), energy: 20, hand: ['arcaneTorrent' as const] };
  const target = ready.heroes[0]!;
  const cast = playCard(ready, 0, target.uid);
  const spell = cast.pendingWaitPlays![0]!;
  const dealt = (state: CombatState) => target.hp - state.heroes[0]!.hp;
  const hastedNow = dealt(skipWait(cast, spell.id));
  const oneTurn = nextTurn(cast);
  const hastedLater = dealt(skipWait(oneTurn, spell.id));
  const full = dealt(nextTurn(oneTurn));
  assert.equal(channelPercentOf(spell, cast.turn), 0);
  assert.equal(channelPercentOf(spell, cast.turn + 1), 25);
  assert.equal(channelPercentOf(spell, cast.turn + 2), 56, '1.25 x 1.25 = 1.5625');
  assert.ok(hastedNow < hastedLater && hastedLater < full, `${hastedNow} < ${hastedLater} < ${full}`);
  assert.equal(Math.round(full / hastedNow * 100), 156);
});

void test('Channel also grows the elemental stacks a spell applies, x1.25 per turn channeled', () => {
  const ready = { ...fight(), energy: 20, hand: ['funeralStar' as const] };
  const cast = playCard(ready, 0, ready.heroes[0]!.uid);
  const spell = cast.pendingWaitPlays![0]!;
  const burnOf = (state: CombatState) => state.heroes[0]?.statuses.burn ?? 0;
  const base = burnOf(skipWait(cast, spell.id));
  const oneTurn = burnOf(skipWait(nextTurn(cast), spell.id));
  assert.equal(base, 30);
  assert.equal(oneTurn, Math.round(30 * 1.25));
});

void test('Curaga heals for 15% at base, grows each channeled turn, and is removed after healing', () => {
  const base = fight();
  const cast = playCard({ ...base, energy: 20, hand: ['curaga'], player: { ...base.player, hp: 50, maxHp: 200 } }, 0, -1);
  const spell = cast.pendingWaitPlays![0]!;
  const one = nextTurn(cast);
  const four = nextTurn(nextTurn(nextTurn(one)));
  assert.equal(cast.player.hp, 50);
  assert.equal(four.player.hp, 50);
  const rushed = skipWait(cast, spell.id);
  const early = skipWait(one, spell.id);
  const complete = nextTurn(four);
  assert.equal(rushed.player.hp, 80);
  assert.equal(early.player.hp, 88);
  assert.equal(complete.player.hp, 142);
  assert.deepEqual(complete.removedPile, ['curaga']);
  assert.deepEqual(rushed.removedPile, ['curaga']);
  assert.equal(getCard('curaga').rarity, 'legendary');
  for (const line of ['Heal 15% HP', 'Channel 5', 'Remove']) {
    assert.ok(describeCard('curaga').includes(line), line);
  }
});

void test('Spirit Bomb stays sealed until turn ten, and haste through turn nine deals less', () => {
  const card = getCard('spiritBomb');
  assert.equal(card.waitTurns, 10);
  assert.deepEqual(card.keywords, ['unique', 'remove', 'channel']);
  assert.deepEqual(describeCard('spiritBomb'), ['Damage 20', 'Within 2 Tiles', 'Channel 10, Unique, Remove']);
  const ready = { ...fight(), energy: 20, hand: ['spiritBomb' as const] };
  const target = ready.heroes[0]!;
  const cast = playCard(ready, 0, target.uid);
  const spell = cast.pendingWaitPlays![0]!;
  assert.equal(spell.resolvesOnTurn, cast.turn + 10);
  let state = cast;
  for (let turn = 0; turn < 9; turn++) state = nextTurn(state);
  assert.equal(state.heroes[0]!.hp, target.hp);
  const early = skipWait(state, spell.id);
  const full = nextTurn(state);
  assert.ok(early.heroes[0]!.hp < target.hp);
  assert.ok(full.heroes[0]!.hp < early.heroes[0]!.hp);
  assert.deepEqual(full.removedPile, ['spiritBomb']);
});

void test('Spirit Bomb matches the Cryobomb diamond, excluding cells beyond its edge', () => {
  const base = fight();
  const unit = base.heroes[0]!;
  const cells = [['front', 0], ['front', 1], ['back', 0], ['back', 2.5], ['horizon', 0], ['horizon', 1], ['horizon', 2]] as const;
  const heroes = cells.map(([row, col], index) => ({ ...unit, row, col, uid: index + 4 }));
  const ready: CombatState = { ...base, heroes, hand: ['spiritBomb'], energy: 20 };
  const cryo = tickFieldTriggers({ ...ready, fieldObjects: [{ uid: 20, slot: 1, kind: 'cryobomb', hitsRemaining: 1 }] });
  const cast = playCard(ready, 0, heroes[0]!.uid);
  const fired = skipWait(cast, cast.pendingWaitPlays![0]!.id);
  const hitUids = fired.heroes.filter(hero => hero.hp < unit.hp).map(hero => hero.uid);
  assert.deepEqual(hitUids, cryo.fieldExplosions!.at(-1)!.targets);
  assert.deepEqual(hitUids, [4, 5, 6, 8]);
  assert.ok(fired.heroes.every(hero => hero.statuses.frost === 0));
});

void test('Arcane Shell: Channel 3 grows its Guard 10 like damage (x1.25 per turn)', () => {
  assert.equal(getCard('riftSeed').name, 'Arcane Shell');
  assert.ok(getCard('riftSeed').keywords.includes('channel'));
  const cast = playCard({ ...fight(), hand: ['riftSeed' as const], energy: 1 }, 0, -1);
  assert.equal(cast.energy, 0);
  const landed = nextTurn(nextTurn(nextTurn(cast)));
  assert.equal(landed.player.guard, Math.round(10 * 1.25 ** 3));
});

void test('a Wait spell credits its damage to its history entry when it lands', () => {
  const drawn = drawCards({ ...fight(), energy: 10, drawPile: ['stormPiercer'] }, 1);
  const target = drawn.heroes[0]!;
  const cast = playCard(drawn, 0, target.uid);
  const castRecord = cast.playHistory?.find(entry => 'cardId' in entry);
  assert.ok(castRecord && 'cardId' in castRecord);
  assert.equal(castRecord.damage, undefined);
  const opened = nextTurn(cast);
  const landed = opened.playHistory?.find(entry => 'cardId' in entry);
  assert.ok(landed && 'cardId' in landed);
  assert.equal(landed.damage, opened.heroes[0]!.damageTaken - target.damageTaken);
});

void test('Overwhelming Power adds 1% Channel growth per rank and Herald of the Arcane adds 1 Channel turn', () => {
  const power = { branch: 2, tier: 1, slot: 0 };
  const herald = { branch: 2, tier: 3, slot: 0 };
  const base = fight();
  const target = base.heroes[0]!;
  const cast = (skillPicks: { branch: number; tier: number; slot: number }[]) => {
    const drawn = drawCards({ ...base, energy: 10, drawPile: ['soulLance'], player: { ...base.player, skillPicks } }, 1);
    return playCard(drawn, 0, target.uid).pendingWaitPlays![0]!;
  };
  const plain = cast([]);
  assert.equal(plain.resolvesOnTurn, base.turn + 2);
  assert.equal(channelPercentOf(plain, base.turn + 1), 25);
  const overwhelming = cast(Array.from({ length: 6 }, () => power));
  assert.equal(channelPercentOf(overwhelming, base.turn + 1), 30, '5 ranks cap the bonus at +5%');
  assert.equal(channelPercentOf(overwhelming, base.turn + 2), 69);
  assert.equal(cast([herald]).resolvesOnTurn, base.turn + 3);
});

void test("a channelled spell whose target died lands on the enemy nearest to where it stood", () => {
  const base = fight();
  const unit = base.heroes[0]!;
  const near = { ...unit, uid: unit.uid + 1, col: 3 };
  const doomed = { ...unit, uid: unit.uid + 2, col: 2 };
  const far = { ...unit, col: 0 };
  const ready = { ...base, energy: 10, heroes: [far, near, doomed] };
  const drawn = drawCards({ ...ready, drawPile: ['stormPiercer'] }, 1);
  const cast = playCard(drawn, 0, doomed.uid);
  // The aimed enemy falls before the spell lands.
  const fallen = { ...cast, heroes: cast.heroes.filter(hero => hero.uid !== doomed.uid), fallen: [...cast.fallen, { ...doomed, hp: 0 }] };
  const landed = nextTurn(fallen);
  const hurt = landed.heroes.filter(hero => hero.hp < hero.maxHp).map(hero => hero.uid);
  assert.deepEqual(hurt, [near.uid]);
});
