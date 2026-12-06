import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurnSteps, startCombat } from './combat.ts';
import { describeHeroIntent } from './describe.ts';
import { getHero } from './heroes.ts';

const battle = () => startCombat({
  hp: 200, maxHp: 200, deck: ['backhand'], heroIds: ['colossus'], seed: 19, might: 1,
});
const setupIndex = getHero('colossus').moves.findIndex(move => move.name === 'Sealbreaker');

void test('Kuromori knocks the player back before pinning, then charges from Backline one turn later', () => {
  const base = battle();
  const colossus = { ...base.heroes[0]!, row: 'front' as const, moveIndex: setupIndex };
  const intent = describeHeroIntent(colossus, [colossus], 0, base.player);
  assert.equal(intent.name, 'Sealbreaker');
  assert.ok(intent.intents.some(part => part.label.startsWith('Blunt Damage 6')));
  assert.equal(intent.intents.find(part => part.kind === 'knockBack')?.text, '2');
  assert.equal(intent.intents.find(part => part.kind === 'pin')?.text, '1');
  const steps = endTurnSteps({ ...base, heroes: [colossus] });
  assert.deepEqual(steps.filter(step => step.actorUid === colossus.uid).map(step => step.move?.name), ['Sealbreaker']);
  const setup = steps.at(-1)!.state;
  const ready = setup.heroes[0]!;
  assert.equal(setup.player.hp, 194);
  assert.equal(setup.player.statuses.pin, 1);
  assert.equal(setup.forcedMovement?.distance, 2);
  assert.equal(ready.row, 'horizon');
  assert.equal(describeHeroIntent(ready, [ready]).name, 'Shrine Charge');
  const charge = endTurnSteps(setup).filter(step => step.colossusChargeBeat);
  assert.deepEqual(charge.map(step => step.colossusChargeBeat), ['advance', 'impact']);
  assert.equal(charge[0]?.state.player.hp, setup.player.hp);
  assert.equal(charge[0]?.state.heroes[0]?.row, 'front');
  assert.equal(charge[1]?.state.player.hp, 170);
  assert.equal(charge[1]?.state.heroes[0]?.colossusChargeReady, undefined);
});

void test('Sealbreaker hits from Midline without advancing, but it cannot hit from Backline', () => {
  const base = battle();
  const midline = { ...base.heroes[0]!, row: 'back' as const, moveIndex: setupIndex };
  const intent = describeHeroIntent(midline, [midline], 0, base.player);
  assert.equal(intent.name, 'Sealbreaker');
  assert.ok(intent.intents.some(part => part.label === 'Blunt Damage 6\nReaches Frontline and Midline.'));
  assert.equal(intent.intents.find(part => part.kind === 'knockBack')?.text, '2');
  assert.equal(intent.intents.find(part => part.kind === 'pin')?.text, '1');

  const steps = endTurnSteps({ ...base, heroes: [midline] });
  assert.deepEqual(steps.filter(step => step.actorUid === midline.uid).map(step => step.move?.name), ['Sealbreaker']);
  const impact = steps.at(-1)!.state;
  assert.equal(impact.player.hp, 194);
  assert.equal(impact.player.statuses.pin, 1);
  assert.equal(impact.forcedMovement?.distance, 1); // Only one line remains behind the player.
  assert.equal(impact.heroes[0]!.row, 'horizon');
  assert.equal(describeHeroIntent(impact.heroes[0]!, impact.heroes).name, 'Shrine Charge');

  const far = { ...midline, row: 'horizon' as const };
  assert.notEqual(describeHeroIntent(far, [far]).name, 'Sealbreaker');
  assert.ok(!endTurnSteps({ ...base, heroes: [far] }).some(step => step.move?.name === 'Sealbreaker'));
  const normalMelee = { ...midline, moveIndex: 0 };
  assert.notEqual(describeHeroIntent(normalMelee, [normalMelee]).name, 'Stone Knuckle');
});

void test('Shrine Charge cannot be used unprepared, from Midline, or while pinned', () => {
  const base = battle();
  const actor = { ...base.heroes[0]!, moveIndex: setupIndex + 1 };
  for (const unit of [
    { ...actor, row: 'horizon' as const },
    { ...actor, row: 'back' as const, colossusChargeReady: true as const },
    { ...actor, row: 'horizon' as const, colossusChargeReady: true as const, statuses: { ...actor.statuses, pin: 1 } },
  ]) {
    assert.notEqual(describeHeroIntent(unit, [unit]).name, 'Shrine Charge');
    assert.ok(!endTurnSteps({ ...base, heroes: [unit] }).some(step => step.move?.name === 'Shrine Charge'));
  }
});

