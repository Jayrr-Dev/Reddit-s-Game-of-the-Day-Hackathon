import assert from 'node:assert/strict';
import test from 'node:test';
import { activeRows, heavyOf } from './battlefield.ts';
import { combatOutcome, endTurn, endTurnSteps, plannedHeroMove, playCard, removeFallen, startCombat } from './combat.ts';
import { ARTUS_LEO_WARDS_CONQUEST_VERSION, ARTUS_LEO_WARDS_ENDLESS_VERSION, hasArtusLeoWards, hasArtusEarlyLeo, ARTUS_EARLY_LEO_CONQUEST_VERSION, ARTUS_EARLY_LEO_ENDLESS_VERSION, hasArtusMidline, ARTUS_MIDLINE_CONQUEST_VERSION, ARTUS_MIDLINE_ENDLESS_VERSION, ARTUS_CALL_PRIEST, ARTUS_SUPPORT_CONQUEST_VERSION, artusRecoveryHeal, tyrellOf } from './artusSupport.ts';
import { getHero, heroTierOf } from './heroes.ts';
import { unitTypeLine } from './unitNicknames.ts';
import { describeHeroIntent } from './describe.ts';
import { buildAreaBattles, conquestStops, isConquestVersion } from './conquestAreas.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { createSandboxWith } from './sandbox.ts';
import type { CombatState, HeroUnit } from './types.ts';
import { TYRELL_ID } from './tyrell.ts';

const fight = (artusEarlyLeo = true) => startCombat({ heroIds: ['holyKing'], hp: 4000, maxHp: 4000, deck: ['backhand'], seed: 71, might: 1, formation: 'home', artusSupport: true, artusMidline: true, artusEarlyLeo });
const artus = (s: CombatState) => s.heroes.find(h => h.heroId === 'holyKing')!;
const leo = (s: CombatState) => s.heroes.find(h => h.artusPriest)!;
const change = (s: CombatState, uid: number, fn: (h: HeroUnit) => HeroUnit): CombatState => ({ ...s, heroes: s.heroes.map(h => h.uid === uid ? fn(h) : h) });
const moveName = (s: CombatState, actor = artus(s)) => plannedHeroMove(actor, s.heroes, s.fieldObjects, s)?.move.name;
const startSolo = () => {
  const opened = endTurn(fight());
  const tyrell = tyrellOf(artus(opened), opened.heroes)!;
  return removeFallen(change(opened, tyrell.uid, h => ({ ...h, hp: 0 })));
};
test('Leo casts visible, capped Reflect and Thorns on Arturus, never on himself', () => {
  let state = endTurn(startSolo());
  state = change(state, artus(state).uid, hero => ({ ...hero, hp: Math.floor(hero.maxHp / 3) }));
  state = endTurn(state);
  const old = change(state, leo(state).uid, priest => ({ ...priest, moveIndex: 2 }));
  assert.equal(moveName(old, leo(old)), 'Absolution');
  state = change(state, artus(state).uid, king => ({ ...king, artusLeoWards: true }));
  for (const [index, name, kind, stacks] of [
    [2, 'Mirror Benediction', 'reflect', 1], [3, 'Crown of Briars', 'thorns', 3],
    [2, 'Mirror Benediction', 'reflect', 1], [3, 'Crown of Briars', 'thorns', 3],
  ] as const) {
    state = change(state, leo(state).uid, priest => ({ ...priest, moveIndex: index }));
    const intent = describeHeroIntent(leo(state), state.heroes, 0, state.player, state.fieldObjects, state);
    assert.equal(intent.moves[0]?.name, name);
    assert.equal(intent.moves[0]?.intents[0]?.kind, kind);
    const cast = endTurnSteps(state).find(beat => beat.move?.name === name)!;
    assert.equal(cast.attackType, null);
    assert.equal(artus(cast.state).statuses[kind], stacks);
    assert.equal(leo(cast.state).statuses[kind], 0);
    state = cast.state;
  }
  state = change(state, artus(state).uid, king => ({ ...king, row: 'front', hp: 75, guard: 0,
    statuses: { ...king.statuses, armor: 0, invincible: 0, parry: 0 } }));
  const armed = { ...state, travelRows: 0, hand: ['flurry' as const], energy: 3 };
  const hit = playCard(armed, 0, artus(armed).uid);
  assert.equal(artus(hit).statuses.reflect, 0);
  assert.equal(artus(hit).statuses.thorns, 3);
  assert.equal(armed.player.hp - hit.player.hp, Math.round((artus(armed).hp - artus(hit).hp) * .5) + 9);
});

test('Leo wards do not change older saves or an already-issued ranked day', () => {
  const version = ARTUS_LEO_WARDS_CONQUEST_VERSION;
  assert.equal(hasArtusLeoWards({ dailyKey: '2026-12-09', conquestVersion: version - 1 }), false);
  assert.equal(hasArtusLeoWards({ dailyKey: '2026-12-08', conquestVersion: version, rankedDaily: true }), false);
  assert.equal(hasArtusLeoWards({ dailyKey: '2026-12-09', conquestVersion: version, rankedDaily: true }), true);
  assert.ok(isConquestVersion(ARTUS_EARLY_LEO_CONQUEST_VERSION) && isConquestVersion(version));
  assert.ok(isEndlessBattleVersion(ARTUS_EARLY_LEO_ENDLESS_VERSION) && isEndlessBattleVersion(ARTUS_LEO_WARDS_ENDLESS_VERSION));
  assert.equal(createSandboxWith(7, ['holyKing'], true).heroes[0]?.artusLeoWards, true);
});

test('Artus begins at 80% of old HP in Midline and summons Heavy 1 Tyrell once on the Frontline', () => {
  const current = fight();
  const old = startCombat({ heroIds: ['holyKing'], hp: 4000, maxHp: 4000, deck: ['backhand'], seed: 71, might: 1, formation: 'home' });
  assert.equal(artus(current).maxHp, Math.round(artus(old).maxHp * .8));
  assert.equal(artus(current).row, 'back');
  assert.equal(heavyOf(artus(current)), 2);
  assert.match(moveName(current)!, /Call the King's Hand/);
  const steps = endTurnSteps(current);
  const cast = steps.find(beat => beat.actorUid === artus(current).uid)!;
  assert.equal(cast.attackType, null);
  assert.equal(cast.state.player.hp, current.player.hp);
  const open = steps.at(-1)!.state;
  const hand = tyrellOf(artus(open), open.heroes)!;
  assert.equal(hand.heroId, TYRELL_ID);
  assert.equal(hand.row, 'front');
  assert.equal(heavyOf(hand), 1);
  assert.deepEqual(artus(open).summonedOnceIds, [TYRELL_ID]);
});
test('support actions only defend and issue named orders; Rally stacks permanent Might on Tyrell alone', () => {
  let state = endTurn(fight());
  const kingUid = artus(state).uid;
  const tyrell = tyrellOf(artus(state), state.heroes)!;
  assert.match(describeHeroIntent(artus(state), state.heroes).intents.at(-1)!.label, /Might 1 for Tyrell/);
  const rally: number[] = [];
  for (let turn = 0; turn < 7; turn++) {
    const beats = endTurnSteps(state);
    for (const beat of beats.filter(x => x.actorUid === kingUid)) assert.equal(beat.attackType, null);
    state = beats.at(-1)!.state;
    assert.equal(artus(state).row, 'back');
    assert.ok(artus(state).guard > 0 && artus(state).statuses.brace > 0);
    assert.equal(artus(state).statuses.might, 0);
    const next = state.heroes.find(h => h.uid === tyrell.uid)!;
    rally.push(next.statuses.might);
  }
  assert.deepEqual(rally, [1, 1, 3, 3, 3, 3, 6]);
});
test('Royal Recovery heals 5% on cast and four times after, without another action', () => {
  let state = endTurn(fight());
  const aboveHalf = Math.floor(artus(state).maxHp / 2) + 1;
  state = change(state, artus(state).uid, hero => ({ ...hero, hp: aboveHalf, moveIndex: 3 }));
  const heal = artusRecoveryHeal(artus(state));
  assert.equal(moveName(state), 'Royal Recovery');
  for (let turn = 1; turn <= 5; turn++) {
    state = endTurn(state);
    assert.equal(artus(state).hp, aboveHalf + heal * turn);
    assert.equal(artus(state).artusRecovery, turn < 5 ? 5 - turn : undefined);
  }
});
test('after Tyrell falls Artus uses Rage Charge once, then attacks, and takes his lane back after displacement', () => {
  const state = startSolo();
  assert.equal(moveName(state), 'Rage Charge');
  const fury = endTurn(state);
  assert.equal(artus(fury).row, 'front');
  assert.equal(artus(fury).statuses.armor, 5);
  assert.equal(artus(fury).statuses.might, 3);
  assert.ok(artus(fury).statuses.brace > 0 && artus(fury).guard > 0);
  assert.equal(moveName(fury), 'Crownfall');
  assert.ok(endTurnSteps(fury).some(beat => beat.attackType === 'melee'));
  const back = change(fury, artus(fury).uid, hero => ({ ...hero, row: 'back' }));
  assert.equal(moveName(back), 'Royal Advance');
  const moved = endTurn(back);
  assert.equal(artus(moved).row, 'front');
  assert.equal(artus(moved).statuses.might, 3);
});
test('Artus calls Leo once: fragile Backline healer, never attacks, retreats without kill credit', () => {
  let state = endTurn(startSolo());
  state = change(state, artus(state).uid, hero => ({ ...hero, hp: Math.floor(hero.maxHp / 4) }));
  assert.equal(moveName(state), ARTUS_CALL_PRIEST.name);
  assert.match(describeHeroIntent(artus(state), state.heroes).intents[0]!.label, /High Priest Leo/);
  state = endTurn(state);
  assert.equal(leo(state).heroId, 'priest');
  assert.equal(leo(state).nickname, 'High Priest Leo');
  assert.equal(leo(state).row, activeRows().at(-1));
  assert.ok(leo(state).maxHp < artus(state).maxHp / 2);
  const before = artus(state).hp;
  assert.equal(moveName(state, leo(state)), 'Royal Benediction');
  const steps = endTurnSteps(state);
  assert.ok(steps.every(beat => beat.actorUid !== leo(state).uid || beat.attackType === null));
  state = steps.at(-1)!.state;
  assert.ok(artus(state).hp > before);
  state = endTurn(state);
  assert.equal(leo(state).statuses.invincible, 3);
  const lastLayer = change(state, leo(state).uid, unit => ({ ...unit, statuses: { ...unit.statuses, invincible: 1 } }));
  assert.equal(moveName(lastLayer, leo(lastLayer)), 'Godly Barrier');
  const doubled = describeHeroIntent(leo(lastLayer), lastLayer.heroes, 0, lastLayer.player, lastLayer.fieldObjects, { ...lastLayer, turn: 3 });
  assert.deepEqual(doubled.moves.map(move => move.name), ['Godly Barrier', 'Absolution']);
  const spent = endTurnSteps(lastLayer).find(beat => beat.move?.name === 'Godly Barrier')!;
  assert.equal(leo(spent.state).statuses.invincible, 3);
  assert.equal(leo(spent.state).moveIndex, leo(lastLayer).moveIndex);
  assert.equal(moveName(spent.state, leo(spent.state)), 'Absolution');
  const dead = removeFallen(change(state, artus(state).uid, h => ({ ...h, hp: 0 })));
  assert.equal(combatOutcome(dead), 'won');
  assert.equal(dead.slain, state.slain + 1);
  assert.ok(!dead.fallen.some(h => h.artusPriest));
});
test('new Story layout and Training see the solo King opening, old runs keep the royal escort', () => {
  const day = '2026-12-09', stop = 4;
  assert.ok(isConquestVersion(ARTUS_SUPPORT_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(56) && isEndlessBattleVersion(57));
  for (const version of [194, ARTUS_SUPPORT_CONQUEST_VERSION] as const) {
    const location = conquestStops(day, stop, 0, version).find(x => x.site?.cityBoss === 'holyKing')!;
    const battle = buildAreaBattles(location.site!, day, stop, location.optionIndex ?? 1, version).find(x => x.finish === 'location-boss')!;
    assert.deepEqual(battle.waves.at(-1)?.heroIds, version === 194 ? ['holyKing','archer','priest'] : ['holyKing']);
  }
  assert.equal(artus(createSandboxWith(5, ['holyKing'], true)).artusSupport, true);
});

test('Artus telegraphs and executes a one-row back step and a separate return charge', () => {
  let state = endTurn(startSolo());
  for (let step = 0; step < 12 && moveName(state) !== 'Royal Back Step'; step++) state = endTurn(state);
  assert.equal(moveName(state), 'Royal Back Step');
  state = endTurn(state);
  assert.equal(artus(state).row, 'back');
  assert.equal(moveName(state), 'Royal Charge');
  assert.equal(artus(endTurn(state)).row, 'front');
});

test("Leo's landed Pin queues one two-turn King's Execution, even after Pin expires", () => {
  let state = endTurn(startSolo());
  state = change(state, artus(state).uid, hero => ({ ...hero, hp: Math.floor(hero.maxHp / 4) }));
  state = endTurn(state);
  state = change(state, leo(state).uid, hero => ({ ...hero, moveIndex: 5 }));
  const binding = endTurnSteps(state).find(beat => beat.move?.name === 'Sanctified Bind')!;
  const intent = describeHeroIntent(leo(state), state.heroes, 0, state.player, state.fieldObjects, state);
  assert.equal(intent.name, 'Sanctified Bind');
  assert.equal(intent.intents[0]?.text, '2');
  assert.equal(binding.state.player.statuses.pin, 2);
  assert.equal(leo(binding.state).artusPinTurn, state.turn);
  state = endTurn(state);
  assert.equal(moveName(state), 'Execution Windup');
  assert.equal(describeHeroIntent(artus(state), state.heroes, 0, state.player, state.fieldObjects, state).name, 'Execution Windup');
  const midline = change(state, artus(state).uid, hero => ({ ...hero, row: 'back' }));
  assert.equal(moveName(midline), 'Execution Windup');
  const pinnedKing = change(midline, artus(midline).uid, hero => ({ ...hero, statuses: { ...hero.statuses, pin: 1 } }));
  assert.notEqual(moveName(pinnedKing), 'Execution Windup');
  const armed = endTurn(midline);
  assert.equal(artus(armed).row, 'front');
  assert.equal(artus(armed).artusExecutionReady, true);
  const clear = { ...armed, player: { ...armed.player, guard: 0, statuses: { ...armed.player.statuses, pin: 0, invincible: 0, parry: 0 } } };
  assert.equal(moveName(clear), "King's Execution");
  const hit = endTurnSteps(clear).find(beat => beat.move?.name === "King's Execution")!;
  assert.equal(clear.player.hp - hit.state.player.hp, Math.round((artus(clear).maxHp - artus(clear).hp) / 2));
  const miss = endTurnSteps({ ...clear, travelRows: -1 }).find(beat => beat.move?.name === "King's Execution")!;
  assert.equal(miss.attackType, null);
  assert.equal(miss.state.player.hp, clear.player.hp);
  assert.equal(artus(miss.state).artusExecutionReady, false);
  const pinnedAgain = { ...hit.state, player: { ...hit.state.player, statuses: { ...hit.state.player.statuses, pin: 1 } } };
  assert.notEqual(moveName(pinnedAgain), 'Execution Windup');
});

test('the Midline is a stable support home, not immunity to being displaced or pinned', () => {
  const opened = endTurn(fight());
  const shifted = change(opened, artus(opened).uid, unit => ({ ...unit, row: 'horizon' }));
  const pinned = change(shifted, artus(shifted).uid, unit => ({ ...unit, statuses: { ...unit.statuses, pin: 2 } }));
  assert.equal(artus(endTurn(pinned)).row, 'horizon');
  assert.equal(artus(endTurn(shifted)).row, 'back');
  assert.equal(artus(createSandboxWith(5, ['holyKing'], true)).row, 'back');
  const prior = startCombat({ heroIds: ['holyKing'], hp: 1000, maxHp: 1000, deck: ['backhand'], seed: 71, might: 1, formation: 'home', artusSupport: true });
  assert.equal(artus(prior).row, 'horizon');
  assert.ok(isConquestVersion(196) && isConquestVersion(ARTUS_MIDLINE_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(58) && isEndlessBattleVersion(ARTUS_MIDLINE_ENDLESS_VERSION));
  assert.equal(hasArtusMidline({ dailyKey: '2026-12-09', conquestVersion: 196 }), false);
  assert.equal(hasArtusMidline({ dailyKey: '2026-12-08', conquestVersion: 197, rankedDaily: true }), false);
  assert.equal(hasArtusMidline({ dailyKey: '2026-12-09', conquestVersion: 197, rankedDaily: true }), true);
});

test('at half HP, new Artus calls Leo once without waiting for Tyrell to fall', () => {
  const initial = fight();
  const half = (s: CombatState, above = 0) => change(s, artus(s).uid, unit => ({ ...unit, hp: Math.floor(unit.maxHp / 2) + above }));
  assert.equal(moveName(half(initial)), "Call the King's Hand");
  const opened = endTurn(initial);
  assert.notEqual(moveName(half(opened, 1)), ARTUS_CALL_PRIEST.name);
  assert.equal(moveName(half(opened)), ARTUS_CALL_PRIEST.name);
  const reinforced = endTurn(half(opened));
  assert.ok(tyrellOf(artus(reinforced), reinforced.heroes)?.hp);
  assert.equal(artus(reinforced).row, 'back');
  assert.equal(leo(reinforced).row, 'horizon');
  assert.equal(heroTierOf(leo(reinforced)), 'officer');
  assert.equal(unitTypeLine(leo(reinforced)), 'Officer');
  assert.equal(heroTierOf({ heroId: 'priest' }), getHero('priest').tier);
  assert.equal(unitTypeLine({ heroId: 'priest' }), 'Priest');
  const withoutLeo = removeFallen(change(reinforced, leo(reinforced).uid, unit => ({ ...unit, hp: 0 })));
  assert.notEqual(moveName(half(withoutLeo)), ARTUS_CALL_PRIEST.name);
  const withoutTyrell = removeFallen(change(reinforced, tyrellOf(artus(reinforced), reinforced.heroes)!.uid, unit => ({ ...unit, hp: 0 })));
  assert.equal(moveName(withoutTyrell), 'Rage Charge');
  const old = half(endTurn(fight(false)));
  assert.notEqual(moveName(old), ARTUS_CALL_PRIEST.name);
  const oldSolo = endTurn(removeFallen(change(old, tyrellOf(artus(old), old.heroes)!.uid, unit => ({ ...unit, hp: 0 }))));
  assert.notEqual(moveName(oldSolo), ARTUS_CALL_PRIEST.name);
  const oldQuarter = change(oldSolo, artus(oldSolo).uid, unit => ({ ...unit, hp: Math.floor(unit.maxHp / 4) }));
  assert.equal(moveName(oldQuarter), ARTUS_CALL_PRIEST.name);
  const oldReinforced = endTurn(oldQuarter);
  const oldSanctuary = change(oldReinforced, leo(oldReinforced).uid, unit => ({ ...unit, moveIndex: 1 }));
  assert.equal(moveName(oldSanctuary, leo(oldSanctuary)), 'Sanctuary');
  const oldShielded = endTurn(oldSanctuary);
  assert.equal(artus(oldShielded).statuses.invincible, 1);
  assert.equal(leo(oldShielded).statuses.invincible, 2);
  const oldBinding = change(oldReinforced, leo(oldReinforced).uid, unit => ({ ...unit, moveIndex: 5 }));
  const oldIntent = describeHeroIntent(leo(oldBinding), oldBinding.heroes, 0, oldBinding.player, oldBinding.fieldObjects, oldBinding);
  assert.equal(oldIntent.intents[0]?.text, '1');
  assert.equal(endTurnSteps(oldBinding).find(beat => beat.move?.name === 'Sanctified Bind')?.state.player.statuses.pin, 1);
  assert.ok(isConquestVersion(197) && isConquestVersion(ARTUS_EARLY_LEO_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(59) && isEndlessBattleVersion(ARTUS_EARLY_LEO_ENDLESS_VERSION));
  assert.equal(hasArtusEarlyLeo({ dailyKey: '2026-12-09', conquestVersion: 197 }), false);
  assert.equal(hasArtusEarlyLeo({ dailyKey: '2026-12-08', conquestVersion: 198, rankedDaily: true }), false);
  assert.equal(hasArtusEarlyLeo({ dailyKey: '2026-12-09', conquestVersion: 198, rankedDaily: true }), true);
});

test('player Pin lands on regular enemies and King Artus despite his Heavy 2', () => {
  for (const heroId of ['squire', 'holyKing'] as const) {
    const state = startCombat({ heroIds: [heroId], hp: 4000, maxHp: 4000, deck: ['groundedBolt'], seed: 71,
      might: 1, formation: 'home', artusSupport: true, artusMidline: true });
    const hero = state.heroes[0]!;
    if (heroId === 'holyKing') assert.equal(heavyOf(hero), 2);
    const spent = playCard({ ...state, hand: ['groundedBolt'], energy: 5 }, 0, hero.uid);
    assert.equal(spent.heroes.find(enemy => enemy.uid === hero.uid)?.statuses.pin, 1, heroId);
  }
});
