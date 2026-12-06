import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunProfile } from '../types/api.ts';
import { combatantBonuses } from './combatant.ts';
import { getCard } from './cards.ts';
import { cardHitOn, startCombat, targetsFor } from './combat.ts';
import { ENDLESS_BATTLE_VERSION, createEndless } from './endless.ts';
import { move } from './movement.ts';
import { legacyReplayFixtures } from './legacyReplay.fixtures.ts';
import { replayForScoreAndUnlocks } from './replayForScore.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { restoreLoggedRun } from './runSave.ts';

function frame(run: RunState) {
  assert.equal(run.phase.kind, 'combat');
  const c = run.phase.combat;
  return {
    stop: run.stop, wave: run.area?.wave, level: run.character.level, turn: c.turn,
    hp: c.player.hp, guard: c.player.guard, energy: c.energy, hand: c.hand, drawPile: c.drawPile, rng: c.rng,
    heroes: c.heroes.map(h => [h.heroId, h.row, h.hp, h.guard]),
  };
}

for (const { day, record, expected } of legacyReplayFixtures) {
  const profile: RunProfile = record.profile;
  void test('restores and verifies an issued c4c439b log: ' + profile.id, () => {
    const key = 'villain-arc:run:' + day;
    const raw = JSON.stringify(record);
    const restored = restoreLoggedRun(day, {
      length: 1,
      key: i => i === 0 ? key : null,
      getItem: k => k === key ? raw : null,
      setItem: () => assert.fail('Read-only restore wrote the old log'),
    });
    assert.equal(restored.profile?.conquestVersion, profile.conquestVersion);
    assert.equal(restored.actions.length, record.actions.length);
    assert.deepEqual(frame(restored.run), expected);
    const replay = replayForScoreAndUnlocks(day, record.actions, profile.wins, profile.shopRings,
      profile.pandoraEffect, profile.cardRules, profile.carriedCards ?? profile.carriedCard,
      false, profile.conquestVersion, profile.xpStartWins, false, profile.bonusXp);
    assert.deepEqual(frame(replay.state), expected);
  });
}

void test('a V4 Story encounter keeps its issued skill rules', () => {
  const initial = createRun('legacy-rules-check', undefined, 0, 0, [], undefined, 1, undefined, false, 4);
  const next = runReducer(initial, { type: 'chooseStop', option: 0 });
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.phase.combat.campaignRules, true);
  assert.equal(next.phase.combat.player.legacyCombatSkills, undefined);
  assert.equal(next.phase.combat.player.legacyArcaneFocus, true);
  const current = runReducer({ ...initial, spoilsFive: true }, { type: 'chooseStop', option: 0 });
  assert.equal(current.phase.kind, 'combat');
  assert.equal(current.phase.combat.player.legacyArcaneFocus, undefined);
});



void test('older ranked and current Daily modes select their own combat rules', () => {
  const old = runReducer(createRun('legacy-ranked-rules'), {type:'chooseStop', option:0});
  assert.equal(old.phase.kind, 'combat');
  assert.equal(old.phase.combat.player.legacyCombatSkills, true);
  const daily = createEndless('new-daily-rules', undefined, ENDLESS_BATTLE_VERSION);
  assert.equal(daily.phase.kind, 'combat');
  assert.equal(daily.phase.combat.player.legacyCombatSkills, undefined);
  assert.equal(daily.phase.combat.player.legacyEnergyAccuracy, undefined);
  assert.equal(combatantBonuses(daily.phase.combat.player).maxEnergy, 5);
  const earlierDaily = createEndless('new-daily-rules', undefined, 3);
  assert.equal(earlierDaily.phase.kind, 'combat');
  assert.equal(earlierDaily.phase.combat.player.legacyEnergyAccuracy, true);
  assert.equal(combatantBonuses(earlierDaily.phase.combat.player).maxEnergy, 10);
});

void test('legacy Shield Rush and Lunge keep the original guard, reach and damage', () => {
  const shield = {branch:0,tier:2,slot:0};
  const lunge = {branch:1,tier:3,slot:1};
  const c = startCombat({hp:400,maxHp:400,skillPicks:[shield,lunge],deck:[],heroIds:['archer'],
    formation:'furthest',might:1,seed:7,legacyCombatSkills:true});
  assert.equal(move(c,'charge').player.guard,1);
  const back = {...c.heroes[0]!,row:'back' as const};
  const horizon = {...back,row:'horizon' as const};
  assert.deepEqual(targetsFor({...c,heroes:[back]},'backhand').map(h=>h.uid),[back.uid]);
  assert.deepEqual(targetsFor({...c,heroes:[horizon]},'backhand'),[]);
  assert.equal(cardHitOn(back,100,getCard('backhand'),[lunge],true),100);
});
