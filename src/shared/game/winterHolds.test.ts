import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passivesOf, startCombat } from './combat.ts';
import { thawAfterPlayerAction } from './combatant.ts';
import { describeHeroMoveList, PASSIVE_INFO } from './describe.ts';

void test('Winter Holds is a separate Chief buff, not a line in Rime Cleave', () => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['ragnaFrostmantle', 'squire'], seed: 27, might: 1 });
  const [chief, squire] = state.heroes;
  assert.ok(chief && squire);
  const iceChief = state.heroes.find(unit => unit.heroId === 'ragnaFrostmantle')!;
  const other = state.heroes.find(unit => unit.heroId === 'squire')!;
  assert.ok(passivesOf(iceChief).includes('winterHolds'));
  assert.ok(!passivesOf(other).includes('winterHolds'));
  assert.equal(PASSIVE_INFO.winterHolds.label, 'Winter Holds');
  assert.match(PASSIVE_INFO.winterHolds.description, /does not thaw/i);

  const attacks = describeHeroMoveList('ragnaFrostmantle');
  assert.ok(attacks.every(move => move.intents.every(line => !line.label.includes('Winter Holds'))));
  const rime = attacks.find(move => move.name === 'Rime Cleave');
  assert.ok(rime?.intents.some(line => line.kind === 'frost' && line.label === 'Frost 3 on every hit'));

  const frosted = { ...state, player: { ...state.player, statuses: { ...state.player.statuses, frost: 5 } } };
  assert.equal(thawAfterPlayerAction(frosted, frosted).player.statuses.frost, 5);
  assert.equal(thawAfterPlayerAction(frosted, { ...frosted, heroes: [other] }).player.statuses.frost, 4);
});
