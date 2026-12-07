import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, endTurnSteps, playCard, removeFallen, startCombat } from './combat.ts';
import { addStatus, protectedAmount, thawAfterPlayerAction } from './combatant.ts';
import { describeHeroMoveList } from './describe.ts';
import { tickRosterBurn } from './newRosterComboEffects.ts';
import type { CombatState, HeroUnit } from './types.ts';

const setup = (...heroIds: HeroUnit['heroId'][]) =>
  startCombat({ hp: 500, maxHp: 500, deck: ['backhand', 'penumbra'], heroIds, seed: 27, might: 1 });
const levels = (state: CombatState, statuses: Partial<CombatState['player']['statuses']>): CombatState =>
  ({ ...state, player: { ...state.player, statuses: { ...state.player.statuses, ...statuses } } });
const selected = (state: CombatState, index: number, row: HeroUnit['row'] = 'front'): CombatState =>
  ({ ...state, heroes: [{ ...state.heroes[0]!, row, moveIndex: index }] });
const damageForMove = (state: CombatState, name: string) => {
  const beat = endTurnSteps(state).find(step => step.move?.name === name && step.actorUid !== null);
  assert.ok(beat, name);
  return beat.state;
};

void test('Winter Holds while Ragna lives and thaws again on the next action without her', () => {
  const cold = levels(setup('ragnaFrostmantle'), { frost: 5 });
  assert.equal(thawAfterPlayerAction(cold, cold).player.statuses.frost, 5);
  const gone = { ...cold, heroes: [] };
  assert.equal(thawAfterPlayerAction(cold, gone).player.statuses.frost, 4);
});

void test('Final Toll shields, heals and cleanses survivors only, dispels the villain, and does not deal damage', () => {
  const state = setup('vesperThreeBells', 'squire');
  const [vesper, squire] = state.heroes as [HeroUnit, HeroUnit];
  const poisoned = addStatus({ ...squire, hp: squire.hp - 10 }, 'poison', 3);
  const player = addStatus(state.player, 'wrath', 2);
  const tolled = removeFallen({ ...state, player, heroes: [{ ...vesper, hp: 0 }, poisoned] });
  assert.deepEqual(tolled.heroes.map(unit => unit.heroId), ['squire']);
  assert.equal(tolled.fallen.at(-1)?.heroId, 'vesperThreeBells');
  assert.equal(tolled.heroes[0]?.hp, poisoned.hp + 6);
  assert.equal(tolled.heroes[0]?.guard, 6);
  assert.ok(tolled.heroes[0]!.statuses.protection);
  assert.equal(tolled.heroes[0]?.statuses.poison, 0);
  assert.equal(tolled.player.statuses.wrath, 0);
  assert.equal(tolled.player.hp, player.hp);
});

void test('Fixed Stars marks the setup line and halves Conjunction after the villain changes lines', () => {
  const aligned = endTurn(setup('orreryKeeperAldric'));
  assert.equal(aligned.heroes[0]?.rosterMarkedLine, 0);
  const same = damageForMove(aligned, 'Conjunction');
  const moved = damageForMove({ ...aligned, travelRows: -1 }, 'Conjunction');
  assert.equal(aligned.player.hp - moved.player.hp, Math.round((aligned.player.hp - same.player.hp) / 2));
});

void test('Heat Haze rolls once per turn, and Noon Charge works from both Frontline and Midline', () => {
  const base = selected(setup('sunCaptainAzhar'), 0);
  const misses = Array.from({ length: 48 }, (_, index) => {
    const current = { ...base, rng: index * 81263 + 19405, energy: 10, hand: ['backhand', 'backhand'] } satisfies CombatState;
    const uid = current.heroes[0]!.uid;
    const once = playCard(current, 0, uid);
    const again = playCard(once, 0, uid);
    assert.equal(once.heroes[0]?.rosterMirageTurn, base.turn);
    assert.equal(again.heroes[0]?.missedShots, once.heroes[0]?.missedShots);
    assert.ok(again.heroes[0]!.hp < once.heroes[0]!.hp);
    return once.heroes[0]!.hp === current.heroes[0]!.hp;
  });
  assert.ok(misses.some(Boolean));
  assert.ok(misses.some(miss => !miss));
  for (const row of ['front', 'back'] as const) {
    const kicked = damageForMove(selected(setup('sunCaptainAzhar'), 0, row), 'Noon Charge');
    assert.ok(kicked.player.hp < base.player.hp);
  }
});

void test('Totality adds both stacks as damage, takes both away, then applies the edge affliction', () => {
  const base = selected(setup('eclipseMarshalDaerys'), 0);
  const normal = damageForMove(base, 'Sun Edge');
  const boosted = damageForMove(levels({ ...base, playerBurnTickTurn: base.turn }, { burn: 3, frost: 4 }), 'Sun Edge');
  assert.equal(normal.player.hp - boosted.player.hp, 7);
  assert.equal(boosted.player.statuses.frost, 0);
  assert.equal(boosted.player.statuses.burn, normal.player.statuses.burn);
});

void test('Glacier Stone retains Frost and Knockback without a separate Frost 5 damage bonus', () => {
  const trebuchet = selected(setup('frostTrebuchet'), 0, 'back');
  const frosted = levels(trebuchet, { frost: 5 });
  const normal = damageForMove(trebuchet, 'Glacier Stone');
  const coldHit = damageForMove(frosted, 'Glacier Stone');
  const direct = (after: CombatState) => trebuchet.player.hp - after.player.hp - (after.player.frostShatterDamageTaken ?? 0);
  assert.equal(direct(normal), 10);
  assert.equal(direct(coldHit), protectedAmount(frosted.player, 10));
  assert.equal(normal.travelRows, -1);
  assert.ok((normal.player.frostShatterDamageTaken ?? 0) > 0, 'Frost still shatters when knockback lands');
  const tooltip = describeHeroMoveList('frostTrebuchet').find(move => move.name === 'Glacier Stone');
  assert.ok(tooltip);
  assert.equal(tooltip.intents.some(intent => intent.label.includes('Shatter:')), false);
  assert.ok(tooltip.intents.some(intent => intent.kind === 'frost' && intent.text === '4'));
  assert.ok(tooltip.intents.some(intent => intent.kind === 'knockBack' && intent.text === '1'));
});

void test('Thornpod heals before its turn', () => {
  const roots = selected(setup('thornpodBombard'), 1, 'back');
  const hurt = { ...roots, heroes: [{ ...roots.heroes[0]!, hp: 17 }] };
  assert.equal(endTurn(hurt).heroes[0]?.hp, 20);
});

void test('Hymn Blast hits through existing Cloak, and Solar Lance prevents new Cloak only on the next turn', () => {
  const hymn = selected(setup('hymnEngine'), 0, 'back');
  const hidden = { ...levels(hymn, { cloak: 2 }), player: { ...levels(hymn, { cloak: 2 }).player, cloakUntilAction: true as const } };
  assert.ok(damageForMove(hidden, 'Hymn Blast').player.hp < hymn.player.hp);
  const mirror = selected(setup('sunMirror'), 1, 'back');
  const hit = endTurn(mirror);
  assert.equal(hit.rosterGlareTurn, hit.turn);
  const before: CombatState = { ...hit, hand: ['penumbra'], energy: 5 };
  assert.equal(playCard(before, 0, -1).player.statuses.cloak, 0);
  assert.ok(playCard({ ...before, turn: before.turn + 1 }, 0, -1).player.statuses.cloak > 0);
});

void test('Scorched Ground preserves only Siphon stacks for one tick without blocking its damage', () => {
  const one = selected(setup('dragonfireSiphon'), 0, 'back');
  const hit = damageForMove(one, 'Dragonbreath');
  assert.ok(hit.rosterSiphonBurn);
  const next = endTurn(one);
  assert.equal(next.rosterSiphonBurn, undefined);
  assert.ok(next.player.statuses.burn > 0);
  const mixed = levels(one, { burn: 8 }).player;
  assert.equal(tickRosterBurn(mixed, 2).statuses.burn, 5);
  assert.equal(tickRosterBurn(mixed, 2).hp, tickRosterBurn(mixed).hp);
});
