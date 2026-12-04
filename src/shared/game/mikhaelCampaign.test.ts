import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, endTurnSteps, plannedHeroMove, playCard, removeFallen, startCombat } from './combat.ts';
import { getHero, MIKHAEL_FINAL_JUDGMENT } from './heroes.ts';
import type { CardId } from './cards.ts';
import type { CombatState, HeroUnit } from './types.ts';

// HELPERS: Mikhael already in his spear phase, with or without Story (campaign) rules.
function phase2(campaignRules = true): CombatState {
  const state = startCombat({ campaignRules, hp: 2500, maxHp: 2500, deck: [], heroIds: ['archangelMikhael'], might: 1.3, seed: 1 });
  return removeFallen({ ...state, heroes: state.heroes.map(hero => ({ ...hero, hp: Math.floor(hero.maxHp / 2) })) });
}

function withHero(state: CombatState, transform: (unit: HeroUnit) => HeroUnit): CombatState {
  return { ...state, heroes: [transform(state.heroes[0]!), ...state.heroes.slice(1)] };
}

function play(state: CombatState, cardId: CardId, target = state.heroes[0]!.uid): CombatState {
  return playCard({ ...state, energy: 10, hand: [cardId], handImbues: [[]] }, 0, target);
}

// TESTS
void test('Story Mikhael keeps a 1,300 HP spear phase with no halo and his listed spear moves', () => {
  const story = phase2();
  const training = phase2(false);
  assert.equal(story.heroes[0]?.maxHp, 1300);
  assert.equal(story.heroes[0]?.taxiarch, undefined);
  assert.equal(training.heroes[0]?.maxHp, 2600);
  const spearMoves = getHero('archangelMikhael').secondPhase!.moves.map(move => move.name);
  assert.ok(spearMoves.includes(plannedHeroMove(story.heroes[0]!, story.heroes)!.move.name));
  // Magic and curses land at full strength, the same as outside Story.
  assert.ok(play(story, 'whisperHex').heroes[0]!.statuses.hex > 0);
  const magicHit = story.heroes[0]!.hp - play(story, 'arcaneBolt').heroes[0]!.hp;
  assert.equal(magicHit, training.heroes[0]!.hp - play(training, 'arcaneBolt').heroes[0]!.hp);
});

void test('Heaven’s Rapture still winds up and fires in the Story spear phase', () => {
  const state = withHero(phase2(), unit => ({ ...unit, hp: 160 }));
  assert.equal(plannedHeroMove(state.heroes[0]!, state.heroes)?.move.name, MIKHAEL_FINAL_JUDGMENT);
  const ready = endTurn(state);
  assert.equal(ready.heroes[0]?.raptureReady, true);
  const fired = endTurnSteps(ready);
  assert.ok(fired.some(step => step.judgmentBeat === 0));
  assert.equal(fired.at(-1)?.state.heroes[0]?.finalJudgmentCast, true);
});
