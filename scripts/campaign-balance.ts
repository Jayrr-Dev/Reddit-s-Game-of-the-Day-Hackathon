/** Seeded single-boss balance check; the greedy pilot is not a real campaign clear rate. */
import { COST_CURVE_CONFIG } from '../src/shared/balance/costCurveConfig.ts';
import { playerPower } from '../src/shared/balance/playerPower.ts';
import { PLAY_STYLES, type PlayStyleId } from '../src/shared/balance/playerStyles.ts';
import { ALL_CARD_IDS, CAMPAIGN_CARD_REGIONS, getCard, isCardInPlay, type CardId } from '../src/shared/game/cards.ts';
import { canPlayCard, combatOutcome, endTurn, playCard, positionForCard, startCombat, targetsFor } from '../src/shared/game/combat.ts';
import { regionBalanceOf } from '../src/shared/game/regionBalance.ts';
import { ARCHANGEL_BOSSES, GRANDANGEL_BOSSES } from '../src/shared/game/conquestAreas.ts';
import { createCharacter } from '../src/shared/game/character.ts';
import { canMove, move } from '../src/shared/game/movement.ts';
import { buySkill, skillCap, type SkillPick } from '../src/shared/game/skills.ts';
import { starterDeck, type StarterName } from '../src/shared/game/starters.ts';
import type { CombatState } from '../src/shared/game/types.ts';

const STARTER: Partial<Record<PlayStyleId, StarterName>> = { archer: 'Archer', melee: 'Warrior', mage: 'Mage', curses: 'Hexer' };
const bosses = [...GRANDANGEL_BOSSES, ...ARCHANGEL_BOSSES];
const rankedPath = (branch: number, slot: number): SkillPick[] => ([{ branch, tier: 0, slot: 0 },
  ...[1, 2, 3].flatMap(tier => Array.from({ length: skillCap(tier) }, () => ({ branch, tier, slot }))),
]);
const skillPicksFor = (style: PlayStyleId, level: number) => {
  if (level < 29) return [];
  const paths = style === 'archer' ? [rankedPath(2, 1), rankedPath(0, 1)] :
    style === 'melee' ? [rankedPath(1, 1), rankedPath(0, 0)] :
    style === 'mage' ? [rankedPath(2, 0), rankedPath(0, 1)] : [rankedPath(4, 0)];
  return [...paths.flat(), ...rankedPath(4, 1), ...rankedPath(3, 0)].reduce(buySkill,
    { ...createCharacter(), level }).skillPicks ?? [];
};
const hpOf = (state: CombatState) => state.heroes.reduce((hp, hero) => hp + hero.hp, 0);
const enemyGuard = (state: CombatState) => state.heroes.reduce((guard, hero) => guard + hero.guard, 0);

const assessment = (before: CombatState, after: CombatState) => {
  if (combatOutcome(after) === 'won') return 1e6;
  const nextFoes = after.heroes.length;
  const affliction = after.heroes.reduce((score, hero) => {
    const old = before.heroes.find(foe => foe.uid === hero.uid);
    return score + (hero.statuses.hex - (old?.statuses.hex ?? 0)) * .95 +
      (hero.statuses.burn - (old?.statuses.burn ?? 0)) * .4 +
      (hero.statuses.bleed - (old?.statuses.bleed ?? 0)) * .18;
  }, 0);
  const bossWard = before.heroes.reduce((sum, hero) => sum + hero.statuses.protection, 0) -
    after.heroes.reduce((sum, hero) => sum + hero.statuses.protection, 0);
  const ownWard = after.player.statuses.protection - before.player.statuses.protection;
  const priorHalo = before.heroes.find(hero => hero.taxiarch)?.taxiarch;
  const nextHalo = after.heroes.find(hero => hero.taxiarch)?.taxiarch;
  const tactics = (priorHalo?.rings ?? 0) - (nextHalo?.rings ?? 0);
  const deflect = before.heroes.some(hero => hero.taxiarchStar) && !after.heroes.some(hero => hero.taxiarchStar);
  return tactics * 38 + Number(deflect) * 42 + bossWard * 8 + ownWard * 6 + (hpOf(before) - hpOf(after)) + (before.heroes.length - nextFoes) * 11 +
    (enemyGuard(before) - enemyGuard(after)) * .48 + (after.player.hp - before.player.hp) * 1.4 +
    Math.min(36, after.player.guard - before.player.guard) * .54 + affliction +
    (after.energy - before.energy) * 2 + (after.hand.length - before.hand.length) * .42;
};

/** Evaluate an action rather than hand-pick seeds; possible outcomes are correlated with the current seed. */
function choose(state: CombatState): CombatState {
  let best = state;
  let value = 0;
  for (let hand = 0; hand < state.hand.length; hand++) {
    if (!canPlayCard(state, hand)) continue;
    const id = state.hand[hand]!;
    const position = positionForCard(state, id, hand);
    const targets = targetsFor(position, id);
    for (const target of targets.length ? targets : [{ uid: 0 }]) {
      const next = playCard(state, hand, target.uid);
      if (next === state) continue;
      const weight = assessment(state, next);
      if (weight > value) { value = weight; best = next; }
    }
  }
  return best;
}

const fights = Math.max(1, Math.min(100, Math.round(Number(process.argv.find(arg => arg.startsWith('--fights='))?.split('=')[1] ?? 8) || 8)));
const selected = process.argv.find(arg => arg.startsWith('--region='))?.split('=')[1];
const mightOverride = Number(process.argv.find(arg => arg.startsWith('--might='))?.split('=')[1]);
const regionIndices = selected ? [Number(selected) - 1] : bosses.map((_, index) => index);
for (const region of regionIndices) {
  const boss = bosses[region];
  if (!boss) throw Error('Use --region=1 through --region=9');
  const plan = regionBalanceOf(region);
  for (const style of PLAY_STYLES) {
    const starter = STARTER[style.id];
    if (!starter) continue;
    const power = playerPower(COST_CURVE_CONFIG, style, plan.challenge);
    const styleCards = ALL_CARD_IDS.filter(id => isCardInPlay(id) &&
      (CAMPAIGN_CARD_REGIONS[id] ?? 0) <= region && style.cardTypes.includes(getCard(id).type));
    const defense: CardId[] = ['bulwark', 'bulwark', 'purge', 'fortressOfSpite', 'healingPotion', 'dispel',
      ...(region >= 4 ? ['skyAnchor' as const, 'siegeHook' as const] : [])];
    const afterStarter: Partial<Record<PlayStyleId, CardId[]>> = {
      archer: ['wildVolley', 'wildVolley', 'barbedVolley', 'barbedVolley', 'spiteBolt', 'blackArrow', 'venomDart', 'steadyAim', 'deadeye'],
      melee: ['flurry', 'flurry', 'twinDaggers', 'quickJab', 'bulkSmash', 'battleFury', 'drain', 'stormOfBlades', 'impale', ...(region >= 2 ? ['wardbreaker' as const] : [])],
      mage: ['wardingBolt', 'wardingBolt', 'shadowBarrage', 'forkedBolt', 'forkedBolt', 'darkSurge', 'mend', 'siphonBolt', ...(region >= 1 ? ['starLance' as const] : ['arcaneBolt' as const])],
      curses: ['whisperHex', 'mourningCurse', 'reap', 'sapStrength', 'sneer', 'plague', 'forcePull', 'scramble'],
    };
    const deck = region <= 2 && !process.argv.includes('--curated') ? starterDeck(starter)
      : [...(afterStarter[style.id] ?? styleCards), ...defense,
        ...(region >= 6 ? style.id === 'mage' ? ['crownOfCinders' as const] : style.id === 'melee' ? ['sunderingBlow' as const] : [] : [])];
    let wins = 0;
    let dead = 0;
    for (let trial = 0; trial < fights; trial++) {
      let state = startCombat({ seed: 19 + 1361 * trial, hp: power.hp, maxHp: power.hp, heroIds: [boss],
        might: Number.isFinite(mightOverride) ? mightOverride : plan.bossMight, deck, traits: power.traits,
        equipment: { ...createCharacter().equipment, amulet: region >= 3 ? 'travelers-amulet' : null },
        formation: 'furthest', campaignRules: true, skillPicks: skillPicksFor(style.id, plan.challenge) });
      for (let turn = 0; turn < 45 && combatOutcome(state) === 'ongoing'; turn++) {
        if (style.id === 'melee' && state.heroes.every(unit => unit.row !== 'front') && canMove(state, 'charge')) state = move(state, 'charge');
        if ((style.id === 'archer' || style.id === 'mage') && plan.challenge >= 29 &&
            state.heroes.some(unit => unit.row === 'front') && canMove(state, 'backStep')) state = move(state, 'backStep');
        for (let action = 0; action < 18 && combatOutcome(state) === 'ongoing'; action++) {
          const next = choose(state);
          if (next === state) break;
          state = next;
        }
        if (combatOutcome(state) === 'ongoing') state = endTurn(state);
      }
      if (combatOutcome(state) === 'won') wins++;
      else if (combatOutcome(state) === 'lost') dead++;
    }
    console.log(`${region + 1} ${boss} L${plan.challenge} ${style.label.padEnd(7)} ${wins}/${fights} won, ${dead} lost, ${fights - wins - dead} stalled`);
  }
}
